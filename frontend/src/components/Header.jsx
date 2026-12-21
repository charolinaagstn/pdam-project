import { CalendarDays, Menu } from "lucide-react";
import { Show, SignInButton, SignUpButton, UserButton, useUser } from "@clerk/react";

export default function Header({ onOpenNavigation, navigationOpen, menuButtonRef }) {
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
  const userName = user?.fullName || user?.firstName || user?.username || user?.primaryEmailAddress?.emailAddress || "Admin";

  return (
    <header className="app-topbar">
      <div className="topbar-inner">
        <div className="topbar-leading">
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

          <div className="topbar-date" role="group" aria-label={`Tanggal hari ini, ${today}`}>
            <CalendarDays size={16} aria-hidden="true" />
            <span className="topbar-date-full">{today}</span>
            <span className="topbar-date-short" aria-hidden="true">{todayShort}</span>
          </div>
        </div>

        <div className="topbar-account">
          <Show when="signed-out">
            <div className="topbar-auth-actions">
              <SignInButton mode="redirect"><button type="button">Masuk</button></SignInButton>
              <SignUpButton mode="redirect"><button type="button">Daftar</button></SignUpButton>
            </div>
          </Show>
          <Show when="signed-in">
            <div className="topbar-user" role="group" aria-label={`Akun ${userName}, Admin`}>
              <div className="topbar-user-copy">
                <span className="topbar-user-name" title={userName}>{userName}</span>
                <span className="topbar-user-role">Admin</span>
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
