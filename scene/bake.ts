// node bake.ts <picture.rgb> <mask.rgb> <width> <height> <out.bin> : the strokes of a picture (render.sh)
import { readFileSync, writeFileSync } from 'node:fs';
import { bakeStrokes } from './bake-strokes.ts';

const [picture, mask, w, h, out, cut] = process.argv.slice(2);
const brushes = cut
  ? [13, 7, 3.6, 2]
  : +h > +w * 1.5
    ? [46, 22, 11, 5.5, 3, 1.9]
    : [60, 28, 14, 7, 3.6, 2.1];
// A misty picture (cut = 'fine') misses less: its contrasts are small
const { file, n } = bakeStrokes(
  readFileSync(picture),
  readFileSync(mask),
  +w,
  +h,
  brushes,
  cut === 'cut',
  cut === 'fine' ? 0.75 : 1,
);
writeFileSync(out, file);
console.log(`${out}: ${n} coups de pinceau, ${Math.round(file.byteLength / 1024)} ko`);
