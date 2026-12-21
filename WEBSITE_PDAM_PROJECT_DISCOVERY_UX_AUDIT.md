# WEBSITE PDAM — PROJECT DISCOVERY & UX AUDIT

**Cakupan:** audit kode yang tersedia di workspace `D:\Programming\pdam-project`. Pemeriksaan hanya membaca file; tidak ada kode, konfigurasi, database, atau file proyek yang diubah. Dependency, build output, cache, dan berkas sensitif tidak diperiksa. Laporan ini membedakan perilaku yang terlihat di kode dari batasan pemeriksaan.

## 1. Executive Summary

Proyek ini adalah aplikasi monitoring tunggakan dan operasional penagihan WhatsApp. Frontend menggunakan React 19, Vite, React Router, Clerk, Tailwind CSS, Lucide, dan Recharts. Backend terpisah menggunakan Express, SQLite, dan `whatsapp-web.js`.

Ditemukan enam route aplikasi di balik autentikasi admin: dashboard, pelanggan, pengiriman, riwayat, daftar tindak lanjut, dan detail tindak lanjut. Himbauan WhatsApp dan pengelolaan status koneksi gateway berada pada route dan halaman yang sama, `/kirim`. Pemisahan konteks tersebut merupakan rekomendasi IA yang konsisten dengan fungsi terpisah di dalam halaman.

Modul tindak lanjut cukup luas: selain pemantauan, terdapat verifikasi pembayaran, dokumen tindakan, lampiran, konfigurasi aturan, dan ekspor laporan. Sebagian besar logika tampak berada langsung di file halaman dan controller yang besar; implementasi tabel serta filter juga tersebar di komponen bersama dan halaman.

Dashboard mengulang data yang tersedia dalam halaman pelanggan, riwayat, dan tindak lanjut: jumlah pelanggan aktif, pelanggan hari ini, nilai tunggakan, status pengiriman dan monitoring, serta daftar prioritas dan pemantauan terbaru. Pengulangan ini dapat dibuktikan dari pemanggilan data dan komponen, namun tingkat redundansi yang mengganggu perlu dinilai bersama pengguna operasional.

## 2. Technology Stack

| Bagian | Teknologi / temuan | Bukti |
|---|---|---|
| Frontend | React 19, JavaScript ES modules, Vite 7 | `frontend/package.json`, `frontend/src/main.jsx` |
| Routing | React Router DOM 7, `BrowserRouter`, `Routes`, `Route`, `Navigate`, `Outlet` | `frontend/src/main.jsx`, `frontend/src/App.jsx` |
| Styling | Tailwind CSS 4 melalui plugin Vite; terdapat CSS khusus | `frontend/package.json`, `frontend/vite.config.js`, `frontend/src/index.css` |
| UI / ikon | Tidak tampak library komponen UI khusus. Ikon memakai Lucide React; elemen lain dibuat dengan JSX dan utility classes | `frontend/package.json`, `frontend/src/components/Sidebar.jsx` |
| Grafik | Recharts | `frontend/package.json`, `frontend/src/components/TunggakanChart.jsx` |
| Autentikasi | Clerk React; middleware frontend memeriksa `publicMetadata.role === "admin"` | `frontend/src/main.jsx`, `frontend/src/components/AdminMiddleware.jsx`, `frontend/src/components/AuthLayout.jsx` |
| Data fetching | `fetch` melalui pembungkus di `frontend/src/services/api.js`; polling halaman Kirim untuk status/progress | `frontend/src/services/api.js`, `frontend/src/pages/Kirim.jsx` |
| State management | State lokal React (`useState`, `useEffect`, `useCallback`); tidak tampak library state global | File halaman frontend |
| Backend | Node.js, Express 5, CommonJS | `backend/package.json`, `backend/server.js` |
| Database | SQLite melalui `sqlite3`, query SQL langsung; tidak tampak ORM | `backend/package.json`, `backend/database/db.js` |
| Integrasi WhatsApp | `whatsapp-web.js`; QR terminal dan QR SVG dibuat di `backend/whatsapp/client.js` | `backend/package.json`, `backend/whatsapp/client.js` |
| Berkas / ekspor | Multer untuk unggah; `xlsx` untuk Excel; helper PDF; `canvas` untuk gambar | `backend/package.json`, `backend/routes`, `backend/helpers` |
| Autentikasi backend | Middleware memvalidasi token/claims Clerk dan role admin. Mode ketat dipengaruhi konfigurasi environment; nilai rahasia tidak diperiksa | `backend/middleware/adminAuth.js`, `backend/server.js` |
| Backend framework tambahan | Tidak tampak backend framework selain Express | `backend/package.json`, `backend/server.js` |
| Database aktual | `backend/database/db.js` menggunakan nama file relatif `database.db`; dokumen skema menyebut `backend/database.db` sebagai database yang dipakai saat backend dijalankan dari folder `backend` | `backend/database/db.js`, `ANALISIS_STRUKTUR_DATABASE.md` |

