import { createElement } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth, useClerk, useUser } from "@clerk/react";
import {
  ShieldAlert,
  LogOut,
  Send,
  History,
  Users,
  Loader2,
  ShieldCheck,
  ClipboardCheck,
} from "lucide-react";
import logo from "../assets/logo.png";
import MessageBar from "./ui/MessageBar";

const CAPABILITIES = [
  {
    icon: Users,
    title: "Data Pelanggan Aktif",
    desc: "Impor file Excel dan pantau daftar tunggakan pelanggan unit.",
  },
  {
    icon: Send,
    title: "Pengiriman Himbauan WA",
    desc: "Pengiriman terjadwal per batch dengan pemantauan status langsung.",
  },
  {
    icon: History,
    title: "Riwayat Pengiriman Permanen",
    desc: "Log percobaan berhasil dan gagal tetap tersimpan lintas periode.",
  },
  {
    icon: ClipboardCheck,
    title: "Tindak Lanjut & Dokumentasi",
    desc: "Catatan SP1–SP3, Berita Acara, dan verifikasi pembayaran manual.",
  },
];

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
    <div className="min-h-screen bg-[#f0f2f5] flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-[980px] bg-white border border-[#c7cdd6] rounded-[10px] shadow-[var(--f2-shadow-16)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 animate-[f2-fade-in_240ms_ease]">
        {/* Panel Kiri: Identitas Institusional Perumda Tirta Musi */}
        <section
          aria-label="Informasi portal"
          className="lg:col-span-5 bg-[#0a3563] text-white p-6 sm:p-8 flex flex-col justify-between border-t-[4px] border-t-[#d4b12a] lg:border-t-0 lg:border-l-[4px] lg:border-l-[#d4b12a]"
        >
          <div>
            <div className="flex items-center gap-3.5 pb-6 border-b border-white/15">
              <div className="w-12 h-12 rounded-[6px] bg-white p-1.5 flex items-center justify-center shrink-0 shadow-[var(--f2-shadow-4)]">
                <img
                  src={logo}
                  alt="Logo Perumda Tirta Musi"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#e7d07a]">
                  Unit Pelayanan KM IV
                </div>
                <div className="text-[16px] font-bold leading-tight text-white">
                  Perumda Tirta Musi
                </div>
              </div>
            </div>

            <div className="pt-6">
              <h1 className="text-[21px] sm:text-[23px] font-bold leading-snug tracking-[-0.02em] text-white">
                Sistem Monitoring &amp; Penagihan Tunggakan
              </h1>
              <p className="mt-2.5 text-[13px] text-[#d6e4f2] leading-relaxed">
                Portal internal administrator untuk pengelolaan daftar tunggakan air, himbauan WhatsApp, dan administrasi tindak lanjut pelanggan.
              </p>
            </div>

            <ul className="hidden lg:block mt-6 divide-y divide-white/12 border-y border-white/12">
              {CAPABILITIES.map(({ icon, title, desc }) => (
                <li key={title} className="flex items-start gap-3 py-3">
                  {createElement(icon, { size: 16, className: "text-[#e7d07a] shrink-0 mt-0.5", "aria-hidden": true })}
                  <div>
                    <div className="text-[12.5px] font-semibold text-white">{title}</div>
                    <div className="text-[11.5px] text-[#c7d9ec] leading-snug mt-0.5">{desc}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="hidden lg:flex mt-6 pt-4 flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#c7d9ec]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <ShieldCheck size={14} className="text-[#e7d07a]" aria-hidden="true" />
              Akses Terproteksi (Admin)
            </span>
            <span>© {new Date().getFullYear()} PDAM Tirta Musi</span>
          </div>
        </section>

        {/* Panel Kanan: Form Autentikasi Clerk dengan Fluent 2 Pivot Tabs */}
        <section className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-center bg-white min-w-0">
          <div className="w-full max-w-[400px] mx-auto mb-6">
            <nav aria-label="Pilihan autentikasi" className="f2-pivot-bar">
              <Link
                to="/sign-in"
                aria-current={mode === "sign-in" ? "page" : undefined}
                data-active={String(mode === "sign-in")}
                className="f2-pivot-tab flex-1 justify-center"
              >
                Masuk Admin
              </Link>
              <Link
                to="/sign-up"
                aria-current={mode === "sign-up" ? "page" : undefined}
                data-active={String(mode === "sign-up")}
                className="f2-pivot-tab flex-1 justify-center"
              >
                Daftar Akun
              </Link>
            </nav>
          </div>

          {isLoading ? (
            <div className="py-14 flex flex-col items-center justify-center gap-3">
              <Loader2 size={22} className="text-[#0f5499] animate-spin" aria-hidden="true" />
              <p className="text-[13px] text-[#525c6a]">Memuat komponen autentikasi...</p>
            </div>
          ) : isNonAdminSignedIn ? (
            <div
              role="alert"
              className="w-full max-w-[400px] mx-auto bg-[#fdf1f1] border border-[#f2b6b8] border-l-[4px] border-l-[#c50f1f] rounded-[8px] p-5 text-center"
            >
              <div className="w-11 h-11 mx-auto mb-3 rounded-[6px] bg-white border border-[#f2b6b8] flex items-center justify-center">
                <ShieldAlert size={20} className="text-[#a4161a]" aria-hidden="true" />
              </div>
              <h2 className="text-[16px] font-bold text-[#1b2028] mb-1.5">
                Akses Ditolak (Bukan Admin)
              </h2>
              <p className="text-[13px] text-[#374151] leading-relaxed mb-4">
                Anda saat ini masuk sebagai{" "}
                <strong className="text-[#1b2028]">
                  {user?.primaryEmailAddress?.emailAddress || user?.fullName || "Pengguna"}
                </strong>{" "}
                dengan role{" "}
                <code className="font-mono text-[12px] bg-white border border-[#f2b6b8] text-[#a4161a] px-1.5 py-0.5 rounded-[3px]">
                  {role ? String(role) : "non-admin"}
                </code>
                . Sistem ini hanya dapat diakses oleh role{" "}
                <code className="font-mono text-[12px] bg-white border border-[#dde1e7] text-[#1b2028] px-1.5 py-0.5 rounded-[3px]">
                  admin
                </code>
                .
              </p>
              <button
                type="button"
                onClick={() => signOut()}
                className="w-full f2-btn f2-btn-danger min-h-[40px]"
              >
                <LogOut size={15} aria-hidden="true" />
                Keluar &amp; Masuk dengan Akun Admin
              </button>
            </div>
          ) : (
            <div className="w-full max-w-[400px] mx-auto">
              {location.state?.unauthorized && (
                <MessageBar tone="warning" role="alert" className="mb-4 text-[12.5px]">
                  Akses halaman dibatasi khusus Admin. Silakan masuk menggunakan akun admin.
                </MessageBar>
              )}
              {children}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
