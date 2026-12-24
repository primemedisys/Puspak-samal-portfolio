import { ApiError } from '../utils/apiResponse.js';

/**
 * Allows only the listed roles. Use after requireAuth.
 *   router.post('/knowledge', requireAuth, requireRole('admin'), handler)
 * Receptionist restrictions are enforced here, not only by hiding menu items.
 */
export const requireRole =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      throw new ApiError(403, 'You do not have permission to do this.', { code: 'FORBIDDEN' });
    }
    next();
  };
