// Packs the built site into one HTML file, for sharing a private preview. Run `astro build` first.
//   node scripts/build-preview.mjs out/index.html
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

const out = process.argv[2];
if (!out) throw new Error('Usage: node scripts/build-preview.mjs <output.html>');
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
const main = (html) => html.match(/<main id="main"[^>]*>([\s\S]*)<\/main>/)[1].replace(/<script(?![^>]*application\/json)[\s\S]*?<\/script>/g, '');
const home = read('dist/index.html');
const slugs = readdirSync(new URL('../dist/projects/', import.meta.url));
const font = (pkg, file) => `data:font/woff2;base64,${readFileSync(new URL(`../node_modules/@fontsource-variable/${pkg}/files/${file}`, import.meta.url)).toString('base64')}`;
const css = `@font-face{font-family:'Anybody Variable';font-weight:100 900;font-stretch:50% 150%;src:url(${font('anybody', 'anybody-latin-standard-normal.woff2')})}
@font-face{font-family:'Familjen Grotesk Variable';font-weight:400 700;src:url(${font('familjen-grotesk', 'familjen-grotesk-latin-wght-normal.woff2')})}
${read('src/styles/storm.css')}`;

const router = `
import { mount } from './src/storm/main.ts';
const main = document.getElementById('main');
const pages = Object.fromEntries([...document.querySelectorAll('template')].map((t) => [t.id.slice(5), t]));
let at = '', back = 0;
const show = (slug, anchor) => (slug !== at && main.firstChild && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches ? void document.startViewTransition(() => go(slug, anchor)) : go(slug, anchor));
const go = (slug, anchor) => {
  if (slug !== at || !main.firstChild) {
    if (!at) back = scrollY;
    at = slug;
    main.replaceChildren(pages[slug].content.cloneNode(true));
    main.style.cssText = pages[slug].dataset.style;
    document.body.className = slug ? 'project' : 'home';
    mount(main);
    scrollTo({ top: slug || anchor ? 0 : back, behavior: 'instant' });
  }
  if (anchor) document.getElementById(anchor)?.scrollIntoView();
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a');
  if (!a) return;
  const href = a.getAttribute('href');
  const [path, anchor] = href.split('#');
  const project = path.match(/^\\/projects\\/([^/]+)/);
  if (project) { e.preventDefault(); show(project[1]); }
  else if (path === '/' || (!path && anchor)) { e.preventDefault(); const here = !path && document.getElementById(anchor); show(here ? at : '', anchor === 'main' ? '' : anchor); if (path === '/' && !anchor) scrollTo({ top: back, behavior: 'instant' }); }
  else if (path.startsWith('/')) { e.preventDefault(); open('https://vidyuthb.com' + path, '_blank', 'noopener'); }
});
document.addEventListener('submit', (e) => { e.preventDefault(); e.stopImmediatePropagation(); document.getElementById('sent').textContent = 'The form is switched off in this preview.'; }, true);
show('');
`;
const js = (await build({ stdin: { contents: router, resolveDir: new URL('..', import.meta.url).pathname, loader: 'js' }, bundle: true, minify: true, write: false, format: 'iife', loader: { '.json': 'json' } })).outputFiles[0].text;
const style = (html) => html.match(/<main id="main"(?: style="([^"]*)")?/)[1] ?? '';
const pages = ['', ...slugs].map((s) => { const html = s ? read(`dist/projects/${s}/index.html`) : home; return [s, main(html), style(html)]; });
// The nav points at sections of the homepage, from anywhere.
const bar = home.match(/<header class="bar">[\s\S]*?<\/header>/)[0].replaceAll('href="#', 'href="/#');
const foot = home.match(/<footer[\s\S]*?<\/footer>/)[0];
writeFileSync(out, `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Vidyuth means lightning</title><meta name="claude:search" content="Private preview of a maximalist lightning portfolio for vidyuth: eight projects drawn as eight kinds of electricity."><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body class="home">${bar}<main id="main"></main>${foot}${pages.map(([s, h, css]) => `<template id="page-${s}" data-style="${css}">${h}</template>`).join('')}<script>window.stormPreview=true</script><script>${js.replaceAll('</script', '<\\/script')}</script></body></html>`);
