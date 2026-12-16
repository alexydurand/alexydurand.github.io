import { useEffect, useRef, useState } from 'react';
import useMediaQuery from '../hooks/useMediaQuery';
import useNear from '../hooks/useNear';
import { fly } from '../lib/flight';
import { ui } from '../data/content';
import hongKong from '../assets/cities/hong-kong.webp';
import lisbonne from '../assets/cities/lisbonne.webp';
import montreal from '../assets/cities/montreal.webp';
import paris from '../assets/cities/paris.webp';
import torontoNuit from '../assets/cities/toronto-nuit.webp';
import shenzhen from '../assets/cities/shenzhen.webp';

// [width in vw, height in svh, centre x in vw, centre y in svh], from the centre
type Box = [number, number, number, number];

type Slot = {
  id: string;
  src: string;
  // Which part of the photo to keep when the frame crops it
  focus?: string;
  desktop: Box;
  mobile: Box;
};

const SLOTS: Slot[] = [
  {
    id: 'hk',
    src: hongKong,
    desktop: [26, 24, 0, 1],
    mobile: [57, 26, 16.5, -1],
  },
  {
    id: 'lisbonne',
    src: lisbonne,
    desktop: [30, 20, 0, -29],
    mobile: [56, 17, -17, -30.5],
  },
  {
    id: 'paris',
    src: paris,
    focus: '50% 40%',
    desktop: [17, 44, -28, -4],
    mobile: [27, 26, -31.5, -1],
  },
  {
    id: 'montreal',
    src: montreal,
    desktop: [24, 22, 29, -21],
    mobile: [30, 17, 30, -30.5],
  },
  {
    id: 'toronto-nuit',
    src: torontoNuit,
    focus: '50% 50%',
    desktop: [26, 18, 30, 9],
    mobile: [43, 18, 23.5, 29],
  },
  {
    id: 'shenzhen',
    src: shenzhen,
    desktop: [24, 20, -2, 29.5],
    mobile: [43, 18, -23.5, 29],
  },
];

// A flight route wandering through the empty margins of the collage (vw, svh from the centre), behind the pictures: from
// one city to the next, up out of Shenzhen to Hong Kong, then back over Paris and out on the left. It starts and ends off
// screen, where the plane waits before its next round, and comes in above where it leaves: it never crosses itself.
const ROUTE: [number, number][] = [
  [-57, 2],
  [-46, -12],
  [-37, -36],
  [-14, -38],
  [0, -29],
  [20, -38],
  [43, -35],
  [29, -21],
  [46, -2],
  [30, 9],
  [42, 36],
  [18, 45],
  [1, 36],
  [-3, 27],
  [0, 16],
  [3, 5],
  [-4, -3],
  [-16, -3],
  [-28, 2],
  [-42, 22],
  [-57, 30],
];
// On phones the pictures fill the screen: the route snakes through the gaps between their rows instead
const ROUTE_MOBILE: [number, number][] = [
  [-59, -12],
  [-38, -17.5],
  [-17, -30],
  [0, -43],
  [34, -44],
  [48, -28],
  [34, -17.5],
  [47, -2],
  [42, 16],
  [26, 29],
  [10, 43],
  [-18, 44],
  [-28, 31],
  [-14, 17],
  [12, 9],
  [14, -3],
  [-8, -5],
  [-31, 3],
  [-59, 9],
];

/** Smooth path through the points (Catmull-Rom), in pixels of a W × H box. */
function routePath(route: [number, number][], W: number, H: number) {
  const pts = route.map(([x, y]) => [W / 2 + (x * W) / 100, H / 2 + (y * H) / 100]);
  let d = `M${pts[0]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    d += ` C${p1[0] + (p2[0] - p0[0]) / 6},${p1[1] + (p2[1] - p0[1]) / 6} ${p2[0] - (p3[0] - p1[0]) / 6},${p2[1] - (p3[1] - p1[1]) / 6} ${p2}`;
  }
  return d;
}

export default function Voyages() {
  const stage = useRef<HTMLDivElement>(null);
  const route = useRef<HTMLCanvasElement>(null);
  const plane = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState<[number, number]>([0, 0]);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const mobile = useMediaQuery('(max-width: 767px)');
  // The plane and the dotted route never stop by themselves, even far off screen: only near the collage
  const near = useNear(stage);

  // The route is drawn in pixels so the plane keeps its shape: follow the stage size
  useEffect(() => {
    const st = stage.current;
    if (!st) return;
    const ro = new ResizeObserver(() => setBox([st.clientWidth, st.clientHeight]));
    ro.observe(st);
    return () => ro.disconnect();
  }, []);

  const [w, h] = box;
  const d = near && w > 0 ? routePath(mobile ? ROUTE_MOBILE : ROUTE, w, h) : null;
  useEffect(() => {
    if (d && route.current) return fly(route.current, plane.current, d);
  }, [d]);

  return (
    // Its title and sentence are the last row of Loisirs, just above
    <section aria-label={ui.travel} className="relative z-10">
      <div
        ref={stage}
        data-theme="dark"
        // Transparent: the waterfall of Loisirs (Scenery) goes on behind the collage
        className="relative h-svh overflow-hidden"
      >
        <canvas ref={route} aria-hidden className="text-ink/85 absolute inset-0 size-full" />
        <div className="absolute inset-0">
          {SLOTS.map((s) => {
            const [w, h, x, y] = mobile ? s.mobile : s.desktop;
            return (
              <div
                key={s.id}
                className="absolute"
                style={{
                  width: `${w}vw`,
                  height: `${h}svh`,
                  left: `${50 + x - w / 2}vw`,
                  top: `${50 + y - h / 2}svh`,
                }}
              >
                <img
                  src={s.src}
                  alt={ui.cities[s.id][1]}
                  width={1200}
                  height={800}
                  loading="lazy"
                  decoding="async"
                  className="bg-surface-2 shadow-coal/80 size-full rounded-md object-cover shadow-2xl"
                  style={s.focus ? { objectPosition: s.focus } : undefined}
                />
                <p className="text-small md:text-body absolute top-full left-0 mt-2 font-medium">
                  {ui.cities[s.id][0]}
                </p>
              </div>
            );
          })}
        </div>
        {/* The plane flies over the pictures, along the route drawn under them */}
        {!reducedMotion && (
          <svg
            ref={plane}
            aria-hidden
            viewBox="-14 -14 28 28"
            className="pointer-events-none absolute top-0 left-0 size-7 will-change-transform"
          >
            <path
              d="M13 0 4-1.6-1-9.5h-3.2L-1-1.6h-7.5L-10.5-5.5h-2L-11 0l-1.5 5.5h2L-8 1.6h7L-4 9.5h3.2L4 1.6Z"
              className="fill-ink"
            />
          </svg>
        )}
      </div>
    </section>
  );
}
