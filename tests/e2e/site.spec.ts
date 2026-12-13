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

for (const lens of LENSES) {
  test(`resume PDF exists for ${lens}`, async ({ request }) => {
    const res = await request.get(`/resume/vidyuth-baraneetharan-${lens}.pdf`);
    expect(res.ok()).toBe(true);
    expect(res.headers()['content-type']).toContain('pdf');
  });
}

test('unknown pages return the 404 page', async ({ request }) => {
  expect((await request.get('/no-such-page')).status()).toBe(404);
});
