import { Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Loader2,
  QrCode,
  RefreshCw,
  Smartphone,
  WifiOff,
  XCircle,
} from "lucide-react";
import { useWhatsAppStatus } from "../hooks/useWhatsAppStatus";
import MessageBar from "../components/ui/MessageBar";

const STATUS_VIEW = {
  initializing: {
    label: "Inisialisasi",
    classes: "bg-[#f3f4f6] border-[#d1d5db] text-[#3f4856]",
    tone: "info",
    icon: Loader2,
    spinning: true,
  },
  qr: {
    label: "Menunggu Scan QR",
    classes: "bg-[#fff6e5] border-[#f5ce87] text-[#8a4b00]",
    tone: "warning",
    icon: QrCode,
  },
  authenticated: {
    label: "Menyiapkan Sesi",
    classes: "bg-[#ecf3fa] border-[#b8d2ec] text-[#0f5499]",
    tone: "info",
    icon: Loader2,
    spinning: true,
  },
  ready: {
    label: "Terhubung dan Siap",
    classes: "bg-[#edf7ef] border-[#a7dfb2] text-[#0e6027]",
    tone: "success",
    icon: CheckCircle2,
  },
  auth_failure: {
    label: "Autentikasi Gagal",
    classes: "bg-[#fdf1f1] border-[#f2b6b8] text-[#a4161a]",
    tone: "danger",
    icon: XCircle,
  },
  disconnected: {
    label: "Terputus",
    classes: "bg-[#fdf1f1] border-[#f2b6b8] text-[#a4161a]",
    tone: "danger",
    icon: WifiOff,
  },
};

