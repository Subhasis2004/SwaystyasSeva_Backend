const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { signToken, signRefreshToken } = require('../config/jwt');

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email'],
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      enum: ['admin', 'patient'],
      default: 'patient',
    },
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    patientId: {
      type: String,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Index
userSchema.index({ email: 1 }, { unique: true });

// Pre-save: hash password
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Instance method: compare password
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Instance method: generate JWT
userSchema.methods.generateAuthToken = function () {
  return signToken({
    id: this._id,
    email: this.email,
    role: this.role,
    patientId: this.patientId,
    name: this.name,
  });
};

// Instance method: generate refresh token
userSchema.methods.generateRefreshToken = function () {
  return signRefreshToken({
    id: this._id,
    email: this.email,
    role: this.role,
  });
};

module.exports = mongoose.model('User', userSchema);
