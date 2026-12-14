import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { loisirs } from '../data/content';
import useReveal from '../hooks/useReveal';
import Vinyl from '../components/Vinyl';
import ChessBoard from '../components/ChessBoard';
import Circuit from '../components/Circuit';
import Arena from '../components/Arena';
import Chevron from '../components/Chevron';
import Keycap from '../components/Keycap';
import useNear from '../hooks/useNear';
import useMediaQuery from '../hooks/useMediaQuery';
import clsx from '../lib/clsx';
import useScenery, { type Season } from '../hooks/useScenery';

const LOGOS = import.meta.glob<string>('../assets/logos/*.svg', { eager: true, import: 'default' });
const COVERS = import.meta.glob<string>('../assets/music/*.jpg', {
  eager: true,
  import: 'default',
});

// The waterfall's season: a winter night while every row is closed, else that of the last one opened
const SEASONS: Record<string, Season> = {
  jeux: 'autumn',
  musique: 'summer',
  f1: 'spring',
  echecs: 'winter',
};

export default function Loisirs() {
  const root = useRef<HTMLElement>(null);
  // The open rows, in the order they were opened
  const [open, setOpen] = useState<string[]>([]);
  const season = SEASONS[open.at(-1) ?? ''] ?? 'night';
  const setSeason = useScenery();
  useEffect(() => setSeason?.(season), [setSeason, season]);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  useReveal(root);
  // The keys' walls only near the screen: out of sight they still cost. An open row stops playing there too
  const near = useNear(root);

  return (
    <section
      id="loisirs"
      ref={root}
      tabIndex={-1}
      aria-labelledby="loisirs-title"
      className={clsx(
        // Room above the title for the top of the waterfall (Scenery)
        'relative pt-[30svh] outline-none',
        // The records spin in CSS
        !near && '[&_*]:[animation-play-state:paused]',
      )}
    >
      <div className="frame">
        <h2 id="loisirs-title" className="display title-xl">
          {loisirs.heading}
        </h2>
      </div>

      <ul className="divide-ink/15 mt-12 divide-y md:mt-20">
        {loisirs.hobbies.map((h) => {
          const isOpen = open.includes(h.id);
          return (
            <li key={h.id}>
              <div className="frame">
                {!h.text && !h.records ? (
                  <h3
                    data-reveal={0}
                    className="flex min-h-[120px] items-end pt-8 pb-6 md:min-h-[170px]"
                  >
                    <span className="display text-accent text-[clamp(2.75rem,7vw,6.5rem)] leading-none">
                      {h.title}
                    </span>
                  </h3>
                ) : (
                  <>
                    <h3 data-reveal={0}>
                      <button
                        type="button"
                        id={`loisir-${h.id}`}
                        aria-expanded={isOpen}
                        aria-controls={`loisir-${h.id}-panel`}
                        onClick={() =>
                          setOpen((o) => (isOpen ? o.filter((id) => id !== h.id) : [...o, h.id]))
                        }
                        className="group flex min-h-[120px] w-full items-end justify-between gap-6 pt-8 pb-6 text-left md:min-h-[170px]"
                      >
                        <span className="display text-accent ease-out-expo text-[clamp(2.75rem,7vw,6.5rem)] leading-none transition-transform duration-500 group-hover:translate-x-[2vw] motion-reduce:group-hover:translate-x-0">
                          {h.title}
                        </span>
                        {/* On phones a bare ">", pointing down once the row is open */}
                        <Chevron
                          className={clsx(
                            'ease-out-expo -mr-2 mb-1.5 transition-transform duration-500 motion-reduce:transition-none md:hidden',
                            isOpen && 'rotate-90',
                          )}
                        />
                        {/* A key of the keyboard (Mes outils) in the colour of its season, turned a little: hovering
                            the row presses it */}
                        <span
                          aria-hidden
                          style={{ '--key': `var(--color-key-hobby-${h.id})` } as CSSProperties}
                          className="pointer-events-none relative mb-2 size-(--k) shrink-0 [transform:perspective(40rem)_rotateX(28deg)] [--k:3.5rem] transform-3d max-md:hidden"
                        >
                          <Keycap
                            light
                            walls={near}
                            label={
                              <svg
                                aria-hidden
                                viewBox="0 0 24 24"
                                className={clsx(
                                  'ease-out-expo size-6 transition-transform duration-500 motion-reduce:transition-none',
                                  isOpen && 'rotate-180',
                                )}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth={2}
                              >
                                <path d="M12 5v14M5 12l7 7 7-7" />
                              </svg>
                            }
                          />
                        </span>
                      </button>
                    </h3>

                    {/* Grid rows 0fr → 1fr animates the height without measuring it */}
                    <div
                      id={`loisir-${h.id}-panel`}
                      role="region"
                      aria-labelledby={`loisir-${h.id}`}
                      inert={!isOpen}
                      className="ease-out-expo grid transition-[grid-template-rows] duration-500 motion-reduce:transition-none"
                      style={{ gridTemplateRows: isOpen ? '1fr' : '0fr' }}
                    >
                      <div className="overflow-hidden">
                        <div className="grid items-center gap-8 pt-2 pb-10 md:grid-cols-12 md:gap-6 md:pb-14">
                          {h.text && (
                            // Échecs a column more: its second line, a sentence, holds on one
                            <div className={h.id === 'echecs' ? 'md:col-span-6' : 'md:col-span-5'}>
                              {h.logo && (
                                <img
                                  src={LOGOS[`../assets/logos/${h.logo.file}.svg`]}
                                  alt={h.logo.name}
                                  width={120}
                                  height={30}
                                  loading="lazy"
                                  className="mb-6 h-7 w-auto md:h-9"
                                />
                              )}
                              {/* pre-line: a line break in the text (Échecs) is kept */}
                              <p className="text-lead max-w-[42ch] text-pretty whitespace-pre-line">
                                {h.text}
                              </p>
                            </div>
                          )}

                          {h.games && (
                            // Room on the right for a stub coming off: the row clips what passes its edge
                            <div className="md:col-span-7 md:flex md:justify-end md:pr-[4vw]">
                              <Arena
                                games={h.games.map((g) => ({
                                  ...g,
                                  src: LOGOS[`../assets/logos/${g.logo}.svg`],
                                }))}
                              />
                            </div>
                          )}

                          {h.records && (
                            <ul className="grid gap-10 sm:grid-cols-3 sm:gap-8 md:col-span-12">
                              {h.records.map((r, k) => (
                                <li key={r.cover} className="max-w-xs sm:max-w-none">
                                  <Vinyl
                                    cover={COVERS[`../assets/music/${r.cover}.jpg`]}
                                    out={isOpen}
                                    delay={k * 120}
                                  />
                                  <p className="text-lead mt-4 font-medium">
                                    {r.album || r.artist}
                                  </p>
                                  {r.album && <p className="text-body text-muted">{r.artist}</p>}
                                </li>
                              ))}
                            </ul>
                          )}

                          {h.id === 'f1' && (
                            <div className="md:col-span-7 md:flex md:justify-end">
                              <figure className="w-full max-w-xl">
                                <Circuit playing={isOpen && near} still={reducedMotion} />
                                <figcaption className="text-body text-muted mt-3 text-center">
                                  {h.caption}
                                </figcaption>
                              </figure>
                            </div>
                          )}

                          {h.id === 'echecs' && (
                            <div className="md:col-span-6 md:flex md:justify-end">
                              <div className="w-full max-w-80 md:max-w-96">
                                <ChessBoard playing={isOpen && near} still={reducedMotion} />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
