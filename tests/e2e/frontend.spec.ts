import { expect, test, type Page } from '@playwright/test';
import { OUTFITS } from '../../src/outfits/list';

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

test('homepage lists every project and fits the screen', async ({ page }) => {
  const found = problems(page);
  await page.goto('/');
  await expect(page.locator('#grid a')).toHaveCount(SLUGS.length);
  await expect(page.locator('#tour .step')).toHaveCount(SLUGS.length);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(found).toEqual([]);
});

test('every project has a poster', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#grid .poster')).toHaveCount(SLUGS.length);
});

test('homepage text is in the HTML before any script runs', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('I build intelligent things.');
  expect(html).not.toContain('@gmail.com');
});

test('project pages keep their size while you scroll, and each one stands still for a moment', async ({ page }) => {
  await page.goto('/');
  const sizes = () => page.locator('.step').evaluateAll((all) => all.map((el) => el.clientHeight));
  const before = await sizes();
  expect(new Set(before).size).toBe(1);
  for (const part of [0, 3, 7]) {
    // a little after its page reaches the top, and a moment later
    for (const more of [0.05, 0.35]) {
      await page.locator('.step').nth(part).evaluate((el, d) => scrollTo(0, scrollY + el.getBoundingClientRect().top + innerHeight * d), more);
      await expect.poll(() => page.locator('.step .inside').nth(part).evaluate((el) => Math.abs(Math.round(el.getBoundingClientRect().top)))).toBeLessThan(2);
      await expect(page.locator('.step a.btn').nth(part)).toBeInViewport({ ratio: 1 });
    }
    // the title stands straight for the whole stretch
    for (const more of [0.02, 0.45, 0.88]) {
      await page.locator('.step').nth(part).evaluate((el, d) => scrollTo(0, scrollY + el.getBoundingClientRect().top + innerHeight * d), more);
      await expect.poll(() => page.locator('.step').nth(part).evaluate((el) => el.style.getPropertyValue('--t'))).toBe('1.0000');
    }
    expect(await sizes()).toEqual(before);
  }
});

/** Picks a look in the building that opens from the running head. */
async function pick(page: Page, name: string) {
  await page.locator('#wearing').click();
  await page.locator('#looks').getByRole('button', { name, exact: true }).click();
}

test('the colours you choose stay after a reload', async ({ page }) => {
  await page.goto('/');
  await pick(page, 'Red');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'red');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'red');
  await pick(page, 'Paper');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme');
});

test('the end of a project leads into the next one', async ({ page }) => {
  await page.goto('/projects/hackforge/');
  await page.getByRole('link', { name: 'Next project: ReferrAI' }).click();
  await expect(page).toHaveURL('/projects/referrai/');
  await expect(page.locator('#page h1')).toBeInViewport();
});

test('the keyboard brings up the project it reaches', async ({ page }) => {
  await page.goto('/');
  await page.locator('.step a.btn').nth(4).focus();
  await expect(page.locator('.step a.btn').nth(4)).toBeInViewport();
});

test('you can skip the projects', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have no room for it in the running head');
  await page.goto('/');
  await page.locator('.step').nth(2).scrollIntoViewIfNeeded();
  await page.locator('.step').nth(2).evaluate((el) => el.scrollIntoView());
  await expect(page.locator('#count span')).toHaveText('3 of 8');
  await page.getByRole('button', { name: 'Skip to all projects' }).click();
  await expect(page.locator('#grid a').first()).toBeFocused();
  await expect(page.locator('#count')).toBeHidden();
});

test('the building on the cover opens a project', async ({ page, isMobile }) => {
  test.skip(isMobile, 'phones have a button instead');
  await page.goto('/');
  await expect(page.locator('#plan a')).toHaveCount(SLUGS.length);
  await page.locator('#plan a', { hasText: 'Quill' }).focus();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL('/projects/quill/');
});

test('a skill lights up the projects that use it', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'FAISS' }).click();
  await expect(page.locator('#proof')).toHaveText('FAISS: used in 1 project.');
  await expect(page.locator('#row li:not(.off)')).toHaveCount(1);
});

