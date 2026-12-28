## Chapter 6 — Security: Locking the Doors Without Blocking the Hallways

An airport is a good mental model for API security. Nobody checks every
passenger's identity at the departure board; identity is checked at a few
choke points — immigration, the gate — and everything downstream trusts the
boarding pass. This chapter builds that structure into AeroDesk: hashed
passwords, JWT (JSON Web Token) access tokens, role-based gatekeeping on
every route, and a hardened perimeter around the whole thing.

**What** — the security layer of a booking API: password hashing with
bcrypt, JWT authentication, RBAC (role-based access control), HTTP hardening
headers, rate limiting, injection defense, and secret management.

**Why** — a booking API holds passwords, personal data, and money; every
endpoint you publish is reachable by every hostile script on the internet
within hours of deployment.

**When** — while designing routes (which roles may call them), while
storing credentials, and before the first deployment.

**How** — by threat modeling AeroDesk briefly, then examining the real
guard code: `routes/auth.ts`, `lib/tokens.ts`, `middleware/auth.ts`, and
`app.ts`.

### 6.1 Thinking Like an Attacker: STRIDE-lite

STRIDE is a Microsoft-developed checklist of threat categories; you do not
need the full ceremony for a course-sized API, but a five-minute STRIDE-lite
pass in prose pays for itself. Ask, for each category, "what is my
exposure?"

**Spoofing** — pretending to be someone else. Exposure: anyone can hit
`/api/v1/auth/login` with guessed credentials. Countermeasure: bcrypt
hashing, identical responses for unknown-email and wrong-password, and rate
limiting on the auth endpoints.

**Tampering** — modifying data in flight. Exposure: a crafted request body
could insert unexpected fields, or a modified JWT could claim to be an
admin. Countermeasure: schemas strip and validate every field (Chapter 5),
and the JWT signature makes payload edits detectable.

**Repudiation** — users denying actions. Exposure: without logs, "I never
booked that" is unfalsifiable. Countermeasure: structured logs with request
ids (Chapter 8) tie each request to an identity and outcome.

**Information disclosure** — leaking data or internals. Exposure: password
hashes in responses, stack traces in 500 bodies, an attacker learning
which emails have accounts. Countermeasure: `toPublicJSON()` on the user
model, the minimal 500 envelope, and the identical-error rule below.

**Denial of service** — exhausting resources. Exposure: unlimited login
attempts, unbounded page sizes. Countermeasure: rate limiting on auth
routes and schema-enforced pagination ceilings.

**Elevation of privilege** — a customer doing admin things. Exposure: any
write route that forgets `requireRole('admin')`. Countermeasure: the
middleware stack from Section 6.4, applied to every admin route, plus tests
that prove travelers get 403s.

That is the whole map. The rest of the chapter implements it.

### 6.2 Passwords: Hashing with bcrypt

The first rule of password storage is that you never store passwords. You
store a hash — the output of a one-way function that is easy to compute in
one direction and practically impossible to reverse. And not just any hash:
a fast hash like MD5 or plain SHA-256 is the wrong tool, because attackers
hash billions of guesses per second on commodity GPUs. You need a
deliberately slow, salted (a random value baked into each hash so identical
passwords produce different outputs) password hash — and bcrypt is the
workhorse choice. AeroDesk uses `bcryptjs` with cost factor 10, meaning
each hash takes roughly a tenth of a second of deliberate CPU time.

The full registration handler from `app/src/routes/auth.ts`:

```ts
router.post('/register', validate({ body: registerSchema }), async (req, res) => {
  const body = getValidated<{ email: string; password: string; firstName: string; lastName: string }>(req, 'body');

  const existing = await models.User.findOne({ where: { email: body.email } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  const user = await models.User.create({
    email: body.email,
    passwordHash,
    firstName: body.firstName,
    lastName: body.lastName,
  });

  const token = signToken({ id: user.id, role: user.role, email: user.email });
  res.status(201).json({ user: user.toPublicJSON(), token });
});
```

Verification happens on login, and bcrypt makes it elegant: the salt is
embedded in the stored hash string (that is why the model column is 60
characters — the full bcrypt format, which begins `$2b$10$`), so comparing a presented
password against the stored hash requires no separate salt lookup:

