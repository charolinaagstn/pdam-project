const db = require("../database/db");
const client = require("../whatsapp/client");
const { MessageMedia } = require("whatsapp-web.js");
const generateTagihanImage = require("../helpers/generateImage");
const { sinkronkanTindakLanjutSetelahKirim, toNullableInt } = require("../helpers/tindakLanjutSync");
const {
  resetState,
  updateState,
  getState,
  isStopRequested,
  requestStop,
} = require("../progressState");

const BATCH_SIZE = 50;
const DELAY_ANTAR_BATCH_MS = 5 * 60 * 1000; // 5 menit jeda antar batch
const DELAY_ANTAR_PESAN_MIN = 4000; // minimal 4 detik antar pesan
const DELAY_ANTAR_PESAN_MAX = 8000; // maksimal 8 detik antar pesan

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Delay acak antara min dan max (agar tidak terdeteksi bot)
function randomDelay() {
  const ms =
    Math.floor(
      Math.random() * (DELAY_ANTAR_PESAN_MAX - DELAY_ANTAR_PESAN_MIN + 1),
    ) + DELAY_ANTAR_PESAN_MIN;
  return delay(ms);
}

// Helper: promisify db.all & db.get
function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function normalizeSnapshotValue(val) {
  if (val === undefined || val === null) return null;
  const str = String(val).trim();
  return str === "" ? null : str;
}

// Helper: insert record pengiriman ke database dan tunggu hingga terkonfirmasi
async function insertPengiriman({
  pelangganId = null,
  noPelanggan = null,
  idPelanggan = null,
  nama = null,
  alamat = null,
  hp = null,
  bulan = null,
  tagihan = null,
  denda = null,
  total = null,
  status,
  keterangan = null,
}) {
  await db.ready;

  const sql = `
    INSERT INTO pengiriman
      (pelanggan_id, no_pelanggan, id_pelanggan, nama, alamat, hp, bulan, tagihan, denda, total, status, tanggal, keterangan_gagal)
    VALUES
      (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?)
  `;
  const params = [
    pelangganId ?? null,
    normalizeSnapshotValue(noPelanggan),
    normalizeSnapshotValue(idPelanggan),
    normalizeSnapshotValue(nama),
    normalizeSnapshotValue(alamat),
    normalizeSnapshotValue(hp),
    toNullableInt(bulan),
    toNullableInt(tagihan),
    toNullableInt(denda),
    toNullableInt(total),
    status,
    normalizeSnapshotValue(keterangan),
  ];

  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) {
        reject(err);
        return;
      }
      resolve({
        id: this.lastID,
        changes: this.changes,
      });
    });
  });
}

// Wrapper aman agar kegagalan DB saat mencatat riwayat tidak memicu retry pengiriman WA
async function simpanRiwayatPengiriman(data, status, keterangan = null) {
  try {
    const result = await insertPengiriman({
      pelangganId: data?.id ?? null,
      noPelanggan: data?.no_pelanggan ?? null,
      idPelanggan: data?.id_pelanggan ?? null,
      nama: data?.nama ?? null,
      alamat: data?.alamat ?? null,
      hp: data?.hp ?? null,
      bulan: data?.bulan ?? null,
      tagihan: data?.tagihan ?? null,
      denda: data?.denda ?? null,
      total: data?.total ?? null,
      status,
      keterangan,
    });

    // Sinkronkan ke modul Status Tindak Lanjut tanpa memblokir atau memicu retry pengiriman WA bila gagal
    try {
      await sinkronkanTindakLanjutSetelahKirim({
        pengirimanId: result.id,
        pelangganData: data,
        status,
        keteranganGagal: keterangan,
      });
    } catch (syncErr) {
      console.error(
        `Gagal sinkronkan tindak lanjut (${data?.no_pelanggan || data?.nama || "-"}):`,
        syncErr.message,
      );
    }

    return { saved: true, id: result.id };
  } catch (err) {
    console.error(
      `Gagal simpan record pengiriman (${data?.no_pelanggan || data?.nama || data?.id || "-"}):`,
      err.message,
    );
    return { saved: false, error: err };
  }
}

