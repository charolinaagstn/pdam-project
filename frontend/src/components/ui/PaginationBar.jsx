import { useId } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

function buildPageNumbers(currentPage, totalPages) {
  const pages = [];
  if (totalPages <= 5) {
    for (let i = 1; i <= totalPages; i += 1) pages.push(i);
    return pages;
  }
  pages.push(1);
  if (currentPage > 3) pages.push("...");
  for (
    let i = Math.max(2, currentPage - 1);
    i <= Math.min(totalPages - 1, currentPage + 1);
    i += 1
  ) {
    pages.push(i);
  }
  if (currentPage < totalPages - 2) pages.push("...");
  pages.push(totalPages);
  return pages;
}

export default function PaginationBar({
  currentPage,
  totalPages,
  totalItems,
  startItem,
  endItem,
  onPageChange,
  perPage,
  perPageOptions,
  onPerPageChange,
  perPageLabel = "Per halaman",
  suffixText = "",
}) {
  const selectId = useId();
  if (!totalItems || totalItems <= 0) return null;

  const pages = buildPageNumbers(currentPage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef0f6] bg-[#f9fafc]/80 px-5 py-3.5 sm:px-6">
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-[12.5px] text-[#64748b] tabular-nums">
          Menampilkan <strong className="font-semibold text-[#111827]">{startItem.toLocaleString("id-ID")}–{endItem.toLocaleString("id-ID")}</strong> dari{" "}
          <strong className="font-semibold text-[#111827]">{totalItems.toLocaleString("id-ID")}</strong> data{suffixText}
        </span>

        {Array.isArray(perPageOptions) && perPageOptions.length > 0 && onPerPageChange && (
          <div className="flex items-center gap-2 text-[12.5px] text-[#64748b]">
            <label htmlFor={selectId}>{perPageLabel}</label>
            <select
              id={selectId}
              value={perPage}
              onChange={(event) => onPerPageChange(Number(event.target.value))}
              className="pm-perpage tabular-nums"
            >
              {perPageOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <nav aria-label="Navigasi halaman" className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            aria-label="Halaman sebelumnya"
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-[#d3d8e6] bg-white px-2 text-xs font-medium text-[#334155] transition-colors hover:border-[#c7d2fe] hover:bg-[#eef2ff] hover:text-[#3730a3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5]/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>

          {pages.map((p, idx) =>
            p === "..." ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 text-xs text-[#6b7280] select-none"
                aria-hidden="true"
              >
                …
              </span>
            ) : (
              <button
                key={p}
                type="button"
                onClick={() => onPageChange(p)}
                aria-label={`Halaman ${p}`}
                aria-current={p === currentPage ? "page" : undefined}
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg border px-2 text-xs font-medium tabular-nums transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5]/40 cursor-pointer ${
                  p === currentPage
                    ? "border-[#4f46e5] bg-[#4f46e5] text-white shadow-xs"
                    : "border-[#d3d8e6] bg-white text-[#334155] hover:border-[#c7d2fe] hover:bg-[#eef2ff] hover:text-[#3730a3]"
                }`}
              >
                {p}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
            disabled={currentPage >= totalPages}
            aria-label="Halaman berikutnya"
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-lg border border-[#d3d8e6] bg-white px-2 text-xs font-medium text-[#334155] transition-colors hover:border-[#c7d2fe] hover:bg-[#eef2ff] hover:text-[#3730a3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5]/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
