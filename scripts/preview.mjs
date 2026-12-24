// Makes a copy of the site that needs no server: one HTML file, relative paths, and pages
// that open in place. For showing a design before it goes live.
//
//     node scripts/preview.mjs        writes dist-preview/
import { execSync } from 'node:child_process';
import { cpSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist-preview',
  BUILT = `${OUT}/.build`,
  LIVE = 'https://vidyuthb.com';
rmSync(OUT, { recursive: true, force: true });
execSync(`npx astro build --outDir ${BUILT}`, { stdio: 'inherit', env: { ...process.env, PUBLIC_PREVIEW: '1' } });

mkdirSync(`${OUT}/_astro`, { recursive: true });
cpSync(`${BUILT}/building`, `${OUT}/building`, { recursive: true });
const relative = (s) => s.replace(/(["'`(=])\/(building|_astro)\//g, '$1$2/').replace(/\/resume\/([\w-]+\.pdf)/g, `${LIVE}/resume/$1`);

const html = relative(readFileSync(`${BUILT}/index.html`, 'utf8'));
const used = new Set();
const take = (text) => {
  for (const [, name] of text.matchAll(/([\w.@-]+\.(?:js|css|woff2))/g)) {
    if (used.has(name) || !readdirSync(`${BUILT}/_astro`).includes(name)) continue;
    used.add(name);
    if (name.endsWith('.woff2')) cpSync(`${BUILT}/_astro/${name}`, `${OUT}/_astro/${name}`);
    else {
      const body = readFileSync(`${BUILT}/_astro/${name}`, 'utf8');
      // Inside _astro, other files there are neighbours and the building is one level up.
      const css = name.endsWith('.css');
      writeFileSync(`${OUT}/_astro/${name}`, css ? body.replace(/url\((["']?)\/_astro\//g, 'url($1./').replace(/url\((["']?)\/building\//g, 'url($1../building/') : relative(body));
      take(body);
    }
  }
};
take(html);
const about =
  'A software engineer\'s portfolio, shown as a building cut open. Each room holds one project, with its artwork painted across the walls and columns so that it only lines up from one spot. Scroll to walk through, open a project to read how it works. White, ultramarine and a little yellow-green, in 3D.';
writeFileSync(
  `${OUT}/index.html`,
  html
    .replace(/<link rel="(canonical|icon|apple-touch-icon|sitemap|manifest)"[^>]*>|<meta (property="og:|name="twitter:)[^>]*>|<script type="application\/ld\+json">.*?<\/script>/gs, '')
    .replace('</title>', `</title><meta name="claude:search" content="${about}">`),
);
rmSync(BUILT, { recursive: true });
console.log([...used].join('\n'));
