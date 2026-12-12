import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

export async function registerUser({ name, email, password }) {
  // A friendly pre-check; the unique index still guards against races
  // (a duplicate-key error is mapped to 409 by the error handler).
  if (await User.exists({ email })) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await User.hashPassword(password);
  return User.create({ name, email, passwordHash });
}

export async function authenticate({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');

  // Same message for "no such user" and "wrong password" so the login form
  // cannot be used to discover which emails have accounts.
  if (!user || !(await user.verifyPassword(password))) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  return user;
}

export function issueToken(user) {
  return jwt.sign({ sub: user.id }, config.jwtSecret, {
    expiresIn: `${config.sessionTtlDays}d`,
  });
}
