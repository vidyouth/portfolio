// node labs/struck/build.mjs <out.html>: one page with everything inside it.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import page from './page.mjs';
const here = import.meta.dirname, npm = join(here, '../../node_modules'), out = process.argv[2] ?? join(here, 'dist/index.html');
const FONTS = {
  H400: join(here, 'data/heros-regular.woff2'), H700: join(here, 'data/heros-bold.woff2'),
  UNBOUNDED: `${npm}/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2`,
  SYNE: `${npm}/@fontsource-variable/syne/files/syne-latin-wght-normal.woff2`,
  ITALIANA: `${npm}/@fontsource/italiana/files/italiana-latin-400-normal.woff2`,
  LEAGUE: `${npm}/@fontsource/league-gothic/files/league-gothic-latin-400-normal.woff2`,
  KRONA: `${npm}/@fontsource/krona-one/files/krona-one-latin-400-normal.woff2`,
  OUTFIT: `${npm}/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2`,
  CORMORANT: `${npm}/@fontsource/cormorant-garamond/files/cormorant-garamond-latin-400-italic.woff2`,
  ANTONIO: `${npm}/@fontsource-variable/antonio/files/antonio-latin-wght-normal.woff2`,
  SYNCOPATE: `${npm}/@fontsource/syncopate/files/syncopate-latin-400-normal.woff2`,
  MARCELLUS: `${npm}/@fontsource/marcellus/files/marcellus-latin-400-normal.woff2`,
  ANTONFACE: `${npm}/@fontsource/anton/files/anton-latin-400-normal.woff2`,
  BODONI: `${npm}/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-wght-italic.woff2`,
};
const r = await build({ entryPoints: [join(here, 'main.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, loader: { '.bin': 'binary', '.webp': 'dataurl' } });
const css = Object.entries(FONTS).reduce((s, [k, f]) => s.replace(`url(${k})`, `url(data:font/woff2;base64,${readFileSync(f).toString('base64')})`), readFileSync(join(here, 'style.css'), 'utf8'));
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, page({ js: r.outputFiles[0].text, css }));
