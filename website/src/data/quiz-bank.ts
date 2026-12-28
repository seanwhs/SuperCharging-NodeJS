import type { QuizItem } from '@/lib/quiz';

/**
 * Problem bank for the Assessments page. Every item carries an answer index
 * AND a rationale — the audit gate rejects any item missing either. All
 * factual items reference real AeroDesk behavior, so you can verify every
 * answer in the reference application or the tutorials.
 */
export const quizBank: QuizItem[] = [
  // Part 00 — Introduction & architecture
  {
    id: 'p00-01',
    part: '00',
    prompt: 'What is the primary responsibility of the routes layer in AeroDesk?',
    options: [
      'Defining database column types',
      'Mapping HTTP requests to handlers and responses, with no business rules',
      'Hashing passwords before storage',
      'Compiling TypeScript to JavaScript',
    ],
    answerIndex: 1,
    explanation:
      'Routes only translate HTTP into calls and responses. Rules live in schemas/models, hashing in lib code, and compilation in the build pipeline.',
    rigor: 'standard',
  },
  {
    id: 'p00-02',
    part: '00',
    prompt: 'Why does every AeroDesk route file export a factory like createFlightsRouter(models) instead of a ready-made router?',
    options: [
      'It makes the bundle smaller',
      'Because Express 5 forbids top-level routers',
      'So the app can be built against any models instance — including the per-test in-memory one',
      'It is the only way to use TypeScript',
    ],
    answerIndex: 2,
    explanation:
      'The factory pattern (dependency injection) is what lets tests build a fully wired app on a private in-memory database. That is the app-factory test pattern.',
    rigor: 'standard',
  },
  {
    id: 'p00-03',
    part: '00',
    prompt: 'In the AeroDesk repo, where would you look first to understand how a request becomes a response?',
    options: [
      'vite.config.ts',
      'src/app.ts, which mounts middleware and routers in order',
      'package.json',
      'dist/404.html',
    ],
    answerIndex: 1,
    explanation:
      'app.ts is the composition root: helmet, CORS, JSON parsing, request context, versioned routers, not-found, and the error handler appear in exactly the order requests flow through them.',
    rigor: 'deep',
  },
  // Part 01 — runtime foundations
  {
    id: 'p01-01',
    part: '01',
    prompt: 'Which queue drains first after the synchronous code finishes: microtasks or macrotasks?',
    options: [
      'Macrotasks, always',
      'Microtasks — the loop drains the entire microtask queue before touching the next macrotask',
      'They alternate one-for-one',
      'The order is random per Node version',
    ],
    answerIndex: 1,
    explanation:
      'After each macrotask (and between loop phases), Node drains the microtask queue completely — promises and queueMicrotask jump the line ahead of the next setTimeout.',
    rigor: 'standard',
  },
  {
    id: 'p01-02',
    part: '01',
    prompt: 'You log "A", then call setTimeout(...,0) for "B", then Promise.resolve().then(...) for "C". What is the printed order?',
    options: ['A B C', 'A C B', 'C A B', 'B C A'],
    answerIndex: 1,
    explanation:
      '"A" runs synchronously; the promise callback is a microtask so "C" precedes the timer macrotask "B" even with a 0 ms delay.',
    rigor: 'standard',
  },
  {
    id: 'p01-03',
    part: '01',
    prompt: 'Why does a 500 ms synchronous while-loop in a request handler starve the whole server?',
    options: [
      'Node pauses networking during loops',
      'The event loop cannot advance — callbacks, timers, and I/O completions all wait for the stack to empty',
      'V8 garbage-collects the loop',
      'Express 5 cancels the request',
    ],
    answerIndex: 1,
    explanation:
      'JavaScript runs one piece at a time on the main thread. Until the loop finishes, the event loop cannot pick the next task, so every other connection is frozen behind it.',
    rigor: 'standard',
  },
  {
    id: 'p01-04',
    part: '01',
    prompt: 'In NodeNext TypeScript, why do relative imports end with .js even though you write .ts files?',
    options: [
      'A quirk of tsx only',
      'The compiler keeps your specifier verbatim; at runtime the ESM loader resolves the emitted .js file',
      '.ts imports are reserved for types',
      'Node strips extensions automatically',
    ],
    answerIndex: 1,
    explanation:
      'ESM requires explicit extensions and tsc does not rewrite import paths, so source files import the names of the emitted .js outputs.',
    rigor: 'deep',
  },
  // Part 02 — Express
  {
    id: 'p02-01',
    part: '02',
    prompt: 'What changed in Express 5 that removed the need for try/catch wrappers around async handlers?',
    options: [
      'Handlers are compiled differently',
      'The router now forwards rejected handler promises to the error-handling middleware automatically',
      'Express 5 made all handlers synchronous',
      'The error handler became optional',
    ],
    answerIndex: 1,
    explanation:
      'Express 4 silently swallowed rejected promises from async handlers; Express 5 routes rejections into next(err), so your central errorHandler receives them.',
    rigor: 'standard',
  },
  {
    id: 'p02-02',
    part: '02',
    prompt: 'In AeroDesk, what is the order of the last two middlewares mounted in app.ts and why does it matter?',
    options: [
      'errorHandler then notFoundHandler — errors are prioritized',
      'notFoundHandler then errorHandler — unmatched routes become 404s first; thrown errors funnel to the final error handler',
      'Both are mounted by helmet',
      'Only the error handler is mounted',
    ],
    answerIndex: 1,
    explanation:
      'The not-found handler runs when no route matched; the error handler is last so every thrown error — from any router — lands in one place.',
    rigor: 'standard',
  },
  {
    id: 'p02-03',
    part: '02',
    prompt: 'Why does AeroDesk set app.disable("x-powered-by")?',
    options: [
      'It speeds up JSON parsing',
      'It removes a response header that fingerprints the server stack for attackers',
      'It is required by helmet v8',
      'It disables Express routing',
    ],
    answerIndex: 1,
    explanation:
      'X-Powered-By advertises your framework and version — free reconnaissance for an attacker. Removing it costs nothing.',
    rigor: 'deep',
  },
  // Part 03 — Sequelize
  {
    id: 'p03-01',
    part: '03',
    prompt: 'A Flight references Airport twice (departure and arrival). What breaks without distinct aliases?',
    options: [
      'Nothing — Sequelize infers both joins',
      'The two belongsTo associations collide: include queries join the wrong or only one of the airports',
      'Migrations fail',
      'UUIDs stop generating',
    ],
    answerIndex: 1,
    explanation:
      'Associations are keyed by alias. departureAirportId and arrivalAirportId each need their own belongsTo with as: "departureAirport" / "arrivalAirport", or includes cannot tell the two joins apart.',
    rigor: 'standard',
  },
  {
    id: 'p03-02',
    part: '03',
    prompt: 'Why does the AeroDesk in-memory Sequelize instance cap its pool at max: 1?',
    options: [
      'SQLite is slow with more connections',
      'Two pooled connections to an in-memory sqlite database see two different empty databases',
      'It reduces memory to zero',
      'Express requires a single connection',
    ],
    answerIndex: 1,
    explanation:
      'Each sqlite connection to ":memory:" is a separate database. A second pool connection would read an empty schema — the cap keeps every query on the one real database.',
    rigor: 'standard',
  },
  {
    id: 'p03-03',
    part: '03',
    prompt: 'Why does AeroDesk store money as priceCents INTEGER instead of a floating-point price?',
    options: [
      'Integers sort faster',
      'Binary floats cannot represent values like 0.1 exactly, so sums drift; integer cents are exact',
      'Sequelize requires integers',
      'SQLite cannot store decimals',
    ],
    answerIndex: 1,
    explanation:
      'Currency math on floats accumulates rounding error (0.1 + 0.2 !== 0.3). Storing integer cents keeps every computation exact; presentation divides by 100.',
    rigor: 'standard',
  },
  {
    id: 'p03-04',
    part: '03',
    prompt: 'What is the practical difference between sequelize.sync() and migrations?',
    options: [
      'sync() is faster in production',
      'sync() diffs models against the live database ad hoc; migrations are ordered, versioned, reviewable changes with an audit trail',
      'migrations only work on MySQL',
      'They are aliases for the same command',
    ],
    answerIndex: 1,
    explanation:
      'sync() is convenient for throwaway prototypes but has no history and can silently drop data. Migrations run in order, tracked in a migrations table, and are the production-grade path.',
    rigor: 'deep',
  },
  // Part 04 — validation & security
  {
    id: 'p04-01',
    part: '04',
    prompt: 'Why validate with Zod at the boundary when the models already have validations?',
    options: [
      'Zod is faster than Sequelize',
      'They answer different questions: Zod checks the HTTP contract before your code runs; model validations are the last line for persistence paths — including ones that bypass HTTP',
      'Sequelize validations cannot fail',
      'Zod replaces the database',
    ],
    answerIndex: 1,
    explanation:
      'Defense in depth: the boundary rejects garbage requests with clean 400 envelopes; model validations protect every write path, now and in future scripts.',
    rigor: 'standard',
  },
  {
    id: 'p04-02',
    part: '04',
    prompt: 'Why does AeroDesk return the same "Invalid email or password" message for unknown emails and wrong passwords?',
    options: [
      'It saves database queries',
      'Distinguishing them would let attackers enumerate which emails have accounts',
      'The UI requires it',
      'bcrypt cannot compare emails',
    ],
    answerIndex: 1,
    explanation:
      'Login responses leak account existence. A uniform 401 message plus identical status code removes that signal.',
    rigor: 'standard',
  },
  {
    id: 'p04-03',
    part: '04',
    prompt: 'A JWT arrives signed with the right secret but an unknown issuer claim. What does verifyToken do?',
    options: [
      'Accepts it — the signature is what matters',
      'Rejects it with 401 — issuer is part of the verification options',
      'Downgrades the token to customer role',
      'Refreshes the token automatically',
    ],
    answerIndex: 1,
    explanation:
      'jwt.verify checks signature AND registered claims like issuer when configured. A valid signature from the wrong issuer is still a rejected token.',
    rigor: 'deep',
  },
  {
    id: 'p04-04',
    part: '04',
    prompt: 'Where does express-rate-limit sit in AeroDesk and what is it protecting?',
    options: [
      'On every route — to cap all traffic',
      'On /api/v1/auth — to slow credential-stuffing and brute-force attempts',
      'Only on static files',
      'On the stats endpoints for cost control',
    ],
    answerIndex: 1,
    explanation:
      'The auth endpoints are the brute-force target. Broad rate limiting belongs on a proxy or gateway; the app guards its most abused endpoints specifically.',
    rigor: 'standard',
  },
  // Part 05 — testing
  {
    id: 'p05-01',
    part: '05',
    prompt: 'What makes AeroDesk test teardown deterministic?',
    options: [
      'Tests share one file-backed database and delete rows after each run',
      'Each spec file gets a fresh in-memory database from the app factory; closing the connection erases everything',
      'Tests run in random order',
      'Vitest snapshots the database',
    ],
    answerIndex: 1,
    explanation:
      'buildTestApp() creates a private ":memory:" sqlite per fork. Nothing touches disk, so there is nothing to clean up beyond closing the connection.',
    rigor: 'standard',
  },
  {
    id: 'p05-02',
    part: '05',
    prompt: 'In the capacity test, why does the suite assert exact numbers (17 successful bookings, then a 409)?',
    options: [
      'To slow the test down',
      'Behavior assertions on exact domain rules catch off-by-one capacity bugs that vague assertions miss',
      'SQLite requires it',
      'To exercise the rate limiter',
    ],
    answerIndex: 1,
    explanation:
      'The 106-seat plane, 6-seat bookings, 17 successes and the 18th rejection encode the business rule exactly. If the transaction or the sum changes, this test fails loudly.',
    rigor: 'standard',
  },
  {
    id: 'p05-03',
    part: '05',
    prompt: 'The stats tests compare API responses against direct model queries. What is that pattern called and why use it?',
    options: [
      'Snapshot testing — to freeze outputs',
      'Cross-verification — an independent computation validates the aggregation path (SQL + joins) against the ORM path',
      'Mutation testing',
      'Golden-master testing with fixtures',
    ],
    answerIndex: 1,
    explanation:
      'Two independent routes to the same number: if the raw SQL drifts from the data (wrong join, wrong filter), the comparison fails instead of shipping wrong analytics.',
    rigor: 'deep',
  },
  // Part 06 — production
  {
    id: 'p06-01',
    part: '06',
    prompt: 'What is the correct shutdown order in server.ts and why?',
    options: [
      'Kill the process immediately — containers do it anyway',
      'Stop accepting connections (server.close), close the database pool, then exit — with a forced-exit timer as a backstop',
      'Close the database first, then the server',
      'Ignore SIGTERM entirely',
    ],
    answerIndex: 1,
    explanation:
      'Draining in-flight requests before dropping the database prevents mid-request failures; the unref-ed timeout guarantees the process still exits if a client hangs.',
    rigor: 'standard',
  },
  {
    id: 'p06-02',
    part: '06',
    prompt: 'Why is pino preferred over console.log for production logging?',
    options: [
      'It prints prettier colors',
      'Structured JSON lines with levels, timestamps, and redaction are machine-indexable; console.log loses all structure',
      'It is required by helmet',
      'It makes the bundle smaller',
    ],
    answerIndex: 1,
    explanation:
      'Log aggregators need fields, not prose. pino emits one JSON object per event and can redact authorization headers automatically.',
    rigor: 'standard',
  },
  {
    id: 'p06-03',
    part: '06',
    prompt: 'You want to run the same AeroDesk code against PostgreSQL. What changes?',
    options: [
      'Every model must be rewritten',
      'Set DATABASE_URL=postgres://… and install the pg driver — the models, migrations, and routes are dialect-neutral',
      'The API version must bump',
      'SQLite tests stop compiling',
    ],
    answerIndex: 1,
    explanation:
      'That is the point of the createSequelize precedence chain: the connection is configuration, not code. Only driver installation and the URL change.',
    rigor: 'standard',
  },
  {
    id: 'p06-04',
    part: '06',
    prompt: 'Why is auto-running migrations on every boot risky with multiple instances behind a load balancer?',
    options: [
      'Migrations are too slow',
      'Instances racing the same migration can conflict or run halves against different schemas; run migrations as a deploy step instead',
      'PostgreSQL forbids migrations',
      'It doubles the docker image size',
    ],
    answerIndex: 1,
    explanation:
      'N simultaneous booters means N migrators. A one-at-a-time deploy step (or leader election) keeps schema changes ordered and observed once.',
    rigor: 'deep',
  },
];
