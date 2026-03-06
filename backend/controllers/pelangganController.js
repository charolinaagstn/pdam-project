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

exports.kirimPesan = async (req, res) => {
  db.all("SELECT * FROM pelanggan WHERE bulan > 0", async (err, rows) => {
    if (err) return res.json({ error: err.message });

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
CALL CENTER  0711-355222
WA CENTER      08117888282

YTH Pelanggan *PERUMDA TIRTA MUSI PALEMBANG*

Bapak/Ibu : *${data.nama}*
NO ID        : *${data.id_pelanggan}*
atau           : *${data.no_pelanggan}*
Alamat       : *${data.alamat}*

Mohon izin *MENGINGATKAN KEMBALI*, bahwa *TUNGGAKAN AIR* sudah bisa di bayar:
TOTAL     : *${data.bulan} BLN*
Sebesar   : *Rp ${data.total.toLocaleString("id-ID")}*
(Blm Termasuk Biaya Admin & Sisa angsuran jika ada)
*HINDARI DENDA & PEMUTUSAN*

*Info pembayaran*
(*Petugas Penagih*, M-Banking, ATM, Alfamart, Indomaret, POS, Shopee, Toped, LinkAja, Gojek, DANA, Loket Tirta Musi)
*ABAIKAN BILA SDH LUNAS*

*Periksa kembali sebelum membayar tagihan*
Pesan ini bersifat *Pemberitahuan* apabila terdapat Kesalahan Data mohon konfirmasi balik kepada kami agar bisa diperbaiki.

*UNIT PELAYANAN KM 4*
TERIMA KASIH 🙏🙏🙏
`;

          await client.sendMessage(nomor, media, {
            caption: pesanTemplate,
          });

          db.run("INSERT INTO pengiriman (nama, hp, status) VALUES (?, ?, ?)", [
            data.nama,
            data.hp,
            "berhasil",
          ]);

          console.log("Berhasil kirim ke:", data.hp);

          // delay antar pesan 3 - 5 detik
          await delay(randomDelay(3000, 5000));
        } catch (error) {
          db.run("INSERT INTO pengiriman (nama, hp, status) VALUES (?, ?, ?)", [
            data.nama,
            data.hp,
            "gagal",
          ]);

          console.log("Gagal kirim:", data.hp);
        }
      }

      // jika masih ada batch berikutnya
      if (i + batchSize < rows.length) {
        console.log("Batch selesai, tunggu 15 menit...");

        await delay(900000); // 15 menit
      }
    }

    res.json({
      message: "Pengiriman batch selesai",
    });
  });
};
