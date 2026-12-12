/** Mirrors the server's status list (server/src/constants.js), in pipeline order. */
export const STATUSES = [
  { value: 'wishlist', label: 'Wishlist' },
  { value: 'applied', label: 'Applied' },
  { value: 'interviewing', label: 'Interviewing' },
  { value: 'offer', label: 'Offer' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

export const STATUS_LABELS = Object.fromEntries(STATUSES.map((s) => [s.value, s.label]));

export const WORK_MODES = [
  { value: 'onsite', label: 'On-site' },
  { value: 'hybrid', label: 'Hybrid' },
  { value: 'remote', label: 'Remote' },
];

export const WORK_MODE_LABELS = Object.fromEntries(WORK_MODES.map((m) => [m.value, m.label]));

export const SORT_OPTIONS = [
  { value: 'recent', label: 'Recently updated' },
  { value: 'oldest', label: 'Least recently updated' },
  { value: 'applied', label: 'Applied date' },
  { value: 'followUp', label: 'Follow-up date' },
  { value: 'company', label: 'Company (A-Z)' },
];

export const PAGE_SIZE = 10;
export const NOTES_MAX_LENGTH = 2000;
