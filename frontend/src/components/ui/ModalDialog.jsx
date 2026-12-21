import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export default function ModalDialog({
  titleId,
  title,
  icon,
  onClose,
  disableClose = false,
  maxWidthClass = "max-w-lg",
  zIndexClass = "z-[200]",
  children,
}) {
  const panelRef = useRef(null);

  useEffect(() => {
    const previousFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event) => {
      if (event.key === "Escape" && !disableClose) {
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusable = panelRef.current.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      if (previousFocused && typeof previousFocused.focus === "function") {
        previousFocused.focus();
      }
    };
  }, [onClose, disableClose]);

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-[#101828]/48 p-4 backdrop-blur-[2px] animate-[f2-fade-in_160ms_ease]`}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !disableClose) {
          onClose();
        }
      }}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`flex w-full ${maxWidthClass} max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-[10px] border border-[#c7cdd6] bg-white shadow-[var(--f2-shadow-64)]`}
      >
        {title && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#dde1e7] bg-[#f7f8fa] px-5 py-3.5 sm:px-6">
            <div className="flex min-w-0 items-center gap-2.5">
              {icon}
              <h3 id={titleId} className="truncate text-[15px] font-bold text-[#1b2028] tracking-tight">
                {title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={disableClose}
              aria-label="Tutup dialog"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-transparent text-[#525c6a] transition-colors hover:bg-[#e6e9ee] hover:text-[#1b2028] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0f5499] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <X size={16} aria-hidden="true" />
            </button>
          </div>
        )}
        <div className="min-h-0 flex-1 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
