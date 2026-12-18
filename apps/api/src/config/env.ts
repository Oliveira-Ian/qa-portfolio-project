import 'dotenv/config';
import { z } from 'zod';

/**
 * Environment is read and validated exactly once, here, so a missing or
 * malformed variable fails at boot with a readable message instead of
 * surfacing later as a generic 500 on the first request that needs it.
 *
 * `dotenv/config` deliberately does *not* override an already-set variable:
 * `apps/api/.env` pins `PORT=3000`, but tooling that injects `PORT=3001` has to
 * win, or running the API alongside `apps/web` breaks.
 */
const DEV_JWT_SECRET = 'oliveira-erp-development-secret-do-not-use-in-production';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  // 0.0.0.0, not Fastify's localhost default — otherwise the server is
  // unreachable from outside a Docker container even with the port published.
  HOST: z.string().min(1).default('0.0.0.0'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(1).default(DEV_JWT_SECRET),
  /** Anything `jose` accepts: `30m`, `8h`, `7d`. */
  JWT_EXPIRES_IN: z.string().min(1).default('8h'),
  /**
   * Comma-separated allowlist for `@fastify/cors` — `apps/web` never calls
   * this API from the browser (it's a server-side-only client, see
   * `docs/adr/`), so this only matters for a browser hitting the API
   * directly: Swagger UI's own "Try it out", or a developer's own fetch
   * from the web app's origin during debugging. Defaults to that origin
   * rather than reflecting any `Origin` header, which is what having no
   * `origin` option configured at all used to do.
   */
  CORS_ORIGINS: z.string().min(1).default('http://localhost:3000'),
  /**
   * Which peers may tell the API the client's address in `X-Forwarded-For`
   * (Fastify's `trustProxy`). The API sits behind `apps/web`, so every request
   * comes from the web server; trusting it — on loopback and private networks
   * only, by default — is what lets rate limits count each visitor rather than
   * the web server. A request from anywhere else cannot spoof its address.
   */
  TRUST_PROXY: z.string().min(1).default('loopback,linklocal,uniquelocal'),
  /**
   * Requests a minute each session (or address, without one) may make. Unset, it
   * is 100 in production and, anywhere else, high enough to never be met: a
   * developer or an automated suite goes through many screens a minute.
   */
  RATE_LIMIT_PER_MINUTE: z.coerce.number().int().positive().optional(),
  /**
   * The folder uploaded files (photos, signatures) are kept in —
   * `config/storage.ts`. Unset, `apps/api/storage`, which git ignores.
   */
  STORAGE_DIR: z.string().min(1).optional(),
  /**
   * Public sign-up (`POST /api/auth/register`). Off unless set to `true`: a
   * company adds its own members (plan § 2.7); the route does not exist otherwise.
   */
  PUBLIC_REGISTRATION_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  /**
   * The public demo's account (docs/operations/environments.md): nobody can
   * change its role, status, seats, profiles or sign-in — the next visitor
   * must find it as it was. Unset outside the demo.
   */
  DEMO_ACCOUNT_EMAIL: z.string().trim().toLowerCase().optional(),
  /** Minimum level the logger writes — see `config/logger.ts`. */
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent']).default('info'),
});

function loadEnv() {
  const parsed = envSchema.safeParse(process.env);

  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${details}`);
  }

  if (parsed.data.NODE_ENV === 'production' && parsed.data.JWT_SECRET === DEV_JWT_SECRET) {
    throw new Error('JWT_SECRET must be set to a real secret when NODE_ENV=production');
  }

  return parsed.data;
}

export const env = loadEnv();

/** The API-wide ceiling; sign-in has its own, the same in every environment. */
export const rateLimitPerMinute =
  env.RATE_LIMIT_PER_MINUTE ?? (env.NODE_ENV === 'production' ? 100 : 10_000);

export type Env = typeof env;

/** `CORS_ORIGINS` split and trimmed — what `app.ts` hands `@fastify/cors`'s `origin` option. */
export const corsOrigins = env.CORS_ORIGINS.split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
