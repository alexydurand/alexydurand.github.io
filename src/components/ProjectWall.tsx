import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { projects, type Project } from '../data/content';
import useNear from '../hooks/useNear';
import { createCamera } from '../lib/camera';
import clsx from '../lib/clsx';
import { lockScroll } from '../lib/scroll';
import { night, shot } from '../lib/shots';
import ProjectDetail from './ProjectDetail';
import ProjectStory from './ProjectStory';

/** The night in full size, over the small one once it is ready: decoded at once, it held up the camera. */
function LargeNight({ id }: { id: Project['id'] }) {
  const [ready, setReady] = useState(false);
  return (
    <img
      src={night(id, true)}
      alt=""
      decoding="async"
      onLoad={(e) => e.currentTarget.decode().then(() => setReady(true))}
      className={clsx(
        'absolute inset-0 size-full object-cover transition-opacity duration-300',
        !ready && 'opacity-0',
      )}
    />
  );
}

/** A project: its screen, like a window open on a painted night, and its name in the grass. */
function Painting({ p, lit, large }: { p: Project; lit: boolean; large?: boolean }) {
  return (
    <>
      <span data-painting className="relative block aspect-3/2 overflow-hidden">
        <img
          src={night(p.id)}
          alt=""
          width={1600}
          height={900}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 size-full object-cover"
        />
        {large && <LargeNight id={p.id} />}
        <span data-window className="wall-window">
          <img
            src={shot(p.id, 'tablet')}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover object-top"
          />
        </span>
      </span>
      {/* White once pointed at, grey otherwise; nothing points on a touch screen */}
      <span
        className={clsx('wall-name', lit ? 'opacity-100' : 'opacity-62 pointer-coarse:opacity-100')}
      >
        {p.name}
      </span>
    </>
  );
}

/**
 * The projects, each a window on a painted night, two by two. A click, and the camera goes into the painting (lib/camera.ts),
 * which fills the screen, the project's story beside its window; from there, on to any other.
 */
export default function ProjectWall() {
  const wall = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const film = useRef<HTMLDivElement>(null);
  const camera = useRef<ReturnType<typeof createCamera>>(null);
  // What the dialog holds is there, and laid out (not-open:block), before it opens: on the click, it held up the camera
  const near = useNear(wall);
  const [active, setActive] = useState(0);
  // The painting the camera goes to, and all those it has been to
  const [to, setTo] = useState<number | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const [detail, setDetail] = useState<{ id: Project['id']; from: HTMLElement | null }>({
    id: projects[0].id,
    from: null,
  });

  const go = (i: number) => {
    camera.current ??= createCamera(wall.current!, dialog.current!, film.current!);
    // The large night only on arrival: on the way, it cost the camera a frame
    camera.current.go(i).then((there) => {
      if (there) setSeen((all) => (all.includes(i) ? all : [...all, i]));
    });
    setTo(i);
    setActive(i);
  };
  const back = (fromKeyboard: boolean) => {
    camera.current?.back(fromKeyboard);
    setTo(null);
  };

  useEffect(() => {
    // The skills review opens a project out of its own link, without coming back up here
    const onProject = (e: Event) =>
      setDetail((e as CustomEvent<{ id: Project['id']; from: HTMLElement }>).detail);
    // And from a project's details, one goes to a skill
    const onSkill = () => {
      camera.current?.shut();
      setTo(null);
    };
    window.addEventListener('show-project', onProject);
    window.addEventListener('show-skill', onSkill);
    return () => {
      window.removeEventListener('show-project', onProject);
      window.removeEventListener('show-skill', onSkill);
    };
  }, []);

  const onKeyDown = (e: KeyboardEvent) => {
    if (to === null) return;
    if (e.key === 'ArrowRight') go((to + 1) % projects.length);
    if (e.key === 'ArrowLeft') go((to + projects.length - 1) % projects.length);
  };

  return (
    <>
      <div className="frame mt-6">
        <div ref={wall} className="wall">
          {projects.map((p, i) => (
            <h3 key={p.id}>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={p.title}
                onPointerEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => go(i)}
                className="focus-visible:outline-aurora relative block w-full cursor-zoom-in text-left"
              >
                <Painting p={p} lit={i === active} />
              </button>
            </h3>
          ))}
        </div>
      </div>

      <dialog
        ref={dialog}
        tabIndex={-1}
        aria-label={to === null ? undefined : projects[to].title}
        data-in={to !== null || undefined}
        onKeyDown={onKeyDown}
        onCancel={(e) => {
          e.preventDefault();
          back(true);
        }}
        // The painting itself lets it through
        onClick={(e) => e.target === e.currentTarget && back(false)}
        className={clsx(
          near && 'not-open:pointer-events-none not-open:invisible not-open:block',
          'group/in text-ink fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent outline-none backdrop:bg-transparent',
        )}
      >
        <div ref={film} inert className="absolute origin-top-left">
          {near && (
            <div className="wall">
              {projects.map((p, i) => (
                <div key={p.id} data-there={i === to || undefined} className="relative">
                  <Painting p={p} lit={i === active} large={seen.includes(i)} />
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="wall-shade pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-250 group-data-in/in:opacity-100 group-data-in/in:delay-400 group-data-in/in:duration-500" />
        {near && (
          <ProjectStory
            to={to}
            go={go}
            back={back}
            onDetail={(id, from) => setDetail({ id, from })}
          />
        )}
      </dialog>

      <ProjectDetail
        project={projects.find((p) => p.id === detail.id)!}
        from={detail.from}
        onClosed={() => {
          setDetail((d) => ({ ...d, from: null }));
          // Still under it, the painting it was opened from
          if (dialog.current?.open) lockScroll(true);
        }}
      />
    </>
  );
}
