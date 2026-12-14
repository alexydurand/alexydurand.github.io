import { useEffect, useRef, useState } from 'react';
import useMediaQuery from '../hooks/useMediaQuery';
import useNear from '../hooks/useNear';
import clsx from '../lib/clsx';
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

// A flight route wandering through the empty margins of the collage (vw, svh from the centre), behind
// the pictures, ending on Hong Kong.
const ROUTE: [number, number][] = [
  [-56, 44],
  [-41, 32],
  [-45, -8],
  [-37, -36],
  [-14, -38],
  [0, -29],
  [20, -38],
  [43, -35],
  [29, -21],
  [46, -2],
  [30, 9],
  [42, 36],
  [16, 44],
  [-2, 29.5],
  [-24, 26],
  [-14, 14],
  [0, 1],
];
// On phones the pictures fill the screen: the route snakes through the gaps between their rows instead
const ROUTE_MOBILE: [number, number][] = [
  [-56, 46],
  [-20, 44],
  [30, 44],
  [48, 28],
  [25, 16.5],
  [-15, 16.5],
  [-48, 2],
  [-40, -43],
  [0, -45],
  [40, -43],
  [48, -25],
  [25, -17],
  [16, -1],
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
  const plane = useRef<SVGSVGElement>(null);
  const [box, setBox] = useState<[number, number]>([0, 0]);
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)');
  const mobile = useMediaQuery('(max-width: 767px)');
  // The plane and the dotted route never stop by themselves, even far off screen: only near the collage
  const near = useNear(stage);

  useEffect(() => {
    if (near) plane.current?.unpauseAnimations();
    else plane.current?.pauseAnimations();
  }, [near, box]);

  // The route is drawn in pixels so the plane keeps its shape: follow the stage size
  useEffect(() => {
    const st = stage.current;
    if (!st) return;
    const ro = new ResizeObserver(() => setBox([st.clientWidth, st.clientHeight]));
    ro.observe(st);
    return () => ro.disconnect();
  }, []);

  return (
    // Its title and sentence are the last row of Loisirs, just above
    <section aria-label={ui.travel} className="relative z-10">
      <div
        ref={stage}
        data-theme="dark"
        className={clsx(
          // Transparent: the waterfall of Loisirs (Scenery) goes on behind the collage
          'relative h-svh overflow-hidden',
          !near && '[&_*]:[animation-play-state:paused]',
        )}
      >
        {box[0] > 0 && (
          <svg
            aria-hidden
            viewBox={`0 0 ${box[0]} ${box[1]}`}
            className="absolute inset-0 size-full"
          >
            <path
              id="voyages-route"
              d={routePath(mobile ? ROUTE_MOBILE : ROUTE, box[0], box[1])}
              fill="none"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="1 11"
              className="stroke-ink/35 max-md:stroke-ink/85 animate-[march_1.2s_linear_infinite] motion-reduce:animate-none"
            />
          </svg>
        )}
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
        {!reducedMotion && box[0] > 0 && (
          <svg
            ref={plane}
            aria-hidden
            viewBox={`0 0 ${box[0]} ${box[1]}`}
            className="pointer-events-none absolute inset-0 size-full"
          >
            <path
              d="M13 0 4-1.6-1-9.5h-3.2L-1-1.6h-7.5L-10.5-5.5h-2L-11 0l-1.5 5.5h2L-8 1.6h7L-4 9.5h3.2L4 1.6Z"
              className="fill-ink"
            >
              <animateMotion dur="18s" repeatCount="indefinite" rotate="auto">
                <mpath href="#voyages-route" />
              </animateMotion>
            </path>
          </svg>
        )}
      </div>
    </section>
  );
}
