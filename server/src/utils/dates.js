const DAY_MS = 24 * 60 * 60 * 1000;

/** Midnight UTC of the given instant. Date-only fields are stored as UTC midnight. */
export function startOfUtcDay(date = new Date()) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}
