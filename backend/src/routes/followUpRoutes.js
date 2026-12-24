import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { createFollowUp, listFollowUps, updateFollowUp } from '../controllers/followUpController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { FOLLOW_UP_STATUSES, FOLLOW_UP_TYPES } from '../models/FollowUp.js';
import { isDateOnly } from '../utils/dates.js';

const router = Router();
router.use(requireAuth);

router.get(
  '/',
  validate([
    query('date').optional().isIn(['today', 'overdue', 'due', 'upcoming', 'week']),
    query('status').optional().custom((v) => v.split(',').every((s) => FOLLOW_UP_STATUSES.includes(s))).withMessage('Unknown status.'),
    query('from').optional().custom(isDateOnly),
    query('to').optional().custom(isDateOnly),
    query('patient').optional().isMongoId(),
    query('type').optional().isIn(FOLLOW_UP_TYPES),
  ]),
  listFollowUps
);

router.post(
  '/',
  validate([
    body('patient').isMongoId().withMessage('Choose a patient.'),
    body('dueDate').custom(isDateOnly).withMessage('Choose a valid due date.'),
    body('type').optional().isIn(FOLLOW_UP_TYPES),
    body('notes').optional().isString().trim().isLength({ max: 1000 }),
  ]),
  createFollowUp
);

router.put(
  '/:id',
  validate([
    param('id').isMongoId().withMessage('Invalid follow-up id.'),
    body('dueDate').optional().custom(isDateOnly).withMessage('Choose a valid due date.'),
    body('type').optional().isIn(FOLLOW_UP_TYPES),
    body('status').optional().isIn(FOLLOW_UP_STATUSES).withMessage('Unknown status.'),
    body('notes').optional({ values: 'null' }).isString().trim().isLength({ max: 1000 }),
  ]),
  updateFollowUp
);

export default router;
