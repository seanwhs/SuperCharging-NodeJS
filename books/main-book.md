# Supercharging Node.js Applications

## From Fundamentals to Production-Ready APIs

**A complete, case-driven course on building the AeroDesk airline booking API with Node.js 22, TypeScript 5, Express 5, and Sequelize 6**

*Draft Edition*

---

**Author**

Sean Wong is an Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.

---

**About this edition**

This is the Draft Edition of the main book: the content is complete and unabridged — the label marks the packaging, not gaps in the text. Code listings quote the accompanying open-source repository, which carries the same case study, the same tests, and the same roadmap.

**License.** Source code in the repository is MIT-licensed. The book's text and figures are released under CC BY-SA 4.0 — attribution: Sean Wong, with share-alike for adaptations. Third-party dependencies carry their own licenses, catalogued in `THIRD_PARTY_NOTICES.md`.

**Companions.** Companion Workbook (labs, worksheets, full answer keys) · Tutorial Series Parts 00–06 · Student Guide · Trainer Guide · Learning portal with embedded sandbox, 3D simulator, and assessments.

---

## Contents

- Chapter 0 — Introduction: How to Read This Book
- Chapter 1 — Runtime Foundations: The Event Loop, Async & Modules
- Chapter 2 — Your First API Server: Express 5, Middleware & Errors
- Chapter 3 — The Data Layer: Sequelize Models & Associations
- Chapter 4 — Migrations, Seeds & Transactions
- Chapter 5 — Validation, Errors & the Envelope
- Chapter 6 — Security: Hashing, JWTs, RBAC & the Outer Walls
- Chapter 7 — Testing & Quality Gates
- Chapter 8 — Production Readiness
- Appendix A — Glossary
- Appendix B — Further Reading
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
## Chapter 1 — The Node.js Runtime: The Event Loop, Async Patterns, and Modules

**What** — the Node.js runtime is the program that loads your JavaScript, wires it to the operating system, and decides which piece of your code runs next.

**Why** — every performance decision you will make in an API server, from database calls to request handling, only makes sense once you understand how the runtime executes code.

**When** — from the very first `node` command you type, through every `await` you write in the AeroDesk API for the rest of this book.

**How** — by running small, honest experiments at the terminal: a demo that prints lines out of order, a loop that freezes a server, and the three async styles you will use daily.

### 1.1 What Is a Runtime, Exactly?

You already know JavaScript as a language. A language, by itself, cannot read a file, open a network socket, or measure time — those are operating system jobs. A runtime (not "run-time", always one word) is the program that surrounds the language and provides those abilities: it parses your code, executes it, hands it built-in modules like `node:fs` and `node:http`, and mediates every conversation between your JavaScript and the machine underneath.

In the browser, the runtime is the browser engine plus Web APIs such as `fetch` and `setTimeout`. On the server, the runtime you care about is Node.js. Node.js bundles three things: V8, the JavaScript engine that actually executes your code; libuv, the C library that talks to the operating system for files, sockets, and timers; and a set of core modules (`fs`, `http`, `crypto`, `path`, and friends) that expose those abilities to your code.

One property of this arrangement causes most of the joy and most of the confusion in Node.js work: JavaScript itself runs on a single thread. One call stack, one piece of code at a time. The heavy lifting — waiting for a disk, a database, or the network — is delegated to libuv and the operating system, which work in parallel behind your back. Your job as an API author is to never get in that single thread's way. The rest of this chapter is about how.

Before anything else, confirm your toolkit. Open a terminal and run:

```bash
node --version
```

You should see a version of 22 or higher — this book targets Node.js 22 LTS, the long-term-support line AeroDesk is built on. Throughout the book, every snippet marked with a filename is meant to be run, broken, and rerun. Reading about an event loop builds a mental model; watching a zero-millisecond timer lose to a promise builds a conviction.

### 1.2 The Event Loop: The Conductor

The heart of the runtime is the event loop — the conductor that decides which piece of JavaScript runs next. It is not a separate thread you spawn and not a timer; it is a loop the process runs over and over for its entire life: take a job, run it to completion, take the next job, repeat.

Three places hold the jobs:

- The **call stack** is where your functions execute right now. JavaScript is single-threaded, so there is exactly one, and whatever is on it must finish before anything else runs.
- The **microtask queue** holds promise reactions — the continuations of `await`, `.then()` callbacks, and work scheduled with `queueMicrotask`. It has VIP priority: after the current code finishes, the entire microtask queue is drained before anything else happens.
- The **macrotask** side is served by libuv's phases — timers, pending callbacks, the poll phase for I/O, and the check phase. `setTimeout` callbacks, completed file reads, and incoming socket data all enter these phases through what is traditionally called the callback queue. One phase batch runs per loop iteration.

When you type `node app.ts`, the runtime pushes your top-level script onto the call stack, runs it, then settles into the loop forever — which is why a server process keeps living after the last line of your script has executed.

Trace one real request through the diagram. An HTTP request arrives on a socket; libuv's poll phase notices data ready to read, parses it, and places your handler's invocation into the queue. The loop finishes whatever it was doing, drains any pending microtasks, picks up that job, and your handler runs on the call stack. Inside the handler you `await` a database query — the function suspends, the stack empties, the loop is free again, and other requests flow through while libuv waits on the database socket. When the database answers, the continuation of your handler enters the microtask queue and finishes the job. One thread, hundreds of concurrent requests, and not a single lock in your code.

```text
              +-----------------------------+
              |        the call stack       |
              |  one JavaScript frame at a  |
              |  time; the loop waits for   |
              |  this to empty              |
              +--------------+--------------+
                             |
              stack empty? take the next job
                             |
    +------------------------v--------------------------+
    |                the microtask queue                |
    |   promise reactions, await continuations,         |
    |   queueMicrotask callbacks                        |
    |   drained COMPLETELY before anything else runs    |
    +------------------------+--------------------------+
                             |
    +------------------------v--------------------------+
    |        libuv phases (macrotask callbacks)         |
    |    timers -> pending -> poll -> check -> close    |
    |    setTimeout, I/O completions, setImmediate      |
    |    (the callback queue feeds these phases)        |
    +---------------------------------------------------+
```

**Figure ch1-1 — The Node.js event loop and its three waiting rooms.**

> Key Concept — Run to completion. Whatever function is on the call stack owns the thread until it returns. No request handler, timer, or promise can interrupt it halfway. This is why Node.js frees you from most classic threading bugs (two handlers cannot corrupt the same variable mid-statement) — and why one slow synchronous function stalls everything, as you will see first-hand in a Pitfall Trap below.

### 1.3 Microtask vs Macrotask: Proof by Node

The ordering rule sounds abstract until you prove it in ninety seconds. Save this file as `order-demo.mjs` and run it with `node order-demo.mjs`.

```js
// order-demo.mjs
console.log('1: script start');

setTimeout(() => {
  console.log('4: setTimeout (macrotask)');
}, 0);

Promise.resolve().then(() => {
  console.log('3: promise then (microtask)');
});

console.log('2: script end');
```

The printed output, always in this order:

```text
1: script start
2: script end
3: promise then (microtask)
4: setTimeout (macrotask)
```

Walk through it. Lines one and two are plain synchronous statements, so they print immediately in order. The `setTimeout` schedules its callback onto the timer phase of the loop — a macrotask — even with a delay of zero milliseconds. The promise's `.then()` schedules its reaction onto the microtask queue. When the script itself finishes, the runtime drains the microtask queue completely before it picks up the very first macrotask, so the promise callback beats the zero-millisecond timer. Every single time.

This ordering matters in real APIs. Microtasks are where `await` continuations live, so everything after an `await` in your controller runs before any newly fired timer or I/O callback. When two pieces of code race — say, a response timeout versus the database finally answering — the microtask/macrotask split decides who wins.

### 1.4 Three Generations of Async: Callbacks, Promises, async/await

Node.js grew up with three styles for expressing "start this now, continue when it finishes". You will read all three in the wild, so recognize each. The task in the examples below is deliberately trivial — wait half a second, then report — so the *shape* of each style is all you see.

First generation: the error-first callback. The convention is that the callback's first parameter is the error (or `null`), which forces you to handle failure at every call site.

```js
// callback style
function delay(ms, callback) {
  setTimeout(() => callback(null), ms);
}

delay(500, (err) => {
  if (err) {
    console.error('failed:', err);
    return;
  }
  console.log('boarded (callback style)');
});
```

Chaining several steps means nesting callbacks inside callbacks — the shape the community nicknamed "callback hell". Second generation: the promise, an object representing a future result, with two possible endings (fulfilled with a value, or rejected with an error) and a `.then()/.catch()` API that lets you chain steps flat.

```js
// promise style
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

delay(500)
  .then(() => console.log('boarded (promise style)'))
  .catch((err) => console.error('failed:', err));
```

The pain shows the moment a second step depends on the first. Suppose you must wait for boarding to open, then assign a seat. Callback style nests:

```js
delay(500, (err) => {
  if (err) {
    console.error('failed:', err);
    return;
  }
  assignSeat((err2, seat) => {
    if (err2) {
      console.error('failed:', err2);
      return;
    }
    console.log(`boarded at seat ${seat}`);
  });
});
```

Three steps deep and you are already checking errors twice and tracking two callback parameters. Promise style flattens the same logic into a chain, with one `.catch()` for the whole sequence:

```js
delay(500)
  .then(() => assignSeatPromise())
  .then((seat) => console.log(`boarded at seat ${seat}`))
  .catch((err) => console.error('failed:', err));
```

Third generation: `async`/`await`, which is syntax sugar over promises rather than a new mechanism. Marking a function `async` makes it return a promise; `await` inside it suspends that function until the promise settles, while the rest of the event loop keeps working. The continuation lands on the microtask queue you met in the last section.

```js
// async/await style — the style AeroDesk uses everywhere
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function assignSeatPromise() {
  return Promise.resolve('23A');
}

async function boardPassenger() {
  await delay(500);
  const seat = await assignSeatPromise();
  console.log(`boarded at seat ${seat}`);
}

boardPassenger();
```

Read the `async` version aloud: wait, then assign, then log — the control flow reads top to bottom exactly the way it executes, and one `try/catch` (shown in the next section) covers all three steps. That readability is why every handler in this book's API is an `async` function.

> Key Concept — async/await is promises in disguise. `await` does not remove promises; it removes the `.then()` ceremony. An `async` function always returns a promise, whether or not you write `return` — which is exactly why forgetting to `await` a call (the second Pitfall Trap below) produces a silent, floating promise instead of a loud error.

### 1.5 Error Propagation in Async Code

In synchronous code, an uncaught `throw` travels up the call stack until some `try/catch` catches it or the process dies. Async code obeys the same law with one twist: once work crosses an `await`, the error travels through the *promise chain*, not the physical stack. The practical consequence is pleasant — a plain `try/catch` around an `await` catches everything that happens inside, including errors thrown three helper functions deeper.

```js
// error-demo.mjs
async function loadFlight(id) {
  if (!id) {
    throw new Error('flight id is required');
  }
  return { id, status: 'scheduled' };
}

async function main() {
  try {
    const flight = await loadFlight('');
    console.log(flight);
  } catch (err) {
    console.error('handled:', err.message);
  }
}

main();
```

Run it and you get `handled: flight id is required`. The `throw` inside `loadFlight` became a rejected promise, the rejection flowed out of the `await`, and `catch` intercepted it. This is precisely how AeroDesk route handlers work: they throw `ApiError` instances freely, and a central error handler several layers away (Chapter 5) catches and translates them.

