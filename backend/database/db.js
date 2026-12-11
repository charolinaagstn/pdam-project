const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const dbPath = process.env.DB_PATH
  ? path.resolve(process.env.DB_PATH)
  : path.resolve(__dirname, "..", "database.db");

const db = new sqlite3.Database(dbPath);

function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
}

function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function ensureColumns(tableName, columns) {
  const existingCols = await dbAll(`PRAGMA table_info(${tableName})`);
  const existingNames = new Set(existingCols.map((col) => col.name));

  for (const col of columns) {
    if (!existingNames.has(col.name)) {
      await dbRun(`ALTER TABLE ${tableName} ADD COLUMN ${col.name} ${col.definition}`);
    }
  }
}

async function initDatabase() {
  await dbRun(`
    CREATE TABLE IF NOT EXISTS pelanggan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_pelanggan TEXT,
      no_pelanggan TEXT,
      nama TEXT,
      alamat TEXT,
      bulan INTEGER,
      tagihan INTEGER DEFAULT 0,
      denda INTEGER DEFAULT 0,
      total INTEGER DEFAULT 0,
      hp TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureColumns("pelanggan", [
    { name: "tagihan", definition: "INTEGER DEFAULT 0" },
    { name: "denda", definition: "INTEGER DEFAULT 0" },
  ]);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS pengiriman (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pelanggan_id INTEGER,
      no_pelanggan TEXT,
      id_pelanggan TEXT,
      nama TEXT,
      hp TEXT,
      status TEXT,
      tanggal DATETIME DEFAULT CURRENT_TIMESTAMP,
      keterangan_gagal TEXT,
      FOREIGN KEY (pelanggan_id) REFERENCES pelanggan(id)
    )
  `);

  await ensureColumns("pengiriman", [
    { name: "pelanggan_id", definition: "INTEGER" },
    { name: "keterangan_gagal", definition: "TEXT" },
    { name: "no_pelanggan", definition: "TEXT" },
    { name: "id_pelanggan", definition: "TEXT" },
  ]);
}

db.ready = initDatabase().catch((err) => {
  console.error("Error inisialisasi/migrasi database:", err.message);
  throw err;
});
db.initDatabase = initDatabase;
db.dbPath = dbPath;

module.exports = db;
