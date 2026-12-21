import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboard } from "../services/api";
import SummaryCard from "../components/SummaryCard";
import TunggakanChart from "../components/TunggakanChart";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/ui/StatusBadge";
import MessageBar from "../components/ui/MessageBar";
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
} from "lucide-react";

function getBadgeClasses(bulan) {
  if (bulan === null || bulan === undefined) {
    return "bg-[#f3f4f6] text-[#3f4856] border-[#d1d5db]";
  }
  if (bulan === 0) return "bg-[#edf7ef] text-[#0e6027] border-[#a7dfb2]";
  if (bulan === 1) return "bg-[#fff6e5] text-[#8a4b00] border-[#f5ce87]";
  if (bulan === 2) return "bg-[#fff2eb] text-[#9a3412] border-[#f4b89b]";
  return "bg-[#fdf1f1] text-[#a4161a] border-[#f2b6b8]";
}

function getBadgeHex(bulan) {
  if (bulan === null || bulan === undefined) return "#525c6a";
  if (bulan === 0) return "#0e6027";
  if (bulan === 1) return "#8a4b00";
  if (bulan === 2) return "#9a3412";
  return "#a4161a";
}

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");
const formatRupiah = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const renderNomor = (_row, idx) => (
  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-[4px] border border-[#dde1e7] bg-[#f7f8fa] px-1.5 font-mono text-[11px] font-semibold text-[#525c6a] tabular-nums">
    {idx + 1}
  </span>
);

const renderRanking = (_row, idx) => {
  if (idx === 0) {
    return (
      <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-[4px] border border-[#e7d07a] bg-[#fbf5de] px-2 font-mono text-[11px] font-bold text-[#6d5300] tabular-nums">
        #1
      </span>
    );
  }
  if (idx === 1) {
    return (
      <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-[4px] border border-[#c7cdd6] bg-[#f3f4f6] px-2 font-mono text-[11px] font-bold text-[#374151] tabular-nums">
        #2
      </span>
    );
  }
  if (idx === 2) {
    return (
      <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-[4px] border border-[#f4b89b] bg-[#fff2eb] px-2 font-mono text-[11px] font-bold text-[#9a3412] tabular-nums">
        #3
      </span>
    );
  }
  return <span className="font-mono text-[12px] font-semibold text-[#525c6a] tabular-nums">#{idx + 1}</span>;
};

const renderBulan = (row) => {
  const cls = getBadgeClasses(row.bulan);
  if (row.bulan === null || row.bulan === undefined) {
    return (
      <span className={`inline-block rounded-[4px] border px-2 py-[2px] text-[11px] font-medium ${cls}`}>
        Data belum tersedia
      </span>
    );
  }
  return (
    <span className={`inline-block rounded-[4px] border px-2 py-[2px] text-[11px] font-semibold tabular-nums ${cls}`}>
      {row.bulan} bulan
    </span>
  );
};

const renderTotal = (row) => {
  if (row.total === null || row.total === undefined) {
    return <span className="text-[12px] italic text-[#5f6978]">Data belum tersedia</span>;
  }
  return (
    <span className="text-[13px] font-bold tabular-nums" style={{ color: getBadgeHex(row.bulan) }}>
      {formatRupiah(row.total)}
    </span>
  );
};

const kolomHariIni = [
  { key: "_no", label: "No", sortable: false, width: "56px", render: renderNomor },
  { key: "nama", label: "Nama", tdClass: "text-[13px] font-semibold text-[#1b2028]" },
  { key: "alamat", label: "Alamat", tdClass: "text-[12.5px] text-[#525c6a]" },
  { key: "bulan", label: "Bulan", render: renderBulan },
  { key: "total", label: "Total", render: renderTotal },
];

const kolomRanking = [
  { key: "_rank", label: "Peringkat", sortable: false, width: "80px", render: renderRanking },
  { key: "nama", label: "Nama", tdClass: "text-[13px] font-semibold text-[#1b2028]" },
  { key: "alamat", label: "Alamat", tdClass: "text-[12.5px] text-[#525c6a]" },
  { key: "bulan", label: "Bulan", render: renderBulan },
  { key: "total", label: "Total", render: renderTotal },
];

function SectionHeading({ id, eyebrow, title, description, actions }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
      <div>
        {eyebrow && (
          <div className="mb-0.5 text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#0f5499]">
            {eyebrow}
          </div>
        )}
        <h2 id={id} className="text-[15px] font-bold tracking-[-0.01em] text-[#1b2028]">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 max-w-3xl text-[12.5px] leading-relaxed text-[#525c6a]">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

function SectionSkeleton({ cards = 4, rows = 0 }) {
  return (
    <section aria-hidden="true" className="f2-panel space-y-4 p-5">
      <div className="h-4 w-48 animate-pulse rounded-[3px] bg-[#e4e7ec]" />
      <div className={`grid gap-3 ${cards === 2 ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-2 xl:grid-cols-4"}`}>
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className="h-24 animate-pulse rounded-[4px] bg-[#f0f2f5]" />
        ))}
      </div>
      {rows > 0 && (
        <div className="space-y-2">
          {Array.from({ length: rows }, (_, index) => (
            <div key={index} className="h-9 animate-pulse rounded-[3px] bg-[#f0f2f5]" />
          ))}
        </div>
      )}
      <span className="sr-only">Memuat ringkasan dashboard…</span>
    </section>
  );
}

function RecentMonitoring({ items, totalMonitoring }) {
  if (items.length === 0) {
    return (
      <div className="rounded-[4px] border border-dashed border-[#c7cdd6] bg-[#f7f8fa] px-4 py-8 text-center text-[13px] text-[#525c6a]">
        Belum ada pemantauan tindak lanjut terbaru.
      </div>
    );
  }

  return (
    <>
      <div className="px-4 py-2 border-b border-[#e9ecf0] bg-[#f7f8fa]/60 text-[12px] text-[#525c6a] tabular-nums sm:px-5">
        Menampilkan <strong className="text-[#1b2028]">{formatNumber(items.length)}</strong> dari{" "}
        <strong className="text-[#1b2028]">{formatNumber(totalMonitoring)}</strong> episode pada daftar terbaru API.
      </div>

      <div className="hidden overflow-x-auto md:block">
        <table className="f2-table min-w-[900px]">
          <thead>
            <tr>
              <th>No. Pelanggan</th>
              <th>Nama Pelanggan</th>
              <th>Tunggakan (Snapshot)</th>
              <th>Hasil WA</th>
              <th>Tindak Lanjut</th>
              <th>Pembayaran</th>
              <th>Detail</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td className="whitespace-nowrap font-mono text-[12px] text-[#374151] tabular-nums">
                  {item.no_pelanggan || "—"}
                  {Number(item.episode_ke || 1) > 1 && (
                    <span className="ml-1.5 rounded-[3px] border border-[#b8d2ec] bg-[#ebf3fa] px-1.5 py-[1px] text-[10px] font-semibold text-[#0f5499]">
                      Ep {item.episode_ke}
                    </span>
                  )}
                </td>
                <td className="text-[13px] font-semibold text-[#1b2028]">{item.nama || "—"}</td>
                <td className="whitespace-nowrap text-[12.5px] text-[#374151] tabular-nums">
                  {item.bulan_tunggakan == null ? "Bulan belum tersedia" : `${item.bulan_tunggakan} bln`}
                  <span aria-hidden="true" className="mx-1.5 text-[#8a94a6]">·</span>
                  {item.total_tunggakan == null ? "Nominal belum tersedia" : formatRupiah(item.total_tunggakan)}
                </td>
                <td><StatusBadge type="hasilWa" value={item.hasil_pengiriman} /></td>
                <td><StatusBadge type="tindakLanjut" value={item.status_tindak_lanjut} /></td>
                <td><StatusBadge type="pembayaran" value={item.status_pembayaran} /></td>
                <td>
                  <Link
                    className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#0f5499] hover:text-[#0b3f75] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5499]"
                    to={`/tindak-lanjut/${item.id}`}
                  >
                    Buka <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ul className="divide-y divide-[#e9ecf0] md:hidden">
        {items.map((item) => (
          <li key={item.id} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-[13.5px] text-[#1b2028]">{item.nama || "—"}</div>
                <div className="mt-0.5 font-mono text-[11.5px] text-[#525c6a] tabular-nums">
                  No. Pelanggan: {item.no_pelanggan || "—"}
                  {Number(item.episode_ke || 1) > 1 ? ` · Episode ${item.episode_ke}` : ""}
                </div>
              </div>
              <Link className="f2-btn f2-btn-soft f2-btn-sm" to={`/tindak-lanjut/${item.id}`}>
                Detail <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
            <dl className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#e9ecf0] pt-3 text-[12px] sm:grid-cols-2">
              <div>
                <dt className="text-[#525c6a]">Tunggakan (Snapshot)</dt>
                <dd className="mt-0.5 font-medium text-[#1b2028] tabular-nums">
                  {item.bulan_tunggakan == null ? "Bulan belum tersedia" : `${item.bulan_tunggakan} bulan`} ·{" "}
                  {item.total_tunggakan == null ? "Nominal belum tersedia" : formatRupiah(item.total_tunggakan)}
                </dd>
              </div>
              <div>
                <dt className="text-[#525c6a]">Hasil WA</dt>
                <dd className="mt-1"><StatusBadge type="hasilWa" value={item.hasil_pengiriman} /></dd>
              </div>
              <div>
                <dt className="text-[#525c6a]">Tindak Lanjut</dt>
                <dd className="mt-1"><StatusBadge type="tindakLanjut" value={item.status_tindak_lanjut} /></dd>
              </div>
              <div>
                <dt className="text-[#525c6a]">Pembayaran</dt>
                <dd className="mt-1"><StatusBadge type="pembayaran" value={item.status_pembayaran} /></dd>
              </div>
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
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") nextIndex = (index + 1) % 2;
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
        <SectionSkeleton cards={2} />
        <SectionSkeleton cards={1} rows={4} />
        <SectionSkeleton cards={1} rows={5} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page-content">
        <MessageBar
          tone="danger"
          actions={
            <button type="button" onClick={fetchDashboard} className="f2-btn f2-btn-secondary f2-btn-sm">
              <RefreshCw size={14} aria-hidden="true" /> Coba Lagi
            </button>
          }
        >
          <strong className="font-semibold block">Ringkasan belum dapat dimuat</strong>
          <span>{error}</span>
        </MessageBar>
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
  const hasHistoricalRecords =
    Number(monitoringSummary.totalMonitoring || 0) > 0 ||
    Number(monitoringSummary.totalRiwayatPengiriman || 0) > 0;

  return (
    <div className="page-content space-y-6">
      {error && (
        <MessageBar
          tone="warning"
          actions={
            <button type="button" onClick={fetchDashboard} className="f2-btn f2-btn-secondary f2-btn-sm">
              <RefreshCw size={13} aria-hidden="true" /> Coba Lagi
            </button>
          }
        >
          Data terakhir tetap ditampilkan. Pembaruan gagal: {error}
        </MessageBar>
      )}

      {/* 1. Data Pelanggan Aktif — Unified Hairline-Divided Metric Strip */}
      <section aria-labelledby="active-data-title">
        <SectionHeading
          id="active-data-title"
          eyebrow="Data operasional"
          title="Data Pelanggan Aktif"
          description="Metrik berasal dari daftar pelanggan aktif dan antrean himbauan yang tersedia saat ini."
        />
        <div className="f2-metric-strip grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Pelanggan Aktif"
            rawValue={tunggakan.length}
            accent="#0f5499"
            softBg="#ebf3fa"
            icon={Users}
            subtitle="Baris pelanggan terdaftar"
            className="border-b border-[#e9ecf0] sm:border-r xl:border-b-0"
          />
          <SummaryCard
            title="Pelanggan Hari Ini"
            rawValue={pelangganHariIni.length}
            accent="#0b5563"
            softBg="#eaf5f7"
            icon={CalendarCheck}
            subtitle="Input pada tanggal hari ini"
            className="border-b border-[#e9ecf0] xl:border-b-0 xl:border-r"
          />
          <SummaryCard
            title="Total Tunggakan Aktif"
            rawValue={totalNominal}
            accent="#a4161a"
            softBg="#fdf1f1"
            icon={AlertCircle}
            isRupiah
            subtitle={`${validNominalItems.length.toLocaleString("id-ID")} nominal tersedia`}
            className="border-b border-[#e9ecf0] sm:border-b-0 sm:border-r"
          />
          <SummaryCard
            title="Rata-rata Tunggakan"
            rawValue={Math.round(rataRata)}
            accent="#374151"
            softBg="#f3f4f6"
            icon={TrendingUp}
            isRupiah
            subtitle="Per pelanggan aktif bernominal"
          />
        </div>

        {tunggakan.length === 0 && (
          <MessageBar
            tone="info"
            className="mt-3"
            actions={
              <Link className="f2-btn f2-btn-secondary f2-btn-sm" to="/pelanggan">
                Buka Data Pelanggan <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            Belum ada data pelanggan aktif. Nilai metrik aktif saat ini adalah nol.
          </MessageBar>
        )}
      </section>

      {/* 2. Data Historis — 2-Panel Domain Ledger */}
      <section aria-labelledby="history-title" className="space-y-3">
        <SectionHeading
          id="history-title"
          eyebrow="Data historis"
          title="Monitoring Himbauan dan Tindak Lanjut"
          description="Riwayat pengiriman WhatsApp dan pemantauan tetap tersimpan meskipun daftar pelanggan aktif dikosongkan."
        />

        {!hasHistoricalRecords && (
          <MessageBar tone="info">
            Belum ada catatan monitoring atau pengiriman historis.
          </MessageBar>
        )}

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Domain: Pengiriman WhatsApp */}
          <article className="f2-panel flex h-full flex-col overflow-hidden">
            <header className="flex items-center justify-between gap-3 border-b border-[#dde1e7] bg-[#f7f8fa] px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-[#b8d2ec] bg-[#ebf3fa] text-[#0f5499]">
                  <Send size={14} aria-hidden="true" />
                </span>
                <h3 className="text-[13.5px] font-bold text-[#1b2028]">Pengiriman WhatsApp</h3>
              </div>
              <span className="rounded-[4px] border border-[#dde1e7] bg-white px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#525c6a]">
                Historis
              </span>
            </header>

            <div className="flex flex-1 flex-col p-5">
              <div className="pb-4 border-b border-[#e9ecf0]">
                <p className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#525c6a]">
                  Pelanggan Dihimbau
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[30px] font-bold tracking-[-0.025em] leading-none text-[#0f5499] tabular-nums">
                    {formatNumber(monitoringSummary.totalPelangganDihimbau)}
                  </span>
                  <span className="text-[12.5px] font-medium text-[#525c6a]">pelanggan unik</span>
                </div>
              </div>

              <dl className="divide-y divide-[#e9ecf0]">
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-[#374151]">
                    <CheckCircle2 size={15} className="shrink-0 text-[#0e6027]" aria-hidden="true" />
                    <span>Pengiriman Berhasil</span>
                  </dt>
                  <dd className="shrink-0 text-right tabular-nums">
                    <strong className="text-[16px] font-bold text-[#1b2028]">
                      {formatNumber(monitoringSummary.totalPengirimanBerhasil)}
                    </strong>
                    <span className="ml-1.5 text-[11.5px] text-[#525c6a]">percobaan</span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-[#374151]">
                    <XCircle size={15} className="shrink-0 text-[#a4161a]" aria-hidden="true" />
                    <span>Pengiriman Gagal</span>
                  </dt>
                  <dd className="shrink-0 text-right tabular-nums">
                    <strong className="text-[16px] font-bold text-[#1b2028]">
                      {formatNumber(monitoringSummary.totalPengirimanGagal)}
                    </strong>
                    <span className="ml-1.5 text-[11.5px] text-[#525c6a]">percobaan</span>
                  </dd>
                </div>
              </dl>

              <div className="mt-auto pt-3 border-t border-[#e9ecf0]">
                <Link
                  to="/riwayat"
                  className="inline-flex min-h-[34px] items-center gap-1.5 text-[13px] font-semibold text-[#0f5499] hover:text-[#0b3f75] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5499]"
                >
                  Lihat Riwayat Pengiriman <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>

          {/* Domain: Penanganan Pelanggan */}
          <article className="f2-panel flex h-full flex-col overflow-hidden">
            <header className="flex items-center justify-between gap-3 border-b border-[#dde1e7] bg-[#f7f8fa] px-5 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-[#f5ce87] bg-[#fff6e5] text-[#8a4b00]">
                  <ClipboardCheck size={14} aria-hidden="true" />
                </span>
                <h3 className="text-[13.5px] font-bold text-[#1b2028]">Penanganan Pelanggan</h3>
              </div>
              <span className="rounded-[4px] border border-[#dde1e7] bg-white px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wide text-[#525c6a]">
                Episode
              </span>
            </header>

            <div className="flex flex-1 flex-col p-5">
              <div className="pb-4 border-b border-[#e9ecf0]">
                <p className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#525c6a]">
                  Dalam Pemantauan
                </p>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-[30px] font-bold tracking-[-0.025em] leading-none text-[#8a4b00] tabular-nums">
                    {formatNumber(monitoringSummary.totalDalamPemantauan)}
                  </span>
                  <span className="text-[12.5px] font-medium text-[#525c6a]">episode</span>
                </div>
              </div>

              <dl className="divide-y divide-[#e9ecf0]">
                <div className="flex items-center justify-between gap-3 py-3">
                  <dt className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-[#374151]">
                    <ShieldCheck size={15} className="shrink-0 text-[#0e6027]" aria-hidden="true" />
                    <span>Selesai / Lunas</span>
                  </dt>
                  <dd className="shrink-0 text-right tabular-nums">
                    <strong className="text-[16px] font-bold text-[#1b2028]">
                      {formatNumber(monitoringSummary.totalSelesaiAtauLunas)}
                    </strong>
                    <span className="ml-1.5 text-[11.5px] text-[#525c6a]">episode</span>
                  </dd>
                </div>
              </dl>

              <p className="py-2 text-[12px] text-[#525c6a]">
                Jumlah episode tidak digabungkan menjadi persentase karena memiliki satuan dan predikat berbeda.
              </p>

              <div className="mt-auto pt-3 border-t border-[#e9ecf0]">
                <Link
                  to="/tindak-lanjut"
                  className="inline-flex min-h-[34px] items-center gap-1.5 text-[13px] font-semibold text-[#0f5499] hover:text-[#0b3f75] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f5499]"
                >
                  Buka Tindak Lanjut <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* 3. Pemantauan Terbaru */}
      <section aria-labelledby="recent-title" className="f2-panel overflow-hidden">
        <div className="f2-panel-header">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#0f5499]">
              Monitoring
            </div>
            <h2 id="recent-title" className="text-[14.5px] font-bold text-[#1b2028]">
              Pemantauan Tindak Lanjut Terbaru
            </h2>
            <p className="mt-0.5 text-[12px] text-[#525c6a]">
              Nilai tunggakan merupakan snapshot yang tercatat pada episode tindak lanjut.
            </p>
          </div>
          <Link className="f2-btn f2-btn-secondary f2-btn-sm" to="/tindak-lanjut">
            Semua Tindak Lanjut <ArrowRight size={13} aria-hidden="true" />
          </Link>
        </div>
        <RecentMonitoring items={recentMonitoring} totalMonitoring={monitoringSummary.totalMonitoring} />
      </section>

      {/* 4. Analisis Tunggakan (Chart) */}
      <section aria-labelledby="chart-title" className="min-w-0">
        <SectionHeading
          id="chart-title"
          eyebrow="Analisis"
          title="Analisis Tunggakan"
          description="Peringkat pelanggan berdasarkan total tunggakan yang tersedia."
        />
        {tunggakan.length > 0 ? (
          <TunggakanChart data={tunggakan} />
        ) : (
          <div className="f2-panel px-4 py-8 text-center text-[13px] text-[#525c6a]">
            Belum ada data untuk analisis tunggakan.
          </div>
        )}
      </section>

      {/* 5. Daftar Pelanggan (Unified Fluent 2 Pivot Tabs + DataGrid) */}
      <section aria-labelledby="customer-lists-title" className="min-w-0">
        <SectionHeading
          id="customer-lists-title"
          eyebrow="Daftar record"
          title="Daftar Pelanggan"
          description="Cari, urutkan, dan periksa record pelanggan aktif pada satu tampilan."
        />
        <div className="f2-panel overflow-hidden">
          <div
            role="tablist"
            aria-label="Daftar pelanggan dashboard"
            className="f2-pivot-bar bg-[#f7f8fa] px-3 sm:px-4"
          >
            {["Pelanggan Hari Ini", "Prioritas Tunggakan"].map((label, index) => (
              <button
                key={label}
                ref={(node) => {
                  tabRefs.current[index] = node;
                }}
                id={`dashboard-list-tab-${index}`}
                type="button"
                role="tab"
                aria-selected={activeList === index}
                aria-controls={`dashboard-list-panel-${index}`}
                tabIndex={activeList === index ? 0 : -1}
                onClick={() => setActiveList(index)}
                onKeyDown={(event) => handleTabKeyDown(event, index)}
                className="f2-pivot-tab"
              >
                {label}
                <span className="rounded-[4px] border border-[#dde1e7] bg-white px-1.5 py-[1px] font-mono text-[11px] font-semibold text-[#525c6a] tabular-nums">
                  {index === 0 ? pelangganHariIni.length : tunggakan.length}
                </span>
              </button>
            ))}
          </div>

          <div
            id="dashboard-list-panel-0"
            role="tabpanel"
            aria-labelledby="dashboard-list-tab-0"
            hidden={activeList !== 0}
          >
            <DataTable
              embedded
              hideTitle
              title="Pelanggan Hari Ini"
              columns={kolomHariIni}
              data={pelangganHariIni}
              searchableKeys={["nama", "alamat"]}
              searchPlaceholder="Cari nama atau alamat..."
              emptyText="Tidak ada data pelanggan hari ini"
            />
          </div>
          <div
            id="dashboard-list-panel-1"
            role="tabpanel"
            aria-labelledby="dashboard-list-tab-1"
            hidden={activeList !== 1}
          >
            <DataTable
              embedded
              hideTitle
              title="Prioritas Tunggakan"
              columns={kolomRanking}
              data={tunggakan}
              defaultSort={{ key: "total", dir: "desc" }}
              searchableKeys={["nama", "alamat"]}
              searchPlaceholder="Cari nama atau alamat..."
              emptyText="Belum ada data prioritas tunggakan"
            />
          </div>
        </div>
      </section>
    </div>
  );
}

export default Dashboard;
