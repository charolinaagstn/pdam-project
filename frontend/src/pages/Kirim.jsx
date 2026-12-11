import { useEffect, useState, useRef, useCallback } from "react";
import {
  getPelanggan,
  kirimPesan,
  getProgress,
  stopPengiriman,
  getWhatsAppStatus,
  reconnectWhatsApp,
} from "../services/api";
import Header from "../components/Header";
import {
  Send,
  Users,
  CheckCircle2,
  XCircle,
  Clock,
  AlertTriangle,
  Loader2,
  MessageSquare,
  X,
  StopCircle,
  QrCode,
  RefreshCw,
  WifiOff,
  Smartphone,
} from "lucide-react";

// ── Komponen Konfirmasi Modal ──
function KonfirmasiModal({ total, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-[masuk-pudar_0.2s_ease]">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 overflow-hidden animate-[masuk-pudar_0.25s_ease]">
        {/* Header */}
        <div className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center">
              <AlertTriangle size={20} className="text-amber-500" />
            </div>
            <h3 className="font-judul text-[16px] font-bold text-slate-900">
              Konfirmasi Pengiriman
            </h3>
          </div>
          <p className="text-[13.5px] text-slate-500 leading-relaxed">
            Anda akan mengirim notifikasi WhatsApp kepada{" "}
            <span className="font-bold text-slate-800">{total} pelanggan</span>.
            Pesan akan dikirim secara bertahap dalam batch (50 pesan per batch,
            jeda 4–8 detik antar pesan, jeda 5 menit antar batch).
          </p>
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-[12px] text-amber-700">
            Pastikan WhatsApp sudah terkoneksi di server sebelum memulai
            pengiriman.
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 pb-6 pt-2">
          <button
            onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold text-white bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-700 hover:to-blue-600 shadow-md hover:shadow-lg transition-all active:scale-[0.98]"
          >
            <Send size={14} />
            Ya, Mulai Kirim
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Komponen Progress Pengiriman ──
function ProgressPanel({ data, onSelesai, onStop, stopping }) {
  if (!data || data.status === "idle") return null;

  const { total, terkirim, gagal, progress, batchSekarang, totalBatch, status } = data;

  const sedangKirim = status === "mengirim" || status === "menunggu_batch";

  const statusConfig = {
    mengirim: {
      label: "Sedang mengirim pesan...",
      color: "text-blue-600",
      bg: "bg-blue-50",
      border: "border-blue-200",
      bar: "bg-gradient-to-r from-blue-500 to-blue-400",
      icon: <Loader2 size={16} className="text-blue-500 animate-spin" />,
    },
    menunggu_batch: {
      label: "Jeda antar batch (5 menit)...",
      color: "text-amber-600",
      bg: "bg-amber-50",
      border: "border-amber-200",
      bar: "bg-gradient-to-r from-amber-500 to-amber-400",
      icon: <Clock size={16} className="text-amber-500" />,
    },
    selesai: {
      label: "Pengiriman selesai!",
      color: "text-green-600",
      bg: "bg-green-50",
      border: "border-green-200",
      bar: "bg-gradient-to-r from-green-500 to-green-400",
      icon: <CheckCircle2 size={16} className="text-green-500" />,
    },
    dihentikan: {
      label: "Pengiriman dihentikan. Progress tersimpan, bisa dilanjutkan nanti.",
      color: "text-orange-600",
      bg: "bg-orange-50",
      border: "border-orange-200",
      bar: "bg-gradient-to-r from-orange-500 to-orange-400",
      icon: <StopCircle size={16} className="text-orange-500" />,
    },
  };

  const cfg = statusConfig[status] || statusConfig.mengirim;

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mb-6 animate-[masuk-pudar_0.4s_ease]">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
            <MessageSquare size={16} className="text-blue-600" />
          </div>
          <h2 className="font-judul text-[14px] font-bold text-slate-900">
            Progress Pengiriman
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {/* Tombol Stop - tampil saat sedang mengirim */}
          {sedangKirim && (
            <button
              onClick={onStop}
              disabled={stopping}
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12px] font-semibold transition-all duration-200 ${
                stopping
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 active:scale-[0.97]"
              }`}
            >
              {stopping ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Menghentikan...
                </>
              ) : (
                <>
                  <StopCircle size={13} />
                  Stop Pengiriman
                </>
              )}
            </button>
          )}
          {(status === "selesai" || status === "dihentikan") && (
            <button
              onClick={onSelesai}
              className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
            >
              <X size={14} />
            </button>
          )}
        </div>
      </div>

      <div className="p-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          <div className="bg-slate-50 rounded-xl p-3 text-center">
            <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wide mb-1">
              Total
            </div>
            <div className="font-judul text-[18px] font-bold text-slate-800">
              {total}
            </div>
          </div>
          <div className="bg-green-50 rounded-xl p-3 text-center">
            <div className="text-[11px] text-green-500 font-semibold uppercase tracking-wide mb-1">
              Terkirim
            </div>
            <div className="font-judul text-[18px] font-bold text-green-600">
              {terkirim}
            </div>
          </div>
          <div className="bg-red-50 rounded-xl p-3 text-center">
            <div className="text-[11px] text-red-400 font-semibold uppercase tracking-wide mb-1">
              Gagal
            </div>
            <div className="font-judul text-[18px] font-bold text-red-500">
              {gagal}
            </div>
          </div>
          <div className="bg-blue-50 rounded-xl p-3 text-center">
            <div className="text-[11px] text-blue-400 font-semibold uppercase tracking-wide mb-1">
              Batch
            </div>
            <div className="font-judul text-[18px] font-bold text-blue-600">
              {batchSekarang}/{totalBatch}
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-3">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[12px] font-semibold text-slate-500">
              {progress}% selesai
            </span>
            <span className="text-[12px] text-slate-400">
              {terkirim + gagal} dari {total} diproses
            </span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
            <div
              className={`${cfg.bar} h-3 rounded-full transition-all duration-700 ease-out`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Status Badge */}
        <div
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold ${cfg.bg} ${cfg.color} border ${cfg.border}`}
        >
          {cfg.icon}
          {cfg.label}
        </div>
      </div>
    </div>
  );
}

// ── Panel Status Koneksi & QR WhatsApp ──
function WhatsAppConnectionCard({ waStatus, waError, reconnecting, onReconnect }) {
  const status = waStatus?.status || "initializing";
  const message =
    waError ||
    waStatus?.message ||
    "Menginisialisasi sesi WhatsApp...";
  const showQr = status === "qr" && Boolean(waStatus?.qrSvg);

  const badgeMap = {
    initializing: {
      label: "Inisialisasi",
      badgeClass: "bg-slate-100 text-slate-600 border-slate-200",
      boxClass: "bg-slate-50 border-slate-200 text-slate-600",
      icon: <Loader2 size={16} className="text-blue-500 animate-spin flex-shrink-0" />,
    },
    qr: {
      label: "Menunggu Scan QR",
      badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
      boxClass: "bg-amber-50/70 border-amber-200 text-amber-800",
      icon: <QrCode size={16} className="text-amber-600 flex-shrink-0" />,
    },
    authenticated: {
      label: "Menyiapkan Sesi",
      badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
      boxClass: "bg-blue-50 border-blue-200 text-blue-700",
      icon: <Loader2 size={16} className="text-blue-600 animate-spin flex-shrink-0" />,
    },
    ready: {
      label: "Terhubung & Siap",
      badgeClass: "bg-green-50 text-green-700 border-green-200",
      boxClass: "bg-green-50 border-green-200 text-green-700",
      icon: <CheckCircle2 size={16} className="text-green-600 flex-shrink-0" />,
    },
    auth_failure: {
      label: "Autentikasi Gagal",
      badgeClass: "bg-red-50 text-red-700 border-red-200",
      boxClass: "bg-red-50 border-red-200 text-red-700",
      icon: <XCircle size={16} className="text-red-500 flex-shrink-0" />,
    },
    disconnected: {
      label: "Terputus",
      badgeClass: "bg-red-50 text-red-700 border-red-200",
      boxClass: "bg-red-50 border-red-200 text-red-700",
      icon: <WifiOff size={16} className="text-red-500 flex-shrink-0" />,
    },
  };

  const cfg = waError
    ? badgeMap.disconnected
    : badgeMap[status] || badgeMap.initializing;

  const canReconnect =
    Boolean(waError) || status === "disconnected" || status === "auth_failure";

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mb-6 opacity-0 animate-[masuk-pudar_0.4s_ease_0.15s_forwards]">
      <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
            <Smartphone size={17} className="text-blue-600" />
          </div>
          <div>
            <h2 className="font-judul text-[14px] font-bold text-slate-900">
              Status Koneksi WhatsApp Gateway
            </h2>
            <p className="text-[11.5px] text-slate-400 mt-0.5">
              Autentikasi perangkat WhatsApp untuk pengiriman notifikasi
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11.5px] font-semibold border ${cfg.badgeClass}`}
        >
          {cfg.label}
        </span>
      </div>

      <div className="p-6">
        <div
          className={`flex items-center justify-between gap-3 flex-wrap px-4 py-3 rounded-xl border text-[13px] font-medium ${cfg.boxClass}`}
        >
          <div className="flex items-center gap-2.5">
            {cfg.icon}
            <span>{message}</span>
          </div>

          {status === "ready" && (waStatus?.phoneNumber || waStatus?.pushname) && (
            <span className="text-[12px] font-mono bg-white/80 px-2.5 py-1 rounded-lg border border-green-200 text-green-700">
              {waStatus.pushname ? `${waStatus.pushname} (${waStatus.phoneNumber || "-"})` : waStatus.phoneNumber}
            </span>
          )}

          {canReconnect && (
            <button
              type="button"
              onClick={onReconnect}
              disabled={reconnecting}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
              <RefreshCw size={13} className={reconnecting ? "animate-spin" : ""} />
              {reconnecting ? "Menghubungkan ulang..." : "Hubungkan Ulang"}
            </button>
          )}
        </div>

        {showQr && (
          <div className="mt-5 flex flex-col items-center justify-center text-center">
            <div className="max-w-full overflow-x-auto py-1">
              <div className="bg-white p-2.5 rounded-2xl border border-slate-200 shadow-sm inline-flex items-center justify-center">
                <img
                  src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(waStatus.qrSvg)}`}
                  alt="QR Code WhatsApp"
                  className="w-[176px] min-w-[176px] h-[176px] sm:w-[190px] sm:min-w-[190px] sm:h-[190px] max-w-none block mx-auto select-none"
                />
              </div>
            </div>
            <p className="text-[12px] text-slate-500 mt-3 max-w-md">
              Buka <span className="font-semibold text-slate-700">WhatsApp</span> di HP Anda →{" "}
              <span className="font-semibold text-slate-700">Perangkat Tertaut</span> →{" "}
              <span className="font-semibold text-slate-700">Tautkan Perangkat</span>, lalu pindai QR di atas.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Halaman Utama Kirim ──
