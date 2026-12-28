## Chapter 8 — Production: Where the Code Meets the Real World

Everything so far has happened in the friendly confinement of your
laptop. Production is different: your API becomes a process on a machine
you mostly do not control, watched by software that will restart it,
route traffic around it, and page a human when it misbehaves. This
chapter walks the AeroDesk API through that transition — configuration,
logging, shutdown, deployment, and the first performance questions you
will face with real traffic.

**What** — the production disciplines: environment-validated
configuration, structured logging with request ids, graceful shutdown, a
deployment topology, a database swap from SQLite to PostgreSQL, and
performance sanity checks.

**Why** — code that cannot be configured, observed, stopped, or scaled
safely is a liability no matter how well it is written.

**When** — the moment a second environment exists, and continuously as
traffic grows.

**How** — by reading the real boot, logging, and shutdown code in
`server.ts`, `lib/logger.ts`, and `config/env.ts`, then assembling a
deployment checklist from them.

### 8.1 Configuration Discipline

The twelve-factor tradition (a widely adopted set of guidelines for
services meant to run in production) states the rule plainly: store
configuration in the environment, not in the code. AeroDesk pushes one
step further — it refuses to *guess*. The full contents of
`app/src/config/env.ts`:

```ts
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
```

Three disciplines are encoded here. First, everything is validated and
typed at boot: `PORT` is coerced to a positive integer, `LOG_LEVEL` must
be one of six known strings, and the result is a typed `env` object the
whole codebase imports — a typo like `JWT_TLL_HOURS` in your `.env` file
is caught immediately, not after an afternoon of debugging. Second,
defaults are honest about context: development-friendly values so
`npm run dev` works out of the box, with nothing secret among them. Third,
the `superRefine` block is the production rule from Chapter 6 enforced by
the boot process itself: `NODE_ENV=production` with the development JWT
secret throws, `main()` catches it, logs a fatal startup error, and exits
with code 1 before any port is bound. The application cannot silently
run in production with insecure settings — it fails loudly, at start, in
the one place operators are guaranteed to be looking.

> Key Concept — fail fast at boot beats fail weird at runtime. The most
> valuable property of `envSchema.parse(process.env)` is that the set of
> configurations the application can run with is exactly the set the
> schema admits. Missing variables, wrong types, and insecure production
> settings stop deployment in seconds, with an error message naming the
> offending variable — instead of surfacing days later as 500s in the
> middle of the night.

### 8.2 Structured Logging with pino

When production misbehaves, logs are the flight recorder. The difference
between finding a bug in ten minutes and losing a day to it is usually
whether the logs are structured — written as machine-indexable data
(JSON objects with named fields) rather than free-form sentences. AeroDesk
uses pino, the fastest mainstream Node.js logger, configured in
`app/src/lib/logger.ts`:

```ts
import pino from 'pino';
import { env } from '../config/env.js';

/**
 * Application logger. pino writes structured JSON to stdout so log
 * aggregators can index fields without parsing free-form text.
 * Authorization headers and anything shaped like a password are redacted.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: undefined,
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['req.headers.authorization', '*.password', '*.passwordHash', '*.token'],
    censor: '[redacted]',
  },
});
```

Every option is a production decision. `level` comes from the environment,
so you can run `debug` locally and `info` in production without code
changes. `base: undefined` drops pino's default pid/hostname fields — a
container orchestrator already tags those per instance. `isoTime` stamps
ISO-8601 timestamps that log aggregators sort natively. The `redact` paths
are the security net from Chapter 6: an authorization header, a password,
a password hash, or a token that wanders into a log line is censored to
`[redacted]` before it ever leaves the process.

The request log line itself comes from the context middleware in
`app/src/middleware/context.ts`:

```ts
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../lib/logger.js';

/**
 * Attaches a request id (honoring an inbound X-Request-Id) and emits one
 * structured log line per finished request. Correlating logs by request id
 * is the fastest debugging win once more than one service exists.
 */
export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
  const startedAt = process.hrtime.bigint();
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    logger.info(
      {
        requestId,
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      },
      'request',
    );
  });

  next();
}
```

