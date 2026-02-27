const { createCanvas, loadImage } = require("canvas");
const path = require("path");

async function generateTagihanImage(data) {

    const width = 800;
    const height = 600;

    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext("2d");

    // Background putih
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Load Logo
    const logoPath = path.join(__dirname, "../assets/logo.png");
    const logo = await loadImage(logoPath);

    ctx.drawImage(logo, 50, 30, 100, 100);

    // Header
    ctx.fillStyle = "#000000";
    ctx.font = "bold 28px Arial";
    ctx.fillText("PERUMDA TIRTA MUSI PALEMBANG", 180, 70);

    ctx.font = "20px Arial";
    ctx.fillText("HIMBAUAN PENAGIHAN TUNGGAKAN", 200, 110);

    // Garis pembatas
    ctx.beginPath();
    ctx.moveTo(50, 150);
    ctx.lineTo(width - 50, 150);
    ctx.stroke();

    // Isi surat
    ctx.font = "18px Arial";

    ctx.fillText(`Nama Pelanggan   : ${data.nama}`, 80, 200);
    ctx.fillText(`Alamat           : ${data.alamat}`, 80, 240);
    ctx.fillText(`ID Pelanggan     : ${data.id_pelanggan}`, 80, 280);
    ctx.fillText(`Bulan Tunggakan  : ${data.bulan} Bulan`, 80, 320);
    ctx.fillText(`Total Tunggakan  : Rp ${data.total}`, 80, 360);

    // Paragraf himbauan
    ctx.font = "17px Arial";
    ctx.fillText(
        "Berdasarkan data administrasi, pelanggan tersebut memiliki",
        80,
        420
    );
    ctx.fillText(
        "tunggakan pembayaran rekening air sebagaimana tertera di atas.",
        80,
        450
    );
    ctx.fillText(
        "Mohon untuk segera melakukan pembayaran guna menghindari",
        80,
        480
    );
    ctx.fillText(
        "sanksi administratif sesuai peraturan yang berlaku.",
        80,
        510
    );

    // Footer
    ctx.font = "16px Arial";
    ctx.fillText("Palembang, " + new Date().toLocaleDateString("id-ID"), 550, 550);

    const buffer = canvas.toBuffer("image/png");

    return buffer;
}

module.exports = generateTagihanImage;