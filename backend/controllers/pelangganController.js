const XLSX = require("xlsx");
const db = require("../database/db");
const client = require("../whatsapp/client");
const { MessageMedia } = require("whatsapp-web.js");
const generateTagihanImage = require("../helpers/generateImage");

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function randomDelay(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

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

let progress = {
  total: 0,
  terkirim: 0,
  gagal: 0,
};

exports.kirimPesan = async (req, res) => {
  db.all("SELECT * FROM pelanggan WHERE bulan > 0", async (err, rows) => {
    if (err) return res.json({ error: err.message });

    progress.total = rows.length;
    progress.terkirim = 0;
    progress.gagal = 0;

    const batchSize = 80;

    for (let i = 0; i < rows.length; i += batchSize) {
      const batch = rows.slice(i, i + batchSize);

      console.log(`Mulai batch ${i / batchSize + 1}`);

      for (let data of batch) {
        if (!data.hp) continue;

        const nomor = data.hp.replace(/^0/, "62") + "@c.us";

        try {
          const imageBuffer = await generateTagihanImage(data);

          const media = new MessageMedia(
            "image/png",
            imageBuffer.toString("base64"),
            "tagihan.png",
          );

          const pesanTemplate = `
*Info pengaduan dan Keluhan PDAM*
CALL CENTER 0711-355222
WA CENTER 08117888282

YTH Pelanggan *PERUMDA TIRTA MUSI PALEMBANG*

Bapak/Ibu : *${data.nama}*
NO ID : *${data.id_pelanggan}*
atau : *${data.no_pelanggan}*
Alamat : *${data.alamat}*

Mohon izin *MENGINGATKAN KEMBALI*, bahwa *TUNGGAKAN AIR* sudah bisa di bayar:
TOTAL : *${data.bulan} BLN*
Sebesar : *Rp ${data.total.toLocaleString("id-ID")}*
(Blm Termasuk Biaya Admin & Sisa angsuran jika ada)
*HINDARI DENDA & PEMUTUSAN*

*Info pembayaran*
(Petugas Penagih, M-Banking, ATM, Alfamart, Indomaret, POS, Shopee, Toped, LinkAja, Gojek, DANA, Loket Tirta Musi)

*ABAIKAN BILA SDH LUNAS*

*UNIT PELAYANAN KM 4*
TERIMA KASIH 🙏
`;

          await client.sendMessage(nomor, media, {
            caption: pesanTemplate,
          });

          progress.terkirim++;

          db.run("INSERT INTO pengiriman (nama, hp, status) VALUES (?, ?, ?)", [
            data.nama,
            data.hp,
            "berhasil",
          ]);

          console.log("Berhasil kirim:", data.hp);

          await delay(randomDelay(3000, 5000));
        } catch (error) {
          progress.gagal++;

          db.run("INSERT INTO pengiriman (nama, hp, status) VALUES (?, ?, ?)", [
            data.nama,
            data.hp,
            "gagal",
          ]);

          console.log("Gagal kirim:", data.hp);
        }
      }

      if (i + batchSize < rows.length) {
        console.log("Batch selesai, tunggu 15 menit...");
        await delay(900000);
      }
    }

    res.json({
      message: "Pengiriman selesai",
    });
  });
};