Each finished request emits one line whose fields read like a minimal
access log: `requestId`, `method`, `url`, `statusCode`, `durationMs` —
plus pino's timestamp and level and the message `"request"`. The request
id deserves special attention: it honors an inbound `X-Request-Id` (so a
gateway can propagate its own), generates a UUID otherwise, echoes it in
the response header, and — critically — the error handler from Chapter 5
logs unhandled errors with the same id. When a user reports a failed
booking at 14:32:07, you search the logs for that timestamp, read the
request id off their response, and retrieve the exact line, the exact
error, and the exact stack. The duration is measured with
`process.hrtime.bigint()` — a monotonic, nanosecond-resolution clock that
cannot jump the way `Date.now()` can.

### 8.3 Graceful Shutdown

Here is a production fact that surprises most newcomers: the goal is not
"never restart" — it is "restart without damage." Deploys, scale-downs,
and kernel patches all terminate processes, and a well-behaved process
finishes what it is doing first. That is graceful shutdown: on receiving a
termination signal, stop accepting new work, let in-flight work complete
(the drain), close resources, and exit. All of AeroDesk's boot and
shutdown logic is in `app/src/server.ts`:

```ts
import { createSequelize } from './db/sequelize.js';
import { runMigrations } from './db/migrate.js';
import { initModels } from './models/index.js';
import { seedIfEmpty } from './db/seed.js';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';

async function main(): Promise<void> {
  const sequelize = createSequelize();
  await sequelize.authenticate();
  logger.info({ dialect: sequelize.getDialect() }, 'database connected');

  if (env.AUTO_MIGRATE) {
    await runMigrations(sequelize);
  }

  const models = initModels(sequelize);
  if (env.SEED_ON_BOOT) {
    await seedIfEmpty(models);
  }

  const app = createApp(models);
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'aerodesk-api listening');
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'graceful shutdown started');
    server.close(async () => {
      try {
        await sequelize.close();
        logger.info('shutdown complete');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'error during shutdown');
        process.exit(1);
      }
    });
    // Force-exit if close hangs (e.g. a keep-alive client).
    setTimeout(() => {
      logger.warn('forced exit after shutdown timeout');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'unhandled rejection');
  });
}

main().catch((err) => {
  logger.error({ err }, 'fatal startup error');
  process.exit(1);
});
```

The sequence, step by step:

```text
 SIGTERM arrives (deploy, scale-down, `kill`)
      |
      v
 shuttingDown flag set  (second signal is ignored, no double close)
      |
      v
 server.close()  -->  stop accepting NEW connections;
      |               keep serving ones already open (the drain)
      v
 close callback  -->  all in-flight responses finished
      |
      v
 sequelize.close()  -->  release database connections cleanly
      |
      v
 process.exit(0)  -->  exit code 0 tells the supervisor all is well

 safety net: a 10-second timer (unref'd) force-exits with code 1
 if the drain hangs, e.g. on a stuck keep-alive client
```

**Figure ch8-1 — The graceful shutdown sequence in server.ts: stop
accepting, drain, close the database, exit — with a forced-exit timeout as
the safety net.**

The details are worth naming because each one prevents a real incident.
The `shuttingDown` flag stops double execution when a supervisor sends
SIGTERM and the terminal sends SIGINT in quick succession. `server.close()`
is the drain: new connections are refused while established ones finish
their responses, so the load balancer (which has already stopped sending
new traffic after the health endpoint starts failing, per Section 8.4)
never routes a request into a dying process. The 10-second timer is
`.unref()`'d — registered with the event loop but excluded from keeping
the process alive — so it acts purely as a deadline, not a delay. And the
`unhandledRejection` handler logs rather than dies: an unexpected rejected
promise should be visible in the logs, not silently swallowed (Node's
default) or fatal mid-request. The tests in Chapter 7 stay green during
shutdown for the same reason the API stays honest: errors are logged, and
the exit code tells the truth.

### 8.4 Deployment Shape: Process Managers, Reverse Proxies, Health Checks

A production Node.js process almost never faces the internet alone. The
typical shape, outside-in:

- **A process manager** — systemd, PM2, or a container orchestrator like
  Kubernetes — starts the process (`node dist/server.js`, built by
  `npm run build`), restarts it when it crashes, and sends SIGTERM when it
  should stop, which is precisely the signal the shutdown handler from
  Section 8.3 exists to catch.
