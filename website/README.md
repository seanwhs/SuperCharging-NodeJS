# Learning Portal — Supercharging Node.js Applications

React 19 + TypeScript + Vite + Tailwind CSS + shadcn-style UI + React Router DOM v7 + React Three Fiber. No plain HTML/JS pages, no untyped scripts — `src/` is TS/TSX/CSS only (audited).

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Hero, section cards, study map |
| `/read` | Reader catalog with search + type filters |
| `/read/:docId` | Document reader: sanitized markdown, syntax highlighting, in-page search, rigor toggles (Applied / Standard / Deep-Dive), tutorial pagination |
| `/downloads` | Book/training artifacts (PDF/DOCX/PPTX) |
| `/live-demo` | Embedded sandbox (`/app/`) with Reset / Sandbox State, View Source, Full-screen, offline banner |
| `/simulator` | 3D event-loop game (lazy-loaded R3F scene, explicit non-crashing fallback, WebGL detection) |
| `/assessments` | 25-item quiz bank with scoring + explanations; mastery tracker (visited/labs/attempts; JSON+CSV export, validated JSON import, reset) |
| `/library` | Drag-and-drop content uploader: MIME/size validation, IndexedDB persistence, kind filters, manifest export/import, safe removal |
| `*` | 404 page; `dist/404.html` copy covers GitHub Pages deep links |

## Development

```bash
npm install
npm run dev            # vite dev server on :5173
npm run build          # production build (reads VITE_BASE, default '/')
npm run preview        # serve dist/ on :4173
npm run typecheck      # tsc --noEmit
npm run lint           # eslint (flat config)
npm test               # vitest + React Testing Library (30 tests)
npm run e2e            # Playwright smoke suite (build first!)
```

## GitHub Pages verification

```bash
VITE_BASE=/supercharging-nodejs/ npm run build
npx serve dist -s          # then visit http://localhost:3000/supercharging-nodejs/
```

- `vite.config.ts` computes `base` from `VITE_BASE ?? '/'` and copies `dist/index.html → dist/404.html` in a `closeBundle` hook.
- `App.tsx` wraps everything in `<BrowserRouter basename={import.meta.env.BASE_URL}>`.
- The embedded sandbox (`public/app/`, built from `embedded-app/`) uses a relative base (`'./'`) so it works under any portal base path.

## Content pipeline

`public/content/` holds the markdown sources the reader fetches (`main-book.md`, `companion-workbook.md`, `student-guide.md`, `trainer-guide.md`, `tutorials/part-*.md`, `reference-glossary.md`) plus `downloads/` artifacts and `attributions.json`. Rigor sections use `:::applied … :::` and `:::deep … :::` fences, rendered as `data-rigor` divs that CSS shows/hides per the persisted toggle (`sn-rigor-v1`).

## Tests

- **Unit/component (Vitest + RTL + fake-indexeddb)** — rigor persistence, mastery tracker round-trip, quiz bank schema + scoring + rendered flow, uploader validation + IndexedDB round-trip + manifest, reader filters, markdown sanitization (script/handler stripping, rigor fences).
- **E2E (Playwright, `e2e/`)** — every route renders with zero console/page errors, sandbox iframe + reset handshake, 3D canvas mount + task log, quiz scoring, 404 fallback, artifact links.

## Sandbox message protocol

The portal posts `{ type: "aerodesk:reset" }` into the iframe; the sandbox wipes and re-seeds its IndexedDB store and replies `{ type: "aerodesk:reset-done" }`. Fullscreen uses the wrapper element's `requestFullscreen`; the offline banner tracks `navigator.onLine`.
