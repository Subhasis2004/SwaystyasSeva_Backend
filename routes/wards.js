const router = require('express').Router();
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');
const wardController = require('../controllers/wardController');

router.get('/', protect, wardController.getWards);
router.get('/summary', protect, wardController.getWardsSummary);
router.get('/:id', protect, wardController.getWard);

router.post('/', protect, requireAdmin, [
  body('name').notEmpty().withMessage('Ward name is required.'),
  body('type').isIn(['icu', 'general', 'emergency', 'pediatrics', 'maternity', 'other']).withMessage('Invalid ward type.'),
  body('totalBeds').isInt({ min: 1 }).withMessage('Total beds must be a positive integer.'),
], wardController.createWard);

router.patch('/:id', protect, requireAdmin, wardController.updateWard);
router.patch('/:id/admit', protect, requireAdmin, wardController.admitPatient);
router.patch('/:id/discharge', protect, requireAdmin, wardController.dischargePatient);

module.exports = router;
