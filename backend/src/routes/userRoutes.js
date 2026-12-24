import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { listStaff, updateStaffStatus } from '../controllers/userController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';
import { STATUSES } from '../models/User.js';

const router = Router();

// Staff management is for the doctor (admin) only.
router.use(requireAuth, requireRole('admin'));

router.get(
  '/',
  validate([
    query('status').optional().isIn(STATUSES).withMessage('Unknown status filter.'),
    query('search').optional().isString().isLength({ max: 80 }),
  ]),
  listStaff
);

router.patch(
  '/:id/status',
  validate([
    param('id').isMongoId().withMessage('Invalid account id.'),
    body('status').isIn(['active', 'rejected', 'disabled']).withMessage('Status must be active, rejected or disabled.'),
    body('reason').optional().isString().trim().isLength({ max: 300 }),
  ]),
  updateStaffStatus
);

export default router;
