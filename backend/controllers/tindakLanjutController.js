const path = require("path");
const fs = require("fs");
const XLSX = require("xlsx");
const db = require("../database/db");
const { dbGet, dbAll, dbRun, withTransaction } = db;
const {
  getKonfigurasiMap,
  evaluasiKandidat,
  catatRiwayatTindakan,
  getEpisodeTerbaru,
  toNullableInt,
} = require("../helpers/tindakLanjutSync");
const { generateSuratPdf } = require("../helpers/generateSuratPdf");

const DOKUMEN_UPLOAD_DIR = path.resolve(__dirname, "..", "uploads", "dokumen");

const VALID_STATUS_PEMBAYARAN = new Set([
  "belum_diverifikasi",
  "masih_menunggak",
  "lunas_terverifikasi",
  "perlu_klarifikasi",
]);

const VALID_STATUS_TINDAK_LANJUT = new Set([
  "dalam_pemantauan",
  "sp1",
  "sp2",
  "sp3",
  "surat_pemutusan_sementara",
  "proses_lapangan",
  "pemutusan_sementara_terlaksana",
  "ditunda_dibatalkan",
  "selesai",
]);

const VALID_KATEGORI_DOKUMEN = new Set([
  "sp1",
  "sp2",
  "sp3",
  "surat_pemutusan_sementara",
  "berita_acara",
]);

const VALID_STATUS_PELAKSANAAN = new Set([
  "belum_dilaksanakan",
  "dalam_proses",
  "sudah_dilaksanakan",
  "dibatalkan_ditunda",
]);

const LABEL_PEMBAYARAN = {
  belum_diverifikasi: "Belum Diverifikasi",
  masih_menunggak: "Masih Menunggak",
  lunas_terverifikasi: "Lunas Terverifikasi",
  perlu_klarifikasi: "Perlu Klarifikasi",
};

const LABEL_TINDAK_LANJUT = {
  dalam_pemantauan: "Dalam Pemantauan",
  sp1: "SP 1 Diterbitkan",
  sp2: "SP 2 Diterbitkan",
  sp3: "SP 3 Diterbitkan",
  surat_pemutusan_sementara: "Surat Pemutusan Sementara",
  proses_lapangan: "Proses Lapangan",
  pemutusan_sementara_terlaksana: "Pemutusan Sementara Terlaksana",
  ditunda_dibatalkan: "Ditunda / Dibatalkan",
  selesai: "Selesai",
};

const LABEL_PELAKSANAAN = {
  belum_dilaksanakan: "Belum Dilaksanakan",
  dalam_proses: "Dalam Proses",
  sudah_dilaksanakan: "Sudah Dilaksanakan",
  dibatalkan_ditunda: "Dibatalkan / Ditunda",
};

function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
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

function sanitizeText(value, maxLen = 500) {
  if (value === undefined || value === null) return null;
  const cleaned = String(value).trim();
  return cleaned === "" ? null : cleaned.slice(0, maxLen);
}

function parseSqliteDateUtc(value) {
  if (!value) return null;
  const raw = String(value).trim();
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
    ? `${raw.replace(" ", "T")}Z`
    : raw;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? null : d;
}

function hitungHariSetelahHimbauan(tanggalHimbauan) {
  const dt = parseSqliteDateUtc(tanggalHimbauan);
  if (!dt) return null;
  const diffMs = Date.now() - dt.getTime();
  return Math.max(0, Math.floor(diffMs / 86400000));
}

