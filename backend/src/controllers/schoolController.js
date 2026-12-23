const School = require('../models/School');
const asyncHandler = require('../utils/asyncHandler');
const logActivity = require('../utils/logActivity');

// GET /api/school
exports.getSchool = asyncHandler(async (req, res) => {
  const school = await School.findById(req.user.schoolId);
  if (!school) return res.status(404).json({ message: 'School not found' });
  res.json(school);
});

// PUT /api/school  (admin)
exports.updateSchool = asyncHandler(async (req, res) => {
  const school = await School.findById(req.user.schoolId);
  if (!school) return res.status(404).json({ message: 'School not found' });

  const { schoolName, mobile, address, principalName, logo, preferences } = req.body;
  if (schoolName !== undefined) {
    if (!String(schoolName).trim()) return res.status(400).json({ message: 'School name cannot be empty' });
    school.schoolName = schoolName;
  }
  if (mobile !== undefined) school.mobile = mobile;
  if (address !== undefined) school.address = address;
  if (principalName !== undefined) school.principalName = principalName;
  if (logo !== undefined) school.logo = logo;
  if (preferences) {
    if (preferences.theme === 'light' || preferences.theme === 'dark') school.preferences.theme = preferences.theme;
    if (preferences.currency !== undefined) school.preferences.currency = String(preferences.currency).slice(0, 4);
    if (preferences.academicYear !== undefined) school.preferences.academicYear = String(preferences.academicYear).slice(0, 20);
  }
  await school.save();
  logActivity(req, 'system', 'School profile updated');
  res.json(school);
});
