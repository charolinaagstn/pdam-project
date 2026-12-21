import { useEffect } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth, useUser } from "@clerk/react";
import { Loader2, ShieldCheck } from "lucide-react";
import { setAuthContextProvider } from "../services/api";

export default function AdminMiddleware() {
  const { isLoaded: isAuthLoaded, isSignedIn, getToken } = useAuth();
  const { isLoaded: isUserLoaded, user } = useUser();
  const location = useLocation();

  const role = user?.publicMetadata?.role;
  const isAdminAuthorized = Boolean(isAuthLoaded && isSignedIn && isUserLoaded && role === "admin");

  useEffect(() => {
    if (isAdminAuthorized) {
      const identity =
        user?.primaryEmailAddress?.emailAddress ||
        user?.fullName ||
        user?.username ||
        user?.id ||
        "Admin";
      setAuthContextProvider({
        getToken,
        adminIdentity: identity,
      });
    } else {
      setAuthContextProvider(null);
    }
    return () => setAuthContextProvider(null);
  }, [isAdminAuthorized, getToken, user]);

  // Tunggu Clerk selesai memuat sesi dan data user sebelum menentukan akses
  if (!isAuthLoaded || (isSignedIn && !isUserLoaded)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-[#f0f2f5] px-4">
        <div className="f2-panel flex flex-col items-center gap-3 px-8 py-6">
          <div className="w-10 h-10 rounded-[6px] bg-[#ebf3fa] border border-[#b8d2ec] flex items-center justify-center">
            <Loader2 size={20} className="text-[#0f5499] animate-spin" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1.5 text-[13.5px] font-semibold text-[#1b2028]">
            <ShieldCheck size={16} className="text-[#0f5499]" aria-hidden="true" />
            Memverifikasi sesi admin...
          </div>
          <p className="text-[12px] text-[#525c6a]">Mohon tunggu sebentar</p>
        </div>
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

  // Pastikan provider terdaftar langsung sebelum child merender fetch awal
  const identity =
    user?.primaryEmailAddress?.emailAddress ||
    user?.fullName ||
    user?.username ||
    user?.id ||
    "Admin";
  setAuthContextProvider({
    getToken,
    adminIdentity: identity,
  });

  return <Outlet />;
}