Versi pada tabel adalah deklarasi dependency di `package.json`, bukan verifikasi versi yang benar-benar terpasang saat aplikasi dijalankan.

## 3. Project Architecture

| Lokasi | Tanggung jawab yang ditemukan |
|---|---|
| `frontend/src/main.jsx` | Mount React, Clerk provider, dan BrowserRouter |
| `frontend/src/App.jsx` | Route autentikasi, proteksi admin, layout sidebar, fallback route |
| `frontend/src/pages/` | Dashboard, pelanggan, kirim, riwayat, tindak lanjut, detail tindak lanjut, masuk, daftar |
| `frontend/src/components/` | Sidebar, header, layout autentikasi, middleware, tabel, kartu ringkasan, grafik, unggah |
| `frontend/src/services/api.js` | URL API, penambahan token/identitas admin, helper request dan download |
| `frontend/src/utils/` | Tema Clerk |
| `frontend/src/assets/` dan `frontend/public/` | Aset frontend, logo dan aset Vite |
| `frontend/src/index.css` | Definisi CSS dasar/khusus |
| `backend/server.js` | Inisialisasi Express, CORS, JSON parser, middleware autentikasi dan registrasi route |
| `backend/routes/` | Pemetaan endpoint ke controller |
| `backend/controllers/` | Query, proses bisnis, respons endpoint |
| `backend/database/db.js` | Koneksi SQLite, skema, migrasi dan helper query |
| `backend/middleware/` | Validasi autentikasi admin |
| `backend/whatsapp/` | Manajer sesi dan koneksi WhatsApp |
| `backend/helpers/` | Sinkronisasi tindak lanjut, pembuatan PDF/gambar dan diagram database |
| `backend/progressState.js` | Status sementara proses pengiriman di memori |
| `backend/assets/` | Aset backend |

**Pola dan risiko struktur:** halaman `Kirim.jsx` memiliki komponen modal/progress/koneksi WhatsApp di dalam file halaman. `TindakLanjut.jsx` mencakup modal konfigurasi, ekspor, filter, tabel dan alur navigasi; `DetailTindakLanjut.jsx` juga menangani operasi yang cukup beragam. `tindakLanjutController.js` memuat banyak fungsi bisnis dan ekspor. Ini meningkatkan biaya perubahan bila banyak alur perlu dipindahkan atau dipisahkan.

Terdapat `DataTable.jsx` dan `PelangganTable.jsx`, sementara Riwayat dan Tindak Lanjut merender tabel masing-masing. Fungsi tabel serupa tetapi kebutuhan kolom, filter, paginasi, dan aksi berbeda. Itu bukti adanya variasi implementasi; belum cukup untuk menyimpulkan semuanya perlu disatukan.

Berkas dokumentasi `ANALISIS_STRUKTUR_DATABASE.md` membahas skema lebih lama dengan dua tabel utama. Skema aktif dalam `backend/database/db.js` juga membuat tabel tindak lanjut, konfigurasi, dokumen, verifikasi, dan riwayat tindakan. Karena itu, dokumen tersebut bukan gambaran lengkap skema kode saat ini.

## 4. Complete Page & Route Inventory

Semua route berikut dideklarasikan di `frontend/src/App.jsx`. Route bisnis berada di bawah `AdminMiddleware` dan `ProtectedLayout`.

