import { gsap } from './gsap';
import { prefersReducedMotion } from './motion';

// Dots of the route (px): their size, from one to the next, and how fast they march (a second)
const DOT = 2;
const GAP = 12;
const MARCH = 20;
// The plane follows the route in this long, then stays away before it sets off again (ms)
const LAP = 20000;
const AWAY = 4000;

/**
 * Draws a dotted route marching along `d` (an SVG path, px) on the canvas, in its text colour, and flies the plane along
 * it. On a canvas: as an SVG whose dashes move, the whole collage was drawn again at every frame. Returns what stops it.
 */
export function fly(canvas: HTMLCanvasElement, plane: SVGSVGElement | null, d: string) {
  const ctx = canvas.getContext('2d')!;
  const [w, h] = [canvas.clientWidth, canvas.clientHeight];
  const dpr = Math.min(devicePixelRatio, 2);
  canvas.width = w * dpr;
  canvas.height = h * dpr;
  ctx.scale(dpr, dpr);
  ctx.strokeStyle = getComputedStyle(canvas).color;
  ctx.lineWidth = DOT;
  ctx.lineCap = 'round';
  ctx.setLineDash([0.01, GAP]);
  const route = new Path2D(d);
  const draw = (time: number) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineDashOffset = -((time * MARCH) % GAP);
    ctx.stroke(route);
  };
  draw(0);
  // Without motion: the dots, still
  if (prefersReducedMotion()) return;
  gsap.ticker.add(draw);
  plane?.style.setProperty('offset-path', `path("${d}")`);
  const round = LAP + AWAY;
  const flight = plane?.animate(
    { offsetDistance: ['0%', '100%', '100%'], offset: [0, LAP / round, 1] },
    { duration: round, iterations: Infinity },
  );
  // Where it would be by now, when the collage comes back or the screen turns
  if (flight) flight.currentTime = performance.now() % round;
  return () => {
    gsap.ticker.remove(draw);
    flight?.cancel();
  };
}
