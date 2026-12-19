import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth, useUser } from "@clerk/react";
import { Loader2, ShieldCheck } from "lucide-react";

export default function AdminMiddleware() {
  const { isLoaded: isAuthLoaded, isSignedIn } = useAuth();
  const { isLoaded: isUserLoaded, user } = useUser();
  const location = useLocation();

  // Tunggu Clerk selesai memuat sesi dan data user sebelum menentukan akses
  if (!isAuthLoaded || (isSignedIn && !isUserLoaded)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-slate-50 font-utama px-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center shadow-sm">
          <Loader2 size={22} className="text-blue-600 animate-spin" />
        </div>
        <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
          <ShieldCheck size={16} className="text-blue-600" />
          Memverifikasi sesi admin...
        </div>
        <p className="text-xs text-slate-400">
          Mohon tunggu sebentar
        </p>
      </div>
    );
  }

  // Belum login -> arahkan ke halaman login
  if (!isSignedIn) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

  // Sudah login tetapi role di publicMetadata bukan "admin" -> arahkan ke halaman login
  const role = user?.publicMetadata?.role;
  if (role !== "admin") {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{
          unauthorized: true,
          from: `${location.pathname}${location.search}`,
        }}
      />
    );
  }

  return <Outlet />;
}
