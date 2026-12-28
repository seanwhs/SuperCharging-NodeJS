## Chapter 4 — Migrations, Seeders, and Transactions: The Data Layer Grows Up

**What** — migrations are versioned scripts that change the database schema in ordered, reviewable steps; seeders load reproducible sample data; transactions make multi-step writes all-or-nothing.

**Why** — a booking API that cannot safely evolve its schema, refill its demo data, or sell the last seat correctly is one deployment away from losing data or overselling a flight.

**When** — every time the schema changes (migrations), every time a fresh environment needs demo data (seeders), and around every check-then-write sequence like booking a seat (transactions).

**How** — by reading AeroDesk's real migration runner and a table migration, an idempotent seeder, and the transaction that guards the booking capacity check from a race condition.

### 4.1 Why Migrations Beat sync()

Sequelize offers a tempting shortcut: `sequelize.sync()`, which inspects your models and creates or alters tables to match them. For a weekend prototype it feels magical — define a model, refresh, and the table exists. For anything with valuable data it is a trap with three teeth.

First, `sync()` is destructive by default: it only adds missing tables, and the "fix everything" variant (`sync({ alter: true })`) applies schema changes without review — including dropping or rewriting columns in ways that silently destroy data. Second, it destroys *history*: there is no record of what changed, when, or why, so a teammate's database, the staging server, and production drift into three different shapes of the same schema — the classic schema drift problem. Third, it cannot be reviewed or rehearsed: schema changes reach production as side effects of model edits, invisible in a pull request.

A migration is the disciplined alternative: a small script with an `up` (apply the change) and a `down` (undo it), numbered in an explicit order, checked into version control like any other code. The schema stops being "whatever the models happen to imply" and becomes an audited timeline: `001` created the reference tables, `002` the flights, and so on. New teammates run the timeline to build an identical database; production applies only the new steps; and every change was reviewable in a pull request before it touched data. Models describe what the schema *is*; migrations record how it *got there*. Both stay in the codebase, and they answer different questions.

### 4.2 The Migration Runner

Some teams reach for a migration CLI with file-glob discovery. AeroDesk implements the mechanics by hand in about fifty lines — `src/db/migrate.ts`, complete — because the runner is the best teacher for what tools like Umzug automate later:

```ts
import type { Sequelize } from 'sequelize';
import { logger } from '../lib/logger.js';
import type { Migration } from './migrations/index.js';
import { migration as m001 } from './migrations/001-create-reference-tables.js';
import { migration as m002 } from './migrations/002-create-flights.js';
import { migration as m003 } from './migrations/003-create-users.js';
import { migration as m004 } from './migrations/004-create-bookings.js';

/**
 * Migration registry. Migrations are plain TypeScript modules exporting
 * { name, up, down }, applied in list order and tracked in the
 * aerodesk_migrations table. Production teams often graduate to Umzug with
 * file-glob discovery; the mechanics you learn here are identical.
 */
const MIGRATIONS: Migration[] = [m001, m002, m003, m004];

export async function runMigrations(sequelize: Sequelize): Promise<void> {
  const qi = sequelize.getQueryInterface();
  const tables = (await qi.showAllTables()) as string[];

  if (!tables.includes('aerodesk_migrations')) {
    await qi.createTable('aerodesk_migrations', {
      name: { type: 'STRING(80)', primaryKey: true },
      appliedAt: { type: 'DATE', allowNull: false },
    });
  }

  const applied = new Set(
    ((await sequelize.query('SELECT name FROM aerodesk_migrations'))[0] as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );

  for (const migration of MIGRATIONS) {
    if (applied.has(migration.name)) continue;
    const startedAt = Date.now();
    await migration.up(qi);
    await sequelize.query('INSERT INTO aerodesk_migrations (name, appliedAt) VALUES ($name, $appliedAt)', {
      bind: { name: migration.name, appliedAt: new Date() },
    });
    logger.info({ migration: migration.name, durationMs: Date.now() - startedAt }, 'migration applied');
  }
}

/** Undo the most recent N applied migrations (used for teardown demos). */
export async function rollbackMigrations(sequelize: Sequelize, steps = 1): Promise<void> {
  const appliedRows = ((await sequelize.query('SELECT name FROM aerodesk_migrations ORDER BY rowid DESC'))[0]) as Array<{ name: string }>;
  const qi = sequelize.getQueryInterface();
  const byName = new Map(MIGRATIONS.map((m) => [m.name, m]));

  for (const row of appliedRows.slice(0, steps)) {
    const migration = byName.get(row.name);
    if (!migration) continue;
    await migration.down(qi);
    await sequelize.query('DELETE FROM aerodesk_migrations WHERE name = $name', { bind: { name: row.name } });
    logger.info({ migration: row.name }, 'migration rolled back');
  }
}
```

