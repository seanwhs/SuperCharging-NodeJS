# Part 02 — Building the API Server

**Status: Completed — Part 02 of 06 | Active: Express 5, middleware, error envelopes | Next: [Part 03 — The Data Layer with Sequelize](part-03-sequelize-data-layer.md)**

> Prerequisites: Part 01 probes done. This part reads real `app/` code and ends with you writing one route of your own (Workbook Lab 2).

---

## The Target

You will trace one HTTP request from `app.listen` to JSON response — naming every middleware it passes — and then add a new endpoint to the airlines router that follows the house style: validate, query, respond, and let errors bubble.

## The Concept

**What** — Express is a middleware pipeline: each request flows through an ordered list of functions; each may modify the request/response, end it, or pass it on.
**Why** — almost everything cross-cutting (security headers, CORS, JSON parsing, logging, auth, errors) is expressible as middleware, which keeps route handlers boring — the goal.
**When** — every request. The order in `app.ts` is the application's actual security and correctness policy.
**How** — read the composition root top-down, then re-implement one slice.

### The composition root, annotated

```ts
// app/src/app.ts (abridged to the mounting order)
const app = express();
app.disable('x-powered-by');            // no free recon for attackers
app.use(helmet());                      // security headers in one shot
app.use(cors({ origin: ... }));         // browser cross-origin policy
app.use(express.json({ limit: '1mb' }));// body parsing with a cap
app.use(requestContext);                // request id + timing log line

app.use('/api/v1/auth', authLimiter, createAuthRouter(models));
app.use('/api/v1/flights', createFlightsRouter(models));
// ... airlines, airports, airplanes, bookings, stats ...

app.use(notFoundHandler);               // nothing matched above → 404 JSON
app.use(errorHandler);                  // LAST: catches everything thrown
```

**Figure t02-1 — mounting order is behavior:** middleware runs in registration order; the error handler must be last so it sees errors from every router.

Two Express 5 changes shape the house style (design evolution, not novelty):

1. **Rejected async handlers reach the error handler automatically** — Express 4 dropped them on the floor. No `asyncHandler` wrappers anywhere in this codebase.
2. **`req.query` is read-only** — you cannot overwrite it with a parsed copy. AeroDesk validates into `req.validated` instead (`middleware/validate.ts`).

## The Implementation

### Read the request lifecycle once, slowly

`GET /api/v1/flights?from=SIN` travels: helmet → cors → json parser → requestContext → flight router → `validate({ query: flightSearchSchema })` → async handler → Sequelize query → `res.json({ data, pagination })`. If any step throws, execution jumps to `errorHandler` — including from the async handler.

### The error envelope — one shape everywhere

```json
{ "error": { "code": "not_found", "message": "Flight not found" } }
```

Handlers never format errors; they throw typed ones:

```ts
throw ApiError.notFound('Flight not found');
throw ApiError.conflict('Flight number SL199 already exists');
```

`errorHandler` translates `ApiError` → status + envelope, Sequelize unique violations → 409, model validation failures → 400, and everything unknown → a 500 whose body never contains internals. This single translation point is why every client can handle errors with one code path.

### Add your own endpoint (Lab 2 preview)

The house-style skeleton for a read endpoint on the airports router:

```ts
router.get('/autocomplete', validate({ query: autocompleteSchema }), async (req, res) => {
  const { q } = getValidated<{ q: string }>(req, 'query');
  const rows = await models.Airport.findAll({
    where: { city: { [Op.substring]: q } },
    limit: 8,
    order: [['city', 'ASC']],
  });
  res.json({ data: rows });
});
```

Four beats, always in this order: **validate → query → respond** — and throw rather than hand-format failures. The full worked solution (with the Zod schema and curl verification) is Workbook Lab 2.

## The Verification

- [ ] You can list, from memory, the middleware order in `app.ts` and say what breaks if `errorHandler` mounts first (unmatched-route throws would 500 instead of 404, and no router error would be caught).
- [ ] `curl http://localhost:4000/api/v1/airlines/does-not-exist` returns the 404 envelope with `code: "not_found"` and an `X-Request-Id` header.
- [ ] `curl -X POST http://localhost:4000/api/v1/flights -H 'Content-Type: application/json' -d '{}'` returns `validation_error` — the boundary fired before any handler logic.
- [ ] Workbook Lab 2's autocomplete endpoint passes its curl checks.

**Checkpoints:** Part 02 quiz. The misconception to retire this part: "PUT and PATCH are interchangeable" — in this API PUT replaces the editable fields, PATCH `/flights/:id/status` is a narrow state-transition action with its own rules (a cancelled flight cannot revive).

:::applied
In the sandbox console (Live Demo), trigger a validation failure: submit a booking with an empty passenger name. The red error box lists field-level issues — the browser twin of the `validation_error` envelope you just curl'd.
:::

:::deep
Why routers-as-factories (`createFlightsRouter(models)`) instead of module-level singletons? The router closes over its models instance, so the application and each test fork can wire *different* models into identical routing logic. This is the dependency-inversion principle applied at the HTTP edge — the reason the Part 05 test suite can build a private app per fork with zero monkey-patching.
:::

---

*Next: [Part 03 — The Data Layer with Sequelize](part-03-sequelize-data-layer.md)* — where the API grows a real database.