Two refinements round out the picture. First, errors propagate *through* intermediate functions: if `loadFlight` calls `fetchSchedule` which calls `parseTimetable`, an error thrown in `parseTimetable` rejects every promise in the chain and lands in whatever `catch` wraps the outermost `await` — you do not need try/catch at every layer, only at the layer that can actually respond to the problem. Second, a `finally` block runs on both outcomes, which is the natural home for cleanup such as closing a file handle or stopping a spinner. One rule of thumb ties it together: catch an error where you can *do something* about it, and rethrow (or wrap in your own error type, as AeroDesk's `ApiError` does) when you cannot.

The failure mode to fear is a rejection that *nobody* handles. The runtime notices an orphaned rejection and, since Node.js 15, treats it as fatal: it prints the error and kills the process. That is a sane default for a script, but a running server installs a last-resort handler instead. AeroDesk does exactly that at the bottom of `src/server.ts`:

```ts
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'unhandled rejection');
});
```

The server survives and the failure is logged — availability preserved — but the correct fix is always upstream: never let a rejection go unhandled in the first place.

### 1.6 Non-blocking I/O: The MRT Analogy

Here is the whole runtime, as a morning on the Singapore MRT. The train is the call stack, and the driver is the event loop. Passengers board and tap out at stations — those are I/O operations: a file read, a database query, an HTTP response being written. The crucial design decision: the driver never stops the train to watch one passenger finish tapping their card. Station staff (libuv and the operating system, working off your single thread) handle the card machines, and the moment a passenger is through, an announcement goes out — which is your callback being placed into the callback queue for the driver to pick up on the next pass.

A blocking call is a driver who stops the whole train between stations because one passenger's card will not scan, and stands there for two seconds while every other passenger — every other HTTP request — waits. A non-blocking I/O call is the driver's normal behavior: hand the matter to station staff, keep the train moving, get told when it is resolved. When a large payload arrives, it arrives in chunks the way crowds arrive through fare gates — that is the world of buffers and streams, which Part 01 of the tutorial series tours alongside these foundations.

In code, the difference is the function family you pick:

```js
import { readFileSync } from 'node:fs';        // blocking: train stops
import { readFile } from 'node:fs/promises';   // non-blocking: train moves

const ticketSync = readFileSync('boarding-pass.txt', 'utf8');
const ticket = await readFile('boarding-pass.txt', 'utf8');
```

The first line parks the entire process — no other request is accepted — until the disk answers. The second yields control at the `await`, lets other requests through, and resumes on the microtask queue. In an API server, the second is the only acceptable default.

Put the analogy on rails, literally. Request A lands: a customer in Tampines wants flight SL101. The handler `await`s the database — the "station staff" go off to check seat availability. While they are gone, request B lands from Jurong: another customer, another flight, and its handler starts running immediately on the now-empty call stack. When the database answers request A, the announcement (a microtask) brings A's handler back, and it writes its response. Neither customer ever waited for the other; the single driver served both trains because neither driver ever stood still. That is the non-blocking I/O promise, and it is why a modest laptop running Node.js can hold thousands of open connections — they are nearly all just waiting, and waiting is cheap.

### 1.7 The Module System: ESM and the Famous .js Extension

Aerospace-grade code needs modules: named units that export some identifiers and import others. AeroDesk uses ECMAScript modules (ESM) — the standardized `import`/`export` syntax — everywhere, and enables it with a single line in `package.json`:

```json
{
  "type": "module"
}
```

Imports in this book look like this (a real line from `src/lib/tokens.ts`):

```ts
import { env } from '../config/env.js';
```

Look closely at the extension: the file on disk is `config/env.ts`, yet the import says `.js`. With TypeScript's `module` and `moduleResolution` settings set to `NodeNext` — AeroDesk's choice in `tsconfig.json` — this is mandatory, and the reason is worth internalizing rather than memorizing.

```json
{
  "compilerOptions": {
    "module": "NodeNext",
    "moduleResolution": "NodeNext"
  }
}
```

TypeScript does not rewrite import specifiers when it compiles: whatever string you write travels verbatim into the emitted JavaScript. Under NodeNext, your `.ts` source compiles to a `.js` file, and at runtime Node.js executes that `.js` file. Node's ESM loader, unlike the old CommonJS `require`, does not guess extensions — `import './config/env'` would simply fail to resolve. So the specifier must already be valid *in the compiled world*: it must name the real `.js` file that will exist. You write `.js` in TypeScript because the path describes the output, not the input. Every relative import in this book — and every error message you will ever get for forgetting it — traces back to that one fact.

Exports are the other half of the contract, and ESM keeps them explicit. A module decides exactly what it makes public — here is the complete error type that AeroDesk's routes will throw for the rest of the book, straight from `src/lib/errors.ts`:

```ts
export type ApiErrorCode =
  | 'bad_request'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'internal_error';

/**
 * The single error type route handlers are expected to throw. Everything
 * that reaches the client goes through this class so the JSON error shape
 * stays consistent: { error: { code, message, details? } }.
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly details?: unknown;

  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, ApiError);
  }

  static badRequest(message = 'Malformed request', details?: unknown): ApiError {
    return new ApiError(400, 'bad_request', message, details);
  }

  static validationError(details: unknown): ApiError {
    return new ApiError(400, 'validation_error', 'Validation failed', details);
  }

  static unauthorized(message = 'Authentication required'): ApiError {
    return new ApiError(401, 'unauthorized', message);
  }

  static forbidden(message = 'You do not have permission to perform this action'): ApiError {
    return new ApiError(403, 'forbidden', message);
  }

  static notFound(message = 'Resource not found'): ApiError {
    return new ApiError(404, 'not_found', message);
  }

  static conflict(message: string, details?: unknown): ApiError {
    return new ApiError(409, 'conflict', message, details);
  }
}
```

and consumers name exactly what they take:

```ts
// from src/routes/auth.ts — a real import
import { ApiError } from '../lib/errors.js';
```

`export` publishes; the brace list imports; anything not exported stays private to the module. That boundary is what lets Chapter 5 swap an entire error strategy without touching the forty places that import `ApiError`.

> Key Concept — The import specifier describes the compiled world. Under `NodeNext`, write the path of the file that will exist after compilation: `.js` for a `.ts` source. The rule feels backwards on day one and automatic by week two.

### Pitfalls: Two Ways to Wreck a Healthy Loop

> Pitfall Trap — Blocking the event loop with a synchronous spin. A developer needs to "wait a moment" in a handler and writes a busy-wait loop: `while (Date.now() < end) { /* spin */ }`. For those two seconds the call stack is never empty, so the event loop cannot take a single new job: health checks time out, every customer's request queues up, and the server looks dead while using zero CPU for anything useful. Symptom: the whole API freezes at once, but only for one user's action. Fix: never busy-wait. Yield with `await` (an `await` suspends the function and frees the loop), schedule follow-up work on timers, and push genuinely CPU-heavy computation into a worker thread or a separate service.

```js
// cpu-hog.mjs — run it next to a dev server and watch requests stall
const end = Date.now() + 2000;
while (Date.now() < end) {
  // spin: every incoming request queues behind this loop
}
console.log('finally free');
```

> Pitfall Trap — The floating promise: calling an async function without `await`. An `async` call returns a promise immediately; if nobody awaits it and nobody attaches a `.catch()`, the promise floats. Errors vanish into an unhandled rejection that surfaces late — often as a mysterious server crash after the response was already sent. Symptom: a function "sometimes does not run", and logs show `unhandledRejection` entries with no obvious caller. Fix: `await` every async call you care about, attach a `.catch()` when you deliberately fire-and-forget, and let a lint rule flag orphaned promises.

```js
// floating.mjs
async function loadFlight(id) {
  if (!id) {
    throw new Error('flight id is required');
  }
  return { id, status: 'scheduled' };
}

loadFlight(''); // a rejected promise nobody handles
console.log('script end');
```

Run this and `script end` prints first, then Node 22 prints `Error: flight id is required` and exits with a failure code. The rejection could not be delivered to anyone, so the runtime escalated.

### In This Chapter You Learned

- A runtime wraps a language with the machinery to execute it: for Node.js that is V8 plus libuv plus core modules, all orchestrated around one JavaScript thread.
- The event loop takes jobs one at a time from the call stack, then drains the microtask queue completely before serving the next macrotask batch from libuv's phases.
- Promises beat callbacks for composition, and `async/await` is promises with better syntax — every `await` continuation rides the microtask queue.
- Errors in async code flow through promise chains; `try/catch` around an `await` catches them, and orphaned rejections become `unhandledRejection` events.
- Non-blocking I/O means delegating waits to libuv and the OS while the single JavaScript thread keeps serving other requests — the MRT driver never stops the train for one fare card.
- ESM is AeroDesk's module system, and under TypeScript's `NodeNext` every relative import names the compiled `.js` file, not the `.ts` source.

### Check Yourself

**Q1.** Why does the promise callback in `order-demo.mjs` print before the `setTimeout` callback, even though the timer delay is zero?

Answer: Because the microtask queue drains completely after the script finishes, before the event loop serves any macrotask; `Promise.resolve().then` schedules a microtask while `setTimeout` schedules a macrotask on the timer phase, so the microtask wins regardless of the timer's delay.

**Q2.** A teammate says "Node.js is single-threaded, so it can never do two things at once." What is the precise correction?

Answer: JavaScript execution is single-threaded — one call stack — but libuv and the operating system perform I/O (disk, network, timers) concurrently in parallel, then deliver results back as callbacks the loop picks up; the concurrency lives in the I/O layer, not in your JavaScript.

**Q3.** What exactly is wrong with `import { User } from './models/user';` in a TypeScript file compiled with `NodeNext`?

Answer: The specifier lacks the `.js` extension. TypeScript emits the specifier verbatim, and Node's ESM loader does not guess extensions at runtime, so resolution fails; the correct specifier is `./models/user.js`, which maps to the compiled output of `user.ts`.

**Q4.** An endpoint sometimes logs `unhandled rejection` and the booking it was supposed to create never appears. Name the likely code smell and the fix.

Answer: A floating promise — an async function was called without `await` (or without a `.catch()`), so its rejection went unhandled and its work was abandoned mid-flight; the fix is to `await` the call inside a `try/catch` (or attach a `.catch()` when fire-and-forget is intentional) so errors are handled and the work completes or fails loudly.
## Chapter 2 — Express 5: Routing, Middleware, and the Anatomy of an API

**What** — Express is a minimal web framework that turns Node.js's raw HTTP machinery into a routing table plus a composable pipeline of middleware.

**Why** — writing an airline booking API by hand-dispatching URLs is possible but unsustainable; a framework gives you predictable structure where every handler, guard, and error path lives.

**When** — the moment you move from "a script that listens on a port" to "an API with many endpoints, shared concerns, and a contract" — which is Chapter 2 of any serious backend journey.

**How** — by reading the real `app.ts` of AeroDesk line by line, tracing a request through the middleware pipeline, and learning the two Express 5 changes that reshape how handlers are written.

### 2.1 HTTP Servers from First Principles

Strip away every framework and a Node.js web server is one function call. The built-in `node:http` module creates a server, hands you each incoming request as a pair — a `req` object with method, URL, and headers, and a `res` object you write the answer into — and leaves the rest to you.

```js
// raw-server.mjs
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/api/v1/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'aerodesk-api' }));
    return;
  }
  res.writeHead(404, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ error: { code: 'not_found' } }));
});

server.listen(4000, () => {
  console.log('listening on port 4000');
});
```

Run it, visit `http://localhost:4000/api/v1/health`, and you have served your first HTTP response: a status code (200), a header block, and a JSON body. Every API you will ever build is still this exchange underneath — request in, status plus payload out. HTTP itself is a small protocol: a method says the intent (`GET` reads, `POST` creates, `PUT`/`PATCH` update, `DELETE` removes), the path says which resource, headers carry metadata like content type and authorization, and the body carries the payload.

The raw version works, and it is worth running once, because it exposes exactly what you hand to a framework. This server cannot match patterns such as `/api/v1/airlines/:id`, cannot parse a JSON request body, cannot funnel errors to one place, and grows a comma jungle of `if` statements with every endpoint you add. Twenty routes in, that file is where joy goes to die.

Status codes deserve thirty seconds of shared vocabulary, because the rest of the book leans on them constantly. The families are what matter: **2xx** means success (200 for reads and updates, 201 for creations, 204 for successful deletes that return nothing), **4xx** means the client made a mistake (400 malformed, 401 unauthenticated, 403 unauthorized, 404 unknown, 409 conflict), and **5xx** means the server failed itself (500 for unhandled errors). AeroDesk encodes exactly these in `ApiError` — you saw the class in Chapter 1 — and every middleware in this chapter conspires to make sure no other status code is ever invented ad hoc.

### 2.2 Why a Framework

A web framework is a set of decisions already made for you. Express makes three, and each removes a whole category of bookkeeping:

- **A routing table** — you declare method plus path pattern plus handler, and the framework does pattern matching, including named parameters like `/:id`.
- **A middleware pipeline** — every request flows through an ordered list of functions, so cross-cutting concerns (security headers, body parsing, logging) attach once and apply everywhere.
- **Conventions for `req` and `res`** — parsed query strings, typed body access, helpers like `res.json()` and `res.status()`, so every handler looks like every other handler.

Just as important is what Express deliberately does *not* do: no validation, no authentication, no database layer, no opinion about your folder structure. It is the skeleton; AeroDesk adds muscle in the form of Zod schemas (Chapter 5), JWT guards (Chapter 6), and Sequelize models (Chapter 3). That minimalism is why Express remains the most widely deployed Node.js framework a decade into its life — and why learning it transfers to every framework built in its image.

### 2.3 Anatomy of AeroDesk: the Application Factory

AeroDesk's entire HTTP surface is assembled in one small file, `src/app.ts`. This is the real thing, complete:

```ts
import express, { type Express } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';
import type { AeroDeskModels } from './models/index.js';
import { requestContext } from './middleware/context.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFoundHandler } from './middleware/notFound.js';
import { createHealthRouter } from './routes/health.js';
import { createAuthRouter } from './routes/auth.js';
import { createAirlinesRouter } from './routes/airlines.js';
import { createAirportsRouter } from './routes/airports.js';
import { createAirplanesRouter } from './routes/airplanes.js';
import { createFlightsRouter } from './routes/flights.js';
import { createBookingsRouter } from './routes/bookings.js';
import { createStatsRouter } from './routes/stats.js';

/**
 * Application factory: build a fully wired Express app around a models
 * instance without binding a port. server.ts calls this once for real; the
 * test suite calls it per test file with an in-memory database.
 */
export function createApp(models: AeroDeskModels): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.CORS_ORIGIN === '*'
          ? true
          : env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestContext);

  // Brute-force guard for credential endpoints. Global API limits belong on
  // your reverse proxy or gateway, not in the app.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: {
        code: 'rate_limited',
        message: 'Too many authentication attempts; try again in 15 minutes',
      },
    },
  });

  app.use('/api/v1/health', createHealthRouter());
  app.use('/api/v1/auth', authLimiter, createAuthRouter(models));
  app.use('/api/v1/airlines', createAirlinesRouter(models));
  app.use('/api/v1/airports', createAirportsRouter(models));
  app.use('/api/v1/airplanes', createAirplanesRouter(models));
  app.use('/api/v1/flights', createFlightsRouter(models));
  app.use('/api/v1/bookings', createBookingsRouter(models));
  app.use('/api/v1/stats', createStatsRouter(models));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
```

Three design decisions deserve your attention. First, `createApp` is a *factory*: it builds and returns an Express application but never calls `.listen()`. Binding the port happens in `src/server.ts`, which also runs migrations and seeds first. That separation means the test suite (Chapter 7) can build a complete app against an in-memory database and poke it with HTTP requests — no port, no process, no cleanup. Second, the app is built *around* a `models` object passed in from outside, a lightweight form of dependency injection: routers receive it and can touch the database, while `app.ts` itself stays database-agnostic. Third, the last two lines register the two middlewares that catch everything the routers did not: unmatched routes fall through to `notFoundHandler`, and thrown errors land in `errorHandler`.

The simplest router shows the factory shape at small scale. `src/routes/health.ts`, complete:

```ts
import { Router } from 'express';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'aerodesk-api',
      version: '1.0.0',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
```

A `Router` is a mini-application: it owns its own routes and middleware and mounts under a prefix. Mounted at `/api/v1/health`, the route path `'/'` answers `GET /api/v1/health`. The `_req` parameter's leading underscore is a TypeScript convention meaning "declared because the signature requires it, deliberately unused".

### 2.4 The Middleware Pipeline

Middleware is a function with the signature `(req, res, next)`. It inspects or modifies the request, then either responds itself or calls `next()` to pass control to the next middleware in line. Order of registration is order of execution — the pipeline is the program. Here is AeroDesk's logging middleware, `src/middleware/context.ts`, complete:

```ts
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../lib/logger.js';

/**
 * Attaches a request id (honoring an inbound X-Request-Id) and emits one
 * structured log line per finished request. Correlating logs by request id
 * is the fastest debugging win once more than one service exists.
 */
export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
  const startedAt = process.hrtime.bigint();
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    logger.info(
      {
        requestId,
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      },
      'request',
    );
  });

  next();
}
```

Notice the `res.on('finish', ...)` trick: middleware can act *after* the response too, because the pipeline is a chain of registrations, not a single pass. The `finish` event fires when the response bytes have gone out, which is the correct moment to log the status code and duration. Note also that `requestContext` ends with `next()` — every middleware must either respond or pass the baton; do neither and the request hangs forever.

```text
                        the middleware pipeline

 request
    |
    v
 [helmet] -> [cors] -> [json parser] -> [requestContext]
    |
    v
 [router: /api/v1/airlines]
    |
    v
 [validate] -> [requireAuth] -> [requireRole] -> [controller]
                                                  |
                                                  | res.json(...)
                                                  v
                                              [response]
    |
    | any middleware or handler throws
    v
 [errorHandler] ---------> error JSON response
```

**Figure ch2-1 — A request's path through AeroDesk's middleware, router-level guards, and the error funnel.**

Reading Figure ch2-1 top to bottom mirrors how `app.ts` registers things: five application-level middlewares run for every request, then the matching router's own guards run, then the controller responds. The error funnel is the escape hatch: a throw at *any* stage short-circuits the rest of the pipeline and lands in `errorHandler`, which is the only place in the codebase allowed to translate an error into an HTTP response.

> Key Concept — Middleware is composition. Security headers, CORS, body parsing, request IDs, rate limiting, authentication, validation: each is a small function with one job, and the pipeline stitches them together in the order you register them. New cross-cutting behavior means one new middleware, not edits to every handler.

Routers extend the same idea one level down: a `Router` carries its own pipeline slice, applied only to its own paths. You already saw the mechanism in `app.ts` — `app.use('/api/v1/auth', authLimiter, createAuthRouter(models))` splices the rate-limiting middleware into the auth router's slice and nowhere else, so thirty login attempts per fifteen minutes are throttled while flights and airlines stay untouched. Application-level for universal concerns, router-level for local ones: that two-tier rule keeps every middleware's blast radius exactly as wide as its purpose.

### 2.5 Controllers: Thin Handlers

The handler at the end of a route is the controller — the layer whose entire job is to translate HTTP into a call on your data layer and back. AeroDesk keeps controllers *thin*, and thinness is a discipline you can see in every route. Here is the airline detail route from `src/routes/airlines.ts`:

```ts
router.get('/:id', validate({ params: idParamSchema }), async (req, res) => {
  const { id } = getValidated<{ id: string }>(req, 'params');
  const airline = await models.Airline.findByPk(id, {
    include: [{ model: models.Flight, as: 'flights' }],
  });
  if (!airline) {
    throw ApiError.notFound('Airline not found');
  }
  res.json({ data: airline });
});
```

Four moves, in a fixed order: pull validated input, call the model layer, throw a typed error if the domain says no, respond. No SQL, no JSON-shaped string building, no status-code arithmetic scattered around — and critically, no `try/catch`. In Express 5 the `throw` above is caught by the router and forwarded to `errorHandler` automatically, a change this chapter unpacks in Section 2.8. Thin controllers have a compounding payoff: every route in the codebase reads the same way, so review, testing, and onboarding all get cheaper. When a controller starts growing branches, that is the signal to push logic down into the models or a service module — the controller's vocabulary should be HTTP, nothing more.

### 2.6 Route Parameters and Query Strings

Two mechanisms carry variable data in the URL, and choosing between them is a design decision you will make constantly. **Route parameters** identify a specific resource and are part of the path itself: `GET /api/v1/airlines/9b8e...` targets one airline, declared as `router.get('/:id', ...)` and read from `req.params.id`. A parameter is an identifier — it should never be optional in meaning, and `GET /airlines/:id` semantically promises "exactly one airline".

**Query strings** carry optional modifiers: search filters, sorting, pagination. In `GET /api/v1/flights?from=SIN&to=NRT&sort=price_asc`, everything after the `?` is `req.query` — `{ from: 'SIN', to: 'NRT', sort: 'price_asc' }`. The AeroDesk flight search route (Chapter 3 quotes its include logic) treats every query field as optional and composes a database `where` clause from whichever fields are present.

Both, however, are untrusted strings typed by a stranger. AeroDesk never reads `req.params` or `req.query` directly in a handler; instead each route declares Zod schemas and the `validate` middleware parses and stores clean values, which handlers retrieve with a single typed helper:

```ts
const { id } = getValidated<{ id: string }>(req, 'params');
```

Pagination is the canonical query-string workload, and its arithmetic appears in every list endpoint AeroDesk owns. The schemas pin `page` to an integer of at least 1 and `pageSize` to a sane band; the handler then computes `offset = (page - 1) * pageSize` and hands `limit`/`offset` to Sequelize's `findAndCountAll`, which returns both the current page of rows and the total count for building a pagination envelope. A client asking for `?page=3&pageSize=10` gets rows 21–30 plus enough metadata to render page buttons — deterministic, validated, and identical in every list route.

```ts
const { id } = getValidated<{ id: string }>(req, 'params');
```

Where do the validated values live? On a custom `req.validated` property — and that placement is not cosmetic. It exists because of an Express 5 change, to which we now turn.

### 2.7 Mounting Routers Under /api/v1

Look back at the mounting block in `app.ts`: every router is mounted under `/api/v1/...`. Versioning the path from day one costs nothing and buys a contract: when a future version must break compatibility, `/api/v2` can run alongside `/api/v1` while clients migrate, instead of breaking every mobile app in the App Store at once. The prefix also makes intent obvious in logs and monitoring — anything starting `/api/v1` is business traffic, everything else is probes or mistakes.

The `app.use('/api/v1/airlines', createAirlinesRouter(models))` pattern scales the same way for eight routers: mount path, factory call, done. Because each factory closes over the `models` it needs, routers stay decoupled from how the database was built — swap sqlite for PostgreSQL (a config change, as Chapter 3 shows) and not one route file changes. Central mounting also gives you a single glance-level map of the whole API surface, which is precisely what Figure ch2-1 summarizes.

> Key Concept — Router factories and dependency injection. Exporting `createXRouter(models)` instead of a ready-made router means each mount site decides the database instance and per-router middleware (notice the rate limiter injected only into `/api/v1/auth`). The pattern costs one line per route file and pays for itself the first time you build the same app twice — once for tests, once for production.

### 2.8 Express 4 to Express 5: Design Evolution

Express 5 is not a reinvention; it is Express 4 with decades of accumulated sharp edges filed down. Two changes touch every handler you will write, and both are best understood as the framework absorbing habits the community had been hand-rolling for years.

**Async errors are caught for you.** In Express 4, the router only caught *synchronous* throws. A rejected promise inside an `async` handler vanished — the request hung until the client gave up, unless every handler wore a hand-written wrapper that caught and called `next(err)`. Team codebases accumulated dozens of these wrapper functions. Express 5 treats a rejected handler promise as a first-class error: it is forwarded to the error-handling middleware automatically, synchronously or asynchronously. That is why `middleware/auth.ts` can simply throw:

```ts
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized();
  }
  req.user = verifyToken(header.slice(7).trim());
  next();
}
```

and why an async controller can `throw ApiError.notFound(...)` mid-function with no ceremony. The full error-envelope machinery — status codes, the `{ error: { code, message, details? } }` shape, Sequelize error translation — is Chapter 5's subject; the pipeline plumbing you are reading here is what makes that chapter possible.

**`req.query` became read-only.** In Express 4, middleware commonly mutated `req.query` — a popular validation trick was to parse it with a schema and write the cleaned values *back onto* `req.query`. Express 5 exposes `req.query` as a read-only getter (parsed lazily and cached), so writes are rejected. This is a deliberate design correction: the same object being both raw input and working storage made data flow invisible. AeroDesk's answer is explicit storage — validated values go on `req.validated`, raw values remain untouched on `req.query`, and `getValidated` gives handlers a single, typed way in. The routing grammar was tightened in the same spirit of explicitness: wildcard patterns must now be named (`/*splat` rather than a bare `*`), which removes a class of accidental over-matching — a change the first Pitfall Trap below turns into practical routing advice.

### Pitfalls: Two Classic Routing and Pipeline Wounds

> Pitfall Trap — A broad route shadows a specific one. Registration order is match order, so `router.get('/:id', ...)` registered before `router.get('/search', ...)` will capture `GET /flights/search` as "the airline whose id is the literal string *search*" — and hand the client a nonsense 404 or a database error. Symptom: a specific endpoint works in isolation but returns the wrong handler's response once mounted next to its siblings. Fix: register specific paths before parameterized ones, and never register a catch-all early. Note that Express 5 removed the bare `'*'` wildcard from the routing grammar entirely; the Express-5 way to say "everything else" is exactly what `app.ts` does — a terminal `app.use(notFoundHandler)` after all routers, which matches anything that fell through with no pattern at all.

> Pitfall Trap — Express 4 habits that stall the pipeline in either version. Two leftovers from Express 4 bite hard. First, the wrapper habit: developers who spent years writing `try/catch { next(err) }` in every async handler either forget the wrapper entirely when porting to Express 5 (mostly harmless now, but it hides genuinely synchronous bugs) or wrap inconsistently, so some routes swallow errors and some forward them. In Express 5, throw — the router does the forwarding. Second, and fatal in both versions: a middleware that neither responds nor calls `next()`. Remove the `next()` from `requestContext` and every request in the entire application hangs until the client times out, with no error logged anywhere. Symptom: browsers spin, curl stalls, logs stay silent. Fix: audit every middleware for exactly one exit — `next()`, `res.json(...)`, or a throw.

### In This Chapter You Learned

- A Node.js HTTP server is a request/response exchange; frameworks exist to add pattern routing, a middleware pipeline, and request/response conventions on top of it.
- Express gives you a routing table and composable middleware, and deliberately stays out of validation, authentication, and data access.
- AeroDesk builds its app in a `createApp` factory that never binds a port, receives its models as a parameter, and mounts eight routers under `/api/v1` for version stability.
- Middleware runs in registration order; each one must respond, call `next()`, or throw, and the error funnel (`notFoundHandler` then `errorHandler`) always sits last.
- Controllers stay thin: pull validated input, call the model layer, throw typed errors, respond — no business logic and no try/catch.
- Route parameters identify resources; query strings carry optional filters, sorting, and pagination — and both are untrusted input that must pass validation.
- Express 5's two headline changes — automatic forwarding of async errors and a read-only `req.query` — are design corrections that AeroDesk leans on everywhere.

### Check Yourself

**Q1.** Why does `createApp` return the application without listening, and what would break if it called `app.listen(env.PORT)` internally?

Answer: Keeping port-binding in `server.ts` lets the same factory build test instances that never occupy a port or process; if `createApp` listened internally, the test suite would need to spawn real servers per test, risk port collisions, and lose the ability to drive the app with in-memory databases cleanly.

**Q2.** A request to `GET /api/v1/airlines/abc` returns 200 with the health-check JSON. What almost certainly went wrong?

Answer: A catch-all route or mis-ordered mount is shadowing the airlines router — for example the health router (or a wildcard-style catch-all) registered in a way that matches first; registration order is match order, so the fix is to register specific, parameterized routes before any broad catch-all, keeping the terminal `notFoundHandler` as the only fall-through.

**Q3.** In Express 4, what happened to an exception thrown inside an `async` route handler, and what does Express 5 do instead?

Answer: In Express 4 the rejection was not caught by the router, so the request hung until the client timed out unless the handler was wrapped in try/catch-plus-`next(err)`; Express 5 forwards rejected handler promises to the error-handling middleware automatically, so a plain `throw ApiError.notFound(...)` works with no wrapper.

**Q4.** Why does AeroDesk store validated values on `req.validated` instead of writing them back to `req.query` as Express 4 code often did?

Answer: Express 5 exposes `req.query` as a read-only getter, so mutation is no longer possible; keeping raw input on `req.query` and parsed input on `req.validated` also makes data flow explicit — one typed accessor (`getValidated`) for handlers instead of one mutable object playing two roles.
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
## Chapter 5 — Validation and Errors: The Contract at the Door

Every API has a front door. When a request arrives — a search for flights
from Changi, a booking for two seats, a new user registration — your
application has to decide, very quickly, whether that request is allowed in
and what happens when it is not. This chapter is about making those two
decisions deliberately instead of accidentally: validation at the boundary,
and one predictable shape for every error response.

**What** — a declarative validation layer built on Zod schemas, plus a
centralized error handler that turns every failure into one JSON envelope.

**Why** — unvalidated input corrupts data and crashes handlers, and ad-hoc
error responses force every client to guess how to handle failure.

**When** — every single endpoint: validating input as it enters, and
formatting errors as they leave.

**How** — by walking the AeroDesk request pipeline end to end, quoting the
real middleware, schemas, and error classes that guard it.

### 5.1 Two Gates: The Boundary and the Database

Validation — checking that incoming data has the right shape, type, and
values before anything acts on it — happens at two places in AeroDesk, and
they are not interchangeable.

The first gate is the boundary: the moment a request enters your
application, before it touches the database. This is where Zod, a
TypeScript-first schema declaration and validation library, earns its
keep. You declare what a valid request looks like, and the schema both
checks the data and hands you back a cleanly typed version of it.

The second gate is the database itself, enforced through Sequelize models
(Chapter 3). Even if a request slips past your boundary checks — a race
condition, a bug, a colleague's new route — model-level constraints like
`unique: true` and model validations are the last line of defense.

The two gates answer different questions. The boundary asks: "Is this
request well-formed?" The database asks: "Does the world still make sense?"
A booking for zero seats is a boundary problem — reject it before you look
anything up. A flight number that already exists is a database problem —
you cannot know it is a duplicate without checking the data. Confusing the
two produces either an API that leaks database internals to clients, or a
database littered with garbage rows the application "validated" away.

> Key Concept — validation at the boundary means the parser, not the
> handler, is the gatekeeper. Route handlers never inspect raw
> `req.body` or `req.query`; by the time controller code runs, the data
> has already been checked, normalized, and typed. Handlers become short,
> and a whole class of "did I remember to check this field?" bugs
> disappears.

### 5.2 Zod Schemas: One Source of Truth

AeroDesk keeps every request schema in `app/src/schemas/`, one file per
domain area. The schemas are the single source of truth: TypeScript types
are inferred from them with `z.infer`, the validate middleware (next
section) runs them, and the docs you write about your API can quote them
verbatim. Here is the heart of `app/src/schemas/flight.ts` — the fields
every flight must carry, and the two cross-field rules that a flight must
obey:

```ts
const uuid = z.string().uuid('must be a UUID');

const flightFields = z.object({
  flightNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2,3}\d{1,4}$/, 'format is 2-3 letters then 1-4 digits, e.g. SL201'),
  airlineId: uuid,
  departureAirportId: uuid,
  arrivalAirportId: uuid,
  airplaneId: uuid,
  departureTime: z.coerce.date(),
  arrivalTime: z.coerce.date(),
  priceCents: z
    .number()
    .int('price is stored as integer cents')
    .min(1000, 'minimum price is 1000 cents (S$10.00)'),
});

export const flightCreateSchema = flightFields
  .refine((f) => f.arrivalTime.getTime() > f.departureTime.getTime(), {
    message: 'arrivalTime must be after departureTime',
    path: ['arrivalTime'],
  })
  .refine((f) => f.departureAirportId !== f.arrivalAirportId, {
    message: 'departure and arrival airports must be different',
    path: ['arrivalAirportId'],
  });
```

Three details in this listing repay attention. First, the transform
methods — `.trim()`, `.toUpperCase()` — do not just reject dirty data, they
clean it: `"  sl201 "` becomes `"SL201"` before your handler ever sees it.
Second, `z.coerce.date()` accepts an ISO string like
`"2026-06-01T10:00:00Z"` from JSON and hands the handler a real `Date` —
the schema is the adapter between wire format and domain type. Third, the
`.refine()` calls express cross-field rules that a single field cannot know
about: an arrival must be after its departure, and you cannot fly from
Changi to Changi. When a refinement fails, the error is attached to the
field named in `path`, so clients get a precise message.

Pagination is the other place schemas quietly do heavy lifting. In
`app/src/schemas/common.ts`:

```ts
/** Pagination query fields — spread into route-specific query schemas. */
export const pageField = z.coerce.number().int().min(1).default(1);
export const pageSizeField = z.coerce.number().int().min(1).max(100).default(20);

export const idParamSchema = z.object({
  id: z.string().uuid('id must be a UUID'),
});

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export function buildPagination(page: number, pageSize: number, total: number): Pagination {
  return {
    page,
    pageSize,
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
  };
}
```

`z.coerce.number()` matters because everything in `req.query` arrives as a
string: `?page=2` gives you `"2"`, not `2`. Coercion converts the string to
a number and then applies the checks. The `.default()` calls mean a request
with no pagination parameters at all is still valid — it simply gets page 1
with 20 results. And `.max(100)` on the page size is not bureaucracy; it is
a production survival trait you will meet again in a Pitfall Trap shortly.

> Key Concept — schema-adjacent defaults make optional input harmless.
> Because `pageField` and `pageSizeField` carry defaults, the flight search
> route works identically for `GET /api/v1/flights`,
> `GET /api/v1/flights?page=2`, and
> `GET /api/v1/flights?page=2&pageSize=5`, and the handler receives the
> same typed shape in every case.

### 5.3 The validate Middleware and req.validated

Schemas do nothing by themselves; something has to run them on every
request. That job belongs to a small piece of middleware in
`app/src/middleware/validate.ts`, quoted here in full:

```ts
import type { NextFunction, Request, Response } from 'express';
import { ZodError, type ZodTypeAny } from 'zod';
import { ApiError } from '../lib/errors.js';

export interface Schemas {
  params?: ZodTypeAny;
  query?: ZodTypeAny;
  body?: ZodTypeAny;
}

export interface FormattedIssue {
  path: string;
  message: string;
}

/**
 * Declarative request validation: attach Zod schemas, and invalid requests
 * never reach your handler. Validated values are stored on
 * req.validated — Express 5 exposes req.query as a read-only getter, so
 * mutating req.query (the Express 4 trick) no longer works.
 */
export function validate(schemas: Schemas) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const validated: NonNullable<Request['validated']> = {};
      if (schemas.params) validated.params = schemas.params.parse(req.params);
      if (schemas.query) validated.query = schemas.query.parse(req.query);
      if (schemas.body) validated.body = schemas.body.parse(req.body);
      req.validated = validated;
      next();
    } catch (err) {
      if (err instanceof ZodError) {
        throw ApiError.validationError(formatZodIssues(err));
      }
      throw err;
    }
  };
}

export function getValidated<T>(req: Request, key: 'params' | 'query' | 'body'): T {
  return (req.validated?.[key] ?? {}) as T;
}

export function formatZodIssues(err: ZodError): FormattedIssue[] {
  return err.issues.map((issue) => ({
    path: issue.path.join('.'),
    message: issue.message,
  }));
}
```

The usage pattern is one line per route. From the flights router:

```ts
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: flightCreateSchema }),
  async (req, res) => {
    const body = getValidated<FlightCreateInput>(req, 'body');
    // body is fully typed, trimmed, and trusted from here on
```

Notice what the handler does not do: no `typeof` checks, no regex, no
defaulting. It reads `req.validated.body` through the `getValidated`
helper and gets a `FlightCreateInput` — a type inferred directly from the
schema, so the type and the runtime check can never drift apart.

The design stores parsed data on a new property, `req.validated`, and that
choice is forced by Express 5. In Express 4, handlers routinely mutated
`req.query` directly — `req.query.page = req.query.page ?? '1'` was a
common way to inject defaults. Express 5 defines `req.query` as a
read-only getter, so assigning to it throws a `TypeError` at runtime. The
old trick is dead; the replacement is to keep the raw, unparsed request
untouched and park the parsed, defaulted, typed copy somewhere else.
AeroDesk parks it on `req.validated`, with the type declared through
module augmentation in `app/src/types/express.d.ts` so `req.validated` and
`req.user` autocomplete like built-in Express properties:

```ts
declare module 'express-serve-static-core' {
  interface Request {
    user?: {
      id: string;
      role: 'customer' | 'admin';
      email: string;
    };
    validated?: {
      params?: unknown;
      query?: unknown;
      body?: unknown;
    };
  }
}
```

There is one more Express 5 subtlety hiding in the middleware. When a Zod
parse fails, the middleware throws an `ApiError` rather than calling
`next(err)`. In Express 5 that is safe: the router catches both synchronous
throws and rejected promises from middleware and handlers, and forwards
them to the error-handling middleware automatically. Express 4 required a
`try/catch` wrapper or an `async` adapter around every handler to get the
same behavior; in Express 5 the ceremony is gone, and "just throw" becomes
a real convention.

> Key Concept — `parse` versus `safeParse`. Zod's `parse` throws a
> `ZodError` on failure, which suits middleware that will convert it once,
> centrally, into an HTTP 400 response. `safeParse` returns a result
> object instead, which suits code that wants to handle failure inline.
> AeroDesk picks `parse` precisely because it has exactly one place that
> converts Zod errors into HTTP.

### 5.4 ApiError and the Error Envelope

If validation is the door, errors are the receipt the door hands back. A
client that gets a failure needs three things: what category of problem
occurred, a human-readable explanation, and optionally the specifics. The
entire AeroDesk API expresses that in one envelope:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Validation failed",
    "details": [
      { "path": "email", "message": "must be a valid email address" },
      { "path": "password", "message": "password must be at least 10 characters" }
    ]
  }
}
```

Every error response in the book — from a 400 validation failure to a 500
internal crash — uses this shape: `error.code` is a stable, machine-readable
category; `error.message` is for humans and logs; `error.details` is
optional payload data. Client teams can build one error-handling function
and trust it forever. That consistency comes from a single class in
`app/src/lib/errors.ts`:

```ts
export type ApiErrorCode =
  | 'bad_request'
  | 'validation_error'
  | 'unauthorized'
  | 'forbidden'
  | 'not_found'
  | 'conflict'
  | 'internal_error';

