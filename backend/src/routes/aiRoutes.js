import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { createKnowledge, deleteKnowledge, listKnowledge, syncAllKnowledge, syncKnowledgeItem, updateKnowledge } from '../controllers/aiController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { validate } from '../middleware/validate.js';
import { KNOWLEDGE_STATUSES } from '../models/KnowledgeBase.js';

const router = Router();

// AI training and knowledge are for the doctor only. Receptionists get 403 here,
// regardless of what the frontend shows.
router.use(requireAuth, requireRole('admin'));

const rules = (required) => [
  (required ? body('topic') : body('topic').optional()).isString().trim().isLength({ min: 2, max: 120 }).withMessage('Topic must be 2–120 characters.'),
  body('category').optional().isString().trim().isLength({ max: 60 }),
  (required ? body('question') : body('question').optional()).isString().trim().isLength({ min: 3, max: 300 }).withMessage('Question must be 3–300 characters.'),
  (required ? body('answer') : body('answer').optional()).isString().trim().isLength({ min: 3, max: 5000 }).withMessage('Answer must be 3–5000 characters.'),
];

router.get('/knowledge', validate([query('status').optional().isIn(KNOWLEDGE_STATUSES), query('search').optional().isLength({ max: 100 })]), listKnowledge);
router.post('/knowledge', validate(rules(true)), createKnowledge);
// Send to the Python AI service (declared before '/knowledge/:id').
router.post('/knowledge/sync', syncAllKnowledge);
router.post('/knowledge/:id/sync', validate([param('id').isMongoId()]), syncKnowledgeItem);
router.put('/knowledge/:id', validate([param('id').isMongoId(), ...rules(false)]), updateKnowledge);
router.delete('/knowledge/:id', validate([param('id').isMongoId()]), deleteKnowledge);

export default router;
