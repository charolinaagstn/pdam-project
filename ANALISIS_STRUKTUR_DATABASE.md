# Analisis Struktur Database

## Sistem Informasi Monitoring dan Pengiriman Notifikasi Tunggakan Pelanggan Berbasis Web Menggunakan WhatsApp Gateway pada PDAM Tirta Musi

## 1. Ruang Lingkup Analisis

Analisis ini disusun berdasarkan implementasi aktual aplikasi pada workspace project. Pemeriksaan dilakukan terhadap konfigurasi database, definisi tabel, query SQL, controller, route, proses unggah Excel, pengiriman notifikasi WhatsApp, serta file database SQLite yang tersedia.

Sistem menggunakan **SQLite** melalui package `sqlite3` pada backend Node.js. Aplikasi tidak menggunakan Object Relational Mapping (ORM), model, repository, service database, maupun migration framework terpisah. Definisi skema dan migrasi sederhana ditulis secara langsung pada file konfigurasi database.

File utama yang berkaitan dengan database dan aliran data adalah sebagai berikut:

| File | Fungsi |
|---|---|
| `backend/database/db.js` | Membuka koneksi SQLite, membuat tabel, dan menjalankan migrasi kolom sederhana. |
| `backend/database.db` | File database SQLite yang digunakan oleh aplikasi ketika backend dijalankan dari folder `backend`. |
| `backend/controllers/pelangganController.js` | Memproses unggah Excel, normalisasi data, pemeriksaan duplikasi, penyimpanan pelanggan, pengambilan data pelanggan, dan penghapusan data. |
| `backend/controllers/pengirimanController.js` | Memilih pelanggan tujuan, mengirim pesan WhatsApp, dan mencatat hasil pengiriman. |
| `backend/controllers/dashboardController.js` | Mengambil data pelanggan untuk kebutuhan dashboard. |
| `backend/routes/pelangganRoutes.js` | Mendefinisikan endpoint unggah, daftar pelanggan, dan hapus data. |
| `backend/routes/pengirimanRoutes.js` | Mendefinisikan endpoint mulai dan berhenti mengirim pesan. |
| `backend/routes/dashboardRoutes.js` | Mendefinisikan endpoint dashboard dan progress pengiriman. |
| `backend/whatsapp/client.js` | Menginisialisasi dan mengelola koneksi WhatsApp Gateway. |
| `backend/progressState.js` | Menyimpan progress proses pengiriman pada memori aplikasi. |
| `frontend/src/services/api.js` | Menghubungkan antarmuka frontend dengan endpoint backend. |

Terdapat file lain pada `backend/database/database.db`. Namun, file tersebut tidak direferensikan oleh source code aplikasi dan memiliki skema lama yang belum memuat kolom `keterangan_gagal`. Oleh karena itu, file tersebut tidak termasuk database operasional yang dibahas dalam analisis ini.

## A. Struktur Database

Database operasional aplikasi menggunakan file `backend/database.db`. Berdasarkan pemeriksaan terhadap source code dan skema SQLite aktual, sistem menggunakan dua tabel bisnis utama, yaitu `pelanggan` dan `pengiriman`.

| No. | Nama Tabel | Fungsi |
|---:|---|---|
| 1 | `pelanggan` | Menyimpan data pelanggan dan informasi tunggakan yang diperoleh dari file Excel. |
| 2 | `pengiriman` | Menyimpan riwayat dan hasil pengiriman notifikasi WhatsApp kepada pelanggan. |

SQLite juga membuat tabel internal `sqlite_sequence` secara otomatis karena kedua tabel utama menggunakan `AUTOINCREMENT`. Tabel tersebut bukan tabel bisnis aplikasi dan tidak dikelola secara langsung oleh sistem.

Pada saat analisis dilakukan, tanggal **15 Juni 2026**, database operasional memiliki skema yang lengkap, tetapi tabel `pelanggan` dan `pengiriman` sedang tidak memiliki data.

## B. Detail Tabel

### B.1 Tabel `pelanggan`

Tabel `pelanggan` merupakan tabel utama yang menyimpan identitas pelanggan, informasi tunggakan, nomor telepon, serta waktu data dimasukkan ke dalam sistem. Data pada tabel ini berasal dari hasil unggah file Excel.

