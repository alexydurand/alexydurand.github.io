import { useRef } from 'react';
import { butLinks, ui, type Project } from '../data/content';
import clsx from '../lib/clsx';
import { lockScroll } from '../lib/scroll';
import { shot } from '../lib/shots';
import Detail, { type DetailHandle } from './Detail';
import PokeValeurMap from './PokeValeurMap';

/** The details of a project, over the painting the camera is in (ProjectWall.tsx) or over the skills review (Bilan.tsx). */
export default function ProjectDetail({
  project: p,
  onClosed,
}: {
  project: Project;
  onClosed: () => void;
}) {
  const detail = useRef<DetailHandle>(null);
  const map = p.id === 'pokevaleur';
  return (
    <Detail
      ref={detail}
      title={p.title}
      context={p.status ? `${p.context} · ${p.status}` : p.context}
      onClosed={onClosed}
    >
      {/* Only where the painting shows the short sentence instead (`roomy` in ProjectStory.tsx). No list of tools: they
          are already beside the painting */}
      <p className="text-lead mt-5 text-pretty [@media(min-width:64rem)_and_(min-height:46rem)]:hidden">
        {p.summary}
      </p>
      <section className="mt-12">
        <h3 className="text-lead font-medium">{ui.did}</h3>
        <ul className="mt-3 space-y-3 text-pretty text-white/85">
          {p.did.map((d) => (
            <li key={d} className="flex gap-4">
              <span aria-hidden className="bg-aurora mt-[0.6em] size-1.5 shrink-0" />
              {d}
            </li>
          ))}
        </ul>
        {/* The map's words would be too small on a phone */}
        {map && <PokeValeurMap />}
        <img
          src={shot(p.id)}
          alt=""
          width={1300}
          height={700}
          loading="lazy"
          decoding="async"
          className={clsx(
            'mt-8 aspect-[1.86] w-full rounded-[10px] object-cover object-top',
            map && 'md:hidden',
          )}
        />
      </section>
      <section className="mt-12">
        <h3 className="text-lead font-medium">{butLinks.title}</h3>
        <p className="mt-2 text-pretty text-white/70">{butLinks.intro}</p>
        <dl className="mt-4 space-y-4">
          {p.competences.map((c) => (
            <div key={c.skill}>
              <dt>
                <a
                  href="#bilan-keys"
                  onClick={async (e) => {
                    e.preventDefault();
                    await detail.current?.close();
                    // Now, not when the dialog says it closed: while locked, the page ignores the jump
                    lockScroll(false);
                    window.dispatchEvent(new CustomEvent('show-skill', { detail: c.skill }));
                  }}
                  className="text-aurora inline-flex min-h-11 items-center font-medium underline decoration-1 underline-offset-4 hover:decoration-2"
                >
                  {c.skill}
                </a>
              </dt>
              <dd className="text-pretty text-white/85">{c.how}</dd>
            </div>
          ))}
        </dl>
      </section>
    </Detail>
  );
}
