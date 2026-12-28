# Appendix A — Glossary

**Application factory** — a function that assembles and returns a fully wired application (routers, middleware, models) instead of exposing a global singleton; the pattern that makes AeroDesk testable per fork.

**Association** — a declared relationship between two models (one-to-many, many-to-many); Sequelize uses aliases to distinguish multiple associations between the same pair of models.

**Async/await** — syntax over promises that lets asynchronous code read sequentially; `await` pauses the enclosing async function without blocking the event loop.

**bcrypt** — an adaptive password-hashing algorithm with a built-in salt and a configurable cost factor; hashes cannot be reversed, only verified.

**Binding (parameter binding)** — passing query values separately from SQL text so user input can never be interpreted as SQL; the raw stats routes use bind parameters exclusively.

**Cents, integer** — storing money as integer minor units (e.g. 8900 = S$89.00) to avoid binary floating-point rounding errors.

**Composition root** — the single place (AeroDesk: `app.ts` plus `server.ts`) where dependencies are constructed and wired; everything below it stays constructible and testable.

**CORS** — Cross-Origin Resource Sharing; the browser-enforced policy that decides which origins may call an API.

**CreationOptional** — a Sequelize type helper marking fields the database or driver generates (ids, timestamps) so create payloads can omit them.

**Dialect** — the database-specific adapter Sequelize uses (sqlite, postgres, mysql…); dialect-neutral application code swaps databases by configuration.

**Environment variable** — process-level configuration from the shell or platform; AeroDesk validates all of them with Zod at boot.

**Error envelope** — the single error response shape, `{ error: { code, message, details? } }`, produced exclusively by the central error handler.

**Event loop** — the runtime scheduler that runs one piece of JavaScript at a time and feeds queued callbacks back onto the stack; the reason a slow synchronous line freezes every connection.

**Express middleware** — an ordered chain of functions through which every request flows; order of registration is behavior.

**Fork isolation** — running each test file in its own Node process with a fresh module registry, so no test can inherit another's state.

**Graceful shutdown** — stopping the listener, draining in-flight requests, releasing the database pool, then exiting; triggered by SIGTERM/SIGINT with a forced-exit backstop.

**Helmet** — an Express middleware that sets sensible security-related HTTP headers in one call.

**Idempotent seeder** — sample-data loading that detects existing data and refuses to duplicate it, safe to run on every boot.

**Include** — Sequelize's mechanism for eager-loading associated models in one query; the flights search filters *through* aliased includes.

**I/O-bound** — work dominated by waiting on networks or disks; Node's event loop excels here because waiting costs nothing.

**Jargon discipline** — the book's rule that every technical term is defined at first use; the same discipline makes API error messages useful.

**JWT (JSON Web Token)** — a signed, three-part token (`header.payload.signature`) carrying identity claims; signed for integrity, *not* encrypted for confidentiality.

**Key Concept box** — a callout compressing a must-remember idea.

**Microtask** — queued work (promise callbacks, `queueMicrotask`) that drains completely before the next macrotask; the ordering rule behind Probe 1 in Chapter 1.

**Migration** — an ordered, tracked, reversible change to the database schema; superior to `sync()` wherever the database survives a restart.

**Model validation** — the second validation layer, living on the model, protecting every write path including non-HTTP ones.

**NonAttribute** — a Sequelize type helper for properties populated through associations rather than table columns.

**ORM (object-relational mapper)** — a library mapping tables to classes and rows to typed instances, generating SQL from queries while keeping application code dialect-neutral.

**Pino** — the structured JSON logger used by AeroDesk, with levels, timestamps, and redaction.

**Pitfall Trap box** — a callout describing an easy-to-make mistake, its symptom, and its fix.

**RBAC (role-based access control)** — authorization by role membership; AeroDesk's `requireRole('admin')` centralizes every such decision.

**Rate limiting** — rejecting excess requests in a time window; applied at AeroDesk's credential endpoints to blunt brute-force attempts.

**Request id** — a per-request identifier (echoed as `X-Request-Id`) correlating a client report to the exact log lines.

**REST** — an architectural style mapping resources to URLs and HTTP verbs; AeroDesk speaks it under `/api/v1`.

**Seeder** — code that loads representative sample data; AeroDesk's seeder is idempotent and marks all data illustrative.

**Structured logging** — log output as JSON objects with named fields rather than formatted prose, enabling machine indexing and redaction.

**Supertest** — a testing library that drives an HTTP app in-process, no port needed; the backbone of the integration suite.

**sync(), sequelize** — a convenience method that pushes model definitions straight to the database; fine for throwaway prototypes, wrong for durable systems.

**Transaction** — a unit of work whose steps all succeed or all fail together; the booking capacity check runs inside one to make overbooking impossible.

**UUID** — a universally unique identifier used as every AeroDesk primary key, generated by the database on insert.

**Validation (boundary)** — checking request shape at the HTTP edge with Zod before any handler logic runs.

**Vitest** — the test runner used across the repository, with fork isolation and watch modes.

**WebGL fallback** — the portal's rule that 3D features must degrade to a working non-3D experience rather than fail loudly.

**Worker threads** — Node's mechanism for CPU-bound work off the main thread; the correct answer to the blocked-loop trap from Chapter 1.

**XSS (cross-site scripting)** — injecting scripts into pages users trust; the portal defends by sanitizing all rendered markdown.

# Appendix B — Further Reading

The following published titles explore Node.js more deeply. They are listed by title and author only, as independent external works:

- *Node.js Design Patterns* — Mario Casciaro and Luciano Mammino
- *Node.js in Action* — Taig, Young, and Hahn
- *Node.js: Novice to Ninja* — Craig Buckler
- *Master the Node.js Internals*

Primary documentation (free, and always current): the Node.js API docs, the Express 5 guides, the Sequelize v6 manual, the Vitest documentation, and the MDN JavaScript reference.
