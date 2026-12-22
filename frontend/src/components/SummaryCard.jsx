import { createElement } from "react";

export default function SummaryCard({
  title,
  rawValue,
  accent = "#111827",
  iconBg = "#eef2ff",
  iconColor = "#4f46e5",
  icon,
  isRupiah = false,
  subtitle,
  className = "",
}) {
  const displayValue = isRupiah
    ? `Rp ${Number(rawValue || 0).toLocaleString("id-ID")}`
    : Number(rawValue || 0).toLocaleString("id-ID");

  return (
    <div
      data-anim="card"
      className={`pm-card pm-card-interactive flex flex-col justify-between gap-4 p-5 sm:p-6 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] font-medium text-[#64748b] leading-snug">
          {title}
        </span>
        {icon && (
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
            style={{ background: iconBg, color: iconColor }}
          >
            {createElement(icon, { size: 17, strokeWidth: 1.85, "aria-hidden": true })}
          </span>
        )}
      </div>

      <div>
        <div
          className="text-[24px] sm:text-[26px] font-semibold tracking-[-0.03em] leading-none tabular-nums"
          style={{ color: accent }}
        >
          {displayValue}
        </div>
        {subtitle && (
          <p className="mt-2 text-[12px] text-[#64748b]">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
