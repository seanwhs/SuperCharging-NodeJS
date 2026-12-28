## Chapter 3 — Sequelize Models: Typed Entities, Associations, and Aliases

**What** — Sequelize is an object-relational mapper (ORM): a library that maps JavaScript classes to database tables and lets you query data in TypeScript instead of hand-writing SQL strings.

**Why** — AeroDesk's domain — airlines, airports, flights, bookings — is naturally relational, and typed models give you autocomplete, associations, and validation while keeping the SQL you can still see and reason about.

**When** — from the first table you create in Chapter 4 through every route in the API; models are the data backbone the controllers in Chapter 2 lean on.

**How** — by building AeroDesk's real models step by step: the connection factory, typed entity classes, the two-airports association problem and its alias solution, and the two-layer validation strategy.

### 3.1 What an ORM Is (and Is Not)

Databases speak SQL; your TypeScript speaks objects. An ORM — object-relational mapper — is the translator in between: it maps a class like `Airline` to a table like `airlines`, a row to an instance, and method calls like `Airline.findAll()` to prepared SQL statements. The payoff is that queries become code: type-checked, autocompleted, composable, and dialect-portable, because the ORM generates the correct SQL for SQLite, PostgreSQL, or MySQL from the same call.

Be equally clear about what an ORM is *not*. It is not a permission to stop understanding relational databases — joins, indexes, and transactions do not disappear because a library writes the SQL for you (Chapter 4 spends a full section on that). It is not always the most efficient tool: a gnarly reporting query is often clearer and faster as raw SQL through `sequelize.query()`. And it is not a security wand — parameterized queries protect you from SQL injection by default (a promise Sequelize keeps, examined alongside injection defense in Chapter 6), but nothing stops you from modeling your tables badly. The mature position: the ORM handles the 95 percent of queries that are routine, and you keep enough SQL literacy to recognize the other 5 percent and drop down when needed.

Sequelize 6 is AeroDesk's choice because it is mature, fully typed under strict TypeScript, and dialect-agnostic — a property the connection factory below turns into a one-line configuration change.

### 3.2 One Factory, One Connection: createSequelize

A database connection is a process-wide concern, so AeroDesk builds its Sequelize instance in exactly one place: `src/db/sequelize.ts`, a factory that every entry point — the server, the migration runner, the test suite — calls instead of constructing connections ad hoc. Here is the complete file:

```ts
import { Sequelize } from 'sequelize';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';

export interface SequelizeOverrides {
  storage?: string;
  url?: string;
  logging?: boolean | ((sql: string) => void);
}

const SUPPORTED_URL_SCHEMES =
  /^(postgres(ql)?:\/\/|mysql:\/\/|mariadb:\/\/|mssql:\/\/|db2:\/\/|sqlite:)/;

/**
 * Shells, IDEs, and hosting platforms sometimes export an unrelated
 * DATABASE_URL. Trusting it blindly hands Sequelize an unknown dialect
 * (e.g. a 'file:' scheme produces "The dialect file is not supported") and
 * crashes the app with a confusing error. Only honor URL schemes this code
 * actually supports; otherwise fall back to the local sqlite storage.
 */
function usableDatabaseUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  if (!SUPPORTED_URL_SCHEMES.test(url)) {
    logger.warn(
      `Ignoring DATABASE_URL with unsupported '${url.split(':')[0]}:' scheme — falling back to sqlite at DB_STORAGE.`,
    );
    return undefined;
  }
  return url;
}

/**
 * Build the application's Sequelize instance.
 *
 * Precedence: explicit overrides (used by the test suite) > DATABASE_URL >
 * sqlite file at DB_STORAGE > sqlite in-memory.
 *
 * Swapping sqlite for PostgreSQL later is a configuration change only:
 * set DATABASE_URL=postgres://... and install the `pg` driver — the models,
 * migrations, and routes in this codebase stay untouched.
 */
export function createSequelize(overrides: SequelizeOverrides = {}): Sequelize {
  if (overrides.url) {
    return new Sequelize(overrides.url, {
      logging: overrides.logging ?? false,
    });
  }

  const databaseUrl = usableDatabaseUrl(env.DATABASE_URL);
  const storage = overrides.storage ?? (databaseUrl ? undefined : env.DB_STORAGE);

  if (databaseUrl && !overrides.storage) {
    return new Sequelize(databaseUrl, {
      logging: overrides.logging ?? false,
    });
  }

  if (storage && storage !== ':memory:') {
    mkdirSync(dirname(storage), { recursive: true });
    return new Sequelize({
      dialect: 'sqlite',
      storage,
      logging: overrides.logging ?? false,
    });
  }

  // In-memory sqlite. SQLite drivers can only serve one connection to an
  // in-memory database, so the pool is capped at 1 to avoid a second pool
  // connection opening a *different* empty database.
  return new Sequelize({
    dialect: 'sqlite',
    storage: ':memory:',
    logging: overrides.logging ?? false,
    pool: { max: 1, min: 0, idle: Infinity, acquire: 60000 },
  });
}
```

