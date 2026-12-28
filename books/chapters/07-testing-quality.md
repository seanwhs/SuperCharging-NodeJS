## Chapter 7 — Testing and Quality: Trust, but Verify

Up to this point you have read AeroDesk's code and taken its word for it.
This chapter is where you stop taking its word. Testing is the practice of
writing code whose only job is to break your other code — and doing it so
systematically that "it works on my machine" becomes "it works, and here
is the proof that keeps it working."

**What** — a layered test strategy for an HTTP API: a test pyramid, an app
factory running against in-memory databases, and a suite that tests
behavior and error contracts rather than implementation details.

**Why** — an API is a contract with clients and other teams; tests are the
executable specification that lets you change the implementation without
breaking the contract.

**When** — continuously: before every merge, in every CI run, and — with
test-driven development — before you write the next feature at all.

**How** — by dissecting the real Vitest + Supertest suite in `app/tests/`,
then walking a full red-green-refactor cycle for a new booking option.

### 7.1 The Test Pyramid for APIs

Not all tests are equally cheap or equally valuable. The classic test
pyramid — many small fast tests at the base, fewer slower ones above —
looks slightly different for an API, because the unit of behavior is the
HTTP request itself:

```text
        /\        end-to-end      few: whole system, real deploys,
       /  \       tests                smoke tests after release
      /----\
     /      \     integration    some: HTTP request in, JSON response
    /        \    tests               out (Vitest + Supertest)
   /----------\
  /            \  unit and      many: schemas, pure functions, model
 /              \ model tests        validations (milliseconds each)
```

**Figure ch7-1 — The test pyramid for an API. Most of your tests should
live at the base; the top is expensive and reserved for the whole system
(thicknesses illustrative).**

The reasoning is economic. A test at the base runs in milliseconds and
fails with a precise error; a test at the top needs a deployed system and
fails with "the booking page is broken." Integration tests — the middle
layer — are where API testing does most of its work: they exercise the
full pipeline (helmet, validation, middleware, routes, database) but run
in-process, with no network and no deployment, so they stay fast enough to
run on every save. AeroDesk's suite lives almost entirely on that middle
layer, with a few model-level unit tests at the base.

### 7.2 The Setup: Vitest and Supertest

Two libraries run the show. Vitest — the test runner — finds files ending
in `.spec.ts`, executes them in isolated worker processes, and provides
`describe`, `it`, and `expect`. Supertest — the HTTP test client — wraps
an Express app and lets you fire requests at it *without listening on a
port*: no sockets, no port collisions, no waiting. A whole request looks
like this:

```ts
const res = await supertest(ctx.app).get('/api/v1/flights?pageSize=5&page=1');
expect(res.status).toBe(200);
```

`supertest` returns a promise that resolves when the response is complete,
giving you `res.status`, `res.headers`, and the parsed `res.body` — so
assertions read like the API contract itself. The scripts in
`app/package.json` wire it up: `npm test` runs `vitest run` (one full pass,
ideal for CI) and `npm run test:watch` re-runs affected tests on every
save, which is the mode you want while coding.

### 7.3 The App Factory and In-Memory Databases

The keystone of the whole suite is a pattern from Chapter 2: `createApp`
builds a fully wired Express application around a models instance without
binding a port. The test helpers exploit that twice over — once to inject
a disposable database, and once to tear it down deterministically. From
`app/tests/helpers.ts`:

```ts
export const TEST_ADMIN = { email: 'admin@test.example', password: 'Test-Admin-2026' };
export const TEST_TRAVELER = { email: 'traveler@aerodesk.example', password: 'Traveler-Demo-2026' };

export interface TestContext {
  app: Express;
  models: AeroDeskModels;
  sequelize: Sequelize;
}

/**
 * Build a fully migrated, seeded app on a private in-memory sqlite database.
 * Deterministic teardown = just close the connection; nothing touches disk.
 */
export async function buildTestApp(): Promise<TestContext> {
  const sequelize = createSequelize({ storage: ':memory:' });
  await runMigrations(sequelize);
  const models = initModels(sequelize);
  await seedIfEmpty(models, {
    adminEmail: TEST_ADMIN.email,
    adminPassword: TEST_ADMIN.password,
  });
  const app = createApp(models);
  return { app, models, sequelize };
}

export async function closeTestApp(ctx: TestContext): Promise<void> {
  await ctx.sequelize.close();
}
```

