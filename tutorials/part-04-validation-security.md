# Part 04 — Validation, Errors & Security

**Status: Completed — Part 04 of 06 | Active: Zod, error contracts, JWT, RBAC, helmet | Next: [Part 05 — Testing & Quality Gates](part-05-testing-quality.md)**

> Prerequisites: Part 03 complete. Pairs with Book Chapters 5–6 and Workbook Labs 5–6. All credentials shown are development-only seed accounts.

---

## The Target

You will trace one hostile request through three defensive layers (Zod boundary → auth middleware → role check), tamper a JWT and watch it die, and articulate the error contract every AeroDesk client can rely on.

## The Concept

**What** — validation decides whether a request deserves processing; security decides whether the caller may do it. AeroDesk implements both as composable middleware, never as scattered `if` statements.
**Why** — boundary validation keeps garbage out of your domain code; uniform error envelopes keep clients honest; auth middleware keeps authorization decisions in exactly one place.
**When** — before the first line of any handler runs.
**How** — read the schema, read the middleware chain, then attack your own API with curl until every door is accounted for.

### Layer 1 — Zod at the boundary

```ts
// schemas/booking.ts
export const bookingCreateSchema = z.object({
  flightId: z.string().uuid('flightId must be a UUID'),
  passengerName: z.string().trim().min(2).max(120),
  seats: z.number().int().min(1).max(6).default(1),
  seatClass: z.enum(['economy', 'business']).default('economy'),
});
```

The `validate` middleware parses body/query/params and stores results on `req.validated`; failures return `400` with per-field details:

```json
{ "error": { "code": "validation_error", "message": "Validation failed",
             "details": [ { "path": "seats", "message": "..." } ] } }
```

Model validations still exist underneath — defense in depth: the boundary protects HTTP, the models protect every future write path (scripts, admin tools).

### Layer 2 — identity: JWT with issuer pinning

```ts
// lib/tokens.ts (core)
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
    // ...
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }
}
```

A JWT is a *signed, not encrypted*, triple: `base64(header).base64(payload).signature`. Anyone can read the payload; only holders of `JWT_SECRET` can forge a signature. Login never reveals whether an email exists — unknown user and wrong password return the same `Invalid email or password`.

### Layer 3 — authorization: RBAC in one guard

```ts
export function requireRole(...roles: UserRole[]) {
  return (req, _res, next) => {
    if (!req.user) throw ApiError.unauthorized();
    if (!roles.includes(req.user.role)) throw ApiError.forbidden('This action requires one of the roles: ...');
    next();
  };
}
```

Routers compose guards declaratively: `requireAuth, requireRole('admin')` on every mutation route for airlines/airports/airplanes/flights; bookings are self-service (`/mine`), with admin-only listing and owner-or-admin cancellation.

### The outer walls

`app.ts` applies `helmet()` (security headers), `cors()` with an allowlist, `x-powered-by` disabled, and an auth-scoped rate limiter:

```ts
const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, ... });
app.use('/api/v1/auth', authLimiter, createAuthRouter(models));
```

Broad rate limiting belongs on your gateway; the app defends its most abused endpoints — credential ones — explicitly. And where raw SQL is unavoidable (stats routes), parameters bind, never concatenate — the SQL-injection door stays welded shut.

## The Implementation

Attack your own API (all against your local dev server):

```bash
# 1. no token → 401
curl -i http://localhost:4000/api/v1/bookings/mine

# 2. valid login → token
TOKEN=$(curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"traveler@aerodesk.example","password":"Traveler-Demo-2026"}' \
  | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).token))")

# 3. token works → bookings list
curl -s http://localhost:4000/api/v1/bookings/mine -H "Authorization: Bearer $TOKEN"

# 4. tamper the signature → 401 'Invalid or expired token'
curl -s http://localhost:4000/api/v1/bookings/mine -H "Authorization: Bearer ${TOKEN%?}abc"

# 5. customer hitting an admin route → 403 forbidden
curl -s -X DELETE "http://localhost:4000/api/v1/airlines/00000000-0000-4000-8000-000000000000" \
  -H "Authorization: Bearer $TOKEN"

# 6. brute the login endpoint → rate limited after 30 attempts in 15 minutes
for i in $(seq 1 35); do curl -s -o /dev/null -w "%{http_code}\n" \
  -X POST http://localhost:4000/api/v1/auth/login -H 'Content-Type: application/json' \
  -d '{"email":"traveler@aerodesk.example","password":"wrong'}; done
```

## The Verification

- [ ] Steps 1–5 above produced exactly 401 / token / 200 / 401 / 403.
- [ ] The rate-limiter loop ended in `429` responses with the standard envelope.
- [ ] You can explain why step 4 fails: signature verification, not payload inspection.
- [ ] You located `requireRole('admin')` on every admin mutation route — none missing.
- [ ] Workbook Lab 5 (schema hardening) and Lab 6 (auth gauntlet) completed.

**Checkpoints:** Part 04 quiz — including why the same 401 message covers unknown email and wrong password (no account enumeration), and why "JWT is encryption" is the misconception to retire forever.

:::applied
In the sandbox console, submit a booking with `seats = 99`. The error box lists `seats: must be an integer between 1 and 6` — the browser twin of `bookingCreateSchema`, enforcing the same contract without a server.
:::

:::deep
Formal threat-model pass (STRIDE-lite): *Spoofing* — forged JWTs die at signature verification; *Tampering* — payload edits break the signature; *Repudiation* — request ids plus pino logs tie actions to tokens; *Information disclosure* — uniform 401s, no stack traces in 500 bodies, password hashes never leave models; *Denial of service* — rate limits on auth, body size caps, pagination maxima; *Elevation of privilege* — role checks centralized in `requireRole`, tested per route in Part 05. Every defense is a line of code you can point at — security as architecture, not incantation.
:::

---

*Next: [Part 05 — Testing & Quality Gates](part-05-testing-quality.md)* — proving all of the above, automatically.
