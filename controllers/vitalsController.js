const Vitals = require('../models/Vitals');
const { validateVitals, generateAlerts, formatVitalsForBroadcast } = require('../services/vitalsService');
const { broadcast, broadcastToPatient } = require('../config/websocket');
const { markSensorActive } = require('../services/wsService');

exports.postVitals = async (req, res, next) => {
  try {
    const { patientId, hr, spo2, temp, source, deviceId } = req.body;
    if (!patientId) return res.status(400).json({ success: false, error: 'patientId is required.' });

    const { valid, errors } = validateVitals(hr, spo2, temp);
    if (!valid) return res.status(400).json({ success: false, error: errors.join(' ') });

    const alerts = generateAlerts(Number(hr), Number(spo2), Number(temp));
    const vitalsDoc = await Vitals.create({
      patientId,
      hr: Math.round(Number(hr)),
      spo2: +Number(spo2).toFixed(1),
      temp: +Number(temp).toFixed(1),
      source: source || 'sensor',
      deviceId: deviceId || '',
      alerts,
    });

    markSensorActive(patientId);

    const payload = formatVitalsForBroadcast(vitalsDoc);
    broadcast('VITALS_UPDATE', payload);

    if (alerts.length > 0) {
      broadcastToPatient(patientId, 'VITAL_ALERT', { patientId, alerts, vitals: { hr: vitalsDoc.hr, spo2: vitalsDoc.spo2, temp: vitalsDoc.temp } });
    }

    res.status(201).json({ success: true, message: 'Vitals recorded.', data: payload, alerts });
  } catch (err) { next(err); }
};

exports.getLatestVitals = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const vitals = await Vitals.getLatest(patientId);
    if (!vitals) return res.status(404).json({ success: false, error: 'No vitals found for this patient.' });
    res.json({ success: true, data: formatVitalsForBroadcast(vitals) });
  } catch (err) { next(err); }
};

exports.getVitalsHistory = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    const { limit = 100, from, to } = req.query;
    const history = await Vitals.getHistory(patientId, parseInt(limit), from, to);
    res.json({ success: true, data: history.map(formatVitalsForBroadcast), total: history.length });
  } catch (err) { next(err); }
};

exports.clearVitalsHistory = async (req, res, next) => {
  try {
    const { patientId } = req.params;
    await Vitals.deleteMany({ patientId });
    res.json({ success: true, message: `Vitals history cleared for ${patientId}.` });
  } catch (err) { next(err); }
};
