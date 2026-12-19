const { body, param } = require('express-validator');
const {
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} = require('../utils/constants');

const assignTechnicianValidator = [
  param('id').isMongoId().withMessage('Invalid complaint ID.'),
  body('technicianId')
    .notEmpty()
    .withMessage('Technician ID is required.')
    .isMongoId()
    .withMessage('Invalid technician ID.'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Note cannot exceed 500 characters.'),
];

const updatePriorityValidator = [
  param('id').isMongoId().withMessage('Invalid complaint ID.'),
  body('priority')
    .notEmpty()
    .withMessage('Priority is required.')
    .isIn(COMPLAINT_PRIORITIES)
    .withMessage(`Priority must be one of: ${COMPLAINT_PRIORITIES.join(', ')}`),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Note cannot exceed 500 characters.'),
];

const adminUpdateStatusValidator = [
  param('id').isMongoId().withMessage('Invalid complaint ID.'),
  body('status')
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(COMPLAINT_STATUSES)
    .withMessage(`Status must be one of: ${COMPLAINT_STATUSES.join(', ')}`),
  body('resolutionNotes')
    .optional()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Resolution notes cannot exceed 2000 characters.'),
  body('note')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Note cannot exceed 500 characters.'),
];

const createTechnicianValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Technician name is required.')
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Temporary password is required.')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long.')
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain at least one letter.')
    .matches(/\d/)
    .withMessage('Password must contain at least one number.'),
  body('specialization')
    .optional()
    .trim()
    .isLength({ max: 60 })
    .withMessage('Specialization cannot exceed 60 characters.'),
  body('phone')
    .optional()
    .trim()
    .isLength({ max: 20 })
    .withMessage('Phone number cannot exceed 20 characters.'),
];

const updateTechnicianStatusValidator = [
  param('id').isMongoId().withMessage('Invalid technician ID.'),
  body('isActive')
    .isBoolean()
    .withMessage('isActive must be a boolean value.'),
];

module.exports = {
  assignTechnicianValidator,
  updatePriorityValidator,
  adminUpdateStatusValidator,
  createTechnicianValidator,
  updateTechnicianStatusValidator,
};
