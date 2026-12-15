import { useState } from 'react';
import { flushSync } from 'react-dom';
import { projects } from '../data/content';
import useMediaQuery from '../hooks/useMediaQuery';
import { layout, steps, TOOL_KEYS } from '../lib/board';
import Board, { Cap } from './Board';

// Keys that carry the tool's name and are too light for white letters
const LIGHT = new Set(['pinia']);
if (import.meta.env.DEV) {
  for (const name of projects.flatMap((p) => p.stack))
    console.assert(TOOL_KEYS.has(name), `Pas de touche pour ${name} (skills.extra)`);
}

/**
 * A project's tools as keys on a small board, like those of Mes outils. As there, the key reached by the pointer sinks
 * and stays down until another one takes its place, and its name shows above the board.
 */
export default function ProjectKeys({ stack }: { stack: string[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const md = useMediaQuery('(min-width: 48rem)');
  const keys = stack.map((name) => ({ name, logo: TOOL_KEYS.get(name) ?? '' }));
  const logos = keys.map((k) => k.logo);
  // All on one row beside the title, 5 steps a row on a phone. No wider than its keys: one key gets a board of one
  const all = steps('projects', logos);
  const place = layout('projects', logos, md ? all : Math.min(all, 5));

  return (
    <div aria-hidden className="justify-self-start md:justify-self-end">
      {/* The name takes no room: wider than the board, it pushed it aside, and the key slid from under the pointer */}
      <p className="text-muted relative mb-3 h-[1.5em]">
        {picked && (
          <span
            key={picked}
            className="absolute left-0 whitespace-nowrap motion-safe:animate-[menu-rise_0.4s_var(--ease-out-expo)] md:right-0 md:left-auto"
          >
            {picked}
          </span>
        )}
      </p>
      <Board board="projects" place={place} className="text-[3rem]">
        {keys.map(({ name, logo }, i) => (
          <span
            key={name}
            onPointerEnter={() => flushSync(() => setPicked(name))}
            style={place.spots[i]}
            className="pointer-events-none absolute"
          >
            <Cap
              board="projects"
              name={logo}
              label={name}
              dark={LIGHT.has(logo)}
              pressed={picked === name}
            />
          </span>
        ))}
      </Board>
    </div>
  );
}
