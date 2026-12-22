import { createElement, useEffect, useState, useCallback, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getDetailTindakLanjut,
  terbitkanDokumenTindakLanjut,
  updateStatusPelaksanaanDokumen,
  verifikasiPembayaranTindakLanjut,
  downloadBlobFromApi,
} from "../services/api";
import { usePageMotion, useTabPanelMotion } from "../utils/motion";
import StatusBadge from "../components/ui/StatusBadge";
import ModalDialog from "../components/ui/ModalDialog";
import MessageBar from "../components/ui/MessageBar";
import {
  LABEL_KATEGORI_DOKUMEN,
  LABEL_PELAKSANAAN,
  LABEL_PEMBAYARAN,
} from "../utils/statusMaps";
import {
  ArrowLeft,
  FileText,
  ShieldAlert,
  CheckCircle2,
  Clock,
  Download,
  Paperclip,
  Loader2,
  Send,
  History,
  Edit3,
} from "lucide-react";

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

function ConfirmModal({ title, message, confirmLabel, loading, onConfirm, onCancel }) {
  return (
    <ModalDialog
      titleId="confirm-action-title"
      title={title}
      onClose={onCancel}
      disableClose={loading}
      maxWidthClass="max-w-md"
      zIndexClass="z-[220]"
    >
      <div className="p-6">
        <p className="text-[13.5px] leading-relaxed text-[#334155]">{message}</p>
      </div>
      <div className="flex items-center justify-end gap-2.5 border-t border-[#eef0f6] bg-[#f9fafc] px-6 py-4">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="pm-btn pm-btn-secondary"
        >
          Batal
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="pm-btn pm-btn-primary"
        >
          {loading && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
          {confirmLabel || "Ya, Simpan"}
        </button>
      </div>
    </ModalDialog>
  );
}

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
    <ModalDialog
      titleId="update-document-title"
      title={`Perbarui Status (${dokumen.nomor_surat})`}
      onClose={onClose}
      disableClose={saving}
      maxWidthClass="max-w-lg"
      zIndexClass="z-[210]"
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-4 p-6">
          {err && <MessageBar tone="danger">{err}</MessageBar>}

          <div>
            <label htmlFor="upd-status-pelaksanaan" className="pm-label">
              Status Pelaksanaan
            </label>
            <select
              id="upd-status-pelaksanaan"
              value={statusPelaksanaan}
              onChange={(e) => setStatusPelaksanaan(e.target.value)}
              className="pm-input"
            >
              {Object.entries(LABEL_PELAKSANAAN).map(([k, lbl]) => (
                <option key={k} value={k}>
                  {lbl}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="upd-tgl-pelaksanaan" className="pm-label">
                Tanggal Pelaksanaan
              </label>
              <input
                id="upd-tgl-pelaksanaan"
                type="date"
                value={tanggalPelaksanaan}
                onChange={(e) => setTanggalPelaksanaan(e.target.value)}
                className="pm-input"
              />
            </div>
            <div>
              <label htmlFor="upd-nama-petugas" className="pm-label">
                Nama Petugas Lapangan
              </label>
              <input
                id="upd-nama-petugas"
                type="text"
                value={namaPetugas}
                onChange={(e) => setNamaPetugas(e.target.value)}
                placeholder="Nama petugas..."
                className="pm-input"
              />
            </div>
          </div>

          {statusPelaksanaan === "dibatalkan_ditunda" && (
            <div>
              <label htmlFor="upd-alasan-penundaan" className="pm-label">
                Alasan Pembatalan / Penundaan *
              </label>
              <textarea
                id="upd-alasan-penundaan"
                rows={2}
                value={alasanPenundaan}
                onChange={(e) => setAlasanPenundaan(e.target.value)}
                className="pm-textarea border-[#f59e0b] bg-[#fffbeb]/50"
                required
              />
            </div>
          )}

          <div>
            <label htmlFor="upd-keterangan" className="pm-label">
              Keterangan Tindakan
            </label>
            <textarea
              id="upd-keterangan"
              rows={2}
              value={keterangan}
              onChange={(e) => setKeterangan(e.target.value)}
              className="pm-textarea"
            />
          </div>

          <div>
            <label htmlFor="upd-lampiran" className="pm-label">
              Unggah / Ganti Lampiran Berita Acara (PDF/JPG/PNG, Maks 5MB)
            </label>
            <input
              id="upd-lampiran"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="block w-full text-[12.5px] text-[#64748b] file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-[#d3d8e6] file:bg-[#f9fafc] file:px-3.5 file:py-2 file:text-[12.5px] file:font-medium file:text-[#111827] hover:file:bg-[#eff1f7]"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2.5 border-t border-[#eef0f6] bg-[#f9fafc] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="pm-btn pm-btn-secondary"
          >
            Batal
          </button>
          <button type="submit" disabled={saving} className="pm-btn pm-btn-primary">
            {saving ? "Menyimpan..." : "Simpan Status"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

export default function DetailTindakLanjut() {
  const { id } = useParams();
  const navigate = useNavigate();
  const scopeRef = useRef(null);
  const panelRef = useRef(null);

  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [activeTab, setActiveTab] = useState("sp");

  const [spForm, setSpForm] = useState({
    kategori_dokumen: "sp1",
    nomor_surat: "",
    tanggal_penerbitan: getTodayIso(),
    tanggal_penyampaian: "",
    nominal_tunggakan: "",
    keterangan: "",
    template_catatan: "",
  });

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

  const [verifForm, setVerifForm] = useState({
    status_sesudahnya: "masih_menunggak",
    tanggal_pemeriksaan: getTodayIso(),
    sumber_pemeriksaan: "Loket Kasir Unit KM IV",
    nomor_bukti: "",
    keterangan: "",
    tandai_selesai: false,
  });

  const [pendingConfirm, setPendingConfirm] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [editDoc, setEditDoc] = useState(null);

  usePageMotion(scopeRef, { key: `detail-${id}`, enabled: !loading && Boolean(detail) });
  useTabPanelMotion(panelRef, activeTab);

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
      title: `Konfirmasi Pencatatan ${LABEL_KATEGORI_DOKUMEN[baForm.kategori_dokumen]}`,
      message: `Simpan pencatatan ${LABEL_KATEGORI_DOKUMEN[baForm.kategori_dokumen]} (${nomorUtama}) dengan status pelaksanaan "${LABEL_PELAKSANAAN[baForm.status_pelaksanaan]}"?`,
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
          text: `${LABEL_KATEGORI_DOKUMEN[baForm.kategori_dokumen]} berhasil disimpan.`,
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
      <div className="page-content flex min-h-[280px] flex-col items-center justify-center gap-3">
        <Loader2 size={24} className="animate-spin text-[#4f46e5]" aria-hidden="true" />
        <p className="text-[13.5px] text-[#64748b]">Memuat detail tindak lanjut...</p>
      </div>
    );
  }

  if (error || !detail?.item) {
    return (
      <div className="page-content py-6">
        <MessageBar
          tone="danger"
          actions={
            <button
              type="button"
              onClick={() => navigate("/tindak-lanjut")}
              className="pm-btn pm-btn-secondary pm-btn-sm"
            >
              <ArrowLeft size={14} aria-hidden="true" /> Kembali ke Tindak Lanjut
            </button>
          }
        >
          {error || "Data episode tindak lanjut tidak ditemukan."}
        </MessageBar>
      </div>
    );
  }

  const { item, riwayatPengiriman, dokumen, verifikasiPembayaran, timeline } = detail;
  const spDocs = (dokumen || []).filter((d) => ["sp1", "sp2", "sp3"].includes(d.kategori_dokumen));
  const pemutusanDocs = (dokumen || []).filter((d) =>
    ["surat_pemutusan_sementara", "berita_acara"].includes(d.kategori_dokumen),
  );

  const tabs = [
    { id: "sp", label: `Surat Peringatan (${spDocs.length})`, icon: FileText },
    {
      id: "pemutusan",
      label: `Pemutusan & Berita Acara (${pemutusanDocs.length})`,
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
  ];

  return (
    <>
      <div ref={scopeRef} className="page-content space-y-6">
        {/* Customer & Episode Dossier Card */}
        <section
          data-anim="card"
          className="pm-card overflow-hidden"
          aria-labelledby="dossier-customer-name"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#eef0f6] p-6">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 font-mono text-[12px] text-[#64748b] tabular-nums">
                <span>
                  No. Pelanggan: <strong className="font-semibold text-[#111827]">{item.no_pelanggan}</strong>
                </span>
                <span aria-hidden="true" className="text-[#cbd5e1]">•</span>
                <span>ID: {item.id_pelanggan || "-"}</span>
                {Number(item.episode_ke || 1) > 1 && (
                  <span className="rounded-full border border-[#c7d2fe] bg-[#eef2ff] px-2.5 py-0.5 text-[11px] font-medium text-[#3730a3]">
                    Episode {item.episode_ke}
                  </span>
                )}
              </div>
              <h2
                id="dossier-customer-name"
                className="mt-1.5 text-[22px] font-semibold tracking-tight text-[#111827]"
              >
                {item.nama}
              </h2>
              <p className="mt-0.5 text-[13.5px] text-[#64748b]">{item.alamat || "-"}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge
                type="kandidat"
                value={item.klasifikasi_kandidat?.kode}
                customLabel={item.klasifikasi_kandidat?.label || "-"}
              />
              <StatusBadge type="pembayaran" value={item.status_pembayaran} />
              <StatusBadge type="tindakLanjutFull" value={item.status_tindak_lanjut} />
            </div>
          </div>

          {/* 4-column soft snapshot strip */}
          <dl className="grid grid-cols-1 bg-[#f9fafc] sm:grid-cols-2 lg:grid-cols-4">
            <div className="border-b border-[#eef0f6] px-6 py-4 sm:border-r lg:border-b-0">
              <dt className="text-[12px] font-medium text-[#64748b]">No. WhatsApp</dt>
              <dd className="mt-1 font-mono text-[14px] font-semibold text-[#111827] tabular-nums">
                {item.hp || "-"}
              </dd>
            </div>
            <div className="border-b border-[#eef0f6] px-6 py-4 lg:border-b-0 lg:border-r">
              <dt className="text-[12px] font-medium text-[#64748b]">Tunggakan (Snapshot)</dt>
              <dd className="mt-1 text-[14px] font-semibold text-[#be123c] tabular-nums">
                {item.bulan_tunggakan === null && item.total_tunggakan === null ? (
                  <span className="font-normal italic text-[#6b7280]">Data belum tersedia</span>
                ) : (
                  <>
                    {item.bulan_tunggakan !== null && item.bulan_tunggakan !== undefined
                      ? `${item.bulan_tunggakan} Bulan`
                      : "Bulan belum tersedia"}{" "}
                    ·{" "}
                    {item.total_tunggakan !== null && item.total_tunggakan !== undefined
                      ? `Rp ${Number(item.total_tunggakan).toLocaleString("id-ID")}`
                      : "Nominal belum tersedia"}
                  </>
                )}
              </dd>
            </div>
            <div className="border-b border-[#eef0f6] px-6 py-4 sm:border-b-0 sm:border-r">
              <dt className="text-[12px] font-medium text-[#64748b]">Tanggal Himbauan</dt>
              <dd className="mt-1 text-[13.5px] font-medium text-[#111827] tabular-nums">
                {formatTanggalWaktu(item.tanggal_himbauan)}
                {item.hari_setelah_himbauan !== null && item.hari_setelah_himbauan !== undefined && (
                  <span className="font-normal text-[#64748b]">
                    {" "}({item.hari_setelah_himbauan} hari lalu)
                  </span>
                )}
              </dd>
            </div>
            <div className="px-6 py-4">
              <dt className="text-[12px] font-medium text-[#64748b]">Hasil WA</dt>
              <dd className="mt-1">
                <StatusBadge type="hasilWaDetail" value={item.hasil_pengiriman} />
                {item.hasil_pengiriman === "gagal" && item.keterangan_pengiriman && (
                  <p className="mt-1 text-[12px] text-[#be123c]">{item.keterangan_pengiriman}</p>
                )}
              </dd>
            </div>
          </dl>
        </section>

        {feedback && (
          <MessageBar
            tone={feedback.type === "success" ? "success" : "danger"}
            onDismiss={() => setFeedback(null)}
          >
            {feedback.text}
          </MessageBar>
        )}

        {/* Segmented Tabs & 5/7 Workspace */}
        <section data-anim="panel" className="pm-card overflow-hidden">
          <div className="overflow-x-auto border-b border-[#eef0f6] px-4 py-3.5 sm:px-6">
            <div
              role="tablist"
              aria-label="Bagian tindak lanjut"
              className="pm-tabs"
            >
              {tabs.map((tab) => {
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
                      const ids = tabs.map((t) => t.id);
                      const currentIndex = ids.indexOf(tab.id);
                      let nextIndex = null;
                      if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % ids.length;
                      else if (event.key === "ArrowLeft") {
                        nextIndex = (currentIndex - 1 + ids.length) % ids.length;
                      } else if (event.key === "Home") nextIndex = 0;
                      else if (event.key === "End") nextIndex = ids.length - 1;
                      if (nextIndex === null) return;
                      event.preventDefault();
                      setActiveTab(ids[nextIndex]);
                      document.getElementById(`tab-${ids[nextIndex]}`)?.focus();
                    }}
                    className="pm-tab"
                  >
                    {createElement(tab.icon, { size: 15, "aria-hidden": true })}
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            ref={panelRef}
            id="panel-detail-tindak-lanjut"
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            className="p-5 sm:p-6"
          >
            {/* TAB 1: SURAT PERINGATAN */}
            {activeTab === "sp" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleConfirmSpSubmit}
                  className="space-y-4 rounded-[14px] border border-[#e6e9f2] bg-[#f9fafc] p-5 sm:p-6 lg:col-span-5"
                >
                  <div>
                    <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                      Catat Surat Peringatan (SP1–SP3)
                    </h2>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-[#64748b]">
                      Penerbitan surat dicatat secara manual setelah pemeriksaan Admin (tidak otomatis berdasarkan tanggal).
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="sp-jenis" className="pm-label">
                        Jenis Surat *
                      </label>
                      <select
                        id="sp-jenis"
                        value={spForm.kategori_dokumen}
                        onChange={(e) => setSpForm({ ...spForm, kategori_dokumen: e.target.value })}
                        className="pm-input"
                      >
                        <option value="sp1">SP 1</option>
                        <option value="sp2">SP 2</option>
                        <option value="sp3">SP 3</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor="sp-nomor" className="pm-label">
                        Nomor Surat *
                      </label>
                      <input
                        id="sp-nomor"
                        type="text"
                        value={spForm.nomor_surat}
                        onChange={(e) => setSpForm({ ...spForm, nomor_surat: e.target.value })}
                        placeholder="001/SP1/KM4/2026"
                        className="pm-input font-mono text-[12.5px]"
                        required
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="sp-tgl-terbit" className="pm-label">
                        Tgl Penerbitan *
                      </label>
                      <input
                        id="sp-tgl-terbit"
                        type="date"
                        value={spForm.tanggal_penerbitan}
                        onChange={(e) => setSpForm({ ...spForm, tanggal_penerbitan: e.target.value })}
                        className="pm-input"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="sp-tgl-sampai" className="pm-label">
                        Tgl Penyampaian
                      </label>
                      <input
                        id="sp-tgl-sampai"
                        type="date"
                        value={spForm.tanggal_penyampaian}
                        onChange={(e) => setSpForm({ ...spForm, tanggal_penyampaian: e.target.value })}
                        className="pm-input"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="sp-nominal" className="pm-label">
                      Nominal Tunggakan Terkait (Rp)
                    </label>
                    <input
                      id="sp-nominal"
                      type="number"
                      min="0"
                      value={spForm.nominal_tunggakan}
                      onChange={(e) => setSpForm({ ...spForm, nominal_tunggakan: e.target.value })}
                      className="pm-input tabular-nums"
                    />
                  </div>

                  <div>
                    <label htmlFor="sp-template" className="pm-label">
                      Isi Surat / Template Khusus (Opsional untuk PDF)
                    </label>
                    <textarea
                      id="sp-template"
                      rows={2}
                      value={spForm.template_catatan}
                      onChange={(e) => setSpForm({ ...spForm, template_catatan: e.target.value })}
                      placeholder="Kosongkan untuk menggunakan template baku PDAM..."
                      className="pm-textarea"
                    />
                  </div>

                  <div>
                    <label htmlFor="sp-keterangan" className="pm-label">
                      Keterangan Admin
                    </label>
                    <textarea
                      id="sp-keterangan"
                      rows={2}
                      value={spForm.keterangan}
                      onChange={(e) => setSpForm({ ...spForm, keterangan: e.target.value })}
                      placeholder="Catatan tambahan..."
                      className="pm-textarea"
                    />
                  </div>

                  <button type="submit" className="pm-btn pm-btn-primary w-full">
                    Simpan Surat Peringatan
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h3 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                    Riwayat Penerbitan Surat Peringatan
                  </h3>
                  {spDocs.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[#d3d8e6] bg-[#f9fafc] p-10 text-center text-[13.5px] text-[#64748b]">
                      Belum ada Surat Peringatan yang dicatat untuk pelanggan ini.
                    </div>
                  ) : (
                    spDocs.map((doc) => (
                      <article
                        key={doc.id}
                        className="flex flex-wrap items-start justify-between gap-4 rounded-[14px] border border-[#e6e9f2] bg-white p-5 shadow-[var(--pm-shadow-xs)]"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <StatusBadge type="tindakLanjut" value={doc.kategori_dokumen} />
                            <span className="font-mono text-[13.5px] font-semibold text-[#111827] tabular-nums">
                              {doc.nomor_surat}
                            </span>
                          </div>
                          <div className="text-[12.5px] text-[#64748b] tabular-nums">
                            Terbit: {doc.tanggal_penerbitan}
                            {doc.tanggal_penyampaian ? ` · Disampaikan: ${doc.tanggal_penyampaian}` : ""}
                            {" · "}Tunggakan:{" "}
                            {doc.nominal_tunggakan !== null && doc.nominal_tunggakan !== undefined
                              ? `Rp ${Number(doc.nominal_tunggakan).toLocaleString("id-ID")}`
                              : "Data belum tersedia"}
                          </div>
                          {doc.keterangan && (
                            <p className="text-[13px] text-[#334155]">{doc.keterangan}</p>
                          )}
                          <div className="text-[12px] text-[#64748b]">
                            Dicatat oleh: {doc.admin_pencatat}
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDownloadPdf(doc)}
                          className="pm-btn pm-btn-soft pm-btn-sm"
                        >
                          <Download size={13} aria-hidden="true" />
                          Unduh PDF
                        </button>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: PEMUTUSAN SEMENTARA & BERITA ACARA */}
            {activeTab === "pemutusan" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleConfirmBaSubmit}
                  className="space-y-4 rounded-[14px] border border-[#e6e9f2] bg-[#f9fafc] p-5 sm:p-6 lg:col-span-5"
                >
                  <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                    Catat Pemutusan Sementara / Berita Acara
                  </h2>
                  <MessageBar tone="warning" className="text-[12.5px]">
                    Website hanya mendokumentasikan catatan &amp; Berita Acara tindakan lapangan petugas PDAM (tidak memutus sambungan secara otomatis dan tidak mencakup pemutusan permanen).
                  </MessageBar>

                  <div>
                    <label htmlFor="ba-jenis" className="pm-label">
                      Jenis Pencatatan *
                    </label>
                    <select
                      id="ba-jenis"
                      value={baForm.kategori_dokumen}
                      onChange={(e) => setBaForm({ ...baForm, kategori_dokumen: e.target.value })}
                      className="pm-input"
                    >
                      <option value="surat_pemutusan_sementara">
                        Surat Pemberitahuan Pemutusan Sementara
                      </option>
                      <option value="berita_acara">Berita Acara Tindakan Lapangan</option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ba-nomor-utama" className="pm-label">
                        {baForm.kategori_dokumen === "berita_acara"
                          ? "Nomor Berita Acara *"
                          : "Nomor Surat *"}
                      </label>
                      <input
                        id="ba-nomor-utama"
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
                        className="pm-input font-mono text-[12.5px]"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="ba-no-perintah" className="pm-label">
                        No. Surat Perintah
                      </label>
                      <input
                        id="ba-no-perintah"
                        type="text"
                        value={baForm.nomor_surat_perintah}
                        onChange={(e) =>
                          setBaForm({ ...baForm, nomor_surat_perintah: e.target.value })
                        }
                        placeholder="Opsional..."
                        className="pm-input font-mono text-[12.5px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ba-tgl-terbit" className="pm-label">
                        Tgl Surat / BA *
                      </label>
                      <input
                        id="ba-tgl-terbit"
                        type="date"
                        value={baForm.tanggal_penerbitan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, tanggal_penerbitan: e.target.value })
                        }
                        className="pm-input"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="ba-tgl-pelaksanaan" className="pm-label">
                        Tgl Pelaksanaan
                      </label>
                      <input
                        id="ba-tgl-pelaksanaan"
                        type="date"
                        value={baForm.tanggal_pelaksanaan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, tanggal_pelaksanaan: e.target.value })
                        }
                        className="pm-input"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="ba-petugas" className="pm-label">
                        Nama Petugas
                      </label>
                      <input
                        id="ba-petugas"
                        type="text"
                        value={baForm.nama_petugas}
                        onChange={(e) => setBaForm({ ...baForm, nama_petugas: e.target.value })}
                        placeholder="Identitas petugas..."
                        className="pm-input"
                      />
                    </div>
                    <div>
                      <label htmlFor="ba-status" className="pm-label">
                        Status Pelaksanaan
                      </label>
                      <select
                        id="ba-status"
                        value={baForm.status_pelaksanaan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, status_pelaksanaan: e.target.value })
                        }
                        className="pm-input"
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
                      <label htmlFor="ba-alasan" className="pm-label">
                        Alasan Dibatalkan / Ditunda *
                      </label>
                      <textarea
                        id="ba-alasan"
                        rows={2}
                        value={baForm.alasan_penundaan}
                        onChange={(e) =>
                          setBaForm({ ...baForm, alasan_penundaan: e.target.value })
                        }
                        className="pm-textarea border-[#f59e0b] bg-[#fffbeb]/50"
                        required
                      />
                    </div>
                  )}

                  <div>
                    <label htmlFor="ba-lampiran" className="pm-label">
                      Lampiran Hasil Pemindaian (PDF/JPG/PNG, Maks 5MB)
                    </label>
                    <input
                      id="ba-lampiran"
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      onChange={(e) => setBaFile(e.target.files?.[0] || null)}
                      className="block w-full text-[12.5px] text-[#64748b] file:mr-3 file:cursor-pointer file:rounded-lg file:border file:border-[#d3d8e6] file:bg-white file:px-3.5 file:py-2 file:text-[12.5px] file:font-medium file:text-[#111827] hover:file:bg-[#eff1f7]"
                    />
                  </div>

                  <div>
                    <label htmlFor="ba-keterangan" className="pm-label">
                      Keterangan Tindakan
                    </label>
                    <textarea
                      id="ba-keterangan"
                      rows={2}
                      value={baForm.keterangan}
                      onChange={(e) => setBaForm({ ...baForm, keterangan: e.target.value })}
                      className="pm-textarea"
                    />
                  </div>

                  <button type="submit" className="pm-btn pm-btn-primary w-full">
                    Simpan Dokumen &amp; Berita Acara
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h3 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                    Daftar Surat Pemutusan Sementara &amp; Berita Acara
                  </h3>
                  {pemutusanDocs.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[#d3d8e6] bg-[#f9fafc] p-10 text-center text-[13.5px] text-[#64748b]">
                      Belum ada catatan pemutusan sementara atau Berita Acara.
                    </div>
                  ) : (
                    pemutusanDocs.map((doc) => (
                      <article
                        key={doc.id}
                        className="space-y-3 rounded-[14px] border border-[#e6e9f2] bg-white p-5 shadow-[var(--pm-shadow-xs)]"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="space-y-1.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="rounded-full border border-[#fde68a] bg-[#fffbeb] px-2.5 py-1 text-[11.5px] font-medium leading-none text-[#92400e]">
                                {LABEL_KATEGORI_DOKUMEN[doc.kategori_dokumen]}
                              </span>
                              <span className="font-mono text-[13.5px] font-semibold text-[#111827] tabular-nums">
                                {doc.nomor_berita_acara || doc.nomor_surat}
                              </span>
                            </div>
                            <div className="text-[12.5px] text-[#64748b] tabular-nums">
                              Tgl Dokumen: {doc.tanggal_penerbitan}
                              {doc.tanggal_pelaksanaan ? ` · Pelaksanaan: ${doc.tanggal_pelaksanaan}` : ""}
                              {doc.nomor_surat_perintah ? ` · Surat Perintah: ${doc.nomor_surat_perintah}` : ""}
                            </div>
                            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[12.5px] text-[#334155]">
                              <StatusBadge type="pelaksanaan" value={doc.status_pelaksanaan} />
                              {doc.nama_petugas ? (
                                <span>
                                  Petugas: <strong className="font-medium text-[#111827]">{doc.nama_petugas}</strong>
                                </span>
                              ) : null}
                            </div>
                            {doc.alasan_penundaan && (
                              <div className="text-[12.5px] text-[#92400e]">
                                Alasan: {doc.alasan_penundaan}
                              </div>
                            )}
                            {doc.keterangan && (
                              <p className="text-[13px] text-[#334155]">{doc.keterangan}</p>
                            )}
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => setEditDoc(doc)}
                              className="pm-btn pm-btn-secondary pm-btn-sm"
                            >
                              <Edit3 size={12} aria-hidden="true" />
                              Ubah Status
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDownloadPdf(doc)}
                              className="pm-btn pm-btn-soft pm-btn-sm"
                            >
                              <Download size={12} aria-hidden="true" />
                              PDF
                            </button>
                            {doc.lampiran_path && (
                              <button
                                type="button"
                                onClick={() => handleDownloadLampiran(doc)}
                                className="pm-btn pm-btn-sm border-[#a7f3d0] bg-[#ecfdf5] text-[#047857] hover:bg-[#d1fae5]"
                              >
                                <Paperclip size={12} aria-hidden="true" />
                                Lampiran
                              </button>
                            )}
                          </div>
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: VERIFIKASI STATUS PEMBAYARAN */}
            {activeTab === "pembayaran" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <form
                  onSubmit={handleConfirmVerifSubmit}
                  className="space-y-4 rounded-[14px] border border-[#e6e9f2] bg-[#f9fafc] p-5 sm:p-6 lg:col-span-5"
                >
                  <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                    Verifikasi Pembayaran Manual (Admin)
                  </h2>
                  <MessageBar tone="info" className="text-[12.5px]">
                    Status pembayaran tidak pernah berubah otomatis dari pesan WhatsApp atau file Excel. Ubah status hanya setelah memeriksa sumber resmi PDAM.
                  </MessageBar>

                  <div>
                    <label htmlFor="verif-status" className="pm-label">
                      Hasil Pemeriksaan Status Pembayaran *
                    </label>
                    <select
                      id="verif-status"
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
                      className="pm-input"
                    >
                      <option value="belum_diverifikasi">Belum Diverifikasi</option>
                      <option value="masih_menunggak">Masih Menunggak</option>
                      <option value="lunas_terverifikasi">Lunas Terverifikasi</option>
                      <option value="perlu_klarifikasi">
                        Menunggu Pemeriksaan / Perlu Klarifikasi
                      </option>
                    </select>
                  </div>

                  <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="verif-tgl" className="pm-label">
                        Tanggal Pemeriksaan *
                      </label>
                      <input
                        id="verif-tgl"
                        type="date"
                        value={verifForm.tanggal_pemeriksaan}
                        onChange={(e) =>
                          setVerifForm({ ...verifForm, tanggal_pemeriksaan: e.target.value })
                        }
                        className="pm-input"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="verif-bukti" className="pm-label">
                        Nomor Bukti / Referensi
                      </label>
                      <input
                        id="verif-bukti"
                        type="text"
                        value={verifForm.nomor_bukti}
                        onChange={(e) => setVerifForm({ ...verifForm, nomor_bukti: e.target.value })}
                        placeholder="No. kwitansi/referensi..."
                        className="pm-input font-mono text-[12.5px]"
                      />
                    </div>
                  </div>

                  <div>
                    <label htmlFor="verif-sumber" className="pm-label">
                      Sumber Pemeriksaan Resmi *
                    </label>
                    <input
                      id="verif-sumber"
                      type="text"
                      value={verifForm.sumber_pemeriksaan}
                      onChange={(e) =>
                        setVerifForm({ ...verifForm, sumber_pemeriksaan: e.target.value })
                      }
                      placeholder="Contoh: Loket Kasir Unit KM IV / Sistem Billing"
                      className="pm-input"
                      required
                    />
                  </div>

                  <div>
                    <label htmlFor="verif-keterangan" className="pm-label">
                      Keterangan Tambahan
                    </label>
                    <textarea
                      id="verif-keterangan"
                      rows={2}
                      value={verifForm.keterangan}
                      onChange={(e) => setVerifForm({ ...verifForm, keterangan: e.target.value })}
                      className="pm-textarea"
                    />
                  </div>

                  {verifForm.status_sesudahnya === "lunas_terverifikasi" && (
                    <label className="flex cursor-pointer items-center gap-2.5 text-[13px] text-[#334155]">
                      <input
                        type="checkbox"
                        checked={verifForm.tandai_selesai}
                        onChange={(e) =>
                          setVerifForm({ ...verifForm, tandai_selesai: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-[#cbd5e1] accent-[#4f46e5]"
                      />
                      Tandai proses tindak lanjut ini sebagai Selesai
                    </label>
                  )}

                  <button type="submit" className="pm-btn pm-btn-primary w-full">
                    Simpan Verifikasi Pembayaran
                  </button>
                </form>

                <div className="space-y-3.5 lg:col-span-7">
                  <h3 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                    Riwayat Pemeriksaan Pembayaran
                  </h3>
                  {verifikasiPembayaran.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[#d3d8e6] bg-[#f9fafc] p-10 text-center text-[13.5px] text-[#64748b]">
                      Belum pernah dilakukan verifikasi pembayaran. Status saat ini tetap{" "}
                      <strong className="font-semibold text-[#111827]">Belum Diverifikasi</strong>.
                    </div>
                  ) : (
                    verifikasiPembayaran.map((v) => (
                      <article
                        key={v.id}
                        className="space-y-2 rounded-[14px] border border-[#e6e9f2] bg-white p-5 shadow-[var(--pm-shadow-xs)]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <StatusBadge type="pembayaran" value={v.status_sesudahnya} />
                          <span className="text-[12px] text-[#64748b] tabular-nums">
                            {formatTanggalWaktu(v.tanggal_pemeriksaan)}
                          </span>
                        </div>
                        <div className="text-[13px] text-[#334155]">
                          Sumber: <strong className="font-medium text-[#111827]">{v.sumber_pemeriksaan}</strong>
                          {v.nomor_bukti ? (
                            <>
                              {" · "}No. Bukti: <span className="font-mono">{v.nomor_bukti}</span>
                            </>
                          ) : null}
                        </div>
                        {v.keterangan && (
                          <p className="text-[12.5px] text-[#64748b]">{v.keterangan}</p>
                        )}
                        <div className="text-[12px] text-[#64748b]">
                          Verifikator: {v.admin_verifikator}
                        </div>
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}

            {/* TAB 4: TIMELINE KRONOLOGIS & LOG WHATSAPP */}
            {activeTab === "timeline" && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div className="space-y-3.5 lg:col-span-7">
                  <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                    Timeline Riwayat Tindakan (Kronologis Nyata)
                  </h2>
                  {timeline.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[#d3d8e6] bg-[#f9fafc] p-10 text-center text-[13.5px] text-[#64748b]">
                      Belum ada aktivitas yang tercatat.
                    </div>
                  ) : (
                    <div className="relative space-y-3.5 before:absolute before:bottom-4 before:left-[17px] before:top-4 before:w-px before:bg-[#e2e8f0]">
                      {timeline.map((act) => (
                        <div key={act.id} className="relative pl-12">
                          <div className="absolute left-0 top-3.5 flex h-9 w-9 items-center justify-center rounded-xl border border-[#c7d2fe] bg-[#eef2ff] text-[#4f46e5]">
                            <Clock size={15} aria-hidden="true" />
                          </div>
                          <div className="rounded-[14px] border border-[#e6e9f2] bg-white p-4 shadow-[var(--pm-shadow-xs)]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[13.5px] font-semibold capitalize text-[#111827]">
                                {act.jenis_aktivitas.replace(/_/g, " ")}
                              </span>
                              <span className="text-[12px] text-[#64748b] tabular-nums">
                                {formatTanggalWaktu(act.tanggal_aktivitas)}
                              </span>
                            </div>
                            {act.keterangan && (
                              <p className="mt-1 text-[13px] text-[#334155]">{act.keterangan}</p>
                            )}
                            <div className="mt-1.5 text-[12px] text-[#64748b]">
                              Oleh: <strong className="font-medium text-[#111827]">{act.pelaku}</strong>
                              {act.referensi_dokumen ? (
                                <>
                                  {" · "}Ref: <span className="font-mono">{act.referensi_dokumen}</span>
                                </>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-3.5 lg:col-span-5">
                  <h2 className="text-[15px] font-semibold tracking-tight text-[#111827]">
                    Riwayat Pengiriman WhatsApp ({riwayatPengiriman.length})
                  </h2>
                  {riwayatPengiriman.length === 0 ? (
                    <div className="rounded-[14px] border border-dashed border-[#d3d8e6] bg-[#f9fafc] p-10 text-center text-[13.5px] text-[#64748b]">
                      Belum ada percobaan pengiriman WhatsApp tercatat.
                    </div>
                  ) : (
                    riwayatPengiriman.map((k) => (
                      <article
                        key={k.id}
                        className="space-y-2 rounded-[14px] border border-[#e6e9f2] bg-white p-4 shadow-[var(--pm-shadow-xs)]"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5">
                            <Send size={13} className="text-[#4f46e5]" aria-hidden="true" />
                            <StatusBadge type="hasilWaDetail" value={k.status} />
                          </span>
                          <span className="text-[12px] text-[#64748b] tabular-nums">
                            {formatTanggalWaktu(k.tanggal)}
                          </span>
                        </div>
                        <div className="font-mono text-[12.5px] text-[#334155] tabular-nums">
                          Tujuan: {k.hp || "-"}
                        </div>
                        {k.keterangan_gagal && (
                          <div className="text-[12px] text-[#be123c]">{k.keterangan_gagal}</div>
                        )}
                      </article>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </section>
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
