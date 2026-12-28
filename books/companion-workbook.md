# Companion Workbook — Supercharging Node.js Applications

**From Fundamentals to Production-Ready APIs — Hands-On Labs with Complete Answer Keys**

**Sean Wong** — Enterprise Architect, AI-Native Full-Stack Developer, ACTA-certified Technical Trainer, Singapore

---

## How to Use This Workbook

This workbook is the hands-on half of the course. The Main Book explains the
ideas chapter by chapter; the tutorial series (Parts 00–06) walks you through
them on screen. Here, you build, break, and fix things yourself. Each lab
follows the same rhythm: read the objective, predict what will happen, build
the thing, run it, compare reality with your prediction, then score yourself
against the rubric. Full worked solutions live inside each lab, and the Answer
Keys section at the end explains every result the labs produce.

Work through the two worksheets before Lab 1. They force you to sketch the
AeroDesk architecture in your own words, which makes every later lab easier
to place in context.

### How the labs map to the tutorial and the book

| Tutorial part | Book chapter | Workbook item |
| --- | --- | --- |
| Part 00 | Chapter 0 — Introduction | Intro + both worksheets |
| Part 01 | Chapter 1 — Runtime foundations | Lab 1 — Event-loop ordering probe |
| Part 02 | Chapter 2 — Express API | Lab 2 — Custom route slice |
| Part 03 | Chapter 3 — Sequelize models | Lab 3 — Association archaeology |
| Part 03 | Chapter 4 — Migrations & transactions | Lab 4 — Transaction drill |
| Part 04 | Chapter 5 — Validation & errors | Lab 5 — Schema hardening |
| Part 04 | Chapter 6 — Security | Lab 6 — Auth gauntlet |
| Part 05 | Chapter 7 — Testing & quality | Lab 7 — CRUD test suite |
| Part 06 | Chapter 8 — Production | Lab 8 — Production dress rehearsal |
| All parts | All chapters | Debugging Challenges 1–3 |

### The lab environment

Everything runs against the **AeroDesk API** in the `app/` folder: an airline
booking REST API (airlines, airports, airplanes, flights, bookings, auth,
stats) built with Express 5, Sequelize 6 (the ORM — object-relational mapper
that turns JavaScript calls into SQL), SQLite, strict TypeScript, Node.js 22
LTS, and ESM. You need Node.js 22 LTS and npm installed; nothing else.

Start the API like this:

```bash
npm --prefix app install
```

Create the local configuration file `app/.env` (the env file — a plain text
file of KEY=VALUE settings read into the environment at boot):

```bash
# app/.env — local lab configuration
PORT=4000
LOG_LEVEL=info
SEED_ON_BOOT=true
JWT_SECRET=lab-secret-change-me-0123456789abcdef
```

Then boot the server from inside the `app/` folder:

```bash
cd app
npx tsx watch --env-file=.env src/server.ts
```

The `--env-file` flag is Node.js 22's built-in env file loader, passed through
by tsx (the TypeScript runner the project uses). Plain `npm run dev` also
boots the API with sensible defaults, but it does not read `.env`, so use the
command above whenever you want seeding or custom settings. On the first boot
the server connects to SQLite at `./data/aerodesk.db`, applies four
migrations, seeds the sample data (SEED_ON_BOOT=true), and listens on port
4000. The seeder is idempotent — it fills only an empty database, so rebooting
never duplicates rows. To start over, delete `app/data/aerodesk.db` and boot
again. Prefer a one-shot command? `npm --prefix app run seed` migrates (if
needed) and seeds explicitly — both routes end in the same idempotent seeder.

The seeded fleet is invented for this course (illustrative sample data): 3
airlines (SkyLine Airways SL, Meridian Air MA, OrbitJet OJ), 9 airports from
Changi (SIN) to Auckland (AKL), 6 airplane types, 18 flights, and 4 sample
bookings. Two accounts come seeded:

| Account | Email | Password | Role |
| --- | --- | --- | --- |
| Admin | admin@aerodesk.example | ChangeMe-Admin-2026 | admin |
| Traveler | traveler@aerodesk.example | Traveler-Demo-2026 | customer |

(illustrative sample data — these are course fixtures, not real credentials to
reuse anywhere.)

The full test suite runs with:

```bash
npm --prefix app test
```

Every lab asks you to predict first. Prediction is not ceremony: writing down
what you expect before you run creates the mismatch that teaches, and a
prediction you got wrong is worth more than one you got right. Each lab also
carries its own rubric — score yourself honestly, because the point totals at
the end of this workbook only mean something if the scoring does.

### When something does not work

Three failure modes account for most lab pain. A port conflict means another
process owns 4000 — stop the older server, or set a different PORT in
`app/.env` and use it in every curl command. A database that looks empty means
the seeder skipped because data was present from an earlier run with different
expectations — delete `app/data/aerodesk.db` and boot once with SEED_ON_BOOT
set to true. A spec that fails with a login error usually means it was pointed
at the dev database instead of the in-memory one — lab specs always build
their own app through `buildTestApp()`, so run them with vitest, never against
a live server. And when tsx watch restarts in a loop after an edit, read the
first TypeScript error in the output rather than the last; the later lines are
echoes of the same mistake.

### Conventions for curl commands

Every lab talks to `http://localhost:4000`. Commands assume a macOS or Linux
shell. Three conventions repeat throughout:

```bash
# 1. Plain GET — the -s flag silences curl's progress bar
curl -s http://localhost:4000/api/v1/health

# 2. POST with a JSON payload
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"traveler@aerodesk.example","password":"Traveler-Demo-2026"}'

# 3. Authenticated call — paste the token from a login response
curl -s http://localhost:4000/api/v1/bookings/mine \
  -H "Authorization: Bearer PASTE-TOKEN-HERE"
```

Successful responses always carry their payload under a `data` key, and list
endpoints add a sibling `pagination` object. Errors always arrive as
`{ "error": { "code", "message", "details?" } }`.
If you have jq installed, pipe through `| jq` for readability; otherwise read
the raw JSON. Standalone lab scripts live in `app/labs/` and run with
`npx tsx labs/<script>.ts`; test specs live in `app/tests/` and run with
`npx vitest run tests/<name>.spec.ts`.

> Key Concept — Envelope discipline. Every AeroDesk response has one of two
> shapes: success `{ data, pagination? }` or error
> `{ error: { code, message, details? } }`. Because the shape never varies,
> clients parse one contract instead of per-endpoint surprises, and your
> tests can assert on structure instead of strings.

---

## Worksheets (complete before Lab 1)

### Architecture Worksheet

Fill every empty cell from your reading of `app/src/`. One sentence per cell
is enough; precision beats length. The completed version is in the Answer
Keys. To orient yourself, here is the pipeline you will be mapping:

```text
   browser or curl
        |
        v
  helmet -> cors -> express.json -> requestContext        app.ts
        |
        v
  /api/v1/<resource> router                               routes/*.ts
        |
        v
  requireAuth -> requireRole -> validate                  middleware/*.ts
        |
        v
  handler -> models (Sequelize over sqlite)               models/*.ts
        |                                                      |
        v                                                      v
  data envelope                                    migrations + seeders
        |                                               db/*.ts
        v
  errorHandler (entered only on a throw)          middleware/errorHandler.ts
```

**Figure wb-1 — The AeroDesk request pipeline (illustrative).**

**Table A1 — The layers of AeroDesk**

| Layer | File(s) under app/src | Its one-sentence responsibility | One thing it must never do |
| --- | --- | --- | --- |
| Routes | | | |
| Middleware | | | |
| Schemas | | | |
| Models | | | |
| Database (db) | | | |
| Library (lib) | | | |
| Config | | | |

**Table A2 — The life of one request** (trace a `POST /api/v1/bookings`)

| Stage | What happens at this stage | Which file(s) run |
| --- | --- | --- |
| 1. Secure headers | | |
| 2. Cross-origin + body parsing | | |
| 3. Request identity | | |
| 4. Router mount | | |
| 5. Authentication | | |
| 6. Validation | | |
| 7. Handler + ORM | | |
| 8. Response or error | | |

**Table A3 — The association map**

| Pair | Relationship and alias(es) | Foreign key column |
| --- | --- | --- |
| Airline to Flight | | |
| Airport to Flight (x2) | | |
| Airplane to Flight | | |
| User to Booking | | |
| Flight to Booking | | |

### Endpoint Design Worksheet

AeroDesk wants a **loyalty points** feature: customers earn points on booked
flights and redeem them for discounts. Plan the REST endpoints before anyone
writes code. Fill at least five rows; leave cells honestly empty if a decision
has not been made yet — "undecided" is a valid planning answer, silence is
not.

| Method | Path | Purpose | Who may call it | Key validation rules | Success status | Main error cases |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |
| | | | | | | |
| | | | | | | |
| | | | | | | |
| | | | | | | |
| | | | | | | |

> Key Concept — REST endpoint design. A well-designed endpoint says what it
> does in its method and path, who may call it, what it accepts, and what can
> go wrong — before implementation starts. Planning that quadruple up front
> is cheaper than rediscovering it during code review.

---

## Lab 1 — The Event-Loop Ordering Probe

**Part 01, Chapter 1.**

**Objective.** What: a tiny script that interleaves synchronous work, promise
callbacks, `queueMicrotask`, and `setTimeout`. Why: the event loop — the
conductor that decides which piece of JavaScript runs next — only makes sense
once you have seen its ordering with your own eyes. When: every time you
wonder why a log line printed "too early" or "too late". How: predict the
output, run the probe, then explain every line of what actually printed.

**Prerequisites.** Node.js 22 LTS installed; the `app/` folder present.

**Estimated time.** 30 minutes.

**Setup.** Create the folder `app/labs/` if it does not exist. You will write
one script, predict, then run it. Keep the script open next to its output
while you read the explanation; tracing printed lines against source lines is
the whole exercise.

**Steps.**

1. Before writing any code, fill in your prediction: number these five events
   in the order you expect them to print — the synchronous `console.log`
   lines, the two microtask callbacks, and the `setTimeout` callback.
2. Create `app/labs/lab1-event-loop.ts` with the script from the Worked
   Solution below.
3. Write your predicted output order as a comment at the top of the file, on
   a single line, for example `Prediction: A, B, C, C2, D, E`.
4. Run the probe from the `app/` folder: `npx tsx labs/lab1-event-loop.ts`.
5. Compare the real output with your prediction. For every line that surprised
   you, write one sentence naming the queue responsible (call stack, microtask
   queue, or callback queue).
6. Re-run the probe three times. Confirm the order is identical each time and
   note why the ordering is deterministic even though timers are involved.