The precedence chain reads top to bottom: explicit overrides win (the test suite passes `storage: ':memory:'` so tests never touch a real file), then a well-formed `DATABASE_URL`, then a sqlite file at `DB_STORAGE`, and finally sqlite in memory as the last resort. The `usableDatabaseUrl` guard exists because hosting platforms love exporting their own `DATABASE_URL` variables — one wrong scheme and your app crashes at boot with an error message that points nowhere useful; the guard turns that confusion into a logged warning and a graceful fallback.

> Key Concept — The connection pool. Opening a database connection is expensive, so drivers keep a small set of them open and reuse them: that set is the connection pool, with `max` bounding how many run concurrently. AeroDesk's `pool: { max: 1, ... }` looks alarming until you read the comment above it: an in-memory sqlite database exists *per connection*, so a second pooled connection would open a second, empty database — queries would silently land in the wrong one. Capping the pool at 1 is not a performance choice; it is what makes `:memory:` correct. File-backed and server databases get real pools.

The dialect-agnostic promise is worth testing in your head: delete `DB_STORAGE`, set `DATABASE_URL=postgres://...`, install the `pg` driver, and every model, migration, and route in this book keeps working unchanged. That portability is the strongest argument for putting the connection decision in one factory rather than sprinkling it through the codebase.

### 3.3 Typed Models with Model.init

A model class in Sequelize does three jobs at once: it declares the TypeScript shape of the entity, it declares the SQL schema of its table, and it carries behavior — validations, hooks, and helpers. AeroDesk's pattern binds all three tightly. Here is `src/models/airline.ts`, complete:

```ts
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  Sequelize} from 'sequelize';
import {
  DataTypes,
  Model
} from 'sequelize';

export class Airline extends Model<
  InferAttributes<Airline>,
  InferCreationAttributes<Airline>
> {
  declare id: CreationOptional<string>;
  declare name: string;
  declare code: string;
  declare slug: CreationOptional<string>;
  declare country: string;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  declare flights?: unknown[];

  static initModel(sequelize: Sequelize): void {
    Airline.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        name: {
          type: DataTypes.STRING(120),
          allowNull: false,
          validate: { notEmpty: true, len: [2, 120] },
        },
        code: {
          type: DataTypes.STRING(3),
          allowNull: false,
          unique: true,
          validate: { isUppercase: true, len: [2, 3] },
        },
        slug: {
          type: DataTypes.STRING(140),
          allowNull: false,
          unique: true,
        },
        country: {
          type: DataTypes.STRING(80),
          allowNull: false,
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'airlines',
        hooks: {
          beforeValidate(airline) {
            if (airline.name && !airline.slug) {
              airline.slug = airline.name
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/(^-|-$)/g, '');
            }
          },
        },
      },
    );
  }
}
```

Four idioms here recur in every model in the codebase, so learn them once. First, the class generic `Model<InferAttributes<Airline>, InferCreationAttributes<Airline>>` derives both type sets from the declared fields automatically: the first is "a saved instance", the second is "the attributes you may pass to `create()`" — where optional fields like `slug` and timestamps are correctly allowed to be omitted. Second, `declare` is load-bearing: it tells TypeScript "this property exists" without emitting any JavaScript assignment, which matters because Sequelize implements fields as accessors — a real class-field initializer would shadow them. Third, `CreationOptional<string>` marks fields the database fills in (UUIDs, timestamps, the derived slug), so call sites that create an airline do not have to invent values. Fourth, each model exposes a `static initModel(sequelize)` instead of calling `init` at module load — initialization is deferred until `initModels()` (Section 3.4) wires everything together against one shared instance.

