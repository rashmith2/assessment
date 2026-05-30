const mongoose = require("mongoose");

const workoutSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Workout title is required"],
      trim: true,
    },
    exercises: [
      {
        name: {
          type: String,
          required: true,
          trim: true,
        },
        sets: {
          type: Number,
          min: 1,
        },
        reps: {
          type: Number,
          min: 1,
        },
        duration: {
          type: Number, // minutes
        },
        restTime: {
          type: Number, // seconds
          default: 60,
        },
        notes: String,
      },
    ],
    schedule: {
      days: [
        {
          type: String,
          enum: [
            "Monday",
            "Tuesday",
            "Wednesday",
            "Thursday",
            "Friday",
            "Saturday",
            "Sunday",
          ],
        },
      ],
      startTime: {
        type: String, // "HH:MM"
      },
      endTime: {
        type: String, // "HH:MM"
      },
      startDate: {
        type: Date,
        default: Date.now,
      },
      endDate: {
        type: Date,
      },
    },
    trainer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    difficultyLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced", "expert"],
      required: true,
      default: "beginner",
    },
    goal: {
      type: String,
      enum: [
        "weight-loss",
        "muscle-gain",
        "endurance",
        "flexibility",
        "general-fitness",
      ],
      default: "general-fitness",
    },
    status: {
      type: String,
      enum: ["active", "completed", "paused"],
      default: "active",
    },
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Workout", workoutSchema);
