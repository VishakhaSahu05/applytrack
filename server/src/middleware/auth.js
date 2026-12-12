import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export const AUTH_COOKIE = 'applytrack_token';

/** Reads the JWT from the httpOnly cookie, or from a Bearer header (handy for API clients). */
function extractToken(req) {
  const fromCookie = req.cookies?.[AUTH_COOKIE];
  if (fromCookie) return fromCookie;

  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');
  return scheme?.toLowerCase() === 'bearer' && token ? token : null;
}

export async function requireAuth(req, _res, next) {
  const token = extractToken(req);
  if (!token) throw ApiError.unauthorized();

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret);
  } catch (err) {
    const message =
      err instanceof jwt.TokenExpiredError
        ? 'Your session has expired. Please log in again.'
        : 'Invalid session. Please log in again.';
    throw ApiError.unauthorized(message);
  }

  // Confirms the account still exists, so tokens of deleted users stop working.
  const user = await User.findById(payload.sub);
  if (!user) throw ApiError.unauthorized('Invalid session. Please log in again.');

  req.user = user;
  next();
}
