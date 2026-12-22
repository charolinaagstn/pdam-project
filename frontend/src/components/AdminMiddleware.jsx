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

  if (!isAuthLoaded || (isSignedIn && !isUserLoaded)) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#f6f7fb] px-4">
        <div className="pm-card flex flex-col items-center gap-3 px-10 py-8">
          <div className="w-11 h-11 rounded-2xl bg-[#eef2ff] border border-[#c7d2fe] flex items-center justify-center">
            <Loader2 size={20} className="text-[#4f46e5] animate-spin" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1.5 text-[14px] font-semibold text-[#111827]">
            <ShieldCheck size={16} className="text-[#4f46e5]" aria-hidden="true" />
            Memeriksa akses admin...
          </div>
          <p className="text-[12.5px] text-[#64748b]">Mohon tunggu sebentar</p>
        </div>
      </div>
    );
  }

  if (!isSignedIn) {
    return (
      <Navigate
        to="/sign-in"
        replace
        state={{ from: `${location.pathname}${location.search}` }}
      />
    );
  }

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
