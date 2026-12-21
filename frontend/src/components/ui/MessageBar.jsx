import { createElement } from "react";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";

const TONES = {
  info: {
    container: "bg-[#ecf3fa] border-[#b8d2ec] border-l-[#0f5499] text-[#1b2028]",
    icon: Info,
    iconColor: "text-[#0f5499]",
    role: "status",
  },
  success: {
    container: "bg-[#edf7ef] border-[#a7dfb2] border-l-[#107c10] text-[#0e4420]",
    icon: CheckCircle2,
    iconColor: "text-[#0e6027]",
    role: "status",
  },
  warning: {
    container: "bg-[#fff6e5] border-[#f5ce87] border-l-[#c87000] text-[#5e3400]",
    icon: AlertTriangle,
    iconColor: "text-[#8a4b00]",
    role: "status",
  },
  danger: {
    container: "bg-[#fdf1f1] border-[#f2b6b8] border-l-[#c50f1f] text-[#6d1013]",
    icon: AlertCircle,
    iconColor: "text-[#a4161a]",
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
      className={`f2-messagebar ${cfg.container} ${className}`}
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
              className="inline-flex h-7 w-7 items-center justify-center rounded-[4px] text-current opacity-75 transition-opacity hover:bg-black/5 hover:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0f5499] cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      )}
    </div>
  );
}
