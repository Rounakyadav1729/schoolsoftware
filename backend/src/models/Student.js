const mongoose = require('mongoose');

const studentSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    studentId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    fatherName: { type: String, trim: true, default: '' },
    motherName: { type: String, trim: true, default: '' },
    class: { type: String, required: true, trim: true },
    section: { type: String, trim: true, default: '' },
    mobile: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '' },
    dob: { type: Date },
    admissionDate: { type: Date, default: Date.now },
    photo: { type: String, default: '' },
  },
  { timestamps: true }
);

// Student ID is unique only within a school
studentSchema.index({ schoolId: 1, studentId: 1 }, { unique: true });

module.exports = mongoose.model('Student', studentSchema);
