const { validationResult } = require('express-validator');
const User = require('../models/User');
const Patient = require('../models/Patient');
const { verifyRefreshToken, signToken } = require('../config/jwt');

exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: errors.array()[0].msg });

    const { name, email, password, role } = req.body;
    const existing = await User.findOne({ email });
    if (existing) return res.status(409).json({ success: false, error: 'Email already registered.' });

    let patientId = null;
    if (role === 'patient') {
      const count = await User.countDocuments({ role: 'patient' });
      patientId = `P-${String(count + 1000).padStart(4, '0')}`;
    }

    const user = await User.create({ name, email, password, role: role || 'patient', patientId });

    if (user.role === 'patient') {
      await Patient.create({ userId: user._id, patientId, name });
    }

    const token = user.generateAuthToken();
    const refreshToken = user.generateRefreshToken();

    res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: { token, refreshToken, user: { id: user._id, name: user.name, email: user.email, role: user.role, patientId: user.patientId } },
    });
  } catch (err) { next(err); }
};

exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: errors.array()[0].msg });

    const { email, password } = req.body;
    const user = await User.findOne({ email, isActive: true }).select('+password');
    if (!user) return res.status(401).json({ success: false, error: 'Invalid email or password.' });

    const isMatch = await user.comparePassword(password);
    if (!isMatch) return res.status(401).json({ success: false, error: 'Invalid email or password.' });

    const token = user.generateAuthToken();
    const refreshToken = user.generateRefreshToken();

    let patientProfile = null;
    if (user.role === 'patient' && user.patientId) {
      patientProfile = await Patient.findOne({ patientId: user.patientId }).populate('assignedDoctor', 'name specialization');
    }

    res.status(200).json({
      success: true,
      message: 'Login successful.',
      data: {
        token,
        refreshToken,
        user: { id: user._id, name: user.name, email: user.email, role: user.role, patientId: user.patientId },
        patient: patientProfile,
      },
    });
  } catch (err) { next(err); }
};

exports.refresh = async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ success: false, error: 'Refresh token required.' });
    let decoded;
    try { decoded = verifyRefreshToken(refreshToken); }
    catch { return res.status(401).json({ success: false, error: 'Invalid or expired refresh token.' }); }
    const user = await User.findById(decoded.id);
    if (!user || !user.isActive) return res.status(401).json({ success: false, error: 'User not found.' });
    const token = user.generateAuthToken();
    res.json({ success: true, data: { token } });
  } catch (err) { next(err); }
};

exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    let patient = null;
    if (user.role === 'patient' && user.patientId) {
      patient = await Patient.findOne({ patientId: user.patientId }).populate('assignedDoctor', 'name specialization available');
    }
    res.json({ success: true, data: { user, patient } });
  } catch (err) { next(err); }
};

exports.logout = async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully.' });
};
