# Field Glossary & Cheat Sheets

Quick-reference companion for the portal — the condensed, link-free version of the book's Appendix A plus the numbers you will actually look up mid-task.

## HTTP status codes used by AeroDesk

| Code | Meaning in AeroDesk | Example |
| --- | --- | --- |
| 200 | OK | flight search results |
| 201 | Created | booking created, user registered |
| 204 | No Content | resource deleted |
| 400 | Bad request / validation failed | malformed UUID, failed Zod schema |
| 401 | Unauthorized | missing, malformed, or expired token |
| 403 | Forbidden | customer hitting an admin route |
| 404 | Not found | unknown route or resource id |
| 409 | Conflict | duplicate email/flight number, capacity exhausted, invalid state transition |
| 429 | Too many requests | auth rate limit exceeded |
| 500 | Internal error | unhandled fault — body never leaks internals |

## Error envelope

```json
{ "error": { "code": "conflict", "message": "Not enough seats on OJ102: 4 remaining", "details": { "capacity": 106, "seatsTaken": 102, "requested": 6 } } }
```

Codes: `bad_request`, `validation_error`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `internal_error`, `rate_limited`.

## Sequelize operators quick reference (as used in AeroDesk)

| Need | Operator | Used in |
| --- | --- | --- |
| range filter | `Op.gte` / `Op.lte` | flight price band search |
| day window | `Op.gte` + `Op.lt` on dates | `?date=YYYY-MM-DD` |
| contains text | `Op.substring` | airport country filter |
| either-or | `Op.or` | airport departure/arrival guard |
| aggregate | `Booking.sum('seats', { where })` | capacity checks, revenue |

## Association aliases you must not mix up

| Alias | Direction | Meaning |
| --- | --- | --- |
| `departureAirport` | Flight → Airport | take-off airport |
| `arrivalAirport` | Flight → Airport | landing airport |
| `airline` / `flights` | Flight ↔ Airline | operator |
| `airplane` | Flight → Airplane | equipment + capacity |
| `bookings` / `user` / `flight` | Booking ↔ Flight / User | who booked what |

## The event loop contract (one line)

After the synchronous stack empties: drain **all** microtasks (promises, `queueMicrotask`) → run **one** macrotask (timers, I/O callbacks) → repeat.

## Money rules

- Store integer cents (`priceCents`), never floats.
- Business class = `Math.round(priceCents × 2.5)`.
- Totals: unit price × seats — both integers, so no drift.

## Graceful shutdown order

1. `server.close()` — stop accepting, drain in-flight.
2. `sequelize.close()` — release the pool.
3. `process.exit(0)` — with an `unref()`-ed timeout as the backstop.

## Environment variables (app)

| Variable | Purpose | Default |
| --- | --- | --- |
| `PORT` | listen port | `4000` |
| `NODE_ENV` | `development` / `test` / `production` | `development` |
| `DB_STORAGE` | sqlite file (or `:memory:`) | `./data/aerodesk.db` |
| `DATABASE_URL` | full connection string (validated scheme) | unset |
| `JWT_SECRET` | token signing key — required fresh in production | dev default |
| `JWT_TTL_HOURS` | token lifetime | `12` |
| `LOG_LEVEL` | pino level (`silent`…) | `info` |
| `SEED_ON_BOOT` | seed sample data when empty | `false` |

## Glossary

**App factory** — builds a wired app per caller (tests love it). **Bind parameters** — values travel separately from SQL text. **Boundary validation** — Zod checks requests before handlers run. **Cents** — integer minor units; never float money. **Composition root** — where dependencies get wired (`app.ts`). **Dialect** — database adapter behind one Sequelize API. **Envelope** — the single error shape. **Event loop** — one stack, queues of work, strict ordering. **Fork isolation** — each test file gets its own process. **Graceful shutdown** — drain, close, exit. **Idempotent seeder** — safe to run twice. **JWT** — signed identity token, not encryption. **Microtask** — drains before the next macrotask. **Migration** — ordered, tracked schema change. **RBAC** — roles gate actions (`requireRole`). **Request id** — correlates a response to its log lines. **Structured logging** — JSON events, redacted. **Transaction** — all steps commit or none do. **UUID** — every primary key. **Worker threads** — CPU work off the loop.
