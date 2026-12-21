import { useState, useMemo } from "react";
import { Search, Users, Database, Trash2, ClipboardCheck, Loader2 } from "lucide-react";
import StatusBadge from "./ui/StatusBadge";
import PaginationBar from "./ui/PaginationBar";
import MessageBar from "./ui/MessageBar";

const PER_PAGE = 10;

function getBulanClasses(bulan) {
  if (bulan === 1) return "bg-[#fff6e5] text-[#8a4b00] border-[#f5ce87]";
  if (bulan === 2) return "bg-[#fff2eb] text-[#9a3412] border-[#f4b89b]";
  return "bg-[#fdf1f1] text-[#a4161a] border-[#f2b6b8]";
}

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
        (p.no_pelanggan && p.no_pelanggan.toLowerCase().includes(q)),
    );
  }, [data, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PER_PAGE));
  const currentPage = Math.min(page, totalPages);
  const paged = filtered.slice((currentPage - 1) * PER_PAGE, currentPage * PER_PAGE);
  const startItem = filtered.length > 0 ? (currentPage - 1) * PER_PAGE + 1 : 0;
  const endItem = Math.min(currentPage * PER_PAGE, filtered.length);

  function handleSearch(value) {
    setSearch(value);
    setPage(1);
  }

  return (
    <section className="f2-panel overflow-hidden w-full" aria-labelledby="pelanggan-table-title">
      {/* Header / Command Bar */}
      <div className="f2-panel-header">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-[#b8d2ec] bg-[#ebf3fa] text-[#0f5499]">
            <Database size={14} aria-hidden="true" />
          </span>
          <div>
            <h2 id="pelanggan-table-title" className="text-[14px] font-bold text-[#1b2028]">
              Daftar Pelanggan Aktif
            </h2>
            {!loading && data && (
              <p className="text-[11.5px] text-[#525c6a] tabular-nums">
                {filtered.length.toLocaleString("id-ID")} dari {data.length.toLocaleString("id-ID")} pelanggan
              </p>
            )}
          </div>
        </div>

        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          <div className="relative min-w-[180px] flex-1 sm:flex-none">
            <Search
              size={14}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#5f6978]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Cari nama atau nomor pelanggan"
              placeholder="Cari nama atau no. pelanggan..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="dt-search-input sm:w-64"
            />
          </div>
          {onHapus && data && data.length > 0 && (
            <button
              type="button"
              onClick={onHapus}
              className="f2-btn f2-btn-danger-outline whitespace-nowrap"
            >
              <Trash2 size={13} aria-hidden="true" />
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-4 pb-0">
          <MessageBar
            tone="danger"
            actions={
              <button type="button" onClick={onRetry} className="f2-btn f2-btn-secondary f2-btn-sm">
                Coba Lagi
              </button>
            }
          >
            Data pelanggan gagal dimuat: {error}
          </MessageBar>
        </div>
      )}

      {/* Mobile & Tablet Portrait Record View (retains every desktop column & action) */}
      {!loading && !error && paged.length > 0 && (
        <div className="divide-y divide-[#e9ecf0] lg:hidden md:grid md:grid-cols-2 md:divide-y-0 md:gap-3 md:p-4 md:bg-[#f7f8fa]">
          {paged.map((item, index) => (
            <article key={item.id} className="p-4 md:rounded-[6px] md:border md:border-[#dde1e7] md:bg-white">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-[13.5px] font-semibold text-[#1b2028]">{item.nama || "-"}</h3>
                  <p className="mt-0.5 break-words text-[12px] text-[#525c6a]">{item.alamat || "-"}</p>
                </div>
                <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-[4px] border border-[#dde1e7] bg-[#f7f8fa] px-1.5 font-mono text-[11px] font-semibold text-[#525c6a] tabular-nums">
                  {(currentPage - 1) * PER_PAGE + index + 1}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-2.5 border-t border-[#e9ecf0] pt-3 text-[12px]">
                <div>
                  <dt className="text-[#525c6a]">ID Pelanggan</dt>
                  <dd className="mt-0.5 break-all font-mono text-[#1b2028]">{item.id_pelanggan || "-"}</dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">No Pelanggan</dt>
                  <dd className="mt-0.5 break-all font-mono text-[#1b2028]">{item.no_pelanggan || "-"}</dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">Bulan</dt>
                  <dd className="mt-0.5 text-[#1b2028] tabular-nums">
                    {item.bulan ?? "-"} {item.bulan !== null && item.bulan !== undefined ? "bln" : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">Tagihan</dt>
                  <dd className="mt-0.5 text-[#1b2028] tabular-nums">Rp {(item.tagihan || 0).toLocaleString("id-ID")}</dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">Denda</dt>
                  <dd className="mt-0.5 text-[#1b2028] tabular-nums">Rp {(item.denda || 0).toLocaleString("id-ID")}</dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">Total</dt>
                  <dd className="mt-0.5 font-bold text-[#1b2028] tabular-nums">Rp {(item.total || 0).toLocaleString("id-ID")}</dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">No HP</dt>
                  <dd className="mt-0.5 break-all font-mono text-[#1b2028]">{item.hp || "-"}</dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">Status Pengiriman</dt>
                  <dd className="mt-1">
                    <StatusBadge type="hasilWaPelanggan" value={item.status_pengiriman} />
                    {item.status_pengiriman === "gagal" && item.keterangan_gagal ? (
                      <span className="mt-1 block break-words text-[11px] text-[#a4161a]">{item.keterangan_gagal}</span>
                    ) : null}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#525c6a]">Tgl Input</dt>
                  <dd className="mt-0.5 text-[#1b2028] tabular-nums">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "2-digit" })
                      : "-"}
                  </dd>
                </div>
              </dl>
              {onPantau && (
                <button
                  type="button"
                  onClick={() => onPantau(item)}
                  className="mt-3 f2-btn f2-btn-soft w-full min-h-[40px]"
                >
                  <ClipboardCheck size={14} aria-hidden="true" />
                  Pantau
                </button>
              )}
            </article>
          ))}
        </div>
      )}
      {!loading && !error && paged.length === 0 && (
        <div className="p-8 text-center lg:hidden">
          <Users size={28} className="mx-auto text-[#8a94a6]" aria-hidden="true" />
          <p className="mt-2 text-[13px] text-[#525c6a]">
            {search ? "Tidak ditemukan pelanggan yang cocok" : "Belum ada data pelanggan"}
          </p>
        </div>
      )}
      {loading && (
        <div className="p-8 text-center text-[13px] text-[#525c6a] lg:hidden">
          Memuat data pelanggan...
        </div>
      )}

      {/* Desktop DataGrid */}
      <div className="hidden overflow-x-auto w-full lg:block">
        <table className="f2-table f2-table-dense" style={{ minWidth: "1020px" }}>
          <thead>
            <tr>
              {[
                "No",
                "ID Pelanggan",
                "No Pelanggan",
                "Nama",
                "Alamat",
                "Bulan",
                "Tagihan",
                "Denda",
                "Total",
                "No HP",
                "Status Pengiriman",
                "Tgl Input",
                ...(onPantau ? ["Tindak Lanjut"] : []),
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {error ? (
              <tr>
                <td colSpan={onPantau ? 13 : 12} className="py-10 text-center text-[13px] text-[#a4161a]">
                  Data belum dapat ditampilkan. Periksa koneksi lalu coba lagi.
                </td>
              </tr>
            ) : loading ? (
              <tr>
                <td colSpan={onPantau ? 13 : 12} className="text-center py-14">
                  <div className="flex flex-col items-center gap-2.5 text-[#525c6a]">
                    <Loader2 size={22} className="animate-spin text-[#0f5499]" aria-hidden="true" />
                    <span className="text-[13px]">Memuat data pelanggan...</span>
                  </div>
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={onPantau ? 13 : 12} className="text-center py-14">
                  <div className="flex flex-col items-center gap-2 text-[#525c6a]">
                    <Users size={30} className="text-[#8a94a6]" aria-hidden="true" />
                    <span className="text-[13px]">
                      {search ? "Tidak ditemukan pelanggan yang cocok" : "Belum ada data pelanggan"}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((item, index) => (
                <tr key={item.id}>
                  <td>
                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-[4px] border border-[#dde1e7] bg-[#f7f8fa] px-1.5 font-mono text-[11px] font-semibold text-[#525c6a] tabular-nums">
                      {(currentPage - 1) * PER_PAGE + index + 1}
                    </span>
                  </td>
                  <td className="font-mono text-[12px] text-[#525c6a] whitespace-nowrap tabular-nums">
                    {item.id_pelanggan || "-"}
                  </td>
                  <td className="font-mono text-[12px] text-[#1b2028] whitespace-nowrap tabular-nums">
                    {item.no_pelanggan || "-"}
                  </td>
                  <td className="text-[13px] font-semibold text-[#1b2028] whitespace-nowrap">
                    {item.nama || "-"}
                  </td>
                  <td className="text-[11.5px] text-[#525c6a] max-w-[165px] leading-snug">
                    {item.alamat || "-"}
                  </td>
                  <td>
                    <span className={`inline-block rounded-[4px] border px-2 py-[2px] text-[11px] font-semibold whitespace-nowrap tabular-nums ${getBulanClasses(item.bulan)}`}>
                      {item.bulan} bln
                    </span>
                  </td>
                  <td className="text-[12.5px] text-[#374151] whitespace-nowrap tabular-nums">
                    Rp {(item.tagihan || 0).toLocaleString("id-ID")}
                  </td>
                  <td className="text-[12.5px] text-[#374151] whitespace-nowrap tabular-nums">
                    Rp {(item.denda || 0).toLocaleString("id-ID")}
                  </td>
                  <td className="text-[12.5px] font-bold text-[#1b2028] whitespace-nowrap tabular-nums">
                    Rp {(item.total || 0).toLocaleString("id-ID")}
                  </td>
                  <td className="font-mono text-[12px] text-[#374151] whitespace-nowrap tabular-nums">
                    {item.hp || "-"}
                  </td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <StatusBadge type="hasilWaPelanggan" value={item.status_pengiriman} className="w-fit" />
                      {item.status_pengiriman === "gagal" && item.keterangan_gagal && (
                        <span className="text-[10.5px] text-[#a4161a] leading-tight max-w-[155px]">
                          {item.keterangan_gagal}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-[12px] text-[#525c6a] whitespace-nowrap tabular-nums">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "2-digit" })
                      : "-"}
                  </td>
                  {onPantau && (
                    <td className="whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onPantau(item)}
                        className="f2-btn f2-btn-soft f2-btn-sm"
                      >
                        <ClipboardCheck size={13} aria-hidden="true" />
                        Pantau
                      </button>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {!loading && filtered.length > PER_PAGE && (
        <PaginationBar
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filtered.length}
          startItem={startItem}
          endItem={endItem}
          onPageChange={setPage}
        />
      )}
    </section>
  );
}
