const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");

const controller = require("../controllers/tindakLanjutController");

const dokumenDir = path.resolve(__dirname, "..", "uploads", "dokumen");
if (!fs.existsSync(dokumenDir)) {
  fs.mkdirSync(dokumenDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, dokumenDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    cb(null, `${Date.now()}-${crypto.randomUUID()}${ext}`);
  },
});

const uploadLampiran = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // Maksimal 5MB
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const allowedExt = new Set([".pdf", ".jpg", ".jpeg", ".png"]);
    const allowedMime = new Set(["application/pdf", "image/jpeg", "image/png"]);
    if (allowedExt.has(ext) && allowedMime.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error("Format lampiran tidak valid. Hanya file PDF, JPG, atau PNG yang diperbolehkan."));
    }
  },
});

function handleLampiranUpload(req, res, next) {
  uploadLampiran.single("lampiran")(req, res, (err) => {
    if (err) {
      const msg =
        err.code === "LIMIT_FILE_SIZE"
          ? "Ukuran file lampiran terlalu besar. Maksimal 5MB."
          : err.message || "Gagal mengunggah lampiran dokumen.";
      return res.status(400).json({ success: false, error: msg });
    }
    return next();
  });
}

router.get("/tindak-lanjut", controller.getTindakLanjut);
router.get("/tindak-lanjut/konfigurasi", controller.getKonfigurasi);
router.put("/tindak-lanjut/konfigurasi", controller.updateKonfigurasi);
router.post("/tindak-lanjut/tambah-dari-pelanggan", controller.tambahDariPelanggan);
router.get("/tindak-lanjut/dokumen/:dokumenId/pdf", controller.downloadDokumenPdf);
router.get("/tindak-lanjut/dokumen/:dokumenId/lampiran", controller.downloadLampiranDokumen);
router.patch(
  "/tindak-lanjut/dokumen/:dokumenId/status",
  handleLampiranUpload,
  controller.updateStatusPelaksanaanDokumen,
);
router.get("/tindak-lanjut/:id", controller.getDetailTindakLanjut);
router.post("/tindak-lanjut/:id/dokumen", handleLampiranUpload, controller.terbitkanDokumen);
router.post("/tindak-lanjut/:id/verifikasi-pembayaran", controller.verifikasiPembayaran);

router.get("/laporan/ekspor", controller.eksporLaporan);

module.exports = router;
