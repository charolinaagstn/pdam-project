import { useState, useMemo } from "react";
import { ChevronUp, ChevronDown, ChevronsUpDown, Search, ChevronLeft, ChevronRight } from "lucide-react";

const PER_PAGE_OPTIONS = [10, 25, 50];

export default function DataTable({
  title,
  columns,
  data,
  defaultSort = null,       // { key: "total", dir: "desc" }
  defaultPerPage = 10,
  delay = "0s",
  emptyIcon = "📭",
  emptyText = "Tidak ada data",
  searchPlaceholder = "Cari...",
  searchableKeys = [],      // ["nama", "alamat"]
}) {
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(defaultPerPage);
  const [sort, setSort] = useState(defaultSort);
  const [search, setSearch] = useState("");

  // ── Filter ──
  const filtered = useMemo(() => {
    if (!search.trim() || !searchableKeys.length) return data;
    const q = search.toLowerCase();
    return data.filter(row =>
      searchableKeys.some(key => {
        const val = row[key];
        return val != null && String(val).toLowerCase().includes(q);
      })
    );
  }, [data, search, searchableKeys]);

  // ── Sort ──
  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const { key, dir } = sort;
    return [...filtered].sort((a, b) => {
      const va = a[key], vb = b[key];
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      if (typeof va === "number" && typeof vb === "number") {
        return dir === "asc" ? va - vb : vb - va;
      }
      const sa = String(va).toLowerCase(), sb = String(vb).toLowerCase();
      return dir === "asc" ? sa.localeCompare(sb) : sb.localeCompare(sa);
    });
  }, [filtered, sort]);

  // ── Pagination ──
  const totalRows = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / perPage));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * perPage;
  const pageData = sorted.slice(start, start + perPage);

  // reset page saat search/perPage berubah
  const handleSearch = (val) => { setSearch(val); setPage(1); };
  const handlePerPage = (val) => { setPerPage(val); setPage(1); };

  // ── Sort toggle ──
  const toggleSort = (key) => {
    setSort(prev => {
      if (prev?.key === key) {
        if (prev.dir === "asc") return { key, dir: "desc" };
        if (prev.dir === "desc") return null;
      }
      return { key, dir: "asc" };
    });
  };

  // ── Pagination range ──
  function getPageNumbers() {
    const pages = [];
    const maxVisible = 5;
    let startP = Math.max(1, safePage - Math.floor(maxVisible / 2));
    let endP = startP + maxVisible - 1;
    if (endP > totalPages) {
      endP = totalPages;
      startP = Math.max(1, endP - maxVisible + 1);
    }
    if (startP > 1) { pages.push(1); if (startP > 2) pages.push("..."); }
    for (let i = startP; i <= endP; i++) pages.push(i);
    if (endP < totalPages) { if (endP < totalPages - 1) pages.push("..."); pages.push(totalPages); }
    return pages;
  }

  return (
    <div
      className="dt-card opacity-0 animate-[masuk-pudar_0.5s_ease_forwards]"
      style={{ animationDelay: delay }}
    >
      {/* ── Header ── */}
      <div className="dt-header">
        <h2 className="dt-title">{title}</h2>
        <div className="dt-toolbar">
          <div className="dt-search">
            <Search size={14} className="dt-search-icon" />
            <input
              type="text"
              value={search}
              onChange={e => handleSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="dt-search-input"
            />
          </div>
        </div>
      </div>

      {/* ── Table ── */}
      <div className="overflow-x-auto">
        <table className="dt-table">
          <thead>
            <tr>
              {columns.map(col => {
                const isSorted = sort?.key === col.key;
                const canSort = col.sortable !== false;
                return (
                  <th
                    key={col.key}
                    className={`dt-th ${canSort ? "dt-th-sortable" : ""} ${col.thClass || ""}`}
                    style={col.width ? { width: col.width } : {}}
                    onClick={() => canSort && toggleSort(col.key)}
                  >
                    <div className="dt-th-inner">
                      {col.label}
                      {canSort && (
                        <span className="dt-sort-icon">
                          {isSorted
                            ? (sort.dir === "asc" ? <ChevronUp size={13} /> : <ChevronDown size={13} />)
                            : <ChevronsUpDown size={13} />
                          }
                        </span>
                      )}
                    </div>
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
                    <span className="text-3xl">{emptyIcon}</span>
                    <span>{search ? "Tidak ditemukan" : emptyText}</span>
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((row, idx) => (
                <tr key={row.id ?? idx} className="dt-row">
                  {columns.map(col => (
                    <td key={col.key} className={`dt-td ${col.tdClass || ""}`}>
                      {col.render
                        ? col.render(row, start + idx)
                        : row[col.key]
                      }
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* ── Footer: info + pagination ── */}
      {totalRows > 0 && (
        <div className="dt-footer">
          <div className="dt-info">
            <select
              value={perPage}
              onChange={e => handlePerPage(Number(e.target.value))}
              className="dt-perpage"
            >
              {PER_PAGE_OPTIONS.map(n => (
                <option key={n} value={n}>{n} / halaman</option>
              ))}
            </select>
            <span className="dt-info-text">
              {start + 1}–{Math.min(start + perPage, totalRows)} dari {totalRows}
              {search && ` (filter dari ${data.length})`}
            </span>
          </div>

          {totalPages > 1 && (
            <div className="dt-pagination">
              <button
                className="dt-page-btn"
                disabled={safePage <= 1}
                onClick={() => setPage(safePage - 1)}
              >
                <ChevronLeft size={15} />
              </button>

              {getPageNumbers().map((p, i) =>
                p === "..." ? (
                  <span key={`dots-${i}`} className="dt-page-dots">…</span>
                ) : (
                  <button
                    key={p}
                    className={`dt-page-btn ${p === safePage ? "dt-page-active" : ""}`}
                    onClick={() => setPage(p)}
                  >
                    {p}
                  </button>
                )
              )}

              <button
                className="dt-page-btn"
                disabled={safePage >= totalPages}
                onClick={() => setPage(safePage + 1)}
              >
                <ChevronRight size={15} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
