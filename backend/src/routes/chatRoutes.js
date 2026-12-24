import { Router } from 'express';
import { body, param, query } from 'express-validator';
import {
  acknowledgeAttention,
  endConversation,
  getConversation,
  listConversations,
  sendMessage,
  startConversation,
} from '../controllers/chatController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validate } from '../middleware/validate.js';
import { normalizePhone } from '../utils/phone.js';

const router = Router();
router.use(requireAuth); // admin and receptionist

const idParam = param('id').isMongoId().withMessage('Invalid conversation id.');

router.get('/conversations', validate([query('status').optional().isIn(['active', 'ended']), query('search').optional().isLength({ max: 80 })]), listConversations);
router.get('/conversations/:id', validate([idParam]), getConversation);
router.post(
  '/conversations',
  validate([
    body('patientId').optional().isMongoId().withMessage('Invalid patient.'),
    body('name').optional().isString().trim().isLength({ max: 100 }),
    body('phone')
      .if(body('patientId').not().exists())
      .custom((v) => Boolean(normalizePhone(v)))
      .withMessage('Enter a valid 10-digit mobile number.'),
  ]),
  startConversation
);
router.post(
  '/conversations/:id/messages',
  validate([idParam, body('text').isString().trim().isLength({ min: 1, max: 1000 }).withMessage('Write a message (up to 1000 characters).')]),
  sendMessage
);
router.post('/conversations/:id/end', validate([idParam]), endConversation);
router.patch('/conversations/:id/attention', validate([idParam, body('needsAttention').isBoolean().toBoolean()]), acknowledgeAttention);

export default router;
