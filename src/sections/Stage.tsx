import { useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { stage, ui } from '../data/content';
import useReveal from '../hooks/useReveal';
import orangeLogo from '../assets/logos/orange.svg';
import Aurora from '../components/Aurora';
import MissionDetail from '../components/MissionDetail';
import MissionKeys from '../components/MissionKeys';
import clsx from '../lib/clsx';

// Tabs: the arrows move from mission to mission
const MOVE: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

export default function Stage() {
  const root = useRef<HTMLElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const [detail, setDetail] = useState(false);
  useReveal(root);

  const onKeyDown = (e: KeyboardEvent) => {
    if (!(e.key in MOVE)) return;
    e.preventDefault();
    const next = (active + MOVE[e.key] + stage.missions.length) % stage.missions.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <section
      id="stage"
      ref={root}
      tabIndex={-1}
      aria-labelledby="stage-title"
      data-theme="dark"
      className="relative flow-root pb-20 text-white outline-none md:pb-28"
    >
      <div className="aurora-head frame">
        <Aurora view="stage" />
        <h2 id="stage-title" className="display aurora-title">
          <span>
            {stage.heading[0]} <span className="text-orange">{stage.heading[1]}</span>
          </span>
        </h2>
      </div>

      <div className="frame relative">
        <div className="grid items-start gap-x-6 gap-y-12 md:grid-cols-12">
          <div className="grows-in aspect-square w-full md:col-span-5 md:ml-[3vw]">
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
        <div className="mt-10 grid gap-8 md:grid-cols-12 md:gap-6">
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
                  'relative transition-[opacity,visibility] duration-300 [grid-area:1/1]',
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
                {/* Every panel has its keys, so that each is as tall as when shown (the grid cell takes the tallest;
                    without them, the tabs moved) */}
                <div className="mt-16">
                  <MissionKeys tools={m.tools} />
                </div>
                {/* Level with the last tab: they share the height of the panel. Under the keys up to lg: beside them, a
                    long name (JavaScript) had no room */}
                <div
                  style={{ '--tab': `${100 / stage.missions.length}%` } as CSSProperties}
                  className="flex items-center max-lg:mt-4 lg:absolute lg:right-0 lg:bottom-0 lg:h-(--tab)"
                >
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`${ui.seeMission} : ${m.title}`}
                    onClick={() => setDetail(true)}
                    className="text-body decoration-orange min-h-11 cursor-pointer font-medium underline decoration-2 underline-offset-4 hover:decoration-white"
                  >
                    {ui.seeMission}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {detail && <MissionDetail index={active} go={setActive} onClosed={() => setDetail(false)} />}
    </section>
  );
}
