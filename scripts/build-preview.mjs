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
const local = (s) => s.replace(/(["'`(, ])\/(models|art)\//g, '$1$2/').replace(/(["'`])\/(data)\//g, '$1https://vidyuthb.com/$2/');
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
js = local(js.replace(call, `Promise.resolve(new Response(Uint8Array.from(atob("${bin}"),c=>c.charCodeAt(0))))`));
html = local(html)
  .replace(/<link rel="(?:canonical|icon|stylesheet|modulepreload)"[^>]*>/g, '')
  .replace(/<meta (?:property|name)="(?:og|twitter):[^>]*>/g, '')
  .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, '')
  .replace(/<title>[^<]*<\/title>/, `<title>${title}</title><meta name="claude:search" content="A preview of a portfolio website for an AI engineer. The cover has a building of project models that you can turn by dragging, and a small building of seven floors, one for each look the site can wear. Eight projects follow, each with a picture you can play with.">`)
  .replace(src ? src[0] : inline[0], '')
  .replace('</head>', '<link rel="stylesheet" href="site.css"></head>')
  .replace('</body>', '<script type="module" src="site.js"></script></body>');
// On the edge at the bottom, only here: a switch between the ideas for the button.
html = html.replace('</head>', () => `<script>{
  addEventListener('DOMContentLoaded', () => {
    const ideas = document.createElement('div');
    ideas.style.cssText = 'position:fixed;z-index:9;right:0;bottom:0;display:flex;align-items:center;gap:2px;padding:3px 3px 3px 10px;background:#111;color:#fff;font:700 13px/1.1 sans-serif;letter-spacing:0';
    ideas.innerHTML = '<span style="margin-right:6px">Idea</span>' + [1, 2, 3, 4].map((n) => '<button type="button" style="width:36px;height:32px;font:inherit;cursor:pointer">' + n + '</button>').join('');
    const buttons = [...ideas.querySelectorAll('button')];
    const pick = (n) => {
      buttons.forEach((b, i) => (b.style.cssText += i + 1 === n ? ';background:#fff;color:#111' : ';background:#333;color:#fff'));
      dispatchEvent(new CustomEvent('idea', { detail: n }));
    };
    buttons.forEach((b, i) => (b.onclick = () => pick(i + 1)));
    document.body.append(ideas);
    addEventListener('load', () => pick(1));
  });
}</script></head>`);
if (/<style/.test(html)) console.warn('The page has inline styles');
writeFileSync(`${to}/index.html`, html);
writeFileSync(`${to}/site.js`, js);
writeFileSync(`${to}/site.css`, css.replace(/url\((["']?)\/_astro\//g, 'url($1'));
for (const f of [...only('.woff2'), ...only('.webp')]) if (css.includes(f)) cpSync(`${from}/_astro/${f}`, `${to}/${f}`);
for (const d of ['models', 'art']) cpSync(`${from}/${d}`, `${to}/${d}`, { recursive: true, filter: (f) => !f.endsWith('.bin') });
