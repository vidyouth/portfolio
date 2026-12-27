// The picture that goes with a link to the site: the house itself, and for a project its own room.
// Needs the site at BASE (npm run build && npm run preview). Run: BASE=http://localhost:4321 node scripts/artwork/share.cjs
const { chromium } = require('playwright');
const { readdirSync } = require('fs');
const { join } = require('path');
const BASE = process.env.BASE ?? 'http://localhost:4321';
const OUT = join(__dirname, '../../public/share');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 692 } });
  await page.addInitScript(() => {
    // draw on the processor as if it were a graphics card
    const gl = WebGL2RenderingContext.prototype,
      ask = gl.getParameter;
    gl.getParameter = function (k) {
      return k === 37446 || k === 7937 ? 'Share picture' : ask.call(this, k);
    };
    const c = HTMLCanvasElement.prototype,
      get = c.getContext;
    c.getContext = function (type, a) {
      if (a) delete a.failIfMajorPerformanceCaveat;
      return get.call(this, type, a);
    };
  });
  const slugs = readdirSync(join(__dirname, '../../dist/projects'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  for (const slug of ['', ...slugs]) {
    await page.goto(BASE + (slug ? `/projects/${slug}/` : '/'));
    await page.addStyleTag({ content: '#bar { opacity: 0 !important } #tag, .tagline, .pull, .cover .btn, .cover .ask, #page .btn, #intro, .cover ~ #plan, #plan { visibility: hidden !important } .signed { position: fixed; z-index: 99; inset: auto 20px 22px; display: flex; justify-content: space-between; font: 400 34px Heros; letter-spacing: -0.03em; color: #20201e }' });
    if (slug) await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<p class="signed"><b>Vidyuth Baraneetharan</b><span>vidyuthb.com</span></p>'));
    await page.mouse.move(600, 346); // from the middle, where the name on the walls can be read
    await page.waitForTimeout(16000);
    // without the strip that the running head stands on
    await page.screenshot({ path: join(OUT, `${slug || 'home'}.jpg`), type: 'jpeg', quality: 86, clip: { x: 0, y: 62, width: 1200, height: 630 } });
  }
  await browser.close();
})();
