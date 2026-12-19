const express = require('express');
const {
  getAdminDashboard,
  getAllComplaints,
  assignTechnician,
  updatePriority,
  updateComplaintStatus,
  getUsers,
  getUserComplaints,
  getTechnicians,
  createTechnician,
  updateTechnicianStatus,
  getReports,
  exportReportsCsv,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const { handleValidation } = require('../middleware/validateMiddleware');
const { param } = require('express-validator');
const {
  assignTechnicianValidator,
  updatePriorityValidator,
  adminUpdateStatusValidator,
  createTechnicianValidator,
  updateTechnicianStatusValidator,
} = require('../validators/adminValidators');
const { ROLES } = require('../utils/constants');

const router = express.Router();

// Every admin route requires authentication AND admin role
router.use(protect, authorize(ROLES.ADMIN));

router.get('/dashboard', getAdminDashboard);

router.get('/complaints', getAllComplaints);
router.patch(
  '/complaints/:id/assign',
  assignTechnicianValidator,
  handleValidation,
  assignTechnician
);
router.patch(
  '/complaints/:id/priority',
  updatePriorityValidator,
  handleValidation,
  updatePriority
);
router.patch(
  '/complaints/:id/status',
  adminUpdateStatusValidator,
  handleValidation,
  updateComplaintStatus
);

router.get('/users', getUsers);
router.get(
  '/users/:id/complaints',
  param('id').isMongoId().withMessage('Invalid user ID.'),
  handleValidation,
  getUserComplaints
);

router.get('/technicians', getTechnicians);
router.post(
  '/technicians',
  createTechnicianValidator,
  handleValidation,
  createTechnician
);
router.patch(
  '/technicians/:id/status',
  updateTechnicianStatusValidator,
  handleValidation,
  updateTechnicianStatus
);

router.get('/reports', getReports);
router.get('/reports/export', exportReportsCsv);

module.exports = router;
