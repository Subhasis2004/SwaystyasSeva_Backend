const router = require('express').Router();
const protect = require('../middleware/auth');
const { requireAdmin, requireOwnerOrAdmin } = require('../middleware/role');
const analyticsController = require('../controllers/analyticsController');

router.get('/overview', protect, requireAdmin, analyticsController.getOverview);
router.get('/weekly', protect, requireAdmin, analyticsController.getWeeklyStats);
router.get('/doctor-load', protect, requireAdmin, analyticsController.getDoctorLoad);
router.get('/kpis', protect, requireAdmin, analyticsController.getKPIs);
router.get('/vitals-trends/:patientId', protect, requireOwnerOrAdmin('patientId'), analyticsController.getVitalsTrends);

module.exports = router;
