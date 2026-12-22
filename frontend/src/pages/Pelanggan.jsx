import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { getPelanggan, hapusSemuaData, tambahKeTindakLanjut } from "../services/api";
import UploadSection from "../components/UploadSection";
import PelangganTable from "../components/PelangganTable";
import ModalDialog from "../components/ui/ModalDialog";
import MessageBar from "../components/ui/MessageBar";
import { usePageMotion } from "../utils/motion";
import { Loader2, ShieldAlert, Trash2 } from "lucide-react";

function HapusModal({ totalData, onConfirm, onCancel, deleting }) {
  const [verifikasi, setVerifikasi] = useState("");
  const KATA_KUNCI = "HAPUS SEMUA";
  const valid = verifikasi === KATA_KUNCI;

  return (
    <ModalDialog
      titleId="hapus-pelanggan-title"
      title="Hapus Data Pelanggan Aktif"
      icon={
        <div className="w-9 h-9 bg-[#fff1f2] border border-[#fecdd3] rounded-xl flex items-center justify-center shrink-0">
          <ShieldAlert size={17} className="text-[#e11d48]" aria-hidden="true" />
        </div>
      }
      onClose={onCancel}
      disableClose={deleting}
      maxWidthClass="max-w-md"
    >
      <div className="p-6 space-y-4">
        <p className="text-[13.5px] text-[#475569] leading-relaxed">
          Anda akan menghapus{" "}
          <strong className="text-[#be123c] tabular-nums">
            {totalData.toLocaleString("id-ID")} data pelanggan aktif
          </strong>
          . Riwayat pengiriman WhatsApp tetap tersimpan dan tidak ikut terhapus. Tindakan ini tidak dapat dibatalkan.
        </p>

        <div className="rounded-xl border border-[#fecdd3] bg-[#fff1f2] p-4">
          <label htmlFor="hapus-konfirmasi-input" className="pm-label text-[#881337] mb-2">
            Ketik <code className="font-mono bg-white border border-[#fecdd3] px-1.5 py-0.5 rounded-md">{KATA_KUNCI}</code> untuk konfirmasi
          </label>
          <input
            id="hapus-konfirmasi-input"
            type="text"
            value={verifikasi}
            onChange={(e) => setVerifikasi(e.target.value)}
            placeholder="Ketik frase konfirmasi di sini"
            className="pm-input"
            disabled={deleting}
            autoFocus
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[#eef0f6] bg-[#f9fafc] px-6 py-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="pm-btn pm-btn-secondary"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={!valid || deleting}
          className={`pm-btn ${!valid || deleting ? "pm-btn-secondary" : "pm-btn-danger"}`}
        >
          {deleting ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              Menghapus...
            </>
          ) : (
            <>
              <Trash2 size={14} aria-hidden="true" />
              Hapus Semua
            </>
          )}
        </button>
      </div>
    </ModalDialog>
  );
}

function Pelanggan() {
  const navigate = useNavigate();
  const pageRef = useRef(null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionMessage, setActionMessage] = useState(null);
  const [showHapus, setShowHapus] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchData = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const result = await getPelanggan();
      setData(result);
    } catch (error) {
      console.error("Gagal mengambil data pelanggan:", error);
      setLoadError(error.message || "Gagal memuat data pelanggan.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  usePageMotion(pageRef, { key: "pelanggan" });

  const handleHapus = async () => {
    setDeleting(true);
    try {
      await hapusSemuaData();
      setShowHapus(false);
      setActionMessage({ type: "success", text: "Data pelanggan aktif berhasil dihapus." });
      await fetchData();
    } catch (err) {
      console.error("Gagal menghapus data:", err);
      setActionMessage({ type: "error", text: err.message || "Gagal menghapus data pelanggan." });
    } finally {
      setDeleting(false);
    }
  };

  const handlePantauTindakLanjut = async (item) => {
    try {
      const res = await tambahKeTindakLanjut(item.id);
      if (res?.data?.id) {
        navigate(`/tindak-lanjut/${res.data.id}`);
      } else {
        setActionMessage({ type: "error", text: "Pelanggan belum dapat ditambahkan ke tindak lanjut." });
      }
    } catch (err) {
      console.error("Gagal memasukkan ke tindak lanjut:", err);
      setActionMessage({ type: "error", text: err.message || "Gagal menambahkan pelanggan ke tindak lanjut." });
    }
  };

  return (
    <>
      <div ref={pageRef} className="page-content space-y-6">
        <UploadSection onUploadSuccess={fetchData} />
        {actionMessage && (
          <MessageBar
            tone={actionMessage.type === "success" ? "success" : "danger"}
            onDismiss={() => setActionMessage(null)}
          >
            {actionMessage.text}
          </MessageBar>
        )}
        <PelangganTable
          data={data}
          loading={loading}
          error={loadError}
          onRetry={fetchData}
          onHapus={data && data.length > 0 ? () => setShowHapus(true) : null}
          onPantau={handlePantauTindakLanjut}
        />
      </div>

      {showHapus && (
        <HapusModal
          totalData={data?.length || 0}
          onConfirm={handleHapus}
          onCancel={() => setShowHapus(false)}
          deleting={deleting}
        />
      )}
    </>
  );
}

export default Pelanggan;
