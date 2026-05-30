const express = require("express");
const router = express.Router();
const {
  createWorkout, getTrainerWorkouts, getMemberWorkouts,
  getWorkoutById, updateWorkout, deleteWorkout, getAllWorkouts,
} = require("../controllers/workoutController");
const { protect, authorize } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { workoutValidator } = require("../validators/workoutValidator");

// Admin
router.get("/all", protect, authorize("admin"), getAllWorkouts);

// Trainer
router.post("/", protect, authorize("trainer"), workoutValidator, validate, createWorkout);
router.get("/trainer", protect, authorize("trainer"), getTrainerWorkouts);
router.put("/:id", protect, authorize("trainer"), updateWorkout);
router.delete("/:id", protect, authorize("trainer"), deleteWorkout);

// Member
router.get("/my-workouts", protect, authorize("member"), getMemberWorkouts);

// Shared (trainer + member + admin)
router.get("/:id", protect, getWorkoutById);

module.exports = router;
