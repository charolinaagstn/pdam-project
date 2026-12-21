import { Link, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const PAGE_HEADERS = [
  { match: (path) => path === "/", title: "Ringkasan", description: "Pantau data pelanggan, pengiriman himbauan, dan tindak lanjut pelanggan." },
  { match: (path) => path === "/pelanggan", title: "Data Pelanggan", description: "Impor dan kelola daftar pelanggan serta informasi tunggakan." },
  { match: (path) => path === "/kirim", title: "Pengiriman Himbauan", description: "Kirim himbauan tunggakan kepada pelanggan melalui WhatsApp." },
  { match: (path) => path === "/koneksi-whatsapp", title: "Koneksi WhatsApp", description: "Kelola koneksi WhatsApp Gateway yang digunakan untuk pengiriman himbauan." },
  { match: (path) => path === "/riwayat", title: "Riwayat Pengiriman", description: "Telusuri catatan percobaan pengiriman himbauan WhatsApp." },
  { match: (path) => path === "/tindak-lanjut", title: "Tindak Lanjut Pelanggan", description: "Pantau penanganan pelanggan setelah himbauan dikirim." },
  { match: (path) => /^\/tindak-lanjut\/[^/]+$/.test(path), title: "Detail Tindak Lanjut", description: "Periksa episode, dokumen, verifikasi pembayaran, dan riwayat tindakan pelanggan.", detail: true },
];

export default function PageHeader() {
  const { pathname } = useLocation();
  const page = PAGE_HEADERS.find(({ match }) => match(pathname));
  if (!page) return null;

  return (
    <section className="page-header" aria-labelledby="page-title">
      {page.detail && (
        <Link to="/tindak-lanjut" className="page-breadcrumb">
          <ArrowLeft size={15} aria-hidden="true" />
          Tindak Lanjut Pelanggan
        </Link>
      )}
      <div>
        <h1 id="page-title" className="font-judul text-xl sm:text-2xl font-bold text-slate-900">{page.title}</h1>
        <p className="mt-1 text-sm text-slate-500">{page.description}</p>
      </div>
    </section>
  );
}
