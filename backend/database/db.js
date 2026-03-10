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
        hp TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    `);

  db.run(`
    CREATE TABLE IF NOT EXISTS pengiriman (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pelanggan_id INTEGER,
        nama TEXT,
        hp TEXT,
        status TEXT,
        tanggal DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (pelanggan_id) REFERENCES pelanggan(id)
    )
`);

  // Migrasi: tambah kolom pelanggan_id jika belum ada (untuk database lama)
  db.run(`ALTER TABLE pengiriman ADD COLUMN pelanggan_id INTEGER`, (err) => {
    // Abaikan error jika kolom sudah ada
  });

  //  db.get("SELECT COUNT(*) as count FROM pelanggan", [], (err, row) => {
  //   if (!err && row && row.count === 0) {
  //     db.run(`
  //    INSERT INTO pelanggan 
  //    (no_pelanggan, id_pelanggan, nama, alamat, bulan, total, hp)
  //    VALUES
  //    ('0001','2A310001001448','Pelanggan 1','Jl. Anggrek No 1',1,150.000,'08117127555'),
  
  // ('0080','PDAM080','Pelanggan 80','Jl. Teratai No 10',2,275000,'082375328943')
  //   `);
  //    }
  //  });
});

module.exports = db;
