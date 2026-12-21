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
  perPageLabel = "Per halaman:",
  suffixText = "",
}) {
  const selectId = useId();
  if (!totalItems || totalItems <= 0) return null;

  const pages = buildPageNumbers(currentPage, totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dde1e7] bg-[#f7f8fa]/70 px-4 py-2.5 sm:px-5">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-[12px] text-[#525c6a] tabular-nums">
          Menampilkan <strong className="text-[#1b2028] font-semibold">{startItem.toLocaleString("id-ID")}–{endItem.toLocaleString("id-ID")}</strong> dari{" "}
          <strong className="text-[#1b2028] font-semibold">{totalItems.toLocaleString("id-ID")}</strong> data{suffixText}
        </span>

        {Array.isArray(perPageOptions) && perPageOptions.length > 0 && onPerPageChange && (
          <div className="flex items-center gap-1.5 text-[12px] text-[#525c6a]">
            <label htmlFor={selectId} className="text-[12px] text-[#525c6a]">
              {perPageLabel}
            </label>
            <select
              id={selectId}
              value={perPage}
              onChange={(event) => onPerPageChange(Number(event.target.value))}
              className="dt-perpage tabular-nums"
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
        <nav aria-label="Navigasi halaman" className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onPageChange(Math.max(1, currentPage - 1))}
            disabled={currentPage <= 1}
            aria-label="Halaman sebelumnya"
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-[4px] border border-[#c7cdd6] bg-white px-2 text-xs font-semibold text-[#374151] transition-colors hover:border-[#0f5499] hover:bg-[#ebf3fa] hover:text-[#0f5499] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0f5499] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft size={14} aria-hidden="true" />
          </button>

          {pages.map((p, idx) =>
            p === "..." ? (
              <span
                key={`ellipsis-${idx}`}
                className="px-1.5 text-xs text-[#5f6978] select-none"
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
                className={`inline-flex h-8 min-w-8 items-center justify-center rounded-[4px] border px-2 text-xs font-semibold tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0f5499] cursor-pointer ${
                  p === currentPage
                    ? "border-[#0f5499] bg-[#0f5499] text-white"
                    : "border-[#c7cdd6] bg-white text-[#374151] hover:border-[#0f5499] hover:bg-[#ebf3fa] hover:text-[#0f5499]"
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
            className="inline-flex h-8 min-w-8 items-center justify-center rounded-[4px] border border-[#c7cdd6] bg-white px-2 text-xs font-semibold text-[#374151] transition-colors hover:border-[#0f5499] hover:bg-[#ebf3fa] hover:text-[#0f5499] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0f5499] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
          >
            <ChevronRight size={14} aria-hidden="true" />
          </button>
        </nav>
      )}
    </div>
  );
}
