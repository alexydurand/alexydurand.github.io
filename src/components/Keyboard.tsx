import { useState } from 'react';
import { flushSync } from 'react-dom';
import { skills } from '../data/content';
import { layout } from '../lib/board';
import Board, { Cap } from './Board';

type Tool = { name: string; logo: string; group: string; note: string };
// Every tool, family after family, then the AI one
const TOOLS: Tool[] = [
  ...skills.groups.flatMap((g) => g.items.map((s) => ({ ...s, group: g.title }))),
  { ...skills.vibe.tool, group: skills.vibe.title },
];
// Every name at the size of the longest one, so that it fits on one line
const LONGEST = Math.max(...TOOLS.map((t) => t.name.length));
const PLACE = layout(
  'tools',
  TOOLS.map((t) => t.logo),
  6, // `cols` in scene/keys.json
);

/**
 * The tools as a keyboard, after a Skills page seen on video: plastic keys almost touching, one per tool in its brand's
 * colour. Pictures rendered in Blender (scene/keys.sh): the browser only slides the key it presses (Board.tsx). On the left, the
 * family and name of the key under the pointer (or focused, or pressed), with what I did with it. That key sinks into the board and
 * stays down until another one is reached.
 */
export default function Keyboard() {
  const [active, setActive] = useState<Tool | null>(null);

  return (
    <div className="grid items-center gap-4 lg:grid-cols-12 lg:gap-6">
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
        <Board
          board="tools"
          place={PLACE}
          className="text-[min(11.6vw,1.75rem+4.4vw)] lg:text-[min(6.4vw,5.5rem)]"
        >
          {TOOLS.map((t, i) => (
            <button
              key={t.name}
              type="button"
              aria-label={`${t.group} : ${t.name}`}
              // At once: left to React, the key started down a frame late
              onPointerEnter={() => flushSync(() => setActive(t))}
              onFocus={() => setActive(t)}
              onPointerDown={() => setActive(t)}
              style={PLACE.spots[i]}
              className="group pointer-events-none absolute cursor-pointer focus-visible:outline-none"
            >
              <Cap board="tools" name={t.logo} pressed={active === t} />
            </button>
          ))}
        </Board>
      </div>
    </div>
  );
}
