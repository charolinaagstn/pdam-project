import { useEffect, useState } from "react";
import { getDashboard } from "../services/api";
import Header from "../components/Header";
import SummaryCard from "../components/SummaryCard";
import TunggakanChart from "../components/TunggakanChart";
import { Users, CalendarCheck, AlertCircle, TrendingUp } from "lucide-react";

// ── Badge style helper (sama logika dengan getBadgeColor asli) ────────────────
function getBadgeStyle(bulan) {
  if (bulan === 1) return { bg: "#fef3c7", color: "#d97706", border: "#fde68a" };
  if (bulan === 2) return { bg: "#fff0e6", color: "#ea580c", border: "#fed7aa" };
  return               { bg: "#fee2e2", color: "#dc2626", border: "#fca5a5" };
}

// ── Dashboard ─────────────────────────────────────────────────────────────────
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

  if (!data) return (
    <>
      <style>{`
        .loading { min-height:100vh; display:flex; align-items:center; justify-content:center; flex-direction:column; gap:16px; background:#f0f4ff; font-family:'Plus Jakarta Sans',sans-serif; }
        .loading-ring { width:40px; height:40px; border-radius:50%; border:3px solid #e4eaf8; border-top-color:#3b6ff0; animation:spin .8s linear infinite; }
        .loading-text { font-size:14px; color:#8e98b5; }
        @keyframes spin { to{transform:rotate(360deg)} }
      `}</style>
      <div className="loading">
        <div className="loading-ring" />
        <div className="loading-text">Memuat data…</div>
      </div>
    </>
  );

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Sora:wght@600;700;800&display=swap');

        .db-body {
          padding: 28px 32px 48px;
          background: #f0f4ff;
          min-height: calc(100vh - 65px);
          font-family: 'Plus Jakarta Sans', sans-serif;
        }

        /* Summary grid */
        .db-summary { display:grid; grid-template-columns:repeat(4,1fr); gap:16px; margin-bottom:24px; }
        @media(max-width:1100px){ .db-summary{grid-template-columns:repeat(2,1fr);} }
        @media(max-width:640px) { .db-summary{grid-template-columns:1fr;} .db-body{padding:20px 16px;} }

        /* Table card */
        .tbl-card {
          background:#fff; border:1px solid #e4eaf8; border-radius:16px; overflow:hidden;
          box-shadow:0 1px 3px rgba(15,23,42,0.06); margin-bottom:24px;
          opacity:0; animation:tb-in 0.5s ease forwards;
        }
        @keyframes tb-in { to{opacity:1;} }
        .tbl-head { display:flex; align-items:center; justify-content:space-between; padding:18px 22px 14px; border-bottom:1px solid #e4eaf8; }
        .tbl-title { font-family:'Sora',sans-serif; font-size:14.5px; font-weight:700; color:#0f172a; }

        .data-tbl { width:100%; border-collapse:collapse; }
        .data-tbl thead tr { background:#f8faff; }
        .data-tbl th { padding:11px 20px; font-size:11px; font-weight:700; color:#8e98b5; text-transform:uppercase; letter-spacing:.07em; text-align:left; border-bottom:1px solid #e4eaf8; white-space:nowrap; }

        .d-row { border-bottom:1px solid #f0f4ff; transition:background 0.15s; opacity:0; animation:row-in 0.35s ease forwards; }
        @keyframes row-in { from{opacity:0;transform:translateX(-6px)} to{opacity:1;transform:translateX(0)} }
        .d-row:hover { background:#f5f8ff; }
        .d-row:last-child { border-bottom:none; }
        .data-tbl td { padding:13px 20px; font-size:13.5px; color:#4b5675; vertical-align:middle; }

        .cell-no { display:inline-flex; align-items:center; justify-content:center; width:26px; height:26px; background:#f8faff; border:1px solid #e4eaf8; border-radius:7px; font-size:12px; font-weight:600; color:#8e98b5; }
        .cell-name { font-weight:600; color:#0f172a; }
        .cell-addr { color:#8e98b5; font-size:12.5px; }
        .cell-val  { font-family:'Sora',sans-serif; font-size:14px; font-weight:700; }

        .bdg { display:inline-block; padding:3px 10px; border-radius:20px; font-size:11.5px; font-weight:600; }

        .rank-icon { font-size:20px; }
        .rank-num  { font-family:'Sora',sans-serif; font-size:14px; font-weight:700; color:#8e98b5; }

        .empty-td { text-align:center; padding:40px 20px !important; }
        .empty-inner { display:flex; flex-direction:column; align-items:center; gap:8px; color:#8e98b5; font-size:14px; }
      `}</style>

      <Header />

      <div className="db-body">

        {/* ── SUMMARY ── */}
        <div className="db-summary">
          <SummaryCard
            title="Total Pelanggan"
            rawValue={totalPelanggan}
            accent="#3b6ff0"
            softBg="#edf1fe"
            icon={Users}
            delay={0}
            trend={{ label: "aktif", color: "#16a34a", bg: "#dcfce7" }}
          />
          <SummaryCard
            title="Pelanggan Hari Ini"
            rawValue={totalHariIni}
            accent="#16a34a"
            softBg="#dcfce7"
            icon={CalendarCheck}
            delay={0.08}
            trend={{ label: "hari ini", color: "#16a34a", bg: "#dcfce7" }}
          />
          <SummaryCard
            title="Total Tunggakan"
            rawValue={totalNominal}
            accent="#dc2626"
            softBg="#fee2e2"
            icon={AlertCircle}
            isRupiah
            delay={0.16}
            trend={{ label: "perlu ditagih", color: "#dc2626", bg: "#fee2e2" }}
          />
          <SummaryCard
            title="Rata-rata Tunggakan"
            rawValue={Math.round(rataRata)}
            accent="#ea580c"
            softBg="#fff0e6"
            icon={TrendingUp}
            isRupiah
            delay={0.24}
            trend={{ label: "per pelanggan", color: "#ea580c", bg: "#fff0e6" }}
          />
        </div>

        {/* ── CHART ── */}
        <TunggakanChart data={data.tunggakan} />

        {/* ── TABLE 1: Pelanggan Hari Ini ── */}
        <div className="tbl-card" style={{ animationDelay: "0.45s" }}>
          <div className="tbl-head">
            <h2 className="tbl-title">Pelanggan Hari Ini</h2>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="data-tbl">
              <thead>
                <tr>
                  <th>No</th>
                  <th>Nama</th>
                  <th>Alamat</th>
                  <th>Bulan</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.pelangganHariIni.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-td">
                      <div className="empty-inner">
                        <span style={{ fontSize: 28 }}>📭</span>
                        <span>Tidak ada data hari ini</span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  data.pelangganHariIni.map((item, index) => {
                    const b = getBadgeStyle(item.bulan);
                    return (
                      <tr key={item.id} className="d-row" style={{ animationDelay: `${0.5 + index * 0.06}s` }}>
                        <td><span className="cell-no">{index + 1}</span></td>
                        <td className="cell-name">{item.nama}</td>
                        <td className="cell-addr">{item.alamat}</td>
                        <td>
                          <span className="bdg" style={{ background: b.bg, color: b.color, border: `1px solid ${b.border}` }}>
                            {item.bulan} bulan
                          </span>
                        </td>
                        <td className="cell-val" style={{ color: b.color }}>
                          Rp {item.total.toLocaleString("id-ID")}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ── TABLE 2: Ranking Tunggakan ── */}
        <div className="tbl-card" style={{ animationDelay: "0.55s" }}>
          <div className="tbl-head">
            <h2 className="tbl-title">Ranking Tunggakan</h2>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table className="data-tbl">
              <thead>
                <tr>
                  <th>Ranking</th>
                  <th>Nama</th>
                  <th>Bulan</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                {data.tunggakan.map((item, index) => {
                  const b = getBadgeStyle(item.bulan);
                  const rankIcons = ["🥇", "🥈", "🥉"];
                  return (
                    <tr key={item.id} className="d-row" style={{ animationDelay: `${0.6 + index * 0.06}s` }}>
                      <td>
                        {index < 3
                          ? <span className="rank-icon">{rankIcons[index]}</span>
                          : <span className="rank-num">#{index + 1}</span>
                        }
                      </td>
                      <td className="cell-name">{item.nama}</td>
                      <td>
                        <span className="bdg" style={{ background: b.bg, color: b.color, border: `1px solid ${b.border}` }}>
                          {item.bulan} bulan
                        </span>
                      </td>
                      <td className="cell-val" style={{ color: b.color }}>
                        Rp {item.total.toLocaleString("id-ID")}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </>
  );
}

export default Dashboard;