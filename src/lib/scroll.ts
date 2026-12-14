import { prefersReducedMotion } from './motion';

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

const smooth = (): ScrollBehavior => (prefersReducedMotion() ? 'auto' : 'smooth');

/** To the top as it rests (RUNWAY): the page opens at 0. */
export const rest = () => {
  if (window.scrollY < RUNWAY) window.scrollTo(0, RUNWAY);
};

/** The same, gently: a fling or a tap on the status bar sent the page to 0. */
export const settle = () => {
  if (window.scrollY < RUNWAY) window.scrollTo({ top: RUNWAY, behavior: smooth() });
};

/** Scrolls to an in-page anchor. The browser scrolls by itself, never a script: it stays smooth whatever the page does. */
export const scrollToHash = (hash: string) => {
  const target = document.querySelector<HTMLElement>(hash);
  if (!target) return;
  target.scrollIntoView({ behavior: smooth() });
  target.focus({ preventScroll: true });
};

/** Stops / restarts page scrolling (used while the mobile menu is open). */
export const lockScroll = (locked: boolean) => {
  document.documentElement.style.overflow = locked ? 'hidden' : '';
};