test('opening a project and coming back keeps your place', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 15_000 }); // clicks have to reach the page
  const link = page.locator('#grid a').nth(6);
  await link.scrollIntoViewIfNeeded();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1000);
  const before = await page.evaluate(() => scrollY);
  await link.click();
  await expect(page).toHaveURL('/projects/quill/');
  await expect(page).toHaveTitle(/^Quill/);
  await expect(page.locator('#page h1')).toBeVisible();
  await page.goBack();
  await expect(page.locator('#home')).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeCloseTo(before, -2);
  await page.goForward();
  await expect(page.locator('#page h1')).toBeVisible();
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
    await nodes.last().locator('> button').click();
    await expect(page.locator('#live .node.open')).toHaveCount(1);
    await expect(nodes.last().locator('.more p').first()).toBeVisible();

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
  await page.locator('#next p a').last().click();
  await expect(page.locator('#open h1')).toBeVisible();
  // nothing waits for a scroll animation
  await expect(page.locator('html')).not.toHaveClass(/motion/);
  expect(found).toEqual([]);
  await context.close();
});

// Test machines have no graphics card, so the tests above see the flat version.
// This one asks for the 3D anyway, on a small screen to keep it quick.
test('3D scene draws on the homepage and a project page', async ({ page }) => {
  await page.setViewportSize({ width: 400, height: 300 });
  await page.addInitScript(() => {
    // Report the software renderer under a neutral name.
    const original = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 ? 'Test GPU' : original.call(this, name);
    };
  });
  const found = problems(page);
  await page.addInitScript(() => localStorage.setItem('theme', ''));
  await page.goto('/projects/logpulse/');
  await ready(page);
  await expect(page.locator('#stage')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/flat/);
  await page.locator('#next p a').last().click();
  await expect(page.locator('#open h1')).toBeVisible();
  // the names beside the skills find their floors
  await page.locator('#used').scrollIntoViewIfNeeded();
  await expect(page.locator('#row li').first()).toHaveAttribute('style', /--a:/);
  expect(found).toEqual([]);
});

test('without a graphics card the page falls back to still pictures', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  const found = problems(page);
  await page.goto('/');
  await expect(page.locator('body')).toHaveClass(/flat/);
  await expect(page.locator('#stage')).toBeHidden();
  // one picture per project, and the stacked building
  await expect(page.locator('#tour .slot > img')).toHaveCount(SLUGS.length);
  await expect(page.locator('#tower > img')).toHaveCount(1);
  // the lettering is drawn as lines only when the browser can
  await expect(page.locator('.mast')).not.toHaveClass(/lined/);
  // a project page shows its object too
  await page.goto('/projects/logpulse/');
  await expect(page.locator('#hero .slot > img')).toBeVisible();
  expect(found).toEqual([]);
});

test('project buttons are readable in every colour', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const theme of ['light', 'dark', 'red', ...OUTFITS.map((o) => o.id)]) {
    await page.goto('/');
    await page.evaluate((t) => localStorage.setItem('theme', t), theme);
    await page.reload();
    const ratios = await page.locator('#tour a.btn').evaluateAll((all) => {
      const light = (c: string) => {
        const [r = 0, g = 0, b = 0] = (c.match(/[\d.]+/g) ?? []).map((v) => {
          const n = Number(v) / 255;
          return n < 0.04 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
      };
      return all.map((e) => {
        const s = getComputedStyle(e);
        const [a, b] = [light(s.color), light(s.backgroundColor)];
        return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
      });
    });
    expect(ratios.length).toBe(8);
    expect(Math.min(...ratios), theme).toBeGreaterThan(4.5);
  }
});

test('Projects in the running head lands on the first project, not above it', async ({ page }) => {
  await page.goto('/');
  await page.locator('#bar [data-go="tour"]').click();
  await expect.poll(() => page.locator('#tour').evaluate((e) => Math.abs(Math.round(e.getBoundingClientRect().top)))).toBeLessThan(2);
  await expect(page.locator('#tour a.btn').first()).toBeInViewport({ ratio: 1 });
});

