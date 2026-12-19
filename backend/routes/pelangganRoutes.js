const express = require("express");
const router = express.Router();
const multer = require("multer");
const path = require("path");
const fs = require("fs");

const controller = require("../controllers/pelangganController");

const uploadDir = path.resolve(__dirname, "..", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const upload = multer({
  dest: uploadDir,
  limits: {
    fileSize: 2 * 1024 * 1024, // Maksimal 2MB
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase();
    const allowedMimes = new Set([
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/vnd.ms-excel",
      "application/octet-stream",
    ]);
    if ((ext === ".xlsx" || ext === ".xls") && (!file.mimetype || allowedMimes.has(file.mimetype))) {
      cb(null, true);
    } else {
      cb(new Error("Format file tidak valid. Hanya file Excel (.xlsx atau .xls) yang diperbolehkan."));
    }
  },
});

function handleExcelUpload(req, res, next) {
  upload.single("file")(req, res, (err) => {
    if (err) {
      const msg =
        err.code === "LIMIT_FILE_SIZE"
          ? "Ukuran file Excel terlalu besar. Maksimal 2MB."
          : err.message || "Gagal memproses file upload.";
      return res.status(400).json({ success: false, error: msg });
    }
    return next();
  });
}

router.post("/upload", handleExcelUpload, controller.uploadExcel);
router.get("/pelanggan", controller.getPelanggan);
router.delete("/pelanggan/hapus-semua", controller.hapusSemua);

module.exports = router;
