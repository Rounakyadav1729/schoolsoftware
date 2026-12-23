const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    message: { type: String, required: true },
    type: { type: String, enum: ['student', 'teacher', 'fee', 'user', 'system'], default: 'system' },
    actor: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Activity', activitySchema);
