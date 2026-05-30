const express = require("express");
const router = express.Router();
const {
  register, login, refreshToken, logout, getMe, changePassword,
} = require("../controllers/authController");
const { protect } = require("../middleware/auth");
const validate = require("../middleware/validate");
const {
  registerValidator, loginValidator, changePasswordValidator,
} = require("../validators/authValidator");

router.post("/register", registerValidator, validate, register);
router.post("/login", loginValidator, validate, login);
router.post("/refresh-token", refreshToken);
router.post("/logout", protect, logout);
router.get("/me", protect, getMe);
router.put("/change-password", protect, changePasswordValidator, validate, changePassword);

module.exports = router;
