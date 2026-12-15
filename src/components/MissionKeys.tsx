import { useState } from 'react';
import { flushSync } from 'react-dom';
import { layout, TOOL_KEYS } from '../lib/board';
import Board, { Cap } from './Board';

/**
 * A mission's tools as the keys of Mes outils, on a board turned the same way. The key reached by the pointer (or
 * focused, or tapped) sinks and stays down until another one takes its place, its name on the right of the board.
 */
export default function MissionKeys({ tools }: { tools: string[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const keys = tools.flatMap((name) => {
    const logo = TOOL_KEYS.get(name);
    return logo ? [{ name, logo }] : [];
  });
  const place = layout(
    'stage',
    keys.map((k) => k.logo),
    keys.length,
  );

  return (
    <div className="flex items-center gap-6">
      <Board board="stage" place={place} className="text-[clamp(3.4rem,2.1rem+2.5vw,4.75rem)]">
        {keys.map(({ name, logo }, i) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            onPointerEnter={() => flushSync(() => setPicked(name))}
            onFocus={() => setPicked(name)}
            onPointerDown={() => setPicked(name)}
            style={place.spots[i]}
            className="group pointer-events-none absolute cursor-pointer focus-visible:outline-none"
          >
            <Cap board="stage" name={logo} pressed={picked === name} />
          </button>
        ))}
      </Board>
      {picked && (
        <p
          key={picked}
          aria-hidden
          className="text-lead text-muted motion-safe:animate-[menu-rise_0.4s_var(--ease-out-expo)]"
        >
          {picked}
        </p>
      )}
    </div>
  );
}
