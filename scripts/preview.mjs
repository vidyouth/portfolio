// Makes a copy of the site that needs no server: one HTML file, relative paths, and pages
// that open in place. For showing a design before it goes live.
//
//     node scripts/preview.mjs        writes dist-preview/
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist-preview',
  BUILT = `${OUT}/.build`,
  LIVE = 'https://vidyuthb.com',
  ABOUT =
    "A software engineer's portfolio, shown as a house cut open like a doll's house. Each room holds one project, with its artwork painted across the walls and furniture so that it only lines up from one spot. Scroll to walk through, open a project to read how it works. Plum, pink, tomato and sky blue, in 3D.";
rmSync(OUT, { recursive: true, force: true });
execSync(`npx astro build --outDir ${BUILT}`, { stdio: 'inherit', env: { ...process.env, PUBLIC_PREVIEW: '1' } });

// Scripts and styles get the same plain names every time: Site.astro_….Cx3.js becomes assets/Site.js.
const all = readdirSync(`${BUILT}/_astro`);
const plain = Object.fromEntries(all.map((f) => [f, f.replace(/^([\w-]+)\..*\.(\w+)$/, '$1.$2')]));
const rename = (s) => all.reduce((t, f) => t.replaceAll(f, plain[f]), s);
const pdfs = (s) => s.replace(/\/resume\/([\w-]+\.pdf)/g, `${LIVE}/resume/$1`);
const fromPage = (s) => pdfs(rename(s)).replaceAll('/_astro/', 'assets/').replace(/(["'`(])\/building\//g, '$1building/');
const fromCss = (s) => rename(s).replace(/url\((["']?)\/_astro\//g, 'url($1./').replace(/url\((["']?)\/building\//g, 'url($1../building/');

const page = readFileSync(`${BUILT}/index.html`, 'utf8');
mkdirSync(`${OUT}/assets`, { recursive: true });
cpSync(`${BUILT}/building`, `${OUT}/building`, { recursive: true });
const done = new Set();
(function take(text) {
  for (const f of all) {
    if (done.has(f) || !text.includes(f)) continue;
    done.add(f);
    const from = `${BUILT}/_astro/${f}`,
      to = `${OUT}/assets/${plain[f]}`;
    if (!/\.(js|css)$/.test(f)) cpSync(from, to);
    else {
      const body = readFileSync(from, 'utf8');
      writeFileSync(to, f.endsWith('.css') ? fromCss(body) : fromPage(body));
      take(body);
    }
  }
})(page);
writeFileSync(
  `${OUT}/index.html`,
  fromPage(page)
    .replace(/<link rel="(canonical|icon|apple-touch-icon|sitemap|manifest)"[^>]*>|<meta (property="og:|name="twitter:)[^>]*>|<script type="application\/ld\+json">.*?<\/script>/gs, '')
    .replace('</title>', `</title><meta name="claude:search" content="${ABOUT}">`),
);
rmSync(BUILT, { recursive: true });
