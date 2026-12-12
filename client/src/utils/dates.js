const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Dates such as "applied on" are calendar dates. The API stores them as
 * midnight UTC, so they are always formatted in UTC; formatting them in local
 * time would show the previous day for users west of Greenwich.
 */
export function formatDate(value) {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Timestamps (createdAt, status changes) are real instants: shown in local time. */
export function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

/** Value for an <input type="date"> from an API date ('' when empty). */
export function toDateInputValue(value) {
  return value ? new Date(value).toISOString().slice(0, 10) : '';
}

/** Today's local calendar date as YYYY-MM-DD. */
export function todayInputValue(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Whole days from the user's local "today" until a calendar date (negative = past). */
export function daysFromToday(value, now = new Date()) {
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((new Date(value).getTime() - todayUtc) / DAY_MS);
}

export function describeDueDate(value, now = new Date()) {
  const days = daysFromToday(value, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days === -1) return 'Yesterday';
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
}

export function timeAgo(value, now = new Date()) {
  const seconds = Math.round((now.getTime() - new Date(value).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}
