import { createElement } from "react";
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  CircleHelp,
  Clock3,
  Eye,
  FileText,
  FileWarning,
  Minus,
  PauseCircle,
  Search,
  ShieldAlert,
  Wrench,
  XCircle,
} from "lucide-react";
import {
  LABEL_HASIL_WA,
  LABEL_HASIL_WA_DETAIL,
  LABEL_PELAKSANAAN,
  LABEL_PEMBAYARAN,
  LABEL_TINDAK_LANJUT,
  LABEL_TINDAK_LANJUT_RINGKAS,
} from "../../utils/statusMaps";

const SUCCESS = "border-[#a7f3d0] bg-[#ecfdf5] text-[#047857]";
const WARNING = "border-[#fde68a] bg-[#fffbeb] text-[#92400e]";
const ESCALATED = "border-[#fed7aa] bg-[#fff7ed] text-[#9a3412]";
const DANGER = "border-[#fecdd3] bg-[#fff1f2] text-[#be123c]";
const INFO = "border-[#bae6fd] bg-[#f0f9ff] text-[#0369a1]";
const VIOLET = "border-[#ddd6fe] bg-[#f5f3ff] text-[#6d28d9]";
const NEUTRAL = "border-[#e2e8f0] bg-[#f1f5f9] text-[#475569]";

const PRESENTATION = {
  hasilWa: {
    berhasil: { classes: SUCCESS, icon: CheckCircle2 },
    gagal: { classes: DANGER, icon: XCircle },
    belum_dikirim: { classes: WARNING, icon: Clock3 },
  },
  hasilWaPelanggan: {
    berhasil: { classes: SUCCESS, icon: CheckCircle2, label: "Terkirim" },
    gagal: { classes: DANGER, icon: XCircle, label: "Gagal" },
    belum: { classes: NEUTRAL, icon: Clock3, label: "Belum" },
  },
  tindakLanjut: {
    dalam_pemantauan: { classes: INFO, icon: Eye },
    sp1: { classes: WARNING, icon: FileText },
    sp2: { classes: WARNING, icon: FileText },
    sp3: { classes: ESCALATED, icon: FileText },
    surat_pemutusan_sementara: { classes: ESCALATED, icon: FileWarning },
    proses_lapangan: { classes: VIOLET, icon: Wrench },
    pemutusan_sementara_terlaksana: { classes: DANGER, icon: ShieldAlert },
    ditunda_dibatalkan: { classes: NEUTRAL, icon: PauseCircle },
    selesai: { classes: SUCCESS, icon: CheckCircle2 },
  },
  pembayaran: {
    lunas_terverifikasi: { classes: SUCCESS, icon: BadgeCheck },
    masih_menunggak: { classes: DANGER, icon: AlertCircle },
    belum_diverifikasi: { classes: WARNING, icon: Clock3 },
    perlu_klarifikasi: { classes: VIOLET, icon: Search },
  },
  kandidat: {
    selesai: { classes: SUCCESS, icon: CheckCircle2 },
    kandidat_pemutusan: { classes: ESCALATED, icon: AlertCircle },
    kandidat_sp: { classes: INFO, icon: FileText },
    himbauan_biasa: { classes: NEUTRAL, icon: Eye },
    tanpa_tunggakan: { classes: SUCCESS, icon: Minus },
    data_belum_tersedia: { classes: NEUTRAL, icon: CircleHelp },
    dalam_pemantauan: { classes: INFO, icon: Eye },
  },
  pelaksanaan: {
    belum_dilaksanakan: { classes: NEUTRAL, icon: Clock3 },
    dalam_proses: { classes: INFO, icon: Wrench },
    sudah_dilaksanakan: { classes: SUCCESS, icon: CheckCircle2 },
    dibatalkan_ditunda: { classes: WARNING, icon: PauseCircle },
  },
};

const FALLBACK_LABELS = {
  hasilWa: "Belum Dikirim",
  hasilWaDetail: "Belum Dikirim",
  hasilWaPelanggan: "Belum",
  tindakLanjut: "—",
  tindakLanjutFull: "—",
  pembayaran: "Belum Diverifikasi",
  kandidat: "—",
  pelaksanaan: "—",
};

export default function StatusBadge({ type, value, customLabel, className = "" }) {
  const normalized = value == null ? "" : String(value).trim().toLowerCase();

  if (type === "hasilWaPelanggan") {
    const key = normalized === "berhasil" ? "berhasil" : normalized === "gagal" ? "gagal" : "belum";
    const config = PRESENTATION.hasilWaPelanggan[key];
    return (
      <span
        className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] font-medium leading-none ${config.classes} ${className}`}
      >
        {createElement(config.icon, { size: 12, "aria-hidden": true, className: "shrink-0" })}
        <span>
          {customLabel ||
            (normalized && !["berhasil", "gagal", "belum"].includes(normalized)
              ? String(value)
              : config.label)}
        </span>
      </span>
    );
  }

  const mapKey =
    type === "hasilWaDetail"
      ? "hasilWa"
      : type === "tindakLanjutFull"
        ? "tindakLanjut"
        : type;

  const config = PRESENTATION[mapKey]?.[normalized] || {
    classes: NEUTRAL,
    icon: normalized ? CircleHelp : Minus,
  };

  let label = customLabel;
  if (!label) {
    if (!normalized) {
      label = FALLBACK_LABELS[type] || "—";
    } else if (type === "tindakLanjut") {
      label = LABEL_TINDAK_LANJUT_RINGKAS[normalized] || String(value);
    } else if (type === "tindakLanjutFull") {
      label = LABEL_TINDAK_LANJUT[normalized] || String(value);
    } else if (type === "pembayaran") {
      label = LABEL_PEMBAYARAN[normalized] || String(value);
    } else if (type === "hasilWa") {
      label = LABEL_HASIL_WA[normalized] || String(value);
    } else if (type === "hasilWaDetail") {
      label = LABEL_HASIL_WA_DETAIL[normalized] || String(value);
    } else if (type === "pelaksanaan") {
      label = LABEL_PELAKSANAAN[normalized] || String(value);
    } else {
      label = String(value);
    }
  }

  return (
    <span
      className={`inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11.5px] font-medium leading-none ${config.classes} ${className}`}
    >
      {createElement(config.icon, { size: 12, "aria-hidden": true, className: "shrink-0" })}
      <span>{label}</span>
    </span>
  );
}