function formatTanggalDisplay(val) {
  const d = parseSqliteDateUtc(val);
  if (!d) return "-";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function enrichMonitoringRow(row, configMap) {
  const kandidat = evaluasiKandidat(
    row.bulan_tunggakan,
    row.status_pembayaran,
    row.status_tindak_lanjut,
    configMap,
  );
  return {
    ...row,
    hari_setelah_himbauan: hitungHariSetelahHimbauan(row.tanggal_himbauan),
    klasifikasi_kandidat: kandidat,
  };
}

function buildMonitoringWhere(query, configMap) {
  const whereClauses = [];
  const params = [];

  const search = typeof query.search === "string" ? query.search.trim() : "";
  if (search) {
    const pattern = `%${escapeLikePattern(search)}%`;
    whereClauses.push(
      "(COALESCE(no_pelanggan, '') LIKE ? ESCAPE '\\' OR COALESCE(id_pelanggan, '') LIKE ? ESCAPE '\\' OR COALESCE(nama, '') LIKE ? ESCAPE '\\' OR COALESCE(alamat, '') LIKE ? ESCAPE '\\')",
    );
    params.push(pattern, pattern, pattern, pattern);
  }

  const statusPembayaran =
    typeof query.status_pembayaran === "string"
      ? query.status_pembayaran.trim().toLowerCase()
      : "";
  if (statusPembayaran && statusPembayaran !== "semua") {
    if (!VALID_STATUS_PEMBAYARAN.has(statusPembayaran)) {
      return { error: "Parameter status_pembayaran tidak valid." };
    }
    whereClauses.push("status_pembayaran = ?");
    params.push(statusPembayaran);
  }

  const statusTindakLanjut =
    typeof query.status_tindak_lanjut === "string"
      ? query.status_tindak_lanjut.trim().toLowerCase()
      : "";
  if (statusTindakLanjut && statusTindakLanjut !== "semua") {
    if (!VALID_STATUS_TINDAK_LANJUT.has(statusTindakLanjut)) {
      return { error: "Parameter status_tindak_lanjut tidak valid." };
    }
    whereClauses.push("status_tindak_lanjut = ?");
    params.push(statusTindakLanjut);
  }

  const bulan = typeof query.bulan === "string" ? query.bulan.trim().toLowerCase() : "";
  const batasBiasa = Number(configMap.batas_himbauan_biasa_bulan) || 2;
  const minSp = Number(configMap.min_bulan_kandidat_sp) || 3;
  const minPemutusan = Number(configMap.min_bulan_kandidat_pemutusan) || 4;

  if (bulan && bulan !== "semua") {
    if (bulan === "1-2" || bulan === "himbauan_biasa") {
      whereClauses.push("bulan_tunggakan IS NOT NULL AND bulan_tunggakan BETWEEN 1 AND ?");
      params.push(batasBiasa);
    } else if (bulan === "3+" || bulan === "kandidat_sp") {
      whereClauses.push("bulan_tunggakan IS NOT NULL AND bulan_tunggakan >= ?");
      params.push(minSp);
    } else if (bulan === "kandidat_pemutusan") {
      whereClauses.push("bulan_tunggakan IS NOT NULL AND bulan_tunggakan >= ?");
      params.push(minPemutusan);
    } else if (bulan === "data_belum_tersedia" || bulan === "kosong") {
      whereClauses.push("bulan_tunggakan IS NULL");
    } else if (bulan === "0" || bulan === "tanpa_tunggakan") {
      whereClauses.push("bulan_tunggakan = 0");
    } else if (/^\d+$/.test(bulan)) {
      whereClauses.push("bulan_tunggakan = ?");
      params.push(Number(bulan));
    } else {
      return { error: "Parameter filter bulan tidak valid." };
    }
  }

  const kandidat = typeof query.kandidat === "string" ? query.kandidat.trim().toLowerCase() : "";
  if (kandidat && kandidat !== "semua") {
    if (kandidat === "himbauan_biasa") {
      whereClauses.push(
        "status_pembayaran != 'lunas_terverifikasi' AND status_tindak_lanjut != 'selesai' AND bulan_tunggakan IS NOT NULL AND bulan_tunggakan BETWEEN 1 AND ?",
      );
      params.push(batasBiasa);
    } else if (kandidat === "kandidat_sp") {
      whereClauses.push(
        "status_pembayaran != 'lunas_terverifikasi' AND status_tindak_lanjut != 'selesai' AND bulan_tunggakan IS NOT NULL AND bulan_tunggakan >= ? AND bulan_tunggakan < ?",
      );
      params.push(minSp, minPemutusan);
    } else if (kandidat === "kandidat_pemutusan") {
      whereClauses.push(
        "status_pembayaran != 'lunas_terverifikasi' AND status_tindak_lanjut != 'selesai' AND bulan_tunggakan IS NOT NULL AND bulan_tunggakan >= ?",
      );
      params.push(minPemutusan);
    } else if (kandidat === "selesai") {
      whereClauses.push("(status_pembayaran = 'lunas_terverifikasi' OR status_tindak_lanjut = 'selesai')");
    } else {
      return { error: "Parameter kandidat tidak valid." };
    }
  }

  const tanggalMulai =
    typeof query.tanggal_mulai === "string" ? query.tanggal_mulai.trim() : "";
  const tanggalAkhir =
    typeof query.tanggal_akhir === "string" ? query.tanggal_akhir.trim() : "";

  if (tanggalMulai && !isValidIsoDate(tanggalMulai)) {
    return { error: "Format tanggal_mulai tidak valid. Gunakan YYYY-MM-DD." };
  }
  if (tanggalAkhir && !isValidIsoDate(tanggalAkhir)) {
    return { error: "Format tanggal_akhir tidak valid. Gunakan YYYY-MM-DD." };
  }
  if (tanggalMulai && tanggalAkhir && tanggalMulai > tanggalAkhir) {
    return { error: "tanggal_mulai tidak boleh lebih besar dari tanggal_akhir." };
  }

  if (tanggalMulai) {
    whereClauses.push("DATE(tanggal_himbauan) >= DATE(?)");
    params.push(tanggalMulai);
  }
  if (tanggalAkhir) {
    whereClauses.push("DATE(tanggal_himbauan) <= DATE(?)");
    params.push(tanggalAkhir);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(" AND ")}` : "";
  return { whereSql, params };
}

// 1. Daftar monitoring status tindak lanjut
exports.getTindakLanjut = async (req, res) => {
  try {
    await db.ready;
    const configMap = await getKonfigurasiMap();

    const parsedPage = parsePositiveInt(req.query.page);
    if (Number.isNaN(parsedPage)) {
      return res.status(400).json({ success: false, error: "Parameter page tidak valid." });
    }
    const page = parsedPage ?? 1;

    const parsedLimit = parsePositiveInt(req.query.limit);
    if (Number.isNaN(parsedLimit)) {
      return res.status(400).json({ success: false, error: "Parameter limit tidak valid." });
    }
    const limit = Math.min(parsedLimit ?? 20, 100);
    const offset = (page - 1) * limit;

    const filterResult = buildMonitoringWhere(req.query, configMap);
    if (filterResult.error) {
      return res.status(400).json({ success: false, error: filterResult.error });
    }
    const { whereSql, params } = filterResult;

    const minSp = Number(configMap.min_bulan_kandidat_sp) || 3;
    const minPemutusan = Number(configMap.min_bulan_kandidat_pemutusan) || 4;

    const summaryRow = await dbGet(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN hasil_pengiriman = 'berhasil' THEN 1 ELSE 0 END) AS berhasilDihimbau,
        SUM(CASE WHEN hasil_pengiriman = 'gagal' THEN 1 ELSE 0 END) AS gagalKirim,
        SUM(CASE WHEN status_pembayaran != 'lunas_terverifikasi' AND status_tindak_lanjut != 'selesai' THEN 1 ELSE 0 END) AS dalamPemantauan,
        SUM(CASE WHEN status_pembayaran = 'lunas_terverifikasi' OR status_tindak_lanjut = 'selesai' THEN 1 ELSE 0 END) AS selesaiAtauLunas,
        SUM(CASE WHEN status_pembayaran = 'belum_diverifikasi' THEN 1 ELSE 0 END) AS belumDiverifikasi,
        SUM(CASE WHEN status_pembayaran = 'masih_menunggak' THEN 1 ELSE 0 END) AS masihMenunggak,
        SUM(CASE WHEN status_pembayaran = 'lunas_terverifikasi' THEN 1 ELSE 0 END) AS lunasTerverifikasi,
        SUM(CASE WHEN status_pembayaran = 'perlu_klarifikasi' THEN 1 ELSE 0 END) AS perluKlarifikasi,
        SUM(CASE WHEN bulan_tunggakan IS NULL OR total_tunggakan IS NULL THEN 1 ELSE 0 END) AS dataBelumTersedia,
        SUM(CASE WHEN status_pembayaran != 'lunas_terverifikasi' AND status_tindak_lanjut != 'selesai' AND bulan_tunggakan IS NOT NULL AND bulan_tunggakan >= ? AND bulan_tunggakan < ? THEN 1 ELSE 0 END) AS kandidatSp,
        SUM(CASE WHEN status_pembayaran != 'lunas_terverifikasi' AND status_tindak_lanjut != 'selesai' AND bulan_tunggakan IS NOT NULL AND bulan_tunggakan >= ? THEN 1 ELSE 0 END) AS kandidatPemutusan
       FROM tindak_lanjut ${whereSql}`,
      [minSp, minPemutusan, minPemutusan, ...params],
    );

    const totalData = summaryRow ? summaryRow.total : 0;
    const totalPages = totalData > 0 ? Math.ceil(totalData / limit) : 0;

    const rows = await dbAll(
      `SELECT
        tl.*,
        (SELECT COUNT(*) FROM dokumen_tindak_lanjut d WHERE d.tindak_lanjut_id = tl.id) AS jumlah_dokumen
       FROM tindak_lanjut tl
       ${whereSql}
       ORDER BY COALESCE(tl.tanggal_tindakan_terakhir, tl.tanggal_himbauan, tl.created_at) DESC, tl.id DESC
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    );

    const data = rows.map((row) => enrichMonitoringRow(row, configMap));

    res.json({
      success: true,
      data,
      summary: {
        total: totalData,
        berhasilDihimbau: summaryRow?.berhasilDihimbau || 0,
        gagalKirim: summaryRow?.gagalKirim || 0,
        dalamPemantauan: summaryRow?.dalamPemantauan || 0,
        selesaiAtauLunas: summaryRow?.selesaiAtauLunas || 0,
        belumDiverifikasi: summaryRow?.belumDiverifikasi || 0,
        masihMenunggak: summaryRow?.masihMenunggak || 0,
        lunasTerverifikasi: summaryRow?.lunasTerverifikasi || 0,
        perluKlarifikasi: summaryRow?.perluKlarifikasi || 0,
        dataBelumTersedia: summaryRow?.dataBelumTersedia || 0,
        kandidatSp: summaryRow?.kandidatSp || 0,
        kandidatPemutusan: summaryRow?.kandidatPemutusan || 0,
      },
      config: {
        batas_himbauan_biasa_bulan: Number(configMap.batas_himbauan_biasa_bulan) || 2,
        min_bulan_kandidat_sp: minSp,
        min_bulan_kandidat_pemutusan: minPemutusan,
        sop_terkonfirmasi: configMap.sop_terkonfirmasi === "true",
      },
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
    console.error("Error mengambil data tindak lanjut:", error.message);
    res.status(500).json({ success: false, error: "Gagal mengambil data monitoring tindak lanjut." });
  }
};

// 2. Detail lengkap pelanggan tindak lanjut + timeline + dokumen + verifikasi
exports.getDetailTindakLanjut = async (req, res) => {
  try {
    await db.ready;
    const id = parsePositiveInt(req.params.id);
    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ success: false, error: "ID tindak lanjut tidak valid." });
    }

    const configMap = await getKonfigurasiMap();
    const record = await dbGet("SELECT * FROM tindak_lanjut WHERE id = ?", [id]);
    if (!record) {
      return res.status(404).json({ success: false, error: "Data tindak lanjut tidak ditemukan." });
    }

    const riwayatPengiriman = await dbAll(
      `SELECT id, no_pelanggan, id_pelanggan, nama, hp, status, tanggal, keterangan_gagal
       FROM pengiriman
       WHERE no_pelanggan = ?
       ORDER BY tanggal DESC, id DESC`,
      [record.no_pelanggan],
    );

    const dokumen = await dbAll(
      `SELECT * FROM dokumen_tindak_lanjut
       WHERE tindak_lanjut_id = ?
       ORDER BY tanggal_penerbitan DESC, id DESC`,
      [record.id],
    );

    const verifikasiPembayaran = await dbAll(
      `SELECT * FROM verifikasi_pembayaran
       WHERE tindak_lanjut_id = ?
       ORDER BY tanggal_pemeriksaan DESC, id DESC`,
      [record.id],
    );

    const timeline = await dbAll(
      `SELECT * FROM riwayat_tindakan
       WHERE tindak_lanjut_id = ? OR no_pelanggan = ?
       ORDER BY tanggal_aktivitas DESC, id DESC`,
      [record.id, record.no_pelanggan],
    );

    res.json({
      success: true,
      data: {
        item: enrichMonitoringRow(record, configMap),
        riwayatPengiriman,
        dokumen,
        verifikasiPembayaran,
        timeline,
        config: configMap,
      },
    });
  } catch (error) {
    console.error("Error mengambil detail tindak lanjut:", error.message);
    res.status(500).json({ success: false, error: "Gagal mengambil detail tindak lanjut." });
  }
};

// 3. Terbitkan dokumen SP1 / SP2 / SP3 / Surat Pemutusan Sementara / Berita Acara
exports.terbitkanDokumen = async (req, res) => {
  const removeUploadedFileIfAny = () => {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  };

  try {
    await db.ready;
    const id = parsePositiveInt(req.params.id);
    if (!id || Number.isNaN(id)) {
      removeUploadedFileIfAny();
      return res.status(400).json({ success: false, error: "ID tindak lanjut tidak valid." });
    }

    const kategori = String(req.body.kategori_dokumen || "").trim().toLowerCase();
    if (!VALID_KATEGORI_DOKUMEN.has(kategori)) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error: "Kategori dokumen tidak valid.",
      });
    }

    const nomorSurat = sanitizeText(req.body.nomor_surat, 100);
    const nomorBeritaAcara = sanitizeText(req.body.nomor_berita_acara, 100);
    const finalNomorSurat = nomorSurat || (kategori === "berita_acara" ? nomorBeritaAcara : null);
    if (!finalNomorSurat) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error:
          kategori === "berita_acara"
            ? "Nomor Berita Acara atau Nomor Surat wajib diisi."
            : "Nomor surat wajib diisi.",
      });
    }

    const tanggalPenerbitan = String(req.body.tanggal_penerbitan || "").trim();
    if (!isValidIsoDate(tanggalPenerbitan)) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error: "Tanggal penerbitan wajib berformat YYYY-MM-DD.",
      });
    }

    const tanggalPenyampaian = sanitizeText(req.body.tanggal_penyampaian, 20);
    if (tanggalPenyampaian && !isValidIsoDate(tanggalPenyampaian)) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error: "Format tanggal penyampaian tidak valid (YYYY-MM-DD).",
      });
    }

    const tanggalPelaksanaan = sanitizeText(req.body.tanggal_pelaksanaan, 20);
    if (tanggalPelaksanaan && !isValidIsoDate(tanggalPelaksanaan)) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error: "Format tanggal pelaksanaan tidak valid (YYYY-MM-DD).",
      });
    }

    const isTindakanPemutusan =
      kategori === "surat_pemutusan_sementara" || kategori === "berita_acara";
    let statusPelaksanaan = sanitizeText(req.body.status_pelaksanaan, 40);
    if (isTindakanPemutusan) {
      if (!statusPelaksanaan) statusPelaksanaan = "belum_dilaksanakan";
      if (!VALID_STATUS_PELAKSANAAN.has(statusPelaksanaan)) {
        removeUploadedFileIfAny();
        return res.status(400).json({
          success: false,
          error: "Status pelaksanaan tidak valid.",
        });
      }
    } else {
      statusPelaksanaan = null;
    }

    const alasanPenundaan = sanitizeText(req.body.alasan_penundaan, 500);
    if (statusPelaksanaan === "dibatalkan_ditunda" && !alasanPenundaan) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error: "Alasan wajib diisi apabila tindakan dibatalkan atau ditunda.",
      });
    }

    const nomorSuratPerintah = sanitizeText(req.body.nomor_surat_perintah, 100);
    const namaPetugas = sanitizeText(req.body.nama_petugas, 120);
    const keterangan = sanitizeText(req.body.keterangan, 1000);
    const templateCatatan = sanitizeText(req.body.template_catatan, 2000);
    const adminPencatat =
      sanitizeText(req.body.admin_pencatat, 120) || req.adminUser?.identity || "Admin";

    const record = await dbGet("SELECT * FROM tindak_lanjut WHERE id = ?", [id]);
    if (!record) {
      removeUploadedFileIfAny();
      return res.status(404).json({ success: false, error: "Data tindak lanjut tidak ditemukan." });
    }

    const duplicate = await dbGet(
      `SELECT id FROM dokumen_tindak_lanjut
       WHERE tindak_lanjut_id = ? AND kategori_dokumen = ? AND LOWER(nomor_surat) = LOWER(?)`,
      [record.id, kategori, finalNomorSurat],
    );
    if (duplicate) {
      removeUploadedFileIfAny();
      return res.status(409).json({
        success: false,
        error: `Dokumen ${kategori.toUpperCase()} dengan nomor '${finalNomorSurat}' sudah tercatat untuk pelanggan ini.`,
      });
    }

    const parsedNominalInput = toNullableInt(req.body.nominal_tunggakan);
    const nominalTunggakan =
      parsedNominalInput !== null && parsedNominalInput >= 0
        ? parsedNominalInput
        : toNullableInt(record.total_tunggakan);
    const bulanSnapshot = toNullableInt(record.bulan_tunggakan);

    if (kategori !== "berita_acara") {
      if (
        bulanSnapshot === null ||
        bulanSnapshot <= 0 ||
        nominalTunggakan === null ||
        nominalTunggakan <= 0
      ) {
        removeUploadedFileIfAny();
        return res.status(400).json({
          success: false,
          error:
            "Data tunggakan bernilai nol atau belum tersedia; surat peringatan/pemutusan yang valid tidak dapat diterbitkan.",
        });
      }
    }

    let newStatusTindakLanjut = record.status_tindak_lanjut;
    if (kategori === "sp1" || kategori === "sp2" || kategori === "sp3") {
      newStatusTindakLanjut = kategori;
    } else if (kategori === "surat_pemutusan_sementara") {
      if (statusPelaksanaan === "sudah_dilaksanakan") {
        newStatusTindakLanjut = "pemutusan_sementara_terlaksana";
      } else if (statusPelaksanaan === "dalam_proses") {
        newStatusTindakLanjut = "proses_lapangan";
      } else if (statusPelaksanaan === "dibatalkan_ditunda") {
        newStatusTindakLanjut = "ditunda_dibatalkan";
      } else {
        newStatusTindakLanjut = "surat_pemutusan_sementara";
      }
    } else if (kategori === "berita_acara") {
      if (statusPelaksanaan === "sudah_dilaksanakan") {
        newStatusTindakLanjut = "pemutusan_sementara_terlaksana";
      } else if (statusPelaksanaan === "dalam_proses") {
        newStatusTindakLanjut = "proses_lapangan";
      } else if (statusPelaksanaan === "dibatalkan_ditunda") {
        newStatusTindakLanjut = "ditunda_dibatalkan";
      } else {
        newStatusTindakLanjut = "surat_pemutusan_sementara";
      }
    }

    const jenisAktivitasMap = {
      sp1: "PENERBITAN_SP1",
      sp2: "PENERBITAN_SP2",
      sp3: "PENERBITAN_SP3",
      surat_pemutusan_sementara: "SURAT_PEMUTUSAN_SEMENTARA",
      berita_acara: "BERITA_ACARA",
    };

    const lampiranRelPath = req.file ? path.basename(req.file.path) : null;

    let insertedDocId = null;
    await withTransaction(async () => {
      const ins = await dbRun(
        `INSERT INTO dokumen_tindak_lanjut (
          tindak_lanjut_id, no_pelanggan, nama_pelanggan, kategori_dokumen,
          nomor_surat, nomor_surat_perintah, nomor_berita_acara,
          tanggal_penerbitan, tanggal_penyampaian, tanggal_pelaksanaan,
          nama_petugas, status_pelaksanaan, alasan_penundaan,
          nominal_tunggakan, bulan_tunggakan, admin_pencatat,
          keterangan, template_catatan,
          lampiran_nama_asli, lampiran_path, lampiran_mime, lampiran_ukuran
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          record.no_pelanggan,
          record.nama,
          kategori,
          finalNomorSurat,
          nomorSuratPerintah,
          nomorBeritaAcara,
          tanggalPenerbitan,
          tanggalPenyampaian,
          tanggalPelaksanaan,
          namaPetugas,
          statusPelaksanaan,
          alasanPenundaan,
          nominalTunggakan,
          toNullableInt(record.bulan_tunggakan),
          adminPencatat,
          keterangan,
          templateCatatan,
          req.file ? req.file.originalname : null,
          lampiranRelPath,
          req.file ? req.file.mimetype : null,
          req.file ? req.file.size : null,
        ],
      );
      insertedDocId = ins.lastID;

      const ringkasCatatan =
        kategori === "berita_acara"
          ? `Berita Acara ${finalNomorSurat} (${LABEL_PELAKSANAAN[statusPelaksanaan] || statusPelaksanaan})`
          : `${LABEL_TINDAK_LANJUT[newStatusTindakLanjut] || kategori}: ${finalNomorSurat}`;

      await dbRun(
        `UPDATE tindak_lanjut SET
          status_tindak_lanjut = ?,
          tanggal_tindakan_terakhir = CURRENT_TIMESTAMP,
          catatan_terakhir = ?,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [newStatusTindakLanjut, ringkasCatatan, record.id],
      );

      await catatRiwayatTindakan({
        tindakLanjutId: record.id,
        noPelanggan: record.no_pelanggan,
        jenisAktivitas: jenisAktivitasMap[kategori],
        pelaku: adminPencatat,
        keterangan:
          keterangan ||
          `${ringkasCatatan}${namaPetugas ? ` | Petugas: ${namaPetugas}` : ""}`,
        referensiDokumen: finalNomorSurat,
        metadata: {
          dokumenId: insertedDocId,
          kategori,
          statusPelaksanaan,
          nominalTunggakan,
        },
      });
    });

    const createdDoc = await dbGet("SELECT * FROM dokumen_tindak_lanjut WHERE id = ?", [
      insertedDocId,
    ]);

    res.status(201).json({
      success: true,
      message: "Dokumen tindak lanjut berhasil disimpan.",
      data: createdDoc,
    });
  } catch (error) {
    removeUploadedFileIfAny();
    console.error("Error menerbitkan dokumen:", error.message);
    res.status(500).json({ success: false, error: "Gagal menyimpan dokumen tindak lanjut." });
  }
};

// 4. Perbarui status pelaksanaan dokumen pemutusan sementara / Berita Acara
exports.updateStatusPelaksanaanDokumen = async (req, res) => {
  const removeUploadedFileIfAny = () => {
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      fs.unlinkSync(req.file.path);
    }
  };

  try {
    await db.ready;
    const dokumenId = parsePositiveInt(req.params.dokumenId);
    if (!dokumenId || Number.isNaN(dokumenId)) {
      removeUploadedFileIfAny();
      return res.status(400).json({ success: false, error: "ID dokumen tidak valid." });
    }

    const dokumen = await dbGet("SELECT * FROM dokumen_tindak_lanjut WHERE id = ?", [dokumenId]);
    if (!dokumen) {
      removeUploadedFileIfAny();
      return res.status(404).json({ success: false, error: "Dokumen tidak ditemukan." });
    }

    const statusPelaksanaan = String(req.body.status_pelaksanaan || "").trim().toLowerCase();
    if (!VALID_STATUS_PELAKSANAAN.has(statusPelaksanaan)) {
      removeUploadedFileIfAny();
      return res.status(400).json({ success: false, error: "Status pelaksanaan tidak valid." });
    }

    const alasanPenundaan = sanitizeText(req.body.alasan_penundaan, 500);
    if (statusPelaksanaan === "dibatalkan_ditunda" && !alasanPenundaan) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error: "Alasan wajib diisi apabila tindakan dibatalkan atau ditunda.",
      });
    }

    const tanggalPelaksanaan = sanitizeText(req.body.tanggal_pelaksanaan, 20);
    if (tanggalPelaksanaan && !isValidIsoDate(tanggalPelaksanaan)) {
      removeUploadedFileIfAny();
      return res.status(400).json({
        success: false,
        error: "Format tanggal pelaksanaan tidak valid (YYYY-MM-DD).",
      });
    }

    const namaPetugas = sanitizeText(req.body.nama_petugas, 120);
    const keterangan = sanitizeText(req.body.keterangan, 1000);
    const adminPelaku = req.adminUser?.identity || "Admin";
    const lampiranRelPath = req.file ? path.basename(req.file.path) : null;

    const statusTlBaru =
      statusPelaksanaan === "sudah_dilaksanakan"
        ? "pemutusan_sementara_terlaksana"
        : statusPelaksanaan === "dalam_proses"
        ? "proses_lapangan"
        : statusPelaksanaan === "dibatalkan_ditunda"
        ? "ditunda_dibatalkan"
        : "surat_pemutusan_sementara";

    await withTransaction(async () => {
      await dbRun(
        `UPDATE dokumen_tindak_lanjut SET
          status_pelaksanaan = ?,
          alasan_penundaan = ?,
          tanggal_pelaksanaan = COALESCE(?, tanggal_pelaksanaan),
          nama_petugas = COALESCE(?, nama_petugas),
          keterangan = COALESCE(?, keterangan),
          lampiran_nama_asli = COALESCE(?, lampiran_nama_asli),
          lampiran_path = COALESCE(?, lampiran_path),
          lampiran_mime = COALESCE(?, lampiran_mime),
          lampiran_ukuran = COALESCE(?, lampiran_ukuran)
         WHERE id = ?`,
        [
          statusPelaksanaan,
          alasanPenundaan,
          tanggalPelaksanaan,
          namaPetugas,
          keterangan,
          req.file ? req.file.originalname : null,
          lampiranRelPath,
          req.file ? req.file.mimetype : null,
          req.file ? req.file.size : null,
          dokumen.id,
        ],
      );

      const catatan = `Status pelaksanaan ${dokumen.nomor_surat}: ${LABEL_PELAKSANAAN[statusPelaksanaan]}${alasanPenundaan ? ` (${alasanPenundaan})` : ""}`;

      await dbRun(
        `UPDATE tindak_lanjut SET
          status_tindak_lanjut = ?,
          tanggal_tindakan_terakhir = CURRENT_TIMESTAMP,
          catatan_terakhir = ?,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [statusTlBaru, catatan, dokumen.tindak_lanjut_id],
      );

      await catatRiwayatTindakan({
        tindakLanjutId: dokumen.tindak_lanjut_id,
        noPelanggan: dokumen.no_pelanggan,
        jenisAktivitas: "UPDATE_STATUS_PELAKSANAAN",
        pelaku: adminPelaku,
        keterangan: keterangan || catatan,
        referensiDokumen: dokumen.nomor_surat,
      });
    });

    const updated = await dbGet("SELECT * FROM dokumen_tindak_lanjut WHERE id = ?", [dokumen.id]);
    res.json({
      success: true,
      message: "Status pelaksanaan berhasil diperbarui.",
      data: updated,
    });
  } catch (error) {
    removeUploadedFileIfAny();
    console.error("Error update status pelaksanaan:", error.message);
    res.status(500).json({ success: false, error: "Gagal memperbarui status pelaksanaan." });
  }
};

