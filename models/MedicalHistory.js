const mongoose = require('mongoose');

const medicalHistorySchema = new mongoose.Schema(
  {
    patientId: { type: String, required: true },
    patientRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
    date: { type: Date, required: [true, 'Visit date is required'] },
    diagnosis: { type: String, required: [true, 'Diagnosis is required'], trim: true },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
    doctorName: { type: String, default: '' },
    prescription: { type: String, default: '' },
    notes: { type: String, default: '' },
    followUpDate: { type: Date, default: null },
    severity: {
      type: String,
      enum: ['mild', 'moderate', 'severe'],
      default: 'mild',
    },
  },
  { timestamps: true }
);

medicalHistorySchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('MedicalHistory', medicalHistorySchema);
