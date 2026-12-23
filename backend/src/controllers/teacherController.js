const Teacher = require('../models/Teacher');
const crud = require('../utils/crudFactory');

module.exports = crud({
  Model: Teacher,
  label: 'Teacher',
  logType: 'teacher',
  fields: [
    'teacherId', 'name', 'subject', 'qualification', 'experience', 'mobile',
    'email', 'address', 'joiningDate', 'salary', 'photo',
  ],
  searchFields: ['name', 'teacherId', 'subject', 'mobile', 'email'],
  filterFields: ['subject'],
  autoId: { key: 'teacherId', counter: 'teacher', prefix: 'TCH', pad: 4 },
  filename: 'teachers',
  csvColumns: [
    { key: 'teacherId', label: 'Teacher ID' },
    { key: 'name', label: 'Name' },
    { key: 'subject', label: 'Subject' },
    { key: 'qualification', label: 'Qualification' },
    { key: 'experience', label: 'Experience (yrs)' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' },
    { key: 'joiningDate', label: 'Joining Date' },
    { key: 'salary', label: 'Salary' },
  ],
});
