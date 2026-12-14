import { useEffect, type RefObject } from 'react';
import { prefersReducedMotion } from '../lib/motion';

/**
 * Entrance for every [data-reveal] element inside `root` (index.css): rises 28px and fades in once, a little up the
 * screen, staggered by its data-reveal value (0, 1, 2… → 0, 80, 160ms).
 */
export default function useReveal(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    const seen = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (!isIntersecting) continue;
          seen.unobserve(target);
          (target as HTMLElement).dataset.shown = '';
        }
      },
      // What a jump went past is shown too
      { rootMargin: '100000px 0px -10% 0px' },
    );
    for (const item of el.querySelectorAll<HTMLElement>('[data-reveal]')) {
      item.style.transitionDelay = `${(Number(item.dataset.reveal) || 0) * 80}ms`;
      seen.observe(item);
    }
    return () => seen.disconnect();
  }, [root]);
}
