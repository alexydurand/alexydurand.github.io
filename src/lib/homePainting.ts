import { coat, createCover } from './cover';
import { gsap } from './gsap';
import { HOUR, NIGHT } from './hour';
import { clamp01, prefersReducedMotion } from './motion';
import { createPainting, type Scene } from './painting';

const FILES = import.meta.glob<string>('../assets/painting/{soir,nuit}*', { eager: true, query: '?url', import: 'default' }); // prettier-ignore

const noise = (u: number, v: number) =>
  Math.sin(u * 17 + v * 9) * 0.5 + Math.sin(u * 7 - v * 23) * 0.5;

// The word rests a moment once typed (s)
const PROMPT = 0.2;
// The name drawn in the painting (Soir), the cream of --color-dusk-paper
const INK = [1, 0.965, 0.88];

/** The picture of the hour; `tall`, that of a phone held upright. `house`: the lit house, where the night starts from. */
function scene(
  tall: boolean,
  house: [number, number],
): Omit<Scene, 'strokes' | 'picture' | 'mask'> {
  if (!NIGHT)
    // Broad level sweeps, from the top of the sky down to the grass
    return {
      ground: [0.969, 0.827, 0.69],
      focus: tall ? [0.55, 0.7] : [0.64, 0.7],
      time: 2.4,
      flight: 0.3,
      order: (u, v, b) => {
        const row = Math.floor(v * 9);
        const across = row % 2 ? 1 - u : u;
        return Math.min(1, ((row + across) / 9) * 0.62 + b * 0.36 + 0.02 * Math.random());
      },
    };
  // A light flies to the house; from there the picture is written in letters, then painted
  return {
    ground: [0.047, 0.043, 0.039],
    focus: tall ? [0.5, 0.6] : [0.6, 0.75],
    time: 2.6,
    flight: 0.3,
    order: (u, v, b) =>
      clamp01(
        0.6 * Math.hypot((u - house[0]) * (tall ? 0.5 : 1), (v - house[1]) * (tall ? 1 : 0.56)) +
          0.4 * b +
          0.04 * noise(u, v) +
          0.03 * Math.random(),
      ),
  };
}

// The strokes that climb over the picture as the page scrolls, down to the black of what follows; at night, with stars
const COATS = NIGHT
  ? [
      coat('#48b592', '#34408f', '#1d4580', '#593f97', '#2f7488'),
      coat('#16265c', '#1b1c4c', '#14384f'),
      coat('#0c0b0a'),
      { ...coat('#f4e9c8'), dabs: 70 },
    ]
  : [
      coat('#c93b22', '#f28f68', '#7a5fa8', '#ffcf7c', '#b9789a'),
      coat('#4d2350', '#6d2c4f', '#33245c'),
      coat('#0c0b0a'),
    ];

/**
 * The home page (Hero.tsx): "> alexy" is typed, the picture is painted out of it, then the name, the buttons and the
 * bar show. Nothing is pinned: as the page scrolls, strokes climb over the picture faster than it leaves.
 * `arrive`: play the arrival; otherwise all is there at once. Returns what stops it.
 */
