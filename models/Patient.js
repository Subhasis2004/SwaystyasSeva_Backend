const mongoose = require('mongoose');

const emergencyContactSchema = new mongoose.Schema({
  name: { type: String, default: '' },
  phone: { type: String, default: '' },
  relation: { type: String, default: '' },
}, { _id: false });

const insuranceSchema = new mongoose.Schema({
  provider: { type: String, default: '' },
  policyNumber: { type: String, default: '' },
}, { _id: false });

const patientSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    patientId: { type: String, required: true, unique: true, uppercase: true },
    name: { type: String, required: [true, 'Patient name is required'], trim: true },
    dateOfBirth: { type: Date, default: null },
    bloodGroup: { type: String, enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', ''], default: '' },
    allergies: { type: [String], default: [] },
    emergencyContact: { type: emergencyContactSchema, default: () => ({}) },
    address: { type: String, default: '' },
    phone: { type: String, default: '' },
    insurance: { type: insuranceSchema, default: () => ({}) },
    assignedDoctor: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
  },
  { timestamps: true }
);

patientSchema.index({ patientId: 1 });
patientSchema.index({ userId: 1 });

module.exports = mongoose.model('Patient', patientSchema);
