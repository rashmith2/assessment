require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");
const MembershipPlan = require("../models/MembershipPlan");
const MemberSubscription = require("../models/MemberSubscription");

const seed = async () => {
  await connectDB();

  // Clear existing data
  await User.deleteMany({});
  await MembershipPlan.deleteMany({});
  await MemberSubscription.deleteMany({});

  console.log("Cleared existing data...");

  // Create Admin
  const admin = await User.create({
    name: "Admin User",
    email: "admin@gym.com",
    password: "admin123",
    role: "admin",
    phone: "9876543210",
  });

  // Create Trainers
  const trainer1 = await User.create({
    name: "Rahul Sharma",
    email: "rahul@gym.com",
    password: "trainer123",
    role: "trainer",
    phone: "9876543211",
    specialization: "Strength Training",
    experience: 5,
  });

  const trainer2 = await User.create({
    name: "Priya Patel",
    email: "priya@gym.com",
    password: "trainer123",
    role: "trainer",
    phone: "9876543212",
    specialization: "Yoga & Flexibility",
    experience: 3,
  });

  // Create Members
  const member1 = await User.create({
    name: "Amit Kumar",
    email: "amit@example.com",
    password: "member123",
    role: "member",
    phone: "9876543213",
  });

  const member2 = await User.create({
    name: "Sneha Reddy",
    email: "sneha@example.com",
    password: "member123",
    role: "member",
    phone: "9876543214",
  });

  // Create Membership Plans
  const basicPlan = await MembershipPlan.create({
    planName: "Basic",
    price: { amount: 999, currency: "INR", billingCycle: "monthly" },
    duration: { value: 1, unit: "months" },
    features: ["Gym access", "Locker facility", "Basic equipment"],
    status: "active",
    description: "Perfect for beginners",
  });

  const premiumPlan = await MembershipPlan.create({
    planName: "Premium",
    price: { amount: 2499, currency: "INR", billingCycle: "monthly" },
    duration: { value: 3, unit: "months" },
    features: [
      "Gym access",
      "Trainer sessions (4/month)",
      "Locker facility",
      "All equipment",
      "Diet consultation",
    ],
    status: "active",
    description: "Best value for money",
  });

  const annualPlan = await MembershipPlan.create({
    planName: "Annual Elite",
    price: { amount: 8999, currency: "INR", billingCycle: "yearly" },
    duration: { value: 1, unit: "years" },
    features: [
      "Unlimited gym access",
      "Unlimited trainer sessions",
      "Personal locker",
      "All equipment",
      "Diet & nutrition plan",
      "Sauna access",
    ],
    status: "active",
    description: "Complete fitness transformation",
  });

  // Subscribe members
  const expiry1 = new Date();
  expiry1.setMonth(expiry1.getMonth() + 1);

  await MemberSubscription.create({
    member: member1._id,
    plan: basicPlan._id,
    startDate: new Date(),
    expiryDate: expiry1,
    amountPaid: 999,
    status: "active",
  });

  const expiry2 = new Date();
  expiry2.setMonth(expiry2.getMonth() + 3);

  await MemberSubscription.create({
    member: member2._id,
    plan: premiumPlan._id,
    startDate: new Date(),
    expiryDate: expiry2,
    amountPaid: 2499,
    status: "active",
  });

  // Assign trainer to member
  await User.findByIdAndUpdate(trainer1._id, {
    $push: { assignedMembers: member1._id },
  });
  await User.findByIdAndUpdate(member1._id, {
    assignedTrainer: trainer1._id,
  });

  console.log("\n✅ Seed data created successfully!\n");
  console.log("=== LOGIN CREDENTIALS ===");
  console.log("Admin:   admin@gym.com     / admin123");
  console.log("Trainer: rahul@gym.com     / trainer123");
  console.log("Trainer: priya@gym.com     / trainer123");
  console.log("Member:  amit@example.com  / member123");
  console.log("Member:  sneha@example.com / member123");
  console.log("=========================\n");

  process.exit(0);
};

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
