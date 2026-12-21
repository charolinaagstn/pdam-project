import { useEffect, useRef, useState } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import Header from "./components/Header";
import PageHeader from "./components/PageHeader";
import AdminMiddleware from "./components/AdminMiddleware";

import Dashboard from "./pages/Dashboard";
import Pelanggan from "./pages/Pelanggan";
import Kirim from "./pages/Kirim";
import Riwayat from "./pages/Riwayat";
import TindakLanjut from "./pages/TindakLanjut";
import DetailTindakLanjut from "./pages/DetailTindakLanjut";
import KoneksiWhatsApp from "./pages/KoneksiWhatsApp";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";

function ProtectedLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavigationOpen, setMobileNavigationOpen] = useState(false);
  const menuButtonRef = useRef(null);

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
    <div className="app-shell min-h-screen bg-slate-50">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileNavigationOpen}
        onMobileClose={() => setMobileNavigationOpen(false)}
      />

      <div className={`app-content${collapsed ? " is-collapsed" : ""}`}>
        <Header
          onOpenNavigation={() => setMobileNavigationOpen(true)}
          navigationOpen={mobileNavigationOpen}
          menuButtonRef={menuButtonRef}
        />
        <main className="min-w-0">
          <PageHeader />
          <Outlet />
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
