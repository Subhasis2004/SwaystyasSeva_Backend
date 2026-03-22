const validateVitals = (hr, spo2, temp) => {
  const errors = [];
  if (hr == null || isNaN(hr)) errors.push('Heart rate (hr) is required and must be a number.');
  else if (hr < 30 || hr > 220) errors.push('Heart rate must be between 30 and 220 BPM.');
  if (spo2 == null || isNaN(spo2)) errors.push('SpO2 is required and must be a number.');
  else if (spo2 < 70 || spo2 > 100) errors.push('SpO2 must be between 70 and 100%.');
  if (temp == null || isNaN(temp)) errors.push('Temperature is required and must be a number.');
  else if (temp < 34 || temp > 42) errors.push('Temperature must be between 34 and 42°C.');
  return { valid: errors.length === 0, errors };
};

const generateAlerts = (hr, spo2, temp) => {
  const alerts = [];
  // Heart Rate
  if (hr < 50 || hr > 110) {
    alerts.push({ type: 'hr', message: hr < 50 ? `Critical bradycardia: ${hr} BPM` : `Critical tachycardia: ${hr} BPM`, severity: 'critical' });
  } else if (hr < 60) {
    alerts.push({ type: 'hr', message: `Low heart rate (bradycardia): ${hr} BPM`, severity: 'warning' });
  } else if (hr > 100) {
    alerts.push({ type: 'hr', message: `Elevated heart rate (tachycardia): ${hr} BPM`, severity: 'warning' });
  }
  // SpO2
  if (spo2 < 90) {
    alerts.push({ type: 'spo2', message: `Critical hypoxemia: SpO2 ${spo2}%`, severity: 'critical' });
  } else if (spo2 < 95) {
    alerts.push({ type: 'spo2', message: `Low oxygen saturation: SpO2 ${spo2}%`, severity: 'warning' });
  }
  // Temperature
  if (temp < 36) {
    alerts.push({ type: 'temp', message: `Hypothermia risk: Temp ${temp}°C`, severity: 'warning' });
  } else if (temp > 38.5) {
    alerts.push({ type: 'temp', message: `High fever: Temp ${temp}°C`, severity: 'critical' });
  } else if (temp > 37.5) {
    alerts.push({ type: 'temp', message: `Fever: Temp ${temp}°C`, severity: 'warning' });
  }
  return alerts;
};

const formatVitalsForBroadcast = (vitalsDoc) => ({
  patientId: vitalsDoc.patientId,
  hr: vitalsDoc.hr,
  spo2: vitalsDoc.spo2,
  temp: vitalsDoc.temp,
  source: vitalsDoc.source,
  alerts: vitalsDoc.alerts || [],
  timestamp: vitalsDoc.timestamp,
});

module.exports = { validateVitals, generateAlerts, formatVitalsForBroadcast };