The flight model carries more of the domain's weight — foreign keys, an enum-backed status, indexes, and a model-level validator — so it is worth reading in full too (`src/models/flight.ts`):

```ts
import type {
  CreationOptional,
  InferAttributes,
  InferCreationAttributes,
  NonAttribute,
  Sequelize} from 'sequelize';
import {
  DataTypes,
  Model
} from 'sequelize';
import type { Airline } from './airline.js';
import type { Airport } from './airport.js';
import type { Airplane } from './airplane.js';
import type { Booking } from './booking.js';

export type FlightStatus = 'scheduled' | 'boarding' | 'departed' | 'landed' | 'cancelled';

export class Flight extends Model<
  InferAttributes<Flight>,
  InferCreationAttributes<Flight>
> {
  declare id: CreationOptional<string>;
  declare flightNumber: string;
  declare airlineId: string;
  declare departureAirportId: string;
  declare arrivalAirportId: string;
  declare airplaneId: string;
  declare departureTime: Date;
  declare arrivalTime: Date;
  declare priceCents: number;
  declare status: CreationOptional<FlightStatus>;
  declare createdAt: CreationOptional<Date>;
  declare updatedAt: CreationOptional<Date>;

  // Populated through associations (never stored as columns).
  declare airline?: NonAttribute<Airline>;
  declare departureAirport?: NonAttribute<Airport>;
  declare arrivalAirport?: NonAttribute<Airport>;
  declare airplane?: NonAttribute<Airplane>;
  declare bookings?: NonAttribute<Booking[]>;

  static initModel(sequelize: Sequelize): void {
    Flight.init(
      {
        id: {
          type: DataTypes.UUID,
          defaultValue: DataTypes.UUIDV4,
          primaryKey: true,
        },
        flightNumber: {
          type: DataTypes.STRING(10),
          allowNull: false,
          unique: true,
          validate: { is: /^[A-Z]{2,3}\d{1,4}$/ },
        },
        airlineId: { type: DataTypes.UUID, allowNull: false },
        departureAirportId: { type: DataTypes.UUID, allowNull: false },
        arrivalAirportId: { type: DataTypes.UUID, allowNull: false },
        airplaneId: { type: DataTypes.UUID, allowNull: false },
        departureTime: { type: DataTypes.DATE, allowNull: false },
        arrivalTime: { type: DataTypes.DATE, allowNull: false },
        priceCents: {
          type: DataTypes.INTEGER,
          allowNull: false,
          validate: { min: 1000 },
        },
        status: {
          type: DataTypes.ENUM('scheduled', 'boarding', 'departed', 'landed', 'cancelled'),
          allowNull: false,
          defaultValue: 'scheduled',
        },
        createdAt: DataTypes.DATE,
        updatedAt: DataTypes.DATE,
      },
      {
        sequelize,
        tableName: 'flights',
        indexes: [
          { fields: ['departureTime'] },
          { fields: ['airlineId'] },
        ],
        validate: {
          arrivalAfterDeparture(): void {
            if (this.departureTime && this.arrivalTime && this.arrivalTime <= this.departureTime) {
              throw new Error('arrivalTime must be after departureTime');
            }
          },
        },
      },
    );
  }
}
```

New in this listing: the four foreign-key columns (`airlineId`, `departureAirportId`, `arrivalAirportId`, `airplaneId`) whose associations come next; the `FlightStatus` union type backing the SQL `ENUM`; the `indexes` block that keeps flight searches fast; and the model-level `validate` block — `arrivalAfterDeparture` runs on every save and rejects any flight that lands before it takes off, a cross-field rule no single-column validator can express. Note also the `NonAttribute` fields: `airline`, `departureAirport`, `arrivalAirport` are declared on the class so TypeScript knows they can exist on an instance, but marked `NonAttribute` so Sequelize never tries to persist them — they are populated only through associations.

> Key Concept — InferAttributes is the type bridge. Without it you would maintain the same field list twice: once as TypeScript properties and once inside `init()`. The `InferAttributes`/`InferCreationAttributes` pair derives both instance and creation types from the single `declare` list, so adding a column is a one-place edit that flows into every route, include, and test automatically. This is what "fully typed models" means in practice.

