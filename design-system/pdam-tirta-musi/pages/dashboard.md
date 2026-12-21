# Page Override — Dashboard (`/` — Ringkasan)

> Overrides `../MASTER.md` specifically for the main operations summary page.

- **Active Metrics Strip:** Use a single unified 4-column hairline-divided Fluent 2 Metric Strip (`grid-cols-1 sm:grid-cols-2 xl:grid-cols-4` inside one `.f2-panel`) rather than 4 separate floating cards.
- **Historical Domain Separation:** Render `Pengiriman WhatsApp` (units: `pelanggan unik`, `percobaan`) and `Penanganan Pelanggan` (units: `episode`) as a 2-column Fluent 2 Domain Ledger with explicit retention notice MessageBar. Never compute unsupported percentages, funnels, or donuts across different units.
- **Ranking Chart:** Provide a Fluent segmented button group (`Top 10` / `Top 20` / `Top 50`) using `aria-pressed`, crisp `#F2F4F7` / `#0F5499` grid discipline, and clear color-paired legend for `1 Bulan`, `2 Bulan`, `3+ Bulan`.
- **Tabbed Customer Lists:** Render `Pelanggan Hari Ini` and `Prioritas Tunggakan` using underlined Fluent 2 Pivot Tabs inside the same visual rhythm, ensuring each `PaginationBar` generates a unique `<label htmlFor>` via `useId()`.
