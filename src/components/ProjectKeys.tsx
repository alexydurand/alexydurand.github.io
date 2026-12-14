import { useState, type CSSProperties } from 'react';
import { projects, skills } from '../data/content';
import clsx from '../lib/clsx';
import { keyGlyph } from '../lib/keys';
import Keycap from './Keycap';

// Each tool's key: those of the keyboard (Mes outils), then those of the cards only
const KEYS = new Map(
  [...skills.groups.flatMap((g) => g.items), skills.vibe.tool, ...skills.extra].map((t) => [
    t.name,
    t.logo,
  ]),
);
if (import.meta.env.DEV) {
  for (const name of projects.flatMap((p) => p.stack))
    console.assert(KEYS.has(name), `Pas de touche pour ${name} (skills.extra)`);
}

/**
 * A project's tools as keys on a small board turned like Mes outils' keyboard. As there, the key reached by the pointer sinks
 * and stays down until another one takes its place, and its name shows above the board.
 */
export default function ProjectKeys({ stack }: { stack: string[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const keys = stack.map((name) => {
    const logo = KEYS.get(name);
    // A name in place of a logo takes two keys' room
    return { name, logo, wide: !keyGlyph(logo) && name.length > 3 };
  });
  // No wider than its keys: one key gets a board of one
  const slots = keys.reduce((n, k) => n + (k.wide ? 2 : 1), 0);

  return (
    <div aria-hidden className="justify-self-start perspective-[60rem] md:justify-self-end">
      <p className="text-muted mb-3 h-[1.5em] md:text-right">
        {picked && (
          <span
            key={picked}
            className="inline-block motion-safe:animate-[menu-rise_0.4s_var(--ease-out-expo)]"
          >
            {picked}
          </span>
        )}
      </p>
      {/* Keys on a grid, so that they line up: 5 a row on a phone, all on one beside the title, a two-key name filling a
          hole further back if need be. Turned so that their sides show, and less lit */}
      <div
        style={
          {
            '--cols': Math.min(slots, 5),
            '--cols-md': slots,
            '--k': '2.75rem',
            '--shine': 0.14,
            '--tilt': '34deg',
            '--turn': '5deg',
          } as CSSProperties
        }
        className="key-board bg-surface grid w-fit grid-flow-row-dense grid-cols-[repeat(var(--cols),var(--k))] gap-[calc(var(--k)*0.18)] rounded-[calc(var(--k)*0.32)] p-[calc(var(--k)*0.2)] text-[calc(var(--k)*0.28)] shadow-[0_1rem_2rem_rgb(0_0_0/0.6)] md:grid-cols-[repeat(var(--cols-md),var(--k))]"
      >
        {keys.map(({ name, logo, wide }) => (
          <span
            key={name}
            onPointerEnter={() => setPicked(name)}
            className={clsx('pointer-events-none relative h-(--k)', wide && 'col-span-2')}
          >
            <Keycap logo={logo} label={name} pressed={picked === name} />
          </span>
        ))}
      </div>
    </div>
  );
}
