import { z } from 'zod';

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
  })
  .superRefine((env, ctx) => {
    // Tests connect to an in-memory MongoDB directly, so the URI is only required elsewhere.
    if (env.NODE_ENV !== 'test' && !env.MONGODB_URI) {
      ctx.addIssue({ code: 'custom', path: ['MONGODB_URI'], message: 'MONGODB_URI is required' });
    }
  });

function loadConfig() {
  const result = envSchema.safeParse(process.env);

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
  };
}

export const config = loadConfig();
