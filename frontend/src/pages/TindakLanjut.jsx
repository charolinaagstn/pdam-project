import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  getTindakLanjut,
  getKonfigurasiTindakLanjut,
  updateKonfigurasiTindakLanjut,
  eksporLaporanExcel,
} from "../services/api";
import StatusBadge from "../components/ui/StatusBadge";
import PaginationBar from "../components/ui/PaginationBar";
import ModalDialog from "../components/ui/ModalDialog";
import MessageBar from "../components/ui/MessageBar";
import { LABEL_TINDAK_LANJUT } from "../utils/statusMaps";
import {
  ClipboardCheck,
  Search,
  RotateCcw,
  RefreshCw,
  Download,
  Settings,
  Eye,
  Loader2,
} from "lucide-react";

const LIMIT_OPTIONS = [20, 50, 100];

const JENIS_LAPORAN_OPTIONS = [
  { value: "monitoring_tindak_lanjut", label: "Daftar Monitoring Tindak Lanjut" },
  { value: "riwayat_pengiriman", label: "Riwayat Pengiriman Himbauan WA" },
  { value: "rekap_sp", label: "Rekap Penerbitan SP1, SP2, dan SP3" },
  { value: "rekap_pemutusan_sementara", label: "Rekap Surat Pemberitahuan Pemutusan Sementara" },
  { value: "rekap_berita_acara", label: "Rekap Tindakan Petugas & Berita Acara" },
  { value: "rekap_verifikasi_pembayaran", label: "Rekap Status Verifikasi Pembayaran" },
];

