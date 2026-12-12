import { isIP } from 'node:net';
import { z } from 'zod';

// Named address ranges that Express's 'trust proxy' setting understands.
const PROXY_PRESETS = ['loopback', 'linklocal', 'uniquelocal'];

/** True for an IP address, a CIDR subnet such as 10.0.0.0/8, or an Express preset. */
function isProxyAddress(entry) {
  if (PROXY_PRESETS.includes(entry)) return true;
  const [address, prefix, ...rest] = entry.split('/');
  const version = isIP(address);
  if (!version || rest.length > 0) return false;
  if (prefix === undefined) return true;
  return /^\d+$/.test(prefix) && Number(prefix) <= (version === 4 ? 32 : 128);
}

/**
 * TRUST_PROXY becomes Express's 'trust proxy' value: off when unset, a hop
 * count for a number, otherwise a list of proxy addresses. `true` is refused
 * because it trusts any X-Forwarded-For, letting clients dodge the rate limiter.
 */
const trustProxySchema = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx) => {
    if (!value) return false;
    if (/^\d+$/.test(value)) return Number(value);
    if (value.toLowerCase() === 'true') {
      ctx.addIssue({
        code: 'custom',
        message:
          'true would let any client spoof its IP; use the number of proxies (e.g. 1) or their addresses',
      });
      return z.NEVER;
    }
    const entries = value.split(',').map((entry) => entry.trim());
    if (!entries.every(isProxyAddress)) {
      ctx.addIssue({
        code: 'custom',
        message:
          'must be a number of proxies (e.g. 1) or a comma-separated list of IP addresses, CIDR subnets, loopback, linklocal or uniquelocal',
      });
      return z.NEVER;
    }
    return entries;
  });

/**
 * All environment configuration is parsed and validated once, at startup,
 * so a missing or malformed variable fails fast with a readable message
 * instead of surfacing later as an obscure runtime error.
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5050),
    MONGODB_URI: z.string().trim().optional(),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
    SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(30).default(7),
    CLIENT_ORIGIN: z.string().trim().default('http://localhost:5173'),
    TRUST_PROXY: trustProxySchema,
  })
  .superRefine((env, ctx) => {
    // Tests connect to an in-memory MongoDB directly, so the URI is only required elsewhere.
    if (env.NODE_ENV !== 'test' && !env.MONGODB_URI) {
      ctx.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'MONGODB_URI is required' });
    }
  });

export function loadConfig(source = process.env) {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${problems}\nSee server/.env.example.`);
  }

  const env = result.data;
  return {
    env: env.NODE_ENV,
    isProduction: env.NODE_ENV === 'production',
    isTest: env.NODE_ENV === 'test',
    port: env.PORT,
    mongoUri: env.MONGODB_URI,
    jwtSecret: env.JWT_SECRET,
    sessionTtlDays: env.SESSION_TTL_DAYS,
    clientOrigin: env.CLIENT_ORIGIN,
    trustProxy: env.TRUST_PROXY,
  };
}

export const config = loadConfig();
