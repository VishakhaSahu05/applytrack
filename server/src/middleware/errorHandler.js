import mongoose from 'mongoose';
import { config } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

export function notFound(req, _res, next) {
  next(ApiError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Converts every error into the same JSON shape:
 *   { "error": { "code": "...", "message": "...", "details": [...] } }
 * Unexpected errors are logged and returned as a generic 500, so internals
 * (stack traces, query details) never leak to the client.
 */
// Express recognises error handlers by their four arguments, so `_next` must stay.
export function errorHandler(err, req, res, _next) {
  const apiError = toApiError(err);

  if (apiError.status >= 500) {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  res.status(apiError.status).json({
    error: {
      code: apiError.code,
      message: apiError.message,
      ...(apiError.details && { details: apiError.details }),
    },
  });
}

function toApiError(err) {
  if (err instanceof ApiError) return err;

  // Schema-level rules (a safety net behind the Zod validation layer).
  if (err instanceof mongoose.Error.ValidationError) {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return ApiError.badRequest('Some fields are invalid', details);
  }

  if (err instanceof mongoose.Error.CastError) {
    return ApiError.badRequest(`Invalid value for ${err.path}`);
  }

  // Unique index violation (e.g. two sign-ups racing with the same email).
  if (err?.code === 11000) {
    const field = Object.keys(err.keyValue ?? {})[0] ?? 'field';
    return ApiError.conflict(`That ${field} is already in use`);
  }

  // Errors raised by express.json().
  if (err?.type === 'entity.parse.failed') {
    return new ApiError(400, 'Request body is not valid JSON', { code: 'INVALID_JSON' });
  }
  if (err?.type === 'entity.too.large') {
    return new ApiError(413, 'Request body is too large');
  }

  const message = config.isProduction
    ? 'Something went wrong'
    : err?.message || 'Something went wrong';
  return new ApiError(500, message);
}
