import { projects, ui, type Project } from '../data/content';
import useMediaQuery from '../hooks/useMediaQuery';
import clsx from '../lib/clsx';
import Chevron from './Chevron';
import ProjectKeys from './ProjectKeys';

const LINK =
  'focus-visible:outline-aurora min-h-11 cursor-pointer font-medium underline decoration-1 underline-offset-4 hover:decoration-2';
// Comes once the camera is nearly there, goes at once
const COMES =
  'pointer-events-none opacity-0 transition-opacity duration-200 group-data-in/in:pointer-events-auto group-data-in/in:opacity-100 group-data-in/in:delay-450 group-data-in/in:duration-400';

/**
 * The story of the project whose painting the camera went into (ProjectWall.tsx): all in the same place, one fades into the
 * other. At the foot of the painting, the names of all six, to go from one to another.
 */
export default function ProjectStory({
  to,
  go,
  back,
  onDetail,
}: {
  to: number | null;
  go: (i: number) => void;
  back: (fromKeyboard: boolean) => void;
  onDetail: (id: Project['id'], from: HTMLElement) => void;
}) {
  // Elsewhere, a sentence and the names of the tools: all must fit, nothing scrolls here
  const roomy = useMediaQuery('(min-width: 64rem) and (min-height: 46rem)');
  const next = ((to ?? 0) + 1) % projects.length;
  return (
    <>
      {/* Its height is BAR in lib/camera.ts. A click from the keyboard has no pointer, so detail is 0 */}
      <button
        type="button"
        onClick={(e) => back(e.detail === 0)}
        className={clsx(
          'group focus-visible:outline-aurora absolute top-2 left-[4%] z-10 -ml-2 flex min-h-11 cursor-pointer items-center pr-2 font-medium [text-shadow:0_0_12px_var(--color-coal)] lg:top-6',
          COMES,
        )}
      >
        <Chevron className="ease-out-expo rotate-180 drop-shadow-[0_0_4px_var(--color-coal)] transition-transform duration-300 group-hover:-translate-x-1 motion-reduce:transition-none" />
        {ui.allProjects}
      </button>

      <div className={clsx('wall-story flex flex-col', COMES)}>
        <div className="grid">
          {projects.map((p, i) => (
            <article
              key={p.id}
              inert={to !== i}
              className={clsx(
                'flex flex-col items-start gap-2.5 self-end transition-opacity [grid-area:1/1] lg:gap-4 lg:self-center',
                to === i ? 'opacity-100 delay-300 duration-400' : 'opacity-0 duration-200',
              )}
            >
              <h3 className="text-[clamp(1.9rem,3vw,3.25rem)] leading-[1.05] font-medium tracking-[-0.04em] text-balance [@media(max-height:37rem)]:text-[1.5rem]">
                {p.title}
              </h3>
              <p className="text-balance text-white/75">{p.context}</p>
              <p className="text-pretty">{roomy ? p.summary : p.short}</p>
              {roomy ? (
                <ProjectKeys stack={p.stack} />
              ) : (
                <p className="text-balance text-white/75 [@media(max-height:37rem)]:hidden">
                  {p.stack.join(', ')}
                </p>
              )}
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`${ui.seeProject} : ${p.title}`}
                onClick={(e) => onDetail(p.id, e.currentTarget)}
                className={LINK}
              >
                {ui.seeProject}
              </button>
            </article>
          ))}
        </div>
        <button
          type="button"
          onClick={() => go(next)}
          className={clsx(LINK, 'mt-1 self-end lg:hidden')}
        >
          {ui.nextProject} : {projects[next].name}
        </button>
      </div>

      <ul
        className={clsx('absolute inset-x-[4%] bottom-6 flex justify-between max-lg:hidden', COMES)}
      >
        {projects.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              aria-current={to === i || undefined}
              onClick={() => go(i)}
              className={clsx(
                'focus-visible:outline-aurora min-h-11 cursor-pointer text-[clamp(1.25rem,2.1vw,2.25rem)] font-medium tracking-[-0.035em] whitespace-nowrap transition-opacity duration-150 hover:opacity-100',
                to !== i && 'opacity-62',
              )}
            >
              {p.name}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