| No. | Nama Kolom | Tipe Data | Key/Default | Keterangan |
|---:|---|---|---|---|
| 1 | `id` | `INTEGER` | Primary Key, `AUTOINCREMENT` | Identitas internal unik untuk setiap record pelanggan. |
| 2 | `id_pelanggan` | `TEXT` | - | ID pelanggan yang berasal dari data PDAM. |
| 3 | `no_pelanggan` | `TEXT` | - | Nomor pelanggan PDAM. |
| 4 | `nama` | `TEXT` | - | Nama pelanggan. |
| 5 | `alamat` | `TEXT` | - | Alamat pelanggan. |
| 6 | `bulan` | `INTEGER` | - | Jumlah bulan tunggakan pelanggan. |
| 7 | `tagihan` | `INTEGER` | Default `0` | Nilai tagihan pokok pelanggan. |
| 8 | `denda` | `INTEGER` | Default `0` | Nilai denda keterlambatan pelanggan. |
| 9 | `total` | `INTEGER` | Default `0` | Total nilai tunggakan pelanggan. |
| 10 | `hp` | `TEXT` | - | Nomor telepon pelanggan yang digunakan sebagai tujuan WhatsApp. |
| 11 | `created_at` | `DATETIME` | Default `CURRENT_TIMESTAMP` | Waktu data pelanggan dimasukkan ke database. |

Primary Key:

`pelanggan.id`

Foreign Key:

Tabel `pelanggan` tidak memiliki foreign key.

### B.2 Tabel `pengiriman`

Tabel `pengiriman` menyimpan satu record untuk setiap hasil percobaan pengiriman notifikasi WhatsApp. Record disimpan ketika pesan berhasil dikirim maupun ketika pengiriman mengalami kegagalan.

| No. | Nama Kolom | Tipe Data | Key/Default | Keterangan |
|---:|---|---|---|---|
| 1 | `id` | `INTEGER` | Primary Key, `AUTOINCREMENT` | Identitas unik setiap riwayat pengiriman. |
| 2 | `pelanggan_id` | `INTEGER` | Foreign Key | Referensi menuju kolom `id` pada tabel `pelanggan`. |
| 3 | `nama` | `TEXT` | - | Nama pelanggan pada saat proses pengiriman dilakukan. |
| 4 | `hp` | `TEXT` | - | Nomor telepon tujuan pengiriman. |
| 5 | `status` | `TEXT` | - | Hasil pengiriman. Implementasi menggunakan nilai `berhasil` atau `gagal`. |
| 6 | `tanggal` | `DATETIME` | Default `CURRENT_TIMESTAMP` | Waktu hasil pengiriman dicatat. |
| 7 | `keterangan_gagal` | `TEXT` | - | Alasan kegagalan pengiriman apabila status bernilai `gagal`. |

Primary Key:

`pengiriman.id`

Foreign Key:

`pengiriman.pelanggan_id` mengacu pada `pelanggan.id`.

Kolom `nama` dan `hp` tetap disimpan pada tabel `pengiriman` sebagai salinan data saat proses pengiriman berlangsung. Dengan demikian, informasi tujuan pengiriman dapat tetap diketahui dari record riwayat.

## C. Relasi Antar Tabel

Relasi antara tabel `pelanggan` dan `pengiriman` adalah **one-to-many**.

```text
pelanggan (1) -------------------- (0..n) pengiriman
    id                                      pelanggan_id
```

Satu pelanggan dapat belum memiliki riwayat pengiriman atau memiliki beberapa riwayat pengiriman. Setiap record pengiriman dimaksudkan untuk berhubungan dengan satu pelanggan melalui kolom `pelanggan_id`.

| Tabel Induk | Primary Key | Tabel Anak | Foreign Key | Cardinality |
|---|---|---|---|---|
| `pelanggan` | `id` | `pengiriman` | `pelanggan_id` | One-to-Many |

Pada halaman data pelanggan, aplikasi hanya menampilkan status pengiriman terbaru. Status tersebut diperoleh menggunakan `LEFT JOIN` dan fungsi `ROW_NUMBER()` untuk memilih record `pengiriman` terbaru berdasarkan kolom `tanggal`.

