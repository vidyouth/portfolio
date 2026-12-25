// Lettering on a canvas that fills a box exactly.

/** The ink of one line at 100 pixels, measured on the drawing itself: Safari reports the height of a quotation mark down to the baseline. */
const seen = {};
function ink(font, text) {
  const key = `${font(100)}|${text}`;
  if (seen[key]) return seen[key];
  const c = document.createElement('canvas');
  c.width = c.height = 260;
  const pen = c.getContext('2d', { willReadFrequently: true });
  pen.font = font(100);
  pen.fillText(text, 80, 160);
  const { data } = pen.getImageData(0, 0, 260, 260);
  let [x0, y0, x1, y1] = [260, 260, 0, 0];
  for (let i = 3; i < data.length; i += 4)
    if (data[i] > 90) {
      const x = ((i - 3) / 4) % 260,
        y = Math.floor((i - 3) / 1040);
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x + 1);
      y1 = Math.max(y1, y + 1);
    }
  return (seen[key] = { actualBoundingBoxLeft: 80 - x0, actualBoundingBoxRight: x1 - 80, actualBoundingBoxAscent: 160 - y0, actualBoundingBoxDescent: y1 - 160 });
}
/** Sets `pen` to the largest size at which `text` fits in w by h, and measures it. `font(px)` gives the font. */
export function fit(pen, font, text, w, h) {
  pen.font = font(100);
  const m = text.length === 1 ? ink(font, text) : pen.measureText(text),
    wide = m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
    high = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
    k = Math.min(w / wide, h / high);
  pen.font = font(100 * k);
  return { h: high * k, up: m.actualBoundingBoxAscent * k, left: m.actualBoundingBoxLeft * k };
}
/** Sets one line so that its ink starts exactly in the top left corner of the box. `stretch` also makes it fill the height. */
export function set(pen, font, text, x, y, w, h, { stretch = false } = {}) {
  const f = fit(pen, font, text, w, stretch ? 1e9 : h),
    tall = stretch ? h / f.h : 1;
  pen.save();
  pen.translate(x + f.left, y + f.up * tall);
  pen.scale(1, tall);
  pen.fillText(text, 0, 0);
  pen.restore();
}
