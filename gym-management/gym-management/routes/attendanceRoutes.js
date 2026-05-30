const express = require("express");
const router = express.Router();
const {
  checkIn, checkOut,
  getMyAttendanceHistory, getMonthlyReport,
  getTodayAttendance, getActiveMembers, getMemberAttendanceAdmin,
} = require("../controllers/attendanceController");
const { protect, authorize } = require("../middleware/auth");

// Member
router.post("/check-in", protect, authorize("member"), checkIn);
router.put("/check-out", protect, authorize("member"), checkOut);
router.get("/my-history", protect, authorize("member"), getMyAttendanceHistory);
router.get("/monthly-report", protect, getMonthlyReport);

// Admin
router.get("/today", protect, authorize("admin"), getTodayAttendance);
router.get("/active-members", protect, authorize("admin"), getActiveMembers);
router.get("/member/:memberId", protect, authorize("admin", "trainer"), getMemberAttendanceAdmin);

module.exports = router;