Read `buildTestApp` top to bottom and you see the entire production boot
sequence (Chapter 8) compressed into four awaits: create a database, run
the real migrations, initialize the real models, seed the real sample
data, then wire the real app. Nothing is stubbed. When a flight search
test passes, it is passing against the same SQL, associations, and
middleware that production runs — that is what makes the middle of the
pyramid so trustworthy.

Two more helpers round out the file, and every spec uses them:

```ts
export async function login(
  app: Express,
  credentials: { email: string; password: string },
): Promise<string> {
  const res = await supertest(app).post('/api/v1/auth/login').send(credentials);
  if (res.status !== 200) {
    throw new Error(`login failed (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return res.body.token as string;
}

export function bearer(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}
```

Fork isolation is what keeps suites of these apps independent. Vitest runs
each test *file* in its own forked worker process by default, so the app
built in `flights.spec.ts` and the app built in `bookings.spec.ts` live in
different processes with different in-memory databases — they cannot leak
state into each other even if they wanted to. Within a process, the
in-memory SQLite database is private to its single connection (Chapter 3's
pool of exactly one), so there is no second handle that could see half
written data. And teardown is genuinely deterministic: `closeTestApp`
closes the connection, the database — which lives only in that process's
memory — evaporates, and no `.db` file is ever created or left behind to
clean up between runs.

> Key Concept — an in-memory database makes "before each run, reset the
> world" free. There is no world to reset: the database is born with the
> process and dies with it. Deterministic teardown is the property that
> makes test runs repeatable — the same code plus the same seed always
> produces the same results, on your laptop and in CI.

### 7.4 Integration Tests That Read Like Specifications

The filter tests in `app/tests/flights.spec.ts` are the model of the
pattern — each one names a behavior and pins it to the seeded world (18
sample flights, illustrative course data):

```ts
it('filters by route using aliased airport associations', async () => {
  const res = await supertest(ctx.app).get('/api/v1/flights?from=SIN&to=SYD');
  expect(res.status).toBe(200);
  expect(res.body.pagination.total).toBe(1);
  expect(res.body.data[0].flightNumber).toBe('SL601');
  expect(res.body.data[0].departureAirport.code).toBe('SIN');
  expect(res.body.data[0].arrivalAirport.code).toBe('SYD');
});

it('filters by airline code through the airline association', async () => {
  const res = await supertest(ctx.app).get('/api/v1/flights?airlineCode=OJ');
  expect(res.status).toBe(200);
  expect(res.body.pagination.total).toBe(3);
  for (const flight of res.body.data) {
    expect(flight.airline.code).toBe('OJ');
  }
});
```

Notice what is asserted: status code, pagination metadata, and response
payload contents. Nothing about *how* the answer was produced — no
assertion that a JOIN happened, that a particular Sequelize method was
called, or that the SQL contains particular text. The test would survive a
rewrite of the query layer as long as the behavior held; that resilience
is the mark of a healthy integration test.

> Key Concept — a test is a specification with teeth. Each `it(...)` line
> should be readable as a sentence in the API's contract: "filters by
> route using aliased airport associations", "enforces capacity: books
> until full, then 409". If a test name needs the word "should" plus a
> mention of internal functions, it is describing implementation, and a
> faithful refactor will break it.

The file-level `beforeAll`
builds one app and logs in two users (admin and traveler), giving every
test in the file its credentials without repeating setup:

```ts
beforeAll(async () => {
  ctx = await buildTestApp();
  adminToken = await login(ctx.app, TEST_ADMIN);
  travelerToken = await login(ctx.app, TEST_TRAVELER);
});

