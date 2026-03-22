const { validationResult } = require('express-validator');
const Appointment = require('../models/Appointment');
const Doctor = require('../models/Doctor');
const Patient = require('../models/Patient');
const { notifyAppointmentCreated, notifyAppointmentStatus } = require('../services/notificationService');

exports.getAppointments = async (req, res, next) => {
  try {
    const { status, date, doctorId, page = 1, limit = 50 } = req.query;
    const query = { isActive: true };

    if (req.user.role === 'patient') query.patientId = req.user.patientId;
    if (status) query.status = status;
    if (doctorId) query.doctorId = doctorId;
    if (date) {
      const d = new Date(date);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      query.date = { $gte: d, $lt: next };
    }

    const total = await Appointment.countDocuments(query);
    const appointments = await Appointment.find(query)
      .populate('doctorId', 'name specialization available initials')
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    res.json({ success: true, data: appointments, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};

exports.getAppointment = async (req, res, next) => {
  try {
    const appt = await Appointment.findById(req.params.id).populate('doctorId', 'name specialization initials');
    if (!appt || !appt.isActive) return res.status(404).json({ success: false, error: 'Appointment not found.' });
    if (req.user.role === 'patient' && appt.patientId !== req.user.patientId) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    res.json({ success: true, data: appt });
  } catch (err) { next(err); }
};

exports.createAppointment = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: errors.array()[0].msg });

    const { doctorId, date, timeSlot, notes } = req.body;
    const doctor = await Doctor.findById(doctorId);
    if (!doctor || !doctor.isActive) return res.status(404).json({ success: false, error: 'Doctor not found.' });
    if (!doctor.available) return res.status(400).json({ success: false, error: 'Doctor is currently unavailable.' });
    if (!doctor.availableSlots.includes(timeSlot)) {
      return res.status(400).json({ success: false, error: `Time slot "${timeSlot}" is not available for this doctor.` });
    }

    const patientId = req.user.patientId;
    const patient = await Patient.findOne({ patientId });
    const patientName = patient ? patient.name : req.user.name;

    const appt = await Appointment.create({
      patientId,
      patientRef: patient ? patient._id : undefined,
      patientName,
      doctorId,
      doctorName: doctor.name,
      date: new Date(date),
      timeSlot,
      type: doctor.specialization,
      notes: notes || '',
      status: 'pending',
      createdBy: req.user._id,
    });

    notifyAppointmentCreated({
      _id: appt._id,
      patientName: appt.patientName,
      patientId: appt.patientId,
      doctorName: appt.doctorName,
      date: appt.date,
      timeSlot: appt.timeSlot,
      status: appt.status,
    });

    res.status(201).json({ success: true, message: 'Appointment booked successfully.', data: appt });
  } catch (err) { next(err); }
};

exports.approveAppointment = async (req, res, next) => {
  try {
    const appt = await Appointment.findById(req.params.id);
    if (!appt || !appt.isActive) return res.status(404).json({ success: false, error: 'Appointment not found.' });
    if (appt.status !== 'pending') return res.status(400).json({ success: false, error: `Cannot approve an appointment with status "${appt.status}".` });

    appt.status = 'confirmed';
    await appt.save();

    // Mark slot as booked on Doctor
    await Doctor.findByIdAndUpdate(appt.doctorId, {
      $push: { bookedSlots: { date: appt.date, time: appt.timeSlot, patientId: appt.patientId, appointmentId: appt._id } },
    });

    notifyAppointmentStatus({ _id: appt._id, patientId: appt.patientId, status: 'confirmed', doctorName: appt.doctorName, date: appt.date, timeSlot: appt.timeSlot });
    res.json({ success: true, message: 'Appointment confirmed.', data: appt });
  } catch (err) { next(err); }
};

exports.rejectAppointment = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const appt = await Appointment.findById(req.params.id);
    if (!appt || !appt.isActive) return res.status(404).json({ success: false, error: 'Appointment not found.' });
    if (appt.status === 'completed') return res.status(400).json({ success: false, error: 'Cannot cancel a completed appointment.' });

    appt.status = 'cancelled';
    appt.rejectionReason = reason || '';
    await appt.save();

    // Free slot on Doctor
    await Doctor.findByIdAndUpdate(appt.doctorId, {
      $pull: { bookedSlots: { appointmentId: appt._id } },
    });

    notifyAppointmentStatus({ _id: appt._id, patientId: appt.patientId, status: 'cancelled', doctorName: appt.doctorName, date: appt.date, timeSlot: appt.timeSlot });
    res.json({ success: true, message: 'Appointment cancelled.', data: appt });
  } catch (err) { next(err); }
};

exports.completeAppointment = async (req, res, next) => {
  try {
    const appt = await Appointment.findByIdAndUpdate(req.params.id, { status: 'completed' }, { new: true });
    if (!appt) return res.status(404).json({ success: false, error: 'Appointment not found.' });
    res.json({ success: true, message: 'Appointment marked as completed.', data: appt });
  } catch (err) { next(err); }
};

exports.deleteAppointment = async (req, res, next) => {
  try {
    const appt = await Appointment.findById(req.params.id);
    if (!appt) return res.status(404).json({ success: false, error: 'Appointment not found.' });
    if (req.user.role === 'patient' && appt.patientId !== req.user.patientId) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }
    appt.isActive = false;
    await appt.save();
    res.json({ success: true, message: 'Appointment deleted.' });
  } catch (err) { next(err); }
};
