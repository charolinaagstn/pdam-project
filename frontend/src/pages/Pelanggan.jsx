import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getPelanggan, hapusSemuaData, tambahKeTindakLanjut } from "../services/api";
import UploadSection from "../components/UploadSection";
import PelangganTable from "../components/PelangganTable";
import ModalDialog from "../components/ui/ModalDialog";
import MessageBar from "../components/ui/MessageBar";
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
        <div className="w-8 h-8 bg-[#fdf1f1] border border-[#f2b6b8] rounded-[4px] flex items-center justify-center shrink-0">
          <ShieldAlert size={16} className="text-[#a4161a]" aria-hidden="true" />
        </div>
      }
      onClose={onCancel}
      disableClose={deleting}
      maxWidthClass="max-w-md"
    >
      <div className="px-5 py-5 sm:px-6 space-y-4">
        <p className="text-[13px] text-[#374151] leading-relaxed">
          Anda akan menghapus{" "}
          <strong className="text-[#a4161a] tabular-nums">
            {totalData.toLocaleString("id-ID")} data pelanggan aktif
          </strong>
          . Riwayat pengiriman WhatsApp sebelumnya tetap tersimpan permanen dan tidak ikut terhapus. Tindakan ini tidak dapat dibatalkan.
        </p>

        <div className="p-3.5 bg-[#fdf1f1] border border-[#f2b6b8] border-l-[3px] border-l-[#c50f1f] rounded-[4px]">
          <label htmlFor="hapus-konfirmasi-input" className="f2-label text-[#6d1013] mb-2">
            Ketik <code className="font-mono bg-white border border-[#f2b6b8] px-1.5 py-0.5 rounded-[3px]">{KATA_KUNCI}</code> untuk konfirmasi:
          </label>
          <input
            id="hapus-konfirmasi-input"
            type="text"
            value={verifikasi}
            onChange={(e) => setVerifikasi(e.target.value)}
            placeholder="Ketik frase konfirmasi di sini"
            className="f2-control border-[#c50f1f]/60"
            disabled={deleting}
            autoFocus
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[#dde1e7] bg-[#f7f8fa] px-5 py-3.5 sm:px-6">
        <button
          type="button"
          onClick={onCancel}
          disabled={deleting}
          className="f2-btn f2-btn-secondary"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={!valid || deleting}
          className={`f2-btn ${!valid || deleting ? "f2-btn-secondary" : "f2-btn-danger"}`}
        >
          {deleting ? (
            <>
              <Loader2 size={14} className="animate-spin" aria-hidden="true" />
              Menghapus...
            </>
          ) : (
            <>
              <Trash2 size={14} aria-hidden="true" />
              Ya, Hapus Semua
            </>
          )}
        </button>
      </div>
    </ModalDialog>
  );
}

function Pelanggan() {
  const navigate = useNavigate();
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
        setActionMessage({ type: "error", text: "Pelanggan belum dapat ditambahkan ke pemantauan." });
      }
    } catch (err) {
      console.error("Gagal memasukkan ke tindak lanjut:", err);
      setActionMessage({ type: "error", text: err.message || "Gagal menambahkan pelanggan ke pemantauan." });
    }
  };

  return (
    <>
      <div className="page-content">
        <UploadSection onUploadSuccess={fetchData} />
        {actionMessage && (
          <MessageBar
            tone={actionMessage.type === "success" ? "success" : "danger"}
            className="mb-4"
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