Read the runner as three moves. **The ledger**: a dedicated `aerodesk_migrations` table stores the name of every applied migration with its timestamp — the schema's own memory. **The applied set**: on each boot, the runner loads the ledger into a `Set` and skips anything already applied, which is what makes running migrations *idempotent* — safe to execute again and again with no further effect. This is why `server.ts` can call `runMigrations` on every startup (gated by the `AUTO_MIGRATE` flag from Chapter 1's environment configuration) with zero fear: a fresh database gets all four migrations; an established one gets silence. **The registry order**: migrations apply in array order, one at a time, each logging its name and duration — so the boot log doubles as a migration audit trail. A `rollbackMigrations` helper walks the ledger backwards, calling each migration's `down` and deleting its ledger row.

Each migration is a plain module conforming to a two-method interface (`src/db/migrations/index.ts`):

```ts
import type { QueryInterface } from 'sequelize';

export interface Migration {
  name: string;
  up: (qi: QueryInterface) => Promise<void>;
  down: (qi: QueryInterface) => Promise<void>;
}
```

and a real migration is just that interface filled in — here is `src/db/migrations/002-create-flights.ts`, complete:

```ts
import type { Migration } from './index.js';
import { DataTypes } from 'sequelize';
import type { QueryInterface } from 'sequelize';

export const migration: Migration = {
  name: '002-create-flights',
  async up(qi: QueryInterface): Promise<void> {
    await qi.createTable('flights', {
      id: { type: DataTypes.UUID, primaryKey: true },
      flightNumber: { type: DataTypes.STRING(10), allowNull: false, unique: true },
      airlineId: { type: DataTypes.UUID, allowNull: false },
      departureAirportId: { type: DataTypes.UUID, allowNull: false },
      arrivalAirportId: { type: DataTypes.UUID, allowNull: false },
      airplaneId: { type: DataTypes.UUID, allowNull: false },
      departureTime: { type: DataTypes.DATE, allowNull: false },
      arrivalTime: { type: DataTypes.DATE, allowNull: false },
      priceCents: { type: DataTypes.INTEGER, allowNull: false },
      status: { type: DataTypes.ENUM('scheduled', 'boarding', 'departed', 'landed', 'cancelled'), allowNull: false },
      createdAt: { type: DataTypes.DATE, allowNull: false },
      updatedAt: { type: DataTypes.DATE, allowNull: false },
    });
    await qi.addIndex('flights', ['departureTime']);
    await qi.addIndex('flights', ['airlineId']);
  },

  async down(qi: QueryInterface): Promise<void> {
    await qi.dropTable('flights');
  },
};
```

Notice the discipline inside `up`: the `QueryInterface` (`qi`) speaks raw, dialect-neutral DDL — `createTable`, `addIndex` — deliberately independent of the model classes. The column definitions mirror `flight.ts` (same types, same uniqueness, same indexes), but nothing imports the model, because a migration must remain runnable *even after the model evolves*. Six months from now, when `Flight` gains a field, migration 002 still says exactly what it said on the day it was written; models are living descriptions, migrations are immutable history. The two `addIndex` calls give the search-heavy columns `departureTime` and `airlineId` their indexes, matching the model's `indexes` block from Chapter 3.

> Key Concept — Idempotency by ledger. A migration system's correctness rests on one invariant: each migration runs at most once per database, enforced not by timestamps or luck but by recording the fact of application in the database itself. The same principle — check the ledger, skip what is done, record what you do — reappears in the seeder below and in countless production scripts.

### 4.3 Idempotent Seeding

A seeder loads data a fresh environment needs to be useful: reference rows, demo users, sample flights to search. AeroDesk's seeder in `src/db/seed.ts` has one governing rule, stated in its own doc comment — everything it inserts is illustrative sample data invented for this course; the airlines, airports, and airplanes are fictional, not real operators. The seeder's other defining property is *idempotency*: it guards itself with a count and refuses to run twice.

