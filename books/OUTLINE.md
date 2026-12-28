# Main Book Chapter Outline (authoritative)

| Chapter | File | Topic | Maps to tutorial |
| --- | --- | --- | --- |
| 0 | books/chapters/00-introduction.md | How to use this book, tooling setup, the AeroDesk case study, study map | Part 00 |
| 1 | books/chapters/01-runtime-foundations.md | Node.js runtime: event loop, async patterns, buffers/streams, module system (ESM) | Part 01 |
| 2 | books/chapters/02-express-api.md | Express 5: routing, middleware pipeline, controllers, error handling first pass | Part 02 |
| 3 | books/chapters/03-sequelize-models.md | Sequelize 6: models, associations & aliases, querying/includes, validations | Part 03 |
| 4 | books/chapters/04-migrations-transactions.md | Migrations, seeders, transactions (booking capacity), money-as-cents | Part 03 |
| 5 | books/chapters/05-validation-errors.md | Zod validation, the error envelope, centralized error handler, Express 5 async behavior | Part 04 |
| 6 | books/chapters/06-security.md | JWT auth, RBAC, password hashing, helmet/CORS/rate limiting, injection defense | Part 04 |
| 7 | books/chapters/07-testing-quality.md | Vitest + Supertest: unit vs integration, fixtures, deterministic teardown, TDD flow | Part 05 |
| 8 | books/chapters/08-production.md | Config discipline, structured logging, graceful shutdown, deployment, performance sanity | Part 06 |

Ownership: Chapters 1–4 authored by contributor A; Chapters 5–8 by
contributor B; Chapter 0 by the lead author. Nobody rewrites another
contributor's chapter. Keep cross-references consistent with the table.