7. Save your prediction line and the real output side by side in your notes.
   You will reuse both when you read Chapter 1's diagrams — the picture only
   sticks once it explains a run you performed yourself.

**Expected Output.**

```text
A: script start
B: synchronous loop done (total=6)
E: script end
C: promise microtask
C2: queueMicrotask microtask
D: setTimeout 0ms
```

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| Prediction | Guesses most positions wrong | Gets the synchronous block and microtasks right | Predicts all six lines exactly, including C before C2 |
| Microtask explanation | Says microtasks "run later" vaguely | Explains the microtask queue drains before the next macrotask | Explains FIFO order within the microtask queue and why C precedes C2 |
| Macrotask explanation | Says setTimeout "is broken" | Explains timers fire only after the current turn completes | Explains the callback queue, the 0 ms minimum delay, and turn boundaries |
| Code completeness | Script missing pieces or crashes | Script runs and prints the target order | Script is exactly the worked listing and runs identically on every retry |

**Stretch Goals.** Add a second nested `setTimeout` whose callback itself
schedules a microtask, and place its print line in the ordering. Add
`process.nextTick` and explain where it fits relative to promise microtasks.

**Worked Solution.**

```ts
// labs/lab1-event-loop.ts — run from the app folder with: npx tsx labs/lab1-event-loop.ts
// Prediction: A, B, E, C, C2, D (fill in YOUR prediction before running)

console.log('A: script start');

setTimeout(() => {
  console.log('D: setTimeout 0ms');
}, 0);

Promise.resolve().then(() => {
  console.log('C: promise microtask');
});

queueMicrotask(() => {
  console.log('C2: queueMicrotask microtask');
});

let total = 0;
for (let i = 1; i <= 3; i += 1) {
  total += i;
}
console.log(`B: synchronous loop done (total=${total})`);

console.log('E: script end');
```

Line-by-line: the two `console.log` lines (A, B) and the loop run as straight
synchronous code on the call stack, so they finish first — nothing can
interrupt them, which is why B prints before any callback even though the
`setTimeout` was scheduled before the loop. `setTimeout` with a delay of 0 does not run
"immediately"; it enqueues its callback on the callback queue (the macrotask
queue) for no sooner than the next turn of the event loop. The two
microtasks — `Promise.resolve().then` and `queueMicrotask` — enter the
microtask queue, which the runtime drains completely after the current
synchronous work finishes and before it ever pulls the next macrotask. Within
that queue, callbacks run first-in-first-out, so the promise callback (C)
prints before the `queueMicrotask` callback (C2) because it was enqueued
first. Only when the microtask queue is empty does the event loop advance to
the callback queue and print D. The order repeats identically on every run
because none of this depends on wall-clock timing: a 0 ms timer guarantees a
minimum delay, not an immediate one.

> Key Concept — Non-blocking I/O. Node.js never waits on the network or the
> disk in the middle of your JavaScript. The runtime starts the operation,
> registers a callback, and moves on; when the result arrives, the event loop
> places that callback in one of the queues you just watched. Your probe used
> no I/O, but every Express handler you write lives by exactly this rule:
> await the database, yield the thread, resume in a microtask.

> Pitfall Trap — "setTimeout(fn, 0) runs immediately". The symptom is a log
> line you expected first appearing last. The cause: timers are macrotasks and
> always yield to the microtask queue and the rest of the current turn. The
> fix: if you need something to run right after the current stack unwinds, use
> a microtask (`Promise.resolve().then` or `queueMicrotask`), not a timer.

---

## Lab 2 — Build a Custom Route Slice

**Part 02, Chapter 2.**

**Objective.** What: a public `GET /api/v1/airports/autocomplete?q=` endpoint
that returns matching airports for a search box. Why: autocomplete touches
every layer of a route slice — validation, query, envelope, and route
ordering. When: whenever a client needs type-ahead search. How: extend the
existing airports router in its own style, then verify with curl.

**Prerequisites.** Lab environment booted (see "How to Use This Workbook");
Chapter 2 read; you have skimmed `app/src/routes/airports.ts`.

**Estimated time.** 45 minutes.

**Setup.** Stop the dev server if it is running with tsx watch (you will edit
source; watch mode will restart it anyway, but a clean boot keeps logs
readable). Keep `app/src/middleware/validate.ts` open too — the two functions
you import (`validate`, `getValidated`) are short, and understanding them
removes the magic from every later lab.

**Steps.**

1. Read `app/src/routes/airports.ts` and notice the house style: a Zod schema
   per endpoint, `validate({ query })` middleware, `getValidated` to read
   clean values, `res.json({ data })` on success.
2. Design the query contract: `q` is required, trimmed, 2–20 characters;
   `limit` is optional, coerced to an integer between 1 and 20, default 10.
   Write the schema first.
3. Add the handler to `createAirportsRouter` in
   `app/src/routes/airports.ts` — critically, place it **above** the
   `GET /:id` route. Explain in one sentence why placement matters.
4. Match against three fields with one query: `code` (uppercase needle),
   `city`, and `name` (case-insensitive substring). Sequelize's `Op.substring`
   compiles to a LIKE `%needle%` comparison on SQLite.
5. Return only the four fields an autocomplete box needs — `code`, `name`,
   `city`, `country` — using `attributes`.
6. Boot the API (`npx tsx watch --env-file=.env src/server.ts`) and verify
   with curl: a good query, a too-short query, and a capped `limit` query.

**Expected Output.** With the seeded database loaded, the three curls below
answer as follows (illustrative sample data):

```bash
curl -s "http://localhost:4000/api/v1/airports/autocomplete?q=sin"
```

```json
{"data":[{"code":"SIN","name":"Changi Airport","city":"Singapore","country":"Singapore"}]}
```

A too-short needle answers with the standard 400 envelope:

```bash
curl -s "http://localhost:4000/api/v1/airports/autocomplete?q=s"
```

```json
{"error":{"code":"validation_error","message":"Validation failed","details":[{"path":"q","message":"type at least 2 characters"}]}}
```

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| Validation schema | q accepted unchecked | q trimmed with min/max enforced | Full contract: q rule plus coerced clamped limit with default |
| Query correctness | Searches one field | Substring search across code, city, and name | Correct operators plus uppercase code needle and deterministic code ordering |
| Envelope and statuses | Returns raw arrays or mixed shapes | Data envelope on success and validation_error on bad input | Exact 200 and 400 payloads matching the expected output |
| Route placement | Appended after /:id | Placed before /:id | Placement correct and the matching-order reason stated |

**Stretch Goals.** Add an optional `country` filter combined with the same
`Op.or` block. Return a truncated `name` field (40 characters) and unit-test
the truncation. Log slow autocomplete queries (over 50 ms) using the request
id from `middleware/context.ts`. Sort results by city ahead of code and decide
which ordering feels more natural in a pick list.

**Worked Solution.**

In `app/src/routes/airports.ts`, add the schema next to the existing
`listQuerySchema`:

```ts
const autocompleteQuerySchema = z.object({
  q: z.string().trim().min(2, 'type at least 2 characters').max(20),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});
```

Then add this route inside `createAirportsRouter`, directly after the list
route (`GET /`) and **before** `GET /:id`:

```ts
router.get('/autocomplete', validate({ query: autocompleteQuerySchema }), async (req, res) => {
  const query = getValidated<{ q: string; limit: number }>(req, 'query');
  const needle = query.q.toUpperCase();

  const airports = await models.Airport.findAll({
    where: {
      [Op.or]: [
        { code: { [Op.substring]: needle } },
        { city: { [Op.substring]: query.q } },
        { name: { [Op.substring]: query.q } },
      ],
    },
    attributes: ['code', 'name', 'city', 'country'],
    order: [['code', 'ASC']],
    limit: query.limit,
  });

  res.json({ data: airports });
});
```

No change to `app/src/app.ts` is required: the airports router is already
mounted by the existing registration line
`app.use('/api/v1/airports', createAirportsRouter(models));`, so the new
endpoint is served at `/api/v1/airports/autocomplete` automatically. Placement
before `GET /:id` matters because Express matches routes top-down: if the
`:id` route came first, the literal word `autocomplete` would be captured as
an id, fail the UUID check in `idParamSchema`, and answer 400 instead of
searching. A third query shows the limit cap working:

```bash
curl -s "http://localhost:4000/api/v1/airports/autocomplete?q=kuala&limit=2"
```

```json
{"data":[{"code":"KUL","name":"Kuala Lumpur International Airport","city":"Kuala Lumpur","country":"Malaysia"}]}
```

Three details in this small slice deserve attention. First, the handler is an
async function that simply awaits and returns — Express 5 catches anything it
throws (and anything the validate middleware throws) and forwards it to the
central error handler, so there is no try/catch ceremony here; that is a
deliberate change from Express 4, which required a wrapper around every async
handler. Second, the route is a controller in the small sense: it validates
input, asks the model layer for data, and shapes the response — no SQL, and no
business rules beyond the search contract. Third, a search GET is idempotent
by design — the same query returns the same rows and changes nothing, which is
what lets a client retry a failed autocomplete without fear. Keeping
controllers this thin is the habit that makes the debugging challenges later
in this workbook diagnosable in minutes instead of hours.

> Key Concept — Route matching order. Express 5 evaluates routes in
> registration order and the first match wins. Literal segments such as
> `/autocomplete` must be registered before parameterized siblings such as
> `/:id`, or the parameter swallows the literal.

---

## Lab 3 — Association Archaeology

**Part 03, Chapter 3.**

**Objective.** What: a standalone script listing the top 3 airports by number
of departing flights, returning code, city, and count. Why: counting through
an association is the cleanest way to prove you understand aliases —
especially where one table is joined twice. When: dashboards, leaderboards,
and any "most popular X" query. How: write the query against the `departures`
alias, run it on seeded data, and explain why the alias is load-bearing.

**Prerequisites.** Lab environment installed; Chapter 3 read; Lab 1 completed
(so `app/labs/` exists). Lab 2 helps but is not required. No network access is
needed; everything runs inside one Node.js process.

**Estimated time.** 40 minutes.

**Setup.** None beyond a working `app/` folder; the script builds its own
in-memory database, runs the migrations, and seeds it, so it never touches
your dev database.

**Steps.**

1. Open `app/src/models/index.ts` and find the two `Airport.hasMany(Flight)`
   declarations. Write down both aliases and their foreign keys before writing
   any query.
2. Predict: what would Sequelize do if you included flights on Airport with
   the alias `flights`? Write your prediction down.
3. Create `app/labs/lab3-departures.ts` from the Worked Solution.
4. Run it: `npx tsx labs/lab3-departures.ts`.
5. Check the counts by hand against the seeder (`app/src/db/seed.ts`): count
   every flight whose origin is SIN, then KUL, then HKG.
