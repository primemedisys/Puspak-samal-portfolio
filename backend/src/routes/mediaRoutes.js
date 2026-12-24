import { Router } from 'express';
import { mediaStatus, uploadMedia } from '../controllers/mediaController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { requireRole } from '../middleware/roleMiddleware.js';
import { mediaUpload } from '../middleware/upload.js';

// Website media uploads for the Portfolio CMS – doctor (admin) only.
const router = Router();
router.use(requireAuth, requireRole('admin'));
router.get('/status', mediaStatus);
router.post('/', mediaUpload, uploadMedia);

export default router;
