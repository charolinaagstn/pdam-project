# Relasi Database Aktual

## Sistem Informasi Monitoring dan Pengiriman Notifikasi Tunggakan Pelanggan Berbasis Web Menggunakan WhatsApp Gateway pada PDAM Tirta Musi

![Relasi Database Aktual](RELASI_DATABASE_AKTUAL.png)

## Dasar Analisis

Dokumen relasi database ini disusun hanya berdasarkan struktur yang ditemukan pada source code dan metadata database SQLite project. Analisis dilakukan terhadap:

- Konfigurasi SQLite pada `backend/database/db.js`.
- Database SQLite `backend/database.db`.
- Query SQL pada seluruh controller aktif.
- Definisi tabel, primary key, foreign key, kolom, tipe data, dan nilai default dari metadata SQLite.
- Referensi modul database dari controller yang digunakan aplikasi.

Seluruh controller database aktif, yaitu `pelangganController.js`, `pengirimanController.js`, dan `dashboardController.js`, menggunakan modul `backend/database/db.js`.

Modul tersebut membuka database menggunakan kode berikut:

```javascript
const db = new sqlite3.Database("database.db");
```

Path `"database.db"` bersifat relatif terhadap direktori kerja proses Node.js. Apabila backend dijalankan melalui script `npm start` atau `npm run dev` dari folder `backend`, file yang digunakan adalah `backend/database.db`. File `backend/database/database.db` tidak direferensikan oleh source code aplikasi.

## A. Ringkasan Tabel yang Ditemukan

Database aktual memiliki dua tabel bisnis yang benar-benar digunakan oleh sistem.

| No. | Nama Tabel | Primary Key | Foreign Key | Fungsi |
|---:|---|---|---|---|
| 1 | `pelanggan` | `id` | Tidak ada | Menyimpan identitas pelanggan dan informasi tunggakan hasil unggah Excel. |
| 2 | `pengiriman` | `id` | `pelanggan_id` mengacu ke `pelanggan.id` | Menyimpan riwayat hasil pengiriman notifikasi WhatsApp. |

SQLite juga memiliki tabel internal `sqlite_sequence`. Tabel tersebut dibuat otomatis karena penggunaan `AUTOINCREMENT`, tetapi tidak digunakan secara langsung oleh query atau proses bisnis aplikasi. Oleh karena itu, `sqlite_sequence` tidak dimasukkan ke dalam diagram relasi database.

Tidak ditemukan tabel lain, model ORM, repository, schema terpisah, atau migration framework pada implementasi aplikasi.

## Detail Tabel `pelanggan`

| No. | Kolom | Tipe Data Aktual | Key | Default | Keterangan |
|---:|---|---|---|---|---|
| 1 | `id` | `INTEGER` | PK | - | Identitas internal pelanggan dan menggunakan `AUTOINCREMENT`. |
| 2 | `id_pelanggan` | `TEXT` | - | - | ID pelanggan dari data PDAM. |
| 3 | `no_pelanggan` | `TEXT` | - | - | Nomor pelanggan PDAM. |
| 4 | `nama` | `TEXT` | - | - | Nama pelanggan. |
| 5 | `alamat` | `TEXT` | - | - | Alamat pelanggan. |
| 6 | `bulan` | `INTEGER` | - | - | Jumlah bulan tunggakan. |
| 7 | `tagihan` | `INTEGER` | - | `0` | Nilai tagihan pokok. |
| 8 | `denda` | `INTEGER` | - | `0` | Nilai denda. |
| 9 | `total` | `INTEGER` | - | `0` | Total tunggakan. |
| 10 | `hp` | `TEXT` | - | - | Nomor HP tujuan WhatsApp. |
| 11 | `created_at` | `DATETIME` | - | `CURRENT_TIMESTAMP` | Waktu data dimasukkan. |

Hasil metadata SQLite menunjukkan bahwa seluruh kolom pada tabel `pelanggan`, selain fungsi primary key pada `id`, tidak memiliki constraint `NOT NULL`.

## Detail Tabel `pengiriman`

| No. | Kolom | Tipe Data Aktual | Key | Default | Keterangan |
|---:|---|---|---|---|---|
| 1 | `id` | `INTEGER` | PK | - | Identitas riwayat pengiriman dan menggunakan `AUTOINCREMENT`. |
| 2 | `pelanggan_id` | `INTEGER` | FK | - | Mengacu pada `pelanggan.id`. |
| 3 | `nama` | `TEXT` | - | - | Nama pelanggan pada saat pengiriman. |
| 4 | `hp` | `TEXT` | - | - | Nomor HP tujuan pada saat pengiriman. |
| 5 | `status` | `TEXT` | - | - | Status hasil pengiriman. Source code menggunakan nilai `berhasil` dan `gagal`. |
| 6 | `tanggal` | `DATETIME` | - | `CURRENT_TIMESTAMP` | Waktu hasil pengiriman dicatat. |
| 7 | `keterangan_gagal` | `TEXT` | - | - | Alasan kegagalan pengiriman. |

Kolom `keterangan_gagal` terdapat pada database aktual `backend/database.db` dan ditambahkan melalui perintah migrasi sederhana `ALTER TABLE` pada `backend/database/db.js`.

Hasil metadata SQLite menunjukkan bahwa `pelanggan_id` didefinisikan sebagai foreign key, tetapi tidak memiliki constraint `NOT NULL`.

