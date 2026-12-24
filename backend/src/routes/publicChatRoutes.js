import { Router } from 'express';
import { body, param } from 'express-validator';
import { chatStatus, endChat, sendChatMessage, startChat } from '../controllers/publicChatController.js';
import { chatMessageLimiter, chatStartLimiter } from '../middleware/rateLimit.js';
import { validate } from '../middleware/validate.js';
import { normalizePhone } from '../utils/phone.js';

// Public website chat widget. Rate-limited; no login.
const router = Router();
const idParam = param('id').isMongoId().withMessage('Invalid chat.');

router.get('/status', chatStatus);
router.post(
  '/',
  chatStartLimiter,
  validate([
    body('name').isString().trim().isLength({ min: 2, max: 80 }).withMessage('Please enter your name.'),
    body('phone').isString().custom((v) => Boolean(normalizePhone(v))).withMessage('Please enter a valid 10-digit mobile number.'),
    body('consent').equals('true').withMessage('Please agree before starting the chat.'),
    body('website').optional().isString(),
  ]),
  startChat
);
router.post(
  '/:id/messages',
  chatMessageLimiter,
  validate([idParam, body('text').isString().trim().isLength({ min: 1, max: 500 }).withMessage('Write a message (up to 500 characters).')]),
  sendChatMessage
);
router.post('/:id/end', chatMessageLimiter, validate([idParam]), endChat);

export default router;
