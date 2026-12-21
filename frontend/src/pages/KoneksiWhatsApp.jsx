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

const STATUS_VIEW = {
  initializing: {
    label: "Inisialisasi",
    classes: "bg-slate-50 border-slate-200 text-slate-700",
    icon: Loader2,
    spinning: true,
  },
  qr: {
    label: "Menunggu Scan QR",
    classes: "bg-amber-50 border-amber-200 text-amber-800",
    icon: QrCode,
  },
  authenticated: {
    label: "Menyiapkan Sesi",
    classes: "bg-blue-50 border-blue-200 text-blue-800",
    icon: Loader2,
    spinning: true,
  },
  ready: {
    label: "Terhubung dan Siap",
    classes: "bg-green-50 border-green-200 text-green-800",
    icon: CheckCircle2,
  },
  auth_failure: {
    label: "Autentikasi Gagal",
    classes: "bg-red-50 border-red-200 text-red-800",
    icon: XCircle,
  },
  disconnected: {
    label: "Terputus",
    classes: "bg-red-50 border-red-200 text-red-800",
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
  const view = waError ? STATUS_VIEW.disconnected : STATUS_VIEW[status] || {
    label: "Status tidak dikenal",
    classes: "bg-slate-50 border-slate-200 text-slate-700",
    icon: AlertCircle,
  };
  const StatusIcon = view.icon;
  const ready = status === "ready" && !waError;
  const showQr = status === "qr" && typeof waStatus?.qrSvg === "string" && waStatus.qrSvg.length > 0;
  const canReconnect = Boolean(waError) || status === "disconnected" || status === "auth_failure";
  const updatedAt = formatUpdatedAt(waStatus?.updatedAt);
  const message = waError || (status === "qr" && !showQr
    ? "QR belum tersedia. Muat ulang status untuk memeriksa sesi WhatsApp."
    : waStatus?.message || "Mengambil status koneksi WhatsApp...");

  return (
    <div className="page-content space-y-5">
      <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700">
              <Smartphone size={19} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h2 className="font-judul text-base font-bold text-slate-900">Status koneksi</h2>
              <p className="mt-1 text-sm text-slate-500">Status sesi WhatsApp Gateway untuk pengiriman himbauan.</p>
            </div>
          </div>
          <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${view.classes}`}>
            <StatusIcon size={14} className={view.spinning ? "animate-spin" : ""} aria-hidden="true" />
            {waError ? "Tidak dapat memuat status" : view.label}
          </span>
        </div>

        <div className={`mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${view.classes}`}>
          <p className="min-w-0 flex-1">{message}</p>
          {ready && (waStatus?.phoneNumber || waStatus?.pushname) && (
            <span className="max-w-full break-words rounded-lg border border-green-200 bg-white px-3 py-1.5 text-xs text-green-800">
              {waStatus.pushname ? `${waStatus.pushname} (${waStatus.phoneNumber || "-"})` : waStatus.phoneNumber}
            </span>
          )}
        </div>

        {updatedAt && (
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-slate-500">
            <Clock3 size={13} aria-hidden="true" /> Status diperbarui {updatedAt}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {canReconnect && (
            <button
              type="button"
              onClick={reconnect}
              disabled={reconnecting}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <RefreshCw size={15} className={reconnecting ? "animate-spin" : ""} aria-hidden="true" />
              {reconnecting ? "Menghubungkan ulang..." : "Hubungkan Ulang"}
            </button>
          )}
          {ready ? (
            <Link to="/kirim" className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50">
              Buka Pengiriman Himbauan <ArrowRight size={15} aria-hidden="true" />
            </Link>
          ) : (
            <button
              type="button"
              onClick={refreshStatus}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} aria-hidden="true" /> Muat Ulang Status
            </button>
          )}
        </div>
      </section>

      {showQr && (
        <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6">
          <div className="grid gap-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
            <div className="mx-auto rounded-xl border border-slate-200 bg-white p-3">
              <img
                src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(waStatus.qrSvg)}`}
                alt="QR Code untuk menghubungkan WhatsApp"
                className="block h-56 w-56 max-w-full select-none sm:h-64 sm:w-64"
              />
            </div>
            <div className="max-w-xl">
              <h2 className="font-judul text-base font-bold text-slate-900">Pindai QR dengan WhatsApp</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Di telepon, buka WhatsApp, pilih <strong>Perangkat Tertaut</strong>, lalu pilih <strong>Tautkan Perangkat</strong> dan pindai QR ini.
              </p>
              <p className="mt-3 text-xs leading-relaxed text-slate-500">
                QR hanya ditampilkan saat sesi memerlukan pemindaian. Biarkan halaman ini terbuka sampai status berubah menjadi terhubung.
              </p>
            </div>
          </div>
        </section>
      )}

      {ready && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-800">
          WhatsApp terhubung dan siap digunakan untuk pengiriman himbauan.
        </div>
      )}
    </div>
  );
}
