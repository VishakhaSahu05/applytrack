import { z } from 'zod';
import { APPLICATION_STATUSES, SORT_OPTIONS, WORK_MODES } from '../constants.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Empty strings from HTML forms mean "no value". */
const emptyToNull = (value) => (value === '' ? null : value);

const optionalDate = z.preprocess(
  emptyToNull,
  z.coerce.date({ error: 'Enter a valid date' }).nullable(),
);

const fields = {
  company: z
    .string({ error: 'Company is required' })
    .trim()
    .min(1, 'Company is required')
    .max(100, 'Company must be at most 100 characters'),
  position: z
    .string({ error: 'Position is required' })
    .trim()
    .min(1, 'Position is required')
    .max(120, 'Position must be at most 120 characters'),
  status: z.enum(APPLICATION_STATUSES, { error: 'Choose a valid status' }),
  location: z.string().trim().max(100, 'Location must be at most 100 characters'),
  workMode: z.preprocess(
    emptyToNull,
    z.enum(WORK_MODES, { error: 'Choose onsite, hybrid or remote' }).nullable(),
  ),
  // Only http(s) links are accepted, so a stored value can never become a
  // `javascript:` URL when rendered as a link.
  jobUrl: z.preprocess(
    emptyToNull,
    z
      .url({ protocol: /^https?$/, error: 'Enter a valid http(s) URL' })
      .max(2048, 'URL is too long')
      .nullable(),
  ),
  // A one-day tolerance keeps users in timezones ahead of UTC from being told
  // that "today" is in the future.
  appliedAt: optionalDate.refine(
    (date) => date === null || date.getTime() <= Date.now() + DAY_MS,
    'Applied date cannot be in the future',
  ),
  followUpAt: optionalDate,
  notes: z.string().trim().max(2000, 'Notes must be at most 2000 characters'),
};

// Strict objects reject unknown keys (e.g. `user`, `statusHistory`), which
// prevents clients from mass-assigning fields they should not control.
export const createApplicationSchema = z.strictObject({
  company: fields.company,
  position: fields.position,
  status: fields.status.default('wishlist'),
  location: fields.location.optional(),
  workMode: fields.workMode.optional(),
  jobUrl: fields.jobUrl.optional(),
  appliedAt: fields.appliedAt.optional(),
  followUpAt: fields.followUpAt.optional(),
  notes: fields.notes.optional(),
});

export const updateApplicationSchema = z
  .strictObject({
    company: fields.company.optional(),
    position: fields.position.optional(),
    status: fields.status.optional(),
    location: fields.location.optional(),
    workMode: fields.workMode.optional(),
    jobUrl: fields.jobUrl.optional(),
    appliedAt: fields.appliedAt.optional(),
    followUpAt: fields.followUpAt.optional(),
    notes: fields.notes.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, 'Provide at least one field to update');

export const listApplicationsQuery = z.object({
  status: fields.status.optional(),
  search: z.string().trim().max(100, 'Search is too long').optional(),
  sort: z.enum(Object.keys(SORT_OPTIONS), { error: 'Unknown sort option' }).default('recent'),
  page: z.coerce.number().int().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce.number().int().min(1).max(50, 'Limit must be at most 50').default(10),
});
