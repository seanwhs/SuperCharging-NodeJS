# Student Guide — Supercharging Node.js Applications

**Course:** Supercharging Node.js Applications — From Fundamentals to Production-Ready APIs
**Author of record:** Sean Wong — Enterprise Architect, AI-Native Full-Stack Developer, ACTA-certified Technical Trainer, Singapore
**Reference application:** AeroDesk API — an airline booking REST API built with Express 5, Sequelize 6 and SQLite in strict TypeScript on Node.js 22 LTS (ESM)

---

## Welcome

You are about to build a real airline booking API — flights, airports, airplanes, bookings and the people who use them — and along the way you will stop merely running JavaScript and start shipping Node.js services that behave correctly under pressure. The course is built around one case study, the AeroDesk API, so nothing you learn is throwaway: every concept lands on code you already understand.

**Who this course is for:** working adults and early-career developers — especially in Singapore's regulated industries — who know basic JavaScript and want to build server-side APIs properly. No prior Node.js or backend experience is assumed.

**What you will be able to do after the course:**

- install and verify Node.js 22 LTS tooling, and configure a typed Express 5 app entirely from a validated env file (.env);
- implement Sequelize models and associations, and query them with includes, filters and pagination;
- implement a transactional booking flow that enforces capacity and stores money as integer cents;
- validate every input with Zod and return a consistent error envelope;
- secure endpoints with JWT authentication, RBAC (role-based access control), helmet and rate limiting;
- test the API with Vitest and Supertest, and deploy with structured logging and graceful shutdown.

How to use this guide: complete the preparation checklist first, follow the course map and pacing calendar, and finish each part by answering its three checkpoint questions. If you can answer them without scrolling, move on.

---

## Preparation checklist

**Hardware and software**

- A laptop with at least 8 GB RAM and 5 GB free disk (macOS, Windows with WSL2, or Linux).
- Node.js 22 LTS installed. On macOS or Windows, download the LTS installer from the official Node.js website and accept the defaults; on Linux, use your package manager or a version manager such as nvm. Then verify in a terminal:

```bash
node -v   # expect v22.x.x
npm -v
```

- Visual Studio Code (free) with these open-source extensions: **ESLint** (flags mistakes as you type) and **Prettier** (formats code consistently). Both are free and install from the Extensions panel.
- A terminal you are comfortable in: Terminal or iTerm on macOS, Windows Terminal with WSL2, or any Linux terminal.

**Terminal comfort basics** — you should be able to change directories (`cd`), list files (`ls`), run a script (`node file.mjs`), and stop a running program (Ctrl+C). That is the whole list.

**Git basics** — you should be able to clone a repository (`git clone`), save your work (`git add` and `git commit`), and check what changed (`git diff`). If any of these feel shaky, spend 30 minutes on them before the first session; the course assumes them, not more.

**5 minutes before class checklist**

1. `node -v` prints v22.x.
2. The AeroDesk repo is cloned and `npm ci` has finished inside the `app` folder.
3. `npm run dev` boots and `curl -s http://localhost:4000/api/v1/health` returns `"status":"ok"` (or you at least ran it once before).
4. VS Code is open at the repo with ESLint and Prettier enabled.
5. Your checkpoint quiz for the previous part is submitted (cohort format).

---

## Course map

| Tutorial part | Book chapters | What you build | Labs | Assessment |
| --- | --- | --- | --- | --- |
| Part 00 | Chapter 0 | Toolchain verified; AeroDesk API running with seeded data | L1 | Checkpoint quiz |
| Part 01 | Chapter 1 | Event-loop probe and async patterns | L2 | Checkpoint quiz |
| Part 02 | Chapter 2 | Flight routes with a middleware pipeline and error envelope | L3 | Checkpoint quiz |
| Part 03 | Chapters 3–4 | Associations, flight search, migration, transactional booking | L4, L5, L6 | Checkpoint quiz |
| Part 04 | Chapters 5–6 | Zod validation, error handling, JWT and RBAC hardening | L7 | Checkpoint quiz |
| Part 05 | Chapter 7 | Vitest + Supertest integration test suite | L8 (tests) | Checkpoint quiz |
| Part 06 | Chapter 8 | Structured logging, graceful shutdown, deployment checklist | L8 (hardening) | Final assessment |

