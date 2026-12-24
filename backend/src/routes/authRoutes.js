import { Router } from 'express';
import { body } from 'express-validator';
import { changePassword, forgotPassword, login, logout, me, register, resetPassword } from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { forgotPasswordLimiter, loginLimiter, registerLimiter, resetPasswordLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { ROLES } from '../models/User.js';
import { normalizePhone } from '../utils/phone.js';

const router = Router();

router.post(
  '/login',
  loginLimiter,
  validate([
    body('identifier').isString().trim().notEmpty().withMessage('Enter your email address or phone number.').isLength({ max: 120 }),
    body('password').isString().notEmpty().withMessage('Enter your password.').isLength({ max: 128 }),
    body('role').isIn(ROLES).withMessage('Choose Admin / Doctor or Receptionist login.'),
  ]),
  login
);

router.post(
  '/register',
  registerLimiter,
  validate([
    body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Enter your full name.'),
    body('email').isString().trim().isEmail().withMessage('Enter a valid email address.').isLength({ max: 120 }).toLowerCase(),
    body('phone')
      .isString()
      .custom((v) => Boolean(normalizePhone(v)))
      .withMessage('Enter a valid 10-digit mobile number.'),
    body('password')
      .isString()
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters.')
      .matches(/[A-Za-z]/)
      .withMessage('Password must include a letter.')
      .matches(/\d/)
      .withMessage('Password must include a number.'),
    body('confirmPassword')
      .custom((v, { req }) => v === req.body.password)
      .withMessage('Passwords do not match.'),
  ]),
  register
);

router.post(
  '/forgot-password',
  forgotPasswordLimiter,
  validate([body('email').isString().trim().isEmail().withMessage('Enter a valid email address.').isLength({ max: 120 }).toLowerCase()]),
  forgotPassword
);
router.post(
  '/reset-password',
  resetPasswordLimiter,
  validate([
    body('token').isString().isLength({ min: 20, max: 200 }).withMessage('This reset link is invalid.'),
    body('password')
      .isString()
      .isLength({ min: 8, max: 128 })
      .withMessage('Password must be at least 8 characters.')
      .matches(/[A-Za-z]/)
      .withMessage('Password must include a letter.')
      .matches(/\d/)
      .withMessage('Password must include a number.'),
    body('confirmPassword')
      .custom((v, { req }) => v === req.body.password)
      .withMessage('Passwords do not match.'),
  ]),
  resetPassword
);

router.get('/me', requireAuth, me);
router.post(
  '/change-password',
  requireAuth,
  loginLimiter, // failed attempts count towards the same brute-force limit
  validate([
    body('currentPassword').isString().notEmpty().withMessage('Enter your current password.').isLength({ max: 128 }),
    body('newPassword')
      .isString()
      .isLength({ min: 8, max: 128 })
      .withMessage('New password must be at least 8 characters.')
      .matches(/[A-Za-z]/)
      .withMessage('New password must include a letter.')
      .matches(/\d/)
      .withMessage('New password must include a number.'),
    body('confirmPassword')
      .custom((v, { req }) => v === req.body.newPassword)
      .withMessage('Passwords do not match.'),
  ]),
  changePassword
);
router.post('/logout', logout);

export default router;
