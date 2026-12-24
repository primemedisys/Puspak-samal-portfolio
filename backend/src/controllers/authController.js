import crypto from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AUTH_COOKIE } from '../middleware/authMiddleware.js';
import { ApiError, sendSuccess } from '../utils/apiResponse.js';
import { looksLikeEmail, normalizePhone } from '../utils/phone.js';
import { isMailConfigured, sendMail } from '../services/mailService.js';

const INVALID_LOGIN = 'Invalid login details. Check your email or phone number, password and selected login type.';

// Compared against when no user matches, so the response time doesn't reveal whether an account exists.
const DUMMY_HASH = await bcrypt.hash('timing-equaliser-not-a-real-password', 12);

const STATUS_MESSAGES = {
  pending: 'Your registration is waiting for the doctor’s approval. You can log in once it is approved.',
  rejected: 'Your registration was not approved. Please contact the clinic.',
  disabled: 'Your access has been disabled. Please contact the doctor.',
};

const cookieOptions = () => ({
  httpOnly: true,
  secure: env.cookie.secure,
  sameSite: env.cookie.sameSite,
  domain: env.cookie.domain,
  path: '/',
});

const findByIdentifier = (identifier) => {
  if (looksLikeEmail(identifier)) return User.findOne({ email: identifier.trim().toLowerCase() }).select('+password');
  const phone = normalizePhone(identifier);
  return phone ? User.findOne({ phone }).select('+password') : null;
};

// POST /api/v1/auth/login   { identifier (email or phone), password, role }
export async function login(req, res) {
  const { identifier, password, role } = req.body;
  const user = await findByIdentifier(identifier);

  const passwordOk = user ? await user.comparePassword(password) : (await bcrypt.compare(password, DUMMY_HASH), false);

  // Selecting "Admin" never grants admin access: the stored role must match the chosen login type.
  if (!user || !passwordOk || user.role !== role) {
    throw new ApiError(401, INVALID_LOGIN, { code: 'INVALID_CREDENTIALS' });
  }
  if (user.status !== 'active') {
    throw new ApiError(403, STATUS_MESSAGES[user.status], { code: `ACCOUNT_${user.status.toUpperCase()}` });
  }

  const token = jwt.sign({ sub: user.id, role: user.role, tv: user.tokenVersion }, env.jwtSecret, {
    expiresIn: `${env.sessionHours}h`,
  });

  user.lastLoginAt = new Date();
  await User.updateOne({ _id: user._id }, { lastLoginAt: user.lastLoginAt });

  res.cookie(AUTH_COOKIE, token, { ...cookieOptions(), maxAge: env.sessionHours * 60 * 60 * 1000 });
  sendSuccess(res, { message: 'Logged in successfully.', data: { user } });
}

// POST /api/v1/auth/register   – receptionist self-registration, always created as "pending".
export async function register(req, res) {
  const { name, email, phone, password } = req.body;
  const normalizedPhone = normalizePhone(phone);

  const existing = await User.findOne({ $or: [{ email }, { phone: normalizedPhone }] }).select('email phone');
  if (existing) {
    const field = existing.email === email ? 'email' : 'phone';
    throw new ApiError(409, `An account with this ${field === 'email' ? 'email address' : 'phone number'} already exists.`, {
      code: 'DUPLICATE',
      details: [{ field, message: 'Already registered' }],
    });
  }

  const user = await User.create({
    name,
    email,
    phone: normalizedPhone,
    password,
    role: 'receptionist', // never taken from the request
    status: 'pending',
  });
  console.log(`New receptionist registration pending approval (user ${user.id})`);

  sendSuccess(res, {
    status: 201,
    message: 'Registration submitted. You can log in once the doctor approves your account.',
    data: { status: user.status },
  });
}