---

## Pacing calendar

**Six-week cohort** — expect roughly **35–40 total hours**, most of it self-paced.

| Week | Parts | Labs | Approx. self-paced hours | Live session |
| --- | --- | --- | --- | --- |
| 1 | Part 00, Part 01 | L1, L2 | 7–8 | Event-loop deep dive |
| 2 | Part 02 | L3 | 5–6 | Middleware pipeline |
| 3 | Part 03 | L4, L5 | 7–8 | Models, migrations, money-as-cents |
| 4 | Part 04 | L6, L7 | 7–8 | Transactions and security clinic |
| 5 | Part 05 | L8 (tests) | 5 | Test clinic |
| 6 | Part 06 | L8 (hardening) | 4–5 | Production review and final assessment |

Hours per part, for planning your own week: Part 00 — 2; Part 01 — 5–6; Part 02 — 5–6; Part 03 — 7–8; Part 04 — 7–8; Part 05 — 5; Part 06 — 4–5.

**Two-day intensive alternative** — the same journey compressed into two 09:00–17:00 days (Singapore time). Come prepared: the entire preparation checklist is assumed done. Labs run in compressed form with the workbook's worked solutions, so treat the workshop as your guided first pass and budget a few self-paced hours afterwards for L4 stretch goals and the Part 05 fixtures.

---

## Per-part summaries

### Part 00 — Setup and the AeroDesk case study

You install and verify Node.js 22 LTS, clone the AeroDesk repo, and boot the API with `npm run dev`. You explore the seeded dataset — three airlines, nine airports including Changi (SIN), six airplane types and eighteen flights, all illustrative sample data invented for the course — and you meet the two seeded accounts: `admin@aerodesk.example` (role admin, password `ChangeMe-Admin-2026`) and `traveler@aerodesk.example` (role customer, password `Traveler-Demo-2026`). Key concepts: the toolchain, npm scripts, the env file (.env), and reading an API response. Definition of done: the health endpoint returns `"status":"ok"` and you can explain, in one sentence, what the AeroDesk API does.

### Part 01 — Runtime foundations

You learn the event loop — the conductor that decides which piece of JavaScript runs next — and how it differs from the threads that do parallel work. You build an ordering probe that proves the microtask queue drains before the next macrotask, then practice async patterns: callbacks, promises and `await`. Key concepts: the call stack, the microtask queue, the callback queue (macrotasks), non-blocking I/O, buffers and streams, and ESM imports. Definition of done: your probe script's output matches the predicted order, and you can explain why a promise resolves before a timer with zero delay.

### Part 02 — Express 5 and the middleware pipeline

You build AeroDesk's flight routes on Express 5: routing, controllers, and the middleware pipeline — helmet, CORS, the JSON body parser and request context — that every request flows through. You learn the error envelope `{ error: { code, message, details? } }` and the centralized error handler that produces it, and why Express 5 forwards async failures there automatically. Key concepts: route order, middleware order, controllers, `res.json`, the 404 handler. Definition of done: `GET /api/v1/flights?from=SIN&to=BKK` returns `SL201` wrapped in the `data`/`pagination` envelope, and a bad query returns the validation error envelope.

### Part 03 — Models, migrations and transactions

You meet Sequelize, the ORM (object-relational mapper) that turns rows into typed objects, and wire the AeroDesk associations — including the departure and arrival airports that both point at Airport and therefore need distinct aliases. You query with includes, filters and pagination; you run migrations and the idempotent seeder; and you implement the booking flow where the capacity check and the insert share one transaction, with money stored as integer cents. Key concepts: model, association alias, include, migration, seeder, transaction, connection pool. Definition of done: the filtered flight search works, a migration runs clean on a fresh database, and booking a seat moves the flight's `confirmedSeats` count.

### Part 04 — Validation and security

