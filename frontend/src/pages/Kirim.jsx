import { createElement, useEffect, useState, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  getPelanggan,
  kirimPesan,
  getProgress,
  stopPengiriman,
} from "../services/api";
import { useWhatsAppStatus } from "../hooks/useWhatsAppStatus";
import ModalDialog from "../components/ui/ModalDialog";
import MessageBar from "../components/ui/MessageBar";
import SummaryCard from "../components/SummaryCard";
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
  Smartphone,
  ShieldCheck,
} from "lucide-react";

function KonfirmasiModal({ total, onConfirm, onCancel }) {
  return (
    <ModalDialog
      titleId="confirm-send-title"
      title="Konfirmasi Pengiriman Himbauan"
      icon={
        <div className="w-8 h-8 bg-[#fff6e5] border border-[#f5ce87] rounded-[4px] flex items-center justify-center shrink-0">
          <AlertTriangle size={16} className="text-[#8a4b00]" aria-hidden="true" />
        </div>
      }
      onClose={onCancel}
      maxWidthClass="max-w-md"
    >
      <div className="px-5 py-5 sm:px-6 space-y-4">
        <p className="text-[13px] text-[#374151] leading-relaxed">
          Anda akan mengirim notifikasi WhatsApp kepada{" "}
          <strong className="text-[#1b2028] tabular-nums">{total.toLocaleString("id-ID")} pelanggan</strong>.
          Pesan dikirim bertahap dalam batch (50 pesan per batch, jeda 4–8 detik antar pesan, jeda 5 menit antar batch).
        </p>
        <MessageBar tone="warning" className="text-[12.5px]">
          Pastikan sesi WhatsApp Gateway tetap aktif selama proses pengiriman berlangsung.
        </MessageBar>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[#dde1e7] bg-[#f7f8fa] px-5 py-3.5 sm:px-6">
        <button type="button" onClick={onCancel} className="f2-btn f2-btn-secondary">
          Batal
        </button>
        <button type="button" onClick={onConfirm} className="f2-btn f2-btn-primary">
          <Send size={14} aria-hidden="true" />
          Ya, Mulai Kirim
        </button>
      </div>
    </ModalDialog>
  );
}

function ProgressPanel({ data, onSelesai, onStop, stopping }) {
  if (!data || data.status === "idle") return null;

  const { total, terkirim, gagal, progress, batchSekarang, totalBatch, status } = data;
  const sedangKirim = status === "mengirim" || status === "menunggu_batch";

  const statusConfig = {
    mengirim: {
      label: "Sedang mengirim pesan...",
      tone: "info",
      bar: "bg-[#0f5499]",
    },
    menunggu_batch: {
      label: "Jeda antar batch (5 menit)...",
      tone: "warning",
      bar: "bg-[#c87000]",
    },
    selesai: {
      label: "Pengiriman selesai!",
      tone: "success",
      bar: "bg-[#107c10]",
    },
    dihentikan: {
      label: "Pengiriman dihentikan. Progress tersimpan, bisa dilanjutkan nanti.",
      tone: "warning",
      bar: "bg-[#c2410c]",
    },
  };

  const cfg = statusConfig[status] || statusConfig.mengirim;

  return (
    <section className="f2-panel overflow-hidden mb-5" aria-label="Progress pengiriman">
      <div className="f2-panel-header">
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#b8d2ec] bg-[#ebf3fa] text-[#0f5499]">
            <MessageSquare size={14} aria-hidden="true" />
          </span>
          <h2 className="text-[14px] font-bold text-[#1b2028]">Progress Pengiriman</h2>
        </div>
        <div className="flex items-center gap-2">
          {sedangKirim && (
            <button
              type="button"
              onClick={onStop}
              disabled={stopping}
              className={`f2-btn f2-btn-sm ${stopping ? "f2-btn-secondary" : "f2-btn-danger-outline"}`}
            >
              {stopping ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  Menghentikan...
                </>
              ) : (
                <>
                  <StopCircle size={13} aria-hidden="true" />
                  Stop Pengiriman
                </>
              )}
            </button>
          )}
          {(status === "selesai" || status === "dihentikan") && (
            <button
              type="button"
              onClick={onSelesai}
              aria-label="Tutup panel progress"
              className="f2-btn f2-btn-subtle f2-btn-sm px-2"
            >
              <X size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="p-4 sm:p-5 space-y-4">
        <div className="f2-metric-strip grid-cols-2 sm:grid-cols-4">
          <div className="f2-metric-cell border-b border-r border-[#e9ecf0] sm:border-b-0">
            <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#525c6a]">Total</div>
            <div className="mt-1 text-[20px] font-bold text-[#1b2028] tabular-nums">{total}</div>
          </div>
          <div className="f2-metric-cell border-b border-[#e9ecf0] sm:border-b-0 sm:border-r">
            <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#0e6027]">Terkirim</div>
            <div className="mt-1 text-[20px] font-bold text-[#0e6027] tabular-nums">{terkirim}</div>
          </div>
          <div className="f2-metric-cell border-r border-[#e9ecf0]">
            <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#a4161a]">Gagal</div>
            <div className="mt-1 text-[20px] font-bold text-[#a4161a] tabular-nums">{gagal}</div>
          </div>
          <div className="f2-metric-cell">
            <div className="text-[11px] font-bold uppercase tracking-[0.04em] text-[#0f5499]">Batch</div>
            <div className="mt-1 text-[20px] font-bold text-[#0f5499] tabular-nums">
              {batchSekarang}/{totalBatch}
            </div>
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5 text-[12px]">
            <span className="font-semibold text-[#1b2028] tabular-nums">{progress}% selesai</span>
            <span className="text-[#525c6a] tabular-nums">
              {terkirim + gagal} dari {total} diproses
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-[2px] border border-[#dde1e7] bg-[#ebedf0]">
            <div
              className={`${cfg.bar} h-full transition-all duration-300 ease-out`}
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        <MessageBar tone={cfg.tone}>{cfg.label}</MessageBar>
      </div>
    </section>
  );
}

function WhatsAppReadiness({ status, error }) {
  const ready = status?.status === "ready" && !error;
  const label = error
    ? "Status koneksi tidak tersedia"
    : ready
      ? "WhatsApp siap digunakan"
      : status?.status === "qr"
        ? "WhatsApp menunggu pemindaian QR"
        : status?.status === "authenticated"
          ? "WhatsApp sedang menyiapkan sesi"
          : status?.status === "disconnected" || status?.status === "auth_failure"
            ? "WhatsApp belum terhubung"
            : "Memeriksa koneksi WhatsApp";
  const message = error || status?.message || "Status koneksi sedang dimuat.";

  return (
    <MessageBar
      tone={ready ? "success" : "warning"}
      className="mb-5"
      actions={
        <Link to="/koneksi-whatsapp" className="f2-btn f2-btn-secondary f2-btn-sm">
          <Smartphone size={13} aria-hidden="true" />
          {ready ? "Kelola Koneksi" : "Hubungkan WhatsApp"}
        </Link>
      }
    >
      <div className="font-semibold">{label}</div>
      <div className="text-[12px] opacity-90">{message}</div>
    </MessageBar>
  );
}

function Kirim() {
  const [pelanggan, setPelanggan] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [stopping, setStopping] = useState(false);
  const [showKonfirmasi, setShowKonfirmasi] = useState(false);
  const [progressData, setProgressData] = useState(null);
  const [error, setError] = useState(null);
  const [dataError, setDataError] = useState(null);
  const { status: waStatus, error: waError } = useWhatsAppStatus();
  const intervalRef = useRef(null);

  const fetchPelanggan = useCallback(async () => {
    setDataError(null);
    try {
      const result = await getPelanggan();
      setPelanggan(result);
    } catch (err) {
      console.error("Gagal mengambil data:", err);
      setDataError(err.message || "Gagal memuat data pelanggan.");
    } finally {
      setLoading(false);
    }
  }, []);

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

  const startPolling = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    fetchProgress();
    intervalRef.current = setInterval(fetchProgress, 3000);
  }, [fetchProgress]);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    fetchPelanggan();
    fetchProgress();
  }, [fetchPelanggan, fetchProgress]);

  useEffect(() => {
    if (sending) {
      startPolling();
    } else {
      stopPolling();
    }
    return () => stopPolling();
  }, [sending, startPolling, stopPolling]);

  const totalPelanggan = pelanggan?.length || 0;
  const belumDikirim =
    pelanggan?.filter(
      (p) =>
        p.bulan > 0 &&
        p.hp &&
        p.hp !== "" &&
        p.status_pengiriman !== "berhasil",
    ).length || 0;
  const sudahDikirim =
    pelanggan?.filter((p) => p.status_pengiriman === "berhasil").length || 0;
  const gagalKirim =
    pelanggan?.filter((p) => p.status_pengiriman === "gagal").length || 0;

  const hasDataUnavailable = Boolean(dataError && !pelanggan);
  const totalBatch = Math.ceil(belumDikirim / 50);
  const menitKirim = Math.ceil((belumDikirim * 6) / 60);
  const menitJeda = totalBatch > 1 ? (totalBatch - 1) * 5 : 0;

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
      setError(err.message || "Gagal menghentikan pengiriman.");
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

  if (loading) {
    return (
      <div className="page-content flex min-h-[260px] flex-col items-center justify-center gap-3">
        <Loader2 size={24} className="animate-spin text-[#0f5499]" aria-hidden="true" />
        <p className="text-[13px] text-[#525c6a]">Memuat data pengiriman...</p>
      </div>
    );
  }

  return (
    <>
      <div className="page-content space-y-5">
        <WhatsAppReadiness status={waStatus} error={waError} />

        {/* Unified 4-metric Status Strip */}
        <div className="f2-metric-strip grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
          {hasDataUnavailable ? (
            [
              { label: "Total Pelanggan", color: "#0f5499", bg: "#ebf3fa", icon: Users },
              { label: "Belum Dikirim", color: "#8a4b00", bg: "#fff6e5", icon: Clock },
              { label: "Sudah Terkirim", color: "#0e6027", bg: "#edf7ef", icon: CheckCircle2 },
              { label: "Gagal Kirim", color: "#a4161a", bg: "#fdf1f1", icon: XCircle },
            ].map(({ label, color, bg, icon }, i) => (
              <div
                key={label}
                className={`f2-metric-cell ${i < 3 ? "border-b border-[#e9ecf0] xl:border-b-0 xl:border-r" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#525c6a]">{label}</span>
                  <span className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#dde1e7]" style={{ background: bg }}>
                    {createElement(icon, { size: 14, color, "aria-hidden": true })}
                  </span>
                </div>
                <div className="mt-2 text-[22px] font-bold" style={{ color }}>—</div>
              </div>
            ))
          ) : (
            <>
              <SummaryCard
                title="Total Pelanggan"
                rawValue={totalPelanggan}
                accent="#0f5499"
                softBg="#ebf3fa"
                icon={Users}
                className="border-b border-[#e9ecf0] sm:border-r xl:border-b-0"
              />
              <SummaryCard
                title="Belum Dikirim"
                rawValue={belumDikirim}
                accent="#8a4b00"
                softBg="#fff6e5"
                icon={Clock}
                className="border-b border-[#e9ecf0] xl:border-b-0 xl:border-r"
              />
              <SummaryCard
                title="Sudah Terkirim"
                rawValue={sudahDikirim}
                accent="#0e6027"
                softBg="#edf7ef"
                icon={CheckCircle2}
                className="border-b border-[#e9ecf0] sm:border-b-0 sm:border-r"
              />
              <SummaryCard
                title="Gagal Kirim"
                rawValue={gagalKirim}
                accent="#a4161a"
                softBg="#fdf1f1"
                icon={XCircle}
              />
            </>
          )}
        </div>

        {dataError && (
          <MessageBar
            tone="danger"
            actions={
              <button type="button" onClick={fetchPelanggan} className="f2-btn f2-btn-secondary f2-btn-sm">
                Coba Lagi
              </button>
            }
          >
            Ringkasan pelanggan belum dapat dimuat: {dataError}
          </MessageBar>
        )}

        <ProgressPanel
          data={progressData}
          onSelesai={handleSelesai}
          onStop={handleStop}
          stopping={stopping}
        />

        {/* 2-Column Dispatch Console */}
        <section className="f2-panel overflow-hidden" aria-labelledby="dispatch-title">
          <div className="f2-panel-header">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-[4px] border border-[#b8d2ec] bg-[#ebf3fa] text-[#0f5499]">
                <Send size={14} aria-hidden="true" />
              </span>
              <div>
                <h2 id="dispatch-title" className="text-[14px] font-bold text-[#1b2028]">
                  Mulai Pengiriman Himbauan
                </h2>
                <p className="text-[12px] text-[#525c6a]">
                  Kirim notifikasi ke pelanggan bertunggakan yang memiliki nomor HP dan belum menerima pesan.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left: Specification Estimates Table */}
            <div className="border-b border-[#dde1e7] p-5 lg:col-span-7 lg:border-b-0 lg:border-r">
              <h3 className="text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#525c6a] mb-3">
                Parameter &amp; Estimasi Antrean
              </h3>
              <dl className="divide-y divide-[#e9ecf0] rounded-[6px] border border-[#dde1e7] bg-[#f7f8fa]">
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-[13px] font-medium text-[#374151]">Target Kirim</dt>
                  <dd className="text-[14px] font-bold text-[#1b2028] tabular-nums">
                    {hasDataUnavailable ? "Data belum tersedia" : `${belumDikirim.toLocaleString("id-ID")} pelanggan`}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-[13px] font-medium text-[#374151]">Ukuran Batch</dt>
                  <dd className="text-[13px] font-semibold text-[#374151] tabular-nums">
                    50 pesan / batch
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-[13px] font-medium text-[#374151]">Estimasi Batch</dt>
                  <dd className="text-[14px] font-bold text-[#1b2028] tabular-nums">
                    {hasDataUnavailable ? "—" : `${totalBatch} batch`}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-4 py-3">
                  <dt className="text-[13px] font-medium text-[#374151]">Estimasi Waktu</dt>
                  <dd className="text-[14px] font-bold text-[#1b2028] tabular-nums">
                    {hasDataUnavailable ? "—" : `~${menitKirim + menitJeda} menit`}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right: Operational Checklist & Primary Trigger */}
            <div className="flex flex-col justify-between gap-4 p-5 lg:col-span-5 bg-white">
              <div className="space-y-2.5">
                <h3 className="text-[11.5px] font-bold uppercase tracking-[0.05em] text-[#525c6a]">
                  Kesiapan Operasional
                </h3>
                <ul className="space-y-2 text-[12.5px] text-[#374151]">
                  <li className="flex items-start gap-2">
                    <ShieldCheck
                      size={15}
                      className={`mt-0.5 shrink-0 ${isWaReady ? "text-[#0e6027]" : "text-[#8a4b00]"}`}
                      aria-hidden="true"
                    />
                    <span>
                      {isWaReady
                        ? "Sesi WhatsApp Gateway terhubung dan siap mengirim."
                        : "WhatsApp Gateway belum siap. Hubungkan terlebih dahulu."}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <Clock size={15} className="mt-0.5 shrink-0 text-[#525c6a]" aria-hidden="true" />
                    <span>Jeda otomatis 4–8 detik antar pesan dan 5 menit antar batch.</span>
                  </li>
                </ul>
              </div>

              <div className="space-y-3">
                {error && (
                  <MessageBar tone="danger" onDismiss={() => setError(null)}>
                    {error}
                  </MessageBar>
                )}

                <button
                  type="button"
                  onClick={handleKirim}
                  disabled={isSedangKirim || sending || belumDikirim === 0 || !isWaReady || hasDataUnavailable}
                  className={`w-full f2-btn min-h-[42px] text-[13.5px] ${
                    isSedangKirim || sending || !isWaReady || hasDataUnavailable
                      ? "f2-btn-secondary"
                      : belumDikirim === 0
                        ? "border border-[#a7dfb2] bg-[#edf7ef] text-[#0e6027] !opacity-100 cursor-default"
                        : "f2-btn-primary"
                  }`}
                >
                  {isSedangKirim || sending ? (
                    <>
                      <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                      Pengiriman Sedang Berlangsung...
                    </>
                  ) : !isWaReady ? (
                    <>
                      <Smartphone size={16} aria-hidden="true" />
                      Hubungkan WhatsApp Terlebih Dahulu
                    </>
                  ) : belumDikirim === 0 ? (
                    <>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      Semua Pesan Sudah Terkirim
                    </>
                  ) : (
                    <>
                      <Send size={16} aria-hidden="true" />
                      Mulai Kirim {belumDikirim.toLocaleString("id-ID")} Pesan WhatsApp
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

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
