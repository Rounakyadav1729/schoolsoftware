const Fee = require('../models/Fee');
const crud = require('../utils/crudFactory');

module.exports = crud({
  Model: Fee,
  label: 'Fee record',
  logType: 'fee',
  fields: ['receiptNo', 'studentName', 'class', 'feeAmount', 'paidAmount', 'paymentDate'],
  searchFields: ['studentName', 'receiptNo', 'class'],
  filterFields: ['class', 'paymentStatus'],
  autoId: { key: 'receiptNo', counter: 'receipt', prefix: 'RCP', pad: 6 },
  nameKey: 'studentName',
  filename: 'fees',
  csvColumns: [
    { key: 'receiptNo', label: 'Receipt No' },
    { key: 'studentName', label: 'Student Name' },
    { key: 'class', label: 'Class' },
    { key: 'feeAmount', label: 'Fee Amount' },
    { key: 'paidAmount', label: 'Paid Amount' },
    { key: 'remainingAmount', label: 'Remaining Amount' },
    { key: 'paymentDate', label: 'Payment Date' },
    { key: 'paymentStatus', label: 'Status' },
  ],
});