function Kirim() {
  const [pelanggan, setPelanggan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [showKonfirmasi, setShowKonfirmasi] = useState(false);
  const [progressData, setProgressData] = useState(null);
  const [error, setError] = useState(null);
  const [waStatus, setWaStatus] = useState(null);
  const [waError, setWaError] = useState(null);
  const [reconnecting, setReconnecting] = useState(false);
  const intervalRef = useRef(null);

  // Fetch data pelanggan
  const fetchPelanggan = useCallback(async () => {
    try {
      const result = await getPelanggan();
      setPelanggan(result);
    } catch (err) {
      console.error("Gagal mengambil data:", err);
      setPelanggan([]);
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch progress pengiriman
  const fetchProgress = useCallback(async () => {
    try {
      const result = await getProgress();
      setProgressData(result);

      if (result.status === "mengirim" || result.status === "menunggu_batch") {
        setSending(true);
      }

      if (result.status === "selesai" || result.status === "idle" || result.status === "dihentikan") {
        setSending(false);
        setStopping(false);
        if (result.status === "selesai" || result.status === "dihentikan") {
          fetchPelanggan();
        }
      }
    } catch {
      // ignore
    }
  }, [fetchPelanggan]);

  // Start polling
  const startPolling = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    fetchProgress();
    intervalRef.current = setInterval(fetchProgress, 3000);
  }, [fetchProgress]);

  // Stop polling
  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const fetchWhatsAppStatus = useCallback(async () => {
    try {
      const result = await getWhatsAppStatus();
      setWaStatus(result);
      setWaError(null);
    } catch (err) {
      setWaError(err.message || "Gagal mengambil status koneksi WhatsApp.");
    }
  }, []);

  useEffect(() => {
    fetchPelanggan();
    fetchProgress();
    fetchWhatsAppStatus();
  }, [fetchPelanggan, fetchProgress, fetchWhatsAppStatus]);

  useEffect(() => {
    const pollMs = waStatus?.status === "ready" ? 5000 : 2500;
    const waTimer = setInterval(fetchWhatsAppStatus, pollMs);
    return () => clearInterval(waTimer);
  }, [waStatus?.status, fetchWhatsAppStatus]);

  useEffect(() => {
    if (sending) {
      startPolling();
    } else {
      stopPolling();
    }
    return () => stopPolling();
  }, [sending, startPolling, stopPolling]);

  const handleReconnectWhatsApp = async () => {
    setReconnecting(true);
    setWaError(null);
    try {
      const result = await reconnectWhatsApp();
      setWaStatus(result);
    } catch (err) {
      setWaError(err.message || "Gagal menghubungkan ulang WhatsApp.");
    } finally {
      setReconnecting(false);
    }
  };

  // Hitung statistik
  const totalPelanggan = pelanggan?.length || 0;
  const belumDikirim =
    pelanggan?.filter(
      (p) =>
        p.bulan > 0 &&
        p.hp &&
        p.hp !== "" &&
        p.status_pengiriman !== "berhasil"
    ).length || 0;
  const sudahDikirim =
    pelanggan?.filter((p) => p.status_pengiriman === "berhasil").length || 0;
  const gagalKirim =
    pelanggan?.filter((p) => p.status_pengiriman === "gagal").length || 0;

  // Handle kirim
  const handleKirim = () => {
    setError(null);
    setShowKonfirmasi(true);
  };

  const handleKonfirmasiKirim = async () => {
    setShowKonfirmasi(false);
    setSending(true);
    setError(null);

    try {
      await kirimPesan();
      startPolling();
    } catch (err) {
      setSending(false);
      setError(err.message);
    }
  };

  const handleStop = async () => {
    setStopping(true);
    try {
      await stopPengiriman();
    } catch (err) {
      console.error("Gagal menghentikan pengiriman:", err);
      setStopping(false);
    }
  };

  const handleSelesai = () => {
    setProgressData(null);
    fetchPelanggan();
  };

  const isSedangKirim =
    progressData?.status === "mengirim" ||
    progressData?.status === "menunggu_batch";
  const isWaReady = waStatus?.status === "ready" && !waError;

  // ── Loading ──
  if (loading) {
    return (
      <>
        <Header />
        <div className="min-h-[calc(100vh-80px)] flex flex-col items-center justify-center gap-4">
          <div className="w-10 h-10 rounded-full border-[3px] border-slate-200 border-t-blue-500 animate-spin" />
          <p className="text-sm text-slate-400">Memuat data...</p>
        </div>
      </>
    );
  }

  return (
    <>
      <Header />

      <div className="px-4 sm:px-8 py-5 sm:py-7 pb-16 min-h-[calc(100vh-65px)]">
        {/* ── Judul Halaman ── */}
        <div className="mb-6 opacity-0 animate-[masuk-pudar_0.4s_ease_forwards]">
          <h1 className="font-judul text-[20px] font-bold text-slate-900">
            Kirim Notifikasi WhatsApp
          </h1>
          <p className="text-[13px] text-slate-400 mt-1">
            Kirim himbauan tagihan tunggakan air kepada pelanggan melalui
            WhatsApp
          </p>
        </div>

        {/* ── Summary Cards ── */}
        <div className="grid grid-cols-4 gap-4 mb-6 max-[1100px]:grid-cols-2 max-[640px]:grid-cols-1 opacity-0 animate-[masuk-pudar_0.4s_ease_0.1s_forwards]">
          {/* Total Pelanggan */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center">
                <Users size={18} className="text-blue-600" />
              </div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                Total Pelanggan
              </span>
            </div>
            <div className="font-judul text-[22px] font-bold text-blue-600">
              {totalPelanggan}
            </div>
          </div>

          {/* Belum Dikirim */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 bg-amber-50 rounded-xl flex items-center justify-center">
                <Clock size={18} className="text-amber-500" />
              </div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                Belum Dikirim
              </span>
            </div>
            <div className="font-judul text-[22px] font-bold text-amber-500">
              {belumDikirim}
            </div>
          </div>

          {/* Sudah Dikirim */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 bg-green-50 rounded-xl flex items-center justify-center">
                <CheckCircle2 size={18} className="text-green-500" />
              </div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                Sudah Terkirim
              </span>
            </div>
            <div className="font-judul text-[22px] font-bold text-green-600">
              {sudahDikirim}
            </div>
          </div>

          {/* Gagal */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-9 h-9 bg-red-50 rounded-xl flex items-center justify-center">
                <XCircle size={18} className="text-red-500" />
              </div>
              <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
                Gagal Kirim
              </span>
            </div>
            <div className="font-judul text-[22px] font-bold text-red-500">
              {gagalKirim}
            </div>
          </div>
        </div>

        {/* ── Status Koneksi & QR WhatsApp ── */}
        <WhatsAppConnectionCard
          waStatus={waStatus}
          waError={waError}
          reconnecting={reconnecting}
          onReconnect={handleReconnectWhatsApp}
        />

        {/* ── Progress Panel ── */}
        <ProgressPanel data={progressData} onSelesai={handleSelesai} onStop={handleStop} stopping={stopping} />

        {/* ── Tombol Kirim ── */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm mb-6 opacity-0 animate-[masuk-pudar_0.4s_ease_0.2s_forwards]">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-400 rounded-xl flex items-center justify-center shadow-md">
                <Send size={18} className="text-white" />
              </div>
              <div>
                <h2 className="font-judul text-[15px] font-bold text-slate-900">
                  Mulai Pengiriman
                </h2>
                <p className="text-[12px] text-slate-400 mt-0.5">
                  Kirim notifikasi ke semua pelanggan yang memiliki tunggakan dan
                  belum menerima pesan
                </p>
              </div>
            </div>

            {/* Info Box */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-4">
              <div className="grid grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wide mb-1">
                    Target Kirim
                  </div>
                  <div className="font-judul text-[16px] font-bold text-slate-800">
                    {belumDikirim} pelanggan
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wide mb-1">
                    Estimasi Batch
                  </div>
                  <div className="font-judul text-[16px] font-bold text-slate-800">
                    {Math.ceil(belumDikirim / 50)} batch
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400 font-semibold uppercase tracking-wide mb-1">
                    Estimasi Waktu
                  </div>
                  <div className="font-judul text-[16px] font-bold text-slate-800">
                    {(() => {
                      const totalBatch = Math.ceil(belumDikirim / 50);
                      const menitKirim = Math.ceil(belumDikirim * 6 / 60);
                      const menitJeda = totalBatch > 1 ? (totalBatch - 1) * 5 : 0;
                      return `~${menitKirim + menitJeda} menit`;
                    })()}
                  </div>
                </div>
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="flex items-center gap-2.5 mb-4 p-3.5 rounded-xl text-sm bg-red-50 border border-red-200 text-red-700">
                <XCircle size={16} className="text-red-500 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Tombol Kirim */}
            <button
              onClick={handleKirim}
              disabled={isSedangKirim || sending || belumDikirim === 0 || !isWaReady}
              className={`w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl text-[14px] font-bold transition-all duration-200 ${
                isSedangKirim || sending
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : !isWaReady
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200"
                  : belumDikirim === 0
                  ? "bg-green-50 text-green-600 cursor-default border border-green-200"
                  : "bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-blue-600 active:scale-[0.99]"
              }`}
            >
              {isSedangKirim || sending ? (
                <>
                  <Loader2 size={18} className="animate-spin" />
                  Pengiriman Sedang Berlangsung...
                </>
              ) : !isWaReady ? (
                <>
                  <QrCode size={18} />
                  Hubungkan WhatsApp Terlebih Dahulu
                </>
              ) : belumDikirim === 0 ? (
                <>
                  <CheckCircle2 size={18} />
                  Semua Pesan Sudah Terkirim
                </>
              ) : (
                <>
                  <Send size={18} />
                  Mulai Kirim {belumDikirim} Pesan WhatsApp
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Modal Konfirmasi ── */}
      {showKonfirmasi && (
        <KonfirmasiModal
          total={belumDikirim}
          onConfirm={handleKonfirmasiKirim}
          onCancel={() => setShowKonfirmasi(false)}
        />
      )}
    </>
  );
}

export default Kirim;
