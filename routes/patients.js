const router = require('express').Router();
const protect = require('../middleware/auth');
const { requireAdmin, requireOwnerOrAdmin } = require('../middleware/role');
const patientController = require('../controllers/patientController');

router.get('/', protect, requireAdmin, patientController.getPatients);
router.get('/me', protect, patientController.getMyProfile);
router.get('/:patientId', protect, requireOwnerOrAdmin('patientId'), patientController.getPatient);
router.get('/:patientId/summary', protect, requireOwnerOrAdmin('patientId'), patientController.getPatientSummary);
router.patch('/:patientId', protect, requireOwnerOrAdmin('patientId'), patientController.updatePatient);

module.exports = router;
