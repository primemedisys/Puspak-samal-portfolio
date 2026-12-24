import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  archivePatient,
  createPatient,
  getPatient,
  importPatients,
  listPatients,
  restorePatient,
  updatePatient,
} from '../controllers/patientController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';
import { spreadsheetUpload } from '../middleware/upload.js';
import { GENDERS, LANGUAGES } from '../models/Patient.js';
import { normalizePhone } from '../utils/phone.js';
import { isDateOnly } from '../utils/dates.js';

const router = Router();
router.use(requireAuth); // admin and receptionist

const dateField = (field) =>
  body(field).optional({ values: 'falsy' }).custom(isDateOnly).withMessage('Use a valid date (YYYY-MM-DD).');

// `required` is false for updates, where only the fields sent are changed.
const patientRules = (required) => [
  (required ? body('name') : body('name').optional()).isString().trim().isLength({ min: 2, max: 100 }).withMessage('Enter the patient’s name (2–100 characters).'),
  (required ? body('phone') : body('phone').optional())
    .custom((v) => Boolean(normalizePhone(v)))
    .withMessage('Enter a valid 10-digit mobile number.'),
  (required ? body('category') : body('category').optional()).isMongoId().withMessage('Choose a patient category.'),
  body('age').optional({ values: 'falsy' }).isInt({ min: 0, max: 120 }).withMessage('Age must be between 0 and 120.').toInt(),
  body('gender').optional({ values: 'falsy' }).isIn(GENDERS).withMessage('Choose male, female or other.'),
  body('preferredLanguage').optional({ values: 'falsy' }).isIn(LANGUAGES).withMessage('Choose Odia, Hindi or English.'),
  body('treatmentCategory').optional().isString().trim().isLength({ max: 100 }),
  body('notes').optional().isString().trim().isLength({ max: 2000 }).withMessage('Notes can be up to 2000 characters.'),
  body('doNotCall').optional().isBoolean().toBoolean(),
  body('surgery').optional({ values: 'null' }).isObject(),
  body('surgery.name').optional({ values: 'falsy' }).isString().trim().isLength({ max: 120 }),
  body('surgery.notes').optional({ values: 'falsy' }).isString().trim().isLength({ max: 500 }),
  dateField('surgery.date'),
  dateField('dateOfBirth'),
  dateField('appointmentDate'),
  dateField('followUpDate'),
];

const idParam = param('id').isMongoId().withMessage('Invalid patient id.');

router.get(
  '/',
  validate([
    query('category').optional().custom((v) => v.split(',').every((id) => /^[a-f\d]{24}$/i.test(id))).withMessage('Invalid category filter.'),
    query('followUp').optional().isIn(['today', 'overdue', 'due', 'upcoming', 'week', 'none']),
    query('followUpFrom').optional().custom(isDateOnly),
    query('followUpTo').optional().custom(isDateOnly),
    query('gender').optional().isIn(GENDERS),
    query('search').optional().isString().isLength({ max: 100 }),
  ]),
  listPatients
);
// Import must be declared before "/:id".
router.post('/import', spreadsheetUpload, importPatients);
router.get('/:id', validate([idParam]), getPatient);
router.post('/', validate(patientRules(true)), createPatient);
router.put('/:id', validate([idParam, ...patientRules(false)]), updatePatient);
router.delete('/:id', requireRole('admin'), validate([idParam]), archivePatient);
router.patch('/:id/restore', requireRole('admin'), validate([idParam]), restorePatient);

export default router;