```ts
export async function seedIfEmpty(
  models: AeroDeskModels,
  options: SeedOptions = {},
): Promise<{ seeded: boolean }> {
  const existingAirlines = await models.Airline.count();
  if (existingAirlines > 0) {
    logger.info('seed skipped: data already present');
    return { seeded: false };
  }
```

That four-line guard is the whole trick: if any airline exists, the database has been seeded (or is real), and the seeder exits without touching anything. `server.ts` calls `seedIfEmpty` on boot when `SEED_ON_BOOT=true`, and `npm run seed` runs it by hand — either way, running it five times leaves exactly one copy of the data.

The payload it plants: **3 airlines**, **9 airports**, **6 airplanes**, **18 flights**, 2 users, and 4 sample bookings — all illustrative sample data. The airlines are created first because flights reference them:

```ts
// -- Airlines -------------------------------------------------------------
const skyLine = await models.Airline.create({ name: 'SkyLine Airways', code: 'SL', country: 'Singapore' });
const meridian = await models.Airline.create({ name: 'Meridian Air', code: 'MA', country: 'Hong Kong' });
const orbitJet = await models.Airline.create({ name: 'OrbitJet', code: 'OJ', country: 'Australia' });
```

Airports follow as a declarative table of rows — all nine regional hubs from Changi to Auckland, with IANA timezones — planted through a loop that keeps a `Map` keyed by code:

```ts
const airportRows: Array<{ code: string; name: string; city: string; country: string; timezone: string }> = [
  { code: 'SIN', name: 'Changi Airport', city: 'Singapore', country: 'Singapore', timezone: 'Asia/Singapore' },
  { code: 'KUL', name: 'Kuala Lumpur International Airport', city: 'Kuala Lumpur', country: 'Malaysia', timezone: 'Asia/Kuala_Lumpur' },
  { code: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand', timezone: 'Asia/Bangkok' },
  { code: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong', timezone: 'Asia/Hong_Kong' },
  { code: 'TPE', name: 'Taiwan Taoyuan International Airport', city: 'Taipei', country: 'Taiwan', timezone: 'Asia/Taipei' },
  { code: 'NRT', name: 'Narita International Airport', city: 'Tokyo', country: 'Japan', timezone: 'Asia/Tokyo' },
  { code: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia', timezone: 'Australia/Sydney' },
  { code: 'PER', name: 'Perth Airport', city: 'Perth', country: 'Australia', timezone: 'Australia/Perth' },
  { code: 'AKL', name: 'Auckland Airport', city: 'Auckland', country: 'New Zealand', timezone: 'Pacific/Auckland' },
];
const airports = new Map<string, Awaited<ReturnType<typeof models.Airport.create>>>();
for (const row of airportRows) {
  airports.set(row.code, await models.Airport.create(row));
}
const apt = (code: string) => airports.get(code)!;
```

The 18 flights are generated from an array of specs — flight number, airline, route, airplane, day offset, UTC hour, duration, and price in cents — spread across the coming nine days so the search endpoint always has future departures. The creation loop turns each spec into real rows, resolving every foreign key through the maps of already-created parents:

```ts
const flights = new Map<string, Awaited<ReturnType<typeof models.Flight.create>>>();
for (const spec of flightSpecs) {
  const departureTime = new Date(now.getTime() + spec.dayOffset * DAY_MS);
  departureTime.setUTCHours(spec.hourUtc, 0, 0, 0);
  const arrivalTime = new Date(departureTime.getTime() + spec.durationMinutes * 60 * 1000);
  flights.set(
    spec.flightNumber,
    await models.Flight.create({
      flightNumber: spec.flightNumber,
      airlineId: spec.airline.id,
      departureAirportId: apt(spec.from).id,
      arrivalAirportId: apt(spec.to).id,
      airplaneId: plane(spec.airplaneModel).id,
      departureTime,
      arrivalTime,
      priceCents: spec.priceCents,
    }),
  );
}
```

Two design choices in that loop matter beyond seeders. Departure times are computed *relative to boot time* (`dayOffset` days from now, pinned to a clean UTC hour), so the demo data never goes stale — a flight seeded today is bookable today. And every foreign key comes from a parent object created moments earlier in the same run (`spec.airline.id`, `apt(spec.from).id`), never a hardcoded UUID — which means the seeder cannot reference a parent that failed to insert. Finally the seeder plants users — an admin (credentials from environment variables, honoring the config discipline of Chapter 1) and a demo traveler with a bcrypt-hashed password — plus four illustrative sample bookings whose prices reuse the exact pricing formula the API uses, via `SEAT_CLASS_MULTIPLIER`:

