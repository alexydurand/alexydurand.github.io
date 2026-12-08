import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { isCoarsePointer, prefersReducedMotion } from '../lib/motion';
import type { createShader } from '../lib/shader';
import clsx from '../lib/clsx';

// Drawn at CSS pixels (not the screen's), at most this many: the shader is costly on a large screen
const MAX_PIXELS = 1_000_000;
// The moment it starts from, and stays at without motion
const STILL = 40;

/** A moving background filling its parent (lib/signs.ts, lib/waterfall.ts), drawn only while on screen. */
export default function ShaderCanvas({
  create,
  pixel,
}: {
  create: (canvas: HTMLCanvasElement) => ReturnType<typeof createShader>;
  /** CSS pixels per drawn pixel, enlarged without smoothing: pixel art */
  pixel?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const shader = el && create(el);
    if (!el || !shader) return;
    const still = prefersReducedMotion();
    // On a phone the full-size backgrounds hold while the page scrolls, like the roses; a pixel-art one (Loisirs)
    // draws a few times fewer pixels and goes on, as on a computer: it stopped at every scroll and tap
    const hold = isCoarsePointer() && !pixel;
    let clock = STILL;
    // Every other frame: it moves too slowly for 60 images a second to show
    const tick = (_: number, delta: number, frame: number) => {
      if (hold && ScrollTrigger.isScrolling()) return;
      clock += delta / 1000;
      if (frame % 2 === 0) shader.draw(clock);
    };

    const resize = new ResizeObserver(() => {
      const scale = pixel
        ? 1 / pixel
        : Math.min(1, Math.sqrt(MAX_PIXELS / (el.clientWidth * el.clientHeight || 1)));
      el.width = Math.round(el.clientWidth * scale);
      el.height = Math.round(el.clientHeight * scale);
      // Resizing clears the canvas; when moving, the next frame repaints it
      if (still) paint();
    });
    // Still: drawn once, as soon as the shader has compiled
    let frame = 0;
    const paint = () => {
      cancelAnimationFrame(frame);
      if (!shader.draw(STILL)) frame = requestAnimationFrame(paint);
    };
    const seen = new IntersectionObserver(([entry]) => {
      if (still) return;
      if (entry.isIntersecting) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    });
    resize.observe(el);
    seen.observe(el);
    return () => {
      resize.disconnect();
      seen.disconnect();
      gsap.ticker.remove(tick);
      cancelAnimationFrame(frame);
      shader.dispose();
    };
  }, [create, pixel]);

  return (
    <canvas
      ref={canvas}
      aria-hidden
      className={clsx('absolute inset-0 size-full', !!pixel && '[image-rendering:pixelated]')}
    />
  );
}
