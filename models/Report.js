const mongoose = require('mongoose');

const reportSchema = new mongoose.Schema(
  {
    patientId: { type: String, required: true },
    patientRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Patient' },
    patientUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    name: { type: String, required: [true, 'Report name is required'], trim: true },
    type: { type: String, required: true, default: 'Lab Report' },
    doctorId: { type: mongoose.Schema.Types.ObjectId, ref: 'Doctor', default: null },
    doctorName: { type: String, default: '' },
    filePath: { type: String, default: '' },
    fileName: { type: String, default: '' },
    fileSize: { type: Number, default: 0 },
    mimeType: { type: String, default: '' },
    date: { type: Date, default: Date.now },
    status: { type: String, enum: ['pending', 'ready'], default: 'ready' },
  },
  { timestamps: true }
);

reportSchema.index({ patientId: 1, date: -1 });

module.exports = mongoose.model('Report', reportSchema);
