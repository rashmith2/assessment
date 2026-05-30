const express = require("express");
const router = express.Router();
const { getProfile, updateProfile } = require("../controllers/memberController");
const { protect, authorize } = require("../middleware/auth");

router.get("/profile", protect, authorize("member"), getProfile);
router.put("/profile", protect, authorize("member"), updateProfile);

module.exports = router;
