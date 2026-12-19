import { useState, useMemo } from "react";
import { Search, ChevronLeft, ChevronRight, Users, Database, Trash2, ClipboardCheck } from "lucide-react";

const PER_PAGE = 10;

export default function PelangganTable({ data, loading, onHapus, onPantau }) {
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
      <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 flex-wrap gap-3">
        <div className="flex items-center gap-2.5">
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
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Cari nama atau no. pelanggan..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-8 pr-4 py-1.5 text-[12.5px] bg-slate-50 border border-slate-200 rounded-xl w-64 focus:outline-none focus:border-blue-300 focus:bg-white transition-all placeholder:text-slate-300"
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

      {/* Table */}
      <div className="overflow-x-auto w-full">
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
            {loading ? (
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