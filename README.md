# Supercharging Node.js Applications

**From Fundamentals to Production-Ready APIs** — a complete educational ecosystem built around one case study: the **AeroDesk** airline booking REST API (Node.js 22 LTS · TypeScript 5 · Express 5 · Sequelize 6 · SQLite→PostgreSQL).

**Draft Edition** — content complete; the label marks packaging, not gaps.

```
┌──────────────────────────────────────────────────────────────────┐
│  Main Book (32k words, DOCX+PDF)  ·  Companion Workbook (13k)     │
│  Tutorial Series (Parts 00–06)    ·  Trainer + Student Guides     │
│  Slide Deck (PPTX+PDF, notes)     ·  Reference App + 45 tests     │
│  React 19 + TS + 3D Portal        ·  Embedded sandbox · E2E       │
└──────────────────────────────────────────────────────────────────┘
```

## What is in this repository

| Path | What it is |
| --- | --- |
| `books/` | Full-length Main Book and Companion Workbook — Markdown sources plus DOCX/PDF artifacts |
| `tutorials/` | Tutorial series, Parts 00–06, each structured as *Target → Concept → Implementation → Verification* with a status banner |
| `training/` | `slide-deck.pptx/pdf` (speaker notes + lab cues), `trainer-guide`, `student-guide` |
| `app/` | **AeroDesk API** — the reference application: typed Sequelize models, migrations, transactions, JWT+RBAC, Zod validation, pino logging, graceful shutdown, 45 Vitest/Supertest tests |
| `website/` | **Learning portal** — React 19 + TypeScript + Tailwind + shadcn-style UI + React Router v7 + React Three Fiber: online readers with search/rigor toggles, downloads, embedded sandbox, 3D event-loop simulator, mastery tracker, content library |
| `embedded-app/` | Client-side twin of the AeroDesk booking domain (React + IndexedDB), built into `website/public/app/` |
| `scripts/audit/` | Executable audit gates + third-party notices generator |
| `scripts/build/` | Document pipeline (pandoc reference docx, header/footer injection, slide generator) |
| `.github/workflows/deploy-pages.yml` | CI: audit → typecheck → lint → tests → builds → E2E → GitHub Pages |

## Quick start

```bash
# 1. Reference app
npm install --prefix app
npm run dev --prefix app          # http://localhost:4000
curl http://localhost:4000/api/v1/health
npm test --prefix app             # 45 green tests

# 2. Learning portal
npm install --prefix embedded-app && npm install --prefix website
npm run build:demo                # builds sandbox into website/public/app
npm run dev --prefix website      # http://localhost:5173

# 3. Everything, gated
npm run audit                     # repository audit gates
npm run typecheck && npm run lint
npm run test:all                  # app + website suites
npm run test:e2e                  # Playwright smoke (builds required)
```

Seeded accounts (development only): `admin@aerodesk.example` / `ChangeMe-Admin-2026`, `traveler@aerodesk.example` / `Traveler-Demo-2026`. Seed explicitly with `npm run seed --prefix app` or boot once with `SEED_ON_BOOT=true`. All airline/airport/airplane data is illustrative sample data.

## Learning paths

- **Read it**: `books/main-book.md` (or the PDF) — Chapters 0–8 in dependency order.
- **Do it**: `tutorials/part-00-introduction.md` → Part 06, pairing with workbook Labs L1–L8.
- **Teach it**: trainer guide timetables (6-week cohort or 2-day workshop) + slide deck with facilitation notes.
- **Verify it**: portal assessments (25-question bank with rationales) and the mastery tracker (localStorage, JSON/CSV export/import).

## Audit gates (all must pass before packaging/CI)

Run `npm run audit` (add `--with-dist` after building the portal):

1. **FOSS & license** — LICENSE, THIRD_PARTY_NOTICES.md, attributions manifest present.
2. **Hygiene** — no scraper debris (`hts-cache`, `*.whtt`, `cdn-cgi`), zero placeholder/stub markers in sources, `website/src` is TS/TSX/CSS only.
3. **Lockfile parity** — every workspace lockfile present and covering package.json deps.
4. **Assessment schema** — every quiz item has options, an in-range answer, and a rationale.
5. **Build artifacts** — sandbox bundle with relative asset paths, `dist/404.html`, size budget.
6. **Deliverables** — all ten book/training artifacts present; main book ≥ 25,000 words.

## GitHub Pages deployment

The portal builds with a repository-relative base and a SPA fallback:

```bash
VITE_BASE=/supercharging-nodejs/ npm run build:web   # dist/ + dist/404.html
npx serve website/dist -s                            # local verification
```

`VITE_BASE` defaults to `/` locally; CI sets `/${{ github.event.repository.name }}/`. The workflow runs every audit gate and the E2E smoke suite before deploying. The embedded sandbox is served from `website/public/app/` with relative asset paths and talks to the portal via a tiny postMessage protocol (`aerodesk:reset` / `aerodesk:reset-done`).

## Regenerating the documents

```bash
bash scripts/build/build-docs.sh     # assemble md → pandoc (reference docx, Draft Edition headers/footers) → LibreOffice PDF
python3 scripts/build/make-slides.py # slide-deck.pptx (speaker notes included)
node scripts/audit/generate-notices.mjs  # THIRD_PARTY_NOTICES.md from installed manifests
```

Requires: Node.js 22+, pandoc, LibreOffice, python3 + python-pptx.

## License

Code: **MIT** · Text, figures, and slide content: **CC BY-SA 4.0** (attribution: Sean Wong, share-alike) — see [LICENSE](LICENSE) and [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). External titles in the "Further Reading" list are referenced by name only and are not redistributed.

## Author

**Sean Wong** — Enterprise Architect, AI-Native Full-Stack Developer, and ACTA-certified Technical Trainer based in Singapore. He works at the intersection of agentic AI engineering and cybersecurity operations, designing secure, AI-augmented systems for high-stakes environments. Through training in Singapore and regulated industries, he helps engineers and technical leaders move from experimental AI pilots to resilient production systems.
