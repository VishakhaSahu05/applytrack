import { ApiError } from '../utils/ApiError.js';
import { formatIssues } from '../validators/common.js';

const SOURCES = ['params', 'query', 'body'];

/**
 * Validates request params/query/body against Zod schemas.
 *
 * Parsed (trimmed, coerced, defaulted) values are placed on `req.valid`
 * rather than written back, because Express 5 makes `req.query` read-only.
 * Controllers should read from `req.valid` only.
 */
export function validate(schemas) {
  return (req, _res, next) => {
    const valid = {};
    const issues = [];

    for (const source of SOURCES) {
      const schema = schemas[source];
      if (!schema) continue;

      const result = schema.safeParse(req[source] ?? {});
      if (result.success) {
        valid[source] = result.data;
      } else {
        issues.push(...result.error.issues);
      }
    }

    if (issues.length) {
      return next(ApiError.badRequest('Some fields are invalid', formatIssues(issues)));
    }

    req.valid = valid;
    next();
  };
}
