import { useRef } from "react";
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
import { usePageMotion } from "../utils/motion";

const STATUS_VIEW = {
  initializing: {
    label: "Menghubungkan",
    classes: "bg-[#f1f5f9] border-[#e2e8f0] text-[#475569]",
    tone: "info",
    icon: Loader2,
    spinning: true,
  },
  qr: {
    label: "Perlu Scan QR",
    classes: "bg-[#fffbeb] border-[#fde68a] text-[#92400e]",
    tone: "warning",
    icon: QrCode,
  },
  authenticated: {
    label: "Menyiapkan Sesi",
    classes: "bg-[#eef2ff] border-[#c7d2fe] text-[#3730a3]",
    tone: "info",
    icon: Loader2,
    spinning: true,
  },
  ready: {
    label: "Terhubung",
    classes: "bg-[#ecfdf5] border-[#a7f3d0] text-[#047857]",
    tone: "success",
    icon: CheckCircle2,
  },
  auth_failure: {
    label: "Autentikasi Gagal",
    classes: "bg-[#fff1f2] border-[#fecdd3] text-[#be123c]",
    tone: "danger",
    icon: XCircle,
  },
  disconnected: {
    label: "Terputus",
    classes: "bg-[#fff1f2] border-[#fecdd3] text-[#be123c]",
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
  const pageRef = useRef(null);
  const { status: waStatus, error: waError, reconnecting, refreshStatus, reconnect } = useWhatsAppStatus();

  usePageMotion(pageRef, { key: "koneksi-wa" });

  const status = waStatus?.status || "initializing";
  const view = waError
    ? STATUS_VIEW.disconnected
    : STATUS_VIEW[status] || {
        label: "Status tidak dikenal",
        classes: "bg-[#f1f5f9] border-[#e2e8f0] text-[#475569]",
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
      ? "Kode QR belum tersedia. Klik Muat Ulang untuk memeriksa lagi."
      : waStatus?.message || "Mengambil status koneksi WhatsApp...");

  return (
    <div ref={pageRef} className="page-content">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Status Perangkat */}
        <section data-anim="card" className="pm-card flex flex-col overflow-hidden lg:col-span-7" aria-labelledby="wa-status-title">
          <div className="pm-card-header">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f46e5]">
                <Smartphone size={17} strokeWidth={1.85} aria-hidden="true" />
              </span>
              <h2 id="wa-status-title" className="text-[15px] font-semibold text-[#111827]">
                Status Perangkat
              </h2>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium ${view.classes}`}>
              <StatusIcon size={13} className={view.spinning ? "animate-spin" : ""} aria-hidden="true" />
              {waError ? "Gagal memuat" : view.label}
            </span>
          </div>

          <div className="flex flex-1 flex-col p-6 space-y-5">
            <MessageBar tone={view.tone}>{message}</MessageBar>

            <dl className="divide-y divide-[#eef0f6] rounded-2xl border border-[#eef0f6] bg-[#f9fafc]">
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <dt className="text-[13px] text-[#64748b]">Status</dt>
                <dd className="text-[13.5px] font-semibold text-[#111827]">
                  {waError ? "Gangguan koneksi" : view.label}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <dt className="text-[13px] text-[#64748b]">Nama Akun</dt>
                <dd className="text-[13.5px] font-semibold text-[#111827]">
                  {ready && waStatus?.pushname ? waStatus.pushname : "—"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <dt className="text-[13px] text-[#64748b]">Nomor WhatsApp</dt>
                <dd className="font-mono text-[13px] font-medium text-[#111827] tabular-nums">
                  {ready && waStatus?.phoneNumber ? waStatus.phoneNumber : "—"}
                </dd>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5">
                <dt className="inline-flex items-center gap-1.5 text-[13px] text-[#64748b]">
                  <Clock3 size={14} aria-hidden="true" />
                  Diperbarui
                </dt>
                <dd className="text-[13px] text-[#475569] tabular-nums">
                  {updatedAt || "—"}
                </dd>
              </div>
            </dl>

            <div className="mt-auto flex flex-wrap items-center gap-3 pt-2">
              {canReconnect && (
                <button
                  type="button"
                  onClick={reconnect}
                  disabled={reconnecting}
                  className="pm-btn pm-btn-primary"
                >
                  <RefreshCw size={14} className={reconnecting ? "animate-spin" : ""} aria-hidden="true" />
                  {reconnecting ? "Menghubungkan..." : "Hubungkan Ulang"}
                </button>
              )}
              {ready && (
                <Link to="/kirim" className="pm-btn pm-btn-primary">
                  Kirim Pengingat <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
              <button type="button" onClick={refreshStatus} className="pm-btn pm-btn-secondary">
                <RefreshCw size={14} aria-hidden="true" /> Muat Ulang
              </button>
            </div>
          </div>
        </section>

        {/* Right: Area QR */}
        <section data-anim="card" className="pm-card flex flex-col overflow-hidden lg:col-span-5" aria-labelledby="wa-pairing-title">
          <div className="pm-card-header">
            <div className="flex items-center gap-2.5">
              <QrCode size={16} className="text-[#4f46e5]" aria-hidden="true" />
              <h2 id="wa-pairing-title" className="text-[15px] font-semibold text-[#111827]">
                {showQr ? "Pindai Kode QR" : "Panduan"}
              </h2>
            </div>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center p-7 text-center">
            {showQr ? (
              <>
                <div className="rounded-2xl border border-[#e6e9f2] bg-white p-5 shadow-[var(--pm-shadow-card)]">
                  <img
                    src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(waStatus.qrSvg)}`}
                    alt="QR Code untuk menghubungkan WhatsApp"
                    className="block h-56 w-56 max-w-full select-none sm:h-64 sm:w-64"
                  />
                </div>
                <p className="mt-5 max-w-sm text-[13.5px] leading-relaxed text-[#334155]">
                  Buka WhatsApp di ponsel, pilih <strong>Perangkat Tertaut</strong>, lalu ketuk{" "}
                  <strong>Tautkan Perangkat</strong> dan pindai kode di atas.
                </p>
                <p className="mt-2 max-w-sm text-[12.5px] text-[#64748b]">
                  Biarkan halaman ini terbuka sampai status berubah menjadi Terhubung.
                </p>
              </>
            ) : ready ? (
              <div className="max-w-xs space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#ecfdf5] border border-[#a7f3d0] text-[#059669]">
                  <CheckCircle2 size={26} aria-hidden="true" />
                </div>
                <h3 className="text-[15px] font-semibold text-[#111827]">Perangkat Aktif</h3>
                <p className="text-[13px] leading-relaxed text-[#64748b]">
                  WhatsApp sudah terhubung. Tidak perlu memindai kode QR ulang.
                </p>
              </div>
            ) : (
              <div className="max-w-xs space-y-3">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#f1f5f9] border border-[#e2e8f0] text-[#64748b]">
                  <StatusIcon size={24} className={view.spinning ? "animate-spin" : ""} aria-hidden="true" />
                </div>
                <h3 className="text-[15px] font-semibold text-[#111827]">
                  {status === "qr" ? "Menunggu Kode QR" : view.label}
                </h3>
                <p className="text-[13px] leading-relaxed text-[#64748b]">
                  Kode QR akan tampil otomatis saat perangkat memerlukan penautan ulang.
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
