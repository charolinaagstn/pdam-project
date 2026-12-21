import { createElement, useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboard } from "../services/api";
import SummaryCard from "../components/SummaryCard";
import TunggakanChart from "../components/TunggakanChart";
import DataTable from "../components/DataTable";
import {
  ArrowRight,
  Users,
  CalendarCheck,
  AlertCircle,
  TrendingUp,
  Send,
  CheckCircle2,
  XCircle,
  ClipboardCheck,
  ShieldCheck,
  RefreshCw,
  Clock3,
  CircleHelp,
  Minus,
  Eye,
  FileText,
  FileWarning,
  Wrench,
  ShieldAlert,
  PauseCircle,
  BadgeCheck,
  Search,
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

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");
const formatRupiah = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const renderNomor = (_row, idx) => (
  <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
    {idx + 1}
  </span>
);

const renderRanking = (_row, idx) => {
  const icons = ["🥇", "🥈", "🥉"];
  return idx < 3
    ? <span className="text-xl">{icons[idx]}</span>
    : <span className="font-judul text-sm font-bold text-slate-500">#{idx + 1}</span>;
};

const renderBulan = (row) => {
  const badge = getBadgeStyle(row.bulan);
  if (row.bulan === null || row.bulan === undefined) {
    return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${badge.bg} ${badge.text} ${badge.border}`}>Data belum tersedia</span>;
  }
  return <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.bg} ${badge.text} ${badge.border}`}>{row.bulan} bulan</span>;
};

const renderTotal = (row) => {
  if (row.total === null || row.total === undefined) {
    return <span className="text-xs italic text-slate-500">Data belum tersedia</span>;
  }
  return <span className="font-judul text-sm font-bold" style={{ color: getBadgeHex(row.bulan) }}>{formatRupiah(row.total)}</span>;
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

const STATUS_PRESENTATION = {
  hasilWa: {
    berhasil: { classes: "border-green-200 bg-green-50 text-green-800", icon: CheckCircle2 },
    gagal: { classes: "border-red-200 bg-red-50 text-red-800", icon: XCircle },
    belum_dikirim: { classes: "border-amber-200 bg-amber-50 text-amber-800", icon: Clock3 },
  },
  tindakLanjut: {
    dalam_pemantauan: { classes: "border-blue-200 bg-blue-50 text-blue-800", icon: Eye },
    sp1: { classes: "border-amber-200 bg-amber-50 text-amber-800", icon: FileText },
    sp2: { classes: "border-amber-200 bg-amber-50 text-amber-800", icon: FileText },
    sp3: { classes: "border-amber-200 bg-amber-50 text-amber-800", icon: FileText },
    surat_pemutusan_sementara: { classes: "border-orange-200 bg-orange-50 text-orange-800", icon: FileWarning },
    proses_lapangan: { classes: "border-indigo-200 bg-indigo-50 text-indigo-800", icon: Wrench },
    pemutusan_sementara_terlaksana: { classes: "border-rose-200 bg-rose-50 text-rose-800", icon: ShieldAlert },
    ditunda_dibatalkan: { classes: "border-slate-200 bg-slate-100 text-slate-700", icon: PauseCircle },
    selesai: { classes: "border-green-200 bg-green-50 text-green-800", icon: CheckCircle2 },
  },
  pembayaran: {
    lunas_terverifikasi: { classes: "border-green-200 bg-green-50 text-green-800", icon: BadgeCheck },
    masih_menunggak: { classes: "border-red-200 bg-red-50 text-red-800", icon: AlertCircle },
    belum_diverifikasi: { classes: "border-amber-200 bg-amber-50 text-amber-800", icon: Clock3 },
    perlu_klarifikasi: { classes: "border-violet-200 bg-violet-50 text-violet-800", icon: Search },
  },
};

const STATUS_FALLBACK_LABELS = {
  hasilWa: "Belum Dikirim",
  tindakLanjut: "—",
  pembayaran: "—",
};

function StatusBadge({ type, value }) {
  const normalized = value == null ? "" : String(value).trim().toLowerCase();
  const config = STATUS_PRESENTATION[type][normalized] || {
    classes: "border-slate-200 bg-slate-50 text-slate-700",
    icon: normalized ? CircleHelp : Minus,
  };
  const labels = type === "tindakLanjut"
    ? LABEL_TINDAK_LANJUT_RINGKAS
    : type === "pembayaran"
      ? LABEL_PEMBAYARAN_RINGKAS
      : { berhasil: "Berhasil", gagal: "Gagal", belum_dikirim: "Belum Dikirim" };
  const label = normalized
    ? labels[normalized] || String(value)
    : STATUS_FALLBACK_LABELS[type];
  return (
    <span className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2 py-1 text-[11px] font-semibold leading-none ${config.classes}`}>
      {createElement(config.icon, { size: 14, 'aria-hidden': true, className: "shrink-0" })}
      <span>{label}</span>
    </span>
  );
}

const kolomHariIni = [
  { key: "_no", label: "No", sortable: false, width: "56px", render: renderNomor },
  { key: "nama", label: "Nama", tdClass: "text-[13.5px] font-semibold text-slate-900" },
  { key: "alamat", label: "Alamat", tdClass: "text-[12.5px] text-slate-600" },
  { key: "bulan", label: "Bulan", render: renderBulan },
  { key: "total", label: "Total", render: renderTotal },
];

const kolomRanking = [
  { key: "_rank", label: "Ranking", sortable: false, width: "72px", render: renderRanking },
  { key: "nama", label: "Nama", tdClass: "text-[13.5px] font-semibold text-slate-900" },
  { key: "alamat", label: "Alamat", tdClass: "text-[12.5px] text-slate-600" },
  { key: "bulan", label: "Bulan", render: renderBulan },
  { key: "total", label: "Total", render: renderTotal },
];

function SectionHeading({ id, eyebrow, title, description, actions }) {
  return (
    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && <div className="mb-1 text-[11px] font-bold uppercase tracking-[0.12em] text-blue-700">{eyebrow}</div>}
        <h2 id={id} className="font-judul text-base font-bold text-slate-900">{title}</h2>
        {description && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-slate-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

function SectionSkeleton({ cards = 4, rows = 0 }) {
  return (
    <section aria-hidden="true" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
      <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
      <div className={`grid gap-3 ${cards === 5 ? "grid-cols-2 md:grid-cols-3 xl:grid-cols-5" : "grid-cols-2 xl:grid-cols-4"}`}>
        {Array.from({ length: cards }, (_, index) => <div key={index} className="h-24 animate-pulse rounded-xl bg-slate-100" />)}
      </div>
      {rows > 0 && <div className="space-y-2">{Array.from({ length: rows }, (_, index) => <div key={index} className="h-9 animate-pulse rounded bg-slate-100" />)}</div>}
      <span className="sr-only">Memuat ringkasan dashboard…</span>
    </section>
  );
}

function RecentMonitoring({ items, totalMonitoring }) {
  if (items.length === 0) {
    return <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center text-sm text-slate-600">Belum ada pemantauan tindak lanjut terbaru.</div>;
  }

  return (
    <>
      <div className="mb-3 text-xs text-slate-600">Menampilkan {formatNumber(items.length)} dari {formatNumber(totalMonitoring)} episode pada daftar terbaru API.</div>
      <div className="hidden overflow-x-auto rounded-xl border border-slate-200 md:block">
        <table className="w-full min-w-[900px] border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-600">
              <th className="px-3 py-3">No. Pelanggan</th><th className="px-3 py-3">Nama Pelanggan</th><th className="px-3 py-3">Tunggakan (Snapshot)</th><th className="px-3 py-3">Hasil WA</th><th className="px-3 py-3">Tindak Lanjut</th><th className="px-3 py-3">Pembayaran</th><th className="px-3 py-3">Detail</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} className="border-b border-slate-100 last:border-0">
                <td className="whitespace-nowrap px-3 py-3 font-mono text-xs text-slate-700">{item.no_pelanggan || "—"}{Number(item.episode_ke || 1) > 1 && <span className="ml-1.5 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-semibold text-blue-800">Ep {item.episode_ke}</span>}</td>
                <td className="px-3 py-3 text-sm font-semibold text-slate-900">{item.nama || "—"}</td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-700">{item.bulan_tunggakan == null ? "Bulan belum tersedia" : `${item.bulan_tunggakan} bln`} <span aria-hidden="true">·</span> {item.total_tunggakan == null ? "Nominal belum tersedia" : formatRupiah(item.total_tunggakan)}</td>
                <td className="px-3 py-3"><StatusBadge type="hasilWa" value={item.hasil_pengiriman} /></td>
                <td className="px-3 py-3"><StatusBadge type="tindakLanjut" value={item.status_tindak_lanjut} /></td>
                <td className="px-3 py-3"><StatusBadge type="pembayaran" value={item.status_pembayaran} /></td>
                <td className="px-3 py-3"><Link className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:underline" to={`/tindak-lanjut/${item.id}`}>Buka <ArrowRight size={13} aria-hidden="true" /></Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="space-y-3 md:hidden">
        {items.map((item) => (
          <li key={item.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div><div className="font-semibold text-slate-900">{item.nama || "—"}</div><div className="mt-0.5 font-mono text-xs text-slate-600">No. Pelanggan: {item.no_pelanggan || "—"}{Number(item.episode_ke || 1) > 1 ? ` · Episode ${item.episode_ke}` : ""}</div></div>
              <Link className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-blue-200 px-3 text-xs font-semibold text-blue-800" to={`/tindak-lanjut/${item.id}`}>Detail <ArrowRight size={13} aria-hidden="true" /></Link>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
              <div><dt className="text-slate-600">Tunggakan (Snapshot)</dt><dd className="mt-0.5 font-medium text-slate-900">{item.bulan_tunggakan == null ? "Bulan belum tersedia" : `${item.bulan_tunggakan} bulan`} · {item.total_tunggakan == null ? "Nominal belum tersedia" : formatRupiah(item.total_tunggakan)}</dd></div>
              <div><dt className="text-slate-600">Hasil WA</dt><dd className="mt-1"><StatusBadge type="hasilWa" value={item.hasil_pengiriman} /></dd></div>
              <div><dt className="text-slate-600">Tindak Lanjut</dt><dd className="mt-1"><StatusBadge type="tindakLanjut" value={item.status_tindak_lanjut} /></dd></div>
              <div><dt className="text-slate-600">Pembayaran</dt><dd className="mt-1"><StatusBadge type="pembayaran" value={item.status_pembayaran} /></dd></div>
            </dl>
          </li>
        ))}
      </ul>
    </>
  );
}

function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeList, setActiveList] = useState(0);
  const dataRef = useRef(null);
  const tabRefs = useRef([]);

  const fetchDashboard = useCallback(async () => {
    if (!dataRef.current) setLoading(true);
    setError(null);
    try {
      const result = await getDashboard();
      if (result?.error) throw new Error(result.error);
      if (!result || !Array.isArray(result.tunggakan) || !Array.isArray(result.pelangganHariIni)) {
        throw new Error("Respons dashboard tidak dapat dibaca. Silakan coba lagi.");
      }
      dataRef.current = result;
      setData(result);
    } catch (requestError) {
      setError(requestError.message || "Dashboard gagal dimuat. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(fetchDashboard, 0);
    return () => clearTimeout(timer);
  }, [fetchDashboard]);

  const handleTabKeyDown = (event, index) => {
    let nextIndex;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % 2;
    else if (event.key === "ArrowLeft") nextIndex = (index + 1) % 2;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = 1;
    else return;
    event.preventDefault();
    setActiveList(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  if (loading && !data) {
    return (
      <div className="page-content space-y-5" aria-busy="true">
        <SectionSkeleton cards={4} />
        <SectionSkeleton cards={5} />
        <SectionSkeleton cards={1} rows={4} />
        <SectionSkeleton cards={1} rows={5} />
        <SectionSkeleton cards={1} rows={5} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page-content">
        <section role="alert" className="rounded-2xl border border-red-200 bg-white p-6">
          <h2 className="font-judul text-base font-bold text-slate-900">Ringkasan belum dapat dimuat</h2>
          <p className="mt-2 text-sm text-slate-700">{error}</p>
          <button type="button" onClick={fetchDashboard} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800"><RefreshCw size={15} aria-hidden="true" /> Coba Lagi</button>
        </section>
      </div>
    );
  }

  const tunggakan = data?.tunggakan || [];
  const pelangganHariIni = data?.pelangganHariIni || [];
  const monitoringSummary = data?.monitoringSummary || {};
  const recentMonitoring = data?.recentMonitoring || [];
  const validNominalItems = tunggakan.filter((item) => item.total !== null && item.total !== undefined);
  const totalNominal = validNominalItems.reduce((sum, item) => sum + Number(item.total), 0);
  const rataRata = validNominalItems.length > 0 ? totalNominal / validNominalItems.length : 0;
  const hasHistoricalRecords = Number(monitoringSummary.totalMonitoring || 0) > 0 || Number(monitoringSummary.totalRiwayatPengiriman || 0) > 0;

  return (
    <div className="page-content space-y-7">
      {error && <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><span>Data terakhir tetap ditampilkan. Pembaruan gagal: {error}</span><button type="button" onClick={fetchDashboard} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 font-semibold"><RefreshCw size={14} aria-hidden="true" /> Coba Lagi</button></div>}

      <section aria-labelledby="active-data-title">
        <SectionHeading id="active-data-title" eyebrow="Data operasional" title="Data Pelanggan Aktif" description="Metrik ini berasal dari daftar pelanggan aktif dan antrean himbauan yang tersedia saat ini." />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard title="Total Pelanggan Aktif" rawValue={tunggakan.length} accent="#2563eb" softBg="#eff6ff" icon={Users} />
          <SummaryCard title="Pelanggan Hari Ini" rawValue={pelangganHariIni.length} accent="#2563eb" softBg="#eff6ff" icon={CalendarCheck} />
          <SummaryCard title="Total Tunggakan Aktif" rawValue={totalNominal} accent="#b91c1c" softBg="#fef2f2" icon={AlertCircle} isRupiah />
          <SummaryCard title="Rata-rata Tunggakan" rawValue={Math.round(rataRata)} accent="#475569" softBg="#f1f5f9" icon={TrendingUp} isRupiah />
        </div>
        {tunggakan.length === 0 && <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-sm text-slate-700"><span>Belum ada data pelanggan aktif. Nilai metrik aktif saat ini adalah nol.</span><Link className="inline-flex min-h-9 items-center gap-1.5 font-semibold text-blue-700 hover:underline" to="/pelanggan">Buka Data Pelanggan <ArrowRight size={14} aria-hidden="true" /></Link></div>}
      </section>

      <section aria-labelledby="history-title" className="space-y-4">
        <SectionHeading id="history-title" eyebrow="Data historis" title="Monitoring Himbauan dan Tindak Lanjut" description="Riwayat pengiriman WhatsApp dan pemantauan tetap tersimpan meskipun daftar pelanggan aktif dikosongkan." />

        {!hasHistoricalRecords && <p className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-3 text-sm text-slate-700">Belum ada catatan monitoring atau pengiriman historis.</p>}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <header className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Send size={19} aria-hidden="true" />
              </span>
              <h3 className="font-judul text-base font-bold text-slate-900">Pengiriman WhatsApp</h3>
            </header>

            <div className="mt-5">
              <p className="text-sm font-semibold text-slate-700">Pelanggan Dihimbau</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-judul text-3xl font-bold tracking-tight text-blue-800">{formatNumber(monitoringSummary.totalPelangganDihimbau)}</span>
                <span className="text-sm text-slate-600">pelanggan unik</span>
              </div>
            </div>

            <div className="mt-5 space-y-4 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <CheckCircle2 size={17} className="shrink-0 text-green-700" aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-800">Pengiriman Berhasil</span>
                </div>
                <span className="shrink-0 text-right"><strong className="font-judul text-lg text-slate-900">{formatNumber(monitoringSummary.totalPengirimanBerhasil)}</strong><span className="ml-1.5 text-xs text-slate-600">percobaan</span></span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <XCircle size={17} className="shrink-0 text-red-700" aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-800">Pengiriman Gagal</span>
                </div>
                <span className="shrink-0 text-right"><strong className="font-judul text-lg text-slate-900">{formatNumber(monitoringSummary.totalPengirimanGagal)}</strong><span className="ml-1.5 text-xs text-slate-600">percobaan</span></span>
              </div>
            </div>

            <Link to="/riwayat" className="mt-auto inline-flex min-h-10 items-center gap-1.5 pt-5 text-sm font-semibold text-blue-800 hover:text-blue-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
              Riwayat Pengiriman <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </article>

          <article className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
            <header className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-800">
                <ClipboardCheck size={19} aria-hidden="true" />
              </span>
              <h3 className="font-judul text-base font-bold text-slate-900">Penanganan Pelanggan</h3>
            </header>

            <div className="mt-5">
              <p className="text-sm font-semibold text-slate-700">Dalam Pemantauan</p>
              <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-1">
                <span className="font-judul text-3xl font-bold tracking-tight text-amber-800">{formatNumber(monitoringSummary.totalDalamPemantauan)}</span>
                <span className="text-sm text-slate-600">episode</span>
              </div>
            </div>

            <div className="mt-5 border-t border-slate-200 pt-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5">
                  <ShieldCheck size={17} className="shrink-0 text-emerald-700" aria-hidden="true" />
                  <span className="text-sm font-medium text-slate-800">Selesai / Lunas</span>
                </div>
                <span className="shrink-0 text-right"><strong className="font-judul text-lg text-slate-900">{formatNumber(monitoringSummary.totalSelesaiAtauLunas)}</strong><span className="ml-1.5 text-xs text-slate-600">episode</span></span>
              </div>
            </div>

            <Link to="/tindak-lanjut" className="mt-auto inline-flex min-h-10 items-center gap-1.5 pt-5 text-sm font-semibold text-blue-800 hover:text-blue-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700">
              Tindak Lanjut <ArrowRight size={15} aria-hidden="true" />
            </Link>
          </article>
        </div>
      </section>

      <section aria-labelledby="recent-title" className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <SectionHeading id="recent-title" eyebrow="Monitoring" title="Pemantauan Tindak Lanjut Terbaru" description="Nilai tunggakan di bawah adalah snapshot yang tercatat pada episode tindak lanjut." actions={<Link className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-blue-700 hover:underline" to="/tindak-lanjut">Semua Tindak Lanjut <ArrowRight size={13} aria-hidden="true" /></Link>} />
        <RecentMonitoring items={recentMonitoring} totalMonitoring={monitoringSummary.totalMonitoring} />
      </section>

      <section aria-labelledby="chart-title" className="min-w-0">
        <SectionHeading id="chart-title" eyebrow="Analisis" title="Analisis Tunggakan" description="Peringkat pelanggan berdasarkan total tunggakan yang tersedia." />
        {tunggakan.length > 0 ? <TunggakanChart data={tunggakan} /> : <div className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-8 text-center text-sm text-slate-700">Belum ada data untuk analisis tunggakan.</div>}
      </section>

      <section aria-labelledby="customer-lists-title" className="min-w-0">
        <SectionHeading id="customer-lists-title" eyebrow="Daftar record" title="Daftar Pelanggan" description="Cari dan periksa record pada satu daftar dalam satu waktu." />
        <div role="tablist" aria-label="Daftar pelanggan dashboard" className="mb-3 inline-flex max-w-full flex-wrap gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1">
          {["Pelanggan Hari Ini", "Prioritas Tunggakan"].map((label, index) => (
            <button key={label} ref={(node) => { tabRefs.current[index] = node; }} id={`dashboard-list-tab-${index}`} type="button" role="tab" aria-selected={activeList === index} aria-controls={`dashboard-list-panel-${index}`} tabIndex={activeList === index ? 0 : -1} onClick={() => setActiveList(index)} onKeyDown={(event) => handleTabKeyDown(event, index)} className={`min-h-10 rounded-lg px-3 text-xs font-semibold sm:px-4 sm:text-sm ${activeList === index ? "bg-white text-blue-800 shadow-sm" : "text-slate-700 hover:text-slate-900"}`}>{label}</button>
          ))}
        </div>
        <div id="dashboard-list-panel-0" role="tabpanel" aria-labelledby="dashboard-list-tab-0" hidden={activeList !== 0}>
          <DataTable title="Pelanggan Hari Ini" columns={kolomHariIni} data={pelangganHariIni} searchableKeys={["nama", "alamat"]} searchPlaceholder="Cari nama atau alamat..." emptyText="Tidak ada data pelanggan hari ini" />
        </div>
        <div id="dashboard-list-panel-1" role="tabpanel" aria-labelledby="dashboard-list-tab-1" hidden={activeList !== 1}>
          <DataTable title="Prioritas Tunggakan" columns={kolomRanking} data={tunggakan} defaultSort={{ key: "total", dir: "desc" }} searchableKeys={["nama", "alamat"]} searchPlaceholder="Cari nama atau alamat..." emptyText="Belum ada data prioritas tunggakan" />
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
