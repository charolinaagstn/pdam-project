import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getDetailTindakLanjut,
  terbitkanDokumenTindakLanjut,
  updateStatusPelaksanaanDokumen,
  verifikasiPembayaranTindakLanjut,
  downloadBlobFromApi,
} from "../services/api";
import {
  ArrowLeft,
  FileText,
  ShieldAlert,
  CheckCircle2,
  Clock,
  AlertCircle,
  Download,
  Paperclip,
  Loader2,
  Send,
  History,
  X,
  Edit3,
} from "lucide-react";

const LABEL_PEMBAYARAN = {
  belum_diverifikasi: "Belum Diverifikasi",
  masih_menunggak: "Masih Menunggak",
  lunas_terverifikasi: "Lunas Terverifikasi",
  perlu_klarifikasi: "Perlu Klarifikasi",
};

const LABEL_TINDAK_LANJUT = {
  dalam_pemantauan: "Dalam Pemantauan",
  sp1: "SP 1 Diterbitkan",
  sp2: "SP 2 Diterbitkan",
  sp3: "SP 3 Diterbitkan",
  surat_pemutusan_sementara: "Surat Pemutusan Sementara",
  proses_lapangan: "Proses Lapangan",
  pemutusan_sementara_terlaksana: "Pemutusan Sementara Terlaksana",
  ditunda_dibatalkan: "Ditunda / Dibatalkan",
  selesai: "Selesai",
};

const LABEL_PELAKSANAAN = {
  belum_dilaksanakan: "Belum Dilaksanakan",
  dalam_proses: "Dalam Proses",
  sudah_dilaksanakan: "Sudah Dilaksanakan",
  dibatalkan_ditunda: "Dibatalkan / Ditunda",
};

const LABEL_KATEGORI = {
  sp1: "SP 1",
  sp2: "SP 2",
  sp3: "SP 3",
  surat_pemutusan_sementara: "Surat Pemutusan Sementara",
  berita_acara: "Berita Acara",
};

