import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/apiResponse.js';

export const AUTH_COOKIE = 'token';

const readToken = (req) => {
  if (req.cookies?.[AUTH_COOKIE]) return req.cookies[AUTH_COOKIE];
  const header = req.get('authorization');
  if (header?.startsWith('Bearer ')) return header.slice(7);
  return null;
};

/**
 * Requires a valid login. The user is re-loaded on every request, so an account
 * that the doctor disables or rejects loses access immediately – not when the token expires.
 */
export async function requireAuth(req, _res, next) {
  const token = readToken(req);
  if (!token) throw new ApiError(401, 'Please log in to continue.', { code: 'NOT_AUTHENTICATED' });

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new ApiError(401, 'Your session has expired. Please log in again.', { code: 'SESSION_EXPIRED' });
  }

  const user = await User.findById(payload.sub);
  if (!user || user.status !== 'active' || user.tokenVersion !== payload.tv || user.role !== payload.role) {
    throw new ApiError(401, 'Your session is no longer valid. Please log in again.', { code: 'SESSION_INVALID' });
  }

  req.user = user;
  next();
}
