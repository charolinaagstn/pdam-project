const express = require("express");
const router = express.Router();
const multer = require("multer");

const controller = require("../controllers/pelangganController");

const upload = multer({ dest: "uploads/" });

router.post("/upload", upload.single("file"), controller.uploadExcel);
router.get("/kirim", controller.kirimPesan);

module.exports = router;