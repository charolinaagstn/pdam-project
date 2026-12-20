const { dbGet, dbAll, dbRun } = require("../database/db");

function cleanText(val, fallback = null) {
  if (val === undefined || val === null) return fallback;
  const str = String(val).trim();
  return str === "" ? fallback : str;
}

function toNullableInt(val) {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.round(num);
}

async function getKonfigurasiMap() {
  const rows = await dbAll("SELECT kunci, nilai, deskripsi, updated_by, updated_at FROM konfigurasi_tindak_lanjut");
  const map = {};
  for (const r of rows) {
    map[r.kunci] = r.nilai;
  }
  return map;
}

/**
 * Menghitung penanda kandidat klasifikasi berdasarkan konfigurasi yang tersimpan.
 * Aturan ini hanya berfungsi sebagai referensi kandidat (bukan penerbitan/pemutusan otomatis).
 * Membedakan data belum tersedia (NULL) dengan nilai 0.
 */
function evaluasiKandidat(bulanTunggakan, statusPembayaran, statusTindakLanjut, configMap) {
  if (statusPembayaran === "lunas_terverifikasi" || statusTindakLanjut === "selesai") {
    return {
      kode: "selesai",
      label: "Selesai / Lunas Terverifikasi",
    };
  }

  const bulan = toNullableInt(bulanTunggakan);
  if (bulan === null) {
    return {
      kode: "data_belum_tersedia",
      label: "Data Tunggakan Belum Tersedia",
    };
  }

  const batasBiasa = Number(configMap.batas_himbauan_biasa_bulan) || 2;
  const minSp = Number(configMap.min_bulan_kandidat_sp) || 3;
  const minPemutusan = Number(configMap.min_bulan_kandidat_pemutusan) || 4;

  if (bulan >= minPemutusan) {
    return {
      kode: "kandidat_pemutusan",
      label: "Kandidat Tindakan Lanjutan",
    };
  }
  if (bulan >= minSp) {
    return {
      kode: "kandidat_sp",
      label: "Kandidat Surat Peringatan",
    };
  }
  if (bulan >= 1 && bulan <= batasBiasa) {
    return {
      kode: "himbauan_biasa",
      label: "Himbauan Biasa",
    };
  }
  if (bulan === 0) {
    return {
      kode: "tanpa_tunggakan",
      label: "0 Bulan (Menunggu Verifikasi)",
    };
  }
  return {
    kode: "dalam_pemantauan",
    label: "Dalam Pemantauan",
  };
}

async function catatRiwayatTindakan({
  tindakLanjutId = null,
  noPelanggan,
  jenisAktivitas,
  pelaku = "Sistem",
  keterangan = null,
  referensiDokumen = null,
  metadata = null,
  tanggalAktivitas = null,
}) {
  if (!noPelanggan) return null;
  const res = await dbRun(
    `INSERT INTO riwayat_tindakan
      (tindak_lanjut_id, no_pelanggan, jenis_aktivitas, tanggal_aktivitas, pelaku, keterangan, referensi_dokumen, metadata_json)
     VALUES (?, ?, ?, COALESCE(?, CURRENT_TIMESTAMP), ?, ?, ?, ?)`,
    [
      tindakLanjutId,
      String(noPelanggan).trim(),
      jenisAktivitas,
      tanggalAktivitas,
      pelaku,
      cleanText(keterangan),
      cleanText(referensiDokumen),
      metadata ? JSON.stringify(metadata) : null,
    ],
  );
  return res.lastID;
}

/**
 * Mengambil episode tindak lanjut paling akhir berdasarkan no_pelanggan.
 */
async function getEpisodeTerbaru(noPelanggan) {
  return dbGet(
    `SELECT * FROM tindak_lanjut WHERE no_pelanggan = ? ORDER BY episode_ke DESC, id DESC LIMIT 1`,
    [noPelanggan],
  );
}

/**
 * Dipanggil setelah pengiriman WhatsApp dicatat di tabel pengiriman.
 * - Menyimpan snapshot identitas & tunggakan dari data pelanggan saat pengiriman dilakukan.
 * - Tidak membuat duplikasi monitoring untuk episode aktif yang sama (kirim ulang).
 * - Membuat episode baru hanya bila episode sebelumnya sudah selesai / lunas terverifikasi.
 * - Membedakan nilai 0 dan data kosong (NULL).
 */
