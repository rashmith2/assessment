const { body } = require("express-validator");

const workoutValidator = [
  body("title")
    .trim()
    .notEmpty().withMessage("Workout title is required"),

  body("memberId")
    .notEmpty().withMessage("Member ID is required")
    .isMongoId().withMessage("Invalid member ID"),

  body("difficultyLevel")
    .notEmpty().withMessage("Difficulty level is required")
    .isIn(["beginner", "intermediate", "advanced", "expert"])
    .withMessage("Invalid difficulty level"),

  body("exercises")
    .optional()
    .isArray().withMessage("Exercises must be an array"),

  body("exercises.*.name")
    .if(body("exercises").exists())
    .notEmpty().withMessage("Exercise name is required"),

  body("schedule.days")
    .optional()
    .isArray().withMessage("Schedule days must be an array"),

  body("goal")
    .optional()
    .isIn(["weight-loss", "muscle-gain", "endurance", "flexibility", "general-fitness"])
    .withMessage("Invalid goal"),
];

module.exports = { workoutValidator };
