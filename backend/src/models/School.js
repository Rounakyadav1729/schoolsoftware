const mongoose = require('mongoose');

const schoolSchema = new mongoose.Schema(
  {
    schoolName: { type: String, required: true, trim: true },
    ownerEmail: { type: String, required: true, unique: true, lowercase: true, trim: true },
    subscriptionStatus: {
      type: String,
      enum: ['trial', 'active', 'expired', 'cancelled'],
      default: 'trial',
    },
    logo: { type: String, default: '' }, // base64 data URL or hosted URL
    mobile: { type: String, default: '' },
    address: { type: String, default: '' },
    principalName: { type: String, default: '' },
    preferences: {
      theme: { type: String, enum: ['light', 'dark'], default: 'light' },
      currency: { type: String, default: '₹' },
      academicYear: { type: String, default: '' },
    },
  },
  { timestamps: true } // createdAt = created date
);

module.exports = mongoose.model('School', schoolSchema);
