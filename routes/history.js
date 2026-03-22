const router = require('express').Router();
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const { requireAdmin, requireOwnerOrAdmin } = require('../middleware/role');
const historyController = require('../controllers/historyController');

router.get('/:patientId', protect, requireOwnerOrAdmin('patientId'), historyController.getHistory);
router.get('/entry/:id', protect, historyController.getHistoryEntry);

router.post('/:patientId', protect, requireAdmin, [
  body('date').isISO8601().withMessage('Valid date required.'),
  body('diagnosis').notEmpty().withMessage('Diagnosis is required.'),
], historyController.createHistoryEntry);

router.patch('/entry/:id', protect, requireAdmin, historyController.updateHistoryEntry);
router.delete('/entry/:id', protect, requireAdmin, historyController.deleteHistoryEntry);

module.exports = router;
