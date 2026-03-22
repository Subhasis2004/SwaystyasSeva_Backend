const router = require('express').Router();
const protect = require('../middleware/auth');
const { requireAdmin, requireOwnerOrAdmin } = require('../middleware/role');
const vitalsController = require('../controllers/vitalsController');

// Sensor posts vitals — no auth required (IoT devices)
router.post('/', vitalsController.postVitals);

// Get latest vitals for patient
router.get('/:patientId', protect, requireOwnerOrAdmin('patientId'), vitalsController.getLatestVitals);

// Get vitals history for charts
router.get('/:patientId/history', protect, requireOwnerOrAdmin('patientId'), vitalsController.getVitalsHistory);

// Admin: clear vitals history
router.delete('/:patientId/history', protect, requireAdmin, vitalsController.clearVitalsHistory);

module.exports = router;
