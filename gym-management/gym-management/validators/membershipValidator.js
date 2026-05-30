const { body } = require("express-validator");

const planValidator = [
  body("planName")
    .trim()
    .notEmpty().withMessage("Plan name is required"),

  body("price.amount")
    .notEmpty().withMessage("Price amount is required")
    .isFloat({ min: 0 }).withMessage("Price must be a positive number"),

  body("price.billingCycle")
    .optional()
    .isIn(["monthly", "quarterly", "half-yearly", "yearly"])
    .withMessage("Invalid billing cycle"),

  body("duration.value")
    .notEmpty().withMessage("Duration value is required")
    .isInt({ min: 1 }).withMessage("Duration must be a positive integer"),

  body("duration.unit")
    .optional()
    .isIn(["days", "months", "years"]).withMessage("Invalid duration unit"),

  body("features")
    .optional()
    .isArray().withMessage("Features must be an array"),

  body("status")
    .optional()
    .isIn(["active", "inactive", "archived"]).withMessage("Invalid status"),
];

const subscribeValidator = [
  body("planId")
    .notEmpty().withMessage("Plan ID is required")
    .isMongoId().withMessage("Invalid plan ID"),

  body("startDate")
    .optional()
    .isISO8601().withMessage("Invalid start date format"),
];

module.exports = { planValidator, subscribeValidator };
