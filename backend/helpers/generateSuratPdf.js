const { createCanvas, loadImage } = require("canvas");
const path = require("path");
const fs = require("fs");

const KATEGORI_JUDUL = {
  sp1: "SURAT PERINGATAN PERTAMA (SP-1)",
  sp2: "SURAT PERINGATAN KEDUA (SP-2)",
  sp3: "SURAT PERINGATAN KETIGA (SP-3)",
  surat_pemutusan_sementara: "SURAT PEMBERITAHUAN PEMUTUSAN SEMENTARA",
  berita_acara: "BERITA ACARA TINDAKAN PEMUTUSAN SEMENTARA",
};

const STATUS_PELAKSANAAN_LABEL = {
  belum_dilaksanakan: "Belum Dilaksanakan",
  dalam_proses: "Dalam Proses",
  sudah_dilaksanakan: "Sudah Dilaksanakan",
  dibatalkan_ditunda: "Dibatalkan / Ditunda",
};

function formatTanggalIndo(value) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

function formatRupiah(num) {
  if (num === null || num === undefined) return "Data belum tersedia";
  return `Rp ${Number(num).toLocaleString("id-ID")}`;
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
  const paragraphs = String(text || "").split(/\r?\n/);
  let currentY = y;

  for (const para of paragraphs) {
    const words = para.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      currentY += lineHeight * 0.6;
      continue;
    }

    let line = "";
    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      if (ctx.measureText(testLine).width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        line = words[i];
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line) {
      ctx.fillText(line, x, currentY);
      currentY += lineHeight;
    }
  }
  return currentY;
}

function getDefaultBodyText(dokumen) {
  if (dokumen.kategori_dokumen === "berita_acara") {
    return (
      `Pada hari ini, tanggal ${formatTanggalIndo(dokumen.tanggal_pelaksanaan || dokumen.tanggal_penerbitan)}, ` +
      `petugas penagihan Unit Pelayanan KM IV telah melaksanakan dokumentasi tindak lanjut lapangan ` +
      `atas tunggakan rekening air pelanggan dengan hasil pelaksanaan berstatus: ` +
      `${STATUS_PELAKSANAAN_LABEL[dokumen.status_pelaksanaan] || dokumen.status_pelaksanaan || "-"}.`
    );
  }

  if (dokumen.kategori_dokumen === "surat_pemutusan_sementara") {
    return (
      `Berdasarkan catatan penagihan Perumda Tirta Musi Unit Pelayanan KM IV, pelanggan yang bersangkutan ` +
      `masih memiliki tunggakan rekening air yang belum diselesaikan setelah himbauan diberikan. ` +
      `Dengan ini disampaikan pemberitahuan rencana pemutusan sementara sambungan air sesuai prosedur yang berlaku apabila tunggakan tidak segera dilunasi.`
    );
  }

  return (
    `Berdasarkan data administrasi penagihan Perumda Tirta Musi Unit Pelayanan KM IV, ` +
    `dengan ini kami menyampaikan ${KATEGORI_JUDUL[dokumen.kategori_dokumen] || "Surat Peringatan"} ` +
    `terkait tunggakan rekening air pelanggan tersebut di bawah ini. Mohon agar segera melakukan penyelesaian pembayaran di loket resmi PDAM atau kanal pembayaran resmi.`
  );
}

/**
 * Menghasilkan buffer PDF A4 (595 x 842 pt) untuk dokumen tindak lanjut.
 */
