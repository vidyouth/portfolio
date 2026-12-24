import { expect, test, type Page } from '@playwright/test';

const SLUGS = ['referrai', 'rectifyclip', 'logpulse', 'vuln-triage', 'intentbridge', 'floorplan-rlvr', 'quill', 'hackforge'];

/** Collects page errors and blocked resources, so a Content-Security-Policy mistake fails the test. */
function problems(page: Page): string[] {
  const found: string[] = [];
  page.on('pageerror', (e) => found.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') found.push(m.text());
  });
  return found;
}
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
const ready = (page: Page) => page.waitForSelector('#live .node');

test('homepage lists every project, draws a poster for each and fits the screen', async ({ page }) => {
  const found = problems(page);
  await page.goto('/');
  await expect(page.locator('.index a')).toHaveCount(SLUGS.length);
  await expect(page.locator('.poster')).toHaveCount(SLUGS.length);
  for (const slug of SLUGS) {
    await page.locator(`#${slug} .card .go`).scrollIntoViewIfNeeded();
    const canvas = page.locator(`#${slug} canvas`);
    // An untouched canvas is 300 pixels wide; a mounted scene sizes it to the screen.
    await expect.poll(() => canvas.evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300);
  }
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(found).toEqual([]);
});

test('homepage text is in the HTML before any script runs', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('I build AI that checks its own work');
  expect(html).not.toContain('@gmail.com');
});

test('a skill lights up the projects that use it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'FAISS' }).click();
  await expect(page.locator('#proof')).toHaveText('FAISS: used in 1 project.');
  await expect(page.locator('.used a:not(.off)')).toHaveCount(1);
});

test('posters respond to their controls', async ({ page }) => {
  await page.goto('/');
  // Scenes start near the screen, and each poster is covered by the next, so go to one at a time.
  const open = async (slug: string) => {
    await page.locator(`#${slug}`).evaluate((e) => e.scrollIntoView({ behavior: 'instant' }));
    await expect(page.locator(`#${slug} [data-say]`)).not.toBeEmpty();
  };
  await open('logpulse');
  await page.getByRole('button', { name: '991 incidents' }).click();
  await expect(page.locator('#logpulse [data-say]')).toContainText('991 incidents left');
  await open('rectifyclip');
  await page.getByRole('button', { name: '35°' }).click();
  await expect(page.locator('#rectifyclip [data-say]')).toContainText('0.489');
  await open('vuln-triage');
  await page.getByRole('button', { name: 'Patch it' }).click();
  await expect(page.locator('#vuln-triage [data-say]')).toContainText('Safe.');
  await open('intentbridge');
  for (const answer of ['An email', 'Ask for time off', 'Direct', 'Three sentences']) await page.getByRole('button', { name: answer }).click();
  await expect(page.locator('#intentbridge [data-out]')).toHaveText('Write an email to my manager to ask for a week off in March. Keep the tone direct and stay under three sentences.');
});

for (const slug of SLUGS) {
  test(`${slug} has its own page with a working architecture`, async ({ page, request }) => {
    const found = problems(page);
    const { architecture } = await (await request.get(`/data/projects/${slug}.json`)).json();
    await page.goto(`/projects/${slug}/`);
    await ready(page);
    await expect(page.locator('h1:visible')).toHaveCount(1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`/projects/${slug}/$`));

    const nodes = page.locator('#live .node');
    await expect(nodes).toHaveCount(architecture.nodes.length);
    const lastId = await nodes.last().getAttribute('data-id');
    await nodes.last().click();
    await expect(page.locator('#live .node[aria-pressed="true"]')).toHaveCount(1);
    await expect(page.locator('#live .panel h3')).toHaveText(architecture.nodes.find((n: { id: string }) => n.id === lastId).label);

    await expect(page.locator('#results h2')).toBeVisible();
    for (const view of await page.locator('.pick button').all()) {
      await view.click();
      await expect(view).toHaveAttribute('aria-pressed', 'true');
    }
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    expect(found).toEqual([]);
  });
}

test.describe('contact form', () => {
  // Stand-in for Cloudflare's script, so these tests don't depend on their network.
  test.beforeEach(async ({ page }) => {
    await page.route('https://challenges.cloudflare.com/**', (r) =>
      r.fulfill({
        contentType: 'text/javascript',
        body: 'window.turnstile={render(el,o){setTimeout(()=>o.callback("token-1"));return "w"},reset(){}}',
      }),
    );
    await page.goto('/');
    await page.getByLabel('Name').fill('Test Person');
    await page.getByLabel('Email').fill('test@example.com');
    await page.getByLabel('Message').fill('Hello from the end-to-end tests.');
  });

  test('sends the message with the spam-check token', async ({ page }) => {
    let sent: Record<string, string> = {};
    await page.route('/api/contact', (r) => {
      sent = r.request().postDataJSON();
      return r.fulfill({ status: 201, json: { ok: true, id: 'x' } });
    });
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.locator('#sent')).toContainText('your message was sent');
    expect(sent).toEqual({
      name: 'Test Person',
      email: 'test@example.com',
      message: 'Hello from the end-to-end tests.',
      website: '',
      turnstileToken: 'token-1',
    });
    await expect(page.getByLabel('Message')).toHaveValue('');
  });

  test('shows what the server rejected and keeps the message', async ({ page }) => {
    await page.route('/api/contact', (r) =>
      r.fulfill({ status: 422, json: { error: 'Please check the form.', fields: { email: 'Please enter a valid email address.' } } }),
    );
    await page.getByRole('button', { name: 'Send message' }).click();
    await expect(page.locator('#e-email')).toHaveText('Please enter a valid email address.');
    await expect(page.getByLabel('Message')).toHaveValue('Hello from the end-to-end tests.');
  });
});

test('works with reduced motion', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  const found = problems(page);
  await page.goto('/projects/logpulse/');
  await ready(page);
  await page.locator('.next').click();
  await expect(page).toHaveURL('/projects/vuln-triage/');
  await ready(page);
  expect(found).toEqual([]);
  await context.close();
});

test('without a graphics card the posters still draw', async ({ page }) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) {
      return kind.startsWith('webgl') ? null : original.call(this, kind, ...(rest as []));
    } as typeof original;
  });
  const found = problems(page);
  await page.goto('/projects/quill/');
  await ready(page);
  await expect.poll(() => page.locator('.poster > canvas').evaluate((c: HTMLCanvasElement) => c.width)).toBeGreaterThan(300);
  expect(found).toEqual([]);
});