```ts
// -- Sample bookings (illustrative) ---------------------------------------
const sampleBookings: Array<{ flightNumber: string; passengerName: string; seats: number; seatClass: 'economy' | 'business'; status: 'confirmed' | 'cancelled' }> = [
  { flightNumber: 'SL101', passengerName: 'Maya Tan', seats: 2, seatClass: 'economy', status: 'confirmed' },
  { flightNumber: 'SL201', passengerName: 'Maya Tan', seats: 1, seatClass: 'business', status: 'confirmed' },
  { flightNumber: 'SL601', passengerName: 'Maya Tan', seats: 1, seatClass: 'economy', status: 'cancelled' },
  { flightNumber: 'SL301', passengerName: 'Wei Ling Chan', seats: 1, seatClass: 'business', status: 'confirmed' },
];

for (const spec of sampleBookings) {
  const flight = flights.get(spec.flightNumber)!;
  const unitPrice = Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[spec.seatClass]);
  await models.Booking.create({
    bookingRef: `AD-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`,
    userId: spec.passengerName === 'Wei Ling Chan' ? admin.id : traveler.id,
    flightId: flight.id,
    passengerName: spec.passengerName,
    seats: spec.seats,
    seatClass: spec.seatClass,
    status: spec.status,
    totalPriceCents: unitPrice * spec.seats,
  });
}
```

Sample bookings spanning confirmed *and* cancelled statuses are deliberate: Chapter 7's tests and the admin booking list both need both shapes to exist.

### 4.4 Transactions: The Booking Capacity Check

Now the chapter's centerpiece. Booking a seat looks like four simple steps: load the flight, sum the confirmed seats, compare against the airplane's capacity, insert the booking. Executed one at a time, it is flawless. Executed *concurrently*, the naive version oversells — and the fix is the database primitive designed for exactly this: the transaction.

A transaction is a unit of work that the database treats as indivisible: every statement inside either all takes effect (commit) or all unwinds (rollback), and it runs against a consistent snapshot of the data with other transactions' interleaving kept out. Here is AeroDesk's booking route from `src/routes/bookings.ts`, complete — read how every step passes `transaction: t`:

```ts
/**
 * Book seats on a flight. The capacity check and the insert run inside one
 * transaction so two simultaneous bookings cannot both slip through when
 * only one seat remains (the sqlite pool serializes writers; on PostgreSQL
 * the same pattern pairs with SELECT ... FOR UPDATE).
 */
router.post('/', requireAuth, validate({ body: bookingCreateSchema }), async (req, res) => {
  const body = getValidated<BookingCreateInput>(req, 'body');
  const user = req.user!;

  const booking = await models.sequelize.transaction(async (t) => {
    const flight = await models.Flight.findByPk(body.flightId, {
      include: [{ model: models.Airplane, as: 'airplane' }],
      transaction: t,
    });
    if (!flight) {
      throw ApiError.notFound('Flight not found');
    }
    if (flight.status === 'cancelled') {
      throw ApiError.conflict('This flight has been cancelled');
    }
    if (flight.departureTime.getTime() < Date.now()) {
      throw ApiError.conflict('This flight has already departed');
    }

    const seatsTaken =
      (await models.Booking.sum('seats', {
        where: { flightId: flight.id, status: 'confirmed' },
        transaction: t,
      })) ?? 0;
    const capacity = flight.airplane?.capacity ?? 0;
    if (seatsTaken + body.seats > capacity) {
      throw ApiError.conflict(
        `Not enough seats on flight ${flight.flightNumber}: ${Math.max(0, capacity - seatsTaken)} remaining`,
        { capacity, seatsTaken, requested: body.seats },
      );
    }

    const unitPriceCents = Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[body.seatClass]);
    const bookingRef = await generateBookingRef(models, t);

    return models.Booking.create(
      {
        bookingRef,
        userId: user.id,
        flightId: flight.id,
        passengerName: body.passengerName,
        seats: body.seats,
        seatClass: body.seatClass,
        totalPriceCents: unitPriceCents * body.seats,
      },
      { transaction: t },
    );
  });

  res.status(201).json({ data: booking });
});
```

