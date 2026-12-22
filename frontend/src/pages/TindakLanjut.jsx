import { useEffect, useState, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  getTindakLanjut,
  getKonfigurasiTindakLanjut,
  updateKonfigurasiTindakLanjut,
  eksporLaporanExcel,
} from "../services/api";
import { gsap, usePageMotion, prefersReducedMotion, MOTION_EASE } from "../utils/motion";
import StatusBadge from "../components/ui/StatusBadge";
import PaginationBar from "../components/ui/PaginationBar";
import ModalDialog from "../components/ui/ModalDialog";
import MessageBar from "../components/ui/MessageBar";
import { LABEL_TINDAK_LANJUT, LABEL_PEMBAYARAN } from "../utils/statusMaps";
import {
  ClipboardCheck,
  Search,
  RotateCcw,
  RefreshCw,
  Download,
  Settings,
  Eye,
  Loader2,
  SlidersHorizontal,
  Info,
  X,
  ChevronLeft,
  ChevronRight,
  FileText,
  ShieldCheck,
  AlertTriangle,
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

const LABEL_KANDIDAT_FILTER = {
  himbauan_biasa: "Himbauan Biasa",
  kandidat_sp: "Kandidat SP",
  kandidat_pemutusan: "Kandidat Lanjutan",
  selesai: "Selesai / Lunas",
};

function formatTanggalSingkat(value) {
  if (!value) return "—";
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

function formatRupiahCell(value) {
  if (value === null || value === undefined) {
    return <span className="italic text-[#94a3b8]">Belum tersedia</span>;
  }
  return `Rp ${Number(value).toLocaleString("id-ID")}`;
}

function getBulanPillClasses(bulan) {
  if (bulan === null || bulan === undefined) {
    return "border-[#e2e8f0] bg-[#f8fafc] text-[#64748b] italic";
  }
  if (bulan === 0) return "border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]";
  if (bulan === 1) return "border-[#c7d2fe] bg-[#eef2ff] text-[#4338ca]";
  if (bulan === 2) return "border-[#fde68a] bg-[#fffbeb] text-[#92400e]";
  return "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]";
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
      title="Pengaturan Klasifikasi & Kop Surat"
      icon={
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#c7d2fe] bg-[#eef2ff]">
          <Settings size={16} className="text-[#4f46e5]" aria-hidden="true" />
        </div>
      }
      onClose={onClose}
      disableClose={saving}
      maxWidthClass="max-w-xl"
    >
      <form onSubmit={handleSubmit}>
        <div className="space-y-5 p-6">
          {loading ? (
            <div className="flex justify-center py-10">
              <Loader2 size={22} className="animate-spin text-[#4f46e5]" aria-hidden="true" />
            </div>
          ) : (
            <>
              <MessageBar tone="warning" className="text-[12.5px]">
                Ambang batas bulan hanya berfungsi sebagai penanda kandidat pada daftar pemantauan dan dapat diubah sesuai SOP PDAM Tirta Musi KM IV. Tidak ada penerbitan surat atau pemutusan otomatis.
              </MessageBar>

              {err && <MessageBar tone="danger">{err}</MessageBar>}

              <div className="grid grid-cols-1 items-end gap-3.5 sm:grid-cols-3">
                <div>
                  <label htmlFor="cfg-himbauan-biasa" className="pm-label">
                    Himbauan Biasa (Bln)
                  </label>
                  <input
                    id="cfg-himbauan-biasa"
                    type="number"
                    min="1"
                    value={form.batas_himbauan_biasa_bulan}
                    onChange={(e) =>
                      setForm({ ...form, batas_himbauan_biasa_bulan: e.target.value })
                    }
                    className="pm-input tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="cfg-kandidat-sp" className="pm-label">
                    Kandidat SP (Bln)
                  </label>
                  <input
                    id="cfg-kandidat-sp"
                    type="number"
                    min="1"
                    value={form.min_bulan_kandidat_sp}
                    onChange={(e) =>
                      setForm({ ...form, min_bulan_kandidat_sp: e.target.value })
                    }
                    className="pm-input tabular-nums"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="cfg-kandidat-lanjutan" className="pm-label">
                    Kandidat Lanjutan (Bln)
                  </label>
                  <input
                    id="cfg-kandidat-lanjutan"
                    type="number"
                    min="1"
                    value={form.min_bulan_kandidat_pemutusan}
                    onChange={(e) =>
                      setForm({ ...form, min_bulan_kandidat_pemutusan: e.target.value })
                    }
                    className="pm-input tabular-nums"
                    required
                  />
                </div>
              </div>

              <div className="space-y-3.5 border-t border-[#eef0f6] pt-4">
                <div>
                  <label htmlFor="cfg-kop-unit" className="pm-label">
                    Judul Kop Unit (untuk PDF Surat)
                  </label>
                  <input
                    id="cfg-kop-unit"
                    type="text"
                    value={form.kop_unit}
                    onChange={(e) => setForm({ ...form, kop_unit: e.target.value })}
                    className="pm-input"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-kop-alamat" className="pm-label">
                    Alamat Kop Unit
                  </label>
                  <input
                    id="cfg-kop-alamat"
                    type="text"
                    value={form.kop_alamat}
                    onChange={(e) => setForm({ ...form, kop_alamat: e.target.value })}
                    className="pm-input"
                  />
                </div>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  <div>
                    <label htmlFor="cfg-jabatan" className="pm-label">
                      Jabatan Penandatangan PDF
                    </label>
                    <input
                      id="cfg-jabatan"
                      type="text"
                      value={form.penandatangan_jabatan}
                      onChange={(e) =>
                        setForm({ ...form, penandatangan_jabatan: e.target.value })
                      }
                      className="pm-input"
                    />
                  </div>
                  <div>
                    <label htmlFor="cfg-nama-ttd" className="pm-label">
                      Nama Penandatangan PDF
                    </label>
                    <input
                      id="cfg-nama-ttd"
                      type="text"
                      value={form.penandatangan_nama}
                      onChange={(e) =>
                        setForm({ ...form, penandatangan_nama: e.target.value })
                      }
                      className="pm-input"
                    />
                  </div>
                </div>
                <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-[13px] text-[#334155]">
                  <input
                    type="checkbox"
                    checked={form.sop_terkonfirmasi === "true"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sop_terkonfirmasi: e.target.checked ? "true" : "false",
                      })
                    }
                    className="mt-0.5 h-4 w-4 rounded border-[#cbd5e1] accent-[#4f46e5]"
                  />
                  <span>Tandai aturan ambang bulan sudah dikonfirmasi sesuai SOP resmi PDAM</span>
                </label>
              </div>
            </>
          )}
        </div>

        {!loading && (
          <div className="flex items-center justify-end gap-2.5 border-t border-[#eef0f6] bg-[#f9fafc] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="pm-btn pm-btn-secondary"
            >
              Batal
            </button>
            <button type="submit" disabled={saving} className="pm-btn pm-btn-primary">
              {saving ? "Menyimpan..." : "Simpan Pengaturan"}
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
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#c7d2fe] bg-[#eef2ff]">
          <Download size={16} className="text-[#4f46e5]" aria-hidden="true" />
        </div>
      }
      onClose={onClose}
      disableClose={exporting}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleExport}>
        <div className="space-y-4 p-6">
          {err && <MessageBar tone="danger">{err}</MessageBar>}

          <div>
            <label htmlFor="ekspor-jenis" className="pm-label">
              Jenis Laporan
            </label>
            <select
              id="ekspor-jenis"
              value={jenis}
              onChange={(e) => handleJenisChange(e.target.value)}
              className="pm-input"
            >
              {JENIS_LAPORAN_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label htmlFor="ekspor-tgl-mulai" className="pm-label">
                Periode Mulai
              </label>
              <input
                id="ekspor-tgl-mulai"
                type="date"
                value={tanggalMulai}
                onChange={(e) => setTanggalMulai(e.target.value)}
                className="pm-input"
              />
            </div>
            <div>
              <label htmlFor="ekspor-tgl-akhir" className="pm-label">
                Periode Akhir
              </label>
              <input
                id="ekspor-tgl-akhir"
                type="date"
                value={tanggalAkhir}
                onChange={(e) => setTanggalAkhir(e.target.value)}
                className="pm-input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="ekspor-status" className="pm-label">
              Filter Status Laporan
            </label>
            <select
              id="ekspor-status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="pm-input"
            >
              {(statusOptionsByJenis[jenis] || []).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <MessageBar tone="info" className="text-[12.5px]">
            Laporan dihasilkan sesuai data aktual di database. Status yang belum diverifikasi tidak akan ditandai sebagai lunas.
          </MessageBar>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#eef0f6] bg-[#f9fafc] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={exporting}
            className="pm-btn pm-btn-secondary"
          >
            Batal
          </button>
          <button type="submit" disabled={exporting} className="pm-btn pm-btn-primary">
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
  const scopeRef = useRef(null);
  const filterTrayRef = useRef(null);
  const sopTrayRef = useRef(null);
  const tableScrollRef = useRef(null);

  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    berhasilDihimbau: 0,
    gagalKirim: 0,
    dalamPemantauan: 0,
    selesaiAtauLunas: 0,
    belumDiverifikasi: 0,
    masihMenunggak: 0,
    lunasTerverifikasi: 0,
    perluKlarifikasi: 0,
    dataBelumTersedia: 0,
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
  const [kandidat, setKandidat] = useState("semua");
  const [statusPembayaran, setStatusPembayaran] = useState("semua");
  const [statusTindakLanjut, setStatusTindakLanjut] = useState("semua");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [showFilters, setShowFilters] = useState(false);
  const [showSopInfo, setShowSopInfo] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showKonfigModal, setShowKonfigModal] = useState(false);
  const [showEksporModal, setShowEksporModal] = useState(false);

  usePageMotion(scopeRef, { key: "tindak-lanjut" });

  useEffect(() => {
    if (!showFilters || !filterTrayRef.current || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      filterTrayRef.current,
      { opacity: 0, y: -6 },
      { opacity: 1, y: 0, duration: 0.22, ease: MOTION_EASE, clearProps: "transform,opacity" },
    );
    return () => tween.kill();
  }, [showFilters]);

  useEffect(() => {
    if (!showSopInfo || !sopTrayRef.current || prefersReducedMotion()) return;
    const tween = gsap.fromTo(
      sopTrayRef.current,
      { opacity: 0, y: -6 },
      { opacity: 1, y: 0, duration: 0.22, ease: MOTION_EASE, clearProps: "transform,opacity" },
    );
    return () => tween.kill();
  }, [showSopInfo]);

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
        kandidat,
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
    kandidat,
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
    setKandidat("semua");
    setStatusPembayaran("semua");
    setStatusTindakLanjut("semua");
    setTanggalMulai("");
    setTanggalAkhir("");
    setPage(1);
  };

  const applyQuickPill = (pill) => {
    setPage(1);
    setBulan("semua");
    if (pill === "semua") {
      setKandidat("semua");
      setStatusPembayaran("semua");
    } else if (pill === "belum_diverifikasi") {
      setKandidat("semua");
      setStatusPembayaran(statusPembayaran === "belum_diverifikasi" ? "semua" : "belum_diverifikasi");
    } else if (pill === "kandidat_sp") {
      setStatusPembayaran("semua");
      setKandidat(kandidat === "kandidat_sp" ? "semua" : "kandidat_sp");
    } else if (pill === "kandidat_pemutusan") {
      setStatusPembayaran("semua");
      setKandidat(kandidat === "kandidat_pemutusan" ? "semua" : "kandidat_pemutusan");
    } else if (pill === "lunas_terverifikasi") {
      setKandidat("semua");
      setStatusPembayaran(statusPembayaran === "lunas_terverifikasi" ? "semua" : "lunas_terverifikasi");
    } else if (pill === "data_belum_tersedia") {
      setKandidat("semua");
      setStatusPembayaran("semua");
      setBulan(bulan === "data_belum_tersedia" ? "semua" : "data_belum_tersedia");
    }
  };

  const scrollTableBy = (delta) => {
    if (!tableScrollRef.current) return;
    tableScrollRef.current.scrollBy({
      left: delta,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const activeAdvancedFilterCount = [
    bulan !== "semua",
    kandidat !== "semua",
    statusPembayaran !== "semua",
    statusTindakLanjut !== "semua",
    tanggalMulai !== "",
    tanggalAkhir !== "",
  ].filter(Boolean).length;

  const hasActiveFilter = searchInput.trim() !== "" || activeAdvancedFilterCount > 0;

  const activeChips = [];
  if (searchInput.trim()) {
    activeChips.push({
      key: "search",
      label: `Cari: "${searchInput.trim()}"`,
      clear: () => {
        setSearchInput("");
        setDebouncedSearch("");
        setPage(1);
      },
    });
  }
  if (kandidat !== "semua") {
    activeChips.push({
      key: "kandidat",
      label: `Kandidat: ${LABEL_KANDIDAT_FILTER[kandidat] || kandidat}`,
      clear: () => {
        setKandidat("semua");
        setPage(1);
      },
    });
  }
  if (bulan !== "semua") {
    activeChips.push({
      key: "bulan",
      label:
        bulan === "data_belum_tersedia"
          ? "Bulan: Belum Tersedia"
          : `Bulan: ${bulan}`,
      clear: () => {
        setBulan("semua");
        setPage(1);
      },
    });
  }
  if (statusPembayaran !== "semua") {
    activeChips.push({
      key: "pembayaran",
      label: `Pembayaran: ${LABEL_PEMBAYARAN[statusPembayaran] || statusPembayaran}`,
      clear: () => {
        setStatusPembayaran("semua");
        setPage(1);
      },
    });
  }
  if (statusTindakLanjut !== "semua") {
    activeChips.push({
      key: "tindakan",
      label: `Tindakan: ${LABEL_TINDAK_LANJUT[statusTindakLanjut] || statusTindakLanjut}`,
      clear: () => {
        setStatusTindakLanjut("semua");
        setPage(1);
      },
    });
  }
  if (tanggalMulai) {
    activeChips.push({
      key: "mulai",
      label: `Mulai: ${tanggalMulai}`,
      clear: () => {
        setTanggalMulai("");
        setPage(1);
      },
    });
  }
  if (tanggalAkhir) {
    activeChips.push({
      key: "akhir",
      label: `Akhir: ${tanggalAkhir}`,
      clear: () => {
        setTanggalAkhir("");
        setPage(1);
      },
    });
  }

  const totalData = pagination.totalData || 0;
  const currentPage = pagination.page || page;
  const currentLimit = pagination.limit || limit;
  const totalPages = pagination.totalPages || 0;
  const startIndex = totalData > 0 ? (currentPage - 1) * currentLimit + 1 : 0;
  const endIndex = Math.min(currentPage * currentLimit, totalData);

  const quickPills = [
    {
      id: "semua",
      label: "Semua",
      count: summary.total || 0,
      dot: "bg-[#64748b]",
      active:
        kandidat === "semua" &&
        statusPembayaran === "semua" &&
        bulan === "semua",
      activeCls: "bg-[#eef2ff] text-[#3730a3] ring-1 ring-[#c7d2fe]",
      numCls: "text-[#111827]",
    },
    {
      id: "belum_diverifikasi",
      label: "Belum Verifikasi",
      count: summary.belumDiverifikasi || 0,
      dot: "bg-[#f59e0b]",
      active: statusPembayaran === "belum_diverifikasi" && kandidat === "semua",
      activeCls: "bg-[#fffbeb] text-[#92400e] ring-1 ring-[#fde68a]",
      numCls: "text-[#b45309]",
    },
    {
      id: "kandidat_sp",
      label: "Kandidat SP",
      count: summary.kandidatSp || 0,
      dot: "bg-[#6366f1]",
      active: kandidat === "kandidat_sp",
      activeCls: "bg-[#eef2ff] text-[#3730a3] ring-1 ring-[#c7d2fe]",
      numCls: "text-[#4338ca]",
    },
    {
      id: "kandidat_pemutusan",
      label: "Lanjutan",
      count: summary.kandidatPemutusan || 0,
      dot: "bg-[#f97316]",
      active: kandidat === "kandidat_pemutusan",
      activeCls: "bg-[#fff7ed] text-[#9a3412] ring-1 ring-[#fed7aa]",
      numCls: "text-[#c2410c]",
    },
    {
      id: "lunas_terverifikasi",
      label: "Lunas",
      count: summary.lunasTerverifikasi || 0,
      dot: "bg-[#10b981]",
      active: statusPembayaran === "lunas_terverifikasi" && kandidat === "semua",
      activeCls: "bg-[#ecfdf5] text-[#065f46] ring-1 ring-[#a7f3d0]",
      numCls: "text-[#047857]",
    },
  ];

  return (
    <>
      <div ref={scopeRef} className="page-content space-y-4">
        {/* Compact Interactive KPI Filter Ribbon + SOP Pill (replaces tall banner + 4 tall cards) */}
        <section
          data-anim="panel"
          aria-label="Ringkasan dan filter cepat"
          className="pm-card overflow-hidden"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-3.5">
            <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {quickPills.map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={pill.active}
                  onClick={() => applyQuickPill(pill.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5]/40 ${
                    pill.active
                      ? pill.activeCls
                      : "text-[#475569] hover:bg-[#f4f6fb] hover:text-[#111827]"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full shrink-0 ${pill.dot}`} aria-hidden="true" />
                  <span className="whitespace-nowrap">{pill.label}</span>
                  <span
                    className={`rounded-md bg-white/85 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums shadow-[0_1px_1px_rgba(15,23,42,0.04)] ${
                      pill.active ? "text-current" : pill.numCls
                    }`}
                  >
                    {loading ? "…" : pill.count.toLocaleString("id-ID")}
                  </span>
                </button>
              ))}

              {Number(summary.dataBelumTersedia || 0) > 0 && (
                <button
                  type="button"
                  aria-pressed={bulan === "data_belum_tersedia"}
                  onClick={() => applyQuickPill("data_belum_tersedia")}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[12px] font-medium transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5]/40 ${
                    bulan === "data_belum_tersedia"
                      ? "bg-[#f1f5f9] text-[#1e293b] ring-1 ring-[#cbd5e1]"
                      : "text-[#64748b] hover:bg-[#f4f6fb] hover:text-[#111827]"
                  }`}
                >
                  <span className="h-2 w-2 rounded-full bg-[#94a3b8] shrink-0" aria-hidden="true" />
                  <span className="whitespace-nowrap">Kosong</span>
                  <span className="rounded-md bg-white/85 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[#475569] tabular-nums shadow-[0_1px_1px_rgba(15,23,42,0.04)]">
                    {summary.dataBelumTersedia.toLocaleString("id-ID")}
                  </span>
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5 border-t border-[#eef0f6] pt-2 w-full justify-end xl:w-auto xl:border-t-0 xl:border-l xl:pt-0 xl:pl-2.5">
              <button
                type="button"
                aria-expanded={showSopInfo}
                onClick={() => setShowSopInfo((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[12px] font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5]/40 ${
                  config.sop_terkonfirmasi
                    ? "border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1] hover:bg-[#e0f2fe]"
                    : "border-[#fde68a] bg-[#fffbeb] text-[#92400e] hover:bg-[#fef3c7]"
                }`}
              >
                {config.sop_terkonfirmasi ? (
                  <ShieldCheck size={13} aria-hidden="true" />
                ) : (
                  <AlertTriangle size={13} aria-hidden="true" />
                )}
                <span className="whitespace-nowrap">
                  {config.sop_terkonfirmasi ? "SOP Resmi" : "SOP Sementara"}
                </span>
                <Info size={12} className="opacity-70" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setShowKonfigModal(true)}
                className="pm-btn pm-btn-secondary pm-btn-sm"
                title="Pengaturan Klasifikasi & Kop Surat"
              >
                <Settings size={13} aria-hidden="true" />
                <span className="hidden xl:inline">Pengaturan</span>
              </button>
            </div>
          </div>

          {showSopInfo && (
            <div
              ref={sopTrayRef}
              className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef0f6] bg-[#f9fafc] px-4 py-3 text-[12.5px] text-[#475569]"
            >
              <p className="min-w-0 flex-1 leading-relaxed">
                <strong className="font-semibold text-[#111827]">
                  {config.sop_terkonfirmasi
                    ? "Klasifikasi Terkonfirmasi SOP:"
                    : "Konfigurasi Sementara (menunggu konfirmasi SOP PDAM):"}
                </strong>{" "}
                Himbauan biasa{" "}
                <strong className="text-[#111827] tabular-nums">
                  1–{config.batas_himbauan_biasa_bulan} bln
                </strong>{" "}
                · Kandidat SP{" "}
                <strong className="text-[#111827] tabular-nums">
                  &ge; {config.min_bulan_kandidat_sp} bln
                </strong>{" "}
                · Kandidat lanjutan{" "}
                <strong className="text-[#111827] tabular-nums">
                  &ge; {config.min_bulan_kandidat_pemutusan} bln
                </strong>
                . Seluruh penerbitan SP, verifikasi pembayaran, dan Berita Acara diputuskan manual oleh Admin.
              </p>
              <button
                type="button"
                onClick={() => setShowKonfigModal(true)}
                className="pm-btn pm-btn-soft pm-btn-sm shrink-0"
              >
                <Settings size={13} aria-hidden="true" />
                Ubah Pengaturan
              </button>
            </div>
          )}
        </section>

        {/* Main Table Card — Single-Row Command Bar + Full 23-Column Ledger */}
        <section
          data-anim="panel"
          className="pm-card overflow-hidden"
          aria-labelledby="tl-table-title"
        >
          {/* Sleek Unified Single-Row Command Bar */}
          <div className="flex flex-col gap-3 border-b border-[#eef0f6] px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:gap-4">
            <div className="flex shrink-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] border border-[#c7d2fe] bg-[#eef2ff] text-[#4f46e5]">
                <ClipboardCheck size={15} aria-hidden="true" />
              </span>
              <div className="flex items-baseline gap-2">
                <h2 id="tl-table-title" className="text-[15px] font-semibold tracking-tight text-[#111827] whitespace-nowrap">
                  Daftar Pemantauan
                </h2>
                <span className="rounded-full bg-[#eff1f7] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#475569] tabular-nums">
                  {loading ? "…" : totalData.toLocaleString("id-ID")}
                </span>
              </div>
            </div>

            <div className="relative min-w-0 flex-1">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]"
                aria-hidden="true"
              />
              <input
                id="tl-search"
                type="text"
                aria-label="Cari pelanggan"
                placeholder="Cari no. pelanggan, ID, nama, atau alamat..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pm-input min-h-[38px] pl-10 pr-9 text-[13px]"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setDebouncedSearch("");
                    setPage(1);
                  }}
                  aria-label="Hapus kata kunci pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#64748b] hover:bg-[#eff1f7] hover:text-[#111827] cursor-pointer"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between gap-2 lg:justify-end">
              <button
                type="button"
                aria-expanded={showFilters}
                onClick={() => setShowFilters((prev) => !prev)}
                className={`pm-btn pm-btn-sm ${
                  showFilters || activeAdvancedFilterCount > 0
                    ? "pm-btn-soft"
                    : "pm-btn-secondary"
                }`}
              >
                <SlidersHorizontal size={13} aria-hidden="true" />
                Filter
                {activeAdvancedFilterCount > 0 && (
                  <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#4f46e5] px-1.5 font-mono text-[10.5px] font-semibold text-white tabular-nums">
                    {activeAdvancedFilterCount}
                  </span>
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowEksporModal(true)}
                  className="pm-btn pm-btn-primary pm-btn-sm"
                >
                  <Download size={14} aria-hidden="true" />
                  Ekspor
                </button>
                <button
                  type="button"
                  onClick={fetchData}
                  disabled={loading}
                  aria-label="Muat ulang data"
                  title="Muat ulang"
                  className="pm-btn pm-btn-secondary pm-btn-sm px-2.5"
                >
                  <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {/* Collapsible Advanced Filter Drawer (0px height when collapsed) */}
          {showFilters && (
            <div
              ref={filterTrayRef}
              className="border-b border-[#eef0f6] bg-[#f9fafc] px-4 py-4 sm:px-5"
            >
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-6">
                <div>
                  <label htmlFor="tl-kandidat" className="pm-label">
                    Kandidat
                  </label>
                  <select
                    id="tl-kandidat"
                    value={kandidat}
                    onChange={(e) => {
                      setKandidat(e.target.value);
                      setPage(1);
                    }}
                    className="pm-input min-h-[38px] text-[13px]"
                  >
                    <option value="semua">Semua Kandidat</option>
                    <option value="himbauan_biasa">Himbauan Biasa</option>
                    <option value="kandidat_sp">Kandidat SP</option>
                    <option value="kandidat_pemutusan">Kandidat Lanjutan</option>
                    <option value="selesai">Selesai / Lunas</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tl-bulan" className="pm-label">
                    Bulan Tunggakan
                  </label>
                  <select
                    id="tl-bulan"
                    value={bulan}
                    onChange={(e) => {
                      setBulan(e.target.value);
                      setPage(1);
                    }}
                    className="pm-input min-h-[38px] text-[13px]"
                  >
                    <option value="semua">Semua Bulan</option>
                    <option value="1-2">1–{config.batas_himbauan_biasa_bulan} Bln (Biasa)</option>
                    <option value="3+">&ge; {config.min_bulan_kandidat_sp} Bln</option>
                    <option value="kandidat_pemutusan">
                      &ge; {config.min_bulan_kandidat_pemutusan} Bln
                    </option>
                    <option value="1">1 Bulan</option>
                    <option value="2">2 Bulan</option>
                    <option value="3">3 Bulan</option>
                    <option value="4">4 Bulan</option>
                    <option value="5">5 Bulan</option>
                    <option value="0">0 Bulan</option>
                    <option value="data_belum_tersedia">Belum Tersedia</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tl-pembayaran" className="pm-label">
                    Status Pembayaran
                  </label>
                  <select
                    id="tl-pembayaran"
                    value={statusPembayaran}
                    onChange={(e) => {
                      setStatusPembayaran(e.target.value);
                      setPage(1);
                    }}
                    className="pm-input min-h-[38px] text-[13px]"
                  >
                    <option value="semua">Semua Status</option>
                    <option value="belum_diverifikasi">Belum Diverifikasi</option>
                    <option value="masih_menunggak">Masih Menunggak</option>
                    <option value="lunas_terverifikasi">Lunas Terverifikasi</option>
                    <option value="perlu_klarifikasi">Perlu Klarifikasi</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="tl-status-tindakan" className="pm-label">
                    Status Tindak Lanjut
                  </label>
                  <select
                    id="tl-status-tindakan"
                    value={statusTindakLanjut}
                    onChange={(e) => {
                      setStatusTindakLanjut(e.target.value);
                      setPage(1);
                    }}
                    className="pm-input min-h-[38px] text-[13px]"
                  >
                    <option value="semua">Semua Tindakan</option>
                    {Object.entries(LABEL_TINDAK_LANJUT).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="tl-tgl-mulai" className="pm-label">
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
                    className="pm-input min-h-[38px] text-[12.5px]"
                  />
                </div>

                <div>
                  <label htmlFor="tl-tgl-akhir" className="pm-label">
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
                    className="pm-input min-h-[38px] text-[12.5px]"
                  />
                </div>
              </div>

              <div className="mt-3.5 flex items-center justify-between gap-3">
                <p className="text-[12px] text-[#64748b] tabular-nums">
                  {loading
                    ? "Memperbarui hasil..."
                    : `${totalData.toLocaleString("id-ID")} episode cocok`}
                </p>
                <div className="flex items-center gap-2">
                  {hasActiveFilter && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="pm-btn pm-btn-secondary pm-btn-sm"
                    >
                      <RotateCcw size={13} aria-hidden="true" />
                      Reset Semua
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowFilters(false)}
                    className="pm-btn pm-btn-soft pm-btn-sm"
                  >
                    Tutup Panel
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Active Filter Chips Row (only rendered when filters are active) */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-b border-[#eef0f6] bg-[#fcfdff] px-4 py-2.5 sm:px-5">
              {activeChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={chip.clear}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#c7d2fe] bg-[#eef2ff] px-2.5 py-1 text-[11.5px] font-medium text-[#3730a3] transition-colors hover:bg-[#e0e7ff] cursor-pointer"
                >
                  <span>{chip.label}</span>
                  <X size={11} aria-hidden="true" />
                </button>
              ))}
              <button
                type="button"
                onClick={handleReset}
                className="ml-1 text-[11.5px] font-medium text-[#64748b] hover:text-[#be123c] hover:underline cursor-pointer"
              >
                Reset semua
              </button>
            </div>
          )}

          {error && (
            <div className="px-4 pt-4 sm:px-5">
              <MessageBar
                tone="danger"
                actions={
                  <button
                    type="button"
                    onClick={fetchData}
                    className="pm-btn pm-btn-secondary pm-btn-sm"
                  >
                    Coba Lagi
                  </button>
                }
              >
                {error}
              </MessageBar>
            </div>
          )}

          {/* Subtle Desktop Scroll Controls Strip */}
          {!loading && rows.length > 0 && (
            <div className="hidden items-center justify-between gap-3 border-b border-[#eef0f6] bg-[#fcfdff] px-5 py-2 text-[11.5px] text-[#64748b] lg:flex">
              <div className="flex items-center gap-2">
                <span>
                  23 kolom properti terpisah · <strong className="font-medium text-[#334155]">Nama</strong> &amp;{" "}
                  <strong className="font-medium text-[#334155]">Aksi</strong> tetap menempel saat digeser
                </span>
                <span className="text-[#cbd5e1]">•</span>
                <span className="tabular-nums">
                  WA: <strong className="text-[#047857]">{summary.berhasilDihimbau || 0}</strong> berhasil,{" "}
                  <strong className="text-[#be123c]">{summary.gagalKirim || 0}</strong> gagal
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => scrollTableBy(-420)}
                  aria-label="Geser tabel ke kiri"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#e6e9f2] bg-white text-[#475569] hover:border-[#c7d2fe] hover:bg-[#eef2ff] hover:text-[#4338ca] cursor-pointer"
                >
                  <ChevronLeft size={13} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTableBy(420)}
                  aria-label="Geser tabel ke kanan"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#e6e9f2] bg-white text-[#475569] hover:border-[#c7d2fe] hover:bg-[#eef2ff] hover:text-[#4338ca] cursor-pointer"
                >
                  <ChevronRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}

          {/* Mobile & Tablet Portrait Record Cards (all separated properties retained) */}
          {!loading && rows.length > 0 && (
            <div className="divide-y divide-[#eef0f6] lg:hidden md:grid md:grid-cols-2 md:gap-4 md:divide-y-0 md:bg-[#f9fafc] md:p-5">
              {rows.map((item, idx) => (
                <article
                  key={item.id}
                  className="p-4 sm:p-5 md:rounded-[14px] md:border md:border-[#e6e9f2] md:bg-white md:shadow-[var(--pm-shadow-xs)]"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-[14.5px] font-semibold text-[#111827]">
                        {item.nama || "—"}
                      </h3>
                      <div className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-[11.5px] text-[#475569] tabular-nums">
                          {item.no_pelanggan || "—"}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap ${
                            Number(item.episode_ke || 1) > 1
                              ? "border-[#c7d2fe] bg-[#eef2ff] text-[#3730a3]"
                              : "border-[#e2e8f0] bg-[#f8fafc] text-[#64748b]"
                          }`}
                        >
                          Ep {item.episode_ke || 1}
                        </span>
                      </div>
                    </div>
                    <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-[#f4f6fb] px-1.5 font-mono text-[11.5px] font-medium text-[#64748b] tabular-nums">
                      {(currentPage - 1) * currentLimit + idx + 1}
                    </span>
                  </div>

                  <dl className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-[#eef0f6] pt-3.5 text-[12px]">
                    <div>
                      <dt className="text-[#64748b]">ID Pelanggan</dt>
                      <dd className="mt-0.5 break-all font-mono text-[#111827]">
                        {item.id_pelanggan || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748b]">No. WhatsApp</dt>
                      <dd className="mt-0.5 break-all font-mono text-[#111827]">
                        {item.hp || "—"}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748b]">Alamat</dt>
                      <dd className="mt-0.5 break-words text-[#334155]">{item.alamat || "—"}</dd>
                    </div>

                    <div>
                      <dt className="text-[#64748b]">Bulan Tunggakan</dt>
                      <dd className="mt-1">
                        <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap tabular-nums ${getBulanPillClasses(item.bulan_tunggakan)}`}>
                          {item.bulan_tunggakan === null || item.bulan_tunggakan === undefined
                            ? "Belum tersedia"
                            : `${item.bulan_tunggakan} bulan`}
                        </span>
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748b]">Total Tunggakan</dt>
                      <dd className="mt-0.5 font-semibold text-[#111827] tabular-nums">
                        {formatRupiahCell(item.total_tunggakan)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748b]">Tagihan</dt>
                      <dd className="mt-0.5 text-[#334155] tabular-nums">
                        {formatRupiahCell(item.tagihan)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748b]">Denda</dt>
                      <dd className="mt-0.5 text-[#334155] tabular-nums">
                        {formatRupiahCell(item.denda)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-[#64748b]">Tgl Himbauan</dt>
                      <dd className="mt-0.5 text-[#111827] tabular-nums">
                        {formatTanggalSingkat(item.tanggal_himbauan)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748b]">Usia Himbauan</dt>
                      <dd className="mt-0.5 text-[#334155] tabular-nums">
                        {item.hari_setelah_himbauan === null || item.hari_setelah_himbauan === undefined
                          ? "—"
                          : `${item.hari_setelah_himbauan} hari`}
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748b]">Hasil WA</dt>
                      <dd className="mt-1">
                        <StatusBadge type="hasilWaDetail" value={item.hasil_pengiriman} />
                        {item.keterangan_pengiriman && (
                          <span className="mt-1 block text-[11.5px] text-[#be123c]">
                            {item.keterangan_pengiriman}
                          </span>
                        )}
                      </dd>
                    </div>

                    <div className="col-span-2 sm:col-span-1">
                      <dt className="text-[#64748b]">Kandidat</dt>
                      <dd className="mt-1">
                        <StatusBadge
                          type="kandidat"
                          value={item.klasifikasi_kandidat?.kode}
                          customLabel={item.klasifikasi_kandidat?.label || "—"}
                        />
                      </dd>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <dt className="text-[#64748b]">Status Pembayaran</dt>
                      <dd className="mt-1">
                        <StatusBadge type="pembayaran" value={item.status_pembayaran} />
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748b]">Status Tindak Lanjut</dt>
                      <dd className="mt-1">
                        <StatusBadge type="tindakLanjutFull" value={item.status_tindak_lanjut} />
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748b]">Tgl Tindakan Terakhir</dt>
                      <dd className="mt-0.5 text-[#334155] tabular-nums">
                        {formatTanggalSingkat(item.tanggal_tindakan_terakhir)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[#64748b]">Jumlah Dokumen</dt>
                      <dd className="mt-0.5 text-[#334155] tabular-nums">
                        {Number(item.jumlah_dokumen || 0)} dokumen
                      </dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748b]">Catatan Terakhir</dt>
                      <dd className="mt-0.5 text-[#334155]">{item.catatan_terakhir || "—"}</dd>
                    </div>
                    <div className="col-span-2">
                      <dt className="text-[#64748b]">Sumber Upload</dt>
                      <dd className="mt-0.5 break-all font-mono text-[11.5px] text-[#64748b]">
                        {item.sumber_upload_terakhir || "—"}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => navigate(`/tindak-lanjut/${item.id}`)}
                    className="pm-btn pm-btn-soft mt-4 w-full"
                  >
                    <Eye size={14} aria-hidden="true" />
                    Detail &amp; Tindak Lanjut
                  </button>
                </article>
              ))}
            </div>
          )}

          {!loading && rows.length === 0 && (
            <div className="p-10 text-center text-[13.5px] text-[#64748b] lg:hidden">
              {error
                ? "Data belum dapat dimuat. Gunakan tombol Coba Lagi."
                : hasActiveFilter
                  ? "Tidak ada data tindak lanjut yang sesuai filter."
                  : "Belum ada pelanggan dalam pemantauan tindak lanjut."}
            </div>
          )}
          {loading && (
            <div className="p-10 text-center text-[13.5px] text-[#64748b] lg:hidden">
              Memuat status tindak lanjut...
            </div>
          )}

          {/* Wide Spacious Executive Desktop Table (23 Individually Separated Columns) */}
          <div
            ref={tableScrollRef}
            className="pm-scroll-x hidden w-full overflow-x-auto lg:block"
          >
            <table className="pm-ledger-table">
              <thead>
                <tr className="pm-ledger-groups">
                  <th colSpan={2} className="pm-sticky-left-group">
                    Pelanggan
                  </th>
                  <th colSpan={5} className="pm-group-start">
                    Identitas &amp; Kontak
                  </th>
                  <th colSpan={4} className="pm-group-start">
                    Rincian Tunggakan (Snapshot)
                  </th>
                  <th colSpan={4} className="pm-group-start">
                    Pengingat WhatsApp
                  </th>
                  <th colSpan={4} className="pm-group-start">
                    Status &amp; Tindak Lanjut
                  </th>
                  <th colSpan={3} className="pm-group-start">
                    Catatan &amp; Arsip
                  </th>
                  <th rowSpan={2} className="pm-sticky-right text-center">
                    Aksi
                  </th>
                </tr>
                <tr className="pm-ledger-cols">
                  <th className="pm-sticky-left-0 w-[52px] min-w-[52px] max-w-[52px] text-center">
                    No
                  </th>
                  <th className="pm-sticky-left-1 w-[196px] min-w-[196px] max-w-[196px]">
                    Nama Pelanggan
                  </th>
                  <th className="pm-group-start min-w-[132px]">No. Pelanggan</th>
                  <th className="min-w-[116px]">ID Pelanggan</th>
                  <th className="min-w-[82px]">Episode</th>
                  <th className="min-w-[230px]">Alamat</th>
                  <th className="min-w-[132px]">No. WhatsApp</th>
                  <th className="pm-group-start min-w-[110px]">Bulan</th>
                  <th className="min-w-[126px] text-right">Tagihan</th>
                  <th className="min-w-[116px] text-right">Denda</th>
                  <th className="min-w-[140px] text-right">Total Tunggakan</th>
                  <th className="pm-group-start min-w-[152px]">Tgl Himbauan</th>
                  <th className="min-w-[92px]">Usia</th>
                  <th className="min-w-[215px]">Hasil WA</th>
                  <th className="min-w-[220px]">Keterangan WA</th>
                  <th className="pm-group-start min-w-[195px]">Kandidat</th>
                  <th className="min-w-[180px]">Status Pembayaran</th>
                  <th className="min-w-[230px]">Status Tindak Lanjut</th>
                  <th className="min-w-[156px]">Tgl Tindakan Terakhir</th>
                  <th className="pm-group-start min-w-[100px] text-center">Dokumen</th>
                  <th className="min-w-[240px]">Catatan Terakhir</th>
                  <th className="min-w-[170px]">Sumber Upload</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={23} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-3 text-[#64748b]">
                        <Loader2
                          size={22}
                          className="animate-spin text-[#4f46e5]"
                          aria-hidden="true"
                        />
                        <span className="text-[13.5px]">Memuat status tindak lanjut...</span>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={23} className="py-16 text-center">
                      <div className="flex flex-col items-center gap-2.5 px-4 text-[#64748b]">
                        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4f6fb] text-[#94a3b8]">
                          <ClipboardCheck size={22} aria-hidden="true" />
                        </span>
                        <span className="text-[14px] font-medium text-[#334155]">
                          {hasActiveFilter
                            ? "Tidak ada data tindak lanjut yang sesuai filter."
                            : "Belum ada pelanggan dalam pemantauan tindak lanjut."}
                        </span>
                        <span className="text-[12.5px] text-[#64748b]">
                          {hasActiveFilter
                            ? "Coba ubah atau reset filter di atas untuk menampilkan data lainnya."
                            : "Pelanggan masuk otomatis setelah himbauan WhatsApp diproses atau ditambahkan dari menu Data Pelanggan."}
                        </span>
                        {hasActiveFilter && (
                          <button
                            type="button"
                            onClick={handleReset}
                            className="pm-btn pm-btn-soft pm-btn-sm mt-1"
                          >
                            Reset semua filter
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  rows.map((item, idx) => {
                    const docCount = Number(item.jumlah_dokumen || 0);
                    return (
                      <tr key={item.id}>
                        {/* 1. No (sticky left 0) */}
                        <td className="pm-sticky-left-0 w-[52px] min-w-[52px] max-w-[52px] text-center">
                          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#f4f6fb] px-1.5 font-mono text-[11px] font-medium text-[#64748b] tabular-nums">
                            {(currentPage - 1) * currentLimit + idx + 1}
                          </span>
                        </td>

                        {/* 2. Nama Pelanggan (sticky left 52px) */}
                        <td className="pm-sticky-left-1 w-[196px] min-w-[196px] max-w-[196px]">
                          <div className="truncate font-semibold text-[#111827]" title={item.nama || ""}>
                            {item.nama || "—"}
                          </div>
                        </td>

                        {/* 3. No. Pelanggan */}
                        <td className="pm-group-start font-mono text-[12px] font-medium text-[#111827] whitespace-nowrap tabular-nums">
                          {item.no_pelanggan || "—"}
                        </td>

                        {/* 4. ID Pelanggan */}
                        <td className="font-mono text-[12px] text-[#64748b] whitespace-nowrap tabular-nums">
                          {item.id_pelanggan || "—"}
                        </td>

                        {/* 5. Episode */}
                        <td className="whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                              Number(item.episode_ke || 1) > 1
                                ? "border-[#c7d2fe] bg-[#eef2ff] text-[#3730a3]"
                                : "border-[#e2e8f0] bg-[#f8fafc] text-[#64748b]"
                            }`}
                          >
                            Ep {item.episode_ke || 1}
                          </span>
                        </td>

                        {/* 6. Alamat */}
                        <td className="max-w-[260px] text-[12.5px] leading-snug text-[#475569]">
                          <span className="line-clamp-2" title={item.alamat || ""}>
                            {item.alamat || "—"}
                          </span>
                        </td>

                        {/* 7. No. WhatsApp */}
                        <td className="font-mono text-[12px] text-[#334155] whitespace-nowrap tabular-nums">
                          {item.hp || "—"}
                        </td>

                        {/* 8. Bulan Tunggakan */}
                        <td className="pm-group-start whitespace-nowrap">
                          <span
                            className={`inline-block rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium tabular-nums ${getBulanPillClasses(item.bulan_tunggakan)}`}
                          >
                            {item.bulan_tunggakan === null || item.bulan_tunggakan === undefined
                              ? "Belum tersedia"
                              : `${item.bulan_tunggakan} bulan`}
                          </span>
                        </td>

                        {/* 9. Tagihan */}
                        <td className="text-right whitespace-nowrap text-[12.5px] text-[#334155] tabular-nums">
                          {formatRupiahCell(item.tagihan)}
                        </td>

                        {/* 10. Denda */}
                        <td className="text-right whitespace-nowrap text-[12.5px] text-[#334155] tabular-nums">
                          {formatRupiahCell(item.denda)}
                        </td>

                        {/* 11. Total Tunggakan */}
                        <td className="text-right whitespace-nowrap text-[13px] font-semibold text-[#111827] tabular-nums">
                          {formatRupiahCell(item.total_tunggakan)}
                        </td>

                        {/* 12. Tgl Himbauan */}
                        <td className="pm-group-start whitespace-nowrap text-[12px] text-[#334155] tabular-nums">
                          {formatTanggalSingkat(item.tanggal_himbauan)}
                        </td>

                        {/* 13. Usia (hari_setelah_himbauan) */}
                        <td className="whitespace-nowrap text-[12px] text-[#64748b] tabular-nums">
                          {item.hari_setelah_himbauan === null ||
                          item.hari_setelah_himbauan === undefined
                            ? "—"
                            : `${item.hari_setelah_himbauan} hari`}
                        </td>

                        {/* 14. Hasil WA */}
                        <td className="whitespace-nowrap">
                          <StatusBadge type="hasilWaDetail" value={item.hasil_pengiriman} />
                        </td>

                        {/* 15. Keterangan WA */}
                        <td className="max-w-[240px] text-[12px] leading-snug">
                          {item.keterangan_pengiriman ? (
                            <span
                              className={`line-clamp-2 ${
                                item.hasil_pengiriman === "gagal"
                                  ? "text-[#be123c]"
                                  : "text-[#475569]"
                              }`}
                              title={item.keterangan_pengiriman}
                            >
                              {item.keterangan_pengiriman}
                            </span>
                          ) : (
                            <span className="text-[#94a3b8]">—</span>
                          )}
                        </td>

                        {/* 16. Kandidat */}
                        <td className="pm-group-start whitespace-nowrap">
                          <StatusBadge
                            type="kandidat"
                            value={item.klasifikasi_kandidat?.kode}
                            customLabel={item.klasifikasi_kandidat?.label || "—"}
                          />
                        </td>

                        {/* 17. Status Pembayaran */}
                        <td className="whitespace-nowrap">
                          <StatusBadge type="pembayaran" value={item.status_pembayaran} />
                        </td>

                        {/* 18. Status Tindak Lanjut */}
                        <td className="whitespace-nowrap">
                          <StatusBadge type="tindakLanjutFull" value={item.status_tindak_lanjut} />
                        </td>

                        {/* 19. Tgl Tindakan Terakhir */}
                        <td className="whitespace-nowrap text-[12px] text-[#475569] tabular-nums">
                          {formatTanggalSingkat(item.tanggal_tindakan_terakhir)}
                        </td>

                        {/* 20. Jumlah Dokumen */}
                        <td className="pm-group-start text-center whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums ${
                              docCount > 0
                                ? "border-[#c7d2fe] bg-[#eef2ff] text-[#3730a3]"
                                : "border-[#e2e8f0] bg-[#f8fafc] text-[#94a3b8]"
                            }`}
                          >
                            <FileText size={11} aria-hidden="true" />
                            {docCount}
                          </span>
                        </td>

                        {/* 21. Catatan Terakhir */}
                        <td className="max-w-[260px] text-[12px] leading-snug text-[#475569]">
                          <span className="line-clamp-2" title={item.catatan_terakhir || ""}>
                            {item.catatan_terakhir || "—"}
                          </span>
                        </td>

                        {/* 22. Sumber Upload */}
                        <td className="max-w-[180px] font-mono text-[11.5px] text-[#64748b]">
                          <span className="block truncate" title={item.sumber_upload_terakhir || ""}>
                            {item.sumber_upload_terakhir || "—"}
                          </span>
                        </td>

                        {/* 23. Aksi (sticky right 0) */}
                        <td className="pm-sticky-right text-center whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => navigate(`/tindak-lanjut/${item.id}`)}
                            className="pm-btn pm-btn-soft pm-btn-sm"
                          >
                            <Eye size={13} aria-hidden="true" />
                            Detail
                          </button>
                        </td>
                      </tr>
                    );
                  })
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
