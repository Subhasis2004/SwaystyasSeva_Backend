const router = require('express').Router();
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const { requireAdmin } = require('../middleware/role');
const doctorController = require('../controllers/doctorController');

router.get('/', protect, doctorController.getDoctors);
router.get('/:id', protect, doctorController.getDoctor);
router.get('/:id/schedule', protect, doctorController.getDoctorSchedule);

router.post('/', protect, requireAdmin, [
  body('name').trim().isLength({ min: 3 }).withMessage('Name must be at least 3 characters.'),
  body('specialization').notEmpty().withMessage('Specialization is required.'),
  body('initials').notEmpty().withMessage('Initials are required.'),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('Rating must be between 0 and 5.'),
], doctorController.createDoctor);

router.patch('/:id', protect, requireAdmin, doctorController.updateDoctor);
router.patch('/:id/availability', protect, requireAdmin, doctorController.updateAvailability);
router.delete('/:id', protect, requireAdmin, doctorController.deleteDoctor);

module.exports = router;
