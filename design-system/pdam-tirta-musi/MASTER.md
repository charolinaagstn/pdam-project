# Design System Master — PDAM Tirta Musi (Unit Pelayanan KM IV)

> **Phase 2 Revision (v2.0) — Established Theme Adoption:**
> Dokumen ini diperbarui dari revisi awal (`Minimalism & Swiss Style` + `Sora` / `Plus Jakarta Sans`) menjadi implementasi penuh tema populer dan mapan dari katalog aktif **`ui-ux-pro-max`**: **`Fluent 2`** (`fluent-2`, Active, Platform/System), dipadukan secara terarah dengan **`Data-Dense Dashboard`** (`data-dense-dashboard`, Active) untuk kepadatan tabel/KPI operasional dan **`Inclusive Design` / `Accessible & Ethical`** (`inclusive-design`, `accessible-and-ethical`, Active) untuk standar kontras tinggi, status non-color-only, fokus keyboard, dan reduced motion.

---

## 1. Bukti Sumber Katalog `ui-ux-pro-max`

- **Skill Path:** `.agents/skills/ui-ux-pro-max/` (`catalog-summary.json` verifiedAt `2026-08-13`; 79 searchable styles: 50 active, 29 supplemental, 9 deprecated).
- **Catatan Popularitas:** `styles.csv` tidak menyimpan metrik angka popularitas; pemilihan "popular theme" dimaknai sebagai sistem desain yang mapan dan dikenal luas di kategori **Active** serta relevan tinggi untuk aplikasi operasional layanan publik. (`google-fonts.csv` menyediakan `Popularity Rank` untuk font: `Public Sans` #54, `IBM Plex Mono` #63).
- **Tema Primer:** **`Fluent 2`** (`fluent-2`, Active, Platform/System) — sistem desain enterprise line-of-business Microsoft yang sangat akrab bagi operator kantor layanan publik/Windows/Excel, dengan hierarki tenang, lapisan netral Mica, kontrol bersudut tegas `4px`, stroke elevasi halus, indikator navigasi vertikal `3px`, Pivot tab bergaris bawah, MessageBar bertepi aksen kiri, dan input fokus aksen bawah.
- **Pengaruh Sekunder Kompatibel:**
  - `Data-Dense Dashboard` (`data-dense-dashboard`, Active) — ranking #1 untuk `"dashboard enterprise admin"`.
  - `Inclusive Design` & `Accessible & Ethical` (`inclusive-design`, `accessible-and-ethical`, Active) — ranking #1–#2 untuk query operasional layanan publik.
- **Aset Terkait:**
  - `tokens.css` — CSS custom properties `--f2-*` (sumber kebenaran tunggal).
  - `tokens.json` — representasi terstruktur token desain.
  - `preview.html` — specimen visual referensi untuk membandingkan aplikasi aktual.

---

## 2. Identitas Visual & Prinsip Arsitektur

1. **Layered Mica Neutral Shell:** Kanvas netral `#F0F2F5` membingkai rail navigasi `#F6F7F9` dan panel Layer 1 `#FFFFFF` dengan hairline stroke `#DDE1E7` serta bottom-edge stroke `#C7CDD6`. Tidak ada gradient SaaS berlebihan, efek blur kaca berat, atau bayangan mengambang yang ramai.
2. **Perumda Tirta Musi × Fluent Communication Cobalt:** Biru institusional `#0F5499` (kontras `7.54:1` terhadap putih) terinspirasi dari `logo.png` dan Fluent Communication Blue, dengan aksen trim tipis Ampera Gold `#D4B12A` hanya pada penanda identitas resmi. Tidak ada ornamen tetesan air atau ombak klise.
3. **Eliminasi Card Soup:** Metrik sejenis dikelompokkan dalam **Unified Hairline-Divided Metric Strip** alih-alih 4 kartu mengambang terpisah.
4. **Crisp Geometry:** Sudut `4px` untuk tombol, input, select, badge; `6px` untuk item navigasi; `8px` untuk panel/kartu/tabel/MessageBar; `10px` untuk modal dialog.
5. **Tipografi Civic & Tabular:**
   - **`Public Sans`** (USWDS government/public service variable font, Popularity Rank #54) untuk seluruh judul, label, dan isi — menggantikan `Sora` + `Plus Jakarta Sans`.
   - **`IBM Plex Mono`** (Popularity Rank #63) untuk ID pelanggan, nomor pelanggan, nomor WhatsApp, nomor surat, dan data tabular teknis.
6. **Inclusive Status Semantics:** Setiap status selalu menggunakan kombinasi **warna semantik AA+ + ikon Lucide + label teks eksplisit**. Tidak pernah mengandalkan warna saja.

---

## 3. Token Warna Utama

| Role | Token | Hex | Catatan Kontras |
|------|-------|-----|-----------------|
| Brand Primary | `--f2-brand` | `#0F5499` | `7.54:1` vs `#FFFFFF` |
| Brand Hover | `--f2-brand-hover` | `#0B3F75` | `10.2:1` vs `#FFFFFF` |
| Brand Deep (Auth) | `--f2-brand-deep` | `#0A3563` | Panel institusional autentikasi |
| Brand Soft | `--f2-brand-soft` | `#EBF3FA` | Highlight aktif & info tint |
| Institutional Trim | `--f2-gold` | `#D4B12A` | Trim 2–3px Ampera Bridge |
| Canvas (Layer 0) | `--f2-canvas` | `#F0F2F5` | Latar kerja utama |
| Shell (Nav/Topbar) | `--f2-shell` | `#F6F7F9` | Sidebar & command bar |
| Surface (Layer 1) | `--f2-surface` | `#FFFFFF` | Panel, DataGrid, Modal |
| Hairline Border | `--f2-border` | `#DDE1E7` | Pemisah struktur |
| Control Border | `--f2-border-control` | `#8A94A6` | `>= 3:1` UI boundary |
| Primary Ink | `--f2-ink-1` | `#1B2028` | `~16.2:1` vs `#FFFFFF` |
| Secondary Ink | `--f2-ink-2` | `#374151` | `~10.3:1` vs `#FFFFFF` |
| Muted / Meta Ink | `--f2-ink-3` | `#525C6A` | `~6.7:1` vs `#FFFFFF` |
| Success | `--f2-success` | `#0E6027` on `#EDF7EF` | Berhasil / Lunas / Terhubung |
| Warning | `--f2-warning` | `#8A4B00` on `#FFF6E5` | Menunggu / Belum Verifikasi / SP1–2 |
| Escalated | `--f2-escalated` | `#9A3412` on `#FFF2EB` | SP3 / Surat Pemutusan |
| Danger | `--f2-danger` | `#A4161A` on `#FDF1F1` | Gagal / Menunggak / Destruktif |
| Info | `--f2-info` | `#0F5499` on `#ECF3FA` | Pemantauan / Kandidat SP / Proses |
| Violet / Clarify | `--f2-violet` | `#4E2A84` on `#F4EFFA` | Perlu Klarifikasi / Proses Lapangan |

---

## 4. Shell, Komponen, & Pola Interaksi Fluent 2

- **Top Command Bar (`56px` sticky, Mica subtle blur):** Berisi toggle rail sidebar (desktop) / tombol menu (mobile), konteks institusional (`Unit Pelayanan KM IV` + judul rute aktif pada desktop), penanda tanggal operasional, dan Persona Admin (`UserButton`).
- **Left Navigation Rail (`244px` expanded / `60px` collapsed):** Header logo sejajar `56px` tanpa tabrakan tombol collapse, grup label tenang, item aktif **raised white pill + `3px` vertical cobalt indicator**, tooltip fixed saat collapsed, drawer responsif dengan focus trap dan `Escape` di mobile.
- **Fluent Input/Select/Textarea:** Border `1px solid #8A94A6`, radius `4px`, dan garis fokus bawah `2px solid #0F5499` + ring `:focus-visible`.
- **Fluent Pivot Tabs:** Garis bawah penuh + tab aktif dengan indikator bawah cobalt `2px–3px` (dipakai di daftar Dashboard & 4 tab Detail Tindak Lanjut).
- **Fluent MessageBar:** Bar peringatan/info/error/sukses dengan tepi kiri `3px` semantik, ikon Lucide, teks ringkas, dan tombol aksi opsional.
- **DataGrid:** Header `#F7F8FA` uppercase 11px `Public Sans` bold, baris compact dengan hover `#EEF3F9`, sticky header pada tabel padat, angka `tabular-nums`, kode/ID `IBM Plex Mono`, dan tampilan record card lengkap pada mobile (`< sm` / `< md`).
- **Motion:** Halus (`120ms–240ms`, `cubic-bezier(0.33, 0, 0, 1)`), mematuhi `@media (prefers-reduced-motion: reduce)`.

---

## 5. Komposisi Spesifik per Halaman

1. **Auth (`/sign-in`, `/sign-up`):** Split gateway arsitektural solid deep-navy `#0A3563` + trim emas `#D4B12A` + logo resmi di pelat putih bersih + form Clerk berpenampilan Fluent 2.
2. **Dashboard (`/`):** Unified 4-metric strip aktif, 2-panel Domain Ledger historis (memisahkan unit `pelanggan unik`, `percobaan`, `episode`), DataGrid pemantauan terbaru, grafik ranking tunggakan dengan segmented control `Top 10 / 20 / 50`, serta Pivot Tabs untuk `Pelanggan Hari Ini` & `Prioritas Tunggakan`.
3. **Data Pelanggan (`/pelanggan`):** Panel Upload Excel horizontal ringkas agar DataGrid segera terlihat di desktop, DataGrid 12/13 kolom lengkap (plus record card mobile), dan modal hapus `"HAPUS SEMUA"`.
4. **Pengiriman Himbauan (`/kirim`):** MessageBar kesiapan WhatsApp, unified 4-metric strip, ProgressPanel real-time, serta 2-kolom Dispatch Console (spesifikasi estimasi + tombol konfirmasi kirim).
5. **Koneksi WhatsApp (`/koneksi-whatsapp`):** 2-panel Device Sheet (status/akun/aksi + panel QR Pairing berzona tenang kontras tinggi).
6. **Riwayat Pengiriman (`/riwayat`):** Audit Log Ledger dengan command bar, filter toolbar sejajar, DataGrid 8 kolom, pagination server-side, dan record card mobile.
7. **Tindak Lanjut (`/tindak-lanjut`):** Case Management Console dengan SOP MessageBar, 4-cell case summary strip, filter toolbar 5 parameter, DataGrid 11 kolom, modal Konfigurasi & Ekspor 6 laporan, dan record card mobile.
8. **Detail Tindak Lanjut (`/tindak-lanjut/:id`):** Dossier Header terstruktur, 4 Fluent Pivot Tabs (`SP1–SP3`, `Pemutusan Sementara & BA`, `Verifikasi Pembayaran`, `Timeline & Log WA`), form `5/7` berpanel rapi, serta timeline kronologis vertikal.