### 3.4 Associations: One Flight, Two Airports

Foreign keys describe storage; associations describe navigation. Sequelize needs both, and you wire them in one function — `initModels` in `src/models/index.ts` — which initializes every model against the shared instance and then declares how they relate. The excerpt below contains the heart of the file:

```ts
Airline.hasMany(Flight, { foreignKey: 'airlineId', as: 'flights' });
Flight.belongsTo(Airline, { foreignKey: 'airlineId', as: 'airline' });

Airport.hasMany(Flight, { foreignKey: 'departureAirportId', as: 'departures' });
Airport.hasMany(Flight, { foreignKey: 'arrivalAirportId', as: 'arrivals' });
Flight.belongsTo(Airport, { foreignKey: 'departureAirportId', as: 'departureAirport' });
Flight.belongsTo(Airport, { foreignKey: 'arrivalAirportId', as: 'arrivalAirport' });

Airplane.hasMany(Flight, { foreignKey: 'airplaneId', as: 'flights' });
Flight.belongsTo(Airplane, { foreignKey: 'airplaneId', as: 'airplane' });

User.hasMany(Booking, { foreignKey: 'userId', as: 'bookings' });
Booking.belongsTo(User, { foreignKey: 'userId', as: 'user' });

Flight.hasMany(Booking, { foreignKey: 'flightId', as: 'bookings' });
Booking.belongsTo(Flight, { foreignKey: 'flightId', as: 'flight' });
```

This is a one-to-many (1:N) world: one airline operates many flights, one airplane flies many flights, one user makes many bookings — each pairing a `hasMany` on the "one" side with a `belongsTo` on the "many" side, both pointing at the same foreign-key column. The `as` alias names the *navigation property*: after `Flight.belongsTo(Airline, { as: 'airline' })`, a loaded flight exposes `flight.airline`, and queries refer to the association by that exact string.

Now the complication that the module's own documentation calls the most common Sequelize mistake: a flight has **two** references to the same table. `departureAirportId` and `arrivalAirportId` both point at `airports`. If you wrote the association without distinct aliases, Sequelize could not distinguish which foreign key a join should use, and the second `belongsTo` would clobber the first — every query would treat the arrival airport as the departure. Distinct aliases are not decoration; they are the disambiguation mechanism:

```text
 +----------+ 1      N +---------+ N      1 +-----------+
 | airlines |----------| flights |----------| airplanes |
 +----------+          +----+----+          +-----------+
                            |
            +---------------+----------------+
            | departureAirportId   arrivalAirportId
            v                                v
   +--------------------------------------------+
   |           airports  (one table)            |
   +--------------------------------------------+
     as: 'departureAirport'   as: 'arrivalAirport'
```

**Figure ch3-1 — The flights schema: two foreign keys into one airports table, disambiguated by aliases.**

From the airport side the same duality appears as `as: 'departures'` and `as: 'arrivals'` — an airport can ask "which flights leave from me?" and "which flights land here?" as two separate associations over the same table pair.

> Key Concept — The alias is a contract. The string you pass as `as` at association time must match, exactly, the string used in every `include` and every property access for the rest of the project. Aliases are the shared vocabulary between the model layer and the route layer; treat a rename like an API change, because that is what it is.

### 3.5 include: Querying with Aliases

Associations earn their keep in queries. Without them, rendering a flight card means fetching the flight, then the airline, then both airports, then the airplane — four round trips, stitched by hand, the classic N+1 query smell in miniature (Chapter 6 revisits the performance angle). Sequelize's `include` option performs eager loading: one call returns the flight *and* its related rows, with the joins written for you.

AeroDesk defines its standard eager-loading bundle once per router, from `src/routes/flights.ts`:

```ts
const baseInclude = (): Includeable[] => [
  { model: models.Airline, as: 'airline' },
  { model: models.Airport, as: 'departureAirport' },
  { model: models.Airport, as: 'arrivalAirport' },
  { model: models.Airplane, as: 'airplane' },
];
```

