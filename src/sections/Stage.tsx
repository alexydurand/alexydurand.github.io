import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { gsap } from '../lib/gsap';
import { stage, ui } from '../data/content';
import { prefersReducedMotion } from '../lib/motion';
import useReveal from '../hooks/useReveal';
import orangeLogo from '../assets/logos/orange.svg';
import Band from '../components/Band';
import MissionKeys from '../components/MissionKeys';
import useNear from '../hooks/useNear';
import clsx from '../lib/clsx';

// Tabs: the arrows move from mission to mission
const MOVE: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

export default function Stage() {
  const root = useRef<HTMLElement>(null);
  const square = useRef<HTMLDivElement>(null);
  const missions = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const near = useNear(missions);
  useReveal(root);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!(e.key in MOVE)) return;
    e.preventDefault();
    const next = (active + MOVE[e.key] + stage.missions.length) % stage.missions.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  // The Orange logo grows as the section scrolls in
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        square.current,
        { scale: 0.3, rotate: -8 },
        {
          scale: 1,
          rotate: 0,
          ease: 'none',
          scrollTrigger: {
            trigger: square.current,
            start: 'top bottom',
            end: 'center 45%',
            scrub: 0.6,
          },
        },
      );
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section
      id="stage"
      ref={root}
      tabIndex={-1}
      aria-labelledby="stage-title"
      data-theme="dark"
      className="bg-stage relative pb-12 text-white outline-none md:pb-16"
    >
      <Band view="tournesols" />
      <div className="frame relative">
        <h2 id="stage-title" className="display band-title">
          <span>
            {stage.heading[0]} <span className="text-orange">{stage.heading[1]}</span>
          </span>
        </h2>

        <div className="mt-16 grid items-start gap-x-6 gap-y-12 md:mt-28 md:grid-cols-12">
          <div
            ref={square}
            className="aspect-square w-full will-change-transform md:col-span-5 md:ml-[3vw]"
          >
            <img
              src={orangeLogo}
              alt={ui.orangeLogo}
              width={284}
              height={284}
              className="size-full"
            />
          </div>

          {/* Year and role at the top, aligned with the logo; the story at the bottom */}
          <div className="flex flex-col gap-12 md:col-span-6 md:col-start-7 md:self-stretch">
            <div>
              <p
                data-reveal="0"
                className="display tabular text-orange text-[clamp(4rem,10vw,9.5rem)]"
              >
                {stage.year}
              </p>
              <p data-reveal="1" className="text-lead mt-3 font-medium text-balance">
                {stage.role}
              </p>
            </div>
            <div className="md:mt-auto">
              <p data-reveal="0" className="text-lead text-pretty">
                {stage.intro}
              </p>
              <p data-reveal="1" className="text-lead mt-10 bg-white/5 p-6 text-pretty md:p-8">
                {stage.takeaway}
              </p>
            </div>
          </div>
        </div>

        <h3 data-reveal="0" className="text-head mt-24 font-medium tracking-tight md:mt-36">
          {ui.missions}
        </h3>
        {/* Tabs: the missions listed on the left, the one chosen on the right. Both columns as tall: the tabs share the
            height of the panels, which all sit in the same cell of the grid (the longest sets it) */}
        <div ref={missions} className="mt-10 grid gap-8 md:grid-cols-12 md:gap-6">
          <div
            role="tablist"
            aria-orientation="vertical"
            aria-label={ui.missions}
            onKeyDown={onKeyDown}
            data-reveal="0"
            className="flex flex-col md:col-span-5"
          >
            {stage.missions.map((m, i) => (
              <button
                key={m.title}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`mission-tab-${i}`}
                aria-selected={i === active}
                aria-controls={`mission-panel-${i}`}
                tabIndex={i === active ? 0 : -1}
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                className={clsx(
                  'text-lead flex min-h-11 flex-1 cursor-pointer items-center border-l-2 py-3 pl-5 text-left text-balance transition-colors duration-200',
                  i === active
                    ? 'border-orange text-white'
                    : 'border-white/15 text-white/60 hover:border-white/40 hover:text-white',
                )}
              >
                {String(i + 1).padStart(2, '0')} · {m.tab}
              </button>
            ))}
          </div>

          <div data-reveal="1" className="grid md:col-span-7">
            {stage.missions.map((m, i) => (
              <div
                key={m.title}
                id={`mission-panel-${i}`}
                role="tabpanel"
                aria-labelledby={`mission-tab-${i}`}
                className={clsx(
                  'transition-[opacity,visibility] duration-300 [grid-area:1/1]',
                  i === active ? 'visible opacity-100' : 'invisible opacity-0',
                )}
              >
                <p
                  aria-hidden
                  className="display tabular text-orange text-[clamp(3.5rem,2rem+4vw,6rem)] leading-none"
                >
                  {String(i + 1).padStart(2, '0')}
                </p>
                <p className="mt-4 text-[clamp(1.625rem,1.2rem+1.6vw,2.5rem)] leading-tight font-medium text-balance">
                  {m.title}
                </p>
                <p className="mt-3 max-w-[52ch] text-[clamp(1.375rem,1.2rem+0.8vw,1.875rem)] leading-snug text-pretty text-white/70">
                  {m.detail}
                </p>
                {/* Under the keys up to lg: beside them, a long name (JavaScript) sent the link to the next line */}
                <div className="mt-16 flex flex-col items-start justify-between gap-x-6 gap-y-4 lg:flex-row lg:items-center">
                  {/* Every panel has its keys, so that each is as tall as when shown (the grid cell takes the
                      tallest; without them, the tabs moved). Walls only for the one shown */}
                  <MissionKeys tools={m.tools} walls={near && i === active} />
                  {m.url && (
                    <a
                      href={m.url}
                      target="_blank"
                      rel="noreferrer"
                      className="text-body decoration-orange inline-flex min-h-11 items-center font-medium underline decoration-2 underline-offset-4 hover:decoration-white"
                    >
                      {ui.seeSite}
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
