# Chapter 0 — Introduction: How to Read This Book

> **What** — a complete, single-case-study book that takes you from "Node.js runs JavaScript on servers" to shipping a production-grade REST API.
> **Why** — fragments teach syntax; a coherent application teaches judgment. You will follow one API — the AeroDesk airline booking system — from its first health check to its deployment checklist.
> **When** — whenever you have decided that backend work is part of your job: new backend engineers, frontend engineers going full-stack, and technical leads who need to review what their teams build.
> **How** — eight chapters, each with runnable code from the real repository, two kinds of callout boxes, figures that fit in your head, and self-checks that tell you whether to move on.

## Welcome

If you have written some JavaScript — a few event listeners, a script, maybe a React component — you already know enough to start this book. Everything server-side is built from the same JavaScript you know, plus one genuinely new idea: the event loop. We will meet it properly in Chapter 1 and never leave it behind.

This book is deliberately opinionated about *how* you learn:

1. **One case study, all the way down.** Every chapter works on the same application: **AeroDesk**, a REST API for an airline that manages airlines, airports, airplanes, flights, and bookings, with customer and administrator roles. When Chapter 3 teaches associations, you will meet the exact problem AeroDesk has — a flight that references two airports — instead of a hypothetical one.
2. **Real code, never pseudo-code.** Every listing is quoted or adapted from the actual repository that ships with this book. If a chapter says a route returns 409, the tests prove it.
3. **Four questions before every chapter** — what, why, when, how — so you always know where you are and why it matters.
4. **Two kinds of boxes, honestly labeled.** *Key Concept* boxes compress what you must remember. *Pitfall Trap* boxes describe mistakes that are easy to make, what they look like when they bite, and how to recover.

## The case study: AeroDesk

Imagine a small regional airline — call it SkyLine Airways (an invented operator; all airlines, airports, and prices in this book are illustrative sample data). SkyLine wants an API its booking app, check-in kiosks, and operations dashboards can share. From that brief, we derive the domain:

| Concept | Model | Example rules |
| --- | --- | --- |
| Who flies | `User` | email + password, `customer` or `admin` role |
| Who sells | `Airline` | unique 2–3 letter code, URL-safe slug |
| Where | `Airport` | 3-letter IATA-style code (SIN, KUL, SYD…) |
| What they fly | `Airplane` | model number, seat capacity (an E190-E2 has 106 seats) |
| When | `Flight` | departure/arrival times, price in integer cents, status |
| Who goes | `Booking` | seats, class (economy or business at 2.5×), confirmed/cancelled |

The interesting engineering lives in the rules: a flight cannot be overbooked (capacity checks run inside a transaction), a cancelled flight cannot be revived, a flight with confirmed bookings cannot be deleted, and no endpoint ever reveals whether an email has an account. None of these rules is hard. All of them are easy to get subtly wrong — which is exactly what a book should walk you through.

The full source ships in the repository under `app/`: about two dozen small TypeScript files, 45 automated tests, a migration system, and a seeder with sample data. The companion workbook rebuilds its trickiest paths by hand.

## What you need before Chapter 1

You need Node.js 22 LTS (the current long-term-support line), npm (bundled with Node), a code editor, and a terminal. Verify your setup:

```bash
node -v     # v22.x or newer LTS
npm -v      # 10.x or newer
```

Then boot the case study:

```bash
cd app
npm install
npm run dev
```

In a second terminal:

```bash
curl http://localhost:4000/api/v1/health
# {"status":"ok","service":"aerodesk-api","version":"1.0.0", ...}
```

That response is the book's front door. Behind it sit the layers we will spend eight chapters on.

## The route through the material

The chapters build in dependency order — each one compiles on top of the last:

