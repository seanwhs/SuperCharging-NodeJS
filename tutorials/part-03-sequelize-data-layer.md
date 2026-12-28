# Part 03 — The Data Layer with Sequelize

**Status: Completed — Part 03 of 06 | Active: models, associations, migrations, transactions | Next: [Part 04 — Validation, Errors & Security](part-04-validation-security.md)**

> Prerequisites: Part 02 complete. This is the longest part — give it 80 minutes. It pairs with Book Chapters 3–4 and Workbook Labs 3–4.

---

## The Target

You will define a typed Sequelize model, wire a two-alias association correctly, create the schema with migrations (never `sync()`), seed it idempotently, and make a booking inside a transaction that enforces seat capacity.

## The Concept

**What** — an ORM maps tables to classes and rows to typed instances; Sequelize is the ORM layer between your routers and the database.
**Why** — typed models give you autocompletion and compile-time checks; associations express relationships once; migrations make schema changes reviewable and repeatable.
**When** — every feature that touches data, which is to say: every feature.
**How** — bottom-up: connection → models → associations → migrations → seed → transactional write.

### The connection factory

```ts
// app/src/db/sequelize.ts — the whole app's database config
const databaseUrl = usableDatabaseUrl(env.DATABASE_URL);   // guard ambient env
const storage = overrides.storage ?? (databaseUrl ? undefined : env.DB_STORAGE);
```

Precedence: **test overrides > `DATABASE_URL` > sqlite file > sqlite memory**. Swapping SQLite for PostgreSQL later is a URL change plus the `pg` driver — no model edits. The in-memory branch caps the pool at `max: 1` because each connection to `":memory:"` would otherwise be a *different empty database* — a pitfall worth its own reread.

### Models — typed with `InferAttributes`

```ts
export class Flight extends Model<InferAttributes<Flight>, InferCreationAttributes<Flight>> {
  declare id: CreationOptional<string>;
  declare flightNumber: string;
  declare priceCents: number;              // money = integer cents, always
  declare departureTime: Date;
  // ...
  declare airplane?: NonAttribute<Airplane>;
}
```

`CreationOptional` marks server-generated fields; `NonAttribute` marks association-loaded properties. Two-layer validation applies: model validators protect every write path; Zod schemas (Part 04) protect the HTTP boundary.

### Associations — the double-airport alias

A Flight references Airport twice. Each `belongsTo` needs its own alias or includes cannot tell the joins apart:

```ts
Flight.belongsTo(Airport, { foreignKey: 'departureAirportId', as: 'departureAirport' });
Flight.belongsTo(Airport, { foreignKey: 'arrivalAirportId',   as: 'arrivalAirport' });
```

Filtering through an association uses `required: true` (INNER JOIN):

```ts
include.push({ model: models.Airport, as: 'departureAirport', where: { code: q.from }, required: true });
```

## The Implementation

### Migrations — schema as code

`db/migrate.ts` applies an ordered list of migrations and records them in `aerodesk_migrations`. Look at `migrations/002-create-flights.ts` — `up` creates the table and indexes, `down` drops it. Run the flow yourself:

```bash
npm run db:reset      # drop everything, migrate from zero, seed
sqlite3 data/aerodesk.db ".tables"    # if you have the sqlite3 CLI
```

Why not `sequelize.sync()`? `sync()` diffs models against the live database with no history, no review, and no rollback. Migrations are ordered, tracked, and safe to run in CI. Rule of thumb you will keep for your whole career: **`sync()` for throwaway prototypes, migrations for anything with a database that survives a restart.**

### Seed — idempotent sample data

`db/seed.ts` early-returns when `Airline.count() > 0`, then creates 3 airlines, 9 airports, 6 airplane types, 18 flights, two users, and four sample bookings (all illustrative sample data). Idempotency matters: the seeder runs on boot (`SEED_ON_BOOT=true`) and must never double-insert.

### The transactional booking

The heart of the domain — `routes/bookings.ts`:

```ts
const booking = await models.sequelize.transaction(async (t) => {
  const flight = await models.Flight.findByPk(body.flightId, {
    include: [{ model: models.Airplane, as: 'airplane' }],
    transaction: t,
  });
  if (!flight) throw ApiError.notFound('Flight not found');
  if (flight.status === 'cancelled') throw ApiError.conflict('This flight has been cancelled');

  const seatsTaken = (await models.Booking.sum('seats', {
    where: { flightId: flight.id, status: 'confirmed' },
    transaction: t,
  })) ?? 0;
  if (seatsTaken + body.seats > (flight.airplane?.capacity ?? 0)) {
    throw ApiError.conflict('Not enough seats remaining', { capacity, seatsTaken, requested: body.seats });
  }

  const unitPriceCents = Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[body.seatClass]);
  return models.Booking.create({ ...body-derived fields, totalPriceCents: unitPriceCents * body.seats },
    { transaction: t });
});
```

Throwing inside the callback rolls everything back. The check-then-insert must be atomic or two simultaneous bookings can both pass a "one seat left" check — the race you will reproduce in Workbook Lab 4.

## The Verification

- [ ] `npm run db:reset` runs four migrations and seeds; running it twice does not duplicate data.
- [ ] `GET /api/v1/flights?from=SIN&to=SYD` returns exactly SL601 with `departureAirport.code === "SIN"` — both aliases resolved.
- [ ] Book six seats at a time on flight OJ102 (106-seat E190-E2, illustrative): the 17th booking succeeds, the 18th returns 409 with `details.capacity = 106`.
- [ ] Cancel a booking, re-book the freed seats — capacity math includes only `status = 'confirmed'`.
- [ ] Workbook Labs 3 and 4 completed.

**Checkpoints:** Part 03 quiz. Misconceptions retired this part: "sync() and migrations are interchangeable", and "ORM means no SQL skills needed" — the stats routes deliberately use raw SQL with bind parameters precisely because aggregations deserve real SQL.

:::applied
The sandbox console implements this exact pipeline client-side: pick SL199 (106 seats), submit 6 seats repeatedly, and watch the capacity line in the pipeline log — `capacity → 96/106 seats taken` — before the insert commits.
:::

:::deep
On SQLite vs PostgreSQL locking: SQLite serializes writers at the file level, which hides race conditions your tests can't reproduce. The transaction pattern here is correct on both, but on PostgreSQL a high-contention capacity check would pair the seat sum with `SELECT ... FOR UPDATE` (or an advisory lock) to pin the rows between read and write. The comment in `routes/bookings.ts` marks the spot — follow it when you migrate in Part 06.
:::

---

*Next: [Part 04 — Validation, Errors & Security](part-04-validation-security.md)* — locking the doors without locking out your users.
