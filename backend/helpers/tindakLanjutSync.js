const { dbGet, dbAll, dbRun } = require("../database/db");

function cleanText(val, fallback = null) {
  if (val === undefined || val === null) return fallback;
  const str = String(val).trim();
  return str === "" ? fallback : str;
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
 */
function evaluasiKandidat(bulanTunggakan, statusPembayaran, statusTindakLanjut, configMap) {
  const bulan = Number(bulanTunggakan) || 0;
  const batasBiasa = Number(configMap.batas_himbauan_biasa_bulan) || 2;
  const minSp = Number(configMap.min_bulan_kandidat_sp) || 3;
  const minPemutusan = Number(configMap.min_bulan_kandidat_pemutusan) || 4;

  if (statusPembayaran === "lunas_terverifikasi" || statusTindakLanjut === "selesai") {
    return {
      kode: "selesai",
      label: "Selesai / Lunas Terverifikasi",
    };
  }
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
 * Dipanggil setelah pengiriman WhatsApp dicatat di tabel pengiriman.
 * Membuat atau memperbarui baris tindak_lanjut tanpa menghapus riwayat SP/BA/verifikasi sebelumnya.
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

  const existing = await dbGet(
    "SELECT * FROM tindak_lanjut WHERE no_pelanggan = ?",
    [noPelanggan],
  );

  const hasilLabel = status === "berhasil" ? "berhasil" : "gagal";
  const catatanWA =
    status === "berhasil"
      ? "Himbauan tunggakan diproses melalui WhatsApp Gateway"
      : `Percobaan pengiriman WhatsApp gagal: ${keteranganGagal || "-"}`;

  let tindakLanjutId = existing?.id || null;

  if (!existing) {
    const ins = await dbRun(
      `INSERT INTO tindak_lanjut (
        pelanggan_id, pengiriman_id, no_pelanggan, id_pelanggan, nama, alamat, hp,
        bulan_tunggakan, tagihan, denda, total_tunggakan,
        tanggal_himbauan, hasil_pengiriman, keterangan_pengiriman,
        status_pembayaran, status_tindak_lanjut, tanggal_tindakan_terakhir, catatan_terakhir,
        updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, ?, ?, 'belum_diverifikasi', 'dalam_pemantauan', CURRENT_TIMESTAMP, ?, CURRENT_TIMESTAMP)`,
      [
        pelangganData?.id ?? null,
        pengirimanId ?? null,
        noPelanggan,
        cleanText(pelangganData?.id_pelanggan),
        cleanText(pelangganData?.nama, "-"),
        cleanText(pelangganData?.alamat),
        cleanText(pelangganData?.hp),
        Number(pelangganData?.bulan) || 0,
        Number(pelangganData?.tagihan) || 0,
        Number(pelangganData?.denda) || 0,
        Number(pelangganData?.total) || 0,
        hasilLabel,
        cleanText(keteranganGagal),
        catatanWA,
      ],
    );
    tindakLanjutId = ins.lastID;
  } else {
    await dbRun(
      `UPDATE tindak_lanjut SET
        pelanggan_id = COALESCE(?, pelanggan_id),
        pengiriman_id = ?,
        id_pelanggan = COALESCE(?, id_pelanggan),
        nama = COALESCE(?, nama),
        alamat = COALESCE(?, alamat),
        hp = COALESCE(?, hp),
        bulan_tunggakan = ?,
        tagihan = ?,
        denda = ?,
        total_tunggakan = ?,
        tanggal_himbauan = CURRENT_TIMESTAMP,
        hasil_pengiriman = ?,
        keterangan_pengiriman = ?,
        tanggal_tindakan_terakhir = CURRENT_TIMESTAMP,
        catatan_terakhir = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?`,
      [
        pelangganData?.id ?? null,
        pengirimanId ?? null,
        cleanText(pelangganData?.id_pelanggan),
        cleanText(pelangganData?.nama),
        cleanText(pelangganData?.alamat),
        cleanText(pelangganData?.hp),
        Number(pelangganData?.bulan) ?? existing.bulan_tunggakan,
        Number(pelangganData?.tagihan) ?? existing.tagihan,
        Number(pelangganData?.denda) ?? existing.denda,
        Number(pelangganData?.total) ?? existing.total_tunggakan,
        hasilLabel,
        cleanText(keteranganGagal),
        catatanWA,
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
      bulan: Number(pelangganData?.bulan) || 0,
      total: Number(pelangganData?.total) || 0,
    },
  });

  return tindakLanjutId;
}

/**
 * Dipanggil saat upload Excel agar data pelanggan yang sudah dipantau tetap sinkron
 * dengan tunggakan terbaru, tanpa mengubah status pembayaran atau menghapus riwayat.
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

  const existing = await dbGet(
    "SELECT * FROM tindak_lanjut WHERE no_pelanggan = ?",
    [keyNo],
  );
  if (!existing) {
    return null;
  }

  await dbRun(
    `UPDATE tindak_lanjut SET
      pelanggan_id = ?,
      id_pelanggan = COALESCE(?, id_pelanggan),
      nama = ?,
      alamat = ?,
      hp = COALESCE(?, hp),
      bulan_tunggakan = ?,
      tagihan = ?,
      denda = ?,
      total_tunggakan = ?,
      sumber_upload_terakhir = ?,
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?`,
    [
      pelangganId,
      cleanText(idPelanggan),
      cleanText(nama, existing.nama),
      cleanText(alamat, existing.alamat),
      cleanText(hp),
      Number(bulan) || 0,
      Number(tagihan) || 0,
      Number(denda) || 0,
      Number(total) || 0,
      cleanText(sumberUpload),
      existing.id,
    ],
  );

  await catatRiwayatTindakan({
    tindakLanjutId: existing.id,
    noPelanggan: keyNo,
    jenisAktivitas: "IMPORT_EXCEL",
    pelaku: adminPengupload || "Admin",
    keterangan: `Data tunggakan diperbarui dari upload Excel (${sumberUpload || "Excel"}): ${bulan} bulan, Rp ${Number(total || 0).toLocaleString("id-ID")}. Status pembayaran tidak diubah otomatis.`,
    referensiDokumen: sumberUpload || null,
  });

  return existing.id;
}

module.exports = {
  getKonfigurasiMap,
  evaluasiKandidat,
  catatRiwayatTindakan,
  sinkronkanTindakLanjutSetelahKirim,
  sinkronkanSnapshotDariUpload,
};