/**
 * The single error type route handlers are expected to throw. Everything
 * that reaches the client goes through this class so the JSON error shape
 * stays consistent: { error: { code, message, details? } }.
 */
export class ApiError extends Error {
  readonly statusCode: number;
  readonly code: ApiErrorCode;
  readonly details?: unknown;

  constructor(
    statusCode: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace?.(this, ApiError);
  }

  static badRequest(message = 'Malformed request', details?: unknown): ApiError {
    return new ApiError(400, 'bad_request', message, details);
  }

  static validationError(details: unknown): ApiError {
    return new ApiError(400, 'validation_error', 'Validation failed', details);
  }

  static unauthorized(message = 'Authentication required'): ApiError {
    return new ApiError(401, 'unauthorized', message);
  }

  static forbidden(message = 'You do not have permission to perform this action'): ApiError {
    return new ApiError(403, 'forbidden', message);
  }

  static notFound(message = 'Resource not found'): ApiError {
    return new ApiError(404, 'not_found', message);
  }

  static conflict(message: string, details?: unknown): ApiError {
    return new ApiError(409, 'conflict', message, details);
  }
}
```

The static constructors are the vocabulary of the API. When a handler
writes `throw ApiError.conflict('This flight has already departed')`, the
intent is readable at a glance, and the status code, code string, and
envelope shape are all decided in one place. The optional `details`
parameter carries the specifics: the capacity conflict on bookings includes
the remaining seat count so a client can render "3 seats left" instead of a
generic failure.

`Error.captureStackTrace?.(this, ApiError)` is a Node.js nicety: it hides
the constructor frames from the stack trace, so the trace points at the
`throw` site rather than at the boilerplate. The optional-chaining `?.`
keeps the code portable to runtimes where the API is absent.

### 5.5 The Central Error Handler

Throwing is only half the contract; something must convert thrown errors
into HTTP responses. AeroDesk does this in exactly one place,
`app/src/middleware/errorHandler.ts`, quoted in full:

```ts
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../lib/errors.js';
import { logger } from '../lib/logger.js';

