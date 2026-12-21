import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { getPelanggan, hapusSemuaData, tambahKeTindakLanjut } from "../services/api";
import UploadSection from "../components/UploadSection";
import PelangganTable from "../components/PelangganTable";
import { AlertTriangle, Loader2, ShieldAlert, Trash2 } from "lucide-react";

// ── Modal Konfirmasi Hapus ──
function HapusModal({ totalData, onConfirm, onCancel, deleting }) {
  const [verifikasi, setVerifikasi] = useState("");
  const KATA_KUNCI = "HAPUS SEMUA";
  const valid = verifikasi === KATA_KUNCI;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-[masuk-pudar_0.2s_ease]">
      <div role="dialog" aria-modal="true" aria-labelledby="hapus-pelanggan-title" onKeyDown={(event) => event.key === "Escape" && !deleting && onCancel()} className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 max-h-[calc(100dvh-2rem)] overflow-y-auto animate-[masuk-pudar_0.25s_ease]">
        {/* Header */}
        <div className="px-6 pt-6 pb-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center">
              <ShieldAlert size={20} className="text-red-500" />
            </div>
            <h3 id="hapus-pelanggan-title" className="font-judul text-[16px] font-bold text-slate-900">
              Hapus Data Pelanggan Aktif
            </h3>
          </div>
          <p className="text-[13.5px] text-slate-500 leading-relaxed">
            Anda akan menghapus{" "}
            <span className="font-bold text-red-600">{totalData} data pelanggan aktif</span>.{" "}
            Riwayat pengiriman WhatsApp sebelumnya tetap tersimpan permanen dan tidak ikut terhapus. Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded-xl">
            <p className="text-[12px] text-red-600 font-semibold mb-2">
              Ketik <span className="font-mono bg-red-100 px-1.5 py-0.5 rounded">{KATA_KUNCI}</span> untuk konfirmasi:
            </p>
            <input
              type="text"
              value={verifikasi}
              onChange={(e) => setVerifikasi(e.target.value)}
              placeholder={KATA_KUNCI}
              className="w-full px-3 py-2 text-[13px] border border-red-200 rounded-lg focus:outline-none focus:border-red-400 focus:ring-1 focus:ring-red-200 bg-white placeholder:text-red-200"
              disabled={deleting}
              autoFocus
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 px-6 pb-6 pt-2">
          <button
            onClick={onCancel}
            disabled={deleting}
            className="flex-1 py-2.5 rounded-xl text-[13px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 transition-colors disabled:opacity-50"
          >
            Batal
          </button>
          <button
            onClick={onConfirm}
            disabled={!valid || deleting}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
              !valid || deleting
                ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                : "text-white bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 shadow-md hover:shadow-lg active:scale-[0.98]"
            }`}
          >
            {deleting ? (
              <>
                <Loader2 size={14} className="animate-spin" />
                Menghapus...
              </>
            ) : (
              <>
                <Trash2 size={14} />
                Ya, Hapus Semua
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// halaman pelanggan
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

  // tempat mengedit ui pelanggan
  return (
    <>
      <div className="page-content">
        <UploadSection onUploadSuccess={fetchData} />
        {actionMessage && (
          <div role="status" className={`mb-4 rounded-xl border px-4 py-3 text-sm ${actionMessage.type === "success" ? "border-green-200 bg-green-50 text-green-800" : "border-red-200 bg-red-50 text-red-700"}`}>
            {actionMessage.text}
          </div>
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

      {/* Modal Konfirmasi Hapus */}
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
