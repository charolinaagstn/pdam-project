const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");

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
    console.log("Scan QR:");
    qrcode.generate(qr, { small: true });
});

client.on("ready", () => {
    console.log("WhatsApp siap!");
});

client.initialize().catch(err => {
    console.error("Gagal inisialisasi WhatsApp:", err);
});

module.exports = client;
