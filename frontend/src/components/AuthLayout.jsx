import { createElement, useRef } from "react";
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
import { usePageMotion } from "../utils/motion";

const FEATURES = [
  {
    icon: Users,
    title: "Data Pelanggan",
    desc: "Unggah file Excel dan kelola daftar tunggakan pelanggan.",
  },
  {
    icon: Send,
    title: "Kirim Pengingat",
    desc: "Kirim pesan WhatsApp secara bertahap dan pantau progresnya.",
  },
  {
    icon: History,
    title: "Riwayat Pengiriman",
    desc: "Semua catatan berhasil dan gagal tersimpan lintas periode.",
  },
  {
    icon: ClipboardCheck,
    title: "Tindak Lanjut",
    desc: "Catat SP1–SP3, berita acara, dan verifikasi pembayaran.",
  },
];

export default function AuthLayout({ mode, children }) {
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuth();
  const { isLoaded: isUserLoaded, user } = useUser();
  const { signOut } = useClerk();
  const location = useLocation();
  const containerRef = useRef(null);

  usePageMotion(containerRef, { key: mode });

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
    <div
      ref={containerRef}
      className="min-h-screen bg-[#f6f7fb] flex items-center justify-center p-4 sm:p-8"
    >
      <div
        data-anim="panel"
        className="w-full max-w-[1000px] bg-white border border-[#e6e9f2] rounded-[24px] shadow-[var(--pm-shadow-card)] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        {/* Left: Serene Porcelain/Indigo Brand Panel */}
        <section
          aria-label="Tentang aplikasi"
          className="lg:col-span-5 relative overflow-hidden bg-[#f2f4fb] border-b border-[#e6e9f2] lg:border-b-0 lg:border-r p-6 sm:p-9 flex flex-col justify-between"
        >
          {/* Delicate soft ambient tint circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[#e0e7ff]/70 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-56 w-56 rounded-full bg-[#dbeafe]/60 blur-3xl"
          />

          <div className="relative">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-white border border-[#e6e9f2] p-1.5 flex items-center justify-center shrink-0 shadow-[var(--pm-shadow-xs)]">
                <img
                  src={logo}
                  alt="Logo PDAM Tirta Musi"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold tracking-tight text-[#111827] leading-tight">
                  PDAM Tirta Musi
                </div>
                <div className="text-[12.5px] text-[#64748b] mt-0.5">
                  Unit Pelayanan KM IV
                </div>
              </div>
            </div>

            <div className="mt-6 lg:mt-10">
              <h1 className="text-[22px] sm:text-[26px] font-semibold tracking-[-0.03em] leading-snug text-[#111827]">
                Pengingat Tunggakan &amp; Tindak Lanjut
              </h1>
              <p className="mt-2.5 text-[13.5px] text-[#475569] leading-relaxed">
                Aplikasi admin untuk mengelola data pelanggan, pengiriman pengingat WhatsApp, dan pencatatan tindak lanjut.
              </p>
            </div>

            <ul className="hidden lg:block mt-8 space-y-3">
              {FEATURES.map(({ icon, title, desc }) => (
                <li
                  key={title}
                  className="flex items-start gap-3.5 rounded-2xl border border-[#e6e9f2]/90 bg-white/75 p-3.5 backdrop-blur-xs"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eef2ff] text-[#4f46e5]">
                    {createElement(icon, { size: 16, strokeWidth: 1.85, "aria-hidden": true })}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[#111827]">{title}</div>
                    <div className="text-[12px] text-[#64748b] leading-snug mt-0.5">{desc}</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="relative hidden lg:flex mt-8 pt-4 border-t border-[#e0e4f0] items-center justify-between gap-2 text-[12px] text-[#64748b]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#334155]">
              <ShieldCheck size={14} className="text-[#4f46e5]" aria-hidden="true" />
              Khusus Admin
            </span>
            <span>© {new Date().getFullYear()} PDAM Tirta Musi</span>
          </div>
        </section>

        {/* Right: Clerk Auth Panel */}
        <section className="lg:col-span-7 p-6 sm:p-10 lg:p-12 flex flex-col justify-center bg-white min-w-0">
          <div className="w-full max-w-[390px] mx-auto mb-7">
            <nav aria-label="Pilihan autentikasi" className="pm-tabs w-full flex">
              <Link
                to="/sign-in"
                aria-current={mode === "sign-in" ? "page" : undefined}
                data-active={String(mode === "sign-in")}
                className="pm-tab flex-1 justify-center"
              >
                Masuk
              </Link>
              <Link
                to="/sign-up"
                aria-current={mode === "sign-up" ? "page" : undefined}
                data-active={String(mode === "sign-up")}
                className="pm-tab flex-1 justify-center"
              >
                Daftar
              </Link>
            </nav>
          </div>

          {isLoading ? (
            <div className="py-14 flex flex-col items-center justify-center gap-3">
              <Loader2 size={22} className="text-[#4f46e5] animate-spin" aria-hidden="true" />
              <p className="text-[13px] text-[#64748b]">Memuat formulir...</p>
            </div>
          ) : isNonAdminSignedIn ? (
            <div
              role="alert"
              className="w-full max-w-[390px] mx-auto rounded-2xl border border-[#fecdd3] bg-[#fff1f2] p-6 text-center"
            >
              <div className="w-11 h-11 mx-auto mb-3 rounded-xl bg-white border border-[#fecdd3] flex items-center justify-center">
                <ShieldAlert size={20} className="text-[#be123c]" aria-hidden="true" />
              </div>
              <h2 className="text-[16px] font-semibold text-[#111827] mb-1.5">
                Akses Ditolak
              </h2>
              <p className="text-[13px] text-[#475569] leading-relaxed mb-5">
                Akun{" "}
                <strong className="text-[#111827]">
                  {user?.primaryEmailAddress?.emailAddress || user?.fullName || "Pengguna"}
                </strong>{" "}
                berperan{" "}
                <code className="font-mono text-[12px] bg-white border border-[#fecdd3] text-[#be123c] px-1.5 py-0.5 rounded-md">
                  {role ? String(role) : "non-admin"}
                </code>
                . Halaman ini hanya untuk akun{" "}
                <code className="font-mono text-[12px] bg-white border border-[#e6e9f2] text-[#111827] px-1.5 py-0.5 rounded-md">
                  admin
                </code>
                .
              </p>
              <button
                type="button"
                onClick={() => signOut()}
                className="w-full pm-btn pm-btn-danger min-h-[42px]"
              >
                <LogOut size={15} aria-hidden="true" />
                Keluar &amp; Ganti Akun
              </button>
            </div>
          ) : (
            <div className="w-full max-w-[390px] mx-auto">
              {location.state?.unauthorized && (
                <MessageBar tone="warning" role="alert" className="mb-4 text-[12.5px]">
                  Halaman ini khusus Admin. Silakan masuk dengan akun admin.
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
