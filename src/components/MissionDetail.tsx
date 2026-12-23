import { stage, ui, type Mission } from '../data/content';
import { missionShot } from '../lib/shots';
import Chevron from './Chevron';
import Detail from './Detail';

/** The details of a mission (Stage.tsx): what it was for, then each part of it with its screenshots; at the end, the next one. */
export default function MissionDetail({
  index,
  go,
  onClosed,
}: {
  index: number;
  go: (i: number) => void;
  onClosed: () => void;
}) {
  const m: Mission = stage.missions[index];
  const next = (index + 1) % stage.missions.length;
  return (
    <Detail title={m.title} context={`${stage.context} · ${m.when}`} onClosed={onClosed}>
      <p className="text-lead mt-5 text-pretty">{m.summary}</p>
      <p className="mt-4 text-white/70">{m.tools.join(', ')}</p>
      {m.url && (
        <a
          href={m.url}
          target="_blank"
          rel="noreferrer"
          className="decoration-orange mt-1 inline-flex min-h-11 items-center font-medium underline decoration-2 underline-offset-4 hover:decoration-white"
        >
          {ui.seeSite}
        </a>
      )}
      {m.parts.map((p) => (
        <section key={p.title} className="mt-12">
          <h3 className="text-lead font-medium text-balance">{p.title}</h3>
          <p className="mt-2 text-pretty text-white/85">{p.text}</p>
          {p.shots?.map((s) => (
            <figure key={s.file} className="mt-6">
              <img
                src={missionShot(s.file)}
                alt={s.alt}
                width={s.size[0]}
                height={s.size[1]}
                loading="lazy"
                decoding="async"
                // No w-full: larger than its file, a small screenshot would blur
                className="h-auto rounded-[10px]"
              />
              <figcaption className="text-small mt-3 text-white/70">{s.caption}</figcaption>
            </figure>
          ))}
        </section>
      ))}
      <button
        type="button"
        onClick={() => go(next)}
        className="group mt-14 flex w-full cursor-pointer items-center justify-between gap-6 border-t border-white/15 py-8 text-left"
      >
        <span>
          <span className="block text-white/70">{ui.nextMission}</span>
          <span className="text-lead mt-1 block font-medium">{stage.missions[next].tab}</span>
        </span>
        <Chevron className="ease-out-expo transition-transform duration-300 group-hover:translate-x-1 motion-reduce:transition-none" />
      </button>
    </Detail>
  );
}