function formatTanggalWaktu(value) {
  if (!value) return "-";
  const raw = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) {
    const [y, m, day] = raw.split("-").map(Number);
    const dOnly = new Date(y, m - 1, day);
    if (Number.isNaN(dOnly.getTime())) return raw;
    return dOnly.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
    ? `${raw.replace(" ", "T")}Z`
    : raw;
  const d = new Date(normalized);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

// ── Modal Konfirmasi Aksi ──
function ConfirmModal({ title, message, confirmLabel, loading, onConfirm, onCancel }) {
  return (
    <div className="fixed inset-0 z-[220] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-action-title" onKeyDown={(event) => event.key === "Escape" && !loading && onCancel()} className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[calc(100dvh-2rem)] overflow-y-auto animate-[masuk-pudar_0.2s_ease]">
        <div className="p-6">
          <h3 id="confirm-action-title" className="font-judul text-[16px] font-bold text-slate-900 mb-2">{title}</h3>
          <p className="text-[13px] text-slate-600 leading-relaxed">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-2.5 px-6 py-4 bg-slate-50 border-t border-slate-200">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2 rounded-xl text-[13px] font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-100"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
          >
            {loading && <Loader2 size={14} className="animate-spin" />}
            {confirmLabel || "Ya, Simpan"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Modal Ubah Status Pelaksanaan Dokumen ──
function UpdatePelaksanaanModal({ dokumen, onClose, onSaved }) {
  const [statusPelaksanaan, setStatusPelaksanaan] = useState(
    dokumen.status_pelaksanaan || "belum_dilaksanakan",
  );
  const [tanggalPelaksanaan, setTanggalPelaksanaan] = useState(
    dokumen.tanggal_pelaksanaan || getTodayIso(),
  );
  const [namaPetugas, setNamaPetugas] = useState(dokumen.nama_petugas || "");
  const [alasanPenundaan, setAlasanPenundaan] = useState(dokumen.alasan_penundaan || "");
  const [keterangan, setKeterangan] = useState(dokumen.keterangan || "");
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (statusPelaksanaan === "dibatalkan_ditunda" && !alasanPenundaan.trim()) {
      setErr("Alasan pembatalan/penundaan wajib diisi.");
      return;
    }

    setSaving(true);
    setErr("");
    try {
      const fd = new FormData();
      fd.append("status_pelaksanaan", statusPelaksanaan);
      if (tanggalPelaksanaan) fd.append("tanggal_pelaksanaan", tanggalPelaksanaan);
      if (namaPetugas.trim()) fd.append("nama_petugas", namaPetugas.trim());
      if (alasanPenundaan.trim()) fd.append("alasan_penundaan", alasanPenundaan.trim());
      if (keterangan.trim()) fd.append("keterangan", keterangan.trim());
      if (file) fd.append("lampiran", file);

      await updateStatusPelaksanaanDokumen(dokumen.id, fd);
      onSaved();
      onClose();
    } catch (error) {
      setErr(error.message || "Gagal memperbarui status pelaksanaan.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[210] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="update-document-title" onKeyDown={(event) => event.key === "Escape" && !saving && onClose()} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto animate-[masuk-pudar_0.2s_ease]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h3 id="update-document-title" className="font-judul text-[15px] font-bold text-slate-900">
            Perbarui Status Pelaksanaan ({dokumen.nomor_surat})
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
          {err && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-[12.5px] text-red-700">
              {err}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1">
              Status Pelaksanaan
            </label>
            <select
              value={statusPelaksanaan}
              onChange={(e) => setStatusPelaksanaan(e.target.value)}
              className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50"
            >
              {Object.entries(LABEL_PELAKSANAAN).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                Tanggal Pelaksanaan
              </label>
              <input
                type="date"
                value={tanggalPelaksanaan}
                onChange={(e) => setTanggalPelaksanaan(e.target.value)}
                className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                Nama Petugas Lapangan
              </label>
              <input
                type="text"
                value={namaPetugas}
                onChange={(e) => setNamaPetugas(e.target.value)}
                placeholder="Nama petugas..."
                className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50"
              />
            </div>
          </div>

          {statusPelaksanaan === "dibatalkan_ditunda" && (
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                Alasan Pembatalan / Penundaan *
              </label>
              <textarea
                rows={2}
                value={alasanPenundaan}
                onChange={(e) => setAlasanPenundaan(e.target.value)}
                className="w-full px-3 py-2 text-[13px] border border-amber-300 rounded-xl bg-amber-50/40"
                required
              />
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1">
              Keterangan Tindakan
            </label>
            <textarea
              rows={2}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50"
            />
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1">
              Unggah / Ganti Lampiran Berita Acara (PDF/JPG/PNG, Maks 5MB)
            </label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="w-full text-[12.5px] text-slate-600"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[13px] font-semibold text-slate-600 bg-slate-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl text-[13px] font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Status"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DetailTindakLanjut() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null); // { type: 'success'|'error', text }
  const [activeTab, setActiveTab] = useState("sp");

  // Form Surat Peringatan
  const [spForm, setSpForm] = useState({
    kategori_dokumen: "sp1",
    nomor_surat: "",
    tanggal_penerbitan: getTodayIso(),
    tanggal_penyampaian: "",
    nominal_tunggakan: "",
    keterangan: "",
    template_catatan: "",
  });

  // Form Pemutusan Sementara & Berita Acara
  const [baForm, setBaForm] = useState({
    kategori_dokumen: "surat_pemutusan_sementara",
    nomor_surat: "",
    nomor_surat_perintah: "",
    nomor_berita_acara: "",
    tanggal_penerbitan: getTodayIso(),
    tanggal_pelaksanaan: "",
    nama_petugas: "",
    status_pelaksanaan: "belum_dilaksanakan",
    alasan_penundaan: "",
    keterangan: "",
    template_catatan: "",
  });
  const [baFile, setBaFile] = useState(null);

  // Form Verifikasi Pembayaran
  const [verifForm, setVerifForm] = useState({
    status_sesudahnya: "masih_menunggak",
    tanggal_pemeriksaan: getTodayIso(),
    sumber_pemeriksaan: "Loket Kasir Unit KM IV",
    nomor_bukti: "",
    keterangan: "",
    tandai_selesai: false,
  });

  const [pendingConfirm, setPendingConfirm] = useState(null); // { title, message, action }
  const [submitting, setSubmitting] = useState(false);
  const [editDoc, setEditDoc] = useState(null);

  const fetchDetail = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await getDetailTindakLanjut(id);
      setDetail(res.data);
      if (res.data?.item) {
        setSpForm((prev) => ({
          ...prev,
          nominal_tunggakan:
            prev.nominal_tunggakan === "" &&
            res.data.item.total_tunggakan !== null &&
            res.data.item.total_tunggakan !== undefined
              ? String(res.data.item.total_tunggakan)
              : prev.nominal_tunggakan,
        }));
      }
    } catch (err) {
      setError(err.message || "Gagal memuat detail pelanggan.");
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchDetail();
  }, [fetchDetail]);

  const handleConfirmSpSubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!spForm.nomor_surat.trim()) {
      setFeedback({ type: "error", text: "Nomor surat peringatan wajib diisi." });
      return;
    }
    setPendingConfirm({
      title: `Konfirmasi Pencatatan ${spForm.kategori_dokumen.toUpperCase()}`,
      message: `Simpan pencatatan ${spForm.kategori_dokumen.toUpperCase()} dengan nomor surat "${spForm.nomor_surat}" untuk pelanggan ${detail.item.nama} (${detail.item.no_pelanggan})? Catatan surat peringatan bersifat permanen.`,
      action: async () => {
        const fd = new FormData();
        Object.entries(spForm).forEach(([k, v]) => {
          if (v !== "" && v !== null && v !== undefined) fd.append(k, v);
        });
        await terbitkanDokumenTindakLanjut(id, fd);
        setSpForm((prev) => ({
          ...prev,
          nomor_surat: "",
          tanggal_penyampaian: "",
          keterangan: "",
          template_catatan: "",
        }));
        setFeedback({
          type: "success",
          text: `${spForm.kategori_dokumen.toUpperCase()} berhasil dicatat ke riwayat.`,
        });
        await fetchDetail();
      },
    });
  };

  const handleConfirmBaSubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    const nomorUtama =
      baForm.kategori_dokumen === "berita_acara"
        ? baForm.nomor_berita_acara.trim() || baForm.nomor_surat.trim()
        : baForm.nomor_surat.trim();
    if (!nomorUtama) {
      setFeedback({ type: "error", text: "Nomor surat / Nomor Berita Acara wajib diisi." });
      return;
    }
    if (baForm.status_pelaksanaan === "dibatalkan_ditunda" && !baForm.alasan_penundaan.trim()) {
      setFeedback({ type: "error", text: "Alasan pembatalan/penundaan wajib diisi." });
      return;
    }
    setPendingConfirm({
      title: `Konfirmasi Pencatatan ${LABEL_KATEGORI[baForm.kategori_dokumen]}`,
      message: `Simpan pencatatan ${LABEL_KATEGORI[baForm.kategori_dokumen]} (${nomorUtama}) dengan status pelaksanaan "${LABEL_PELAKSANAAN[baForm.status_pelaksanaan]}"?`,
      action: async () => {
        const fd = new FormData();
        Object.entries(baForm).forEach(([k, v]) => {
          if (v !== "" && v !== null && v !== undefined) fd.append(k, v);
        });
        if (!baForm.nomor_surat.trim() && baForm.nomor_berita_acara.trim()) {
          fd.set("nomor_surat", baForm.nomor_berita_acara.trim());
        }
        if (baFile) fd.append("lampiran", baFile);
        await terbitkanDokumenTindakLanjut(id, fd);
        setBaForm((prev) => ({
          ...prev,
          nomor_surat: "",
          nomor_surat_perintah: "",
          nomor_berita_acara: "",
          tanggal_pelaksanaan: "",
          nama_petugas: "",
          alasan_penundaan: "",
          keterangan: "",
          template_catatan: "",
        }));
        setBaFile(null);
        setFeedback({
          type: "success",
          text: `${LABEL_KATEGORI[baForm.kategori_dokumen]} berhasil disimpan.`,
        });
        await fetchDetail();
      },
    });
  };

  const handleConfirmVerifSubmit = (e) => {
    e.preventDefault();
    setFeedback(null);
    if (!verifForm.sumber_pemeriksaan.trim()) {
      setFeedback({ type: "error", text: "Sumber pemeriksaan wajib diisi." });
      return;
    }
    setPendingConfirm({
      title: "Konfirmasi Verifikasi Pembayaran",
      message: `Perbarui status pembayaran pelanggan menjadi "${LABEL_PEMBAYARAN[verifForm.status_sesudahnya]}" berdasarkan pemeriksaan dari "${verifForm.sumber_pemeriksaan}"?`,
      action: async () => {
        await verifikasiPembayaranTindakLanjut(id, verifForm);
        setVerifForm((prev) => ({
          ...prev,
          nomor_bukti: "",
          keterangan: "",
          tandai_selesai: false,
        }));
        setFeedback({
          type: "success",
          text: "Hasil verifikasi pembayaran berhasil dicatat.",
        });
        await fetchDetail();
      },
    });
  };

  const runConfirmedAction = async () => {
    if (!pendingConfirm) return;
    setSubmitting(true);
    try {
      await pendingConfirm.action();
      setPendingConfirm(null);
    } catch (err) {
      setFeedback({ type: "error", text: err.message || "Gagal memproses tindakan." });
      setPendingConfirm(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadPdf = async (doc) => {
    try {
      await downloadBlobFromApi(
        `/tindak-lanjut/dokumen/${doc.id}/pdf`,
        `${doc.kategori_dokumen}_${doc.no_pelanggan}.pdf`,
      );
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  const handleDownloadLampiran = async (doc) => {
    try {
      await downloadBlobFromApi(
        `/tindak-lanjut/dokumen/${doc.id}/lampiran`,
        doc.lampiran_nama_asli || `lampiran_${doc.id}`,
      );
    } catch (err) {
      setFeedback({ type: "error", text: err.message });
    }
  };

  if (loading) {
    return (
      <>
        <div className="page-content min-h-[calc(100vh-80px)] flex flex-col items-center justify-center gap-3">
          <Loader2 size={28} className="text-blue-600 animate-spin" />
          <p className="text-sm text-slate-400">Memuat detail tindak lanjut...</p>
        </div>
      </>
    );
  }

  if (error || !detail?.item) {
    return (
      <>
        <div className="page-content py-8">
          <div className="bg-white border border-red-200 rounded-2xl p-6 text-center space-y-3">
            <AlertCircle size={28} className="text-red-500 mx-auto" />
            <p className="text-sm font-semibold text-red-700">{error || "Data tidak ditemukan."}</p>
            <button
              type="button"
              onClick={() => navigate("/tindak-lanjut")}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-slate-100 text-slate-700"
            >
              <ArrowLeft size={14} /> Kembali ke Tindak Lanjut Pelanggan
            </button>
          </div>
        </div>
      </>
    );
  }

  const { item, riwayatPengiriman, dokumen, verifikasiPembayaran, timeline } = detail;
  const spDocs = (dokumen || []).filter((d) => ["sp1", "sp2", "sp3"].includes(d.kategori_dokumen));
  const pemutusanDocs = (dokumen || []).filter((d) =>
    ["surat_pemutusan_sementara", "berita_acara"].includes(d.kategori_dokumen),
  );

  return (
    <>
      <div className="page-content space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <button
            type="button"
            onClick={() => navigate("/tindak-lanjut")}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-[12.5px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 shadow-xs"
          >
            <ArrowLeft size={14} />
            Kembali ke Tindak Lanjut Pelanggan
          </button>

          <div className="text-[12px] text-slate-500">
            Kandidat Klasifikasi:{" "}
            <span className="font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
              {item.klasifikasi_kandidat?.label || "-"}
            </span>
          </div>
        </div>

        {/* Kartu Ringkasan Pelanggan */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-start justify-between flex-wrap gap-4 pb-5 border-b border-slate-100">
            <div>
              <div className="text-[11.5px] font-mono text-slate-400 flex items-center gap-2 flex-wrap">
                <span>
                  No. Pelanggan: {item.no_pelanggan} • ID: {item.id_pelanggan || "-"}
                </span>
                {Number(item.episode_ke || 1) > 1 && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 text-[10.5px] font-semibold">
                    Episode {item.episode_ke}
                  </span>
                )}
              </div>
              <h2 className="font-judul text-[20px] font-bold text-slate-900 mt-0.5">
                {item.nama}
              </h2>
              <p className="text-[13px] text-slate-500 mt-0.5">{item.alamat || "-"}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-slate-50 border border-slate-200 text-slate-700">
                Pembayaran: {LABEL_PEMBAYARAN[item.status_pembayaran] || "Belum Diverifikasi"}
              </span>
              <span className="px-3 py-1 rounded-full text-[12px] font-semibold bg-blue-50 border border-blue-200 text-blue-700">
                Tindak Lanjut: {LABEL_TINDAK_LANJUT[item.status_tindak_lanjut] || item.status_tindak_lanjut}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-5">
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">No. WhatsApp</div>
              <div className="text-[13.5px] font-mono font-semibold text-slate-800 mt-0.5">
                {item.hp || "-"}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">Tunggakan</div>
              {item.bulan_tunggakan === null && item.total_tunggakan === null ? (
                <div className="text-[13px] italic text-slate-400 mt-0.5">
                  Data belum tersedia
                </div>
              ) : (
                <div className="text-[13.5px] font-bold text-red-600 mt-0.5">
                  {item.bulan_tunggakan !== null && item.bulan_tunggakan !== undefined
                    ? `${item.bulan_tunggakan} Bulan`
                    : "Bulan belum tersedia"}{" "}
                  •{" "}
                  {item.total_tunggakan !== null && item.total_tunggakan !== undefined
                    ? `Rp ${Number(item.total_tunggakan).toLocaleString("id-ID")}`
                    : "Nominal belum tersedia"}
                </div>
              )}
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">
                Tanggal Himbauan
              </div>
              <div className="text-[13px] text-slate-700 mt-0.5">
                {formatTanggalWaktu(item.tanggal_himbauan)}
                {item.hari_setelah_himbauan !== null && item.hari_setelah_himbauan !== undefined && (
                  <span className="text-slate-400"> ({item.hari_setelah_himbauan} hari lalu)</span>
                )}
              </div>
            </div>
            <div>
              <div className="text-[11px] font-semibold text-slate-400 uppercase">Hasil WA</div>
              <div className="text-[13px] font-semibold text-slate-800 mt-0.5">
                {item.hasil_pengiriman === "berhasil"
                  ? "Berhasil (Diproses Server WA)"
                  : item.hasil_pengiriman === "gagal"
                  ? `Gagal — Belum Tersampaikan (${item.keterangan_pengiriman || "-"})`
                  : "Belum Dikirim"}
              </div>
            </div>
          </div>
        </div>

        {feedback && (
          <div
            className={`p-3.5 rounded-xl border text-[13px] flex items-center gap-2.5 ${
              feedback.type === "success"
                ? "bg-green-50 border-green-200 text-green-700"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {feedback.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{feedback.text}</span>
          </div>
        )}

        {/* Tab Navigasi Aksi */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div role="tablist" aria-label="Bagian tindak lanjut" className="flex border-b border-slate-200 overflow-x-auto bg-slate-50/70">
            {[
              { id: "sp", label: `Surat Peringatan (${spDocs.length})`, icon: FileText },
              {
                id: "pemutusan",
                label: `Pemutusan Sementara & Berita Acara (${pemutusanDocs.length})`,
                icon: ShieldAlert,
              },
              {
                id: "pembayaran",
                label: `Verifikasi Pembayaran (${verifikasiPembayaran.length})`,
                icon: CheckCircle2,
              },
              {
                id: "timeline",
                label: `Timeline & Log WA (${timeline.length})`,
                icon: History,
              },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-controls="panel-detail-tindak-lanjut"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
                    event.preventDefault();
                    const ids = ["sp", "pemutusan", "pembayaran", "timeline"];
                    const currentIndex = ids.indexOf(tab.id);
                    const nextIndex = event.key === "ArrowRight"
                      ? (currentIndex + 1) % ids.length
                      : (currentIndex - 1 + ids.length) % ids.length;
                    setActiveTab(ids[nextIndex]);
                    document.getElementById(`tab-${ids[nextIndex]}`)?.focus();
                  }}
                  className={`flex items-center gap-2 px-5 py-3.5 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    active
                      ? "border-blue-600 text-blue-600 bg-white"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Icon size={15} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div id="panel-detail-tindak-lanjut" role="tabpanel" aria-labelledby={`tab-${activeTab}`} className="p-4 sm:p-6">
            {/* TAB 1: SURAT PERINGATAN */}
            {activeTab === "sp" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleConfirmSpSubmit}
                  className="lg:col-span-5 space-y-3.5 p-5 bg-slate-50/70 border border-slate-200 rounded-2xl"
                >
                  <h2 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Catat Surat Peringatan (SP1–SP3)
                  </h2>
                  <p className="text-[11.5px] text-slate-500 leading-relaxed">
                    Penerbitan surat dicatat secara manual setelah pemeriksaan Admin (tidak otomatis berdasarkan tanggal).
                  </p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Jenis Surat *
                      </label>
                      <select
                        value={spForm.kategori_dokumen}
                        onChange={(e) => setSpForm({ ...spForm, kategori_dokumen: e.target.value })}
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      >
                        <option value="sp1">SP 1</option>
                        <option value="sp2">SP 2</option>
                        <option value="sp3">SP 3</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Nomor Surat *
                      </label>
                      <input
                        type="text"
                        value={spForm.nomor_surat}
                        onChange={(e) => setSpForm({ ...spForm, nomor_surat: e.target.value })}
                        placeholder="Contoh: 001/SP1/KM4/2026"
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Tgl Penerbitan *
                      </label>
                      <input
                        type="date"
                        value={spForm.tanggal_penerbitan}
                        onChange={(e) => setSpForm({ ...spForm, tanggal_penerbitan: e.target.value })}
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Tgl Penyampaian
                      </label>
                      <input
                        type="date"
                        value={spForm.tanggal_penyampaian}
                        onChange={(e) => setSpForm({ ...spForm, tanggal_penyampaian: e.target.value })}
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Nominal Tunggakan Terkait (Rp)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={spForm.nominal_tunggakan}
                      onChange={(e) => setSpForm({ ...spForm, nominal_tunggakan: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Isi Surat / Template Khusus (Opsional untuk PDF)
                    </label>
                    <textarea
                      rows={2}
                      value={spForm.template_catatan}
                      onChange={(e) => setSpForm({ ...spForm, template_catatan: e.target.value })}
                      placeholder="Kosongkan untuk menggunakan template baku PDAM..."
                      className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Keterangan Admin
                    </label>
                    <textarea
                      rows={2}
                      value={spForm.keterangan}
                      onChange={(e) => setSpForm({ ...spForm, keterangan: e.target.value })}
                      placeholder="Catatan tambahan..."
                      className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                  >
                    Simpan Surat Peringatan
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  <h3 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Riwayat Penerbitan Surat Peringatan
                  </h3>
                  {spDocs.length === 0 ? (
                    <div className="p-8 border border-dashed border-slate-200 rounded-2xl text-center text-sm text-slate-400">
                      Belum ada Surat Peringatan yang dicatat untuk pelanggan ini.
                    </div>
                  ) : (
                    spDocs.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-4 border border-slate-200 rounded-2xl flex items-start justify-between gap-4 flex-wrap"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                              {doc.kategori_dokumen.toUpperCase()}
                            </span>
                            <span className="font-mono text-[13px] font-bold text-slate-900">
                              {doc.nomor_surat}
                            </span>
                          </div>
                          <div className="text-[12px] text-slate-500">
                            Terbit: {doc.tanggal_penerbitan}
                            {doc.tanggal_penyampaian ? ` • Disampaikan: ${doc.tanggal_penyampaian}` : ""}
                            {" • "}Tunggakan:{" "}
                            {doc.nominal_tunggakan !== null && doc.nominal_tunggakan !== undefined
                              ? `Rp ${Number(doc.nominal_tunggakan).toLocaleString("id-ID")}`
                              : "Data belum tersedia"}
                          </div>
                          {doc.keterangan && (
                            <p className="text-[12.5px] text-slate-600">{doc.keterangan}</p>
                          )}
                          <div className="text-[11px] text-slate-400">
                            Dicatat oleh: {doc.admin_pencatat}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(doc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100"
                        >
                          <Download size={13} />
                          Unduh PDF
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: PEMUTUSAN SEMENTARA & BERITA ACARA */}
            {activeTab === "pemutusan" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleConfirmBaSubmit}
                  className="lg:col-span-5 space-y-3.5 p-5 bg-slate-50/70 border border-slate-200 rounded-2xl"
                >
                  <h2 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Catat Pemutusan Sementara / Berita Acara
                  </h2>
                  <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl text-[11.5px] text-amber-800">
                    Website hanya mendokumentasikan catatan &amp; Berita Acara tindakan lapangan petugas PDAM (tidak memutus sambungan secara otomatis dan tidak mencakup pemutusan permanen).
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Jenis Pencatatan *
                    </label>
                    <select
                      value={baForm.kategori_dokumen}
                      onChange={(e) => setBaForm({ ...baForm, kategori_dokumen: e.target.value })}
                      className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                    >
                      <option value="surat_pemutusan_sementara">
                        Surat Pemberitahuan Pemutusan Sementara
                      </option>
                      <option value="berita_acara">Berita Acara Tindakan Lapangan</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        {baForm.kategori_dokumen === "berita_acara"
                          ? "Nomor Berita Acara *"
                          : "Nomor Surat *"}
                      </label>
                      <input
                        type="text"
                        value={
                          baForm.kategori_dokumen === "berita_acara"
                            ? baForm.nomor_berita_acara
                            : baForm.nomor_surat
                        }
                        onChange={(e) =>
                          baForm.kategori_dokumen === "berita_acara"
                            ? setBaForm({ ...baForm, nomor_berita_acara: e.target.value })
                            : setBaForm({ ...baForm, nomor_surat: e.target.value })
                        }
                        placeholder="Nomor dokumen..."
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        No. Surat Perintah
                      </label>
                      <input
                        type="text"
                        value={baForm.nomor_surat_perintah}
                        onChange={(e) =>
                          setBaForm({ ...baForm, nomor_surat_perintah: e.target.value })
                        }
                        placeholder="Opsional..."
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Tgl Surat / BA *
                      </label>
                      <input
                        type="date"
                        value={baForm.tanggal_penerbitan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, tanggal_penerbitan: e.target.value })
                        }
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Tgl Pelaksanaan
                      </label>
                      <input
                        type="date"
                        value={baForm.tanggal_pelaksanaan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, tanggal_pelaksanaan: e.target.value })
                        }
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Nama Petugas
                      </label>
                      <input
                        type="text"
                        value={baForm.nama_petugas}
                        onChange={(e) => setBaForm({ ...baForm, nama_petugas: e.target.value })}
                        placeholder="Identitas petugas..."
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Status Pelaksanaan
                      </label>
                      <select
                        value={baForm.status_pelaksanaan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, status_pelaksanaan: e.target.value })
                        }
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      >
                        {Object.entries(LABEL_PELAKSANAAN).map(([k, lbl]) => (
                          <option key={k} value={k}>
                            {lbl}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {baForm.status_pelaksanaan === "dibatalkan_ditunda" && (
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Alasan Dibatalkan / Ditunda *
                      </label>
                      <textarea
                        rows={2}
                        value={baForm.alasan_penundaan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, alasan_penundaan: e.target.value })
                        }
                        className="w-full px-3 py-2 text-[12.5px] bg-amber-50/40 border border-amber-300 rounded-xl"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Lampiran Hasil Pemindaian (PDF/JPG/PNG, Maks 5MB)
                    </label>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setBaFile(e.target.files?.[0] || null)}
                      className="w-full text-[12px] text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Keterangan Tindakan
                    </label>
                    <textarea
                      rows={2}
                      value={baForm.keterangan}
                      onChange={(e) => setBaForm({ ...baForm, keterangan: e.target.value })}
                      className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                  >
                    Simpan Dokumen &amp; Berita Acara
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  <h3 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Daftar Surat Pemutusan Sementara &amp; Berita Acara
                  </h3>
                  {pemutusanDocs.length === 0 ? (
                    <div className="p-8 border border-dashed border-slate-200 rounded-2xl text-center text-sm text-slate-400">
                      Belum ada catatan pemutusan sementara atau Berita Acara.
                    </div>
                  ) : (
                    pemutusanDocs.map((doc) => (
                      <div key={doc.id} className="p-4 border border-slate-200 rounded-2xl space-y-2.5">
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                {LABEL_KATEGORI[doc.kategori_dokumen]}
                              </span>
                              <span className="font-mono text-[13px] font-bold text-slate-900">
                                {doc.nomor_berita_acara || doc.nomor_surat}
                              </span>
                            </div>
                            <div className="text-[12px] text-slate-500 mt-1">
                              Tgl Dokumen: {doc.tanggal_penerbitan}
                              {doc.tanggal_pelaksanaan ? ` • Pelaksanaan: ${doc.tanggal_pelaksanaan}` : ""}
                              {doc.nomor_surat_perintah ? ` • Surat Perintah: ${doc.nomor_surat_perintah}` : ""}
                            </div>
                            <div className="text-[12px] text-slate-600 mt-0.5">
                              Status:{" "}
                              <span className="font-semibold">
                                {LABEL_PELAKSANAAN[doc.status_pelaksanaan] || doc.status_pelaksanaan || "-"}
                              </span>
                              {doc.nama_petugas ? ` • Petugas: ${doc.nama_petugas}` : ""}
                            </div>
                            {doc.alasan_penundaan && (
                              <div className="text-[12px] text-amber-700 mt-0.5">
                                Alasan: {doc.alasan_penundaan}
                              </div>
                            )}
                            {doc.keterangan && (
                              <p className="text-[12.5px] text-slate-600 mt-1">{doc.keterangan}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setEditDoc(doc)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200"
                            >
                              <Edit3 size={12} />
                              Ubah Status
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadPdf(doc)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100"
                            >
                              <Download size={12} />
                              PDF
                            </button>
                            {doc.lampiran_path && (
                              <button
                                type="button"
                                onClick={() => handleDownloadLampiran(doc)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11.5px] font-semibold text-green-700 bg-green-50 border border-green-200 hover:bg-green-100"
                              >
                                <Paperclip size={12} />
                                Lampiran
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: VERIFIKASI STATUS PEMBAYARAN */}
            {activeTab === "pembayaran" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleConfirmVerifSubmit}
                  className="lg:col-span-5 space-y-3.5 p-5 bg-slate-50/70 border border-slate-200 rounded-2xl"
                >
                  <h2 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Verifikasi Pembayaran Manual (Admin)
                  </h2>
                  <div className="p-2.5 bg-blue-50 border border-blue-200 rounded-xl text-[11.5px] text-blue-800">
                    Status pembayaran tidak pernah berubah otomatis dari pesan WhatsApp atau file Excel. Ubah status hanya setelah memeriksa sumber resmi PDAM.
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Hasil Pemeriksaan Status Pembayaran *
                    </label>
                    <select
                      value={verifForm.status_sesudahnya}
                      onChange={(e) =>
                        setVerifForm({
                          ...verifForm,
                          status_sesudahnya: e.target.value,
                          tandai_selesai:
                            e.target.value === "lunas_terverifikasi"
                              ? verifForm.tandai_selesai
                              : false,
                        })
                      }
                      className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                    >
                      <option value="belum_diverifikasi">Belum Diverifikasi</option>
                      <option value="masih_menunggak">Masih Menunggak</option>
                      <option value="lunas_terverifikasi">Lunas Terverifikasi</option>
                      <option value="perlu_klarifikasi">
                        Menunggu Pemeriksaan / Perlu Klarifikasi
                      </option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Tanggal Pemeriksaan *
                      </label>
                      <input
                        type="date"
                        value={verifForm.tanggal_pemeriksaan}
                        onChange={(e) =>
                          setVerifForm({ ...verifForm, tanggal_pemeriksaan: e.target.value })
                        }
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                        Nomor Bukti / Referensi
                      </label>
                      <input
                        type="text"
                        value={verifForm.nomor_bukti}
                        onChange={(e) => setVerifForm({ ...verifForm, nomor_bukti: e.target.value })}
                        placeholder="No. kwitansi/referensi..."
                        className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Sumber Pemeriksaan Resmi *
                    </label>
                    <input
                      type="text"
                      value={verifForm.sumber_pemeriksaan}
                      onChange={(e) =>
                        setVerifForm({ ...verifForm, sumber_pemeriksaan: e.target.value })
                      }
                      placeholder="Contoh: Loket Kasir Unit KM IV / Sistem Billing"
                      className="w-full px-3 py-2 text-[13px] bg-white border border-slate-200 rounded-xl"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                      Keterangan Tambahan
                    </label>
                    <textarea
                      rows={2}
                      value={verifForm.keterangan}
                      onChange={(e) => setVerifForm({ ...verifForm, keterangan: e.target.value })}
                      className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl"
                    />
                  </div>

                  {verifForm.status_sesudahnya === "lunas_terverifikasi" && (
                    <label className="flex items-center gap-2 text-[12.5px] text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={verifForm.tandai_selesai}
                        onChange={(e) =>
                          setVerifForm({ ...verifForm, tandai_selesai: e.target.checked })
                        }
                        className="rounded border-slate-300 text-blue-600"
                      />
                      Tandai proses tindak lanjut ini sebagai Selesai
                    </label>
                  )}

                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-xl text-[13px] font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
                  >
                    Simpan Verifikasi Pembayaran
                  </button>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  <h3 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Riwayat Pemeriksaan Pembayaran
                  </h3>
                  {verifikasiPembayaran.length === 0 ? (
                    <div className="p-8 border border-dashed border-slate-200 rounded-2xl text-center text-sm text-slate-400">
                      Belum pernah dilakukan verifikasi pembayaran. Status saat ini tetap{" "}
                      <span className="font-semibold text-slate-600">Belum Diverifikasi</span>.
                    </div>
                  ) : (
                    verifikasiPembayaran.map((v) => (
                      <div key={v.id} className="p-4 border border-slate-200 rounded-2xl space-y-1">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="font-semibold text-[13px] text-slate-900">
                            {LABEL_PEMBAYARAN[v.status_sesudahnya] || v.status_sesudahnya}
                          </span>
                          <span className="text-[11.5px] text-slate-400">
                            {formatTanggalWaktu(v.tanggal_pemeriksaan)}
                          </span>
                        </div>
                        <div className="text-[12px] text-slate-600">
                          Sumber: {v.sumber_pemeriksaan}
                          {v.nomor_bukti ? ` • No. Bukti: ${v.nomor_bukti}` : ""}
                        </div>
                        {v.keterangan && (
                          <p className="text-[12px] text-slate-500">{v.keterangan}</p>
                        )}
                        <div className="text-[11px] text-slate-400">
                          Verifikator: {v.admin_verifikator}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: TIMELINE KRONOLOGIS & LOG WHATSAPP */}
            {activeTab === "timeline" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-7 space-y-3">
                  <h2 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Timeline Riwayat Tindakan (Kronologis Nyata)
                  </h2>
                  {timeline.length === 0 ? (
                    <div className="p-8 border border-dashed border-slate-200 rounded-2xl text-center text-sm text-slate-400">
                      Belum ada aktivitas yang tercatat.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {timeline.map((act) => (
                        <div
                          key={act.id}
                          className="p-4 border border-slate-200 rounded-2xl flex items-start gap-3"
                        >
                          <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                            <Clock size={15} className="text-blue-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <span className="text-[12.5px] font-bold text-slate-900">
                                {act.jenis_aktivitas.replace(/_/g, " ")}
                              </span>
                              <span className="text-[11px] text-slate-400">
                                {formatTanggalWaktu(act.tanggal_aktivitas)}
                              </span>
                            </div>
                            {act.keterangan && (
                              <p className="text-[12.5px] text-slate-600 mt-1">{act.keterangan}</p>
                            )}
                            <div className="text-[11px] text-slate-400 mt-1">
                              Oleh: {act.pelaku}
                              {act.referensi_dokumen ? ` • Ref: ${act.referensi_dokumen}` : ""}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="lg:col-span-5 space-y-3">
                  <h2 className="font-judul text-[14.5px] font-bold text-slate-900">
                    Riwayat Pengiriman WhatsApp ({riwayatPengiriman.length})
                  </h2>
                  {riwayatPengiriman.length === 0 ? (
                    <div className="p-8 border border-dashed border-slate-200 rounded-2xl text-center text-sm text-slate-400">
                      Belum ada percobaan pengiriman WhatsApp tercatat.
                    </div>
                  ) : (
                    riwayatPengiriman.map((k) => (
                      <div key={k.id} className="p-3.5 border border-slate-200 rounded-xl space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold">
                            <Send size={12} className="text-blue-600" />
                            {k.status === "berhasil" ? "Berhasil (Server WA)" : "Gagal"}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {formatTanggalWaktu(k.tanggal)}
                          </span>
                        </div>
                        <div className="text-[11.5px] font-mono text-slate-500">
                          Tujuan: {k.hp || "-"}
                        </div>
                        {k.keterangan_gagal && (
                          <div className="text-[11.5px] text-red-600">{k.keterangan_gagal}</div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {pendingConfirm && (
        <ConfirmModal
          title={pendingConfirm.title}
          message={pendingConfirm.message}
          loading={submitting}
          onConfirm={runConfirmedAction}
          onCancel={() => setPendingConfirm(null)}
        />
      )}

      {editDoc && (
        <UpdatePelaksanaanModal
          dokumen={editDoc}
          onClose={() => setEditDoc(null)}
          onSaved={() => {
            setFeedback({ type: "success", text: "Status pelaksanaan berhasil diperbarui." });
            fetchDetail();
          }}
        />
      )}
    </>
  );
}