Notice that each entry names the alias — and that `Airport` appears twice, under two different aliases, which is precisely what Figure ch3-1's disambiguation enables. The public search route then layers *filtering* on top of that bundle, pushing extra includes with `where` clauses when the caller asks for a route or airline. Here is the include-building portion of the search handler, verbatim:

```ts
const include: Includeable[] = baseInclude();
if (q.from) {
  include.push({
    model: models.Airport,
    as: 'departureAirport',
    where: { code: q.from },
    required: true,
  });
}
if (q.to) {
  include.push({
    model: models.Airport,
    as: 'arrivalAirport',
    where: { code: q.to },
    required: true,
  });
}
if (q.airlineCode) {
  include.push({
    model: models.Airline,
    as: 'airline',
    where: { code: q.airlineCode },
    required: true,
  });
}
```

The subtle and essential part is `required: true`. By default an `include` is a `LEFT OUTER JOIN` — keep the flight even if the related row is missing, which is the right default for *display*. But here the association's `where` is a *filter*: `?from=SIN` means "only flights departing Singapore", and a left join would keep every flight, merely attaching null airports where the code does not match. Setting `required: true` converts to an `INNER JOIN`, so the constraint actually eliminates rows. The pairing rule to remember: display includes are optional (left join); filtering includes are required (inner join). The same handler passes `distinct: true` to `findAndCountAll` so the total count counts flights, not inflated joined rows. And includes nest: the bookings router's `/mine` route loads each booking's flight *and* the flight's airline and both airports, by placing an `include` array inside the `flight` entry — three levels of the graph in one call.

### 3.6 Two Layers of Validation: Sequelize vs Zod

AeroDesk validates every write twice, on purpose, with two layers that do different jobs. The first layer is request validation with Zod — schemas applied by the `validate` middleware to `params`, `query`, and `body` before a handler runs (Chapter 2 showed the mechanics; Chapter 5 gives the full treatment). Its job is the HTTP contract: shape, ranges, and formats of *untrusted client input*, answered with a clean 400 and per-field messages.

The second layer lives in the models themselves, and you have now seen every variant of it. Field validators (`notEmpty`, `len`, `isUppercase`, the `is` regex on `flightNumber` and airport `code`) run on every create and save; the model-level `arrivalAfterDeparture` validator enforces a cross-field invariant; `unique: true` compiles into a database constraint enforced by the engine itself. The model layer's job is different in kind: it protects the *data*, regardless of the write path. A seeder, an admin script, a future second API, a manual `Booking.create` in a test — none of them pass through the HTTP boundary, so none of them are covered by Zod. Model validators and unique constraints are the last line of defense before the database, and the error handler in Chapter 5 translates their failures (`SequelizeValidationError`, `SequelizeUniqueConstraintError`) into 400 and 409 responses respectively.

The rule of thumb: Zod answers "is this request well-formed?", models answer "is this data true to the domain?", and you never rely on only one — defense in depth is cheap at this scale and priceless the first time a bug tries to write `arrivalTime` before `departureTime`.

### 3.7 Hooks: Deriving Slugs

A hook is a lifecycle callback Sequelize runs at defined moments of an instance's life — before validate, after create, before destroy. AeroDesk uses one, and its restraint is instructive. Back in `airline.ts`, the `beforeValidate` hook builds the slug:

```ts
hooks: {
  beforeValidate(airline) {
    if (airline.name && !airline.slug) {
      airline.slug = airline.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
    }
  },
},
```

"SkyLine Airways" becomes `skyline-airways`. Three details make this pattern solid rather than cute. It runs *before validate*, so the generated slug passes through the same `unique` constraint and length rules as any hand-provided value. It is *derivation, not duplication*: the slug always agrees with the name it came from, because it is computed at write time from the name itself — no synchronization problem can arise. And the `if (!airline.slug)` guard respects an explicitly provided slug, so the hook fills gaps rather than overwriting decisions. `airplane.ts` repeats the pattern for `modelNumber` (giving `a350-900`), which tells you the codebase's judgment call: derive-at-write-time is the default policy for URL-friendly identifiers, and slugs get `unique` columns so a slug collision fails loudly instead of silently corrupting links.

### Pitfalls: Two Ways Models Bite

