const express = require('express');
const { protect, authorize } = require('../middleware/auth');
const rateLimit = require('express-rate-limit');

const auth = require('../controllers/authController');
const school = require('../controllers/schoolController');
const dashboard = require('../controllers/dashboardController');
const students = require('../controllers/studentController');
const teachers = require('../controllers/teacherController');
const fees = require('../controllers/feeController');

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many attempts. Please try again in a few minutes.' },
});

// ---------- Public ----------
router.post('/auth/signup', authLimiter, auth.signup);
router.post('/auth/login', authLimiter, auth.login);
router.post('/auth/forgot-password', authLimiter, auth.forgotPassword);
router.post('/auth/reset-password/:token', authLimiter, auth.resetPassword);

// ---------- Everything below requires a valid JWT ----------
router.use(protect);

router.get('/auth/me', auth.me);
router.put('/auth/change-password', auth.changePassword);

router.get('/dashboard', dashboard.getDashboard);
router.get('/reports/summary', dashboard.getReports);

router.get('/school', school.getSchool);
router.put('/school', authorize('admin'), school.updateSchool);

// User management (admin only)
router.get('/users', authorize('admin'), auth.listUsers);
router.post('/users', authorize('admin'), auth.createUser);
router.put('/users/:id', authorize('admin'), auth.updateUser);
router.delete('/users/:id', authorize('admin'), auth.deleteUser);

// Staff can read/add/edit; only admins can delete
const mountCrud = (path, c) => {
  router.get(`/${path}/export`, c.exportCsv); // must be before /:id
  router.get(`/${path}`, c.list);
  router.post(`/${path}`, c.create);
  router.get(`/${path}/:id`, c.getOne);
  router.put(`/${path}/:id`, c.update);
  router.delete(`/${path}/:id`, authorize('admin'), c.remove);
};

mountCrud('students', students);
mountCrud('teachers', teachers);
mountCrud('fees', fees);

module.exports = router;