test('the thread is drawn as you read, and complete with reduced motion', async ({ page }) => {
  const left = () => page.locator('.thread path').evaluate((e) => parseFloat(getComputedStyle(e).strokeDashoffset));
  await page.goto('/');
  await expect.poll(left).toBeGreaterThan(100);
  await page.locator('#end').scrollIntoViewIfNeeded();
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect.poll(left).toBeLessThan(1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect.poll(left).toBeLessThan(1);
});

test('contact shows the email address, GitHub and LinkedIn', async ({ page }) => {
  await page.goto('/');
  const mail = page.locator('.mail a');
  await expect(mail).toHaveAttribute('href', /^mailto:[^@]+@gmail\.com$/);
  await expect(mail).toHaveText(/^\S+@gmail\.com$/);
  await expect(page.locator('.reach .btn')).toHaveText(['GitHub', 'LinkedIn']);
  await expect(page.locator('.reach .btn').last()).toHaveAttribute('href', 'https://www.linkedin.com/in/vidyuth-baraneetharan/');
});

test('only the fields of the form can show a typing cursor', async ({ page }) => {
  await page.goto('/');
  const caret = (at: string) => page.locator(at).first().evaluate((e) => getComputedStyle(e).caretColor);
  for (const at of ['h1', '.name', '#end h2']) expect(await caret(at), at).toBe('rgba(0, 0, 0, 0)');
  expect(await caret('#end textarea')).not.toBe('rgba(0, 0, 0, 0)');
});

test('the loading page shows once a visit and makes way for the site', async ({ page }) => {
  await page.goto('/', { waitUntil: 'commit' });
  await expect(page.locator('#loading b')).toBeVisible();
  await expect(page.locator('#loading')).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator('#open h1')).toBeVisible();
  await page.reload();
  await expect(page.locator('#loading')).toHaveCount(0);
  await expect(page.locator('html')).not.toHaveClass(/loading/);
});

test('the building on the cover turns when you drag it', async ({ browser }) => {
  test.setTimeout(90_000); // drawn by the processor here
  // reduced motion keeps the rest of the picture still
  const context = await browser.newContext({ viewport: { width: 1100, height: 600 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 ? 'Test GPU' : original.call(this, name);
    };
  });
  await page.addInitScript(() => localStorage.setItem('theme', ''));
  await page.goto('/');
  // the names point at the floors as soon as the building is drawn
  await expect(page.locator('#plan li').first()).toHaveAttribute('style', /--a:/);
  const box = await page.locator('#tower').boundingBox();
  if (!box) throw new Error('No building');
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.waitForTimeout(1500);
  const before = await page.locator('#tower').screenshot();
  await page.mouse.down();
  await page.mouse.move(x + 120, y, { steps: 4 });
  await expect(page.locator('#tower')).toHaveClass(/drag/);
  await page.mouse.move(x, y + 5, { steps: 2 });
  await page.mouse.move(x + 90, y, { steps: 2 });
  await page.mouse.up();
  await expect(page.locator('#tower')).not.toHaveClass(/drag/);
  await page.mouse.move(x, y);
  await page.waitForTimeout(500);
  expect(before.equals(await page.locator('#tower').screenshot())).toBe(false);
  await context.close();
});

test('the building beside the skills is part of the page, so it scrolls with it', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 700, height: 900 } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const original = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 ? 'Test GPU' : original.call(this, name);
    };
  });
  await page.addInitScript(() => localStorage.setItem('theme', ''));
  await page.goto('/');
  await expect(page.locator('#stage.docked')).toHaveCount(1);
  await page.locator('#used').scrollIntoViewIfNeeded();
  await expect(page.locator('#stage.shown')).toHaveCount(1);
  const gap = () => page.evaluate(() => Math.round(document.querySelector('#stage')!.getBoundingClientRect().top - document.querySelector('#used')!.getBoundingClientRect().top));
  const before = await gap();
  await page.evaluate(() => scrollBy(0, 160));
  expect(await gap()).toBe(before);
  // and on a project page the canvas is back in its own place
  await page.evaluate(() => document.querySelector<HTMLElement>('#row a')!.click());
  await expect(page.locator('body.project > #stage')).toHaveCount(1);
});

