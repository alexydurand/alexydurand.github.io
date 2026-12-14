import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { isCoarsePointer, prefersReducedMotion } from '../lib/motion';
import { RUNWAY, setLenis } from '../lib/scroll';

/** Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync. */
export default function useSmoothScroll() {
  // Scroll animations measure positions once: measure again whenever the page height changes
  // (a Loisirs row opening, late images), or everything below would trigger at the wrong place
  useEffect(() => {
    let timer = 0;
    let lastScroll = 0;
    let height = document.body.offsetHeight;
    const onScroll = () => {
      lastScroll = performance.now();
    };
    // On phones never mid-scroll: a refresh puts the scroll position back, which stops a fling dead.
    // With a mouse or trackpad, right away: waiting for a pause left Contact measured
    // before a row had opened or closed above it, so it played late, then jumped
    const refresh = () => {
      if (isCoarsePointer() && performance.now() - lastScroll < 250)
        timer = window.setTimeout(refresh, 250);
      else ScrollTrigger.refresh();
    };
    const ro = new ResizeObserver(() => {
      if (document.body.offsetHeight === height) return;
      height = document.body.offsetHeight;
      window.clearTimeout(timer);
      timer = window.setTimeout(refresh, 150);
    });
    ro.observe(document.body);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    // syncTouch: on a phone too the page moves in step with the script; scrolled by Safari apart from it, what the script
    // draws from the scroll (the strokes over the home page) came a frame late
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9, syncTouch: true });
    // A finger or a fling stops where the page rests, not at 0
    const scrollTo = lenis.scrollTo.bind(lenis);
    lenis.scrollTo = (target, options) =>
      scrollTo(typeof target === 'number' ? Math.max(target, RUNWAY) : target, options);
    setLenis(lenis);
    lenis.on('scroll', ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      setLenis(null);
    };
  }, []);
}
