## Chapter 5 — Validation and Errors: The Contract at the Door

Every API has a front door. When a request arrives — a search for flights
from Changi, a booking for two seats, a new user registration — your
application has to decide, very quickly, whether that request is allowed in
and what happens when it is not. This chapter is about making those two
decisions deliberately instead of accidentally: validation at the boundary,
and one predictable shape for every error response.

**What** — a declarative validation layer built on Zod schemas, plus a
centralized error handler that turns every failure into one JSON envelope.

**Why** — unvalidated input corrupts data and crashes handlers, and ad-hoc
error responses force every client to guess how to handle failure.

**When** — every single endpoint: validating input as it enters, and
formatting errors as they leave.

**How** — by walking the AeroDesk request pipeline end to end, quoting the
real middleware, schemas, and error classes that guard it.

### 5.1 Two Gates: The Boundary and the Database

Validation — checking that incoming data has the right shape, type, and
values before anything acts on it — happens at two places in AeroDesk, and
they are not interchangeable.

The first gate is the boundary: the moment a request enters your
application, before it touches the database. This is where Zod, a
TypeScript-first schema declaration and validation library, earns its
keep. You declare what a valid request looks like, and the schema both
checks the data and hands you back a cleanly typed version of it.

The second gate is the database itself, enforced through Sequelize models
(Chapter 3). Even if a request slips past your boundary checks — a race
condition, a bug, a colleague's new route — model-level constraints like
`unique: true` and model validations are the last line of defense.

The two gates answer different questions. The boundary asks: "Is this
request well-formed?" The database asks: "Does the world still make sense?"
A booking for zero seats is a boundary problem — reject it before you look
anything up. A flight number that already exists is a database problem —
you cannot know it is a duplicate without checking the data. Confusing the
two produces either an API that leaks database internals to clients, or a
database littered with garbage rows the application "validated" away.

> Key Concept — validation at the boundary means the parser, not the
> handler, is the gatekeeper. Route handlers never inspect raw
> `req.body` or `req.query`; by the time controller code runs, the data
> has already been checked, normalized, and typed. Handlers become short,
> and a whole class of "did I remember to check this field?" bugs
> disappears.

### 5.2 Zod Schemas: One Source of Truth

AeroDesk keeps every request schema in `app/src/schemas/`, one file per
domain area. The schemas are the single source of truth: TypeScript types
are inferred from them with `z.infer`, the validate middleware (next
section) runs them, and the docs you write about your API can quote them
verbatim. Here is the heart of `app/src/schemas/flight.ts` — the fields
every flight must carry, and the two cross-field rules that a flight must
obey:

```ts
const uuid = z.string().uuid('must be a UUID');

const flightFields = z.object({
  flightNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,3}\d{1,4}$/, 'format is 2-3 letters then 1-4 digits, e.g. SL201'),
  airlineId: uuid,
  departureAirportId: uuid,
  arrivalAirportId: uuid,
  airplaneId: uuid,
  departureTime: z.coerce.date(),
  arrivalTime: z.coerce.date(),
  priceCents: z
    .number()
    .int('price is stored as integer cents')
    .min(1000, 'minimum price is 1000 cents (S$10.00)'),
});

export const flightCreateSchema = flightFields
  .refine((f) => f.arrivalTime.getTime() > f.departureTime.getTime(), {
    message: 'arrivalTime must be after departureTime',
    path: ['arrivalTime'],
  })
  .refine((f) => f.departureAirportId !== f.arrivalAirportId, {
    message: 'departure and arrival airports must be different',
    path: ['arrivalAirportId'],
  });
```

Three details in this listing repay attention. First, the transform
methods — `.trim()`, `.toUpperCase()` — do not just reject dirty data, they
clean it: `"  sl201 "` becomes `"SL201"` before your handler ever sees it.
Second, `z.coerce.date()` accepts an ISO string like
`"2026-06-01T10:00:00Z"` from JSON and hands the handler a real `Date` —
the schema is the adapter between wire format and domain type. Third, the
`.refine()` calls express cross-field rules that a single field cannot know
about: an arrival must be after its departure, and you cannot fly from
Changi to Changi. When a refinement fails, the error is attached to the
field named in `path`, so clients get a precise message.

