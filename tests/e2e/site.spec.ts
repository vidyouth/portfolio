import { expect, test } from '@playwright/test';
import { LENSES } from '../../src/lib/lens';

test('home page renders with SEO metadata', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  const ld = await page.locator('script[type="application/ld+json"]').textContent();
  expect(JSON.parse(ld ?? '{}')['@type']).toBe('Person');
});

test('security headers are set', async ({ request }) => {
  const res = await request.get('/');
  expect(res.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(res.headers()['x-content-type-options']).toBe('nosniff');
});

test('robots.txt and sitemap are served', async ({ request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain('Sitemap:');
  expect((await request.get('/sitemap-index.xml')).ok()).toBe(true);
});

test('the resume is gone', async ({ request }) => {
  for (const lens of LENSES) expect((await request.get(`/resume/vidyuth-baraneetharan-${lens}.pdf`)).status()).toBe(404);
  expect((await request.get('/data/resume.json')).status()).toBe(404);
  const html = await (await request.get('/')).text();
  expect(html).not.toMatch(/\/resume|r[eé]sum[eé]s|cgpa/i);
});

test('unknown pages return the 404 page', async ({ request }) => {
  expect((await request.get('/no-such-page')).status()).toBe(404);
});
