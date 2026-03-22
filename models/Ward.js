const mongoose = require('mongoose');

const wardSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Ward name is required'], unique: true, trim: true },
    type: {
      type: String,
      enum: ['icu', 'general', 'emergency', 'pediatrics', 'maternity', 'other'],
      required: true,
    },
    totalBeds: { type: Number, required: true, min: 1 },
    occupiedBeds: { type: Number, default: 0, min: 0 },
    cleanliness: {
      type: String,
      enum: ['Good', 'Moderate', 'Critical'],
      default: 'Good',
    },
    color: { type: String, default: '#2563eb' },
    isActive: { type: Boolean, default: true },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

wardSchema.virtual('availableBeds').get(function () {
  return Math.max(0, this.totalBeds - this.occupiedBeds);
});

wardSchema.virtual('occupancyPercentage').get(function () {
  if (this.totalBeds === 0) return 0;
  return Math.round((this.occupiedBeds / this.totalBeds) * 100);
});

wardSchema.index({ type: 1 });

module.exports = mongoose.model('Ward', wardSchema);