You guard every entry point with Zod schemas — body, query string and route parameters — and learn how the centralized error handler turns failures into the envelope. Then you secure the API: JWT (JSON Web Token) authentication, RBAC (role-based access control) so only admins manage flights, password hashing with bcrypt, helmet, CORS, and rate limiting on the credential endpoints. Key concepts: schema validation, the error envelope, JWT structure and signing, roles, salting, injection defense. Definition of done: a customer token receives 403 on an admin route, a tampered token receives 401, and booking a cancelled flight returns a structured 409.

### Part 05 — Testing with Vitest and Supertest

You build the safety net: integration tests that call the real Express app with Supertest — a library that issues actual HTTP requests in-process — while Vitest runs them and reports failures. The suite runs against a fresh in-memory SQLite database, so every run is deterministic and nothing touches your development data. You write fixtures, test the unhappy paths (400, 401, 403, 409), and practice deterministic teardown. Key concepts: unit versus integration testing, fixtures, in-memory databases, teardown. Definition of done: `npm test` is green, and it stays green after you deliberately break a route and then fix it.

### Part 06 — Production readiness

You make the API shippable: every knob comes from the validated env file, logs become structured JSON with pino and a request ID, and the process shuts down gracefully — `server.close` stops new connections, `sequelize.close` releases the connection pool, and the process exits 0 on SIGTERM or SIGINT. You assemble a production checklist: secrets, logging, health checks, deployment basics and performance sanity checks against N+1 queries. Key concepts: config validation at boot, structured logging, graceful shutdown, health check. Definition of done: pressing Ctrl+C prints `graceful shutdown started` and `shutdown complete`, and you can list five items of your own production checklist.

---

## Checkpoints

Answer these before moving on. Answers follow each question — no peeking until you have committed to one.

### Part 00

1. Which command verifies your Node.js version, and what should it print?
Answer: `node -v`; it should print v22.x.x (Node.js 22 LTS).
2. Which npm script starts AeroDesk in watch mode, and what does it run?
Answer: `npm run dev`, which runs `tsx watch src/server.ts` — TypeScript executed directly with automatic restart on file changes.
3. Name the two seeded user accounts and their roles.
Answer: `admin@aerodesk.example` (admin, password `ChangeMe-Admin-2026`) and `traveler@aerodesk.example` (customer, password `Traveler-Demo-2026`).

### Part 01

1. After synchronous code finishes, which queue drains first: the microtask queue or the callback queue?
Answer: The microtask queue — all pending microtasks run before the next macrotask is taken from the callback queue.
2. Does `await` block the event loop?
Answer: No. It suspends only that function and yields control to the event loop; long synchronous CPU work is what actually blocks.
3. Where does Node.js do work genuinely in parallel?
Answer: In libuv's thread pool (file I/O, some crypto) and in worker threads — while the single event-loop thread keeps accepting connections.

### Part 02

1. In what order does `app.ts` mount the middleware, and why does order matter?
Answer: helmet, CORS, the JSON body parser, request context, then routers, then the not-found and error handlers last — the pipeline runs top-down, so later middleware sees what earlier middleware prepared.
2. What happens when an async route handler throws in Express 5?
Answer: The rejection is forwarded automatically to the centralized error handler — no try/catch wrapper needed per route.
3. What does the AeroDesk error envelope look like?
Answer: `{ "error": { "code": "...", "message": "...", "details?" } }` — one consistent shape for every failure, from 400 to 500.

### Part 03

1. Why does the Flight–Airport association need two aliases?
Answer: A flight references Airport twice — departure and arrival — so each `belongsTo` association needs its own alias (`departureAirport`, `arrivalAirport`) or includes join the wrong relation.
2. Which query parameter filters flights by departure airport, and how is it applied?
Answer: `from` (a three-letter code such as `SIN`); it is applied as a constraint on the associated Airport model using `required: true` (an INNER JOIN).
3. Why is money stored as integer cents?
Answer: Floating-point numbers accumulate rounding errors; integer cents are exact, and S$ formatting is a display concern handled at the edges.

### Part 04

1. What does the API return when a booking requests more seats than remain?
Answer: HTTP 409 with the envelope code `conflict`, the message naming the flight and seats remaining, and details carrying `capacity`, `seatsTaken` and `requested`.
2. What does a JWT guarantee, and what does it not?
Answer: Integrity — the signature detects any tampering — and it carries the user's claims. It does not provide confidentiality: the payload is readable base64url, so never put secrets in it.
3. What does a customer receive when calling an admin-only route, and why 403 rather than 401?
Answer: HTTP 403 (`forbidden`). They authenticated successfully — the server knows who they are — but lack the required role, which is authorization, not authentication.