export function paintHome(root: HTMLElement, tall: boolean, arrive: boolean) {
  const $ = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`[data-home="${name}"]`)!;
  const [canvas, over] = [$<HTMLCanvasElement>('canvas'), $<HTMLCanvasElement>('cover')];
  const [prompt, typed, spark, name, actions, dusk] = ['prompt', 'typed', 'spark', 'name', 'actions', 'dusk'].map($); // prettier-ignore
  const words = [...name.querySelectorAll<HTMLElement>('[data-word]')];
  const still = prefersReducedMotion();
  const file = (end: string) => FILES[`../assets/painting/${HOUR}${tall ? '-p' : ''}${end}`];
  const stops: (() => void)[] = [];
  let gone = false;

  const typing = gsap.timeline();
  const ctx = gsap.context(() => {
    gsap.set([...words, actions, document.querySelector('header')], { opacity: 0 });
    // At once, a letter every 60 ms, while the picture loads
    [...'alexy'].forEach((_, i) =>
      typing.set(typed, { textContent: 'alexy'.slice(0, i + 1) }, 0.1 + i * 0.06),
    );
  });
  if (still || !arrive) typing.progress(1);

  async function start() {
    const house: [number, number] = tall ? [0.72, 0.56] : [0.69, 0.585];
    const plan = scene(tall, house);
    const [painting] = await Promise.all([
      createPainting(canvas, { ...plan, strokes: file('.bin'), picture: file('.webp'), mask: file('-mask.webp') }), // prettier-ignore
      document.fonts.load('640 100px "Hanken Grotesk Variable"'),
      typing,
    ]);
    if (gone) return;
    const cover = still ? null : createCover(over, COATS);
    const state = { t: 0, ascii: 0, nameY: 0, nameOn: 0, cursor: [0.3, 0.2] };
    const aim = [0.3, 0.2];

    /** The evening's name is drawn by the canvas, behind the poppies, where the h1 is. */
    const drawName = () => {
      const k = canvas.width / canvas.clientWidth;
      const sheet = new OffscreenCanvas(canvas.width, canvas.height);
      const c = sheet.getContext('2d')!;
      c.fillRect(0, 0, sheet.width, sheet.height);
      c.fillStyle = '#fff';
      const size = parseFloat(getComputedStyle(name).fontSize) * k;
      c.font = `640 ${size}px "Hanken Grotesk Variable"`;
      // The page may be scrolled already
      const box = canvas.getBoundingClientRect();
      const range = document.createRange();
      for (const word of words) {
        const r = word.getBoundingClientRect();
        const y = (r.top - box.top + r.height * 0.5) * k + size * 0.31;
        // Letter by letter, where the page has them: not every browser spaces the letters of a canvas
        const text = word.firstChild as Text;
        [...text.data].forEach((letter, i) => {
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          c.fillText(letter, (range.getBoundingClientRect().left - box.left) * k, y);
        });
      }
      painting.setName(sheet);
    };
    const fit = () => {
      painting.resize();
      if (!NIGHT) drawName();
    };
    fit();
    painting.load();
    // Where the landscape starts to be written from
    const seed = NIGHT
      ? house
      : painting.toPicture(canvas.clientWidth / 2, canvas.clientHeight / 2);

    ctx.add(() => {
      const tl = gsap.timeline({ defaults: { ease: 'none' } });
      let from = PROMPT;
      if (NIGHT) {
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
        from = PROMPT + 1.15;
      } else tl.to(prompt, { opacity: 0, duration: 0.3 }, PROMPT);
      const length = plan.time + plan.flight;
      tl.to(state, { t: length, duration: length }, from);
      const end = from + plan.time * 0.72;
      if (NIGHT)
        tl.set(words, { opacity: 1 }, end).from(
          words,
          { yPercent: 130, duration: 0.8, stagger: 0.06, ease: 'expo.out' },
          end,
        );
      else
        tl.set(state, { nameOn: 1 }, end).fromTo(
          state,
          { nameY: 0.62 },
          { nameY: 0, duration: 1.2, ease: 'expo.out' },
          end,
        );
      // What the bar takes its colour from when the name passes under it (Header.tsx); the canvas covers it by now
      if (!NIGHT) tl.call(() => (root.style.backgroundColor = 'var(--color-dusk)'), undefined, end);
      tl.to([actions, document.querySelector('header')], { opacity: 1, duration: 0.5 }, end + 0.45);
      // A scroll, a touch or a key skips to the end; so does a page that comes back scrolled down
      const skip = () => tl.progress(1);
      if (still || !arrive || scrollY > 0) skip();
      const events = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
      events.forEach((e) => addEventListener(e, skip, { once: true, passive: true }));
      stops.push(() => events.forEach((e) => removeEventListener(e, skip)));
    });

    const look = (e: PointerEvent) => {
      aim[0] = e.clientX / innerWidth;
      aim[1] = e.clientY / innerHeight;
    };
    addEventListener('pointermove', look, { passive: true });

    let run = 1;
    let shown = -1;
    let odd = false;
    const draw = (clock: number) => {
      const p = clamp01(scrollY / run);
      if (cover && p !== shown) {
        cover.draw(p);
        if (NIGHT) dusk.style.opacity = String(clamp01(p / 0.4) * 0.8);
        // Under the strokes
        actions.inert = p > 0.4;
      }
      shown = p;
      if (p === 1) return;
      // Once painted, only the wind moves: every other frame is enough
      odd = !odd;
      if (cover && state.t >= plan.time + plan.flight && state.nameY === 0 && odd) return;
      state.cursor.forEach((at, i) => (state.cursor[i] += (aim[i] - at) * 0.08));
      painting.draw(state.t, clock, { ...state, seed, ink: INK });
    };
    const resized = new ResizeObserver(() => {
      run = canvas.clientHeight * 0.8;
      shown = -1;
      fit();
      cover?.resize();
      if (still) draw(0);
    });
    resized.observe(canvas);
    if (!still) gsap.ticker.add(draw);
    stops.push(() => {
      removeEventListener('pointermove', look);
      resized.disconnect();
      gsap.ticker.remove(draw);
    });
  }

  start().catch(() => {
    if (gone) return;
    // Without WebGL or the file: the small picture, enlarged, and the name as text
    ctx.revert();
    prompt.style.display = 'none';
    name.style.opacity = '1';
    canvas.style.background = `url(${file('.webp')}) center / cover`;
  });

  return () => {
    gone = true;
    typing.kill();
    stops.forEach((stop) => stop());
    ctx.revert();
  };
}
