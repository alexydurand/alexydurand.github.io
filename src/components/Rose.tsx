import { useLayoutEffect, useRef, type RefObject } from 'react';
import { gsap } from '../lib/gsap';
import { createAsciiRose, roseView } from '../lib/asciiRose';
import { isCoarsePointer, prefersReducedMotion } from '../lib/motion';

// Turn speed (radians a second), slow as in the video
const SPIN = 0.45;
// Without motion, the open roses seen from this angle
const STILL = 0.6;

/**
 * The ASCII roses of the home page (lib/asciiRose.ts), turning while the home page is on screen. `grow` (0 to 1) is
 * how far their arrival has played (Hero.tsx), read every frame; `onPrompt` gets how far down the canvas the prompt is typed.
 */
export default function Rose({
  grow,
  onPrompt,
}: {
  grow: RefObject<number>;
  onPrompt: (y: number | null) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);

  // Before the hero's own (a parent's layout effects run after its children's): it needs the prompt's place
  useLayoutEffect(() => {
    const el = canvas.current;
    const rose = el && createAsciiRose(el);
    if (!el || !rose) return;
    const still = prefersReducedMotion();
    // On a phone, once drawn as they are, they hold still while the page scrolls and turn on from there: every third
    // image they made it miss frames
    const touch = isCoarsePointer();
    let scrolled = -Infinity;
    const onScroll = () => {
      scrolled = performance.now();
    };
    let drawn = -1;
    let held = 0;
    // A worker draws them, 60 images a second without holding up the page. Until it has started, on a phone and in a
    // browser that cannot, they are drawn here, not every frame (~6 ms an image): every other one while they bloom,
    // every third once open
    const worker =
      !still && !touch && 'OffscreenCanvas' in window
        ? new Worker(new URL('../lib/rose.worker.ts', import.meta.url), { type: 'module' })
        : null;
    let started = false;
    let busy = false;
    let sent = 0;
    if (worker)
      worker.onmessage = ({ data: image }: MessageEvent<ImageBitmap | null>) => {
        started = true;
        if (!image) return;
        busy = false;
        const ctx = el.getContext('2d');
        ctx?.clearRect(0, 0, el.width, el.height);
        ctx?.drawImage(image, 0, 0);
        image.close();
      };
    const tick = (time: number, delta: number, frame: number) => {
      const g = grow.current;
      if (started) {
        // At most 60 a second on a faster screen
        if (busy || time - sent < 0.015) return;
        busy = true;
        sent = time;
        worker?.postMessage({ grow: g, angle: time * SPIN });
        return;
      }
      if (touch && g === drawn && performance.now() - scrolled < 200) {
        held += delta / 1000;
        return;
      }
      if (frame % (g < 1 ? 2 : 3)) return;
      rose.draw(g, (time - held) * SPIN);
      drawn = g;
    };

    const layout = () => {
      const view = roseView(el);
      rose.resize(view);
      worker?.postMessage(view);
      onPrompt(rose.prompt());
      if (still) rose.draw(1, STILL);
    };
    layout();
    const resize = new ResizeObserver(layout);
    // The canvas is fixed (Hero.tsx), under the band that grows over it: it stops and hides with the home page, which
    // has left once the band covers the screen, and would show over the next sections otherwise
    const seen = new IntersectionObserver(([entry]) => {
      el.style.visibility = entry.isIntersecting ? '' : 'hidden';
      if (still) return;
      if (entry.isIntersecting) gsap.ticker.add(tick);
      else gsap.ticker.remove(tick);
    });
    resize.observe(el);
    seen.observe(el.closest('section') ?? el);
    if (touch) window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      resize.disconnect();
      seen.disconnect();
      gsap.ticker.remove(tick);
      worker?.terminate();
    };
  }, [grow, onPrompt]);

  return <canvas ref={canvas} aria-hidden className="size-full" />;
}
