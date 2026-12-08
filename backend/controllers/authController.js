const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const SALT_ROUNDS = 10;

/** Signs a JWT that carries only the user id and role, valid for 1 hour. */
function signToken(user) {
  return jwt.sign({ id: user._id.toString(), role: user.role }, process.env.JWT_SECRET, { expiresIn: '1h' });
}

/** Whitelisted user fields that are safe to send to the client (never the password hash). */
function toSafeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
    doctorProfile: user.doctorProfile || null,
  };
}

/**
 * POST /api/v1/auth/register
 * Public. Always creates a "patient" – any role in the body is ignored.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body || {};

  if (!name || !email || !password || !phone) {
    throw new AppError('Name, email, password and phone are all required.', 400);
  }
  if (typeof password !== 'string' || password.length < 6) {
    throw new AppError('Password must be at least 6 characters long.', 400);
  }

  const existing = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (existing) {
    throw new AppError('Email is already registered.', 409);
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // role is hard-coded: a client cannot register itself as doctor/admin.
  // (A simultaneous duplicate would still be stopped by the unique email index -> 409.)
  const user = await User.create({
    name,
    email,
    phone,
    password: hashedPassword,
    role: 'patient',
  });

  res.status(201).json({
    success: true,
    message: 'Registration successful. Please log in.',
    user: toSafeUser(user),
  });
});

/**
 * POST /api/v1/auth/login
 * Public. Returns a 1-hour JWT plus safe user info.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body || {};

  if (!email || !password) {
    throw new AppError('Email and password are required.', 400);
  }

  // password has select:false, so we must ask for it explicitly to compare.
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select('+password');

  // Same message for "no such user" and "wrong password" so attackers can't enumerate emails.
  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  res.status(200).json({
    success: true,
    message: 'Login successful.',
    token: signToken(user),
    user: toSafeUser(user),
  });
});

/**
 * GET /api/v1/auth/me
 * Protected. Returns the logged-in user's profile (used by the frontend to validate a stored token).
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id).populate('doctorProfile', 'name specialization consultationFee isAvailable');
  if (!user) throw new AppError('User no longer exists.', 401);
  res.status(200).json({ success: true, user: { ...toSafeUser(user), doctorProfile: user.doctorProfile } });
});

module.exports = { register, login, getMe };
