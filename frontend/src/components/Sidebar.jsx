import { createElement, useRef } from "react";
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Send,
  History,
  ClipboardCheck,
  Smartphone,
  X,
} from "lucide-react";
import logo from "../assets/logo.png";
import { gsap, useGSAP, prefersReducedMotion, MOTION_EASE } from "../utils/motion";

const GROUPS = [
  {
    label: "Utama",
    items: [
      { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
      { to: "/pelanggan", label: "Data Pelanggan", icon: Users },
    ],
  },
  {
    label: "Pengingat",
    items: [
      { to: "/kirim", label: "Kirim Pengingat", icon: Send },
      { to: "/riwayat", label: "Riwayat Pengiriman", icon: History },
    ],
  },
  {
    label: "Lanjutan",
    items: [
      { to: "/tindak-lanjut", label: "Tindak Lanjut", icon: ClipboardCheck },
      { to: "/koneksi-whatsapp", label: "Koneksi WhatsApp", icon: Smartphone },
    ],
  },
];

function NavigationLinks({ collapsed = false, onNavigate }) {
  return (
    <nav className="pm-nav" aria-label="Navigasi utama">
      {GROUPS.map((group) => (
        <div className="pm-nav-group" key={group.label}>
          {!collapsed && <div className="pm-nav-label">{group.label}</div>}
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
              className={({ isActive }) => `pm-nav-link${isActive ? " active" : ""}`}
            >
              {createElement(icon, { size: 18, strokeWidth: 1.85, "aria-hidden": true, className: "shrink-0" })}
              {!collapsed && <span className="truncate">{label}</span>}
              {collapsed && (
                <span className="pm-nav-tooltip" aria-hidden="true">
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
    <div className="pm-brand">
      <div className="pm-brand-mark">
        <img
          src={logo}
          alt={collapsed ? "PDAM Tirta Musi" : ""}
          aria-hidden={!collapsed ? true : undefined}
        />
      </div>
      {!collapsed && (
        <div className="min-w-0">
          <div className="pm-brand-name">Tirta Musi</div>
          <div className="pm-brand-sub">Unit KM IV</div>
        </div>
      )}
    </div>
  );
}

function MobileDrawer({ onClose }) {
  const layerRef = useRef(null);
  const drawerRef = useRef(null);
  const backdropRef = useRef(null);

  useGSAP(
    () => {
      if (prefersReducedMotion()) return;
      if (backdropRef.current) {
        gsap.fromTo(backdropRef.current, { opacity: 0 }, { opacity: 1, duration: 0.2, ease: MOTION_EASE });
      }
      if (drawerRef.current) {
        gsap.fromTo(
          drawerRef.current,
          { x: -32, opacity: 0.85 },
          { x: 0, opacity: 1, duration: 0.28, ease: MOTION_EASE, clearProps: "transform" },
        );
      }
    },
    { scope: layerRef },
  );

  return (
    <div ref={layerRef} className="mobile-nav-layer">
      <button
        ref={backdropRef}
        className="mobile-nav-backdrop"
        type="button"
        aria-label="Tutup navigasi"
        onClick={onClose}
      />
      <aside
        ref={drawerRef}
        id="mobile-navigation"
        className="mobile-nav-drawer"
        data-mobile-drawer
        aria-label="Navigasi utama"
      >
        <div className="mobile-nav-heading">
          <Brand />
          <button
            type="button"
            className="pm-icon-btn border border-[#e6e9f2] bg-white"
            onClick={onClose}
            aria-label="Tutup menu navigasi"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <NavigationLinks onNavigate={onClose} />
        <div className="pm-sidebar-footer">
          <div className="font-medium text-[#334155]">Perumda Tirta Musi</div>
          <div>© {new Date().getFullYear()} Unit Pelayanan KM IV</div>
        </div>
      </aside>
    </div>
  );
}

export default function Sidebar({ collapsed, mobileOpen, onMobileClose }) {
  return (
    <>
      <aside
        className="pm-sidebar"
        data-collapsed={String(collapsed)}
        aria-label="Sidebar navigasi"
      >
        <Brand collapsed={collapsed} />
        <NavigationLinks collapsed={collapsed} />
        {!collapsed && (
          <div className="pm-sidebar-footer">
            <div className="font-medium text-[#334155]">Perumda Tirta Musi</div>
            <div>© {new Date().getFullYear()} Unit Pelayanan KM IV</div>
          </div>
        )}
      </aside>

      {mobileOpen && <MobileDrawer onClose={onMobileClose} />}
    </>
  );
}
