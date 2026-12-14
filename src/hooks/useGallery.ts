import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { createGallery } from '../lib/gallery';
import { gsap } from '../lib/gsap';
import { prefersReducedMotion } from '../lib/motion';

// The spring that brings a picture to the middle, without overshoot (2 √STIFF)
const STIFF = 85;
const DAMP = 18.5;
// Where the lamp hangs when no pointer moves it: 0 to 1 of the width, of the height
const LAMP = [0.5, 0.1];

const round = (n: number, count: number) => ((Math.round(n) % count) + count) % count;

/**
 * The wall of paintings (lib/gallery.ts): which one is in the middle, what moves them (a drag, `go`) and the lamp over them.
 * It draws while something moves, never at rest: `data-still` on the stage then shows the screenshot itself, in the page,
 * over the middle one. That is also all there is without WebGL. Expects a canvas and a [data-picture] in the stage.
 */
export default function useGallery(shots: string[]) {
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const count = shots.length;
  // Places are counted on without end, in pictures: 7 is the second of six
  const move = useRef({ at: 0, speed: 0, to: 0, lamp: [...LAMP], aim: LAMP });
  const held = useRef<{ x: number; at: number; moved: boolean; last: number; time: number }>(null);
  // Set by a drag, so that the click ending it opens nothing
  const dragged = useRef(false);
  const wake = useRef(() => {});

  // The distance between two pictures, in px
  const gap = () => {
    const box = stage.current!.querySelector<HTMLElement>('[data-picture]')!;
    return box.offsetWidth * (innerWidth < 1024 ? 1.12 : 1.22);
  };

  /** To the picture `i`, the short way round, or (`by`) that many further. */
  const go = useCallback(
    (i: number, by = false) => {
      const m = move.current;
      const half = Math.floor(count / 2);
      m.to += by ? i : round(i - m.to + half, count) - half;
      setActive(round(m.to, count));
      wake.current();
    },
    [count],
  );

  const key = shots.join(' ');
  useEffect(() => {
    const el = stage.current!;
    const canvas = el.querySelector('canvas')!;
    const box = el.querySelector<HTMLElement>('[data-picture]')!;
    const still = prefersReducedMotion();
    const m = move.current;
    let gallery: Awaited<ReturnType<typeof createGallery>> | null = null;
    let gone = false;

    const draw = () => {
      const half = count / 2;
      const off = Array.from({ length: count }, (_, i) => {
        const d = (((i - m.at + half) % count) + count) % count;
        return d - half;
      });
      gallery?.draw(off, { width: box.offsetWidth, height: box.offsetHeight, gap: gap() }, m.lamp);
    };
    const tick = (_: number, delta: number) => {
      const dt = Math.min(delta, 32) / 1000;
      if (!held.current?.moved) {
        m.speed += (STIFF * (m.to - m.at) - DAMP * m.speed) * dt;
        m.at += m.speed * dt;
        if (still || (Math.abs(m.to - m.at) < 0.001 && Math.abs(m.speed) < 0.02))
          [m.at, m.speed] = [m.to, 0];
      }
      m.lamp = m.lamp.map((l, i) => l + (m.aim[i] - l) * (1 - Math.exp(-dt * 9)));
      const stopped = m.at === m.to && !held.current?.moved;
      el.toggleAttribute('data-still', stopped || !gallery);
      draw();
      if (stopped && Math.hypot(m.aim[0] - m.lamp[0], m.aim[1] - m.lamp[1]) < 0.004)
        gsap.ticker.remove(tick);
    };
    // Added once, however often it is called
    wake.current = () => gsap.ticker.add(tick);

    const resized = new ResizeObserver(draw);
    // Made a screen ahead
    const near = new IntersectionObserver(
      async ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        try {
          const made = await createGallery(canvas, key.split(' '), box.offsetWidth / box.offsetHeight); // prettier-ignore
          if (gone) return;
          gallery = made;
          resized.observe(el);
        } catch {
          // The screenshots alone, without WebGL
        }
      },
      { rootMargin: '100%' },
    );
    near.observe(el);
    return () => {
      gone = true;
      near.disconnect();
      resized.disconnect();
      gsap.ticker.remove(tick);
    };
  }, [key, count]);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    dragged.current = false;
    if (e.button !== 0) return;
    const { at } = move.current;
    held.current = { x: e.clientX, at, moved: false, last: e.clientX, time: e.timeStamp };
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const m = move.current;
    if (e.pointerType === 'mouse') {
      const area = e.currentTarget.getBoundingClientRect();
      m.aim = [(e.clientX - area.left) / area.width, (e.clientY - area.top) / area.height];
      wake.current();
    }
    const h = held.current;
    if (!h) return;
    if (!h.moved) {
      if (Math.abs(e.clientX - h.x) < 8) return;
      h.moved = dragged.current = true;
      // From here, without a jump
      h.x = e.clientX;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    const step = gap();
    m.at = h.at - (e.clientX - h.x) / step;
    const took = Math.max(1, e.timeStamp - h.time) / 1000;
    m.speed += ((h.last - e.clientX) / step / took - m.speed) * 0.5;
    [h.last, h.time] = [e.clientX, e.timeStamp];
    setActive(round(m.at, count));
    wake.current();
  };

  const endDrag = (e: PointerEvent<HTMLDivElement>) => {
    const h = held.current;
    held.current = null;
    if (!h?.moved) return;
    const m = move.current;
    // Held still before it was let go: no flick
    if (e.timeStamp - h.time > 80) m.speed = 0;
    // A quarter of the way is enough, a flick makes up for it
    const way = m.at - h.at + Math.max(-0.6, Math.min(0.6, m.speed * 0.2));
    m.to = h.at + Math.sign(way) * Math.floor(Math.abs(way) + 0.75);
    setActive(round(m.to, count));
    wake.current();
  };

  const onPointerLeave = () => {
    move.current.aim = LAMP;
    wake.current();
  };

  return {
    active,
    go,
    gap,
    dragged,
    stage: {
      ref: stage,
      onPointerDown,
      onPointerMove,
      onPointerLeave,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
    },
  };
}
