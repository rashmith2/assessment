const mongoose = require("mongoose");

const memberSubscriptionSchema = new mongoose.Schema(
  {
    member: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    plan: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MembershipPlan",
      required: true,
    },
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "expired", "cancelled", "pending"],
      default: "active",
      index: true,
    },
    paymentStatus: {
      type: String,
      enum: ["paid", "pending", "failed"],
      default: "paid",
    },
    amountPaid: {
      type: Number,
      required: true,
    },
    renewalHistory: [
      {
        renewedAt: { type: Date, default: Date.now },
        previousExpiry: Date,
        newExpiry: Date,
        amountPaid: Number,
        plan: { type: mongoose.Schema.Types.ObjectId, ref: "MembershipPlan" },
      },
    ],
    notes: {
      type: String,
    },
  },
  { timestamps: true }
);

// Auto-expire subscriptions
memberSubscriptionSchema.methods.checkAndUpdateStatus = async function () {
  if (this.expiryDate < new Date() && this.status === "active") {
    this.status = "expired";
    await this.save();
  }
};

module.exports = mongoose.model("MemberSubscription", memberSubscriptionSchema);
