const User = require("../models/User");
const MemberSubscription = require("../models/MemberSubscription");
const Attendance = require("../models/Attendance");
const MembershipPlan = require("../models/MembershipPlan");
const { successResponse, errorResponse, paginatedResponse } = require("../utils/response");
const mongoose = require("mongoose");

// @route GET /api/admin/dashboard
const getDashboard = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalMembers,
      totalTrainers,
      activeSubscriptions,
      expiredSubscriptions,
      todayAttendance,
      totalRevenue,
    ] = await Promise.all([
      User.countDocuments({ role: "member", isBlocked: false }),
      User.countDocuments({ role: "trainer", isBlocked: false }),
      MemberSubscription.countDocuments({ status: "active" }),
      MemberSubscription.countDocuments({ status: "expired" }),
      Attendance.countDocuments({ date: today }),
      MemberSubscription.aggregate([
        { $group: { _id: null, total: { $sum: "$amountPaid" } } },
      ]),
    ]);

    return successResponse(res, 200, "Dashboard data fetched", {
      totalMembers,
      totalTrainers,
      activeSubscriptions,
      expiredSubscriptions,
      todayAttendance,
      totalRevenue: totalRevenue[0]?.total || 0,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/admin/users
const getAllUsers = async (req, res) => {
  try {
    const { role, page = 1, limit = 10, search, isBlocked } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (role) query.role = role;
    if (isBlocked !== undefined) query.isBlocked = isBlocked === "true";
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(query)
        .select("-password -refreshToken")
        .populate("assignedTrainer", "name email")
        .skip(skip).limit(Number(limit))
        .sort({ createdAt: -1 }),
      User.countDocuments(query),
    ]);

    return paginatedResponse(res, users, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/admin/users/:id
const getUserById = async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select("-password -refreshToken")
      .populate("assignedTrainer", "name email specialization")
      .populate("assignedMembers", "name email");

    if (!user) return errorResponse(res, 404, "User not found.");
    return successResponse(res, 200, "User fetched", { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/admin/users/:id/block
const blockUser = async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return errorResponse(res, 400, "Cannot block yourself.");
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: true },
      { new: true }
    );
    if (!user) return errorResponse(res, 404, "User not found.");
    return successResponse(res, 200, `User ${user.name} blocked successfully.`, { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/admin/users/:id/unblock
const unblockUser = async (req, res) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isBlocked: false },
      { new: true }
    );
    if (!user) return errorResponse(res, 404, "User not found.");
    return successResponse(res, 200, `User ${user.name} unblocked successfully.`, { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route DELETE /api/admin/users/:id
const deleteUser = async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return errorResponse(res, 400, "Cannot delete yourself.");
    }

    const user = await User.findByIdAndDelete(req.params.id);
    if (!user) return errorResponse(res, 404, "User not found.");
    return successResponse(res, 200, "User deleted successfully.");
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/admin/subscriptions
const getAllSubscriptions = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (status) query.status = status;

    const [subscriptions, total] = await Promise.all([
      MemberSubscription.find(query)
        .populate("member", "name email phone")
        .populate("plan", "planName price duration")
        .skip(skip).limit(Number(limit))
        .sort({ createdAt: -1 }),
      MemberSubscription.countDocuments(query),
    ]);

    return paginatedResponse(res, subscriptions, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/admin/reports/attendance
const getAttendanceReport = async (req, res) => {
  try {
    const { month, year } = req.query;
    const m = parseInt(month) || new Date().getMonth() + 1;
    const y = parseInt(year) || new Date().getFullYear();

    const start = new Date(y, m - 1, 1);
    const end = new Date(y, m, 0, 23, 59, 59);

    const report = await Attendance.aggregate([
      { $match: { date: { $gte: start, $lte: end } } },
      {
        $group: {
          _id: "$member",
          totalDays: { $sum: 1 },
          totalDuration: { $sum: { $ifNull: ["$duration", 0] } },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "member",
        },
      },
      { $unwind: "$member" },
      {
        $project: {
          "member.name": 1,
          "member.email": 1,
          totalDays: 1,
          totalDuration: 1,
        },
      },
      { $sort: { totalDays: -1 } },
    ]);

    return successResponse(res, 200, "Attendance report generated", {
      month: m, year: y, totalMembers: report.length, report,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/admin/reports/subscriptions
const getSubscriptionReport = async (req, res) => {
  try {
    const report = await MemberSubscription.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalRevenue: { $sum: "$amountPaid" },
        },
      },
    ]);

    const planReport = await MemberSubscription.aggregate([
      {
        $group: {
          _id: "$plan",
          subscribers: { $sum: 1 },
          totalRevenue: { $sum: "$amountPaid" },
        },
      },
      {
        $lookup: {
          from: "membershipplans",
          localField: "_id",
          foreignField: "_id",
          as: "plan",
        },
      },
      { $unwind: "$plan" },
      {
        $project: {
          "plan.planName": 1,
          "plan.price": 1,
          subscribers: 1,
          totalRevenue: 1,
        },
      },
    ]);

    return successResponse(res, 200, "Subscription report generated", {
      byStatus: report,
      byPlan: planReport,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/admin/reports/expiring-memberships
const getExpiringMemberships = async (req, res) => {
  try {
    const days = parseInt(req.query.days) || 7;
    const now = new Date();
    const future = new Date();
    future.setDate(future.getDate() + days);

    const expiring = await MemberSubscription.find({
      status: "active",
      expiryDate: { $gte: now, $lte: future },
    })
      .populate("member", "name email phone")
      .populate("plan", "planName")
      .sort({ expiryDate: 1 });

    return successResponse(res, 200, `Memberships expiring in ${days} days`, {
      count: expiring.length,
      memberships: expiring,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/admin/users/:id
const updateUser = async (req, res) => {
  try {
    const allowedFields = ["name", "phone", "address", "specialization", "experience", "role"];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.params.id, updates, {
      new: true, runValidators: true,
    }).select("-password -refreshToken");

    if (!user) return errorResponse(res, 404, "User not found.");
    return successResponse(res, 200, "User updated", { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

module.exports = {
  getDashboard, getAllUsers, getUserById,
  blockUser, unblockUser, deleteUser, updateUser,
  getAllSubscriptions,
  getAttendanceReport, getSubscriptionReport, getExpiringMemberships,
};