> Pitfall Trap — The wrong alias in an include. You write `include: [{ model: models.Airport, as: 'airport' }]` — reasonable-sounding, but no association with alias `'airport'` was ever defined, so Sequelize throws "Association with alias 'airport' does not exist" the first time that route is hit, not at boot. The nastier variant: using the right model with an alias that exists but means something else — filtering on `departureAirport` when you meant `arrivalAirport` compiles fine and silently returns the wrong rows (every flight *into* Singapore instead of *out of* it). Symptom: route-level 500s or subtly wrong search results that unit tests without filters never catch. Fix: treat aliases as API — copy them only from `src/models/index.ts`, and write one test per filtered include (Chapter 7) that asserts both the row count and the returned airport codes.

> Pitfall Trap — DECIMAL returns strings, so store money as integer cents. Tempting model choice: `price: DataTypes.DECIMAL(10, 2)` for a fare. The catch: SQLite and PostgreSQL drivers return DECIMAL as a JavaScript *string* ("89.00") to avoid binary floating-point corruption — and string arithmetic betrays you. `"89.00" + 1` is `"89.001"`; `"89.00" * 2` coerces but drifts into float territory the moment anything multiplies unevenly. Symptom: totals that grow phantom digits or prices that compare unequal to themselves after a round trip. Fix — the one AeroDesk takes everywhere: store the smallest currency unit as an integer. `priceCents: DataTypes.INTEGER` (8900 means S$89.00, with `validate: { min: 1000 }` keeping fares sane), totals computed in integer math (`Math.round(flight.priceCents * SEAT_CLASS_MULTIPLIER[body.seatClass])`), and formatting to "S$89.00" deferred to the display edge where the conversion `cents / 100` happens exactly once.

### In This Chapter You Learned

- An ORM maps classes to tables and method calls to SQL, buying type safety and dialect portability — while you stay responsible for joins, indexes, and query quality.
- One `createSequelize` factory owns all connection decisions, with a precedence chain and a pool capped at 1 for in-memory sqlite, where each pool connection would otherwise be a different empty database.
- Models declare TypeScript shape and SQL schema together via `Model.init`, with `InferAttributes`/`InferCreationAttributes` deriving both type sets and `CreationOptional`/`NonAttribute` marking database-filled and association-only fields.
- 1:N associations pair `hasMany` with `belongsTo`; a table referenced twice (departure and arrival airports) needs distinct aliases, which become the navigation property and the include key.
- `include` eager-loads related rows in one query; `required: true` turns a display join into a filtering inner join, and `distinct: true` keeps paginated counts honest.
- Zod validates the HTTP boundary; model validators and unique constraints protect the data on every write path — two layers with different jobs.
- A `beforeValidate` hook derives slugs from names at write time, passing through the same uniqueness rules as any hand-entered value.

### Check Yourself

**Q1.** Why is the pool capped at `max: 1` for in-memory sqlite, and what would go wrong with the default pool?

Answer: An in-memory sqlite database lives per connection; with multiple pool connections, a second connection would open a different, empty database, so queries would randomly read or write the wrong (empty) database depending on which connection the pool handed out — capping at 1 forces all queries through the single connection that owns the data.

**Q2.** A flight can be created with `arrivalTime` earlier than `departureTime` through an admin script — the Zod layer never ran. Which mechanism catches it, and where does it live?

Answer: The model-level validator `arrivalAfterDeparture` in the `validate` block of `Flight.init` — it runs on every save regardless of the write path and throws, which surfaces as a `SequelizeValidationError`; the lesson is that cross-field domain invariants belong to the model layer, not only the HTTP layer.

**Q3.** What breaks if both `Flight.belongsTo(Airport, ...)` associations are declared without `as` aliases?

Answer: The two associations collide — Sequelize cannot tell which foreign key (`departureAirportId` versus `arrivalAirportId`) each join should use, the second registration overwrites the first, and every include would join the wrong airport; distinct aliases (`'departureAirport'`, `'arrivalAirport'`) are the disambiguation contract.

**Q4.** In the flight search route, why does the `?from=SIN` filter set `required: true` on the departure-airport include?

Answer: Without it the include is a LEFT OUTER JOIN, which keeps every flight and merely attaches null airport data where the code does not match — the filter would not filter; `required: true` converts it to an INNER JOIN so flights not departing SIN are eliminated from the result set.