// Helper: kategorikan error message jadi keterangan yang user-friendly
function kategorikanError(errorMessage) {
  const msg = String(errorMessage || "");
  if (msg.includes("No LID")) {
    return "Nomor tidak terdaftar di WhatsApp";
  }
  if (msg.includes("getChat") || msg.includes("Cannot read properties of undefined")) {
    return "WhatsApp client belum siap atau koneksi terputus";
  }
  if (msg.includes("not a valid WhatsApp") || msg.includes("invalid")) {
    return "Format nomor tidak valid";
  }
  if (msg.includes("disconnected") || msg.includes("ECONNREFUSED")) {
    return "Koneksi WhatsApp terputus";
  }
  if (msg.includes("timeout") || msg.includes("TIMEOUT")) {
    return "Timeout saat mengirim pesan";
  }
  return msg.length > 100 ? msg.substring(0, 100) + "..." : msg;
}

// Cek apakah WhatsApp client dalam keadaan siap
function isClientReady() {
  try {
    return !!(client && client.info && client.pupPage);
  } catch {
    return false;
  }
}

// Fungsi async untuk proses pengiriman batch (berjalan di background)
async function prosesPengiriman(rows) {
  const totalBatch = Math.ceil(rows.length / BATCH_SIZE);
  resetState(rows.length, totalBatch);

  // Pre-flight: pastikan WhatsApp client siap sebelum mulai
  if (!isClientReady()) {
    console.error("WhatsApp client belum siap saat memulai pengiriman.");
    // Tandai semua sebagai gagal
    for (const data of rows) {
      await simpanRiwayatPengiriman(
        data,
        "gagal",
        "WhatsApp client belum siap - pastikan sudah scan QR",
      );
    }
    updateState({ gagal: rows.length, status: "selesai" });
    return;
  }

  for (let batchIndex = 0; batchIndex < totalBatch; batchIndex++) {
    // Cek apakah stop diminta sebelum mulai batch
    if (isStopRequested()) {
      updateState({ status: "dihentikan" });
      return;
    }

    const start = batchIndex * BATCH_SIZE;
    const end = Math.min(start + BATCH_SIZE, rows.length);
    const batch = rows.slice(start, end);

    updateState({ batchSekarang: batchIndex + 1, status: "mengirim" });

    for (let data of batch) {
      // Cek apakah stop diminta sebelum kirim setiap pesan
      if (isStopRequested()) {
        updateState({ status: "dihentikan" });
        return;
      }

      // ── Validasi nomor HP ──
      if (!data.hp || String(data.hp).trim() === "") {
        console.warn(`Skip ${data.nama}: nomor HP kosong`);
        await simpanRiwayatPengiriman(data, "gagal", "Nomor HP kosong");
        const state = getState();
        updateState({ gagal: state.gagal + 1 });
        await randomDelay();
        continue;
      }

      const nomorBersih = String(data.hp).replace(/\D/g, "").replace(/^0/, "62");
      if (nomorBersih.length < 10 || nomorBersih.length > 15) {
        console.warn(`Skip ${data.nama}: nomor HP tidak valid (${nomorBersih})`);
        await simpanRiwayatPengiriman(
          data,
          "gagal",
          "Format nomor HP tidak valid (terlalu pendek/panjang)",
        );
        const state = getState();
        updateState({ gagal: state.gagal + 1 });
        await randomDelay();
        continue;
      }

      const nomor = nomorBersih + "@c.us";

      try {
        // ── Cek apakah client masih ready (bisa disconnect di tengah jalan) ──
        if (!isClientReady()) {
          console.error(`Client terputus saat mengirim ke ${data.nama}`);
          await simpanRiwayatPengiriman(
            data,
            "gagal",
            "Koneksi WhatsApp terputus saat pengiriman",
          );
          const state = getState();
          updateState({ gagal: state.gagal + 1 });
          await randomDelay();
          continue;
        }

        // ── Cek apakah nomor terdaftar di WhatsApp ──
        let targetNomor = nomor;
        try {
          const numberId = await client.getNumberId(nomor);
          if (!numberId) {
            console.warn(`Nomor ${data.hp} (${data.nama}) tidak terdaftar di WhatsApp`);
            await simpanRiwayatPengiriman(
              data,
              "gagal",
              "Nomor tidak terdaftar di WhatsApp",
            );
            const state = getState();
            updateState({ gagal: state.gagal + 1 });
            await randomDelay();
            continue;
          }
          // Gunakan _serialized dari numberId untuk pengiriman yang lebih reliable
          targetNomor = numberId._serialized;
        } catch (checkErr) {
          // Jika getNumberId gagal, tetap coba kirim dengan nomor asli
          console.warn(`Warning: gagal cek nomor ${data.hp}:`, checkErr.message);
        }

        // ── Generate gambar tagihan ──
        const imageBuffer = await generateTagihanImage(data);

        const media = new MessageMedia(
          "image/png",
          imageBuffer.toString("base64"),
          "tagihan.png",
        );

        const pesanTemplate = `
*Info pengaduan dan Keluhan PDAM*
CALL CENTER  0711-355222
WA CENTER      08117888282

YTH Pelanggan *PERUMDA TIRTA MUSI PALEMBANG*

Bapak/Ibu : *${data.nama}*
NO ID        : *${data.id_pelanggan}*
atau           : *${data.no_pelanggan}*
Alamat       : *${data.alamat}*

Mohon izin *MENGINGATKAN KEMBALI*, bahwa *TUNGGAKAN AIR* sudah bisa di bayar:
BULAN     : *${data.bulan} BLN*
Tagihan   : *Rp ${Number(data.tagihan || 0).toLocaleString("id-ID")}*
Denda     : *Rp ${Number(data.denda || 0).toLocaleString("id-ID")}*
TOTAL     : *Rp ${Number(data.total || 0).toLocaleString("id-ID")}*
(Blm Termasuk Biaya Admin & Sisa angsuran jika ada)
*HINDARI DENDA & PEMUTUSAN*

*Info pembayaran*
(*Petugas Penagih*, M-Banking, ATM, Alfamart, Indomaret, POS, Shopee, Toped, LinkAja, Gojek, DANA, Loket Tirta Musi)
*ABAIKAN BILA SDH LUNAS*

*Periksa kembali sebelum membayar tagihan*
Pesan ini bersifat *Pemberitahuan* apabila terdapat Kesalahan Data mohon konfirmasi balik kepada kami agar bisa diperbaiki.

*UNIT PELAYANAN KM 4*
TERIMA KASIH 🙏🙏🙏
`;

        await client.sendMessage(targetNomor, media, {
          caption: pesanTemplate,
        });

        const saveResult = await simpanRiwayatPengiriman(data, "berhasil", null);
        if (!saveResult.saved) {
          console.error(
            `Pesan WhatsApp ke ${data.nama} (${data.no_pelanggan || "-"}) sudah terkirim, tetapi gagal disimpan ke riwayat.`,
          );
        }
        const state = getState();
        updateState({ terkirim: state.terkirim + 1 });

        // Jeda acak antar pesan agar tidak terdeteksi spam
        await randomDelay();
      } catch (error) {
        const keterangan = kategorikanError(error.message);
        console.error(
          `Gagal kirim ke ${data.nama} (${data.hp}): ${keterangan}`,
        );
        await simpanRiwayatPengiriman(data, "gagal", keterangan);
        const state = getState();
        updateState({ gagal: state.gagal + 1 });

        // Tetap jeda walaupun gagal, agar tidak spam retry
        await randomDelay();
      }
    }

    // Delay 5 menit antar batch (kecuali batch terakhir)
    if (batchIndex < totalBatch - 1) {
      updateState({ status: "menunggu_batch" });
      // Pecah delay batch jadi interval kecil agar stop lebih responsif
      const intervalMs = 5000; // cek setiap 5 detik
      const totalWait = DELAY_ANTAR_BATCH_MS;
      let waited = 0;
      while (waited < totalWait) {
        if (isStopRequested()) {
          updateState({ status: "dihentikan" });
          return;
        }
        await delay(Math.min(intervalMs, totalWait - waited));
        waited += intervalMs;
      }
    }
  }

  updateState({ status: "selesai" });
}

