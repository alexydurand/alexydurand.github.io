import { useEffect, useRef } from 'react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { isCoarsePointer, prefersReducedMotion } from '../lib/motion';
import type { createShader } from '../lib/shader';

// Drawn at CSS pixels (not the screen's), at most this many: the shader is costly on a large screen
const MAX_PIXELS = 1_000_000;
// The moment it starts from, and stays at without motion
const STILL = 40;

/** A moving background filling its parent (lib/aurora.ts, lib/signs.ts), drawn only while on screen. */
export default function ShaderCanvas({
  create,
}: {
  create: (canvas: HTMLCanvasElement) => ReturnType<typeof createShader>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    const shader = el && create(el);
    if (!el || !shader) return;
    const still = prefersReducedMotion();
    const touch = isCoarsePointer();
    let clock = STILL;
    // Every other frame: it moves too slowly for 60 images a second to show. On a phone it holds while the page
    // scrolls, like the roses
    const tick = (_: number, delta: number, frame: number) => {
      if (touch && ScrollTrigger.isScrolling()) return;
      clock += delta / 1000;
      if (frame % 2 === 0) shader.draw(clock);
    };

    const resize = new ResizeObserver(() => {
      const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (el.clientWidth * el.clientHeight || 1)));
      el.width = Math.round(el.clientWidth * scale);
      el.height = Math.round(el.clientHeight * scale);
      // Resizing clears the canvas; when moving, the next frame repaints it
      if (still) shader.draw(STILL);
    });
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
      shader.dispose();
    };
  }, [create]);

  return <canvas ref={canvas} aria-hidden className="absolute inset-0 size-full" />;
}
