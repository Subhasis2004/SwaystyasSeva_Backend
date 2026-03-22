const mongoose = require('mongoose');

const bookedSlotSchema = new mongoose.Schema({
  date: { type: Date, required: true },
  time: { type: String, required: true },
  patientId: { type: String, required: true },
  appointmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'Appointment' },
}, { _id: false });

const doctorSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Doctor name is required'], trim: true, minlength: 3 },
    initials: { type: String, required: true, maxlength: 3, uppercase: true },
    specialization: { type: String, required: [true, 'Specialization is required'], trim: true },
    rating: { type: Number, default: 5.0, min: 0, max: 5 },
    available: { type: Boolean, default: true },
    totalPatients: { type: Number, default: 0 },
    availableSlots: { type: [String], default: [] },
    bookedSlots: { type: [bookedSlotSchema], default: [] },
    phone: { type: String, default: '' },
    email: { type: String, default: '', lowercase: true },
    experience: { type: Number, default: 0 },
    profileImage: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

doctorSchema.index({ specialization: 1 });
doctorSchema.index({ available: 1 });
doctorSchema.index({ isActive: 1 });

module.exports = mongoose.model('Doctor', doctorSchema);