exports.kirimPesan = async (req, res) => {
  try {
    await db.ready;
  } catch (dbErr) {
    return res.status(500).json({ error: dbErr.message });
  }

  // Cegah pengiriman ganda
  const currentState = getState();
  if (
    currentState.status === "mengirim" ||
    currentState.status === "menunggu_batch"
  ) {
    return res.json({
      error: "Pengiriman sedang berlangsung. Tunggu sampai selesai.",
    });
  }

  // Cek apakah WhatsApp client siap
  if (!isClientReady()) {
    return res.json({
      error: "WhatsApp belum terkoneksi. Pastikan sudah scan QR code dan WhatsApp siap.",
    });
  }

  // Query pelanggan yang belum berhasil dikirim (skip yang sudah berhasil)
  const query = `
    SELECT p.* FROM pelanggan p
    WHERE p.bulan > 0 AND p.hp IS NOT NULL AND p.hp != ''
    AND p.id NOT IN (
      SELECT pelanggan_id FROM pengiriman
      WHERE status = 'berhasil' AND pelanggan_id IS NOT NULL
    )
  `;

  db.all(query, (err, rows) => {
    if (err) return res.json({ error: err.message });

    if (!rows || rows.length === 0) {
      return res.json({
        error: "Tidak ada pelanggan untuk dikirim. Semua sudah terkirim.",
      });
    }

    // Jalankan pengiriman di background (non-blocking)
    prosesPengiriman(rows).catch((err) => {
      console.error("Error proses pengiriman:", err);
      updateState({ status: "selesai" });
    });

    // Response langsung ke client
    const totalBatch = Math.ceil(rows.length / BATCH_SIZE);
    res.json({
      message: "Pengiriman dimulai",
      total: rows.length,
      totalBatch,
    });
  });
};

