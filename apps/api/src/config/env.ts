import { z } from 'zod';

/**
 * Fail-fast environment validation — CLAUDE.md Rule 9.
 *
 * The process must die on startup with a readable message if anything required
 * is missing or malformed. Nothing here has a default that could stand in for a
 * secret; the only defaults are non-sensitive operational knobs.
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'staging', 'production']),
    PORT: z.coerce.number().int().min(1).max(65_535).default(4000),

    MONGODB_URI: z
      .string()
      .min(1, 'MONGODB_URI is required')
      .refine(
        (v) => v.startsWith('mongodb://') || v.startsWith('mongodb+srv://'),
        'MONGODB_URI must start with mongodb:// or mongodb+srv://',
      ),

    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
    JWT_EXPIRES_IN: z.string().default('7d'),

    RAZORPAY_KEY_ID: z.string().min(1),
    RAZORPAY_KEY_SECRET: z.string().min(1),
    // Verifies webhook signatures. An unverified payment webhook is an open
    // wallet, so this has no default and no fallback (Section 6.7).
    RAZORPAY_WEBHOOK_SECRET: z.string().min(1),

    INSTAGRAM_CLIENT_ID: z.string().min(1),
    INSTAGRAM_CLIENT_SECRET: z.string().min(1),
    YOUTUBE_DATA_API_KEY: z.string().min(1),

    NEXT_PUBLIC_API_URL: z.string().url(),

    ADMIN_SEED_EMAIL: z.string().email().optional(),

    /** Rule 13 — proposal send rate limit, admin-tunable via env per environment. */
    PROPOSAL_RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(60 * 60 * 1000),
    PROPOSAL_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(30),

    CORS_ORIGINS: z.string().default('http://localhost:3000'),
  })
  /**
   * ADMIN_SEED_EMAIL bootstraps the first admin account. Allowing it in
   * production would mean a deploy could mint an admin from an env var, so it
   * is refused there outright (CLAUDE.md Section 9 marks it local/staging only).
   */
  .refine((env) => !(env.NODE_ENV === 'production' && env.ADMIN_SEED_EMAIL), {
    message: 'ADMIN_SEED_EMAIL must not be set in production — it is a local/staging bootstrap only',
    path: ['ADMIN_SEED_EMAIL'],
  });

export type Env = z.infer<typeof envSchema>;

export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = envSchema.safeParse(source);

  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`);
    throw new Error(
      `Invalid environment configuration. The API cannot start.\n${lines.join('\n')}\n` +
        `See CLAUDE.md Section 9 for the full list of required variables.`,
    );
  }

  return parsed.data;
}

export const corsOrigins = (env: Env): string[] =>
  env.CORS_ORIGINS.split(',')
    .map((o) => o.trim())
    .filter(Boolean);

let cached: Env | null = null;

/** Singleton accessor. Throws on first call if the environment is invalid. */
export function env(): Env {
  if (!cached) cached = loadEnv();
  return cached;
}
