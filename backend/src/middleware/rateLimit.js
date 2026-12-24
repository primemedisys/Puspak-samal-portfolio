import rateLimit from 'express-rate-limit';

const limiter = (windowMinutes, limit, message, extra = {}) =>
  rateLimit({
    windowMs: windowMinutes * 60 * 1000,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { success: false, message, code: 'TOO_MANY_REQUESTS' },
    ...extra,
  });

// Failed logins only – a successful login does not use up attempts.
export const loginLimiter = limiter(15, 10, 'Too many login attempts. Please wait 15 minutes and try again.', {
  skipSuccessfulRequests: true,
});
export const registerLimiter = limiter(60, 5, 'Too many registration attempts. Please try again later.');
export const forgotPasswordLimiter = limiter(60, 5, 'Too many password reset requests. Please try again in an hour.');
export const resetPasswordLimiter = limiter(15, 10, 'Too many attempts. Please wait 15 minutes and try again.');
export const enquiryLimiter = limiter(10, 5, 'Too many enquiries sent. Please wait a few minutes or call the clinic.');
// Website chat widget (public).
export const chatStartLimiter = limiter(30, 5, 'Too many chats started. Please call or WhatsApp the clinic instead.');
export const chatMessageLimiter = limiter(10, 40, 'You are sending messages too quickly. Please wait a few minutes.');
