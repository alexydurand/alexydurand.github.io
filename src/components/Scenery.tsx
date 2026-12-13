import { useCallback, useEffect, useRef, type ReactNode } from 'react';
import { SceneryContext, type Season } from '../hooks/useScenery';
import { gsap } from '../lib/gsap';
import { NIGHT } from '../lib/hour';
import { prefersReducedMotion } from '../lib/motion';
import { createPainting, type Drift } from '../lib/painting';

const FILES = import.meta.glob<string>('../assets/painting/cascade-*', { eager: true, query: '?url', import: 'default' }); // prettier-ignore
const file = (season: Season, end: string) => FILES[`../assets/painting/cascade-${season}${end}`];

const SNOW: Drift = { colours: ['#ffffff', '#dfe9f7'], count: 110, size: 3.2, speed: [-9, 34] };
const DRIFT: Record<Season, Drift> = {
  winter: SNOW,
  night: { ...SNOW, count: 70 },
  autumn: { colours: ['#e0701c', '#f2a62c', '#b5401a'], count: 34, size: 7, speed: [-26, 38] },
  spring: { colours: ['#f7b9cf', '#ffdbe7', '#e58fb0'], count: 46, size: 5, speed: [-20, 24] },
  summer: { colours: ['#fff6cf', '#ffffff'], count: 22, size: 2.4, speed: [10, -9] },
};
// How long a picture takes to be painted, and one stroke (s)
const TIME = 2.4;
const FLIGHT = 0.3;

/** The season to paint: while no hobby is open, the hour's. At night Échecs, a winter night, is told apart by the day. */
const resolve = (asked: Season | null): Season => {
  if (!asked) return NIGHT ? 'night' : 'autumn';
  return NIGHT && asked === 'night' ? 'winter' : asked;
};

/**
 * The waterfall behind Loisirs and all that follows, down to the end of the page, in oil: painted as it comes on
 * screen, then painted over in another season, from the tree outwards, as a hobby opens.
 */
export default function Scenery({ children }: { children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const wanted = useRef(resolve(null));
  const turn = useRef<() => void>(() => {});

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const still = prefersReducedMotion();
    let gone = false;
    let seen = false;
    let t = 0;
    let odd = false;
    let season = wanted.current;
    let painting: Awaited<ReturnType<typeof createPainting>> | null = null;
    const draw = (clock: number) =>
      painting?.draw(still ? 99 : t, clock, { cursor: [0.5, 0.2], ascii: 0, seed: [0, 0], nameY: 0, nameOn: 0, ink: [0, 0, 0] }); // prettier-ignore
    const tick = (clock: number, delta: number) => {
      t += Math.min(delta, 50) / 1000;
      // Once painted, every other frame
      odd = !odd;
      if (t > TIME + FLIGHT && odd) return;
      draw(clock);
    };
    const resized = new ResizeObserver(() => {
      painting?.resize();
      if (still) draw(0);
    });
    const start = async () => {
      const made = await createPainting(el, {
        strokes: file(season, '.bin'),
        picture: file(season, '.webp'),
        mask: file(season, '-mask.webp'),
        ground: [0.047, 0.043, 0.039],
        focus: [0.56, 0.6],
        time: TIME,
        flight: FLIGHT,
        order: (u, v, b) => Math.min(1, 0.56 * Math.hypot(u - 0.26, (v - 0.55) * 0.56) + 0.46 * b + 0.04 * Math.random()), // prettier-ignore
      });
      if (gone) return;
      painting = made;
      painting.load();
      painting.resize();
      if (!still) painting.drift(DRIFT[season]);
      resized.observe(el);
      if (still) draw(0);
      else if (seen) gsap.ticker.add(tick);
      turn.current();
    };
    turn.current = async () => {
      const next = wanted.current;
      if (!painting || next === season) return;
      season = next;
      await painting.over(file(next, '.bin'));
      // Another row may have been opened meanwhile
      if (gone || season !== next) return;
      if (!still) painting.drift(DRIFT[next]);
      t = 0;
      if (still) draw(0);
    };
    const sight = new IntersectionObserver(([entry]) => {
      gsap.ticker.remove(tick);
      seen = entry.isIntersecting;
      if (seen && painting && !still) gsap.ticker.add(tick);
    });
    sight.observe(el);
    // Fetched a screen ahead, painted once there
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        // Without WebGL or the file: the small picture, enlarged
        start().catch(() => {
          el.style.background = `url(${file(season, '.webp')}) center / cover`;
        });
      },
      { rootMargin: '100%' },
    );
    near.observe(el);
    return () => {
      gone = true;
      resized.disconnect();
      sight.disconnect();
      near.disconnect();
      gsap.ticker.remove(tick);
    };
  }, []);

  const setSeason = useCallback((asked: Season | null) => {
    wanted.current = resolve(asked);
    turn.current();
  }, []);

  return (
    <div className="relative z-[5]">
      <div aria-hidden className="absolute inset-0 -z-10">
        <div className="sticky top-0 h-lvh">
          <canvas ref={canvas} className="absolute inset-0 size-full" />
          <div className="scenery-shade absolute inset-0" />
        </div>
        {/* The black above comes down over it with a brushed edge */}
        <div className="brushed absolute inset-x-0 -top-px -scale-y-100" />
      </div>
      <SceneryContext value={setSeason}>{children}</SceneryContext>
    </div>
  );
}
