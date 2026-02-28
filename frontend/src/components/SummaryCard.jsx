import { useEffect, useRef, useState } from "react";

function AnimatedNumber({ target, isRupiah = false, duration = 1400 }) {
  const [current, setCurrent] = useState(0);
  const raf = useRef(null);

  useEffect(() => {
    const start = performance.now();
    const run = (now) => {
      const p = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 4);
      setCurrent(Math.round(eased * target));
      if (p < 1) raf.current = requestAnimationFrame(run);
    };
    raf.current = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf.current);
  }, [target, duration]);

  return isRupiah
    ? <span>Rp {current.toLocaleString("id-ID")}</span>
    : <span>{current.toLocaleString("id-ID")}</span>;
}

export default function SummaryCard({ title, rawValue, accent, softBg, icon: Icon, isRupiah = false, trend, delay = 0 }) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), delay * 1000 + 100);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Sora:wght@600;700;800&display=swap');
        .sc-wrap {
          background: #fff; border: 1px solid #e4eaf8; border-radius: 14px;
          padding: 16px 18px 14px; position: relative; overflow: hidden;
          box-shadow: 0 1px 3px rgba(15,23,42,0.05);
          opacity: 0; transform: translateY(14px);
          animation: sc-in 0.45s ease forwards;
          transition: transform 0.25s, box-shadow 0.25s;
          font-family: 'Plus Jakarta Sans', sans-serif;
          cursor: default; min-width: 0;
        }
        .sc-wrap:hover { transform: translateY(-2px) !important; box-shadow: 0 8px 28px rgba(59,111,240,0.11); }
        @keyframes sc-in { to { opacity:1; transform:translateY(0); } }
        .sc-stripe { position:absolute; top:0; left:0; right:0; height:3px; border-radius:14px 14px 0 0; }
        .sc-blob { position:absolute; top:-20px; right:-20px; width:70px; height:70px; border-radius:50%; opacity:.07; transition:opacity 0.3s,transform 0.3s; }
        .sc-wrap:hover .sc-blob { opacity:.13; transform:scale(1.2); }
        .sc-top { display:flex; align-items:center; justify-content:space-between; margin-bottom:12px; }
        .sc-icon { width:34px; height:34px; border-radius:9px; display:flex; align-items:center; justify-content:center; flex-shrink:0; }
        .sc-trend { display:inline-flex; align-items:center; font-size:10.5px; font-weight:600; padding:2px 7px; border-radius:5px; white-space:nowrap; }
        .sc-label { font-size:11px; font-weight:600; color:#8e98b5; text-transform:uppercase; letter-spacing:.06em; margin-bottom:5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
        .sc-value { font-family:'Sora',sans-serif; font-size:18px; font-weight:800; letter-spacing:-0.02em; line-height:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; min-width:0; }
      `}</style>

      <div className="sc-wrap" style={{ animationDelay: `${delay}s` }}>
        <div className="sc-stripe" style={{ background: `linear-gradient(90deg,${accent},${accent}70)` }} />
        <div className="sc-blob"   style={{ background: accent }} />
        <div className="sc-top">
          <div className="sc-icon" style={{ background: softBg }}>
            <Icon size={16} color={accent} />
          </div>
          {trend && (
            <div className="sc-trend" style={{ background: trend.bg, color: trend.color }}>
              {trend.label}
            </div>
          )}
        </div>
        <div className="sc-label">{title}</div>
        <div className="sc-value" style={{ color: accent }}>
          {ready && <AnimatedNumber target={rawValue} isRupiah={isRupiah} />}
        </div>
      </div>
    </>
  );
}