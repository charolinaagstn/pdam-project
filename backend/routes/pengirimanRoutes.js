const express = require("express");
const router = express.Router();

const pengiriman = require("../controllers/pengirimanController");

router.post("/kirim", pengiriman.kirimPesan);

module.exports = router;