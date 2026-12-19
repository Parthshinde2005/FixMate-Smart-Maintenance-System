const express = require('express');
const {
  getTechnicianDashboard,
  getAssignedComplaints,
  updateAssignedComplaintStatus,
  addWorkNote,
} = require('../controllers/technicianController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const {
  technicianStatusValidator,
  technicianNoteValidator,
} = require('../validators/technicianValidators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

// Every technician route requires authentication AND technician role
router.use(protect, authorize(ROLES.TECHNICIAN));

router.get('/dashboard', getTechnicianDashboard);
router.get('/complaints', getAssignedComplaints);
router.patch(
  '/complaints/:id/status',
  technicianStatusValidator,
  handleValidation,
  updateAssignedComplaintStatus
);
router.post(
  '/complaints/:id/notes',
  technicianNoteValidator,
  handleValidation,
  addWorkNote
);

module.exports = router;
