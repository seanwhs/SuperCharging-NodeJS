# Part 01 — Node.js Runtime Foundations

**Status: Completed — Part 01 of 06 | Active: runtime, async, modules | Next: [Part 02 — Building the API Server](part-02-express-api.md)**

> Prerequisites: Part 00 environment verified. You will write and run small probe scripts — no app code changes yet.

---

## The Target

You will be able to predict, line by line, what a mixed sync/promise/timer script prints — and explain *why* using the vocabulary of the event loop. This is the single highest-leverage skill in Node.js: almost every "Node is broken" bug report is really an event-loop misconception.

## The Concept

**What** — the event loop is the scheduler that turns single-threaded JavaScript into a non-blocking server: your code runs on one stack, while libuv (Node's C library for I/O and timers) feeds completed work back as queued tasks.
**Why** — one slow synchronous line blocks *every* connection on the server; one misunderstood microtask ordering produces heisenbugs that only appear under load.
**When** — every time you `await`, every `setTimeout`, every request your API serves.
**How** — by writing three probe scripts and predicting their output before running them.

The rule that runs everything:

```text
┌──────────────────────────────────────────────────────────────┐
│  1. run synchronous code until the stack empties             │
│  2. drain the ENTIRE microtask queue (promises,              │
│     queueMicrotask) — including microtasks created by        │
│     microtasks                                               │
│  3. take ONE macrotask (timer, I/O callback, ...)            │
│  4. go to step 2                                             │
└──────────────────────────────────────────────────────────────┘
```

**Figure t01-1 — the loop's ordering contract.** Microtasks always cut in line ahead of the next macrotask.

## The Implementation

### Probe 1 — ordering

Create `probes/ordering.mjs` (any folder outside `app/` so it stays a playground):

```js
console.log('1: sync');

setTimeout(() => console.log('4: macrotask — setTimeout'), 0);

Promise.resolve().then(() => console.log('3: microtask — promise'));

queueMicrotask(() => console.log('2: microtask — queueMicrotask'));

console.log('5: sync, still on the stack');
```

Predict first, then run `node probes/ordering.mjs`. Expected output:

```text
1: sync
5: sync, still on the stack
2: microtask — queueMicrotask
3: microtask — promise
4: macrotask — setTimeout
```

Synchronous lines finish first; the microtask queue drains completely; only then does the timer macrotask get its turn — even with a 0 ms delay.

### Probe 2 — the blocked loop

```js
import { createServer } from 'node:http';

const server = createServer((req, res) => {
  if (req.url === '/block') {
    const end = Date.now() + 2000;
    while (Date.now() < end) {}        // synchronous busy-wait
    res.end('finally');
  } else {
    res.end('quick');
  }
});

server.listen(4100, () => console.log('on 4100 — try /block in one tab, / in another'));
```

Run it, open `/block` in one terminal (`curl localhost:4100/block &`) and immediately `curl localhost:4100/` in another: the "quick" request hangs for up to two seconds. **The busy-wait froze the whole process.** This is the exact trap behind "Node can't do CPU work" — it can, but never on the request thread (see Part 06 for worker threads).

### Probe 3 — floating promises

```js
async function chargeCard() {
  throw new Error('payment gateway down');
}

chargeCard();                       // nobody awaits this
setInterval(() => console.log('server alive'), 1000);
// Node 22 logs an unhandledRejection warning; in production this
// crashes the process if no handler is installed.
```

Then add the safety net the AeroDesk server uses (`app/src/server.ts`):

```ts
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'unhandled rejection');
});
```

Logging is not a substitute for awaiting — it is the tripwire that tells you an await is missing.

### Modules — the `.js` extension habit

AeroDesk is strict TypeScript with ESM (`"type": "module"`, `moduleResolution: NodeNext`). That is why every relative import ends in `.js` even though sources are `.ts`:

```ts
import { ApiError } from '../lib/errors.js';   // .js on purpose!
```

TypeScript does not rewrite import specifiers; at runtime the ESM loader needs a real file name, and the emitted files are `.js`. Fight the muscle memory once and the compiler stays quiet forever.

## The Verification

- [ ] Probe 1 output matches the expected five lines, and you can say why each line is where it is.
- [ ] Probe 2 demonstrated the two-second freeze on an unrelated endpoint.
- [ ] Probe 3 shows the rejection warning, and you located the `unhandledRejection` handler in `server.ts`.
- [ ] Workbook Lab 1 completed and self-checked.

**Checkpoints:** Part 01 quiz (4 questions — two are exactly the probes above). Book Chapter 1 gives the full formal treatment, including the libuv phase diagram.

:::applied
On the portal's 3D Simulator page: enqueue two `Promise.then` tasks and two `setTimeout` tasks, then tick the loop twice. The amber microtask spheres execute before the blue macrotask spheres — the same contract as Probe 1, now in 3D.
:::

:::deep
Formal note: between each libuv phase (timers → pending → poll → check → close) Node also drains microtasks, which is why a promise chain started inside a timer callback still completes before the *next* timer. The `process.nextTick` queue outranks even promises and can starve the loop if you recurse into it — you will never need it in application code, but reading stack traces you will see it constantly.
:::

---

*Next: [Part 02 — Building the API Server](part-02-express-api.md)* — the same runtime, now speaking HTTP.
