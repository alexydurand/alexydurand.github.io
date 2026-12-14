import { useState, type CSSProperties } from 'react';
import { skills } from '../data/content';
import Keycap from './Keycap';

// Each tool's key, as on the keyboard of Mes outils
const KEYS = new Map(
  [...skills.groups.flatMap((g) => g.items), skills.vibe.tool, ...skills.extra].map((t) => [
    t.name,
    t.logo,
  ]),
);

/**
 * A mission's tools as the keys of Mes outils, on a board turned the same way. The key reached by the pointer (or
 * focused, or tapped) sinks and stays down until another one takes its place, its name on the right of the board.
 */
export default function MissionKeys({ tools }: { tools: string[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const keys = tools.filter((t) => KEYS.has(t));

  return (
    <div className="flex items-center gap-6 perspective-[1600px]">
      <div
        style={
          {
            '--k': 'clamp(3.25rem, 2rem + 2.4vw, 4.5rem)',
            gridTemplateColumns: `repeat(${keys.length}, var(--k))`,
            '--tilt': '38deg',
            '--turn': '24deg',
          } as CSSProperties
        }
        className="key-board bg-surface grid shrink-0 gap-[calc(var(--k)*0.1)] rounded-[calc(var(--k)*0.32)] p-[calc(var(--k)*0.2)] shadow-[0_2rem_4rem_rgb(0_0_0/0.6)]"
      >
        {keys.map((t) => (
          <button
            key={t}
            type="button"
            aria-label={t}
            onPointerEnter={() => setPicked(t)}
            onFocus={() => setPicked(t)}
            onPointerDown={() => setPicked(t)}
            className="group pointer-events-none relative size-(--k) cursor-pointer"
          >
            <Keycap logo={KEYS.get(t)} pressed={picked === t} />
          </button>
        ))}
      </div>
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
