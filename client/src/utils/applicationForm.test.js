import { describe, expect, it } from 'vitest';
import { toFormValues, toPayload } from './applicationForm.js';

describe('application form mapping', () => {
  it('turns API nulls into empty inputs and back into nulls', () => {
    const apiObject = {
      company: 'Acme',
      position: 'Dev',
      status: 'applied',
      location: '',
      workMode: null,
      jobUrl: null,
      appliedAt: '2026-12-01T00:00:00.000Z',
      followUpAt: null,
      notes: '',
    };

    const values = toFormValues(apiObject);
    expect(values).toMatchObject({
      workMode: '',
      jobUrl: '',
      appliedAt: '2026-12-01',
      followUpAt: '',
    });

    expect(toPayload({ ...values, company: '  Acme  ' })).toEqual({
      company: 'Acme',
      position: 'Dev',
      status: 'applied',
      location: '',
      workMode: null,
      jobUrl: null,
      appliedAt: '2026-12-01',
      followUpAt: null,
      notes: '',
    });
  });

  it('defaults a new application to the wishlist', () => {
    expect(toFormValues().status).toBe('wishlist');
  });
});
