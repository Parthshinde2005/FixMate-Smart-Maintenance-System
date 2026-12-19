const express = require('express');
const {
  createComplaint,
  getUserDashboard,
  getComplaints,
  getComplaintById,
  cancelComplaint,
  deleteComplaint,
  submitFeedback,
  getComplaintHistory,
} = require('../controllers/complaintController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { uploadComplaintImage } = require('../middleware/uploadMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const {
  objectIdValidator,
  createComplaintValidator,
  cancelComplaintValidator,
  feedbackValidator,
} = require('../validators/complaintValidators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

router.use(protect);

router.get('/dashboard', authorize(ROLES.USER), getUserDashboard);

router.post(
  '/',
  authorize(ROLES.USER),
  uploadComplaintImage,
  createComplaintValidator,
  handleValidation,
  createComplaint
);

router.get('/', getComplaints);
router.get('/:id', objectIdValidator, handleValidation, getComplaintById);
router.get('/:id/history', objectIdValidator, handleValidation, getComplaintHistory);
router.patch('/:id/cancel', cancelComplaintValidator, handleValidation, cancelComplaint);
router.delete('/:id', objectIdValidator, handleValidation, deleteComplaint);
router.post(
  '/:id/feedback',
  authorize(ROLES.USER),
  feedbackValidator,
  handleValidation,
  submitFeedback
);

module.exports = router;
