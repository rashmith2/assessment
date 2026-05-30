const User = require("../models/User");
const Workout = require("../models/Workout");
const Attendance = require("../models/Attendance");
const { successResponse, errorResponse, paginatedResponse } = require("../utils/response");

// @route GET /api/trainers
const getAllTrainers = async (req, res) => {
  try {
    const { page = 1, limit = 10, search } = req.query;
    const skip = (page - 1) * limit;

    const query = { role: "trainer", isBlocked: false };
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { specialization: { $regex: search, $options: "i" } },
      ];
    }

    const [trainers, total] = await Promise.all([
      User.find(query)
        .select("-refreshToken")
        .skip(skip).limit(Number(limit))
        .sort({ name: 1 }),
      User.countDocuments(query),
    ]);

    return paginatedResponse(res, trainers, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/trainers/:id
const getTrainerById = async (req, res) => {
  try {
    const trainer = await User.findOne({ _id: req.params.id, role: "trainer" })
      .populate("assignedMembers", "name email phone");

    if (!trainer) return errorResponse(res, 404, "Trainer not found.");
    return successResponse(res, 200, "Trainer fetched", { trainer });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/trainers/my-members  (Trainer only)
const getMyMembers = async (req, res) => {
  try {
    const trainer = await User.findById(req.user._id)
      .populate("assignedMembers", "name email phone createdAt");

    return successResponse(res, 200, "Assigned members fetched", {
      members: trainer.assignedMembers,
      count: trainer.assignedMembers.length,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route POST /api/trainers/assign-member  (Admin only)
const assignMemberToTrainer = async (req, res) => {
  try {
    const { trainerId, memberId } = req.body;

    const trainer = await User.findOne({ _id: trainerId, role: "trainer" });
    if (!trainer) return errorResponse(res, 404, "Trainer not found.");

    const member = await User.findOne({ _id: memberId, role: "member" });
    if (!member) return errorResponse(res, 404, "Member not found.");

    // Remove from previous trainer if any
    if (member.assignedTrainer) {
      await User.findByIdAndUpdate(member.assignedTrainer, {
        $pull: { assignedMembers: memberId },
      });
    }

    // Assign to new trainer
    await User.findByIdAndUpdate(trainerId, {
      $addToSet: { assignedMembers: memberId },
    });

    member.assignedTrainer = trainerId;
    await member.save({ validateBeforeSave: false });

    return successResponse(res, 200, "Member assigned to trainer successfully.");
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route DELETE /api/trainers/unassign-member  (Admin only)
const unassignMember = async (req, res) => {
  try {
    const { trainerId, memberId } = req.body;

    await User.findByIdAndUpdate(trainerId, { $pull: { assignedMembers: memberId } });
    await User.findByIdAndUpdate(memberId, { $set: { assignedTrainer: null } });

    return successResponse(res, 200, "Member unassigned successfully.");
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/trainers/member-attendance/:memberId  (Trainer only)
const getMemberAttendance = async (req, res) => {
  try {
    const { memberId } = req.params;
    const { month, year } = req.query;

    // Verify member is assigned to this trainer
    const trainer = await User.findById(req.user._id);
    if (!trainer.assignedMembers.includes(memberId)) {
      return errorResponse(res, 403, "This member is not assigned to you.");
    }

    const query = { member: memberId };
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      query.date = { $gte: start, $lte: end };
    }

    const attendance = await Attendance.find(query).sort({ date: -1 });
    return successResponse(res, 200, "Member attendance fetched", {
      attendance,
      count: attendance.length,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/trainers/profile  (Trainer updates their own profile)
const updateTrainerProfile = async (req, res) => {
  try {
    const allowedFields = ["name", "phone", "address", "specialization", "experience"];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const trainer = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true, runValidators: true,
    });

    return successResponse(res, 200, "Profile updated", { trainer });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

module.exports = {
  getAllTrainers, getTrainerById, getMyMembers,
  assignMemberToTrainer, unassignMember,
  getMemberAttendance, updateTrainerProfile,
};
