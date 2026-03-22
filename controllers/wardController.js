const { validationResult } = require('express-validator');
const Ward = require('../models/Ward');
const { broadcast } = require('../config/websocket');

exports.getWards = async (req, res, next) => {
  try {
    const wards = await Ward.find({ isActive: true }).sort({ name: 1 });
    res.json({ success: true, data: wards, total: wards.length });
  } catch (err) { next(err); }
};

exports.getWard = async (req, res, next) => {
  try {
    const ward = await Ward.findById(req.params.id);
    if (!ward || !ward.isActive) return res.status(404).json({ success: false, error: 'Ward not found.' });
    res.json({ success: true, data: ward });
  } catch (err) { next(err); }
};

exports.createWard = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, error: errors.array()[0].msg });
    const ward = await Ward.create(req.body);
    res.status(201).json({ success: true, message: 'Ward created.', data: ward });
  } catch (err) { next(err); }
};

exports.updateWard = async (req, res, next) => {
  try {
    const ward = await Ward.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!ward) return res.status(404).json({ success: false, error: 'Ward not found.' });
    broadcast('WARD_UPDATE', ward.toJSON());
    res.json({ success: true, message: 'Ward updated.', data: ward });
  } catch (err) { next(err); }
};

exports.admitPatient = async (req, res, next) => {
  try {
    const ward = await Ward.findById(req.params.id);
    if (!ward || !ward.isActive) return res.status(404).json({ success: false, error: 'Ward not found.' });
    if (ward.occupiedBeds >= ward.totalBeds) return res.status(400).json({ success: false, error: 'Ward is full.' });
    ward.occupiedBeds += 1;
    await ward.save();
    broadcast('WARD_UPDATE', ward.toJSON());
    res.json({ success: true, message: 'Patient admitted.', data: ward });
  } catch (err) { next(err); }
};

exports.dischargePatient = async (req, res, next) => {
  try {
    const ward = await Ward.findById(req.params.id);
    if (!ward || !ward.isActive) return res.status(404).json({ success: false, error: 'Ward not found.' });
    if (ward.occupiedBeds <= 0) return res.status(400).json({ success: false, error: 'No occupied beds to discharge from.' });
    ward.occupiedBeds -= 1;
    await ward.save();
    broadcast('WARD_UPDATE', ward.toJSON());
    res.json({ success: true, message: 'Patient discharged.', data: ward });
  } catch (err) { next(err); }
};

exports.getWardsSummary = async (req, res, next) => {
  try {
    const wards = await Ward.find({ isActive: true });
    const totalBeds = wards.reduce((s, w) => s + w.totalBeds, 0);
    const totalOccupied = wards.reduce((s, w) => s + w.occupiedBeds, 0);
    res.json({ success: true, data: { totalBeds, totalOccupied, totalAvailable: totalBeds - totalOccupied, wards } });
  } catch (err) { next(err); }
};
