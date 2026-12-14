import { useEffect, useState, type CSSProperties } from 'react';
import clsx from '../lib/clsx';
import { scrollToHash } from '../lib/scroll';
import { ui } from '../data/content';
import Chevron from './Chevron';
import Keycap from './Keycap';

/**
 * A light key of the keyboard (Mes outils), turned a little, that appears once the visitor has scrolled past the
 * first screen and sinks under the pointer. On phones a bare arrow, gone while the page scrolls down and back as soon
 * as it scrolls up a little.
 */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);
  const [down, setDown] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      // Never past the end: Safari's bounce there, on its way back, would count as scrolling up
      const end = document.documentElement.scrollHeight - window.innerHeight;
      const y = Math.min(window.scrollY, end);
      setVisible(y > window.innerHeight * 1.2);
      if (y !== last) setDown(y > last);
      last = y;
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => scrollToHash('#top')}
      aria-label={ui.backToTop}
      tabIndex={visible ? 0 : -1}
      style={{ '--key': 'var(--color-ink)' } as CSSProperties}
      className={clsx(
        'group ease-out-expo fixed right-[var(--spacing-gutter)] bottom-[var(--spacing-gutter)] z-40 grid size-12 cursor-pointer place-items-center transition-[opacity,translate,visibility] duration-300 [--k:3.75rem] md:pointer-events-none md:size-(--k) md:[transform:perspective(40rem)_rotateX(28deg)] md:transform-3d', // taste-skill-ignore: floating button
        // Hidden, its key must not catch clicks either: invisible, not just transparent
        visible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-4 opacity-0',
        down && 'max-md:invisible max-md:translate-y-4 max-md:opacity-0',
      )}
    >
      {/* Its shadow keeps it readable over the light screens of the projects */}
      <Chevron className="text-ink -rotate-90 drop-shadow-[0_0_4px_var(--color-coal)] md:hidden" />
      <span className="absolute inset-0 transform-3d max-md:hidden">
        <Keycap
          light
          walls
          label={
            <svg
              viewBox="0 0 24 24"
              aria-hidden
              className="size-6"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          }
        />
      </span>
    </button>
  );
}
