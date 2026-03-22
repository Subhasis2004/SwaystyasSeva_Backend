const { broadcastToPatient, broadcastToAdmins, broadcast } = require('../config/websocket');

const notifyPatient = (patientId, message, type = 'info') => {
  broadcastToPatient(patientId, 'NOTIFICATION', { message, type, timestamp: new Date().toISOString() });
};

const notifyAdmins = (message, type = 'info') => {
  broadcastToAdmins('NOTIFICATION', { message, type, timestamp: new Date().toISOString() });
};

const notifyAll = (message, type = 'info') => {
  broadcast('NOTIFICATION', { message, type, timestamp: new Date().toISOString() });
};

const notifyAppointmentCreated = (appointment) => {
  broadcastToAdmins('NEW_APPOINTMENT', appointment);
  notifyAdmins(`New appointment request from ${appointment.patientName}`, 'info');
};

const notifyAppointmentStatus = (appointment) => {
  broadcastToPatient(appointment.patientId, 'APPT_STATUS', {
    appointmentId: appointment._id,
    status: appointment.status,
    patientId: appointment.patientId,
    doctorName: appointment.doctorName,
    date: appointment.date,
    timeSlot: appointment.timeSlot,
  });
  const msg = appointment.status === 'confirmed'
    ? `Your appointment with ${appointment.doctorName} has been confirmed.`
    : `Your appointment with ${appointment.doctorName} has been cancelled.`;
  notifyPatient(appointment.patientId, msg, appointment.status === 'confirmed' ? 'success' : 'error');
};

module.exports = { notifyPatient, notifyAdmins, notifyAll, notifyAppointmentCreated, notifyAppointmentStatus };
