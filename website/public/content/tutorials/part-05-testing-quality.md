# Part 05 — Testing & Quality Gates

**Status: Completed — Part 05 of 06 | Active: Vitest, Supertest, deterministic fixtures | Next: [Part 06 — Production Readiness](part-06-production.md)**

> Prerequisites: Parts 00–04 complete. Pairs with Book Chapter 7 and Workbook Lab 7.

---

## The Target

You will run the 45-test suite, then write a fresh test slice for the airlines router following the house pattern — and, in the TDD walkthrough, drive a new behavior from a failing test to green.

## The Concept

**What** — a test pyramid for APIs: a thin base of unit tests for pure logic, a broad middle of integration tests that hit the real Express app with Supertest, and a tip of end-to-end smoke tests (the portal has its own Playwright suite — see `website/e2e/`).
**Why** — integration tests through the app factory catch the bugs that matter (routing, validation, auth, transactions) while staying fast and deterministic; unit tests keep the pure pieces cheap to change.
**When** — every bug fix gets a test first; every feature lands with tests green in CI.
**How** — by understanding the two tricks that make this suite *deterministic*: the app factory and fork isolation.

### Trick 1 — the app factory

```ts
// tests/helpers.ts
export async function buildTestApp(): Promise<TestContext> {
  const sequelize = createSequelize({ storage: ':memory:' });
  await runMigrations(sequelize);
  const models = initModels(sequelize);
  await seedIfEmpty(models, { adminEmail: TEST_ADMIN.email, adminPassword: TEST_ADMIN.password });
  const app = createApp(models);
  return { app, models, sequelize };
}
```

Because `createApp` accepts *any* models instance, each test file builds a fully wired app on a private in-memory database — real migrations, real seed data, no ports opened, nothing on disk. Teardown is `sequelize.close()`: the definition of deterministic.

### Trick 2 — fork isolation

`vitest.config.ts` sets `pool: 'forks'`: every spec file runs in its own Node process with a fresh module registry. Six spec files → six independent databases, no shared state, no ordering flakiness.

## The Implementation

### Run the suite

```bash
cd app
npm test
#  Test Files  6 passed (6)
#  Tests      45 passed (45)
```

### Read one test of each kind

Behavior test (exact domain numbers, from `tests/bookings.spec.ts`):

```ts
it('enforces capacity: books until full, then 409 with remaining seats', async () => {
  const flight = await getSeededFlight(ctx.app, 'OJ102');   // 106-seat E190-E2
  let successes = 0;
  for (let i = 0; i < 18; i += 1) {
    const res = await supertest(ctx.app).post('/api/v1/bookings')
      .set(bearer(travelerToken))
      .send({ flightId: flight.id, passengerName: `Group Passenger ${i + 1}`, seats: 6 });
    if (res.status === 201) successes += 1; else break;
  }
  expect(successes).toBe(17);   // 102 seats booked
  // ...the 18th must 409 with { capacity: 106, seatsTaken: 102, requested: 6 }
});
```

Cross-verification test (from `tests/stats.spec.ts`) — the API's aggregation is checked against an *independent* ORM query, so a wrong JOIN or filter cannot ship silently:

```ts
const directRevenue = await ctx.models.Booking.sum('totalPriceCents', { where: { status: 'confirmed' } });
expect(stats.revenueCents).toBe(directRevenue);
```

### Write your own slice (Lab 7 preview)

The skeleton, using only patterns already in the suite:

```ts
describe('airlines CRUD', () => {
  beforeAll(async () => { ctx = await buildTestApp(); adminToken = await login(ctx.app, TEST_ADMIN); });
  afterAll(async () => { await closeTestApp(ctx); });

  it('paginates the airline list', ...);
  it('rejects anonymous creation with 401', ...);
  it('rejects customer creation with 403', ...);
  it('guards deletion while flights are attached with 409', ...);
});
```

Full worked solution in the workbook — including the exact seeded count assertions that make pagination tests precise.

### TDD walkthrough: a priority-boarding fee

1. **Red** — write `it('prices priority boarding at a flat 1500 cents per booking')` against `POST /api/v1/bookings` with a new `priorityBoarding: true` field; run it; watch it fail (validation rejects the unknown field — which is correct today).
2. **Green** — extend `bookingCreateSchema` with the boolean, add the fee into `totalPriceCents`, rerun.
3. **Refactor** — extract the pricing math into a helper; tests stay green throughout.
You never touched a route handler's response shape — the contract tests held the line while the domain changed. That is what tests are *for*.

## The Verification

- [ ] `npm test` — 45/45 green on your machine.
- [ ] You can articulate why the capacity test asserts exact numbers (off-by-one capacity bugs die loudly).
- [ ] Your Lab 7 suite passes, including the 409 delete-guard case.
- [ ] The TDD walkthrough's red step failed for the *right* reason (validation), and the green step made exactly one behavior change.

**Checkpoints:** Part 05 quiz. Misconceptions retired: "tests share one database to be realistic" (they share *behavior*, not state), and "assert on implementation details" (this suite asserts on HTTP status codes and envelopes — the client-visible contract).

:::applied
Break something on purpose: comment out the capacity check inside the booking transaction, run `npm test`, and watch exactly one test fail with a precise message. Revert. You have just experienced why exact-assertion tests are worth their maintenance cost.
:::

:::deep
On test-database strategy: the in-memory approach trades realism for determinism, and for this domain the trade is pure profit — sqlite3's dialect behavior differs from PostgreSQL mainly in locking (see Part 03's deep-dive), which is a *concurrency* property your CI suite should not chase. Keep one small PostgreSQL-backed integration stage in your deployment pipeline for dialect reality; keep the fork-isolated memory suite for the 95% of logic that is dialect-agnostic.
:::

---

*Next: [Part 06 — Production Readiness](part-06-production.md)* — config, logs, shutdown, deployment.
