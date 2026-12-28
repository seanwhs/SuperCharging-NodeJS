#!/usr/bin/env node
/** Generate THIRD_PARTY_NOTICES.md from the actually-installed packages. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const REPO = path.resolve(new URL('..', import.meta.url).pathname, '..');
const WORKSPACES = ['app', 'website', 'embedded-app'];

const rows = [];
const seen = new Set();

for (const workspace of WORKSPACES) {
  const pkg = JSON.parse(readFileSync(path.join(REPO, workspace, 'package.json'), 'utf8'));
  const scope = workspace === 'app' ? 'app (shelfstack-api)' : workspace;
  for (const name of Object.keys({ ...pkg.dependencies, ...pkg.devDependencies })) {
    if (seen.has(name)) continue;
    seen.add(name);
    const manifestPath = path.join(REPO, workspace, 'node_modules', name, 'package.json');
    let license = 'see upstream';
    let url = `https://www.npmjs.com/package/${name}`;
    if (existsSync(manifestPath)) {
      const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
      license = typeof manifest.license === 'string' ? manifest.license : JSON.stringify(manifest.license ?? 'unspecified');
      if (manifest.homepage) url = manifest.homepage;
      else if (manifest.repository?.url) url = manifest.repository.url.replace(/^git\+/, '').replace(/\.git$/, '');
    }
    rows.push(`| ${name} | ${scope} | ${license} | ${url} |`);
  }
}

const notableTransitive = [
  ['esbuild', 'website & app tooling (vite, tsx, vitest)', 'MIT', 'https://github.com/evanw/esbuild'],
  ['rollup', 'website bundling core (vite)', 'MIT', 'https://github.com/rollup/rollup'],
  ['postcss', 'website CSS pipeline (tailwindcss)', 'MIT', 'https://github.com/postcss/postcss'],
  ['@babel/runtime', 'website test/build runtime (@vitejs/plugin-react)', 'MIT', 'https://github.com/babel/babel'],
  ['node-addon-api', 'sqlite3 native bindings support', 'MIT', 'https://github.com/nodejs/node-addon-api'],
  ['prebuild-install', 'sqlite3 prebuilt binary download', 'MIT', 'https://github.com/prebuild/prebuild-install'],
];

const doc = `# Third-Party Notices

Every direct dependency of the three workspaces (\`app/\`, \`website/\`,
\`embedded-app/\`), with the license recorded from the actually installed
package manifest, plus notable transitive packages. Regenerate with:

\`\`\`bash
node scripts/audit/generate-notices.mjs
\`\`\`

This project's own licensing: MIT for code, CC BY-SA 4.0 for text and
figures — see LICENSE. All listed packages remain under their own licenses.

## Direct dependencies

| Package | Workspace | License (SPDX) | Upstream |
| --- | --- | --- | --- |
${rows.join('\n')}

## Notable transitive dependencies

| Package | Why it is here | License (SPDX) | Upstream |
| --- | --- | --- | --- |
${notableTransitive.map(([n, why, l, u]) => `| ${n} | ${why} | ${l} | ${u} |`).join('\n')}

## Runtime and toolchain

| Component | License | Source |
| --- | --- | --- |
| Node.js (runtime) | MIT (node) + bundled V8/libuv under their own permissive licenses | https://nodejs.org |
| TypeScript compiler | Apache-2.0 | https://github.com/microsoft/TypeScript |
| Pandoc (doc conversion) | GPL-2.0-or-later | https://pandoc.org |
| LibreOffice (docx → pdf) | MPL-2.0 | https://www.libreoffice.org |
| Chromium via Playwright (E2E testing) | Chromium permissive license | https://playwright.dev |

## Fonts and media

No third-party fonts, images, audio, or 3D model files are bundled. The
portal uses operating-system font stacks; all figures are course-original
ASCII art; the 3D simulator uses procedurally generated geometry. See
website/public/content/attributions.json for the media manifest.
`;

writeFileSync(path.join(REPO, 'THIRD_PARTY_NOTICES.md'), doc);
console.log(`wrote THIRD_PARTY_NOTICES.md with ${rows.length} direct dependencies`);
