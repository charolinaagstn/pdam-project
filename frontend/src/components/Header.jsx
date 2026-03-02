import { useState, useEffect } from "react";
import logo from "../assets/logo.png";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`flex items-center justify-between px-8 py-3 sticky top-0 z-[100] animate-[slideDown_0.5s_ease_both] font-[Plus_Jakarta_Sans,sans-serif] rounded-2xl transition-all duration-300 ${
        scrolled
          ? "bg-white/60 backdrop-blur-xl border border-white/40 shadow-[0_4px_24px_rgba(59,111,240,0.08)]"
          : "bg-white border border-slate-200 shadow-sm"
      }`}
    >
      {/* Left */}
      <div className="flex items-center gap-4">
        <img
          src={logo}
          alt="Logo"
          className="w-12 h-12 object-contain"
          onError={(e) => {
            e.currentTarget.style.display = "none";
            e.currentTarget.nextSibling.style.display = "flex";
          }}
        />
        <div
          className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-400 rounded-xl items-center justify-center shadow-md text-lg hidden"
        >
          💧
        </div>

        <div className="w-px h-7 bg-slate-200/70" />

        <div>
          <div className="font-[Sora,sans-serif] text-[14.5px] font-bold text-slate-900 tracking-tight">
            Dashboard Monitoring Penagihan
          </div>
          <div className="text-[11.5px] text-slate-400 mt-0.5">
            Sistem Informasi Tunggakan Pelanggan
          </div>
        </div>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2.5">
        <div className={`flex items-center gap-2 rounded-xl px-4 py-2 text-[12.5px] transition-all duration-300 ${
          scrolled
            ? "bg-white/50 border border-white/50 text-slate-600 backdrop-blur-sm"
            : "bg-slate-50 border border-slate-200 text-slate-600"
        }`}>
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 shadow-[0_0_0_2px_#dcfce7] animate-pulse" />
          {new Date().toLocaleDateString("id-ID", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}
        </div>

        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#3b6ff0] to-[#6b93f7] flex items-center justify-center text-[12px] font-bold text-white cursor-pointer select-none shadow-md hover:shadow-lg transition-shadow duration-200">
          AD
        </div>
      </div>
    </header>
  );
}