## B. Relasi Antar Tabel

Relasi yang ditemukan pada schema SQLite adalah:

```text
pengiriman.pelanggan_id -> pelanggan.id
```

Relasi tersebut membentuk hubungan **one-to-many (1:N)**:

- Satu record `pelanggan` dapat berhubungan dengan banyak record `pengiriman`.
- Setiap record `pengiriman` yang memiliki nilai `pelanggan_id` mengacu kepada satu record `pelanggan`.
- Karena `pelanggan_id` tidak memiliki constraint `NOT NULL`, schema aktual juga mengizinkan record `pengiriman` tanpa referensi pelanggan.
- Foreign key menggunakan aturan `ON UPDATE NO ACTION` dan `ON DELETE NO ACTION`.

Source code tidak menjalankan `PRAGMA foreign_keys = ON`. Pemeriksaan terhadap koneksi SQLite menunjukkan nilai `PRAGMA foreign_keys` adalah `0`. Dengan demikian, foreign key tercatat pada schema, tetapi penegakan integritas referensial tidak diaktifkan secara eksplisit oleh aplikasi.

## C. Kode Mermaid Relasi Database Lengkap

Kode berikut menampilkan seluruh tabel bisnis, primary key, foreign key, kolom, dan tipe data aktual dalam bentuk diagram relasi database dengan notasi `1 -------- N`.

```mermaid
flowchart TB
    PELANGGAN["<b>pelanggan</b><br/><br/>PK id : INTEGER<br/>id_pelanggan : TEXT<br/>no_pelanggan : TEXT<br/>nama : TEXT<br/>alamat : TEXT<br/>bulan : INTEGER<br/>tagihan : INTEGER<br/>denda : INTEGER<br/>total : INTEGER<br/>hp : TEXT<br/>created_at : DATETIME"]

    PENGIRIMAN["<b>pengiriman</b><br/><br/>PK id : INTEGER<br/>FK pelanggan_id : INTEGER<br/>nama : TEXT<br/>hp : TEXT<br/>status : TEXT<br/>tanggal : DATETIME<br/>keterangan_gagal : TEXT"]

    PELANGGAN ---|"1 -------- N"| PENGIRIMAN
```

## D. Kode Mermaid Relasi Sederhana

Kode berikut menyajikan hubungan antar-primary key dan foreign key secara lebih ringkas.

```mermaid
flowchart LR
    PK["pelanggan.id<br/>(Primary Key)"]
    FK["pengiriman.pelanggan_id<br/>(Foreign Key)"]

    PK ---|"1 -------- N"| FK
```

## E. Representasi Diagram Teks

```text
+----------------------------------+
|            pelanggan             |
+----------------------------------+
| PK id                 INTEGER    |
|    id_pelanggan       TEXT       |
|    no_pelanggan       TEXT       |
|    nama               TEXT       |
|    alamat             TEXT       |
|    bulan              INTEGER    |
|    tagihan            INTEGER    |
|    denda              INTEGER    |
|    total              INTEGER    |
|    hp                 TEXT       |
|    created_at         DATETIME   |
+----------------------------------+
                 1
                 |
                 |
                 N
+----------------------------------+
|            pengiriman            |
+----------------------------------+
| PK id                 INTEGER    |
| FK pelanggan_id       INTEGER    |
|    nama               TEXT       |
|    hp                 TEXT       |
|    status             TEXT       |
|    tanggal            DATETIME   |
|    keterangan_gagal   TEXT       |
+----------------------------------+
```

## F. Narasi Siap Laporan Kerja Praktik

Berdasarkan hasil analisis terhadap source code dan database SQLite aktual, sistem menggunakan dua tabel bisnis utama, yaitu tabel `pelanggan` dan tabel `pengiriman`. Tabel `pelanggan` digunakan untuk menyimpan identitas pelanggan beserta informasi tunggakan yang diperoleh melalui proses unggah data Excel. Tabel `pengiriman` digunakan untuk mencatat setiap hasil pengiriman notifikasi WhatsApp kepada pelanggan, baik pengiriman yang berhasil maupun yang gagal.

Tabel `pelanggan` memiliki primary key `id`, sedangkan tabel `pengiriman` memiliki primary key `id` dan foreign key `pelanggan_id` yang mengacu kepada `pelanggan.id`. Relasi tersebut membentuk hubungan one-to-many atau 1:N, yaitu satu pelanggan dapat memiliki banyak riwayat pengiriman. Relasi ini memungkinkan sistem menyimpan lebih dari satu percobaan pengiriman untuk pelanggan yang sama.

Database menggunakan SQLite melalui package `sqlite3` tanpa ORM atau model terpisah. Pembuatan tabel dan migrasi kolom sederhana dilakukan pada file `backend/database/db.js`. Database dibuka menggunakan path relatif `database.db`; ketika backend dijalankan dari direktori `backend`, file database yang digunakan adalah `backend/database.db`. File `backend/database/database.db` tidak direferensikan oleh source code aplikasi dan tidak termasuk database operasional pada diagram relasi ini.

Selain kedua tabel bisnis tersebut, SQLite membentuk tabel internal `sqlite_sequence` untuk mengelola nilai `AUTOINCREMENT`. Tabel internal tersebut tidak digunakan langsung oleh proses bisnis aplikasi sehingga tidak dimasukkan ke dalam diagram relasi database.
