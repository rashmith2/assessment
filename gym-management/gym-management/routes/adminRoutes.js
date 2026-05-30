const express = require("express");
const router = express.Router();
const {
  getDashboard, getAllUsers, getUserById,
  blockUser, unblockUser, deleteUser, updateUser,
  getAllSubscriptions,
  getAttendanceReport, getSubscriptionReport, getExpiringMemberships,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/auth");

// All admin routes protected
router.use(protect, authorize("admin"));

router.get("/dashboard", getDashboard);

// User management
router.get("/users", getAllUsers);
router.get("/users/:id", getUserById);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);
router.put("/users/:id/block", blockUser);
router.put("/users/:id/unblock", unblockUser);

// Subscription management
router.get("/subscriptions", getAllSubscriptions);

// Reports & Analytics
router.get("/reports/attendance", getAttendanceReport);
router.get("/reports/subscriptions", getSubscriptionReport);
router.get("/reports/expiring-memberships", getExpiringMemberships);

module.exports = router;