The shape to internalize: `models.sequelize.transaction(async (t) => { ... })` opens the transaction, hands you a token `t`, and *awaits your callback*. Everything in the callback that touches the database receives `{ transaction: t }` — the flight read, the seat sum, the reference check, the insert — so the whole sequence executes on one connection with one view of the data. Any throw inside the callback rejects the promise, and Sequelize rolls back everything and rethrows your error to the awaiting handler; a normal return commits, and the callback's return value (the created booking) becomes the `await`'s value. The business checks are also worth noting: capacity is guarded, but so is the flight's lifecycle — cancelled flights and departed flights refuse bookings regardless of seat count.

```text
   WITHOUT a transaction                 WITH a transaction
   (two requests, one seat left)         (two requests, one seat left)

   req A: seatsTaken = 0                  req A: BEGIN
   req B: seatsTaken = 0                  req A: seatsTaken = 0
   req A: insert 1 seat  -> OK            req A: insert 1 seat
   req B: insert 1 seat  -> OK            req A: COMMIT
                                          req B: BEGIN
   capacity = 1                           req B: seatsTaken = 1
   confirmed = 2                          req B: check fails
                                          req B: ROLLBACK
```

**Figure ch4-1 — The capacity race: interleaved reads oversell; a transaction makes the check-and-insert indivisible.**

On AeroDesk's default sqlite setup the story has a helpful footnote: the connection pool is capped at 1 (Chapter 3), which *serializes* writers by itself — two booking requests physically cannot interleave. But that is a property of the demo database, not of your design. The transaction is the portable correctness: move to PostgreSQL and the same code keeps the check-and-insert atomic, and the `sequelize.transaction` pattern pairs with row-level locking (`SELECT ... FOR UPDATE`) when you want the second request to block on the actual flight row rather than merely read a snapshot. Write the transaction now, and the database swap in Chapter 3 is a configuration change — including for correctness.

> Key Concept — Check-then-write must be atomic. Any logic of the form "read a value, decide, write a row" contains a window between read and write in which other requests act. A transaction shrinks that window to nothing: your checks run against a consistent state and your write commits as part of the same unit, so the decision can never be based on stale data.

### 4.5 bookingRef: Uniqueness Under Concurrency

Every booking carries a human-handling reference — `AD-4F9C21AB` — generated in `generateBookingRef` at the top of `bookings.ts`:

```ts
/** Generate a short unique booking reference, e.g. AD-4F9C21AB. */
async function generateBookingRef(models: AeroDeskModels, t: Transaction): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const candidate = `AD-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`;
    const clash = await models.Booking.findOne({ where: { bookingRef: candidate }, transaction: t });
    if (!clash) return candidate;
  }
  throw ApiError.conflict('Could not allocate a unique booking reference; retry');
}
```

Three defenses stack here, each covering a different failure surface. The reference itself is eight hex characters drawn from `randomUUID()` — enough entropy for a booking system, short enough to read over the phone. The duplicate check runs *inside the transaction* (`transaction: t`), so the candidate is tested against the same consistent view the insert will use. And the `bookingRef` column is `unique: true` (Chapter 3's model, migration 004's column definition), a database-level constraint that is the final backstop: if two concurrent transactions somehow evaluate the same candidate, the second insert fails at the engine and surfaces as a `SequelizeUniqueConstraintError`, which the error handler of Chapter 5 translates into a 409 conflict. The three-attempt loop exists because a collision is cheap to retry — a fresh UUID costs nothing — but the loop is belt, not parachute: the unique index is the guarantee, and the code's own comment (`e.g. AD-4F9C21AB`) doubles as the format's documentation.

### Pitfalls: Two Concurrency Wounds

> Pitfall Trap — The capacity race without a transaction. Delete the transaction wrapper and the route becomes: `const seatsTaken = await Booking.sum(...); if (seatsTaken + seats > capacity) throw ...; await Booking.create(...)`. Two customers hit the last seat in the same second; both handlers read `seatsTaken = capacity - 1` before either insert lands; both checks pass; both inserts commit. The flight is oversold by one, a passenger lands in Singapore without a seat, and — the cruel part — the bug is invisible in development and most tests, because nothing is fast enough to interleave except real concurrency. Symptom: occasional oversells under load, never reproducible by hand. Fix: wrap read, check, and write in `models.sequelize.transaction` and pass `transaction: t` to *every* statement in the block, exactly as the real route does; on a server database, pair the read with a locking select when write contention is high.

