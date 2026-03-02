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

const TooltipKustom = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { bulan, total, nama } = payload[0].payload;
  const w = WARNA[bulan] || WARNA[3];
  return (
    <div style={{
      background: "#fff", border: `1px solid ${w.lembut}`,
      borderRadius: 12, padding: "12px 16px",
      boxShadow: "0 8px 24px rgba(15,23,42,0.12)",
      fontFamily: "var(--font-utama)",
    }}>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 5 }}>{nama}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color: w.batang, fontFamily: "var(--font-judul)" }}>
        Rp {total.toLocaleString("id-ID")}
      </div>
      <div style={{ marginTop: 6, display: "inline-block", padding: "2px 8px", borderRadius: 6, background: w.lembut, color: w.batang, fontSize: 11, fontWeight: 600 }}>
        {bulan} bulan tunggakan
      </div>
    </div>
  );
};

export default function TunggakanChart({ data }) {
  if (!data?.length) return null;

  const chartData = data.map(item => ({
    nama: item.nama.split(" ")[0],
    fullNama: item.nama,
    total: item.total,
    bulan: item.bulan,
  }));

  return (
    <div className="kartu-grafik">
      <div className="grafik-kepala">
        <div>
          <div className="grafik-judul">Statistik Total Tunggakan</div>
          <div className="grafik-subjudul">Distribusi nominal per pelanggan</div>
        </div>
        <div className="grafik-legenda">
          {[["#60a5fa","1 Bulan"],["#f59e0b","2 Bulan"],["#ef4444","3+ Bulan"]].map(([c,l])=>(
            <div key={l} className="legenda-item"><div className="legenda-titik" style={{background:c}}/>{l}</div>
          ))}
        </div>
      </div>

      <div style={{ width: "100%", height: 260 }}>
        <ResponsiveContainer>
          <BarChart data={chartData} barCategoryGap="32%">
            <CartesianGrid strokeDasharray="4 4" stroke="#f1f5f9" vertical={false} />
            <XAxis dataKey="nama" tick={{ fill: "#94a3b8", fontSize: 12, fontFamily: "var(--font-utama)" }} axisLine={false} tickLine={false} />
            <YAxis tickFormatter={v=>`${(v/1000).toFixed(0)}k`} tick={{ fill: "#cbd5e1", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
            <Tooltip content={<TooltipKustom />} cursor={{ fill: "rgba(37,99,235,0.04)" }} />
            <Bar dataKey="total" radius={[8,8,3,3]} maxBarSize={52}>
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