interface ErrorWithFields extends Error {
  fields?: Record<string, string>;
  errors?: Array<{ path: string; message: string }>;
  type?: string;
}

/**
 * Central error handler: the ONLY place that translates errors into HTTP
 * responses. Handlers just throw — including from async handlers, which
 * Express 5 forwards here automatically.
 */
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      error: {
        code: err.code,
        message: err.message,
        ...(err.details !== undefined ? { details: err.details } : {}),
      },
    });
    return;
  }

  const error = err as ErrorWithFields;

  if (error?.name === 'SequelizeUniqueConstraintError') {
    res.status(409).json({
      error: {
        code: 'conflict',
        message: 'A record with the same unique value already exists',
        details: { fields: error.fields ?? {} },
      },
    });
    return;
  }

  if (error?.name === 'SequelizeValidationError') {
    res.status(400).json({
      error: {
        code: 'validation_error',
        message: 'Database validation failed',
        details: { issues: error.errors ?? [] },
      },
    });
    return;
  }

  if (error?.type === 'entity.parse.failed') {
    res.status(400).json({
      error: { code: 'bad_request', message: 'Request body is not valid JSON' },
    });
    return;
  }

  logger.error(
    { requestId: res.getHeader('X-Request-Id'), err: error },
    'unhandled error',
  );
  res.status(500).json({
    error: { code: 'internal_error', message: 'Internal server error' },
  });
}
```

Because this is the only translator, the rest of the codebase is free to
throw anything, and clients are guaranteed one envelope. Note the
four-argument signature `(err, req, res, next)` — Express recognizes an
error handler by having exactly four parameters, and it must be registered
last, after `notFoundHandler`, so it sits at the end of the pipeline:

```text
  incoming request
        |
        v
  helmet / cors / express.json (1 MB body limit)
        |
        v
  requestContext (assigns X-Request-Id)
        |
        v
  validate() middleware                  route handler
  parses params/query/body with Zod      reads req.validated, enforces
        |                                business rules by throwing
        |                                            |
        +--- invalid: throw ApiError (400) --------- +
        |                                            |
        v                                            v
                errorHandler  (the single exit door)
        |
        +-- ApiError              --> its own statusCode and code
        +-- SequelizeUniqueConstraintError -> 409 conflict
        +-- SequelizeValidationError   --> 400 validation_error
        +-- entity.parse.failed        --> 400 bad_request
        +-- anything else            --> 500 internal_error (logged)
        |
        v
  one JSON envelope: { "error": { "code", "message", "details?" } }
