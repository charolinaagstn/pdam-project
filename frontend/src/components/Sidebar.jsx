import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, Send, History, ClipboardCheck, ChevronLeft, ChevronRight } from "lucide-react";

const MENU = [
  { to: "/",              label: "Dashboard",            icon: LayoutDashboard, end: true },
  { to: "/pelanggan",     label: "Data Pelanggan",       icon: Users },
  { to: "/kirim",         label: "Kirim Notifikasi",     icon: Send },
  { to: "/riwayat",       label: "Riwayat Pengiriman",   icon: History },
  { to: "/tindak-lanjut", label: "Status Tindak Lanjut", icon: ClipboardCheck },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  return (
    <aside className="bilah-sisi" data-rapat={String(collapsed)}>

      {/* Merek */}
      <div className="sisi-merek">
        <div className="sisi-logo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
            <path d="M12 2C12 2 4 10 4 15a8 8 0 0016 0C20 10 12 2 12 2z"/>
          </svg>
        </div>
        <div className="sisi-teks">
          <div className="sisi-nama">PDAM Panel</div>
          <div className="sisi-keterangan">Sistem Monitoring</div>
        </div>
        <button className="sisi-tombol" onClick={() => setCollapsed(!collapsed)}>
          {collapsed ? <ChevronRight size={12}/> : <ChevronLeft size={12}/>}
        </button>
      </div>

      {/* Navigasi */}
      <nav className="sisi-navigasi">
        {!collapsed && <div className="sisi-label-grup">Menu Utama</div>}
        {MENU.map(({ to, label, icon, end }) => {
          const Icon = icon;
          return (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) => `sisi-tautan${isActive ? " active" : ""}`}
            >
              <Icon size={16} style={{ flexShrink: 0 }} />
              <span className="sisi-teks-tautan">{label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Hiasan */}
      {collapsed ? (
        <div className="sisi-hiasan-mini">
          <div className="sisi-hiasan-mini-titik">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="#2563eb">
              <path d="M12 2C12 2 4 10 4 15a8 8 0 0016 0C20 10 12 2 12 2z"/>
            </svg>
          </div>
        </div>
      ) : (
        <div className="sisi-hiasan">
          <div className="sisi-hiasan-kartu">
            <div className="sisi-hiasan-ikon">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
                <path d="M12 2C12 2 4 10 4 15a8 8 0 0016 0C20 10 12 2 12 2z"/>
              </svg>
            </div>
            <div className="sisi-hiasan-judul">Layanan Air Bersih</div>
            <div className="sisi-hiasan-desk">Monitoring & penagihan tunggakan pelanggan PDAM.</div>
          </div>
        </div>
      )}

      {/* Catatan Kaki */}
      <div className="sisi-catatan-kaki">© {new Date().getFullYear()} PDAM Tirta Musi</div>

    </aside>
  );
}