// POST /api/v1/auth/change-password   { currentPassword, newPassword }
// Signs the user out everywhere else (tokenVersion bump) and re-issues the cookie for this session.
export async function changePassword(req, res) {
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.comparePassword(req.body.currentPassword))) {
    throw new ApiError(422, 'Your current password is incorrect.', { code: 'VALIDATION_ERROR', details: [{ field: 'currentPassword', message: 'Incorrect password' }] });
  }
  if (await user.comparePassword(req.body.newPassword)) {
    throw new ApiError(422, 'Choose a password different from the current one.', { code: 'VALIDATION_ERROR', details: [{ field: 'newPassword', message: 'Same as current password' }] });
  }
  user.password = req.body.newPassword;
  user.tokenVersion += 1;
  user.set({ resetTokenHash: undefined, resetTokenExpires: undefined }); // any emailed reset link stops working
  await user.save();

  const token = jwt.sign({ sub: user.id, role: user.role, tv: user.tokenVersion }, env.jwtSecret, { expiresIn: `${env.sessionHours}h` });
  res.cookie(AUTH_COOKIE, token, { ...cookieOptions(), maxAge: env.sessionHours * 60 * 60 * 1000 });
  console.log(`Password changed for user ${user.id}`);
  sendSuccess(res, { message: 'Password changed. Other devices have been signed out.' });
}

const RESET_MINUTES = 30;
const RESET_SENT = `If an active staff account uses that email address, a reset link has been sent. It works for ${RESET_MINUTES} minutes.`;
const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function issueResetLink(email) {
  const user = await User.findOne({ email, status: 'active' });
  if (!user) return;
  const token = crypto.randomBytes(32).toString('base64url');
  await User.updateOne({ _id: user._id }, { resetTokenHash: hashToken(token), resetTokenExpires: new Date(Date.now() + RESET_MINUTES * 60 * 1000) });
  // The token sits after "#", so it is never sent to the web server or in Referer headers.
  await sendMail({
    to: user.email,
    subject: 'Reset your clinic staff password',
    text: [
      `Hello ${user.name},`,
      '',
      'A password reset was requested for your clinic staff account. Set a new password here:',
      `${env.mail.appUrl}/reset-password#${token}`,
      '',
      `The link works once and expires in ${RESET_MINUTES} minutes.`,
      'If you did not ask for this, ignore this email – your password has not changed.',
    ].join('\n'),
  });
}

// POST /api/v1/auth/forgot-password   { email }
export async function forgotPassword(req, res) {
  if (!isMailConfigured()) {
    throw new ApiError(503, 'Password reset by email is not set up yet. Please contact the clinic administrator.', { code: 'MAIL_NOT_CONFIGURED' });
  }
  // Not awaited: the answer and its timing are the same whether or not the account exists.
  issueResetLink(req.body.email).catch((err) => console.error('Password reset email failed:', err.message));
  sendSuccess(res, { message: RESET_SENT });
}

// POST /api/v1/auth/reset-password   { token, password, confirmPassword }
export async function resetPassword(req, res) {
  // Claim the token in one step, so it cannot be used twice.
  const user = await User.findOneAndUpdate(
    { resetTokenHash: hashToken(req.body.token), resetTokenExpires: { $gt: new Date() }, status: 'active' },
    { $unset: { resetTokenHash: 1, resetTokenExpires: 1 } }
  );
  if (!user) {
    throw new ApiError(400, 'This reset link is invalid or has expired. Please request a new one.', { code: 'RESET_INVALID' });
  }
  user.password = req.body.password;
  user.tokenVersion += 1; // signs out every existing session
  await user.save();
  console.log(`Password reset for user ${user.id}`);
  sendSuccess(res, { message: 'Your password has been changed. You can sign in now.' });
}

// GET /api/v1/auth/me
export function me(req, res) {
  sendSuccess(res, { data: { user: req.user } });
}

// POST /api/v1/auth/logout
export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions());
  sendSuccess(res, { message: 'Logged out.' });
}