test('House is what you see first: every room is a link, and does something', async ({ page }) => {
  test.setTimeout(90_000); // drawn by the processor here
  await wearing(page, 'house');
  const found = problems(page);
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-world', 'house');
  await expect(page.locator('canvas.house')).toBeVisible();
  await expect(page.locator('#plan a')).toHaveCount(SLUGS.length);
  const button = page.locator('.step[data-slug="rectifyclip"] [data-try]');
  await button.scrollIntoViewIfNeeded();
  await button.click();
  await expect(page.locator('.step[data-slug="rectifyclip"] .told')).toContainText('73.5%');
  // other looks have no such button
  await page.evaluate(() => document.documentElement.setAttribute('data-world', ''));
  await expect(button).toBeHidden();
  expect(found).toEqual([]);
});

test('House has a light switch, and a skill lights the rooms that use it', async ({ page }) => {
  test.setTimeout(90_000);
  await wearing(page, 'house');
  const found = problems(page);
  await page.setViewportSize({ width: 900, height: 600 });
  await page.goto('/');
  const html = page.locator('html'),
    lamps = page.locator('#lamps');
  await lamps.click();
  await expect(lamps).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(32, 32, 30)');
  // the evening stays when you come back, and every page has it
  await page.goto('/projects/quill/');
  await expect(html).toHaveAttribute('data-lamps', 'on');
  await lamps.click();
  await expect(html).not.toHaveAttribute('data-lamps', /./);
  await page.goto('/');
  const skill = page.locator('#groups button', { hasText: 'SHAP' });
  await skill.scrollIntoViewIfNeeded();
  await skill.click();
  await expect(page.locator('#proof')).toContainText('used in');
  await expect(page.locator('canvas.house')).toBeVisible();
  // the first button on the cover is not under the links of the rooms
  await page.evaluate(() => scrollTo(0, 0));
  await page.locator('.cover [data-go="tour"]').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(300);
  expect(found).toEqual([]);
});

test('every choice behind a project is told with its reason', async ({ page }) => {
  await wearing(page, 'original');
  await page.goto('/projects/quill/');
  await expect(page.locator('.why li')).toHaveCount(3);
  await expect(page.locator('.why')).toContainText('Cuts irrelevant context reaching the LLM');
});

test('in the house the choices are told one at a time', async ({ page }) => {
  test.setTimeout(60_000);
  await wearing(page, 'house');
  await page.goto('/projects/quill/');
  await expect(page.locator('html')).toHaveAttribute('data-world', 'house');
  for (const n of [0, 1, 2]) {
    await page.locator('.why li').nth(n).evaluate((li) => scrollBy({ top: li.getBoundingClientRect().top - innerHeight * 0.35, behavior: 'instant' }));
    await expect(page.locator('.why li').nth(n)).toHaveClass(/on/);
    await expect(page.locator('.why li.on')).toHaveCount(1);
  }
  // and then you walk to where the figure of the project can be read on the walls
  await page.locator('.number').evaluate((el) => scrollBy({ top: el.getBoundingClientRect().top + 60, behavior: 'instant' }));
  await expect(page.locator('.number p')).toHaveCSS('opacity', '1');
});

test('choosing what you hire for lights those rooms, and the walk goes through them only', async ({ page }) => {
  test.setTimeout(60_000);
  await wearing(page, 'house');
  const found = problems(page);
  await page.setViewportSize({ width: 1400, height: 700 });
  await page.goto('/?lens=fullstack');
  await expect(page.locator('html')).toHaveAttribute('data-world', 'house');
  await expect(page.locator('.step:visible')).toHaveCount(4);
  await expect(page.locator('.cover .fits')).toContainText('Full-stack products');
  await page.locator('#all [data-lens="ml-research"]').click();
  await expect(page.locator('.step:visible')).toHaveCount(5);
  await page.locator('.cover [data-go="tour"]').click();
  await expect(page.locator('#map [aria-current]')).toHaveAttribute('data-slug', 'rectifyclip');
  await expect(page.locator('#count')).toContainText('1 of 5');
  await page.locator('#all [data-lens="ml-research"]').click(); // once more, and everything is back
  await expect(page.locator('.step:visible')).toHaveCount(8);
  expect(found).toEqual([]);
});