async function generateSuratPdf(dokumen, detailTindakLanjut, configMap = {}) {
  const width = 595;
  const height = 842;
  const canvas = createCanvas(width, height, "pdf");
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  const marginX = 50;
  const contentWidth = width - marginX * 2;
  let y = 45;

  // Logo PDAM di kiri kop surat
  const logoPath = path.join(__dirname, "../assets/logo.png");
  if (fs.existsSync(logoPath)) {
    try {
      const logo = await loadImage(logoPath);
      ctx.drawImage(logo, marginX, y, 52, 52);
    } catch {
      // Abaikan jika logo gagal dimuat
    }
  }

  // Kop Surat
  const kopUnit =
    configMap.kop_unit || "PERUMDA TIRTA MUSI PALEMBANG - UNIT PELAYANAN KM IV";
  const kopAlamat =
    configMap.kop_alamat || "Unit Pelayanan KM IV, Palembang, Sumatera Selatan";

  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 13px sans-serif";
  ctx.fillText(kopUnit, marginX + 64, y + 18);

  ctx.fillStyle = "#475569";
  ctx.font = "10px sans-serif";
  ctx.fillText(kopAlamat, marginX + 64, y + 34);
  ctx.fillText("Divisi Penagihan dan Pengendalian Tunggakan", marginX + 64, y + 48);

  y += 66;
  ctx.strokeStyle = "#1e3a8a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(marginX, y);
  ctx.lineTo(width - marginX, y);
  ctx.stroke();

  ctx.strokeStyle = "#94a3b8";
  ctx.lineWidth = 0.6;
  ctx.beginPath();
  ctx.moveTo(marginX, y + 3);
  ctx.lineTo(width - marginX, y + 3);
  ctx.stroke();

  // Judul Dokumen
  y += 28;
  const judul = KATEGORI_JUDUL[dokumen.kategori_dokumen] || "DOKUMEN TINDAK LANJUT";
  ctx.fillStyle = "#0f172a";
  ctx.font = "bold 13px sans-serif";
  const titleWidth = ctx.measureText(judul).width;
  ctx.fillText(judul, Math.max(marginX, (width - titleWidth) / 2), y);

  y += 18;
  const noSuratLine = `Nomor: ${dokumen.nomor_surat || "-"}`;
  ctx.font = "10.5px sans-serif";
  ctx.fillStyle = "#334155";
  const noWidth = ctx.measureText(noSuratLine).width;
  ctx.fillText(noSuratLine, Math.max(marginX, (width - noWidth) / 2), y);

  // Info metadata dokumen
  y += 26;
  const metaRows = [
    ["Tanggal Penerbitan", formatTanggalIndo(dokumen.tanggal_penerbitan)],
    dokumen.tanggal_penyampaian
      ? ["Tanggal Penyampaian", formatTanggalIndo(dokumen.tanggal_penyampaian)]
      : null,
    dokumen.nomor_surat_perintah
      ? ["Nomor Surat Perintah", dokumen.nomor_surat_perintah]
      : null,
    dokumen.nomor_berita_acara
      ? ["Nomor Berita Acara", dokumen.nomor_berita_acara]
      : null,
    dokumen.tanggal_pelaksanaan
      ? ["Tanggal Pelaksanaan", formatTanggalIndo(dokumen.tanggal_pelaksanaan)]
      : null,
    dokumen.nama_petugas ? ["Petugas Pelaksana", dokumen.nama_petugas] : null,
    dokumen.status_pelaksanaan
      ? [
          "Status Pelaksanaan",
          STATUS_PELAKSANAAN_LABEL[dokumen.status_pelaksanaan] ||
            dokumen.status_pelaksanaan,
        ]
      : null,
  ].filter(Boolean);

  ctx.font = "10px sans-serif";
  for (const [label, val] of metaRows) {
    ctx.fillStyle = "#64748b";
    ctx.fillText(label, marginX, y);
    ctx.fillStyle = "#0f172a";
    ctx.fillText(`: ${val}`, marginX + 135, y);
    y += 16;
  }

  // Kotak Data Pelanggan & Tunggakan
  y += 8;
  ctx.fillStyle = "#f8fafc";
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 1;
  ctx.fillRect(marginX, y, contentWidth, 118);
  ctx.strokeRect(marginX, y, contentWidth, 118);

  let boxY = y + 20;
  ctx.fillStyle = "#1e3a8a";
  ctx.font = "bold 10.5px sans-serif";
  ctx.fillText("IDENTITAS PELANGGAN & RINCIAN TUNGGAKAN", marginX + 14, boxY);

  boxY += 18;
  const bulanSnapshot =
    dokumen.bulan_tunggakan !== null && dokumen.bulan_tunggakan !== undefined
      ? dokumen.bulan_tunggakan
      : detailTindakLanjut?.bulan_tunggakan;
  const nominalSnapshot =
    dokumen.nominal_tunggakan !== null && dokumen.nominal_tunggakan !== undefined
      ? dokumen.nominal_tunggakan
      : detailTindakLanjut?.total_tunggakan;

  const custRows = [
    ["Nomor Pelanggan (No SL)", dokumen.no_pelanggan || detailTindakLanjut?.no_pelanggan || "-"],
    ["Nama Pelanggan", dokumen.nama_pelanggan || detailTindakLanjut?.nama || "-"],
    ["Alamat", detailTindakLanjut?.alamat || "-"],
    [
      "Jumlah Bulan Tunggakan",
      bulanSnapshot !== null && bulanSnapshot !== undefined
        ? `${bulanSnapshot} Bulan`
        : "Data belum tersedia",
    ],
    [
      "Total Nominal Tunggakan",
      formatRupiah(nominalSnapshot),
    ],
  ];

  ctx.font = "10px sans-serif";
  for (const [label, val] of custRows) {
    ctx.fillStyle = "#475569";
    ctx.fillText(label, marginX + 14, boxY);
    ctx.fillStyle = "#0f172a";
    const truncatedVal = String(val).length > 58 ? `${String(val).slice(0, 58)}...` : String(val);
    ctx.fillText(`: ${truncatedVal}`, marginX + 150, boxY);
    boxY += 16;
  }

  // Isi Surat / Catatan Template
  y += 140;
  ctx.fillStyle = "#0f172a";
  ctx.font = "10.5px sans-serif";
  const bodyText = dokumen.template_catatan && dokumen.template_catatan.trim() !== ""
    ? dokumen.template_catatan.trim()
    : getDefaultBodyText(dokumen);

  y = drawWrappedText(ctx, bodyText, marginX, y, contentWidth, 16);

  if (dokumen.alasan_penundaan) {
    y += 10;
    ctx.fillStyle = "#b45309";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("Alasan Pembatalan / Penundaan:", marginX, y);
    y += 15;
    ctx.fillStyle = "#0f172a";
    ctx.font = "10px sans-serif";
    y = drawWrappedText(ctx, dokumen.alasan_penundaan, marginX, y, contentWidth, 15);
  }

  if (dokumen.keterangan) {
    y += 10;
    ctx.fillStyle = "#334155";
    ctx.font = "bold 10px sans-serif";
    ctx.fillText("Keterangan Tambahan:", marginX, y);
    y += 15;
    ctx.fillStyle = "#0f172a";
    ctx.font = "10px sans-serif";
    y = drawWrappedText(ctx, dokumen.keterangan, marginX, y, contentWidth, 15);
  }

  // Catatan penutup
  y += 16;
  ctx.fillStyle = "#475569";
  ctx.font = "italic 9.5px sans-serif";
  y = drawWrappedText(
    ctx,
    "Catatan: Apabila rekening air tersebut telah dilunasi, mohon abaikan surat ini atau tunjukkan bukti pembayaran resmi kepada petugas Unit Pelayanan KM IV.",
    marginX,
    y,
    contentWidth,
    14,
  );

  // Blok tanda tangan
  const signY = Math.max(y + 32, 650);
  const signX = width - marginX - 200;
  ctx.fillStyle = "#0f172a";
  ctx.font = "10px sans-serif";
  ctx.fillText(`Palembang, ${formatTanggalIndo(dokumen.tanggal_penerbitan)}`, signX, signY);
  ctx.fillText(
    configMap.penandatangan_jabatan || "Kepala Unit Pelayanan KM IV",
    signX,
    signY + 15,
  );

  ctx.font = "bold 10px sans-serif";
  ctx.fillText(
    configMap.penandatangan_nama || "[Pejabat Unit Pelayanan KM IV]",
    signX,
    signY + 70,
  );

  // Footer audit
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 0.8;
  ctx.beginPath();
  ctx.moveTo(marginX, height - 48);
  ctx.lineTo(width - marginX, height - 48);
  ctx.stroke();

  ctx.fillStyle = "#64748b";
  ctx.font = "8.5px sans-serif";
  ctx.fillText(
    `Dicatat oleh Admin: ${dokumen.admin_pencatat || "-"} | Dicetak dari Sistem Monitoring Tindak Lanjut PDAM KM IV`,
    marginX,
    height - 32,
  );

  return canvas.toBuffer();
}

module.exports = {
  generateSuratPdf,
  KATEGORI_JUDUL,
  STATUS_PELAKSANAAN_LABEL,
};
