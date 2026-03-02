import { useEffect, useState } from "react";
import { getDashboard } from "../services/api";
import Header from "../components/Header";
import SummaryCard from "../components/SummaryCard";
import TunggakanChart from "../components/TunggakanChart";
import { Users, CalendarCheck, AlertCircle, TrendingUp } from "lucide-react";

function getBadgeStyle(bulan) {
  if (bulan === 1) return { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-200" };
  if (bulan === 2) return { bg: "bg-orange-50", text: "text-orange-600", border: "border-orange-200" };
  return               { bg: "bg-red-50",    text: "text-red-600",    border: "border-red-300" };
}

// Untuk cell-val color (tetap inline karena dynamic value)
function getBadgeHex(bulan) {
  if (bulan === 1) return "#d97706";
  if (bulan === 2) return "#ea580c";
  return "#dc2626";
}

function Dashboard() {
  const [data, setData] = useState(null);

  const totalPelanggan = data?.tunggakan?.length || 0;
  const totalHariIni   = data?.pelangganHariIni?.length || 0;
  const totalNominal   = data?.tunggakan?.reduce((sum, item) => sum + item.total, 0) || 0;
  const rataRata       = totalPelanggan > 0 ? totalNominal / totalPelanggan : 0;

  useEffect(() => {
    async function fetchData() {
      try {
        const result = await getDashboard();
        setData(result);
      } catch (error) {
        console.error("Gagal ambil data:", error);
      }
    }
    fetchData();
  }, []);

  // ── Loading State ──────────────────────────────────────────────────────────
  if (!data) return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#f0f4ff]">
      <div className="w-10 h-10 rounded-full border-[3px] border-slate-200 border-t-blue-500 animate-spin" />
      <p className="text-sm text-slate-400">Memuat data…</p>
    </div>
  );

  // ── Table Card wrapper ─────────────────────────────────────────────────────
  const TableCard = ({ title, delay, children }) => (
    <div
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mb-6 opacity-0 animate-[fadeIn_0.5s_ease_forwards]"
      style={{ animationDelay: delay }}
    >
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
        <h2 className="font-[Sora,sans-serif] text-[14.5px] font-bold text-slate-900">{title}</h2>
      </div>
      {children}
    </div>
  );

  return (
    <>
      <Header />

      <div className="px-8 py-7 pb-16 min-h-[calc(100vh-65px)]">

        {/* ── SUMMARY ── */}
        <div className="grid grid-cols-4 gap-4 mb-6 max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1">
          <SummaryCard
            title="Total Pelanggan"
            rawValue={totalPelanggan}
            accent="#3b6ff0" softBg="#edf1fe" icon={Users} delay={0}
            trend={{ label: "aktif", color: "#16a34a", bg: "#dcfce7" }}
          />
          <SummaryCard
            title="Pelanggan Hari Ini"
            rawValue={totalHariIni}
            accent="#16a34a" softBg="#dcfce7" icon={CalendarCheck} delay={0.08}
            trend={{ label: "hari ini", color: "#16a34a", bg: "#dcfce7" }}
          />
          <SummaryCard
            title="Total Tunggakan"
            rawValue={totalNominal}
            accent="#dc2626" softBg="#fee2e2" icon={AlertCircle} isRupiah delay={0.16}
            trend={{ label: "perlu ditagih", color: "#dc2626", bg: "#fee2e2" }}
          />
          <SummaryCard
            title="Rata-rata Tunggakan"
            rawValue={Math.round(rataRata)}
            accent="#ea580c" softBg="#fff0e6" icon={TrendingUp} isRupiah delay={0.24}
            trend={{ label: "per pelanggan", color: "#ea580c", bg: "#fff0e6" }}
          />
        </div>

        {/* ── CHART ── */}
        <TunggakanChart data={data.tunggakan} />

        {/* ── TABLE 1: Pelanggan Hari Ini ── */}
        <TableCard title="Pelanggan Hari Ini" delay="0.45s">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  {["No", "Nama", "Alamat", "Bulan", "Total"].map((h) => (
                    <th key={h} className="px-5 py-3 text-[11px] font-bold text-slate-400 uppercase tracking-wide text-left border-b border-slate-200 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.pelangganHariIni.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-10 px-5">
                      <div className="flex flex-col items-center gap-2 text-slate-400 text-sm">
                        <span className="text-3xl">📭</span>
                        <span>Tidak ada data hari ini</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.pelangganHariIni.map((item, index) => {
                    const b = getBadgeStyle(item.bulan);
                    return (
                      <tr
                        key={item.id}
                        className="border-b border-[#f0f4ff] last:border-none hover:bg-blue-50/40 transition-colors duration-150 opacity-0 animate-[rowIn_0.35s_ease_forwards]"
                        style={{ animationDelay: `${0.5 + index * 0.06}s` }}
                      >
                        <td className="px-5 py-3">
                          <span className="inline-flex items-center justify-center w-6 h-6 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-400">
                            {index + 1}
                          </span>
                        </td>
                        <td className="px-5 py-3 text-[13.5px] font-semibold text-slate-900">{item.nama}</td>
                        <td className="px-5 py-3 text-[12.5px] text-slate-400">{item.alamat}</td>
                        <td className="px-5 py-3">
                          <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${b.bg} ${b.text} ${b.border}`}>
                            {item.bulan} bulan
                          </span>
                        </td>
                        <td className="px-5 py-3 font-[Sora,sans-serif] text-sm font-bold" style={{ color: getBadgeHex(item.bulan) }}>
                          Rp {item.total.toLocaleString("id-ID")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </TableCard>

        {/* ── TABLE 2: Ranking Tunggakan ── */}
        <TableCard title="Ranking Tunggakan" delay="0.55s">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50">
                  {["Ranking", "Nama", "Bulan", "Total"].map((h) => (
                    <th key={h} className="px-5 py-3 text-[11px] font-bold text-slate-400 uppercase tracking-wide text-left border-b border-slate-200 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.tunggakan.map((item, index) => {
                  const b = getBadgeStyle(item.bulan);
                  const rankIcons = ["🥇", "🥈", "🥉"];
                  return (
                    <tr
                      key={item.id}
                      className="border-b border-[#f0f4ff] last:border-none hover:bg-blue-50/40 transition-colors duration-150 opacity-0 animate-[rowIn_0.35s_ease_forwards]"
                      style={{ animationDelay: `${0.6 + index * 0.06}s` }}
                    >
                      <td className="px-5 py-3">
                        {index < 3
                          ? <span className="text-xl">{rankIcons[index]}</span>
                          : <span className="font-[Sora,sans-serif] text-sm font-bold text-slate-400">#{index + 1}</span>
                        }
                      </td>
                      <td className="px-5 py-3 text-[13.5px] font-semibold text-slate-900">{item.nama}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${b.bg} ${b.text} ${b.border}`}>
                          {item.bulan} bulan
                        </span>
                      </td>
                      <td className="px-5 py-3 font-[Sora,sans-serif] text-sm font-bold" style={{ color: getBadgeHex(item.bulan) }}>
                        Rp {item.total.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </TableCard>

      </div>
    </>
  );
}

export default Dashboard;