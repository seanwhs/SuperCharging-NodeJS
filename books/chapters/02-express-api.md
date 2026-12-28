## Chapter 2 — Express 5: Routing, Middleware, and the Anatomy of an API

**What** — Express is a minimal web framework that turns Node.js's raw HTTP machinery into a routing table plus a composable pipeline of middleware.

**Why** — writing an airline booking API by hand-dispatching URLs is possible but unsustainable; a framework gives you predictable structure where every handler, guard, and error path lives.

**When** — the moment you move from "a script that listens on a port" to "an API with many endpoints, shared concerns, and a contract" — which is Chapter 2 of any serious backend journey.

**How** — by reading the real `app.ts` of AeroDesk line by line, tracing a request through the middleware pipeline, and learning the two Express 5 changes that reshape how handlers are written.

### 2.1 HTTP Servers from First Principles

Strip away every framework and a Node.js web server is one function call. The built-in `node:http` module creates a server, hands you each incoming request as a pair — a `req` object with method, URL, and headers, and a `res` object you write the answer into — and leaves the rest to you.

```js
// raw-server.mjs
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/api/v1/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'aerodesk-api' }));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: { code: 'not_found' } }));
});

server.listen(4000, () => {
  console.log('listening on port 4000');
});
```

Run it, visit `http://localhost:4000/api/v1/health`, and you have served your first HTTP response: a status code (200), a header block, and a JSON body. Every API you will ever build is still this exchange underneath — request in, status plus payload out. HTTP itself is a small protocol: a method says the intent (`GET` reads, `POST` creates, `PUT`/`PATCH` update, `DELETE` removes), the path says which resource, headers carry metadata like content type and authorization, and the body carries the payload.

The raw version works, and it is worth running once, because it exposes exactly what you hand to a framework. This server cannot match patterns such as `/api/v1/airlines/:id`, cannot parse a JSON request body, cannot funnel errors to one place, and grows a comma jungle of `if` statements with every endpoint you add. Twenty routes in, that file is where joy goes to die.

Status codes deserve thirty seconds of shared vocabulary, because the rest of the book leans on them constantly. The families are what matter: **2xx** means success (200 for reads and updates, 201 for creations, 204 for successful deletes that return nothing), **4xx** means the client made a mistake (400 malformed, 401 unauthenticated, 403 unauthorized, 404 unknown, 409 conflict), and **5xx** means the server failed itself (500 for unhandled errors). AeroDesk encodes exactly these in `ApiError` — you saw the class in Chapter 1 — and every middleware in this chapter conspires to make sure no other status code is ever invented ad hoc.

### 2.2 Why a Framework

A web framework is a set of decisions already made for you. Express makes three, and each removes a whole category of bookkeeping:

- **A routing table** — you declare method plus path pattern plus handler, and the framework does pattern matching, including named parameters like `/:id`.
- **A middleware pipeline** — every request flows through an ordered list of functions, so cross-cutting concerns (security headers, body parsing, logging) attach once and apply everywhere.
- **Conventions for `req` and `res`** — parsed query strings, typed body access, helpers like `res.json()` and `res.status()`, so every handler looks like every other handler.

Just as important is what Express deliberately does *not* do: no validation, no authentication, no database layer, no opinion about your folder structure. It is the skeleton; AeroDesk adds muscle in the form of Zod schemas (Chapter 5), JWT guards (Chapter 6), and Sequelize models (Chapter 3). That minimalism is why Express remains the most widely deployed Node.js framework a decade into its life — and why learning it transfers to every framework built in its image.

### 2.3 Anatomy of AeroDesk: the Application Factory

AeroDesk's entire HTTP surface is assembled in one small file, `src/app.ts`. This is the real thing, complete:

```ts
import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import type { AeroDeskModels } from './models/index.js';
import { requestContext } from './middleware/context.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import { createAirlinesRouter } from './routes/airlines.js';
import { createAirportsRouter } from './routes/airports.js';
import { createAirplanesRouter } from './routes/airplanes.js';
import { createFlightsRouter } from './routes/flights.js';
import { createBookingsRouter } from './routes/bookings.js';
import { createStatsRouter } from './routes/stats.js';

/**
 * Application factory: build a fully wired Express app around a models
 * instance without binding a port. server.ts calls this once for real; the
 * test suite calls it per test file with an in-memory database.
 */
export function createApp(models: AeroDeskModels): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.CORS_ORIGIN === '*'
          ? true
          : env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestContext);

  // Brute-force guard for credential endpoints. Global API limits belong on
  // your reverse proxy or gateway, not in the app.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: {
        code: 'rate_limited',
        message: 'Too many authentication attempts; try again in 15 minutes',
      },
    },
  });

  app.use('/api/v1/health', createHealthRouter());
  app.use('/api/v1/auth', authLimiter, createAuthRouter(models));
  app.use('/api/v1/airlines', createAirlinesRouter(models));
  app.use('/api/v1/airports', createAirportsRouter(models));
  app.use('/api/v1/airplanes', createAirplanesRouter(models));
  app.use('/api/v1/flights', createFlightsRouter(models));
  app.use('/api/v1/bookings', createBookingsRouter(models));
  app.use('/api/v1/stats', createStatsRouter(models));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
```

