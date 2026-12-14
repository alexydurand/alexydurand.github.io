import { type CSSProperties, type ReactNode } from 'react';
import clsx from '../lib/clsx';
import { keyGlyph, LIGHT_KEYS } from '../lib/keys';

// A key's walls, bottom to top: each layer a little smaller, for sloped sides. All painted alike: a shade per layer
// showed every layer as a band
const WALLS = 6;
const WALL =
  'linear-gradient(color-mix(in oklab, var(--key), black 30%), color-mix(in oklab, var(--key), black 40%))';
// Its top: lit from the upper left, a bright edge above and a dark one below. Gradients, not blurred inner shadows: those of
// a board of twenty keys took 50 ms to draw, a stall as it came near the screen
const TOP = [
  'linear-gradient(rgb(255 255 255 / 0.24), rgb(255 255 255 / 0) 7%)',
  'linear-gradient(to top, rgb(0 0 0 / 0.17), rgb(0 0 0 / 0) 14%)',
  'radial-gradient(85% 75% at 38% 28%, rgb(255 255 255 / var(--shine, 0.3)), rgb(255 255 255 / 0) 62%)',
  'var(--key)',
].join();
const STEP = 0.06;
const TAPER = 0.0125;
// Raised in the plane of the board (.key-board in index.css), not in 3D
const at = (i: number): CSSProperties => ({
  translate: `calc(var(--k) * var(--dx) * ${i * STEP} * var(--rise)) calc(var(--k) * var(--dy) * ${i * STEP} * var(--rise))`,
  inset: `calc(var(--k) * ${i * TAPER})`,
});

/**
 * One key cap standing on a board turned in 3D (.key-board): its walls, then its dished top with the tool's logo (or a
 * label). The parent gives its size and --k (the side of a square key), sets `pointer-events-none` and the `group`
 * class: only the top at rest catches the pointer, so a key sinking under it stays hovered (it flickered).
 */
export default function Keycap({
  logo,
  label,
  light = !!logo && LIGHT_KEYS.has(logo),
  pressed,
}: {
  logo?: string;
  label?: ReactNode;
  light?: boolean;
  pressed: boolean;
}) {
  const glyph = keyGlyph(logo);
  const mask = glyph && `url("${glyph.file}") center / contain no-repeat`;
  return (
    <>
      <span
        aria-hidden
        style={logo ? ({ '--key': `var(--color-key-${logo})` } as CSSProperties) : undefined}
        // The whole key lowers toward the board: the top goes down 0.17 of a key (0.21 while clicked) out of its 0.36.
        // Down quick (expo), back up smooth (quart): a transition takes the timing of the state it goes to
        className={clsx(
          'ease-out-quart pointer-events-none absolute inset-0 transition-[--rise] duration-300',
          pressed &&
            'ease-out-expo duration-150 [--rise:0.53] group-active:duration-75 group-active:[--rise:0.42]',
        )}
      >
        {Array.from({ length: WALLS }, (_, i) => (
          <span
            key={i}
            style={{ ...at(i), background: WALL }}
            className="absolute rounded-[calc(var(--k)*0.26)]"
          />
        ))}
        <span
          style={{
            ...at(WALLS),
            background: TOP,
            boxShadow: 'inset 0 0 0 calc(var(--k) * 0.012) rgb(255 255 255 / 0.1)',
          }}
          className={clsx(
            'absolute grid place-items-center rounded-[calc(var(--k)*0.26)] leading-none font-medium whitespace-nowrap',
            light ? 'text-coal' : 'text-white',
          )}
        >
          {glyph?.path ? (
            <svg viewBox="0 0 24 24" className="size-[46%] fill-current">
              <path d={glyph.path} />
            </svg>
          ) : mask ? (
            <span
              style={{ mask, WebkitMask: mask }}
              className={clsx('size-[46%]', light ? 'bg-coal' : 'bg-white')}
            />
          ) : (
            label
          )}
        </span>
      </span>
      {/* Where the top stands at rest: it catches the pointer, and never moves */}
      <span style={at(WALLS)} className="pointer-events-auto absolute" />
    </>
  );
}