6. Explain in two sentences why the query needs `subQuery: false` and a
   secondary sort on `code`.
7. Change the alias to `arrivals`, run again, and record how the leaderboard
   changes — then change it back. Feeling the alias break is worth more than
   reading about it.

**Expected Output.**

```text
SIN  Singapore  8
HKG  Hong Kong  2
KUL  Kuala Lumpur  2
```

(illustrative sample data — counts come from the course seeder.)

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| Alias usage | Omits alias or guesses one | Uses the departures alias correctly | Uses departures and can state the paired arrivals alias and both foreign keys |
| Aggregation correctness | Counts in JavaScript after fetching everything | Single grouped query with COUNT on the join | Correct group, subQuery, order, and limit producing the exact target rows |
| Output format | Unstructured dumps | Prints code, city, count lines | Output matches the expected three lines exactly |
| Alias explanation | Vague "it joins things" | Explains one alias maps one foreign key | Explains the two-foreign-key problem and the failure mode of a wrong alias |

**Stretch Goals.** Add the `arrivals` alias to a second query and produce a
combined "total movements" leaderboard. Rewrite the query as raw SQL with bind
parameters, in the style of `app/src/routes/stats.ts`, and compare the plans.

**Worked Solution.**

```ts
// labs/lab3-departures.ts — run from the app folder with: npx tsx labs/lab3-departures.ts
import { col, fn, literal } from 'sequelize';
import { createSequelize } from '../src/db/sequelize.js';
import { runMigrations } from '../src/db/migrate.js';
import { initModels } from '../src/models/index.js';
import { seedIfEmpty } from '../src/db/seed.js';
import type { AeroDeskModels } from '../src/models/index.js';

async function topAirportsByDepartures(models: AeroDeskModels): Promise<void> {
  const topAirports = await models.Airport.findAll({
    attributes: {
      include: [[fn('COUNT', col('departures.id')), 'departureCount']],
    },
    include: [{ model: models.Flight, as: 'departures', attributes: [] }],
    group: ['Airport.id'],
    subQuery: false,
    order: [
      [literal('departureCount'), 'DESC'],
      ['code', 'ASC'],
    ],
    limit: 3,
  });

  for (const airport of topAirports) {
    console.log(`${airport.code}  ${airport.city}  ${airport.get('departureCount')}`);
  }
}

const sequelize = createSequelize({ storage: ':memory:' });
await runMigrations(sequelize);
const models: AeroDeskModels = initModels(sequelize);
await seedIfEmpty(models);
await topAirportsByDepartures(models);
await sequelize.close();
```

The alias is load-bearing because a Flight references airports **twice** —
once through `departureAirportId` and once through `arrivalAirportId`. An
alias is Sequelize's name for one specific foreign-key join; `as: 'departures'`
tells it to join flights where `flights.departureAirportId = airports.id`.
Without an alias Sequelize cannot choose a join; with a wrong one, say
`as: 'flights'`, it throws an association error because Airport defines no
such alias (only `departures` and `arrivals`). The grouped query counts rows
on the joined table, so `attributes: []` on the include keeps the flights'
own columns out of the SELECT; `subQuery: false` keeps everything in one flat
query so SQLite can resolve the `departureCount` alias in ORDER BY; and the
secondary `code` sort makes the tie between HKG and KUL (2 departures each)
deterministic instead of database-whim.

Notice what this query also avoids: the N+1 query pattern — fetching all nine
airports and then firing one extra query per airport to count its flights,
nine round trips where one suffices. The grouped COUNT computes the whole
leaderboard in a single query, which stays fast as the flights table grows.
If you prefer plain objects over model instances, pass `raw: true` to the
same query and read each row's `departureCount` directly; the SQL, and the
counts, are unchanged.

> Key Concept — Association aliases. An alias is the name Sequelize gives to
> one foreign-key relationship. Two relationships between the same pair of
> tables must have different aliases, because a single `include` has to say
> exactly which join it means. Aliases are declared once in `models/index.ts`
> and consumed everywhere else — the single source of truth that keeps routers
> honest.

> Pitfall Trap — "The alias that works somewhere else". Copying
> `include: [{ model: models.Flight, as: 'flights' }]` from the airlines
> router into an Airport query fails at runtime with an association error:
> Airline really does have a `flights` alias, Airport does not — it has
> `departures` and `arrivals`. Always read the alias declarations in
> `models/index.ts` before writing an include.

---

## Lab 4 — The Transaction Drill

**Part 03, Chapter 4.**

**Objective.** What: a standalone script where two racers book the last seat
on a one-seat flight at the same time, first without a transaction and then
with one. Why: the booking capacity check is only correct if "read seats"
and "insert booking" happen as one atomic unit — a transaction. When: any
check-then-write logic two requests can hit simultaneously. How: run the
race both ways and explain the outcomes, including what SQLite's connection
pool does to the race.

**Prerequisites.** Labs 1–3 completed; Chapter 4 read; you have read the
booking handler in `app/src/routes/bookings.ts`.

**Estimated time.** 60 minutes.

**Setup.** The script writes a throwaway SQLite file at
`./data/lab4-race.db` (relative to the `app/` folder) and deletes it on each
run, so your dev database is untouched.

**Steps.**

1. Read the capacity logic in the `POST /bookings` handler and note its three
   parts: sum confirmed seats, compare with capacity, insert.
2. Predict the outcome of both racers calling that logic concurrently with
   only one seat left, without a transaction. Write it down.
3. Create `app/labs/lab4-transaction-drill.ts` from the Worked Solution and
   run it without flags: `npx tsx labs/lab4-transaction-drill.ts`.
4. Record which racers were confirmed and how many bookings the database
   ended up with.
5. Now run with the flag: `npx tsx labs/lab4-transaction-drill.ts --tx`. Record
   the outcome again.
6. Explain both results in terms of the time-of-check-to-time-of-use gap, and
   write down what SQLite's writer serialization means for this race. Note
   how the real API behaves: requests through `POST /api/v1/bookings` run the
   same logic inside `models.sequelize.transaction`, so sequential callers
   get the clean 409 conflict envelope (the app's own capacity test drives
   17 six-seat bookings onto OJ102 and watches the 18th fail), and on
   PostgreSQL the same pattern pairs with a `FOR UPDATE` row lock to hold the
   checked row for the check.

**Expected Output.**

Without the flag (both racers slip through — overbooking):

```text
mode: WITHOUT transaction
  Amelia Racer: confirmed (seats were available at check time)
  Ben Racer: confirmed (seats were available at check time)
confirmed bookings stored on a 1-seat flight: 2
```

With the flag (the seat survives):

```text
mode: WITH transaction
  Amelia Racer: confirmed (seats were available at check time)
  Ben Racer: rejected (SQLITE_BUSY: database is locked)
confirmed bookings stored on a 1-seat flight: 1
```

Exact rejection messages can vary slightly with timing; what stays constant is
the stored count: 2 without the transaction, 1 with it.

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| Race reproduction | Script cannot run both racers | Promise.all runs both racers against the 1-seat flight | Script reproduces the overbooking outcome and prints per-racer results |
| Transaction correctness | Transaction wraps nothing or everything | Check and insert share one transaction | Transaction is scoped exactly like the real handler and reverses the outcome |
| SQLite pool insight | No mention of SQLite | Notes SQLite serializes writers | Explains pool behavior for file and in-memory databases and the BUSY error |
| Explanation quality | Restates the output | Explains the check-then-act gap | Explains TOCTOU plus how the API surfaces conflicts to real callers |

**Stretch Goals.** Start three racers instead of two and describe the
outcomes. Add a retry with backoff around the `SQLITE_BUSY` loser and decide
whether retrying a booking is safe (hint: the insert is not idempotent —
think about what a retry could double-book). Then read
`app/src/db/sequelize.ts` and explain why the in-memory configuration caps
the pool at one connection.

**Worked Solution.**

```ts
// labs/lab4-transaction-drill.ts — run from the app folder:
//   npx tsx labs/lab4-transaction-drill.ts        (no transaction)
//   npx tsx labs/lab4-transaction-drill.ts --tx   (with transaction)
import { randomUUID } from 'node:crypto';
import { rmSync } from 'node:fs';
import type { Transaction } from 'sequelize';
import { createSequelize } from '../src/db/sequelize.js';
import { runMigrations } from '../src/db/migrate.js';
import { initModels } from '../src/models/index.js';
import type { AeroDeskModels } from '../src/models/index.js';

const USE_TRANSACTION = process.argv.includes('--tx');
const DB_FILE = './data/lab4-race.db';
rmSync(DB_FILE, { force: true });

const CAPACITY = 1;
const PRICE_CENTS = 12345;

const sequelize = createSequelize({ storage: DB_FILE });
await runMigrations(sequelize);
const models: AeroDeskModels = initModels(sequelize);

const buyer = await models.User.create({
  email: 'race.day@example.com',
  passwordHash: '$2a$10$abcdefghijklmnopqrstuv',
  firstName: 'Race',
  lastName: 'Day',
});

function letters(count: number): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let out = '';
  for (let i = 0; i < count; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

// One flight on a one-seat airplane, departing next week.
const airline = await models.Airline.create({
  name: `Race Air ${randomUUID().slice(0, 8)}`,
  code: letters(2),
  country: 'Singapore',
});
const departureAirport = await models.Airport.create({
  code: letters(3),
  name: `Racefield Alpha ${randomUUID().slice(0, 4)}`,
  city: 'Alpha',
  country: 'Race',
});
const arrivalAirport = await models.Airport.create({
  code: letters(3),
  name: `Racefield Beta ${randomUUID().slice(0, 4)}`,
  city: 'Beta',
  country: 'Race',
});
const airplane = await models.Airplane.create({
  modelNumber: `Racer-${randomUUID().slice(0, 6)}`,
  capacity: CAPACITY,
  rangeKm: 1000,
});
const flight = await models.Flight.create({
  flightNumber: `RA${Math.floor(Math.random() * 9000 + 1000)}`,
  airlineId: airline.id,
  departureAirportId: departureAirport.id,
  arrivalAirportId: arrivalAirport.id,
  airplaneId: airplane.id,
  departureTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  arrivalTime: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
  priceCents: PRICE_CENTS,
});

interface Attempt {
  passenger: string;
  outcome: 'confirmed' | 'rejected';
  reason: string;
}

/** The app's capacity logic: sum confirmed seats, compare, insert. */
async function attemptBooking(
  flightId: string,
  userId: string,
  passenger: string,
): Promise<Attempt> {
  try {
    const reserve = async (t?: Transaction): Promise<void> => {
      const seatsTaken =
        (await models.Booking.sum('seats', {
          where: { flightId, status: 'confirmed' },
          transaction: t,
        })) ?? 0;

      if (seatsTaken + 1 > CAPACITY) {
        throw new Error(`Not enough seats: ${Math.max(0, CAPACITY - seatsTaken)} remaining`);
      }

      await models.Booking.create(
        {
          bookingRef: `AD-${randomUUID().replaceAll('-', '').slice(0, 8).toUpperCase()}`,
          userId,
          flightId,
          passengerName: passenger,
          seats: 1,
          seatClass: 'economy',
          totalPriceCents: PRICE_CENTS,
        },
        t ? { transaction: t } : {},
      );
    };

    if (USE_TRANSACTION) {
      await models.sequelize.transaction(async (t) => reserve(t));
    } else {
      await reserve();
    }
    return { passenger, outcome: 'confirmed', reason: 'seats were available at check time' };
  } catch (err) {
    return { passenger, outcome: 'rejected', reason: (err as Error).message };
  }
}

const results = await Promise.all([
  attemptBooking(flight.id, buyer.id, 'Amelia Racer'),
  attemptBooking(flight.id, buyer.id, 'Ben Racer'),
]);

const storedBookings = await models.Booking.count({
  where: { flightId: flight.id, status: 'confirmed' },
});

console.log(`mode: ${USE_TRANSACTION ? 'WITH transaction' : 'WITHOUT transaction'}`);
for (const attempt of results) {
  console.log(`  ${attempt.passenger}: ${attempt.outcome} (${attempt.reason})`);
}
console.log(`confirmed bookings stored on a ${CAPACITY}-seat flight: ${storedBookings}`);

await sequelize.close();
```

