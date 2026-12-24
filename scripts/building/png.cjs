// Draws the poster SVGs as PNG for the light bake: node scripts/building/png.cjs
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const dir = __dirname + '/../../public/building/art/';
  fs.mkdirSync('/tmp/art', { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || '/opt/pw-browsers/chromium' });
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.svg'))) {
    const svg = fs.readFileSync(dir + f, 'utf8');
    const [, w, h] = svg.match(/width="(\d+)" height="(\d+)"/).map(Number);
    const p = await b.newPage({ viewport: { width: w / 2, height: h / 2 } });
    await p.setContent(`<body style="margin:0"><img style="display:block;width:${w / 2}px" src="data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}">`);
    await p.waitForTimeout(100);
    await p.screenshot({ path: `/tmp/art/${f.replace('.svg', '.png')}`, omitBackground: true });
    await p.close();
  }
  await b.close();
})();
