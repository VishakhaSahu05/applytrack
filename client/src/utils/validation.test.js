import { describe, expect, it } from 'vitest';
import {
  isHttpUrl,
  validateApplication,
  validateLogin,
  validateRegistration,
} from './validation.js';

const emptyApplication = {
  company: '',
  position: '',
  status: 'wishlist',
  location: '',
  workMode: '',
  jobUrl: '',
  appliedAt: '',
  followUpAt: '',
  notes: '',
};

describe('isHttpUrl', () => {
  it('accepts http and https URLs only', () => {
    expect(isHttpUrl('https://example.com/jobs/1')).toBe(true);
    expect(isHttpUrl('http://example.com')).toBe(true);
    expect(isHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isHttpUrl('ftp://example.com')).toBe(false);
    expect(isHttpUrl('example.com')).toBe(false);
  });
});

describe('validateApplication', () => {
  it('requires company and position (whitespace does not count)', () => {
    const errors = validateApplication({ ...emptyApplication, company: '   ' });
    expect(errors).toEqual({ company: 'Company is required', position: 'Position is required' });
  });

  it('passes a minimal valid application', () => {
    expect(validateApplication({ ...emptyApplication, company: 'Acme', position: 'Dev' })).toEqual(
      {},
    );
  });

  it('rejects a future applied date, relative to the local calendar day', () => {
    const now = new Date(2026, 11, 13, 10, 0); // 13 Dec 2026, local time
    const values = { ...emptyApplication, company: 'A', position: 'B' };

    expect(validateApplication({ ...values, appliedAt: '2026-12-13' }, now)).toEqual({});
    expect(validateApplication({ ...values, appliedAt: '2026-12-14' }, now)).toHaveProperty(
      'appliedAt',
    );
  });

  it('validates URL and length limits', () => {
    const errors = validateApplication({
      ...emptyApplication,
      company: 'x'.repeat(101),
      position: 'Dev',
      jobUrl: 'not a url',
      notes: 'n'.repeat(2001),
    });
    expect(Object.keys(errors).sort()).toEqual(['company', 'jobUrl', 'notes']);
  });
});

describe('auth validation', () => {
  it('validates login fields', () => {
    expect(validateLogin({ email: '', password: '' })).toEqual({
      email: 'Email is required',
      password: 'Password is required',
    });
    expect(validateLogin({ email: 'a@b.co', password: 'x' })).toEqual({});
  });

  it('enforces password rules and matching confirmation on registration', () => {
    const base = { name: 'Asha', email: 'asha@example.com' };
    expect(
      validateRegistration({ ...base, password: 'abcdefgh', confirmPassword: 'abcdefgh' }).password,
    ).toMatch(/letter and a number/);
    expect(
      validateRegistration({ ...base, password: 'abcdefg1', confirmPassword: 'abcdefg2' }),
    ).toEqual({
      confirmPassword: 'Passwords do not match',
    });
    expect(
      validateRegistration({ ...base, password: 'abcdefg1', confirmPassword: 'abcdefg1' }),
    ).toEqual({});
  });
});
