import { afterAll, describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app.js';
import { loadConfig } from '../src/config/env.js';

// Runs before the imports above, so the app's config is loaded with it.
vi.hoisted(() => {
  vi.stubEnv('TRUST_PROXY', '1');
});

afterAll(() => {
  vi.unstubAllEnvs();
});

const baseEnv = { NODE_ENV: 'test', JWT_SECRET: 'test-secret-that-is-at-least-32-characters-long' };
const trustProxy = (value) => loadConfig({ ...baseEnv, TRUST_PROXY: value }).trustProxy;

describe('TRUST_PROXY', () => {
  it('is off when unset or empty', () => {
    expect(loadConfig(baseEnv).trustProxy).toBe(false);
    expect(trustProxy('')).toBe(false);
  });

  it('accepts a number of proxies', () => {
    expect(trustProxy('1')).toBe(1);
    expect(trustProxy('0')).toBe(0);
  });

  it('accepts a list of addresses, subnets and presets', () => {
    expect(trustProxy('loopback, 10.0.0.0/8, ::1')).toEqual(['loopback', '10.0.0.0/8', '::1']);
  });

  it('refuses true, which would let any client spoof its IP', () => {
    expect(() => trustProxy('true')).toThrow(/TRUST_PROXY: true would let any client spoof its IP/);
  });

  it.each(['-1', '1.5', 'not-an-ip', '10.0.0.0/33', 'loopback,'])('rejects %j', (value) => {
    expect(() => trustProxy(value)).toThrow(/TRUST_PROXY: must be a number of proxies/);
  });

  it('is applied to the Express app', () => {
    expect(createApp().get('trust proxy')).toBe(1);
  });
});
