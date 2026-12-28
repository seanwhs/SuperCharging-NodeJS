# Trainer Guide — Supercharging Node.js Applications

**Course:** Supercharging Node.js Applications — From Fundamentals to Production-Ready APIs
**Author of record:** Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, ACTA-certified Technical Trainer, Singapore
**Reference application:** AeroDesk API — an airline booking REST API built with Express 5, Sequelize 6 and SQLite in strict TypeScript on Node.js 22 LTS (ESM)
**Companion materials:** Main Book (Chapters 0–8), Companion Workbook (Labs L1–L8), Tutorial series (Parts 00–06), course portal assessments

---

## 1. Course overview

This course takes working adults and early-career developers from "I know basic JavaScript" to "I can ship a production-ready REST API." Learners build one coherent case study throughout — the AeroDesk API, which manages airlines, airports, airplanes, flights and bookings — so every new concept lands on ground they already know. You are the facilitator, not the lecturer: your job is to set up wins, surface misconceptions early, and keep learners typing.

### 1.1 Learning outcomes

By the end of the course, every learner will be able to:

1. **Install** Node.js 22 LTS and verify the toolchain (`node -v`, `npm -v`) before writing any code.
2. **Configure** an Express 5 application so every runtime knob comes from a validated env file (.env) — never hard-coded values.
3. **Implement** Sequelize 6 models, associations and aliases, and query them with includes, filters and stable pagination.
4. **Implement** a transactional booking flow that enforces airplane capacity under concurrent requests and stores money as integer cents.
5. **Validate** every body, query string and route parameter with Zod schemas, and return the centralized error envelope `{ error: { code, message, details? } }`.
6. **Secure** endpoints with JWT authentication, RBAC (role-based access control), helmet, CORS and rate limiting.
7. **Test** the API with Vitest and Supertest integration tests that run against a fresh in-memory database.
8. **Deploy** with production discipline: structured logging with pino, graceful shutdown on SIGTERM and SIGINT, and configuration validated at boot.

Each outcome maps to one or more labs and to a checkpoint quiz on the course portal, so assessment is evidence-based rather than impression-based — a core ACTA principle: state the outcome, teach to it, check it, record it.

### 1.2 Target audience

Working adults and early-career developers in Singapore and other regulated industries (banking, aviation, government-adjacent vendors). They know basic JavaScript, can use a terminal nervously, and have little or no Node.js server experience. Many learn after office hours — assume fatigue, reward momentum with frequent small completions.

### 1.3 Delivery variants

- **Six-week self-paced cohort** — learners work through tutorial parts during the week and attend one live session per week. Best for learners with day jobs; deepest outcome retention because spaced repetition does part of your work.
- **Two-day intensive workshop** — everything compressed into two 09:00–17:00 days. Best for sponsored teams and career-switch bootcamps. You will not cover depth; you will cover the spine and make labs L1–L8 runnable.

Choose based on learner availability and employer sponsorship. Do not mix formats mid-run.

---

## 2. Delivery formats

### 2.1 Six-week self-paced cohort

| Week | Tutorial parts | Book chapters | Labs | Live session focus (60–90 min) | Milestone the learner must show |
| --- | --- | --- | --- | --- | --- |
| 1 | Part 00, Part 01 | Chapter 0, Chapter 1 | L1, L2 | Event-loop deep dive, run D1 together | Probe script output explained in one paragraph |
| 2 | Part 02 | Chapter 2 | L3 | Middleware pipeline walkthrough, run D2 | Flight search endpoint answering with the envelope |
| 3 | Part 03 | Chapter 3, Chapter 4 | L4, L5 | Models, aliases, migrations, money-as-cents | Filtered search plus a clean migration run |
| 4 | Part 04 | Chapter 5, Chapter 6 | L6, L7 | Transactions and security clinic, run D3 and D4 | Booking with capacity check; 403 on admin route for a customer token |
| 5 | Part 05 | Chapter 7 | L8 (tests) | Test clinic: fixtures and teardown | Vitest suite green locally |
| 6 | Part 06 | Chapter 8 | L8 (hardening) | Production review, run D5, final assessment | Graceful shutdown log lines captured; capstone checklist submitted |

