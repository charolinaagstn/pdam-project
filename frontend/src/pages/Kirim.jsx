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
import { gsap, useGSAP, usePageMotion, prefersReducedMotion, MOTION_EASE } from "../utils/motion";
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
      title="Konfirmasi Kirim Pengingat"
      icon={
        <div className="w-9 h-9 bg-[#fffbeb] border border-[#fde68a] rounded-xl flex items-center justify-center shrink-0">
          <AlertTriangle size={17} className="text-[#d97706]" aria-hidden="true" />
        </div>
      }
      onClose={onCancel}
      maxWidthClass="max-w-md"
    >
      <div className="p-6 space-y-4">
        <p className="text-[13.5px] text-[#475569] leading-relaxed">
          Anda akan mengirim pengingat WhatsApp kepada{" "}
          <strong className="text-[#111827] tabular-nums">{total.toLocaleString("id-ID")} pelanggan</strong>.
          Pesan dikirim per batch (50 pesan per batch, jeda 4–8 detik antar pesan, jeda 5 menit antar batch).
        </p>
        <MessageBar tone="warning" className="text-[12.5px]">
          Pastikan koneksi WhatsApp tetap aktif selama pengiriman berlangsung.
        </MessageBar>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[#eef0f6] bg-[#f9fafc] px-6 py-4">
        <button type="button" onClick={onCancel} className="pm-btn pm-btn-secondary">
          Batal
        </button>
        <button type="button" onClick={onConfirm} className="pm-btn pm-btn-primary">
          <Send size={14} aria-hidden="true" />
          Mulai Kirim
        </button>
      </div>
    </ModalDialog>
  );
}

