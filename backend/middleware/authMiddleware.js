const jwt = require('jsonwebtoken');
const User = require('../models/User');
const ApiError = require('../utils/apiError');
const { extractToken } = require('../utils/token');

/**
 * Verifies the JWT from HttpOnly cookie (preferred) or Authorization Bearer header.
 * Loads the current active user from the database so revoked/deactivated accounts
 * are blocked immediately.
 */
async function protect(req, _res, next) {
  try {
    const token = extractToken(req);

    if (!token) {
      throw new ApiError(401, 'Authentication required. Please log in to continue.');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw new ApiError(401, 'Your session has expired. Please log in again.');
      }
      throw new ApiError(401, 'Invalid authentication token. Please log in again.');
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      throw new ApiError(401, 'User account no longer exists.');
    }

    if (!user.isActive) {
      throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = { protect };
