const db = require("../database/db");
const client = require("../whatsapp/client");
const { MessageMedia } = require("whatsapp-web.js");
const generateTagihanImage = require("../helpers/generateImage");
const { resetState, updateState, getState } = require("../progressState");

const BATCH_SIZE = 50;
const DELAY_ANTAR_BATCH_MS = 5 * 60 * 1000; // 5 menit jeda antar batch
const DELAY_ANTAR_PESAN_MIN = 4000;  // minimal 4 detik antar pesan
const DELAY_ANTAR_PESAN_MAX = 8000;  // maksimal 8 detik antar pesan

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Delay acak antara min dan max (agar tidak terdeteksi bot)
function randomDelay() {
  const ms = Math.floor(Math.random() * (DELAY_ANTAR_PESAN_MAX - DELAY_ANTAR_PESAN_MIN + 1)) + DELAY_ANTAR_PESAN_MIN;
  return delay(ms);
}

// Fungsi async untuk proses pengiriman batch (berjalan di background)
async function prosesPengiriman(rows) {
  const totalBatch = Math.ceil(rows.length / BATCH_SIZE);
  resetState(rows.length, totalBatch);

  for (let batchIndex = 0; batchIndex < totalBatch; batchIndex++) {
    const start = batchIndex * BATCH_SIZE;
    const end = Math.min(start + BATCH_SIZE, rows.length);
    const batch = rows.slice(start, end);

    updateState({ batchSekarang: batchIndex + 1, status: "mengirim" });

    for (let data of batch) {
      const nomor = data.hp.replace(/^0/, "62") + "@c.us";

      try {
        const imageBuffer = await generateTagihanImage(data);

        const media = new MessageMedia(
          "image/png",
          imageBuffer.toString("base64"),
          "tagihan.png"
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

        const state = getState();
        updateState({ terkirim: state.terkirim + 1 });

        db.run(
          "INSERT INTO pengiriman (pelanggan_id, nama, hp, status) VALUES (?, ?, ?, ?)",
          [data.id, data.nama, data.hp, "berhasil"]
        );
        // Jeda acak antar pesan agar tidak terdeteksi spam
        await randomDelay();

      } catch (error) {
        console.error(`Gagal kirim ke ${data.nama} (${data.hp}):`, error.message);
        const state = getState();
        updateState({ gagal: state.gagal + 1 });

        db.run(
          "INSERT INTO pengiriman (pelanggan_id, nama, hp, status) VALUES (?, ?, ?, ?)",
          [data.id, data.nama, data.hp, "gagal"]
        );

        // Tetap jeda walaupun gagal, agar tidak spam retry
        await randomDelay();
      }
    }

    // Delay 15 menit antar batch (kecuali batch terakhir)
    if (batchIndex < totalBatch - 1) {
      updateState({ status: "menunggu_batch" });
      await delay(DELAY_ANTAR_BATCH_MS);
    }
  }

  updateState({ status: "selesai" });
}

exports.kirimPesan = async (req, res) => {
  // Cegah pengiriman ganda
  const currentState = getState();
  if (currentState.status === "mengirim" || currentState.status === "menunggu_batch") {
    return res.json({
      error: "Pengiriman sedang berlangsung. Tunggu sampai selesai.",
    });
  }

  db.all(
    "SELECT * FROM pelanggan WHERE bulan > 0 AND hp IS NOT NULL AND hp != ''",
    (err, rows) => {
      if (err) return res.json({ error: err.message });

      if (!rows || rows.length === 0) {
        return res.json({ error: "Tidak ada pelanggan untuk dikirim" });
      }

      // Jalankan pengiriman di background (non-blocking)
      prosesPengiriman(rows).catch((err) => {
        console.error("Error proses pengiriman:", err);
        updateState({ status: "selesai" });
      });

      // Response langsung ke client
      const totalBatch = Math.ceil(rows.length / BATCH_SIZE);
      res.json({
        message: "Pengiriman dimulai",
        total: rows.length,
        totalBatch,
      });
    }
  );
};
