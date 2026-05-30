const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    date: {
      type: Date,
      required: true,
      index: true,
    },
    checkIn: {
      type: Date,
      required: true,
    },
    checkOut: {
      type: Date,
      default: null,
    },
    duration: {
      type: Number, // in minutes, calculated on checkout
      default: null,
    },
    status: {
      type: String,
      enum: ["present", "checked-out"],
      default: "present",
    },
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

// Compound unique index: one entry per member per day
attendanceSchema.index({ member: 1, date: 1 }, { unique: true });

// Pre-save: normalize date to midnight
attendanceSchema.pre("save", function (next) {
  if (this.isNew) {
    const d = new Date(this.date);
    d.setHours(0, 0, 0, 0);
    this.date = d;
  }

  // Calculate duration on checkout
  if (this.checkOut && this.checkIn) {
    const diff = this.checkOut - this.checkIn;
    this.duration = Math.round(diff / 60000); // ms → minutes
  }
  next();
});

module.exports = mongoose.model("Attendance", attendanceSchema);