Without a transaction, each racer's SUM and INSERT are separate database
round-trips, so both racers can read `seatsTaken = 0` before either insert
lands — the check-then-act gap — and both inserts commit: two bookings on a
one-seat plane. With the transaction, each racer's read and write are one
atomic unit, and SQLite — which serializes writers at the database level —
lets exactly one through; the loser fails with a driver-level
`SQLITE_BUSY: database is locked` error. The end state, one booking, is what
matters; how the loser is told differs by database. On the file-backed SQLite
used here, the connection pool (default maximum 5) opens several connections,
so the writers truly contend; on in-memory SQLite the app caps the pool at 1
connection (see `createSequelize`), which serializes everything through a
single pipe and prevents a second connection from opening a different empty
database.

> Pitfall Trap — "It passed my test, so it cannot race". Tests usually run
> requests one after another, so the gap never opens and the bug stays
> invisible. The symptom appears under real concurrency: capacity exceeded by
> one, twice a year. The fix is the one used here and in the real handler —
> wrap the read and the write in a single transaction, and take a `FOR UPDATE`
> row lock on databases that support it.

---

## Lab 5 — Schema Hardening

**Part 04, Chapter 5.**

**Objective.** What: tighten `bookingCreateSchema` with per-cabin-class seat
limits (economy at most 6, business at most 2) and a forbidden placeholder
passenger name, then prove the 400s with Vitest. Why: schema-level rules stop
bad payloads before handlers and databases ever see them. When: any time a
business rule belongs to the shape of a request. How: edit the Zod schema,
add one integration spec, and run the whole suite to prove nothing else
broke.

**Prerequisites.** Lab environment installed; Chapter 5 read; you have read
`app/src/schemas/booking.ts` and `app/src/middleware/validate.ts`.

**Estimated time.** 45 minutes.

**Setup.** Keep the original `bookingCreateSchema` open in one window; you
will replace it and can restore from the Worked Solution's "before" notes.

**Steps.**

1. Add an exported `SEAT_CLASS_LIMITS` constant: `{ economy: 6, business: 2 }`.
2. Rework `bookingCreateSchema`: keep `seats: z.number().int().min(1).max(6).default(1)`
   exactly as it is, add a `.refine` on `passengerName` rejecting the
   placeholder value `test` (case-insensitive), and add an object-level
   `.refine` enforcing `seats <= SEAT_CLASS_LIMITS[seatClass]` with
   `path: ['seats']`.
3. Write `app/tests/booking-schema.spec.ts` with five cases: 7 economy seats
   rejected at the schema level; 6 economy seats still valid; 3 business
   rejected but 2 accepted; the name `Test` rejected; and one integration
   call through `POST /api/v1/bookings` proving the 400 envelope lists both
   offending paths.
4. Run the new spec: `npx vitest run tests/booking-schema.spec.ts`.
5. Run the entire suite: `npm --prefix app test`. All pre-existing tests must
   still pass — especially the invalid-payload test in `bookings.spec.ts`,
   which relies on the field-level `max(6)` you kept in step 2.
6. Explain (in the Answer Key you self-check against) why an object-level
   refine does not run when the inner object already has field errors, and
   why keeping `.max(6)` on `seats` keeps the old test green.

**Expected Output.**

```text
 ✓ tests/booking-schema.spec.ts (5 tests)
 Test Files  1 passed (1)
      Tests  5 passed (5)
```

and, after step 5, the full suite passes with the same 45 original tests plus
your 5 new ones.

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| Schema design | Caps hardcoded in the refine | Per-class limits in a named constant | Constant exported, object-level refine targets the seats path |
| Placeholder rule | Rejects exact lowercase test only | Case-insensitive comparison | Correct and justified: trimmed names, min/max preserved alongside |
| Test coverage | One happy-path test | All five required cases | All five pass and the integration case asserts both offending paths |
| Regression safety | Old suite breaks | Old suite passes | Can explain why keeping max(6) preserves the legacy invalid-payload test |

**Stretch Goals.** Reject placeholder names shaped like `test 1` or `xxx` with
a regex you design, and document the tradeoff of false positives. Add a
`SEAT_CLASS_LIMITS`-aware error message that names the class in the issue text.
Sketch (tests only) how the limit table would change if AeroDesk added a
premium cabin.

**Worked Solution.**

The complete replacement for `app/src/schemas/booking.ts`:

```ts
import { z } from 'zod';
import { pageField, pageSizeField } from './common.js';

/** Maximum bookable seats per cabin class. */
export const SEAT_CLASS_LIMITS = {
  economy: 6,
  business: 2,
} as const;

export const bookingCreateSchema = z
  .object({
    flightId: z.string().uuid('flightId must be a UUID'),
    passengerName: z
      .string()
      .trim()
      .min(2)
      .max(120)
      .refine((name) => name.toLowerCase() !== 'test', {
        message: 'passengerName must not be a placeholder value',
      }),
    seats: z.number().int().min(1).max(6).default(1),
    seatClass: z.enum(['economy', 'business']).default('economy'),
  })
  .refine((booking) => booking.seats <= SEAT_CLASS_LIMITS[booking.seatClass], {
    message: 'seats exceed the maximum for this cabin class',
    path: ['seats'],
  });

export const bookingListQuerySchema = z.object({
  status: z.enum(['confirmed', 'cancelled']).optional(),
  page: pageField,
  pageSize: pageSizeField,
});

export type BookingCreateInput = z.infer<typeof bookingCreateSchema>;
```

The new spec, `app/tests/booking-schema.spec.ts`:

```ts
import supertest from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  buildTestApp,
  closeTestApp,
  login,
  bearer,
  TEST_TRAVELER,
  type TestContext,
} from './helpers.js';
import { bookingCreateSchema } from '../src/schemas/booking.js';

describe('hardened booking schema', () => {
  let ctx: TestContext;
  let travelerToken: string;

  beforeAll(async () => {
    ctx = await buildTestApp();
    travelerToken = await login(ctx.app, TEST_TRAVELER);
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('rejects 7 economy seats with an issue on the seats path', () => {
    const parsed = bookingCreateSchema.safeParse({
      flightId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      passengerName: 'Ada Lovelace',
      seats: 7,
      seatClass: 'economy',
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) throw new Error('expected the schema to reject 7 economy seats');
    expect(parsed.error.issues[0].path).toContain('seats');
  });

  it('still allows 6 economy seats', () => {
    const parsed = bookingCreateSchema.safeParse({
      flightId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      passengerName: 'Ada Lovelace',
      seats: 6,
      seatClass: 'economy',
    });
    expect(parsed.success).toBe(true);
    if (!parsed.success) throw new Error('expected 6 economy seats to be valid');
    expect(parsed.data.seats).toBe(6);
  });

  it('rejects 3 business seats but allows 2', () => {
    const three = bookingCreateSchema.safeParse({
      flightId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      passengerName: 'Ada Lovelace',
      seats: 3,
      seatClass: 'business',
    });
    expect(three.success).toBe(false);
    if (three.success) throw new Error('expected 3 business seats to be rejected');
    expect(three.error.issues[0].path).toContain('seats');

    const two = bookingCreateSchema.safeParse({
      flightId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      passengerName: 'Ada Lovelace',
      seats: 2,
      seatClass: 'business',
    });
    expect(two.success).toBe(true);
  });

  it('rejects the placeholder passenger name "test"', () => {
    const parsed = bookingCreateSchema.safeParse({
      flightId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
      passengerName: 'Test',
      seats: 1,
    });
    expect(parsed.success).toBe(false);
    if (parsed.success) throw new Error('expected the placeholder name to be rejected');
    expect(parsed.error.issues[0].path).toContain('passengerName');
  });

  it('POST /api/v1/bookings answers 400 with field-level details', async () => {
    const res = await supertest(ctx.app)
      .post('/api/v1/bookings')
      .set(bearer(travelerToken))
      .send({
        flightId: '3f2504e0-4f89-41d3-9a0c-0305e82c3301',
        passengerName: 'Test',
        seats: 7,
        seatClass: 'economy',
      });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('validation_error');
    const paths = res.body.error.details.map((issue: { path: string }) => issue.path);
    expect(paths).toContain('seats');
    expect(paths).toContain('passengerName');
  });
});
```

The integration case needs no real flight: validation middleware rejects the
payload before the handler runs, so the random UUID never reaches the
database, and the 400 envelope arrives with `details` listing both
`passengerName` and `seats`.

> Key Concept — Defense in depth for limits. The absolute ceiling (6 seats)
> lives on the field; the class-aware ceiling lives on the object; the model
> keeps `validate: { min: 1, max: 6 }` as the last line of defense. Three
> layers, one rule, each catching what an earlier layer might miss.

---

## Lab 6 — The Auth Gauntlet

**Part 04, Chapter 6.**

**Objective.** What: one Vitest spec that walks a token through registration,
login, identity, tampering, and role checks. Why: JWT (JSON Web Token)
authentication and RBAC (role-based access control) are only real once you
have watched a tampered token die with 401 and a customer bounce off an admin
endpoint with 403. When: whenever you add or protect endpoints. How: mirror
the patterns in `tests/auth.spec.ts` against the seeded app.

