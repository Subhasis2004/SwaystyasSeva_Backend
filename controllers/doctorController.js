const { validationResult } = require('express-validator');
const Doctor = require('../models/Doctor');
const { broadcast } = require('../config/websocket');

exports.getDoctors = async (req, res, next) => {
  try {
    const { specialization, available, search } = req.query;
    const query = { isActive: true };
    if (specialization && specialization !== 'All') query.specialization = specialization;
    if (available !== undefined) query.available = available === 'true';
    if (search) query.name = { $regex: search, $options: 'i' };
    const doctors = await Doctor.find(query).sort({ name: 1 });
    res.json({ success: true, data: doctors, total: doctors.length });
  } catch (err) { next(err); }
};

exports.getDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id);
    if (!doctor || !doctor.isActive) return res.status(404).json({ success: false, error: 'Doctor not found.' });
    res.json({ success: true, data: doctor });
  } catch (err) { next(err); }
};

exports.createDoctor = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: errors.array()[0].msg });
    const doctor = await Doctor.create(req.body);
    res.status(201).json({ success: true, message: 'Doctor created.', data: doctor });
  } catch (err) { next(err); }
};

exports.updateDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!doctor) return res.status(404).json({ success: false, error: 'Doctor not found.' });
    res.json({ success: true, message: 'Doctor updated.', data: doctor });
  } catch (err) { next(err); }
};

exports.deleteDoctor = async (req, res, next) => {
  try {
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, { isActive: false }, { new: true });
    if (!doctor) return res.status(404).json({ success: false, error: 'Doctor not found.' });
    res.json({ success: true, message: 'Doctor removed.' });
  } catch (err) { next(err); }
};

exports.updateAvailability = async (req, res, next) => {
  try {
    const { available } = req.body;
    if (available === undefined) return res.status(400).json({ success: false, error: 'available field is required.' });
    const doctor = await Doctor.findByIdAndUpdate(req.params.id, { available }, { new: true });
    if (!doctor) return res.status(404).json({ success: false, error: 'Doctor not found.' });
    broadcast('DOCTOR_AVAILABILITY', { doctorId: doctor._id, name: doctor.name, available: doctor.available });
    res.json({ success: true, message: `Doctor availability set to ${available}.`, data: doctor });
  } catch (err) { next(err); }
};

exports.getDoctorSchedule = async (req, res, next) => {
  try {
    const doctor = await Doctor.findById(req.params.id).select('name availableSlots bookedSlots');
    if (!doctor) return res.status(404).json({ success: false, error: 'Doctor not found.' });
    const { date } = req.query;
    let bookedSlots = doctor.bookedSlots;
    if (date) {
      const d = new Date(date);
      const next = new Date(d); next.setDate(next.getDate() + 1);
      bookedSlots = bookedSlots.filter(s => s.date >= d && s.date < next);
    }
    const bookedTimes = bookedSlots.map(s => s.time);
    const freeSlots = doctor.availableSlots.filter(s => !bookedTimes.includes(s));
    res.json({ success: true, data: { availableSlots: doctor.availableSlots, bookedSlots, freeSlots } });
  } catch (err) { next(err); }
};
