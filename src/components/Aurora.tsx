import clsx from '../lib/clsx';

const IMAGES = import.meta.glob<string>('../assets/painting/aurore-*.webp', { eager: true, import: 'default' }); // prettier-ignore

// How far above its section each one starts: its curtain ends by the title, above the words that follow
const FROM = {
  outils: '-top-32 lg:-top-[8vw]',
  projets: '-top-26 lg:-top-[8vw]',
  bilan: '-top-36 lg:-top-[15vw]',
  stage: '-top-50 lg:-top-[16vw]',
};

/**
 * The painted aurora a section opens on, behind its title (.aurora-title). It comes out of the black and goes back to it,
 * in the file itself (scene/aurora.py, capture.js), over the end of the section above too: the sections share one black,
 * laid by App.tsx.
 */
export default function Aurora({ view }: { view: keyof typeof FROM }) {
  return (
    <img
      src={IMAGES[`../assets/painting/aurore-${view}.webp`]}
      alt=""
      width={1920}
      height={960}
      loading="lazy"
      decoding="async"
      className={clsx(
        'pointer-events-none absolute left-1/2 -z-10 h-auto w-[max(100%,62rem)] max-w-none -translate-x-1/2',
        FROM[view],
      )}
    />
  );
}