| Halaman | Route | File | Komponen / data utama | Fungsi, informasi, dan aksi | Catatan UX berbasis kode |
|---|---|---|---|---|---|
| Dashboard | `/` | `frontend/src/pages/Dashboard.jsx` | `Header`, `SummaryCard`, `TunggakanChart`, `DataTable`; `getDashboard()` | Ringkasan pelanggan aktif, jumlah hari ini, nominal/rata-rata tunggakan, ringkasan pengiriman dan monitoring, daftar pemantauan terbaru, tabel hari ini dan prioritas tunggakan | Beberapa area ringkasan/tabel memuat domain data yang juga muncul di halaman khusus |
| Data Pelanggan | `/pelanggan` | `frontend/src/pages/Pelanggan.jsx` | `Header`, `UploadSection`, `PelangganTable`; `getPelanggan()` | Unggah Excel, cari/paginasi pelanggan, hapus seluruh data lewat modal konfirmasi, tambah pelanggan ke tindak lanjut dan buka detail | Tabel memiliki minimum lebar 1100px dan scroll horizontal |
| Kirim Notifikasi | `/kirim` | `frontend/src/pages/Kirim.jsx` | `Header`; komponen internal `KonfirmasiModal`, `ProgressPanel`, `WhatsAppConnectionCard`; endpoint pelanggan, pengiriman, progress, status/reconnect WhatsApp | Memulai/menghentikan pengiriman, melihat progres, melihat antrean dan hasil, melihat QR/status sesi dan mencoba reconnect | Himbauan/pengiriman dan koneksi gateway dipadukan dalam satu halaman |
| Riwayat Pengiriman | `/riwayat` | `frontend/src/pages/Riwayat.jsx` | `Header`; `getRiwayat()`, `eksporLaporanExcel()` | Cari, filter status/tanggal, paginasi, ekspor Excel | Tabel min-width 960px; mekanisme filter dan paginasi dikelola halaman |
| Status Tindak Lanjut | `/tindak-lanjut` | `frontend/src/pages/TindakLanjut.jsx` | `Header`; tabel, modal konfigurasi dan ekspor; `getTindakLanjut()` | Monitoring pelanggan/episode, filter pencarian/bulan/status/kandidat/tanggal, konfigurasi klasifikasi/template, ekspor laporan, buka detail | Tabel min-width 1280px; banyak filter dan kolom meningkatkan kepadatan |
| Detail Tindak Lanjut | `/tindak-lanjut/:id` | `frontend/src/pages/DetailTindakLanjut.jsx` | `Header`; detail, form aksi dan tab/daftar dokumen serta riwayat | Melihat episode dan riwayat; menerbitkan dokumen/lampiran; memperbarui pelaksanaan dokumen; verifikasi pembayaran | Halaman menangani beberapa jenis aktivitas operasional |
| Masuk | `/sign-in/*` | `frontend/src/pages/SignInPage.jsx` | `AuthLayout`, komponen Clerk | Autentikasi; pengguna admin diarahkan ke target asal atau dashboard | Role selain admin melihat penolakan akses di layout |
| Daftar | `/sign-up/*` | `frontend/src/pages/SignUpPage.jsx` | `AuthLayout`, komponen Clerk | Pendaftaran akun; admin kembali ke target asal atau dashboard | Route tersedia meski area aplikasi mensyaratkan role admin |

Route wildcard diarahkan ke `/`, kemudian melalui proteksi admin. Route API dan download PDF/lampiran bukan halaman frontend. Tidak ada halaman konfigurasi WhatsApp khusus yang tampak pada inventaris route.

## 5. Sidebar & Navigation Analysis

`Sidebar.jsx` menampilkan satu grup “Menu Utama” dengan lima tautan: Dashboard, Data Pelanggan, Kirim Notifikasi, Riwayat Pengiriman, dan Status Tindak Lanjut. Sidebar mendukung collapsed/expanded dan active state memakai `NavLink`. Detail tindak lanjut tidak memiliki tautan tingkat atas; pengguna mencapainya lewat aksi pada halaman Pelanggan atau daftar Tindak Lanjut.

| Label saat ini | Fungsi teridentifikasi | Catatan / opsi nama |
|---|---|---|
| Dashboard | Ringkasan monitoring dan antrean | Cukup dikenal; “Ringkasan” dapat memperjelas cakupan bila tugas utama berorientasi operasional |
| Data Pelanggan | Data hasil unggah Excel, pencarian, hapus, tambah ke tindak lanjut | “Pelanggan & Tunggakan” dapat dipertimbangkan bila tunggakan merupakan fokus dominan |
| Kirim Notifikasi | Kontrol pengiriman pesan, progres, status dan QR WhatsApp | Label hanya menjelaskan satu dari dua konteks; pertimbangkan “Pengiriman Himbauan” dan “Koneksi WhatsApp” sebagai akses terpisah |
| Riwayat Pengiriman | Log percobaan/status WA dan ekspor | Cukup jelas; “Riwayat Himbauan” dapat dipakai bila istilah produk konsisten |
| Status Tindak Lanjut | Pemantauan episode, pembayaran, dokumen, laporan, konfigurasi | Label kurang menggambarkan cakupan; opsi “Tindak Lanjut Pelanggan” atau “Pemantauan & Penertiban” perlu divalidasi bersama operator |

Ikon menggunakan Dashboard, Users, Send, History, dan ClipboardCheck. Dalam mode collapsed teks tautan disembunyikan; tidak terlihat `title` atau accessible label pada tautan. Tombol collapse juga tidak tampak memiliki `aria-label`. Urutan menu berorientasi pada alur pelanggan → kirim → riwayat → tindak lanjut, tetapi koneksi WhatsApp belum memiliki tempat navigasi mandiri.

## 6. Layout & Component Analysis