test('in the house an architecture is a town, and the words lie on its roofs', async ({ page }) => {
  test.setTimeout(60_000);
  await wearing(page, 'house');
  const found = problems(page);
  await page.goto('/projects/quill/');
  await ready(page);
  const node = page.locator('#live .node').first();
  await node.scrollIntoViewIfNeeded();
  await expect(node).toHaveClass(/lit/);
  await expect
    .poll(() =>
      page.evaluate(() => {
        const range = document.createRange();
        range.selectNodeContents(document.querySelector('#live .node button b')!);
        const words = range.getBoundingClientRect(),
          roof = document.querySelector('#live .block .roof')!.getBoundingClientRect();
        return words.left >= roof.left && words.top >= roof.top && words.right <= roof.right && words.bottom <= roof.bottom;
      }),
    )
    .toBe(true);
  expect(found).toEqual([]);
});

test('the tour plays by itself, and stops when you do something', async ({ page }) => {
  test.setTimeout(60_000);
  await wearing(page, 'house');
  await page.setViewportSize({ width: 1400, height: 700 });
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-world', 'house');
  await page.locator('[data-play]').click();
  const here = page.locator('#map [aria-current]');
  await expect(here).toHaveAttribute('data-slug', 'referrai');
  await expect(here).toHaveAttribute('data-slug', 'rectifyclip', { timeout: 15_000 });
  await page.getByRole('button', { name: 'Stop the tour' }).click();
  await expect(page.locator('html')).not.toHaveClass(/showing/);
  await expect(page.getByRole('button', { name: 'Skip to all projects' })).toBeVisible();
});

test('the plan of the house says where you are, and takes you to every room', async ({ page }) => {
  test.setTimeout(90_000);
  await wearing(page, 'house');
  const found = problems(page);
  await page.setViewportSize({ width: 1100, height: 600 });
  await page.goto('/projects/quill/');
  const here = page.locator('#map [aria-current]');
  await expect(here).toHaveAttribute('data-slug', 'quill');
  await page.locator('#map [data-slug="logpulse"]').click();
  await expect(page).toHaveURL(/projects\/logpulse/);
  await expect(here).toHaveAttribute('data-slug', 'logpulse');
  // the first square is the front of the house
  await page.locator('#map a').first().click();
  await expect(page.locator('#open h1')).toBeInViewport();
  await expect(page.locator('#map')).toBeHidden();
  // on the homepage it walks there without leaving the page
  await page.locator('.cover [data-go="tour"]').click();
  await expect(here).toHaveAttribute('data-slug', 'referrai');
  await page.locator('#map [data-slug="hackforge"]').click();
  await expect(here).toHaveAttribute('data-slug', 'hackforge');
  await expect(page).toHaveURL(/\/$/);
  expect(found).toEqual([]);
});

test('Original has no lightning', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('theme', ''));
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-struck', /./);
  await expect(page.locator('#sky')).toHaveCount(0);
});

test('every look can be picked, and it stays on', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const html = page.locator('html');
  for (const { id, name } of OUTFITS) {
    await pick(page, name);
    await expect(html).toHaveAttribute('data-theme', id);
    await expect(page.locator('#wearing')).toContainText(name);
  }
  await page.reload();
  await expect(html).toHaveAttribute('data-theme', OUTFITS.at(-1)!.id);
  await pick(page, 'Original');
  await expect(html).not.toHaveAttribute('data-theme', /./);
});

test('the building of looks works from the keyboard', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/quill/');
  await ready(page);
  const wearing = page.locator('#wearing');
  await wearing.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('button', { name: 'Original', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(wearing).toBeFocused();
  await expect(wearing).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/quill/); // Escape closed the building, not the project
  await page.keyboard.press('Enter');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'tesla');
});

