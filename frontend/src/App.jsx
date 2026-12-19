import { useState } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import Sidebar from "./components/Sidebar";
import AdminMiddleware from "./components/AdminMiddleware";

import Dashboard from "./pages/Dashboard";
import Pelanggan from "./pages/Pelanggan";
import Kirim from "./pages/Kirim";
import Riwayat from "./pages/Riwayat";
import TindakLanjut from "./pages/TindakLanjut";
import DetailTindakLanjut from "./pages/DetailTindakLanjut";
import SignInPage from "./pages/SignInPage";
import SignUpPage from "./pages/SignUpPage";

function ProtectedLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex bg-gray-100 p-2 min-h-screen">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div
        className="flex-1 transition-all duration-300 min-w-0"
        style={{ marginLeft: collapsed ? "64px" : "240px" }}
      >
        <Outlet />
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
