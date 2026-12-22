import { CalendarDays, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Show, SignInButton, SignUpButton, UserButton, useUser } from "@clerk/react";

export default function Header({
  collapsed = false,
  onToggleCollapsed,
  onOpenNavigation,
  navigationOpen,
  menuButtonRef,
}) {
  const { user } = useUser();
  const now = new Date();
  const today = now.toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const todayShort = now.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const userName =
    user?.fullName ||
    user?.firstName ||
    user?.username ||
    user?.primaryEmailAddress?.emailAddress ||
    "Admin";

  return (
    <header className="pm-topbar">
      <div className="pm-topbar-inner">
        <div className="pm-topbar-left">
          {onToggleCollapsed && (
            <button
              type="button"
              className="pm-icon-btn pm-rail-toggle"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              aria-expanded={!collapsed}
              title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen size={18} strokeWidth={1.8} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={18} strokeWidth={1.8} aria-hidden="true" />
              )}
            </button>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            className="pm-icon-btn mobile-menu-button"
            onClick={onOpenNavigation}
            aria-label="Buka menu navigasi"
            aria-expanded={navigationOpen}
            aria-controls="mobile-navigation"
          >
            <Menu size={20} strokeWidth={1.8} aria-hidden="true" />
          </button>

          <span className="pm-topbar-unit text-[13px] font-medium text-[#64748b] whitespace-nowrap">
            Perumda Tirta Musi · Unit KM IV
          </span>
        </div>

        <div className="pm-topbar-right">
          <div className="pm-topbar-date" role="group" aria-label={`Tanggal hari ini, ${today}`}>
            <CalendarDays size={14} className="shrink-0 text-[#64748b]" aria-hidden="true" />
            <span className="pm-date-full">{today}</span>
            <span className="pm-date-short" aria-hidden="true">{todayShort}</span>
          </div>

          <Show when="signed-out">
            <div className="flex items-center gap-2">
              <SignInButton mode="redirect">
                <button type="button" className="pm-btn pm-btn-secondary pm-btn-sm">
                  Masuk
                </button>
              </SignInButton>
              <SignUpButton mode="redirect">
                <button type="button" className="pm-btn pm-btn-primary pm-btn-sm">
                  Daftar
                </button>
              </SignUpButton>
            </div>
          </Show>

          <Show when="signed-in">
            <div className="pm-account" role="group" aria-label={`Akun ${userName}, Admin`}>
              <div className="pm-account-meta">
                <span className="pm-account-name" title={userName}>{userName}</span>
                <span className="pm-account-role">Admin</span>
              </div>
              <UserButton
                appearance={{ elements: { avatarBox: "w-9 h-9 rounded-full" } }}
              />
            </div>
          </Show>
        </div>
      </div>
    </header>
  );
}