Run the live session in the same slot each week with the recording posted within 24 hours. Each portal checkpoint quiz is due before the next session; scan results before the session and open with the two most-missed questions. That is your formative check loop: quiz data drives what you re-teach.

### 2.2 Two-day intensive workshop

All times Singapore time (SGT). Fifteen-minute breaks mid-morning and mid-afternoon; lunch 12:30–13:30.

**Day 1**

| Time | Block | Tutorial part | Lab / demo |
| --- | --- | --- | --- |
| 09:00–09:30 | Welcome, outcomes, environment verification | Part 00 | Lab L1 (setup checklist) |
| 09:30–10:30 | Runtime foundations: event loop, async patterns | Part 01 | Demo D1 |
| 10:30–10:45 | Break | — | — |
| 10:45–12:15 | Hands-on: async and the event loop | Part 01 | Lab L2 |
| 12:15–12:30 | Checkpoint quiz 1–2 and debrief | Parts 00–01 | Portal quiz |
| 12:30–13:30 | Lunch | — | — |
| 13:30–14:30 | Express 5: routing, middleware, error envelope | Part 02 | Demo D2 |
| 14:30–15:15 | Hands-on: build the flight routes | Part 02 | Lab L3 |
| 15:15–15:30 | Break | — | — |
| 15:30–16:15 | Sequelize models, associations, aliases | Part 03 | Live walkthrough |
| 16:15–16:55 | Hands-on: associations and flight search | Part 03 | Lab L4 |
| 16:55–17:00 | Day 1 wrap and preview | — | — |

**Day 2**

| Time | Block | Tutorial part | Lab / demo |
| --- | --- | --- | --- |
| 09:00–09:15 | Day 1 recap and questions | Parts 00–02 | — |
| 09:15–10:00 | Migrations, seeders, money-as-cents | Part 03 | Live walkthrough |
| 10:00–10:45 | Transactions: booking capacity | Part 03 | Demo D3 |
| 10:45–11:00 | Break | — | — |
| 11:00–11:45 | Hands-on: migration, seeder, booking transaction | Part 03 | Labs L5, L6 |
| 11:45–12:30 | Validation, error envelope, JWT and RBAC | Part 04 | Demo D4 |
| 12:30–13:30 | Lunch | — | — |
| 13:30–14:30 | Hands-on: validation and auth hardening | Part 04 | Lab L7 |
| 14:30–15:15 | Testing with Vitest and Supertest | Part 05 | Live walkthrough |
| 15:15–15:30 | Break | — | — |
| 15:30–16:00 | Hands-on: integration tests | Part 05 | Lab L8 (tests) |
| 16:00–16:40 | Production readiness: config, logging, graceful shutdown | Part 06 | Demo D5 |
| 16:40–17:00 | Final assessment, certification, action plans | Part 06 | Portal final |

In the two-day format, labs L5/L6 and L8 run in compressed form: learners follow the worked solution in the workbook while you narrate the decisions. Tell them explicitly that the full self-paced versions are in the workbook for after the workshop.

---

## 3. Room and environment setup checklist

Do this the afternoon before, not the morning of.

**Venue and safety/operations**

- Projector or large screen tested at 1920×1080; dark-theme editor, font size 18 or larger for back-row readability.
- Power strips at every pod; cables taped down along walkways; aisles clear.
- Room set in pods of 2–3 learners (pair programming halves your question volume).
- Two breaks and a full hour for lunch on the timetable — adult attention is a consumable resource.
- Accessibility check: seating for wheelchair users, printed materials available large-print on request.
- Water within reach of every pod.

**Environment**

- Node.js 22 LTS preinstalled on every machine and on the trainer machine.
- Repo cloned (or USB copy extracted) into each learner's home directory; `npm ci` completed in the `app/` folder before class.
- Verify on every machine:

```bash
node -v   # expect v22.x.x
npm -v
git --version
```

- Confirm the app boots once before learners arrive: `npm run dev`, then `curl -s http://localhost:4000/api/v1/health` returns `"status":"ok"`.