// 5. Verifikasi status pembayaran manual oleh Admin
exports.verifikasiPembayaran = async (req, res) => {
  try {
    await db.ready;
    const id = parsePositiveInt(req.params.id);
    if (!id || Number.isNaN(id)) {
      return res.status(400).json({ success: false, error: "ID tindak lanjut tidak valid." });
    }

    const record = await dbGet("SELECT * FROM tindak_lanjut WHERE id = ?", [id]);
    if (!record) {
      return res.status(404).json({ success: false, error: "Data tindak lanjut tidak ditemukan." });
    }

    const statusSesudahnya = String(req.body.status_sesudahnya || "").trim().toLowerCase();
    if (!VALID_STATUS_PEMBAYARAN.has(statusSesudahnya)) {
      return res.status(400).json({
        success: false,
        error: "Status pembayaran tidak valid.",
      });
    }

    const sumberPemeriksaan = sanitizeText(req.body.sumber_pemeriksaan, 200);
    if (!sumberPemeriksaan) {
      return res.status(400).json({
        success: false,
        error: "Sumber pemeriksaan wajib diisi (contoh: Loket Kasir Unit KM IV).",
      });
    }

    const tanggalPemeriksaan =
      sanitizeText(req.body.tanggal_pemeriksaan, 40) || new Date().toISOString();
    const nomorBukti = sanitizeText(req.body.nomor_bukti, 100);
    const keterangan = sanitizeText(req.body.keterangan, 1000);
    const adminVerifikator =
      sanitizeText(req.body.admin_verifikator, 120) || req.adminUser?.identity || "Admin";
    const tandaiSelesai =
      Boolean(req.body.tandai_selesai) && statusSesudahnya === "lunas_terverifikasi";

    let verifId = null;
    await withTransaction(async () => {
      const ins = await dbRun(
        `INSERT INTO verifikasi_pembayaran (
          tindak_lanjut_id, no_pelanggan, status_sebelumnya, status_sesudahnya,
          tanggal_pemeriksaan, admin_verifikator, sumber_pemeriksaan, nomor_bukti, keterangan
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.id,
          record.no_pelanggan,
          record.status_pembayaran,
          statusSesudahnya,
          tanggalPemeriksaan,
          adminVerifikator,
          sumberPemeriksaan,
          nomorBukti,
          keterangan,
        ],
      );
      verifId = ins.lastID;

      const statusTindakLanjutBaru = tandaiSelesai
        ? "selesai"
        : record.status_tindak_lanjut;
      const catatan = `Verifikasi pembayaran: ${LABEL_PEMBAYARAN[statusSesudahnya]} (${sumberPemeriksaan})`;

      await dbRun(
        `UPDATE tindak_lanjut SET
          status_pembayaran = ?,
          status_tindak_lanjut = ?,
          tanggal_tindakan_terakhir = CURRENT_TIMESTAMP,
          catatan_terakhir = ?,
          updated_at = CURRENT_TIMESTAMP
         WHERE id = ?`,
        [statusSesudahnya, statusTindakLanjutBaru, catatan, record.id],
      );

      await catatRiwayatTindakan({
        tindakLanjutId: record.id,
        noPelanggan: record.no_pelanggan,
        jenisAktivitas: "VERIFIKASI_PEMBAYARAN",
        pelaku: adminVerifikator,
        keterangan: `${catatan}${nomorBukti ? ` | No. Bukti: ${nomorBukti}` : ""}${keterangan ? ` | ${keterangan}` : ""}`,
        referensiDokumen: nomorBukti || `VERIF-${verifId}`,
      });

      if (tandaiSelesai) {
        await catatRiwayatTindakan({
          tindakLanjutId: record.id,
          noPelanggan: record.no_pelanggan,
          jenisAktivitas: "SELESAI",
          pelaku: adminVerifikator,
          keterangan: "Proses tindak lanjut dinyatakan selesai setelah pembayaran terverifikasi lunas.",
          referensiDokumen: nomorBukti || `VERIF-${verifId}`,
        });
      }
    });

    const updated = await dbGet("SELECT * FROM tindak_lanjut WHERE id = ?", [record.id]);
    res.json({
      success: true,
      message: "Hasil verifikasi pembayaran berhasil disimpan.",
      data: updated,
    });
  } catch (error) {
    console.error("Error verifikasi pembayaran:", error.message);
    res.status(500).json({ success: false, error: "Gagal menyimpan verifikasi pembayaran." });
  }
};

// 6. Tambah pelanggan aktif ke pemantauan tindak lanjut secara manual jika diperlukan Admin
exports.tambahDariPelanggan = async (req, res) => {
  try {
    await db.ready;
    const pelangganId = parsePositiveInt(req.body.pelanggan_id);
    if (!pelangganId || Number.isNaN(pelangganId)) {
      return res.status(400).json({ success: false, error: "pelanggan_id tidak valid." });
    }

    const pel = await dbGet("SELECT * FROM pelanggan WHERE id = ?", [pelangganId]);
    if (!pel) {
      return res.status(404).json({ success: false, error: "Pelanggan aktif tidak ditemukan." });
    }

    const keyNo = sanitizeText(pel.no_pelanggan, 80) || sanitizeText(pel.id_pelanggan, 80);
    if (!keyNo) {
      return res.status(400).json({
        success: false,
        error: "Pelanggan tidak memiliki nomor pelanggan atau ID pelanggan.",
      });
    }

    const adminPelaku = req.adminUser?.identity || "Admin";
    let tindakLanjutId = null;

    await withTransaction(async () => {
      const latest = await getEpisodeTerbaru(keyNo);
      const isClosed =
        latest &&
        (latest.status_tindak_lanjut === "selesai" ||
          latest.status_pembayaran === "lunas_terverifikasi");

      if (latest && !isClosed) {
        await dbRun(
          `UPDATE tindak_lanjut SET
            pelanggan_id = COALESCE(pelanggan_id, ?),
            id_pelanggan = COALESCE(NULLIF(TRIM(id_pelanggan), ''), ?),
            nama = CASE WHEN NULLIF(TRIM(nama), '') IS NULL OR nama = '-' THEN COALESCE(?, nama) ELSE nama END,
            alamat = COALESCE(NULLIF(TRIM(alamat), ''), ?),
            hp = COALESCE(NULLIF(TRIM(hp), ''), ?),
            bulan_tunggakan = COALESCE(bulan_tunggakan, ?),
            tagihan = COALESCE(tagihan, ?),
            denda = COALESCE(denda, ?),
            total_tunggakan = COALESCE(total_tunggakan, ?),
            updated_at = CURRENT_TIMESTAMP
           WHERE id = ?`,
          [
            pel.id,
            pel.id_pelanggan || null,
            pel.nama || null,
            pel.alamat || null,
            pel.hp || null,
            toNullableInt(pel.bulan),
            toNullableInt(pel.tagihan),
            toNullableInt(pel.denda),
            toNullableInt(pel.total),
            latest.id,
          ],
        );
        tindakLanjutId = latest.id;
        return;
      }

      const nextEpisode = latest ? Number(latest.episode_ke || 1) + 1 : 1;
      const ins = await dbRun(
        `INSERT INTO tindak_lanjut (
          pelanggan_id, no_pelanggan, episode_ke, id_pelanggan, nama, alamat, hp,
          bulan_tunggakan, tagihan, denda, total_tunggakan,
          hasil_pengiriman, status_pembayaran, status_tindak_lanjut,
          tanggal_tindakan_terakhir, catatan_terakhir
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'belum_dikirim', 'belum_diverifikasi', 'dalam_pemantauan', CURRENT_TIMESTAMP, 'Dimasukkan ke pemantauan tindak lanjut oleh Admin')`,
        [
          pel.id,
          keyNo,
          nextEpisode,
          pel.id_pelanggan || null,
          pel.nama || "-",
          pel.alamat || null,
          pel.hp || null,
          toNullableInt(pel.bulan),
          toNullableInt(pel.tagihan),
          toNullableInt(pel.denda),
          toNullableInt(pel.total),
        ],
      );
      tindakLanjutId = ins.lastID;

      await catatRiwayatTindakan({
        tindakLanjutId,
        noPelanggan: keyNo,
        jenisAktivitas: "MASUK_PEMANTAUAN",
        pelaku: adminPelaku,
        keterangan: "Pelanggan ditambahkan oleh Admin ke modul Status Tindak Lanjut.",
      });
    });

    const data = await dbGet("SELECT * FROM tindak_lanjut WHERE id = ?", [tindakLanjutId]);
    res.json({ success: true, data });
  } catch (error) {
    console.error("Error tambah ke tindak lanjut:", error.message);
    res.status(500).json({ success: false, error: "Gagal menambahkan ke monitoring tindak lanjut." });
  }
};

// 7. Unduh PDF dokumen resmi (SP1/SP2/SP3/Pemutusan Sementara/Berita Acara)
exports.downloadDokumenPdf = async (req, res) => {
  try {
    await db.ready;
    const dokumenId = parsePositiveInt(req.params.dokumenId);
    if (!dokumenId || Number.isNaN(dokumenId)) {
      return res.status(400).json({ success: false, error: "ID dokumen tidak valid." });
    }

    const dokumen = await dbGet("SELECT * FROM dokumen_tindak_lanjut WHERE id = ?", [dokumenId]);
    if (!dokumen) {
      return res.status(404).json({ success: false, error: "Dokumen tidak ditemukan." });
    }

    const tl = await dbGet("SELECT * FROM tindak_lanjut WHERE id = ?", [dokumen.tindak_lanjut_id]);
    const configMap = await getKonfigurasiMap();
    const pdfBuffer = await generateSuratPdf(dokumen, tl, configMap);

    const safeName = `${dokumen.kategori_dokumen}_${dokumen.no_pelanggan}_${dokumen.id}`
      .replace(/[^a-zA-Z0-9_-]/g, "_");

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `attachment; filename="${safeName}.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Error ekspor PDF dokumen:", error.message);
    res.status(500).json({ success: false, error: "Gagal membuat dokumen PDF." });
  }
};

// 8. Unduh file lampiran Berita Acara / Dokumen
exports.downloadLampiranDokumen = async (req, res) => {
  try {
    await db.ready;
    const dokumenId = parsePositiveInt(req.params.dokumenId);
    if (!dokumenId || Number.isNaN(dokumenId)) {
      return res.status(400).json({ success: false, error: "ID dokumen tidak valid." });
    }

    const dokumen = await dbGet("SELECT * FROM dokumen_tindak_lanjut WHERE id = ?", [dokumenId]);
    if (!dokumen || !dokumen.lampiran_path) {
      return res.status(404).json({ success: false, error: "Lampiran tidak ditemukan." });
    }

    const resolvedPath = path.resolve(DOKUMEN_UPLOAD_DIR, dokumen.lampiran_path);
    if (!resolvedPath.startsWith(DOKUMEN_UPLOAD_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({ success: false, error: "File lampiran tidak tersedia di server." });
    }

    if (dokumen.lampiran_mime) {
      res.setHeader("Content-Type", dokumen.lampiran_mime);
    }
    res.download(resolvedPath, dokumen.lampiran_nama_asli || dokumen.lampiran_path);
  } catch (error) {
    console.error("Error unduh lampiran:", error.message);
    res.status(500).json({ success: false, error: "Gagal mengunduh lampiran dokumen." });
  }
};

// 9. Konfigurasi aturan klasifikasi & template surat
exports.getKonfigurasi = async (_req, res) => {
  try {
    await db.ready;
    const rows = await dbAll("SELECT kunci, nilai, deskripsi, updated_by, updated_at FROM konfigurasi_tindak_lanjut ORDER BY id ASC");
    const map = {};
    for (const r of rows) map[r.kunci] = r.nilai;
    res.json({ success: true, data: map, items: rows });
  } catch (error) {
    console.error("Error mengambil konfigurasi:", error.message);
    res.status(500).json({ success: false, error: "Gagal mengambil konfigurasi." });
  }
};

exports.updateKonfigurasi = async (req, res) => {
  try {
    await db.ready;
    const updates = req.body || {};
    const batasBiasa = parsePositiveInt(updates.batas_himbauan_biasa_bulan);
    const minSp = parsePositiveInt(updates.min_bulan_kandidat_sp);
    const minPemutusan = parsePositiveInt(updates.min_bulan_kandidat_pemutusan);

    if (Number.isNaN(batasBiasa) || Number.isNaN(minSp) || Number.isNaN(minPemutusan)) {
      return res.status(400).json({
        success: false,
        error: "Ambang bulan konfigurasi harus berupa bilangan bulat positif.",
      });
    }

    if (batasBiasa && minSp && minSp <= batasBiasa) {
      return res.status(400).json({
        success: false,
        error: "Minimal bulan kandidat SP harus lebih besar dari batas himbauan biasa.",
      });
    }
    if (minSp && minPemutusan && minPemutusan < minSp) {
      return res.status(400).json({
        success: false,
        error: "Minimal bulan kandidat pemutusan tidak boleh lebih kecil dari kandidat SP.",
      });
    }

    const allowedKeys = [
      "batas_himbauan_biasa_bulan",
      "min_bulan_kandidat_sp",
      "min_bulan_kandidat_pemutusan",
      "kop_unit",
      "kop_alamat",
      "penandatangan_jabatan",
      "penandatangan_nama",
      "sop_terkonfirmasi",
    ];
    const adminPelaku = req.adminUser?.identity || "Admin";

    await withTransaction(async () => {
      for (const key of allowedKeys) {
        if (updates[key] !== undefined && updates[key] !== null) {
          const val =
            key === "sop_terkonfirmasi"
              ? String(Boolean(updates[key] === true || updates[key] === "true"))
              : String(updates[key]).trim().slice(0, 300);
          if (val !== "") {
            await dbRun(
              `UPDATE konfigurasi_tindak_lanjut
               SET nilai = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP
               WHERE kunci = ?`,
              [val, adminPelaku, key],
            );
          }
        }
      }
    });

    const configMap = await getKonfigurasiMap();
    res.json({
      success: true,
      message: "Konfigurasi tindak lanjut berhasil diperbarui.",
      data: configMap,
    });
  } catch (error) {
    console.error("Error memperbarui konfigurasi:", error.message);
    res.status(500).json({ success: false, error: "Gagal menyimpan konfigurasi." });
  }
};

// 10. Ekspor 6 jenis laporan ke Excel (.xlsx)
exports.eksporLaporan = async (req, res) => {
  try {
    await db.ready;
    const jenis = String(req.query.jenis || "monitoring_tindak_lanjut").trim().toLowerCase();
    const tanggalMulai =
      typeof req.query.tanggal_mulai === "string" ? req.query.tanggal_mulai.trim() : "";
    const tanggalAkhir =
      typeof req.query.tanggal_akhir === "string" ? req.query.tanggal_akhir.trim() : "";
    const statusFilter =
      typeof req.query.status === "string" ? req.query.status.trim().toLowerCase() : "";

    if (tanggalMulai && !isValidIsoDate(tanggalMulai)) {
      return res.status(400).json({ success: false, error: "Format tanggal_mulai tidak valid (YYYY-MM-DD)." });
    }
    if (tanggalAkhir && !isValidIsoDate(tanggalAkhir)) {
      return res.status(400).json({ success: false, error: "Format tanggal_akhir tidak valid (YYYY-MM-DD)." });
    }
    if (tanggalMulai && tanggalAkhir && tanggalMulai > tanggalAkhir) {
      return res.status(400).json({ success: false, error: "tanggal_mulai tidak boleh lebih besar dari tanggal_akhir." });
    }

    const configMap = await getKonfigurasiMap();
    let sheetName = "Laporan";
    let filePrefix = jenis;
    let exportRows = [];

    if (jenis === "riwayat_pengiriman") {
      sheetName = "Riwayat Pengiriman WA";
      const where = [];
      const params = [];
      if (statusFilter && statusFilter !== "semua") {
        if (statusFilter !== "berhasil" && statusFilter !== "gagal") {
          return res.status(400).json({ success: false, error: "Status pengiriman tidak valid." });
        }
        where.push("status = ?");
        params.push(statusFilter);
      }
      if (tanggalMulai) {
        where.push("DATE(tanggal) >= DATE(?)");
        params.push(tanggalMulai);
      }
      if (tanggalAkhir) {
        where.push("DATE(tanggal) <= DATE(?)");
        params.push(tanggalAkhir);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const rows = await dbAll(`SELECT * FROM pengiriman ${whereSql} ORDER BY tanggal DESC, id DESC`, params);

      exportRows = rows.map((r, idx) => ({
        No: idx + 1,
        "No. Pelanggan": r.no_pelanggan || "-",
        "ID Pelanggan": r.id_pelanggan || "-",
        "Nama Pelanggan": r.nama || "-",
        "No. WhatsApp": r.hp || "-",
        "Waktu Pengiriman": formatTanggalDisplay(r.tanggal),
        Status: r.status === "berhasil" ? "Berhasil (Diproses Server WA)" : "Gagal",
        "Keterangan Kegagalan": r.keterangan_gagal || "-",
      }));
    } else if (jenis === "monitoring_tindak_lanjut") {
      sheetName = "Monitoring Tindak Lanjut";
      const where = [];
      const params = [];
      if (statusFilter && statusFilter !== "semua") {
        if (VALID_STATUS_PEMBAYARAN.has(statusFilter)) {
          where.push("status_pembayaran = ?");
          params.push(statusFilter);
        } else if (VALID_STATUS_TINDAK_LANJUT.has(statusFilter)) {
          where.push("status_tindak_lanjut = ?");
          params.push(statusFilter);
        } else {
          return res.status(400).json({ success: false, error: "Filter status monitoring tidak valid." });
        }
      }
      if (tanggalMulai) {
        where.push("DATE(tanggal_himbauan) >= DATE(?)");
        params.push(tanggalMulai);
      }
      if (tanggalAkhir) {
        where.push("DATE(tanggal_himbauan) <= DATE(?)");
        params.push(tanggalAkhir);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const rows = await dbAll(
        `SELECT * FROM tindak_lanjut ${whereSql} ORDER BY COALESCE(tanggal_tindakan_terakhir, tanggal_himbauan) DESC`,
        params,
      );

      exportRows = rows.map((r, idx) => {
        const enriched = enrichMonitoringRow(r, configMap);
        return {
          No: idx + 1,
          "No. Pelanggan": r.no_pelanggan || "-",
          Episode: Number(r.episode_ke || 1),
          "Nama Pelanggan": r.nama || "-",
          Alamat: r.alamat || "-",
          "No. WhatsApp": r.hp || "-",
          "Bulan Tunggakan":
            r.bulan_tunggakan !== null && r.bulan_tunggakan !== undefined
              ? Number(r.bulan_tunggakan)
              : "Data belum tersedia",
          "Total Tunggakan (Rp)":
            r.total_tunggakan !== null && r.total_tunggakan !== undefined
              ? Number(r.total_tunggakan)
              : "Data belum tersedia",
          "Tanggal Himbauan": formatTanggalDisplay(r.tanggal_himbauan),
          "Hasil WA": r.hasil_pengiriman || "-",
          "Hari Setelah Himbauan": enriched.hari_setelah_himbauan ?? "-",
          "Kandidat Klasifikasi": enriched.klasifikasi_kandidat.label,
          "Status Pembayaran": LABEL_PEMBAYARAN[r.status_pembayaran] || "Belum Diverifikasi",
          "Status Tindak Lanjut": LABEL_TINDAK_LANJUT[r.status_tindak_lanjut] || r.status_tindak_lanjut,
          "Tanggal Tindakan Terakhir": formatTanggalDisplay(r.tanggal_tindakan_terakhir),
        };
      });
    } else if (jenis === "rekap_sp") {
      sheetName = "Rekap SP1 SP2 SP3";
      const where = ["d.kategori_dokumen IN ('sp1', 'sp2', 'sp3')"];
      const params = [];
      if (statusFilter && statusFilter !== "semua") {
        if (!["sp1", "sp2", "sp3"].includes(statusFilter)) {
          return res.status(400).json({ success: false, error: "Filter jenis SP harus sp1, sp2, atau sp3." });
        }
        where.push("d.kategori_dokumen = ?");
        params.push(statusFilter);
      }
      if (tanggalMulai) {
        where.push("DATE(d.tanggal_penerbitan) >= DATE(?)");
        params.push(tanggalMulai);
      }
      if (tanggalAkhir) {
        where.push("DATE(d.tanggal_penerbitan) <= DATE(?)");
        params.push(tanggalAkhir);
      }
      const rows = await dbAll(
        `SELECT d.*, tl.status_pembayaran
         FROM dokumen_tindak_lanjut d
         LEFT JOIN tindak_lanjut tl ON tl.id = d.tindak_lanjut_id
         WHERE ${where.join(" AND ")}
         ORDER BY d.tanggal_penerbitan DESC, d.id DESC`,
        params,
      );

      exportRows = rows.map((r, idx) => ({
        No: idx + 1,
        "Jenis SP": r.kategori_dokumen.toUpperCase(),
        "Nomor Surat": r.nomor_surat,
        "No. Pelanggan": r.no_pelanggan,
        "Nama Pelanggan": r.nama_pelanggan,
        "Tanggal Penerbitan": r.tanggal_penerbitan,
        "Tanggal Penyampaian": r.tanggal_penyampaian || "-",
        "Bulan Tunggakan":
          r.bulan_tunggakan !== null && r.bulan_tunggakan !== undefined
            ? Number(r.bulan_tunggakan)
            : "Data belum tersedia",
        "Nominal Tunggakan (Rp)":
          r.nominal_tunggakan !== null && r.nominal_tunggakan !== undefined
            ? Number(r.nominal_tunggakan)
            : "Data belum tersedia",
        "Status Pembayaran Saat Ini": LABEL_PEMBAYARAN[r.status_pembayaran] || "Belum Diverifikasi",
        "Admin Pencatat": r.admin_pencatat,
        Keterangan: r.keterangan || "-",
      }));
    } else if (jenis === "rekap_pemutusan_sementara") {
      sheetName = "Surat Pemutusan Sementara";
      const where = ["d.kategori_dokumen = 'surat_pemutusan_sementara'"];
      const params = [];
      if (statusFilter && statusFilter !== "semua") {
        if (!VALID_STATUS_PELAKSANAAN.has(statusFilter)) {
          return res.status(400).json({ success: false, error: "Filter status pelaksanaan tidak valid." });
        }
        where.push("d.status_pelaksanaan = ?");
        params.push(statusFilter);
      }
      if (tanggalMulai) {
        where.push("DATE(d.tanggal_penerbitan) >= DATE(?)");
        params.push(tanggalMulai);
      }
      if (tanggalAkhir) {
        where.push("DATE(d.tanggal_penerbitan) <= DATE(?)");
        params.push(tanggalAkhir);
      }
      const rows = await dbAll(
        `SELECT d.*, tl.status_pembayaran
         FROM dokumen_tindak_lanjut d
         LEFT JOIN tindak_lanjut tl ON tl.id = d.tindak_lanjut_id
         WHERE ${where.join(" AND ")}
         ORDER BY d.tanggal_penerbitan DESC, d.id DESC`,
        params,
      );

      exportRows = rows.map((r, idx) => ({
        No: idx + 1,
        "Nomor Surat": r.nomor_surat,
        "No. Surat Perintah": r.nomor_surat_perintah || "-",
        "No. Pelanggan": r.no_pelanggan,
        "Nama Pelanggan": r.nama_pelanggan,
        "Tanggal Penerbitan": r.tanggal_penerbitan,
        "Status Pelaksanaan": LABEL_PELAKSANAAN[r.status_pelaksanaan] || r.status_pelaksanaan || "-",
        "Alasan Ditunda/Dibatalkan": r.alasan_penundaan || "-",
        "Petugas Pelaksana": r.nama_petugas || "-",
        "Status Pembayaran": LABEL_PEMBAYARAN[r.status_pembayaran] || "Belum Diverifikasi",
        "Admin Pencatat": r.admin_pencatat,
        Keterangan: r.keterangan || "-",
      }));
    } else if (jenis === "rekap_berita_acara") {
      sheetName = "Berita Acara Tindakan";
      const where = ["d.kategori_dokumen = 'berita_acara'"];
      const params = [];
      if (statusFilter && statusFilter !== "semua") {
        if (!VALID_STATUS_PELAKSANAAN.has(statusFilter)) {
          return res.status(400).json({ success: false, error: "Filter status pelaksanaan tidak valid." });
        }
        where.push("d.status_pelaksanaan = ?");
        params.push(statusFilter);
      }
      if (tanggalMulai) {
        where.push("DATE(COALESCE(d.tanggal_pelaksanaan, d.tanggal_penerbitan)) >= DATE(?)");
        params.push(tanggalMulai);
      }
      if (tanggalAkhir) {
        where.push("DATE(COALESCE(d.tanggal_pelaksanaan, d.tanggal_penerbitan)) <= DATE(?)");
        params.push(tanggalAkhir);
      }
      const rows = await dbAll(
        `SELECT d.*, tl.status_pembayaran
         FROM dokumen_tindak_lanjut d
         LEFT JOIN tindak_lanjut tl ON tl.id = d.tindak_lanjut_id
         WHERE ${where.join(" AND ")}
         ORDER BY COALESCE(d.tanggal_pelaksanaan, d.tanggal_penerbitan) DESC, d.id DESC`,
        params,
      );

      exportRows = rows.map((r, idx) => ({
        No: idx + 1,
        "No. Berita Acara": r.nomor_berita_acara || r.nomor_surat,
        "No. Surat Perintah": r.nomor_surat_perintah || "-",
        "No. Pelanggan": r.no_pelanggan,
        "Nama Pelanggan": r.nama_pelanggan,
        "Tanggal Berita Acara": r.tanggal_penerbitan,
        "Tanggal Pelaksanaan": r.tanggal_pelaksanaan || "-",
        "Nama Petugas": r.nama_petugas || "-",
        "Status Pelaksanaan": LABEL_PELAKSANAAN[r.status_pelaksanaan] || r.status_pelaksanaan || "-",
        "Alasan Ditunda/Dibatalkan": r.alasan_penundaan || "-",
        "Lampiran File": r.lampiran_nama_asli || "-",
        "Status Pembayaran": LABEL_PEMBAYARAN[r.status_pembayaran] || "Belum Diverifikasi",
        "Admin Pencatat": r.admin_pencatat,
        Keterangan: r.keterangan || "-",
      }));
    } else if (jenis === "rekap_verifikasi_pembayaran") {
      sheetName = "Verifikasi Pembayaran";
      const where = [];
      const params = [];
      if (statusFilter && statusFilter !== "semua") {
        if (!VALID_STATUS_PEMBAYARAN.has(statusFilter)) {
          return res.status(400).json({ success: false, error: "Filter status pembayaran tidak valid." });
        }
        where.push("v.status_sesudahnya = ?");
        params.push(statusFilter);
      }
      if (tanggalMulai) {
        where.push("DATE(v.tanggal_pemeriksaan) >= DATE(?)");
        params.push(tanggalMulai);
      }
      if (tanggalAkhir) {
        where.push("DATE(v.tanggal_pemeriksaan) <= DATE(?)");
        params.push(tanggalAkhir);
      }
      const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
      const rows = await dbAll(
        `SELECT v.*, tl.nama, tl.total_tunggakan, tl.bulan_tunggakan
         FROM verifikasi_pembayaran v
         LEFT JOIN tindak_lanjut tl ON tl.id = v.tindak_lanjut_id
         ${whereSql}
         ORDER BY v.tanggal_pemeriksaan DESC, v.id DESC`,
        params,
      );

      exportRows = rows.map((r, idx) => ({
        No: idx + 1,
        "No. Pelanggan": r.no_pelanggan,
        "Nama Pelanggan": r.nama || "-",
        "Status Sebelumnya": LABEL_PEMBAYARAN[r.status_sebelumnya] || r.status_sebelumnya || "-",
        "Status Hasil Verifikasi": LABEL_PEMBAYARAN[r.status_sesudahnya] || r.status_sesudahnya,
        "Tanggal Pemeriksaan": formatTanggalDisplay(r.tanggal_pemeriksaan),
        "Sumber Pemeriksaan": r.sumber_pemeriksaan,
        "Nomor Bukti": r.nomor_bukti || "-",
        "Admin Verifikator": r.admin_verifikator,
        Keterangan: r.keterangan || "-",
      }));
    } else {
      return res.status(400).json({ success: false, error: "Jenis laporan tidak dikenal." });
    }

    const wb = XLSX.utils.book_new();
    const ws =
      exportRows.length > 0
        ? XLSX.utils.json_to_sheet(exportRows)
        : XLSX.utils.aoa_to_sheet([["Tidak ada data yang sesuai dengan filter laporan."]]);

    XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
    const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" });

    const todayStr = new Date().toISOString().slice(0, 10);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="laporan_${filePrefix}_${todayStr}.xlsx"`,
    );
    res.send(buffer);
  } catch (error) {
    console.error("Error ekspor laporan:", error.message);
    res.status(500).json({ success: false, error: "Gagal mengekspor laporan Excel." });
  }
};
