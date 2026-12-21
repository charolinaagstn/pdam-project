import { createElement } from "react";
import { NavLink } from "react-router-dom";
import {
  Activity,
  Users,
  Send,
  History,
  ClipboardCheck,
  Smartphone,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";

const GROUPS = [
  { label: "Monitoring", items: [{ to: "/", label: "Ringkasan", icon: Activity, end: true }] },
  { label: "Data", items: [{ to: "/pelanggan", label: "Data Pelanggan", icon: Users }] },
  {
    label: "Komunikasi",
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
    <nav className="sisi-navigasi" aria-label="Navigasi utama">
      {GROUPS.map((group) => (
        <div className="sisi-grup" key={group.label}>
          {!collapsed && <div className="sisi-label-grup">{group.label}</div>}
          {group.items.map(({ to, label, icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              aria-label={label}
              title={collapsed ? label : undefined}
              onClick={onNavigate}
              onMouseEnter={(event) => {
                if (collapsed) event.currentTarget.style.setProperty("--tooltip-top", `${event.currentTarget.getBoundingClientRect().top}px`);
              }}
              onFocus={(event) => {
                if (collapsed) event.currentTarget.style.setProperty("--tooltip-top", `${event.currentTarget.getBoundingClientRect().top}px`);
              }}
              className={({ isActive }) => `sisi-tautan${isActive ? " active" : ""}`}
            >
              {createElement(icon, { size: 17, "aria-hidden": true })}
              <span className="sisi-teks-tautan">{label}</span>
              {collapsed && <span className="sisi-tooltip" aria-hidden="true">{label}</span>}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

function Brand({ collapsed = false }) {
  return (
    <div className="sisi-merek">
      <div className="sisi-logo" aria-hidden="true">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
          <path d="M12 2C12 2 4 10 4 15a8 8 0 0016 0C20 10 12 2 12 2z" />
        </svg>
      </div>
      {!collapsed && (
        <div className="sisi-teks">
          <div className="sisi-nama">Perumda Tirta Musi</div>
          <div className="sisi-keterangan">Unit Pelayanan KM IV</div>
        </div>
      )}
    </div>
  );
}

export default function Sidebar({ collapsed, setCollapsed, mobileOpen, onMobileClose }) {
  return (
    <>
      <aside className="bilah-sisi" data-rapat={String(collapsed)} aria-label="Sidebar">
        <Brand collapsed={collapsed} />
        <button
          type="button"
          className="sisi-tombol"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
          aria-expanded={!collapsed}
          title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
        >
          {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
        </button>
        <NavigationLinks collapsed={collapsed} />
        {!collapsed && <div className="sisi-catatan-kaki">© {new Date().getFullYear()} PDAM Tirta Musi</div>}
      </aside>

      {mobileOpen && (
        <div className="mobile-nav-layer">
          <button
            className="mobile-nav-backdrop"
            type="button"
            aria-label="Tutup navigasi"
            onClick={onMobileClose}
          />
          <aside id="mobile-navigation" className="mobile-nav-drawer" data-mobile-drawer aria-label="Navigasi utama">
            <div className="mobile-nav-heading">
              <Brand />
              <button type="button" className="mobile-nav-close" onClick={onMobileClose} aria-label="Tutup menu navigasi">
                <X size={20} />
              </button>
            </div>
            <NavigationLinks onNavigate={onMobileClose} />
          </aside>
        </div>
      )}
    </>
  );
}
