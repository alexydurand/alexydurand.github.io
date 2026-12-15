import { useEffect, useLayoutEffect, useRef, type MouseEvent } from 'react';
import { hero, person } from '../data/content';
import Strokes from '../components/Strokes';
import useMediaQuery from '../hooks/useMediaQuery';
import { paintHome } from '../lib/homePainting';
import { prefersReducedMotion } from '../lib/motion';
import { rest, RUNWAY, scrollToHash, settle } from '../lib/scroll';

// Whether the browser can move the strokes by itself as the page scrolls (Strokes.tsx)
const TIMELINE = CSS.supports('animation-timeline: scroll()') && !prefersReducedMotion();

/**
 * The home page: a landscape at night in oil (lib/homePainting.ts), the name in its sky. Taller than the screen by
 * the brushed edge of what follows (Intro.tsx), which shows only once the page moves.
 */
export default function Hero() {
  const root = useRef<HTMLElement>(null);
  // Played once per load, not again when a phone is turned
  const arrived = useRef(false);
  // A phone held upright has its own picture; wider than that, the landscape one is cropped on its sides
  const tall = useMediaQuery('(max-aspect-ratio: 7/10)');
  const light = tall && TIMELINE;

  // Before the first paint, so that nothing shows in its final place for a frame
  useLayoutEffect(() => {
    rest();
    const arrive = !arrived.current && window.scrollY <= RUNWAY;
    const stop = paintHome(root.current!, { tall, light, arrive });
    const timer = setTimeout(() => (arrived.current = true), 1000);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [tall, light]);

  useEffect(() => {
    if (!RUNWAY) return;
    // Safari may put the page back at 0 as it finishes loading
    window.addEventListener('load', rest);
    window.addEventListener('scrollend', settle);
    return () => {
      window.removeEventListener('load', rest);
      window.removeEventListener('scrollend', settle);
    };
  }, []);

  const go = (e: MouseEvent<HTMLAnchorElement>, hash: string) => {
    e.preventDefault();
    scrollToHash(hash);
  };

  return (
    <section
      id="top"
      ref={root}
      tabIndex={-1}
      aria-labelledby="hero-title"
      data-theme="dark"
      className="home bg-coal text-ink relative overflow-hidden outline-none"
    >
      <canvas
        key={String(tall)}
        data-home="canvas"
        aria-hidden
        className="absolute inset-0 size-full"
      />
      <div
        data-home="dusk"
        aria-hidden
        className="bg-midnight absolute inset-0 opacity-0 mix-blend-multiply"
      />
      {/* The word keeps its full width from the start: the ">" doesn't slide as it is typed */}
      <p
        data-home="prompt"
        aria-hidden
        className="absolute top-[calc((var(--frame)+var(--runway))/2)] left-1/2 flex -translate-1/2 items-center font-mono text-[clamp(2rem,4.2vw,4rem)] leading-none font-semibold tracking-[-0.05em] whitespace-pre"
      >
        <span>&gt; </span>
        <span data-home="typed" className="w-[calc(5ch-0.25em)]" />
        <span
          data-home="spark"
          className="bg-lamp absolute left-[calc(100%+0.3em)] size-[0.4em] rounded-full opacity-0 shadow-[0_0_40px_12px_var(--color-lamp)]"
        />
      </p>
      <div
        data-home="words"
        className="pointer-events-none absolute inset-x-0 top-0 flex h-(--frame) flex-col items-center pt-(--runway)"
      >
        <h1
          id="hero-title"
          data-home="name"
          aria-label={`${person.firstName} ${person.lastName}`}
          className="home-name pointer-events-auto leading-[0.92] font-[640] tracking-[-0.055em] whitespace-nowrap"
        >
          {[person.firstName, person.lastName].map((word, i) => (
            <span key={word} aria-hidden>
              {i > 0 && ' '}
              {/* Each word rises out of a line just under its letters */}
              <span className="inline-block [clip-path:inset(-0.2em_-0.1em_-0.22em)]">
                <span data-word className="inline-block">
                  {word}
                </span>
              </span>
            </span>
          ))}
        </h1>
        <div
          data-home="actions"
          className="home-actions pointer-events-auto absolute flex items-center gap-x-6"
        >
          <a
            href="#projets"
            onClick={(e) => go(e, '#projets')}
            className="bg-accent text-accent-ink text-body ease-out-quart relative inline-flex min-h-13 items-center px-6.5 font-medium whitespace-nowrap transition-transform duration-200 after:absolute after:inset-x-0 after:top-full after:h-1.5 hover:-translate-y-1.5 active:translate-y-0 max-md:min-h-12 max-md:px-4.5 max-md:text-base"
          >
            {hero.action}
          </a>
          <a
            href="#contact"
            onClick={(e) => go(e, '#contact')}
            className="text-body py-3 underline decoration-1 underline-offset-4 [text-shadow:0_0_12px_var(--color-coal)] hover:decoration-2 max-md:text-base"
          >
            {hero.secondary}
          </a>
        </div>
      </div>
      {light && <Strokes />}
      <canvas
        key={`cover-${tall}`}
        data-home="cover"
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full"
      />
    </section>
  );
}
