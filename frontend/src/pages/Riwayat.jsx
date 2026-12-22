import { useEffect, useState, useCallback, useRef } from "react";
import { getRiwayat, eksporLaporanExcel } from "../services/api";
import { usePageMotion } from "../utils/motion";
import StatusBadge from "../components/ui/StatusBadge";
import PaginationBar from "../components/ui/PaginationBar";
import MessageBar from "../components/ui/MessageBar";
import {
  History,
  Search,
  RotateCcw,
  RefreshCw,
  Download,
  Loader2,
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

function Riwayat() {
  const scopeRef = useRef(null);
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

  usePageMotion(scopeRef, { key: "riwayat" });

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
    <div ref={scopeRef} className="page-content">
      <section
        data-anim="panel"
        className="pm-card overflow-hidden w-full"
        aria-labelledby="riwayat-panel-title"
      >
        {/* Card Header */}
        <div className="pm-card-header">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border border-[#c7d2fe] bg-[#eef2ff] text-[#4f46e5]">
              <History size={16} aria-hidden="true" />
            </span>
            <div>
              <h2 id="riwayat-panel-title" className="text-[15.5px] font-semibold tracking-tight text-[#111827]">
                Daftar Pengiriman
              </h2>
              <p className="mt-0.5 text-[12.5px] text-[#64748b] tabular-nums">
                Total catatan:{" "}
                <strong className="font-semibold text-[#111827]">
                  {loading ? "…" : totalData.toLocaleString("id-ID")}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleEksporExcel}
              disabled={exporting || loading}
              className="pm-btn pm-btn-primary pm-btn-sm"
            >
              <Download size={14} aria-hidden="true" />
              {exporting ? "Mengekspor..." : "Ekspor Excel"}
            </button>
            <button
              type="button"
              onClick={fetchRiwayat}
              disabled={loading}
              className="pm-btn pm-btn-secondary pm-btn-sm"
            >
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} aria-hidden="true" />
              Muat Ulang
            </button>
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="border-b border-[#eef0f6] bg-[#f9fafc] px-5 py-4 sm:px-6">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
            <div className="sm:col-span-2 lg:col-span-4">
              <label htmlFor="riwayat-search" className="pm-label">
                Cari Pelanggan
              </label>
              <div className="relative">
                <Search
                  size={15}
                  className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]"
                  aria-hidden="true"
                />
                <input
                  id="riwayat-search"
                  type="text"
                  placeholder="No. pelanggan, ID, atau nama..."
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  className="pm-input pl-10"
                />
              </div>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="riwayat-status" className="pm-label">
                Status
              </label>
              <select
                id="riwayat-status"
                value={status}
                onChange={(e) => handleStatusChange(e.target.value)}
                className="pm-input"
              >
                <option value="semua">Semua Status</option>
                <option value="berhasil">Berhasil</option>
                <option value="gagal">Gagal</option>
              </select>
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="riwayat-tgl-mulai" className="pm-label">
                Tanggal Mulai
              </label>
              <input
                id="riwayat-tgl-mulai"
                type="date"
                value={tanggalMulai}
                onChange={(e) => handleTanggalMulaiChange(e.target.value)}
                className="pm-input text-[12.5px]"
              />
            </div>

            <div className="lg:col-span-2">
              <label htmlFor="riwayat-tgl-akhir" className="pm-label">
                Tanggal Akhir
              </label>
              <input
                id="riwayat-tgl-akhir"
                type="date"
                value={tanggalAkhir}
                onChange={(e) => handleTanggalAkhirChange(e.target.value)}
                className="pm-input text-[12.5px]"
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-2">
              <button
                type="button"
                onClick={handleResetFilter}
                disabled={!hasActiveFilter}
                className="pm-btn pm-btn-secondary w-full"
              >
                <RotateCcw size={14} aria-hidden="true" />
                Reset Filter
              </button>
            </div>
          </div>
        </div>

        {/* Error Banner */}
        {error && (
          <div className="px-5 pt-4 sm:px-6">
            <MessageBar
              tone="danger"
              actions={
                <button
                  type="button"
                  onClick={fetchRiwayat}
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

        {/* Mobile record cards (all 8 fields retained) */}
        {!loading && rows.length > 0 && (
          <div className="divide-y divide-[#eef0f6] sm:hidden">
            {rows.map((item, idx) => (
              <article key={item.id} className="p-4 sm:p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="break-words text-[14px] font-semibold text-[#111827]">
                      {formatDisplayValue(item.nama)}
                    </h3>
                    <p className="mt-0.5 break-all font-mono text-[12px] text-[#64748b] tabular-nums">
                      {formatDisplayValue(item.no_pelanggan)}
                    </p>
                  </div>
                  <StatusBadge type="hasilWa" value={item.status} className="shrink-0" />
                </div>
                <dl className="mt-3.5 grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-[#eef0f6] pt-3.5 text-[12.5px]">
                  <div>
                    <dt className="text-[#64748b]">ID Pelanggan</dt>
                    <dd className="mt-0.5 break-all font-mono text-[#111827]">
                      {formatDisplayValue(item.id_pelanggan)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748b]">No. WhatsApp</dt>
                    <dd className="mt-0.5 break-all font-mono text-[#111827]">
                      {formatDisplayValue(item.hp)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748b]">Tanggal &amp; Waktu</dt>
                    <dd className="mt-0.5 text-[#111827] tabular-nums">
                      {formatTanggalWaktu(item.tanggal)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748b]">No</dt>
                    <dd className="mt-0.5 font-mono text-[#111827] tabular-nums">
                      {(currentPage - 1) * currentLimit + idx + 1}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#64748b]">Keterangan Kegagalan</dt>
                    <dd className="mt-0.5 break-words text-[#334155]">
                      {item.status === "gagal" ? formatDisplayValue(item.keterangan_gagal) : "-"}
                    </dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        )}
        {!loading && rows.length === 0 && (
          <div className="p-10 text-center text-[13.5px] text-[#64748b] sm:hidden">
            {error
              ? "Riwayat belum dapat dimuat. Gunakan tombol Coba Lagi."
              : hasActiveFilter
                ? "Tidak ada riwayat pengiriman yang sesuai filter."
                : "Belum ada catatan riwayat pengiriman."}
          </div>
        )}
        {loading && (
          <div className="p-10 text-center text-[13.5px] text-[#64748b] sm:hidden">
            Memuat riwayat pengiriman...
          </div>
        )}

        {/* Desktop 8-Column Table */}
        <div className="hidden overflow-x-auto w-full sm:block">
          <table className="pm-table" style={{ minWidth: "980px" }}>
            <thead>
              <tr>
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
                  <th key={heading}>{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <div className="flex flex-col items-center gap-3 text-[#64748b]">
                      <Loader2 size={22} className="animate-spin text-[#4f46e5]" aria-hidden="true" />
                      <span className="text-[13.5px]">Memuat riwayat pengiriman...</span>
                    </div>
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-16">
                    <div className="flex flex-col items-center gap-2.5 px-4 text-[#64748b]">
                      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4f6fb] text-[#94a3b8]">
                        <History size={22} aria-hidden="true" />
                      </span>
                      <span className="text-[14px] font-medium text-[#334155]">
                        {hasActiveFilter
                          ? "Tidak ada riwayat pengiriman yang sesuai filter."
                          : "Belum ada catatan riwayat pengiriman."}
                      </span>
                      {hasActiveFilter && (
                        <button
                          type="button"
                          onClick={handleResetFilter}
                          className="pm-btn pm-btn-soft pm-btn-sm mt-1"
                        >
                          Reset filter pencarian
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                rows.map((item, idx) => (
                  <tr key={item.id}>
                    <td>
                      <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#f4f6fb] px-1.5 font-mono text-[11.5px] font-medium text-[#64748b] tabular-nums">
                        {(currentPage - 1) * currentLimit + idx + 1}
                      </span>
                    </td>
                    <td className="font-mono text-[12.5px] font-medium text-[#111827] whitespace-nowrap tabular-nums">
                      {formatDisplayValue(item.no_pelanggan)}
                    </td>
                    <td className="font-mono text-[12.5px] text-[#64748b] whitespace-nowrap tabular-nums">
                      {formatDisplayValue(item.id_pelanggan)}
                    </td>
                    <td className="text-[13.5px] font-medium text-[#111827] whitespace-nowrap">
                      {formatDisplayValue(item.nama)}
                    </td>
                    <td className="font-mono text-[12.5px] text-[#334155] whitespace-nowrap tabular-nums">
                      {formatDisplayValue(item.hp)}
                    </td>
                    <td className="text-[12.5px] text-[#64748b] whitespace-nowrap tabular-nums">
                      {formatTanggalWaktu(item.tanggal)}
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge type="hasilWa" value={item.status} />
                    </td>
                    <td className="text-[12.5px] text-[#64748b] min-w-[200px]">
                      {item.status === "gagal" ? formatDisplayValue(item.keterangan_gagal) : "-"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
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
            onPerPageChange={handleLimitChange}
          />
        )}
      </section>
    </div>
  );
}

export default Riwayat;
