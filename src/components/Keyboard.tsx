import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { skills } from '../data/content';
import useNear from '../hooks/useNear';
import clsx from '../lib/clsx';
import board from '../assets/keyboard/board.webp';
import keys from '../assets/keyboard/keys.webp';
import shape from '../assets/keyboard/shape.json';

type Tool = { name: string; logo: string; group: string; note: string };
// Every tool, family after family, then the AI one
const TOOLS: Tool[] = [
  ...skills.groups.flatMap((g) => g.items.map((s) => ({ ...s, group: g.title }))),
  { ...skills.vibe.tool, group: skills.vibe.title },
];
// Every name at the size of the longest one, so that it fits on one line
const LONGEST = Math.max(...TOOLS.map((t) => t.name.length));
const COLS = 5;
const ROWS = shape.keys.length / COLS;
if (import.meta.env.DEV)
  console.assert(
    TOOLS.map((t) => t.logo).join() === shape.keys.join(),
    'Les outils ne sont plus ceux des images du clavier : relancer scene/keys.sh',
  );

// Where a key's picture goes on the board's, in steps from one key to the next (1em). A key in front covers those behind
const rad = (deg: number) => (deg * Math.PI) / 180;
const spot = (i: number) => {
  const [col, row] = [i % COLS, Math.floor(i / COLS)];
  const [x, y] = [col - (COLS - 1) / 2, (ROWS - 1) / 2 - row];
  const [cos, sin] = [Math.cos(rad(shape.turn)), Math.sin(rad(shape.turn))];
  const right = x * cos - y * sin + shape.cx - shape.board.x;
  const up = (x * sin + y * cos) * Math.cos(rad(shape.tilt)) + shape.cy - shape.board.y;
  return {
    left: `${(shape.board.w - shape.size) / 2 + right}em`,
    top: `${(shape.board.h - shape.size) / 2 - up}em`,
    width: `${shape.size}em`,
    height: `${shape.size}em`,
    zIndex: row - col + COLS,
  };
};

/**
 * The tools as a keyboard, after a Skills page seen on video: plastic keys almost touching, one per tool in its brand's
 * colour. Pictures rendered in Blender (scene/keys.sh): the browser only slides the key it presses. On the left, the family
 * and name of the key under the pointer (or focused, or pressed), with what I did with it. That key sinks into the board and
 * stays down until another one is reached.
 */
export default function Keyboard() {
  const [active, setActive] = useState<Tool | null>(null);
  const [ready, setReady] = useState(false);

  const root = useRef<HTMLDivElement>(null);
  const near = useNear(root);

  // Both pictures, decoded just before they show: left to the first paint, they dropped frames as the keyboard scrolled in.
  // Each time, as the browser soon forgets a decoded picture it does not show
  useEffect(() => {
    if (!near) return;
    let here = true;
    const decode = (src: string) => {
      const picture = new Image();
      picture.src = src;
      return picture.decode();
    };
    Promise.allSettled([decode(board), decode(keys)]).then(() => here && setReady(true));
    return () => {
      here = false;
      setReady(false);
    };
  }, [near]);

  return (
    <div ref={root} className="grid items-center gap-4 lg:grid-cols-12 lg:gap-6">
      <div
        aria-live="polite"
        className="@container min-h-[12.75rem] md:px-[3vw] lg:col-span-5 lg:min-h-[20rem] lg:pl-[5vw]"
      >
        {active ? (
          <>
            <p className="text-muted text-[clamp(1.375rem,1.1rem+1vw,2rem)]">{active.group}</p>
            {/* The same size for every tool: a letter is about 0.55em wide in this face */}
            <p
              style={{ fontSize: `min(7rem, 100cqw / ${(LONGEST * 0.55).toFixed(2)})` }}
              className="display mt-3 whitespace-nowrap"
            >
              {active.name}
            </p>
            <p className="text-lead text-muted mt-5 max-w-[30ch]">{active.note}</p>
          </>
        ) : (
          <p className="text-muted text-[clamp(1.375rem,1.1rem+1vw,2rem)]">{skills.hint}</p>
        )}
      </div>

      <div className="flex justify-center py-4 lg:col-span-7 lg:py-12">
        {/* 1em: from one key to the next */}
        <div
          style={{ width: `${shape.board.w}em`, height: `${shape.board.h}em` }}
          className="relative shrink-0 text-[min(13.2vw,2rem+5vw,6.25rem)]"
        >
          {/* Loaded well ahead, it has the keys' picture downloaded too */}
          <img
            src={board}
            alt=""
            loading="lazy"
            onLoad={() => (new Image().src = keys)}
            className="absolute inset-0 size-full"
          />
          {TOOLS.map((t, i) => (
            <button
              key={t.name}
              type="button"
              aria-label={`${t.group} : ${t.name}`}
              // At once: left to React, the key started down a frame late
              onPointerEnter={() => flushSync(() => setActive(t))}
              onFocus={() => setActive(t)}
              onPointerDown={() => setActive(t)}
              style={spot(i)}
              className="group pointer-events-none absolute cursor-pointer focus-visible:outline-none"
            >
              {/* The outline of the key at rest. It never moves: it catches the pointer, and hides what sinks into the board */}
              <span
                style={{ clipPath: shape.clip }}
                className="pointer-events-auto absolute inset-0"
              >
                {/* Half its height, in 70 ms, as on the video; back up a little slower */}
                <span
                  style={{
                    translate: active === t ? `0 ${shape.height / 2}em` : '0',
                    backgroundImage: ready ? `url("${keys}")` : undefined,
                    backgroundSize: `${COLS * 100}% ${ROWS * 100}%`,
                    backgroundPosition: `${((i % COLS) / (COLS - 1)) * 100}% ${(Math.floor(i / COLS) / (ROWS - 1)) * 100}%`,
                  }}
                  className={clsx(
                    'absolute inset-0 transition-[translate] ease-out',
                    active === t ? 'duration-70' : 'duration-120',
                  )}
                >
                  {/* The focus ring, laid on the top of the key: around the button, the keys in front cut it */}
                  <span
                    style={
                      {
                        '--tilt': `${shape.tilt}deg`,
                        '--turn': `${shape.turn}deg`,
                        top: `calc(50% - ${shape.height - shape.cy}em)`,
                      } as CSSProperties
                    }
                    className="key-board outline-coal absolute left-1/2 hidden size-[0.78em] -translate-1/2 rounded-[0.14em] border-2 border-white outline-2 group-focus-visible:block"
                  />
                </span>
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
