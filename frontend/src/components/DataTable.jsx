import { useState, useMemo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, Search, Inbox } from "lucide-react";
import PaginationBar from "./ui/PaginationBar";

const PER_PAGE_OPTIONS = [10, 25, 50];

export default function DataTable({
  title,
  columns,
  data,
  defaultSort = null,
  defaultPerPage = 10,
  emptyIcon = null,
  emptyText = "Tidak ada data",
  searchPlaceholder = "Cari...",
  searchableKeys = [],
  embedded = false,
  hideTitle = false,
}) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(defaultPerPage);
  const [sort, setSort] = useState(defaultSort);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim() || !searchableKeys.length) return data;
    const q = search.toLowerCase();
    return data.filter((row) =>
      searchableKeys.some((key) => {
        const val = row[key];
        return val != null && String(val).toLowerCase().includes(q);
      }),
    );
  }, [data, search, searchableKeys]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const { key, dir } = sort;
    return [...filtered].sort((a, b) => {
      const va = a[key];
      const vb = b[key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === "number" && typeof vb === "number") {
        return dir === "asc" ? va - vb : vb - va;
      }
      const sa = String(va).toLowerCase();
      const sb = String(vb).toLowerCase();
      return dir === "asc" ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
  }, [filtered, sort]);

  const totalRows = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * perPage;
  const pageData = sorted.slice(start, start + perPage);

  const handleSearch = (val) => {
    setSearch(val);
    setPage(1);
  };
  const handlePerPage = (val) => {
    setPerPage(val);
    setPage(1);
  };

  const toggleSort = (key) => {
    setSort((prev) => {
      if (prev?.key === key) {
        if (prev.dir === "asc") return { key, dir: "desc" };
        if (prev.dir === "desc") return null;
      }
      return { key, dir: "asc" };
    });
  };

  return (
    <div className={embedded ? "" : "pm-card overflow-hidden"}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eef0f6] px-5 py-4 sm:px-6">
        {hideTitle ? (
          <div className="text-[13px] text-[#64748b] tabular-nums">
            <strong className="font-semibold text-[#111827]">{totalRows.toLocaleString("id-ID")}</strong> data ditemukan
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <h3 className="text-[15px] font-semibold text-[#111827]">{title}</h3>
            <span className="rounded-full bg-[#eff1f7] px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569] tabular-nums">
              {totalRows.toLocaleString("id-ID")}
            </span>
          </div>
        )}

        <div className="relative w-full sm:w-72">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#6b7280]"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label={searchPlaceholder}
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder={searchPlaceholder}
            className="pm-input min-h-[38px] pl-10"
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="pm-table">
          <thead>
            <tr>
              {columns.map((col) => {
                const isSorted = sort?.key === col.key;
                const canSort = col.sortable !== false;
                const ariaSort = canSort
                  ? isSorted
                    ? sort.dir === "asc"
                      ? "ascending"
                      : "descending"
                    : "none"
                  : undefined;

                return (
                  <th
                    key={col.key}
                    aria-sort={ariaSort}
                    className={col.thClass || ""}
                    style={col.width ? { width: col.width } : {}}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="pm-sort-btn"
                      >
                        <span>{col.label}</span>
                        <span className="inline-flex items-center text-[#94a3b8]" aria-hidden="true">
                          {isSorted ? (
                            sort.dir === "asc" ? (
                              <ChevronUp size={13} className="text-[#4f46e5]" />
                            ) : (
                              <ChevronDown size={13} className="text-[#4f46e5]" />
                            )
                          ) : (
                            <ChevronsUpDown size={13} />
                          )}
                        </span>
                      </button>
                    ) : (
                      <span>{col.label}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {pageData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-6 py-12 text-center">
                  <div className="flex flex-col items-center gap-2 text-[#64748b] text-[13.5px]">
                    {emptyIcon || <Inbox size={28} className="text-[#94a3b8]" aria-hidden="true" />}
                    <span>{search ? "Tidak ada data yang cocok" : emptyText}</span>
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((row, idx) => (
                <tr key={row.id ?? idx}>
                  {columns.map((col) => (
                    <td key={col.key} className={col.tdClass || ""}>
                      {col.render ? col.render(row, start + idx) : row[col.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalRows > 0 && (
        <PaginationBar
          currentPage={safePage}
          totalPages={totalPages}
          totalItems={totalRows}
          startItem={start + 1}
          endItem={Math.min(start + perPage, totalRows)}
          onPageChange={setPage}
          perPage={perPage}
          perPageOptions={PER_PAGE_OPTIONS}
          onPerPageChange={handlePerPage}
          suffixText={search ? ` (filter dari ${data.length.toLocaleString("id-ID")})` : ""}
        />
      )}
    </div>
  );
}
