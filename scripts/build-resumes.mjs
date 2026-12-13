// Renders dist/resume/print/<lens>/index.html to dist/resume/vidyuth-baraneetharan-<lens>.pdf
// for every lens. Run after `astro build`. The print pages are self-contained
// (inline CSS), so they are loaded straight from disk.
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const dist = resolve(process.argv[2] ?? 'dist');
const printDir = join(dist, 'resume', 'print');
if (!existsSync(printDir)) {
  console.error(`No print pages at ${printDir}. Run "npm run build" first.`);
  process.exit(1);
}
const lenses = readdirSync(printDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
mkdirSync(join(dist, 'resume'), { recursive: true });

// PW_CHANNEL=chrome uses an installed Google Chrome instead of Playwright's Chromium.
const browser = await chromium.launch(process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {});
try {
  const page = await browser.newPage();
  for (const lens of lenses) {
    await page.goto(pathToFileURL(join(printDir, lens, 'index.html')).href, { waitUntil: 'load' });
    const out = join(dist, 'resume', `vidyuth-baraneetharan-${lens}.pdf`);
    await page.pdf({ path: out, format: 'A4', printBackground: true, preferCSSPageSize: true });
    console.log(`resume: ${out}`);
  }
} finally {
  await browser.close();
}
