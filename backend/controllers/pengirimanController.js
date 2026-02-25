const db = require("../database/db");
const client = require("../whatsapp/client");

exports.kirimPesan = async (req, res) => {
    const pesan = req.body.pesan;

    db.all("SELECT * FROM pelanggan", async (err, rows) => {
        if (err) return res.json({ error: err.message });

        for (let data of rows) {
             
            if (!data.hp) continue;

            const nomor = data.hp.replace(/^0/, "62") + "@c.us";

            console.log("Kirim ke:", nomor);

            try {
                await client.sendMessage(nomor, pesan);

                db.run(
                    "INSERT INTO pengiriman (nama, hp, pesan, status) VALUES (?, ?, ?, ?)",
                    [data.nama, data.hp, pesan, "berhasil"]
                );

            } catch (error) {
                db.run(
                    "INSERT INTO pengiriman (nama, hp, pesan, status) VALUES (?, ?, ?, ?)",
                    [data.nama, data.hp, pesan, "gagal"]
                );
            }
        }

        res.json({
            message: "Pengiriman selesai"
        });
    });
};