afterAll(async () => {
  await closeTestApp(ctx);
});
```

For contrast, a unit-level test at the pyramid's base skips HTTP entirely
and exercises a model validation directly, from `app/tests/models.spec.ts`:

```ts
it('model-level validation rejects arrivals before departures', async () => {
  const airline = (await ctx.models.Airline.findOne())!;
  const sin = (await ctx.models.Airport.findOne({ where: { code: 'SIN' } }))!;
  const bkk = (await ctx.models.Airport.findOne({ where: { code: 'BKK' } }))!;
  const plane = (await ctx.models.Airplane.findOne())!;

  await expect(
    Flight.create({
      flightNumber: 'SL900',
      airlineId: airline.id,
      departureAirportId: sin.id,
      arrivalAirportId: bkk.id,
      airplaneId: plane.id,
      departureTime: new Date('2026-06-01T10:00:00Z'),
      arrivalTime: new Date('2026-06-01T09:00:00Z'),
      priceCents: 12000,
    }),
  ).rejects.toThrow(/arrivalAfterDeparture|arrivalTime/i);
});
```

It calls `Flight.create` and asserts the rejection — milliseconds, no
HTTP, no router. Use this layer for schema rules and pure logic; use the
integration layer for anything that spans middleware, routes, and queries.

### 7.5 Testing Behavior: The Capacity Test

Some behaviors cannot be captured by one request, and this is where
integration testing shines. Overbooking is the booking API's most
dangerous failure mode — the famous airline story made real by a missing
check. The capacity test in `app/tests/bookings.spec.ts` simulates the
whole drama, eighteen bookings in a row:

```ts
it('enforces capacity: books until full, then 409 with remaining seats', async () => {
  // OJ102 flies a 106-seat E190-E2. Six seats per booking => 17 succeed
  // (102 seats), the 18th would reach 108 and must be rejected.
  const flight = await getSeededFlight(ctx.app, 'OJ102');
  let successes = 0;
  let lastError: { code: string; message: string; details?: { capacity?: number; seatsTaken?: number; requested?: number } } | undefined;

  for (let i = 0; i < 18; i += 1) {
    const res = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(travelerToken))
      .send({ flightId: flight.id, passengerName: `Group Passenger ${i + 1}`, seats: 6 });
    if (res.status === 201) {
      successes += 1;
    } else {
      lastError = res.body.error;
      break;
    }
  }

  expect(successes).toBe(17);
  expect(lastError?.code).toBe('conflict');
  expect(lastError?.message).toContain('remaining');
  expect(lastError?.details).toMatchObject({ capacity: 106, seatsTaken: 102, requested: 6 });
});
```

The test's strength is that it verifies the outcome, not the mechanism: it
never mentions transactions (Chapter 4), SELECT sums, or where the check
lives in the handler. If a future refactor moved the capacity check from
application code into a database trigger, this test would still pass —
which is exactly right, because the contract "never sell seat 103" did not
change. The same file tests that cancellation frees seats for resale, that
double-cancellation conflicts, and that one traveler cannot cancel
another's booking — each a business rule, each expressed as requests and
responses.

### 7.6 Testing Error Contracts

Chapter 5 established one JSON envelope for every failure. A contract only
counts if it is tested, and AeroDesk's suite does so for each status
class. Validation shape, from `app/tests/health.spec.ts`:

```ts
it('Zod validation failures list every offending field', async () => {
  const res = await supertest(ctx.app)
    .post('/api/v1/auth/register')
    .send({ email: 'not-an-email', password: 'short', firstName: '', lastName: 'X' });
  expect(res.status).toBe(400);
  expect(res.body.error.code).toBe('validation_error');
  const paths = res.body.error.details.map((issue: { path: string }) => issue.path);
  expect(paths).toContain('email');
  expect(paths).toContain('password');
});
```

Authentication and authorization, from `app/tests/auth.spec.ts` and the
flights spec:

```ts
it('GET /me without a token is 401 with the standard envelope', async () => {
  const res = await supertest(ctx.app).get('/api/v1/auth/me');
  expect(res.status).toBe(401);
  expect(res.body.error.code).toBe('unauthorized');
});
```

```ts
it('forbids travelers and anonymous users from creating flights', async () => {
  const anonymous = await supertest(ctx.app).post('/api/v1/flights').send({});
  const traveler = await supertest(ctx.app)
    .post('/api/v1/flights')
    .set(bearer(travelerToken))
    .send({});
  expect(anonymous.status).toBe(401);
  expect(traveler.status).toBe(403);
  expect(traveler.body.error.code).toBe('forbidden');
});
```

The 401/403 pairing in that last test is the RBAC matrix of Chapter 6
turned into executable proof. Conflicts and duplicates get the same
treatment — duplicate emails and flight numbers assert 409 with
`error.code` `"conflict"` — and even malformed JSON is pinned to a 400
`bad_request` rather than a 500. When every error class has a test, a
refactor that accidentally changes a status code or drops `details` fails
CI instead of surfacing as an angry client ticket.

### 7.7 Verifying Aggregations Against Direct Queries

Aggregation endpoints are easy to test wrongly: you assert the JSON the
route happens to produce today, and the test becomes a mirror of the
implementation. `app/tests/stats.spec.ts` takes a stronger approach — it
computes the expected numbers through an *independent path* and demands
the two agree:

```ts
it('overview counts match direct model queries and seeded values', async () => {
  const res = await supertest(ctx.app).get('/api/v1/stats/overview');
  expect(res.status).toBe(200);
  const stats = res.body.data;

  expect(stats.airlines).toBe(3);
  expect(stats.airports).toBe(9);
  expect(stats.airplanes).toBe(6);
  expect(stats.flights).toBe(18);
  expect(stats.users).toBe(2);
  expect(stats.bookings).toEqual({ confirmed: 3, cancelled: 1 });

  const directConfirmed = await ctx.models.Booking.count({ where: { status: 'confirmed' } });
  const directRevenue =
    (await ctx.models.Booking.sum('totalPriceCents', { where: { status: 'confirmed' } })) ?? 0;
  expect(stats.bookings.confirmed).toBe(directConfirmed);
  expect(stats.revenueCents).toBe(directRevenue);
  // 8900×2 + round(15600×2.5) + round(24500×2.5)
  expect(stats.revenueCents).toBe(17800 + 39000 + 61250);
  expect(stats.seatsSold).toBe(4);
});
```

Three verification styles stack in one test. First, absolute anchors: the
seed is known, so the counts are known — 3 airlines, 9 airports, 18
flights (illustrative sample data). Second, an independent recomputation:
the test asks the models directly (`count`, `sum`) and requires the API's
aggregates to match. Third, arithmetic by hand: the revenue formula is
written out as literals, so a pricing bug on either side of the sum breaks
the equality. If someone breaks the raw SQL or the ORM counts, one of the
three tripwires fires — and the test message tells you which world
disagreed.

### 7.8 Deterministic Data: Seeded Fixtures and Factories

Every strategy above leans on one foundation: the same data exists before
every test run. AeroDesk gets that from a seeded fixture — the
`seedIfEmpty` seeder (Chapter 4) writes a fixed, idempotent world of
airlines, airports, airplanes, flights, users, and four sample bookings,
and `buildTestApp` runs it on every fresh in-memory database. Because the
seed is fixed, tests can assert exact numbers: `totalPages: 4`,
`capacity: 106`, `revenueCents: 118050`.

Fixtures shine for breadth and stability; factories shine for focus. A
factory is a helper that creates just the record a specific test needs,
with sensible defaults it can override — and AeroDesk uses a light one in
`bookings.spec.ts`'s `beforeAll`, registering a second traveler at runtime:

```ts
const register = await supertest(ctx.app).post('/api/v1/auth/register').send({
  email: 'second.traveler@example.com',
  password: 'C0rrect-Horse-9',
  firstName: 'Second',
  lastName: 'Traveler',
});
secondTravelerToken = register.body.token;
```

The rule of thumb: seed the shared world everything reads (reference data,
flights, the admin user), and create, in the test, the specific state the
test is about (a second user, a booking to cancel). Fixtures give you a
known landscape; factories give each test exactly one meaningful
difference from that landscape — which makes failures easy to interpret.

### 7.9 A TDD Walkthrough: The Priority Boarding Fee

Test-driven development (TDD) inverts the usual order: write a failing
test, write the minimum code that passes it, then clean up — red, green,
refactor. Let us walk the cycle for a plausible product request: sell
priority boarding at S$35 per seat.

**Red.** Before touching any implementation, write the test that describes
the new behavior, in the bookings spec's existing style:

```ts
it('adds the priority boarding fee to the total', async () => {
  const flight = await getSeededFlight(ctx.app, 'SL101');
  const res = await supertest(ctx.app)
    .post('/api/v1/bookings')
    .set(bearer(travelerToken))
    .send({
      flightId: flight.id,
      passengerName: 'Priority Patty',
      seats: 2,
      seatClass: 'economy',
      priorityBoarding: true,
    });
  expect(res.status).toBe(201);
  expect(res.body.data.totalPriceCents).toBe(flight.priceCents * 2 + 7000);
});
```

Run the suite. It fails — and the failure teaches you something: the
status is 201, not 400, because Zod silently strips the unknown
`priorityBoarding` key, so the booking succeeds at the old price and the
total assertion fires. That is a proper red: precise, and already
informative.

**Green.** Write the smallest change that passes. First, teach the schema
the new option in `app/src/schemas/booking.ts`:

```ts
export const bookingCreateSchema = z.object({
  flightId: z.string().uuid('flightId must be a UUID'),
  passengerName: z.string().trim().min(2).max(120),
  seats: z.number().int().min(1).max(6).default(1),
  seatClass: z.enum(['economy', 'business']).default('economy'),
  priorityBoarding: z.boolean().default(false),
});
```

Then apply the fee where the total is computed in the bookings router, so
the pricing line and the stored booking read:

```ts
const PRIORITY_BOARDING_FEE_CENTS = 3500;

