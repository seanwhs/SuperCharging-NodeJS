export type ContentKind = 'book' | 'workbook' | 'tutorial' | 'guide';

export interface ContentDoc {
  id: string;
  title: string;
  kind: ContentKind;
  /** Tutorial part number for tutorials ('00'…'06'), else chapter ref. */
  part?: string;
  chapter?: string;
  file: string;
  description: string;
  tags: string[];
  /** Accent hue used for the chip, kept close to the portal palette. */
  accent: string;
  minutes: number;
}

/**
 * The reader catalog. Every entry points at a Markdown file served from
 * website/public/content/ so the portal can render it online, while the
 * Downloads page serves the same content as PDF/DOCX/PPTX artifacts.
 */
export const contentCatalog: ContentDoc[] = [
  {
    id: 'book-main',
    title: 'Main Book — Supercharging Node.js Applications',
    kind: 'book',
    chapter: '0–8',
    file: 'main-book.md',
    description:
      'The complete unabridged book: runtime foundations, Express 5, Sequelize 6, migrations and transactions, validation, security, testing, and production readiness — grounded in the AeroDesk API.',
    tags: ['book', 'full-length', 'aerodesk'],
    accent: '#0b7a75',
    minutes: 260,
  },
  {
    id: 'book-workbook',
    title: 'Companion Workbook',
    kind: 'workbook',
    chapter: 'labs L1–L8',
    file: 'companion-workbook.md',
    description:
      'Eight hands-on labs with rubrics and complete worked answer keys, architecture and endpoint-design worksheets, and three debugging challenges.',
    tags: ['labs', 'rubrics', 'answer keys'],
    accent: '#a8482a',
    minutes: 200,
  },
  {
    id: 'guide-student',
    title: 'Student Guide',
    kind: 'guide',
    chapter: 'all',
    file: 'student-guide.md',
    description:
      'Preparation checklist, course map, weekly pacing calendar, per-part summaries, checkpoints with answers, glossary, and your 30-day action plan.',
    tags: ['pacing', 'checkpoints', 'glossary'],
    accent: '#35579e',
    minutes: 45,
  },
  {
    id: 'tutorial-00',
    title: 'Part 00 — Introduction & Architecture',
    kind: 'tutorial',
    part: '00',
    file: 'tutorials/part-00-introduction.md',
    description:
      'Meet the AeroDesk API, set up your toolchain, and walk the repository layout layer by layer.',
    tags: ['setup', 'architecture'],
    accent: '#0b7a75',
    minutes: 40,
  },
  {
    id: 'tutorial-01',
    title: 'Part 01 — Node.js Runtime Foundations',
    kind: 'tutorial',
    part: '01',
    file: 'tutorials/part-01-runtime-foundations.md',
    description:
      'The event loop, microtasks vs macrotasks, async patterns, and ESM modules — with runnable probes you write yourself.',
    tags: ['event loop', 'async', 'esm'],
    accent: '#a8482a',
    minutes: 55,
  },
  {
    id: 'tutorial-02',
    title: 'Part 02 — Building the API Server',
    kind: 'tutorial',
    part: '02',
    file: 'tutorials/part-02-express-api.md',
    description:
      'Express 5 routing, the middleware pipeline, controllers, and your first error envelope — ending with a live health check.',
    tags: ['express', 'middleware', 'routing'],
    accent: '#3f7434',
    minutes: 65,
  },
  {
    id: 'tutorial-03',
    title: 'Part 03 — The Data Layer with Sequelize',
    kind: 'tutorial',
    part: '03',
    file: 'tutorials/part-03-sequelize-data-layer.md',
    description:
      'Typed models, associations and the double-airport alias, migrations from scratch, seeding, and transactional bookings.',
    tags: ['sequelize', 'migrations', 'transactions'],
    accent: '#96601a',
    minutes: 80,
  },
  {
    id: 'tutorial-04',
    title: 'Part 04 — Validation, Errors & Security',
    kind: 'tutorial',
    part: '04',
    file: 'tutorials/part-04-validation-security.md',
    description:
      'Zod schemas at the boundary, the error envelope, JWT auth with roles, helmet, CORS, and rate limiting.',
    tags: ['zod', 'jwt', 'security'],
    accent: '#35579e',
    minutes: 85,
  },
  {
    id: 'tutorial-05',
    title: 'Part 05 — Testing & Quality Gates',
    kind: 'tutorial',
    part: '05',
    file: 'tutorials/part-05-testing-quality.md',
    description:
      'Vitest + Supertest against an app factory, deterministic in-memory databases, and the test pyramid for APIs.',
    tags: ['vitest', 'supertest', 'tdd'],
    accent: '#7a4a9c',
    minutes: 70,
  },
  {
    id: 'tutorial-06',
    title: 'Part 06 — Production Readiness',
    kind: 'tutorial',
    part: '06',
    file: 'tutorials/part-06-production.md',
    description:
      'Configuration discipline, structured logging, graceful shutdown, and the sqlite→Postgres swap.',
    tags: ['logging', 'shutdown', 'deployment'],
    accent: '#0b7a75',
    minutes: 60,
  },
  {
    id: 'reference-glossary',
    title: 'Field Glossary & Cheat Sheets',
    kind: 'guide',
    chapter: 'reference',
    file: 'reference-glossary.md',
    description:
      'One-page-per-topic cheat sheets: HTTP status codes used by AeroDesk, Sequelize operator quick reference, and the full glossary.',
    tags: ['cheatsheet', 'glossary'],
    accent: '#a8482a',
    minutes: 20,
  },
];

export const tutorialDocs = contentCatalog.filter((doc) => doc.kind === 'tutorial');

export function findDoc(id: string): ContentDoc | undefined {
  return contentCatalog.find((doc) => doc.id === id);
}

/** Resolve a content file to a URL under the Vite base path. */
export function docUrl(file: string): string {
  const base = import.meta.env.BASE_URL ?? '/';
  return `${base.replace(/\/$/, '')}/content/${file}`;
}
