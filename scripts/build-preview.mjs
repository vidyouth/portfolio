// Turns a build into files for a private preview page, which has one address and no server.
//   PUBLIC_PREVIEW=1 npx astro build --outDir /tmp/site && node scripts/build-preview.mjs /tmp/site /tmp/preview "Title"
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const [from, to, title] = process.argv.slice(2);
if (!title) throw new Error('Usage: node scripts/build-preview.mjs <build> <out> <title>');
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
const built = readdirSync(`${from}/_astro`);
const only = (ext) => built.filter((f) => f.endsWith(ext));
// Pictures sit beside the page; data stays on the live site.
const local = (s) => s.replace(/(["'`(, ])\/(models|art|house)\//g, '$1$2/').replace(/(["'`])\/(data)\//g, '$1https://vidyuthb.com/$2/');
let html = readFileSync(`${from}/index.html`, 'utf8');
const css = only('.css').map((f) => readFileSync(`${from}/_astro/${f}`, 'utf8')).join('\n');
const src = html.match(/<script type="module" src="\/_astro\/([^"]+)"><\/script>/);
const inline = html.match(/<script type="module">([\s\S]*?)<\/script>/);
if (!src && !inline) throw new Error('No page script found');
let js = src ? readFileSync(`${from}/_astro/${src[1]}`, 'utf8') : inline[1];
if (/from\s*["']\.\//.test(js) || /import\s*["']\.\//.test(js)) throw new Error('The page script is split; the preview needs one file');
const bin = readFileSync(`${from}/models/models.bin`).toString('base64');
const call = /fetch\(([`"'])\/models\/models\.bin\1\)/;
if (!call.test(js)) throw new Error('models.bin is not fetched the way this script expects');
// the rooms of House, in both shapes
const rooms = /fetch\(\w+\s*\?\s*`\/house\/\$\{(\w+)\}\.pack`\s*:\s*`\/house\/\$\{\w+\}\.bin`\)/;
if (!rooms.test(js)) throw new Error('The rooms are not fetched the way this script expects');
const shapes = Object.fromEntries(['wide', 'tall'].map((k) => [k, readFileSync(`${from}/house/${k}.pack`).toString('base64')]));
js = js.replace(rooms, (_, kind) => `Promise.resolve(new Response(Uint8Array.from(atob((${JSON.stringify(shapes)})[${kind}]),c=>c.charCodeAt(0))))`);
js = local(js.replace(call, `Promise.resolve(new Response(Uint8Array.from(atob("${bin}"),c=>c.charCodeAt(0))))`));
html = local(html)
  .replace(/<link rel="(?:canonical|icon|stylesheet|modulepreload)"[^>]*>/g, '')
  .replace(/<meta (?:property|name)="(?:og|twitter):[^>]*>/g, '')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
  .replace(/<title>[^<]*<\/title>/, `<title>${title}</title><meta name="claude:search" content="A preview of a portfolio website for an AI engineer. The cover is a building cut open, with a room for every project and the name painted across the rooms. Scrolling walks through the rooms, and each one does something when you press it.">`)
  .replace(src ? src[0] : inline[0], '')
  .replace('</head>', '<link rel="stylesheet" href="site.css"></head>')
  .replace('</body>', '<script type="module" src="site.js"></script></body>');
if (/<style/.test(html)) console.warn('The page has inline styles');
writeFileSync(`${to}/index.html`, html);
writeFileSync(`${to}/site.js`, js);
writeFileSync(`${to}/site.css`, css.replace(/url\((["']?)\/_astro\//g, 'url($1'));
for (const f of [...only('.woff2'), ...only('.webp')]) if (css.includes(f)) cpSync(`${from}/_astro/${f}`, `${to}/${f}`);
for (const d of ['models', 'art', 'house']) cpSync(`${from}/${d}`, `${to}/${d}`, { recursive: true, filter: (f) => !/\.(bin|pack)$/.test(f) });
