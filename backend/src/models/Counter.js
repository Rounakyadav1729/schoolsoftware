const mongoose = require('mongoose');

// Per-school auto-increment counters (student IDs, teacher IDs, receipt numbers)
const counterSchema = new mongoose.Schema({
  schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true },
  key: { type: String, required: true },
  seq: { type: Number, default: 0 },
});

counterSchema.index({ schoolId: 1, key: 1 }, { unique: true });

counterSchema.statics.next = async function (schoolId, key) {
  const doc = await this.findOneAndUpdate(
    { schoolId, key },
    { $inc: { seq: 1 } },
    { new: true, upsert: true, setDefaultsOnInsert: true }
  );
  return doc.seq;
};

module.exports = mongoose.model('Counter', counterSchema);
