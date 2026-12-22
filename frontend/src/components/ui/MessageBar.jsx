import { createElement } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

const TONES = {
  info: {
    container: "bg-[#f0f9ff] border-[#bae6fd] text-[#0c4a6e]",
    icon: Info,
    iconColor: "text-[#0284c7]",
    role: "status",
  },
  success: {
    container: "bg-[#ecfdf5] border-[#a7f3d0] text-[#065f46]",
    icon: CheckCircle2,
    iconColor: "text-[#059669]",
    role: "status",
  },
  warning: {
    container: "bg-[#fffbeb] border-[#fde68a] text-[#78350f]",
    icon: AlertTriangle,
    iconColor: "text-[#d97706]",
    role: "status",
  },
  danger: {
    container: "bg-[#fff1f2] border-[#fecdd3] text-[#881337]",
    icon: AlertCircle,
    iconColor: "text-[#e11d48]",
    role: "alert",
  },
};

export default function MessageBar({
  tone = "info",
  role,
  actions = null,
  onDismiss = null,
  className = "",
  children,
}) {
  const cfg = TONES[tone] || TONES.info;

  return (
    <div
      role={role || cfg.role}
      className={`pm-banner flex-col items-stretch sm:flex-row sm:items-center ${cfg.container} ${className}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5">
        {createElement(cfg.icon, {
          size: 16,
          "aria-hidden": true,
          className: `${cfg.iconColor} mt-0.5 shrink-0`,
        })}
        <div className="min-w-0 flex-1">{children}</div>
      </div>

      {(actions || onDismiss) && (
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {actions}
          {onDismiss && (
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Tutup pesan"
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-current opacity-65 transition-opacity hover:bg-black/5 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#4f46e5] cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