```

**Figure ch5-1 — Every failure path funnels through the single error
handler, which is registered last in app.ts.**

The `res.headersSent` guard at the top is the one case the handler cannot
fix: if the response has already started streaming, status codes are no
longer negotiable, so the error is passed to Express's default handling
rather than lied about.

### 5.6 Translating Database Errors into Status Codes

The middle three branches of the handler deserve their own section,
because they solve a problem you will hit in week one of any real API: the
database rejects something your Zod schema could not have caught.

The classic case is uniqueness. Two users can register with different
emails that both pass schema validation — but only one of them can own
`maya@aerodesk.example`. Sequelize detects the collision and throws a
`SequelizeUniqueConstraintError`. Without a translator, that would bubble
out as a 500 and your client would show "Internal server error" for what
is really the user's typo. The handler converts it to a 409 (Conflict) with
the offending `fields` in `details`. For duplicate emails it even reports
the exact field, while the registration route usually short-circuits with a
friendlier `ApiError.conflict` before the database is ever hit — the
database branch is the safety net, not the primary UX.

`SequelizeValidationError` is the second gate from Section 5.1 talking: a
model-level validation (like the flight model's arrival-after-departure
rule from Chapter 3) failed at save time. The handler maps it to a 400 with
the per-field `issues` list, so a database rejection looks, to the client,
exactly like a schema rejection. That symmetry is deliberate — clients
should not need to know which gate rejected them.

The `entity.parse.failed` branch catches requests whose JSON body could
not be parsed at all — `express.json` throws a body-parser error with that
`type` before any route code runs. Left untranslated it would be a 500;
translated, it is an honest 400 `bad_request`, which the health spec
verifies.

**Figure ch5-2 — HTTP status codes as a decision table for clients.**

| Situation | Status | `error.code` | With details |
| --- | --- | --- | --- |
| Body/query/params fail schema | 400 | `validation_error` | issue list |
| Referenced record does not exist | 400 | `bad_request` | `missing` fields |
| Not valid JSON at all | 400 | `bad_request` | none |
| No such route | 404 | `not_found` | none |
| Not authenticated | 401 | `unauthorized` | none |
| Authenticated but not allowed | 403 | `forbidden` | none |
| Duplicate or state conflict | 409 | `conflict` | context (fields, capacity) |
| Unexpected crash | 500 | `internal_error` | deliberately none |

The table (illustrative summary of the real handlers) is the contract a
client team codes against.

### 5.7 What a 500 Must Never Say

Look one more time at the last branch of the error handler. The error is
logged, in full, on the server — with the request id from Chapter 8's
logging setup — and the client receives:

```json
{ "error": { "code": "internal_error", "message": "Internal server error" } }
```

No stack trace. No SQL text. No file paths. This is not squeamishness; it
is threat reduction. An unexpected error's message and stack routinely
contain internal details — table names, library versions, absolute paths,
occasionally fragments of the query that failed — and an attacker who can
provoke errors (a malformed payload here, an oversized string there) can
harvest those fragments to map your system. The 500 body is the one
response an attacker fully controls the timing of, so it says the minimum.

Debuggability is not sacrificed, because the full error — stack trace and
all — goes to the structured log under the request's `X-Request-Id`. The
split is clean: the log is for the people who operate the system; the
response body is for the people who use it.

> Pitfall Trap — trusting client-supplied page sizes. A handler that reads
> `req.query.pageSize` and passes it straight to `limit:` invites two
> failures. The value is a string (`"5"`, not `5`), so `limit: "5"` sends
> Sequelize down confusing code paths; and nothing stops a client from
> sending `pageSize=1000000`, which makes your database serialize a
> million rows into memory per request — an accidental denial-of-service
> vector that needs no botnet, just one curious user. Symptom: memory
> spikes and slow responses that correlate with list endpoints. Fix: every
> paginated route in AeroDesk runs its query through `pageSizeField`
> (`z.coerce.number().int().min(1).max(100).default(20)`), which coerces
> the type and clamps the ceiling in one line. Never write
> `limit: req.query.pageSize` by hand.

> Pitfall Trap — leaking stack traces in error responses. The fastest way
> to "improve" error handling — `res.status(500).json({ error: err.stack })`
> or `res.send(err.message)` in a catch block — hands every attacker your
> internals: module paths, Sequelize query fragments, dependency versions.
> Symptom: a user reports a bizarre error page containing text that looks
> like your folder structure; security scanners flag verbose 500s. Fix:
> keep the central error handler as the only translator, log the full
> error server-side with pino (Chapter 8), and return the bare
> `internal_error` envelope. In tests, assert the 500 body does not contain
> anything from the thrown error.

### In This Chapter You Learned

- Validation happens at two gates: the boundary (Zod, before anything
  touches the database) and the database itself (Sequelize model
  constraints), and they answer different questions.
- Zod schemas in `app/src/schemas/` are the single source of truth: they
  validate, transform (trim, uppercase, coerce), default, and infer the
  TypeScript types handlers use.
- Cross-field rules live in `.refine()` calls; missing referenced records
  are checked in handlers and reported as 400 `bad_request` with details.
- The `validate` middleware stores parsed data on `req.validated` because
  Express 5 makes `req.query` read-only; handlers read typed data with
  `getValidated`.
- Every error is thrown as an `ApiError` (or arrives as a database error)
  and is translated in exactly one place — the central error handler —
  into the envelope `{ error: { code, message, details? } }`.
- Sequelize unique-constraint errors become 409 conflicts and model
  validation errors become 400s, so database rejections speak the same
  protocol as schema rejections.
- The 500 body says nothing about the failure; the full error goes to
  structured logs keyed by request id instead.

### Check Yourself

**1. Why does AeroDesk store validated data on `req.validated` instead of
writing it back to `req.query` and `req.body`?**

Answer: Express 5 defines `req.query` as a read-only getter, so the
Express 4 habit of mutating it throws a `TypeError`. Keeping the raw
request untouched and parking the parsed copy on `req.validated` works
with, rather than against, the framework — and it preserves the original
input for logging.

**2. What does a client see when two simultaneous registrations race to
claim the same email address and the route's pre-check does not catch it?**

Answer: The database raises `SequelizeUniqueConstraintError`; the central
error handler translates it into a 409 response with
`error.code: "conflict"` and the duplicated fields in `error.details`.
The client gets a clean, expected envelope rather than a 500.

**3. Where should "arrival time must be after departure time" be enforced,
and how many places is it enforced in AeroDesk?**

Answer: As a Zod `.refine()` on the create schema at the boundary, and —
independently — as a model-level `arrivalAfterDeparture` validation on the
Flight model at the database gate. Defense in depth: the schema gives
fast, friendly feedback; the model protects against code paths that skip
the schema.

**4. A colleague suggests including `err.stack` in the 500 response "so
clients can report bugs better". What do you tell them?**

Answer: No. Stack traces expose internals (paths, queries, versions) that
attackers collect, and clients cannot use them anyway. The fix is
correlation: every error is logged with the response's `X-Request-Id`, so
a user-reported failure can be matched to the full stack in the logs
without exposing anything in the HTTP response.

**5. Why is `z.coerce.number()` essential for query parameters?**

Answer: Everything in `req.query` is a string. Coercion turns `"2"` into
`2` before validation runs, so `page`, `pageSize`, and price filters work
as numbers without every handler hand-writing `Number(...)` conversions.
## Chapter 6 — Security: Locking the Doors Without Blocking the Hallways

An airport is a good mental model for API security. Nobody checks every
passenger's identity at the departure board; identity is checked at a few
choke points — immigration, the gate — and everything downstream trusts the
boarding pass. This chapter builds that structure into AeroDesk: hashed
passwords, JWT (JSON Web Token) access tokens, role-based gatekeeping on
every route, and a hardened perimeter around the whole thing.

**What** — the security layer of a booking API: password hashing with
bcrypt, JWT authentication, RBAC (role-based access control), HTTP hardening
headers, rate limiting, injection defense, and secret management.

**Why** — a booking API holds passwords, personal data, and money; every
endpoint you publish is reachable by every hostile script on the internet
within hours of deployment.

**When** — while designing routes (which roles may call them), while
storing credentials, and before the first deployment.

**How** — by threat modeling AeroDesk briefly, then examining the real
guard code: `routes/auth.ts`, `lib/tokens.ts`, `middleware/auth.ts`, and
`app.ts`.

### 6.1 Thinking Like an Attacker: STRIDE-lite

STRIDE is a Microsoft-developed checklist of threat categories; you do not
need the full ceremony for a course-sized API, but a five-minute STRIDE-lite
pass in prose pays for itself. Ask, for each category, "what is my
exposure?"

**Spoofing** — pretending to be someone else. Exposure: anyone can hit
`/api/v1/auth/login` with guessed credentials. Countermeasure: bcrypt
hashing, identical responses for unknown-email and wrong-password, and rate
limiting on the auth endpoints.

**Tampering** — modifying data in flight. Exposure: a crafted request body
could insert unexpected fields, or a modified JWT could claim to be an
admin. Countermeasure: schemas strip and validate every field (Chapter 5),
and the JWT signature makes payload edits detectable.

**Repudiation** — users denying actions. Exposure: without logs, "I never
booked that" is unfalsifiable. Countermeasure: structured logs with request
ids (Chapter 8) tie each request to an identity and outcome.

**Information disclosure** — leaking data or internals. Exposure: password
hashes in responses, stack traces in 500 bodies, an attacker learning
which emails have accounts. Countermeasure: `toPublicJSON()` on the user
model, the minimal 500 envelope, and the identical-error rule below.

**Denial of service** — exhausting resources. Exposure: unlimited login
attempts, unbounded page sizes. Countermeasure: rate limiting on auth
routes and schema-enforced pagination ceilings.

**Elevation of privilege** — a customer doing admin things. Exposure: any
write route that forgets `requireRole('admin')`. Countermeasure: the
middleware stack from Section 6.4, applied to every admin route, plus tests
that prove travelers get 403s.

That is the whole map. The rest of the chapter implements it.

### 6.2 Passwords: Hashing with bcrypt

The first rule of password storage is that you never store passwords. You
store a hash — the output of a one-way function that is easy to compute in
one direction and practically impossible to reverse. And not just any hash:
a fast hash like MD5 or plain SHA-256 is the wrong tool, because attackers
hash billions of guesses per second on commodity GPUs. You need a
deliberately slow, salted (a random value baked into each hash so identical
passwords produce different outputs) password hash — and bcrypt is the
workhorse choice. AeroDesk uses `bcryptjs` with cost factor 10, meaning
each hash takes roughly a tenth of a second of deliberate CPU time.

The full registration handler from `app/src/routes/auth.ts`:

```ts
router.post('/register', validate({ body: registerSchema }), async (req, res) => {
  const body = getValidated<{ email: string; password: string; firstName: string; lastName: string }>(req, 'body');

  const existing = await models.User.findOne({ where: { email: body.email } });
  if (existing) {
    throw ApiError.conflict('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(body.password, 10);
  const user = await models.User.create({
    email: body.email,
    passwordHash,
    firstName: body.firstName,
    lastName: body.lastName,
  });

  const token = signToken({ id: user.id, role: user.role, email: user.email });
  res.status(201).json({ user: user.toPublicJSON(), token });
});
```

Verification happens on login, and bcrypt makes it elegant: the salt is
embedded in the stored hash string (that is why the model column is 60
characters — the full bcrypt format, which begins `$2b$10$`), so comparing a presented
password against the stored hash requires no separate salt lookup:

```ts
router.post('/login', validate({ body: loginSchema }), async (req, res) => {
  const body = getValidated<{ email: string; password: string }>(req, 'body');

  const user = await models.User.findOne({ where: { email: body.email } });
  // Same message for "no such user" and "wrong password" — do not leak
  // which emails have accounts.
  if (!user) {
    throw ApiError.unauthorized('Invalid email or password');
  }
  const passwordMatches = await bcrypt.compare(body.password, user.passwordHash);
  if (!passwordMatches) {
    throw ApiError.unauthorized('Invalid email or password');
  }

  const token = signToken({ id: user.id, role: user.role, email: user.email });
  res.json({ user: user.toPublicJSON(), token });
});
```

Study the comment in the middle, because it encodes a real security
decision. Suppose the API returned "no such user" for unknown emails and
"wrong password" for known ones. An attacker with a list of a million
leaked email addresses could then query your login endpoint to sieve the
list down to "emails that have AeroDesk accounts" — a targeting gift. By
returning the identical 401 message in both cases, AeroDesk gives the
attacker nothing to sieve with. The test suite pins this behavior
explicitly: `tests/auth.spec.ts` logs in with an unknown email and with a
wrong password and asserts both responses carry the exact same message.

`bcrypt.compare` is also deliberately slow, which is fine for a login
attempt but means the auth routes must be rate limited — otherwise the
slowness itself becomes a denial-of-service lever. You will see that
limiter in Section 6.6.

> Key Concept — hash on write, compare on read, and never log the way
> in. bcrypt's `hash` and `compare` are the only two password operations
> your code should ever contain; if you find yourself writing
> `console.log(password)` or storing a "password hint", stop and delete
> it. The pino logger (Chapter 8) redacts anything shaped like a password
> as a belt-and-braces measure.

### 6.3 JWTs: Anatomy and Verification

Once credentials check out, the API needs a way to recognize the user on
every subsequent request without re-hashing a password each time. AeroDesk
issues a JWT — a JSON Web Token, a signed, self-describing token format
that has become the lingua franca of API authentication.

A JWT is three Base64URL-encoded segments joined by dots:

```text
 eyJhbGciOiJIUzI1NiJ9.eyJyb2xlIjoiY3VzdG9tZXIifQ.4fKpQ9sT7w1Lc
 --------------------- -------------------------- ---------------
        header                   payload               signature

 header    : {"alg":"HS256","typ":"JWT"}
 payload   : {"role":"customer","iss":"aerodesk-api",
              "sub":"8f14e2a0-9c1d-4b7e-a2f3-5d6c8b9e0f12",
              "email":"maya@aerodesk.example","exp":1793472000}
 signature : HMAC-SHA256(header + "." + payload, JWT_SECRET)
```

**Figure ch6-1 — Anatomy of a JWT: header, payload, signature. The token
string and claim values are illustrative sample data.**

The header names the signing algorithm. The payload carries *claims*:
`sub` (the user's id), `role`, `email`, `iss` (issuer — who minted the
token), and `exp` (expiry, a Unix timestamp). The signature is what makes
the token trustworthy: it is an HMAC — a hash that requires a secret key —
computed over the header and payload with the server's `JWT_SECRET`.
Change one character of the payload and the signature no longer matches;
the server rejects the token. The token is not encrypted — anyone who
holds it can read the payload — so it carries identity, never secrets.

HS256 (HMAC with SHA-256) is a symmetric scheme: the same secret signs and
verifies, which suits a single deployable like AeroDesk. Asymmetric schemes
(RS256 and friends) split signing from verification and suit multi-service
setups; that is a stretch goal beyond this book.

Here is all of `app/src/lib/tokens.ts`:

```ts
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './errors.js';

export type UserRole = 'customer' | 'admin';

export interface AuthUser {
  id: string;
  role: UserRole;
  email: string;
}

const TOKEN_ISSUER = 'aerodesk-api';

/**
 * Sign a short-lived HS256 access token carrying the user's identity.
 * Long-lived refresh tokens, key rotation, and revocation lists are
 * production concerns covered in Part 04 of the tutorial series.
 */
export function signToken(user: AuthUser): string {
  return jwt.sign({ role: user.role, email: user.email }, env.JWT_SECRET, {
    subject: user.id,
    expiresIn: `${env.JWT_TTL_HOURS}h`,
    issuer: TOKEN_ISSUER,
  });
}

export function verifyToken(token: string): AuthUser {
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET, { issuer: TOKEN_ISSUER });
    if (typeof decoded === 'string' || !decoded.sub) {
      throw new Error('unexpected token shape');
    }
    const payload = decoded as { sub: string; role?: string; email?: string };
    if (payload.role !== 'customer' && payload.role !== 'admin') {
      throw new Error('unknown role');
    }
    return {
      id: payload.sub,
      role: payload.role,
      email: typeof payload.email === 'string' ? payload.email : '',
    };
  } catch {
    throw ApiError.unauthorized('Invalid or expired token');
  }
}
```

Two verification details matter more than they look. First, `issuer` is
checked at verify time: a token signed with *your* secret but minted by a
different service (say, a payments tool that shares the secret) would fail
the issuer check. Defensive claims checking costs one line. Second, the
`role` whitelist is not cosmetic — if a payload somehow arrives with a
missing or novel role, the token is rejected rather than defaulted.
`jwt.verify` also checks `exp` automatically, so expired tokens fail with
the same catch-all 401.

### 6.4 Gatekeepers: requireAuth and requireRole

Tokens would be decoration without someone checking them. The gatekeepers
live in `app/src/middleware/auth.ts`, in full:

```ts
import type { NextFunction, Request, Response } from 'express';
import { ApiError } from '../lib/errors.js';
import { verifyToken, type UserRole } from '../lib/tokens.js';

