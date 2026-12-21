import { CalendarDays, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { useLocation } from "react-router-dom";
import { Show, SignInButton, SignUpButton, UserButton, useUser } from "@clerk/react";

const SECTION_LABELS = [
  { match: (p) => p === "/", label: "Ringkasan Operasional" },
  { match: (p) => p === "/pelanggan", label: "Data Pelanggan" },
  { match: (p) => p === "/kirim", label: "Pengiriman Himbauan" },
  { match: (p) => p === "/koneksi-whatsapp", label: "Koneksi WhatsApp" },
  { match: (p) => p === "/riwayat", label: "Riwayat Pengiriman" },
  { match: (p) => p === "/tindak-lanjut", label: "Tindak Lanjut Pelanggan" },
  { match: (p) => /^\/tindak-lanjut\/[^/]+$/.test(p), label: "Detail Tindak Lanjut" },
];

export default function Header({
  collapsed = false,
  onToggleCollapsed,
  onOpenNavigation,
  navigationOpen,
  menuButtonRef,
}) {
  const { user } = useUser();
  const { pathname } = useLocation();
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
  const currentSection = SECTION_LABELS.find(({ match }) => match(pathname))?.label || "Monitoring";

  return (
    <header className="f2-topbar">
      <div className="f2-topbar-inner">
        <div className="f2-topbar-leading">
          {onToggleCollapsed && (
            <button
              type="button"
              className="f2-rail-toggle"
              onClick={onToggleCollapsed}
              aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              aria-expanded={!collapsed}
              title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
            >
              {collapsed ? (
                <PanelLeftOpen size={17} aria-hidden="true" />
              ) : (
                <PanelLeftClose size={17} aria-hidden="true" />
              )}
            </button>
          )}

          <button
            ref={menuButtonRef}
            type="button"
            className="mobile-menu-button"
            onClick={onOpenNavigation}
            aria-label="Buka menu navigasi"
            aria-expanded={navigationOpen}
            aria-controls="mobile-navigation"
          >
            <Menu size={19} aria-hidden="true" />
          </button>

          <div className="f2-topbar-context">
            <span className="f2-topbar-org">Tirta Musi KM IV</span>
            <span className="f2-topbar-sep" aria-hidden="true">/</span>
            <span className="f2-topbar-section">{currentSection}</span>
          </div>
        </div>

        <div className="f2-topbar-trailing">
          <div className="f2-topbar-date" role="group" aria-label={`Tanggal hari ini, ${today}`}>
            <CalendarDays size={14} className="shrink-0 text-[#525c6a]" aria-hidden="true" />
            <span className="f2-topbar-date-full">{today}</span>
            <span className="f2-topbar-date-short" aria-hidden="true">{todayShort}</span>
          </div>

          <span className="f2-topbar-divider" aria-hidden="true" />

          <Show when="signed-out">
            <div className="flex items-center gap-2">
              <SignInButton mode="redirect">
                <button type="button" className="f2-btn f2-btn-secondary f2-btn-sm">
                  Masuk
                </button>
              </SignInButton>
              <SignUpButton mode="redirect">
                <button type="button" className="f2-btn f2-btn-primary f2-btn-sm">
                  Daftar
                </button>
              </SignUpButton>
            </div>
          </Show>

          <Show when="signed-in">
            <div className="f2-topbar-persona" role="group" aria-label={`Akun ${userName}, Admin`}>
              <div className="f2-persona-copy">
                <span className="f2-persona-name" title={userName}>{userName}</span>
                <span className="f2-persona-role">Administrator</span>
              </div>
              <UserButton
                appearance={{ elements: { avatarBox: "w-8 h-8 rounded-[6px]" } }}
              />
            </div>
          </Show>
        </div>
      </div>
    </header>
  );
}
