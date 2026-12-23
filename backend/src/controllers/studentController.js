const Student = require('../models/Student');
const crud = require('../utils/crudFactory');

module.exports = crud({
  Model: Student,
  label: 'Student',
  logType: 'student',
  fields: [
    'studentId', 'name', 'fatherName', 'motherName', 'class', 'section',
    'mobile', 'email', 'address', 'dob', 'admissionDate', 'photo',
  ],
  searchFields: ['name', 'studentId', 'fatherName', 'mobile', 'email'],
  filterFields: ['class', 'section'],
  autoId: { key: 'studentId', counter: 'student', prefix: 'STU', pad: 4 },
  filename: 'students',
  csvColumns: [
    { key: 'studentId', label: 'Student ID' },
    { key: 'name', label: 'Name' },
    { key: 'fatherName', label: 'Father Name' },
    { key: 'motherName', label: 'Mother Name' },
    { key: 'class', label: 'Class' },
    { key: 'section', label: 'Section' },
    { key: 'mobile', label: 'Mobile' },
    { key: 'email', label: 'Email' },
    { key: 'address', label: 'Address' },
    { key: 'dob', label: 'Date of Birth' },
    { key: 'admissionDate', label: 'Admission Date' },
  ],
});