### Part 05

1. What does Supertest add on top of Vitest?
Answer: It issues real HTTP requests against the app instance, so the full wiring — route, validation, model, envelope — is exercised end to end.
2. Why does the test suite use an in-memory database?
Answer: It is deterministic, isolated and fast: every run starts from the same clean state, and nothing pollutes the development database.
3. Name two behaviors worth testing beyond the happy path.
Answer: Validation failures (400 envelopes) and auth failures (401/403); the capacity conflict (409) is equally worth testing once bookings exist.

### Part 06

1. Which signals does AeroDesk handle for graceful shutdown?
Answer: SIGTERM (sent by orchestrators) and SIGINT (sent by Ctrl+C) — both trigger the same shutdown sequence.
2. Which two resources are closed during shutdown, in what order?
Answer: The HTTP server (`server.close`, which waits for in-flight requests) first, then the Sequelize connection pool (`sequelize.close`), after which the process exits 0.
3. Why must `JWT_SECRET` be a strong random value in production?
Answer: The env schema blocks boot in production while the development default is set; a weak or known secret would let anyone forge valid tokens.

---

## Lab completion checklist

A lab is done when its definition of done is true — not when you feel finished.

| Lab | Definition of done |
| --- | --- |
| L1 — Bootstrap the workspace | Repo cloned, `npm ci` run, `node -v` is v22.x, and the health endpoint returns `"status":"ok"` |
| L2 — Event-loop probe | Probe script runs, output order matches the prediction after correction, and the explanation names the microtask queue and the callback queue |
| L3 — First routes | Flight routes respond with the `data`/`pagination` envelope, and invalid input returns the validation error envelope |
| L4 — Associations and search | Flight search filters by `from`, `to` and `sort`, each row includes its airline, airports and airplane, and pagination is stable |
| L5 — Migration and seeder | A fresh database migrates cleanly, `npm run seed` is idempotent (running twice changes nothing), and a reset rebuilds everything |
| L6 — Transactional booking | Booking succeeds inside one transaction, `confirmedSeats` reflects confirmed seats only, and an over-capacity request returns a 409 with `capacity`, `seatsTaken` and `requested` |
| L7 — Validation and auth hardening | Zod schemas cover body, query and params; a customer gets 403 on admin routes; a tampered JWT gets 401; login failures do not reveal whether the email exists |
| L8 — Test suite and hardening | `npm test` is green covering happy and failure paths, teardown is clean, and the server logs `graceful shutdown started` then `shutdown complete` with exit code 0 |

---

## Glossary

