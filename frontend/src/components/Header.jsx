import logo from "../assets/logo.png";

export default function Header() {
  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap');
        .header {
          display: flex; align-items: center; justify-content: space-between;
          padding: 14px 32px;
          background: #fff;
          border-bottom: 1px solid #e4eaf8;
          position: sticky; top: 0; z-index: 100;
          box-shadow: 0 1px 3px rgba(15,23,42,0.06);
          font-family: 'Plus Jakarta Sans', sans-serif;
          animation: hd-in 0.5s ease both;
        }
        @keyframes hd-in { from{opacity:0;transform:translateY(-8px)} to{opacity:1;transform:translateY(0)} }
        .hd-left { display:flex; align-items:center; gap:14px; }
        .hd-logo { height:36px; object-fit:contain; }
        .hd-logo-fallback {
          width:38px; height:38px;
          background:linear-gradient(135deg,#3b6ff0,#6b93f7);
          border-radius:11px; display:flex; align-items:center; justify-content:center;
          box-shadow:0 4px 12px rgba(59,111,240,0.25); font-size:18px;
        }
        .hd-divider { width:1px; height:28px; background:#e4eaf8; }
        .hd-title { font-family:'Sora',sans-serif; font-size:15px; font-weight:700; color:#0f172a; }
        .hd-sub   { font-size:12px; color:#8e98b5; margin-top:2px; }
        .hd-right { display:flex; align-items:center; gap:10px; }
        .hd-date  { display:flex; align-items:center; gap:7px; background:#f8faff; border:1px solid #e4eaf8; border-radius:10px; padding:7px 14px; font-size:12.5px; color:#4b5675; }
        .hd-dot   { width:6px; height:6px; border-radius:50%; background:#16a34a; box-shadow:0 0 0 2px #dcfce7; animation:dp 2s infinite; }
        @keyframes dp { 0%,100%{box-shadow:0 0 0 2px #dcfce7} 50%{box-shadow:0 0 0 4px #bbf7d0} }
        .hd-avatar { width:34px; height:34px; border-radius:10px; background:linear-gradient(135deg,#3b6ff0,#8b5cf6); display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:700; color:white; cursor:pointer; }
      `}</style>

      <header className="header">
        <div className="hd-left">
          <img
            src={logo}
            alt="Logo"
            className="hd-logo"
            onError={(e) => {
              e.target.style.display = "none";
              e.target.nextSibling.style.display = "flex";
            }}
          />
          <div className="hd-logo-fallback" style={{ display: "none" }}>💧</div>
          <div className="hd-divider" />
          <div>
            <div className="hd-title">Dashboard Monitoring Penagihan</div>
            <div className="hd-sub">Sistem Informasi Tunggakan Pelanggan</div>
          </div>
        </div>

        <div className="hd-right">
          <div className="hd-date">
            <span className="hd-dot" />
            {new Date().toLocaleDateString("id-ID", {
              weekday: "long", day: "numeric", month: "long", year: "numeric",
            })}
          </div>
          <div className="hd-avatar">AD</div>
        </div>
      </header>
    </>
  );
}