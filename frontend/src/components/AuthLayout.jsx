import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth, useClerk, useUser } from "@clerk/react";
import {
  ShieldAlert,
  LogOut,
  Droplets,
  Send,
  History,
  Users,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import logo from "../assets/logo.png";

export default function AuthLayout({ mode, children }) {
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuth();
  const { isLoaded: isUserLoaded, user } = useUser();
  const { signOut } = useClerk();
  const location = useLocation();

  const isLoading = !isAuthLoaded || (isSignedIn && !isUserLoaded);
  const role = user?.publicMetadata?.role;
  const isAdmin = isSignedIn && role === "admin";
  const isNonAdminSignedIn = isSignedIn && isUserLoaded && role !== "admin";

  const rawFrom = location.state?.from;
  const redirectTarget =
    rawFrom && !rawFrom.startsWith("/sign-in") && !rawFrom.startsWith("/sign-up")
      ? rawFrom
      : "/";

  if (!isLoading && isAdmin) {
    return <Navigate to={redirectTarget} replace />;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/50 to-slate-100 font-utama flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Latar dekoratif */}
      <div className="pointer-events-none absolute -top-28 -left-28 w-80 h-80 rounded-full bg-blue-200/35 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 -right-28 w-96 h-96 rounded-full bg-sky-200/35 blur-3xl" />

      <div className="w-full max-w-5xl bg-white border border-slate-200/90 rounded-3xl shadow-[0_20px_60px_rgba(15,23,42,0.08)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative z-10 animate-[masuk-pudar_0.4s_ease_forwards]">
        {/* Panel Kiri: Branding PDAM Tirta Musi */}
        <div className="lg:col-span-5 bg-gradient-to-br from-blue-600 via-blue-600 to-sky-500 text-white p-7 sm:p-9 flex flex-col justify-between relative overflow-hidden">
          <div className="pointer-events-none absolute -right-12 -top-12 w-44 h-44 rounded-full bg-white/10" />
          <div className="pointer-events-none absolute -left-10 -bottom-14 w-52 h-52 rounded-full bg-white/10" />

          <div className="relative z-10">
            <div className="flex items-center gap-3.5 mb-7">
              <div className="w-12 h-12 rounded-2xl bg-white p-1.5 shadow-md flex items-center justify-center flex-shrink-0">
                <img
                  src={logo}
                  alt="Logo PDAM Tirta Musi"
                  className="w-full h-full object-contain"
                />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10.5px] font-semibold tracking-wide uppercase mb-1">
                  <Droplets size={11} />
                  Unit Pelayanan KM IV
                </div>
                <div className="font-judul text-[15px] font-bold leading-tight">
                  Perumda Tirta Musi
                </div>
              </div>
            </div>

            <h1 className="font-judul text-[22px] sm:text-[24px] font-bold leading-snug tracking-tight mb-3">
              Sistem Monitoring &amp; Penagihan Tunggakan
            </h1>
            <p className="text-[13px] text-blue-100 leading-relaxed mb-7">
              Portal administrator untuk mengelola data pelanggan tunggakan rekening air, pengiriman notifikasi WhatsApp, dan pemantauan riwayat pengiriman.
            </p>

            <div className="space-y-3">
              {[
                {
                  icon: Users,
                  title: "Data Pelanggan Aktif",
                  desc: "Impor dan pantau daftar tunggakan pelanggan dari Excel",
                },
                {
                  icon: Send,
                  title: "Notifikasi WhatsApp Gateway",
                  desc: "Pengiriman himbauan tagihan terjadwal secara bertahap",
                },
                {
                  icon: History,
                  title: "Riwayat Pengiriman Permanen",
                  desc: "Log status berhasil dan gagal tersimpan lintas periode",
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="flex items-start gap-3 p-3 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs"
                  >
                    <div className="w-8 h-8 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Icon size={15} className="text-white" />
                    </div>
                    <div>
                      <div className="text-[12.5px] font-semibold text-white">
                        {item.title}
                      </div>
                      <div className="text-[11px] text-blue-100/90 leading-snug mt-0.5">
                        {item.desc}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="relative z-10 mt-8 pt-5 border-t border-white/15 flex items-center justify-between text-[11px] text-blue-100">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck size={14} />
              Akses Terproteksi (Admin)
            </span>
            <span>© {new Date().getFullYear()} PDAM</span>
          </div>
        </div>

        {/* Panel Kanan: Form Autentikasi Clerk */}
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center bg-white">
          {/* Switcher Tab Masuk / Daftar */}
          <div className="w-full max-w-[400px] mx-auto mb-6">
            <div className="grid grid-cols-2 p-1 bg-slate-100 border border-slate-200/80 rounded-2xl">
              <Link
                to="/sign-in"
                className={`text-center py-2 rounded-xl text-[13px] font-semibold transition-all ${
                  mode === "sign-in"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Masuk Admin
              </Link>
              <Link
                to="/sign-up"
                className={`text-center py-2 rounded-xl text-[13px] font-semibold transition-all ${
                  mode === "sign-up"
                    ? "bg-white text-blue-600 shadow-xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                Daftar Akun
              </Link>
            </div>
          </div>

          {isLoading ? (
            <div className="py-16 flex flex-col items-center justify-center gap-3">
              <Loader2 size={24} className="text-blue-600 animate-spin" />
              <p className="text-sm text-slate-400">Memuat komponen autentikasi...</p>
            </div>
          ) : isNonAdminSignedIn ? (
            <div className="w-full max-w-[400px] mx-auto bg-red-50/70 border border-red-200 rounded-2xl p-6 text-center">
              <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-red-100 flex items-center justify-center">
                <ShieldAlert size={22} className="text-red-600" />
              </div>
              <h2 className="font-judul text-[17px] font-bold text-slate-900 mb-1.5">
                Akses Ditolak (Bukan Admin)
              </h2>
              <p className="text-[13px] text-slate-600 leading-relaxed mb-4">
                Anda saat ini masuk sebagai{" "}
                <span className="font-semibold text-slate-900">
                  {user?.primaryEmailAddress?.emailAddress || user?.fullName || "Pengguna"}
                </span>{" "}
                dengan role{" "}
                <span className="font-mono text-[12px] bg-red-100 text-red-700 px-1.5 py-0.5 rounded">
                  {role ? String(role) : "non-admin"}
                </span>
                . Sistem monitoring ini hanya dapat diakses oleh pengguna dengan role{" "}
                <span className="font-mono text-[12px] bg-slate-100 text-slate-800 px-1.5 py-0.5 rounded">
                  admin
                </span>
                .
              </p>
              <button
                type="button"
                onClick={() => signOut()}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl text-[13px] font-semibold text-white bg-gradient-to-r from-red-600 to-red-500 hover:from-red-700 hover:to-red-600 shadow-md hover:shadow-lg transition-all active:scale-[0.99]"
              >
                <LogOut size={15} />
                Keluar &amp; Masuk dengan Akun Admin
              </button>
            </div>
          ) : (
            <div className="w-full max-w-[400px] mx-auto">
              {location.state?.unauthorized && (
                <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[12.5px] text-amber-800 flex items-start gap-2">
                  <ShieldAlert size={16} className="text-amber-600 flex-shrink-0 mt-0.5" />
                  <span>
                    Akses halaman dibatasi khusus Admin. Silakan masuk menggunakan akun admin.
                  </span>
                </div>
              )}
              {children}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
