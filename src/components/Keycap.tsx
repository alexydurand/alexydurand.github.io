import { useCallback, useRef, type CSSProperties, type ReactNode } from 'react';
import useNear from '../hooks/useNear';
import clsx from '../lib/clsx';
import { keyGlyph, LIGHT_KEYS } from '../lib/keys';

// A key's walls, bottom to top: each layer a little smaller, for sloped sides. Few layers, each one a 3D layer the
// compositor redraws, all painted alike: a shade per layer showed every layer as a band
const WALLS = 6;
const WALL =
  'linear-gradient(color-mix(in oklab, var(--key), black 30%), color-mix(in oklab, var(--key), black 40%))';
const STEP = 0.06;
const TAPER = 0.0125;
// Flat while far from the screen: each key is two 3D layers or more, and the page's hundred keys made every frame
// of a scroll cost
const at = (i: number, near: boolean): CSSProperties => ({
  transform: near ? `translateZ(calc(var(--k) * ${i * STEP}))` : undefined,
  inset: `calc(var(--k) * ${i * TAPER})`,
});

/**
 * One key cap standing on a board turned in 3D: its walls, then its dished top with the tool's logo (or a label).
 * The parent gives its size and --k (the side of a square key), sets `pointer-events-none` and the `group`
 * class: only the top at rest catches the pointer, so a key sinking under it stays hovered (it flickered).
 * Without `pressed` it sinks while its group is hovered, focused or pressed; with it, `pressed` alone says (false: it
 * never moves).
 */
export default function Keycap({
  logo,
  label,
  light = !!logo && LIGHT_KEYS.has(logo),
  walls,
  pressed,
}: {
  logo?: string;
  label?: ReactNode;
  light?: boolean;
  walls: boolean;
  pressed?: boolean;
}) {
  const glyph = keyGlyph(logo);
  const mask = glyph && `url("${glyph}") center / contain no-repeat`;
  // Near by its section, not by itself: the carousel's cards clip their keys, which would rise only once inside
  const section = useRef<Element | null>(null);
  const near = useNear(section);
  const place = useCallback((el: HTMLSpanElement | null) => {
    section.current = el && (el.closest('section') ?? el);
  }, []);
  return (
    <>
      <span
        ref={place}
        aria-hidden
        style={logo ? ({ '--key': `var(--color-key-${logo})` } as CSSProperties) : undefined}
        // Pressed by squashing the walls toward the board (scale Z from z = 0), never through it: walls sunk under
        // the board came back only once the animation was over, the key rose in two steps. The top goes down
        // 0.17 of a key (0.21 while clicked) out of its 0.36. Down quick (expo), back up smooth (quart): a
        // transition takes the timing of the state it goes to
        className={clsx(
          'ease-out-quart pointer-events-none absolute inset-0 transition-transform duration-300',
          near && 'transform-3d',
          pressed
            ? 'ease-out-expo scale-z-[0.53] duration-150 group-active:scale-z-[0.42] group-active:duration-75'
            : pressed === undefined &&
                'group-hover:ease-out-expo group-focus-visible:ease-out-expo group-hover:scale-z-[0.53] group-hover:duration-150 group-focus-visible:scale-z-[0.53] group-focus-visible:duration-150 group-active:scale-z-[0.42] group-active:duration-75',
        )}
      >
        {walls &&
          Array.from({ length: WALLS }, (_, i) => (
            <span
              key={i}
              style={{ ...at(i, near), background: WALL }}
              className="absolute rounded-[calc(var(--k)*0.26)]"
            />
          ))}
        <span
          style={{
            ...at(WALLS, near),
            background:
              'radial-gradient(85% 75% at 38% 28%, rgb(255 255 255 / var(--shine, 0.3)), rgb(255 255 255 / 0) 62%), var(--key)',
            boxShadow:
              'inset 0 calc(var(--k) * -0.05) calc(var(--k) * 0.1) rgb(0 0 0 / 0.2), inset 0 calc(var(--k) * 0.03) calc(var(--k) * 0.05) rgb(255 255 255 / 0.3)',
          }}
          className={clsx(
            'absolute grid place-items-center rounded-[calc(var(--k)*0.26)] leading-none font-medium whitespace-nowrap',
            light ? 'text-coal' : 'text-white',
          )}
        >
          {mask ? (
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
      <span style={at(WALLS, near)} className="pointer-events-auto absolute" />
    </>
  );
}
