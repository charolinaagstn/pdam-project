import { NavLink } from "react-router-dom";
import { LayoutDashboard, Users, Send, History, ChevronLeft, ChevronRight } from "lucide-react";

const MENU = [
  { to: "/",          label: "Dashboard",         icon: LayoutDashboard, end: true },
  { to: "/pelanggan", label: "Data Pelanggan",     icon: Users },
  { to: "/kirim",     label: "Kirim Notifikasi",   icon: Send },
  { to: "/riwayat",   label: "Riwayat Pengiriman", icon: History },
];

export default function Sidebar({ collapsed, setCollapsed }) {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap');

        .sidebar {
          width: ${collapsed ? "64px" : "240px"};
          height: 100vh;
          position: fixed;
          top: 0;
          left: 0;
          z-index: 50;
          background: #fff;
          border-right: 1px solid #e4eaf8;
          display: flex;
          flex-direction: column;
          flex-shrink: 0;
          transition: width 0.3s cubic-bezier(0.4,0,0.2,1);
          box-shadow: 2px 0 16px rgba(59,111,240,0.05);
          font-family: 'Plus Jakarta Sans', sans-serif;
          overflow: hidden;
          overflow-y: auto;
        }

        /* ── Brand area ── */
        .sb-brand {
          height: 64px;
          display: flex;
          align-items: center;
          border-bottom: 1px solid #e4eaf8;
          padding: 0 14px;
          gap: 10px;
          /* always reserve space, distribute based on collapsed state */
          justify-content: ${collapsed ? "center" : "flex-start"};
        }

        .sb-logo {
          width: 32px; height: 32px; min-width: 32px;
          background: linear-gradient(135deg, #3b6ff0, #6b93f7);
          border-radius: 9px;
          display: flex; align-items: center; justify-content: center;
          box-shadow: 0 3px 10px rgba(59,111,240,0.25);
        }

        /* Text fades + collapses */
        .sb-text {
          flex: 1;
          min-width: 0;
          overflow: hidden;
          /* width transition creates the slide-out effect */
          max-width: ${collapsed ? "0" : "200px"};
          opacity: ${collapsed ? "0" : "1"};
          transition: max-width 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.2s;
        }
        .sb-name { font-family:'Sora',sans-serif; font-size:13.5px; font-weight:700; color:#0f172a; white-space:nowrap; }
        .sb-sub  { font-size:10.5px; color:#8e98b5; margin-top:1px; white-space:nowrap; }

        /* Toggle button — always visible, moves to right when open, center when collapsed */
        .sb-btn {
          width: 24px; height: 24px; min-width: 24px;
          border: 1px solid #e4eaf8;
          border-radius: 7px;
          background: #f8faff;
          cursor: pointer;
          display: flex; align-items: center; justify-content: center;
          color: #8e98b5;
          transition: all 0.2s;
          /* when open: push to far right; when collapsed: stay centred with logo */
          margin-left: ${collapsed ? "0" : "auto"};
        }
        .sb-btn:hover { background: #edf1fe; color: #3b6ff0; border-color: #c7d3fa; }

        /* ── Nav ── */
        .sb-nav { flex:1; padding:14px 10px; display:flex; flex-direction:column; gap:2px; }
        .sb-glabel {
          font-size:10px; font-weight:700; letter-spacing:0.1em; color:#c0c8de;
          text-transform:uppercase; padding:6px 8px 4px;
          white-space:nowrap; overflow:hidden;
          max-width:${collapsed?"0":"200px"};
          opacity:${collapsed?"0":"1"};
          transition:max-width 0.3s, opacity 0.2s;
        }
        .sb-link {
          display:flex; align-items:center;
          /* icon is always centred when collapsed */
          justify-content:${collapsed ? "center" : "flex-start"};
          gap:9px;
          padding:${collapsed ? "10px 0" : "9px 10px"};
          border-radius:9px;
          font-size:13px; font-weight:500; color:#4b5675;
          text-decoration:none;
          transition:all 0.18s;
          position:relative; overflow:hidden;
          white-space:nowrap;
        }
        .sb-link:hover { background:#edf1fe; color:#3b6ff0; }
        .sb-link.active { background:#edf1fe; color:#3b6ff0; font-weight:600; }
        .sb-link.active::before {
          content:''; position:absolute; left:0; top:20%; bottom:20%;
          width:3px; border-radius:0 2px 2px 0; background:#3b6ff0;
        }
        .sb-ltext {
          overflow:hidden;
          max-width:${collapsed?"0":"160px"};
          opacity:${collapsed?"0":"1"};
          transition:max-width 0.3s cubic-bezier(0.4,0,0.2,1), opacity 0.2s;
        }

        /* ── Decoration area ── */
        .sb-deco {
          padding: 16px 14px;
          overflow: hidden;
          max-width: ${collapsed ? "0" : "240px"};
          opacity: ${collapsed ? "0" : "1"};
          transition: max-width 0.3s, opacity 0.2s;
        }
        .sb-deco-card {
          background: linear-gradient(135deg, #edf1fe 0%, #dbeafe 100%);
          border-radius: 12px;
          padding: 16px 14px;
          position: relative;
          overflow: hidden;
        }
        .sb-deco-card::before {
          content: '';
          position: absolute;
          top: -20px; right: -20px;
          width: 70px; height: 70px;
          background: radial-gradient(circle, rgba(59,111,240,0.15) 0%, transparent 70%);
          border-radius: 50%;
        }
        .sb-deco-card::after {
          content: '';
          position: absolute;
          bottom: -15px; left: -10px;
          width: 50px; height: 50px;
          background: radial-gradient(circle, rgba(107,147,247,0.12) 0%, transparent 70%);
          border-radius: 50%;
        }
        .sb-deco-icon {
          width: 32px; height: 32px;
          background: linear-gradient(135deg, #3b6ff0, #6b93f7);
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
          margin-bottom: 10px;
          box-shadow: 0 2px 8px rgba(59,111,240,0.25);
        }
        .sb-deco-title {
          font-size: 11.5px;
          font-weight: 700;
          color: #1e3a5f;
          margin-bottom: 4px;
        }
        .sb-deco-desc {
          font-size: 10px;
          color: #5b7db1;
          line-height: 1.4;
        }

        /* collapsed decoration */
        .sb-deco-mini {
          display: flex;
          justify-content: center;
          padding: 12px 0;
        }
        .sb-deco-mini-dot {
          width: 28px; height: 28px;
          background: linear-gradient(135deg, #edf1fe, #dbeafe);
          border-radius: 8px;
          display: flex; align-items: center; justify-content: center;
        }

        /* ── Footer ── */
        .sb-footer {
          padding:14px 16px;
          border-top:1px solid #e4eaf8;
          font-size:10.5px; color:#b0b8d0;
          white-space:nowrap; overflow:hidden;
          max-width:${collapsed?"0":"240px"};
          opacity:${collapsed?"0":"1"};
          transition:max-width 0.3s, opacity 0.2s;
          height:44px; display:flex; align-items:center;
        }
      `}</style>

      <aside className="sidebar">

        {/* Brand */}
        <div className="sb-brand">
          <div className="sb-logo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
              <path d="M12 2C12 2 4 10 4 15a8 8 0 0016 0C20 10 12 2 12 2z"/>
            </svg>
          </div>
          <div className="sb-text">
            <div className="sb-name">PDAM Panel</div>
            <div className="sb-sub">Sistem Monitoring</div>
          </div>
          <button className="sb-btn" onClick={() => setCollapsed(!collapsed)}>
            {collapsed ? <ChevronRight size={12}/> : <ChevronLeft size={12}/>}
          </button>
        </div>

        {/* Nav */}
        <nav className="sb-nav">
          {!collapsed && <div className="sb-glabel">Menu Utama</div>}
          {MENU.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to} to={to} end={end}
              className={({ isActive }) => `sb-link${isActive ? " active" : ""}`}
            >
              <Icon size={16} style={{ flexShrink: 0 }} />
              <span className="sb-ltext">{label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Decoration */}
        {collapsed ? (
          <div className="sb-deco-mini">
            <div className="sb-deco-mini-dot">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="#3b6ff0">
                <path d="M12 2C12 2 4 10 4 15a8 8 0 0016 0C20 10 12 2 12 2z"/>
              </svg>
            </div>
          </div>
        ) : (
          <div className="sb-deco">
            <div className="sb-deco-card">
              <div className="sb-deco-icon">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="white">
                  <path d="M12 2C12 2 4 10 4 15a8 8 0 0016 0C20 10 12 2 12 2z"/>
                </svg>
              </div>
              <div className="sb-deco-title">Layanan Air Bersih</div>
              <div className="sb-deco-desc">Monitoring & penagihan tunggakan pelanggan PDAM.</div>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="sb-footer">© {new Date().getFullYear()} PDAM Tirta Musi</div>

      </aside>
    </>
  );
}