// Handler untuk menghentikan pengiriman
exports.stopPengiriman = async (req, res) => {
  const currentState = getState();
  if (
    currentState.status !== "mengirim" &&
    currentState.status !== "menunggu_batch"
  ) {
    return res.json({ error: "Tidak ada pengiriman yang sedang berlangsung." });
  }

  requestStop();
  res.json({
    message:
      "Permintaan stop diterima. Pengiriman akan dihentikan setelah pesan saat ini selesai.",
  });
};

function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function parsePositiveInt(value) {
  if (value === undefined || value === null || value === "") return null;
  const str = String(value).trim();
  if (!/^\d+$/.test(str)) return NaN;
  const parsed = Number(str);
  return parsed >= 1 ? parsed : NaN;
}

function escapeLikePattern(value) {
  return String(value).replace(/[\\%_]/g, "\\$&");
}

function formatSnapshotField(val) {
  if (val === undefined || val === null) return "-";
  const str = String(val).trim();
  return str === "" ? "-" : str;
}

// Ambil seluruh riwayat pengiriman secara independen (tanpa JOIN tabel pelanggan)
exports.getRiwayatPengiriman = async (req, res) => {
  try {
    await db.ready;

    const rawSearch = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const rawStatus = typeof req.query.status === "string" ? req.query.status.trim().toLowerCase() : "";
    const rawTanggalMulai =
      typeof req.query.tanggal_mulai === "string" ? req.query.tanggal_mulai.trim() : "";
    const rawTanggalAkhir =
      typeof req.query.tanggal_akhir === "string" ? req.query.tanggal_akhir.trim() : "";

    let statusFilter = "";
    if (rawStatus !== "" && rawStatus !== "semua") {
      if (rawStatus !== "berhasil" && rawStatus !== "gagal") {
        return res.status(400).json({
          success: false,
          error: "Parameter status tidak valid. Gunakan 'berhasil' atau 'gagal'.",
        });
      }
      statusFilter = rawStatus;
    }

    if (rawTanggalMulai && !isValidIsoDate(rawTanggalMulai)) {
      return res.status(400).json({
        success: false,
        error: "Format tanggal_mulai tidak valid. Gunakan format YYYY-MM-DD.",
      });
    }

    if (rawTanggalAkhir && !isValidIsoDate(rawTanggalAkhir)) {
      return res.status(400).json({
        success: false,
        error: "Format tanggal_akhir tidak valid. Gunakan format YYYY-MM-DD.",
      });
    }

    if (rawTanggalMulai && rawTanggalAkhir && rawTanggalMulai > rawTanggalAkhir) {
      return res.status(400).json({
        success: false,
        error: "tanggal_mulai tidak boleh lebih besar dari tanggal_akhir.",
      });
    }

    const parsedPage = parsePositiveInt(req.query.page);
    if (Number.isNaN(parsedPage)) {
      return res.status(400).json({
        success: false,
        error: "Parameter page harus berupa bilangan bulat positif.",
      });
    }
    const page = parsedPage ?? 1;

    const parsedLimit = parsePositiveInt(req.query.limit);
    if (Number.isNaN(parsedLimit)) {
      return res.status(400).json({
        success: false,
        error: "Parameter limit harus berupa bilangan bulat positif.",
      });
    }
    const limit = Math.min(parsedLimit ?? 20, 100);
    const offset = (page - 1) * limit;

    const whereClauses = [];
    const params = [];

    if (rawSearch) {
      const pattern = `%${escapeLikePattern(rawSearch)}%`;
      whereClauses.push(
        "(COALESCE(no_pelanggan, '') LIKE ? ESCAPE '\\' OR COALESCE(id_pelanggan, '') LIKE ? ESCAPE '\\' OR COALESCE(nama, '') LIKE ? ESCAPE '\\')",
      );
      params.push(pattern, pattern, pattern);
    }

    if (statusFilter) {
      whereClauses.push("status = ?");
      params.push(statusFilter);
    }

    if (rawTanggalMulai) {
      whereClauses.push("DATE(tanggal) >= DATE(?)");
      params.push(rawTanggalMulai);
    }

    if (rawTanggalAkhir) {
      whereClauses.push("DATE(tanggal) <= DATE(?)");
      params.push(rawTanggalAkhir);
    }

    const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";

    const countRow = await dbGet(
      `SELECT COUNT(*) AS total FROM pengiriman ${whereSql}`,
      params,
    );
    const totalData = countRow ? countRow.total : 0;
    const totalPages = totalData > 0 ? Math.ceil(totalData / limit) : 0;

    const rows = await dbAll(
      `
      SELECT
        id,
        pelanggan_id,
        no_pelanggan,
        id_pelanggan,
        nama,
        alamat,
        hp,
        bulan,
        tagihan,
        denda,
        total,
        status,
        tanggal,
        keterangan_gagal
      FROM pengiriman
      ${whereSql}
      ORDER BY tanggal DESC, id DESC
      LIMIT ? OFFSET ?
      `,
      [...params, limit, offset],
    );

    const data = rows.map((row) => ({
      id: row.id,
      pelanggan_id: row.pelanggan_id ?? null,
      no_pelanggan: formatSnapshotField(row.no_pelanggan),
      id_pelanggan: formatSnapshotField(row.id_pelanggan),
      nama: formatSnapshotField(row.nama),
      alamat: formatSnapshotField(row.alamat),
      hp: formatSnapshotField(row.hp),
      bulan: row.bulan !== null && row.bulan !== undefined ? Number(row.bulan) : null,
      tagihan: row.tagihan !== null && row.tagihan !== undefined ? Number(row.tagihan) : null,
      denda: row.denda !== null && row.denda !== undefined ? Number(row.denda) : null,
      total: row.total !== null && row.total !== undefined ? Number(row.total) : null,
      status: row.status,
      tanggal: row.tanggal,
      keterangan_gagal: row.keterangan_gagal || null,
    }));

    res.json({
      success: true,
      data,
      pagination: {
        page,
        limit,
        totalData,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1 && totalPages > 0,
      },
    });
  } catch (error) {
    console.error("Error mengambil riwayat pengiriman:", error.message);
    res.status(500).json({
      success: false,
      error: "Gagal mengambil riwayat pengiriman.",
    });
  }
};

exports.getWhatsAppStatus = (req, res) => {
  try {
    const status = client.getStatus();
    res.json({
      success: true,
      ...status,
    });
  } catch (error) {
    console.error("Error mengambil status WhatsApp:", error.message);
    res.status(500).json({
      success: false,
      error: "Gagal mengambil status koneksi WhatsApp.",
    });
  }
};

exports.reconnectWhatsApp = async (req, res) => {
  try {
    const current = client.getStatus();
    if (current.status === "ready" || current.status === "authenticated") {
      return res.json({
        success: true,
        ...current,
      });
    }

    // Jalankan reconnect di background agar HTTP request langsung merespons dengan status terbaru
    client.reconnectWhatsApp({ manual: true }).catch((err) => {
      console.error("Error saat reconnect WhatsApp:", err.message);
    });

    res.json({
      success: true,
      ...client.getStatus(),
    });
  } catch (error) {
    console.error("Error memicu reconnect WhatsApp:", error.message);
    res.status(500).json({
      success: false,
      error: "Gagal menghubungkan ulang WhatsApp.",
    });
  }
};

exports.insertPengiriman = insertPengiriman;
