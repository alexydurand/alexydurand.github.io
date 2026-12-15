import type { CSSProperties } from 'react';
import { skills } from '../data/content';
import shapes from '../assets/keyboard/shapes.json';

// The keys' pictures, one file per board and width of key, and their geometry (scene/keys.sh)
const PICTURES = import.meta.glob<string>('../assets/keyboard/*.webp', { eager: true, import: 'default' }); // prettier-ignore
const SHAPES: Record<BoardName, Shape> = shapes;

export type BoardName = keyof typeof shapes;
// `row`: from one row to the next
type Shape = { turn: number; tilt: number; row: number; height: number; caps: CapShape[] };
// How many steps wide, its picture (w × h, its middle cx right of and cy above the key's foot), its outline in it, and the
// keys of the file, cols a row, the blank ones without a logo. All in steps from one key to the next: 1em on the page
type CapShape = Record<'units' | 'w' | 'h' | 'cx' | 'cy' | 'cols' | 'rows', number> & {
  clip: string;
  keys: string[];
  blank: string[];
};

// Each tool's key
export const TOOL_KEYS = new Map(
  [...skills.groups.flatMap((g) => g.items), skills.vibe.tool, ...skills.extra].map((t) => [
    t.name,
    t.logo,
  ]),
);

export const pictures = (board: BoardName) =>
  SHAPES[board].caps.map((c) => PICTURES[`../assets/keyboard/${board}-${c.units}.webp`]);

const find = (board: BoardName, key: string) => {
  const cap = SHAPES[board].caps.find((c) => c.keys.includes(key));
  if (import.meta.env.DEV)
    console.assert(
      !!cap,
      `Pas de touche ${key} sur ${board} : scene/keys.json, puis scene/keys.sh`,
    );
  return cap;
};

const rad = (deg: number) => (deg * Math.PI) / 180;
/** What lies flat on a board (its top, a name on a key), drawn as the eye sees it: no 3D layer, the view has no perspective */
export const flat = (board: BoardName) => {
  const [turn, tilt] = [rad(SHAPES[board].turn), rad(SHAPES[board].tilt)];
  const [cos, sin, squash] = [Math.cos(turn), Math.sin(turn), Math.cos(tilt)];
  return `matrix(${[cos, -sin * squash, sin, cos * squash, 0, 0].map((n) => n.toFixed(4)).join()})`;
};

/** A key's picture, where it goes on the page once pressed, and where the middle of its top is */
export const capStyle = (board: BoardName, key: string) => {
  const cap = find(board, key);
  if (!cap) return;
  const { height } = SHAPES[board];
  const i = cap.keys.indexOf(key);
  const at = (n: number, of: number) => `${of > 1 ? (n / (of - 1)) * 100 : 0}%`;
  return {
    units: cap.units,
    blank: cap.blank.includes(key),
    clip: cap.clip,
    down: `0 ${height / 2}em`,
    top: `calc(50% - ${(height * 0.95 - cap.cy).toFixed(3)}em)`,
    picture: {
      // Set as the image once the board is ready: asked for here, it would load with the page
      '--picture': `url("${PICTURES[`../assets/keyboard/${board}-${cap.units}.webp`]}")`,
      backgroundSize: `${cap.cols * 100}% ${cap.rows * 100}%`,
      backgroundPosition: `${at(i % cap.cols, cap.cols)} ${at(Math.floor(i / cap.cols), cap.rows)}`,
    },
  };
};

// Around the keys, and how thick the board is
const MARGIN = 0.17;
const DEPTH = 0.3;

/** How many steps wide these keys are, side by side */
export const steps = (board: BoardName, keys: string[]) =>
  keys.reduce((n, k) => n + (find(board, k)?.units ?? 0), 0);

/** Keys on a board, `cols` steps a row, each in the first row with room left for it: the place of each, and the board's. */
export function layout(board: BoardName, keys: string[], cols: number) {
  const { turn, tilt, row: pitch } = SHAPES[board];
  const [cos, sin, squash] = [Math.cos(rad(turn)), Math.sin(rad(turn)), Math.cos(rad(tilt))];
  const thick = DEPTH * Math.sin(rad(tilt));
  const used: number[] = [];
  const caps = keys.map((key) => {
    const cap = find(board, key) ?? SHAPES[board].caps[0];
    let row = used.findIndex((n) => n + cap.units <= cols);
    if (row < 0) row = used.push(0) - 1;
    used[row] += cap.units;
    return { cap, row, x: used[row] - cap.units / 2 };
  });
  const deep = (used.length - 1) * pitch + 1;

  // From the middle of the board, right and down, as the eye sees it
  const see = (x: number, y: number) => [x * cos + y * sin, (y * cos - x * sin) * squash];
  const boxes = caps.map(({ cap, row, x }) => {
    const [right, down] = see(x - cols / 2, row * pitch + 0.5 - deep / 2);
    return { left: right + cap.cx - cap.w / 2, top: down - cap.cy - cap.h / 2, w: cap.w, h: cap.h };
  });
  const [w, h] = [cols + 2 * MARGIN, deep + 2 * MARGIN];
  const halfWidth = (w * cos + h * sin) / 2;
  const halfHeight = ((w * sin + h * cos) * squash) / 2;
  const left = -halfWidth;
  const top = Math.min(-halfHeight, ...boxes.map((b) => b.top));

  return {
    size: { width: `${2 * halfWidth}em`, height: `${halfHeight + thick - top}em` },
    spots: boxes.map((b, i): CSSProperties => ({
      left: `${b.left - left}em`,
      top: `${b.top - top}em`,
      width: `${b.w}em`,
      height: `${b.h}em`,
      // A key in front covers those behind: the rows below, and on a row those on the left
      zIndex: (caps[i].row + 1) * 20 - Math.round(caps[i].x),
    })),
    base: {
      left: `${-left}em`,
      top: `${-top}em`,
      width: `${w}em`,
      height: `${h}em`,
      transform: `translate(-50%, -50%) ${flat(board)}`,
      // Its sides: its top again and again, each a little lower
      boxShadow: [
        'inset 0 0 0 0.015em var(--board-edge)',
        ...Array.from({ length: 16 }, (_, i) => {
          const d = (thick * (i + 1)) / 16 / squash;
          return `${(-sin * d).toFixed(4)}em ${(cos * d).toFixed(4)}em var(--board-side)`;
        }),
      ].join(),
    } satisfies CSSProperties,
  };
}
