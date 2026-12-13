import { HOUR } from '../lib/hour';

const IMAGES = import.meta.glob<string>('../assets/painting/bande-*.webp', { eager: true, import: 'default' }); // prettier-ignore

/** The painted band a section opens on, with brushed edges; its title (.band-title) is written over it. */
export default function Band({
  view,
  className,
}: {
  /** What it shows (scene/scene.py): the meadow, the farm, the peaks, the sunflowers */
  view: 'pre' | 'ferme' | 'champs' | 'tournesols';
  className?: string;
}) {
  return (
    <img
      src={IMAGES[`../assets/painting/bande-${view}-${HOUR}.webp`]}
      alt=""
      width={1920}
      height={800}
      loading="lazy"
      decoding="async"
      className={`band absolute inset-x-0 top-0 h-(--band) w-full object-cover ${className ?? 'object-[50%_35%]'}`}
    />
  );
}