Three design decisions deserve your attention. First, `createApp` is a *factory*: it builds and returns an Express application but never calls `.listen()`. Binding the port happens in `src/server.ts`, which also runs migrations and seeds first. That separation means the test suite (Chapter 7) can build a complete app against an in-memory database and poke it with HTTP requests — no port, no process, no cleanup. Second, the app is built *around* a `models` object passed in from outside, a lightweight form of dependency injection: routers receive it and can touch the database, while `app.ts` itself stays database-agnostic. Third, the last two lines register the two middlewares that catch everything the routers did not: unmatched routes fall through to `notFoundHandler`, and thrown errors land in `errorHandler`.

The simplest router shows the factory shape at small scale. `src/routes/health.ts`, complete:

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

A `Router` is a mini-application: it owns its own routes and middleware and mounts under a prefix. Mounted at `/api/v1/health`, the route path `'/'` answers `GET /api/v1/health`. The `_req` parameter's leading underscore is a TypeScript convention meaning "declared because the signature requires it, deliberately unused".

### 2.4 The Middleware Pipeline

Middleware is a function with the signature `(req, res, next)`. It inspects or modifies the request, then either responds itself or calls `next()` to pass control to the next middleware in line. Order of registration is order of execution — the pipeline is the program. Here is AeroDesk's logging middleware, `src/middleware/context.ts`, complete:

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

Notice the `res.on('finish', ...)` trick: middleware can act *after* the response too, because the pipeline is a chain of registrations, not a single pass. The `finish` event fires when the response bytes have gone out, which is the correct moment to log the status code and duration. Note also that `requestContext` ends with `next()` — every middleware must either respond or pass the baton; do neither and the request hangs forever.

```text
                        the middleware pipeline

 request
    |
    v
 [helmet] -> [cors] -> [json parser] -> [requestContext]
    |
    v
 [router: /api/v1/airlines]
    |
    v
 [validate] -> [requireAuth] -> [requireRole] -> [controller]
                                                  |
                                                  | res.json(...)
                                                  v
                                              [response]
    |
    | any middleware or handler throws
    v
 [errorHandler] ---------> error JSON response
```

**Figure ch2-1 — A request's path through AeroDesk's middleware, router-level guards, and the error funnel.**

Reading Figure ch2-1 top to bottom mirrors how `app.ts` registers things: five application-level middlewares run for every request, then the matching router's own guards run, then the controller responds. The error funnel is the escape hatch: a throw at *any* stage short-circuits the rest of the pipeline and lands in `errorHandler`, which is the only place in the codebase allowed to translate an error into an HTTP response.

> Key Concept — Middleware is composition. Security headers, CORS, body parsing, request IDs, rate limiting, authentication, validation: each is a small function with one job, and the pipeline stitches them together in the order you register them. New cross-cutting behavior means one new middleware, not edits to every handler.

Routers extend the same idea one level down: a `Router` carries its own pipeline slice, applied only to its own paths. You already saw the mechanism in `app.ts` — `app.use('/api/v1/auth', authLimiter, createAuthRouter(models))` splices the rate-limiting middleware into the auth router's slice and nowhere else, so thirty login attempts per fifteen minutes are throttled while flights and airlines stay untouched. Application-level for universal concerns, router-level for local ones: that two-tier rule keeps every middleware's blast radius exactly as wide as its purpose.

### 2.5 Controllers: Thin Handlers

The handler at the end of a route is the controller — the layer whose entire job is to translate HTTP into a call on your data layer and back. AeroDesk keeps controllers *thin*, and thinness is a discipline you can see in every route. Here is the airline detail route from `src/routes/airlines.ts`:

```ts
router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
  const { id } = getValidated<{ id: string }>(req, 'params');
  const airline = await models.Airline.findByPk(id, {
    include: [{ model: models.Flight, as: 'flights' }],
  });
  if (!airline) {
    throw ApiError.notFound('Airline not found');
  }
  res.json({ data: airline });
});
```

