# Part 06 — Production Readiness

**Status: Completed — Part 06 of 06 | Active: config, logging, graceful shutdown, deployment | Next: your own deployment — the series ends, your checklist begins**

> Prerequisites: Parts 00–05 complete. Pairs with Book Chapter 8 and Workbook Lab 8.

---

## The Target

You will boot AeroDesk in production mode with a validated environment, read its structured logs like an operator, stop it gracefully with SIGTERM, and complete the sqlite→PostgreSQL swap that proves the whole stack is dialect-neutral.

## The Concept

**What** — production readiness is four disciplines compounding: configuration discipline (validated env, no secrets in code), observability (structured logs with request ids), lifecycle correctness (drain before exit), and deployment hygiene (migrations as a deploy step, health endpoints for the platform).
**Why** — each discipline pays for itself the first bad day: the validated env fails fast instead of serving with a default secret; the request id turns a support ticket into a two-minute log query; graceful shutdown turns a redeploy into a non-event.
**When** — the day after your first deployment incident, ideally.
**How** — one boot script, one kill signal, one checklist.

### Configuration discipline

```ts
// config/env.ts — validated once, imported everywhere
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DB_STORAGE: z.string().default('./data/aerodesk.db'),
  DATABASE_URL: z.string().optional(),
  JWT_SECRET: z.string().min(16).default('development-only-secret-change-me'),
  // ...
}).superRefine((config, ctx) => {
  if (config.NODE_ENV === 'production' && config.JWT_SECRET === 'development-only-secret-change-me') {
    ctx.addIssue({ code: z.ZodIssueCode.custom,
      message: 'JWT_SECRET must be set to a strong random value (>= 32 chars) in production',
      path: ['JWT_SECRET'] });
  }
});
```

The app refuses to serve production traffic on a known default secret — and it refuses to be confused by an ambient `DATABASE_URL` with an unsupported scheme (a real-world trap: shells and platforms export unrelated `DATABASE_URL` values; `createSequelize` ignores unknown schemes with a warning and falls back to local sqlite).

### Observability — one line per request

```text
{"level":"info","time":"2026-12-28T09:41:07.220Z","requestId":"a1b2c3d4-...",
 "method":"GET","url":"/api/v1/flights?from=SIN","statusCode":200,"durationMs":11.7,
 "msg":"request"}
```

pino emits one JSON object per event: grep-able, index-able, and already redacting `authorization` headers and password fields (`lib/logger.ts`). `X-Request-Id` echoes into every response so a client's error report maps to your log line.

### Lifecycle — graceful shutdown

```ts
const shutdown = async (signal: string): Promise<void> => {
  server.close(async () => {          // stop accepting; drain in-flight
    await sequelize.close();          // then release the pool
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10_000).unref();   // force-exit backstop
};
process.on('SIGTERM', () => void shutdown('SIGTERM'));
```

Order matters: accept no new requests → let current ones finish → close the database → exit — with an unref-ed timer so a hung client cannot pin the process forever.

## The Implementation

### Boot in production mode

```bash
cd app && npm run build
NODE_ENV=production \
JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('hex'))") \
LOG_LEVEL=info \
PORT=4000 \
node dist/server.js
```

Watch the startup lines: `database connected`, `migration applied ×4` (if first boot), then `aerodesk-api listening`. Try booting again *without* `JWT_SECRET` in production mode — read the Zod error. That failure is a feature.

### Drain it

```bash
kill -TERM <pid>
# log: {"msg":"graceful shutdown started","signal":"SIGTERM"}
# log: {"msg":"shutdown complete"}
```

### The Postgres swap

```bash
npm install pg
DATABASE_URL=postgres://user:pass@host:5432/aerodesk node dist/server.js
```

Models, migrations, and routes stay untouched — that was the point of the `createSequelize` precedence chain in Part 03. Verify your deployment pipeline runs migrations *once* (a deploy step), not per instance on boot: N simultaneous booters racing the same migration is the last pitfall in this series.

## The Verification — the deployment checklist

- [ ] Production boot with generated `JWT_SECRET`; boot without it fails fast with a clear message.
- [ ] `/api/v1/health` answers `{"status":"ok"}` — your load balancer's target.
- [ ] A curl carries `X-Request-Id`; you can grep the matching log line.
- [ ] SIGTERM produces the two shutdown log lines and exit code 0.
- [ ] No `console.log` anywhere in `app/src` (grep it — pino owns output).
- [ ] `npm test` still green, `npm run build` clean, and Workbook Lab 8 completed.

**Checkpoints:** Part 06 quiz. The series' final misconceptions to retire: "console.log is fine for prod" (structure is the product), and "migrations on boot are convenient" (convenient until two instances race one schema).

:::applied
In the sandbox console, cancel a confirmed booking and watch the pipeline log: seats return to the pool instantly because the "database" is IndexedDB on your machine. Now imagine that log line shipping to an aggregator with a request id — that is Part 06 in miniature.
:::

:::deep
Where to take AeroDesk next, in dependency-safe order: (1) refresh tokens + revocation to replace single-token auth; (2) Redis-backed rate limiting shared across instances; (3) OpenTelemetry traces linking the request id across services; (4) worker threads for CPU-bound fare-repricing jobs; (5) read replicas behind the stats endpoints. Each item is a self-contained spike you can ship behind the existing test gates — the architecture you have learned does not fight any of them.
:::

---

*Series complete.* Return to the [Reader](../read) for the full book, or to [Assessments](../assessments) to bank your mastery score — then build something real, and keep the checklist taped to your monitor.