**Offline fallback**

- Carry a USB stick with the full repo copy plus a tarball of `node_modules` built on the same OS as the training machines. If the network dies, learners extract the USB copy and run `npm ci --offline` against a local npm cache, or unpack the tarball directly.
- Keep printed one-page copies of the error envelope reference and the troubleshooting matrix (Section 7) on each pod. Screens fail; paper does not.
- All demo scripts in Section 5 work fully offline — nothing in this course calls an external service at runtime.

---

## 4. Facilitation cues per module

### Part 00 — Setup and the AeroDesk case study (cohort: 2 h self-paced; workshop: 30 min)

**Demo live:** `node -v`, then boot the API and hit the health endpoint; walk the seeded data (3 airlines, 9 airports, 6 airplane types, 18 flights, 2 users — illustrative sample data invented for the course).
**Common questions:**
- "Do I need to know TypeScript?" — The repo is strict TypeScript, but every pattern transfers to plain JavaScript; the types are guardrails, not gates.
- "Why SQLite instead of PostgreSQL?" — Zero setup, same SQL concepts, and the same code swaps dialects via `DATABASE_URL`.
**Formative check:** every learner calls the health endpoint and reads the JSON aloud to their pod.

### Part 01 — Runtime foundations (cohort: 5–6 h; workshop: 90 min + 90 min lab)

**Demo live:** D1 (event-loop ordering probe). Slow down here — this is the module that separates Node developers from script writers.
**Common questions:**
- "Is Node single-threaded?" — The event loop that runs your JavaScript is one thread; libuv's thread pool and worker threads do work in parallel. Non-blocking I/O is how one thread serves thousands of sockets.
- "Does `await` block the event loop?" — No; it suspends the function and yields control. Only long synchronous CPU work blocks.
**Formative check:** learners predict D1 output before running it; pods that predict wrong run it twice.

### Part 02 — Express 5 API (cohort: 5–6 h; workshop: 60 min + 45 min lab)

**Demo live:** D2 (curl the seeded flight search), then throw a bad query (`from=SING`) to show the validation error envelope.
**Common questions:**
- "What changed in Express 5?" — Thrown errors from async handlers reach the error handler automatically; no try/catch wrappers per route.
- "Why does middleware order matter?" — The pipeline runs top-down; helmet, CORS and the JSON body parser must run before routers, and the error handler must be registered last.
**Formative check:** each pod adds one route that returns `{ data: ... }` and one that throws `ApiError.notFound`.

### Part 03 — Models, migrations, transactions (cohort: 7–8 h; workshop: two blocks + labs)

**Demo live:** D3 (create a booking and watch capacity numbers). This is the emotional high point of the course — concurrency made visible.
**Common questions:**
- "Why is `sync()` not enough?" — It alters the schema to match models and can drop data, with no history. Migrations are ordered, reviewable, replayable files.
- "Why are aliases like `as: 'departureAirport'` mandatory?" — A Flight references Airport twice (departure and arrival); without distinct aliases, includes join the wrong relation.
- "Why integer cents?" — Floats accumulate rounding errors; integers are exact, and display formatting is a presentation concern.
**Formative check:** pods explain, in one sentence each, why the capacity check and the insert share one transaction.

### Part 04 — Validation and security (cohort: 7–8 h; workshop: 45 min + 60 min lab)

**Demo live:** D4 (tamper a JWT and show the 401 envelope). Also show the auth rate limiter firing: more than 30 failed logins in 15 minutes returns the `rate_limited` envelope.
**Common questions:**
- "Is a JWT encrypted?" — No. The payload is readable base64url; the signature guarantees integrity, not secrecy.
- "Why does login return the same message for a wrong email and a wrong password?" — To avoid leaking which emails have accounts.
- "Customer hits an admin route — 401 or 403?" — 403. They authenticated fine; they lack the role.
**Formative check:** each pod makes a customer token receive 403 on `GET /api/v1/bookings` (the admin list) and explains the difference from 401.

