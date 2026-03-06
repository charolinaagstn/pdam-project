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
  db.get("SELECT COUNT(*) as count FROM pelanggan", [], (err, row) => {
    if (!err && row && row.count === 0) {
      db.run(`
      INSERT INTO pelanggan 
      (no_pelanggan, id_pelanggan, nama, alamat, bulan, total, hp)
      VALUES
      ('0001','PDAM001','Pelanggan 1','Jl. Anggrek No 1',1,150000,'082375328943'),
      ('0002','PDAM002','Pelanggan 2','Jl. Anggrek No 2',2,200000,'082375328943'),
      ('0003','PDAM003','Pelanggan 3','Jl. Anggrek No 3',3,250000,'082375328943'),
      ('0004','PDAM004','Pelanggan 4','Jl. Anggrek No 4',1,175000,'082375328943'),
      ('0005','PDAM005','Pelanggan 5','Jl. Anggrek No 5',2,300000,'082375328943'),
      ('0006','PDAM006','Pelanggan 6','Jl. Anggrek No 6',3,350000,'082375328943'),
      ('0007','PDAM007','Pelanggan 7','Jl. Anggrek No 7',1,180000,'082375328943'),
      ('0008','PDAM008','Pelanggan 8','Jl. Anggrek No 8',2,275000,'082375328943'),
      ('0009','PDAM009','Pelanggan 9','Jl. Anggrek No 9',3,320000,'082375328943'),
      ('0010','PDAM010','Pelanggan 10','Jl. Anggrek No 10',1,150000,'082375328943'),

      ('0011','PDAM011','Pelanggan 11','Jl. Melati No 1',2,220000,'082375328943'),
      ('0012','PDAM012','Pelanggan 12','Jl. Melati No 2',3,260000,'082375328943'),
      ('0013','PDAM013','Pelanggan 13','Jl. Melati No 3',1,170000,'082375328943'),
      ('0014','PDAM014','Pelanggan 14','Jl. Melati No 4',2,240000,'082375328943'),
      ('0015','PDAM015','Pelanggan 15','Jl. Melati No 5',3,290000,'082375328943'),
      ('0016','PDAM016','Pelanggan 16','Jl. Melati No 6',1,165000,'082375328943'),
      ('0017','PDAM017','Pelanggan 17','Jl. Melati No 7',2,210000,'082375328943'),
      ('0018','PDAM018','Pelanggan 18','Jl. Melati No 8',3,330000,'082375328943'),
      ('0019','PDAM019','Pelanggan 19','Jl. Melati No 9',1,155000,'082375328943'),
      ('0020','PDAM020','Pelanggan 20','Jl. Melati No 10',2,280000,'082375328943'),

      ('0021','PDAM021','Pelanggan 21','Jl. Mawar No 1',3,310000,'082375328943'),
      ('0022','PDAM022','Pelanggan 22','Jl. Mawar No 2',1,150000,'082375328943'),
      ('0023','PDAM023','Pelanggan 23','Jl. Mawar No 3',2,205000,'082375328943'),
      ('0024','PDAM024','Pelanggan 24','Jl. Mawar No 4',3,340000,'082375328943'),
      ('0025','PDAM025','Pelanggan 25','Jl. Mawar No 5',1,175000,'082375328943'),
      ('0026','PDAM026','Pelanggan 26','Jl. Mawar No 6',2,260000,'082375328943'),
      ('0027','PDAM027','Pelanggan 27','Jl. Mawar No 7',3,315000,'082375328943'),
      ('0028','PDAM028','Pelanggan 28','Jl. Mawar No 8',1,180000,'082375328943'),
      ('0029','PDAM029','Pelanggan 29','Jl. Mawar No 9',2,230000,'082375328943'),
      ('0030','PDAM030','Pelanggan 30','Jl. Mawar No 10',3,360000,'082375328943'),

      ('0031','PDAM031','Pelanggan 31','Jl. Kenanga No 1',1,150000,'082375328943'),
      ('0032','PDAM032','Pelanggan 32','Jl. Kenanga No 2',2,210000,'082375328943'),
      ('0033','PDAM033','Pelanggan 33','Jl. Kenanga No 3',3,300000,'082375328943'),
      ('0034','PDAM034','Pelanggan 34','Jl. Kenanga No 4',1,175000,'082375328943'),
      ('0035','PDAM035','Pelanggan 35','Jl. Kenanga No 5',2,255000,'082375328943'),
      ('0036','PDAM036','Pelanggan 36','Jl. Kenanga No 6',3,345000,'082375328943'),
      ('0037','PDAM037','Pelanggan 37','Jl. Kenanga No 7',1,160000,'082375328943'),
      ('0038','PDAM038','Pelanggan 38','Jl. Kenanga No 8',2,270000,'082375328943'),
      ('0039','PDAM039','Pelanggan 39','Jl. Kenanga No 9',3,350000,'082375328943'),
      ('0040','PDAM040','Pelanggan 40','Jl. Kenanga No 10',1,180000,'082375328943'),

      ('0041','PDAM041','Pelanggan 41','Jl. Dahlia No 1',2,220000,'082375328943'),
      ('0042','PDAM042','Pelanggan 42','Jl. Dahlia No 2',3,310000,'082375328943'),
      ('0043','PDAM043','Pelanggan 43','Jl. Dahlia No 3',1,150000,'082375328943'),
      ('0044','PDAM044','Pelanggan 44','Jl. Dahlia No 4',2,240000,'082375328943'),
      ('0045','PDAM045','Pelanggan 45','Jl. Dahlia No 5',3,335000,'082375328943'),
      ('0046','PDAM046','Pelanggan 46','Jl. Dahlia No 6',1,170000,'082375328943'),
      ('0047','PDAM047','Pelanggan 47','Jl. Dahlia No 7',2,260000,'082375328943'),
      ('0048','PDAM048','Pelanggan 48','Jl. Dahlia No 8',3,320000,'082375328943'),
      ('0049','PDAM049','Pelanggan 49','Jl. Dahlia No 9',1,165000,'082375328943'),
      ('0050','PDAM050','Pelanggan 50','Jl. Dahlia No 10',2,280000,'082375328943'),

      ('0051','PDAM051','Pelanggan 51','Jl. Flamboyan No 1',3,350000,'082375328943'),
      ('0052','PDAM052','Pelanggan 52','Jl. Flamboyan No 2',1,150000,'082375328943'),
      ('0053','PDAM053','Pelanggan 53','Jl. Flamboyan No 3',2,210000,'082375328943'),
      ('0054','PDAM054','Pelanggan 54','Jl. Flamboyan No 4',3,330000,'082375328943'),
      ('0055','PDAM055','Pelanggan 55','Jl. Flamboyan No 5',1,175000,'082375328943'),
      ('0056','PDAM056','Pelanggan 56','Jl. Flamboyan No 6',2,250000,'082375328943'),
      ('0057','PDAM057','Pelanggan 57','Jl. Flamboyan No 7',3,340000,'082375328943'),
      ('0058','PDAM058','Pelanggan 58','Jl. Flamboyan No 8',1,165000,'082375328943'),
      ('0059','PDAM059','Pelanggan 59','Jl. Flamboyan No 9',2,270000,'082375328943'),
      ('0060','PDAM060','Pelanggan 60','Jl. Flamboyan No 10',3,360000,'082375328943'),

      ('0061','PDAM061','Pelanggan 61','Jl. Sakura No 1',1,150000,'082375328943'),
      ('0062','PDAM062','Pelanggan 62','Jl. Sakura No 2',2,210000,'082375328943'),
      ('0063','PDAM063','Pelanggan 63','Jl. Sakura No 3',3,300000,'082375328943'),
      ('0064','PDAM064','Pelanggan 64','Jl. Sakura No 4',1,170000,'082375328943'),
      ('0065','PDAM065','Pelanggan 65','Jl. Sakura No 5',2,240000,'082375328943'),
      ('0066','PDAM066','Pelanggan 66','Jl. Sakura No 6',3,330000,'082375328943'),
      ('0067','PDAM067','Pelanggan 67','Jl. Sakura No 7',1,160000,'082375328943'),
      ('0068','PDAM068','Pelanggan 68','Jl. Sakura No 8',2,250000,'082375328943'),
      ('0069','PDAM069','Pelanggan 69','Jl. Sakura No 9',3,340000,'082375328943'),
      ('0070','PDAM070','Pelanggan 70','Jl. Sakura No 10',1,175000,'082375328943'),

      ('0071','PDAM071','Pelanggan 71','Jl. Teratai No 1',2,210000,'082375328943'),
      ('0072','PDAM072','Pelanggan 72','Jl. Teratai No 2',3,300000,'082375328943'),
      ('0073','PDAM073','Pelanggan 73','Jl. Teratai No 3',1,160000,'082375328943'),
      ('0074','PDAM074','Pelanggan 74','Jl. Teratai No 4',2,250000,'082375328943'),
      ('0075','PDAM075','Pelanggan 75','Jl. Teratai No 5',3,330000,'082375328943'),
      ('0076','PDAM076','Pelanggan 76','Jl. Teratai No 6',1,170000,'082375328943'),
      ('0077','PDAM077','Pelanggan 77','Jl. Teratai No 7',2,260000,'082375328943'),
      ('0078','PDAM078','Pelanggan 78','Jl. Teratai No 8',3,340000,'082375328943'),
      ('0079','PDAM079','Pelanggan 79','Jl. Teratai No 9',1,180000,'082375328943'),
      ('0080','PDAM080','Pelanggan 80','Jl. Teratai No 10',2,275000,'082375328943')
    `);
    }
  });
});

module.exports = db;
