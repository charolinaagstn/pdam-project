const XLSX = require("xlsx");
const db = require("../database/db");
const client = require("../whatsapp/client");
const { sinkronkanSnapshotDariUpload } = require("../helpers/tindakLanjutSync");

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

function isHeaderRow(row) {
    const col1 = String(row[1] || "").trim().toLowerCase();
    const col2 = String(row[2] || "").trim().toLowerCase();
    const col3 = String(row[3] || "").trim().toLowerCase();
    return (
        col3 === "nama" ||
        col3 === "nama pelanggan" ||
        col2 === "no_pelanggan" ||
        col2 === "no pelanggan" ||
        col2 === "no sl" ||
        col1 === "id_pelanggan"
    );
}

function parseNonNegativeInt(val) {
    if (val == null || String(val).trim() === "") return null;
    if (typeof val === "number") {
        if (!Number.isFinite(val) || val < 0) return NaN;
        return Math.round(val);
    }
    const cleaned = String(val).trim().replace(/\./g, "").replace(/,\s*$/, "");
    if (!/^-?\d+$/.test(cleaned)) return NaN;
    const num = parseInt(cleaned, 10);
    return num >= 0 ? num : NaN;
}

exports.uploadExcel = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({
            success: false,
            error: "File Excel wajib diunggah.",
        });
    }

    try {
        await db.ready;
        const workbook = XLSX.readFile(req.file.path);
        const firstSheetName = workbook.SheetNames && workbook.SheetNames[0];
        if (!firstSheetName) {
            return res.status(400).json({
                success: false,
                error: "File Excel tidak memiliki sheet yang dapat dibaca.",
            });
        }

        const sheet = workbook.Sheets[firstSheetName];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });
        const sumberUpload = req.file.originalname || req.file.filename || "upload.xlsx";
        const adminPengupload = req.adminUser?.identity || "Admin";

        let countBaru = 0;
        let countDiperbarui = 0;
        let countDuplikat = 0;
        let countTidakValid = 0;
        let countPerluPemeriksaan = 0;
        let countSkip = 0;

        // Pra-proses dan pilih nomor HP sebelum memulai transaksi database agar transaksi berjalan cepat
        const preparedRows = [];
        for (let i = 0; i < data.length; i++) {
            const row = data[i];

            if (!row || row.every((cell) => cell == null || String(cell).trim() === "")) {
                countSkip++;
                continue;
            }

            if (i === 0 && isHeaderRow(row)) {
                countSkip++;
                continue;
            }

            // Mapping sesuai format Excel PDAM:
            // 0=No, 1=id_pelanggan, 2=no_pelanggan, 3=nama, 4=alamat,
            // 5=bulan, 6=tagihan, 7=denda, 8=total, 9=nohp1, 10=nohp2
            const id_pelanggan = cleanExcelString(row[1]);
            const no_pelanggan = cleanExcelString(row[2]);
            const nama = String(row[3] || "").trim();
            const alamat = String(row[4] || "").trim();
            const bulan = parseNonNegativeInt(row[5]);
            const tagihan = parseNonNegativeInt(row[6]);
            const denda = parseNonNegativeInt(row[7]);
            const total = parseNonNegativeInt(row[8]);

            if (
                !nama ||
                (!no_pelanggan && !id_pelanggan) ||
                Number.isNaN(bulan) ||
                Number.isNaN(tagihan) ||
                Number.isNaN(denda) ||
                Number.isNaN(total)
            ) {
                countTidakValid++;
                countSkip++;
                continue;
            }

            const hp = await pilihNomorHP(row[9], row[10]);
            const perluCek = !hp || !no_pelanggan || bulan === null || total === null;
            if (perluCek) {
                countPerluPemeriksaan++;
            }

            preparedRows.push({
                id_pelanggan,
                no_pelanggan: no_pelanggan || id_pelanggan,
                nama,
                alamat,
                bulan,
                tagihan,
                denda,
                total,
                hp,
            });
        }

        let uploadLogId = null;

        await db.withTransaction(async () => {
            for (const item of preparedRows) {
                const existing = await dbGet(
                    `SELECT * FROM pelanggan
                     WHERE (no_pelanggan = ? AND no_pelanggan != '')
                        OR (id_pelanggan = ? AND id_pelanggan != '' AND (? = '' OR no_pelanggan = ''))
                     ORDER BY id DESC LIMIT 1`,
                    [item.no_pelanggan, item.id_pelanggan, item.no_pelanggan]
                );

                if (existing) {
                    const existingBulan = existing.bulan === null || existing.bulan === undefined ? null : Number(existing.bulan);
                    const existingTagihan = existing.tagihan === null || existing.tagihan === undefined ? null : Number(existing.tagihan);
                    const existingDenda = existing.denda === null || existing.denda === undefined ? null : Number(existing.denda);
                    const existingTotal = existing.total === null || existing.total === undefined ? null : Number(existing.total);

                    const isIdentical =
                        (existing.id_pelanggan || "") === item.id_pelanggan &&
                        (existing.no_pelanggan || "") === item.no_pelanggan &&
                        (existing.nama || "") === item.nama &&
                        (existing.alamat || "") === item.alamat &&
                        existingBulan === item.bulan &&
                        existingTagihan === item.tagihan &&
                        existingDenda === item.denda &&
                        existingTotal === item.total &&
                        (existing.hp || null) === (item.hp || null);

                    if (isIdentical) {
                        countDuplikat++;
                        continue;
                    }

                    await dbRun(
                        `UPDATE pelanggan SET
                            id_pelanggan = ?,
                            no_pelanggan = ?,
                            nama = ?,
                            alamat = ?,
                            bulan = ?,
                            tagihan = ?,
                            denda = ?,
                            total = ?,
                            hp = ?,
                            sumber_upload = ?,
                            updated_at = CURRENT_TIMESTAMP
                         WHERE id = ?`,
                        [
                            item.id_pelanggan,
                            item.no_pelanggan,
                            item.nama,
                            item.alamat,
                            item.bulan,
                            item.tagihan,
                            item.denda,
                            item.total,
                            item.hp,
                            sumberUpload,
                            existing.id,
                        ]
                    );
                    countDiperbarui++;

                    await sinkronkanSnapshotDariUpload({
                        pelangganId: existing.id,
                        noPelanggan: item.no_pelanggan,
                        idPelanggan: item.id_pelanggan,
                        nama: item.nama,
                        alamat: item.alamat,
                        hp: item.hp,
                        bulan: item.bulan,
                        tagihan: item.tagihan,
                        denda: item.denda,
                        total: item.total,
                        sumberUpload,
                        adminPengupload,
                    });
                    continue;
                }

                const inserted = await dbRun(
                    `INSERT INTO pelanggan
                    (id_pelanggan, no_pelanggan, nama, alamat, bulan, tagihan, denda, total, hp, sumber_upload, updated_at)
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
                    [
                        item.id_pelanggan,
                        item.no_pelanggan,
                        item.nama,
                        item.alamat,
                        item.bulan,
                        item.tagihan,
                        item.denda,
                        item.total,
                        item.hp,
                        sumberUpload,
                    ]
                );
                countBaru++;

                await sinkronkanSnapshotDariUpload({
                    pelangganId: inserted.lastID,
                    noPelanggan: item.no_pelanggan,
                    idPelanggan: item.id_pelanggan,
                    nama: item.nama,
                    alamat: item.alamat,
                    hp: item.hp,
                    bulan: item.bulan,
                    tagihan: item.tagihan,
                    denda: item.denda,
                    total: item.total,
                    sumberUpload,
                    adminPengupload,
                });
            }

            const logRes = await dbRun(
                `INSERT INTO upload_logs (
                    nama_file, total_baris, jumlah_baru, jumlah_diperbarui,
                    jumlah_duplikat, jumlah_tidak_valid, jumlah_perlu_pemeriksaan, admin_pengupload
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    sumberUpload,
                    data.length,
                    countBaru,
                    countDiperbarui,
                    countDuplikat,
                    countTidakValid,
                    countPerluPemeriksaan,
                    adminPengupload,
                ]
            );
            uploadLogId = logRes.lastID;
        });

        res.json({
            success: true,
            jumlah: countBaru,
            baru: countBaru,
            diperbarui: countDiperbarui,
            duplikat: countDuplikat,
            tidakValid: countTidakValid,
            perluPemeriksaan: countPerluPemeriksaan,
            dilewati: countSkip,
            sumberUpload,
            uploadLogId,
        });

    } catch (error) {
        console.log(error);
        res.status(500).json({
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

// Hapus semua data pelanggan aktif tanpa menghapus riwayat pengiriman dan tindak lanjut
exports.hapusSemua = async (req, res) => {
  try {
    await db.ready;
    await db.withTransaction(async () => {
      await dbRun(
        "UPDATE pengiriman SET pelanggan_id = NULL WHERE pelanggan_id IN (SELECT id FROM pelanggan)",
        [],
      );
      await dbRun(
        "UPDATE tindak_lanjut SET pelanggan_id = NULL WHERE pelanggan_id IN (SELECT id FROM pelanggan)",
        [],
      );
      await dbRun("DELETE FROM pelanggan", []);
    });
    res.json({
      success: true,
      message: "Data pelanggan aktif berhasil dihapus. Riwayat pengiriman dan tindak lanjut tetap tersimpan.",
    });
  } catch (error) {
    console.error("Error hapus data:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
};
