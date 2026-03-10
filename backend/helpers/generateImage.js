const { createCanvas, loadImage } = require("canvas");
const path = require("path");

async function generateTagihanImage(data) {

    const width = 800;

    // ── Helper: wrap text ──────────────────────────────────────────
    function wrapText(ctx, text, maxWidth) {
        const words = text.split(" ");
        const lines = [];
        let current = "";
        for (const word of words) {
            const test = current ? current + " " + word : word;
            if (ctx.measureText(test).width <= maxWidth) {
                current = test;
            } else {
                if (current) lines.push(current);
                current = word;
            }
        }
        if (current) lines.push(current);
        return lines;
    }

    // ── Helper: rounded rectangle ──────────────────────────────────
    function roundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }

    // ── Pre-calculate tinggi canvas (alamat bisa multiline) ────────
    const tempCanvas = createCanvas(width, 100);
    const tempCtx    = tempCanvas.getContext("2d");
    tempCtx.font     = "17px Arial";

    const labelX        = 100;  // X label
    const colonX        = 295;  // X titik dua (sejajar semua baris)
    const valueX        = 315;  // X nilai
    const valueMaxWidth = width - valueX - 60;

    const alamatLines = wrapText(tempCtx, String(data.alamat || ""), valueMaxWidth);
    const extraLines  = alamatLines.length - 1;

    const height = 640 + extraLines * 36;

    // ── Canvas utama ───────────────────────────────────────────────
    const canvas = createCanvas(width, height);
    const ctx    = canvas.getContext("2d");

    // Background abu sangat muda
    ctx.fillStyle = "#f0f4f8";
    ctx.fillRect(0, 0, width, height);

    // Card putih dengan shadow simulasi (border tipis)
    roundRect(ctx, 20, 20, width - 40, height - 40, 12);
    ctx.fillStyle = "#ffffff";
    ctx.fill();
    ctx.strokeStyle = "#dce3ea";
    ctx.lineWidth   = 1.5;
    ctx.stroke();

    // ── HEADER: background biru tua ────────────────────────────────
    roundRect(ctx, 20, 20, width - 40, 130, 12);
    // Hanya sudut atas yang membulat — gambar kotak di bagian bawah header untuk menutup sudut bawah
    ctx.fillStyle = "#0d3b6e";
    ctx.fill();
    ctx.fillRect(20, 100, width - 40, 50); // sambung ke bawah tanpa radius

    // Logo
    try {
        const logoPath = path.join(__dirname, "../assets/logo.png");
        const logo     = await loadImage(logoPath);
        ctx.drawImage(logo, 50, 35, 90, 90);
    } catch (_) {
        // logo tidak tersedia, gambar placeholder lingkaran
        ctx.beginPath();
        ctx.arc(95, 80, 40, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff33";
        ctx.fill();
    }

    // Teks header putih
    ctx.fillStyle = "#ffffff";
    ctx.font      = "bold 26px Arial";
    ctx.fillText("PERUMDA TIRTA MUSI PALEMBANG", 165, 75);

    ctx.font      = "16px Arial";
    ctx.fillStyle = "#a8d4f5";
    ctx.fillText("HIMBAUAN PENAGIHAN TUNGGAKAN", 165, 108);

    // ── DIVIDER tipis bawah header ──────────────────────────────────
    ctx.fillStyle = "#1a5fa8";
    ctx.fillRect(20, 148, width - 40, 4);

    // ── SECTION INFO PELANGGAN ──────────────────────────────────────
    // Sub-header label section
    ctx.fillStyle = "#0d3b6e";
    ctx.font      = "bold 13px Arial";
    ctx.fillText("● INFORMASI PELANGGAN", 45, 185);

    // Garis bawah sub-header
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(45, 192);
    ctx.lineTo(width - 45, 192);
    ctx.stroke();

    // Rows data — ikon + label + titik dua + nilai
    const rows = [
        { icon: "👤", label: "Nama Pelanggan",  value: String(data.nama || ""),               lines: null },
        { icon: "📍", label: "Alamat",           value: null,                                  lines: alamatLines },
        { icon: "🪪", label: "ID Pelanggan",     value: String(data.id_pelanggan || ""),       lines: null },
        { icon: "📅", label: "Bulan Tunggakan",  value: `${data.bulan} Bulan`,                 lines: null },
        { icon: "💰", label: "Total Tunggakan",  value: `Rp ${Number(data.total).toLocaleString("id-ID")}`, lines: null },
    ];

    ctx.font = "17px Arial";
    let currentY = 228;

    for (let i = 0; i < rows.length; i++) {
        const row        = rows[i];
        const valueLines = row.lines || [row.value];
        const rowHeight  = valueLines.length * 36;

        // Zebra stripe baris genap
        if (i % 2 === 0) {
            roundRect(ctx, 40, currentY - 20, width - 80, rowHeight + 8, 6);
            ctx.fillStyle = "#f7fafc";
            ctx.fill();
        }

        // Icon
        ctx.font      = "17px Arial";
        ctx.fillStyle = "#0d3b6e";
        ctx.fillText(row.icon, 50, currentY);

        // Label
        ctx.fillStyle = "#2d3748";
        ctx.font      = "17px Arial";
        ctx.fillText(row.label, labelX, currentY);

        // Titik dua — posisi sejajar semua baris
        ctx.fillStyle = "#718096";
        ctx.fillText(":", colonX, currentY);

        // Nilai (multiline untuk alamat)
        ctx.fillStyle = i === 4 ? "#c53030" : "#1a202c"; // total merah
        ctx.font      = i === 4 ? "bold 17px Arial" : "17px Arial";
        for (let j = 0; j < valueLines.length; j++) {
            ctx.fillText(valueLines[j], valueX, currentY + j * 36);
        }

        currentY += rowHeight + 4;
    }

    // ── DIVIDER sebelum paragraf ────────────────────────────────────
    currentY += 16;
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(45, currentY);
    ctx.lineTo(width - 45, currentY);
    ctx.stroke();
    currentY += 24;

    // ── PARAGRAF HIMBAUAN ───────────────────────────────────────────
    // Box biru muda sebagai latar paragraf
    const paraText =
        "Berdasarkan data administrasi, pelanggan tersebut memiliki tunggakan " +
        "pembayaran rekening air sebagaimana tertera di atas. Mohon untuk segera " +
        "melakukan pembayaran guna menghindari sanksi administratif sesuai peraturan yang berlaku.";

    ctx.font = "15px Arial";
    const paraLines = wrapText(ctx, paraText, width - 140);
    const paraBoxH  = paraLines.length * 26 + 28;

    roundRect(ctx, 40, currentY, width - 80, paraBoxH, 8);
    ctx.fillStyle = "#ebf4ff";
    ctx.fill();
    ctx.strokeStyle = "#bee3f8";
    ctx.lineWidth   = 1;
    ctx.stroke();

    // Icon info di kiri box
    ctx.font      = "20px Arial";
    ctx.fillText("ℹ️", 55, currentY + 28);

    ctx.font      = "15px Arial";
    ctx.fillStyle = "#2c5282";
    for (let i = 0; i < paraLines.length; i++) {
        ctx.fillText(paraLines[i], 88, currentY + 20 + i * 26);
    }

    currentY += paraBoxH + 24;

    // ── FOOTER ─────────────────────────────────────────────────────
    // Garis tipis footer
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth   = 1;
    ctx.beginPath();
    ctx.moveTo(45, currentY);
    ctx.lineTo(width - 45, currentY);
    ctx.stroke();
    currentY += 20;

    // Tanggal kanan
    ctx.font      = "14px Arial";
    ctx.fillStyle = "#718096";
    ctx.fillText(
        "Palembang, " + new Date().toLocaleDateString("id-ID"),
        width - 220,
        currentY + 16
    );

    // Catatan abaikan kiri
    ctx.fillStyle = "#a0aec0";
    ctx.font      = "13px Arial";
    ctx.fillText("* Abaikan bila sudah lunas", 50, currentY + 16);

    const buffer = canvas.toBuffer("image/png");
    return buffer;
}

module.exports = generateTagihanImage;