| Komponen | Lokasi | Penggunaan / fungsi | Observasi |
|---|---|---|---|
| `ProtectedLayout` | `frontend/src/App.jsx` | Sidebar dan outlet halaman terlindungi; margin konten mengikuti lebar sidebar | Header tidak menjadi bagian layout; tiap halaman bisnis mengimpor Header sendiri |
| `Sidebar` | `frontend/src/components/Sidebar.jsx` | Navigasi utama, collapse, identitas produk | Dekorasi/footer ikut berada dalam sidebar; tidak tampak drawer khusus layar kecil |
| `Header` | `frontend/src/components/Header.jsx` | Logo, nama sistem, tanggal, tombol Clerk | Diimpor di tiap halaman bisnis; judul header teks tetap |
| `AuthLayout` | `frontend/src/components/AuthLayout.jsx` | Branding, tab masuk/daftar, role guard dan tampilan autentikasi | Menggabungkan konten branding dengan logika autentikasi |
| `AdminMiddleware` | `frontend/src/components/AdminMiddleware.jsx` | Menunggu Clerk, memeriksa role, mengatur provider token API, redirect | Proteksi ada di frontend; backend juga memiliki `adminAuth` |
| `SummaryCard` | `frontend/src/components/SummaryCard.jsx` | Kartu KPI dengan angka animasi | Reusable untuk angka/ringkasan; digunakan dashboard |
| `TunggakanChart` | `frontend/src/components/TunggakanChart.jsx` | Visualisasi peringkat tunggakan dan pemilih jumlah data | Memakai Recharts; keterbacaan label perlu ditinjau pada data banyak |
| `DataTable` | `frontend/src/components/DataTable.jsx` | Tabel generik dengan search/sort/paginasi lokal | Digunakan dashboard; logika sort/filter/paginasi ada di komponen |
| `PelangganTable` | `frontend/src/components/PelangganTable.jsx` | Tabel khusus pelanggan, search/paginasi/aksi | Memiliki fungsi tabel serupa dengan `DataTable`, tetapi markup khusus |
| `UploadSection` | `frontend/src/components/UploadSection.jsx` | Validasi file, drag/drop, unggah Excel dan pesan hasil | Dipakai halaman pelanggan; batas frontend 2 MB dan format xls/xlsx |
| Komponen internal Kirim | `frontend/src/pages/Kirim.jsx` | Modal konfirmasi, progress panel, kartu koneksi WA | Perbedaan domain ada dalam satu file halaman |
| Modal tindak lanjut | `frontend/src/pages/TindakLanjut.jsx` | Konfigurasi klasifikasi dan ekspor laporan | File halaman menampung komponen, state, filter dan tabel |
| Detail tindak lanjut | `frontend/src/pages/DetailTindakLanjut.jsx` | Detail episode dan tindakan | Menangani beberapa jenis form/aksi operasional |

Komponen tabel di Riwayat dan Tindak Lanjut tidak memakai `DataTable`; keduanya menerapkan tabel, filter, pagination server-side dan interaksi di halaman masing-masing. Reusability perlu menimbang perbedaan data dan perilaku, bukan hanya kesamaan tampilan.

## 7. Dashboard Analysis

`Dashboard.jsx` memuat data melalui `GET /api/dashboard`. Informasi yang terlihat meliputi:

- Empat kartu: total pelanggan aktif, pelanggan hari ini, total nilai tunggakan aktif, dan rata-rata tunggakan.
- Ringkasan persisten: pelanggan yang dihimbau, total pengiriman berhasil/gagal, jumlah dalam pemantauan, serta selesai/lunas.
- Tabel pemantauan tindak lanjut terbaru dengan navigasi ke detail.
- `TunggakanChart` untuk pemeringkatan tunggakan.
- `DataTable` untuk “Pelanggan Hari Ini” dan “Prioritas Tunggakan”.

**Redundansi yang dapat ditelusuri:** jumlah/nilai pelanggan juga tersedia di daftar pelanggan; pengiriman dan kegagalan tersedia pada Riwayat; status monitoring tersedia di Tindak Lanjut. Pelanggan hari ini dan prioritas tunggakan juga ditampilkan sebagai tabel di dashboard. Dashboard menyediakan tautan ke Riwayat dan Tindak Lanjut.

**Nilai monitoring:** agregat jumlah berhasil/gagal dan status episode dapat mendukung pemantauan. Kode saja tidak membuktikan metrik mana yang paling dibutuhkan operator, bagaimana mereka menetapkan prioritas, atau apakah “pelanggan hari ini” penting setiap hari.

**Representasi:** ranking/chart sudah ada. Data kategori waktu, tren historis, dan definisi metrik perlu dipastikan sebelum merekomendasikan grafik tren atau komposisi. Data yang tampak berupa snapshot antrean tunggakan dan agregat total; belum cukup untuk mengklaim tersedianya rangkaian waktu yang cocok untuk grafik tren.

## 8. Data Presentation Analysis

