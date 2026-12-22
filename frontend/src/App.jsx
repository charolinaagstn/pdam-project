import { Suspense, lazy, useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import PageHeader from "./components/PageHeader";
import AdminMiddleware from "./components/AdminMiddleware";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Pelanggan = lazy(() => import("./pages/Pelanggan"));
const Kirim = lazy(() => import("./pages/Kirim"));
const Riwayat = lazy(() => import("./pages/Riwayat"));
const TindakLanjut = lazy(() => import("./pages/TindakLanjut"));
const DetailTindakLanjut = lazy(() => import("./pages/DetailTindakLanjut"));
const KoneksiWhatsApp = lazy(() => import("./pages/KoneksiWhatsApp"));

function RouteFallback() {
  return (
    <div className="page-content flex min-h-[280px] items-center justify-center">
      <div className="inline-flex items-center gap-2.5 rounded-full border border-[#e6e9f2] bg-white px-5 py-2.5 text-[13px] font-medium text-[#64748b] shadow-[var(--pm-shadow-card)]">
        <Loader2 size={15} className="animate-spin text-[#4f46e5]" aria-hidden="true" />
        Memuat halaman...
      </div>
    </div>
  );
}

function ProtectedLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const menuButtonRef = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => {
    if (!mobileNavigationOpen) return undefined;

    const drawer = document.querySelector("[data-mobile-drawer]");
    const menuButton = menuButtonRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawer?.querySelector("button, a")?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setMobileNavigationOpen(false);
        return;
      }
      if (event.key !== "Tab" || !drawer) return;

      const focusable = drawer.querySelectorAll(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const handlePopState = () => setMobileNavigationOpen(false);

    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("popstate", handlePopState);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("popstate", handlePopState);
      menuButton?.focus();
    };
  }, [mobileNavigationOpen]);

  return (
    <div className="app-shell">
      <a href="#main-content" className="pm-skip-link">
        Loncat ke konten utama
      </a>

      <Sidebar
        collapsed={collapsed}
        mobileOpen={mobileNavigationOpen}
        onMobileClose={() => setMobileNavigationOpen(false)}
      />

      <div className={`app-content${collapsed ? " is-collapsed" : ""}`}>
        <Header
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((value) => !value)}
          onOpenNavigation={() => setMobileNavigationOpen(true)}
          navigationOpen={mobileNavigationOpen}
          menuButtonRef={menuButtonRef}
        />
        <main id="main-content" key={pathname} className="min-w-0">
          <PageHeader />
          <Suspense fallback={<RouteFallback />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  );
}

function App() {
  return (
    <Routes>
      {/* Halaman publik autentikasi */}
      <Route path="/sign-in/*" element={<SignInPage />} />
      <Route path="/sign-up/*" element={<SignUpPage />} />

      {/* Middleware proteksi seluruh route aplikasi (wajib login & role admin) */}
      <Route element={<AdminMiddleware />}>
        <Route element={<ProtectedLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pelanggan" element={<Pelanggan />} />
          <Route path="/kirim" element={<Kirim />} />
          <Route path="/koneksi-whatsapp" element={<KoneksiWhatsApp />} />
          <Route path="/riwayat" element={<Riwayat />} />
          <Route path="/tindak-lanjut" element={<TindakLanjut />} />
          <Route path="/tindak-lanjut/:id" element={<DetailTindakLanjut />} />
        </Route>
      </Route>

      {/* Fallback route tetap melewati proteksi AdminMiddleware */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
