const db = require("../database/db");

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
                pelangganHariIni,
                tunggakan
            });

        });

    });

};