- **A reverse proxy** — nginx, a cloud load balancer, or an API gateway —
  terminates TLS so browsers get HTTPS, forwards requests to the app, and
  is the right home for *global* rate limiting (the auth-only limiter in
  `app.ts` covers credential brute force; the proxy limits everything, and
  it sees real client IPs so limits cannot be sidestepped). The proxy also
  sends `X-Request-Id` downstream, which the context middleware honors.
- **Health endpoints for the load balancer.** AeroDesk ships one in
  `app/src/routes/health.ts`:

```ts
import { Router } from 'express';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'aerodesk-api',
      version: '1.0.0',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
```

A load balancer polls `GET /api/v1/health` every few seconds and removes
an instance from rotation the moment it stops answering — which is also
how the drain during shutdown gets traffic to *other* instances. Keep the
health route cheap and dependency-free: it deliberately does not query the
database, because a database blip should not convince the balancer to
remove every instance simultaneously. Note that it answers before the
auth limiter or any router middleware that could throttle it — it is
mounted first in `app.ts`, on its own path.

One integration detail when running behind a proxy: tell Express about it
(`app.set('trust proxy', 1)` in front of a single nginx hop) so
`express-rate-limit` attributes requests to the real client IP from
`X-Forwarded-For` rather than to the proxy itself — otherwise every
client shares one rate-limit bucket.

### 8.5 Swapping SQLite for PostgreSQL

Sooner or later, real traffic demands a database that handles concurrent
writers — SQLite serializes them, which is fine for a course API and a
limit for a busy one. Because AeroDesk accesses the database only through
Sequelize and migrations written with the dialect-neutral `QueryInterface`
(Chapter 4), the swap is configuration plus a driver. From
`app/src/db/sequelize.ts`:

```ts
export function createSequelize(overrides: SequelizeOverrides = {}): Sequelize {
  if (overrides.url) {
    return new Sequelize(overrides.url, {
      logging: overrides.logging ?? false,
    });
  }

  const databaseUrl = usableDatabaseUrl(env.DATABASE_URL);
  const storage = overrides.storage ?? (databaseUrl ? undefined : env.DB_STORAGE);

  if (databaseUrl && !overrides.storage) {
    return new Sequelize(databaseUrl, {
      logging: overrides.logging ?? false,
    });
  }

  if (storage && storage !== ':memory:') {
    mkdirSync(dirname(storage), { recursive: true });
    return new Sequelize({
      dialect: 'sqlite',
      storage,
      logging: overrides.logging ?? false,
    });
  }

  // In-memory sqlite. SQLite drivers can only serve one connection to an
  // in-memory database, so the pool is capped at 1 to avoid a second pool
  // connection opening a *different* empty database.
  return new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: overrides.logging ?? false,
    pool: { max: 1, min: 0, idle: Infinity, acquire: 60000 },
  });
}
```

The migration is two commands and one environment variable:

```bash
npm install pg
DATABASE_URL="postgres://aerodesk:some-strong-password@db.internal:5432/aerodesk" npm start
```

`createSequelize` prefers `DATABASE_URL` over the SQLite storage path, and
the `usableDatabaseUrl` helper (which validates the URL against the
supported schemes, warns about and ignores anything unrecognized, and
falls back to SQLite) exists because shells, IDEs, and hosting platforms
sometimes export an unrelated `DATABASE_URL` — trusting it blindly would
crash the app with a baffling dialect error. The pool of one connection,
visible in the in-memory branch, is a SQLite-specific constraint; against
PostgreSQL, Sequelize sizes the pool sensibly on its own, and the booking
transaction's comment from Chapter 4 starts to matter in earnest: on
PostgreSQL the capacity check pairs with `SELECT ... FOR UPDATE` for
strict row locking. The test suite needs no changes at all — it already
passes `overrides` explicitly, which is exactly why the overrides
parameter exists.

> Key Concept — an interface is what makes a swap cheap. No model,
> migration, or route query in AeroDesk decides which database is
> underneath: they speak the Sequelize API, and only `createSequelize`
> knows the dialect. The single choke point is the whole trick — when
> your code touches a vendor only in one file, changing vendors is a
> configuration change, and when it touches the vendor everywhere, it is
> a rewrite.

