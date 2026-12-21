import { useEffect, useRef, useState } from "react";

function prefersReducedMotion() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function AnimatedNumber({ target, isRupiah = false, duration = 500 }) {
  const reduced = prefersReducedMotion();
  const [current, setCurrent] = useState(() => (reduced ? target : 0));
  const raf = useRef(null);

  useEffect(() => {
    if (reduced) return undefined;
    const start = performance.now();
    const run = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setCurrent(Math.round(eased * target));
      if (p < 1) raf.current = requestAnimationFrame(run);
    };
    raf.current = requestAnimationFrame(run);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [target, duration, reduced]);

  const value = reduced ? target : current;
  return isRupiah
    ? <span>Rp {Number(value || 0).toLocaleString("id-ID")}</span>
    : <span>{Number(value || 0).toLocaleString("id-ID")}</span>;
}

export default function SummaryCard({
  title,
  rawValue,
  accent,
  softBg,
  icon,
  isRupiah = false,
  subtitle,
  className = "",
}) {
  const Icon = icon;

  return (
    <div className={`f2-metric-cell flex flex-col justify-between gap-2 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.045em] text-[#525c6a] leading-snug">
          {title}
        </span>
        {Icon && (
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[4px] border border-[#dde1e7]"
            style={{ background: softBg }}
          >
            <Icon size={14} color={accent} aria-hidden="true" />
          </span>
        )}
      </div>

      <div>
        <div
          className="text-[22px] sm:text-[24px] font-bold tracking-[-0.025em] leading-tight tabular-nums"
          style={{ color: accent }}
        >
          <AnimatedNumber target={rawValue} isRupiah={isRupiah} />
        </div>
        {subtitle && (
          <div className="mt-1 text-[11.5px] text-[#525c6a]">{subtitle}</div>
        )}
      </div>
    </div>
  );
}
