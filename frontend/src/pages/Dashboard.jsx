import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { getDashboard } from "../services/api";
import SummaryCard from "../components/SummaryCard";
import TunggakanChart from "../components/TunggakanChart";
import DataTable from "../components/DataTable";
import StatusBadge from "../components/ui/StatusBadge";
import MessageBar from "../components/ui/MessageBar";
import { usePageMotion, useTabPanelMotion } from "../utils/motion";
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
    return "bg-[#f1f5f9] text-[#475569] border-[#e2e8f0]";
  }
  if (bulan === 0) return "bg-[#ecfdf5] text-[#047857] border-[#a7f3d0]";
  if (bulan === 1) return "bg-[#eef2ff] text-[#4338ca] border-[#c7d2fe]";
  if (bulan === 2) return "bg-[#fffbeb] text-[#92400e] border-[#fde68a]";
  return "bg-[#fff1f2] text-[#be123c] border-[#fecdd3]";
}

function getBadgeHex(bulan) {
  if (bulan === null || bulan === undefined) return "#64748b";
  if (bulan === 0) return "#047857";
  if (bulan === 1) return "#4338ca";
  if (bulan === 2) return "#92400e";
  return "#be123c";
}

const formatNumber = (value) => Number(value || 0).toLocaleString("id-ID");
const formatRupiah = (value) => `Rp ${Number(value || 0).toLocaleString("id-ID")}`;

const renderNomor = (_row, idx) => (
  <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#eff1f7] px-1.5 font-mono text-[11px] font-medium text-[#64748b] tabular-nums">
    {idx + 1}
  </span>
);

