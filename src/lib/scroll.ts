import type Lenis from 'lenis';

let lenis: Lenis | null = null;

/**
 * Under its status bar, Safari on iPhone (26 and later) shows only what has scrolled past the top of the page. So there
 * the page rests this far down (px, a little more than the tallest status bar) instead of at 0, and the painting of the
 * home page, that much taller, runs on behind the clock. 0 elsewhere.
 */
export const RUNWAY =
  CSS.supports('(-webkit-touch-callout: none) and (animation-timeline: scroll())') &&
  matchMedia('(max-width: 767px)').matches
    ? 64
    : 0;

/** Back to the top as it rests (RUNWAY): the page opens at 0, and a tap on the status bar sends it there. */
export const rest = () => {
  if (window.scrollY >= RUNWAY) return;
  if (lenis) lenis.scrollTo(RUNWAY);
  else window.scrollTo(0, RUNWAY);
};

export const setLenis = (instance: Lenis | null) => {
  lenis = instance;
};

/** Scrolls to an in-page anchor, through Lenis when smooth scrolling is on. */
export const scrollToHash = (hash: string) => {
  const target = document.querySelector<HTMLElement>(hash);
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { offset: 0, duration: 1.4 });
  else target.scrollIntoView();
  target.focus({ preventScroll: true });
};

/** Stops / restarts page scrolling (used while the mobile menu is open). */
export const lockScroll = (locked: boolean) => {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.style.overflow = locked ? 'hidden' : '';
};
