import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { integrationStatus, receiveCallEvents, runSyncNow } from '../controllers/integrationController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

// Server-to-server webhook from the Python AI service. Authenticated by HMAC signature, not by login.
router.post(
  '/python/call-events',
  rateLimit({ windowMs: 60 * 1000, limit: 600, standardHeaders: 'draft-8', legacyHeaders: false }),
  receiveCallEvents
);

// Integration status and manual sync – doctor only (receptionists cannot see AI configuration).
router.get('/status', requireAuth, requireRole('admin'), integrationStatus);
router.post('/sync', requireAuth, requireRole('admin'), runSyncNow);

export default router;