| Term | Plain-English definition |
| --- | --- |
| runtime | The program that executes your JavaScript — Node.js supplies the engine plus the libraries for servers, files and networks |
| event loop | The conductor that decides which piece of JavaScript runs next, one task at a time |
| microtask queue | The fast lane for promise callbacks, drained completely before the next timer runs |
| macrotask | A larger scheduled task such as a timer or I/O callback, taken one at a time from the callback queue |
| callback queue | The waiting room where macrotasks queue up for the event loop |
| non-blocking I/O | Starting an input/output operation and moving on, with the result delivered later — no waiting in line |
| ESM | ECMAScript Modules, the standard `import`/`export` module system this course uses |
| LTS | Long-Term Support — the Node.js release line guaranteed fixes and stability, ideal for production |
| strict TypeScript | TypeScript configured with the strictest checks on, so type errors surface before runtime |
| ORM (object-relational mapper) | A library (Sequelize here) that turns database rows into typed objects and queries into method calls |
| migration | A versioned, ordered file that changes the database schema step by step, reviewable and replayable |
| seeder | A script that fills the database with known sample data, idempotently |
| transaction | A group of database operations that all succeed together or all roll back |
| model | A class mapping one database table, with typed fields and validations |
| controller | The function that handles a request for an endpoint and produces the response |
| middleware | Functions in the request pipeline that run in order before (or after) the controller |
| schema | A declaration of the exact shape and rules a request body or query must satisfy |
| endpoint | A URL path plus HTTP method that an API responds to, such as `POST /api/v1/bookings` |
| payload | The data carried in a request or response body |
| idempotent | Safe to repeat — running it again produces the same result, no duplicates |
| connection pool | A small set of reused database connections, so each request does not pay connection setup cost |
| N+1 query | A performance bug: one query for the list, then one extra query per row for its relations |
| association alias | The named role (`as: 'airline'`, `as: 'departureAirport'`) that ties two models together for includes |
| include | Sequelize's instruction to fetch related rows in the same query (eager loading) |
| money-as-cents | Storing prices as integer cents (e.g. 8900 for S$89.00) to avoid float rounding errors |
| JWT (JSON Web Token) | A signed, URL-safe token carrying identity claims; tamper-evident, not encrypted |
| RBAC (role-based access control) | Authorization by role: admins manage flights, customers manage their own bookings |
| bcrypt | A slow, one-way password hashing function — hashes cannot be reversed, only compared |
| salt | Random data mixed into a hash so identical passwords produce different hashes |
| rate limiting | Rejecting requests beyond a threshold, such as 30 login attempts per 15 minutes |
| helmet | Middleware that sets secure HTTP response headers by default |
| CORS | Cross-origin resource sharing — the rules deciding which websites may call your API from a browser |
| SQL injection | An attack that smuggles SQL through unsanitized input; parameterized queries and ORMs neutralize it |
| XSS (cross-site scripting) | An attack that injects scripts into pages; output escaping and helmet headers defend against it |
| allowlist | A list of explicitly permitted values; anything not listed is rejected |
| env file (.env) | A local file of environment variables holding configuration and secrets, never committed to git |
| error envelope | The single failure shape `{ error: { code, message, details? } }` every AeroDesk error uses |
| graceful shutdown | Stopping a server politely: finish in-flight work, close the pool, exit with code 0 |
| SIGTERM | The signal orchestrators send asking a process to terminate |
| SIGINT | The signal Ctrl+C sends — handled the same way as SIGTERM in AeroDesk |
| structured logging | Log lines as queryable JSON (with pino) instead of free-form text |
| health check | A lightweight endpoint (`/api/v1/health`) that reports whether the service is up |
| Vitest | The test runner that executes the suite and reports results |
| Supertest | A library that sends real HTTP requests to the app in-process, for integration tests |
| fixture | Known test data prepared before a test runs so results are predictable |
| teardown | The cleanup step after tests, closing servers and databases so the next run starts clean |
| pagination | Serving long lists in stable pages with page, pageSize and total counts |
| in-memory database | A database living only in RAM, perfect for fast, disposable test runs |
| application factory | A function (`createApp`) that builds and wires a fresh Express app — used by both the server and the tests |
| reverse proxy | A front-door server (nginx, a gateway) that handles TLS and global rate limits before traffic reaches Node |

---

## Your 30-day action plan

Fill this in during the final session and keep it somewhere you will actually see it. The plan is the point — courses change careers only when they change what you build next week.

**What I will build in the next 30 days** (an AeroDesk extension — seat maps, waitlists, boarding-pass endpoints — or an API from your own work):

_______________________________________________

_______________________________________________

**First production checklist item I will apply** (from Part 06):

_______________________________________________

**Learning partners** — people who will check on you:

| Name | Contact | Check-in cadence |
| --- | --- | --- |
|  |  |  |
|  |  |  |
|  |  |  |

**Skills gap I noticed during the course and will close first:**

_______________________________________________

**Review date** — put it in your calendar now, and ask your learning partner to hold you to it:

_______________________________________________

**How I will know the plan worked** (one sentence, observable — "the endpoint is in production behind authentication", not "I feel more confident"):

_______________________________________________

---

## Further reading

The following titles extend the course. Listed for orientation only.

- Node.js Design Patterns — Mario Casciaro & Luciano Mammino
- Node.js in Action — Taig, Young & Hahn
- Node.js: Novice to Ninja — Craig Buckler
- Master the Node.js Internals