Pagination is the other place schemas quietly do heavy lifting. In
`app/src/schemas/common.ts`:

```ts
/** Pagination query fields — spread into route-specific query schemas. */
export const pageField = z.coerce.number().int().min(1).default(1);
export const pageSizeField = z.coerce.number().int().min(1).max(100).default(20);

export const idParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function buildPagination(page: number, pageSize: number, total: number): Pagination {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
```

`z.coerce.number()` matters because everything in `req.query` arrives as a
string: `?page=2` gives you `"2"`, not `2`. Coercion converts the string to
a number and then applies the checks. The `.default()` calls mean a request
with no pagination parameters at all is still valid — it simply gets page 1
with 20 results. And `.max(100)` on the page size is not bureaucracy; it is
a production survival trait you will meet again in a Pitfall Trap shortly.

> Key Concept — schema-adjacent defaults make optional input harmless.
> Because `pageField` and `pageSizeField` carry defaults, the flight search
> route works identically for `GET /api/v1/flights`,
> `GET /api/v1/flights?page=2`, and
> `GET /api/v1/flights?page=2&pageSize=5`, and the handler receives the
> same typed shape in every case.

### 5.3 The validate Middleware and req.validated

Schemas do nothing by themselves; something has to run them on every
request. That job belongs to a small piece of middleware in
`app/src/middleware/validate.ts`, quoted here in full:

```ts
import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { ApiError } from '../lib/errors.js';

export interface Schemas {
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  body?: ZodTypeAny;
}

export interface FormattedIssue {
  path: string;
  message: string;
}

/**
 * Declarative request validation: attach Zod schemas, and invalid requests
 * never reach your handler. Validated values are stored on
 * req.validated — Express 5 exposes req.query as a read-only getter, so
 * mutating req.query (the Express 4 trick) no longer works.
 */
export function validate(schemas: Schemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const validated: NonNullable<Request['validated']> = {};
      if (schemas.params) validated.params = schemas.params.parse(req.params);
      if (schemas.query) validated.query = schemas.query.parse(req.query);
      if (schemas.body) validated.body = schemas.body.parse(req.body);
      req.validated = validated;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        throw ApiError.validationError(formatZodIssues(err));
      }
      throw err;
    }
  };
}

export function getValidated<T>(req: Request, key: 'params' | 'query' | 'body'): T {
  return (req.validated?.[key] ?? {}) as T;
}

export function formatZodIssues(err: ZodError): FormattedIssue[] {
  return err.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}
```

The usage pattern is one line per route. From the flights router:

```ts
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: flightCreateSchema }),
  async (req, res) => {
    const body = getValidated<FlightCreateInput>(req, 'body');
    // body is fully typed, trimmed, and trusted from here on
```

Notice what the handler does not do: no `typeof` checks, no regex, no
defaulting. It reads `req.validated.body` through the `getValidated`
helper and gets a `FlightCreateInput` — a type inferred directly from the
schema, so the type and the runtime check can never drift apart.

The design stores parsed data on a new property, `req.validated`, and that
choice is forced by Express 5. In Express 4, handlers routinely mutated
`req.query` directly — `req.query.page = req.query.page ?? '1'` was a
common way to inject defaults. Express 5 defines `req.query` as a
read-only getter, so assigning to it throws a `TypeError` at runtime. The
old trick is dead; the replacement is to keep the raw, unparsed request
untouched and park the parsed, defaulted, typed copy somewhere else.
AeroDesk parks it on `req.validated`, with the type declared through
module augmentation in `app/src/types/express.d.ts` so `req.validated` and
`req.user` autocomplete like built-in Express properties:

```ts
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      role: 'customer' | 'admin';
      email: string;
    };
    validated?: {
      params?: unknown;
      query?: unknown;
      body?: unknown;
    };
  }
}
```

There is one more Express 5 subtlety hiding in the middleware. When a Zod
parse fails, the middleware throws an `ApiError` rather than calling
`next(err)`. In Express 5 that is safe: the router catches both synchronous
throws and rejected promises from middleware and handlers, and forwards
them to the error-handling middleware automatically. Express 4 required a
`try/catch` wrapper or an `async` adapter around every handler to get the
same behavior; in Express 5 the ceremony is gone, and "just throw" becomes
a real convention.

