const Workout = require("../models/Workout");
const User = require("../models/User");
const { successResponse, errorResponse, paginatedResponse } = require("../utils/response");

// @route POST /api/workouts  (Trainer only)
const createWorkout = async (req, res) => {
  try {
    const { memberId, ...workoutData } = req.body;

    // Verify member belongs to this trainer
    const trainer = await User.findById(req.user._id);
    if (!trainer.assignedMembers.map(String).includes(String(memberId))) {
      return errorResponse(res, 403, "This member is not assigned to you.");
    }

    const workout = await Workout.create({
      ...workoutData,
      trainer: req.user._id,
      member: memberId,
    });

    await workout.populate("member", "name email");
    return successResponse(res, 201, "Workout plan created", { workout });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/workouts  (Trainer gets their workouts)
const getTrainerWorkouts = async (req, res) => {
  try {
    const { page = 1, limit = 10, memberId, status } = req.query;
    const skip = (page - 1) * limit;

    const query = { trainer: req.user._id };
    if (memberId) query.member = memberId;
    if (status) query.status = status;

    const [workouts, total] = await Promise.all([
      Workout.find(query)
        .populate("member", "name email")
        .skip(skip).limit(Number(limit))
        .sort({ createdAt: -1 }),
      Workout.countDocuments(query),
    ]);

    return paginatedResponse(res, workouts, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/workouts/my-workouts  (Member gets their workouts)
const getMemberWorkouts = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    const skip = (page - 1) * limit;

    const query = { member: req.user._id };
    if (status) query.status = status;

    const [workouts, total] = await Promise.all([
      Workout.find(query)
        .populate("trainer", "name email specialization")
        .skip(skip).limit(Number(limit))
        .sort({ createdAt: -1 }),
      Workout.countDocuments(query),
    ]);

    return paginatedResponse(res, workouts, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/workouts/:id
const getWorkoutById = async (req, res) => {
  try {
    const workout = await Workout.findById(req.params.id)
      .populate("trainer", "name email specialization")
      .populate("member", "name email");

    if (!workout) return errorResponse(res, 404, "Workout not found.");

    // Access control: trainer, admin, or the member
    if (
      req.user.role === "member" &&
      String(workout.member._id) !== String(req.user._id)
    ) {
      return errorResponse(res, 403, "Access denied.");
    }

    if (
      req.user.role === "trainer" &&
      String(workout.trainer._id) !== String(req.user._id)
    ) {
      return errorResponse(res, 403, "Access denied.");
    }

    return successResponse(res, 200, "Workout fetched", { workout });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/workouts/:id  (Trainer only)
const updateWorkout = async (req, res) => {
  try {
    const workout = await Workout.findOne({
      _id: req.params.id,
      trainer: req.user._id,
    });
    if (!workout) return errorResponse(res, 404, "Workout not found or not authorized.");

    const { memberId, ...updates } = req.body;
    Object.assign(workout, updates);
    await workout.save();

    await workout.populate("member", "name email");
    return successResponse(res, 200, "Workout updated", { workout });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route DELETE /api/workouts/:id  (Trainer only)
const deleteWorkout = async (req, res) => {
  try {
    const workout = await Workout.findOneAndDelete({
      _id: req.params.id,
      trainer: req.user._id,
    });
    if (!workout) return errorResponse(res, 404, "Workout not found or not authorized.");
    return successResponse(res, 200, "Workout deleted.");
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/workouts/all  (Admin only)
const getAllWorkouts = async (req, res) => {
  try {
    const { page = 1, limit = 10, trainerId, memberId } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (trainerId) query.trainer = trainerId;
    if (memberId) query.member = memberId;

    const [workouts, total] = await Promise.all([
      Workout.find(query)
        .populate("trainer", "name email")
        .populate("member", "name email")
        .skip(skip).limit(Number(limit))
        .sort({ createdAt: -1 }),
      Workout.countDocuments(query),
    ]);

    return paginatedResponse(res, workouts, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

module.exports = {
  createWorkout, getTrainerWorkouts, getMemberWorkouts,
  getWorkoutById, updateWorkout, deleteWorkout, getAllWorkouts,
};
