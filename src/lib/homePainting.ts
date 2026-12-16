import stars from '../assets/painting/nuit-stars.json';
import starsTall from '../assets/painting/nuit-p-stars.json';
import { coat, createCover } from './cover';
import { gsap } from './gsap';
import { clamp01, prefersReducedMotion } from './motion';
import { createPainting, type Scene } from './painting';
import { RUNWAY } from './scroll';

const FILES = import.meta.glob<string>('../assets/painting/nuit*.{bin,webp}', { eager: true, query: '?url', import: 'default' }); // prettier-ignore

const noise = (u: number, v: number) =>
  Math.sin(u * 17 + v * 9) * 0.5 + Math.sin(u * 7 - v * 23) * 0.5;

// The ">" alone for a moment, then a letter at a time; the word rests once typed, long enough to be read (s)
const ALONE = 0.6;
const LETTER = 0.12;
const PROMPT = 0.45;
// How long the picture takes to be painted, and one stroke (s)
const TIME = 2.6;
const FLIGHT = 0.3;
// The upright picture is composed on this much of its height; the meadow below is for what a phone's bar covers
const FRAME = 0.75;

/** `tall`: the picture of a phone held upright. `house`: the lit house, where it starts from. */
const scene = (
  tall: boolean,
  house: [number, number],
): Omit<Scene, 'strokes' | 'picture' | 'mask'> => ({
  ground: [0.047, 0.043, 0.039],
  focus: tall ? [0.5, 0.6] : [0.6, 0.75],
  frame: tall ? FRAME : 1,
  time: TIME,
  flight: FLIGHT,
  stars: tall ? starsTall : stars,
  sky: tall ? 0.32 : 0.42,
  order: (u, v, b) =>
    clamp01(
      0.6 *
        Math.hypot((u - house[0]) * (tall ? 0.5 : 1), (v - house[1]) * (tall ? 1 / FRAME : 0.56)) +
        0.4 * b +
        0.04 * noise(u, v) +
        0.03 * Math.random(),
    ),
});

// The strokes that climb over the picture as the page scrolls, down to the black of what follows
const COATS = [
  coat('#48b592', '#34408f', '#1d4580', '#593f97', '#2f7488'),
  coat('#16265c', '#1b1c4c', '#14384f'),
  coat('#0c0b0a'),
];

/**
 * Where the picture can't run behind the status bar of a phone (Android, Safari before 26; see RUNWAY), and above it as
 * the page bounces at its top, the colour of its sky does while it is on screen, the black of the site otherwise:
 * theme-color, or the body's in Safari.
 */
const statusBar = (token: 'zenith' | 'bg') => {
  const colour = getComputedStyle(document.documentElement).getPropertyValue(`--color-${token}`);
  document.body.style.backgroundColor = colour;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colour);
};

/**
 * The home page (Hero.tsx): "> alexy" is typed, a light leaves it for the house, from where the picture is written in
 * letters, then painted; then the name, the buttons and the bar show. Nothing is pinned: as the page scrolls, strokes climb over the picture faster than it leaves.
 * `arrive`: play the arrival; otherwise all is there at once. `light`: the strokes are images (Strokes.tsx), only the stars
 * are drawn, and the picture holds still as the page moves, to leave the phone to the scroll. Returns what stops it.
 */
