import { Routes, Route } from "react-router-dom";
import Sidebar from "./components/Sidebar";

import Dashboard from "./pages/Dashboard";
import Pelanggan from "./pages/Pelanggan";
import Kirim from "./pages/Kirim";
import Riwayat from "./pages/Riwayat";
import { useState } from "react";

function App() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex bg-gray-100 p-2 min-h-screen">
      <Sidebar collapsed={collapsed} setCollapsed={setCollapsed} />

      <div
        className={`flex-1 transition-all duration-300  min-w-0`}
        style={{ marginLeft: collapsed ? "64px" : "240px" }}
      >
       
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/pelanggan" element={<Pelanggan />} />
          <Route path="/kirim" element={<Kirim />} />
          <Route path="/riwayat" element={<Riwayat />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
