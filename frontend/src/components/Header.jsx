import { useState, useEffect } from "react";
import { Show, SignInButton, SignUpButton, UserButton, useUser } from "@clerk/react";
import logo from "../assets/logo.png";

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const { user } = useUser();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 10);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <header
      className={`flex items-center justify-between px-8 py-3 sticky top-0 z-[100] animate-[geser-turun_0.5s_ease_both] font-utama rounded-2xl transition-all duration-300 ${
        scrolled
          ? "bg-white/60 backdrop-blur-xl border border-white/40 shadow-[0_4px_24px_rgba(37,99,235,0.08)]"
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

        <div className="w-px h-7 bg-slate-200/70" />

        <div>
        <div className="font-judul text-[14.5px] font-bold text-slate-900 tracking-tight">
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

        <Show when="signed-out">
          <div className="flex items-center gap-2">
            <SignInButton mode="redirect">
              <button
                type="button"
                className="px-3 py-1.5 rounded-xl text-[12px] font-semibold text-blue-600 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-colors"
              >
                Masuk
              </button>
            </SignInButton>
            <SignUpButton mode="redirect">
              <button
                type="button"
                className="px-3 py-1.5 rounded-xl text-[12px] font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors"
              >
                Daftar
              </button>
            </SignUpButton>
          </div>
        </Show>

        <Show when="signed-in">
          <div className="flex items-center gap-2.5 pl-1">
            <div className="hidden sm:block text-right leading-tight">
              <div className="text-[12px] font-semibold text-slate-800 max-w-[140px] truncate">
                {user?.fullName || user?.firstName || user?.username || user?.primaryEmailAddress?.emailAddress || "Admin"}
              </div>
              <div className="text-[10.5px] font-semibold text-blue-600">
                Admin
              </div>
            </div>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-9 h-9 rounded-xl shadow-sm ring-2 ring-blue-100",
                },
              }}
            />
          </div>
        </Show>
      </div>
    </header>
  );
}
