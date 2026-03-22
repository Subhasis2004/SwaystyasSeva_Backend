const Patient = require('../models/Patient');
const User = require('../models/User');
const Vitals = require('../models/Vitals');
const Appointment = require('../models/Appointment');
const MedicalHistory = require('../models/MedicalHistory');
const Report = require('../models/Report');

exports.getPatients = async (req, res, next) => {
  try {
    const { search, page = 1, limit = 20 } = req.query;
    const query = {};
    if (search) query.name = { $regex: search, $options: 'i' };
    const total = await Patient.countDocuments(query);
    const patients = await Patient.find(query)
      .populate('userId', 'email isActive createdAt')
      .populate('assignedDoctor', 'name specialization')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    res.json({ success: true, data: patients, total, page: parseInt(page), pages: Math.ceil(total / limit) });
  } catch (err) { next(err); }
};

exports.getPatient = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ patientId: req.params.patientId })
      .populate('userId', 'email isActive createdAt')
      .populate('assignedDoctor', 'name specialization available');
    if (!patient) return res.status(404).json({ success: false, error: 'Patient not found.' });
    res.json({ success: true, data: patient });
  } catch (err) { next(err); }
};

exports.getMyProfile = async (req, res, next) => {
  try {
    const patient = await Patient.findOne({ patientId: req.user.patientId })
      .populate('userId', 'email createdAt')
      .populate('assignedDoctor', 'name specialization available initials');
    if (!patient) return res.status(404).json({ success: false, error: 'Patient profile not found.' });
    res.json({ success: true, data: patient });
  } catch (err) { next(err); }
};

exports.updatePatient = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const forbidden = ['patientId', 'userId'];
    forbidden.forEach(f => delete req.body[f]);
    const patient = await Patient.findOneAndUpdate({ patientId }, req.body, { new: true, runValidators: true });
    if (!patient) return res.status(404).json({ success: false, error: 'Patient not found.' });
    res.json({ success: true, message: 'Profile updated.', data: patient });
  } catch (err) { next(err); }
};

exports.getPatientSummary = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const [patient, latestVitals, upcomingAppointments, recentHistory, reportCount] = await Promise.all([
      Patient.findOne({ patientId }).populate('assignedDoctor', 'name specialization'),
      Vitals.getLatest(patientId),
      Appointment.find({ patientId, status: { $in: ['pending', 'confirmed'] }, isActive: true }).populate('doctorId', 'name specialization').sort({ date: 1 }).limit(3),
      MedicalHistory.find({ patientId }).sort({ date: -1 }).limit(3),
      Report.countDocuments({ patientId }),
    ]);
    if (!patient) return res.status(404).json({ success: false, error: 'Patient not found.' });
    res.json({ success: true, data: { patient, latestVitals, upcomingAppointments, recentHistory, reportCount } });
  } catch (err) { next(err); }
};
