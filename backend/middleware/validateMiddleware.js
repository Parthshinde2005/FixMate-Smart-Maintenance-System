const { validationResult } = require('express-validator');
const ApiError = require('../utils/apiError');

/**
 * Collects express-validator results and returns a clean 400 error payload.
 */
function handleValidation(req, _res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const formatted = result.array().map((err) => ({
    field: err.path || err.param,
    message: err.msg,
  }));

  return next(new ApiError(400, formatted[0].message, formatted));
}

module.exports = { handleValidation };
