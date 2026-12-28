# Part 00 — Introduction & Architecture

**Status: Completed — Part 00 of 06 | Active: this part is your starting line | Next: [Part 01 — Node.js Runtime Foundations](part-01-runtime-foundations.md)**

> Series: *Supercharging Node.js Applications — From Fundamentals to Production-Ready APIs* · Case study: the **AeroDesk API** · Stack: Node.js 22 LTS, TypeScript 5, Express 5, Sequelize 6, SQLite→PostgreSQL · All airline/airport/airplane data in this series is illustrative sample data invented for the course.

---

## The Target

By the end of this part you will have:

1. The complete course repository running on your machine (`app/` boots, `/api/v1/health` answers).
2. A mental map of every layer in the codebase — and the order a request flows through them.
3. Your learning environment verified: Node 22+, npm, TypeScript, Vitest, curl.

Every later part follows the same four-beat rhythm you see below, so the structure you learn here repeats all the way to production.

## The Concept

**What** — this is a guided tour of one real codebase: an airline booking API with airlines, airports, airplanes, flights, bookings, users, and roles.
**Why** — tutorials that build toy snippets leave you stranded when you face a real repo. We anchor every idea to one coherent application so each concept has an address you can revisit.
**When** — now. Setup is the cheapest thing to get right and the most expensive to get wrong.
**How** — you will clone-or-read the repo, boot it, hit it with curl, then walk the layers top-down: entrypoint → app assembly → routers → middleware → schemas → models → database.

### The layer map

```text
                ┌────────────────────────────────────────────┐
HTTP request →  │ app.ts  (composition root)                 │
                │  1. helmet / CORS / JSON body parsing      │
                │  2. request context (request id + timing)  │
                │  3. versioned routers under /api/v1/...    │
                │      routes/*  → handlers, thin            │
                │      schemas/* → Zod validation            │
                │      middleware/* → auth, errors, limits   │
                │  4. not-found handler                      │
                │  5. central error handler                  │
                └───────────────┬────────────────────────────┘
                                │  models/* (Sequelize, typed)
                                ▼
                ┌────────────────────────────────────────────┐
                │ db/*  migrations → tables, seed → data     │
                │ sqlite (dev)  ·  postgres (production)     │
                └────────────────────────────────────────────┘
```

**Figure t00-1 — request flow through the AeroDesk layers.**

## The Implementation

### Step 1 — get the prerequisites

```bash
node -v        # expect v22.x (or newer LTS)
npm -v         # expect 10.x or newer
```

If either fails, install Node.js 22 LTS from nodejs.org (or use your team's supported version manager) and re-run the checks. You also want a terminal you can type curl in, and VS Code or any editor with ESLint support.

### Step 2 — install and boot

```bash
cd app
npm install          # installs dependencies (sqlite ships prebuilt binaries)
npm run dev          # starts tsx watch on port 4000
```

In a second terminal:

```bash
curl http://localhost:4000/api/v1/health
# {"status":"ok","service":"aerodesk-api","version":"1.0.0",...}

curl "http://localhost:4000/api/v1/flights?from=SIN&to=SYD"
# one seeded flight: SL601, SIN → SYD (illustrative sample data)
```

Seed data loads with `npm run seed` (or automatically on boot when `SEED_ON_BOOT=true`). Two accounts exist out of the box: `admin@aerodesk.example` / `ChangeMe-Admin-2026` and `traveler@aerodesk.example` / `Traveler-Demo-2026` — both for local development only.

### Step 3 — walk the tree

Read these files in this order; each one earns you a layer of the map above:

| Order | File | What you learn |
| --- | --- | --- |
| 1 | `app/src/server.ts` | boot, migrations on start, graceful shutdown |
| 2 | `app/src/app.ts` | middleware order, router mounting |
| 3 | `app/src/routes/flights.ts` | public search + admin CRUD in one router |
| 4 | `app/src/middleware/validate.ts` | Zod at the boundary |
| 5 | `app/src/models/flight.ts` | typed model definitions |
| 6 | `app/src/db/migrate.ts` | how tables are born |

## The Verification

You are done with this part when all of the following are true:

- [ ] `curl http://localhost:4000/api/v1/health` returns `"status":"ok"`.
- [ ] You can explain, without looking, why the error handler is mounted **last** in `app.ts`.
- [ ] `npm test --prefix app` (from the repo root: `npm run test:app`) passes 45 green tests.
- [ ] You located the flight search route and can name the five models it `include`s.

**Checkpoints:** run the Part 00 quiz on the portal's Assessments page; the workbook's setup section doubles as your environment worksheet.

:::applied
Sandbox twin: open the portal's Live Demo and book a seat on flight SL199. Watch the request pipeline log on the right — you are looking at the same layers you just walked, running client-side.
:::

:::deep
Why `createApp(models)` instead of a top-level singleton? Dependency injection at the composition root is what allows the test suite to build a fully wired application per test fork on a private in-memory database. Files that construct things are the *composition root*; everything below them should be constructible, never self-starting. This one decision drives the entire testability story of Parts 05–06.
:::

---

*Next: [Part 01 — Node.js Runtime Foundations](part-01-runtime-foundations.md)* — where the single-threaded magic actually happens.
