const db = require("../database/db");
const { dbAll, dbGet } = db;
const { toNullableInt } = require("../helpers/tindakLanjutSync");

// Parse total yang tersimpan sebagai text format Indonesia ("462.277,") atau angka nullable
function parseTotal(val) {
  if (val === null || val === undefined) return null;
  if (typeof val === "number") return Number.isFinite(val) ? Math.round(val) : null;
  const raw = String(val).trim();
  if (raw === "") return null;
  const cleaned = raw.replace(/\./g, "").replace(/,\s*$/, "");
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? null : num;
}

function bersihkanData(rows) {
  return rows.map((row) => ({
    ...row,
    total: parseTotal(row.total),
    bulan: toNullableInt(row.bulan),
  }));
}

exports.getDashboard = async (req, res) => {
  try {
    await db.ready;
    const today = new Date().toISOString().split("T")[0];

    const [pelangganHariIni, tunggakan, tlSummary, kirimSummary, recentMonitoring] =
      await Promise.all([
        dbAll(
          `SELECT * FROM pelanggan WHERE DATE(created_at) = ? ORDER BY id DESC`,
          [today],
        ),
        dbAll(
          `SELECT * FROM pelanggan ORDER BY COALESCE(total, -1) DESC, COALESCE(bulan, -1) DESC, id DESC`,
        ),
        dbGet(
          `SELECT
            COUNT(*) AS totalMonitoring,
            COUNT(DISTINCT CASE WHEN hasil_pengiriman = 'berhasil' THEN no_pelanggan END) AS totalPelangganDihimbau,
            SUM(CASE WHEN hasil_pengiriman = 'gagal' THEN 1 ELSE 0 END) AS totalMonitoringGagalKirim,
            SUM(CASE WHEN status_pembayaran != 'lunas_terverifikasi' AND status_tindak_lanjut != 'selesai' THEN 1 ELSE 0 END) AS totalDalamPemantauan,
            SUM(CASE WHEN status_pembayaran = 'lunas_terverifikasi' OR status_tindak_lanjut = 'selesai' THEN 1 ELSE 0 END) AS totalSelesaiAtauLunas,
            SUM(CASE WHEN bulan_tunggakan IS NULL OR total_tunggakan IS NULL THEN 1 ELSE 0 END) AS totalDataKosong
          FROM tindak_lanjut`,
        ),
        dbGet(
          `SELECT
            COUNT(*) AS totalRiwayatPengiriman,
            SUM(CASE WHEN status = 'berhasil' THEN 1 ELSE 0 END) AS totalPengirimanBerhasil,
            SUM(CASE WHEN status = 'gagal' THEN 1 ELSE 0 END) AS totalPengirimanGagal
          FROM pengiriman`,
        ),
        dbAll(
          `SELECT
            id, no_pelanggan, id_pelanggan, nama, alamat, hp,
            episode_ke, bulan_tunggakan, total_tunggakan,
            tanggal_himbauan, hasil_pengiriman, status_pembayaran,
            status_tindak_lanjut, tanggal_tindakan_terakhir
          FROM tindak_lanjut
          ORDER BY COALESCE(tanggal_tindakan_terakhir, tanggal_himbauan, updated_at) DESC, id DESC
          LIMIT 8`,
        ),
      ]);

    res.json({
      pelangganHariIni: bersihkanData(pelangganHariIni),
      tunggakan: bersihkanData(tunggakan),
      monitoringSummary: {
        totalMonitoring: Number(tlSummary?.totalMonitoring || 0),
        totalPelangganDihimbau: Number(tlSummary?.totalPelangganDihimbau || 0),
        totalPengirimanBerhasil: Number(kirimSummary?.totalPengirimanBerhasil || 0),
        totalPengirimanGagal: Number(kirimSummary?.totalPengirimanGagal || 0),
        totalRiwayatPengiriman: Number(kirimSummary?.totalRiwayatPengiriman || 0),
        totalDalamPemantauan: Number(tlSummary?.totalDalamPemantauan || 0),
        totalSelesaiAtauLunas: Number(tlSummary?.totalSelesaiAtauLunas || 0),
        totalMonitoringGagalKirim: Number(tlSummary?.totalMonitoringGagalKirim || 0),
        totalDataKosong: Number(tlSummary?.totalDataKosong || 0),
      },
      recentMonitoring: recentMonitoring.map((r) => ({
        ...r,
        episode_ke: Number(r.episode_ke || 1),
        bulan_tunggakan: toNullableInt(r.bulan_tunggakan),
        total_tunggakan: toNullableInt(r.total_tunggakan),
      })),
    });
  } catch (err) {
    console.error("Error getDashboard:", err.message);
    res.status(500).json({ error: err.message });
  }
};

exports.getProgress = (req, res) => {
  const progressState = require("../progressState");
  res.json(progressState.getState());
};
