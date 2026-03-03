import { useEffect, useState } from "react";
import { getDashboard } from "../services/api";
import Header from "../components/Header";
import SummaryCard from "../components/SummaryCard";
import TunggakanChart from "../components/TunggakanChart";
import DataTable from "../components/DataTable";
import { Users, CalendarCheck, AlertCircle, TrendingUp } from "lucide-react";

function getBadgeStyle(bulan) {
  if (bulan === 1) return { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-200" };
  if (bulan === 2) return { bg: "bg-orange-50", text: "text-orange-600", border: "border-orange-200" };
  return               { bg: "bg-red-50",    text: "text-red-600",    border: "border-red-300" };
}

function getBadgeHex(bulan) {
  if (bulan === 1) return "#d97706";
  if (bulan === 2) return "#ea580c";
  return "#dc2626";
}

// ── Render helpers untuk kolom tabel ──
const renderNomor = (_row, idx) => (
  <span className="inline-flex items-center justify-center w-6 h-6 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-400">
    {idx + 1}
  </span>
);

const renderRanking = (_row, idx) => {
  const icons = ["\uD83E\uDD47", "\uD83E\uDD48", "\uD83E\uDD49"];
  return idx < 3
    ? <span className="text-xl">{icons[idx]}</span>
    : <span className="font-judul text-sm font-bold text-slate-400">#{idx + 1}</span>;
};

const renderBulan = (row) => {
  const b = getBadgeStyle(row.bulan);
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${b.bg} ${b.text} ${b.border}`}>
      {row.bulan} bulan
    </span>
  );
};

const renderTotal = (row) => (
  <span className="font-judul text-sm font-bold" style={{ color: getBadgeHex(row.bulan) }}>
    Rp {row.total.toLocaleString("id-ID")}
  </span>
);

// ── Definisi kolom ──
const kolomHariIni = [
  { key: "_no",   label: "No",     sortable: false, width: "56px", render: renderNomor },
  { key: "nama",  label: "Nama",   tdClass: "text-[13.5px] font-semibold text-slate-900" },
  { key: "alamat",label: "Alamat", tdClass: "text-[12.5px] text-slate-400" },
  { key: "bulan", label: "Bulan",  render: renderBulan },
  { key: "total", label: "Total",  render: renderTotal },
];

const kolomRanking = [
  { key: "_rank", label: "Ranking", sortable: false, width: "72px", render: renderRanking },
  { key: "nama",  label: "Nama",    tdClass: "text-[13.5px] font-semibold text-slate-900" },
  { key: "alamat",label: "Alamat",  tdClass: "text-[12.5px] text-slate-400" },
  { key: "bulan", label: "Bulan",   render: renderBulan },
  { key: "total", label: "Total",   render: renderTotal },
];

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
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-slate-50">
      <div className="w-10 h-10 rounded-full border-[3px] border-slate-200 border-t-blue-500 animate-spin" />
      <p className="text-sm text-slate-400">Memuat data…</p>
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
            accent="#2563eb" softBg="#eff6ff" icon={Users} delay={0}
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
        <DataTable
          title="Pelanggan Hari Ini"
          columns={kolomHariIni}
          data={data.pelangganHariIni}
          searchableKeys={["nama", "alamat"]}
          searchPlaceholder="Cari nama atau alamat..."
          emptyText="Tidak ada data hari ini"
          delay="0.45s"
        />

        {/* ── TABLE 2: Prioritas Tunggakan ── */}
        <DataTable
          title="Prioritas Tunggakan"
          columns={kolomRanking}
          data={data.tunggakan}
          defaultSort={{ key: "total", dir: "desc" }}
          searchableKeys={["nama", "alamat"]}
          searchPlaceholder="Cari nama atau alamat..."
          delay="0.55s"
        />

      </div>
    </>
  );
}

export default Dashboard;