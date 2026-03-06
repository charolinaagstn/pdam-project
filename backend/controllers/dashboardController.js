const db = require("../database/db");

// Parse total yang tersimpan sebagai text format Indonesia ("462.277,") ke integer
function parseTotal(val) {
  if (val == null) return 0;
  if (typeof val === "number") return val;
  // Hapus spasi, hapus titik (pemisah ribuan), hapus koma trailing
  const cleaned = String(val).trim().replace(/\./g, "").replace(/,\s*$/, "");
  const num = parseInt(cleaned, 10);
  return isNaN(num) ? 0 : num;
}

function bersihkanData(rows) {
  return rows.map((row) => ({
    ...row,
    total: parseTotal(row.total),
    bulan: Number(row.bulan) || 0,
  }));
}

exports.getDashboard = (req, res) => {
  const today = new Date().toISOString().split("T")[0];

  const queryHariIni = `
        SELECT * FROM pelanggan
        WHERE DATE(created_at) = ?
    `;

  const queryTunggakan = `
        SELECT * FROM pelanggan
        ORDER BY total DESC
    `;

  db.all(queryHariIni, [today], (err, pelangganHariIni) => {
    if (err) return res.json({ error: err.message });

    db.all(queryTunggakan, [], (err2, tunggakan) => {
      if (err2) return res.json({ error: err2.message });

      res.json({
        pelangganHariIni: bersihkanData(pelangganHariIni),
        tunggakan: bersihkanData(tunggakan),
      });
    });
  });
};

exports.getProgress = (req, res) => {
    const progressState = require("../progressState");
    res.json(progressState.getState());
};
