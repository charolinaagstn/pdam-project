# Page Override — Tindak Lanjut & Detail (`/tindak-lanjut`, `/tindak-lanjut/:id`)

> Overrides `../MASTER.md` specifically for case administration and episode dossiers.

- **Tindak Lanjut Console:** Lead with a compact SOP MessageBar (`warning` if unconfirmed, `info` if confirmed) containing the `Atur Klasifikasi & Kop` action button, followed by a unified 4-cell hairline Case Summary Strip and a structured 5-filter DataGrid Command Bar.
- **11-Column Integrity:** Retain all 11 desktop columns (`No`, `No. Pelanggan` + Episode badge, `Nama & Alamat`, `No. WhatsApp`, `Tunggakan`, `Tgl Himbauan` + relative days, `Hasil WA`, `Kandidat`, `Status Pembayaran`, `Tindak Lanjut Terakhir` + date, `Aksi`) with sticky header and compact `4px` Fluent StatusBadges, plus full 11-field mobile record cards.
- **Case Dossier (`/tindak-lanjut/:id`):** Present customer identity and 4-column snapshot strip in a clean dossier sheet (avoiding duplicate back buttons below PageHeader breadcrumb), followed by 4 underlined Fluent 2 Pivot Tabs with `5/7` form-to-record asymmetric split layouts and vertical chronological timeline.
