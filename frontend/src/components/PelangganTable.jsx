import { useState, useMemo } from "react";
import { Search, ChevronLeft, ChevronRight, Users, Database, Trash2, ClipboardCheck } from "lucide-react";

const PER_PAGE = 10;

export default function PelangganTable({ data, loading, error = "", onRetry, onHapus, onPantau }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!data) return [];
    if (!search.trim()) return data;
    const q = search.toLowerCase().trim();
    return data.filter(
      (p) =>
        (p.nama && p.nama.toLowerCase().includes(q)) ||
        (p.no_pelanggan && p.no_pelanggan.toLowerCase().includes(q))
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);

  function handleSearch(value) { setSearch(value); setPage(1); }

  function getPageNumbers() {
    const pages = [];
    if (totalPages <= 5) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (currentPage > 3) pages.push("...");
      for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) pages.push(i);
      if (currentPage < totalPages - 2) pages.push("...");
      pages.push(totalPages);
    }
    return pages;
  }

  return (
    <div
      className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm opacity-0 animate-[masuk-pudar_0.5s_ease_forwards] w-full"
      style={{ animationDelay: "0.25s" }}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:flex-none">
          <div className="w-8 h-8 bg-blue-50 rounded-lg flex items-center justify-center">
            <Database size={16} className="text-blue-600" />
          </div>
          <div>
            <h2 className="font-judul text-[14px] font-bold text-slate-900">Data Pelanggan</h2>
            {!loading && data && (
              <p className="text-[11px] text-slate-400 mt-0.5">{filtered.length} dari {data.length} pelanggan</p>
            )}
          </div>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="relative min-w-[180px] flex-1 sm:flex-none">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              aria-label="Cari nama atau nomor pelanggan"
              placeholder="Cari nama atau no. pelanggan..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-full pl-8 pr-4 py-2 text-[12.5px] bg-slate-50 border border-slate-200 rounded-xl sm:w-64 focus:outline-none focus:border-blue-300 focus:bg-white transition-all placeholder:text-slate-300"
            />
          </div>
          {onHapus && data && data.length > 0 && (
            <button
              onClick={onHapus}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11px] font-semibold text-red-500 border border-red-200 hover:bg-red-50 hover:border-red-300 transition-all duration-200 active:scale-[0.97] whitespace-nowrap"
            >
              <Trash2 size={12} />
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {error && (
        <div role="alert" className="mx-4 mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span>Data pelanggan gagal dimuat: {error}</span>
          <button type="button" onClick={onRetry} className="rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100">Coba Lagi</button>
        </div>
      )}

      {/* Mobile records retain every field shown by the desktop table. */}
      {!loading && !error && paged.length > 0 && (
        <div className="space-y-3 p-3 sm:hidden">
          {paged.map((item, index) => (
            <article key={item.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-sm font-semibold text-slate-900">{item.nama || "-"}</h3>
                  <p className="mt-0.5 break-words text-xs text-slate-500">{item.alamat || "-"}</p>
                </div>
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">{(currentPage - 1) * PER_PAGE + index + 1}</span>
              </div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2 border-t border-slate-100 pt-3 text-xs">
                <div><dt className="text-slate-400">ID Pelanggan</dt><dd className="mt-0.5 break-all font-mono text-slate-700">{item.id_pelanggan || "-"}</dd></div>
                <div><dt className="text-slate-400">No Pelanggan</dt><dd className="mt-0.5 break-all font-mono text-slate-700">{item.no_pelanggan || "-"}</dd></div>
                <div><dt className="text-slate-400">Bulan</dt><dd className="mt-0.5 text-slate-700">{item.bulan ?? "-"} {item.bulan !== null && item.bulan !== undefined ? "bln" : ""}</dd></div>
                <div><dt className="text-slate-400">Tagihan</dt><dd className="mt-0.5 text-slate-700">Rp {(item.tagihan || 0).toLocaleString("id-ID")}</dd></div>
                <div><dt className="text-slate-400">Denda</dt><dd className="mt-0.5 text-slate-700">Rp {(item.denda || 0).toLocaleString("id-ID")}</dd></div>
                <div><dt className="text-slate-400">Total</dt><dd className="mt-0.5 font-semibold text-slate-900">Rp {(item.total || 0).toLocaleString("id-ID")}</dd></div>
                <div><dt className="text-slate-400">No HP</dt><dd className="mt-0.5 break-all font-mono text-slate-700">{item.hp || "-"}</dd></div>
                <div><dt className="text-slate-400">Status Pengiriman</dt><dd className="mt-0.5 font-medium text-slate-700">{item.status_pengiriman === "berhasil" ? "✓ Terkirim" : item.status_pengiriman === "gagal" ? "! Gagal" : item.status_pengiriman ? item.status_pengiriman : "Belum"}{item.status_pengiriman === "gagal" && item.keterangan_gagal ? <span className="mt-0.5 block break-words text-red-600">{item.keterangan_gagal}</span> : null}</dd></div>
                <div><dt className="text-slate-400">Tgl Input</dt><dd className="mt-0.5 text-slate-700">{item.created_at ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "2-digit" }) : "-"}</dd></div>
              </dl>
              {onPantau && <button type="button" onClick={() => onPantau(item)} className="mt-3 inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 text-xs font-semibold text-blue-700"><ClipboardCheck size={14} />Pantau</button>}
            </article>
          ))}
        </div>
      )}
      {!loading && !error && paged.length === 0 && (
        <div className="p-8 text-center sm:hidden">
          <Users size={30} className="mx-auto text-slate-300" />
          <p className="mt-2 text-sm text-slate-500">{search ? "Tidak ditemukan pelanggan yang cocok" : "Belum ada data pelanggan"}</p>
        </div>
      )}
      {loading && <div className="p-8 text-center text-sm text-slate-500 sm:hidden">Memuat data pelanggan...</div>}

      {/* Desktop table */}
      <div className="hidden overflow-x-auto w-full sm:block">
        <table className="w-full border-collapse" style={{ minWidth: "1100px" }}>
          <thead>
            <tr className="bg-slate-50">
              {["No","ID Pelanggan","No Pelanggan","Nama","Alamat","Bulan","Tagihan","Denda","Total","No HP","Status Pengiriman","Tgl Input", ...(onPantau ? ["Tindak Lanjut"] : [])].map((h) => (
                <th key={h} className="px-3 py-2.5 text-[10px] font-bold text-slate-400 uppercase tracking-wide text-left border-b border-slate-200 whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {error ? (
              <tr><td colSpan={onPantau ? 13 : 12} className="py-10 text-center text-sm text-red-600">Data belum dapat ditampilkan. Periksa koneksi lalu coba lagi.</td></tr>
            ) : loading ? (
              <tr><td colSpan={onPantau ? 13 : 12} className="text-center py-14">
                <div className="flex flex-col items-center gap-3">
                  <div className="w-8 h-8 rounded-full border-[3px] border-slate-200 border-t-blue-500 animate-spin" />
                  <span className="text-sm text-slate-400">Memuat data pelanggan...</span>
                </div>
              </td></tr>
            ) : paged.length === 0 ? (
              <tr><td colSpan={onPantau ? 13 : 12} className="text-center py-14">
                <div className="flex flex-col items-center gap-2 text-slate-400">
                  <Users size={32} className="text-slate-300" />
                  <span className="text-sm">{search ? "Tidak ditemukan pelanggan yang cocok" : "Belum ada data pelanggan"}</span>
                </div>
              </td></tr>
            ) : paged.map((item, index) => (
              <tr
                key={item.id}
                className="border-b border-slate-100 last:border-none hover:bg-blue-50/40 transition-colors duration-150 opacity-0 animate-[masuk-baris_0.35s_ease_forwards]"
                style={{ animationDelay: `${0.3 + index * 0.04}s` }}
              >
                <td className="px-3 py-2.5">
                  <span className="inline-flex items-center justify-center w-6 h-6 bg-slate-50 border border-slate-200 rounded-lg text-xs font-semibold text-slate-400">
                    {(currentPage - 1) * PER_PAGE + index + 1}
                  </span>
                </td>
                <td className="px-3 py-2.5 text-[11px] text-slate-500 font-mono whitespace-nowrap">{item.id_pelanggan || "-"}</td>
                <td className="px-3 py-2.5 text-[11px] text-slate-500 font-mono whitespace-nowrap">{item.no_pelanggan || "-"}</td>
                <td className="px-3 py-2.5 text-[12.5px] font-semibold text-slate-900 whitespace-nowrap">{item.nama || "-"}</td>
                <td className="px-3 py-2.5 text-[11.5px] text-slate-500">{item.alamat || "-"}</td>
                <td className="px-3 py-2.5">
                  <span className={`inline-block px-2 py-0.5 rounded-full text-[10.5px] font-semibold border whitespace-nowrap ${
                    item.bulan === 1 ? "bg-amber-50 text-amber-600 border-amber-200"
                    : item.bulan === 2 ? "bg-orange-50 text-orange-600 border-orange-200"
                    : "bg-red-50 text-red-600 border-red-300"
                  }`}>{item.bulan} bln</span>
                </td>
                <td className="px-3 py-2.5 text-[12px] text-slate-700 font-judul whitespace-nowrap">
                  Rp {(item.tagihan || 0).toLocaleString("id-ID")}
                </td>
                <td className="px-3 py-2.5 text-[12px] text-slate-700 font-judul whitespace-nowrap">
                  Rp {(item.denda || 0).toLocaleString("id-ID")}
                </td>
                <td className="px-3 py-2.5 text-[12px] font-bold text-slate-800 font-judul whitespace-nowrap">
                  Rp {(item.total || 0).toLocaleString("id-ID")}
                </td>
                <td className="px-3 py-2.5 text-[11px] text-slate-500 font-mono whitespace-nowrap">{item.hp || "-"}</td>
                <td className="px-3 py-2.5">
                  {item.status_pengiriman === "berhasil" ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-green-50 text-green-600 border border-green-200 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-500 flex-shrink-0" />Terkirim
                    </span>
                  ) : item.status_pengiriman === "gagal" ? (
                    <div className="flex flex-col gap-0.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-orange-50 text-orange-600 border border-orange-200 whitespace-nowrap w-fit">
                        <span className="w-1.5 h-1.5 rounded-full bg-orange-500 flex-shrink-0" />Gagal
                      </span>
                      {item.keterangan_gagal && (
                        <span className="text-[9px] text-orange-400 leading-tight max-w-[180px]">
                          {item.keterangan_gagal}
                        </span>
                      )}
                    </div>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-50 text-slate-400 border border-slate-200 whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-slate-400 flex-shrink-0" />Belum
                    </span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-[11px] text-slate-400 whitespace-nowrap">
                  {item.created_at ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "2-digit" }) : "-"}
                </td>
                {onPantau && (
                  <td className="px-3 py-2.5 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onPantau(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
                    >
                      <ClipboardCheck size={12} />
                      Pantau
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!loading && filtered.length > PER_PAGE && (
        <div className="flex items-center justify-between px-5 py-3.5 border-t border-slate-200">
          <span className="text-xs text-slate-400">
            Menampilkan {(currentPage - 1) * PER_PAGE + 1}–{Math.min(currentPage * PER_PAGE, filtered.length)} dari {filtered.length} data
          </span>
          <div className="flex items-center gap-1">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronLeft size={13} />
            </button>
            {getPageNumbers().map((p, i) =>
              p === "..." ? (
                <span key={`dots-${i}`} className="w-7 h-7 flex items-center justify-center text-xs text-slate-400">...</span>
              ) : (
                <button key={p} onClick={() => setPage(p)}
                  className={`w-7 h-7 flex items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                    p === currentPage ? "bg-blue-600 text-white shadow-sm" : "border border-slate-200 text-slate-500 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200"
                  }`}>{p}</button>
              )
            )}
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}
              className="w-7 h-7 flex items-center justify-center rounded-lg border border-slate-200 text-slate-400 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 disabled:opacity-40 disabled:cursor-not-allowed transition-colors">
              <ChevronRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
