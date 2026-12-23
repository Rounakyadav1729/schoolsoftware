const crypto = require('crypto');
const mongoose = require('mongoose');
const School = require('../models/School');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { signToken } = require('../utils/token');
const logActivity = require('../utils/logActivity');

const EMAIL_RX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const publicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  schoolId: u.schoolId,
});

// POST /api/auth/signup  -> creates a new school (tenant) + its first admin user
exports.signup = asyncHandler(async (req, res) => {
  const { schoolName, email, password, confirmPassword } = req.body;

  if (!schoolName || !email || !password) {
    return res.status(400).json({ message: 'School name, email and password are required' });
  }
  if (!EMAIL_RX.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  if (confirmPassword !== undefined && password !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }

  const normalizedEmail = email.toLowerCase().trim();
  if (await User.findOne({ email: normalizedEmail })) {
    return res.status(409).json({ message: 'An account with this email already exists' });
  }

  const school = await School.create({ schoolName, ownerEmail: normalizedEmail });
  let user;
  try {
    user = await User.create({
      schoolId: school._id,
      name: 'School Admin',
      email: normalizedEmail,
      password,
      role: 'admin',
    });
  } catch (err) {
    await School.findByIdAndDelete(school._id); // don't leave an orphan tenant behind
    throw err;
  }

  res.status(201).json({ token: signToken(user), user: publicUser(user), school });
});

// POST /api/auth/login
exports.login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    return res.status(401).json({ message: 'Invalid email or password' });
  }
  if (!user.isActive) return res.status(403).json({ message: 'This account has been disabled' });

  const school = await School.findById(user.schoolId);
  res.json({ token: signToken(user), user: publicUser(user), school });
});

// GET /api/auth/me
exports.me = asyncHandler(async (req, res) => {
  const school = await School.findById(req.user.schoolId);
  res.json({ user: publicUser(req.user), school });
});

// PUT /api/auth/change-password
exports.changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: 'Current and new password are required' });
  }
  if (newPassword.length < 6) return res.status(400).json({ message: 'New password must be at least 6 characters' });

  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    return res.status(400).json({ message: 'Current password is incorrect' });
  }
  user.password = newPassword;
  await user.save();
  res.json({ message: 'Password updated successfully' });
});

// POST /api/auth/forgot-password
// No email provider is bundled. In development the reset link is returned in the response;
// in production wire sendResetEmail() to your provider (SendGrid, SES, Resend, etc.).
exports.forgotPassword = asyncHandler(async (req, res) => {
  const generic = { message: 'If that email exists, a password reset link has been sent.' };
  const user = await User.findOne({ email: String(req.body.email || '').toLowerCase().trim() });
  if (!user) return res.json(generic);

  const token = crypto.randomBytes(32).toString('hex');
  user.resetTokenHash = crypto.createHash('sha256').update(token).digest('hex');
  user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim();
  const resetUrl = `${clientUrl}/reset-password/${token}`;

  if (process.env.NODE_ENV !== 'production') {
    return res.json({ ...generic, devResetUrl: resetUrl });
  }
  // TODO: await sendResetEmail(user.email, resetUrl);
  console.log(`[forgot-password] reset link for ${user.email}: ${resetUrl}`);
  res.json(generic);
});

// POST /api/auth/reset-password/:token
exports.resetPassword = asyncHandler(async (req, res) => {
  const { password } = req.body;
  if (!password || password.length < 6) {
    return res.status(400).json({ message: 'Password must be at least 6 characters' });
  }
  const hash = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetTokenHash: hash,
    resetTokenExpires: { $gt: new Date() },
  }).select('+resetTokenHash +resetTokenExpires');
  if (!user) return res.status(400).json({ message: 'Reset link is invalid or has expired' });

  user.password = password;
  user.resetTokenHash = undefined;
  user.resetTokenExpires = undefined;
  await user.save();
  res.json({ message: 'Password reset successful. You can now log in.' });
});

// ---- User management (admin only) ----

// GET /api/users
exports.listUsers = asyncHandler(async (req, res) => {
  const users = await User.find({ schoolId: req.user.schoolId }).sort({ createdAt: 1 }).lean();
  res.json(users.map((u) => ({ ...u, id: u._id })));
});

// POST /api/users
exports.createUser = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !email || !password) return res.status(400).json({ message: 'Name, email and password are required' });
  if (!EMAIL_RX.test(email)) return res.status(400).json({ message: 'Enter a valid email address' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });

  const user = await User.create({
    schoolId: req.user.schoolId,
    name,
    email,
    password,
    role: role === 'admin' ? 'admin' : 'staff',
  });
  logActivity(req, 'user', `User added: ${user.name} (${user.role})`);
  res.status(201).json(publicUser(user));
});

// PUT /api/users/:id
exports.updateUser = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid ID format' });
  const user = await User.findOne({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!user) return res.status(404).json({ message: 'User not found' });

  const isSelf = String(user._id) === String(req.user._id);
  const { name, role, isActive, password } = req.body;
  if (name !== undefined) user.name = name;
  if (role !== undefined && !isSelf) user.role = role === 'admin' ? 'admin' : 'staff';
  if (isActive !== undefined && !isSelf) user.isActive = !!isActive;
  if (password) {
    if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
    user.password = password;
  }
  await user.save();
  logActivity(req, 'user', `User updated: ${user.name}`);
  res.json(publicUser(user));
});

// DELETE /api/users/:id
exports.deleteUser = asyncHandler(async (req, res) => {
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ message: 'You cannot delete your own account' });
  }
  const user = await User.findOneAndDelete({ _id: req.params.id, schoolId: req.user.schoolId });
  if (!user) return res.status(404).json({ message: 'User not found' });
  logActivity(req, 'user', `User removed: ${user.name}`);
  res.json({ message: 'User deleted' });
});