**Prerequisites.** Lab environment installed; Chapter 6 read; Lab 5's spec
file structure familiar. Labs 2 and 5 give you the envelope vocabulary this
lab leans on.

**Estimated time.** 40 minutes.

**Setup.** No server needed: the spec boots its own app on an in-memory
database via `buildTestApp()` from `tests/helpers.ts`.

Why these six gates and not fewer: registration and login prove identity is
issued by the server; the `/me` call proves the token carries that identity
back; the missing-header and tampered-token gates prove rejection happens at
the door, before any database work; and the 403 and admin gates prove the role
wall stands between identity and permission. A suite that only checks
happy-path login would keep passing while every wall behind it quietly fell
down.

**Steps.**

1. Create `app/tests/lab6-auth-gauntlet.spec.ts` following the import block
   from the Worked Solution.
2. Implement the six gates in order: register (201, customer role, JWT with
   three dot-separated segments), login plus `GET /me` (200, no
   `passwordHash` in the response), missing Authorization header (401),
   tampered token (401), customer hitting an admin-only endpoint (403), and
   admin passing the same kind of endpoint (200).
3. Run the spec: `npx vitest run tests/lab6-auth-gauntlet.spec.ts`.
4. For the tamper gate, explain in one comment what actually fails — the
   signature check, not the decoding.
5. For the 403 gate, use `POST /api/v1/flights` with an empty body as the
   admin endpoint, and note why `requireRole('admin')` answers forbidden
   before validation ever runs.

**Expected Output.**

```text
 ✓ tests/lab6-auth-gauntlet.spec.ts (6 tests) 
 Test Files  1 passed (1)
      Tests  6 passed (6)
```

Runtime is about two seconds on a laptop; the in-memory database does the
heavy lifting and nothing touches disk.

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| Gauntlet coverage | Two or three gates | All six gates present | All six pass with envelope code assertions, not just status codes |
| Token handling | Tamper test flakes or skips | Tamper flips the last characters and expects 401 | Explains the HMAC signature failure and why /me rejects before any lookup |
| Role checks | Only tests the happy path | Customer blocked with 403 on an admin endpoint | Contrasts 401 and 403 semantics and the middleware order |
| Spec hygiene | One giant test function | Separate its per gate | beforeAll/afterAll lifecycle mirrors the house helpers pattern |

**Stretch Goals.** Prove the two-logins-same-message property: unknown email
and wrong password must return identical error envelopes (the anti-enumeration
rule from Chapter 6). Add a gate that sends `Authorization: Bearer` with no
token at all and predict the status before running. Then explain in one line
why the rate limiter on the auth router never fired during the gauntlet.

**Worked Solution.**

```ts
// tests/lab6-auth-gauntlet.spec.ts
import supertest from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  buildTestApp,
  closeTestApp,
  login,
  bearer,
  TEST_ADMIN,
  TEST_TRAVELER,
  type TestContext,
} from './helpers.js';

describe('auth gauntlet: register, login, identity, tamper, roles', () => {
  let ctx: TestContext;

  beforeAll(async () => {
    ctx = await buildTestApp();
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('registers a new traveler and returns a JWT-shaped token', async () => {
    const res = await supertest(ctx.app)
      .post('/api/v1/auth/register')
      .send({
        email: 'gauntlet.rider@example.com',
        password: 'Gauntlet-Pass-77',
        firstName: 'Gail',
        lastName: 'Gauntlet',
      });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('customer');
    expect(res.body.user.email).toBe('gauntlet.rider@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(res.body.token.split('.')).toHaveLength(3);
  });

  it('logs in and reads /me with the fresh token', async () => {
    const token = await login(ctx.app, {
      email: 'gauntlet.rider@example.com',
      password: 'Gauntlet-Pass-77',
    });
    const res = await supertest(ctx.app).get('/api/v1/auth/me').set(bearer(token));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('gauntlet.rider@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
  });

  it('rejects a missing Authorization header with 401', async () => {
    const res = await supertest(ctx.app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  it('rejects a tampered token with 401', async () => {
    const token = await login(ctx.app, TEST_TRAVELER);
    const tampered = `${token.slice(0, -3)}abc`;
    const res = await supertest(ctx.app).get('/api/v1/auth/me').set(bearer(tampered));
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthorized');
  });

  it('forbids a customer from calling an admin-only endpoint with 403', async () => {
    const travelerToken = await login(ctx.app, TEST_TRAVELER);
    const res = await supertest(ctx.app)
      .post('/api/v1/flights')
      .set(bearer(travelerToken))
      .send({});
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('forbidden');
  });

  it('lets the admin through the same endpoint with 200', async () => {
    const adminToken = await login(ctx.app, TEST_ADMIN);
    const res = await supertest(ctx.app).get('/api/v1/bookings').set(bearer(adminToken));
    expect(res.status).toBe(200);
    expect(res.body.pagination).toBeTruthy();
  });
});
```

Four checks happen inside `verifyToken` before any handler runs, and the
tampered gate fails the first of them: the HMAC signature (was this token
signed with our secret, unmodified), then the issuer claim, the expiry
timestamp, and the shape of the role claim. Any failure lands in the same
catch and the same 401 envelope. The `/me` gate re-reads the user from the
database rather than trusting the token's payload for display data, so a
deleted account answers 404 even while its token is technically unexpired — a
distinction worth remembering when you design logout. The lab's six gates map
one-to-one onto the middleware chain: `requireAuth` owns the first four,
`requireRole` owns the fifth, and the route handler owns none of it. Keep the
gauntlet file when you add new endpoints; every new route earns its own gate
eventually.

---

## Lab 7 — The CRUD Test Suite

**Part 05, Chapter 7.**

**Objective.** What: a full Vitest CRUD suite for airlines — list pagination,
admin create, duplicate conflict, authorization walls, and the delete guard.
Why: CRUD is where integration tests pay their rent; the airlines router is
small enough to cover completely in one file. When: before touching any
router, write (or at least sketch) this suite. How: mirror the structure of
`tests/flights.spec.ts` against the airlines endpoints.

**Prerequisites.** Labs 5–6 completed; Chapter 7 read; you have skimmed
`app/src/routes/airlines.ts` and `tests/flights.spec.ts`.

**Estimated time.** 60 minutes.

**Setup.** Same as Lab 6 — `buildTestApp()` gives you a migrated, seeded,
in-memory app per test file. If Lab 6's spec exists, run the two together with
`npx vitest run tests/lab6-auth-gauntlet.spec.ts tests/lab7-airlines.spec.ts`
and note that the files share nothing but the helpers — each keeps its own
database.

**Steps.**

1. Create `app/tests/lab7-airlines.spec.ts`. In `beforeAll`, build the app and
   log in as both the seeded admin and the seeded traveler.
2. Write the pagination gate: `GET /api/v1/airlines?page=1&pageSize=2` must
   return exactly 2 rows and a pagination envelope of
   `{ page: 1, pageSize: 2, total: 3, totalPages: 2 }` (three seeded airlines
   — illustrative sample data).
3. Write the create gates: admin create returns 201 with the code and a slug
   derived from the name; a duplicate code then collides into 409 `conflict`.
4. Write the authorization gates: no token is 401 `unauthorized`; a customer
   token is 403 `forbidden`.
5. Write the delete guards: deleting SkyLine (SL), which still has flights,
   is 409 with `details.flights` greater than zero; deleting the airline you
   created in step 3 (no flights attached) is 204, and a follow-up GET is 404.
6. Run the suite, then the whole battery (`npm --prefix app test`) to confirm
   the full file passes alongside the originals.

**Expected Output.**

```text
 ✓ tests/lab7-airlines.spec.ts (6 tests)
 Test Files  1 passed (1)
      Tests  6 passed (6)
```

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| CRUD coverage | Tests only reads | Reads and creates covered | Full cycle including update-safe delete flow and follow-up 404 |
| Envelope assertions | Checks status codes only | Asserts pagination and data fields | Asserts error codes and details (flights count) on conflict paths |
| Authorization realism | Skips auth cases | 401 and 403 asserted | Anonymous, customer, and admin all exercised against the same endpoint |
| Deterministic setup | Tests depend on order | Shared beforeAll state, isolated file | Fresh in-memory database per run and explicit seeded-fixture lookups |

**Stretch Goals.** Add the PUT path: rename Workbook Wings and assert both
`name` and `slug` change. Add a case proving a malformed code (`toolong`)
fails validation with 400 `validation_error` and a `code` path in the details.

**Worked Solution.**

```ts
// tests/lab7-airlines.spec.ts
import supertest from 'supertest';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  buildTestApp,
  closeTestApp,
  login,
  bearer,
  TEST_ADMIN,
  TEST_TRAVELER,
  type TestContext,
} from './helpers.js';

describe('airlines CRUD: pagination, authorization, delete guard', () => {
  let ctx: TestContext;
  let adminToken: string;
  let travelerToken: string;

  beforeAll(async () => {
    ctx = await buildTestApp();
    adminToken = await login(ctx.app, TEST_ADMIN);
    travelerToken = await login(ctx.app, TEST_TRAVELER);
  });

  afterAll(async () => {
    await closeTestApp(ctx);
  });

  it('lists airlines with the pagination envelope', async () => {
    const res = await supertest(ctx.app).get('/api/v1/airlines?page=1&pageSize=2');
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({ page: 1, pageSize: 2, total: 3, totalPages: 2 });
    for (const airline of res.body.data) {
      expect(airline).toHaveProperty('code');
      expect(airline).toHaveProperty('slug');
    }
  });

  it('creates an airline as admin (201) and rejects duplicate codes with 409', async () => {
    const create = await supertest(ctx.app)
      .post('/api/v1/airlines')
      .set(bearer(adminToken))
      .send({ name: 'Workbook Wings', code: 'WW', country: 'Singapore' });
    expect(create.status).toBe(201);
    expect(create.body.data.code).toBe('WW');
    expect(create.body.data.slug).toBe('workbook-wings');

    const duplicate = await supertest(ctx.app)
      .post('/api/v1/airlines')
      .set(bearer(adminToken))
      .send({ name: 'Workbook Wings Two', code: 'WW', country: 'Singapore' });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('conflict');
  });

  it('requires authentication (401) and the admin role (403) to create', async () => {
    const anonymous = await supertest(ctx.app)
      .post('/api/v1/airlines')
      .send({ name: 'No Auth Air', code: 'NA', country: 'Nowhere' });
    expect(anonymous.status).toBe(401);
    expect(anonymous.body.error.code).toBe('unauthorized');

    const traveler = await supertest(ctx.app)
      .post('/api/v1/airlines')
      .set(bearer(travelerToken))
      .send({ name: 'Traveler Air', code: 'TA', country: 'Nowhere' });
    expect(traveler.status).toBe(403);
    expect(traveler.body.error.code).toBe('forbidden');
  });

  it('blocks deleting an airline that still has flights attached (409)', async () => {
    const list = await supertest(ctx.app).get('/api/v1/airlines?pageSize=100');
    const skyLine = list.body.data.find((a: { code: string }) => a.code === 'SL');
    expect(skyLine).toBeTruthy();

    const res = await supertest(ctx.app)
      .delete(`/api/v1/airlines/${skyLine.id}`)
      .set(bearer(adminToken));
    expect(res.status).toBe(409);
    expect(res.body.error.details.flights).toBeGreaterThan(0);
  });

  it('deletes a flightless airline (204) and serves 404 afterwards', async () => {
    const list = await supertest(ctx.app).get('/api/v1/airlines?pageSize=100');
    const workbookWings = list.body.data.find((a: { code: string }) => a.code === 'WW');
    expect(workbookWings).toBeTruthy();

    const del = await supertest(ctx.app)
      .delete(`/api/v1/airlines/${workbookWings.id}`)
      .set(bearer(adminToken));
    expect(del.status).toBe(204);

    const after = await supertest(ctx.app).get(`/api/v1/airlines/${workbookWings.id}`);
    expect(after.status).toBe(404);
    expect(after.body.error.code).toBe('not_found');
  });
});
```

