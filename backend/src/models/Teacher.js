const mongoose = require('mongoose');

const teacherSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    teacherId: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    qualification: { type: String, trim: true, default: '' },
    experience: { type: Number, default: 0 }, // years
    mobile: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    address: { type: String, trim: true, default: '' },
    joiningDate: { type: Date, default: Date.now },
    salary: { type: Number, default: 0 },
    photo: { type: String, default: '' },
  },
  { timestamps: true }
);

teacherSchema.index({ schoolId: 1, teacherId: 1 }, { unique: true });

module.exports = mongoose.model('Teacher', teacherSchema);
