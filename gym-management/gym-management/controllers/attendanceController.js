const Attendance = require("../models/Attendance");
const MemberSubscription = require("../models/MemberSubscription");
const { successResponse, errorResponse, paginatedResponse } = require("../utils/response");

// Helper: check if member has active subscription
const hasActiveSubscription = async (memberId) => {
  const sub = await MemberSubscription.findOne({
    member: memberId,
    status: "active",
    expiryDate: { $gt: new Date() },
  });
  return !!sub;
};

// @route POST /api/attendance/check-in  (Member)
const checkIn = async (req, res) => {
  try {
    const memberId = req.user._id;

    // Validate active subscription
    const isActive = await hasActiveSubscription(memberId);
    if (!isActive) {
      return errorResponse(res, 403, "No active subscription. Please renew to check in.");
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if already checked in today
    const existing = await Attendance.findOne({ member: memberId, date: today });
    if (existing) {
      return errorResponse(res, 409, "Already checked in for today.");
    }

    const attendance = await Attendance.create({
      member: memberId,
      date: today,
      checkIn: new Date(),
      status: "present",
    });

    return successResponse(res, 201, "Checked in successfully", { attendance });
  } catch (error) {
    if (error.code === 11000) return errorResponse(res, 409, "Already checked in for today.");
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/attendance/check-out  (Member)
const checkOut = async (req, res) => {
  try {
    const memberId = req.user._id;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await Attendance.findOne({
      member: memberId,
      date: today,
      status: "present",
    });

    if (!attendance) {
      return errorResponse(res, 404, "No active check-in found for today.");
    }

    attendance.checkOut = new Date();
    attendance.status = "checked-out";
    await attendance.save(); // duration calculated in pre-save hook

    return successResponse(res, 200, "Checked out successfully", { attendance });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/attendance/my-history  (Member)
const getMyAttendanceHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10, month, year } = req.query;
    const skip = (page - 1) * limit;

    const query = { member: req.user._id };
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      query.date = { $gte: start, $lte: end };
    }

    const [attendance, total] = await Promise.all([
      Attendance.find(query).skip(skip).limit(Number(limit)).sort({ date: -1 }),
      Attendance.countDocuments(query),
    ]);

    return paginatedResponse(res, attendance, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/attendance/monthly-report  (Member / Admin)
const getMonthlyReport = async (req, res) => {
  try {
    const memberId = req.user.role === "admin" ? req.query.memberId : req.user._id;
    const month = parseInt(req.query.month) || new Date().getMonth() + 1;
    const year = parseInt(req.query.year) || new Date().getFullYear();

    const start = new Date(year, month - 1, 1);
    const end = new Date(year, month, 0, 23, 59, 59);

    const report = await Attendance.aggregate([
      {
        $match: {
          member: memberId ? require("mongoose").Types.ObjectId.createFromHexString(String(memberId)) : req.user._id,
          date: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: null,
          totalPresent: { $sum: 1 },
          totalDuration: { $sum: { $ifNull: ["$duration", 0] } },
          avgDuration: { $avg: { $ifNull: ["$duration", 0] } },
          records: { $push: "$$ROOT" },
        },
      },
    ]);

    const daysInMonth = new Date(year, month, 0).getDate();
    const result = report[0] || { totalPresent: 0, totalDuration: 0, avgDuration: 0, records: [] };

    return successResponse(res, 200, "Monthly report generated", {
      month,
      year,
      daysInMonth,
      totalPresent: result.totalPresent,
      totalAbsent: daysInMonth - result.totalPresent,
      attendanceRate: ((result.totalPresent / daysInMonth) * 100).toFixed(2) + "%",
      totalDurationMinutes: result.totalDuration,
      avgDurationMinutes: Math.round(result.avgDuration),
      records: result.records,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/attendance/today  (Admin)
const getTodayAttendance = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    const [attendance, total] = await Promise.all([
      Attendance.find({ date: today })
        .populate("member", "name email phone")
        .skip(skip).limit(Number(limit))
        .sort({ checkIn: -1 }),
      Attendance.countDocuments({ date: today }),
    ]);

    return paginatedResponse(res, attendance, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/attendance/active-members  (Admin)
const getActiveMembers = async (req, res) => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const activeCheckins = await Attendance.find({
      date: today,
      status: "present",
      checkOut: null,
    }).populate("member", "name email phone");

    return successResponse(res, 200, "Active members fetched", {
      count: activeCheckins.length,
      members: activeCheckins,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/attendance/member/:memberId  (Admin / Trainer)
const getMemberAttendanceAdmin = async (req, res) => {
  try {
    const { memberId } = req.params;
    const { page = 1, limit = 10, month, year } = req.query;
    const skip = (page - 1) * limit;

    const query = { member: memberId };
    if (month && year) {
      const start = new Date(year, month - 1, 1);
      const end = new Date(year, month, 0);
      query.date = { $gte: start, $lte: end };
    }

    const [attendance, total] = await Promise.all([
      Attendance.find(query).skip(skip).limit(Number(limit)).sort({ date: -1 }),
      Attendance.countDocuments(query),
    ]);

    return paginatedResponse(res, attendance, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

module.exports = {
  checkIn, checkOut,
  getMyAttendanceHistory, getMonthlyReport,
  getTodayAttendance, getActiveMembers, getMemberAttendanceAdmin,
};