> Key Concept — `parse` versus `safeParse`. Zod's `parse` throws a
> `ZodError` on failure, which suits middleware that will convert it once,
> centrally, into an HTTP 400 response. `safeParse` returns a result
> object instead, which suits code that wants to handle failure inline.
> AeroDesk picks `parse` precisely because it has exactly one place that
> converts Zod errors into HTTP.

### 5.4 ApiError and the Error Envelope

If validation is the door, errors are the receipt the door hands back. A
client that gets a failure needs three things: what category of problem
occurred, a human-readable explanation, and optionally the specifics. The
entire AeroDesk API expresses that in one envelope:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Validation failed",
    "details": [
      { "path": "email", "message": "must be a valid email address" },
      { "path": "password", "message": "password must be at least 10 characters" }
    ]
  }
}
```

Every error response in the book — from a 400 validation failure to a 500
internal crash — uses this shape: `error.code` is a stable, machine-readable
category; `error.message` is for humans and logs; `error.details` is
optional payload data. Client teams can build one error-handling function
and trust it forever. That consistency comes from a single class in
`app/src/lib/errors.ts`:

```ts
export type ApiErrorCode =
  | 'bad_request'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'internal_error';

/**
 * The single error type route handlers are expected to throw. Everything
 * that reaches the client goes through this class so the JSON error shape
 * stays consistent: { error: { code, message, details? } }.
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly details?: unknown;

  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, ApiError);
  }

  static badRequest(message = 'Malformed request', details?: unknown): ApiError {
    return new ApiError(400, 'bad_request', message, details);
  }

  static validationError(details: unknown): ApiError {
    return new ApiError(400, 'validation_error', 'Validation failed', details);
  }

  static unauthorized(message = 'Authentication required'): ApiError {
    return new ApiError(401, 'unauthorized', message);
  }

  static forbidden(message = 'You do not have permission to perform this action'): ApiError {
    return new ApiError(403, 'forbidden', message);
  }

  static notFound(message = 'Resource not found'): ApiError {
    return new ApiError(404, 'not_found', message);
  }

  static conflict(message: string, details?: unknown): ApiError {
    return new ApiError(409, 'conflict', message, details);
  }
}
```

The static constructors are the vocabulary of the API. When a handler
writes `throw ApiError.conflict('This flight has already departed')`, the
intent is readable at a glance, and the status code, code string, and
envelope shape are all decided in one place. The optional `details`
parameter carries the specifics: the capacity conflict on bookings includes
the remaining seat count so a client can render "3 seats left" instead of a
generic failure.

`Error.captureStackTrace?.(this, ApiError)` is a Node.js nicety: it hides
the constructor frames from the stack trace, so the trace points at the
`throw` site rather than at the boilerplate. The optional-chaining `?.`
keeps the code portable to runtimes where the API is absent.

### 5.5 The Central Error Handler

Throwing is only half the contract; something must convert thrown errors
into HTTP responses. AeroDesk does this in exactly one place,
`app/src/middleware/errorHandler.ts`, quoted in full:

```ts
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

interface ErrorWithFields extends Error {
  fields?: Record<string, string>;
  errors?: Array<{ path: string; message: string }>;
  type?: string;
}

/**
 * Central error handler: the ONLY place that translates errors into HTTP
 * responses. Handlers just throw — including from async handlers, which
 * Express 5 forwards here automatically.
 */
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  const error = err as ErrorWithFields;

  if (error?.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({
      error: {
        code: 'conflict',
        message: 'A record with the same unique value already exists',
        details: { fields: error.fields ?? {} },
      },
    });
    return;
  }

  if (error?.name === 'SequelizeValidationError') {
    res.status(400).json({
      error: {
        code: 'validation_error',
        message: 'Database validation failed',
        details: { issues: error.errors ?? [] },
      },
    });
    return;
  }

  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'bad_request', message: 'Request body is not valid JSON' },
    });
    return;
  }

  logger.error(
    { requestId: res.getHeader('X-Request-Id'), err: error },
    'unhandled error',
  );
  res.status(500).json({
    error: { code: 'internal_error', message: 'Internal server error' },
  });
}
```

Because this is the only translator, the rest of the codebase is free to
throw anything, and clients are guaranteed one envelope. Note the
four-argument signature `(err, req, res, next)` — Express recognizes an
error handler by having exactly four parameters, and it must be registered
last, after `notFoundHandler`, so it sits at the end of the pipeline:

```text
  incoming request
        |
        v
  helmet / cors / express.json (1 MB body limit)
        |
        v
  requestContext (assigns X-Request-Id)
        |
        v
  validate() middleware                  route handler
  parses params/query/body with Zod      reads req.validated, enforces
        |                                business rules by throwing
        |                                            |
        +--- invalid: throw ApiError (400) --------- +
        |                                            |
        v                                            v
                errorHandler  (the single exit door)
        |
        +-- ApiError              --> its own statusCode and code
        +-- SequelizeUniqueConstraintError -> 409 conflict
        +-- SequelizeValidationError   --> 400 validation_error
        +-- entity.parse.failed        --> 400 bad_request
        +-- anything else            --> 500 internal_error (logged)
        |
        v
  one JSON envelope: { "error": { "code", "message", "details?" } }
