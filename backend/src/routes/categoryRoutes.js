import { Router } from 'express';
import { body, param } from 'express-validator';
import { createCategory, deleteCategory, listCategories, updateCategory } from '../controllers/categoryController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(requireAuth);

// Everyone on staff can read categories; only the doctor (admin) manages them.
router.get('/', listCategories);
router.post(
  '/',
  requireRole('admin'),
  validate([
    body('name').isString().trim().isLength({ min: 2, max: 60 }).withMessage('Category name must be 2–60 characters.'),
    body('description').optional().isString().trim().isLength({ max: 200 }),
  ]),
  createCategory
);
router.put(
  '/:id',
  requireRole('admin'),
  validate([
    param('id').isMongoId(),
    body('name').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Category name must be 2–60 characters.'),
    body('description').optional().isString().trim().isLength({ max: 200 }),
    body('isActive').optional().isBoolean().toBoolean(),
    body('order').optional().isInt({ min: 0, max: 1000 }).toInt(),
  ]),
  updateCategory
);
router.delete('/:id', requireRole('admin'), validate([param('id').isMongoId()]), deleteCategory);

export default router;