export function paintHome(
  root: HTMLElement,
  { tall, light, arrive }: { tall: boolean; light: boolean; arrive: boolean },
) {
  const $ = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-home="${name}"]`)!;
  const [canvas, over] = [$<HTMLCanvasElement>('canvas'), $<HTMLCanvasElement>('cover')];
  const [prompt, typed, spark, name, actions, dusk] = ['prompt', 'typed', 'spark', 'name', 'actions', 'dusk'].map($); // prettier-ignore
  const words = [...name.querySelectorAll<HTMLElement>('[data-word]')];
  const still = prefersReducedMotion();
  // What a phone's bar covers, under the screen as the browser measures it (index.css)
  const foot = () => canvas.clientHeight - $('words').offsetHeight;
  const file = (end: string) => FILES[`../assets/painting/nuit${tall ? '-p' : ''}${end}`];
  const stops: (() => void)[] = [];
  let gone = false;

  const typing = gsap.timeline();
  const ctx = gsap.context(() => {
    gsap.set([...words, actions, document.querySelector('header')], { opacity: 0 });
    // While the picture loads
    [...'alexy'].forEach((_, i) =>
      typing.set(typed, { textContent: 'alexy'.slice(0, i + 1) }, ALONE + i * LETTER),
    );
  });
  if (still || !arrive) typing.progress(1);

  async function start() {
    const house: [number, number] = tall ? [0.72, 0.56 * FRAME] : [0.69, 0.585];
    const [painting] = await Promise.all([
      createPainting(canvas, { ...scene(tall, house), strokes: file('.bin'), picture: file('.webp'), mask: file('-mask.webp') }), // prettier-ignore
      document.fonts.load('640 100px "Hanken Grotesk Variable"'),
      typing,
    ]);
    if (gone) return;
    const cover = still ? null : createCover(over, light ? [] : COATS);
    // Drawn once, then wiped, while the word is typed: the first time is slow, and it came with the first scroll
    cover?.draw(0.5, 0);
    cover?.draw(0, 0);
    const state = { t: 0, ascii: 0, shine: 0, cursor: [0.3, 0.2] };
    const aim = [0.3, 0.2];
    painting.resize(foot());
    painting.load();

    ctx.add(() => {
      const tl = gsap.timeline({ defaults: { ease: 'none' } });
      // A light comes on after the word and leaves for the house
      const box = spark.getBoundingClientRect();
      const area = canvas.getBoundingClientRect();
      const a = painting.toPicture(0, 0);
      const b = painting.toPicture(canvas.clientWidth, canvas.clientHeight);
      const x = ((house[0] - a[0]) / (b[0] - a[0])) * area.width - (box.left - area.left) - box.width / 2; // prettier-ignore
      const y = ((house[1] - a[1]) / (b[1] - a[1])) * area.height - (box.top - area.top) - box.height / 2; // prettier-ignore
      tl.fromTo(spark, { scale: 0 }, { scale: 1, opacity: 1, duration: 0.15 }, PROMPT - 0.1)
        .to(spark, { x, duration: 0.55, ease: 'power2.in' }, PROMPT + 0.05)
        .to(spark, { y, duration: 0.55, ease: 'back.in(1.6)' }, PROMPT + 0.05)
        .to(spark, { scale: 0.3, opacity: 0, duration: 0.2 }, PROMPT + 0.55)
        .to(prompt.children, { opacity: 0, duration: 0.35 }, PROMPT + 0.35)
        .to(state, { ascii: 1, duration: 1.15, ease: 'power1.in' }, PROMPT + 0.5);
      const from = PROMPT + 1.15;
      const length = TIME + FLIGHT;
      tl.to(state, { t: length, duration: length }, from).to(state, { shine: 1, duration: 2 });
      const end = from + TIME * 0.72;
      tl.set(words, { opacity: 1 }, end).from(
        words,
        { yPercent: 130, duration: 0.8, stagger: 0.06, ease: 'expo.out' },
        end,
      );
      tl.to([actions, document.querySelector('header')], { opacity: 1, duration: 0.5 }, end + 0.45);
      if (tall) {
        let sky = false;
        const follow = () => {
          const on = scrollY < canvas.clientHeight / 2;
          if (on === sky) return;
          sky = on;
          statusBar(on ? 'zenith' : 'bg');
        };
        // Once the top of the picture is painted, the last part to be
        tl.call(
          () => {
            follow();
            addEventListener('scroll', follow, { passive: true });
          },
          undefined,
          end + 0.2,
        );
        stops.push(() => {
          removeEventListener('scroll', follow);
          statusBar('bg');
        });
      }
      // A scroll, a touch or a key skips to the end; so does a page that comes back scrolled down
      const skip = () => tl.progress(1);
      if (still || !arrive || scrollY > RUNWAY) skip();
      // Every stroke left laid in one go held the first scroll up on a phone: there it only hurries
      const hurry = light ? () => tl.timeScale(5) : skip;
      const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
      events.forEach((e) => addEventListener(e, hurry, { once: true, passive: true }));
      stops.push(() => events.forEach((e) => removeEventListener(e, hurry)));
    });

    const look = (e: PointerEvent) => {
      aim[0] = e.clientX / innerWidth;
      aim[1] = e.clientY / innerHeight;
    };
    addEventListener('pointermove', look, { passive: true });

    let tallness = 1;
    let shown = -1;
    // Its own time, which stops with it
    let clock = 0;
    const draw = (_: number, delta: number) => {
      const p = clamp01((scrollY - RUNWAY) / (tallness * 0.8));
      const moving = p !== shown;
      clock += Math.min(delta, 50) / 1000;
      // Its stars come from a quarter of the way on
      if (cover && (p !== shown || p > 0.26)) cover.draw(p, clock);
      if (cover && p !== shown) {
        if (!light) dusk.style.opacity = String(clamp01(p / 0.4) * 0.8);
        // Under the strokes
        actions.inert = p > 0.4;
      }
      shown = p;
      if (p === 1 || (light && moving && state.t >= TIME + FLIGHT)) return;
      state.cursor.forEach((at, i) => (state.cursor[i] += (aim[i] - at) * 0.08));
      painting.draw(state.t, clock, { ...state, seed: house, shine: still ? 0 : state.shine });
    };
    const resized = new ResizeObserver(() => {
      tallness = canvas.clientHeight;
      shown = -1;
      painting.resize(foot());
      cover?.resize();
      if (still) draw(0, 0);
    });
    resized.observe(canvas);
    // Nothing is drawn, or even asked, once it is out of sight
    const sight = new IntersectionObserver(([entry]) => {
      gsap.ticker.remove(draw);
      if (entry.isIntersecting) gsap.ticker.add(draw);
    });
    if (!still) sight.observe(canvas);
    stops.push(() => {
      removeEventListener('pointermove', look);
      resized.disconnect();
      sight.disconnect();
      gsap.ticker.remove(draw);
    });
  }

  start().catch(() => {
    if (gone) return;
    // Without WebGL or the file: the small picture, enlarged
    ctx.revert();
    prompt.style.display = 'none';
    canvas.style.background = `url(${file('.webp')}) ${tall ? 'top' : 'center'} / cover`;
  });

  return () => {
    gone = true;
    typing.kill();
    stops.forEach((stop) => stop());
    ctx.revert();
  };
}