Skema tidak mendefinisikan `ON DELETE CASCADE`. Oleh sebab itu, ketika seluruh data dihapus, controller terlebih dahulu menghapus data pada tabel `pengiriman`, kemudian menghapus data pada tabel `pelanggan`.

Foreign key telah didefinisikan dalam skema tabel. Namun, source code tidak menunjukkan perintah eksplisit `PRAGMA foreign_keys = ON`. Dengan demikian, penegakan constraint foreign key bergantung pada konfigurasi koneksi SQLite yang digunakan.

## D. Aliran Data Sistem

### D.1 Proses Unggah Excel

Proses unggah data dimulai dari halaman pelanggan pada frontend. Operator memilih file berformat `.xlsx` atau `.xls` dengan ukuran maksimal 2 MB. Frontend kemudian mengirimkan file menuju endpoint:

```http
POST /api/upload
```

Backend menerima file menggunakan middleware `multer`. File disimpan sementara pada folder `backend/uploads/`, kemudian dibaca menggunakan library `xlsx`. Sistem hanya membaca worksheet pertama dan mengubah isinya menjadi array data.

Struktur kolom Excel yang digunakan adalah sebagai berikut:

| Indeks Excel | Data |
|---:|---|
| 0 | Nomor urut |
| 1 | ID pelanggan |
| 2 | Nomor pelanggan |
| 3 | Nama pelanggan |
| 4 | Alamat |
| 5 | Jumlah bulan tunggakan |
| 6 | Tagihan |
| 7 | Denda |
| 8 | Total |
| 9 | Nomor HP pertama |
| 10 | Nomor HP kedua |

Baris kosong atau baris yang tidak memiliki nama pelanggan akan dilewati.

### D.2 Normalisasi dan Penyimpanan Database

Sebelum data disimpan, backend menjalankan beberapa proses normalisasi:

1. ID dan nomor pelanggan dibersihkan dari spasi serta akhiran `.0` yang dapat muncul akibat format angka Excel.
2. Nilai tagihan, denda, dan total dibersihkan dari tanda pemisah ribuan, kemudian diubah menjadi bilangan bulat.
3. Nomor telepon dinormalisasi menjadi format kode negara Indonesia `62`.
4. Jika tersedia dua nomor telepon dan WhatsApp Gateway siap digunakan, sistem memprioritaskan nomor yang terdaftar pada WhatsApp.

Sebelum melakukan `INSERT`, sistem memeriksa duplikasi menggunakan seluruh atribut utama pelanggan. Data yang identik tidak dimasukkan kembali. Data yang belum tersedia akan disimpan ke tabel `pelanggan`.

```text
File Excel
    -> Validasi dan pembacaan worksheet
    -> Normalisasi data
    -> Pemeriksaan duplikasi
    -> INSERT ke tabel pelanggan
```

### D.3 Proses Pengiriman Notifikasi WhatsApp

Pengiriman dimulai ketika operator menekan tombol pengiriman pada frontend. Permintaan dikirim menuju endpoint:

```http
POST /api/kirim
```

Backend memilih pelanggan yang memenuhi seluruh kondisi berikut:

- Memiliki tunggakan lebih dari nol bulan.
- Memiliki nomor HP.
- Belum pernah memiliki record pengiriman dengan status `berhasil`.

Sistem mengirim notifikasi menggunakan library `whatsapp-web.js`. Pengiriman dilakukan dalam batch yang berisi maksimal 50 pelanggan. Terdapat jeda acak 4 sampai 8 detik antar pesan dan jeda 5 menit antar batch.

Sebelum pesan dikirim, sistem melakukan validasi nomor telepon dan memeriksa apakah nomor terdaftar pada WhatsApp. Sistem kemudian membuat gambar informasi tagihan dan mengirimkannya bersama caption yang berisi informasi pelanggan serta rincian tunggakan.

### D.4 Penyimpanan Status Pengiriman

Setelah setiap percobaan pengiriman, sistem menambahkan record baru pada tabel `pengiriman`.

Apabila pesan berhasil dikirim:

```text
status = berhasil
keterangan_gagal = NULL
```

Apabila pesan gagal dikirim:

```text
status = gagal
keterangan_gagal = alasan kegagalan
```

