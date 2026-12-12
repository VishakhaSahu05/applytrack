import { config } from '../config/env.js';
import { AUTH_COOKIE } from '../middleware/auth.js';
import * as authService from '../services/auth.service.js';

const cookieOptions = () => ({
  httpOnly: true, // not readable from JavaScript, which limits the damage of an XSS bug
  sameSite: 'lax',
  secure: config.isProduction,
  path: '/',
});

function startSession(res, user) {
  res.cookie(AUTH_COOKIE, authService.issueToken(user), {
    ...cookieOptions(),
    maxAge: config.sessionTtlDays * 24 * 60 * 60 * 1000,
  });
}

export async function register(req, res) {
  const user = await authService.registerUser(req.valid.body);
  startSession(res, user);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const user = await authService.authenticate(req.valid.body);
  startSession(res, user);
  res.json({ user });
}

export function logout(_req, res) {
  res.clearCookie(AUTH_COOKIE, cookieOptions());
  res.status(204).end();
}

export function me(req, res) {
  res.json({ user: req.user });
}
