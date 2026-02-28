import {
  BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, Cell,
} from "recharts";

const COLOR = {
  1: { bar: "#d97706", soft: "#fef3c7" },
  2: { bar: "#ea580c", soft: "#fff0e6" },
  3: { bar: "#dc2626", soft: "#fee2e2" },
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const { bulan, total, nama } = payload[0].payload;
  const c = COLOR[bulan] || COLOR[3];
  return (
    <div style={{
      background: "#fff", border: `1px solid ${c.soft}`,
      borderRadius: 12, padding: "12px 16px",
      boxShadow: "0 8px 24px rgba(15,23,42,0.12)",
      fontFamily: "'Plus Jakarta Sans', sans-serif",
    }}>
      <div style={{ fontSize: 12, color: "#8e98b5", marginBottom: 5 }}>{nama}</div>
      <div style={{ fontSize: 18, fontWeight: 800, color: c.bar, fontFamily: "'Sora', sans-serif" }}>
        Rp {total.toLocaleString("id-ID")}
      </div>
      <div style={{ marginTop: 6, display: "inline-block", padding: "2px 8px", borderRadius: 6, background: c.soft, color: c.bar, fontSize: 11, fontWeight: 600 }}>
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
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap');
        .tc-card {
          background: #fff; border: 1px solid #e4eaf8; border-radius: 16px;
          padding: 24px 26px; margin-bottom: 24px;
          box-shadow: 0 1px 3px rgba(15,23,42,0.06);
          opacity: 0; animation: tc-in 0.5s ease 0.35s forwards;
          font-family: 'Plus Jakarta Sans', sans-serif;
        }
        @keyframes tc-in { to { opacity:1; } }
        .tc-head { display:flex; align-items:flex-start; justify-content:space-between; margin-bottom:20px; }
        .tc-title { font-family:'Sora',sans-serif; font-size:15px; font-weight:700; color:#0f172a; }
        .tc-sub { font-size:12px; color:#8e98b5; margin-top:3px; }
        .tc-legend { display:flex; gap:14px; }
        .tc-leg { display:flex; align-items:center; gap:5px; font-size:11.5px; color:#8e98b5; }
        .tc-ldot { width:8px; height:8px; border-radius:3px; }
      `}</style>

      <div className="tc-card">
        <div className="tc-head">
          <div>
            <div className="tc-title">Statistik Total Tunggakan</div>
            <div className="tc-sub">Distribusi nominal per pelanggan</div>
          </div>
          <div className="tc-legend">
            {[["#d97706","1 Bulan"],["#ea580c","2 Bulan"],["#dc2626","3+ Bulan"]].map(([c,l])=>(
              <div key={l} className="tc-leg"><div className="tc-ldot" style={{background:c}}/>{l}</div>
            ))}
          </div>
        </div>

        <div style={{ width: "100%", height: 260 }}>
          <ResponsiveContainer>
            <BarChart data={chartData} barCategoryGap="32%">
              <CartesianGrid strokeDasharray="4 4" stroke="#f0f4ff" vertical={false} />
              <XAxis dataKey="nama" tick={{ fill: "#8e98b5", fontSize: 12, fontFamily: "Plus Jakarta Sans" }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={v=>`${(v/1000).toFixed(0)}k`} tick={{ fill: "#c4ccdf", fontSize: 11 }} axisLine={false} tickLine={false} width={40} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: "rgba(59,111,240,0.04)" }} />
              <Bar dataKey="total" radius={[8,8,3,3]} maxBarSize={52}>
                {chartData.map((entry,i) => {
                  const c = COLOR[entry.bulan] || COLOR[3];
                  return <Cell key={i} fill={c.bar} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </>
  );
}