| Penyajian | Kategori fungsi | Bentuk saat ini | Penilaian berbasis implementasi |
|---|---|---|---|
| Pelanggan aktif | Master/operasional | Tabel, search, pagination lokal | Tabel cocok untuk menemukan record dan melakukan aksi; perlu filter tambahan bila volume/segmentasi operasional menuntutnya |
| Prioritas tunggakan dashboard | Monitoring/prioritas | Chart peringkat dan tabel | Ranking mendukung urutan prioritas; chart tidak menggantikan pencarian/aksi per pelanggan |
| Pelanggan hari ini | Ringkasan aktivitas | Tabel | Tabel tepat bila operator perlu memeriksa identitas/alamat; makna “hari ini” perlu dikonfirmasi |
| Riwayat pengiriman | Historis/log | Tabel dengan status, rentang tanggal, search, pagination dan ekspor | Tepat untuk audit record dan pencarian; min-width 960px menimbulkan scroll di layar sempit |
| Tindak lanjut | Monitoring operasional | Tabel dengan filter status/bulan/tanggal/kandidat | Mendukung pencarian record; min-width 1280px dan banyak filter menunjukkan kepadatan |
| Detail tindak lanjut | Detail/histori | Detail dan bagian/tab terkait dokumen, verifikasi, timeline | Timeline dapat membantu memahami urutan kejadian bila urutan/waktu tersedia dan penting |
| Pengiriman berjalan | Monitoring proses | Progress panel dan status | Progress indicator sesuai untuk satu proses aktif; detail record dapat tetap berupa tabel/list |

Tabel operasional dan historis tidak sebaiknya diganti grafik secara menyeluruh: keduanya mengandung identitas record, status dan aksi. Ringkasan agregat dashboard dapat memakai metrik; chart cocok untuk ranking yang sudah tersedia. Tidak ada bukti dashboard memiliki data historis terstruktur untuk tren waktu.

## 9. WhatsApp Gateway & Himbau Pelanggan Analysis

### Himbau pelanggan / pengiriman

- **Tujuan:** memproses pesan tagihan untuk pelanggan dengan tunggakan dan nomor telepon.
- **Pemilihan:** backend mengambil pelanggan yang memiliki tunggakan lebih dari nol bulan, nomor HP, dan belum memiliki pengiriman berstatus berhasil.
- **Alur:** operator memulai dari `/kirim`, menyetujui konfirmasi, lalu frontend meminta `POST /api/kirim`; progress dipolling melalui `/api/progress`. Pengiriman dapat dihentikan melalui `POST /api/stop`.
- **Isi pesan:** controller memakai data pelanggan/tunggakan; helper gambar dan WhatsApp mengirim materi pesan.
- **Pencatatan:** hasil percobaan disimpan ke tabel `pengiriman`; frontend menyediakan `/riwayat` untuk daftar, filter dan ekspor.
- **Monitoring:** progress proses berjalan disimpan di `backend/progressState.js`, sedangkan hasil permanen dicatat di SQLite.
- **Bukti:** `frontend/src/pages/Kirim.jsx`, `backend/controllers/pengirimanController.js`, `backend/routes/pengirimanRoutes.js`, `backend/progressState.js`, `backend/helpers/generateImage.js`.

### Koneksi WhatsApp Gateway

- **Tujuan:** menginisialisasi sesi `whatsapp-web.js` dan menghubungkan akun WhatsApp.
- **QR:** manajer WhatsApp menghasilkan SVG QR dari challenge; halaman Kirim menampilkan QR ketika status `qr`.
- **Status:** API `/api/whatsapp/status`; frontend melakukan polling tiap 2,5 detik saat bukan ready dan tiap 5 detik saat ready.
- **Reconnect:** API `POST /api/whatsapp/reconnect`; kartu menyediakan aksi reconnect sesuai status.
- **Sesi:** data autentikasi lokal diarahkan ke path `.wwebjs_auth` oleh `backend/whatsapp/client.js`. Implementasi status, inisialisasi, disconnect dan reconnect berada di file itu.
- **Bukti:** `frontend/src/pages/Kirim.jsx`, `backend/whatsapp/client.js`, `backend/routes/pengirimanRoutes.js`, `backend/controllers/pengirimanController.js`.

**Alasan pemisahan konteks:** operator yang menghubungkan sesi gateway sedang mengelola prasyarat teknis konektivitas; operator yang mengirim himbauan sedang menjalankan proses komunikasi pelanggan dan memantau hasil. Keduanya memiliki status, aksi, dan endpoint berbeda, walaupun saling bergantung. Pemisahan navigasi dapat memudahkan pengguna menemukan tugas yang sedang dikerjakan. Implementasi aktual tetap menggabungkannya di `/kirim`.

## 10. User Flow Analysis

