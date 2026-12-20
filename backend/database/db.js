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

function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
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

// Antrean mutex agar transaksi pada satu koneksi sqlite3 tidak bertabrakan
let txQueue = Promise.resolve();
function withTransaction(fn) {
  const run = txQueue.then(async () => {
    await dbRun("BEGIN TRANSACTION", []);
    try {
      const result = await fn();
      await dbRun("COMMIT", []);
      return result;
    } catch (err) {
      await dbRun("ROLLBACK", []).catch((rbErr) => {
        console.error("Gagal rollback transaksi:", rbErr.message);
      });
      throw err;
    }
  });
  txQueue = run.catch(() => {});
  return run;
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

function toNullableInt(val) {
  if (val === undefined || val === null || val === "") return null;
  const num = Number(val);
  if (!Number.isFinite(num)) return null;
  return Math.round(num);
}

const DEFAULT_CONFIGS = [
  {
    kunci: "batas_himbauan_biasa_bulan",
    nilai: "2",
    deskripsi: "Batas maksimal bulan tunggakan untuk kategori himbauan biasa (menunggu konfirmasi SOP PDAM).",
  },
  {
    kunci: "min_bulan_kandidat_sp",
    nilai: "3",
    deskripsi: "Minimal bulan tunggakan sebagai penanda kandidat Surat Peringatan (konfigurasi sementara, bukan aturan otomatis).",
  },
  {
    kunci: "min_bulan_kandidat_pemutusan",
    nilai: "4",
    deskripsi: "Minimal bulan tunggakan sebagai penanda kandidat tindakan pemutusan sementara (konfigurasi sementara, perlu pemeriksaan Admin).",
  },
  {
    kunci: "kop_unit",
    nilai: "PERUMDA TIRTA MUSI PALEMBANG - UNIT PELAYANAN KM IV",
    deskripsi: "Judul kop instansi pada dokumen PDF surat peringatan dan berita acara.",
  },
  {
    kunci: "kop_alamat",
    nilai: "Unit Pelayanan KM IV, Palembang, Sumatera Selatan",
    deskripsi: "Alamat unit pada kop dokumen PDF.",
  },
  {
    kunci: "penandatangan_jabatan",
    nilai: "Kepala Unit Pelayanan KM IV",
    deskripsi: "Jabatan penandatangan pada template surat PDF.",
  },
  {
    kunci: "penandatangan_nama",
    nilai: "[Pejabat Unit Pelayanan KM IV]",
    deskripsi: "Nama penandatangan pada template surat PDF (konfirmasi sesuai pejabat aktif).",
  },
  {
    kunci: "sop_terkonfirmasi",
    nilai: "false",
    deskripsi: "Penanda apakah ambang bulan klasifikasi dan interval SP sudah dikonfirmasi dengan SOP resmi PDAM.",
  },
];

async function migrateTindakLanjutForEpisodes() {
  const tableRow = await dbGet(
    "SELECT sql FROM sqlite_master WHERE type='table' AND name='tindak_lanjut'",
  );
  if (!tableRow) {
    await dbRun(`
      CREATE TABLE IF NOT EXISTS tindak_lanjut (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pelanggan_id INTEGER,
        pengiriman_id INTEGER,
        no_pelanggan TEXT NOT NULL,
        episode_ke INTEGER NOT NULL DEFAULT 1,
        id_pelanggan TEXT,
        nama TEXT NOT NULL,
        alamat TEXT,
        hp TEXT,
        bulan_tunggakan INTEGER,
        tagihan INTEGER,
        denda INTEGER,
        total_tunggakan INTEGER,
        tanggal_himbauan DATETIME,
        hasil_pengiriman TEXT DEFAULT 'belum_dikirim',
        keterangan_pengiriman TEXT,
        status_pembayaran TEXT DEFAULT 'belum_diverifikasi',
        status_tindak_lanjut TEXT DEFAULT 'dalam_pemantauan',
        tanggal_tindakan_terakhir DATETIME,
        catatan_terakhir TEXT,
        sumber_upload_terakhir TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (pelanggan_id) REFERENCES pelanggan(id) ON DELETE SET NULL,
        FOREIGN KEY (pengiriman_id) REFERENCES pengiriman(id) ON DELETE SET NULL
      )
    `);
    return;
  }

  const cols = await dbAll("PRAGMA table_info(tindak_lanjut)");
  const colNames = new Set(cols.map((c) => c.name));
  const hasUniqueNo = /no_pelanggan\s+TEXT\s+UNIQUE/i.test(tableRow.sql || "");

  if (hasUniqueNo || !colNames.has("episode_ke")) {
    await dbRun("PRAGMA foreign_keys = OFF");
    try {
      await dbRun("BEGIN TRANSACTION");
      await dbRun(`
        CREATE TABLE tindak_lanjut_migrated (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          pelanggan_id INTEGER,
          pengiriman_id INTEGER,
          no_pelanggan TEXT NOT NULL,
          episode_ke INTEGER NOT NULL DEFAULT 1,
          id_pelanggan TEXT,
          nama TEXT NOT NULL,
          alamat TEXT,
          hp TEXT,
          bulan_tunggakan INTEGER,
          tagihan INTEGER,
          denda INTEGER,
          total_tunggakan INTEGER,
          tanggal_himbauan DATETIME,
          hasil_pengiriman TEXT DEFAULT 'belum_dikirim',
          keterangan_pengiriman TEXT,
          status_pembayaran TEXT DEFAULT 'belum_diverifikasi',
          status_tindak_lanjut TEXT DEFAULT 'dalam_pemantauan',
          tanggal_tindakan_terakhir DATETIME,
          catatan_terakhir TEXT,
          sumber_upload_terakhir TEXT,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
          FOREIGN KEY (pelanggan_id) REFERENCES pelanggan(id) ON DELETE SET NULL,
          FOREIGN KEY (pengiriman_id) REFERENCES pengiriman(id) ON DELETE SET NULL
        )
      `);

      await dbRun(`
        INSERT INTO tindak_lanjut_migrated (
          id, pelanggan_id, pengiriman_id, no_pelanggan, episode_ke, id_pelanggan,
          nama, alamat, hp, bulan_tunggakan, tagihan, denda, total_tunggakan,
          tanggal_himbauan, hasil_pengiriman, keterangan_pengiriman,
          status_pembayaran, status_tindak_lanjut, tanggal_tindakan_terakhir,
          catatan_terakhir, sumber_upload_terakhir, created_at, updated_at
        )
        SELECT
          id, pelanggan_id, pengiriman_id, no_pelanggan, 1, id_pelanggan,
          nama, alamat, hp, bulan_tunggakan, tagihan, denda, total_tunggakan,
          tanggal_himbauan, hasil_pengiriman, keterangan_pengiriman,
          status_pembayaran, status_tindak_lanjut, tanggal_tindakan_terakhir,
          catatan_terakhir, sumber_upload_terakhir, created_at, updated_at
        FROM tindak_lanjut
      `);

      await dbRun("DROP TABLE tindak_lanjut");
      await dbRun("ALTER TABLE tindak_lanjut_migrated RENAME TO tindak_lanjut");
      await dbRun("COMMIT");
    } catch (err) {
      await dbRun("ROLLBACK").catch(() => {});
      throw err;
    } finally {
      await dbRun("PRAGMA foreign_keys = ON");
    }
  }
}

async function initDatabase() {
  await dbRun("PRAGMA foreign_keys = ON");
  await dbRun(`
    CREATE TABLE IF NOT EXISTS pelanggan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      id_pelanggan TEXT,
      no_pelanggan TEXT,
      nama TEXT,
      alamat TEXT,
      bulan INTEGER,
      tagihan INTEGER,
      denda INTEGER,
      total INTEGER,
      hp TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await ensureColumns("pelanggan", [
    { name: "tagihan", definition: "INTEGER" },
    { name: "denda", definition: "INTEGER" },
    { name: "sumber_upload", definition: "TEXT" },
    { name: "updated_at", definition: "DATETIME" },
  ]);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS pengiriman (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      pelanggan_id INTEGER,
      no_pelanggan TEXT,
      id_pelanggan TEXT,
      nama TEXT,
      alamat TEXT,
      hp TEXT,
      bulan INTEGER,
      tagihan INTEGER,
      denda INTEGER,
      total INTEGER,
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
    { name: "alamat", definition: "TEXT" },
    { name: "bulan", definition: "INTEGER" },
    { name: "tagihan", definition: "INTEGER" },
    { name: "denda", definition: "INTEGER" },
    { name: "total", definition: "INTEGER" },
  ]);

  // ── Tabel log unggahan Excel ──
  await dbRun(`
    CREATE TABLE IF NOT EXISTS upload_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nama_file TEXT,
      total_baris INTEGER DEFAULT 0,
      jumlah_baru INTEGER DEFAULT 0,
      jumlah_diperbarui INTEGER DEFAULT 0,
      jumlah_duplikat INTEGER DEFAULT 0,
      jumlah_tidak_valid INTEGER DEFAULT 0,
      jumlah_perlu_pemeriksaan INTEGER DEFAULT 0,
      admin_pengupload TEXT,
      uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // ── Tabel konfigurasi aturan klasifikasi & template surat ──
  await dbRun(`
    CREATE TABLE IF NOT EXISTS konfigurasi_tindak_lanjut (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      kunci TEXT UNIQUE NOT NULL,
      nilai TEXT NOT NULL,
      deskripsi TEXT,
      updated_by TEXT,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  for (const cfg of DEFAULT_CONFIGS) {
    await dbRun(
      `INSERT OR IGNORE INTO konfigurasi_tindak_lanjut (kunci, nilai, deskripsi, updated_by)
       VALUES (?, ?, ?, 'system')`,
      [cfg.kunci, cfg.nilai, cfg.deskripsi]
    );
  }

  // ── Tabel A: Monitoring Tindak Lanjut (mendukung multi-episode tanpa duplikasi episode aktif) ──
  await migrateTindakLanjutForEpisodes();

  // ── Tabel D: Dokumen Tindak Lanjut (SP1, SP2, SP3, Surat Pemutusan Sementara, Berita Acara) ──
  await dbRun(`
    CREATE TABLE IF NOT EXISTS dokumen_tindak_lanjut (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tindak_lanjut_id INTEGER NOT NULL,
      no_pelanggan TEXT NOT NULL,
      nama_pelanggan TEXT NOT NULL,
      kategori_dokumen TEXT NOT NULL,
      nomor_surat TEXT NOT NULL,
      nomor_surat_perintah TEXT,
      nomor_berita_acara TEXT,
      tanggal_penerbitan DATE NOT NULL,
      tanggal_penyampaian DATE,
      tanggal_pelaksanaan DATE,
      nama_petugas TEXT,
      status_pelaksanaan TEXT,
      alasan_penundaan TEXT,
      nominal_tunggakan INTEGER,
      bulan_tunggakan INTEGER,
      admin_pencatat TEXT NOT NULL,
      keterangan TEXT,
      template_catatan TEXT,
      lampiran_nama_asli TEXT,
      lampiran_path TEXT,
      lampiran_mime TEXT,
      lampiran_ukuran INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tindak_lanjut_id) REFERENCES tindak_lanjut(id)
    )
  `);

  // ── Tabel C: Verifikasi Pembayaran Manual ──
  await dbRun(`
    CREATE TABLE IF NOT EXISTS verifikasi_pembayaran (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tindak_lanjut_id INTEGER NOT NULL,
      no_pelanggan TEXT NOT NULL,
      status_sebelumnya TEXT,
      status_sesudahnya TEXT NOT NULL,
      tanggal_pemeriksaan DATETIME NOT NULL,
      admin_verifikator TEXT NOT NULL,
      sumber_pemeriksaan TEXT NOT NULL,
      nomor_bukti TEXT,
      keterangan TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (tindak_lanjut_id) REFERENCES tindak_lanjut(id)
    )
  `);

  // ── Tabel B: Timeline Riwayat Tindakan ──
  await dbRun(`
    CREATE TABLE IF NOT EXISTS riwayat_tindakan (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      tindak_lanjut_id INTEGER,
      no_pelanggan TEXT NOT NULL,
      jenis_aktivitas TEXT NOT NULL,
      tanggal_aktivitas DATETIME DEFAULT CURRENT_TIMESTAMP,
      pelaku TEXT NOT NULL,
      keterangan TEXT,
      referensi_dokumen TEXT,
      metadata_json TEXT,
      FOREIGN KEY (tindak_lanjut_id) REFERENCES tindak_lanjut(id)
    )
  `);

  // Indeks untuk query pencarian & filter cepat
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_pelanggan_no ON pelanggan(no_pelanggan)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_pengiriman_no ON pengiriman(no_pelanggan)`);
  await dbRun(`CREATE UNIQUE INDEX IF NOT EXISTS idx_tl_no_episode ON tindak_lanjut(no_pelanggan, episode_ke)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_tl_status_bayar ON tindak_lanjut(status_pembayaran)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_tl_status_lanjut ON tindak_lanjut(status_tindak_lanjut)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_tl_tgl_himbauan ON tindak_lanjut(tanggal_himbauan)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_dok_tl_id ON dokumen_tindak_lanjut(tindak_lanjut_id)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_dok_kategori ON dokumen_tindak_lanjut(kategori_dokumen)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_verif_tl_id ON verifikasi_pembayaran(tindak_lanjut_id)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_riwayat_tl_id ON riwayat_tindakan(tindak_lanjut_id)`);
  await dbRun(`CREATE INDEX IF NOT EXISTS idx_riwayat_no ON riwayat_tindakan(no_pelanggan)`);

  // Perbaikan data hasil migrasi awal sebelumnya: jika baris sinkronisasi awal memiliki nilai 0
  // padahal tidak ada sumber data dari pelanggan maupun pengiriman/upload, ubah ke NULL (Data belum tersedia)
  await dbRun(`
    UPDATE tindak_lanjut
    SET
      bulan_tunggakan = NULL,
      tagihan = NULL,
      denda = NULL,
      total_tunggakan = NULL
    WHERE pelanggan_id IS NULL
      AND sumber_upload_terakhir IS NULL
      AND bulan_tunggakan = 0
      AND COALESCE(tagihan, 0) = 0
      AND COALESCE(denda, 0) = 0
      AND COALESCE(total_tunggakan, 0) = 0
      AND (
        pengiriman_id IS NULL
        OR EXISTS (
          SELECT 1 FROM pengiriman p
          WHERE p.id = tindak_lanjut.pengiriman_id AND p.bulan IS NULL AND p.total IS NULL
        )
      )
      AND NOT EXISTS (
        SELECT 1 FROM riwayat_tindakan rt
        WHERE rt.tindak_lanjut_id = tindak_lanjut.id
          AND rt.jenis_aktivitas IN ('IMPORT_EXCEL', 'MASUK_PEMANTAUAN')
      )
  `);

  // Sinkronisasi awal idempoten: jika tabel pengiriman lama sudah memiliki data dengan no_pelanggan
  // namun belum masuk ke tindak_lanjut, masukkan sebagai catatan awal pemantauan tanpa memaksa 0 jika data tidak tersedia
  const latestLegacySends = await dbAll(`
    SELECT k.*
    FROM pengiriman k
    INNER JOIN (
      SELECT no_pelanggan, MAX(id) AS max_id
      FROM pengiriman
      WHERE no_pelanggan IS NOT NULL AND TRIM(no_pelanggan) != ''
      GROUP BY no_pelanggan
    ) latest ON latest.max_id = k.id
    WHERE NOT EXISTS (
      SELECT 1 FROM tindak_lanjut tl WHERE tl.no_pelanggan = k.no_pelanggan
    )
  `);

  for (const sendRow of latestLegacySends) {
    const pel = await dbGet(
      `SELECT * FROM pelanggan WHERE id = ? OR no_pelanggan = ? ORDER BY id DESC LIMIT 1`,
      [sendRow.pelanggan_id, sendRow.no_pelanggan]
    );

    const bulanSnap = toNullableInt(sendRow.bulan) ?? (pel ? toNullableInt(pel.bulan) : null);
    const tagihanSnap = toNullableInt(sendRow.tagihan) ?? (pel ? toNullableInt(pel.tagihan) : null);
    const dendaSnap = toNullableInt(sendRow.denda) ?? (pel ? toNullableInt(pel.denda) : null);
    const totalSnap = toNullableInt(sendRow.total) ?? (pel ? toNullableInt(pel.total) : null);
    const alamatSnap = sendRow.alamat || (pel ? pel.alamat : null);

    const ins = await dbRun(
      `INSERT OR IGNORE INTO tindak_lanjut (
        pelanggan_id, pengiriman_id, no_pelanggan, episode_ke, id_pelanggan, nama, alamat, hp,
        bulan_tunggakan, tagihan, denda, total_tunggakan,
        tanggal_himbauan, hasil_pengiriman, keterangan_pengiriman,
        status_pembayaran, status_tindak_lanjut, tanggal_tindakan_terakhir, catatan_terakhir
      ) VALUES (?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'belum_diverifikasi', 'dalam_pemantauan', ?, ?)`,
      [
        pel ? pel.id : null,
        sendRow.id,
        sendRow.no_pelanggan,
        sendRow.id_pelanggan || (pel ? pel.id_pelanggan : null),
        sendRow.nama || (pel ? pel.nama : "-"),
        alamatSnap,
        sendRow.hp || (pel ? pel.hp : null),
        bulanSnap,
        tagihanSnap,
        dendaSnap,
        totalSnap,
        sendRow.status === "berhasil" ? sendRow.tanggal : null,
        sendRow.status,
        sendRow.keterangan_gagal || null,
        sendRow.tanggal,
        sendRow.status === "berhasil"
          ? "Himbauan WhatsApp diproses (sinkronisasi awal)"
          : `Pengiriman WhatsApp gagal: ${sendRow.keterangan_gagal || "-"}`,
      ]
    );

    if (ins.changes > 0 && ins.lastID) {
      await dbRun(
        `INSERT INTO riwayat_tindakan (tindak_lanjut_id, no_pelanggan, jenis_aktivitas, tanggal_aktivitas, pelaku, keterangan, referensi_dokumen)
         VALUES (?, ?, ?, ?, 'Sistem (Migrasi)', ?, ?)`,
        [
          ins.lastID,
          sendRow.no_pelanggan,
          sendRow.status === "berhasil" ? "HIMBAUAN_WA_BERHASIL" : "HIMBAUAN_WA_GAGAL",
          sendRow.tanggal,
          sendRow.status === "berhasil"
            ? "Catatan pengiriman WhatsApp sebelum aktivasi modul tindak lanjut."
            : `Percobaan pengiriman WhatsApp gagal (${sendRow.keterangan_gagal || "-"}).`,
          `WA-${sendRow.id}`,
        ]
      );
    }
  }
}

db.ready = initDatabase().catch((err) => {
  console.error("Error inisialisasi/migrasi database:", err.message);
  throw err;
});
db.initDatabase = initDatabase;
db.dbPath = dbPath;
db.dbRun = dbRun;
db.dbGet = dbGet;
db.dbAll = dbAll;
db.withTransaction = withTransaction;

module.exports = db;
