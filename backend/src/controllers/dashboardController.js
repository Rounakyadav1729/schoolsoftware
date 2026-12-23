const mongoose = require('mongoose');
const Student = require('../models/Student');
const Teacher = require('../models/Teacher');
const Fee = require('../models/Fee');
const Activity = require('../models/Activity');
const asyncHandler = require('../utils/asyncHandler');

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// GET /api/dashboard
exports.getDashboard = asyncHandler(async (req, res) => {
  const schoolId = new mongoose.Types.ObjectId(req.user.schoolId);
  const now = new Date();
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const [
    totalStudents,
    totalTeachers,
    feeTotals,
    recentAdmissionsCount,
    recentAdmissions,
    monthlyFees,
    classWise,
    statusWise,
    activities,
  ] = await Promise.all([
    Student.countDocuments({ schoolId }),
    Teacher.countDocuments({ schoolId }),
    Fee.aggregate([
      { $match: { schoolId } },
      { $group: { _id: null, collected: { $sum: '$paidAmount' }, pending: { $sum: '$remainingAmount' } } },
    ]),
    Student.countDocuments({ schoolId, admissionDate: { $gte: thirtyDaysAgo } }),
    Student.find({ schoolId }).sort({ admissionDate: -1, createdAt: -1 }).limit(5)
      .select('name studentId class section admissionDate photo').lean(),
    Fee.aggregate([
      { $match: { schoolId, paymentDate: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { y: { $year: '$paymentDate' }, m: { $month: '$paymentDate' } },
          collected: { $sum: '$paidAmount' },
          pending: { $sum: '$remainingAmount' },
        },
      },
    ]),
    Student.aggregate([
      { $match: { schoolId } },
      { $group: { _id: '$class', count: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Fee.aggregate([{ $match: { schoolId } }, { $group: { _id: '$paymentStatus', count: { $sum: 1 } } }]),
    Activity.find({ schoolId }).sort({ createdAt: -1 }).limit(8).lean(),
  ]);

  // Always return the last 6 months, even months with no data
  const monthly = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const hit = monthlyFees.find((x) => x._id.y === d.getFullYear() && x._id.m === d.getMonth() + 1);
    monthly.push({
      label: `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      collected: hit ? hit.collected : 0,
      pending: hit ? hit.pending : 0,
    });
  }

  res.json({
    totals: {
      students: totalStudents,
      teachers: totalTeachers,
      feesCollected: feeTotals[0]?.collected || 0,
      pendingFees: feeTotals[0]?.pending || 0,
      recentAdmissions: recentAdmissionsCount,
    },
    monthlyFees: monthly,
    classWise: classWise.map((c) => ({ label: c._id || 'N/A', count: c.count })),
    feeStatus: statusWise.map((s) => ({ label: s._id, count: s.count })),
    recentAdmissions,
    activities,
  });
});

// GET /api/reports/summary
exports.getReports = asyncHandler(async (req, res) => {
  const schoolId = new mongoose.Types.ObjectId(req.user.schoolId);

  const [classFees, sectionStudents, topPending, salary] = await Promise.all([
    Fee.aggregate([
      { $match: { schoolId } },
      {
        $group: {
          _id: '$class',
          records: { $sum: 1 },
          totalFee: { $sum: '$feeAmount' },
          collected: { $sum: '$paidAmount' },
          pending: { $sum: '$remainingAmount' },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Student.aggregate([
      { $match: { schoolId } },
      { $group: { _id: { class: '$class', section: '$section' }, count: { $sum: 1 } } },
      { $sort: { '_id.class': 1, '_id.section': 1 } },
    ]),
    Fee.find({ schoolId, remainingAmount: { $gt: 0 } })
      .sort({ remainingAmount: -1 }).limit(10)
      .select('studentName class remainingAmount paymentStatus').lean(),
    Teacher.aggregate([
      { $match: { schoolId } },
      { $group: { _id: null, total: { $sum: '$salary' }, count: { $sum: 1 } } },
    ]),
  ]);

  res.json({
    classFees: classFees.map((c) => ({ class: c._id, ...c, _id: undefined })),
    sectionStudents: sectionStudents.map((s) => ({ class: s._id.class, section: s._id.section || '-', count: s.count })),
    topPending,
    monthlySalaryBill: salary[0]?.total || 0,
    teacherCount: salary[0]?.count || 0,
  });
});