```ts
router.post('/login', validate({ body: loginSchema }), async (req, res) => {
  const body = getValidated<{ email: string; password: string }>(req, 'body');

  const user = await models.User.findOne({ where: { email: body.email } });
  // Same message for "no such user" and "wrong password" — do not leak
  // which emails have accounts.
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  const passwordMatches = await bcrypt.compare(body.password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = signToken({ id: user.id, role: user.role, email: user.email });
  res.json({ user: user.toPublicJSON(), token });
});
```

Study the comment in the middle, because it encodes a real security
decision. Suppose the API returned "no such user" for unknown emails and
"wrong password" for known ones. An attacker with a list of a million
leaked email addresses could then query your login endpoint to sieve the
list down to "emails that have AeroDesk accounts" — a targeting gift. By
returning the identical 401 message in both cases, AeroDesk gives the
attacker nothing to sieve with. The test suite pins this behavior
explicitly: `tests/auth.spec.ts` logs in with an unknown email and with a
wrong password and asserts both responses carry the exact same message.

`bcrypt.compare` is also deliberately slow, which is fine for a login
attempt but means the auth routes must be rate limited — otherwise the
slowness itself becomes a denial-of-service lever. You will see that
limiter in Section 6.6.

> Key Concept — hash on write, compare on read, and never log the way
> in. bcrypt's `hash` and `compare` are the only two password operations
> your code should ever contain; if you find yourself writing
> `console.log(password)` or storing a "password hint", stop and delete
> it. The pino logger (Chapter 8) redacts anything shaped like a password
> as a belt-and-braces measure.

### 6.3 JWTs: Anatomy and Verification

Once credentials check out, the API needs a way to recognize the user on
every subsequent request without re-hashing a password each time. AeroDesk
issues a JWT — a JSON Web Token, a signed, self-describing token format
that has become the lingua franca of API authentication.

A JWT is three Base64URL-encoded segments joined by dots:

```text
 eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiY3VzdG9tZXIifQ.4fKpQ9sT7w1Lc
 --------------------- -------------------------- ---------------
        header                   payload               signature

 header    : {"alg":"HS256","typ":"JWT"}
 payload   : {"role":"customer","iss":"aerodesk-api",
              "sub":"8f14e2a0-9c1d-4b7e-a2f3-5d6c8b9e0f12",
              "email":"maya@aerodesk.example","exp":1793472000}
 signature : HMAC-SHA256(header + "." + payload, JWT_SECRET)
```

**Figure ch6-1 — Anatomy of a JWT: header, payload, signature. The token
string and claim values are illustrative sample data.**

The header names the signing algorithm. The payload carries *claims*:
`sub` (the user's id), `role`, `email`, `iss` (issuer — who minted the
token), and `exp` (expiry, a Unix timestamp). The signature is what makes
the token trustworthy: it is an HMAC — a hash that requires a secret key —
computed over the header and payload with the server's `JWT_SECRET`.
Change one character of the payload and the signature no longer matches;
the server rejects the token. The token is not encrypted — anyone who
holds it can read the payload — so it carries identity, never secrets.

HS256 (HMAC with SHA-256) is a symmetric scheme: the same secret signs and
verifies, which suits a single deployable like AeroDesk. Asymmetric schemes
(RS256 and friends) split signing from verification and suit multi-service
setups; that is a stretch goal beyond this book.

Here is all of `app/src/lib/tokens.ts`:

```ts
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './errors.js';

export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  id: string;
  role: UserRole;
  email: string;
}

const TOKEN_ISSUER = 'aerodesk-api';

/**
 * Sign a short-lived HS256 access token carrying the user's identity.
 * Long-lived refresh tokens, key rotation, and revocation lists are
 * production concerns covered in Part 04 of the tutorial series.
 */
export function signToken(user: AuthUser): string {
  return jwt.sign({ role: user.role, email: user.email }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: `${env.JWT_TTL_HOURS}h`,
    issuer: TOKEN_ISSUER,
  });
}

export function verifyToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { issuer: TOKEN_ISSUER });
    if (typeof decoded === 'string' || !decoded.sub) {
      throw new Error('unexpected token shape');
    }
    const payload = decoded as { sub: string; role?: string; email?: string };
    if (payload.role !== 'customer' && payload.role !== 'admin') {
      throw new Error('unknown role');
    }
    return {
      id: payload.sub,
      role: payload.role,
      email: typeof payload.email === 'string' ? payload.email : '',
    };
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }
}
```

