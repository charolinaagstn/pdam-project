const express = require("express");
const router = express.Router();

const pengiriman = require("../controllers/pengirimanController");

router.get("/pengiriman", pengiriman.getRiwayatPengiriman);
router.post("/kirim", pengiriman.kirimPesan);
router.post("/stop", pengiriman.stopPengiriman);

module.exports = router;
