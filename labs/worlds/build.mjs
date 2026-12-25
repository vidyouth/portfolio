// node labs/worlds/build.mjs <out.html> [six|three]: one page with everything inside it.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import page from './page.mjs';
const here = import.meta.dirname, npm = join(here, '../../node_modules'), out = process.argv[2] ?? join(here, 'dist/index.html');
const FONTS = {
  H400: join(here, '../struck/data/heros-regular.woff2'), H700: join(here, '../struck/data/heros-bold.woff2'),
  ABRIL: `${npm}/@fontsource/abril-fatface/files/abril-fatface-latin-400-normal.woff2`,
  ANTON: `${npm}/@fontsource/anton/files/anton-latin-400-normal.woff2`,
  ANYBODY: `${npm}/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2`,
};
const b64 = (f, type) => `data:${type};base64,${readFileSync(f).toString('base64')}`, pic = (n) => b64(join(here, `data/${n}.webp`), 'image/webp');
const r = await build({ entryPoints: [join(here, 'main.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, loader: { '.bin': 'binary', '.webp': 'dataurl' } });
const css = Object.entries(FONTS).reduce((s, [k, f]) => s.replace(`url(${k})`, `url(${b64(f, 'font/woff2')})`), readFileSync(join(here, 'style.css'), 'utf8'));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page({ js: r.outputFiles[0].text, css, calm: pic('calm'), calmPhone: pic('calm-phone'), set: process.argv[3] }));
