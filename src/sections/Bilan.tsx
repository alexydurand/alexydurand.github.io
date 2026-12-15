import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { bilan, type BilanProof } from '../data/content';
import Aurora from '../components/Aurora';
import Board, { Cap } from '../components/Board';
import useReveal from '../hooks/useReveal';
import { layout } from '../lib/board';
import clsx from '../lib/clsx';
import { scrollToHash } from '../lib/scroll';

const SKILLS = bilan.skills;
// The colour a key takes once pressed (dark otherwise), from Mes outils' keyboard, and whether it needs dark letters
const COLORS: [string, boolean][] = [
  ['typescript', false],
  ['powerbi', true],
  ['sharepoint', false],
  ['java', true],
  ['powerapps', false],
  ['sqldeveloper', false],
];
// The long keys one above the other, the one in front last (nothing shades its front)
const DARK = SKILLS.map((_, i) => (i === SKILLS.length - 1 ? 'dark-last' : 'dark'));
const PLACE = layout('bilan', DARK, 4.6);
const MOVE: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 };

// A project opens right here, out of its link (ProjectStack listens); the stage is a section further down
function showProof(e: MouseEvent<HTMLAnchorElement>, proof: BilanProof) {
  e.preventDefault();
  if (proof.href) scrollToHash(proof.href);
  else {
    const detail = { id: proof.project, from: e.currentTarget };
    window.dispatchEvent(new CustomEvent('show-project', { detail }));
  }
}

/**
 * The review of my skills, as in Mes outils: one long key (a space bar) per skill on a board turned in 3D, and
 * on the right the story of the skill under the pointer, whose key stays down. Every story sits in the same
 * grid cell, so the section is as tall as the longest one and nothing moves when another shows.
 */
export default function Bilan() {
  const root = useRef<HTMLElement>(null);
  const keys = useRef<(HTMLButtonElement | null)[]>([]);
  const [active, setActive] = useState(0);
  useReveal(root);

  // A project's card leads here: its skill shows on arrival (ProjectDetail)
  useEffect(() => {
    const onShow = (e: Event) => {
      const { detail: name } = e as CustomEvent<string>;
      setActive(
        Math.max(
          0,
          SKILLS.findIndex((s) => s.name === name),
        ),
      );
      scrollToHash('#bilan-keys');
    };
    window.addEventListener('show-skill', onShow);
    return () => window.removeEventListener('show-skill', onShow);
  }, []);

  // Tabs: the arrows move from key to key, Tab goes on to the story
  const onKeyDown = (e: KeyboardEvent) => {
    if (!(e.key in MOVE)) return;
    e.preventDefault();
    const next = (active + MOVE[e.key] + SKILLS.length) % SKILLS.length;
    setActive(next);
    keys.current[next]?.focus();
  };

  return (
    <section
      id="bilan"
      ref={root}
      tabIndex={-1}
      aria-labelledby="bilan-title"
      className="text-ink relative flow-root pb-16 outline-none"
    >
      <div className="aurora-head frame">
        <Aurora view="bilan" />
        <h2 id="bilan-title" className="display aurora-title">
          {bilan.heading}
        </h2>
      </div>

      <div
        id="bilan-keys"
        tabIndex={-1}
        data-reveal="2"
        className="frame grid items-center gap-8 outline-none lg:grid-cols-12 lg:gap-6"
      >
        <div className="flex justify-center py-4 lg:col-span-5 lg:py-10">
          {/* Barely turned (scene/keys.json): the pointer leaving a key sideways for its story must not cross another key */}
          <Board
            board="bilan"
            place={PLACE}
            role="tablist"
            aria-orientation="vertical"
            aria-labelledby="bilan-title"
            onKeyDown={onKeyDown}
            className="text-[clamp(3rem,1.7rem+2.7vw,4.5rem)]"
          >
            {SKILLS.map((s, i) => (
              <button
                key={s.name}
                ref={(el) => {
                  keys.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`bilan-tab-${i}`}
                aria-selected={i === active}
                aria-controls={`bilan-panel-${i}`}
                tabIndex={i === active ? 0 : -1}
                // On a move, not on enter: a key scrolled under a still pointer (show-skill) must not take over
                onPointerMove={() => i !== active && flushSync(() => setActive(i))}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
                style={PLACE.spots[i]}
                className="group pointer-events-none absolute cursor-pointer focus-visible:outline-none"
              >
                <Cap
                  board="bilan"
                  name={i === active ? COLORS[i][0] : DARK[i]}
                  label={s.name}
                  dark={i === active && COLORS[i][1]}
                  pressed={i === active}
                />
              </button>
            ))}
          </Board>
        </div>

        <div className="grid lg:col-span-7">
          {SKILLS.map((s, i) => (
            <div
              key={s.name}
              id={`bilan-panel-${i}`}
              role="tabpanel"
              aria-labelledby={`bilan-tab-${i}`}
              className={clsx(
                'transition-[opacity,visibility] duration-300 [grid-area:1/1]',
                i === active ? 'visible opacity-100' : 'invisible opacity-0',
              )}
            >
              <h3 className="display text-[clamp(2.75rem,1.5rem+4vw,5.5rem)]">{s.name}</h3>
              <p className="text-lead text-muted mt-4 max-w-[36ch] text-balance">{s.promise}</p>
              <ol className="mt-8 grid gap-6 md:mt-10">
                {s.steps.map((step) => (
                  <li key={step.when} className="grid gap-1 md:grid-cols-[9rem_1fr] md:gap-6">
                    <p className="font-medium">{step.when}</p>
                    <div>
                      <p className="max-w-[52ch] text-pretty">{step.text}</p>
                      {step.proofs && (
                        <p className="flex flex-wrap gap-x-5">
                          {step.proofs.map((proof) => (
                            <a
                              key={proof.label}
                              href={proof.href ?? '#projets'}
                              onClick={(e) => showProof(e, proof)}
                              className="inline-flex min-h-11 items-center underline decoration-1 underline-offset-4 hover:decoration-2"
                            >
                              {proof.label}
                            </a>
                          ))}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