function formatUpdatedAt(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

export default function KoneksiWhatsApp() {
  const { status: waStatus, error: waError, reconnecting, refreshStatus, reconnect } = useWhatsAppStatus();
  const status = waStatus?.status || "initializing";
  const view = waError
    ? STATUS_VIEW.disconnected
    : STATUS_VIEW[status] || {
        label: "Status tidak dikenal",
        classes: "bg-[#f3f4f6] border-[#d1d5db] text-[#3f4856]",
        tone: "info",
        icon: AlertCircle,
      };
  const StatusIcon = view.icon;
  const ready = status === "ready" && !waError;
  const showQr = status === "qr" && typeof waStatus?.qrSvg === "string" && waStatus.qrSvg.length > 0;
  const canReconnect = Boolean(waError) || status === "disconnected" || status === "auth_failure";
  const updatedAt = formatUpdatedAt(waStatus?.updatedAt);
  const message =
    waError ||
    (status === "qr" && !showQr
      ? "QR belum tersedia. Muat ulang status untuk memeriksa sesi WhatsApp."
      : waStatus?.message || "Mengambil status koneksi WhatsApp...");

  return (
    <div className="page-content space-y-5">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Gateway Diagnostics & Controls */}
        <section className="f2-panel flex flex-col overflow-hidden lg:col-span-7" aria-labelledby="wa-status-title">
          <div className="f2-panel-header">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-[#b8d2ec] bg-[#ebf3fa] text-[#0f5499]">
                <Smartphone size={14} aria-hidden="true" />
              </span>
              <div>
                <h2 id="wa-status-title" className="text-[14px] font-bold text-[#1b2028]">
                  Status Gateway WhatsApp
                </h2>
              </div>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11.5px] font-semibold ${view.classes}`}>
              <StatusIcon size={13} className={view.spinning ? "animate-spin" : ""} aria-hidden="true" />
              {waError ? "Tidak dapat memuat status" : view.label}
            </span>
          </div>

          <div className="flex flex-1 flex-col p-5 space-y-4">
            <MessageBar tone={view.tone}>{message}</MessageBar>

            <dl className="divide-y divide-[#e9ecf0] rounded-[6px] border border-[#dde1e7] bg-[#f7f8fa]">
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <dt className="text-[12.5px] font-medium text-[#525c6a]">Keadaan Sesi</dt>
                <dd className="text-[13px] font-semibold text-[#1b2028]">
                  {waError ? "Gangguan koneksi" : view.label}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <dt className="text-[12.5px] font-medium text-[#525c6a]">Nama Perangkat</dt>
                <dd className="text-[13px] font-semibold text-[#1b2028]">
                  {ready && waStatus?.pushname ? waStatus.pushname : "—"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <dt className="text-[12.5px] font-medium text-[#525c6a]">Nomor Tertaut</dt>
                <dd className="font-mono text-[13px] font-semibold text-[#1b2028] tabular-nums">
                  {ready && waStatus?.phoneNumber ? waStatus.phoneNumber : "—"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <dt className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#525c6a]">
                  <Clock3 size={13} aria-hidden="true" />
                  Pembaruan Terakhir
                </dt>
                <dd className="text-[12.5px] text-[#374151] tabular-nums">
                  {updatedAt || "—"}
                </dd>
              </div>
            </dl>

            <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-2">
              {canReconnect && (
                <button
                  type="button"
                  onClick={reconnect}
                  disabled={reconnecting}
                  className="f2-btn f2-btn-primary"
                >
                  <RefreshCw size={14} className={reconnecting ? "animate-spin" : ""} aria-hidden="true" />
                  {reconnecting ? "Menghubungkan ulang..." : "Hubungkan Ulang"}
                </button>
              )}
              {ready ? (
                <Link to="/kirim" className="f2-btn f2-btn-primary">
                  Buka Pengiriman Himbauan <ArrowRight size={14} aria-hidden="true" />
                </Link>
              ) : (
                <button type="button" onClick={refreshStatus} className="f2-btn f2-btn-secondary">
                  <RefreshCw size={14} aria-hidden="true" /> Muat Ulang Status
                </button>
              )}
              {ready && (
                <button type="button" onClick={refreshStatus} className="f2-btn f2-btn-secondary">
                  <RefreshCw size={14} aria-hidden="true" /> Muat Ulang Status
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: QR Pairing Viewport / State Guidance */}
        <section className="f2-panel flex flex-col overflow-hidden lg:col-span-5" aria-labelledby="wa-pairing-title">
          <div className="f2-panel-header">
            <div className="flex items-center gap-2">
              <QrCode size={15} className="text-[#0f5499]" aria-hidden="true" />
              <h2 id="wa-pairing-title" className="text-[14px] font-bold text-[#1b2028]">
                {showQr ? "Pindai QR Perangkat" : "Panduan Sesi"}
              </h2>
            </div>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            {showQr ? (
              <>
                <div className="rounded-[6px] border border-[#c7cdd6] bg-white p-4 shadow-[var(--f2-shadow-2)]">
                  <img
                    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(waStatus.qrSvg)}`}
                    alt="QR Code untuk menghubungkan WhatsApp"
                    className="block h-56 w-56 max-w-full select-none sm:h-64 sm:w-64"
                  />
                </div>
                <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-[#374151]">
                  Di telepon, buka WhatsApp, pilih <strong>Perangkat Tertaut</strong>, lalu pilih{" "}
                  <strong>Tautkan Perangkat</strong> dan pindai QR di atas.
                </p>
                <p className="mt-2 max-w-sm text-[12px] text-[#525c6a]">
                  Biarkan halaman ini terbuka sampai status berubah menjadi terhubung.
                </p>
              </>
            ) : ready ? (
              <div className="max-w-xs space-y-2.5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] border border-[#a7dfb2] bg-[#edf7ef] text-[#0e6027]">
                  <CheckCircle2 size={24} aria-hidden="true" />
                </div>
                <h3 className="text-[14.5px] font-bold text-[#1b2028]">Perangkat Tertaut Aktif</h3>
                <p className="text-[12.5px] leading-relaxed text-[#525c6a]">
                  Tidak diperlukan pemindaian QR ulang. WhatsApp siap digunakan untuk pengiriman himbauan.
                </p>
              </div>
            ) : (
              <div className="max-w-xs space-y-2.5">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[6px] border border-[#dde1e7] bg-[#f7f8fa] text-[#525c6a]">
                  <StatusIcon size={22} className={view.spinning ? "animate-spin" : ""} aria-hidden="true" />
                </div>
                <h3 className="text-[14px] font-bold text-[#1b2028]">
                  {status === "qr" ? "Menunggu QR dari Gateway" : view.label}
                </h3>
                <p className="text-[12.5px] leading-relaxed text-[#525c6a]">
                  QR Code hanya tampil saat sesi membutuhkan pemindaian ulang dari perangkat WhatsApp.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