Four moves, in a fixed order: pull validated input, call the model layer, throw a typed error if the domain says no, respond. No SQL, no JSON-shaped string building, no status-code arithmetic scattered around — and critically, no `try/catch`. In Express 5 the `throw` above is caught by the router and forwarded to `errorHandler` automatically, a change this chapter unpacks in Section 2.8. Thin controllers have a compounding payoff: every route in the codebase reads the same way, so review, testing, and onboarding all get cheaper. When a controller starts growing branches, that is the signal to push logic down into the models or a service module — the controller's vocabulary should be HTTP, nothing more.

### 2.6 Route Parameters and Query Strings

Two mechanisms carry variable data in the URL, and choosing between them is a design decision you will make constantly. **Route parameters** identify a specific resource and are part of the path itself: `GET /api/v1/airlines/9b8e...` targets one airline, declared as `router.get('/:id', ...)` and read from `req.params.id`. A parameter is an identifier — it should never be optional in meaning, and `GET /airlines/:id` semantically promises "exactly one airline".

**Query strings** carry optional modifiers: search filters, sorting, pagination. In `GET /api/v1/flights?from=SIN&to=NRT&sort=price_asc`, everything after the `?` is `req.query` — `{ from: 'SIN', to: 'NRT', sort: 'price_asc' }`. The AeroDesk flight search route (Chapter 3 quotes its include logic) treats every query field as optional and composes a database `where` clause from whichever fields are present.

Both, however, are untrusted strings typed by a stranger. AeroDesk never reads `req.params` or `req.query` directly in a handler; instead each route declares Zod schemas and the `validate` middleware parses and stores clean values, which handlers retrieve with a single typed helper:

```ts
const { id } = getValidated<{ id: string }>(req, 'params');
```

Pagination is the canonical query-string workload, and its arithmetic appears in every list endpoint AeroDesk owns. The schemas pin `page` to an integer of at least 1 and `pageSize` to a sane band; the handler then computes `offset = (page - 1) * pageSize` and hands `limit`/`offset` to Sequelize's `findAndCountAll`, which returns both the current page of rows and the total count for building a pagination envelope. A client asking for `?page=3&pageSize=10` gets rows 21–30 plus enough metadata to render page buttons — deterministic, validated, and identical in every list route.

```ts
const { id } = getValidated<{ id: string }>(req, 'params');
```

Where do the validated values live? On a custom `req.validated` property — and that placement is not cosmetic. It exists because of an Express 5 change, to which we now turn.

### 2.7 Mounting Routers Under /api/v1

Look back at the mounting block in `app.ts`: every router is mounted under `/api/v1/...`. Versioning the path from day one costs nothing and buys a contract: when a future version must break compatibility, `/api/v2` can run alongside `/api/v1` while clients migrate, instead of breaking every mobile app in the App Store at once. The prefix also makes intent obvious in logs and monitoring — anything starting `/api/v1` is business traffic, everything else is probes or mistakes.

The `app.use('/api/v1/airlines', createAirlinesRouter(models))` pattern scales the same way for eight routers: mount path, factory call, done. Because each factory closes over the `models` it needs, routers stay decoupled from how the database was built — swap sqlite for PostgreSQL (a config change, as Chapter 3 shows) and not one route file changes. Central mounting also gives you a single glance-level map of the whole API surface, which is precisely what Figure ch2-1 summarizes.

> Key Concept — Router factories and dependency injection. Exporting `createXRouter(models)` instead of a ready-made router means each mount site decides the database instance and per-router middleware (notice the rate limiter injected only into `/api/v1/auth`). The pattern costs one line per route file and pays for itself the first time you build the same app twice — once for tests, once for production.

### 2.8 Express 4 to Express 5: Design Evolution

Express 5 is not a reinvention; it is Express 4 with decades of accumulated sharp edges filed down. Two changes touch every handler you will write, and both are best understood as the framework absorbing habits the community had been hand-rolling for years.

**Async errors are caught for you.** In Express 4, the router only caught *synchronous* throws. A rejected promise inside an `async` handler vanished — the request hung until the client gave up, unless every handler wore a hand-written wrapper that caught and called `next(err)`. Team codebases accumulated dozens of these wrapper functions. Express 5 treats a rejected handler promise as a first-class error: it is forwarded to the error-handling middleware automatically, synchronously or asynchronously. That is why `middleware/auth.ts` can simply throw:

```ts
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized();
  }
  req.user = verifyToken(header.slice(7).trim());
  next();
}
```

and why an async controller can `throw ApiError.notFound(...)` mid-function with no ceremony. The full error-envelope machinery — status codes, the `{ error: { code, message, details? } }` shape, Sequelize error translation — is Chapter 5's subject; the pipeline plumbing you are reading here is what makes that chapter possible.

