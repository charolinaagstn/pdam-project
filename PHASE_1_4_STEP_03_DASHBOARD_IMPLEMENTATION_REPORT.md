# PHASE 1.4 — STEP 03 DASHBOARD IMPLEMENTATION REPORT

## 1. Ringkasan perubahan

Halaman `/` direstrukturisasi menjadi pusat ringkasan untuk data pelanggan aktif, monitoring historis, pemantauan terbaru, analisis tunggakan, dan daftar pelanggan bertab. Field, endpoint, agregasi bisnis, serta perilaku chart dan tabel dipertahankan. Loading, empty, error, dan retry diberi tampilan terpisah.

## 2. Branch dan Git baseline

- Branch: `feat/phase-1-4-application-shell`
- HEAD baseline: `31743c4`
- Working tree sudah berisi perubahan Step 01 dan Step 02 sebelum Step 03. Perubahan tersebut dipertahankan.
- Tidak ada commit, merge, rebase, stash, push, atau perubahan backend.

## 3. File Step 03 yang berubah

- `frontend/src/pages/Dashboard.jsx` — restrukturisasi dashboard, state request, layout responsif, daftar monitoring, chart empty state, dan tab aksesibel.
- `frontend/src/components/PageHeader.jsx` — deskripsi `/` disesuaikan dengan teks yang diwajibkan Blueprint.
- `PHASE_1_4_STEP_03_DASHBOARD_IMPLEMENTATION_REPORT.md` — laporan ini.

Dokumen implementasi melarang perubahan PageHeader global, sementara bagian PageHeader dan acceptance criteria mewajibkan deskripsi route `/` yang berbeda dari teks aktif. Perubahan PageHeader dibatasi pada satu string agar memenuhi teks yang diwajibkan tanpa mengubah struktur shell atau route lain.

## 4. Struktur sebelum dan sesudah

Sebelumnya, dashboard menampilkan KPI aktif, ringkasan historis, dan tabel pemantauan dalam satu blok; chart dan dua tabel tampil berurutan tanpa pemisahan navigasi daftar.

Sekarang urutannya adalah:

1. PageHeader shell: **Ringkasan**.
2. Data Pelanggan Aktif: empat KPI dan tautan ke Data Pelanggan saat kosong.
3. Monitoring historis: lima KPI dan tautan ke Riwayat serta Tindak Lanjut.
4. Pemantauan terbaru: tabel desktop dan kartu mobile.
5. Analisis tunggakan: chart yang ada atau empty state.
6. Daftar Pelanggan: tab Pelanggan Hari Ini / Prioritas Tunggakan.

## 5. Feature Preservation D-01 sampai D-06

- **D-01 — Lulus secara implementasi:** empat metrik tetap memakai `tunggakan`, `pelangganHariIni`, total `total`, dan rata-rata nilai `total` yang tersedia. Rumus agregasi sama dengan sebelumnya.
- **D-02 — Lulus secara implementasi:** lima metrik tetap memakai `monitoringSummary`; tautan ke `/riwayat` dan `/tindak-lanjut` dipertahankan.
- **D-03 — Lulus secara implementasi:** `TunggakanChart` tidak diubah. Ranking, tooltip, legend, serta Top 10/20/50 tetap tersedia. Dashboard menyediakan empty state ketika `tunggakan` kosong.
- **D-04 — Lulus secara implementasi:** tabel Pelanggan Hari Ini tetap memakai kolom No, Nama, Alamat, Bulan, Total, pencarian nama/alamat, sorting, page size 10/25/50, dan pagination dari `DataTable`.
- **D-05 — Lulus secara implementasi:** tabel Prioritas Tunggakan tetap memakai kolom Ranking, Nama, Alamat, Bulan, Total, default sort `total desc`, pencarian, sorting, page size, dan pagination.
- **D-06 — Lulus secara implementasi:** seluruh item `recentMonitoring` yang dikirim API dirender beserta nomor, nama, snapshot tunggakan, hasil WA, tindak lanjut, pembayaran, dan link detail berbasis `item.id`.

## 6. API dan field

Frontend tetap memanggil `getDashboard()` dari service aktif (`GET /api/dashboard`). Field yang digunakan:

- `tunggakan`, `pelangganHariIni`
- `monitoringSummary.totalPelangganDihimbau`, `totalPengirimanBerhasil`, `totalPengirimanGagal`, `totalDalamPemantauan`, `totalSelesaiAtauLunas`, `totalMonitoring`, `totalRiwayatPengiriman`
- `recentMonitoring` dengan `id`, `no_pelanggan`, `nama`, `episode_ke`, `bulan_tunggakan`, `total_tunggakan`, `hasil_pengiriman`, `status_tindak_lanjut`, dan `status_pembayaran`

`backend/controllers/dashboardController.js`, routes backend, API service, database, dan autentikasi tidak diubah.

## 7. Tab dan state tabel

Kedua `DataTable` selalu ter-mount; panel yang tidak aktif memakai atribut `hidden`. Ini menjaga state internal tiap tabel saat pengguna berpindah tab. Tab menyediakan `role=tablist/tab/tabpanel`, `aria-selected`, roving `tabIndex`, serta navigasi keyboard ArrowLeft/ArrowRight/Home/End.

Dalam pemeriksaan harness, tab kedua terpilih saat diklik dan pencarian pada tab pertama tetap ada setelah kembali. Page size, sort, dan pagination tetap dikelola terpisah oleh instance `DataTable` masing-masing.

