import { hero, ui } from '../data/content';

/** The sentence, on the black that follows the painting of the home page and is brushed over its foot. */
export default function Intro() {
  return (
    <section aria-label={ui.intro} className="bg-bg relative">
      <div aria-hidden className="brushed absolute inset-x-0 bottom-[calc(100%-1px)]" />
      <div className="frame grid pt-[9svh] pb-[11svh] md:grid-cols-12">
        <p className="text-[clamp(1.5rem,1rem+1.6vw,2.75rem)] leading-snug text-pretty text-white md:col-span-9">
          {hero.sentence}
        </p>
      </div>
    </section>
  );
}
