import { prefersReducedMotion } from './motion';
import { lockScroll } from './scroll';

// What the camera sees of the wall: its middle, and how wide (px of the wall)
type View = [x: number, y: number, w: number];

/**
 * The way from a view to another that the eye follows best: back a little, across, then in (van Wijk and Nuij, 2003).
 * Gives the view at k (0 to 1), and how long the way is.
 */
function fly([ax, ay, aw]: View, [bx, by, bw]: View): { at: (k: number) => View; long: number } {
  const rho = 1.15;
  const [dx, dy] = [bx - ax, by - ay];
  const d = Math.hypot(dx, dy);
  if (d < 1e-3) {
    const s = Math.log(bw / aw) / rho;
    return { at: (k) => [ax, ay, aw * Math.exp(rho * k * s)], long: Math.abs(s) };
  }
  const turn = (w: number, sign: number) => {
    const b = (bw * bw - aw * aw + sign * rho ** 4 * d * d) / (2 * w * rho ** 2 * d);
    return Math.log(Math.sqrt(b * b + 1) - b);
  };
  const [r0, r1] = [turn(aw, 1), turn(bw, -1)];
  const long = (r1 - r0) / rho;
  return {
    at: (k) => {
      const r = rho * k * long + r0;
      const u = (aw / (rho ** 2 * d)) * (Math.cosh(r0) * Math.tanh(r) - Math.sinh(r0));
      return [ax + u * dx, ay + u * dy, (aw * Math.cosh(r0)) / Math.cosh(r)];
    },
    long: Math.abs(long),
  };
}

// Width over height of the projects' windows, and where one goes on a screen of W by H: left, top, width. Beside its story,
// or on a screen held upright (the same limit as .wall-story) in the middle of what the longest one leaves above it
const WINDOW = 1.86;
// The room "Retour" takes at the top of a screen held upright (ProjectStory.tsx)
const BAR = 56;
const pane = (W: number, H: number, above: number): [number, number, number] => {
  if (W < H * 1.2) {
    const wide = Math.min(W * 0.88, Math.max(W * 0.5, (above - BAR - 24) * WINDOW));
    // Too little room under "Retour" on a small phone: beside it
    if (above - BAR < wide / WINDOW) return [W * 0.96 - wide, 8, wide];
    return [(W - wide) / 2, BAR + Math.max(0, (above - BAR - wide / WINDOW) / 2), wide];
  }
  const wide = Math.min(W * 0.52, H * 0.62 * WINDOW);
  return [W * 0.04, (H - wide / WINDOW) / 2 - H * 0.04, wide];
};

const STEPS = 36;

/**
 * A camera that goes into the paintings of `wall` (ProjectWall.tsx). The wall is taller than the screen: `dialog` covers the
 * page and `film`, a copy of the wall in it, takes its place there, is moved instead, and comes back to it.
 */
export function createCamera(wall: HTMLElement, dialog: HTMLDialogElement, film: HTMLElement) {
  // The way it is on, where it is along it, and where the wall of the page is on the screen
  let at: (k: number) => View = () => [0, 0, 1];
  let move: Animation | undefined;
  let home = { x: 0, y: 0 };
  let on = 0;

  const size = () => [dialog.clientWidth, dialog.clientHeight];
  const css = ([x, y, w]: View) => {
    const [W, H] = size();
    const k = W / w;
    return `translate(${W / 2 - x * k - home.x}px, ${H / 2 - y * k - home.y}px) scale(${k})`;
  };
  const rest = (): View => {
    const [W, H] = size();
    return [W / 2 - home.x, H / 2 - home.y, W];
  };
  const set = (view: View) => {
    move?.cancel();
    move = undefined;
    at = () => view;
    film.style.transform = css(view);
  };
  /** Resolves to whether it got there: sent elsewhere on its way, it leaves from where it is. */
  const to = (view: View) => {
    const k = move?.playState === 'running' ? move.effect?.getComputedTiming().progress : 1;
    const way = fly(at(k ?? 1), view);
    set(view);
    if (prefersReducedMotion()) return Promise.resolve(true);
    at = way.at;
    move = film.animate(
      Array.from({ length: STEPS + 1 }, (_, n) => ({ transform: css(way.at(n / STEPS)) })),
      { duration: Math.min(1150, 560 + way.long * 330), easing: 'cubic-bezier(0.5, 0, 0.15, 1)' },
    );
    return move.finished.then(
      () => true,
      () => false,
    );
  };

  const place = () => {
    const { left, top, width, height } = wall.getBoundingClientRect();
    home = { x: left, y: top };
    for (const [side, n] of Object.entries({ left, top, width, height }))
      film.style.setProperty(side, `${n}px`);
  };
  /**
   * Until the painting covers the screen; its window goes beside the story meanwhile (--window, index.css). --above: the room
   * over the story.
   */
  const viewOf = (i: number): View => {
    const painting = wall.querySelectorAll('[data-painting]')[i];
    const p = painting.getBoundingClientRect();
    const own = painting.querySelector('[data-window]')!.getBoundingClientRect();
    const [W, H] = size();
    const k = Math.max(W / p.width, H / p.height) * 1.02;
    const above = dialog.querySelector('.wall-story')!.getBoundingClientRect().top;
    dialog.style.setProperty('--above', `${above}px`);
    const [left, top, wide] = pane(W, H, above);
    const x = (left - W / 2) / k + p.width / 2 - (own.left - p.left);
    const y = (top - H / 2) / k + p.height / 2 - (own.top - p.top);
    dialog.style.setProperty('--window', `translate(${x}px, ${y}px) scale(${wide / k / own.width})`); // prettier-ignore
    return [p.left - home.x + p.width / 2, p.top - home.y + p.height / 2, W / k];
  };
  /** The page goes black behind the wall, or comes back once it is nearly in its place. */
  const dim = (dark: boolean) => {
    const from = getComputedStyle(dialog).backgroundColor;
    dialog.style.backgroundColor = dark ? 'var(--color-bg)' : 'transparent';
    if (prefersReducedMotion()) return;
    const then = getComputedStyle(dialog).backgroundColor;
    dialog.animate(
      { backgroundColor: [from, then] },
      { duration: 400, delay: dark ? 0 : 330, fill: 'backwards' },
    );
  };
  const refit = () => {
    place();
    set(viewOf(on));
  };

  // A finger on it scrolled the page underneath on an iPhone, despite lockScroll (as in ProjectDetail)
  dialog.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

  const leave = () => {
    removeEventListener('resize', refit);
    wall.style.visibility = '';
    lockScroll(false);
  };
  // Chrome closes the dialog by itself on a second Escape in a row, whatever onCancel says: the wall stayed hidden
  dialog.addEventListener('close', leave);
  /** At once, without the way back. */
  const shut = () => {
    if (!dialog.open) return;
    dialog.close();
    leave();
  };
  return {
    shut,
    /** Resolves to whether it got there. */
    go(i: number) {
      on = i;
      if (!dialog.open) {
        dialog.showModal();
        // The dialog itself, rather than its first link, which would show its focus ring after a tap
        dialog.focus();
        lockScroll(true);
        place();
        set(rest());
        wall.style.visibility = 'hidden';
        addEventListener('resize', refit);
      }
      dim(true);
      return to(viewOf(i));
    },
    async back(fromKeyboard: boolean) {
      dim(false);
      if (!(await to(rest()))) return;
      shut();
      // To the last painting seen. Not after a tap: an iPhone kept its focus ring
      if (fromKeyboard) wall.querySelectorAll('button')[on].focus({ preventScroll: true });
      else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    },
  };
}
