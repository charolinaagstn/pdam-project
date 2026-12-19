const express = require("express");
const cors = require("cors");

const app = express();

app.use(cors());
app.use(express.json());

const pelangganRoutes = require("./routes/pelangganRoutes");
const pengirimanRoutes = require("./routes/pengirimanRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const tindakLanjutRoutes = require("./routes/tindakLanjutRoutes");
const adminAuth = require("./middleware/adminAuth");
const whatsappClient = require("./whatsapp/client");

app.use("/api", adminAuth);
app.use("/api", pelangganRoutes);
app.use("/api", pengirimanRoutes);
app.use("/api", dashboardRoutes);
app.use("/api", tindakLanjutRoutes);

process.on("unhandledRejection", (reason) => {
  const msg = reason && reason.message ? reason.message : String(reason);
  console.error("Unhandled Promise Rejection:", msg);
});

const server = app.listen(3000, () => {
  console.log("Server jalan di http://localhost:3000");
});

async function handleShutdown(signal) {
  console.log(`Menerima sinyal ${signal}, menutup server dan sesi WhatsApp...`);
  try {
    await whatsappClient.shutdown();
  } catch (err) {
    console.error("Error saat shutdown WhatsApp:", err.message);
  }
  server.close(() => {
    process.exit(0);
  });
}

process.once("SIGINT", () => handleShutdown("SIGINT"));
process.once("SIGTERM", () => handleShutdown("SIGTERM"));