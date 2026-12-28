# Third-Party Notices

Every direct dependency of the three workspaces (`app/`, `website/`,
`embedded-app/`), with the license recorded from the actually installed
package manifest, plus notable transitive packages. Regenerate with:

```bash
node scripts/audit/generate-notices.mjs
```

This project's own licensing: MIT for code, CC BY-SA 4.0 for text and
figures — see LICENSE. All listed packages remain under their own licenses.

## Direct dependencies

| Package | Workspace | License (SPDX) | Upstream |
| --- | --- | --- | --- |
| bcryptjs | app (shelfstack-api) | MIT | https://github.com/dcodeIO/bcrypt.js |
| cors | app (shelfstack-api) | MIT | https://www.npmjs.com/package/cors |
| dotenv | app (shelfstack-api) | BSD-2-Clause | https://github.com/motdotla/dotenv#readme |
| express | app (shelfstack-api) | MIT | https://expressjs.com/ |
| express-rate-limit | app (shelfstack-api) | MIT | https://github.com/express-rate-limit/express-rate-limit |
| helmet | app (shelfstack-api) | MIT | https://helmet.js.org/ |
| jsonwebtoken | app (shelfstack-api) | MIT | https://github.com/auth0/node-jsonwebtoken |
| pino | app (shelfstack-api) | MIT | https://getpino.io |
| sequelize | app (shelfstack-api) | MIT | https://sequelize.org/ |
| sqlite3 | app (shelfstack-api) | BSD-3-Clause | https://github.com/TryGhost/node-sqlite3 |
| zod | app (shelfstack-api) | MIT | https://zod.dev |
| @types/bcryptjs | app (shelfstack-api) | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/bcryptjs |
| @types/cors | app (shelfstack-api) | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/cors |
| @types/express | app (shelfstack-api) | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/express |
| @types/jsonwebtoken | app (shelfstack-api) | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/jsonwebtoken |
| @types/node | app (shelfstack-api) | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/node |
| @types/supertest | app (shelfstack-api) | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/supertest |
| eslint | app (shelfstack-api) | MIT | https://eslint.org |
| supertest | app (shelfstack-api) | MIT | https://github.com/ladjs/supertest |
| tsx | app (shelfstack-api) | MIT | https://tsx.hirok.io |
| typescript | app (shelfstack-api) | Apache-2.0 | https://www.typescriptlang.org/ |
| typescript-eslint | app (shelfstack-api) | MIT | https://typescript-eslint.io/packages/typescript-eslint/ |
| vitest | app (shelfstack-api) | MIT | https://github.com/vitest-dev/vitest#readme |
| @radix-ui/react-dialog | website | MIT | https://radix-ui.com/primitives |
| @radix-ui/react-slot | website | MIT | https://radix-ui.com/primitives |
| @radix-ui/react-switch | website | MIT | https://radix-ui.com/primitives |
| @radix-ui/react-tabs | website | MIT | https://radix-ui.com/primitives |
| @react-three/drei | website | MIT | https://github.com/pmndrs/drei |
| @react-three/fiber | website | MIT | https://github.com/pmndrs/react-three-fiber#readme |
| class-variance-authority | website | Apache-2.0 | https://github.com/joe-bell/cva#readme |
| clsx | website | MIT | https://www.npmjs.com/package/clsx |
| dompurify | website | (MPL-2.0 OR Apache-2.0) | https://github.com/cure53/DOMPurify |
| highlight.js | website | BSD-3-Clause | https://highlightjs.org/ |
| lucide-react | website | ISC | https://lucide.dev |
| marked | website | MIT | https://marked.js.org |
| react | website | MIT | https://react.dev/ |
| react-dom | website | MIT | https://react.dev/ |
| react-router-dom | website | MIT | https://github.com/remix-run/react-router |
| tailwind-merge | website | MIT | https://github.com/dcastil/tailwind-merge |
| three | website | MIT | https://threejs.org/ |
| @playwright/test | website | Apache-2.0 | https://playwright.dev |
| @testing-library/jest-dom | website | MIT | https://github.com/testing-library/jest-dom#readme |
| @testing-library/react | website | MIT | https://github.com/testing-library/react-testing-library#readme |
| @testing-library/user-event | website | MIT | https://github.com/testing-library/user-event#readme |
| @types/react | website | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react |
| @types/react-dom | website | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/react-dom |
| @types/three | website | MIT | https://github.com/DefinitelyTyped/DefinitelyTyped/tree/master/types/three |
| @vitejs/plugin-react | website | MIT | https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react#readme |
| autoprefixer | website | MIT | https://www.npmjs.com/package/autoprefixer |
| eslint-plugin-react-hooks | website | MIT | https://react.dev/ |
| fake-indexeddb | website | Apache-2.0 | https://github.com/dumbmatter/fakeIndexedDB |
| jsdom | website | MIT | https://github.com/jsdom/jsdom |
| postcss | website | MIT | https://postcss.org/ |
| tailwindcss | website | MIT | https://tailwindcss.com |
| tailwindcss-animate | website | MIT | https://www.npmjs.com/package/tailwindcss-animate |
| vite | website | MIT | https://vite.dev |

## Notable transitive dependencies

| Package | Why it is here | License (SPDX) | Upstream |
| --- | --- | --- | --- |
| esbuild | website & app tooling (vite, tsx, vitest) | MIT | https://github.com/evanw/esbuild |
| rollup | website bundling core (vite) | MIT | https://github.com/rollup/rollup |
| postcss | website CSS pipeline (tailwindcss) | MIT | https://github.com/postcss/postcss |
| @babel/runtime | website test/build runtime (@vitejs/plugin-react) | MIT | https://github.com/babel/babel |
| node-addon-api | sqlite3 native bindings support | MIT | https://github.com/nodejs/node-addon-api |
| prebuild-install | sqlite3 prebuilt binary download | MIT | https://github.com/prebuild/prebuild-install |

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
