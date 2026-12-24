import { Router } from 'express';
import { getHero, getPortfolio, getSettings, getSummary, updateSettings } from '../controllers/portfolioController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';

const router = Router();

router.get('/', getPortfolio); // public, published content only
router.get('/settings', getSettings);
router.get('/hero', getHero);
router.put('/settings', requireAuth, requireRole('admin'), updateSettings);
router.get('/summary', requireAuth, requireRole('admin'), getSummary);

export default router;
