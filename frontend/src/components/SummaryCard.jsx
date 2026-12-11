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

export default function SummaryCard({ title, rawValue, accent, softBg, icon, isRupiah = false, trend, delay = 0 }) {
  const Icon = icon;
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setReady(true), delay * 1000 + 100);
    return () => clearTimeout(t);
  }, [delay]);

  return (
    <div className="kartu-ringkasan" style={{ animationDelay: `${delay}s` }}>
      <div className="ringkasan-garis" style={{ background: `linear-gradient(90deg,${accent},${accent}70)` }} />
      <div className="ringkasan-bulat" style={{ background: accent }} />
      <div className="ringkasan-atas">
        <div className="ringkasan-ikon" style={{ background: softBg }}>
          <Icon size={16} color={accent} />
        </div>
        {trend && (
          <div className="ringkasan-tren" style={{ background: trend.bg, color: trend.color }}>
            {trend.label}
          </div>
        )}
      </div>
      <div className="ringkasan-label">{title}</div>
      <div className="ringkasan-nilai" style={{ color: accent }}>
        {ready && <AnimatedNumber target={rawValue} isRupiah={isRupiah} />}
      </div>
    </div>
  );
}
