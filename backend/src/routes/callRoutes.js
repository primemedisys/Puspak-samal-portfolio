import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { agentStatus, createBulkCalls, getCall, listCalls, MAX_BULK_CALLS, streamRecording, syncCall } from '../controllers/callController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { CALL_PURPOSES, CALL_STATUSES } from '../models/Call.js';
import { isDateOnly } from '../utils/dates.js';

const router = Router();
router.use(requireAuth); // admin and receptionist can both forward patients to the AI agent

router.get('/agent-status', agentStatus);

router.post(
  '/bulk',
  validate([
    body('patientIds').isArray({ min: 1, max: MAX_BULK_CALLS }).withMessage(`Select between 1 and ${MAX_BULK_CALLS} patients.`),
    body('patientIds.*').isMongoId().withMessage('Invalid patient id.'),
    body('purpose').optional().isIn(CALL_PURPOSES).withMessage('Unknown call purpose.'),
    body('requestKey').isUUID().withMessage('Missing request key.'),
  ]),
  createBulkCalls
);

router.get(
  '/',
  validate([
    query('status').optional().custom((v) => v.split(',').every((s) => CALL_STATUSES.includes(s))).withMessage('Unknown status.'),
    query('from').optional().custom(isDateOnly),
    query('to').optional().custom(isDateOnly),
    query('patient').optional().isMongoId(),
    query('purpose').optional().isIn(CALL_PURPOSES),
    query('search').optional().isString().isLength({ max: 100 }),
  ]),
  listCalls
);

router.get('/:id', validate([param('id').isMongoId().withMessage('Invalid call id.')]), getCall);
router.get('/:id/recording', validate([param('id').isMongoId().withMessage('Invalid call id.')]), streamRecording);
router.post('/:id/sync', validate([param('id').isMongoId().withMessage('Invalid call id.')]), syncCall);

export default router;
