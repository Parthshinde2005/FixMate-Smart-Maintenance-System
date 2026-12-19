const { body, param } = require('express-validator');

const technicianStatusValidator = [
  param('id').isMongoId().withMessage('Invalid complaint ID.'),
  body('status')
    .notEmpty()
    .withMessage('Status is required.')
    .isIn(['In Progress', 'Resolved'])
    .withMessage('Technicians can update status to In Progress or Resolved.'),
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

const technicianNoteValidator = [
  param('id').isMongoId().withMessage('Invalid complaint ID.'),
  body('note')
    .trim()
    .notEmpty()
    .withMessage('Work note cannot be empty.')
    .isLength({ min: 3, max: 1000 })
    .withMessage('Work note must be between 3 and 1000 characters.'),
];

module.exports = {
  technicianStatusValidator,
  technicianNoteValidator,
};
