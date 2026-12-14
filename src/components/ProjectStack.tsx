import { useEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { projects, ui, type Project } from '../data/content';
import useGallery from '../hooks/useGallery';
import useMediaQuery from '../hooks/useMediaQuery';
import clsx from '../lib/clsx';
import { shot } from '../lib/shots';
import ProjectDetail from './ProjectDetail';
import ProjectFragment from './ProjectFragment';
import ProjectKeys from './ProjectKeys';

/**
 * The projects as oil paintings on a wall (lib/gallery.ts). The one that comes to the middle clears up, stroke by stroke,
 * into its screenshot. A drag, the arrows, a painting on the side or its name in the list brings it there; a click on it
 * opens its details.
 */
export default function ProjectStack() {
  const wide = useMediaQuery('(min-width: 64rem)');
  const medium = useMediaQuery('(min-width: 48rem)');
  const shape = wide ? 'desktop' : medium ? 'tablet' : 'phone';
  const { active, go, gap, dragged, stage } = useGallery(projects.map((p) => shot(p.id, shape)));
  const picture = useRef<HTMLButtonElement>(null);
  const [expanded, setExpanded] = useState<HTMLElement | null>(null);

  // The skills review opens a project out of its own link, without coming back up here
  useEffect(() => {
    const onShow = (e: Event) => {
      const { id, from } = (e as CustomEvent<{ id: Project['id']; from: HTMLElement }>).detail;
      go(projects.findIndex((p) => p.id === id));
      setExpanded(from);
    };
    window.addEventListener('show-project', onShow);
    return () => window.removeEventListener('show-project', onShow);
  }, [go]);

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') go(-1, true);
    if (e.key === 'ArrowRight') go(1, true);
  };

  // A painting on the side comes to the middle; the end of a drag is no click
  const onSide = (e: MouseEvent<HTMLDivElement>) => {
    if (dragged.current) return;
    const { left, width } = e.currentTarget.getBoundingClientRect();
    const steps = Math.round((e.clientX - left - width / 2) / gap());
    if (steps) go(steps, true);
  };
  const open = () => setExpanded(picture.current);

  return (
    <>
      <div
        role="group"
        aria-roledescription="carrousel"
        aria-label={ui.projects}
        onKeyDown={onKeyDown}
      >
        <div
          {...stage}
          onClick={onSide}
          data-still
          className="gallery relative flex h-[calc(var(--pic-h)*1.24)] cursor-pointer items-center justify-center overflow-hidden select-none"
        >
          {/* Another shape, other screenshots: another wall */}
          <canvas key={shape} aria-hidden className="absolute inset-0 size-full" />
          <button
            ref={picture}
            type="button"
            data-picture
            aria-haspopup="dialog"
            aria-label={`${ui.seeProject} : ${projects[active].title}`}
            onClick={(e) => {
              e.stopPropagation();
              if (!dragged.current) open();
            }}
            className="focus-visible:outline-aurora relative h-(--pic-h) w-(--pic-w) cursor-pointer focus-visible:outline-4"
          >
            <ProjectFragment key={projects[active].id} id={projects[active].id} />
          </button>
        </div>

        {/* All in the same cell, as tall as the tallest: nothing moves from one to the next */}
        <div className="frame mt-4 grid">
          {projects.map((p, i) => (
            <article
              key={p.id}
              className={clsx(
                'grid content-start gap-x-12 gap-y-1 transition-[opacity,visibility] duration-300 [grid-area:1/1] md:grid-cols-[1fr_auto]',
                i === active ? 'visible opacity-100' : 'invisible opacity-0',
              )}
            >
              <div>
                <h3 className="max-w-[26ch] text-[clamp(1.75rem,1.3rem+1.7vw,3rem)] leading-[1.08] font-medium tracking-tight text-balance">
                  {p.title}
                </h3>
                <p className="sr-only">{p.stack.join(', ')}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-6">
                  <p className="text-muted">{p.kind}</p>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`${ui.seeProject} : ${p.title}`}
                    onClick={open}
                    className="inline-flex min-h-11 cursor-pointer items-center font-medium underline decoration-1 underline-offset-4 hover:decoration-2"
                  >
                    {ui.seeProject}
                  </button>
                </div>
              </div>
              <ProjectKeys stack={p.stack} />
            </article>
          ))}
        </div>

        <div className="frame mt-10 flex flex-wrap gap-x-6 md:mt-12 md:justify-center md:gap-x-9">
          {projects.map((p, i) => (
            <button
              key={p.id}
              type="button"
              aria-current={i === active || undefined}
              onClick={() => go(i)}
              className={clsx(
                'min-h-11 cursor-pointer transition-colors duration-200',
                i === active ? 'text-ink' : 'text-muted hover:text-ink',
              )}
            >
              {p.name}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="sr-only">
          {ui.project} {active + 1} sur {projects.length} : {projects[active].title}
        </p>
      </div>

      <ProjectDetail
        project={projects[active]}
        from={expanded}
        onClosed={() => setExpanded(null)}
      />
    </>
  );
}
