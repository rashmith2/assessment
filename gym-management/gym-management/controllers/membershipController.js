const MembershipPlan = require("../models/MembershipPlan");
const MemberSubscription = require("../models/MemberSubscription");
const { successResponse, errorResponse, paginatedResponse } = require("../utils/response");

// ============ PLAN MANAGEMENT (Admin) ============

// @route POST /api/memberships/plans
const createPlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.create(req.body);
    return successResponse(res, 201, "Membership plan created", { plan });
  } catch (error) {
    if (error.code === 11000) return errorResponse(res, 409, "Plan name already exists.");
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/memberships/plans
const getAllPlans = async (req, res) => {
  try {
    const { status = "active", page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const query = {};
    if (status !== "all") query.status = status;

    const [plans, total] = await Promise.all([
      MembershipPlan.find(query).skip(skip).limit(Number(limit)).sort({ createdAt: -1 }),
      MembershipPlan.countDocuments(query),
    ]);

    return paginatedResponse(res, plans, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/memberships/plans/:id
const getPlanById = async (req, res) => {
  try {
    const plan = await MembershipPlan.findById(req.params.id);
    if (!plan) return errorResponse(res, 404, "Plan not found.");
    return successResponse(res, 200, "Plan fetched", { plan });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/memberships/plans/:id
const updatePlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.findByIdAndUpdate(req.params.id, req.body, {
      new: true, runValidators: true,
    });
    if (!plan) return errorResponse(res, 404, "Plan not found.");
    return successResponse(res, 200, "Plan updated", { plan });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route DELETE /api/memberships/plans/:id
const deletePlan = async (req, res) => {
  try {
    const plan = await MembershipPlan.findByIdAndUpdate(
      req.params.id, { status: "archived" }, { new: true }
    );
    if (!plan) return errorResponse(res, 404, "Plan not found.");
    return successResponse(res, 200, "Plan archived successfully.");
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// ============ SUBSCRIPTION MANAGEMENT (Member) ============

// @route POST /api/memberships/subscribe
const subscribe = async (req, res) => {
  try {
    const { planId, startDate } = req.body;
    const memberId = req.user._id;

    const plan = await MembershipPlan.findById(planId);
    if (!plan) return errorResponse(res, 404, "Plan not found.");
    if (plan.status !== "active") return errorResponse(res, 400, "This plan is not available.");

    // Check if already has active subscription
    const existingActiveSub = await MemberSubscription.findOne({
      member: memberId, status: "active",
    });
    if (existingActiveSub) {
      return errorResponse(res, 409, "You already have an active subscription. Please renew or cancel first.");
    }

    // Calculate expiry
    const start = startDate ? new Date(startDate) : new Date();
    const expiry = new Date(start);
    const { value, unit } = plan.duration;

    if (unit === "days") expiry.setDate(expiry.getDate() + value);
    else if (unit === "months") expiry.setMonth(expiry.getMonth() + value);
    else if (unit === "years") expiry.setFullYear(expiry.getFullYear() + value);

    const subscription = await MemberSubscription.create({
      member: memberId,
      plan: planId,
      startDate: start,
      expiryDate: expiry,
      amountPaid: plan.price.amount,
      status: "active",
    });

    await subscription.populate("plan");
    return successResponse(res, 201, "Subscribed successfully", { subscription });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/memberships/renew
const renewSubscription = async (req, res) => {
  try {
    const { planId } = req.body;
    const memberId = req.user._id;

    let subscription = await MemberSubscription.findOne({
      member: memberId,
      status: { $in: ["active", "expired"] },
    }).sort({ createdAt: -1 });

    if (!subscription) return errorResponse(res, 404, "No subscription found to renew.");

    const plan = await MembershipPlan.findById(planId || subscription.plan);
    if (!plan || plan.status !== "active") return errorResponse(res, 400, "Plan not available.");

    const previousExpiry = subscription.expiryDate;
    const newStart = subscription.status === "active" ? subscription.expiryDate : new Date();
    const newExpiry = new Date(newStart);

    const { value, unit } = plan.duration;
    if (unit === "days") newExpiry.setDate(newExpiry.getDate() + value);
    else if (unit === "months") newExpiry.setMonth(newExpiry.getMonth() + value);
    else if (unit === "years") newExpiry.setFullYear(newExpiry.getFullYear() + value);

    subscription.renewalHistory.push({
      renewedAt: new Date(),
      previousExpiry,
      newExpiry,
      amountPaid: plan.price.amount,
      plan: plan._id,
    });

    subscription.plan = plan._id;
    subscription.expiryDate = newExpiry;
    subscription.status = "active";
    subscription.amountPaid += plan.price.amount;

    await subscription.save();
    await subscription.populate("plan");

    return successResponse(res, 200, "Subscription renewed successfully", { subscription });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/memberships/my-subscription
const getMySubscription = async (req, res) => {
  try {
    const subscription = await MemberSubscription.findOne({
      member: req.user._id,
      status: { $in: ["active", "pending"] },
    }).populate("plan").sort({ createdAt: -1 });

    if (!subscription) return errorResponse(res, 404, "No active subscription found.");

    // Auto-check expiry
    await subscription.checkAndUpdateStatus();
    await subscription.populate("plan");

    return successResponse(res, 200, "Subscription fetched", { subscription });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/memberships/history
const getSubscriptionHistory = async (req, res) => {
  try {
    const { page = 1, limit = 10 } = req.query;
    const skip = (page - 1) * limit;

    const [subscriptions, total] = await Promise.all([
      MemberSubscription.find({ member: req.user._id })
        .populate("plan")
        .skip(skip).limit(Number(limit))
        .sort({ createdAt: -1 }),
      MemberSubscription.countDocuments({ member: req.user._id }),
    ]);

    return paginatedResponse(res, subscriptions, total, page, limit);
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/memberships/cancel
const cancelSubscription = async (req, res) => {
  try {
    const subscription = await MemberSubscription.findOneAndUpdate(
      { member: req.user._id, status: "active" },
      { status: "cancelled" },
      { new: true }
    );
    if (!subscription) return errorResponse(res, 404, "No active subscription found.");
    return successResponse(res, 200, "Subscription cancelled.", { subscription });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

module.exports = {
  createPlan, getAllPlans, getPlanById, updatePlan, deletePlan,
  subscribe, renewSubscription, getMySubscription, getSubscriptionHistory, cancelSubscription,
};