### Part 05 — Testing (cohort: 5 h; workshop: 45 min + 30 min lab)

**Demo live:** run `npm test` and break one assertion on purpose to show a useful failure message; then show the in-memory database setup in the test helpers.
**Common questions:**
- "Unit or integration?" — Unit tests isolate logic; integration tests prove the wiring from route through validation to model. AeroDesk leans integration because that is where APIs actually break.
- "Why does the suite not pollute my dev database?" — Each test file builds the app with an in-memory SQLite instance; teardown is deterministic.
**Formative check:** pods write one test that expects 409 when booking a cancelled flight.

### Part 06 — Production readiness (cohort: 4–5 h; workshop: 40 min + final assessment)

**Demo live:** D5 (graceful shutdown with SIGINT). Show the log lines and the exit code.
**Common questions:**
- "Where do global rate limits live?" — On the reverse proxy or gateway; the app-level limiter here guards only the credential endpoints.
- "Why close the connection pool?" — Otherwise the process hangs or drops in-flight database work; `server.close` plus `sequelize.close` exits cleanly with code 0.
**Formative check:** learners list, from memory, three items of the production checklist (config validated at boot, structured logs, graceful shutdown).

---

## 5. Demo scripts

Run each script at least twice before class. Every script works offline against the local AeroDesk instance.

### D1 — Event-loop ordering probe

**Purpose:** prove that the microtask queue drains before the next macrotask, and after every macrotask — not just at the end.

1. Create `probe.mjs` with this listing and open it in the editor:

```js
// probe.mjs — event-loop ordering probe
console.log('1: synchronous code runs first');

setTimeout(() => {
  console.log('4: macrotask A (callback queue)');
  Promise.resolve().then(() =>
    console.log('5: microtask drains after every macrotask'),
  );
}, 0);

setTimeout(() => console.log('6: macrotask B (callback queue)'), 0);

queueMicrotask(() => console.log('3: microtask via queueMicrotask'));
Promise.resolve().then(() => console.log('2: microtask via a resolved promise'));

console.log('2b: still synchronous — the call stack is not empty yet');
```

2. Ask the room to write down the predicted output order. Take a show of hands on whether line 3 or line 4 comes first.
3. Run `node probe.mjs` and reveal the actual output:

```text
1: synchronous code runs first
2b: still synchronous — the call stack is not empty yet
2: microtask via a resolved promise
3: microtask via queueMicrotask
4: macrotask A (callback queue)
5: microtask drains after every macrotask
6: macrotask B (callback queue)
```

4. Walk the phases: synchronous code, then the microtask queue drains completely, then one macrotask, then the microtask queue again, then the next macrotask.
5. Debrief line 5: even a microtask registered *inside* a macrotask runs before the next macrotask. That is why promise chains resolve before timers.

### D2 — curl the seeded flight search

**Purpose:** show a complete request/response cycle through validation, the ORM (object-relational mapper) include pipeline, and the envelope.

1. In a terminal, start the API with `npm run dev` (port 4000) and confirm the boot log `aerodesk-api listening`.
2. Search flights from Changi to Bangkok — expect exactly `SL201`:

```bash
curl -s "http://localhost:4000/api/v1/flights?from=SIN&to=BKK"
```

3. Point out the response shape: `data` (the flight rows, each with nested `airline`, `departureAirport`, `arrivalAirport`, `airplane`) and `pagination`.
4. Show sorting by price across all Changi departures:

```bash
curl -s "http://localhost:4000/api/v1/flights?from=SIN&sort=price_asc"
```

5. Trigger the validation guard with a three-letter-code violation:

```bash
curl -s "http://localhost:4000/api/v1/flights?from=SING"
```

The response is the envelope: `{ "error": { "code": "validation_error", ... } }`.
6. Debrief: filters on associated models use `required: true` (INNER JOIN) in the flight search; the data shown is illustrative sample data invented for the course.

### D3 — Create a booking and watch capacity numbers

**Purpose:** make the transactional capacity check visible: the confirmed-seat count moves, and conflicts return a structured 409.

