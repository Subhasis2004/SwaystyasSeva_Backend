const { validationResult } = require('express-validator');
const MedicalHistory = require('../models/MedicalHistory');
const Doctor = require('../models/Doctor');

exports.getHistory = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const total = await MedicalHistory.countDocuments({ patientId });
    const history = await MedicalHistory.find({ patientId })
      .sort({ date: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    res.json({ success: true, data: history, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};

exports.getHistoryEntry = async (req, res, next) => {
  try {
    const entry = await MedicalHistory.findById(req.params.id);
    if (!entry) return res.status(404).json({ success: false, error: 'History entry not found.' });
    res.json({ success: true, data: entry });
  } catch (err) { next(err); }
};

exports.createHistoryEntry = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: errors.array()[0].msg });

    const { patientId } = req.params;
    const { doctorId } = req.body;
    let doctorName = req.body.doctorName || '';
    if (doctorId && !doctorName) {
      const doc = await Doctor.findById(doctorId);
      if (doc) doctorName = doc.name;
    }
    const entry = await MedicalHistory.create({ ...req.body, patientId, doctorName });
    res.status(201).json({ success: true, message: 'History entry created.', data: entry });
  } catch (err) { next(err); }
};

exports.updateHistoryEntry = async (req, res, next) => {
  try {
    const entry = await MedicalHistory.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!entry) return res.status(404).json({ success: false, error: 'History entry not found.' });
    res.json({ success: true, message: 'History entry updated.', data: entry });
  } catch (err) { next(err); }
};

exports.deleteHistoryEntry = async (req, res, next) => {
  try {
    const entry = await MedicalHistory.findByIdAndDelete(req.params.id);
    if (!entry) return res.status(404).json({ success: false, error: 'History entry not found.' });
    res.json({ success: true, message: 'History entry deleted.' });
  } catch (err) { next(err); }
};
