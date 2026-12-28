# Editorial Style Guide — Supercharging Node.js Applications

All authors (human or AI) contributing to the Main Book, Companion Workbook,
Student Guide, or Trainer Guide MUST follow this guide. Read it fully before
writing.

## Product identity

- Series title: **Supercharging Node.js Applications — From Fundamentals to
  Production-Ready APIs**
- Reference application: **AeroDesk API** — an airline booking REST API
  (airlines, airports, airplanes, flights, bookings) built with Express 5 +
  Sequelize 6 + SQLite, in strict TypeScript (Node.js 22 LTS, ESM).
- Target audience: working adults and early-career developers in
  Singapore/regulated industries; assumed to know basic JavaScript, new to
  Node.js server work.
- Author of record: **Sean Wong** — Enterprise Architect, AI-Native
  Full-Stack Developer, ACTA-certified Technical Trainer based in Singapore.

## Voice and tone

- Dummies-friendly: warm, direct, second person ("you"), zero condescension.
- Define every technical term the first time it appears, in plain language,
  in the same sentence or the one after (e.g. "the event loop — the
  conductor that decides which piece of JavaScript runs next —").
- Short paragraphs (2–5 sentences). Prefer concrete examples over abstraction.
- Singapore flavor is welcome where natural (Changi Airport, S$ prices,
  MRT-style analogies) but keep examples globally understandable.
- Humor is allowed; keep it dry and occasional. No emoji in book prose.

## Pedagogical structure (non-negotiable)

1. Every chapter opens with the **Four-Question Framework** as a small
   intro block:
   - **What** is this (one sentence)
   - **Why** it matters (one sentence)
   - **When** you will use it (one sentence)
   - **How** you will learn it here (one sentence)
2. Sprinkle **Key Concept boxes** — blockquotes starting exactly with
   `> Key Concept — ` followed by the concept name and a 2–4 sentence
   explanation.
3. Sprinkle **Pitfall Trap boxes** — blockquotes starting exactly with
   `> Pitfall Trap — ` describing a real, concrete mistake, its symptom,
   and its fix. At least two per chapter.
4. Every chapter ends with **"In This Chapter You Learned"** — 5–8 bullet
   summary — and **"Check Yourself"** — 3–5 self-check questions with an
   answer line prefixed `Answer:`.

## Code and commands

- All code is real and MUST match the AeroDesk implementation. Read the
  actual source files and quote/adapt them faithfully — never invent API
  behavior. Relevant sources live under `app/src/` (config/env.ts,
  db/*.ts, lib/*.ts, middleware/*.ts, models/*.ts, routes/*.ts,
  schemas/*.ts, app.ts, server.ts) and `app/tests/`.
- Fenced code blocks with language tags (```ts, ```bash, ```json).
- Commands assume macOS/Linux shells on Node.js 22 LTS with npm.
- Realistic sample data only; the seeded airlines/airports/airplanes are
  invented for the course — when presenting them as data, add the caption
  "illustrative sample data".
- No pseudo-code, no stub functions, no elided sections, no `...` inside
  code listings. Complete, runnable snippets only.

## Diagrams and figures

- ASCII diagrams inside ```text fenced blocks are the standard; keep them
  ≤ 70 columns wide so they render in Word.
- Caption every figure as a bold line right under the block:
  `**Figure chN-M — short title.**` (use your chapter number for N and
  unique M per chapter, e.g. Figure ch3-1).
- Mark every synthetic dataset or diagram data with "illustrative sample
  data" or "illustrative modeling parameters".

## Forbidden content (hard rules)

- Never write the strings TODO, FIXME, TBC, WIP, "coming soon", "left as
  an exercise" (use "stretch goal" for optional extensions instead), or
  "new in <year>".
- No meta commentary about the writing process, prompts, AI, drafts, or
  editions. The Draft Edition label is handled in front matter — do not
  mention "draft" inside your content.
- No claims of novelty ("the first course to…").
- Do not quote or summarize any external copyrighted book. A "Further
  Reading" section may list titles only (title + author, no commentary).
- No fabricated URLs. No fake benchmarks with invented numbers presented
  as measurements — if you illustrate performance, label it "illustrative
  modeling parameters".
- Never include real credentials, real API keys, or real personal data.

## Terminology (use these exact spellings)

event loop, microtask queue, macrotask (never "macro task"), callback
queue, non-blocking I/O, runtime (not "run-time"), ORM (object-relational
mapper), migration, seeder, transaction, JWT (JSON Web Token), RBAC
(role-based access control), rate limiting, graceful shutdown, middleware,
controller, model, schema, endpoint, payload, idempotent, connection pool,
N+1 query, SQL injection, XSS (cross-site scripting), helmet, whitelist /
allowlist (not "whitelist" alone), env file (.env), Interlingua none.

## Chapter numbering and cross-references

- Main Book chapters: Chapter 0 (Introduction) plus Chapters 1–8.
- Refer to other chapters as "Chapter 3", never "the previous chapter".
- Tutorial series has Parts 00–06 and maps to chapters in the study map
  (see outline). Refer to them as "Part 03" with backticked file names
  where useful.

## Word targets

- Main Book chapters: 3,000–4,200 words each (Chapter 0: 2,000–2,500).
- Workbook labs: 900–1,600 words each including full worked solutions.
- Student Guide: 3,500–4,500 words total. Trainer Guide: 4,500–5,500 words.
