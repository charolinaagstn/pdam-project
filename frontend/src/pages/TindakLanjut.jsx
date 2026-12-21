import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  getTindakLanjut,
  getKonfigurasiTindakLanjut,
  updateKonfigurasiTindakLanjut,
  eksporLaporanExcel,
} from "../services/api";
import {
  ClipboardCheck,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  Download,
  Settings,
  Eye,
  X,
  Info,
  CheckCircle2,
  Loader2,
} from "lucide-react";

const LIMIT_OPTIONS = [20, 50, 100];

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

const JENIS_LAPORAN_OPTIONS = [
  { value: "monitoring_tindak_lanjut", label: "Daftar Monitoring Tindak Lanjut" },
  { value: "riwayat_pengiriman", label: "Riwayat Pengiriman Himbauan WA" },
  { value: "rekap_sp", label: "Rekap Penerbitan SP1, SP2, dan SP3" },
  { value: "rekap_pemutusan_sementara", label: "Rekap Surat Pemberitahuan Pemutusan Sementara" },
  { value: "rekap_berita_acara", label: "Rekap Tindakan Petugas & Berita Acara" },
  { value: "rekap_verifikasi_pembayaran", label: "Rekap Status Verifikasi Pembayaran" },
];

function getPembayaranBadge(status) {
  if (status === "lunas_terverifikasi") {
    return "bg-green-50 text-green-700 border-green-200";
  }
  if (status === "masih_menunggak") {
    return "bg-red-50 text-red-700 border-red-200";
  }
  if (status === "perlu_klarifikasi") {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-slate-50 text-slate-600 border-slate-200";
}

function getTindakLanjutBadge(status) {
  if (status === "selesai" || status === "pemutusan_sementara_terlaksana") {
    return "bg-green-50 text-green-700 border-green-200";
  }
  if (status === "sp1" || status === "sp2" || status === "sp3" || status === "proses_lapangan") {
    return "bg-blue-50 text-blue-700 border-blue-200";
  }
  if (status === "surat_pemutusan_sementara" || status === "ditunda_dibatalkan") {
    return "bg-amber-50 text-amber-700 border-amber-200";
  }
  return "bg-slate-50 text-slate-600 border-slate-200";
}

function getKandidatBadge(kode) {
  if (kode === "selesai") return "bg-green-50 text-green-700 border-green-200";
  if (kode === "kandidat_pemutusan") return "bg-amber-50 text-amber-700 border-amber-200";
  if (kode === "kandidat_sp") return "bg-blue-50 text-blue-700 border-blue-200";
  return "bg-slate-50 text-slate-600 border-slate-200";
}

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

function getPageNumbers(currentPage, totalPages) {
  const pages = [];
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (currentPage > 3) pages.push("...");
    for (
      let i = Math.max(2, currentPage - 1);
      i <= Math.min(totalPages - 1, currentPage + 1);
      i++
    ) {
      pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push("...");
    pages.push(totalPages);
  }
  return pages;
}

// ── Modal Konfigurasi Aturan Klasifikasi & Kop Surat ──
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
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl overflow-hidden animate-[masuk-pudar_0.2s_ease]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Settings size={16} className="text-blue-600" />
            </div>
            <h3 className="font-judul text-[15px] font-bold text-slate-900">
              Konfigurasi Klasifikasi &amp; Template Surat
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
          {loading ? (
            <div className="py-8 flex justify-center">
              <Loader2 size={22} className="text-blue-600 animate-spin" />
            </div>
          ) : (
            <>
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-[12px] text-amber-800 leading-relaxed">
                Ambang batas bulan di bawah ini hanya berfungsi sebagai penanda kandidat pada daftar pemantauan dan dapat diubah sesuai SOP PDAM Tirta Musi KM IV. Tidak ada penerbitan surat atau pemutusan otomatis.
              </div>

              {err && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-[12.5px] text-red-700">
                  {err}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                    Batas Himbauan Biasa (Bln)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.batas_himbauan_biasa_bulan}
                    onChange={(e) =>
                      setForm({ ...form, batas_himbauan_biasa_bulan: e.target.value })
                    }
                    className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                    Min. Kandidat SP (Bln)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.min_bulan_kandidat_sp}
                    onChange={(e) =>
                      setForm({ ...form, min_bulan_kandidat_sp: e.target.value })
                    }
                    className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                    Min. Kandidat Lanjutan (Bln)
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.min_bulan_kandidat_pemutusan}
                    onChange={(e) =>
                      setForm({ ...form, min_bulan_kandidat_pemutusan: e.target.value })
                    }
                    className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                    Judul Kop Unit (untuk PDF Surat)
                  </label>
                  <input
                    type="text"
                    value={form.kop_unit}
                    onChange={(e) => setForm({ ...form, kop_unit: e.target.value })}
                    className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                    Alamat Kop Unit
                  </label>
                  <input
                    type="text"
                    value={form.kop_alamat}
                    onChange={(e) => setForm({ ...form, kop_alamat: e.target.value })}
                    className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                      Jabatan Penandatangan PDF
                    </label>
                    <input
                      type="text"
                      value={form.penandatangan_jabatan}
                      onChange={(e) =>
                        setForm({ ...form, penandatangan_jabatan: e.target.value })
                      }
                      className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11.5px] font-semibold text-slate-700 mb-1">
                      Nama Penandatangan PDF
                    </label>
                    <input
                      type="text"
                      value={form.penandatangan_nama}
                      onChange={(e) =>
                        setForm({ ...form, penandatangan_nama: e.target.value })
                      }
                      className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 pt-1 text-[12.5px] text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.sop_terkonfirmasi === "true"}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        sop_terkonfirmasi: e.target.checked ? "true" : "false",
                      })
                    }
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  Tandai aturan ambang bulan sudah dikonfirmasi sesuai SOP resmi PDAM
                </label>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl text-[13px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-xl text-[13px] font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan Konfigurasi"}
                </button>
              </div>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

// ── Modal Ekspor Laporan Excel (6 Jenis Laporan) ──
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
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-[masuk-pudar_0.2s_ease]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
              <Download size={16} className="text-blue-600" />
            </div>
            <h3 className="font-judul text-[15px] font-bold text-slate-900">
              Ekspor Laporan Excel (.xlsx)
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-100"
          >
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleExport} className="p-6 space-y-4">
          {err && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-[12.5px] text-red-700">
              {err}
            </div>
          )}

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1">
              Jenis Laporan
            </label>
            <select
              value={jenis}
              onChange={(e) => handleJenisChange(e.target.value)}
              className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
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
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                Periode Mulai
              </label>
              <input
                type="date"
                value={tanggalMulai}
                onChange={(e) => setTanggalMulai(e.target.value)}
                className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-slate-700 mb-1">
                Periode Akhir
              </label>
              <input
                type="date"
                value={tanggalAkhir}
                onChange={(e) => setTanggalAkhir(e.target.value)}
                className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[12px] font-semibold text-slate-700 mb-1">
              Filter Status Laporan
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 text-[13px] border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:border-blue-400 focus:outline-none"
            >
              {(statusOptionsByJenis[jenis] || []).map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11.5px] text-slate-500">
            Laporan dihasilkan sesuai data aktual di database. Status yang belum diverifikasi tidak akan ditandai sebagai lunas.
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-[13px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={exporting}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[13px] font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              <Download size={14} />
              {exporting ? "Mengekspor..." : "Unduh Excel"}
            </button>
          </div>
        </form>
      </div>
    </div>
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
      <div className="page-content min-h-[calc(100vh-65px)] space-y-5">
        {/* Banner Informasi Aturan Konfigurasi */}
        <div
          className={`rounded-2xl border px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap ${
            config.sop_terkonfirmasi
              ? "bg-blue-50/70 border-blue-200 text-blue-800"
              : "bg-amber-50/80 border-amber-200 text-amber-900"
          }`}
        >
          <div className="flex items-start gap-2.5 text-[12.5px] leading-relaxed">
            {config.sop_terkonfirmasi ? (
              <CheckCircle2 size={17} className="text-blue-600 flex-shrink-0 mt-0.5" />
            ) : (
              <Info size={17} className="text-amber-600 flex-shrink-0 mt-0.5" />
            )}
            <div>
              <span className="font-semibold">
                {config.sop_terkonfirmasi
                  ? "Aturan Klasifikasi Terkonfirmasi SOP:"
                  : "Aturan Klasifikasi Mengikuti Konfigurasi Sementara (Menunggu Konfirmasi SOP PDAM):"}
              </span>{" "}
              Himbauan biasa 1–{config.batas_himbauan_biasa_bulan} bln • Kandidat SP &ge;{" "}
              {config.min_bulan_kandidat_sp} bln • Kandidat tindakan lanjutan &ge;{" "}
              {config.min_bulan_kandidat_pemutusan} bln. Seluruh penerbitan SP, verifikasi pembayaran, dan Berita Acara diputuskan secara manual oleh Admin.
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowKonfigModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <Settings size={13} />
            Atur Klasifikasi &amp; Kop
          </button>
        </div>

        {/* Kartu Ringkasan Keseluruhan Sesuai Filter */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              Total Pemantauan
            </div>
            <div className="font-judul text-[22px] font-bold text-slate-900 mt-1">
              {loading ? "..." : (summary.total || 0).toLocaleString("id-ID")}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              Himbauan WA: {summary.berhasilDihimbau || 0} berhasil • {summary.gagalKirim || 0} gagal
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              Belum Diverifikasi
            </div>
            <div className="font-judul text-[22px] font-bold text-amber-600 mt-1">
              {loading ? "..." : (summary.belumDiverifikasi || 0).toLocaleString("id-ID")}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Menunggu pemeriksaan resmi</div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              Kandidat SP / Lanjutan
            </div>
            <div className="font-judul text-[22px] font-bold text-blue-600 mt-1">
              {loading
                ? "..."
                : ((summary.kandidatSp || 0) + (summary.kandidatPemutusan || 0)).toLocaleString(
                    "id-ID",
                  )}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">
              SP: {summary.kandidatSp || 0} • Lanjutan: {summary.kandidatPemutusan || 0}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">
              Lunas Terverifikasi
            </div>
            <div className="font-judul text-[22px] font-bold text-green-600 mt-1">
              {loading ? "..." : (summary.lunasTerverifikasi || 0).toLocaleString("id-ID")}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5">Berdasarkan verifikasi Admin</div>
          </div>
        </div>

        {/* Card Utama Tabel Tindak Lanjut */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          {/* Header Card */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 flex-wrap gap-3">
            <div className="flex items-center gap-2 flex-wrap ml-auto">
              <button
                type="button"
                onClick={() => setShowEksporModal(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-[12px] font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                <Download size={13} />
                Ekspor Laporan
              </button>
              <button
                type="button"
                onClick={fetchData}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
                Muat Ulang
              </button>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="px-5 py-4 bg-slate-50/60 border-b border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              <div className="lg:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  Cari Pelanggan
                </label>
                <div className="relative">
                  <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="No. pelanggan atau nama..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400"
                  />
                </div>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  Bulan Tunggakan
                </label>
                <select
                  value={bulan}
                  onChange={(e) => {
                    setBulan(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 text-slate-700"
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
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  Status Pembayaran
                </label>
                <select
                  value={statusPembayaran}
                  onChange={(e) => {
                    setStatusPembayaran(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 text-slate-700"
                >
                  <option value="semua">Semua Status</option>
                  <option value="belum_diverifikasi">Belum Diverifikasi</option>
                  <option value="masih_menunggak">Masih Menunggak</option>
                  <option value="lunas_terverifikasi">Lunas Terverifikasi</option>
                  <option value="perlu_klarifikasi">Perlu Klarifikasi</option>
                </select>
              </div>

              <div className="lg:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                  Status Tindak Lanjut
                </label>
                <select
                  value={statusTindakLanjut}
                  onChange={(e) => {
                    setStatusTindakLanjut(e.target.value);
                    setPage(1);
                  }}
                  className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 text-slate-700"
                >
                  <option value="semua">Semua Tindakan</option>
                  {Object.entries(LABEL_TINDAK_LANJUT).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                    Himbauan Mulai
                  </label>
                  <input
                    type="date"
                    value={tanggalMulai}
                    onChange={(e) => {
                      setTanggalMulai(e.target.value);
                      setPage(1);
                    }}
                    className="w-full px-2.5 py-2 text-[12px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1">
                    Himbauan Akhir
                  </label>
                  <input
                    type="date"
                    value={tanggalAkhir}
                    onChange={(e) => {
                      setTanggalAkhir(e.target.value);
                      setPage(1);
                    }}
                    className="w-full px-2.5 py-2 text-[12px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 text-slate-700"
                  />
                </div>
              </div>
            </div>

            {hasActiveFilter && (
              <div className="mt-3 flex justify-end">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold bg-white text-slate-700 border border-slate-300 hover:bg-slate-100"
                >
                  <RotateCcw size={12} />
                  Reset Semua Filter
                </button>
              </div>
            )}
          </div>

          {error && (
            <div className="mx-5 mt-4 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-[13px] text-red-700">
                <AlertCircle size={16} />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchData}
                className="px-3 py-1 rounded-lg text-[12px] font-semibold bg-white border border-red-200 text-red-600"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Tabel */}
          {!loading && rows.length > 0 && (
            <div className="space-y-3 p-3 sm:hidden">
              {rows.map((item, idx) => (
                <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold text-slate-900">{item.nama || "-"}</h3>
                      <p className="mt-0.5 break-words text-xs text-slate-500">{item.alamat || "-"}</p>
                    </div>
                    <span className="shrink-0 text-xs font-semibold text-slate-500">{(currentPage - 1) * currentLimit + idx + 1}</span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                    <div><dt className="text-slate-400">No. Pelanggan</dt><dd className="mt-0.5 break-all font-mono text-slate-700">{item.no_pelanggan || "-"}{Number(item.episode_ke || 1) > 1 ? ` · Episode ${item.episode_ke}` : ""}</dd></div>
                    <div><dt className="text-slate-400">No. WhatsApp</dt><dd className="mt-0.5 break-all font-mono text-slate-700">{item.hp || "-"}</dd></div>
                    <div><dt className="text-slate-400">Tunggakan</dt><dd className="mt-0.5 text-slate-700">{item.bulan_tunggakan ?? "-"} bln · {item.total_tunggakan == null ? "-" : `Rp ${Number(item.total_tunggakan).toLocaleString("id-ID")}`}</dd></div>
                    <div><dt className="text-slate-400">Tgl Himbauan</dt><dd className="mt-0.5 text-slate-700">{formatTanggalSingkat(item.tanggal_himbauan)}{item.hari_setelah_himbauan !== null && item.hari_setelah_himbauan !== undefined ? ` · ${item.hari_setelah_himbauan} hari lalu` : ""}</dd></div>
                    <div><dt className="text-slate-400">Hasil WA</dt><dd className="mt-0.5 text-slate-700">{item.hasil_pengiriman === "berhasil" ? "Berhasil (Server WA)" : item.hasil_pengiriman === "gagal" ? "Gagal — Belum Tersampaikan" : "Belum Dikirim"}</dd></div>
                    <div><dt className="text-slate-400">Kandidat</dt><dd className="mt-0.5 text-slate-700">{item.klasifikasi_kandidat?.label || "-"}</dd></div>
                    <div><dt className="text-slate-400">Status Pembayaran</dt><dd className="mt-0.5 text-slate-700">{LABEL_PEMBAYARAN[item.status_pembayaran] || "Belum Diverifikasi"}</dd></div>
                    <div><dt className="text-slate-400">Tindak Lanjut Terakhir</dt><dd className="mt-0.5 text-slate-700">{LABEL_TINDAK_LANJUT[item.status_tindak_lanjut] || item.status_tindak_lanjut || "-"}<span className="block text-slate-500">{formatTanggalSingkat(item.tanggal_tindakan_terakhir)}</span></dd></div>
                  </dl>
                  <button type="button" onClick={() => navigate(`/tindak-lanjut/${item.id}`)} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700"><Eye size={14} />Detail &amp; Tindak Lanjut</button>
                </article>
              ))}
            </div>
          )}
          {!loading && rows.length === 0 && <div className="p-8 text-center text-sm text-slate-500 sm:hidden">{error ? "Data belum dapat dimuat. Gunakan tombol Coba Lagi." : hasActiveFilter ? "Tidak ada data tindak lanjut yang sesuai filter" : "Belum ada pelanggan dalam pemantauan tindak lanjut"}</div>}
          {loading && <div className="p-8 text-center text-sm text-slate-500 sm:hidden">Memuat status tindak lanjut...</div>}

          <div className="hidden overflow-x-auto w-full sm:block">
            <table className="w-full border-collapse" style={{ minWidth: "1280px" }}>
              <thead>
                <tr className="bg-slate-50">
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
                    <th
                      key={h}
                      className="px-3.5 py-3 text-[10.5px] font-bold text-slate-400 uppercase tracking-wide text-left border-b border-slate-200 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={11} className="text-center py-14">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 rounded-full border-[3px] border-slate-200 border-t-blue-500 animate-spin" />
                        <span className="text-sm text-slate-400">Memuat status tindak lanjut...</span>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={11} className="text-center py-14">
                      <div className="flex flex-col items-center gap-2 text-slate-400 px-4">
                        <ClipboardCheck size={34} className="text-slate-300" />
                        <span className="text-sm font-medium text-slate-500">
                          {hasActiveFilter
                            ? "Tidak ada data tindak lanjut yang sesuai filter"
                            : "Belum ada pelanggan dalam pemantauan tindak lanjut"}
                        </span>
                        <span className="text-xs text-slate-400">
                          Pelanggan akan masuk otomatis setelah himbauan WhatsApp diproses atau ditambahkan dari menu Data Pelanggan.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  rows.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="border-b border-slate-100 last:border-none hover:bg-blue-50/35 transition-colors"
                    >
                      <td className="px-3.5 py-3">
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-400">
                          {(currentPage - 1) * currentLimit + idx + 1}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[12px] text-slate-700 whitespace-nowrap">
                        <div>{item.no_pelanggan || "-"}</div>
                        {Number(item.episode_ke || 1) > 1 && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200 text-[10px] font-semibold">
                            Episode {item.episode_ke}
                          </span>
                        )}
                      </td>
                      <td className="px-3.5 py-3 min-w-[200px]">
                        <div className="text-[13px] font-semibold text-slate-900">
                          {item.nama || "-"}
                        </div>
                        <div className="text-[11.5px] text-slate-400 mt-0.5 line-clamp-1">
                          {item.alamat || "-"}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 font-mono text-[12px] text-slate-600 whitespace-nowrap">
                        {item.hp || "-"}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        {item.bulan_tunggakan === null && item.total_tunggakan === null ? (
                          <span className="text-[11.5px] italic text-slate-400">
                            Data belum tersedia
                          </span>
                        ) : (
                          <>
                            <div className="text-[12px] font-semibold text-slate-800">
                              {item.bulan_tunggakan !== null && item.bulan_tunggakan !== undefined
                                ? `${item.bulan_tunggakan} bulan`
                                : "Bulan belum tersedia"}
                            </div>
                            <div className="text-[11.5px] text-slate-500 font-judul">
                              {item.total_tunggakan !== null && item.total_tunggakan !== undefined
                                ? `Rp ${Number(item.total_tunggakan).toLocaleString("id-ID")}`
                                : "Nominal belum tersedia"}
                            </div>
                          </>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <div className="text-[12px] text-slate-600">
                          {formatTanggalSingkat(item.tanggal_himbauan)}
                        </div>
                        {item.hari_setelah_himbauan !== null && item.hari_setelah_himbauan !== undefined && (
                          <div className="text-[11px] text-slate-400">
                            {item.hari_setelah_himbauan} hari lalu
                          </div>
                        )}
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            item.hasil_pengiriman === "berhasil"
                              ? "bg-green-50 text-green-700 border-green-200"
                              : item.hasil_pengiriman === "gagal"
                              ? "bg-red-50 text-red-700 border-red-200"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                          }`}
                        >
                          {item.hasil_pengiriman === "berhasil"
                            ? "Berhasil (Server WA)"
                            : item.hasil_pengiriman === "gagal"
                            ? "Gagal — Belum Tersampaikan"
                            : "Belum Dikirim"}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getKandidatBadge(
                            item.klasifikasi_kandidat?.kode,
                          )}`}
                        >
                          {item.klasifikasi_kandidat?.label || "-"}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getPembayaranBadge(
                            item.status_pembayaran,
                          )}`}
                        >
                          {LABEL_PEMBAYARAN[item.status_pembayaran] || "Belum Diverifikasi"}
                        </span>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${getTindakLanjutBadge(
                            item.status_tindak_lanjut,
                          )}`}
                        >
                          {LABEL_TINDAK_LANJUT[item.status_tindak_lanjut] ||
                            item.status_tindak_lanjut}
                        </span>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {formatTanggalSingkat(item.tanggal_tindakan_terakhir)}
                        </div>
                      </td>
                      <td className="px-3.5 py-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => navigate(`/tindak-lanjut/${item.id}`)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
                        >
                          <Eye size={13} />
                          Detail &amp; Tindak Lanjut
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && totalData > 0 && (
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs text-slate-400">
                  Menampilkan {startIndex}–{endIndex} dari {totalData.toLocaleString("id-ID")} data
                </span>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span>Per halaman:</span>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value));
                      setPage(1);
                    }}
                    className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg"
                  >
                    {LIMIT_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {totalPages > 1 && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={!pagination.hasPrev}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  {getPageNumbers(currentPage, totalPages).map((p, i) =>
                    p === "..." ? (
                      <span key={`dots-${i}`} className="px-1.5 text-xs text-slate-400">
                        ...
                      </span>
                    ) : (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-semibold border ${
                          p === currentPage
                            ? "bg-blue-600 text-white border-blue-600"
                            : "border-slate-200 text-slate-600 hover:bg-blue-50"
                        }`}
                      >
                        {p}
                      </button>
                    ),
                  )}
                  <button
                    type="button"
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    disabled={!pagination.hasNext}
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-blue-50 hover:text-blue-600 disabled:opacity-40"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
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
