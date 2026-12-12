import { z } from 'zod';

export const objectIdParam = z.object({
  id: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id'),
});

/** Turns Zod issues into the `{ field, message }` list returned to the client. */
export function formatIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.length ? issue.path.join('.') : undefined,
    message: issue.message,
  }));
}
