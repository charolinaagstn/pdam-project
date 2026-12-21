import { createElement } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Users,
  Send,
  History,
  ClipboardCheck,
  Smartphone,
  X,
} from "lucide-react";
import logo from "../assets/logo.png";

const GROUPS = [
  {
    label: "Monitoring",
    items: [{ to: "/", label: "Ringkasan", icon: Activity, end: true }],
  },
  {
    label: "Data & Tagihan",
    items: [{ to: "/pelanggan", label: "Data Pelanggan", icon: Users }],
  },
  {
    label: "Komunikasi WA",
    items: [
      { to: "/kirim", label: "Pengiriman Himbauan", icon: Send },
      { to: "/riwayat", label: "Riwayat Pengiriman", icon: History },
    ],
  },
  {
    label: "Penanganan",
    items: [{ to: "/tindak-lanjut", label: "Tindak Lanjut Pelanggan", icon: ClipboardCheck }],
  },
  {
    label: "Integrasi",
    items: [{ to: "/koneksi-whatsapp", label: "Koneksi WhatsApp", icon: Smartphone }],
  },
];

function NavigationLinks({ collapsed = false, onNavigate }) {
  return (
    <nav className="f2-nav" aria-label="Navigasi utama">
      {GROUPS.map((group) => (
        <div className="f2-nav-group" key={group.label}>
          {!collapsed && <div className="f2-nav-group-label">{group.label}</div>}
          {group.items.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              aria-label={label}
              title={collapsed ? label : undefined}
              onClick={onNavigate}
              onMouseEnter={(event) => {
                if (collapsed) {
                  event.currentTarget.style.setProperty(
                    "--tooltip-top",
                    `${event.currentTarget.getBoundingClientRect().top}px`,
                  );
                }
              }}
              onFocus={(event) => {
                if (collapsed) {
                  event.currentTarget.style.setProperty(
                    "--tooltip-top",
                    `${event.currentTarget.getBoundingClientRect().top}px`,
                  );
                }
              }}
              className={({ isActive }) => `f2-nav-link${isActive ? " active" : ""}`}
            >
              {createElement(icon, { size: 17, "aria-hidden": true, className: "shrink-0" })}
              {!collapsed && <span className="f2-nav-text">{label}</span>}
              {collapsed && (
                <span className="f2-nav-tooltip" aria-hidden="true">
                  {label}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

function Brand({ collapsed = false }) {
  return (
    <div className="f2-brand-bar">
      <div className="f2-brand-logo">
        <img
          src={logo}
          alt={collapsed ? "Perumda Tirta Musi" : ""}
          aria-hidden={!collapsed ? true : undefined}
        />
      </div>
      {!collapsed && (
        <div className="f2-brand-copy">
          <div className="f2-brand-name">Perumda Tirta Musi</div>
          <div className="f2-brand-unit">Unit Pelayanan KM IV</div>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ collapsed, mobileOpen, onMobileClose }) {
  return (
    <>
      <aside
        className="f2-sidebar"
        data-collapsed={String(collapsed)}
        aria-label="Sidebar navigasi"
      >
        <Brand collapsed={collapsed} />
        <NavigationLinks collapsed={collapsed} />
        {!collapsed && (
          <div className="f2-sidebar-footer">
            <span className="font-semibold text-[#374151]">Portal Operasional</span>
            <span>© {new Date().getFullYear()} PDAM Tirta Musi</span>
          </div>
        )}
      </aside>

      {mobileOpen && (
        <div className="mobile-nav-layer">
          <button
            className="mobile-nav-backdrop"
            type="button"
            aria-label="Tutup navigasi"
            onClick={onMobileClose}
          />
          <aside
            id="mobile-navigation"
            className="mobile-nav-drawer"
            data-mobile-drawer
            aria-label="Navigasi utama"
          >
            <div className="mobile-nav-heading">
              <Brand />
              <button
                type="button"
                className="mobile-nav-close"
                onClick={onMobileClose}
                aria-label="Tutup menu navigasi"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <NavigationLinks onNavigate={onMobileClose} />
            <div className="f2-sidebar-footer">
              <span className="font-semibold text-[#374151]">Portal Operasional</span>
              <span>© {new Date().getFullYear()} PDAM Tirta Musi</span>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
