const sqlite3 = require("sqlite3").verbose();

const db = new sqlite3.Database("database.db");

db.serialize(() => {
    db.run(`
        CREATE TABLE IF NOT EXISTS pelanggan (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            no_pelanggan TEXT,
            id_pelanggan TEXT,
            nama TEXT,
            alamat TEXT,
            bulan INTEGER,
            total INTEGER,
            hp TEXT
        )
    `);

    db.run(`
        CREATE TABLE IF NOT EXISTS pengiriman (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            nama TEXT,
            hp TEXT,
            pesan TEXT,
            status TEXT,
            tanggal DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    `);

});

module.exports = db;