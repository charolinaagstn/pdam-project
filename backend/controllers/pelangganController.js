const XLSX = require("xlsx");
const db = require("../database/db");

function cleanExcelString(val) {
    if (val == null) return '';
    let s = String(val).trim();
    // Hapus .0 di akhir yang muncul karena Excel membaca angka sebagai float
    if (s.endsWith('.0')) s = s.slice(0, -2);
    return s;
}

function formatNomor(nomor) {
    if (!nomor) return null;
    nomor = nomor.toString().replace(/\D/g, "");
    if (!nomor) return null;
    if (nomor.startsWith("08")) return "62" + nomor.slice(1);
    if (nomor.startsWith("8")) return "62" + nomor;
    if (nomor.startsWith("62")) return nomor;
    return null;
}

exports.uploadExcel = (req, res) => {
    try {
        const workbook = XLSX.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        let count = 0;

        for (let i = 0; i < data.length; i++) {
            const row = data[i];

            if (!row || !row[3]) continue;

            // ambil nomor HP dari kolom J atau K
            let hpRaw = row[9] || row[10];
            let hp = formatNomor(hpRaw);

            if (!hp) continue; // skip kalau tidak ada nomor

            // Bersihkan total: hapus spasi, titik ribuan, koma trailing
            let totalRaw = row[8];
            let totalClean = 0;
            if (totalRaw != null) {
                const s = String(totalRaw).trim().replace(/\./g, "").replace(/,\s*$/, "");
                totalClean = parseInt(s, 10) || 0;
            }

            db.run(
                `INSERT INTO pelanggan 
                (no_pelanggan, id_pelanggan, nama, alamat, bulan, total, hp)
                VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [
                    cleanExcelString(row[1]),
                    cleanExcelString(row[2]),
                    row[3],
                    row[4],
                    Number(row[5]) || 0,
                    totalClean,
                    hp
                ]
            );

            count++;
        }

        res.json({
            success: true,
            jumlah: count
        });

    } catch (error) {
        console.log(error);
        res.json({
            success: false,
            error: error.message
        });
    }
};

// Ambil semua data pelanggan beserta status pengiriman terakhir
exports.getPelanggan = (req, res) => {
  const query = `
    SELECT 
      p.*,
      k.status AS status_pengiriman,
      k.tanggal AS tanggal_pengiriman
    FROM pelanggan p
    LEFT JOIN (
      SELECT pelanggan_id, status, tanggal,
        ROW_NUMBER() OVER (PARTITION BY pelanggan_id ORDER BY tanggal DESC) AS rn
      FROM pengiriman
      WHERE pelanggan_id IS NOT NULL
    ) k ON k.pelanggan_id = p.id AND k.rn = 1
    ORDER BY p.id ASC
  `;

  db.all(query, [], (err, rows) => {
    if (err) return res.json({ error: err.message });
    res.json(rows || []);
  });
};
