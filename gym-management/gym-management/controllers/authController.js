const User = require("../models/User");
const { generateTokenPair, verifyRefreshToken } = require("../utils/jwt");
const { successResponse, errorResponse } = require("../utils/response");

// @route POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, role, phone, address, specialization, experience } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return errorResponse(res, 409, "Email already registered.");
    }

    const user = await User.create({
      name,
      email,
      password,
      role: role || "member",
      phone,
      address,
      specialization,
      experience,
    });

    const { accessToken, refreshToken } = generateTokenPair(user);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    return successResponse(res, 201, "Registration successful", {
      user,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password +refreshToken");
    if (!user) {
      return errorResponse(res, 401, "Invalid email or password.");
    }

    if (user.isBlocked) {
      return errorResponse(res, 403, "Account is blocked. Contact admin.");
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return errorResponse(res, 401, "Invalid email or password.");
    }

    const { accessToken, refreshToken } = generateTokenPair(user);
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    const userData = user.toJSON();

    return successResponse(res, 200, "Login successful", {
      user: userData,
      accessToken,
      refreshToken,
    });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route POST /api/auth/refresh-token
const refreshToken = async (req, res) => {
  try {
    const { refreshToken: token } = req.body;
    if (!token) return errorResponse(res, 401, "Refresh token required.");

    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.id).select("+refreshToken");

    if (!user || user.refreshToken !== token) {
      return errorResponse(res, 403, "Invalid or expired refresh token.");
    }

    const { accessToken, refreshToken: newRefreshToken } = generateTokenPair(user);
    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    return successResponse(res, 200, "Tokens refreshed", {
      accessToken,
      refreshToken: newRefreshToken,
    });
  } catch (error) {
    return errorResponse(res, 403, "Invalid refresh token.");
  }
};

// @route POST /api/auth/logout
const logout = async (req, res) => {
  try {
    req.user.refreshToken = null;
    await req.user.save({ validateBeforeSave: false });
    return successResponse(res, 200, "Logged out successfully.");
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route GET /api/auth/me
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).populate("assignedTrainer", "name email specialization");
    return successResponse(res, 200, "Profile fetched", { user });
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

// @route PUT /api/auth/change-password
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select("+password");

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) return errorResponse(res, 400, "Current password is incorrect.");

    user.password = newPassword;
    await user.save();

    return successResponse(res, 200, "Password changed successfully.");
  } catch (error) {
    return errorResponse(res, 500, error.message);
  }
};

module.exports = { register, login, refreshToken, logout, getMe, changePassword };
