import { describe, expect, it } from 'vitest';
import { daysFromToday, describeDueDate, formatDate, toDateInputValue } from './dates.js';

describe('date helpers', () => {
  it('formats calendar dates in UTC so they never shift by a day', () => {
    // Stored as midnight UTC; a local-time formatter would show 31 Dec in the Americas.
    expect(formatDate('2027-01-01T00:00:00.000Z')).toMatch(/1/);
    expect(formatDate('2027-01-01T00:00:00.000Z')).toMatch(/2027/);
    expect(formatDate(null)).toBe('—');
  });

  it('converts API dates to <input type="date"> values', () => {
    expect(toDateInputValue('2026-12-20T00:00:00.000Z')).toBe('2026-12-20');
    expect(toDateInputValue(null)).toBe('');
  });

  it('counts days from the local calendar day', () => {
    const now = new Date(2026, 11, 13, 23, 30); // late evening, local time
    expect(daysFromToday('2026-12-13T00:00:00.000Z', now)).toBe(0);
    expect(daysFromToday('2026-12-15T00:00:00.000Z', now)).toBe(2);
    expect(daysFromToday('2026-12-10T00:00:00.000Z', now)).toBe(-3);
  });

  it('describes due dates in words', () => {
    const now = new Date(2026, 11, 13, 9, 0);
    expect(describeDueDate('2026-12-13T00:00:00.000Z', now)).toBe('Today');
    expect(describeDueDate('2026-12-14T00:00:00.000Z', now)).toBe('Tomorrow');
    expect(describeDueDate('2026-12-18T00:00:00.000Z', now)).toBe('In 5 days');
    expect(describeDueDate('2026-12-11T00:00:00.000Z', now)).toBe('2 days ago');
  });
});