```

**Figure ch5-1 — Every failure path funnels through the single error
handler, which is registered last in app.ts.**

The `res.headersSent` guard at the top is the one case the handler cannot
fix: if the response has already started streaming, status codes are no
longer negotiable, so the error is passed to Express's default handling
rather than lied about.

### 5.6 Translating Database Errors into Status Codes

The middle three branches of the handler deserve their own section,
because they solve a problem you will hit in week one of any real API: the
database rejects something your Zod schema could not have caught.

The classic case is uniqueness. Two users can register with different
emails that both pass schema validation — but only one of them can own
`maya@aerodesk.example`. Sequelize detects the collision and throws a
`SequelizeUniqueConstraintError`. Without a translator, that would bubble
out as a 500 and your client would show "Internal server error" for what
is really the user's typo. The handler converts it to a 409 (Conflict) with
the offending `fields` in `details`. For duplicate emails it even reports
the exact field, while the registration route usually short-circuits with a
friendlier `ApiError.conflict` before the database is ever hit — the
database branch is the safety net, not the primary UX.

`SequelizeValidationError` is the second gate from Section 5.1 talking: a
model-level validation (like the flight model's arrival-after-departure
rule from Chapter 3) failed at save time. The handler maps it to a 400 with
the per-field `issues` list, so a database rejection looks, to the client,
exactly like a schema rejection. That symmetry is deliberate — clients
should not need to know which gate rejected them.

The `entity.parse.failed` branch catches requests whose JSON body could
not be parsed at all — `express.json` throws a body-parser error with that
`type` before any route code runs. Left untranslated it would be a 500;
translated, it is an honest 400 `bad_request`, which the health spec
verifies.

**Figure ch5-2 — HTTP status codes as a decision table for clients.**

| Situation | Status | `error.code` | With details |
| --- | --- | --- | --- |
| Body/query/params fail schema | 400 | `validation_error` | issue list |
| Referenced record does not exist | 400 | `bad_request` | `missing` fields |
| Not valid JSON at all | 400 | `bad_request` | none |
| No such route | 404 | `not_found` | none |
| Not authenticated | 401 | `unauthorized` | none |
| Authenticated but not allowed | 403 | `forbidden` | none |
| Duplicate or state conflict | 409 | `conflict` | context (fields, capacity) |
| Unexpected crash | 500 | `internal_error` | deliberately none |

The table (illustrative summary of the real handlers) is the contract a
client team codes against.

### 5.7 What a 500 Must Never Say

Look one more time at the last branch of the error handler. The error is
logged, in full, on the server — with the request id from Chapter 8's
logging setup — and the client receives:

```json
{ "error": { "code": "internal_error", "message": "Internal server error" } }
```

No stack trace. No SQL text. No file paths. This is not squeamishness; it
is threat reduction. An unexpected error's message and stack routinely
contain internal details — table names, library versions, absolute paths,
occasionally fragments of the query that failed — and an attacker who can
provoke errors (a malformed payload here, an oversized string there) can
harvest those fragments to map your system. The 500 body is the one
response an attacker fully controls the timing of, so it says the minimum.

Debuggability is not sacrificed, because the full error — stack trace and
all — goes to the structured log under the request's `X-Request-Id`. The
split is clean: the log is for the people who operate the system; the
response body is for the people who use it.

> Pitfall Trap — trusting client-supplied page sizes. A handler that reads
> `req.query.pageSize` and passes it straight to `limit:` invites two
> failures. The value is a string (`"5"`, not `5`), so `limit: "5"` sends
> Sequelize down confusing code paths; and nothing stops a client from
> sending `pageSize=1000000`, which makes your database serialize a
> million rows into memory per request — an accidental denial-of-service
> vector that needs no botnet, just one curious user. Symptom: memory
> spikes and slow responses that correlate with list endpoints. Fix: every
> paginated route in AeroDesk runs its query through `pageSizeField`
> (`z.coerce.number().int().min(1).max(100).default(20)`), which coerces
> the type and clamps the ceiling in one line. Never write
> `limit: req.query.pageSize` by hand.

> Pitfall Trap — leaking stack traces in error responses. The fastest way
> to "improve" error handling — `res.status(500).json({ error: err.stack })`
> or `res.send(err.message)` in a catch block — hands every attacker your
> internals: module paths, Sequelize query fragments, dependency versions.
> Symptom: a user reports a bizarre error page containing text that looks
> like your folder structure; security scanners flag verbose 500s. Fix:
> keep the central error handler as the only translator, log the full
> error server-side with pino (Chapter 8), and return the bare
> `internal_error` envelope. In tests, assert the 500 body does not contain
> anything from the thrown error.

### In This Chapter You Learned

- Validation happens at two gates: the boundary (Zod, before anything
  touches the database) and the database itself (Sequelize model
  constraints), and they answer different questions.
- Zod schemas in `app/src/schemas/` are the single source of truth: they
  validate, transform (trim, uppercase, coerce), default, and infer the
  TypeScript types handlers use.
- Cross-field rules live in `.refine()` calls; missing referenced records
  are checked in handlers and reported as 400 `bad_request` with details.
- The `validate` middleware stores parsed data on `req.validated` because
  Express 5 makes `req.query` read-only; handlers read typed data with
  `getValidated`.
- Every error is thrown as an `ApiError` (or arrives as a database error)
  and is translated in exactly one place — the central error handler —
  into the envelope `{ error: { code, message, details? } }`.
- Sequelize unique-constraint errors become 409 conflicts and model
  validation errors become 400s, so database rejections speak the same
  protocol as schema rejections.
- The 500 body says nothing about the failure; the full error goes to
  structured logs keyed by request id instead.

### Check Yourself

**1. Why does AeroDesk store validated data on `req.validated` instead of
writing it back to `req.query` and `req.body`?**

Answer: Express 5 defines `req.query` as a read-only getter, so the
Express 4 habit of mutating it throws a `TypeError`. Keeping the raw
request untouched and parking the parsed copy on `req.validated` works
with, rather than against, the framework — and it preserves the original
input for logging.

**2. What does a client see when two simultaneous registrations race to
claim the same email address and the route's pre-check does not catch it?**

Answer: The database raises `SequelizeUniqueConstraintError`; the central
error handler translates it into a 409 response with
`error.code: "conflict"` and the duplicated fields in `error.details`.
The client gets a clean, expected envelope rather than a 500.

**3. Where should "arrival time must be after departure time" be enforced,
and how many places is it enforced in AeroDesk?**

Answer: As a Zod `.refine()` on the create schema at the boundary, and —
independently — as a model-level `arrivalAfterDeparture` validation on the
Flight model at the database gate. Defense in depth: the schema gives
fast, friendly feedback; the model protects against code paths that skip
the schema.

**4. A colleague suggests including `err.stack` in the 500 response "so
clients can report bugs better". What do you tell them?**

Answer: No. Stack traces expose internals (paths, queries, versions) that
attackers collect, and clients cannot use them anyway. The fix is
correlation: every error is logged with the response's `X-Request-Id`, so
a user-reported failure can be matched to the full stack in the logs
without exposing anything in the HTTP response.

**5. Why is `z.coerce.number()` essential for query parameters?**

Answer: Everything in `req.query` is a string. Coercion turns `"2"` into
`2` before validation runs, so `page`, `pageSize`, and price filters work
as numbers without every handler hand-writing `Number(...)` conversions.
