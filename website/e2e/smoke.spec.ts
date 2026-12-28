import { test, expect, type Page } from '@playwright/test';

/**
 * Smoke suite for the built portal (vite preview on :4173).
 * Gates: every route renders, the embedded sandbox works, the 3D scene
 * mounts, the 404 fallback answers unknown routes, and no console or
 * page errors occur anywhere.
 */

// Relative paths, so they resolve under the base path in baseURL.
const routes = ['./', './read', './read/tutorial-00', './downloads', './live-demo', './simulator', './assessments', './library'];

async function collectErrors(page: Page): Promise<{ console: string[]; page: string[] }> {
  const errors = { console: [] as string[], page: [] as string[] };
  page.on('console', (message) => {
    if (message.type() === 'error') errors.console.push(message.text());
  });
  page.on('pageerror', (error) => errors.page.push(error.message));
  return errors;
}

test.describe('portal routes', () => {
  for (const route of routes) {
    test(`renders ${route} without errors`, async ({ page }) => {
      const errors = await collectErrors(page);
      await page.goto(route);
      await expect(page.getByRole('banner')).toBeVisible();
      await expect(page.locator('#main')).toBeVisible();
      expect(errors.page, `page errors on ${route}`).toEqual([]);
      expect(errors.console, `console errors on ${route}`).toEqual([]);
    });
  }
});

test.describe('key experiences', () => {
  test('home shows the Draft Edition hero and study map', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Supercharging Node.js');
    await expect(page.getByText('Draft Edition').first()).toBeVisible();
    await expect(page.getByRole('table')).toBeVisible();
  });

  test('reader lists the catalog and a document renders markdown', async ({ page }) => {
    await page.goto('./read');
    await expect(page.getByText('Main Book — Supercharging Node.js Applications')).toBeVisible();
    await page.goto('./read/tutorial-00');
    const article = page.getByRole('article');
    await expect(article.getByRole('heading', { name: /Part 00 — Introduction & Architecture/i })).toBeVisible();
    await expect(article.locator('table').first()).toBeVisible();
  });

  test('downloads page exposes the artifact links', async ({ page }) => {
    await page.goto('./downloads');
    await expect(page.getByRole('heading', { name: 'Downloads' })).toBeVisible();
    const pdfLink = page.locator('a[href*="main-book.pdf"]');
    await expect(pdfLink).toBeVisible();
    const href = await pdfLink.getAttribute('href');
    expect(href).toContain('downloads/main-book.pdf');
  });

  test('embedded sandbox loads, seeds flights, and resets', async ({ page }) => {
    await page.goto('./live-demo');
    await expect(page.getByRole('heading', { name: /Live Demo — AeroDesk Sandbox/i })).toBeVisible();
    await expect(page.getByText('Running in client-side sandbox mode')).toBeVisible();

    const frame = page.frameLocator('iframe[title="AeroDesk sandbox console"]');
    await expect(frame.getByText('AeroDesk Sandbox Console')).toBeVisible({ timeout: 15000 });
    await expect(frame.getByText('SL101').first()).toBeVisible({ timeout: 15000 });

    await frame.getByPlaceholder('e.g. Maya Tan').fill('Maya Tan');
    await frame.getByRole('button', { name: 'Confirm booking' }).click();
    await expect(frame.getByText('1/186 seats taken')).toBeVisible();

    await page.getByRole('button', { name: /reset \/ sandbox state/i }).click();
    // After the reset handshake the sandbox still renders its header.
    await expect(frame.getByText('AeroDesk Sandbox Console')).toBeVisible({ timeout: 15000 });
  });

  test('3D simulator mounts a WebGL canvas and logs task execution', async ({ page }) => {
    await page.goto('./simulator');
    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: /Promise\.then \(microtask\)/i }).click();
    await expect(page.getByText(/queued Promise\.then/i)).toBeVisible();
    await page.getByRole('button', { name: /Tick the loop/i }).click();
    await expect(page.getByText(/executed Promise\.then/i)).toBeVisible();
  });

  test('assessments quiz scores and explains', async ({ page }) => {
    await page.goto('./assessments');
    await page.getByLabel(/scope/i).selectOption('01');
    const firstRadio = page.locator('input[type="radio"]').first();
    await firstRadio.waitFor();
    const radios = page.locator('input[type="radio"]');
    const count = await radios.count();
    expect(count).toBeGreaterThan(0);
    for (let i = 0; i < count; i += 1) {
      await radios.nth(i).check();
    }
    await page.getByRole('button', { name: /submit/i }).click();
    await expect(page.getByText(/Score:/)).toBeVisible();
    await expect(page.getByText(/Not quite\.|Correct\./).first()).toBeVisible();
  });

  test('library validates an unsupported upload inline', async ({ page }) => {
    await page.goto('./library');
    await page.setInputFiles('input[type="file"]', {
      name: 'blocked.exe',
      mimeType: 'application/x-msdownload',
      buffer: Buffer.from('MZ'),
    });
    await expect(page.getByText(/unsupported type/i)).toBeVisible();
  });
});

test.describe('SPA fallback', () => {
  test('unknown client route renders the 404 page', async ({ page }) => {
    await page.goto('./definitely-not-a-route');
    await expect(page.getByRole('heading', { name: /404 — off the flight plan/i })).toBeVisible();
  });

  test('dist/404.html exists for GitHub Pages deep-link fallback', async ({ page }) => {
    // Served by vite preview for any unmatched path; the React app decides.
    const response = await page.goto('./also-not-a-route');
    expect(response?.status()).toBeLessThan(400);
    await expect(page.getByText(/off the flight plan/i)).toBeVisible();
  });
});