Two quiet details in this suite repay attention. The slug assertion
(`workbook-wings`) exercises the `beforeValidate` hook on the Airline model,
so the test proves hook behavior and route behavior in one line. And the
delete-guard assertions read `details.flights`, exercising the contract that
error details are machine-readable — the difference between an error a client
can act on and one it can only display.

> Pitfall Trap — "Ordered tests". If one test creates the airline another
> deletes, the file only passes in sequence. Keep each test's setup inside the
> test (look up the fixture it needs), so vitest can run tests in any order
> and the file survives a single test being filtered with `-t`.

---

## Lab 8 — Production Dress Rehearsal

**Part 06, Chapter 8.**

**Objective.** What: configure the API through a complete env file, boot it,
read its pino structured logs, and shut it down gracefully with SIGINT. Why:
config discipline, structured logging, and graceful shutdown are the three
habits that separate a demo from a service. When: before every deployment,
and in every incident postmortem. How: write the env file, boot, observe,
kill, and then write the shutdown sequence from memory.

**Prerequisites.** Lab environment installed; Chapter 8 read; all earlier
labs completed.

**Estimated time.** 45 minutes.

**Setup.** Replace `app/.env` with the full production-dress version from the
Worked Solution. Keep `NODE_ENV=development` — the env validation only
demands a strong JWT secret in production, but we set a strong one anyway as
a matter of habit.

**Steps.**

