import { expect, test } from '@playwright/test';

test('data index lists endpoints and lenses', async ({ request }) => {
  const res = await request.get('/data/index.json');
  expect(res.ok()).toBe(true);
  expect(res.headers()['access-control-allow-origin']).toBe('*');
  const body = await res.json();
  expect(body.lenses).toHaveLength(3);
  expect(body.endpoints.projects).toBe('/data/projects.json');
});

test('projects list and every project detail resolve', async ({ request }) => {
  const list = await (await request.get('/data/projects.json')).json();
  expect(list.count).toBe(8);
  expect(list.projects.map((p: { slug: string }) => p.slug)).toEqual([
    'referrai', 'rectifyclip', 'logpulse', 'vuln-triage', 'intentbridge', 'floorplan-rlvr', 'quill', 'hackforge',
  ]);
  expect(list.projects.map((p: { slug: string }) => p.slug)).not.toContain('cardioai');
  for (const p of list.projects) {
    const detail = await request.get(p.urls.detail);
    expect(detail.ok(), p.slug).toBe(true);
    const d = await detail.json();
    expect(Object.keys(d.architecture.layout.nodes)).toHaveLength(d.architecture.nodes.length);
    const svg = await request.get(p.urls.svg);
    expect(svg.headers()['content-type']).toContain('svg');
    expect((await request.get(p.urls.image)).ok(), p.urls.image).toBe(true);
  }
});

test('the data never holds the email address or a phone number', async ({ request }) => {
  const text = await (await request.get('/data/index.json')).text();
  expect(text).not.toContain('@gmail.com');
  expect(text).not.toMatch(/\+91/);
});

test('architecture SVG is clickable in a browser', async ({ page }) => {
  await page.goto('/data/projects/quill/architecture.svg');
  const nodes = page.locator('[data-node-id]');
  await expect(nodes).toHaveCount(10);
  await expect(page.locator('[data-node-id="hybrid"] title')).toContainText('BM25');
});
