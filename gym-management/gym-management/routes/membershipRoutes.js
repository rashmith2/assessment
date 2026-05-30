const express = require("express");
const router = express.Router();
const {
  createPlan, getAllPlans, getPlanById, updatePlan, deletePlan,
  subscribe, renewSubscription, getMySubscription, getSubscriptionHistory, cancelSubscription,
} = require("../controllers/membershipController");
const { protect, authorize } = require("../middleware/auth");
const validate = require("../middleware/validate");
const { planValidator, subscribeValidator } = require("../validators/membershipValidator");

// Plan management (Admin)
router.post("/plans", protect, authorize("admin"), planValidator, validate, createPlan);
router.get("/plans", protect, getAllPlans);
router.get("/plans/:id", protect, getPlanById);
router.put("/plans/:id", protect, authorize("admin"), planValidator, validate, updatePlan);
router.delete("/plans/:id", protect, authorize("admin"), deletePlan);

// Subscription (Member)
router.post("/subscribe", protect, authorize("member"), subscribeValidator, validate, subscribe);
router.put("/renew", protect, authorize("member"), renewSubscription);
router.get("/my-subscription", protect, authorize("member"), getMySubscription);
router.get("/history", protect, authorize("member"), getSubscriptionHistory);
router.put("/cancel", protect, authorize("member"), cancelSubscription);

module.exports = router;
