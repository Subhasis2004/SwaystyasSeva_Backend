const mongoose = require('mongoose');

const alertSchema = new mongoose.Schema({
  type: { type: String },
  message: { type: String },
  severity: { type: String, enum: ['warning', 'critical', 'info'] },
}, { _id: false });

const vitalsSchema = new mongoose.Schema(
  {
    patientId: { type: String, required: true, index: true },
    hr: { type: Number, required: true, min: 20, max: 300 },
    spo2: { type: Number, required: true, min: 50, max: 100 },
    temp: { type: Number, required: true, min: 30, max: 45 },
    source: { type: String, enum: ['sensor', 'simulation', 'manual'], default: 'sensor' },
    deviceId: { type: String, default: '' },
    alerts: { type: [alertSchema], default: [] },
    timestamp: { type: Date, default: Date.now },
  }
);

vitalsSchema.index({ patientId: 1, timestamp: -1 });

vitalsSchema.statics.getLatest = async function (patientId) {
  return this.findOne({ patientId }).sort({ timestamp: -1 });
};

vitalsSchema.statics.getHistory = async function (patientId, limit = 100, from, to) {
  const query = { patientId };
  if (from || to) {
    query.timestamp = {};
    if (from) query.timestamp.$gte = new Date(from);
    if (to) query.timestamp.$lte = new Date(to);
  }
  return this.find(query).sort({ timestamp: -1 }).limit(limit);
};

module.exports = mongoose.model('Vitals', vitalsSchema);