function ProgressPanel({ data, onSelesai, onStop, stopping }) {
  const barRef = useRef(null);
  const progress = data?.progress ?? 0;

  useGSAP(
    () => {
      if (!barRef.current) return;
      if (prefersReducedMotion()) {
        gsap.set(barRef.current, { width: `${progress}%` });
        return;
      }
      gsap.to(barRef.current, {
        width: `${progress}%`,
        duration: 0.45,
        ease: MOTION_EASE,
      });
    },
    { dependencies: [progress] },
  );

  if (!data || data.status === "idle") return null;

  const { total, terkirim, gagal, batchSekarang, totalBatch, status } = data;
  const sedangKirim = status === "mengirim" || status === "menunggu_batch";

  const statusConfig = {
    mengirim: { label: "Sedang mengirim pesan...", tone: "info", bar: "bg-[#4f46e5]" },
    menunggu_batch: { label: "Jeda antar batch (5 menit)...", tone: "warning", bar: "bg-[#f59e0b]" },
    selesai: { label: "Pengiriman selesai.", tone: "success", bar: "bg-[#10b981]" },
    dihentikan: {
      label: "Pengiriman dihentikan. Progres tersimpan dan dapat dilanjutkan nanti.",
      tone: "warning",
      bar: "bg-[#f97316]",
    },
  };

  const cfg = statusConfig[status] || statusConfig.mengirim;

  return (
    <section data-anim="panel" className="pm-card overflow-hidden" aria-label="Progres pengiriman">
      <div className="pm-card-header">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f46e5]">
            <MessageSquare size={17} strokeWidth={1.85} aria-hidden="true" />
          </span>
          <h2 className="text-[15px] font-semibold text-[#111827]">Progres Pengiriman</h2>
        </div>
        <div className="flex items-center gap-2">
          {sedangKirim && (
            <button
              type="button"
              onClick={onStop}
              disabled={stopping}
              className={`pm-btn pm-btn-sm ${stopping ? "pm-btn-secondary" : "pm-btn-danger-outline"}`}
            >
              {stopping ? (
                <>
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                  Menghentikan...
                </>
              ) : (
                <>
                  <StopCircle size={14} aria-hidden="true" />
                  Hentikan
                </>
              )}
            </button>
          )}
          {(status === "selesai" || status === "dihentikan") && (
            <button
              type="button"
              onClick={onSelesai}
              aria-label="Tutup panel progres"
              className="pm-icon-btn"
            >
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl bg-[#f9fafc] border border-[#eef0f6] p-4">
            <div className="text-[12px] font-medium text-[#64748b]">Total</div>
            <div className="mt-1 text-[22px] font-semibold text-[#111827] tabular-nums">{total}</div>
          </div>
          <div className="rounded-xl bg-[#ecfdf5]/70 border border-[#d1fae5] p-4">
            <div className="text-[12px] font-medium text-[#047857]">Terkirim</div>
            <div className="mt-1 text-[22px] font-semibold text-[#047857] tabular-nums">{terkirim}</div>
          </div>
          <div className="rounded-xl bg-[#fff1f2]/70 border border-[#ffe4e6] p-4">
            <div className="text-[12px] font-medium text-[#be123c]">Gagal</div>
            <div className="mt-1 text-[22px] font-semibold text-[#be123c] tabular-nums">{gagal}</div>
          </div>
          <div className="rounded-xl bg-[#eef2ff]/80 border border-[#e0e7ff] p-4">
            <div className="text-[12px] font-medium text-[#4338ca]">Batch</div>
            <div className="mt-1 text-[22px] font-semibold text-[#4338ca] tabular-nums">
              {batchSekarang}/{totalBatch}
            </div>
          </div>
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between text-[13px]">
            <span className="font-semibold text-[#111827] tabular-nums">{progress}% selesai</span>
            <span className="text-[#64748b] tabular-nums">
              {terkirim + gagal} dari {total} diproses
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#eff1f7]">
            <div ref={barRef} className={`${cfg.bar} h-full rounded-full`} style={{ width: `${progress}%` }} />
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
        ? "Menunggu pemindaian kode QR"
        : status?.status === "authenticated"
          ? "Menyiapkan sesi WhatsApp"
          : status?.status === "disconnected" || status?.status === "auth_failure"
            ? "WhatsApp belum terhubung"
            : "Memeriksa koneksi WhatsApp";
  const message = error || status?.message || "Memuat status koneksi...";

  return (
    <MessageBar
      tone={ready ? "success" : "warning"}
      actions={
        <Link to="/koneksi-whatsapp" className="pm-btn pm-btn-secondary pm-btn-sm">
          <Smartphone size={14} aria-hidden="true" />
          {ready ? "Kelola Koneksi" : "Hubungkan"}
        </Link>
      }
    >
      <div className="font-semibold">{label}</div>
      <div className="text-[12.5px] opacity-90">{message}</div>
    </MessageBar>
  );
}

function Kirim() {
  const pageRef = useRef(null);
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

  usePageMotion(pageRef, { key: loading ? "loading" : "ready", enabled: !loading });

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
      <div className="page-content flex min-h-[280px] flex-col items-center justify-center gap-3">
        <Loader2 size={24} className="animate-spin text-[#4f46e5]" aria-hidden="true" />
        <p className="text-[13.5px] text-[#64748b]">Memuat data pengiriman...</p>
      </div>
    );
  }

  return (
    <>
      <div ref={pageRef} className="page-content space-y-6">
        <WhatsAppReadiness status={waStatus} error={waError} />

        {/* 4 Bento Summary Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {hasDataUnavailable ? (
            [
              { label: "Total Pelanggan", color: "#4f46e5", bg: "#eef2ff", icon: Users },
              { label: "Belum Dikirim", color: "#92400e", bg: "#fffbeb", icon: Clock },
              { label: "Sudah Terkirim", color: "#047857", bg: "#ecfdf5", icon: CheckCircle2 },
              { label: "Gagal Kirim", color: "#be123c", bg: "#fff1f2", icon: XCircle },
            ].map(({ label, color, bg, icon }) => (
              <div key={label} data-anim="card" className="pm-card flex flex-col justify-between gap-4 p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="text-[13px] font-medium text-[#64748b]">{label}</span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl" style={{ background: bg, color }}>
                    {createElement(icon, { size: 17, strokeWidth: 1.85, "aria-hidden": true })}
                  </span>
                </div>
                <div className="text-[26px] font-semibold leading-none" style={{ color }}>—</div>
              </div>
            ))
          ) : (
            <>
              <SummaryCard title="Total Pelanggan" rawValue={totalPelanggan} accent="#4f46e5" iconBg="#eef2ff" iconColor="#4f46e5" icon={Users} />
              <SummaryCard title="Belum Dikirim" rawValue={belumDikirim} accent="#92400e" iconBg="#fffbeb" iconColor="#d97706" icon={Clock} />
              <SummaryCard title="Sudah Terkirim" rawValue={sudahDikirim} accent="#047857" iconBg="#ecfdf5" iconColor="#10b981" icon={CheckCircle2} />
              <SummaryCard title="Gagal Kirim" rawValue={gagalKirim} accent="#be123c" iconBg="#fff1f2" iconColor="#f43f5e" icon={XCircle} />
            </>
          )}
        </div>

        {dataError && (
          <MessageBar
            tone="danger"
            actions={
              <button type="button" onClick={fetchPelanggan} className="pm-btn pm-btn-secondary pm-btn-sm">
                Coba Lagi
              </button>
            }
          >
            Data pelanggan belum dapat dimuat: {dataError}
          </MessageBar>
        )}

        <ProgressPanel
          data={progressData}
          onSelesai={handleSelesai}
          onStop={handleStop}
          stopping={stopping}
        />

        {/* Send Panel */}
        <section data-anim="panel" className="pm-card overflow-hidden" aria-labelledby="send-title">
          <div className="pm-card-header">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f46e5]">
                <Send size={17} strokeWidth={1.85} aria-hidden="true" />
              </span>
              <div>
                <h2 id="send-title" className="text-[15px] font-semibold text-[#111827]">
                  Mulai Kirim
                </h2>
                <p className="text-[12.5px] text-[#64748b]">
                  Mengirim ke pelanggan bertunggakan dengan nomor WhatsApp yang belum menerima pesan.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h3 className="mb-3 text-[13px] font-semibold text-[#334155]">Ringkasan Antrean</h3>
              <dl className="divide-y divide-[#eef0f6] rounded-2xl border border-[#eef0f6] bg-[#f9fafc]">
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="text-[13.5px] text-[#475569]">Target kirim</dt>
                  <dd className="text-[14px] font-semibold text-[#111827] tabular-nums">
                    {hasDataUnavailable ? "Belum tersedia" : `${belumDikirim.toLocaleString("id-ID")} pelanggan`}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="text-[13.5px] text-[#475569]">Ukuran batch</dt>
                  <dd className="text-[13.5px] font-medium text-[#334155] tabular-nums">50 pesan / batch</dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="text-[13.5px] text-[#475569]">Perkiraan batch</dt>
                  <dd className="text-[14px] font-semibold text-[#111827] tabular-nums">
                    {hasDataUnavailable ? "—" : `${totalBatch} batch`}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="text-[13.5px] text-[#475569]">Perkiraan waktu</dt>
                  <dd className="text-[14px] font-semibold text-[#111827] tabular-nums">
                    {hasDataUnavailable ? "—" : `~${menitKirim + menitJeda} menit`}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-col justify-between gap-5 lg:col-span-5">
              <div>
                <h3 className="mb-3 text-[13px] font-semibold text-[#334155]">Kesiapan</h3>
                <ul className="space-y-3 text-[13px] text-[#475569]">
                  <li className="flex items-start gap-2.5">
                    <ShieldCheck
                      size={16}
                      className={`mt-0.5 shrink-0 ${isWaReady ? "text-[#10b981]" : "text-[#d97706]"}`}
                      aria-hidden="true"
                    />
                    <span>
                      {isWaReady
                        ? "WhatsApp terhubung dan siap mengirim."
                        : "Hubungkan WhatsApp terlebih dahulu sebelum mengirim."}
                    </span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Clock size={16} className="mt-0.5 shrink-0 text-[#64748b]" aria-hidden="true" />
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
                  className={`w-full pm-btn min-h-[46px] text-[14px] ${
                    isSedangKirim || sending || !isWaReady || hasDataUnavailable
                      ? "pm-btn-secondary"
                      : belumDikirim === 0
                        ? "border border-[#a7f3d0] bg-[#ecfdf5] text-[#047857] !opacity-100 cursor-default"
                        : "pm-btn-primary"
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
                      Hubungkan WhatsApp Dulu
                    </>
                  ) : belumDikirim === 0 ? (
                    <>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      Semua Pesan Sudah Terkirim
                    </>
                  ) : (
                    <>
                      <Send size={16} aria-hidden="true" />
                      Kirim ke {belumDikirim.toLocaleString("id-ID")} Pelanggan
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