/** Pretends that there is a graphics card, so that the 3D runs, and starts in an outfit. */
async function wearing(page: Page, theme: string) {
  await page.addInitScript((id) => {
    const original = WebGL2RenderingContext.prototype.getParameter;
    WebGL2RenderingContext.prototype.getParameter = function (name: number) {
      return name === 0x9246 || name === 0x1f01 ? 'Test GPU' : original.call(this, name);
    };
    const context = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: WebGLContextAttributes) {
      if (options) delete options.failIfMajorPerformanceCaveat;
      return context.call(this, type, options);
    } as typeof context;
    if (!localStorage.getItem('theme')) localStorage.setItem('theme', id);
  }, theme);
}
test('Zoom: the next poster is in this one, and a click on it goes in', async ({ page, isMobile }) => {
  test.setTimeout(60_000);
  await wearing(page, 'zoom');
  const found = problems(page);
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-world', 'zoom');
  await expect(page.locator('canvas.world:visible')).toHaveCount(1);
  await page.locator('.cover [data-go="tour"]').click();
  const first = page.locator('.step').first();
  await expect(first.locator('.what')).toHaveCSS('opacity', '1');
  await expect(first.locator('.what')).toContainText('Open project');
  await first.locator('a.btn').click({ trial: true }); // nothing lies over the button
  // the ring in the first poster holds the second
  const { width, height } = page.viewportSize()!;
  if (!isMobile) {
    await page.mouse.click(width * 0.55, 52 + (height - 52) * 0.35);
    await expect(page.locator('.step').nth(1).locator('.what')).toHaveCSS('opacity', '1', { timeout: 15_000 });
    // and the rest of a poster opens its project, also where the title stands low
    await page.mouse.click(width * 0.2, height * 0.8);
    await expect(page).toHaveURL(/projects\/rectifyclip/);
    await expect(page.locator('#intro')).toBeInViewport();
  }
  expect(found).toEqual([]);
});

test('City and Posters take the place of the cover, and their projects are still links', async ({ page, isMobile }) => {
  test.skip(isMobile, 'drawn by the processor here, so once is enough');
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 900, height: 600 });
  await wearing(page, 'city');
  const found = problems(page);
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-world', 'city', { timeout: 20_000 });
  await expect(page.locator('canvas.world:visible')).toHaveCount(1);
  // the words of the first project show when you stand in front of its screen
  await page.evaluate(() => document.querySelector('#tour')!.scrollIntoView());
  await expect(page.locator('.step').first().locator('.what')).toHaveCSS('opacity', '1', { timeout: 20_000 });
  // away from the street nothing of it is drawn
  await page.evaluate(() => document.querySelector('#skills')!.scrollIntoView());
  await expect(page.locator('canvas.world:visible')).toHaveCount(0, { timeout: 20_000 });

  await pick(page, 'Posters');
  await expect(html).toHaveAttribute('data-world', 'posters', { timeout: 30_000 });
  await expect(page.locator('#change')).toHaveCount(0, { timeout: 60_000 });
  await page.locator('#hooks [data-hang="7"]').press('Enter');
  await page.locator('.step.on a.btn').click();
  await expect(page).toHaveURL(/projects\/quill/);
  await expect(page.locator('canvas.world:visible')).toHaveCount(0, { timeout: 20_000 });
  expect(found).toEqual([]);
});