- **Chapter 1 — Runtime Foundations.** The event loop, microtasks versus macrotasks, async patterns, and modules. The mental model everything else rests on.
- **Chapter 2 — Your First API Server.** Express 5: the middleware pipeline, routing, and the error envelope that stays consistent for the whole book.
- **Chapter 3 — The Data Layer.** Sequelize models, associations (including the double-airport alias), and querying.
- **Chapter 4 — Migrations, Seeds & Transactions.** Schema as reviewable code, idempotent sample data, and the booking transaction that makes overbooking impossible.
- **Chapter 5 — Validation & Errors.** Zod schemas at the boundary, one error shape everywhere, and what Express 5 changed about async errors.
- **Chapter 6 — Security.** Password hashing, JWTs, role-based access control, security headers, rate limiting, and injection defense.
- **Chapter 7 — Testing & Quality.** Vitest and Supertest against an app factory: deterministic, fork-isolated, exact.
- **Chapter 8 — Production.** Configuration discipline, structured logging, graceful shutdown, deployment — and the checklist to tape beside your monitor.

Two companions travel with the book:

- **The tutorial series** (Parts 00–06) is the hands-on remix of these chapters, structured as *The Target → The Concept → The Implementation → The Verification* — built for doing, not reading.
- **The companion workbook** contains eight labs with full worked solutions, worksheets, and debugging challenges. The labs are where knowledge becomes muscle memory.

If you are studying with a cohort, the student guide maps this book to a six-week calendar; trainers get a facilitation guide with timetables and demo scripts.

> Key Concept — Layers pay rent. Every chapter adds exactly one layer (runtime → HTTP → data → validation → security → tests → operations), and every layer keeps the previous ones intact. When something breaks later, the layer map tells you where to look first — that diagnosis skill, not syntax, is what makes senior engineers senior.

## Conventions used in this book

- Commands assume a macOS/Linux-style shell; Windows users should use PowerShell or WSL equivalents.
- All prices are integer cents (`priceCents`); display divides by 100.
- All airline/airport/airplane names and prices are illustrative sample data invented for this course.
- Seed accounts (`admin@aerodesk.example`, `traveler@aerodesk.example`) exist for local development only — never ship default credentials anywhere.
- Figures are ASCII so they render everywhere, including in Word and on paper.

## How to read if you are in a hurry

If you must ship something this month: Chapters 1, 2, 3, and 4 form the minimum path to a working API with a safe data layer. Chapter 6 is non-negotiable before you accept a stranger's request on the public internet. Chapter 7 pays for itself the first time a change "worked locally". Chapter 8 is the difference between a demo and a service. If you only have one week, do the tutorial series (Parts 00–06) and work the workbook labs — they compress the same route for hands-on learners.

## In This Chapter You Learned

- The book follows one case study — the AeroDesk airline booking API — from first boot to production.
- The domain models (User, Airline, Airport, Airplane, Flight, Booking) and the business rules that make them worth studying.
- The chapter sequence builds in dependency order, and the tutorial series and workbook are companions, not replacements.
- Setup requires Node.js 22 LTS and `npm install && npm run dev` in `app/`.
- All sample data is illustrative; seed credentials are development-only.

## Check Yourself

**1. Why does the entire book use one application instead of independent examples?**
Answer: Because judgment — knowing which layer a change belongs in — comes from seeing one system change coherently; fragments never build that map.

**2. Where must you never use the seed credentials shipped with the repository?**
Answer: Anywhere reachable by other humans. They exist for local development and tests only; production configuration demands a fresh, secret `JWT_SECRET` and real user management.

**3. What are the two kinds of callout boxes, and when should you slow down for each?**
Answer: *Key Concept* boxes compress must-remember ideas; *Pitfall Trap* boxes describe easy-to-make mistakes — slow down for the traps, because each one is cheaper to read than to debug.

**4. Which chapter would you re-read if a request returned a stack trace in its error body?**
Answer: Chapter 5 — the central error handler's job is exactly that no leak happens; a stack trace in a response means the handler was bypassed or mounted in the wrong order.