const unitPriceCents = Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[body.seatClass]);
const priorityFeeCents = body.priorityBoarding ? PRIORITY_BOARDING_FEE_CENTS * body.seats : 0;
const bookingRef = await generateBookingRef(models, t);

return models.Booking.create(
  {
    bookingRef,
    userId: user.id,
    flightId: flight.id,
    passengerName: body.passengerName,
    seats: body.seats,
    seatClass: body.seatClass,
    totalPriceCents: unitPriceCents * body.seats + priorityFeeCents,
  },
  { transaction: t },
);
```

Run the suite: green. And because this is a suite with real coverage, the
existing tests double as a safety net — the economy pricing test still
expects `priceCents * 2` with no new field, and it still passes, proving
the default `false` changed nothing for existing clients.

**Refactor.** The pricing logic now lives inline in a big handler; extract
it into a pure function that the schema-level tests can cover at the
pyramid's base:

```ts
interface PriceInput {
  unitPriceCents: number;
  seats: number;
  seatClass: 'economy' | 'business';
  priorityBoarding: boolean;
}

export function priceBooking(input: PriceInput): number {
  const seatPrice = Math.round(input.unitPriceCents * SEAT_CLASS_MULTIPLIER[input.seatClass]);
  const priorityFee = input.priorityBoarding ? 3500 * input.seats : 0;
  return seatPrice * input.seats + priorityFee;
}
```

The handler calls `priceBooking`, the route test still passes unchanged
(behavior preserved, implementation improved — the pyramid's layers doing
their jobs), and a new fast unit test can pin business-class plus priority
boarding in milliseconds. That is the whole cycle: red proves the gap,
green closes it minimally, refactor makes it livable, and the suite guards
each step.

> Pitfall Trap — shared state between tests. Tests that depend on writes
> made by earlier tests turn a suite into a house of cards: run them in a
> different order and they fail, and the failure names the wrong culprit.
> Symptom: "the suite passes with `--sequence.shuffle=false` but fails in
> CI" or "it fails when I run this file alone." AeroDesk deliberately
> groups its lifecycle tests (book until full, then cancel) into
> sequential scenarios inside one file, where the ordering is part of the
> story; everything else builds its own state in `beforeAll` or in the
> test itself. Fix: share the *app and seed* per file (they are cheap),
> but let each test create the specific records it needs — and
> occasionally run with Vitest's shuffled sequence to check the suite for
> hidden ordering dependencies.

> Pitfall Trap — asserting on implementation instead of behavior. A test
> that checks `Booking.create` was called with certain arguments, or that
> the SQL contains a JOIN, passes while the feature is broken and fails
> while it works — the worst of both worlds. Symptom: refactors trigger
> waves of test edits even though the API responses did not change. Fix:
> assert on the observable contract — status codes, response bodies,
> pagination metadata, error envelopes — the way the capacity test does;
> reach for spies and mocks only for things with no HTTP surface, and
> even then only when the alternative is worse.

### In This Chapter You Learned

- The API test pyramid puts many fast unit/model tests at the base, fewer
  in-process integration tests in the middle, and a handful of end-to-end
  smoke tests on top.
- Vitest executes the suite (one process per spec file); Supertest fires
  requests at the Express app with no port bound, so tests read like API
  calls.
- The app factory plus `buildTestApp` runs the real migrations, seed, and
  middleware against a private in-memory SQLite database; teardown is
  closing one connection, and nothing touches disk.
- Integration tests assert observable behavior — status, pagination,
  payloads — and survive internal refactors; the capacity test proves a
  business rule across eighteen sequential requests.
- Error contracts are tested per status class: 400 with field paths, 401
  versus 403 for authentication versus authorization, 409 for conflicts.
- Aggregation endpoints are verified against independent recomputation
  through direct model queries plus hand-written arithmetic.
- Seeded fixtures provide a fixed world; factories create the one record a
  test focuses on; TDD's red-green-refactor turns new requirements into
  tests first, as the priority boarding fee walkthrough showed.

### Check Yourself

**1. Why does `buildTestApp` run the real migrations instead of calling
`sequelize.sync()`?**

Answer: Because the tests must exercise the same schema production uses.
`sync()` generates tables from the models, which can silently differ from
the migration history (missing indexes, different defaults); running
`runMigrations` means a migration bug or drift fails the suite rather
than shipping to production.

**2. What makes teardown between test files deterministic here?**

Answer: Each spec file runs in its own forked Vitest process with its own
in-memory SQLite database (pinned to a single connection). Closing the
connection destroys the database entirely — there is no on-disk state to
clean, no rows to delete, and no possibility of one file's data reaching
another's.

**3. The capacity test asserts `successes` is 17 and the eighteenth
attempt gets a 409 with specific details. Why is that behavior, not
implementation?**

Answer: It describes the observable contract — how many bookings succeed
and what the client sees when capacity runs out — without referencing
transactions, sums, or code structure. The test would keep passing if the
check moved into a trigger or a different query, because the promise to
clients did not change.

**4. In the TDD walkthrough, why does the red test fail with a 201 and a
wrong total instead of a 400?**

Answer: Zod's object schemas strip unknown keys by default, so the
unrecognized `priorityBoarding` field is silently dropped and the booking
proceeds at the old price. The red phase's failure mode is a useful
reminder that "the API ignored my new field" is exactly what an
unvalidated extension looks like from the client side.

**5. When is it acceptable for tests within one file to depend on earlier
tests' writes?**

Answer: Only when the file is explicitly a sequential scenario — the
ordering is part of the story being told (book to capacity, then cancel a
seat and rebook it) — and the file documents that intent. Anything else
should build its own state in `beforeAll` or within the test, so
individual tests can run, shuffle, or fail independently.