test('Comic and Pinball: the project is in front of you, and the flippers move', async ({ page, isMobile }) => {
  test.skip(isMobile, 'drawn by the processor here, so once is enough');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 900, height: 600 });
  await wearing(page, 'comic');
  const found = problems(page);
  await page.goto('/');
  const html = page.locator('html'),
    step = page.locator('.step').nth(1);
  await expect(html).toHaveAttribute('data-world', 'comic', { timeout: 20_000 });
  await step.evaluate((e) => e.scrollIntoView());
  await expect(step.locator('.what')).toHaveCSS('opacity', '1', { timeout: 20_000 });
  // dragging the picture turns the model, a click opens the project
  const box = (await step.locator('h2 a').boundingBox())!;
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 90, y, { steps: 6 });
  await page.mouse.up();
  await expect(page).not.toHaveURL(/projects/);
  await page.mouse.click(x, y);
  await expect(page).toHaveURL(/projects\/rectifyclip/);

  await page.evaluate(() => localStorage.setItem('theme', 'pinball'));
  await page.goto('/');
  await expect(html).toHaveAttribute('data-world', 'pinball', { timeout: 20_000 });
  // a click on the table flips; the score counts from your first flip
  await expect
    .poll(
      async () => {
        await page.mouse.click(300, 250);
        return page.locator('.score').textContent();
      },
      { timeout: 30_000 },
    )
    .toMatch(/^Score /);
  await expect(html).toHaveAttribute('data-theme', 'pinball');
  expect(found).toEqual([]);
});

test('a look picked on a project page plays its transition and ends at the top of the homepage', async ({ page, isMobile }) => {
  test.skip(isMobile, 'drawn by the processor here, so once is enough');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 900, height: 600 });
  await wearing(page, '');
  const found = problems(page);
  await page.goto('/projects/quill/');
  await ready(page);
  await page.evaluate(() => scrollTo(0, innerHeight));
  await pick(page, 'Comic');
  await expect(page.locator('#change')).toHaveCount(1, { timeout: 30_000 });
  await page.keyboard.press('Escape'); // skips it
  await expect(page.locator('#change')).toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'comic');
  await expect(page).toHaveURL('/');
  expect(await page.evaluate(() => scrollY)).toBe(0);
  expect(found).toEqual([]);
});

test('the tag hangs on the cover until the look is changed for the first time, and never again', async ({ page }) => {
  await page.goto('/projects/quill/');
  await expect(page.locator('.pull button')).toBeHidden();
  await page.goto('/');
  const tag = page.locator('.pull button');
  await expect(tag).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await tag.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', /./, { timeout: 30_000 });
  await expect(tag).toHaveCount(0);
  // not in Original either, once you have been somewhere else
  await page.evaluate(() => localStorage.setItem('theme', ''));
  await page.goto('/');
  await expect(page.locator('#picker [data-look="original"][aria-pressed="true"]')).toBeAttached();
  await expect(tag).toHaveCount(0);
});

test('a project opened before the pictures are ready is not an empty page', async ({ page }) => {
  await wearing(page, '');
  await page.route('**/models/*.bin', async (route) => {
    await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.goto('/', { waitUntil: 'commit' });
  await page.waitForFunction(() => document.querySelector('#wearing[data-look]') && document.readyState !== 'loading');
  await page.evaluate(() => document.querySelector<HTMLAnchorElement>("#grid a[href='/projects/quill/']")!.click());
  await expect(page.locator('#hero h1')).toBeVisible();
});

test('the wall of posters: every project, and one poster for the rest', async ({ page, isMobile }) => {
  test.skip(isMobile, 'drawn by the processor here, so once is enough');
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 900, height: 600 });
  await wearing(page, 'posters');
  const found = problems(page);
  await page.goto('/');
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-wall', 'wall', { timeout: 20_000 });
  await page.locator('#hooks [data-hang="2"]').press('Enter');
  await expect(html).toHaveAttribute('data-wall', '2');
  await expect(page.locator('.step.on')).toHaveAttribute('data-slug', SLUGS[1]!);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(html).toHaveAttribute('data-wall', '3');
  await page.keyboard.press('Escape');
  await expect(html).toHaveAttribute('data-wall', 'wall');
  await page.locator('#bar [data-go="end"]').click();
  await expect(html).toHaveAttribute('data-wall', 'me');
  await expect(page.locator('#end form')).toBeInViewport();
  await page.getByRole('button', { name: 'Back to the wall' }).click();
  await expect(html).toHaveAttribute('data-wall', 'wall');
  expect(found).toEqual([]);
});
