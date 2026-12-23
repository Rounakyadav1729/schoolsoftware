const mongoose = require('mongoose');

const feeSchema = new mongoose.Schema(
  {
    schoolId: { type: mongoose.Schema.Types.ObjectId, ref: 'School', required: true, index: true },
    receiptNo: { type: String, required: true },
    studentName: { type: String, required: true, trim: true },
    class: { type: String, required: true, trim: true },
    feeAmount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    remainingAmount: { type: Number, default: 0, min: 0 },
    paymentDate: { type: Date, default: Date.now },
    paymentStatus: { type: String, enum: ['Paid', 'Pending', 'Partial'], default: 'Pending' },
  },
  { timestamps: true }
);

feeSchema.index({ schoolId: 1, receiptNo: 1 }, { unique: true });

// Derive remaining amount and status from amounts so they can never disagree
feeSchema.pre('validate', function (next) {
  if (this.paidAmount > this.feeAmount) this.paidAmount = this.feeAmount;
  this.remainingAmount = Math.max(this.feeAmount - this.paidAmount, 0);
  if (this.paidAmount <= 0) this.paymentStatus = 'Pending';
  else if (this.remainingAmount === 0) this.paymentStatus = 'Paid';
  else this.paymentStatus = 'Partial';
  next();
});

module.exports = mongoose.model('Fee', feeSchema);
