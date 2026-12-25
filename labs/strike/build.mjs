// node labs/strike/build.mjs <effects.html> [pickers.html]: two pages, each with everything inside it.
import { build } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import page from './page.mjs';
import { OUTFITS } from './picker.js';
const here = import.meta.dirname, struck = join(here, '../struck'), npm = join(here, '../../node_modules'), out = process.argv[2] ?? join(here, 'dist/index.html');
const FONTS = {
  H400: join(struck, 'data/heros-regular.woff2'), H700: join(struck, 'data/heros-bold.woff2'),
  UNBOUNDED: `${npm}/@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2`,
  ANTON: `${npm}/@fontsource/anton/files/anton-latin-400-normal.woff2`,
  ANYBODY: `${npm}/@fontsource-variable/anybody/files/anybody-latin-standard-normal.woff2`,
  ABRIL: `${npm}/@fontsource/abril-fatface/files/abril-fatface-latin-400-normal.woff2`,
  MICHROMA: `${npm}/@fontsource/michroma/files/michroma-latin-400-normal.woff2`,
  CINZEL: `${npm}/@fontsource/cinzel/files/cinzel-latin-400-normal.woff2`,
  DMSERIF: `${npm}/@fontsource/dm-serif-display/files/dm-serif-display-latin-400-normal.woff2`,
  KUMBH: `${npm}/@fontsource-variable/kumbh-sans/files/kumbh-sans-latin-wght-normal.woff2`,
  SYNE: `${npm}/@fontsource-variable/syne/files/syne-latin-wght-normal.woff2`,
  ITALIANA: `${npm}/@fontsource/italiana/files/italiana-latin-400-normal.woff2`,
  KRONA: `${npm}/@fontsource/krona-one/files/krona-one-latin-400-normal.woff2`,
  MARCELLUS: `${npm}/@fontsource/marcellus/files/marcellus-latin-400-normal.woff2`,
  BODONI: `${npm}/@fontsource-variable/bodoni-moda/files/bodoni-moda-latin-wght-italic.woff2`,
};
const r = await build({ entryPoints: [join(here, 'main.js')], bundle: true, minify: true, format: 'esm', target: 'es2022', write: false, loader: { '.bin': 'binary', '.webp': 'dataurl' } });
const css = Object.entries(FONTS).reduce((s, [k, f]) => s.replace(`url(${k})`, `url(data:font/woff2;base64,${readFileSync(f).toString('base64')})`), readFileSync(join(struck, 'style.css'), 'utf8') + readFileSync(join(here, 'style.css'), 'utf8'));
mkdirSync(dirname(out), { recursive: true });
const js = r.outputFiles[0].text;
writeFileSync(out, page({ js, css }));
if (process.argv[3]) {
  const pics = OUTFITS.map(([id]) => `--pic-${id}:url(data:image/webp;base64,${readFileSync(join(here, `previews/${id}.webp`)).toString('base64')})`).join(';');
  writeFileSync(process.argv[3], page({ js, css: `${css}${readFileSync(join(here, 'picker.css'), 'utf8')}#picker{${pics}}`, pickers: true }));
}