function formatTanggalSingkat(value) {
  if (!value) return "-";
  const raw = String(value).trim();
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

function KonfigurasiModal({ onClose, onSaved }) {
  const [form, setForm] = useState({
    batas_himbauan_biasa_bulan: "2",
    min_bulan_kandidat_sp: "3",
    min_bulan_kandidat_pemutusan: "4",
    kop_unit: "",
    kop_alamat: "",
    penandatangan_jabatan: "",
    penandatangan_nama: "",
    sop_terkonfirmasi: "false",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    getKonfigurasiTindakLanjut()
      .then((res) => {
        if (res.data) setForm((prev) => ({ ...prev, ...res.data }));
      })
      .catch((e) => setErr(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setErr("");
    try {
      await updateKonfigurasiTindakLanjut(form);
      onSaved();
      onClose();
    } catch (error) {
      setErr(error.message || "Gagal menyimpan konfigurasi.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalDialog
      titleId="konfigurasi-tl-title"
      title="Konfigurasi Klasifikasi & Template Surat"
      icon={
        <div className="w-8 h-8 rounded-[4px] bg-[#ebf3fa] border border-[#b8d2ec] flex items-center justify-center shrink-0">
          <Settings size={15} className="text-[#0f5499]" aria-hidden="true" />
        </div>
      }
      onClose={onClose}
      disableClose={saving}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit}>
        <div className="p-5 sm:p-6 space-y-4">
          {loading ? (
            <div className="py-8 flex justify-center">
              <Loader2 size={22} className="text-[#0f5499] animate-spin" aria-hidden="true" />
            </div>
          ) : (
            <>
              <MessageBar tone="warning" className="text-[12.5px]">
                Ambang batas bulan hanya berfungsi sebagai penanda kandidat pada daftar pemantauan dan dapat diubah sesuai SOP PDAM Tirta Musi KM IV. Tidak ada penerbitan surat atau pemutusan otomatis.
              </MessageBar>

              {err && <MessageBar tone="danger">{err}</MessageBar>}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="cfg-himbauan-biasa" className="f2-label">
                    Batas Himbauan Biasa (Bln)
                  </label>
                  <input
                    id="cfg-himbauan-biasa"
                    type="number"
                    min="1"
                    value={form.batas_himbauan_biasa_bulan}
                    onChange={(e) =>
                      setForm({ ...form, batas_himbauan_biasa_bulan: e.target.value })
                    }
                    className="f2-control tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="cfg-kandidat-sp" className="f2-label">
                    Min. Kandidat SP (Bln)
                  </label>
                  <input
                    id="cfg-kandidat-sp"
                    type="number"
                    min="1"
                    value={form.min_bulan_kandidat_sp}
                    onChange={(e) =>
                      setForm({ ...form, min_bulan_kandidat_sp: e.target.value })
                    }
                    className="f2-control tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="cfg-kandidat-lanjutan" className="f2-label">
                    Min. Kandidat Lanjutan (Bln)
                  </label>
                  <input
                    id="cfg-kandidat-lanjutan"
                    type="number"
                    min="1"
                    value={form.min_bulan_kandidat_pemutusan}
                    onChange={(e) =>
                      setForm({ ...form, min_bulan_kandidat_pemutusan: e.target.value })
                    }
                    className="f2-control tabular-nums"
                    required
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-[#e9ecf0]">
                <div>
                  <label htmlFor="cfg-kop-unit" className="f2-label">
                    Judul Kop Unit (untuk PDF Surat)
                  </label>
                  <input
                    id="cfg-kop-unit"
                    type="text"
                    value={form.kop_unit}
                    onChange={(e) => setForm({ ...form, kop_unit: e.target.value })}
                    className="f2-control"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-kop-alamat" className="f2-label">
                    Alamat Kop Unit
                  </label>
                  <input
                    id="cfg-kop-alamat"
                    type="text"
                    value={form.kop_alamat}
                    onChange={(e) => setForm({ ...form, kop_alamat: e.target.value })}
                    className="f2-control"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cfg-jabatan" className="f2-label">
                      Jabatan Penandatangan PDF
                    </label>
                    <input
                      id="cfg-jabatan"
                      type="text"
                      value={form.penandatangan_jabatan}
                      onChange={(e) =>
                        setForm({ ...form, penandatangan_jabatan: e.target.value })
                      }
                      className="f2-control"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-nama-ttd" className="f2-label">
                      Nama Penandatangan PDF
                    </label>
                    <input
                      id="cfg-nama-ttd"
                      type="text"
                      value={form.penandatangan_nama}
                      onChange={(e) =>
                        setForm({ ...form, penandatangan_nama: e.target.value })
                      }
                      className="f2-control"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2.5 pt-1 text-[12.5px] text-[#374151] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.sop_terkonfirmasi === "true"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sop_terkonfirmasi: e.target.checked ? "true" : "false",
                      })
                    }
                    className="h-4 w-4 rounded-[3px] border-[#8a94a6] accent-[#0f5499]"
                  />
                  Tandai aturan ambang bulan sudah dikonfirmasi sesuai SOP resmi PDAM
                </label>
              </div>
            </>
          )}
        </div>

        {!loading && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[#dde1e7] bg-[#f7f8fa] px-5 py-3.5 sm:px-6">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="f2-btn f2-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={saving} className="f2-btn f2-btn-primary">
              {saving ? "Menyimpan..." : "Simpan Konfigurasi"}
            </button>
          </div>
        )}
      </form>
    </ModalDialog>
  );
}

function EksporLaporanModal({ onClose }) {
  const [jenis, setJenis] = useState("monitoring_tindak_lanjut");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [status, setStatus] = useState("semua");
  const [exporting, setExporting] = useState(false);
  const [err, setErr] = useState("");

  const statusOptionsByJenis = {
    monitoring_tindak_lanjut: [
      { value: "semua", label: "Semua Status" },
      { value: "belum_diverifikasi", label: "Pembayaran: Belum Diverifikasi" },
      { value: "masih_menunggak", label: "Pembayaran: Masih Menunggak" },
      { value: "lunas_terverifikasi", label: "Pembayaran: Lunas Terverifikasi" },
      { value: "perlu_klarifikasi", label: "Pembayaran: Perlu Klarifikasi" },
      { value: "sp1", label: "Tindak Lanjut: SP 1" },
      { value: "sp2", label: "Tindak Lanjut: SP 2" },
      { value: "sp3", label: "Tindak Lanjut: SP 3" },
      { value: "surat_pemutusan_sementara", label: "Tindak Lanjut: Surat Pemutusan" },
    ],
    riwayat_pengiriman: [
      { value: "semua", label: "Semua Status" },
      { value: "berhasil", label: "Berhasil" },
      { value: "gagal", label: "Gagal" },
    ],
    rekap_sp: [
      { value: "semua", label: "Semua SP (SP1–SP3)" },
      { value: "sp1", label: "SP 1" },
      { value: "sp2", label: "SP 2" },
      { value: "sp3", label: "SP 3" },
    ],
    rekap_pemutusan_sementara: [
      { value: "semua", label: "Semua Status Pelaksanaan" },
      { value: "belum_dilaksanakan", label: "Belum Dilaksanakan" },
      { value: "dalam_proses", label: "Dalam Proses" },
      { value: "sudah_dilaksanakan", label: "Sudah Dilaksanakan" },
      { value: "dibatalkan_ditunda", label: "Dibatalkan / Ditunda" },
    ],
    rekap_berita_acara: [
      { value: "semua", label: "Semua Status Pelaksanaan" },
      { value: "belum_dilaksanakan", label: "Belum Dilaksanakan" },
      { value: "dalam_proses", label: "Dalam Proses" },
      { value: "sudah_dilaksanakan", label: "Sudah Dilaksanakan" },
      { value: "dibatalkan_ditunda", label: "Dibatalkan / Ditunda" },
    ],
    rekap_verifikasi_pembayaran: [
      { value: "semua", label: "Semua Status Pembayaran" },
      { value: "belum_diverifikasi", label: "Belum Diverifikasi" },
      { value: "masih_menunggak", label: "Masih Menunggak" },
      { value: "lunas_terverifikasi", label: "Lunas Terverifikasi" },
      { value: "perlu_klarifikasi", label: "Perlu Klarifikasi" },
    ],
  };

  const handleJenisChange = (val) => {
    setJenis(val);
    setStatus("semua");
    setErr("");
  };

  const handleExport = async (e) => {
    e.preventDefault();
    if (tanggalMulai && tanggalAkhir && tanggalMulai > tanggalAkhir) {
      setErr("Tanggal mulai tidak boleh lebih besar dari tanggal akhir.");
      return;
    }
    setExporting(true);
    setErr("");
    try {
      await eksporLaporanExcel({
        jenis,
        tanggal_mulai: tanggalMulai,
        tanggal_akhir: tanggalAkhir,
        status,
      });
      onClose();
    } catch (error) {
      setErr(error.message || "Gagal mengekspor laporan Excel.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <ModalDialog
      titleId="ekspor-laporan-title"
      title="Ekspor Laporan Excel (.xlsx)"
      icon={
        <div className="w-8 h-8 rounded-[4px] bg-[#ebf3fa] border border-[#b8d2ec] flex items-center justify-center shrink-0">
          <Download size={15} className="text-[#0f5499]" aria-hidden="true" />
        </div>
      }
      onClose={onClose}
      disableClose={exporting}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleExport}>
        <div className="p-5 sm:p-6 space-y-4">
          {err && <MessageBar tone="danger">{err}</MessageBar>}

          <div>
            <label htmlFor="ekspor-jenis" className="f2-label">
              Jenis Laporan
            </label>
            <select
              id="ekspor-jenis"
              value={jenis}
              onChange={(e) => handleJenisChange(e.target.value)}
              className="f2-control"
            >
              {JENIS_LAPORAN_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ekspor-tgl-mulai" className="f2-label">
                Periode Mulai
              </label>
              <input
                id="ekspor-tgl-mulai"
                type="date"
                value={tanggalMulai}
                onChange={(e) => setTanggalMulai(e.target.value)}
                className="f2-control"
              />
            </div>
            <div>
              <label htmlFor="ekspor-tgl-akhir" className="f2-label">
                Periode Akhir
              </label>
              <input
                id="ekspor-tgl-akhir"
                type="date"
                value={tanggalAkhir}
                onChange={(e) => setTanggalAkhir(e.target.value)}
                className="f2-control"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ekspor-status" className="f2-label">
              Filter Status Laporan
            </label>
            <select
              id="ekspor-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="f2-control"
            >
              {(statusOptionsByJenis[jenis] || []).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <MessageBar tone="info" className="text-[12px]">
            Laporan dihasilkan sesuai data aktual di database. Status yang belum diverifikasi tidak akan ditandai sebagai lunas.
          </MessageBar>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#dde1e7] bg-[#f7f8fa] px-5 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            className="f2-btn f2-btn-secondary"
          >
            Batal
          </button>
          <button type="submit" disabled={exporting} className="f2-btn f2-btn-primary">
            <Download size={14} aria-hidden="true" />
            {exporting ? "Mengekspor..." : "Unduh Excel"}
          </button>
        </div>
      </form>
    </ModalDialog>
  );
}

export default function TindakLanjut() {
  const navigate = useNavigate();

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    belumDiverifikasi: 0,
    masihMenunggak: 0,
    lunasTerverifikasi: 0,
    perluKlarifikasi: 0,
    kandidatSp: 0,
    kandidatPemutusan: 0,
  });
  const [config, setConfig] = useState({
    batas_himbauan_biasa_bulan: 2,
    min_bulan_kandidat_sp: 3,
    min_bulan_kandidat_pemutusan: 4,
    sop_terkonfirmasi: false,
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    totalData: 0,
    totalPages: 0,
    hasNext: false,
    hasPrev: false,
  });

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [bulan, setBulan] = useState("semua");
  const [statusPembayaran, setStatusPembayaran] = useState("semua");
  const [statusTindakLanjut, setStatusTindakLanjut] = useState("semua");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showKonfigModal, setShowKonfigModal] = useState(false);
  const [showEksporModal, setShowEksporModal] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchData = useCallback(async () => {
    if (tanggalMulai && tanggalAkhir && tanggalMulai > tanggalAkhir) {
      setError("Tanggal mulai himbauan tidak boleh lebih besar dari tanggal akhir.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await getTindakLanjut({
        search: debouncedSearch,
        bulan,
        status_pembayaran: statusPembayaran,
        status_tindak_lanjut: statusTindakLanjut,
        tanggal_mulai: tanggalMulai,
        tanggal_akhir: tanggalAkhir,
        page,
        limit,
      });
      setRows(Array.isArray(res.data) ? res.data : []);
      if (res.summary) setSummary(res.summary);
      if (res.config) setConfig(res.config);
      if (res.pagination) setPagination(res.pagination);
    } catch (err) {
      setError(err.message || "Gagal memuat data status tindak lanjut.");
    } finally {
      setLoading(false);
    }
  }, [
    debouncedSearch,
    bulan,
    statusPembayaran,
    statusTindakLanjut,
    tanggalMulai,
    tanggalAkhir,
    page,
    limit,
  ]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleReset = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setBulan("semua");
    setStatusPembayaran("semua");
    setStatusTindakLanjut("semua");
    setTanggalMulai("");
    setTanggalAkhir("");
    setPage(1);
  };

  const hasActiveFilter =
    searchInput.trim() !== "" ||
    bulan !== "semua" ||
    statusPembayaran !== "semua" ||
    statusTindakLanjut !== "semua" ||
    tanggalMulai !== "" ||
    tanggalAkhir !== "";

  const totalData = pagination.totalData || 0;
  const currentPage = pagination.page || page;
  const currentLimit = pagination.limit || limit;
  const totalPages = pagination.totalPages || 0;
  const startIndex = totalData > 0 ? (currentPage - 1) * currentLimit + 1 : 0;
  const endIndex = Math.min(currentPage * currentLimit, totalData);

  return (
    <>
      <div className="page-content space-y-5">
        {/* SOP Configuration MessageBar */}
        <MessageBar
          tone={config.sop_terkonfirmasi ? "info" : "warning"}
          actions={
            <button
              type="button"
              onClick={() => setShowKonfigModal(true)}
              className="f2-btn f2-btn-secondary f2-btn-sm whitespace-nowrap"
            >
              <Settings size={13} aria-hidden="true" />
              Atur Klasifikasi &amp; Kop
            </button>
          }
        >
          <span className="font-semibold">
            {config.sop_terkonfirmasi
              ? "Aturan Klasifikasi Terkonfirmasi SOP:"
              : "Aturan Klasifikasi Mengikuti Konfigurasi Sementara (Menunggu Konfirmasi SOP PDAM):"}
          </span>{" "}
          Himbauan biasa 1–{config.batas_himbauan_biasa_bulan} bln · Kandidat SP &ge;{" "}
          {config.min_bulan_kandidat_sp} bln · Kandidat tindakan lanjutan &ge;{" "}
          {config.min_bulan_kandidat_pemutusan} bln. Seluruh penerbitan SP, verifikasi pembayaran, dan Berita Acara diputuskan secara manual oleh Admin.
        </MessageBar>

        {/* Unified 4-Cell Case Summary Strip */}
        <div className="f2-metric-strip grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
          <div className="f2-metric-cell border-b border-[#e9ecf0] sm:border-r lg:border-b-0">
            <div className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#525c6a]">
              Total Pemantauan
            </div>
            <div className="mt-1.5 text-[24px] font-bold text-[#1b2028] tabular-nums leading-tight">
              {loading ? "…" : (summary.total || 0).toLocaleString("id-ID")}
            </div>
            <div className="mt-1 text-[11.5px] text-[#525c6a] tabular-nums">
              WA: {summary.berhasilDihimbau || 0} berhasil · {summary.gagalKirim || 0} gagal
            </div>
          </div>

          <div className="f2-metric-cell border-b border-[#e9ecf0] lg:border-b-0 lg:border-r">
            <div className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#8a4b00]">
              Belum Diverifikasi
            </div>
            <div className="mt-1.5 text-[24px] font-bold text-[#8a4b00] tabular-nums leading-tight">
              {loading ? "…" : (summary.belumDiverifikasi || 0).toLocaleString("id-ID")}
            </div>
            <div className="mt-1 text-[11.5px] text-[#525c6a]">Menunggu pemeriksaan resmi</div>
          </div>

          <div className="f2-metric-cell border-b border-[#e9ecf0] sm:border-b-0 sm:border-r">
            <div className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#0f5499]">
              Kandidat SP / Lanjutan
            </div>
            <div className="mt-1.5 text-[24px] font-bold text-[#0f5499] tabular-nums leading-tight">
              {loading
                ? "…"
                : ((summary.kandidatSp || 0) + (summary.kandidatPemutusan || 0)).toLocaleString("id-ID")}
            </div>
            <div className="mt-1 text-[11.5px] text-[#525c6a] tabular-nums">
              SP: {summary.kandidatSp || 0} · Lanjutan: {summary.kandidatPemutusan || 0}
            </div>
          </div>

          <div className="f2-metric-cell">
            <div className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#0e6027]">
              Lunas Terverifikasi
            </div>
            <div className="mt-1.5 text-[24px] font-bold text-[#0e6027] tabular-nums leading-tight">
              {loading ? "…" : (summary.lunasTerverifikasi || 0).toLocaleString("id-ID")}
            </div>
            <div className="mt-1 text-[11.5px] text-[#525c6a]">Berdasarkan verifikasi Admin</div>
          </div>
        </div>

        {/* Main 11-Column Case Management DataGrid */}
        <section className="f2-panel overflow-hidden" aria-labelledby="tl-table-title">
          <div className="f2-panel-header">
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-[#b8d2ec] bg-[#ebf3fa] text-[#0f5499]">
                <ClipboardCheck size={14} aria-hidden="true" />
              </span>
              <div>
                <h2 id="tl-table-title" className="text-[14px] font-bold text-[#1b2028]">
                  Daftar Pemantauan Tindak Lanjut
                </h2>
                <p className="text-[11.5px] text-[#525c6a] tabular-nums">
                  {loading ? "Memuat data..." : `${totalData.toLocaleString("id-ID")} episode sesuai filter`}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowEksporModal(true)}
                className="f2-btn f2-btn-primary f2-btn-sm"
              >
                <Download size={13} aria-hidden="true" />
                Ekspor Laporan
              </button>
              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                className="f2-btn f2-btn-secondary f2-btn-sm"
              >
                <RefreshCw size={13} className={loading ? "animate-spin" : ""} aria-hidden="true" />
                Muat Ulang
              </button>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="border-b border-[#dde1e7] bg-[#f7f8fa] px-4 py-3.5 sm:px-5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-3">
                <label htmlFor="tl-search" className="f2-label-caps">
                  Cari Pelanggan
                </label>
                <div className="relative">
                  <Search
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5f6978]"
                    aria-hidden="true"
                  />
                  <input
                    id="tl-search"
                    type="text"
                    placeholder="No. pelanggan atau nama..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="f2-control pl-9"
                  />
                </div>
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="tl-bulan" className="f2-label-caps">
                  Bulan Tunggakan
                </label>
                <select
                  id="tl-bulan"
                  value={bulan}
                  onChange={(e) => {
                    setBulan(e.target.value);
                    setPage(1);
                  }}
                  className="f2-control"
                >
                  <option value="semua">Semua Bulan</option>
                  <option value="1-2">1–{config.batas_himbauan_biasa_bulan} Bln (Biasa)</option>
                  <option value="kandidat_sp">Kandidat SP (&ge; {config.min_bulan_kandidat_sp} Bln)</option>
                  <option value="kandidat_pemutusan">Kandidat Lanjutan (&ge; {config.min_bulan_kandidat_pemutusan} Bln)</option>
                  <option value="1">1 Bulan</option>
                  <option value="2">2 Bulan</option>
                  <option value="3">3 Bulan</option>
                  <option value="4">4 Bulan</option>
                  <option value="5">5 Bulan</option>
                  <option value="0">0 Bulan (Tanpa Tunggakan)</option>
                  <option value="data_belum_tersedia">Data Belum Tersedia</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="tl-pembayaran" className="f2-label-caps">
                  Status Pembayaran
                </label>
                <select
                  id="tl-pembayaran"
                  value={statusPembayaran}
                  onChange={(e) => {
                    setStatusPembayaran(e.target.value);
                    setPage(1);
                  }}
                  className="f2-control"
                >
                  <option value="semua">Semua Status</option>
                  <option value="belum_diverifikasi">Belum Diverifikasi</option>
                  <option value="masih_menunggak">Masih Menunggak</option>
                  <option value="lunas_terverifikasi">Lunas Terverifikasi</option>
                  <option value="perlu_klarifikasi">Perlu Klarifikasi</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label htmlFor="tl-status-tindakan" className="f2-label-caps">
                  Status Tindak Lanjut
                </label>
                <select
                  id="tl-status-tindakan"
                  value={statusTindakLanjut}
                  onChange={(e) => {
                    setStatusTindakLanjut(e.target.value);
                    setPage(1);
                  }}
                  className="f2-control"
                >
                  <option value="semua">Semua Tindakan</option>
                  {Object.entries(LABEL_TINDAK_LANJUT).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-3">
                <div>
                  <label htmlFor="tl-tgl-mulai" className="f2-label-caps">
                    Himbauan Mulai
                  </label>
                  <input
                    id="tl-tgl-mulai"
                    type="date"
                    value={tanggalMulai}
                    onChange={(e) => {
                      setTanggalMulai(e.target.value);
                      setPage(1);
                    }}
                    className="f2-control text-[12px]"
                  />
                </div>
                <div>
                  <label htmlFor="tl-tgl-akhir" className="f2-label-caps">
                    Himbauan Akhir
                  </label>
                  <input
                    id="tl-tgl-akhir"
                    type="date"
                    value={tanggalAkhir}
                    onChange={(e) => {
                      setTanggalAkhir(e.target.value);
                      setPage(1);
                    }}
                    className="f2-control text-[12px]"
                  />
                </div>
              </div>
            </div>

            {hasActiveFilter && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleReset}
                  className="f2-btn f2-btn-secondary f2-btn-sm"
                >
                  <RotateCcw size={12} aria-hidden="true" />
                  Reset Semua Filter
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="p-4 pb-0 sm:px-5">
              <MessageBar
                tone="danger"
                actions={
                  <button type="button" onClick={fetchData} className="f2-btn f2-btn-secondary f2-btn-sm">
                    Coba Lagi
                  </button>
                }
              >
                {error}
              </MessageBar>
            </div>
          )}

          {/* Mobile & Tablet Portrait record view (all 11 fields retained) */}
          {!loading && rows.length > 0 && (
            <div className="divide-y divide-[#e9ecf0] lg:hidden md:grid md:grid-cols-2 md:divide-y-0 md:gap-3 md:p-4 md:bg-[#f7f8fa]">
              {rows.map((item, idx) => (
                <article key={item.id} className="p-4 md:rounded-[6px] md:border md:border-[#dde1e7] md:bg-white">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-[13.5px] font-semibold text-[#1b2028]">
                        {item.nama || "-"}
                      </h3>
                      <p className="mt-0.5 break-words text-[12px] text-[#525c6a]">
                        {item.alamat || "-"}
                      </p>
                    </div>
                    <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#dde1e7] bg-[#f7f8fa] px-1.5 font-mono text-[11px] font-semibold text-[#525c6a] tabular-nums">
                      {(currentPage - 1) * currentLimit + idx + 1}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-[#e9ecf0] pt-3 text-[12px]">
                    <div>
                      <dt className="text-[#525c6a]">No. Pelanggan</dt>
                      <dd className="mt-0.5 break-all font-mono text-[#1b2028]">
                        {item.no_pelanggan || "-"}
                        {Number(item.episode_ke || 1) > 1 ? ` · Episode ${item.episode_ke}` : ""}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#525c6a]">No. WhatsApp</dt>
                      <dd className="mt-0.5 break-all font-mono text-[#1b2028]">{item.hp || "-"}</dd>
                    </div>
                    <div>
                      <dt className="text-[#525c6a]">Tunggakan</dt>
                      <dd className="mt-0.5 font-medium text-[#1b2028] tabular-nums">
                        {item.bulan_tunggakan ?? "-"} bln ·{" "}
                        {item.total_tunggakan == null
                          ? "-"
                          : `Rp ${Number(item.total_tunggakan).toLocaleString("id-ID")}`}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#525c6a]">Tgl Himbauan</dt>
                      <dd className="mt-0.5 text-[#1b2028] tabular-nums">
                        {formatTanggalSingkat(item.tanggal_himbauan)}
                        {item.hari_setelah_himbauan !== null && item.hari_setelah_himbauan !== undefined
                          ? ` · ${item.hari_setelah_himbauan} hari lalu`
                          : ""}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#525c6a]">Hasil WA</dt>
                      <dd className="mt-1">
                        <StatusBadge type="hasilWaDetail" value={item.hasil_pengiriman} />
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <dt className="text-[#525c6a]">Kandidat</dt>
                      <dd className="mt-1">
                        <StatusBadge
                          type="kandidat"
                          value={item.klasifikasi_kandidat?.kode}
                          customLabel={item.klasifikasi_kandidat?.label || "-"}
                        />
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <dt className="text-[#525c6a]">Status Pembayaran</dt>
                      <dd className="mt-1">
                        <StatusBadge type="pembayaran" value={item.status_pembayaran} />
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#525c6a]">Tindak Lanjut Terakhir</dt>
                      <dd className="mt-1 flex flex-wrap items-center gap-2">
                        <StatusBadge type="tindakLanjutFull" value={item.status_tindak_lanjut} />
                        <span className="text-[11px] text-[#525c6a] tabular-nums">
                          {formatTanggalSingkat(item.tanggal_tindakan_terakhir)}
                        </span>
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={() => navigate(`/tindak-lanjut/${item.id}`)}
                    className="mt-3 f2-btn f2-btn-soft w-full min-h-[40px]"
                  >
                    <Eye size={14} aria-hidden="true" />
                    Detail &amp; Tindak Lanjut
                  </button>
                </article>
              ))}
            </div>
          )}
          {!loading && rows.length === 0 && (
            <div className="p-8 text-center text-[13px] text-[#525c6a] lg:hidden">
              {error
                ? "Data belum dapat dimuat. Gunakan tombol Coba Lagi."
                : hasActiveFilter
                  ? "Tidak ada data tindak lanjut yang sesuai filter"
                  : "Belum ada pelanggan dalam pemantauan tindak lanjut"}
            </div>
          )}
          {loading && (
            <div className="p-8 text-center text-[13px] text-[#525c6a] lg:hidden">
              Memuat status tindak lanjut...
            </div>
          )}

          {/* 11-Column Desktop DataGrid */}
          <div className="hidden overflow-x-auto w-full lg:block">
            <table className="f2-table f2-table-dense" style={{ minWidth: "1260px" }}>
              <thead>
                <tr>
                  {[
                    "No",
                    "No. Pelanggan",
                    "Nama & Alamat",
                    "No. WhatsApp",
                    "Tunggakan",
                    "Tgl Himbauan",
                    "Hasil WA",
                    "Kandidat",
                    "Status Pembayaran",
                    "Tindak Lanjut Terakhir",
                    "Aksi",
                  ].map((h) => (
                    <th key={h}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11} className="text-center py-14">
                      <div className="flex flex-col items-center gap-2.5 text-[#525c6a]">
                        <Loader2 size={22} className="animate-spin text-[#0f5499]" aria-hidden="true" />
                        <span className="text-[13px]">Memuat status tindak lanjut...</span>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center py-14">
                      <div className="flex flex-col items-center gap-2 text-[#525c6a] px-4">
                        <ClipboardCheck size={30} className="text-[#8a94a6]" aria-hidden="true" />
                        <span className="text-[13.5px] font-medium text-[#374151]">
                          {hasActiveFilter
                            ? "Tidak ada data tindak lanjut yang sesuai filter"
                            : "Belum ada pelanggan dalam pemantauan tindak lanjut"}
                        </span>
                        <span className="text-[12px] text-[#525c6a]">
                          Pelanggan masuk otomatis setelah himbauan WhatsApp diproses atau ditambahkan dari menu Data Pelanggan.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  rows.map((item, idx) => (
                    <tr key={item.id}>
                      <td>
                        <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-[4px] border border-[#dde1e7] bg-[#f7f8fa] px-1.5 font-mono text-[11px] font-semibold text-[#525c6a] tabular-nums">
                          {(currentPage - 1) * currentLimit + idx + 1}
                        </span>
                      </td>
                      <td className="font-mono text-[12px] text-[#1b2028] whitespace-nowrap tabular-nums">
                        <div>{item.no_pelanggan || "-"}</div>
                        {Number(item.episode_ke || 1) > 1 && (
                          <span className="inline-block mt-0.5 rounded-[3px] border border-[#b8d2ec] bg-[#ebf3fa] px-1.5 py-[1px] text-[10px] font-semibold text-[#0f5499]">
                            Episode {item.episode_ke}
                          </span>
                        )}
                      </td>
                      <td className="min-w-[200px]">
                        <div className="text-[13px] font-semibold text-[#1b2028]">
                          {item.nama || "-"}
                        </div>
                        <div className="text-[11.5px] text-[#525c6a] mt-0.5 line-clamp-1">
                          {item.alamat || "-"}
                        </div>
                      </td>
                      <td className="font-mono text-[12px] text-[#374151] whitespace-nowrap tabular-nums">
                        {item.hp || "-"}
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        {item.bulan_tunggakan === null && item.total_tunggakan === null ? (
                          <span className="text-[11.5px] italic text-[#5f6978]">
                            Data belum tersedia
                          </span>
                        ) : (
                          <>
                            <div className="text-[12.5px] font-semibold text-[#1b2028]">
                              {item.bulan_tunggakan !== null && item.bulan_tunggakan !== undefined
                                ? `${item.bulan_tunggakan} bulan`
                                : "Bulan belum tersedia"}
                            </div>
                            <div className="text-[11.5px] text-[#525c6a]">
                              {item.total_tunggakan !== null && item.total_tunggakan !== undefined
                                ? `Rp ${Number(item.total_tunggakan).toLocaleString("id-ID")}`
                                : "Nominal belum tersedia"}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="whitespace-nowrap tabular-nums">
                        <div className="text-[12px] text-[#1b2028]">
                          {formatTanggalSingkat(item.tanggal_himbauan)}
                        </div>
                        {item.hari_setelah_himbauan !== null && item.hari_setelah_himbauan !== undefined && (
                          <div className="text-[11px] text-[#525c6a]">
                            {item.hari_setelah_himbauan} hari lalu
                          </div>
                        )}
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusBadge type="hasilWaDetail" value={item.hasil_pengiriman} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusBadge
                          type="kandidat"
                          value={item.klasifikasi_kandidat?.kode}
                          customLabel={item.klasifikasi_kandidat?.label || "-"}
                        />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusBadge type="pembayaran" value={item.status_pembayaran} />
                      </td>
                      <td className="whitespace-nowrap">
                        <StatusBadge type="tindakLanjutFull" value={item.status_tindak_lanjut} />
                        <div className="text-[11px] text-[#525c6a] mt-1 tabular-nums">
                          {formatTanggalSingkat(item.tanggal_tindakan_terakhir)}
                        </div>
                      </td>
                      <td className="whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/tindak-lanjut/${item.id}`)}
                          className="f2-btn f2-btn-soft f2-btn-sm"
                        >
                          <Eye size={13} aria-hidden="true" />
                          Detail &amp; Tindak Lanjut
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {!loading && totalData > 0 && (
            <PaginationBar
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalData}
              startItem={startIndex}
              endItem={endIndex}
              onPageChange={setPage}
              perPage={limit}
              perPageOptions={LIMIT_OPTIONS}
              onPerPageChange={(val) => {
                setLimit(val);
                setPage(1);
              }}
            />
          )}
        </section>
      </div>

      {showKonfigModal && (
        <KonfigurasiModal
          onClose={() => setShowKonfigModal(false)}
          onSaved={fetchData}
        />
      )}

      {showEksporModal && (
        <EksporLaporanModal onClose={() => setShowEksporModal(false)} />
      )}
    </>
  );
}
