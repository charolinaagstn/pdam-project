import { useEffect, useState, useCallback } from "react";
import { getRiwayat, eksporLaporanExcel } from "../services/api";
import {
  History,
  Search,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Download,
} from "lucide-react";

const LIMIT_OPTIONS = [20, 50, 100];

function formatDisplayValue(val) {
  if (val === undefined || val === null) return "-";
  const str = String(val).trim();
  return str === "" ? "-" : str;
}

function formatTanggalWaktu(value) {
  if (!value) return "-";
  const raw = String(value).trim();
  // Format default SQLite CURRENT_TIMESTAMP adalah UTC ("YYYY-MM-DD HH:MM:SS")
  const normalized = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(raw)
    ? `${raw.replace(" ", "T")}Z`
    : raw;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return raw;

  return date.toLocaleString("id-ID", {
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

function Riwayat() {
  const [rows, setRows] = useState([]);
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
  const [status, setStatus] = useState("semua");
  const [tanggalMulai, setTanggalMulai] = useState("");
  const [tanggalAkhir, setTanggalAkhir] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);

  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  // Debounce input pencarian agar tidak memanggil API pada setiap ketikan
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchRiwayat = useCallback(async () => {
    if (tanggalMulai && tanggalAkhir && tanggalMulai > tanggalAkhir) {
      setError("Tanggal mulai tidak boleh lebih besar dari tanggal akhir.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const result = await getRiwayat({
        search: debouncedSearch,
        status,
        tanggal_mulai: tanggalMulai,
        tanggal_akhir: tanggalAkhir,
        page,
        limit,
      });

      setRows(Array.isArray(result.data) ? result.data : []);
      if (result.pagination) {
        setPagination(result.pagination);
      }
    } catch (err) {
      setError(err.message || "Gagal mengambil data riwayat pengiriman.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, status, tanggalMulai, tanggalAkhir, page, limit]);

  useEffect(() => {
    fetchRiwayat();
  }, [fetchRiwayat]);

  const handleStatusChange = (val) => {
    setStatus(val);
    setPage(1);
  };

  const handleTanggalMulaiChange = (val) => {
    setTanggalMulai(val);
    setPage(1);
  };

  const handleTanggalAkhirChange = (val) => {
    setTanggalAkhir(val);
    setPage(1);
  };

  const handleLimitChange = (val) => {
    setLimit(Number(val));
    setPage(1);
  };

  const handleResetFilter = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatus("semua");
    setTanggalMulai("");
    setTanggalAkhir("");
    setPage(1);
  };

  const handleEksporExcel = async () => {
    if (tanggalMulai && tanggalAkhir && tanggalMulai > tanggalAkhir) {
      setError("Tanggal mulai tidak boleh lebih besar dari tanggal akhir.");
      return;
    }
    setExporting(true);
    setError("");
    try {
      await eksporLaporanExcel({
        jenis: "riwayat_pengiriman",
        tanggal_mulai: tanggalMulai,
        tanggal_akhir: tanggalAkhir,
        status,
      });
    } catch (err) {
      setError(err.message || "Gagal mengekspor laporan riwayat pengiriman.");
    } finally {
      setExporting(false);
    }
  };

  const hasActiveFilter =
    searchInput.trim() !== "" ||
    status !== "semua" ||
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
      <div className="page-content min-h-[calc(100vh-65px)]">
        {/* Card Filter & Tabel Riwayat */}
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm animate-[masuk-pudar_0.45s_ease_forwards] w-full">
          {/* Header Card */}
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 flex-wrap gap-3">
            <div className="flex items-center gap-2.5 flex-wrap ml-auto">
              <div className="px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-[12px] text-slate-600 font-medium">
                Total Catatan:{" "}
                <span className="font-judul font-bold text-slate-900">
                  {loading ? "..." : totalData.toLocaleString("id-ID")}
                </span>
              </div>
              <button
                type="button"
                onClick={handleEksporExcel}
                disabled={exporting || loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <Download size={13} />
                {exporting ? "Mengekspor..." : "Ekspor Excel"}
              </button>
              <button
                type="button"
                onClick={fetchRiwayat}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[12px] font-semibold text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 transition-colors disabled:opacity-50"
              >
                <RefreshCw size={13} className={loading ? "animate-spin" : ""} />
                Muat Ulang
              </button>
            </div>
          </div>

          {/* Filter Toolbar */}
          <div className="px-5 py-4 bg-slate-50/60 border-b border-slate-200">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end">
              {/* Pencarian */}
              <div className="lg:col-span-4">
                <label
                  htmlFor="riwayat-search"
                  className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1"
                >
                  Cari Pelanggan
                </label>
                <div className="relative">
                  <Search
                    size={14}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    id="riwayat-search"
                    type="text"
                    placeholder="No. pelanggan, ID pelanggan, atau nama..."
                    value={searchInput}
                    onChange={(e) => setSearchInput(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 transition-all placeholder:text-slate-300"
                  />
                </div>
              </div>

              {/* Filter Status */}
              <div className="lg:col-span-2">
                <label
                  htmlFor="riwayat-status"
                  className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1"
                >
                  Status
                </label>
                <select
                  id="riwayat-status"
                  value={status}
                  onChange={(e) => handleStatusChange(e.target.value)}
                  className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 text-slate-700"
                >
                  <option value="semua">Semua Status</option>
                  <option value="berhasil">Berhasil</option>
                  <option value="gagal">Gagal</option>
                </select>
              </div>

              {/* Tanggal Mulai */}
              <div className="lg:col-span-2">
                <label
                  htmlFor="riwayat-tgl-mulai"
                  className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1"
                >
                  Tanggal Mulai
                </label>
                <input
                  id="riwayat-tgl-mulai"
                  type="date"
                  value={tanggalMulai}
                  onChange={(e) => handleTanggalMulaiChange(e.target.value)}
                  className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 text-slate-700"
                />
              </div>

              {/* Tanggal Akhir */}
              <div className="lg:col-span-2">
                <label
                  htmlFor="riwayat-tgl-akhir"
                  className="block text-[11px] font-semibold text-slate-500 uppercase tracking-wide mb-1"
                >
                  Tanggal Akhir
                </label>
                <input
                  id="riwayat-tgl-akhir"
                  type="date"
                  value={tanggalAkhir}
                  onChange={(e) => handleTanggalAkhirChange(e.target.value)}
                  className="w-full px-3 py-2 text-[12.5px] bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-100 text-slate-700"
                />
              </div>

              {/* Tombol Reset Filter */}
              <div className="lg:col-span-2">
                <button
                  type="button"
                  onClick={handleResetFilter}
                  disabled={!hasActiveFilter}
                  className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[12.5px] font-semibold border transition-all ${
                    hasActiveFilter
                      ? "bg-white text-slate-700 border-slate-300 hover:bg-slate-100 active:scale-[0.98]"
                      : "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
                  }`}
                >
                  <RotateCcw size={13} />
                  Reset Filter
                </button>
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="mx-5 mt-4 p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 text-[13px] text-red-600">
                <AlertCircle size={16} className="flex-shrink-0" />
                <span>{error}</span>
              </div>
              <button
                type="button"
                onClick={fetchRiwayat}
                className="px-3 py-1 rounded-lg text-[12px] font-semibold bg-white border border-red-200 text-red-600 hover:bg-red-100 transition-colors"
              >
                Coba Lagi
              </button>
            </div>
          )}

          {/* Table */}
          {!loading && rows.length > 0 && (
            <div className="space-y-3 p-3 sm:hidden">
              {rows.map((item, idx) => (
                <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="break-words text-sm font-semibold text-slate-900">{formatDisplayValue(item.nama)}</h3>
                      <p className="mt-1 break-all font-mono text-xs text-slate-600">{formatDisplayValue(item.no_pelanggan)}</p>
                    </div>
                    <span className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold ${item.status === "berhasil" ? "border-green-200 bg-green-50 text-green-700" : "border-red-200 bg-red-50 text-red-700"}`}>
                      {item.status === "berhasil" ? <><CheckCircle2 size={12} />Berhasil</> : <><XCircle size={12} />Gagal</>}
                    </span>
                  </div>
                  <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                    <div><dt className="text-slate-400">ID Pelanggan</dt><dd className="mt-0.5 break-all font-mono text-slate-700">{formatDisplayValue(item.id_pelanggan)}</dd></div>
                    <div><dt className="text-slate-400">No. WhatsApp</dt><dd className="mt-0.5 break-all font-mono text-slate-700">{formatDisplayValue(item.hp)}</dd></div>
                    <div><dt className="text-slate-400">Tanggal &amp; Waktu</dt><dd className="mt-0.5 text-slate-700">{formatTanggalWaktu(item.tanggal)}</dd></div>
                    <div><dt className="text-slate-400">No</dt><dd className="mt-0.5 text-slate-700">{(currentPage - 1) * currentLimit + idx + 1}</dd></div>
                    <div className="col-span-2"><dt className="text-slate-400">Keterangan Kegagalan</dt><dd className="mt-0.5 break-words text-slate-700">{item.status === "gagal" ? formatDisplayValue(item.keterangan_gagal) : "-"}</dd></div>
                  </dl>
                </article>
              ))}
            </div>
          )}
          {!loading && rows.length === 0 && (
            <div className="p-8 text-center text-sm text-slate-500 sm:hidden">
              {error ? "Riwayat belum dapat dimuat. Gunakan tombol Coba Lagi." : hasActiveFilter ? "Tidak ada riwayat pengiriman yang sesuai filter" : "Belum ada catatan riwayat pengiriman"}
            </div>
          )}
          {loading && <div className="p-8 text-center text-sm text-slate-500 sm:hidden">Memuat riwayat pengiriman...</div>}

          <div className="hidden overflow-x-auto w-full sm:block">
            <table className="w-full border-collapse" style={{ minWidth: "960px" }}>
              <thead>
                <tr className="bg-slate-50">
                  {[
                    "No",
                    "No. Pelanggan",
                    "ID Pelanggan",
                    "Nama Pelanggan",
                    "No. WhatsApp",
                    "Tanggal & Waktu",
                    "Status",
                    "Keterangan Kegagalan",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-4 py-3 text-[10.5px] font-bold text-slate-400 uppercase tracking-wide text-left border-b border-slate-200 whitespace-nowrap"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-14">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-8 h-8 rounded-full border-[3px] border-slate-200 border-t-blue-500 animate-spin" />
                        <span className="text-sm text-slate-400">
                          Memuat riwayat pengiriman...
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : rows.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-14">
                      <div className="flex flex-col items-center gap-2 text-slate-400 px-4">
                        <History size={34} className="text-slate-300" />
                        <span className="text-sm font-medium text-slate-500">
                          {hasActiveFilter
                            ? "Tidak ada riwayat pengiriman yang sesuai filter"
                            : "Belum ada catatan riwayat pengiriman"}
                        </span>
                        {hasActiveFilter && (
                          <button
                            type="button"
                            onClick={handleResetFilter}
                            className="mt-1 text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                          >
                            Reset filter pencarian
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  rows.map((item, idx) => (
                    <tr
                      key={item.id}
                      className="border-b border-slate-100 last:border-none hover:bg-blue-50/40 transition-colors duration-150"
                    >
                      <td className="px-4 py-3">
                        <span className="inline-flex items-center justify-center w-6 h-6 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-400">
                          {(currentPage - 1) * currentLimit + idx + 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-[12px] text-slate-600 font-mono whitespace-nowrap">
                        {formatDisplayValue(item.no_pelanggan)}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-slate-500 font-mono whitespace-nowrap">
                        {formatDisplayValue(item.id_pelanggan)}
                      </td>
                      <td className="px-4 py-3 text-[13px] font-semibold text-slate-900 whitespace-nowrap">
                        {formatDisplayValue(item.nama)}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-slate-600 font-mono whitespace-nowrap">
                        {formatDisplayValue(item.hp)}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-slate-500 whitespace-nowrap">
                        {formatTanggalWaktu(item.tanggal)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {item.status === "berhasil" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-green-50 text-green-600 border border-green-200">
                            <CheckCircle2 size={12} />
                            Berhasil
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-600 border border-red-200">
                            <XCircle size={12} />
                            Gagal
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-[12px] text-slate-500 min-w-[200px]">
                        {item.status === "gagal"
                          ? formatDisplayValue(item.keterangan_gagal)
                          : "-"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {!loading && totalData > 0 && (
            <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200 flex-wrap gap-3">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-xs text-slate-400">
                  Menampilkan {startIndex}–{endIndex} dari{" "}
                  {totalData.toLocaleString("id-ID")} data
                </span>
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <span>Per halaman:</span>
                  <select
                    aria-label="Jumlah data per halaman"
                    value={limit}
                    onChange={(e) => handleLimitChange(e.target.value)}
                    className="px-2 py-1 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-400 text-slate-700"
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
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Halaman sebelumnya"
                  >
                    <ChevronLeft size={14} />
                  </button>

                  {getPageNumbers(currentPage, totalPages).map((p, idx) =>
                    p === "..." ? (
                      <span
                        key={`ellipsis-${idx}`}
                        className="px-1.5 text-xs text-slate-400 select-none"
                      >
                        ...
                      </span>
                    ) : (
                      <button
                        type="button"
                        key={p}
                        onClick={() => setPage(p)}
                        className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-semibold border transition-colors ${
                          p === currentPage
                            ? "bg-blue-600 text-white border-blue-600"
                            : "border-slate-200 text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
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
                    className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    aria-label="Halaman berikutnya"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default Riwayat;
