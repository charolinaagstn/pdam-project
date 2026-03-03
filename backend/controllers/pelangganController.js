const XLSX = require("xlsx");
const db = require("../database/db");
const client = require("../whatsapp/client");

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
                    row[1],
                    row[2],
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

exports.kirimPesan = async (req, res) => {
    const pelanggan = await new Promise((resolve, reject) => {
        db.all("SELECT * FROM pelanggan", (err, rows) => {
            if (err) return reject(err);
            resolve(rows);
        });
    });

    for (let p of pelanggan) {
        const pesan = `Yth ${p.nama}
Terdapat tunggakan sebesar Rp ${p.total}.
Mohon segera melakukan pembayaran.`;

        const hp = formatNomor(p.hp);
        if (!hp) continue;

        try {
            await client.sendMessage(hp + "@c.us", pesan);

            db.run(
                "INSERT INTO pengiriman (nama, hp, pesan, status) VALUES (?, ?, ?, ?)",
                [p.nama, p.hp, pesan, "berhasil"]
            );
        } catch (err) {
            db.run(
                "INSERT INTO pengiriman (nama, hp, pesan, status) VALUES (?, ?, ?, ?)",
                [p.nama, p.hp, pesan, "gagal"]
            );
        }
    }

    res.json({ success: true });
};