### 8.6 Performance Sanity: N+1, Includes, and Indexes

Performance work in production should start from evidence (the
`durationMs` field in your request logs will point at slow endpoints) and
proceed through a short list of usual suspects.

The first suspect is the N+1 query — fetching a list of N records and
then issuing one query per record for its related data: N plus one
queries, multiplying latency and database load. AeroDesk's design avoids
the trap structurally: list endpoints fetch associations *eagerly* in the
same query with Sequelize `include`, as the bookings `/mine` route does
with a nested include (booking to flight, and flight onward to airline
and both airports) — one round trip, no matter how many bookings come
back. The flights search goes further: filters on associated models use
`required: true`, turning the include into an INNER JOIN so the airport
constraint applies without a second query. One caveat the code handles
deliberately: `findAndCountAll` with `include` can over-count rows when a
JOIN multiplies them, which is why the search passes `distinct: true`.

The second suspect is a missing index — a database structure (like a
book's index) that lets the engine find rows without scanning the whole
table. AeroDesk declares its indexes with the models, from the init
options in `app/src/models/flight.ts`:

```ts
{
  sequelize,
  tableName: 'flights',
  indexes: [
    { fields: ['departureTime'] },
    { fields: ['airlineId'] },
  ],
  validate: {
    arrivalAfterDeparture(): void {
      if (this.departureTime && this.arrivalTime && this.arrivalTime <= this.departureTime) {
        throw new Error('arrivalTime must be after departureTime');
      }
    },
  },
}
```

Those two indexes are chosen from actual query patterns: the search
endpoint's UTC-day filter and sort both run against `departureTime`, and
airline-filtered searches join on `airlineId`. Elsewhere the data model
carries its own indexes — `flightNumber` and `users.email` are unique
columns (unique constraints imply indexes), and every foreign key
(`flightId`, `userId`, and friends) is a join or filter column in this
codebase. The habit to keep: when a new filter or sort ships, ask "is
there an index for this column?" — the answer should be visible in the
model file, not in a future incident review.

### 8.7 The Deployment Checklist

Before the first production deploy — and after every significant change —
run the gauntlet:

| # | Item | Where it lives |
| --- | --- | --- |
| 1 | `npm run typecheck` and `npm test` pass in CI | CI pipeline |
| 2 | All required environment variables set; `envSchema.parse` succeeds | `.env` / platform secrets |
| 3 | `JWT_SECRET` is a strong random value, never committed | Platform secret store |
| 4 | `NODE_ENV=production`; `CORS_ORIGIN` allowlisted, not `*` | Environment |
| 5 | Migrations run as a release step (see the Pitfall below) | CI/CD job |
| 6 | `SEED_ON_BOOT=false` in production; seed data applied once, deliberately | Environment |
| 7 | Process manager configured; restarts on crash; sends SIGTERM on stop | systemd / PM2 / orchestrator |
| 8 | Reverse proxy terminates TLS; global rate limits; real client IPs forwarded | nginx / gateway |
| 9 | `GET /api/v1/health` wired to load-balancer checks | Load balancer |
| 10 | Logs aggregated and searchable by `requestId`; `LOG_LEVEL=info` | Log platform |
| 11 | `unhandledRejection` and fatal startup paths visible in alerting | Alerting rules |
| 12 | Database backups scheduled; a restore has actually been rehearsed | Database ops |

Item 6 deserves its own sentence: the seeder is a development convenience
built on `seedIfEmpty` (it skips when data exists), but production
reference data should be applied once, consciously, with the same review
rigor as a migration.

> Pitfall Trap — console.log debugging in production. A stray
> `console.log(booking)` left in a handler does three kinds of damage at
> once: it bypasses the redaction rules, so a password or token can hit
> the log in plain text; it writes unstructured text into a JSON stream,
> which parsers and dashboards choke on; and it cannot be filtered,
> because `console.log` has no levels. Symptom: log aggregation shows
> "malformed line" errors, or worse, a security audit finds credentials in
> the logs. Fix: route every message through the pino `logger`, whose
> levels the `LOG_LEVEL` environment variable controls, and add a lint
> rule that flags `console.log` outside of scripts — CI should catch the
> stray before the deploy does.

> Pitfall Trap — auto-running migrations on boot in multi-instance
> deployments. With `AUTO_MIGRATE=true` (the default) and, say, five
> instances rolling out at once, five processes race to the same
> `ALTER TABLE`: duplicate-column errors, lock contention, some instances
> running the new schema against old code and vice versa. Symptom: deploys
> fail intermittently with schema errors, or succeed and leave the
> migration bookkeeping inconsistent. Fix: in multi-instance deployments,
> run migrations exactly once as a separate release step (a CI/CD job or
> one-off task) and set `AUTO_MIGRATE=false` on the instances. When is it
> fine? For a single instance (the common course deployment), local
> development, and per-developer test databases — anywhere the "race" has
> one runner, which is precisely why the flag defaults to true and why
> `buildTestApp` can call `runMigrations` safely.

### In This Chapter You Learned

- Configuration lives in the environment and is validated by a Zod schema
  at boot; production refuses to start with the development JWT secret or
  any malformed setting — fail fast, at start, with a named variable.
- pino emits structured JSON logs with environment-driven levels and
  redaction of authorization data; the context middleware adds one line
  per request with `requestId`, `method`, `url`, `statusCode`, and
  `durationMs`.
- The request id ties a user report to the exact log lines and error
  stacks; honoring inbound `X-Request-Id` makes it work across services.
- Graceful shutdown catches SIGTERM/SIGINT, stops accepting connections,
  drains in-flight requests, closes the database, and exits cleanly —
  with a 10-second force-exit timer as the safety net.
- The deployment shape is process manager, reverse proxy (TLS, global
  rate limits, client IPs), and health endpoint for the load balancer.
- Moving from SQLite to PostgreSQL is `npm install pg` plus a
  `DATABASE_URL`; the models, migrations, routes, and tests are untouched
  because everything speaks Sequelize.
- The first performance suspects are N+1 queries (defeated with `include`
  strategies and `distinct: true`) and missing indexes (declared on the
  models, matched to actual query patterns).

### Check Yourself

**1. What happens if an operator starts the app with
`NODE_ENV=production` but forgets to set `JWT_SECRET`?**

Answer: The schema's default fills in the development-only secret, but the
`superRefine` rule rejects that combination, `envSchema.parse` throws,
`main().catch` logs a fatal startup error, and the process exits with
code 1 before binding a port. The misconfiguration fails loudly at boot —
Chapter 6's security rule, enforced by the boot sequence itself.

**2. Why does the shutdown handler force-exit after 10 seconds, and why
is that timer `.unref()`'d?**

Answer: `server.close()` waits for in-flight requests, and a stuck
keep-alive client could stretch that wait indefinitely, leaving a
half-dead process your supervisor eventually kills uncleanly. The timer
guarantees a decisive exit (code 1) so the process manager can move on.
`.unref()` detaches the timer from the event loop's liveness accounting,
so it can only *end* the process, never *extend* it.

**3. Your request logs show `GET /api/v1/bookings/mine` averaging 400 ms.
Name the first two things you would investigate.**

Answer: An N+1 pattern (is any endpoint querying per-record for related
data, instead of using one `include`?) and missing indexes (does the
`bookings.userId` filter and its `flight` join columns have indexes?).
Both have structural answers in this codebase — eager includes with
`required: true` where filtering joins, and indexes declared in the
models' init options.

**4. Why is the health endpoint deliberately free of database queries,
and what happens to the drain if it were not?**

Answer: A load balancer removes instances whose health checks fail. If
the check depended on the database, a brief database blip would pull
every instance from rotation at once — a self-inflicted outage worse than
the blip. During graceful shutdown the failing health check is exactly
how the balancer knows to stop routing to this instance while the drain
finishes the requests already in flight.

**5. Under what conditions is `AUTO_MIGRATE=true` a safe default, and
what changes in a five-instance deployment?**

Answer: It is safe wherever a single process owns the database: one
instance, local development, and the test suite (which migrates its
private in-memory database). With five instances, the boot-time race
produces duplicate-column and lock errors, so migrations move to a
one-time release step in CI/CD and the instances run with
`AUTO_MIGRATE=false`.
