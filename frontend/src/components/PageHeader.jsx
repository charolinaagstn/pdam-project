import { useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { usePageMotion } from "../utils/motion";

const PAGE_HEADERS = [
  {
    match: (path) => path === "/",
    title: "Dashboard",
    description: "Ringkasan pelanggan aktif, tunggakan, dan progres pengingat WhatsApp.",
  },
  {
    match: (path) => path === "/pelanggan",
    title: "Data Pelanggan",
    description: "Unggah file Excel dan kelola daftar pelanggan yang sedang ditagih.",
  },
  {
    match: (path) => path === "/kirim",
    title: "Kirim Pengingat",
    description: "Kirim pesan pengingat tunggakan melalui WhatsApp secara bertahap.",
  },
  {
    match: (path) => path === "/koneksi-whatsapp",
    title: "Koneksi WhatsApp",
    description: "Periksa status perangkat dan tautkan WhatsApp melalui kode QR.",
  },
  {
    match: (path) => path === "/riwayat",
    title: "Riwayat Pengiriman",
    description: "Telusuri catatan setiap percobaan pengiriman pesan WhatsApp.",
  },
  {
    match: (path) => path === "/tindak-lanjut",
    title: "Tindak Lanjut",
    description: "Kelola surat peringatan, pemutusan sementara, dan verifikasi pembayaran.",
  },
  {
    match: (path) => /^\/tindak-lanjut\/[^/]+$/.test(path),
    title: "Detail Tindak Lanjut",
    description: "Catat dokumen, perbarui status pelaksanaan, dan cek riwayat pelanggan.",
    detail: true,
  },
];

export default function PageHeader() {
  const { pathname } = useLocation();
  const headerRef = useRef(null);
  const page = PAGE_HEADERS.find(({ match }) => match(pathname));

  usePageMotion(headerRef, { key: pathname, enabled: Boolean(page) });

  if (!page) return null;

  return (
    <section ref={headerRef} className="page-header" aria-labelledby="page-title">
      <div data-anim="hero">
        {page.detail && (
          <Link to="/tindak-lanjut" className="page-breadcrumb">
            <ArrowLeft size={14} aria-hidden="true" />
            Tindak Lanjut
          </Link>
        )}
        <h1
          id="page-title"
          className="text-[24px] sm:text-[28px] font-semibold tracking-[-0.03em] text-[#111827] leading-tight"
        >
          {page.title}
        </h1>
        {page.description && (
          <p className="mt-1.5 text-[14px] text-[#64748b] leading-relaxed max-w-2xl">
            {page.description}
          </p>
        )}
      </div>
    </section>
  );
}
