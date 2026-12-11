const express = require("express");
const router = express.Router();

const pengiriman = require("../controllers/pengirimanController");

router.get("/pengiriman", pengiriman.getRiwayatPengiriman);
router.get("/whatsapp/status", pengiriman.getWhatsAppStatus);
router.post("/whatsapp/reconnect", pengiriman.reconnectWhatsApp);
router.post("/kirim", pengiriman.kirimPesan);
router.post("/stop", pengiriman.stopPengiriman);

module.exports = router;