1. **Masuk:** buka `/sign-in`, selesaikan autentikasi Clerk; frontend memeriksa role admin. Pengguna admin diarahkan ke lokasi awal atau `/`. Role non-admin mendapat tampilan penolakan. Backend memvalidasi request `/api`.
2. **Unggah dan lihat pelanggan:** `/pelanggan` → pilih/seret file Excel → unggah → `POST /api/upload` → daftar diperbarui → cari/halaman data. Aksi pantau tindak lanjut memanggil endpoint tambah-dari-pelanggan lalu membuka detail.
3. **Kirim himbauan:** `/kirim` → frontend memuat pelanggan, progress dan status WA → gateway harus ready → konfirmasi → mulai `POST /api/kirim` → pantau polling progress → dapat stop. Pengiriman memerlukan sesi WA aktif.
4. **Hubungkan gateway:** di halaman yang sama, lihat QR/status → scan menggunakan WhatsApp → status diperbarui melalui polling; reconnect tersedia sesuai status.
5. **Periksa riwayat:** `/riwayat` → cari/filter status dan tanggal → navigasi halaman → ekspor Excel.
6. **Pantau tindak lanjut:** `/tindak-lanjut` → cari/filter daftar → buka `/tindak-lanjut/:id` → periksa detail/riwayat → verifikasi pembayaran atau terbitkan dokumen dan perbarui pelaksanaan.
7. **Konfigurasi dan laporan:** dari halaman tindak lanjut buka modal konfigurasi untuk aturan, atau modal ekspor dengan jenis laporan dan filter; backend menyediakan endpoint konfigurasi dan ekspor.

Kode tidak menjelaskan SOP pengguna, siapa yang berwenang menetapkan keputusan pembayaran, atau makna istilah operasional seperti kandidat SP/pemutusan. Hal-hal tersebut perlu konfirmasi Project Lead.

## 11. API, Database & Dependency Analysis

Endpoint yang terlihat di route backend:

| Endpoint | Fungsi |
|---|---|
| `GET /api/dashboard`, `GET /api/progress` | Dashboard dan progress pengiriman |
| `POST /api/upload`, `GET /api/pelanggan`, `DELETE /api/pelanggan/hapus-semua` | Unggah, daftar dan hapus data pelanggan |
| `GET /api/pengiriman` | Riwayat pengiriman dengan query filter/paginasi |
| `GET /api/whatsapp/status`, `POST /api/whatsapp/reconnect` | Status dan reconnect gateway |
| `POST /api/kirim`, `POST /api/stop` | Kontrol pengiriman |
| `GET /api/tindak-lanjut`, `GET /api/tindak-lanjut/:id` | Daftar dan detail episode |
| `POST /api/tindak-lanjut/tambah-dari-pelanggan` | Mulai pemantauan dari data pelanggan |
| `GET/PUT /api/tindak-lanjut/konfigurasi` | Baca/simpan konfigurasi |
| `POST /api/tindak-lanjut/:id/dokumen` | Terbitkan dokumen dan lampiran |
| `PATCH /api/tindak-lanjut/dokumen/:dokumenId/status` | Perbarui pelaksanaan dokumen |
| `POST /api/tindak-lanjut/:id/verifikasi-pembayaran` | Catat verifikasi pembayaran |
| `GET /api/tindak-lanjut/dokumen/:dokumenId/pdf`, `GET .../lampiran` | Unduh PDF/lampiran |
| `GET /api/laporan/ekspor` | Ekspor laporan |

Skema aktif yang dibuat `backend/database/db.js` meliputi tabel `pelanggan`, `pengiriman`, `tindak_lanjut`, `dokumen_tindak_lanjut`, `verifikasi_pembayaran`, `riwayat_tindakan`, dan `konfigurasi_tindak_lanjut`. Relasi penting yang terlihat: pengiriman terkait pelanggan; episode tindak lanjut dapat terkait pelanggan/pengiriman; dokumen, verifikasi, dan riwayat tindakan terkait tindak lanjut. Ada indeks untuk nomor pelanggan, status, tanggal dan foreign key terkait. Migrasi dilakukan dalam kode startup, bukan framework migrasi terpisah.

Ketergantungan yang perlu dijaga dalam restrukturisasi:

- Kontrak URL, query parameter, metode HTTP, bentuk respons, dan nama field frontend/backend.
- Header bearer Clerk dan identitas admin; proteksi ada di frontend serta middleware backend.
- Urutan route tindak lanjut, terutama route statis konfigurasi/dokumen dan route parameter `/:id`.
- Relasi episode, dokumen, verifikasi, timeline, dan sinkronisasi data lama.
- Status proses pengiriman di memori berbeda dari histori permanen SQLite.
- Upload memakai Multer dan helper pemrosesan Excel; dokumen memiliki upload dan download lampiran.
- Pembuatan dokumen bergantung pada helper PDF; gambar pesan bergantung pada helper gambar dan WhatsApp.
- API frontend menetapkan `BASE_URL` sebagai `http://localhost:3000/api`, sehingga konfigurasi deployment lintas environment perlu diperhatikan.