1. Log in as the seeded traveler and copy the `token` value from the response into a shell variable named `TOKEN`:

```bash
curl -s -X POST http://localhost:4000/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"traveler@aerodesk.example","password":"Traveler-Demo-2026"}'
```

2. Find the flight and copy its `id` into a variable named `FLIGHT_ID` (SL101 flies SIN–KUL; the seeded data is illustrative sample data):

```bash
curl -s "http://localhost:4000/api/v1/flights?from=SIN&to=KUL"
```

3. Show the flight detail — note `confirmedSeats: 2` (the seeded booking):

```bash
curl -s "http://localhost:4000/api/v1/flights/$FLIGHT_ID"
```

4. Book one economy seat as Maya Tan — expect HTTP 201 and a `bookingRef` like `AD-4F9C21AB`:

```bash
curl -s -X POST http://localhost:4000/api/v1/bookings \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"flightId":"'"$FLIGHT_ID"'","passengerName":"Maya Tan","seats":1,"seatClass":"economy"}'
```

5. Repeat step 3 — `confirmedSeats` moved from 2 to 3. That number is `SUM(seats) WHERE status = 'confirmed'`, computed live.
6. Log in as the admin (email `admin@aerodesk.example`, password `ChangeMe-Admin-2026`) into `ADMIN_TOKEN`, then cancel the flight:

```bash
curl -s -X PATCH "http://localhost:4000/api/v1/flights/$FLIGHT_ID/status" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -H 'Content-Type: application/json' \
  -d '{"status":"cancelled"}'
```

7. Try to book again — expect HTTP 409 and the envelope `{ "error": { "code": "conflict", "message": "This flight has been cancelled" } }`.
8. Debrief: the capacity rule `seatsTaken + requested <= capacity` and the insert run inside one transaction, so two simultaneous bookings cannot both slip through on the last seat.

### D4 — Tamper a JWT and show the 401 envelope

**Purpose:** prove that a JWT (JSON Web Token) is signed, not encrypted, and that the signature — not the payload — is what the server trusts.

1. Log in as the traveler again and set `TOKEN` from the response (same command as D3 step 1).
2. Decode and show the payload — note `role: "customer"`:

```bash
node -e "const t = process.argv[1].split('.'); console.log(JSON.parse(Buffer.from(t[1], 'base64url').toString()))" "$TOKEN"
```

3. Rebuild the token with `role` changed to `admin`, keeping the original signature:

```bash
TAMPERED=$(node -e "const t = process.argv[1].split('.'); const p = JSON.parse(Buffer.from(t[1], 'base64url').toString()); p.role = 'admin'; console.log(t[0] + '.' + Buffer.from(JSON.stringify(p)).toString('base64url') + '.' + t[2])" "$TOKEN")
```

4. Call an admin-only route with the tampered token — expect HTTP 401:

```bash
curl -s http://localhost:4000/api/v1/bookings -H "Authorization: Bearer $TAMPERED"
```

The envelope is `{ "error": { "code": "unauthorized", "message": "Invalid or expired token" } }`.
5. Call the same route with the genuine admin token — HTTP 200. The only difference is the signature.
6. Debrief: anyone can read and edit the payload; nobody can edit it *validly* without the secret. That is integrity, not confidentiality — never put secrets in a JWT payload.

### D5 — Graceful shutdown with SIGINT

**Purpose:** show graceful shutdown — finish what is running, close resources, exit 0 — using the real log lines.

1. Build and run the compiled server so Ctrl+C reaches the Node process itself:

```bash
npm run build
npm start
```

2. Note the boot log lines: `database connected` and `aerodesk-api listening`.
3. In a second terminal, prove the server is serving:

```bash
curl -s http://localhost:4000/api/v1/health
```

4. Return to the server terminal and press Ctrl+C (SIGINT). The log shows, in order: `graceful shutdown started` (with `signal: SIGINT`), then `shutdown complete`.
5. Confirm the exit code is clean:

```bash
echo $?   # expect 0
```

