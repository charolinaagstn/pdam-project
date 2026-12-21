import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const PAGE_HEADERS = [
  {
    match: (path) => path === "/",
    title: "Ringkasan",
    description: "Pantau data pelanggan aktif, pengiriman himbauan WhatsApp, dan tindak lanjut pelanggan.",
  },
  {
    match: (path) => path === "/pelanggan",
    title: "Data Pelanggan",
    description: "Impor file Excel dan kelola daftar pelanggan serta informasi tunggakan.",
  },
  {
    match: (path) => path === "/kirim",
    title: "Pengiriman Himbauan",
    description: "Kirim himbauan tunggakan kepada pelanggan melalui WhatsApp secara bertahap.",
  },
  {
    match: (path) => path === "/koneksi-whatsapp",
    title: "Koneksi WhatsApp",
    description: "Kelola status sesi WhatsApp Gateway yang digunakan untuk pengiriman himbauan.",
  },
  {
    match: (path) => path === "/riwayat",
    title: "Riwayat Pengiriman",
    description: "Telusuri catatan permanen percobaan pengiriman himbauan WhatsApp.",
  },
  {
    match: (path) => path === "/tindak-lanjut",
    title: "Tindak Lanjut Pelanggan",
    description: "Pantau episode penanganan, dokumen peringatan, dan verifikasi pembayaran.",
  },
  {
    match: (path) => /^\/tindak-lanjut\/[^/]+$/.test(path),
    title: "Detail Tindak Lanjut",
    description: "Periksa episode, surat peringatan, Berita Acara, verifikasi pembayaran, dan log aktivitas.",
    detail: true,
  },
];

export default function PageHeader() {
  const { pathname } = useLocation();
  const page = PAGE_HEADERS.find(({ match }) => match(pathname));
  if (!page) return null;

  return (
    <section className="page-header" aria-labelledby="page-title">
      {page.detail && (
        <Link to="/tindak-lanjut" className="page-breadcrumb">
          <ArrowLeft size={14} aria-hidden="true" />
          Kembali ke Tindak Lanjut Pelanggan
        </Link>
      )}
      <div className="border-b border-[#dde1e7] pb-3">
        <h1
          id="page-title"
          className="text-[20px] sm:text-[22px] font-bold tracking-[-0.02em] text-[#1b2028] leading-tight"
        >
          {page.title}
        </h1>
        <p className="mt-1 text-[13px] text-[#525c6a]">{page.description}</p>
      </div>
    </section>
  );
}
