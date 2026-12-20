import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboard } from "../services/api";
import Header from "../components/Header";
import SummaryCard from "../components/SummaryCard";
import TunggakanChart from "../components/TunggakanChart";
import DataTable from "../components/DataTable";
import {
  Users,
  CalendarCheck,
  AlertCircle,
  TrendingUp,
  Send,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";

function getBadgeStyle(bulan) {
  if (bulan === null || bulan === undefined) {
    return { bg: "bg-slate-50", text: "text-slate-500", border: "border-slate-200" };
  }
  if (bulan === 0) return { bg: "bg-emerald-50", text: "text-emerald-700", border: "border-emerald-200" };
  if (bulan === 1) return { bg: "bg-amber-50", text: "text-amber-600", border: "border-amber-200" };
  if (bulan === 2) return { bg: "bg-orange-50", text: "text-orange-600", border: "border-orange-200" };
  return { bg: "bg-red-50", text: "text-red-600", border: "border-red-300" };
}

function getBadgeHex(bulan) {
  if (bulan === null || bulan === undefined) return "#64748b";
  if (bulan === 0) return "#047857";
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
  if (row.bulan === null || row.bulan === undefined) {
    return (
      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${b.bg} ${b.text} ${b.border}`}>
        Data belum tersedia
      </span>
    );
  }
  return (
    <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11.5px] font-semibold border ${b.bg} ${b.text} ${b.border}`}>
      {row.bulan} bulan
    </span>
  );
};

const renderTotal = (row) => {
  if (row.total === null || row.total === undefined) {
    return <span className="text-xs italic text-slate-400">Data belum tersedia</span>;
  }
  return (
    <span className="font-judul text-sm font-bold" style={{ color: getBadgeHex(row.bulan) }}>
      Rp {Number(row.total).toLocaleString("id-ID")}
    </span>
  );
};

const LABEL_PEMBAYARAN_RINGKAS = {
  belum_diverifikasi: "Belum Diverifikasi",
  masih_menunggak: "Masih Menunggak",
  lunas_terverifikasi: "Lunas Terverifikasi",
  perlu_klarifikasi: "Perlu Klarifikasi",
};

const LABEL_TINDAK_LANJUT_RINGKAS = {
  dalam_pemantauan: "Dalam Pemantauan",
  sp1: "SP 1",
  sp2: "SP 2",
  sp3: "SP 3",
  surat_pemutusan_sementara: "Surat Pemutusan",
  proses_lapangan: "Proses Lapangan",
  pemutusan_sementara_terlaksana: "Pemutusan Terlaksana",
  ditunda_dibatalkan: "Ditunda / Dibatalkan",
  selesai: "Selesai",
};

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
  const navigate = useNavigate();

  const totalPelanggan = data?.tunggakan?.length || 0;
  const totalHariIni   = data?.pelangganHariIni?.length || 0;
  const validNominalItems = (data?.tunggakan || []).filter(
    (item) => item.total !== null && item.total !== undefined,
  );
  const totalNominal   = validNominalItems.reduce((sum, item) => sum + Number(item.total), 0);
  const rataRata       = validNominalItems.length > 0 ? totalNominal / validNominalItems.length : 0;

  const mon = data?.monitoringSummary || {
    totalMonitoring: 0,
    totalPelangganDihimbau: 0,
    totalPengirimanBerhasil: 0,
    totalPengirimanGagal: 0,
    totalDalamPemantauan: 0,
    totalSelesaiAtauLunas: 0,
  };
  const recentMonitoring = data?.recentMonitoring || [];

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

      <div className="px-4 sm:px-8 py-7 pb-16 min-h-[calc(100vh-65px)] space-y-6">

        {/* ── RINGKASAN DATA PELANGGAN AKTIF (EXCEL SIAP KIRIM) ── */}
        <div>
          <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
            <div>
              <h2 className="font-judul text-[15px] font-bold text-slate-800">
                Data Pelanggan Aktif (Antrean Himbauan)
              </h2>
              <p className="text-[12px] text-slate-400">
                Ringkasan tagihan dari daftar pelanggan aktif hasil unggah Excel yang belum dikosongkan
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-4 max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1">
            <SummaryCard
              title="Total Pelanggan Aktif"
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
              title="Total Tunggakan Aktif"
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
        </div>

        {/* ── RINGKASAN MONITORING & RIWAYAT PENGIRIMAN (PERSISTEN) ── */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between gap-3 mb-4 flex-wrap">
            <div>
              <h2 className="font-judul text-[15px] font-bold text-slate-900">
                Ringkasan Monitoring Himbauan &amp; Tindak Lanjut
              </h2>
              <p className="text-[12px] text-slate-400 mt-0.5">
                Data historis dari riwayat pengiriman WhatsApp dan pemantauan tindak lanjut (tetap tersimpan meski data pelanggan aktif dikosongkan)
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/riwayat")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors"
              >
                Riwayat WA
                <ArrowRight size={13} />
              </button>
              <button
                type="button"
                onClick={() => navigate("/tindak-lanjut")}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
              >
                Status Tindak Lanjut
                <ArrowRight size={13} />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-3.5 max-[1200px]:grid-cols-3 max-[640px]:grid-cols-1">
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-[11px] font-semibold uppercase tracking-wide">
                  Pelanggan Dihimbau
                </span>
                <Send size={15} className="text-blue-600" />
              </div>
              <div className="font-judul text-[22px] font-bold text-slate-900 mt-1">
                {mon.totalPelangganDihimbau.toLocaleString("id-ID")}
              </div>
              <div className="text-[11px] text-slate-400 mt-0.5">
                Berhasil diproses WA (unik)
              </div>
            </div>

            <div className="rounded-xl border border-green-200 bg-green-50/60 p-3.5">
              <div className="flex items-center justify-between text-green-700">
                <span className="text-[11px] font-semibold uppercase tracking-wide">
                  Pengiriman Berhasil
                </span>
                <CheckCircle2 size={15} className="text-green-600" />
              </div>
              <div className="font-judul text-[22px] font-bold text-green-700 mt-1">
                {mon.totalPengirimanBerhasil.toLocaleString("id-ID")}
              </div>
              <div className="text-[11px] text-green-600/80 mt-0.5">
                Total percobaan berhasil WA
              </div>
            </div>

            <div className="rounded-xl border border-red-200 bg-red-50/60 p-3.5">
              <div className="flex items-center justify-between text-red-700">
                <span className="text-[11px] font-semibold uppercase tracking-wide">
                  Pengiriman Gagal
                </span>
                <XCircle size={15} className="text-red-600" />
              </div>
              <div className="font-judul text-[22px] font-bold text-red-700 mt-1">
                {mon.totalPengirimanGagal.toLocaleString("id-ID")}
              </div>
              <div className="text-[11px] text-red-600/80 mt-0.5">
                Belum tersampaikan ke WA
              </div>
            </div>

            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3.5">
              <div className="flex items-center justify-between text-amber-700">
                <span className="text-[11px] font-semibold uppercase tracking-wide">
                  Dalam Pemantauan
                </span>
                <ClipboardCheck size={15} className="text-amber-600" />
              </div>
              <div className="font-judul text-[22px] font-bold text-amber-700 mt-1">
                {mon.totalDalamPemantauan.toLocaleString("id-ID")}
              </div>
              <div className="text-[11px] text-amber-700/80 mt-0.5">
                Episode aktif belum selesai
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
              <div className="flex items-center justify-between text-emerald-700">
                <span className="text-[11px] font-semibold uppercase tracking-wide">
                  Selesai / Lunas
                </span>
                <ShieldCheck size={15} className="text-emerald-600" />
              </div>
              <div className="font-judul text-[22px] font-bold text-emerald-700 mt-1">
                {mon.totalSelesaiAtauLunas.toLocaleString("id-ID")}
              </div>
              <div className="text-[11px] text-emerald-700/80 mt-0.5">
                Terverifikasi lunas / selesai
              </div>
            </div>
          </div>

          {recentMonitoring.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-100">
              <div className="text-[12px] font-semibold text-slate-600 mb-2.5">
                Pemantauan Tindak Lanjut Terbaru ({mon.totalMonitoring} total episode)
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-y border-slate-200 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                      <th className="py-2 px-3">No. Pelanggan</th>
                      <th className="py-2 px-3">Nama Pelanggan</th>
                      <th className="py-2 px-3">Tunggakan (Snapshot)</th>
                      <th className="py-2 px-3">Hasil WA</th>
                      <th className="py-2 px-3">Tindak Lanjut</th>
                      <th className="py-2 px-3">Pembayaran</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentMonitoring.map((m) => (
                      <tr
                        key={m.id}
                        onClick={() => navigate(`/tindak-lanjut/${m.id}`)}
                        className="border-b border-slate-100 last:border-none hover:bg-blue-50/40 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-3 font-mono text-[12px] text-slate-700 whitespace-nowrap">
                          {m.no_pelanggan || "-"}
                          {Number(m.episode_ke || 1) > 1 && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                              Ep {m.episode_ke}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[12.5px] font-semibold text-slate-900">
                          {m.nama || "-"}
                        </td>
                        <td className="py-2.5 px-3 text-[12px] whitespace-nowrap">
                          {m.bulan_tunggakan === null && m.total_tunggakan === null ? (
                            <span className="italic text-slate-400">Data belum tersedia</span>
                          ) : (
                            <span className="font-semibold text-slate-800">
                              {m.bulan_tunggakan !== null ? `${m.bulan_tunggakan} bln` : "Bulan blm tersedia"}{" "}
                              •{" "}
                              {m.total_tunggakan !== null
                                ? `Rp ${Number(m.total_tunggakan).toLocaleString("id-ID")}`
                                : "Nominal blm tersedia"}
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-[11.5px] whitespace-nowrap">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full font-semibold border ${
                              m.hasil_pengiriman === "berhasil"
                                ? "bg-green-50 text-green-700 border-green-200"
                                : m.hasil_pengiriman === "gagal"
                                ? "bg-red-50 text-red-700 border-red-200"
                                : "bg-slate-50 text-slate-600 border-slate-200"
                            }`}
                          >
                            {m.hasil_pengiriman === "berhasil"
                              ? "Berhasil"
                              : m.hasil_pengiriman === "gagal"
                              ? "Gagal"
                              : "Belum Dikirim"}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-[12px] text-slate-600 whitespace-nowrap">
                          {LABEL_TINDAK_LANJUT_RINGKAS[m.status_tindak_lanjut] || m.status_tindak_lanjut}
                        </td>
                        <td className="py-2.5 px-3 text-[12px] text-slate-600 whitespace-nowrap">
                          {LABEL_PEMBAYARAN_RINGKAS[m.status_pembayaran] || m.status_pembayaran}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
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