6. Mention the guard rail: if a keep-alive client hangs the close, a 10-second timer logs `forced exit after shutdown timeout` and exits with code 1.
7. Debrief: orchestrators send SIGTERM, interactive terminals send SIGINT — the handler treats both the same. `server.close` stops new connections and waits for in-flight requests; `sequelize.close` releases the connection pool.

---

## 6. Misconception remediation table

Intervene within two minutes of hearing these; longer corrections turn into lectures.

| What learners say | Root cause | Two-minute correction |
| --- | --- | --- |
| "Node is single-threaded so it can't do work in parallel." | They equate the event loop thread with the whole runtime. | The event loop — the conductor deciding which piece of JavaScript runs next — is one thread, but libuv's thread pool and worker threads do file I/O, crypto and CPU work in parallel. Non-blocking I/O is why one thread serves many sockets. Run D1 again if needed. |
| "`await` blocks the event loop." | `await` looks like the synchronous pauses they know from other languages. | `await` suspends only that function and yields control to the event loop. What blocks is long *synchronous* CPU work — an untimed `while` loop or a huge JSON parse. Demo: two interleaved timers around an awaited delay. |
| "Migrations and `sync()` are interchangeable." | `sync()` appears to work in quick tutorials. | `sync()` mutates the schema to match models and can drop columns and data, with no history. Migrations are ordered, reviewable, replayable files — the audit trail regulated teams need. Show migration 003 (`003-create-users.ts`) as an example. |
| "A JWT is encrypted." | base64url looks like ciphertext to newcomers. | Decode D4's payload live: it is plain JSON. The signature gives integrity — tampering is detected — not confidentiality. Never put secrets in the payload. |
| "PUT and PATCH are interchangeable." | Both "update" things, so the verbs feel cosmetic. | PUT carries the full replacement representation; PATCH carries a partial change. AeroDesk uses `PUT /flights/:id` for full updates and `PATCH /flights/:id/status` for one narrow state transition. |
| "Testing is optional overhead." | Tests cost time now; bugs cost time later, invisibly. | Run the suite after deliberately breaking one route: the failure names the exact wiring that broke. Tests are what make refactoring fearless — and they are how you prove behavior to an auditor. |
| "The ORM prevents all performance problems." | ORM marketing equates "no raw SQL" with "no slow queries". | An ORM can generate N+1 queries — one query per related row — if you loop instead of using includes. Show the `baseInclude()` join pattern in the flight search and explain `distinct: true`. |
| "A bcrypt hash can be reversed with the right key." | Password hashing and encryption are conflated. | bcrypt is a one-way function; there is no key and no reverse. Login works by re-hashing the candidate password with the stored salt and comparing. That is why `bcrypt.compare` exists and why you never decrypt a password. |

---

## 7. Troubleshooting matrix