async function sinkronkanTindakLanjutSetelahKirim({
  pengirimanId,
  pelangganData,
  status,
  keteranganGagal = null,
  pelaku = "Admin (WhatsApp Gateway)",
}) {
  const noPelanggan = cleanText(pelangganData?.no_pelanggan) || cleanText(pelangganData?.id_pelanggan);
  if (!noPelanggan) {
    return null;
  }

  const existing = await getEpisodeTerbaru(noPelanggan);

  const hasilLabel = status === "berhasil" ? "berhasil" : "gagal";
  const catatanWA =
    status === "berhasil"
      ? "Himbauan tunggakan diproses melalui WhatsApp Gateway"
      : `Percobaan pengiriman WhatsApp gagal: ${keteranganGagal || "-"}`;

  const bulanSnap = toNullableInt(pelangganData?.bulan);
  const tagihanSnap = toNullableInt(pelangganData?.tagihan);
  const dendaSnap = toNullableInt(pelangganData?.denda);
  const totalSnap = toNullableInt(pelangganData?.total);

  // Tentukan apakah membuat episode baru:
  // Hanya jika belum ada sama sekali, ATAU episode terakhir sudah selesai / lunas terverifikasi
  const isEpisodeSelesai =
    existing &&
    (existing.status_tindak_lanjut === "selesai" ||
      existing.status_pembayaran === "lunas_terverifikasi");

  let tindakLanjutId = null;

  if (!existing || isEpisodeSelesai) {
    const nextEpisode = existing ? (Number(existing.episode_ke) || 1) + 1 : 1;
    const ins = await dbRun(
      `INSERT INTO tindak_lanjut (
        pelanggan_id, pengiriman_id, no_pelanggan, episode_ke, id_pelanggan, nama, alamat, hp,
        bulan_tunggakan, tagihan, denda, total_tunggakan,
        tanggal_himbauan, hasil_pengiriman, keterangan_pengiriman,
        status_pembayaran, status_tindak_lanjut, tanggal_tindakan_terakhir, catatan_terakhir,
        sumber_upload_terakhir, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CASE WHEN ? = 'berhasil' THEN CURRENT_TIMESTAMP ELSE NULL END, ?, ?, 'belum_diverifikasi', 'dalam_pemantauan', CURRENT_TIMESTAMP, ?, ?, CURRENT_TIMESTAMP)`,
      [
        pelangganData?.id ?? null,
        pengirimanId ?? null,
        noPelanggan,
        nextEpisode,
        cleanText(pelangganData?.id_pelanggan),
        cleanText(pelangganData?.nama, "-"),
        cleanText(pelangganData?.alamat),
        cleanText(pelangganData?.hp),
        bulanSnap,
        tagihanSnap,
        dendaSnap,
        totalSnap,
        hasilLabel,
        hasilLabel,
        cleanText(keteranganGagal),
        catatanWA,
        cleanText(pelangganData?.sumber_upload),
      ],
    );
    tindakLanjutId = ins.lastID;
  } else {
    tindakLanjutId = existing.id;
    // Pada episode aktif yang sama: jangan buat baris baru & jangan timpa snapshot valid dengan NULL
    await dbRun(
      `UPDATE tindak_lanjut SET
        pelanggan_id = COALESCE(?, pelanggan_id),
        pengiriman_id = ?,
        id_pelanggan = COALESCE(?, id_pelanggan),
        nama = COALESCE(?, nama),
        alamat = COALESCE(?, alamat),
        hp = COALESCE(?, hp),
        bulan_tunggakan = COALESCE(?, bulan_tunggakan),
        tagihan = COALESCE(?, tagihan),
        denda = COALESCE(?, denda),
        total_tunggakan = COALESCE(?, total_tunggakan),
        tanggal_himbauan = CASE
          WHEN ? = 'berhasil' THEN CURRENT_TIMESTAMP
          ELSE tanggal_himbauan
        END,
        hasil_pengiriman = ?,
        keterangan_pengiriman = ?,
        tanggal_tindakan_terakhir = CURRENT_TIMESTAMP,
        catatan_terakhir = ?,
        sumber_upload_terakhir = COALESCE(?, sumber_upload_terakhir),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      [
        pelangganData?.id ?? null,
        pengirimanId ?? null,
        cleanText(pelangganData?.id_pelanggan),
        cleanText(pelangganData?.nama),
        cleanText(pelangganData?.alamat),
        cleanText(pelangganData?.hp),
        bulanSnap,
        tagihanSnap,
        dendaSnap,
        totalSnap,
        hasilLabel,
        hasilLabel,
        cleanText(keteranganGagal),
        catatanWA,
        cleanText(pelangganData?.sumber_upload),
        existing.id,
      ],
    );
  }

  await catatRiwayatTindakan({
    tindakLanjutId,
    noPelanggan,
    jenisAktivitas: status === "berhasil" ? "HIMBAUAN_WA_BERHASIL" : "HIMBAUAN_WA_GAGAL",
    pelaku,
    keterangan: catatanWA,
    referensiDokumen: pengirimanId ? `WA-${pengirimanId}` : null,
    metadata: {
      hp: cleanText(pelangganData?.hp),
      bulan: bulanSnap,
      total: totalSnap,
    },
  });

  return tindakLanjutId;
}

/**
 * Dipanggil saat upload Excel agar episode monitoring aktif yang belum selesai tetap sinkron
 * dengan snapshot tunggakan terbaru, tanpa mengubah status pembayaran atau menghapus riwayat.
 */
async function sinkronkanSnapshotDariUpload({
  pelangganId,
  noPelanggan,
  idPelanggan,
  nama,
  alamat,
  hp,
  bulan,
  tagihan,
  denda,
  total,
  sumberUpload,
  adminPengupload,
}) {
  const keyNo = cleanText(noPelanggan) || cleanText(idPelanggan);
  if (!keyNo) return null;

  const existing = await getEpisodeTerbaru(keyNo);
  if (!existing) {
    return null;
  }

  // Jika episode terakhir sudah selesai/lunas, jangan menimpa episode lama;
  // episode baru akan dibuat saat himbauan baru dikirim atau saat Admin klik Pantau.
  if (
    existing.status_tindak_lanjut === "selesai" ||
    existing.status_pembayaran === "lunas_terverifikasi"
  ) {
    return existing.id;
  }

  const bulanSnap = toNullableInt(bulan);
  const tagihanSnap = toNullableInt(tagihan);
  const dendaSnap = toNullableInt(denda);
  const totalSnap = toNullableInt(total);

  await dbRun(
    `UPDATE tindak_lanjut SET
      pelanggan_id = ?,
      id_pelanggan = COALESCE(?, id_pelanggan),
      nama = COALESCE(?, nama),
      alamat = COALESCE(?, alamat),
      hp = COALESCE(?, hp),
      bulan_tunggakan = COALESCE(?, bulan_tunggakan),
      tagihan = COALESCE(?, tagihan),
      denda = COALESCE(?, denda),
      total_tunggakan = COALESCE(?, total_tunggakan),
      sumber_upload_terakhir = COALESCE(?, sumber_upload_terakhir),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`,
    [
      pelangganId,
      cleanText(idPelanggan),
      cleanText(nama),
      cleanText(alamat),
      cleanText(hp),
      bulanSnap,
      tagihanSnap,
      dendaSnap,
      totalSnap,
      cleanText(sumberUpload),
      existing.id,
    ],
  );

  const infoNominal =
    totalSnap !== null ? `Rp ${totalSnap.toLocaleString("id-ID")}` : "Data nominal belum tersedia";
  const infoBulan =
    bulanSnap !== null ? `${bulanSnap} bulan` : "Data bulan belum tersedia";

  await catatRiwayatTindakan({
    tindakLanjutId: existing.id,
    noPelanggan: keyNo,
    jenisAktivitas: "IMPORT_EXCEL",
    pelaku: adminPengupload || "Admin",
    keterangan: `Data tunggakan diperbarui dari upload Excel (${sumberUpload || "Excel"}): ${infoBulan}, ${infoNominal}. Status pembayaran tidak diubah otomatis.`,
    referensiDokumen: sumberUpload || null,
  });

  return existing.id;
}

module.exports = {
  toNullableInt,
  getKonfigurasiMap,
  evaluasiKandidat,
  catatRiwayatTindakan,
  getEpisodeTerbaru,
  sinkronkanTindakLanjutSetelahKirim,
  sinkronkanSnapshotDariUpload,
};
