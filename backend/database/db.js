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
        nama TEXT,
        hp TEXT,
        status TEXT,
        tanggal DATETIME DEFAULT CURRENT_TIMESTAMP
    )
`);
//  db.get("SELECT COUNT(*) as count FROM pelanggan", [], (err, row) => {
//         if (!err && row && row.count === 0) {
//             db.run(`
//                 INSERT INTO pelanggan 
//                 (no_pelanggan, id_pelanggan, nama, alamat, bulan, total, hp)
//                 VALUES
//                 ('', 'PDAM001', 'Hakkim', 'Jl. Anggrek No 1', 1, 150000, '6281273060673'),
//                 ('0002', 'PDAM002', 'Yesa', 'Jl. Melati No 2', 2, 320000, '62895328839840'),
//                 ('0003', 'PDAM003', 'Agni', 'Jl. Mawar No 3', 3, 540000, '6285678912345'),
//                 ('0004', 'PDAM004', 'Lita', 'Jl. Kenanga No 4', 4, 800000, '6285830233509'),
//                 ('0005', 'PDAM005', 'Enjel', 'Jl. Flamboyan No 5', 1, 175000, '6283826298971')
//             `);
//         }
//     });
    
});

module.exports = db;