Keep this printed at each pod. Fix, then move on — debugging in class is teaching only if it is bounded.

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| A different application answers on port 4000 | Another service (or a teammate's leftover process) owns the port | Run `PORT=4001 npm run dev`, or find the owner with `lsof -i :4000` and stop it |
| `EADDRINUSE` crash at boot | The previous `npm run dev` is still running in another terminal or did not release the port cleanly | Close the old terminal or kill the process (`lsof -ti :4000 | xargs kill`), then start again |
| `sqlite3` native build failure during `npm ci` | Node version is not 22, or build tools for native modules are missing | Verify `node -v` is v22.x; install the build toolchain for your OS; then `rm -rf node_modules && npm ci` |
| Boot error about the `file:` scheme in `DATABASE_URL` | The env file uses a `file:` URL, which the config schema does not accept | Either remove `DATABASE_URL` and use `DB_STORAGE` (default `./data/aerodesk.db`), or use a supported scheme such as `sqlite://` or `postgres://` |
| 401 on every request after login | Token missing from the header, wrong `Bearer ` prefix, or the 12-hour TTL expired | Log in again, store the fresh token, and send `Authorization: Bearer <token>` exactly |
| 403 on admin routes | Logged in as the customer role — the role is fixed when the token is signed | Log in as `admin@aerodesk.example`; a customer token never becomes an admin token without re-login |
| Empty data everywhere | The seeder is idempotent and skipped, or `SEED_ON_BOOT` is false and `npm run seed` was never run | Run `npm run seed`; if the log says `seed skipped: data already present`, the database already has rows — check them, do not double-seed |
| Edits to source seem ignored | Running the compiled output (`npm start`) against a stale `dist/` | Either `npm run build` before `npm start`, or use `npm run dev` (tsx watch) while iterating |
| Vitest run hangs at the end | A test opened a server or database handle that teardown did not close | Close the app and the Sequelize instance in the test teardown; run `npm test` (one shot) rather than the watcher in CI |
| `npm ci` fails with lockfile mismatch | `package-lock.json` is out of sync with `package.json` | Run `npm install` once to regenerate the lock, commit it, and use `npm ci` for reproducible installs everywhere |

---

## 8. Assessment and rubrics

### 8.1 Checkpoint quizzes

Seven portal quizzes (one per part) plus a final assessment. Each quiz is 5–8 items drawn from the part's "Check Yourself" pool; the pass mark is 80 percent, with unlimited retakes — mastery, not gatekeeping. Review the two most-missed items at the start of the next session; that is the formative loop that ACTA assessment practice expects: check early, re-teach narrowly, re-check.

### 8.2 Lab rubric (summary)

Apply this rubric to every lab submission. Score each criterion 1–3.

| Criterion | 1 — Emerging | 2 — Proficient | 3 — Exemplary |
| --- | --- | --- | --- |
| Correctness | Endpoint or script runs but deviates from the specification | Matches the specification, including status codes and envelope shapes | Matches the specification and handles the edge cases named in the lab |
| Code quality | Runs, but untyped or tangled; magic values inline | Strict TypeScript, clear naming, no unused exports | Proficient plus small helpers extracted and commented where non-obvious |
| Security | Inputs unvalidated; auth bolted on or absent | Zod validation on inputs; JWT and RBAC applied where specified | Proficient plus least-privilege checks (owner-or-admin) and rate limiting respected |
| Testing and verification | Manual check only, or tests failing | Tests pass covering the happy path | Tests cover the failure paths too (400, 401, 403, 409) and teardown is clean |

Proficient in all four criteria is the completion bar; exemplary is the stretch goal, not the gate.

### 8.3 Certification of completion

Award the certificate of completion when the learner has:

- submitted labs L1–L8 scoring Proficient or above on all rubric criteria;
- passed all seven checkpoint quizzes at 80 percent and the final assessment;
- demonstrated the two live skills during the course: the transactional booking flow (L6) and a graceful-shutdown capture (L8 hardening);
- submitted the 30-day action plan from the Student Guide.

Issue certificates within one week of the final session; late certificates kill momentum.

---

## 9. Pacing pressure guide

You will run behind. Decide now what to cut, so pressure never makes the choice for you.

**Safe cuts, in order:**

1. Part 00 depth — reduce to the verification checklist and a two-minute case-study tour; learners read the rest.
2. Part 01 stream and buffer details — keep the event loop and async patterns, drop the stream internals walkthrough.
3. Lab L4 stretch goals — everyone completes filters; pagination internals become self-paced.
4. Part 05 fixture variety — one representative fixture and teardown instead of three.
5. The D3 conflict extension (steps 6–8) — the capacity increment alone carries the concept; the cancelled-flight 409 can go.
6. Glossary drill and open Q&A at the end of day one.

**Never cut:**

- The transactional booking flow (Lab L6) — it is the course's signature moment and its most-asked-about interview topic.
- D4 (JWT tampering) — security misconceptions are cheapest to fix here, in a safe room.
- Migrations versus `sync()` — cutting this reintroduces the most damaging habit the course exists to break.
- Graceful shutdown and environment configuration — they are the difference between a demo and a deployable service.
- Checkpoint quizzes — without them you cannot know whether to re-teach; the formative loop is the delivery, not the garnish.

If you lose more than 30 minutes, spend it from the safe-cut list and protect the never-cut list; then post the trimmed sections to the cohort as recorded catch-up material with their portal quiz deadlines extended by two days.
