const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { ROLES } = require('../utils/constants');
const { signToken, setAuthCookie, clearAuthCookie } = require('../utils/token');

/**
 * POST /api/auth/register
 * Public registration ALWAYS assigns role='user' to prevent privilege escalation.
 */
async function register(req, res, next) {
  try {
    const { name, email, password, phone, unit } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      throw new ApiError(409, 'An account with this email address already exists.');
    }

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role: ROLES.USER, // Strictly enforced server-side
      phone: phone || '',
      unit: unit || '',
      isActive: true,
    });

    const token = signToken(user);
    setAuthCookie(res, token);

    res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      data: {
        user: user.toJSON(),
        token,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
    if (!user) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      throw new ApiError(401, 'Invalid email or password.');
    }

    if (!user.isActive) {
      throw new ApiError(
        403,
        'Your account has been deactivated. Please contact the administrator.'
      );
    }

    const token = signToken(user);
    setAuthCookie(res, token);

    res.status(200).json({
      success: true,
      message: 'Logged in successfully.',
      data: {
        user: user.toJSON(),
        token,
      },
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(_req, res) {
  clearAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  res.status(200).json({
    success: true,
    data: {
      user: req.user.toJSON(),
    },
  });
}

/**
 * PATCH /api/auth/me
 * Allows a logged-in user to update safe profile fields only.
 */
async function updateMe(req, res, next) {
  try {
    const allowedUpdates = {};
    if (typeof req.body.name === 'string') allowedUpdates.name = req.body.name.trim();
    if (typeof req.body.phone === 'string') allowedUpdates.phone = req.body.phone.trim();
    if (typeof req.body.unit === 'string') allowedUpdates.unit = req.body.unit.trim();

    const updated = await User.findByIdAndUpdate(
      req.user._id,
      { $set: allowedUpdates },
      { new: true, runValidators: true }
    );

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: {
        user: updated.toJSON(),
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, logout, getMe, updateMe };
