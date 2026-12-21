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
    <div className={embedded ? "" : "dt-card"}>
      <div className="dt-header">
        {hideTitle ? (
          <div className="text-[12px] font-medium text-[#525c6a] tabular-nums">
            <strong className="text-[#1b2028]">{totalRows.toLocaleString("id-ID")}</strong> record ditemukan
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <h3 className="dt-title">{title}</h3>
            <span className="rounded-[4px] border border-[#dde1e7] bg-[#f7f8fa] px-2 py-0.5 text-[11px] font-semibold text-[#525c6a] tabular-nums">
              {totalRows.toLocaleString("id-ID")}
            </span>
          </div>
        )}
        <div className="dt-toolbar">
          <div className="dt-search">
            <Search size={14} className="dt-search-icon" aria-hidden="true" />
            <input
              type="text"
              aria-label={searchPlaceholder}
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="dt-search-input"
            />
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="dt-table">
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
                    className={`dt-th ${canSort ? "dt-th-sortable" : ""} ${col.thClass || ""}`}
                    style={col.width ? { width: col.width } : {}}
                  >
                    {canSort ? (
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className="dt-sort-btn"
                      >
                        <span>{col.label}</span>
                        <span className="dt-sort-icon" aria-hidden="true">
                          {isSorted ? (
                            sort.dir === "asc" ? (
                              <ChevronUp size={13} className="text-[#0f5499]" />
                            ) : (
                              <ChevronDown size={13} className="text-[#0f5499]" />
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
                <td colSpan={columns.length} className="dt-empty">
                  <div className="dt-empty-inner">
                    {emptyIcon || <Inbox size={28} className="text-[#8a94a6]" aria-hidden="true" />}
                    <span>{search ? "Tidak ditemukan data yang cocok" : emptyText}</span>
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((row, idx) => (
                <tr key={row.id ?? idx} className="dt-row">
                  {columns.map((col) => (
                    <td key={col.key} className={`dt-td ${col.tdClass || ""}`}>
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
