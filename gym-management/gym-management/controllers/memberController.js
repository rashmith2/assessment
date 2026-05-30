const User = require("../models/User");
const MemberSubscription = require("../models/MemberSubscription");
const { successResponse, errorResponse } = require("../utils/response");

// @route GET /api/members/profile  (Member)
const getProfile = async (req, res) => {
  try {
    const member = await User.findById(req.user._id)
      .populate("assignedTrainer", "name email specialization experience phone");

    const subscription = await MemberSubscription.findOne({
      member: req.user._id,
      status: "active",
    }).populate("plan", "planName price duration features");

    return successResponse(res, 200, "Profile fetched", { member, subscription });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/members/profile  (Member updates own profile)
const updateProfile = async (req, res) => {
  try {
    const allowedFields = ["name", "phone", "address", "profileImage"];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const member = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true, runValidators: true,
    }).select("-password -refreshToken");

    return successResponse(res, 200, "Profile updated", { member });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

module.exports = { getProfile, updateProfile };
