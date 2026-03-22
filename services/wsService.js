const Vitals = require('../models/Vitals');
const { broadcast, broadcastToPatient } = require('../config/websocket');
const { generateAlerts, formatVitalsForBroadcast } = require('./vitalsService');

// Tracks last real-sensor post time per patientId
const lastSensorTime = new Map();
const simIntervals = new Map();

const markSensorActive = (patientId) => {
  lastSensorTime.set(patientId, Date.now());
};

const isSensorActive = (patientId) => {
  const last = lastSensorTime.get(patientId);
  if (!last) return false;
  return Date.now() - last < 15000; // active if posted within 15s
};

const startSimulation = (patientId) => {
  if (simIntervals.has(patientId)) return;

  let hr = 72, spo2 = 98, temp = 36.8;

  const iv = setInterval(async () => {
    if (isSensorActive(patientId)) return; // real sensor is posting — skip sim

    hr = Math.round(Math.max(55, Math.min(115, hr + (Math.random() - 0.5) * 5)));
    spo2 = +Math.max(92, Math.min(100, spo2 + (Math.random() - 0.5) * 0.7)).toFixed(1);
    temp = +Math.max(36, Math.min(38.5, temp + (Math.random() - 0.5) * 0.15)).toFixed(1);

    const alerts = generateAlerts(hr, spo2, temp);

    try {
      const vitalsDoc = await Vitals.create({ patientId, hr, spo2, temp, source: 'simulation', alerts });
      const payload = formatVitalsForBroadcast(vitalsDoc);
      broadcast('VITALS_UPDATE', payload);
      if (alerts.length > 0) {
        broadcastToPatient(patientId, 'VITAL_ALERT', { patientId, alerts, vitals: { hr, spo2, temp } });
      }
    } catch (_) { /* DB might not be connected yet */ }
  }, 5000);

  simIntervals.set(patientId, iv);
  console.log(`[SIM] Started simulation for patient ${patientId}`);
};

const stopSimulation = (patientId) => {
  const iv = simIntervals.get(patientId);
  if (iv) { clearInterval(iv); simIntervals.delete(patientId); }
};

const stopAllSimulations = () => {
  simIntervals.forEach((iv) => clearInterval(iv));
  simIntervals.clear();
};

module.exports = { markSensorActive, isSensorActive, startSimulation, stopSimulation, stopAllSimulations };