/**
 * Express 5 note: throwing inside middleware (sync or async) is caught by
 * the router and forwarded to the error-handling middleware — no more
 * try/catch or async-wrapper ceremony for every handler, which Express 4
 * required.
 */
export function requireAuth(req: Request, _res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw ApiError.unauthorized();
  }
  req.user = verifyToken(header.slice(7).trim());
  next();
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw ApiError.unauthorized();
    }
    if (!roles.includes(req.user.role)) {
      throw ApiError.forbidden(`This action requires one of the roles: ${roles.join(', ')}`);
    }
    next();
  };
}
```

`requireAuth` reads the `Authorization: Bearer <token>` header, verifies
the signature, expiry, and issuer, and attaches the decoded identity to
`req.user` (typed via the module augmentation you saw in Chapter 5).
Everything downstream reads `req.user.id` and `req.user.role` without ever
touching a token again. `requireRole` is a middleware *factory*: calling
`requireRole('admin')` returns a new middleware configured with the
allowed roles. Routes compose them in order — authentication first, then
authorization:

```ts
router.post(
  '/',
  requireAuth,
  requireRole('admin'),
  validate({ body: flightCreateSchema }),
  async (req, res) => { /* admin-only flight creation */ },
);
```

The order is load-bearing. `requireAuth` must run before `requireRole`,
because the role check reads `req.user` — without authentication first,
`requireRole` would report a 401 for what is really a 403 situation, or
worse, be skipped entirely on a misread.

Note the distinction the two errors draw: 401 means "I do not know who you
are"; 403 means "I know exactly who you are, and the answer is no."

> Key Concept — authentication is who you are; authorization is what you
> may do. Keeping them in separate middleware means a route's security
> posture is visible in its signature — you can review an entire router's
> access control by scanning which middlewares each route composes, with
> no need to read handler bodies.

### 6.5 RBAC: Who Can Do What

With roles on the token and middleware in hand, role-based access control
becomes a table. Here is the actual access matrix of the AeroDesk routers,
verified by the test suite:

| Endpoint | Anonymous | Customer | Admin |
| --- | --- | --- | --- |
| `GET /api/v1/flights`, `GET /api/v1/flights/:id` | 200 | 200 | 200 |
| `POST /api/v1/flights` | 401 | 403 | 201 |
| `PUT /api/v1/flights/:id` | 401 | 403 | 200 |
| `PATCH /api/v1/flights/:id/status` | 401 | 403 | 200 |
| `DELETE /api/v1/flights/:id` | 401 | 403 | 204 |
| `POST /api/v1/auth/register`, `/login` | 201 / 200 | 201 / 200 | 201 / 200 |
| `GET /api/v1/auth/me` | 401 | 200 | 200 |
| `POST /api/v1/bookings` | 401 | 201 | 201 |
| `GET /api/v1/bookings/mine` | 401 | 200 | 200 |
| `GET /api/v1/bookings` (full list) | 401 | 403 | 200 |
| `POST /api/v1/bookings/:id/cancel` | 401 | 200 (owner) or 403 | 200 |
| `GET /api/v1/stats/*` | 200 | 200 | 200 |

Two rows deserve commentary. The cancel endpoint checks *ownership* rather
than a fixed role: its handler compares `booking.userId` against
`req.user.id` and lets an admin cancel anyone's booking. Ownership checks
are a third authorization pattern, alongside role checks and the implicit
scoping of `/mine` (which filters by `userId` in the query itself, so a
customer literally cannot ask for anyone else's bookings). And the stats
router is currently public: read-only, aggregated, non-personal analytics
— a defensible call, but one you should make consciously rather than by
omission; a production deployment would likely guard it or drop it from
the public surface.

> Pitfall Trap — role checks on the client only. Hiding the "create
> flight" button when the user is not an admin is user experience, not
> security. The API is callable with `curl` by anyone who can read your
> JavaScript bundle, and the hidden button tells an attacker exactly which
> endpoint to look for. Symptom: "but the admin panel is hidden!" —
> followed by customer accounts successfully creating flights through
> direct requests. Fix: every sensitive route pairs `requireAuth` with
> `requireRole(...)` (or an ownership check) on the server, exactly as the
> flights and bookings routers do, and tests assert that travelers receive
> 403s on every admin action.

### 6.6 Hardening the Perimeter: helmet, CORS, and Rate Limiting

Individual routes are not the whole surface. Browsers make requests too,
and the HTTP layer itself needs hardening. The wiring lives in
`app/src/app.ts`:

```ts
export function createApp(models: AeroDeskModels): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin:
        env.CORS_ORIGIN === '*'
          ? true
          : env.CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(requestContext);

  // Brute-force guard for credential endpoints. Global API limits belong on
  // your reverse proxy or gateway, not in the app.
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
      error: {
        code: 'rate_limited',
        message: 'Too many authentication attempts; try again in 15 minutes',
      },
    },
  });

  app.use('/api/v1/health', createHealthRouter());
  app.use('/api/v1/auth', authLimiter, createAuthRouter(models));
  app.use('/api/v1/airlines', createAirlinesRouter(models));
  app.use('/api/v1/airports', createAirportsRouter(models));
  app.use('/api/v1/airplanes', createAirplanesRouter(models));
  app.use('/api/v1/flights', createFlightsRouter(models));
  app.use('/api/v1/bookings', createBookingsRouter(models));
  app.use('/api/v1/stats', createStatsRouter(models));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
```

Each piece earns its line. `helmet()` sets a bundle of security-related
response headers — content security policy, strict transport security,
frame protection — that turn whole vulnerability classes (clickjacking,
some XSS (cross-site scripting) escalation paths) off by default.
`app.disable('x-powered-by')` stops advertising the framework. CORS
(cross-origin resource sharing) — the browser mechanism that decides
whether a web page on another origin may call your API — is configured
from the `CORS_ORIGIN` environment variable, defaulting to open but
locking down to an allowlist of origins in production. The 1 MB JSON body
limit is a quiet denial-of-service defense: a 2 GB request body is refused
before it reaches any handler.

The rate limiter is the direct answer to the brute-force threat from
Section 6.1: at most 30 requests per 15-minute window against the auth
router, with standard rate-limit headers so well-behaved clients can see
their budget. Note the scope decision, captured in the code comment: the
application limits only the credential endpoints, because per-IP limits
on every route belong on a reverse proxy or gateway that sees the real
client IP (Chapter 8 covers that topology). And the limiter's rejection
body uses the same `{ error: { code, message } }` envelope — even the
bouncer speaks the house language.

### 6.7 Injection: Why Bind Parameters Matter

The most storied web vulnerability is SQL injection — tricking the
database into executing attacker-written SQL by concatenating user input
into a query string. The defense is boring and absolute: user input never
gets stitched into SQL text. Two mechanisms protect AeroDesk. First,
Sequelize's ordinary query API (`findOne({ where: { email: body.email } })`)
emits parameterized queries — the driver sends SQL and values separately,
so values can never change the query's structure. Second, the two raw SQL
analytics queries use bind parameters, `$limit` placeholders filled from a
separate `bind` object. From `app/src/routes/stats.ts`:

```ts
router.get('/top-routes', async (_req, res) => {
  const rows = await models.sequelize.query<TopRouteRow>(
    `SELECT dep.code AS "from",
            arr.code AS "to",
            arr.city AS "toCity",
            COUNT(*) AS "bookings",
            SUM(b.seats) AS "seatsSold",
            SUM(b.totalPriceCents) AS "revenueCents"
       FROM bookings b
       JOIN flights f ON f.id = b.flightId
       JOIN airports dep ON dep.id = f.departureAirportId
       JOIN airports arr ON arr.id = f.arrivalAirportId
      WHERE b.status = 'confirmed'
      GROUP BY dep.code, arr.code, arr.city
      ORDER BY "bookings" DESC
      LIMIT $limit`,
    { type: QueryTypes.SELECT, bind: { limit: 5 } },
  );
  res.json({ data: rows });
});
```

The lesson generalizes: raw SQL is not forbidden, string interpolation is.
If someone later makes the limit configurable, the change is
`bind: { limit: q.pageSize }` — the parsed, schema-clamped value from
Chapter 5 — and the placeholder keeps doing its job. Never
`` `LIMIT ${req.query.pageSize}` ``; that template literal is how the
textbook attacks happen (`?pageSize=5; DROP TABLE bookings` style payloads,
re-shaped for whatever driver concatenates them).

### 6.8 Secrets: Managed by Environment, Validated at Boot

Every defense above hinges on one string: `JWT_SECRET`. If it is weak,
committed to the repository, or shared across environments, an attacker
can mint their own admin tokens and every other control is theater.
AeroDesk's answer is configuration discipline — the full environment
schema from `app/src/config/env.ts` (the deployment side is Chapter 8; the
security side is the rule at the bottom):

```ts
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    DB_STORAGE: z.string().default('./data/aerodesk.db'),
    DATABASE_URL: z.string().optional(),
    JWT_SECRET: z.string().min(16).default('development-only-secret-change-me'),
    JWT_TTL_HOURS: z.coerce.number().int().positive().default(12),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
    CORS_ORIGIN: z.string().default('*'),
    AUTO_MIGRATE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    SEED_ON_BOOT: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    SEED_ADMIN_EMAIL: z.string().email().default('admin@aerodesk.example'),
    SEED_ADMIN_PASSWORD: z.string().min(10).default('ChangeMe-Admin-2026'),
  })
  .superRefine((config, ctx) => {
    if (
      config.NODE_ENV === 'production' &&
      config.JWT_SECRET === 'development-only-secret-change-me'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'JWT_SECRET must be set to a strong random value (>= 32 chars) in production',
        path: ['JWT_SECRET'],
      });
    }
  });
```

The pattern to internalize: secrets come from the environment (an `.env`
file locally, the platform's secret store in production), never from the
repository; and the application refuses to start in production with the
development default — `envSchema.parse` throws, `server.ts` logs a fatal
startup error, and the process exits before listening. A misconfigured
deployment fails loudly at boot instead of quietly at breach time. The
12-hour token TTL (`JWT_TTL_HOURS`) bounds the blast radius of any leaked
token: a stolen credential stops working by lunchtime.

> Pitfall Trap — JWTs stored in localStorage. The browser's
> `localStorage` is convenient for tokens, but any XSS vulnerability on
> your site — a compromised analytics script, an unescaped comment field —
> can read it and exfiltrate every user's token. Symptom: a security
> review flags `localStorage.setItem('token', ...)`; a malicious script
> can silently act as any visiting user. Fix, in order of effort: keep
> the token in memory only for the session (AeroDesk's API never requires
> client storage), favor the short TTL this API already ships
> (`JWT_TTL_HOURS`, default 12) so a stolen token dies quickly, and move
> to server-side sessions with an HTTP-only cookie as the next step — the
> server then holds the session truth and can revoke it, which a stateless
> JWT cannot do on its own.

### In This Chapter You Learned

- A five-minute STRIDE-lite pass maps a small API's threats: spoofing,
  tampering, repudiation, information disclosure, denial of service, and
  privilege elevation — each with a concrete countermeasure in this
  codebase.
- Passwords are bcrypt-hashed with cost 10 on write and `bcrypt.compare`d
  on read; login returns the identical message for unknown email and wrong
  password so attackers cannot enumerate accounts.
- A JWT is header.payload.signature: HS256-signed claims (subject, role,
  email, issuer, expiry) whose signature is an HMAC keyed with
  `JWT_SECRET`; verification checks signature, expiry, issuer, and the
  role whitelist.
- `requireAuth` and `requireRole` are the gatekeepers; the role matrix is
  visible in each route's middleware list, and the cancel endpoint adds a
  third pattern: ownership checks.
- helmet, CORS allowlisting, a 1 MB body limit, and the 30-per-15-minute
  auth rate limiter harden the perimeter; global rate limiting belongs on
  the reverse proxy.
- SQL injection is prevented by parameterization everywhere — ORM queries
  by default, `$bind` placeholders in raw SQL, never string interpolation.
- Secrets live in the environment and are validated at boot; production
  refuses to run with the development JWT secret.

### Check Yourself

**1. Why must the login endpoint return the same error for an unknown
email and a wrong password?**

Answer: Different messages would let an attacker test any email address
and learn whether an account exists — account enumeration, the first step
of targeted credential attacks. The identical `Invalid email or password`
401 denies attackers that signal, and `tests/auth.spec.ts` asserts both
responses carry exactly the same message.

**2. What makes a JWT trustworthy even though anyone can read its
payload?**

Answer: The signature. An HMAC-SHA256 computed over the header and
payload with the server's secret means any payload edit invalidates the
token. Reading a JWT is not dangerous — it carries identity, not secrets
— but forging one requires the secret, which lives only in the server's
environment.

**3. A teammate proposes moving the admin check into the React app:
"we simply do not render the flight-creation form for customers." What is
missing?**

Answer: The server-side check. Hiding UI is not access control; anyone
can call the endpoint directly. The endpoint must keep
`requireAuth, requireRole('admin')` on the server, and the test suite
should assert a traveler receives a 403 on that route — client-side
checks are a courtesy, not a defense.

**4. In `verifyToken`, why is the explicit `issuer: TOKEN_ISSUER` option
important when the signature already proves the token was signed with our
secret?**

Answer: Because signing proves the token came from whoever holds the
secret, not necessarily from this application. If several internal
services share a secret, the issuer claim distinguishes who minted a
token and stops cross-service token reuse — one line of defense-in-depth
against a whole class of confused-deputy mistakes.

**5. Where does `LIMIT $limit` with `bind: { limit: 5 }` differ from
`` `LIMIT ${someValue}` ``, and why does it matter?**

Answer: The bind version sends the SQL and the value separately, so the
value can only ever be a value — it cannot terminate the query and append
attacker SQL. The interpolated version concatenates input into the SQL
text itself, which is precisely the SQL injection bug; the rule is bind
parameters everywhere, including in raw queries.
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
## Chapter 8 — Production: Where the Code Meets the Real World

Everything so far has happened in the friendly confinement of your
laptop. Production is different: your API becomes a process on a machine
you mostly do not control, watched by software that will restart it,
route traffic around it, and page a human when it misbehaves. This
chapter walks the AeroDesk API through that transition — configuration,
logging, shutdown, deployment, and the first performance questions you
will face with real traffic.

**What** — the production disciplines: environment-validated
configuration, structured logging with request ids, graceful shutdown, a
deployment topology, a database swap from SQLite to PostgreSQL, and
performance sanity checks.

**Why** — code that cannot be configured, observed, stopped, or scaled
safely is a liability no matter how well it is written.

**When** — the moment a second environment exists, and continuously as
traffic grows.

**How** — by reading the real boot, logging, and shutdown code in
`server.ts`, `lib/logger.ts`, and `config/env.ts`, then assembling a
deployment checklist from them.

### 8.1 Configuration Discipline

The twelve-factor tradition (a widely adopted set of guidelines for
services meant to run in production) states the rule plainly: store
configuration in the environment, not in the code. AeroDesk pushes one
step further — it refuses to *guess*. The full contents of
`app/src/config/env.ts`:

```ts
import { z } from 'zod';

/**
 * Environment configuration, validated at boot with Zod.
 *
 * Every runtime knob comes from the environment — nothing secret or
 * environment-specific is ever committed to the repository (a mistake the
 * source project this course is based on made, hardcoding a MySQL root
 * password in a JSON config file).
 */
