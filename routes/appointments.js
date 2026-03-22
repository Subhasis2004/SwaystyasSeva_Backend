const router = require('express').Router();
const { body } = require('express-validator');
const protect = require('../middleware/auth');
const { requireAdmin, requirePatient } = require('../middleware/role');
const apptController = require('../controllers/appointmentController');

router.get('/', protect, apptController.getAppointments);
router.get('/:id', protect, apptController.getAppointment);

router.post('/', protect, requirePatient, [
  body('doctorId').isMongoId().withMessage('Valid doctor ID required.'),
  body('date').isISO8601().withMessage('Valid date required.').custom(v => { if (new Date(v) < new Date()) throw new Error('Date cannot be in the past.'); return true; }),
  body('timeSlot').notEmpty().withMessage('Time slot is required.'),
], apptController.createAppointment);

router.patch('/:id/approve', protect, requireAdmin, apptController.approveAppointment);
router.patch('/:id/reject', protect, requireAdmin, apptController.rejectAppointment);
router.patch('/:id/complete', protect, requireAdmin, apptController.completeAppointment);
router.delete('/:id', protect, apptController.deleteAppointment);

module.exports = router;
