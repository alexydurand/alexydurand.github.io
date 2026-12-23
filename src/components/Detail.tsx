import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from 'react';
import { ui } from '../data/content';
import { prefersReducedMotion } from '../lib/motion';
import { lockScroll } from '../lib/scroll';

// For a link of the panel that leads elsewhere: resolves once it has slid out
export type DetailHandle = { close: () => Promise<void> };

/** The panel comes in from the right, or goes back there. Resolves when done, or cut short (Chrome closes the dialog itself). */
async function slide(dialog: HTMLDialogElement, panel: HTMLElement, out: boolean) {
  if (prefersReducedMotion()) return;
  const timing: KeyframeAnimationOptions = {
    duration: out ? 260 : 450,
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    fill: 'both',
  };
  dialog.animate({ opacity: out ? [1, 0] : [0, 1] }, { ...timing, pseudoElement: '::backdrop' });
  const away = 'translateX(100%)';
  const move = panel.animate({ transform: out ? ['none', away] : [away, 'none'] }, timing);
  await move.finished.catch(() => undefined);
}

/**
 * The details of a project or of a mission: a panel that slides in from the right, over the page still in sight beside it.
 * Mounted to open; `onClosed` once it has slid out.
 */
export default function Detail({
  title,
  context,
  onClosed,
  ref,
  children,
}: {
  title: string;
  context: string;
  onClosed: () => void;
  ref?: Ref<DetailHandle>;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const closing = useRef(false);
  // The link it was opened from takes the focus back; it may show its ring if the keyboard closed the panel
  const opener = useRef<Element>(null);
  const byKeyboard = useRef(false);

  useEffect(() => {
    const el = dialog.current;
    if (!el || !panel.current || el.open) return;
    opener.current = document.activeElement;
    el.showModal();
    lockScroll(true);
    slide(el, panel.current, false);
  }, []);

  // Also when it goes on to the next mission. The dialog itself takes the focus, rather than its first link, which would
  // show its ring after a tap
  useEffect(() => {
    panel.current?.scrollTo(0, 0);
    dialog.current?.focus();
  }, [title]);

  // A finger on the dialog scrolled the page underneath on an iPhone, despite lockScroll: only the panel, when it has
  // something to scroll, may take the move (it stops at its ends: overscroll-contain)
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    const onMove = (e: TouchEvent) => {
      const box = panel.current;
      if (!box?.contains(e.target as Node) || box.scrollHeight <= box.clientHeight)
        e.preventDefault();
    };
    el.addEventListener('touchmove', onMove, { passive: false });
    return () => el.removeEventListener('touchmove', onMove);
  }, []);

  const close = async (fromKeyboard = false) => {
    const el = dialog.current;
    if (!el || !panel.current || closing.current) return;
    closing.current = true;
    byKeyboard.current = fromKeyboard;
    await slide(el, panel.current, true);
    el.close();
  };

  useImperativeHandle(ref, () => ({ close: () => close() }));

  const onClose = () => {
    // After a tap, an iPhone kept showing the ring
    const back = document.activeElement;
    if (!byKeyboard.current && back === opener.current && back instanceof HTMLElement) back.blur();
    lockScroll(false);
    onClosed();
  };

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      aria-labelledby="detail-title"
      onCancel={(e) => {
        e.preventDefault();
        close(true);
      }}
      onClose={onClose}
      // The page beside the panel
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
      className="backdrop:bg-coal/70 fixed inset-0 m-0 size-full max-h-none max-w-none overflow-hidden bg-transparent text-white outline-none"
    >
      <div
        ref={panel}
        className="bg-coal ml-auto h-full w-full max-w-[46rem] overflow-y-auto overscroll-contain"
      >
        <div className="bg-coal sticky top-0 z-10 flex h-16 items-center justify-end px-3">
          <button
            type="button"
            aria-label={ui.close}
            // A click from the keyboard has no pointer, so detail is 0
            onClick={(e) => close(e.detail === 0)}
            className="focus-visible:ring-aurora grid size-11 cursor-pointer place-items-center rounded-full transition-colors outline-none hover:bg-white/15 focus-visible:ring-2"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-5 fill-none stroke-current stroke-2"
            >
              <path d="M5 5l14 14M19 5L5 19" />
            </svg>
          </button>
        </div>
        <div className="px-gutter pb-[calc(2rem+var(--overlay))] md:px-12">
          <p className="text-white/70">{context}</p>
          <h2
            id="detail-title"
            className="mt-2 text-[clamp(1.9rem,1.4rem+1.8vw,2.75rem)] leading-[1.08] font-medium tracking-[-0.035em] text-balance"
          >
            {title}
          </h2>
          {children}
        </div>
      </div>
    </dialog>
  );
}
