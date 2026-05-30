const express = require("express");
const router = express.Router();
const {
  getAllTrainers, getTrainerById, getMyMembers,
  assignMemberToTrainer, unassignMember,
  getMemberAttendance, updateTrainerProfile,
} = require("../controllers/trainerController");
const { protect, authorize } = require("../middleware/auth");

router.get("/", protect, getAllTrainers);
router.get("/my-members", protect, authorize("trainer"), getMyMembers);
router.get("/member-attendance/:memberId", protect, authorize("trainer"), getMemberAttendance);
router.put("/profile", protect, authorize("trainer"), updateTrainerProfile);
router.get("/:id", protect, getTrainerById);

// Admin only
router.post("/assign-member", protect, authorize("admin"), assignMemberToTrainer);
router.delete("/unassign-member", protect, authorize("admin"), unassignMember);

module.exports = router;
