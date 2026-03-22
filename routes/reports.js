const router = require('express').Router();
const protect = require('../middleware/auth');
const { requireOwnerOrAdmin } = require('../middleware/role');
const reportController = require('../controllers/reportController');

router.get('/:patientId', protect, requireOwnerOrAdmin('patientId'), reportController.getReports);
router.post('/upload/:patientId', protect, requireOwnerOrAdmin('patientId'), reportController.uploadReportFile);
router.get('/file/:reportId', protect, reportController.serveReport);
router.delete('/:reportId', protect, reportController.deleteReport);

module.exports = router;