## 8. Loading, empty, error, retry

- Loading menggunakan skeleton beberapa section, bukan spinner halaman penuh.
- Empty data aktif menampilkan nilai nol, penjelasan, dan tautan ke `/pelanggan`.
- Empty histori, pemantauan terbaru, chart, dan tabel memiliki pesan masing-masing.
- Error request dibedakan dari data kosong dan menyediakan **Coba Lagi**. Error saat refresh mempertahankan data yang telah dimuat dan menampilkan pesan pembaruan gagal.
- Respons error API dikenali dari field `error`; validasi response minimum dilakukan di halaman tanpa mengubah service/API.

## 9. Responsivitas dan screenshot

Dashboard dirender di browser melalui harness lokal dengan payload sintetis. Pengukuran `document.documentElement.scrollWidth` sama dengan lebar viewport pada semua profil, tanpa overflow horizontal:

| Profil | Viewport | Lebar dokumen |
|---|---:|---:|
| Desktop large | 1440 × 900 | 1425 px (scrollbar vertikal 15 px) |
| Desktop | 1366 × 768 | 1351 px (scrollbar vertikal 15 px) |
| Tablet portrait | 768 × 1024 | 768 px |
| Mobile | 390 × 844 | 390 px |
| Mobile compact | 360 × 800 | 360 px |

Screenshot browser dari harness tersedia di `%TEMP%\pdam-dash-step03\` dengan suffix `-cdp.png`. Screenshot memakai data sintetis; bukan bukti data aktual atau sesi Admin.

## 10. Functional checks

- Dashboard menerima payload simulasi dengan nilai KPI, record monitoring, dan tabel.
- Link record pertama menghasilkan `/tindak-lanjut/101` sesuai ID item simulasi.
- Tab berpindah, pencarian tab pertama tetap tersimpan setelah kembali, dan opsi chart Top 10/20/50 muncul.
- State empty terdeteksi untuk data aktif, histori, pemantauan terbaru, chart, dan tabel prioritas.
- State error menampilkan pesan dan tombol retry.
- Pemeriksaan memakai payload simulasi lokal, tanpa request API operasional dan tanpa tindakan bisnis.

## 11. Build, ESLint, dan diff

- `npm run build`: **lulus**. Bundle JavaScript sekitar 960.65 kB dan Vite menampilkan peringatan ukuran chunk di atas 500 kB.
- ESLint terarah pada Dashboard, PageHeader, SummaryCard, TunggakanChart, dan DataTable: **lulus**, tanpa error.
- `git diff --check`: **lulus**. Git hanya memberi peringatan line ending LF/CRLF pada file yang berubah.
- `npm run lint`: **gagal pada enam error baseline** `react-hooks/set-state-in-effect` di DetailTindakLanjut, Kirim (dua), Pelanggan, Riwayat, dan TindakLanjut. Tidak ada error lint baru pada Dashboard atau file Step 03 lainnya.

## 12. Lint baseline versus error baru

Sebelum Step 03, lint penuh telah menunjukkan enam error yang sama pada enam halaman di atas. Hasil akhir tetap enam; tidak ada error pada `Dashboard.jsx` atau `PageHeader.jsx`.

## 13. Bukti visual dan batas QA

Browser tersedia untuk render harness React pada lima viewport yang ditentukan. Aplikasi produksi tidak dapat diuji melalui route Admin karena sesi Clerk/Admin tidak tersedia. Karena itu, pemeriksaan ini tidak membuktikan request dashboard terautentikasi, tampilan data database aktual, atau regresi shell lengkap.

## 14. Known issues / blockers

- Review visual pada aplikasi dengan sesi Admin dan data aktual masih perlu dilakukan Project Lead.
- Lint penuh masih memiliki enam baseline error di luar cakupan dashboard.
- Build masih memberi peringatan chunk JavaScript besar yang sudah di luar scope restrukturisasi ini.

## 15. Perubahan final dan status Git

Perubahan kumulatif yang masih ada:

- Step 01/02 tracked: `frontend/src/App.jsx`, `frontend/src/components/Header.jsx`, `frontend/src/components/Sidebar.jsx`, `frontend/src/index.css`, `frontend/src/pages/DetailTindakLanjut.jsx`, `frontend/src/pages/Kirim.jsx`, `frontend/src/pages/Pelanggan.jsx`, `frontend/src/pages/Riwayat.jsx`, dan `frontend/src/pages/TindakLanjut.jsx`.
- Step 03 tracked: `frontend/src/pages/Dashboard.jsx`.
- File tidak terlacak yang sudah ada sebelum Step 03: `WEBSITE_PDAM_PROJECT_DISCOVERY_UX_AUDIT.md`, `frontend/src/components/PageHeader.jsx`, `frontend/src/hooks/`, dan `frontend/src/pages/KoneksiWhatsApp.jsx`.
- File laporan baru: `PHASE_1_4_STEP_03_DASHBOARD_IMPLEMENTATION_REPORT.md`.

Tidak ada file backend berubah. Dokumentasi audit yang tidak terlacak tetap tidak diubah. Tidak ada file harness sementara tersisa di workspace. Tidak ada commit.

## 16. Rekomendasi langkah berikutnya

Project Lead meninjau laporan dan screenshot, lalu membuka route `/` menggunakan sesi Admin dengan data aktual untuk mengonfirmasi nilai KPI dan visual akhir. Step 03 siap untuk review, bukan dinyatakan diterima sebelum review tersebut.