1. Write the env file from the Worked Solution. Generate your own JWT_SECRET
   (at least 32 characters) rather than copying the sample — for example with
   `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
2. Boot: `cd app && npx tsx watch --env-file=.env src/server.ts`. Capture the
   boot log lines in order.
3. Drive some traffic: curl the health endpoint, the stats overview, and a
   nonsense path for a 404. Note the `requestId`, `statusCode`, and
   `durationMs` fields pino emits per request, and that `X-Request-Id` comes
   back in the response headers (curl with `-i` to see it).
4. Send SIGINT — press Ctrl-C in the terminal running the server — and record
   the shutdown log lines in order.
5. From memory, write the shutdown sequence as five numbered steps (what the
   signal handler does, in order). Compare with the Worked Solution.
6. Restore your everyday `.env` or keep this one; both boot cleanly.

**Expected Output.** (illustrative — timestamps and request ids differ every
run)

```text
{"level":30,"time":"2026-12-28T10:00:00.000Z","dialect":"sqlite","msg":"database connected"}
{"level":30,"time":"2026-12-28T10:00:00.010Z","migration":"001-create-reference-tables","durationMs":15,"msg":"migration applied"}
{"level":30,"time":"2026-12-28T10:00:00.020Z","migration":"002-create-flights","durationMs":9,"msg":"migration applied"}
{"level":30,"time":"2026-12-28T10:00:00.025Z","migration":"003-create-users","durationMs":2,"msg":"migration applied"}
{"level":30,"time":"2026-12-28T10:00:00.028Z","migration":"004-create-bookings","durationMs":3,"msg":"migration applied"}
{"level":30,"time":"2026-12-28T10:00:00.240Z","airlines":3,"airports":9,"flights":18,"users":2,"bookings":4,"msg":"seed complete"}
{"level":30,"time":"2026-12-28T10:00:00.250Z","port":4000,"nodeEnv":"development","msg":"aerodesk-api listening"}
{"level":30,"time":"2026-12-28T10:00:05.110Z","requestId":"dad438fe-1df6-40e2-ad4f-18e63ae0b060","method":"GET","url":"/api/v1/health","statusCode":200,"durationMs":4.11,"msg":"request"}
{"level":30,"time":"2026-12-28T10:00:09.381Z","requestId":"205a99dd-1302-4f6d-a81f-499f47190c88","method":"GET","url":"/api/v1/nonsense","statusCode":404,"durationMs":0.57,"msg":"request"}
{"level":30,"time":"2026-12-28T10:00:20.000Z","signal":"SIGINT","msg":"graceful shutdown started"}
{"level":30,"time":"2026-12-28T10:00:20.010Z","msg":"shutdown complete"}
```

What each log line tells you:

| Log line | Phase | Responsible file |
| --- | --- | --- |
| database connected | Connection established | db/sequelize.ts, server.ts |
| migration applied (x4) | Schema brought up to date | db/migrate.ts, db/migrations/*.ts |
| seed complete | Idempotent sample data loaded | db/seed.ts |
| aerodesk-api listening | HTTP server accepting traffic | server.ts, app.ts |
| request (one per request) | Structured access log with requestId and durationMs | middleware/context.ts |
| graceful shutdown started | Signal received, draining begins | server.ts |
| shutdown complete | Pool closed, exit code 0 | server.ts |

**Rubric.**

| Criterion | Emerging (1) | Proficient (2) | Exemplary (3) |
| --- | --- | --- | --- |
| Env configuration | Values pasted blindly | Complete file, strong secret generated | Can explain every key and which env.ts rule enforces it |
| Log interpretation | Reads only the last line | Identifies boot phases and request fields | Correlates two requests by requestId and knows where the 404 came from |
| Shutdown ordering | Kills the process and moves on | Recites close server, then close database | Explains the guard flag, the force-exit timer, and unhandledRejection handling |
| Secret hygiene | Secret committed or reused | Secret generated locally, kept out of git | Knows why env.ts refuses the development default in production |

**Stretch Goals.** Set `LOG_LEVEL=error`, rerun, and explain which log lines
disappeared and why the request lines went quiet. Add an inbound
`X-Request-Id` header to a curl call and verify the server reuses it instead
of minting a new one. Start a long-running request, send SIGINT mid-flight,
and describe what a real deployment must decide about in-flight work.

**Worked Solution.**

The complete `app/.env` for the dress rehearsal:

```bash
NODE_ENV=development
PORT=4000
DB_STORAGE=./data/aerodesk.db
JWT_SECRET=8f3c1d9a47b2e6f05a8c3d7e1b9f4a2c6d8e0b3a5c7d9f1e
JWT_TTL_HOURS=12
LOG_LEVEL=info
CORS_ORIGIN=*
AUTO_MIGRATE=true
SEED_ON_BOOT=true
SEED_ADMIN_EMAIL=admin@aerodesk.example
SEED_ADMIN_PASSWORD=ChangeMe-Admin-2026
```

Boot and traffic commands:

```bash
cd app
npx tsx watch --env-file=.env src/server.ts
curl -s http://localhost:4000/api/v1/health
curl -s http://localhost:4000/api/v1/stats/overview
curl -s http://localhost:4000/api/v1/nonsense
curl -si http://localhost:4000/api/v1/health | grep -i x-request-id
```

Then press Ctrl-C in the server terminal. The shutdown sequence, as
`server.ts` implements it:

1. The process receives SIGINT (Ctrl-C) or SIGTERM; the registered handler
   fires and a `shuttingDown` guard flag makes duplicate signals no-ops.
2. It logs `graceful shutdown started` with the signal name.
3. `server.close()` stops accepting new connections and waits for in-flight
   requests to finish — no new work starts, nothing in progress is cut off.
4. In the close callback, `sequelize.close()` releases the connection pool
   cleanly, then `shutdown complete` is logged and the process exits with
   code 0.
5. A force-exit timer (10 seconds, `unref`ed so it never keeps the process
   alive on its own) guards against a hung close — for example a keep-alive
   client that never disconnects — and exits with code 1 if the graceful path
   stalls. A separate `unhandledRejection` handler logs the reason so an
   escaped promise rejection cannot die silently.

pino (the structured logger in `lib/logger.ts`) writes one JSON object per
line to stdout, so a log aggregator can index `requestId`, `statusCode`, and
`durationMs` without parsing prose, and it redacts anything shaped like a
password or an Authorization header.

> Key Concept — Graceful shutdown. The goal is zero dropped work: stop
> accepting new requests, let running ones finish, close the database pool,
> then exit. Load balancers need this too — they keep sending traffic until
> you actually stop listening, which is exactly what `server.close()` signals.

---

## Debugging Challenges

Each challenge shows a short, realistic snippet from a route file. Diagnose
before you read the Answer Keys: what does the client see, what does the
server do, and what is the minimal fix?

### Challenge 1 — The response that answered too soon

```ts
// routes/flights.ts — someone "simplified" the detail endpoint
router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
  const { id } = getValidated<{ id: string }>(req, 'params');
  const flight = models.Flight.findByPk(id, { include: baseInclude() });
  res.json({ data: flight });
});
```

No error is thrown. The status is 200. Something is deeply wrong anyway.

### Challenge 2 — The alias that worked somewhere else

```ts
// routes/airports.ts — a new departures-board endpoint
router.get('/:id/departures', async (req, res) => {
  const airport = await models.Airport.findByPk(req.params.id, {
    include: [{ model: models.Flight, as: 'flights' }],
  });
  if (!airport) {
    throw ApiError.notFound('Airport not found');
  }
  res.json({ data: airport.get({ plain: true }).flights });
});
```

The same include line works verbatim in the airlines router. Here it does not.

### Challenge 3 — Validation after the reply

```ts
// routes/flights.ts — a "faster" status patch
router.patch('/:id/status', async (req, res) => {
  const flight = await models.Flight.findByPk(req.params.id);
  if (!flight) {
    throw ApiError.notFound('Flight not found');
  }
  res.json({ data: flight });
  const { status } = flightStatusSchema.parse(req.body);
  flight.status = status;
  await flight.save();
});
```

The client is happy. The operations team is not.

---

## Answer Keys

### Lab 1 — Key

The correct prediction is `A, B, E, C, C2, D`, and the expected output in the
lab matches it. The answers to the compare-and-explain steps:

- Why A, B, and E first: they are synchronous statements on the call stack.
  The loop before B is pure computation (total=6) that never yields, so no
  callback can jump ahead of it.
- Why C precedes C2: both are microtasks (callbacks that run after the current
  synchronous work and before the next macrotask), and the microtask queue is
  first-in-first-out. `Promise.resolve().then` enqueued first, so it prints
  first.
- Why D is last: a `setTimeout` scheduled with a 0 ms delay enqueues a macrotask on the callback
  queue with a minimum delay of one event-loop turn. A 0 ms timer is a floor,
  not a teleport.
- Why the order never varies: every queue decision here is deterministic. No
  I/O, no wall-clock races. Determinism is what makes this a good mental model
  exercise.
- The three runs answer: identical every time — the runtime is not choosing
  randomly; the queues are strictly ordered.

If your prediction was `A, C, D, B, E` — the most common wrong answer — the two
mistakes worth naming are assuming timers beat promises (they do not; the
microtask queue always drains first) and assuming synchronous work interleaves
with callbacks (it cannot; the call stack never yields mid-run). If you
predicted `A, B, C, D, E`, you treated the microtask queue and the callback
queue as one queue; keep the two names separate in your head and Chapter 1's
diagrams will click. This ordering is the runtime's contract, not an
implementation detail — which is why the same script prints the same lines on
every conforming Node.js 22 installation you will ever run it on.

### Lab 2 — Key

- Why the route must sit above `GET /:id`: Express matches top-down, first
  match wins. Below it, `autocomplete` would be captured as an id and rejected
  by the UUID check with a confusing 400.
- Why the 400 envelope carries `details` as an array: `validate()` converts
  every Zod issue into `{ path, message }` entries, and `errorHandler` passes
  them through unchanged. Field-level details let the client highlight the
  exact input to fix.
- Why the code needle is uppercased: the schema does not force `q` to
  uppercase (users type lowercase), but airport codes are stored uppercase, so
  the handler uppercases the code comparison while leaving city and name
  comparisons natural.
- Why `attributes` is trimmed: autocomplete UIs need four fields. Returning
  whole rows leaks nothing here but teaches a habit: shape responses to the
  consumer, not the table.
- Why no app.ts change was needed: the endpoint lives inside the existing
  airports router, which the `app.use('/api/v1/airports', createAirportsRouter(models))` line already mounts. A
  brand-new resource would need its own `createXRouter` and a new `app.use`
  line.

### Lab 3 — Key

Expected output: `SIN Singapore 8`, `HKG Hong Kong 2`, `KUL Kuala Lumpur 2`
(illustrative sample data). Verification by hand from the seeder: SkyLine
departs SIN eight times (SL101, SL201, SL301, SL401, SL501, SL601, SL701,
SL801); HKG and KUL each depart twice.

- Why the alias matters: Airport joins Flight twice, through
  `departureAirportId` (alias `departures`) and `arrivalAirportId` (alias
  `arrivals`). The alias is the only thing telling Sequelize which foreign key
  to join on; `COUNT(departures.id)` counts departures, not arrivals.
- The wrong-alias failure: with `as: 'flights'` Sequelize throws an
  association error ("alias 'flights' does not exist on Airport") because the
  declaration in `models/index.ts` defines only `departures` and `arrivals`
  for Airport. Airlines and airplanes do have `flights` — hence the
  copy-paste trap.
- Why `subQuery: false`: with a grouped aggregate plus include, Sequelize
  wraps the query in a subquery by default; the outer query then cannot order
  by the aggregate alias. A flat query keeps ORDER BY `departureCount` legal.
- Why the secondary sort: HKG and KUL tie at 2; without `code` ASC the order
  between them is whatever the database returns. Deterministic output is a
  testing requirement, not a style preference.
- Why `limit: 3` is safe here: with a flat grouped query the limit applies to
  the grouped rows — the top three groups — which is exactly the ask.

### Lab 4 — Key

- Without the transaction: both racers read `seatsTaken = 0` before either
  insert lands, both pass the check, both insert. Two confirmed bookings on a
  one-seat flight. The class of bug is time-of-check-to-time-of-use: the
  check was true when it ran and false by the time the write landed.
- With the transaction: read and write become one unit; SQLite serializes
  writers, so the loser hits the database lock and fails with
  `SQLITE_BUSY: database is locked`. Exactly one booking is stored.
- Why the messages differ from the API's 409: the API's handler runs
  sequentially per request through `models.sequelize.transaction`, so the
  second caller reads committed state and gets the clean
  `ApiError.conflict('Not enough seats')` envelope. In this drill two
  racers truly contend, and SQLite surfaces its own lock error. Same protection,
  different messenger. On PostgreSQL the same pattern pairs with a `FOR UPDATE`
  row lock to hold the checked row and deliver your own 409.
- The sqlite pool note: file-backed SQLite opens a pool of connections
  (default maximum 5), so writers really do contend; in-memory SQLite in
  `createSequelize` caps the pool at 1 because a second connection would open
  a different, empty database. Pool shape changes the race's texture, not its
  cure.
- Retries (stretch): retrying a failed booking after `SQLITE_BUSY` is safe
  only if you re-run the whole check inside a fresh transaction — the insert
  itself is not idempotent, so a blind retry could double-book.

### Lab 5 — Key

Parse outcomes you should have observed:

| Payload | Result | Issue path |
| --- | --- | --- |
| 7 economy seats | rejected | seats |
| 6 economy seats | accepted | none |
| 3 business seats | rejected | seats |
| 2 business seats | accepted | none |
| passengerName "Test" | rejected | passengerName |
| defaults only (valid name) | accepted | none |

- Why the object-level refine targets `path: ['seats']`: the payload's fault
  is the seat count, so the client should see the error attached to that field
  even though the rule is cross-field.
- Why `.max(6)` stays on the seats field: two reasons. It keeps the absolute
  ceiling explicit, and it keeps the pre-existing invalid-payload test green:
  that test sends `seats: 99` with an invalid `seatClass`, and Zod skips
  object-level refinements when the inner object already has field errors —
  the field-level `max(6)` is what produces the `seats` issue the test
  asserts.
- Why the integration case needs no real flight: validation middleware runs
  before the handler; a 400 never touches the database, so the random UUID is
  fine.
- Where the rule belongs, long-term: cabin-class seat limits are business
  rules that may change with aircraft fit-out. The schema constant keeps one
  source of truth; the model-level `max: 6` stays as the last-line guarantee.

### Lab 6 — Key

Expected vitest summary: 6 passed. The reasoning answers:

- Register gate: role comes from the server, never the client — the payload
  cannot smuggle `role: 'admin'`. The token's three segments are header,
  payload, signature.
- Tamper gate: flipping the last characters breaks the HMAC signature, not
  the payload encoding. `verifyToken` catches the verification failure and
  throws the same 401 envelope as a missing header — one message for every
  auth failure, no oracle for attackers.
- Missing header gate: `requireAuth` throws `ApiError.unauthorized()` before
  any database access. The 401 costs nothing.
- 403 gate: middleware order is `requireAuth` then `requireRole('admin')`.
  A valid customer token is authenticated (identity known) but not authorized
  (role insufficient) — that distinction is exactly 401 versus 403. Validation
  of the empty body never runs because the role gate rejects first.
- Admin gate: the admin's token passes the same two gates and reaches the
  handler, proving the wall is the role, not the route.

### Lab 7 — Key

Expected vitest summary: 6 passed. The reasoning answers:

- Pagination gate: three seeded airlines (illustrative sample data), page size
  2 — so `total: 3`, `totalPages: 2`, exactly 2 rows on page 1. `buildPagination`
  rounds up and floors `totalPages` at 1 for empty pages.
- Duplicate gate: the airlines router does not pre-check codes; the insert
  hits the unique constraint, Sequelize raises
  `SequelizeUniqueConstraintError`, and the central error handler translates
  it into 409 `conflict` with the offending `fields` in details. The handler
  stayed thin because the handler chain owns error translation.
- Authorization gates: anonymous create is 401 (no identity), customer create
  is 403 (identity, wrong role). Same endpoint, same payload — only the token
  differs.
- Delete guard gate: SkyLine still has flights, so the handler counts them and
  throws `ApiError.conflict` with `details.flights` — the client learns not
  just that it failed but how many children block the delete.
- 204 then 404: a successful delete answers 204 with no body, and the
  follow-up GET proves the row is gone rather than trusting the delete's
  status code alone.

### Lab 8 — Key

- Env file, line by line: `PORT` and `DB_STORAGE` pin where the service
  listens and where SQLite lives; `JWT_SECRET` must be unique per environment
  and at least 16 characters (env.ts enforces the floor, and refuses the
  development default when `NODE_ENV=production`); `JWT_TTL_HOURS` bounds
  token lifetime; `LOG_LEVEL=info` keeps request logs without debug noise;
  `CORS_ORIGIN=*` is fine for labs and belongs on an allowlist in production;
  `AUTO_MIGRATE` and `SEED_ON_BOOT` make first boot self-provisioning;
  `SEED_ADMIN_*` are the course fixtures (illustrative sample data).
- Boot log phases, in order: database connected, four migrations applied with
  durations, seed complete with entity counts, then `aerodesk-api listening`.
  Each line is one JSON object because pino writes structured logs to stdout.
- Request logs: one line per finished request with `requestId`, `method`,
  `url`, `statusCode`, `durationMs`. Two lines sharing a requestId would be
  the same request seen twice; the 404 for `/api/v1/nonsense` comes from
  `notFoundHandler`, still logged like any other request.
- Shutdown sequence (the five steps from the lab, restated): guard flag makes
  repeated signals no-ops; log the start with the signal name; `server.close()`
  stops accepting connections and drains in-flight requests; then
  `sequelize.close()` releases the pool and the process exits 0; the
  `unref`ed 10-second force-exit timer catches a hung close, and the
  `unhandledRejection` handler logs escaped promise failures.
- Why SIGINT matters here: Ctrl-C is SIGINT. In a container, the platform
  sends SIGTERM on redeploy — the same handler covers both, which is why
  `server.ts` registers them together.

### Worksheet Keys

**Table A1 — The layers of AeroDesk (completed)**

| Layer | File(s) under app/src | Its one-sentence responsibility | One thing it must never do |
| --- | --- | --- | --- |
| Routes | routes/*.ts (bookings.ts, flights.ts, airports.ts, airlines.ts, airplanes.ts, auth.ts, stats.ts, health.ts) | Match URLs, wire middleware, and orchestrate model calls into response envelopes | Talk SQL directly or contain validation rules |
| Middleware | middleware/*.ts (auth.ts, validate.ts, context.ts, errorHandler.ts, notFound.ts) | Run cross-cutting concerns in order: identity, validation, request ids, error translation | Contain business logic or query models |
| Schemas | schemas/*.ts (booking.ts, flight.ts, auth.ts, reference.ts, common.ts) | Declare Zod contracts for params, query, and body in one place | Touch the database or HTTP objects |
| Models | models/*.ts plus models/index.ts | Define Sequelize models, associations with aliases, and model-level validations | Know that HTTP exists |
| Database (db) | db/sequelize.ts, db/migrate.ts, db/migrations/*.ts, db/seed.ts | Own the connection, the migration registry, and the idempotent seeder | Handle requests or format responses |
| Library (lib) | lib/errors.ts, lib/logger.ts, lib/tokens.ts | Provide shared primitives: ApiError, pino logger, JWT sign/verify | Import from routes or middleware |
| Config | config/env.ts | Parse and validate every environment variable once, at boot | Hide defaults or hardcode secrets |

**Table A2 — The life of one request (completed)**

| Stage | What happens at this stage | Which file(s) run |
| --- | --- | --- |
| 1. Secure headers | helmet sets hardened HTTP headers and x-powered-by is disabled | app.ts (helmet) |
| 2. Cross-origin + body parsing | CORS policy applied; JSON body parsed with a 1 MB limit | app.ts (cors, express.json) |
| 3. Request identity | An X-Request-Id is minted or honored and the request timer starts | middleware/context.ts |
| 4. Router mount | The URL prefix selects the resource router | app.ts, routes/bookings.ts |
| 5. Authentication | The Bearer token is verified into req.user; role gates run next | middleware/auth.ts, lib/tokens.ts |
| 6. Validation | Zod parses params, query, and body; failures throw the 400 envelope | middleware/validate.ts, schemas/booking.ts |
| 7. Handler + ORM | The capacity check runs inside a transaction; the booking row is created | routes/bookings.ts, models/booking.ts, db/sequelize.ts |
| 8. Response or error | Success returns the data envelope; any throw is translated by the one error handler | middleware/errorHandler.ts, lib/errors.ts |

**Table A3 — The association map (completed)**

| Pair | Relationship and alias(es) | Foreign key column |
| --- | --- | --- |
| Airline to Flight | one-to-many: Airline hasMany as `flights`, Flight belongsTo as `airline` | flights.airlineId |
| Airport to Flight (x2) | one-to-many twice: as `departures` / `departureAirport` and as `arrivals` / `arrivalAirport` | flights.departureAirportId, flights.arrivalAirportId |
| Airplane to Flight | one-to-many: Airplane hasMany as `flights`, Flight belongsTo as `airplane` | flights.airplaneId |
| User to Booking | one-to-many: User hasMany as `bookings`, Booking belongsTo as `user` | bookings.userId |
| Flight to Booking | one-to-many: Flight hasMany as `bookings`, Booking belongsTo as `flight` | bookings.flightId |

**Endpoint Design Worksheet — completed exemplar** (one sensible plan; your
names may differ, the shape should not)

| Method | Path | Purpose | Who may call it | Key validation rules | Success status | Main error cases |
| --- | --- | --- | --- | --- | --- | --- |
| GET | /api/v1/loyalty/me | Show my points balance and recent ledger entries | any authenticated user | pagination query fields (page, pageSize) | 200 | 401 unauthenticated |
| GET | /api/v1/loyalty/transactions | List my ledger, paginated, newest first | any authenticated user | page 1 or more, pageSize 1 to 100 | 200 | 400 invalid pagination; 401 |
| POST | /api/v1/loyalty/redeem | Spend points for a discount voucher on a booking | any authenticated user | points positive integer, multiple of 50, minimum 500; optional bookingId UUID | 201 | 400 validation; 401; 409 insufficient balance |
| POST | /api/v1/loyalty/award | Credit points to a member with a reason | admin only | userId UUID, points positive integer, reason 3 to 200 characters | 201 | 400 validation; 401; 403 non-admin; 404 unknown user |
| GET | /api/v1/loyalty/summary | Fleet-wide points issued, redeemed, outstanding | admin only | pagination fields | 200 | 401; 403 non-admin |
| GET | /api/v1/loyalty/transactions/:id | Read one ledger entry | owner or admin | id must be a UUID | 200 | 400 bad id; 401; 403 not owner; 404 unknown |

Design notes worth defending in review: redemption is a debit, so its handler
belongs in a transaction like booking creation; `award` is admin-only because
minting points is privileged; the ledger is append-only, so there is no PUT
or DELETE — say that explicitly in the design doc, not in a code comment
someone deletes.

### Debugging Challenge Keys

**Challenge 1.** The handler never awaits `findByPk`, so `flight` is a
Promise. `JSON.stringify` of a Promise produces `{}`, so the client receives
`{"data":{}}` with status 200 — the worst kind of bug, because nothing looks
broken. TypeScript does not flag it either: the object literal just holds a
promise where a model was expected. Minimal fix: `const flight = await
models.Flight.findByPk(id, { include: baseInclude() });`. Then a missing
flight reaches the `if (!flight)` guard (which the original snippet should
also have) and answers 404 instead of an empty shell.

**Challenge 2.** Airport has no `flights` alias. The declaration in
`models/index.ts` gives Airport exactly two Flight associations —
`departures` and `arrivals` — while Airline and Airplane do have `flights`,
which is why the copy-pasted line works in their routers. At runtime Sequelize
throws an association error before any SQL runs; Express 5 forwards the throw
to `errorHandler`, which logs `unhandled error` and answers 500
`internal_error`. Minimal fix: `include: [{ model: models.Flight, as:
'departures' }]` and read `.departures` from the plain object. A departures
board that also wants arrivals includes both aliases.

**Challenge 3.** The response is sent before validation and persistence:
`res.json({ data: flight })` returns the row with its **old** status, and only
afterwards does `flightStatusSchema.parse` run. With an invalid body the parse
throws a ZodError; `errorHandler` sees `res.headersSent` and defers
(`next(err)`), so the client keeps the 200 with stale data while the database
was never updated — a success lie. Even with a valid body the client sees the
old status, not the new one. Minimal fix: validate first (ideally with the
`validate({ body: flightStatusSchema })` middleware the real route uses),
mutate and save, and only then respond:

```ts
router.patch('/:id/status', requireAuth, requireRole('admin'),
  validate({ params: idParamSchema, body: flightStatusSchema }),
  async (req, res) => {
    const { id } = getValidated<{ id: string }>(req, 'params');
    const { status } = getValidated<{ status: string }>(req, 'body');
    const flight = await models.Flight.findByPk(id);
    if (!flight) {
      throw ApiError.notFound('Flight not found');
    }
    if (flight.status === 'cancelled' && status !== 'cancelled') {
      throw ApiError.conflict('A cancelled flight cannot return to an active status');
    }
    flight.status = status as typeof flight.status;
    await flight.save();
    res.json({ data: flight });
  },
);
```

The rule the challenge teaches: a handler may send exactly one response, and
it must be the last thing that can fail.

---

## Where to Go Next

- Reread Chapter 1 alongside Lab 1 until the three-queue picture is automatic;
  every mysterious async bug you meet later is one of those queues misread.
- Chapter 2 and Lab 2 belong together: open the flights router and trace each
  endpoint through the same four layers you drew in the Architecture
  Worksheet.
- Chapters 3 and 4 pair with Labs 3 and 4. After the transaction drill, read
  the seeder to see how the course's illustrative sample data is assembled in
  dependency order — airlines first, then airports, airplanes, flights, users,
  and finally bookings that reference them all.
- Chapters 5 and 6 with Labs 5 and 6 complete the request-path story: shape
  first, then guard. Chapter 7 and Lab 7 turn that story into regression
  armor, and Chapter 8 with Lab 8 sends it into production dressed properly
  and shut down properly.
- The tutorial series Parts 00 through 06 follow the same sequence on screen;
  watch the part that matches whatever lab you are about to attempt, then do
  the lab with the video closed.

---

## Assessment Rubrics Summary and Self-Scoring

Every scored item uses the same scale: Emerging 1 point, Proficient 2,
Exemplary 3, across four criteria — 12 points per item.

| Item | Criterion 1 | Criterion 2 | Criterion 3 | Criterion 4 | Points |
| --- | --- | --- | --- | --- | --- |
| Lab 1 | Prediction | Microtask explanation | Macrotask explanation | Code completeness | /12 |
| Lab 2 | Validation schema | Query correctness | Envelope and statuses | Route placement | /12 |
| Lab 3 | Alias usage | Aggregation correctness | Output format | Alias explanation | /12 |
| Lab 4 | Race reproduction | Transaction correctness | SQLite pool insight | Explanation quality | /12 |
| Lab 5 | Schema design | Placeholder rule | Test coverage | Regression safety | /12 |
| Lab 6 | Gauntlet coverage | Token handling | Role checks | Spec hygiene | /12 |
| Lab 7 | CRUD coverage | Envelope assertions | Authorization realism | Deterministic setup | /12 |
| Lab 8 | Env configuration | Log interpretation | Shutdown ordering | Secret hygiene | /12 |
| Architecture Worksheet | Layer map | Request lifecycle | Association map | Precision of "never do" cells | /12 |
| Endpoint Design Worksheet | Resource modeling | Method and path choice | Validation realism | Error-case coverage | /12 |
| **Total** | | | | | **/120** |

How to score the worksheets: the Architecture Worksheet earns its four marks
from the completed key — a cell that matches the key's substance scores 2,
one that matches it exactly scores 3, and a cell that misses the layer's real
responsibility scores 1. The Endpoint Design Worksheet scores against the
exemplar: any complete, defensible row earns full credit for that criterion
even when your paths differ from the exemplar.

**Self-scoring guidance.** Score yourself immediately after each lab, while
the struggle is fresh; score the worksheets after reading their keys, not
before. Be suspicious of straight 3s — Exemplary requires the explanation
column, not just the working code.

| Band | Total | What it means |
| --- | --- | --- |
| Revisit | 0–59 | Re-run the labs that scored lowest before starting the Student Guide |
| Developing | 60–89 | Solid foundations; reread the chapters behind every criterion you scored 1 on |
| Proficient | 90–107 | Ready to build and review production-style route slices independently |
| Exemplary | 108–120 | You can teach this material — volunteer to run the labs for your team |

If any single lab scored 6 or below, redo it from scratch after a day away;
the second pass is where the mental model settles.
