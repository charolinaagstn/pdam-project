# PHASE 1.4 — STEP 03.1 DASHBOARD STATUS VISUALIZATION REPORT

## 1. Ringkasan perubahan

Tiga kolom status pada section **Pemantauan Tindak Lanjut Terbaru** kini memakai badge pill dengan ikon dekoratif, warna semantik, border ringan, dan label teks. Presentasi hasil WA, tahap tindak lanjut, dan pembayaran dipetakan terpisah.

## 2. File yang diubah

- `frontend/src/pages/Dashboard.jsx` — mapping presentasi status dan komponen lokal `StatusBadge` untuk sel desktop dan kartu mobile.
- `PHASE_1_4_STEP_03_1_DASHBOARD_STATUS_VISUALIZATION_REPORT.md` — laporan ini.

Tidak ada file tambahan permanen selain laporan. Fixture/harness QA lokal sudah dibersihkan.

## 3. Pemetaan enum aktual ke tampilan

Pemetaan enum dan label dicocokkan dengan `frontend/src/pages/TindakLanjut.jsx` dan `backend/controllers/tindakLanjutController.js`. Label yang tampil di Dashboard sebelum Step 03.1 tetap dipertahankan untuk status yang dikenal.

| Kolom | Enum | Tampilan |
|---|---|---|
| Hasil WA | `berhasil` | Hijau, `CheckCircle2`, “Berhasil” |
| Hasil WA | `gagal` | Merah, `XCircle`, “Gagal” |
| Hasil WA | `belum_dikirim` | Amber, `Clock3`, “Belum Dikirim” |
| Hasil WA | kosong | Netral, `Minus`, fallback lama “Belum Dikirim” |
| Tindak lanjut | `dalam_pemantauan` | Biru, `Eye`, “Dalam Pemantauan” |
| Tindak lanjut | `sp1`, `sp2`, `sp3` | Amber, `FileText`, label Dashboard “SP 1”, “SP 2”, “SP 3” |
| Tindak lanjut | `surat_pemutusan_sementara` | Orange, `FileWarning`, “Surat Pemutusan” |
| Tindak lanjut | `proses_lapangan` | Indigo, `Wrench`, “Proses Lapangan” |
| Tindak lanjut | `pemutusan_sementara_terlaksana` | Rose, `ShieldAlert`, “Pemutusan Terlaksana” |
| Tindak lanjut | `ditunda_dibatalkan` | Slate, `PauseCircle`, “Ditunda / Dibatalkan” |
| Tindak lanjut | `selesai` | Hijau, `CheckCircle2`, “Selesai” |
| Pembayaran | `lunas_terverifikasi` | Hijau, `BadgeCheck`, “Lunas Terverifikasi” |
| Pembayaran | `masih_menunggak` | Merah, `AlertCircle`, “Masih Menunggak” |
| Pembayaran | `belum_diverifikasi` | Amber, `Clock3`, “Belum Diverifikasi” |
| Pembayaran | `perlu_klarifikasi` | Violet, `Search`, “Perlu Klarifikasi” |

Status unknown ditampilkan dengan ikon `CircleHelp`, label nilai yang diterima, dan warna slate netral. Nilai kosong di tindak lanjut/pembayaran memakai `Minus` dan fallback `—`. Ikon diberi `aria-hidden`; label tetap menjadi teks badge yang dibaca.

## 4. Bukti pelestarian data dan label

`StatusBadge` hanya membaca nilai `recentMonitoring` dan memilih ikon/kelas/teks untuk presentasi. Tidak ada transformasi record atau perubahan status. Mapping label lama tetap digunakan untuk status dikenal; teks nilai tidak dikenal tetap ditampilkan. Jumlah/urutan item, snapshot tunggakan, kolom, serta link `/tindak-lanjut/:id` tidak diubah. WA, tindak lanjut, dan pembayaran tetap independen.

## 5. QA visual dan fungsional

Harness React lokal memakai sembilan fixture sintetis untuk status berhasil/gagal/belum dikirim, seluruh tahap tindak lanjut, seluruh status pembayaran, nilai kosong, dan nilai unknown. Tidak memakai database operasional.

- Desktop: render status dalam tabel; sembilan record dan link detail tampil.
- Mobile: render status dalam kartu bertingkat; badge terbaca dan tidak melebar keluar viewport.
- Kelima viewport acceptance diperiksa; `scrollWidth` sama dengan lebar viewport, tanpa horizontal overflow.
- Status known, unknown, dan fallback kosong terlihat dalam teks dan ikon; tidak hanya dibedakan melalui warna.
- Link detail tetap muncul untuk seluruh item.

Screenshot:

- Desktop: `%TEMP%\pdam-dash-step03-1\desktop.png`
- Mobile: `%TEMP%\pdam-dash-step03-1\mobile.png`
- Profil tambahan: `%TEMP%\pdam-dash-step03-1\desktop-large.png`, `tablet.png`, dan `mobile-compact.png`.

Lebar dokumen terukur: desktop large 1425 px dari viewport 1440 (scrollbar vertikal 15 px), desktop 1351 px dari 1366, tablet 768 px, mobile 390 px, dan mobile compact 360 px.

Screenshot memakai fixture sintetis, bukan data aktual atau route Admin terautentikasi.

## 6. Quality checks

- `npm run build`: berhasil; Vite tetap memberi peringatan bundle JavaScript sekitar 961 kB.
- ESLint terarah `src/pages/Dashboard.jsx`: berhasil tanpa error.
- `git diff --check`: berhasil; hanya ada peringatan line ending Git pada beberapa file kumulatif.
- Tidak ada dependency baru.

## 7. Batas pengujian dan known issues

Route Admin dan data database aktual tidak diuji karena sesi Clerk/Admin tidak tersedia. Pemeriksaan variasi status dilakukan dengan harness fixture. Enam error ESLint penuh yang sudah tercatat dari Step 03 tetap berasal dari halaman lain; Step 03.1 tidak menambah error lint.

## 8. API, backend, database, dan WhatsApp

Tidak ada perubahan API, service, backend, controller, database, autentikasi, atau kontrak data. Tidak ada pengiriman WhatsApp nyata dan tidak ada perubahan record operasional.

## 9. Git status

- Branch: `feat/phase-1-4-application-shell`
- Step 03.1 menyentuh Dashboard saja, di luar file laporan ini.
- Perubahan kumulatif Step 01, Step 02, dan Step 03 tetap ada di working tree.
- Tidak ada commit, merge, rebase, stash, atau push.
- Step 04 Data Pelanggan belum dimulai.
