const { body, param } = require('express-validator');
const {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
} = require('../utils/constants');

const objectIdValidator = param('id')
  .isMongoId()
  .withMessage('Invalid complaint ID.');

const createComplaintValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Complaint title is required.')
    .isLength({ min: 5, max: 120 })
    .withMessage('Title must be between 5 and 120 characters.'),
  body('description')
    .trim()
    .notEmpty()
    .withMessage('Complaint description is required.')
    .isLength({ min: 10, max: 2000 })
    .withMessage('Description must be between 10 and 2000 characters.'),
  body('category')
    .trim()
    .notEmpty()
    .withMessage('Category is required.')
    .isIn(COMPLAINT_CATEGORIES)
    .withMessage(`Category must be one of: ${COMPLAINT_CATEGORIES.join(', ')}`),
  body('location')
    .trim()
    .notEmpty()
    .withMessage('Location is required.')
    .isLength({ min: 2, max: 200 })
    .withMessage('Location must be between 2 and 200 characters.'),
  body('priority')
    .optional()
    .trim()
    .isIn(COMPLAINT_PRIORITIES)
    .withMessage(`Priority must be one of: ${COMPLAINT_PRIORITIES.join(', ')}`),
];

const cancelComplaintValidator = [
  objectIdValidator,
  body('reason')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Cancellation reason cannot exceed 500 characters.'),
];

const feedbackValidator = [
  objectIdValidator,
  body('rating')
    .notEmpty()
    .withMessage('Rating is required.')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5.'),
  body('comment')
    .optional()
    .trim()
    .isLength({ max: 1000 })
    .withMessage('Feedback comment cannot exceed 1000 characters.'),
];

module.exports = {
  objectIdValidator,
  createComplaintValidator,
  cancelComplaintValidator,
  feedbackValidator,
};
