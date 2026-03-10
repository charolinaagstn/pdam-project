const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const fs = require("fs");
const path = require("path");

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-extensions",
            "--disable-gpu"
        ]
    }
});

client.on("qr", (qr) => {
    console.log("Scan QR berikut dengan WhatsApp di HP Anda:");
    qrcode.generate(qr, { small: true });
});

client.on("ready", () => {
    console.log("WhatsApp siap!");
});

client.on("auth_failure", (msg) => {
    console.error("Autentikasi gagal:", msg);
    console.log("Menghapus session lama dan restart...");
    hapusSession();
});

client.on("disconnected", (reason) => {
    console.log("WhatsApp terputus:", reason);
    console.log("Mencoba reconnect dalam 5 detik...");
    setTimeout(() => {
        client.initialize().catch(err => {
            console.error("Gagal reconnect:", err);
        });
    }, 5000);
});

function hapusSession() {
    const authDir = path.join(__dirname, "..", ".wwebjs_auth");
    if (fs.existsSync(authDir)) {
        fs.rmSync(authDir, { recursive: true, force: true });
        console.log("Session lama dihapus. Restart server untuk scan QR ulang.");
    }
}

client.initialize().catch(err => {
    console.error("Gagal inisialisasi WhatsApp:", err);
    console.log("Coba hapus folder .wwebjs_auth dan .wwebjs_cache, lalu restart server.");
});

module.exports = client;