const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(4000),
    /** sqlite file path, or the literal ':memory:'. Ignored when DATABASE_URL is set. */
    DB_STORAGE: z.string().default('./data/aerodesk.db'),
    /** Optional full connection string (postgres://, mysql://, sqlite://...). */
    DATABASE_URL: z.string().optional(),
    JWT_SECRET: z.string().min(16).default('development-only-secret-change-me'),
    JWT_TTL_HOURS: z.coerce.number().int().positive().default(12),
    LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'silent']).default('info'),
    CORS_ORIGIN: z.string().default('*'),
    AUTO_MIGRATE: z
      .enum(['true', 'false'])
      .default('true')
      .transform((value) => value === 'true'),
    SEED_ON_BOOT: z
      .enum(['true', 'false'])
      .default('false')
      .transform((value) => value === 'true'),
    SEED_ADMIN_EMAIL: z.string().email().default('admin@aerodesk.example'),
    SEED_ADMIN_PASSWORD: z.string().min(10).default('ChangeMe-Admin-2026'),
  })
  .superRefine((config, ctx) => {
    if (
      config.NODE_ENV === 'production' &&
      config.JWT_SECRET === 'development-only-secret-change-me'
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'JWT_SECRET must be set to a strong random value (>= 32 chars) in production',
        path: ['JWT_SECRET'],
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export const env = envSchema.parse(process.env);
```

Three disciplines are encoded here. First, everything is validated and
typed at boot: `PORT` is coerced to a positive integer, `LOG_LEVEL` must
be one of six known strings, and the result is a typed `env` object the
whole codebase imports — a typo like `JWT_TLL_HOURS` in your `.env` file
is caught immediately, not after an afternoon of debugging. Second,
defaults are honest about context: development-friendly values so
`npm run dev` works out of the box, with nothing secret among them. Third,
the `superRefine` block is the production rule from Chapter 6 enforced by
the boot process itself: `NODE_ENV=production` with the development JWT
secret throws, `main()` catches it, logs a fatal startup error, and exits
with code 1 before any port is bound. The application cannot silently
run in production with insecure settings — it fails loudly, at start, in
the one place operators are guaranteed to be looking.

> Key Concept — fail fast at boot beats fail weird at runtime. The most
> valuable property of `envSchema.parse(process.env)` is that the set of
> configurations the application can run with is exactly the set the
> schema admits. Missing variables, wrong types, and insecure production
> settings stop deployment in seconds, with an error message naming the
> offending variable — instead of surfacing days later as 500s in the
> middle of the night.

### 8.2 Structured Logging with pino

When production misbehaves, logs are the flight recorder. The difference
between finding a bug in ten minutes and losing a day to it is usually
whether the logs are structured — written as machine-indexable data
(JSON objects with named fields) rather than free-form sentences. AeroDesk
uses pino, the fastest mainstream Node.js logger, configured in
`app/src/lib/logger.ts`:

```ts
import pino from 'pino';
import { env } from '../config/env.js';

/**
 * Application logger. pino writes structured JSON to stdout so log
 * aggregators can index fields without parsing free-form text.
 * Authorization headers and anything shaped like a password are redacted.
 */
export const logger = pino({
  level: env.LOG_LEVEL,
  base: undefined,
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: {
    paths: ['req.headers.authorization', '*.password', '*.passwordHash', '*.token'],
    censor: '[redacted]',
  },
});
```

Every option is a production decision. `level` comes from the environment,
so you can run `debug` locally and `info` in production without code
changes. `base: undefined` drops pino's default pid/hostname fields — a
container orchestrator already tags those per instance. `isoTime` stamps
ISO-8601 timestamps that log aggregators sort natively. The `redact` paths
are the security net from Chapter 6: an authorization header, a password,
a password hash, or a token that wanders into a log line is censored to
`[redacted]` before it ever leaves the process.

The request log line itself comes from the context middleware in
`app/src/middleware/context.ts`:

```ts
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { logger } from '../lib/logger.js';

/**
 * Attaches a request id (honoring an inbound X-Request-Id) and emits one
 * structured log line per finished request. Correlating logs by request id
 * is the fastest debugging win once more than one service exists.
 */
export function requestContext(req: Request, res: Response, next: NextFunction): void {
  const requestId = (req.headers['x-request-id'] as string | undefined) ?? randomUUID();
  const startedAt = process.hrtime.bigint();
  res.setHeader('X-Request-Id', requestId);

  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000;
    logger.info(
      {
        requestId,
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      },
      'request',
    );
  });

  next();
}
```

Each finished request emits one line whose fields read like a minimal
access log: `requestId`, `method`, `url`, `statusCode`, `durationMs` —
plus pino's timestamp and level and the message `"request"`. The request
id deserves special attention: it honors an inbound `X-Request-Id` (so a
gateway can propagate its own), generates a UUID otherwise, echoes it in
the response header, and — critically — the error handler from Chapter 5
logs unhandled errors with the same id. When a user reports a failed
booking at 14:32:07, you search the logs for that timestamp, read the
request id off their response, and retrieve the exact line, the exact
error, and the exact stack. The duration is measured with
`process.hrtime.bigint()` — a monotonic, nanosecond-resolution clock that
cannot jump the way `Date.now()` can.

### 8.3 Graceful Shutdown

Here is a production fact that surprises most newcomers: the goal is not
"never restart" — it is "restart without damage." Deploys, scale-downs,
and kernel patches all terminate processes, and a well-behaved process
finishes what it is doing first. That is graceful shutdown: on receiving a
termination signal, stop accepting new work, let in-flight work complete
(the drain), close resources, and exit. All of AeroDesk's boot and
shutdown logic is in `app/src/server.ts`:

```ts
import { createSequelize } from './db/sequelize.js';
import { runMigrations } from './db/migrate.js';
import { initModels } from './models/index.js';
import { seedIfEmpty } from './db/seed.js';
import { createApp } from './app.js';
import { env } from './config/env.js';
import { logger } from './lib/logger.js';

async function main(): Promise<void> {
  const sequelize = createSequelize();
  await sequelize.authenticate();
  logger.info({ dialect: sequelize.getDialect() }, 'database connected');

  if (env.AUTO_MIGRATE) {
    await runMigrations(sequelize);
  }

  const models = initModels(sequelize);
  if (env.SEED_ON_BOOT) {
    await seedIfEmpty(models);
  }

  const app = createApp(models);
  const server = app.listen(env.PORT, () => {
    logger.info({ port: env.PORT, nodeEnv: env.NODE_ENV }, 'aerodesk-api listening');
  });

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) return;
    shuttingDown = true;
    logger.info({ signal }, 'graceful shutdown started');
    server.close(async () => {
      try {
        await sequelize.close();
        logger.info('shutdown complete');
        process.exit(0);
      } catch (err) {
        logger.error({ err }, 'error during shutdown');
        process.exit(1);
      }
    });
    // Force-exit if close hangs (e.g. a keep-alive client).
    setTimeout(() => {
      logger.warn('forced exit after shutdown timeout');
      process.exit(1);
    }, 10_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('unhandledRejection', (reason) => {
    logger.error({ err: reason }, 'unhandled rejection');
  });
}

main().catch((err) => {
  logger.error({ err }, 'fatal startup error');
  process.exit(1);
});
```

The sequence, step by step:

```text
 SIGTERM arrives (deploy, scale-down, `kill`)
      |
      v
 shuttingDown flag set  (second signal is ignored, no double close)
      |
      v
 server.close()  -->  stop accepting NEW connections;
      |               keep serving ones already open (the drain)
      v
 close callback  -->  all in-flight responses finished
      |
      v
 sequelize.close()  -->  release database connections cleanly
      |
      v
 process.exit(0)  -->  exit code 0 tells the supervisor all is well

 safety net: a 10-second timer (unref'd) force-exits with code 1
 if the drain hangs, e.g. on a stuck keep-alive client
```

**Figure ch8-1 — The graceful shutdown sequence in server.ts: stop
accepting, drain, close the database, exit — with a forced-exit timeout as
the safety net.**

The details are worth naming because each one prevents a real incident.
The `shuttingDown` flag stops double execution when a supervisor sends
SIGTERM and the terminal sends SIGINT in quick succession. `server.close()`
is the drain: new connections are refused while established ones finish
their responses, so the load balancer (which has already stopped sending
new traffic after the health endpoint starts failing, per Section 8.4)
never routes a request into a dying process. The 10-second timer is
`.unref()`'d — registered with the event loop but excluded from keeping
the process alive — so it acts purely as a deadline, not a delay. And the
`unhandledRejection` handler logs rather than dies: an unexpected rejected
promise should be visible in the logs, not silently swallowed (Node's
default) or fatal mid-request. The tests in Chapter 7 stay green during
shutdown for the same reason the API stays honest: errors are logged, and
the exit code tells the truth.

### 8.4 Deployment Shape: Process Managers, Reverse Proxies, Health Checks

A production Node.js process almost never faces the internet alone. The
typical shape, outside-in:

- **A process manager** — systemd, PM2, or a container orchestrator like
  Kubernetes — starts the process (`node dist/server.js`, built by
  `npm run build`), restarts it when it crashes, and sends SIGTERM when it
  should stop, which is precisely the signal the shutdown handler from
  Section 8.3 exists to catch.
- **A reverse proxy** — nginx, a cloud load balancer, or an API gateway —
  terminates TLS so browsers get HTTPS, forwards requests to the app, and
  is the right home for *global* rate limiting (the auth-only limiter in
  `app.ts` covers credential brute force; the proxy limits everything, and
  it sees real client IPs so limits cannot be sidestepped). The proxy also
  sends `X-Request-Id` downstream, which the context middleware honors.
- **Health endpoints for the load balancer.** AeroDesk ships one in
  `app/src/routes/health.ts`:

```ts
import { Router } from 'express';

export function createHealthRouter(): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'aerodesk-api',
      version: '1.0.0',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
```

A load balancer polls `GET /api/v1/health` every few seconds and removes
an instance from rotation the moment it stops answering — which is also
how the drain during shutdown gets traffic to *other* instances. Keep the
health route cheap and dependency-free: it deliberately does not query the
database, because a database blip should not convince the balancer to
remove every instance simultaneously. Note that it answers before the
auth limiter or any router middleware that could throttle it — it is
mounted first in `app.ts`, on its own path.

One integration detail when running behind a proxy: tell Express about it
(`app.set('trust proxy', 1)` in front of a single nginx hop) so
`express-rate-limit` attributes requests to the real client IP from
`X-Forwarded-For` rather than to the proxy itself — otherwise every
client shares one rate-limit bucket.

### 8.5 Swapping SQLite for PostgreSQL

Sooner or later, real traffic demands a database that handles concurrent
writers — SQLite serializes them, which is fine for a course API and a
limit for a busy one. Because AeroDesk accesses the database only through
Sequelize and migrations written with the dialect-neutral `QueryInterface`
(Chapter 4), the swap is configuration plus a driver. From
`app/src/db/sequelize.ts`:

```ts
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

The migration is two commands and one environment variable:

```bash
npm install pg
DATABASE_URL="postgres://aerodesk:some-strong-password@db.internal:5432/aerodesk" npm start
```

`createSequelize` prefers `DATABASE_URL` over the SQLite storage path, and
the `usableDatabaseUrl` helper (which validates the URL against the
supported schemes, warns about and ignores anything unrecognized, and
falls back to SQLite) exists because shells, IDEs, and hosting platforms
sometimes export an unrelated `DATABASE_URL` — trusting it blindly would
crash the app with a baffling dialect error. The pool of one connection,
visible in the in-memory branch, is a SQLite-specific constraint; against
PostgreSQL, Sequelize sizes the pool sensibly on its own, and the booking
transaction's comment from Chapter 4 starts to matter in earnest: on
PostgreSQL the capacity check pairs with `SELECT ... FOR UPDATE` for
strict row locking. The test suite needs no changes at all — it already
passes `overrides` explicitly, which is exactly why the overrides
parameter exists.

> Key Concept — an interface is what makes a swap cheap. No model,
> migration, or route query in AeroDesk decides which database is
> underneath: they speak the Sequelize API, and only `createSequelize`
> knows the dialect. The single choke point is the whole trick — when
> your code touches a vendor only in one file, changing vendors is a
> configuration change, and when it touches the vendor everywhere, it is
> a rewrite.

### 8.6 Performance Sanity: N+1, Includes, and Indexes

Performance work in production should start from evidence (the
`durationMs` field in your request logs will point at slow endpoints) and
proceed through a short list of usual suspects.

The first suspect is the N+1 query — fetching a list of N records and
then issuing one query per record for its related data: N plus one
queries, multiplying latency and database load. AeroDesk's design avoids
the trap structurally: list endpoints fetch associations *eagerly* in the
same query with Sequelize `include`, as the bookings `/mine` route does
with a nested include (booking to flight, and flight onward to airline
and both airports) — one round trip, no matter how many bookings come
back. The flights search goes further: filters on associated models use
`required: true`, turning the include into an INNER JOIN so the airport
constraint applies without a second query. One caveat the code handles
deliberately: `findAndCountAll` with `include` can over-count rows when a
JOIN multiplies them, which is why the search passes `distinct: true`.

The second suspect is a missing index — a database structure (like a
book's index) that lets the engine find rows without scanning the whole
table. AeroDesk declares its indexes with the models, from the init
options in `app/src/models/flight.ts`:

```ts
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
}
```

Those two indexes are chosen from actual query patterns: the search
endpoint's UTC-day filter and sort both run against `departureTime`, and
airline-filtered searches join on `airlineId`. Elsewhere the data model
carries its own indexes — `flightNumber` and `users.email` are unique
columns (unique constraints imply indexes), and every foreign key
(`flightId`, `userId`, and friends) is a join or filter column in this
codebase. The habit to keep: when a new filter or sort ships, ask "is
there an index for this column?" — the answer should be visible in the
model file, not in a future incident review.

### 8.7 The Deployment Checklist

Before the first production deploy — and after every significant change —
run the gauntlet:

| # | Item | Where it lives |
| --- | --- | --- |
| 1 | `npm run typecheck` and `npm test` pass in CI | CI pipeline |
| 2 | All required environment variables set; `envSchema.parse` succeeds | `.env` / platform secrets |
| 3 | `JWT_SECRET` is a strong random value, never committed | Platform secret store |
| 4 | `NODE_ENV=production`; `CORS_ORIGIN` allowlisted, not `*` | Environment |
| 5 | Migrations run as a release step (see the Pitfall below) | CI/CD job |
| 6 | `SEED_ON_BOOT=false` in production; seed data applied once, deliberately | Environment |
| 7 | Process manager configured; restarts on crash; sends SIGTERM on stop | systemd / PM2 / orchestrator |
| 8 | Reverse proxy terminates TLS; global rate limits; real client IPs forwarded | nginx / gateway |
| 9 | `GET /api/v1/health` wired to load-balancer checks | Load balancer |
| 10 | Logs aggregated and searchable by `requestId`; `LOG_LEVEL=info` | Log platform |
| 11 | `unhandledRejection` and fatal startup paths visible in alerting | Alerting rules |
| 12 | Database backups scheduled; a restore has actually been rehearsed | Database ops |

Item 6 deserves its own sentence: the seeder is a development convenience
built on `seedIfEmpty` (it skips when data exists), but production
reference data should be applied once, consciously, with the same review
rigor as a migration.

> Pitfall Trap — console.log debugging in production. A stray
> `console.log(booking)` left in a handler does three kinds of damage at
> once: it bypasses the redaction rules, so a password or token can hit
> the log in plain text; it writes unstructured text into a JSON stream,
> which parsers and dashboards choke on; and it cannot be filtered,
> because `console.log` has no levels. Symptom: log aggregation shows
> "malformed line" errors, or worse, a security audit finds credentials in
> the logs. Fix: route every message through the pino `logger`, whose
> levels the `LOG_LEVEL` environment variable controls, and add a lint
> rule that flags `console.log` outside of scripts — CI should catch the
> stray before the deploy does.

> Pitfall Trap — auto-running migrations on boot in multi-instance
> deployments. With `AUTO_MIGRATE=true` (the default) and, say, five
> instances rolling out at once, five processes race to the same
> `ALTER TABLE`: duplicate-column errors, lock contention, some instances
> running the new schema against old code and vice versa. Symptom: deploys
> fail intermittently with schema errors, or succeed and leave the
> migration bookkeeping inconsistent. Fix: in multi-instance deployments,
> run migrations exactly once as a separate release step (a CI/CD job or
> one-off task) and set `AUTO_MIGRATE=false` on the instances. When is it
> fine? For a single instance (the common course deployment), local
> development, and per-developer test databases — anywhere the "race" has
> one runner, which is precisely why the flag defaults to true and why
> `buildTestApp` can call `runMigrations` safely.

### In This Chapter You Learned

- Configuration lives in the environment and is validated by a Zod schema
  at boot; production refuses to start with the development JWT secret or
  any malformed setting — fail fast, at start, with a named variable.
- pino emits structured JSON logs with environment-driven levels and
  redaction of authorization data; the context middleware adds one line
  per request with `requestId`, `method`, `url`, `statusCode`, and
  `durationMs`.
- The request id ties a user report to the exact log lines and error
  stacks; honoring inbound `X-Request-Id` makes it work across services.
- Graceful shutdown catches SIGTERM/SIGINT, stops accepting connections,
  drains in-flight requests, closes the database, and exits cleanly —
  with a 10-second force-exit timer as the safety net.
- The deployment shape is process manager, reverse proxy (TLS, global
  rate limits, client IPs), and health endpoint for the load balancer.
- Moving from SQLite to PostgreSQL is `npm install pg` plus a
  `DATABASE_URL`; the models, migrations, routes, and tests are untouched
  because everything speaks Sequelize.
- The first performance suspects are N+1 queries (defeated with `include`
  strategies and `distinct: true`) and missing indexes (declared on the
  models, matched to actual query patterns).

### Check Yourself

**1. What happens if an operator starts the app with
`NODE_ENV=production` but forgets to set `JWT_SECRET`?**

Answer: The schema's default fills in the development-only secret, but the
`superRefine` rule rejects that combination, `envSchema.parse` throws,
`main().catch` logs a fatal startup error, and the process exits with
code 1 before binding a port. The misconfiguration fails loudly at boot —
Chapter 6's security rule, enforced by the boot sequence itself.

**2. Why does the shutdown handler force-exit after 10 seconds, and why
is that timer `.unref()`'d?**

Answer: `server.close()` waits for in-flight requests, and a stuck
keep-alive client could stretch that wait indefinitely, leaving a
half-dead process your supervisor eventually kills uncleanly. The timer
guarantees a decisive exit (code 1) so the process manager can move on.
`.unref()` detaches the timer from the event loop's liveness accounting,
so it can only *end* the process, never *extend* it.

**3. Your request logs show `GET /api/v1/bookings/mine` averaging 400 ms.
Name the first two things you would investigate.**

Answer: An N+1 pattern (is any endpoint querying per-record for related
data, instead of using one `include`?) and missing indexes (does the
`bookings.userId` filter and its `flight` join columns have indexes?).
Both have structural answers in this codebase — eager includes with
`required: true` where filtering joins, and indexes declared in the
models' init options.

**4. Why is the health endpoint deliberately free of database queries,
and what happens to the drain if it were not?**

Answer: A load balancer removes instances whose health checks fail. If
the check depended on the database, a brief database blip would pull
every instance from rotation at once — a self-inflicted outage worse than
the blip. During graceful shutdown the failing health check is exactly
how the balancer knows to stop routing to this instance while the drain
finishes the requests already in flight.

**5. Under what conditions is `AUTO_MIGRATE=true` a safe default, and
what changes in a five-instance deployment?**

Answer: It is safe wherever a single process owns the database: one
instance, local development, and the test suite (which migrates its
private in-memory database). With five instances, the boot-time race
produces duplicate-column and lock errors, so migrations move to a
one-time release step in CI/CD and the instances run with
`AUTO_MIGRATE=false`.
