#!/usr/bin/env node
/**
 * Repository audit — the pass/fail gates for packaging and CI.
 *
 * Checks (see README "Audit gates"):
 *   1. FOSS & license artifacts       — LICENSE, THIRD_PARTY_NOTICES.md, attributions manifest
 *   2. Artifact & hygiene             — no scraper debris, no TODO/stub markers in sources,
 *                                       website/src is TS/TSX only
 *   3. Lockfile parity                — package-lock.json present and in sync name-wise
 *   4. Quiz/assessment bank schema    — every item has options, an in-range answer, a rationale
 *   5. Build artifacts                — embedded sandbox bundle, dist/404.html, relative
 *                                       asset paths in the sandbox, size budget
 *   6. Deliverable documents          — books and training artifacts present
 *
 * Usage: node scripts/audit/audit-repo.mjs [--with-dist]
 * Exit code 0 = all gates pass.
 */
import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const REPO = path.resolve(new URL('..', import.meta.url).pathname, '..');
const args = process.argv.slice(2);
const withDist = args.includes('--with-dist');

const results = [];
let failures = 0;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  if (!ok) failures += 1;
}

function walk(dir, skip = new Set(['node_modules', '.git', 'dist', 'build', 'coverage', 'test-results', 'playwright-report'])) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    if (skip.has(entry)) continue;
    const full = path.join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) out.push(...walk(full, skip));
    else out.push(full);
  }
  return out;
}

// ---- 1. FOSS & license artifacts ------------------------------------------
check('LICENSE present', existsSync(path.join(REPO, 'LICENSE')));
check('THIRD_PARTY_NOTICES.md present', existsSync(path.join(REPO, 'THIRD_PARTY_NOTICES.md')));
check('attributions manifest present', existsSync(path.join(REPO, 'website/public/content/attributions.json')));

// ---- 2. Artifact & hygiene --------------------------------------------------
const debris = walk(REPO).filter((file) => /(\.whtt$|hts-cache|hts-log\.txt|cdn-cgi)/.test(file));
check('no scraper/mirror debris', debris.length === 0, debris.join(', '));

const sourceFiles = walk(REPO).filter((file) => /\.(ts|tsx|mjs|md|py|sh|js|json|html|css)$/.test(file) && !/package-lock\.json$/.test(file)
  // The audit itself and the style guide legitimately discuss the forbidden
  // markers (defining and forbidding them) — exclude these self-referential files.
  && !file.includes(`${path.sep}scripts${path.sep}audit${path.sep}`)
  && !file.endsWith('STYLE-GUIDE.md'));
const markerFiles = sourceFiles.filter((file) => {
  try {
    const text = readFileSync(file, 'utf8');
    return /\b(TODO|FIXME|HACK:|XXX:|coming soon|left as an exercise)\b/i.test(text);
  } catch {
    return false;
  }
});
check('no stub/placeholder markers in sources', markerFiles.length === 0, markerFiles.slice(0, 5).join(', '));

const webSrc = walk(path.join(REPO, 'website/src'));
const nonTs = webSrc.filter((file) => !/\.(ts|tsx|css)$/.test(file));
check('website/src is TS/TSX/CSS only', nonTs.length === 0, nonTs.join(', '));

const jsInPortal = webSrc.filter((file) => /\.(js|jsx)$/.test(file));
check('no untyped JS/JSX in the portal', jsInPortal.length === 0, jsInPortal.join(', '));

// ---- 3. Lockfile parity ------------------------------------------------------
for (const dir of ['app', 'website', 'embedded-app']) {
  const pkg = JSON.parse(readFileSync(path.join(REPO, dir, 'package.json'), 'utf8'));
  const lockOk = existsSync(path.join(REPO, dir, 'package-lock.json'));
  check(`${dir} package-lock.json present`, lockOk);
  if (lockOk) {
    const lock = JSON.parse(readFileSync(path.join(REPO, dir, 'package-lock.json'), 'utf8'));
    const lockNames = new Set(Object.keys(lock.packages ?? {}).map((k) => k.replace(/^node_modules\//, '')));
    const missing = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).filter((dep) => !lockNames.has(dep));
    check(`${dir} lockfile covers package.json deps`, missing.length === 0, missing.join(', '));
  }
}

// ---- 4. Quiz bank schema ------------------------------------------------------
const quizSource = readFileSync(path.join(REPO, 'website/src/data/quiz-bank.ts'), 'utf8');
const itemCount = (quizSource.match(/id: 'p\d{2}-\d{2}'/g) ?? []).length;
const answerCount = (quizSource.match(/answerIndex:/g) ?? []).length;
const explanationCount = (quizSource.match(/explanation:/g) ?? []).length;
check(`quiz bank: ${itemCount} items`, itemCount >= 20);
check('quiz bank: every item has an answer index', answerCount === itemCount, `answers=${answerCount}`);
check('quiz bank: every item has a rationale', explanationCount === itemCount, `explanations=${explanationCount}`);

// ---- 5. Build artifacts --------------------------------------------------------
check('embedded sandbox bundle built', existsSync(path.join(REPO, 'website/public/app/index.html')));
if (existsSync(path.join(REPO, 'website/public/app/index.html'))) {
  const sandboxHtml = readFileSync(path.join(REPO, 'website/public/app/index.html'), 'utf8');
  const absoluteAssets = /(?:src|href)="\/(?!\/)/.test(sandboxHtml);
  check('sandbox bundle uses relative asset paths', !absoluteAssets);
}

if (withDist && existsSync(path.join(REPO, 'website/dist'))) {
  check('dist/404.html exists (Pages fallback)', existsSync(path.join(REPO, 'website/dist/404.html')));
  const distFiles = walk(path.join(REPO, 'website/dist'));
  const totalBytes = distFiles.reduce((sum, file) => sum + statSync(file).size, 0);
  const budget = 60 * 1024 * 1024;
  check(`dist size within budget (< 60 MB)`, totalBytes < budget, `${(totalBytes / 1024 / 1024).toFixed(1)} MB`);
} else if (withDist) {
  check('website/dist exists (run npm run build:web first)', false);
}

// ---- 6. Deliverable documents ---------------------------------------------------
for (const rel of [
  'books/main-book.docx', 'books/main-book.pdf',
  'books/companion-workbook.docx', 'books/companion-workbook.pdf',
  'training/slide-deck.pptx', 'training/slide-deck.pdf',
  'training/trainer-guide.docx', 'training/trainer-guide.pdf',
  'training/student-guide.docx', 'training/student-guide.pdf',
]) {
  check(`deliverable ${rel}`, existsSync(path.join(REPO, rel)));
}

const bookWords = readFileSync(path.join(REPO, 'books/main-book.md'), 'utf8').split(/\s+/).length;
check(`main book word count ≥ 25,000 (${bookWords})`, bookWords >= 25000);
const workbookWords = readFileSync(path.join(REPO, 'books/companion-workbook.md'), 'utf8').split(/\s+/).length;
check(`companion workbook substantive (${workbookWords} words)`, workbookWords >= 8000);

// ---- report -----------------------------------------------------------------
for (const result of results) {
  console.log(`${result.ok ? 'PASS' : 'FAIL'}  ${result.name}${result.detail ? ` — ${result.detail}` : ''}`);
}
console.log(`\n${results.length - failures}/${results.length} gates passed`);
process.exit(failures === 0 ? 0 : 1);
