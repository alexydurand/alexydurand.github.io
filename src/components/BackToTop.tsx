import { useEffect, useState } from 'react';
import clsx from '../lib/clsx';
import { scrollToHash } from '../lib/scroll';
import { ui } from '../data/content';
import Chevron from './Chevron';

/** A bare arrow, past the first screen: gone while the page scrolls down, back as soon as it scrolls up a little. */
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let last = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y === last) return;
      setVisible(y < last && y > window.innerHeight * 1.2);
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => scrollToHash('#top')}
      aria-label={ui.backToTop}
      tabIndex={visible ? 0 : -1}
      className={clsx(
        'group text-ink ease-out-expo fixed right-[var(--spacing-gutter)] bottom-[var(--spacing-gutter)] z-40 grid size-12 cursor-pointer place-items-center transition-[opacity,translate,visibility] duration-300', // taste-skill-ignore: floating button
        visible ? 'visible translate-y-0 opacity-100' : 'invisible translate-y-4 opacity-0',
      )}
    >
      {/* Its shadow keeps it readable over the light screens of the projects */}
      <Chevron className="ease-out-expo -rotate-90 drop-shadow-[0_0_4px_var(--color-coal)] transition-transform duration-300 group-hover:-translate-y-1 motion-reduce:transition-none" />
    </button>
  );
}