> Pitfall Trap — Forgetting `await` or `transaction: t` inside the transaction callback. Two silent saboteurs live inside transaction callbacks. First, dropping `transaction: t` from one query — say, calling `Booking.sum(...)` without it — sends that statement *outside* the transaction, onto another connection, where it reads data that ignores your own in-flight changes and other transactions' locks: the capacity check can pass on stale numbers while the insert runs inside a transaction built on a fiction. Second, dropping `await` — `Booking.create({...}, { transaction: t });` with no `await` — returns the insert as a floating promise (Chapter 1's pitfall, re-armed): the callback can return and commit before the insert has applied, producing a booking that does not exist, or an unhandled rejection that aborts the transaction after the response was sent. Symptom: bookings that vanish, checks that disagree with reality, `unhandledRejection` entries pointing at `bookings.ts`. Fix: treat the transaction callback as a strict zone — every database statement gets `transaction: t`, every promise gets `await`, no exceptions.

### In This Chapter You Learned

- `sync()` is a prototype shortcut that destroys history, invites schema drift, and skips review; migrations are ordered, reversible, reviewable scripts with an `up` and a `down`.
- AeroDesk's migration runner keeps a ledger table (`aerodesk_migrations`), loads the applied set on boot, skips what is done, and records what it applies — making startup migrations idempotent.
- A migration is a plain `{ name, up, down }` module speaking dialect-neutral `QueryInterface` calls, mirroring the model's schema while staying independent of the model code.
- The seeder guards itself with a count check and plants 3 airlines, 9 airports, 6 airplanes, 18 flights, 2 users, and 4 bookings — all illustrative sample data, generated relative to boot time so demo data never goes stale.
- A transaction makes check-then-write atomic: `models.sequelize.transaction(async (t) => ...)` with `transaction: t` on every statement, rollback on any throw, commit on return.
- The booking route guards capacity, cancelled flights, and departed flights inside one transaction, so two simultaneous requests cannot oversell the last seat.
- `bookingRef` uniqueness is enforced three ways: entropy in the generated value, an in-transaction duplicate check, and a database unique constraint as the final backstop.

### Check Yourself

**Q1.** Your teammate proposes calling `sequelize.sync({ alter: true })` at boot instead of maintaining migrations. Name the two strongest objections.

Answer: It destroys history and invites drift — schema changes apply automatically without review, with no record of what changed, so teammates' and production's databases diverge in shape; and it is not rehearsable — the exact DDL that will run against production data is invisible until boot, whereas migrations are small reviewable scripts with tested `down` paths and a ledger proving what was applied.

**Q2.** Why is the migration runner's ledger table essential to idempotency, and what goes wrong on a second boot without it?

Answer: The ledger (`aerodesk_migrations`) is the only record that a migration already ran; without it, every boot would re-run all four migrations and fail on existing tables (or recreate empty ones over live data), whereas with it the runner skips applied names and startup migrations become safe to repeat forever.

**Q3.** In the booking transaction, what does throwing `ApiError.conflict(...)` from inside the callback trigger, and what does returning the created booking trigger?

Answer: A throw rejects the callback's promise, which makes Sequelize roll back every statement executed under `t` and rethrow the error to the route handler, which forwards it to the error handler (a 409 with details); a return commits the transaction and supplies the callback's value to the awaiting code — the created booking becomes the response body.

**Q4.** A code review finds `models.Booking.sum('seats', { where: ... })` inside the booking transaction without a `transaction: t` option. Why is this a bug even though the query "works"?

Answer: Without the token the query runs outside the transaction on a different connection, reading whatever state exists at that instant — ignoring the transaction's isolation guarantees, so the capacity decision can be based on data that the transaction's insert will contradict; every statement in the block must carry `transaction: t` to share one connection and one consistent view.

**Q5.** Two requests book the last seat simultaneously and both inserts succeed with no transaction. Which two properties of the failure make it dangerous in production?

Answer: It oversells real inventory (a customer arrives with no seat — a business failure, not just an error message), and it is latent — the interleave requires precise timing, so development and most tests never see it and it appears only under real concurrent load, making it expensive to diagnose after the fact.