Two verification details matter more than they look. First, `issuer` is
checked at verify time: a token signed with *your* secret but minted by a
different service (say, a payments tool that shares the secret) would fail
the issuer check. Defensive claims checking costs one line. Second, the
`role` whitelist is not cosmetic — if a payload somehow arrives with a
missing or novel role, the token is rejected rather than defaulted.
`jwt.verify` also checks `exp` automatically, so expired tokens fail with
the same catch-all 401.

### 6.4 Gatekeepers: requireAuth and requireRole

Tokens would be decoration without someone checking them. The gatekeepers
live in `app/src/middleware/auth.ts`, in full:

```ts
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../lib/errors.js';
import { verifyToken, type UserRole } from '../lib/tokens.js';

/**
 * Express 5 note: throwing inside middleware (sync or async) is caught by
 * the router and forwarded to the error-handling middleware — no more
 * try/catch or async-wrapper ceremony for every handler, which Express 4
 * required.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized();
  }
  req.user = verifyToken(header.slice(7).trim());
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw ApiError.unauthorized();
    }
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`This action requires one of the roles: ${roles.join(', ')}`);
    }
    next();
  };
}
```

`requireAuth` reads the `Authorization: Bearer <token>` header, verifies
the signature, expiry, and issuer, and attaches the decoded identity to
`req.user` (typed via the module augmentation you saw in Chapter 5).
Everything downstream reads `req.user.id` and `req.user.role` without ever
touching a token again. `requireRole` is a middleware *factory*: calling
`requireRole('admin')` returns a new middleware configured with the
allowed roles. Routes compose them in order — authentication first, then
authorization:

```ts
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: flightCreateSchema }),
  async (req, res) => { /* admin-only flight creation */ },
);
```

The order is load-bearing. `requireAuth` must run before `requireRole`,
because the role check reads `req.user` — without authentication first,
`requireRole` would report a 401 for what is really a 403 situation, or
worse, be skipped entirely on a misread.

Note the distinction the two errors draw: 401 means "I do not know who you
are"; 403 means "I know exactly who you are, and the answer is no."

> Key Concept — authentication is who you are; authorization is what you
> may do. Keeping them in separate middleware means a route's security
> posture is visible in its signature — you can review an entire router's
> access control by scanning which middlewares each route composes, with
> no need to read handler bodies.

### 6.5 RBAC: Who Can Do What

With roles on the token and middleware in hand, role-based access control
becomes a table. Here is the actual access matrix of the AeroDesk routers,
verified by the test suite:

| Endpoint | Anonymous | Customer | Admin |
| --- | --- | --- | --- |
| `GET /api/v1/flights`, `GET /api/v1/flights/:id` | 200 | 200 | 200 |
| `POST /api/v1/flights` | 401 | 403 | 201 |
| `PUT /api/v1/flights/:id` | 401 | 403 | 200 |
| `PATCH /api/v1/flights/:id/status` | 401 | 403 | 200 |
| `DELETE /api/v1/flights/:id` | 401 | 403 | 204 |
| `POST /api/v1/auth/register`, `/login` | 201 / 200 | 201 / 200 | 201 / 200 |
| `GET /api/v1/auth/me` | 401 | 200 | 200 |
| `POST /api/v1/bookings` | 401 | 201 | 201 |
| `GET /api/v1/bookings/mine` | 401 | 200 | 200 |
| `GET /api/v1/bookings` (full list) | 401 | 403 | 200 |
| `POST /api/v1/bookings/:id/cancel` | 401 | 200 (owner) or 403 | 200 |
| `GET /api/v1/stats/*` | 200 | 200 | 200 |

