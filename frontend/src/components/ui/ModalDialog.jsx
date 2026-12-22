import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { gsap, useGSAP, prefersReducedMotion, MOTION_EASE } from "../../utils/motion";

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
  const overlayRef = useRef(null);
  const panelRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      if (overlayRef.current) {
        gsap.fromTo(
          overlayRef.current,
          { opacity: 0 },
          { opacity: 1, duration: 0.2, ease: MOTION_EASE },
        );
      }
      if (panelRef.current) {
        gsap.fromTo(
          panelRef.current,
          { opacity: 0, scale: 0.96, y: 12 },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.28,
            ease: MOTION_EASE,
            clearProps: "transform",
          },
        );
      }
    },
    { scope: overlayRef },
  );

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
      ref={overlayRef}
      className={`fixed inset-0 ${zIndexClass} flex items-center justify-center bg-[#0f172a]/36 p-4 backdrop-blur-[4px]`}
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
        className={`flex w-full ${maxWidthClass} max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-[20px] border border-[#e6e9f2] bg-white shadow-[var(--pm-shadow-modal)]`}
      >
        {title && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#eef0f6] px-6 py-4">
            <div className="flex min-w-0 items-center gap-3">
              {icon}
              <h3 id={titleId} className="truncate text-[16px] font-semibold tracking-tight text-[#111827]">
                {title}
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={disableClose}
              aria-label="Tutup dialog"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748b] transition-colors hover:bg-[#eff1f7] hover:text-[#111827] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4f46e5]/40 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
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