Database operasional tidak diperiksa langsung; kesimpulan schema diambil dari source `db.js` dan dokumen yang tersedia. File environment tidak dibaca. Tidak ada klaim tentang data aktual, kredensial, atau deployment.

## 12. Responsive & Accessibility Findings

**Bukti responsif:** ada breakpoint pada kartu dashboard, padding halaman, serta `overflow-x-auto` pada tabel pelanggan, dashboard dan riwayat. Tabel pelanggan/riwayat/tindak lanjut menyatakan minimum lebar 1100/960/1280px. Halaman detail memiliki area tab yang scroll horizontal.

**Temuan:**

- Tabel lebar tetap dapat membutuhkan scroll horizontal di tablet/mobile; ini eksplisit pada kode.
- Sidebar menggunakan lebar tetap 240px atau 64px dan margin konten inline; tidak tampak drawer atau tombol buka sidebar khusus layar kecil.
- Dashboard memiliki breakpoint grid hingga satu kolom; ini bukti responsive untuk kartu, bukan bukti semua halaman responsif.
- Beberapa tombol ikon sidebar tidak tampak memiliki accessible name/`aria-label`; dalam keadaan collapsed nama menu juga tersembunyi.
- Logo Header menggunakan alt generik “Logo”, sedangkan AuthLayout memakai alt yang lebih deskriptif.
- Filter tabel umumnya memakai elemen input/select native; beberapa memiliki focus styling. Implementasi label yang terhubung secara semantik tidak dapat dipastikan hanya dari pencarian atribut global.
- Tidak ditemukan bukti cukup untuk mengukur kontras warna, perilaku keyboard seluruh modal, urutan fokus, pembaca layar, atau pengujian viewport nyata.

## 13. UX Problem List

| Prioritas | Temuan dan bukti | Dampak |
|---|---|---|
| **High** | Halaman `/tindak-lanjut` memiliki tabel min-width 1280px, filter pencarian/bulan/status/kandidat/tanggal, modal konfigurasi dan ekspor (`TindakLanjut.jsx`) | Area kerja padat dan membutuhkan scroll horizontal pada layar lebih sempit |
| **High** | Koneksi QR/status WhatsApp berada bersama proses pengiriman pada `/kirim` (`Kirim.jsx`, `Sidebar.jsx`) | Dua tugas dengan tujuan dan status berbeda berbagi halaman/navigasi |
| **High** | Tidak ada menu koneksi gateway khusus; hanya kartu dalam halaman kirim (`Sidebar.jsx`, `Kirim.jsx`) | Pengguna harus masuk ke konteks pengiriman untuk mengakses pengelolaan koneksi |
| **Medium** | Dashboard menampilkan KPI pelanggan, ringkasan kirim/monitoring, dan tabel pelanggan/prioritas yang juga memiliki halaman khusus (`Dashboard.jsx`) | Dapat menambah pengulangan informasi dan beban visual |
| **Medium** | Tabel pelanggan, riwayat dan tindak lanjut memakai implementasi berbeda; sejumlah fungsi tumpang tindih (`DataTable.jsx`, `PelangganTable.jsx`, `Riwayat.jsx`, `TindakLanjut.jsx`) | Perubahan perilaku tabel berpotensi perlu diterapkan di beberapa lokasi |
| **Medium** | Sidebar collapsed menyembunyikan label menu dan kontrol tidak tampak memberi accessible name (`Sidebar.jsx`) | Navigasi ikon saja dapat sulit dikenali, khususnya dengan pembaca layar |
| **Medium** | Header diimpor secara individual; belum tampak page title/breadcrumb bersama di layout (`App.jsx`, imports halaman) | Pola judul dan struktur global dapat berbeda antarhalaman |
| **Low** | Header menampilkan “Dashboard Monitoring Penagihan” pada semua halaman karena teks tetap (`Header.jsx`) | Judul kontekstual halaman tidak tercermin di header |
| **Low** | Nama “Status Tindak Lanjut” tidak mencakup seluruh fungsi halaman, termasuk dokumen, verifikasi, konfigurasi dan ekspor (`Sidebar.jsx`, `TindakLanjut.jsx`) | Pengguna baru mungkin tidak menduga cakupan menu |

Prioritas adalah evaluasi UX dari bukti implementasi, bukan pengukuran dampak penggunaan lapangan.

## 14. Initial Restructuring Recommendations