**`req.query` became read-only.** In Express 4, middleware commonly mutated `req.query` — a popular validation trick was to parse it with a schema and write the cleaned values *back onto* `req.query`. Express 5 exposes `req.query` as a read-only getter (parsed lazily and cached), so writes are rejected. This is a deliberate design correction: the same object being both raw input and working storage made data flow invisible. AeroDesk's answer is explicit storage — validated values go on `req.validated`, raw values remain untouched on `req.query`, and `getValidated` gives handlers a single, typed way in. The routing grammar was tightened in the same spirit of explicitness: wildcard patterns must now be named (`/*splat` rather than a bare `*`), which removes a class of accidental over-matching — a change the first Pitfall Trap below turns into practical routing advice.

### Pitfalls: Two Classic Routing and Pipeline Wounds

> Pitfall Trap — A broad route shadows a specific one. Registration order is match order, so `router.get('/:id', ...)` registered before `router.get('/search', ...)` will capture `GET /flights/search` as "the airline whose id is the literal string *search*" — and hand the client a nonsense 404 or a database error. Symptom: a specific endpoint works in isolation but returns the wrong handler's response once mounted next to its siblings. Fix: register specific paths before parameterized ones, and never register a catch-all early. Note that Express 5 removed the bare `'*'` wildcard from the routing grammar entirely; the Express-5 way to say "everything else" is exactly what `app.ts` does — a terminal `app.use(notFoundHandler)` after all routers, which matches anything that fell through with no pattern at all.

> Pitfall Trap — Express 4 habits that stall the pipeline in either version. Two leftovers from Express 4 bite hard. First, the wrapper habit: developers who spent years writing `try/catch { next(err) }` in every async handler either forget the wrapper entirely when porting to Express 5 (mostly harmless now, but it hides genuinely synchronous bugs) or wrap inconsistently, so some routes swallow errors and some forward them. In Express 5, throw — the router does the forwarding. Second, and fatal in both versions: a middleware that neither responds nor calls `next()`. Remove the `next()` from `requestContext` and every request in the entire application hangs until the client times out, with no error logged anywhere. Symptom: browsers spin, curl stalls, logs stay silent. Fix: audit every middleware for exactly one exit — `next()`, `res.json(...)`, or a throw.

### In This Chapter You Learned

- A Node.js HTTP server is a request/response exchange; frameworks exist to add pattern routing, a middleware pipeline, and request/response conventions on top of it.
- Express gives you a routing table and composable middleware, and deliberately stays out of validation, authentication, and data access.
- AeroDesk builds its app in a `createApp` factory that never binds a port, receives its models as a parameter, and mounts eight routers under `/api/v1` for version stability.
- Middleware runs in registration order; each one must respond, call `next()`, or throw, and the error funnel (`notFoundHandler` then `errorHandler`) always sits last.
- Controllers stay thin: pull validated input, call the model layer, throw typed errors, respond — no business logic and no try/catch.
- Route parameters identify resources; query strings carry optional filters, sorting, and pagination — and both are untrusted input that must pass validation.
- Express 5's two headline changes — automatic forwarding of async errors and a read-only `req.query` — are design corrections that AeroDesk leans on everywhere.

### Check Yourself

**Q1.** Why does `createApp` return the application without listening, and what would break if it called `app.listen(env.PORT)` internally?

Answer: Keeping port-binding in `server.ts` lets the same factory build test instances that never occupy a port or process; if `createApp` listened internally, the test suite would need to spawn real servers per test, risk port collisions, and lose the ability to drive the app with in-memory databases cleanly.

**Q2.** A request to `GET /api/v1/airlines/abc` returns 200 with the health-check JSON. What almost certainly went wrong?

Answer: A catch-all route or mis-ordered mount is shadowing the airlines router — for example the health router (or a wildcard-style catch-all) registered in a way that matches first; registration order is match order, so the fix is to register specific, parameterized routes before any broad catch-all, keeping the terminal `notFoundHandler` as the only fall-through.

**Q3.** In Express 4, what happened to an exception thrown inside an `async` route handler, and what does Express 5 do instead?

Answer: In Express 4 the rejection was not caught by the router, so the request hung until the client timed out unless the handler was wrapped in try/catch-plus-`next(err)`; Express 5 forwards rejected handler promises to the error-handling middleware automatically, so a plain `throw ApiError.notFound(...)` works with no wrapper.

**Q4.** Why does AeroDesk store validated values on `req.validated` instead of writing them back to `req.query` as Express 4 code often did?

Answer: Express 5 exposes `req.query` as a read-only getter, so mutation is no longer possible; keeping raw input on `req.query` and parsed input on `req.validated` also makes data flow explicit — one typed accessor (`getValidated`) for handlers instead of one mutable object playing two roles.
