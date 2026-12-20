import { useState, useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";

/* Warna batang chart sesuai jumlah bulan tunggakan */
const WARNA = {
  1: { batang: "#60a5fa", lembut: "#eff6ff" },  // biru  — ringan
  2: { batang: "#f59e0b", lembut: "#fffbeb" },  // kuning — peringatan
  3: { batang: "#ef4444", lembut: "#fef2f2" },  // merah  — bahaya
};

const LIMIT_OPTIONS = [10, 20, 50];

const TooltipKustom = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  const w = WARNA[d.bulan] || WARNA[3];
  const hasTotal = d.total !== null && d.total !== undefined;
  const hasBulan = d.bulan !== null && d.bulan !== undefined;
  return (
    <div style={{
      background: "#fff", border: `1px solid ${w.lembut}`,
      borderRadius: 12, padding: "12px 16px",
      boxShadow: "0 8px 24px rgba(15,23,42,0.12)",
      fontFamily: "var(--font-utama)", maxWidth: 220,
    }}>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 5 }}>{d.fullNama}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color: hasTotal ? w.batang : "#64748b", fontFamily: "var(--font-judul)" }}>
        {hasTotal ? `Rp ${Number(d.total).toLocaleString("id-ID")}` : "Data belum tersedia"}
      </div>
      <div style={{ marginTop: 6, display: "inline-block", padding: "2px 8px", borderRadius: 6, background: w.lembut, color: w.batang, fontSize: 11, fontWeight: 600 }}>
        {hasBulan ? `${d.bulan} bulan tunggakan` : "Bulan belum tersedia"}
      </div>
    </div>
  );
};

/* Format angka sumbu Y agar ringkas */
function formatSumbuY(v) {
  if (v >= 1_000_000) return `${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}jt`;
  if (v >= 1_000) return `${(v / 1_000).toFixed(0)}k`;
  return v;
}

/* Potong nama agar pendek untuk label axis */
function namaLabel(nama, maxLen) {
  if (!nama) return "";
  const kata = nama.split(" ")[0];
  if (kata.length <= maxLen) return kata;
  return kata.slice(0, maxLen - 1) + "…";
}

export default function TunggakanChart({ data }) {
  const [limit, setLimit] = useState(20);

  // Data sudah bersih (number / null) dari backend
  const sorted = useMemo(() => {
    if (!data?.length) return [];
    return [...data].sort((a, b) => (b.total ?? -1) - (a.total ?? -1));
  }, [data]);

  if (!sorted.length) return null;

  const sliced = sorted.slice(0, limit);
  const count = sliced.length;

  // Tentukan max panjang label berdasarkan jumlah bar
  const maxLabelLen = count > 30 ? 4 : count > 15 ? 6 : 8;

  const chartData = sliced.map((item, i) => ({
    idx: i + 1,
    nama: namaLabel(item.nama, maxLabelLen),
    fullNama: item.nama,
    total: item.total,
    bulan: item.bulan,
  }));

  // Font size & rotasi adaptif
  const fontSize = count > 30 ? 8 : count > 15 ? 10 : 12;
  const angle = count > 15 ? -45 : 0;
  const xHeight = count > 15 ? 55 : 30;
  const textAnchor = count > 15 ? "end" : "middle";

  return (
    <div className="kartu-grafik">
      <div className="grafik-kepala">
        <div>
          <div className="grafik-judul">Statistik Total Tunggakan</div>
          <div className="grafik-subjudul">
            Top {count} dari {data.length} pelanggan (diurutkan tertinggi)
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <div className="grafik-legenda">
            {[["#60a5fa","1 Bulan"],["#f59e0b","2 Bulan"],["#ef4444","3+ Bulan"]].map(([c,l])=>(
              <div key={l} className="legenda-item"><div className="legenda-titik" style={{background:c}}/>{l}</div>
            ))}
          </div>
          <select
            value={limit}
            onChange={e => setLimit(Number(e.target.value))}
            style={{
              padding: "4px 10px", borderRadius: 8, border: "1px solid #e2e8f0",
              fontSize: 12, color: "#64748b", background: "#f8fafc",
              cursor: "pointer", outline: "none",
            }}
          >
            {LIMIT_OPTIONS.map(n => (
              <option key={n} value={n}>Top {n}</option>
            ))}
          </select>
        </div>
      </div>

      <div style={{ width: "100%", height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 8, right: 12, bottom: 4, left: 4 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="nama"
              tick={{ fill: "#94a3b8", fontSize, fontFamily: "var(--font-utama)" }}
              axisLine={false}
              tickLine={false}
              interval={0}
              angle={angle}
              textAnchor={textAnchor}
              height={xHeight}
            />
            <YAxis
              tickFormatter={formatSumbuY}
              tick={{ fill: "#cbd5e1", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={50}
            />
            <Tooltip content={<TooltipKustom />} cursor={{ fill: "rgba(37,99,235,0.04)" }} />
            <Bar dataKey="total" radius={[6,6,2,2]}>
              {chartData.map((entry,i) => {
                const w = WARNA[entry.bulan] || WARNA[3];
                return <Cell key={i} fill={w.batang} />;
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
