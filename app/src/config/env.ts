import { z } from 'zod';

/**
 * Environment configuration, validated at boot with Zod.
 *
 * Every runtime knob comes from the environment — nothing secret or
 * environment-specific is ever committed to the repository (a mistake the
 * source project this course is based on made, hardcoding a MySQL root
 * password in a JSON config file).
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    /** sqlite file path, or the literal ':memory:'. Ignored when DATABASE_URL is set. */
    DB_STORAGE: z.string().default('./data/aerodesk.db'),
    /** Optional full connection string (postgres://, mysql://, sqlite://...). */
    DATABASE_URL: z.string().optional(),
    JWT_SECRET: z.string().min(16).default('development-only-secret-change-me'),
    JWT_TTL_HOURS: z.coerce.number().int().positive().default(12),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
    CORS_ORIGIN: z.string().default('*'),
    AUTO_MIGRATE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    SEED_ON_BOOT: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    SEED_ADMIN_EMAIL: z.string().email().default('admin@aerodesk.example'),
    SEED_ADMIN_PASSWORD: z.string().min(10).default('ChangeMe-Admin-2026'),
  })
  .superRefine((config, ctx) => {
    if (
      config.NODE_ENV === 'production' &&
      config.JWT_SECRET === 'development-only-secret-change-me'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'JWT_SECRET must be set to a strong random value (>= 32 chars) in production',
        path: ['JWT_SECRET'],
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
