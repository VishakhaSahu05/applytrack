import { NOTES_MAX_LENGTH } from '../constants/applications.js';
import { todayInputValue } from './dates.js';

/**
 * Client-side checks mirror the server's Zod schemas so users get instant
 * feedback. The server stays the source of truth and re-validates everything.
 * Each validator returns `{ fieldName: message }`; an empty object means valid.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isHttpUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateLogin({ email, password }) {
  const errors = {};
  if (!email.trim()) errors.email = 'Email is required';
  else if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Enter a valid email address';
  if (!password) errors.password = 'Password is required';
  return errors;
}

export function validateRegistration({ name, email, password, confirmPassword }) {
  const errors = validateLogin({ email, password });

  const trimmedName = name.trim();
  if (!trimmedName) errors.name = 'Name is required';
  else if (trimmedName.length < 2) errors.name = 'Name must be at least 2 characters';
  else if (trimmedName.length > 60) errors.name = 'Name must be at most 60 characters';

  if (password) {
    if (password.length < 8) errors.password = 'Password must be at least 8 characters';
    else if (password.length > 72) errors.password = 'Password must be at most 72 characters';
    else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      errors.password = 'Password must contain a letter and a number';
    }
  }

  if (confirmPassword !== password) errors.confirmPassword = 'Passwords do not match';
  return errors;
}

export function validateApplication(values, now = new Date()) {
  const errors = {};
  const company = values.company.trim();
  const position = values.position.trim();

  if (!company) errors.company = 'Company is required';
  else if (company.length > 100) errors.company = 'Company must be at most 100 characters';

  if (!position) errors.position = 'Position is required';
  else if (position.length > 120) errors.position = 'Position must be at most 120 characters';

  if (values.location.trim().length > 100) {
    errors.location = 'Location must be at most 100 characters';
  }

  if (values.jobUrl.trim() && !isHttpUrl(values.jobUrl.trim())) {
    errors.jobUrl = 'Enter a valid http(s) URL';
  }

  if (values.appliedAt && values.appliedAt > todayInputValue(now)) {
    errors.appliedAt = 'Applied date cannot be in the future';
  }

  if (values.notes.length > NOTES_MAX_LENGTH) {
    errors.notes = `Notes must be at most ${NOTES_MAX_LENGTH} characters`;
  }

  return errors;
}
