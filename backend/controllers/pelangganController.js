const XLSX = require("xlsx");
const db = require("../database/db");
const client = require("../whatsapp/client");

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

function cleanNominal(val) {
    if (val == null) return 0;
    const s = String(val).trim().replace(/\./g, "").replace(/,\s*$/, "");
    return parseInt(s, 10) || 0;
}

// Helper: cek apakah nomor terdaftar di WhatsApp
async function cekWhatsApp(nomor) {
    try {
        if (!client || !client.info) return null; // client belum siap
        const numberId = await client.getNumberId(nomor + "@c.us");
        return !!numberId;
    } catch {
        return null; // gagal cek, anggap unknown
    }
}

// Helper: pilih nomor HP terbaik dari 2 kolom Excel
// Prioritas: nomor yang terdaftar di WhatsApp
async function pilihNomorHP(hp1Raw, hp2Raw) {
    const hp1 = formatNomor(hp1Raw);
    const hp2 = formatNomor(hp2Raw);

    // Keduanya kosong
    if (!hp1 && !hp2) return null;

    // Hanya satu yang ada
    if (hp1 && !hp2) return hp1;
    if (!hp1 && hp2) return hp2;

    // Keduanya ada — cek WhatsApp jika client siap
    const waReady = !!(client && client.info);
    if (!waReady) return hp1; // fallback: ambil yang pertama

    const hp1Terdaftar = await cekWhatsApp(hp1);
    if (hp1Terdaftar === true) return hp1;

    const hp2Terdaftar = await cekWhatsApp(hp2);
    if (hp2Terdaftar === true) return hp2;

    // Tidak ada yang terdaftar, tetap simpan hp1
    return hp1;
}

// Helper: promisify db.get
function dbGet(sql, params) {
    return new Promise((resolve, reject) => {
        db.get(sql, params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });
}

// Helper: promisify db.run
function dbRun(sql, params) {
    return new Promise((resolve, reject) => {
        db.run(sql, params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });
}

exports.uploadExcel = async (req, res) => {
    try {
        const workbook = XLSX.readFile(req.file.path);
        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        let countBaru = 0;
        let countDuplikat = 0;
        let countSkip = 0;

        for (let i = 0; i < data.length; i++) {
            const row = data[i];

            // Skip baris kosong atau tanpa nama
            if (!row || !row[3]) {
                countSkip++;
                continue;
            }

            // Mapping sesuai header Excel:
            // 0=No, 1=id_pelanggan, 2=no_pelanggan, 3=nama, 4=alamat,
            // 5=bulan, 6=tagihan, 7=denda, 8=total, 9=nohp1, 10=nohp2
            const id_pelanggan = cleanExcelString(row[1]);
            const no_pelanggan = cleanExcelString(row[2]);
            const nama = String(row[3] || '').trim();
            const alamat = String(row[4] || '').trim();
            const bulan = Number(row[5]) || 0;
            const tagihan = cleanNominal(row[6]);
            const denda = cleanNominal(row[7]);
            const total = cleanNominal(row[8]);

            // Smart HP: cek kedua kolom, prioritas nomor yang terdaftar di WhatsApp
            const hp = await pilihNomorHP(row[9], row[10]);

            // Cek duplikasi sebelum insert
            try {
                const existing = await dbGet(
                    `SELECT id FROM pelanggan WHERE
                        id_pelanggan = ? AND no_pelanggan = ? AND nama = ? AND alamat = ? AND
                        bulan = ? AND tagihan = ? AND denda = ? AND total = ? AND
                        (hp = ? OR (hp IS NULL AND ? IS NULL))`,
                    [id_pelanggan, no_pelanggan, nama, alamat, bulan, tagihan, denda, total, hp, hp]
                );

                if (existing) {
                    countDuplikat++;
                    continue;
                }

                await dbRun(
                    `INSERT INTO pelanggan
                    (id_pelanggan, no_pelanggan, nama, alamat, bulan, tagihan, denda, total, hp)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [id_pelanggan, no_pelanggan, nama, alamat, bulan, tagihan, denda, total, hp]
                );
                countBaru++;
            } catch (dbErr) {
                console.error(`Error proses baris ${i}:`, dbErr.message);
            }
        }

        res.json({
            success: true,
            jumlah: countBaru,
            duplikat: countDuplikat,
            dilewati: countSkip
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
      k.tanggal AS tanggal_pengiriman,
      k.keterangan_gagal
    FROM pelanggan p
    LEFT JOIN (
      SELECT pelanggan_id, status, tanggal, keterangan_gagal,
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

// Hapus semua data pelanggan aktif tanpa menghapus riwayat pengiriman
exports.hapusSemua = async (req, res) => {
  try {
    await db.ready;
    await dbRun("BEGIN TRANSACTION", []);
    try {
      await dbRun(
        "UPDATE pengiriman SET pelanggan_id = NULL WHERE pelanggan_id IN (SELECT id FROM pelanggan)",
        [],
      );
      await dbRun("DELETE FROM pelanggan", []);
      await dbRun("COMMIT", []);
      res.json({
        success: true,
        message: "Data pelanggan aktif berhasil dihapus. Riwayat pengiriman tetap tersimpan.",
      });
    } catch (txError) {
      await dbRun("ROLLBACK", []).catch((rbError) => {
        console.error("Gagal rollback transaksi hapusSemua:", rbError.message);
      });
      throw txError;
    }
  } catch (error) {
    console.error("Error hapus data:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};
