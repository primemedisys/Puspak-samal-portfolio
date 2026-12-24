import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { createEnquiry, listEnquiries, updateEnquiryStatus } from '../controllers/enquiryController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { enquiryLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { CONTACT_METHODS, ENQUIRY_STATUSES, ENQUIRY_TYPES, LOCATIONS } from '../models/Enquiry.js';
import { normalizePhone } from '../utils/phone.js';

const router = Router();

router.post(
  '/',
  enquiryLimiter,
  validate([
    body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Please enter your name.'),
    body('phone')
      .isString()
      .custom((v) => Boolean(normalizePhone(v)))
      .withMessage('Please enter a valid 10-digit mobile number.'),
    body('email').optional({ values: 'falsy' }).isEmail().withMessage('Please enter a valid email address.').isLength({ max: 120 }),
    body('enquiryType').optional().isIn(ENQUIRY_TYPES).withMessage('Unknown enquiry type.'),
    body('preferredContact').optional().isIn(CONTACT_METHODS).withMessage('Unknown contact method.'),
    body('location').optional().isIn(LOCATIONS).withMessage('Unknown location.'),
    body('message').isString().trim().isLength({ min: 5, max: 600 }).withMessage('Please add a short message (up to 600 characters).'),
    body('consent').equals('true').withMessage('Please confirm that we may contact you.'),
    body('subject').optional({ values: 'falsy' }).isString().trim().isLength({ max: 120 }).withMessage('Subject can be up to 120 characters.'),
    body('clinic').optional({ values: 'falsy' }).isMongoId().withMessage('Please choose one of the listed clinics.'),
    body('preferredDate')
      .optional({ values: 'falsy' })
      .isISO8601({ strict: true })
      .withMessage('Please choose a valid date.')
      .custom((v) => new Date(v) >= new Date(Date.now() - 36 * 3600 * 1000))
      .withMessage('Please choose today or a later date.')
      .toDate(),
    body('preferredTime').optional({ values: 'falsy' }).isString().trim().isLength({ max: 40 }),
    body('website').optional().isString(),
  ]),
  createEnquiry
);

// Viewing and handling enquiries requires a staff login (admin or receptionist).
router.get(
  '/',
  requireAuth,
  validate([query('status').optional().isIn(ENQUIRY_STATUSES)]),
  listEnquiries
);
router.patch(
  '/:id',
  requireAuth,
  validate([param('id').isMongoId().withMessage('Invalid enquiry id.'), body('status').isIn(ENQUIRY_STATUSES).withMessage('Unknown status.')]),
  updateEnquiryStatus
);

export default router;
