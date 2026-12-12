import { describe, expect, it } from 'vitest';
import { postLoginPath } from './redirect.js';

describe('postLoginPath', () => {
  it('returns to the original page including its query string', () => {
    const location = { state: { from: { pathname: '/applications', search: '?status=offer' } } };
    expect(postLoginPath(location)).toBe('/applications?status=offer');
  });

  it('falls back to the dashboard', () => {
    expect(postLoginPath({ state: null })).toBe('/');
  });
});
