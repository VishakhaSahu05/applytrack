import { toDateInputValue } from './dates.js';

/** API object -> controlled form values (inputs always hold strings). */
export function toFormValues(application = {}) {
  return {
    company: application.company ?? '',
    position: application.position ?? '',
    status: application.status ?? 'wishlist',
    location: application.location ?? '',
    workMode: application.workMode ?? '',
    jobUrl: application.jobUrl ?? '',
    appliedAt: toDateInputValue(application.appliedAt),
    followUpAt: toDateInputValue(application.followUpAt),
    notes: application.notes ?? '',
  };
}

/** Form values -> API payload: trimmed strings, empty optional values as null. */
export function toPayload(values) {
  return {
    company: values.company.trim(),
    position: values.position.trim(),
    status: values.status,
    location: values.location.trim(),
    workMode: values.workMode || null,
    jobUrl: values.jobUrl.trim() || null,
    appliedAt: values.appliedAt || null,
    followUpAt: values.followUpAt || null,
    notes: values.notes.trim(),
  };
}
