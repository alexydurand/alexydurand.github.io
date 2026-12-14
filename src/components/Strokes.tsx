import type { CSSProperties } from 'react';

const IMAGES = Object.values(import.meta.glob<string>('../assets/painting/trait-*.webp', { eager: true, import: 'default' })); // prettier-ignore

// Coat after coat, as in lib/cover.ts: bright, dark, then the black of what follows, laid closer. [images, rows, size]
const COATS: [string[], number, number][] = [
  [IMAGES.slice(0, 3), 9, 1.15],
  [IMAGES.slice(3, 5), 9, 1.15],
  [IMAGES.slice(5), 17, 1],
];

const STROKES = COATS.flatMap(([images, rows, size], coat) =>
  Array.from({ length: rows }, (_, row) => {
    // From the foot of the picture up, one from the left, one from the right
    const up = row / (rows - 1);
    return {
      src: images[row % images.length],
      style: {
        '--at': coat * 0.1 + up * 0.5,
        '--size': size,
        '--way': row % 2 ? -1 : 1,
        top: `${100 - up * 100}%`,
      } as CSSProperties,
    };
  }),
);

/**
 * On a phone, the strokes that paint the home page over as it scrolls: images (scene/traits.js) drawn across the screen
 * by the browser itself (.stroke in index.css), at the pace of the finger. Redrawn by a script at every move, as on a
 * computer (lib/cover.ts), they lagged behind the page, which an iPhone scrolls twice as often as scripts run.
 */
export default function Strokes() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {STROKES.map(({ src, style }, i) => (
        <img key={i} src={src} alt="" width={1200} height={230} className="stroke" style={style} />
      ))}
    </div>
  );
}