- **Information architecture:** pertimbangkan kelompok kerja “Pelanggan”, “Pengiriman Himbauan”, “Koneksi WhatsApp”, “Riwayat”, dan “Tindak Lanjut/penertiban”. Validasi urutan berdasarkan tugas operator.
- **Navigation:** pisahkan akses ke koneksi gateway dari alur mengirim pesan. Pertimbangkan subnavigasi untuk dokumen/verifikasi jika pengguna memang mengaksesnya sebagai tugas mandiri.
- **Page layout:** tetapkan pola konsisten untuk judul halaman, ringkasan, filter, aksi utama, konten tabel, dan status loading/error/empty.
- **Component architecture:** telaah ekstraksi komponen internal modal/progress/Koneksi WA dan modal tindak lanjut. Standarkan primitive tabel/filter/paginasi dengan konfigurasi fitur tanpa memaksa tabel berbeda menjadi satu pola.
- **Dashboard:** prioritaskan metrik monitoring yang membutuhkan tindakan cepat; batasi daftar rinci yang sudah ada di halaman khusus. Pertahankan ranking tunggakan bila prioritas memang penting bagi operator.
- **Data presentation:** pertahankan tabel untuk record operasional dan riwayat; gunakan kartu untuk ringkasan; gunakan timeline untuk rangkaian tindakan yang memiliki waktu/urutan. Hindari grafik tren sampai tersedia data historis yang sesuai.
- **Pemisahan fitur:** perlakukan konektivitas gateway sebagai prasyarat/infrastruktur pengiriman dengan status dan aksi sendiri; alur himbauan berfokus pada seleksi antrean, konfirmasi, progres, stop dan hasil.
- **Dokumentasi:** perbarui peta database agar sesuai dengan tabel aktif yang didefinisikan dalam kode saat rencana implementasi dilakukan.

Semua butir di atas rekomendasi awal; tidak ada perubahan implementasi dilakukan dalam audit ini.

## 15. Risk & Dependency

1. **Autentikasi:** perpindahan layout/route dapat melewati proteksi atau mengubah redirect admin/non-admin.
2. **Kontrak API:** perubahan nama route atau query memengaruhi helper `api.js`, controller, dan proses bisnis.
3. **Riwayat dan episode:** pengiriman, tindak lanjut, verifikasi dan dokumen memiliki relasi; perubahan tampilan perlu mempertahankan identitas episode serta sejarah.
4. **Pengiriman asinkron:** progress disimpan in-memory, dipolling; restart backend dapat menghilangkan progress aktif meskipun histori tersimpan.
5. **WhatsApp:** state QR, sesi lokal, reconnect dan client wrapper memiliki siklus hidup sendiri; pemindahan komponen UI tidak mengubah kontrak state gateway.
6. **Unggah berkas:** struktur kolom Excel dan validasi data merupakan dependensi dari proses pelanggan.
7. **Dokumen:** terbitan, file lampiran, PDF dan status pelaksanaan saling terkait.
8. **Skema:** migrasi skema dijalankan saat startup. Perubahan schema/relasi memerlukan perhatian terpisah; redesign frontend sebaiknya tidak menyiratkan kontrak field baru tanpa koordinasi.
9. **Deployment:** API frontend diarahkan ke localhost secara tetap pada source yang diperiksa.
10. **Dokumentasi usang:** dokumen database menyebut skema yang lebih kecil dari skema aktif, berisiko menyesatkan perencanaan.

## 16. Questions & Unknowns

- Siapa pengguna operasional dan tugas harian apa yang paling sering dilakukan?
- Apakah pendaftaran akun memang diperlukan, atau akun admin dikelola di luar aplikasi?
- Apakah QR dan reconnect perlu tersedia untuk semua admin, atau role tertentu?
- Apa definisi bisnis “pelanggan hari ini”, “aktif”, “dihimbau unik”, dan “selesai/lunas”?
- Bagaimana aturan resmi klasifikasi kandidat SP/pemutusan dan siapa yang menetapkannya?
- Apakah operator memakai perangkat mobile/tablet, dan ukuran layar yang menjadi target?
- Apakah pencarian/filter pelanggan perlu server-side untuk volume data nyata?
- Apakah ekspor dan detail tindak lanjut dipakai sebagai dokumen audit formal?
- Apa deployment API dan kebijakan penyimpanan sesi WhatsApp yang berlaku?
- Kondisi database aktual, volume record, durasi query dan perilaku produksi tidak diperiksa.
- Uji aksesibilitas, keyboard, kontras, dan layout visual pada browser tidak dilakukan.

**Catatan berkas proyek:** `penting.txt` mencatat isu commit kelima terkait penyiapan data pelanggan/tunggakan untuk tabel undangan dengan urutan tunggakan tertinggi. Kode dashboard saat ini memang menyediakan ranking tunggakan (`Dashboard.jsx`), tetapi hubungan tepatnya dengan catatan commit tidak dapat dipastikan tanpa melihat riwayat commit.

**Berkas yang tidak diperiksa:** environment/secrets, dependency terpasang, build output/cache, dan database biner. Tidak ada klaim audit visual runtime maupun validasi data produksi.