const renderRanking = (_row, idx) => {
  if (idx === 0) {
    return (
      <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-full border border-[#fde68a] bg-[#fffbeb] px-2 font-mono text-[11px] font-semibold text-[#92400e] tabular-nums">
        #1
      </span>
    );
  }
  if (idx === 1) {
    return (
      <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-full border border-[#e2e8f0] bg-[#f1f5f9] px-2 font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
        #2
      </span>
    );
  }
  if (idx === 2) {
    return (
      <span className="inline-flex h-6 min-w-8 items-center justify-center rounded-full border border-[#fed7aa] bg-[#fff7ed] px-2 font-mono text-[11px] font-semibold text-[#9a3412] tabular-nums">
        #3
      </span>
    );
  }
  return <span className="font-mono text-[12px] font-medium text-[#64748b] tabular-nums">#{idx + 1}</span>;
};

const renderBulan = (row) => {
  const cls = getBadgeClasses(row.bulan);
  if (row.bulan === null || row.bulan === undefined) {
    return (
      <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium ${cls}`}>
        Belum tersedia
      </span>
    );
  }
  return (
    <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium tabular-nums ${cls}`}>
      {row.bulan} bulan
    </span>
  );
};

const renderTotal = (row) => {
  if (row.total === null || row.total === undefined) {
    return <span className="text-[12.5px] italic text-[#6b7280]">Belum tersedia</span>;
  }
  return (
    <span className="text-[13.5px] font-semibold tabular-nums" style={{ color: getBadgeHex(row.bulan) }}>
      {formatRupiah(row.total)}
    </span>
  );
};

const kolomHariIni = [
  { key: "_no", label: "No", sortable: false, width: "60px", render: renderNomor },
  { key: "nama", label: "Nama", tdClass: "text-[13.5px] font-semibold text-[#111827]" },
  { key: "alamat", label: "Alamat", tdClass: "text-[13px] text-[#64748b]" },
  { key: "bulan", label: "Bulan", render: renderBulan },
  { key: "total", label: "Total", render: renderTotal },
];

const kolomRanking = [
  { key: "_rank", label: "Peringkat", sortable: false, width: "86px", render: renderRanking },
  { key: "nama", label: "Nama", tdClass: "text-[13.5px] font-semibold text-[#111827]" },
  { key: "alamat", label: "Alamat", tdClass: "text-[13px] text-[#64748b]" },
  { key: "bulan", label: "Bulan", render: renderBulan },
  { key: "total", label: "Total", render: renderTotal },
];

function SectionHeading({ id, title, description, actions }) {
  return (
    <div className="mb-4 flex min-w-0 flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <h2 id={id} className="text-[17px] font-semibold tracking-[-0.02em] text-[#111827]">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-[13.5px] text-[#64748b] leading-relaxed max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

function SectionSkeleton({ cards = 4, rows = 0 }) {
  return (
    <section aria-hidden="true" className="pm-card space-y-5 p-6">
      <div className="h-5 w-44 animate-pulse rounded-lg bg-[#eff1f7]" />
      <div className={`grid gap-4 ${cards === 2 ? "grid-cols-1 lg:grid-cols-2" : "grid-cols-2 xl:grid-cols-4"}`}>
        {Array.from({ length: cards }, (_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-2xl bg-[#f6f7fb]" />
        ))}
      </div>
      {rows > 0 && (
        <div className="space-y-2.5">
          {Array.from({ length: rows }, (_, index) => (
            <div key={index} className="h-10 animate-pulse rounded-xl bg-[#f6f7fb]" />
          ))}
        </div>
      )}
      <span className="sr-only">Memuat dashboard…</span>
    </section>
  );
}

function RecentMonitoring({ items, totalMonitoring }) {
  if (items.length === 0) {
    return (
      <div className="px-6 py-12 text-center text-[13.5px] text-[#64748b]">
        Belum ada tindak lanjut terbaru.
      </div>
    );
  }

  return (
    <>
      <div className="hidden overflow-x-auto lg:block">
        <table className="pm-table min-w-[860px]">
          <thead>
            <tr>
              <th>No. Pelanggan</th>
              <th>Nama</th>
              <th>Tunggakan</th>
              <th>Hasil WA</th>
              <th>Tindak Lanjut</th>
              <th>Pembayaran</th>
              <th>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td className="whitespace-nowrap font-mono text-[12.5px] text-[#475569] tabular-nums">
                  {item.no_pelanggan || "—"}
                  {Number(item.episode_ke || 1) > 1 && (
                    <span className="ml-2 rounded-full border border-[#c7d2fe] bg-[#eef2ff] px-2 py-0.5 font-sans text-[10.5px] font-medium text-[#4338ca]">
                      Ep {item.episode_ke}
                    </span>
                  )}
                </td>
                <td className="text-[13.5px] font-semibold text-[#111827]">{item.nama || "—"}</td>
                <td className="whitespace-nowrap text-[13px] text-[#475569] tabular-nums">
                  {item.bulan_tunggakan == null ? "—" : `${item.bulan_tunggakan} bln`}
                  <span aria-hidden="true" className="mx-1.5 text-[#cbd5e1]">·</span>
                  {item.total_tunggakan == null ? "Belum tersedia" : formatRupiah(item.total_tunggakan)}
                </td>
                <td><StatusBadge type="hasilWa" value={item.hasil_pengiriman} /></td>
                <td><StatusBadge type="tindakLanjut" value={item.status_tindak_lanjut} /></td>
                <td><StatusBadge type="pembayaran" value={item.status_pembayaran} /></td>
                <td>
                  <Link
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-[#4f46e5] hover:text-[#3730a3] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f46e5]"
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

      <ul className="divide-y divide-[#eef0f6] lg:hidden md:grid md:grid-cols-2 md:gap-4 md:divide-y-0 md:bg-[#f9fafc] md:p-5">
        {items.map((item) => (
          <li key={item.id} className="p-5 md:rounded-[14px] md:border md:border-[#e6e9f2] md:bg-white md:shadow-[var(--pm-shadow-xs)]">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-[14px] text-[#111827]">{item.nama || "—"}</div>
                <div className="mt-0.5 font-mono text-[12px] text-[#64748b] tabular-nums">
                  {item.no_pelanggan || "—"}
                  {Number(item.episode_ke || 1) > 1 ? ` · Episode ${item.episode_ke}` : ""}
                </div>
              </div>
              <Link className="pm-btn pm-btn-soft pm-btn-sm" to={`/tindak-lanjut/${item.id}`}>
                Buka <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </div>
            <dl className="mt-3.5 grid grid-cols-1 gap-3 border-t border-[#eef0f6] pt-3.5 text-[12.5px] sm:grid-cols-2">
              <div>
                <dt className="text-[#64748b]">Tunggakan</dt>
                <dd className="mt-0.5 font-medium text-[#111827] tabular-nums">
                  {item.bulan_tunggakan == null ? "—" : `${item.bulan_tunggakan} bulan`} ·{" "}
                  {item.total_tunggakan == null ? "Belum tersedia" : formatRupiah(item.total_tunggakan)}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748b]">Hasil WA</dt>
                <dd className="mt-1"><StatusBadge type="hasilWa" value={item.hasil_pengiriman} /></dd>
              </div>
              <div>
                <dt className="text-[#64748b]">Tindak Lanjut</dt>
                <dd className="mt-1"><StatusBadge type="tindakLanjut" value={item.status_tindak_lanjut} /></dd>
              </div>
              <div>
                <dt className="text-[#64748b]">Pembayaran</dt>
                <dd className="mt-1"><StatusBadge type="pembayaran" value={item.status_pembayaran} /></dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>

      <div className="border-t border-[#eef0f6] bg-[#f9fafc]/80 px-5 py-3 text-[12.5px] text-[#64748b] tabular-nums sm:px-6">
        Menampilkan <strong className="font-semibold text-[#111827]">{formatNumber(items.length)}</strong> dari{" "}
        <strong className="font-semibold text-[#111827]">{formatNumber(totalMonitoring)}</strong> episode terbaru.
      </div>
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
  const pageRef = useRef(null);
  const tabPanelRef = useRef(null);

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

  usePageMotion(pageRef, { key: loading ? "loading" : "ready", enabled: !loading && Boolean(data) });
  useTabPanelMotion(tabPanelRef, activeList);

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
      <div className="page-content space-y-6" aria-busy="true">
        <SectionSkeleton cards={4} />
        <SectionSkeleton cards={2} />
        <SectionSkeleton cards={1} rows={4} />
      </div>
    );
  }

  if (error && !data) {
    return (
      <div className="page-content">
        <MessageBar
          tone="danger"
          actions={
            <button type="button" onClick={fetchDashboard} className="pm-btn pm-btn-secondary pm-btn-sm">
              <RefreshCw size={14} aria-hidden="true" /> Coba Lagi
            </button>
          }
        >
          <strong className="font-semibold block">Dashboard belum dapat dimuat</strong>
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
    <div ref={pageRef} className="page-content space-y-10">
      {error && (
        <MessageBar
          tone="warning"
          actions={
            <button type="button" onClick={fetchDashboard} className="pm-btn pm-btn-secondary pm-btn-sm">
              <RefreshCw size={13} aria-hidden="true" /> Coba Lagi
            </button>
          }
        >
          Data terakhir tetap ditampilkan. Pembaruan gagal: {error}
        </MessageBar>
      )}

      {/* 1. Pelanggan Aktif — Airy Bento KPI Grid */}
      <section aria-labelledby="active-data-title">
        <SectionHeading
          id="active-data-title"
          title="Pelanggan Aktif"
          description="Dihitung dari daftar pelanggan yang sedang aktif saat ini."
        />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            title="Total Pelanggan Aktif"
            rawValue={tunggakan.length}
            accent="#4f46e5"
            iconBg="#eef2ff"
            iconColor="#4f46e5"
            icon={Users}
            subtitle="Terdaftar di daftar aktif"
          />
          <SummaryCard
            title="Pelanggan Hari Ini"
            rawValue={pelangganHariIni.length}
            accent="#111827"
            iconBg="#f0f9ff"
            iconColor="#0284c7"
            icon={CalendarCheck}
            subtitle="Masuk hari ini"
          />
          <SummaryCard
            title="Total Tunggakan"
            rawValue={totalNominal}
            accent="#be123c"
            iconBg="#fff1f2"
            iconColor="#e11d48"
            icon={AlertCircle}
            isRupiah
            subtitle={`${validNominalItems.length.toLocaleString("id-ID")} data bernominal`}
          />
          <SummaryCard
            title="Rata-rata Tunggakan"
            rawValue={Math.round(rataRata)}
            accent="#111827"
            iconBg="#f5f3ff"
            iconColor="#7c3aed"
            icon={TrendingUp}
            isRupiah
            subtitle="Per pelanggan aktif"
          />
        </div>

        {tunggakan.length === 0 && (
          <MessageBar
            tone="info"
            className="mt-4"
            actions={
              <Link className="pm-btn pm-btn-secondary pm-btn-sm" to="/pelanggan">
                Buka Data Pelanggan <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            Belum ada pelanggan aktif. Seluruh angka di atas bernilai nol.
          </MessageBar>
        )}
      </section>

      {/* 2. Riwayat Pengingat & Penanganan (Domain-Separated Bento Cards) */}
      <section aria-labelledby="history-title" data-anim="panel">
        <SectionHeading
          id="history-title"
          title="Riwayat Pengingat & Penanganan"
          description="Catatan ini tetap tersimpan meskipun daftar pelanggan aktif dikosongkan."
        />

        {!hasHistoricalRecords && (
          <MessageBar tone="info" className="mb-4">
            Belum ada catatan pengiriman atau tindak lanjut tersimpan.
          </MessageBar>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <article className="pm-card pm-card-interactive flex flex-col p-6 sm:p-7">
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f46e5]">
                  <Send size={18} strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold text-[#111827]">Pengiriman WhatsApp</h3>
                  <p className="text-[12px] text-[#64748b]">Seluruh percobaan pengiriman</p>
                </div>
              </div>
            </header>

            <div className="mt-6 flex flex-wrap items-baseline gap-2.5 pb-5 border-b border-[#eef0f6]">
              <span className="text-[36px] font-semibold tracking-[-0.035em] leading-none text-[#4f46e5] tabular-nums">
                {formatNumber(monitoringSummary.totalPelangganDihimbau)}
              </span>
              <span className="text-[13.5px] text-[#64748b]">pelanggan unik dihimbau</span>
            </div>

            <dl className="divide-y divide-[#eef0f6] my-1">
              <div className="flex items-center justify-between gap-3 py-3.5">
                <dt className="flex items-center gap-2.5 text-[13.5px] text-[#334155]">
                  <CheckCircle2 size={16} className="text-[#10b981]" aria-hidden="true" />
                  <span>Berhasil</span>
                </dt>
                <dd className="tabular-nums">
                  <strong className="text-[17px] font-semibold text-[#111827]">
                    {formatNumber(monitoringSummary.totalPengirimanBerhasil)}
                  </strong>
                  <span className="ml-1.5 text-[12px] text-[#64748b]">percobaan</span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 py-3.5">
                <dt className="flex items-center gap-2.5 text-[13.5px] text-[#334155]">
                  <XCircle size={16} className="text-[#f43f5e]" aria-hidden="true" />
                  <span>Gagal</span>
                </dt>
                <dd className="tabular-nums">
                  <strong className="text-[17px] font-semibold text-[#111827]">
                    {formatNumber(monitoringSummary.totalPengirimanGagal)}
                  </strong>
                  <span className="ml-1.5 text-[12px] text-[#64748b]">percobaan</span>
                </dd>
              </div>
            </dl>

            <div className="mt-auto pt-4 border-t border-[#eef0f6]">
              <Link
                to="/riwayat"
                className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#4f46e5] hover:text-[#3730a3] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f46e5]"
              >
                Lihat Riwayat <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </article>

          <article className="pm-card pm-card-interactive flex flex-col p-6 sm:p-7">
            <header className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fffbeb] text-[#d97706]">
                  <ClipboardCheck size={18} strokeWidth={1.85} aria-hidden="true" />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold text-[#111827]">Penanganan Pelanggan</h3>
                  <p className="text-[12px] text-[#64748b]">Status episode tindak lanjut</p>
                </div>
              </div>
            </header>

            <div className="mt-6 flex flex-wrap items-baseline gap-2.5 pb-5 border-b border-[#eef0f6]">
              <span className="text-[36px] font-semibold tracking-[-0.035em] leading-none text-[#d97706] tabular-nums">
                {formatNumber(monitoringSummary.totalDalamPemantauan)}
              </span>
              <span className="text-[13.5px] text-[#64748b]">episode dalam pemantauan</span>
            </div>

            <dl className="divide-y divide-[#eef0f6] my-1">
              <div className="flex items-center justify-between gap-3 py-3.5">
                <dt className="flex items-center gap-2.5 text-[13.5px] text-[#334155]">
                  <ShieldCheck size={16} className="text-[#10b981]" aria-hidden="true" />
                  <span>Selesai / Lunas</span>
                </dt>
                <dd className="tabular-nums">
                  <strong className="text-[17px] font-semibold text-[#111827]">
                    {formatNumber(monitoringSummary.totalSelesaiAtauLunas)}
                  </strong>
                  <span className="ml-1.5 text-[12px] text-[#64748b]">episode</span>
                </dd>
              </div>
            </dl>

            <p className="py-2 text-[12.5px] text-[#64748b] leading-relaxed">
              Angka ini memiliki satuan berbeda sehingga tidak digabung menjadi persentase.
            </p>

            <div className="mt-auto pt-4 border-t border-[#eef0f6]">
              <Link
                to="/tindak-lanjut"
                className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#4f46e5] hover:text-[#3730a3] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f46e5]"
              >
                Buka Tindak Lanjut <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* 3. Tindak Lanjut Terbaru */}
      <section aria-labelledby="recent-title" data-anim="reveal">
        <SectionHeading
          id="recent-title"
          title="Tindak Lanjut Terbaru"
          description="Nominal tunggakan sesuai data saat episode dibuat."
          actions={
            <Link className="pm-btn pm-btn-secondary pm-btn-sm" to="/tindak-lanjut">
              Lihat Semua <ArrowRight size={13} aria-hidden="true" />
            </Link>
          }
        />
        <div className="pm-card overflow-hidden">
          <RecentMonitoring items={recentMonitoring} totalMonitoring={monitoringSummary.totalMonitoring} />
        </div>
      </section>

      {/* 4. Grafik Tunggakan */}
      <section aria-labelledby="chart-title" data-anim="reveal" className="min-w-0">
        <SectionHeading
          id="chart-title"
          title="Analisis Tunggakan"
          description="Urutan pelanggan dengan total tunggakan tertinggi."
        />
        {tunggakan.length > 0 ? (
          <TunggakanChart data={tunggakan} />
        ) : (
          <div className="pm-card px-6 py-12 text-center text-[13.5px] text-[#64748b]">
            Belum ada data untuk ditampilkan dalam grafik.
          </div>
        )}
      </section>

      {/* 5. Daftar Pelanggan (Segmented Tabs) */}
      <section aria-labelledby="customer-lists-title" data-anim="reveal" className="min-w-0">
        <SectionHeading
          id="customer-lists-title"
          title="Daftar Pelanggan"
          actions={
            <div role="tablist" aria-label="Daftar pelanggan dashboard" className="pm-tabs max-w-full min-w-0">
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
                  className="pm-tab"
                >
                  {label}
                  <span className="rounded-full bg-[#eff1f7] px-2 py-0.5 font-mono text-[11px] font-medium text-[#475569] tabular-nums">
                    {index === 0 ? pelangganHariIni.length : tunggakan.length}
                  </span>
                </button>
              ))}
            </div>
          }
        />

        <div ref={tabPanelRef} className="pm-card overflow-hidden">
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
              emptyText="Belum ada pelanggan yang masuk hari ini"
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
