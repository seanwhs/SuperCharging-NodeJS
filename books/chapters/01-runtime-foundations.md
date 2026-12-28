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