Two rows deserve commentary. The cancel endpoint checks *ownership* rather
than a fixed role: its handler compares `booking.userId` against
`req.user.id` and lets an admin cancel anyone's booking. Ownership checks
are a third authorization pattern, alongside role checks and the implicit
scoping of `/mine` (which filters by `userId` in the query itself, so a
customer literally cannot ask for anyone else's bookings). And the stats
router is currently public: read-only, aggregated, non-personal analytics
— a defensible call, but one you should make consciously rather than by
omission; a production deployment would likely guard it or drop it from
the public surface.

> Pitfall Trap — role checks on the client only. Hiding the "create
> flight" button when the user is not an admin is user experience, not
> security. The API is callable with `curl` by anyone who can read your
> JavaScript bundle, and the hidden button tells an attacker exactly which
> endpoint to look for. Symptom: "but the admin panel is hidden!" —
> followed by customer accounts successfully creating flights through
> direct requests. Fix: every sensitive route pairs `requireAuth` with
> `requireRole(...)` (or an ownership check) on the server, exactly as the
> flights and bookings routers do, and tests assert that travelers receive
> 403s on every admin action.

### 6.6 Hardening the Perimeter: helmet, CORS, and Rate Limiting

Individual routes are not the whole surface. Browsers make requests too,
and the HTTP layer itself needs hardening. The wiring lives in
`app/src/app.ts`:

```ts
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

Each piece earns its line. `helmet()` sets a bundle of security-related
response headers — content security policy, strict transport security,
frame protection — that turn whole vulnerability classes (clickjacking,
some XSS (cross-site scripting) escalation paths) off by default.
`app.disable('x-powered-by')` stops advertising the framework. CORS
(cross-origin resource sharing) — the browser mechanism that decides
whether a web page on another origin may call your API — is configured
from the `CORS_ORIGIN` environment variable, defaulting to open but
locking down to an allowlist of origins in production. The 1 MB JSON body
limit is a quiet denial-of-service defense: a 2 GB request body is refused
before it reaches any handler.

The rate limiter is the direct answer to the brute-force threat from
Section 6.1: at most 30 requests per 15-minute window against the auth
router, with standard rate-limit headers so well-behaved clients can see
their budget. Note the scope decision, captured in the code comment: the
application limits only the credential endpoints, because per-IP limits
on every route belong on a reverse proxy or gateway that sees the real
client IP (Chapter 8 covers that topology). And the limiter's rejection
body uses the same `{ error: { code, message } }` envelope — even the
bouncer speaks the house language.

### 6.7 Injection: Why Bind Parameters Matter

The most storied web vulnerability is SQL injection — tricking the
database into executing attacker-written SQL by concatenating user input
into a query string. The defense is boring and absolute: user input never
gets stitched into SQL text. Two mechanisms protect AeroDesk. First,
Sequelize's ordinary query API (`findOne({ where: { email: body.email } })`)
emits parameterized queries — the driver sends SQL and values separately,
so values can never change the query's structure. Second, the two raw SQL
analytics queries use bind parameters, `$limit` placeholders filled from a
separate `bind` object. From `app/src/routes/stats.ts`:

```ts
router.get('/top-routes', async (_req, res) => {
  const rows = await models.sequelize.query<TopRouteRow>(
    `SELECT dep.code AS "from",
            arr.code AS "to",
            arr.city AS "toCity",
            COUNT(*) AS "bookings",
            SUM(b.seats) AS "seatsSold",
            SUM(b.totalPriceCents) AS "revenueCents"
       FROM bookings b
       JOIN flights f ON f.id = b.flightId
       JOIN airports dep ON dep.id = f.departureAirportId
       JOIN airports arr ON arr.id = f.arrivalAirportId
      WHERE b.status = 'confirmed'
      GROUP BY dep.code, arr.code, arr.city
      ORDER BY "bookings" DESC
      LIMIT $limit`,
    { type: QueryTypes.SELECT, bind: { limit: 5 } },
  );
  res.json({ data: rows });
});
```

The lesson generalizes: raw SQL is not forbidden, string interpolation is.
If someone later makes the limit configurable, the change is
`bind: { limit: q.pageSize }` — the parsed, schema-clamped value from
Chapter 5 — and the placeholder keeps doing its job. Never
`` `LIMIT ${req.query.pageSize}` ``; that template literal is how the
textbook attacks happen (`?pageSize=5; DROP TABLE bookings` style payloads,
re-shaped for whatever driver concatenates them).

### 6.8 Secrets: Managed by Environment, Validated at Boot

Every defense above hinges on one string: `JWT_SECRET`. If it is weak,
committed to the repository, or shared across environments, an attacker
can mint their own admin tokens and every other control is theater.
AeroDesk's answer is configuration discipline — the full environment
schema from `app/src/config/env.ts` (the deployment side is Chapter 8; the
security side is the rule at the bottom):

```ts
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DB_STORAGE: z.string().default('./data/aerodesk.db'),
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
```

The pattern to internalize: secrets come from the environment (an `.env`
file locally, the platform's secret store in production), never from the
repository; and the application refuses to start in production with the
development default — `envSchema.parse` throws, `server.ts` logs a fatal
startup error, and the process exits before listening. A misconfigured
deployment fails loudly at boot instead of quietly at breach time. The
12-hour token TTL (`JWT_TTL_HOURS`) bounds the blast radius of any leaked
token: a stolen credential stops working by lunchtime.

> Pitfall Trap — JWTs stored in localStorage. The browser's
> `localStorage` is convenient for tokens, but any XSS vulnerability on
> your site — a compromised analytics script, an unescaped comment field —
> can read it and exfiltrate every user's token. Symptom: a security
> review flags `localStorage.setItem('token', ...)`; a malicious script
> can silently act as any visiting user. Fix, in order of effort: keep
> the token in memory only for the session (AeroDesk's API never requires
> client storage), favor the short TTL this API already ships
> (`JWT_TTL_HOURS`, default 12) so a stolen token dies quickly, and move
> to server-side sessions with an HTTP-only cookie as the next step — the
> server then holds the session truth and can revoke it, which a stateless
> JWT cannot do on its own.

### In This Chapter You Learned

- A five-minute STRIDE-lite pass maps a small API's threats: spoofing,
  tampering, repudiation, information disclosure, denial of service, and
  privilege elevation — each with a concrete countermeasure in this
  codebase.
- Passwords are bcrypt-hashed with cost 10 on write and `bcrypt.compare`d
  on read; login returns the identical message for unknown email and wrong
  password so attackers cannot enumerate accounts.
- A JWT is header.payload.signature: HS256-signed claims (subject, role,
  email, issuer, expiry) whose signature is an HMAC keyed with
  `JWT_SECRET`; verification checks signature, expiry, issuer, and the
  role whitelist.
- `requireAuth` and `requireRole` are the gatekeepers; the role matrix is
  visible in each route's middleware list, and the cancel endpoint adds a
  third pattern: ownership checks.
- helmet, CORS allowlisting, a 1 MB body limit, and the 30-per-15-minute
  auth rate limiter harden the perimeter; global rate limiting belongs on
  the reverse proxy.
- SQL injection is prevented by parameterization everywhere — ORM queries
  by default, `$bind` placeholders in raw SQL, never string interpolation.
- Secrets live in the environment and are validated at boot; production
  refuses to run with the development JWT secret.

### Check Yourself

**1. Why must the login endpoint return the same error for an unknown
email and a wrong password?**

Answer: Different messages would let an attacker test any email address
and learn whether an account exists — account enumeration, the first step
of targeted credential attacks. The identical `Invalid email or password`
401 denies attackers that signal, and `tests/auth.spec.ts` asserts both
responses carry exactly the same message.

**2. What makes a JWT trustworthy even though anyone can read its
payload?**

Answer: The signature. An HMAC-SHA256 computed over the header and
payload with the server's secret means any payload edit invalidates the
token. Reading a JWT is not dangerous — it carries identity, not secrets
— but forging one requires the secret, which lives only in the server's
environment.

**3. A teammate proposes moving the admin check into the React app:
"we simply do not render the flight-creation form for customers." What is
missing?**

Answer: The server-side check. Hiding UI is not access control; anyone
can call the endpoint directly. The endpoint must keep
`requireAuth, requireRole('admin')` on the server, and the test suite
should assert a traveler receives a 403 on that route — client-side
checks are a courtesy, not a defense.

**4. In `verifyToken`, why is the explicit `issuer: TOKEN_ISSUER` option
important when the signature already proves the token was signed with our
secret?**

Answer: Because signing proves the token came from whoever holds the
secret, not necessarily from this application. If several internal
services share a secret, the issuer claim distinguishes who minted a
token and stops cross-service token reuse — one line of defense-in-depth
against a whole class of confused-deputy mistakes.

**5. Where does `LIMIT $limit` with `bind: { limit: 5 }` differ from
`` `LIMIT ${someValue}` ``, and why does it matter?**

Answer: The bind version sends the SQL and the value separately, so the
value can only ever be a value — it cannot terminate the query and append
attacker SQL. The interpolated version concatenates input into the SQL
text itself, which is precisely the SQL injection bug; the rule is bind
parameters everywhere, including in raw queries.