Alasan kegagalan dapat berupa nomor HP kosong, format nomor tidak valid, nomor tidak terdaftar di WhatsApp, koneksi WhatsApp terputus, client WhatsApp belum siap, atau timeout pengiriman.

Progress sementara seperti jumlah pesan terkirim, jumlah gagal, batch aktif, dan persentase proses disimpan pada `backend/progressState.js`. Data tersebut hanya berada di memori aplikasi dan akan kembali ke kondisi awal ketika backend dimulai ulang. Status pengiriman permanen tetap tersimpan pada tabel `pengiriman`.

```text
Data pelanggan
    -> Seleksi pelanggan yang belum berhasil dikirim
    -> Validasi nomor WhatsApp
    -> Pembuatan gambar dan pesan tagihan
    -> Pengiriman melalui WhatsApp Gateway
    -> INSERT hasil ke tabel pengiriman
    -> Status terbaru ditampilkan melalui relasi pelanggan dan pengiriman
```

## E. Query Utama yang Digunakan Sistem

| Proses | Tabel | Operasi |
|---|---|---|
| Memeriksa duplikasi data Excel | `pelanggan` | `SELECT` |
| Menyimpan data hasil unggah | `pelanggan` | `INSERT` |
| Mengambil data dashboard | `pelanggan` | `SELECT` |
| Mengambil pelanggan dan status terakhir | `pelanggan`, `pengiriman` | `SELECT`, `LEFT JOIN` |
| Memilih target pengiriman | `pelanggan`, `pengiriman` | `SELECT`, subquery `NOT IN` |
| Mencatat hasil pengiriman | `pengiriman` | `INSERT` |
| Menghapus seluruh data | `pengiriman`, `pelanggan` | `DELETE` |

## F. Ringkasan untuk Subbab 4.2.6 Struktur Database

Sistem Informasi Monitoring dan Pengiriman Notifikasi Tunggakan Pelanggan menggunakan SQLite sebagai media penyimpanan data. Database dirancang secara sederhana dan terfokus dengan dua tabel utama, yaitu tabel `pelanggan` dan tabel `pengiriman`. Tabel `pelanggan` berfungsi untuk menyimpan identitas pelanggan serta informasi tunggakan yang diperoleh melalui proses unggah file Excel. Tabel `pengiriman` berfungsi untuk menyimpan riwayat hasil pengiriman notifikasi WhatsApp, termasuk status keberhasilan, waktu pengiriman, dan keterangan kegagalan.

Relasi antara kedua tabel tersebut bersifat one-to-many. Satu data pelanggan dapat memiliki lebih dari satu riwayat pengiriman karena sistem mencatat setiap percobaan pengiriman sebagai record baru. Relasi dibentuk melalui foreign key `pelanggan_id` pada tabel `pengiriman` yang mengacu pada primary key `id` pada tabel `pelanggan`.

Proses pengelolaan database dimulai ketika operator mengunggah file Excel berisi data pelanggan dan tunggakan. Sistem melakukan normalisasi data serta pemeriksaan duplikasi sebelum menyimpannya ke tabel `pelanggan`. Ketika pengiriman notifikasi dijalankan, sistem memilih pelanggan yang memiliki tunggakan, mempunyai nomor telepon, dan belum pernah menerima pesan dengan status berhasil. Hasil setiap percobaan pengiriman kemudian dicatat ke tabel `pengiriman`.

Implementasi database tidak menggunakan ORM maupun migration framework. Seluruh skema dan query SQL ditulis secara langsung pada backend Node.js menggunakan package `sqlite3`. File database yang digunakan oleh aplikasi ketika dijalankan dari direktori backend adalah `backend/database.db`.

## G. Kesimpulan Analisis Implementasi Aktual

Database yang benar-benar digunakan oleh sistem terdiri atas dua tabel bisnis, yaitu `pelanggan` dan `pengiriman`. Seluruh proses monitoring tunggakan bersumber dari tabel `pelanggan`, sedangkan status permanen pengiriman WhatsApp bersumber dari tabel `pengiriman`.

File `backend/database/database.db`, file sementara pada folder `backend/uploads/`, tabel internal `sqlite_sequence`, serta kode contoh insert yang telah dikomentari tidak termasuk bagian utama implementasi database operasional.
