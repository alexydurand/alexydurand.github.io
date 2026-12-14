import clsx from '../lib/clsx';

const IMAGES = import.meta.glob<string>('../assets/painting/aurore-*.webp', { eager: true, import: 'default' }); // prettier-ignore

/**
 * The painted aurora a section opens on, behind its title: placed from the middle of the block that holds the title
 * (.aurora-head), which so sits on the curtains whatever the screen and the number of its lines. It comes out of the black
 * and goes back to it, in the file itself (scene/aurora.py, capture.js), over the end of the section above too: the
 * sections share one black, laid by App.tsx.
 */
export default function Aurora({ view }: { view: 'outils' | 'projets' | 'bilan' | 'stage' }) {
  return (
    <img
      src={IMAGES[`../assets/painting/aurore-${view}.webp`]}
      alt=""
      width={1920}
      height={960}
      loading="lazy"
      decoding="async"
      className={clsx(
        'pointer-events-none absolute top-1/2 left-1/2 -z-10 h-auto w-[max(100%,62rem)] max-w-none -translate-x-1/2 -translate-y-[37%]',
        // Turned round: the orange word at the end of the title was lost on its brightest curtain
        view === 'stage' && '-scale-x-100',
      )}
    />
  );
}
