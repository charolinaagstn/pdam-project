import { useState, useMemo } from "react";
import { Search, Users, Trash2, ClipboardCheck, Loader2 } from "lucide-react";
import StatusBadge from "./ui/StatusBadge";
import PaginationBar from "./ui/PaginationBar";
import MessageBar from "./ui/MessageBar";

const PER_PAGE = 10;

function getBulanClasses(bulan) {
  if (bulan === 1) return "bg-[#eef2ff] text-[#4338ca] border-[#c7d2fe]";
  if (bulan === 2) return "bg-[#fffbeb] text-[#92400e] border-[#fde68a]";
  return "bg-[#fff1f2] text-[#be123c] border-[#fecdd3]";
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
    <section data-anim="panel" className="pm-card overflow-hidden w-full" aria-labelledby="pelanggan-table-title">
      <div className="pm-card-header">
        <div>
          <h2 id="pelanggan-table-title" className="text-[15px] font-semibold text-[#111827]">
            Daftar Pelanggan
          </h2>
          {!loading && data && (
            <p className="mt-0.5 text-[12.5px] text-[#64748b] tabular-nums">
              {filtered.length.toLocaleString("id-ID")} dari {data.length.toLocaleString("id-ID")} pelanggan
            </p>
          )}
        </div>

        <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto">
          <div className="relative min-w-[200px] flex-1 sm:flex-none sm:w-72">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280]"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Cari nama atau nomor pelanggan"
              placeholder="Cari nama atau nomor..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pm-input min-h-[38px] pl-10"
            />
          </div>
          {onHapus && data && data.length > 0 && (
            <button
              type="button"
              onClick={onHapus}
              className="pm-btn pm-btn-danger-outline whitespace-nowrap"
            >
              <Trash2 size={14} aria-hidden="true" />
              Hapus Semua
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="px-5 pt-4 sm:px-6">
          <MessageBar
            tone="danger"
            actions={
              <button type="button" onClick={onRetry} className="pm-btn pm-btn-secondary pm-btn-sm">
                Coba Lagi
              </button>
            }
          >
            Data pelanggan gagal dimuat: {error}
          </MessageBar>
        </div>
      )}

      {/* Mobile & Tablet Portrait Record View (all fields preserved) */}
      {!loading && !error && paged.length > 0 && (
        <div className="divide-y divide-[#eef0f6] lg:hidden md:grid md:grid-cols-2 md:divide-y-0 md:gap-4 md:p-5 md:bg-[#f9fafc]">
          {paged.map((item, index) => (
            <article key={item.id} className="p-5 md:rounded-2xl md:border md:border-[#e6e9f2] md:bg-white md:shadow-xs">
              <div className="mb-3.5 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="break-words text-[14px] font-semibold text-[#111827]">{item.nama || "-"}</h3>
                  <p className="mt-0.5 break-words text-[12.5px] text-[#64748b]">{item.alamat || "-"}</p>
                </div>
                <span className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-md bg-[#eff1f7] px-1.5 font-mono text-[11px] font-medium text-[#64748b] tabular-nums">
                  {(currentPage - 1) * PER_PAGE + index + 1}
                </span>
              </div>
              <dl className="grid grid-cols-2 gap-x-3 gap-y-3 border-t border-[#eef0f6] pt-3.5 text-[12.5px]">
                <div>
                  <dt className="text-[#64748b]">ID Pelanggan</dt>
                  <dd className="mt-0.5 break-all font-mono text-[#111827]">{item.id_pelanggan || "-"}</dd>
                </div>
                <div>
                  <dt className="text-[#64748b]">No Pelanggan</dt>
                  <dd className="mt-0.5 break-all font-mono text-[#111827]">{item.no_pelanggan || "-"}</dd>
                </div>
                <div>
                  <dt className="text-[#64748b]">Bulan</dt>
                  <dd className="mt-0.5 text-[#111827] tabular-nums">
                    {item.bulan ?? "-"} {item.bulan !== null && item.bulan !== undefined ? "bln" : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#64748b]">Tagihan</dt>
                  <dd className="mt-0.5 text-[#111827] tabular-nums">Rp {(item.tagihan || 0).toLocaleString("id-ID")}</dd>
                </div>
                <div>
                  <dt className="text-[#64748b]">Denda</dt>
                  <dd className="mt-0.5 text-[#111827] tabular-nums">Rp {(item.denda || 0).toLocaleString("id-ID")}</dd>
                </div>
                <div>
                  <dt className="text-[#64748b]">Total</dt>
                  <dd className="mt-0.5 font-semibold text-[#111827] tabular-nums">Rp {(item.total || 0).toLocaleString("id-ID")}</dd>
                </div>
                <div>
                  <dt className="text-[#64748b]">No HP</dt>
                  <dd className="mt-0.5 break-all font-mono text-[#111827]">{item.hp || "-"}</dd>
                </div>
                <div>
                  <dt className="text-[#64748b]">Tgl Input</dt>
                  <dd className="mt-0.5 text-[#111827] tabular-nums">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "2-digit" })
                      : "-"}
                  </dd>
                </div>
                <div className="col-span-2">
                  <dt className="text-[#64748b]">Status Pengiriman</dt>
                  <dd className="mt-1">
                    <StatusBadge type="hasilWaPelanggan" value={item.status_pengiriman} />
                    {item.status_pengiriman === "gagal" && item.keterangan_gagal ? (
                      <span className="mt-1 block break-words text-[12px] text-[#be123c]">{item.keterangan_gagal}</span>
                    ) : null}
                  </dd>
                </div>
              </dl>
              {onPantau && (
                <button
                  type="button"
                  onClick={() => onPantau(item)}
                  className="mt-4 pm-btn pm-btn-soft w-full min-h-[42px]"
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
        <div className="p-10 text-center lg:hidden">
          <Users size={28} className="mx-auto text-[#94a3b8]" aria-hidden="true" />
          <p className="mt-2 text-[13.5px] text-[#64748b]">
            {search ? "Tidak ditemukan pelanggan yang cocok" : "Belum ada data pelanggan"}
          </p>
        </div>
      )}
      {loading && (
        <div className="p-10 text-center text-[13.5px] text-[#64748b] lg:hidden">
          Memuat data pelanggan...
        </div>
      )}

      {/* Desktop Table */}
      <div className="hidden overflow-x-auto w-full lg:block">
        <table className="pm-table pm-table-dense" style={{ minWidth: "1020px" }}>
          <thead>
            <tr>
              {[
                "No",
                "ID",
                "No Pelanggan",
                "Nama",
                "Alamat",
                "Bulan",
                "Tagihan",
                "Denda",
                "Total",
                "No HP",
                "Status",
                "Tgl Input",
              ].map((h) => (
                <th key={h}>{h}</th>
              ))}
              {onPantau && <th className="pm-sticky-action">Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {error ? (
              <tr>
                <td colSpan={onPantau ? 13 : 12} className="py-12 text-center text-[13.5px] text-[#be123c]">
                  Data belum dapat ditampilkan. Periksa koneksi lalu coba lagi.
                </td>
              </tr>
            ) : loading ? (
              <tr>
                <td colSpan={onPantau ? 13 : 12} className="text-center py-16">
                  <div className="flex flex-col items-center gap-2.5 text-[#64748b]">
                    <Loader2 size={22} className="animate-spin text-[#4f46e5]" aria-hidden="true" />
                    <span className="text-[13.5px]">Memuat data pelanggan...</span>
                  </div>
                </td>
              </tr>
            ) : paged.length === 0 ? (
              <tr>
                <td colSpan={onPantau ? 13 : 12} className="text-center py-16">
                  <div className="flex flex-col items-center gap-2 text-[#64748b]">
                    <Users size={30} className="text-[#94a3b8]" aria-hidden="true" />
                    <span className="text-[13.5px]">
                      {search ? "Tidak ditemukan pelanggan yang cocok" : "Belum ada data pelanggan"}
                    </span>
                  </div>
                </td>
              </tr>
            ) : (
              paged.map((item, index) => (
                <tr key={item.id}>
                  <td>
                    <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-md bg-[#eff1f7] px-1.5 font-mono text-[11px] font-medium text-[#64748b] tabular-nums">
                      {(currentPage - 1) * PER_PAGE + index + 1}
                    </span>
                  </td>
                  <td className="font-mono text-[11px] text-[#64748b] whitespace-nowrap tabular-nums">
                    {item.id_pelanggan || "-"}
                  </td>
                  <td className="font-mono text-[11px] text-[#111827] whitespace-nowrap tabular-nums">
                    {item.no_pelanggan || "-"}
                  </td>
                  <td className="text-[12px] font-semibold text-[#111827] max-w-[115px] leading-snug">
                    {item.nama || "-"}
                  </td>
                  <td className="text-[11px] text-[#64748b] max-w-[120px] leading-snug">
                    {item.alamat || "-"}
                  </td>
                  <td>
                    <span className={`inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap tabular-nums ${getBulanClasses(item.bulan)}`}>
                      {item.bulan} bln
                    </span>
                  </td>
                  <td className="text-[11.5px] text-[#334155] whitespace-nowrap tabular-nums">
                    Rp {(item.tagihan || 0).toLocaleString("id-ID")}
                  </td>
                  <td className="text-[11.5px] text-[#334155] whitespace-nowrap tabular-nums">
                    Rp {(item.denda || 0).toLocaleString("id-ID")}
                  </td>
                  <td className="text-[11.5px] font-semibold text-[#111827] whitespace-nowrap tabular-nums">
                    Rp {(item.total || 0).toLocaleString("id-ID")}
                  </td>
                  <td className="font-mono text-[11px] text-[#475569] whitespace-nowrap tabular-nums">
                    {item.hp || "-"}
                  </td>
                  <td>
                    <div className="flex flex-col gap-1">
                      <StatusBadge type="hasilWaPelanggan" value={item.status_pengiriman} className="w-fit text-[10.5px] px-2 py-0.5" />
                      {item.status_pengiriman === "gagal" && item.keterangan_gagal && (
                        <span className="text-[10.5px] text-[#be123c] leading-tight max-w-[115px]">
                          {item.keterangan_gagal}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="text-[11px] text-[#64748b] whitespace-nowrap tabular-nums">
                    {item.created_at
                      ? new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "2-digit" })
                      : "-"}
                  </td>
                  {onPantau && (
                    <td className="pm-sticky-action whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onPantau(item)}
                        className="pm-btn pm-btn-soft pm-btn-sm"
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
