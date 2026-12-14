import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import clsx from '../lib/clsx';
import { nav, person, ui } from '../data/content';
import { lockScroll, scrollToHash } from '../lib/scroll';

/** True when a line of this element's own text passes through the point. */
function textAt(el: Element, x: number, y: number) {
  for (const node of el.childNodes) {
    if (node.nodeType !== Node.TEXT_NODE || !node.textContent?.trim()) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    for (const r of range.getClientRects()) {
      if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return true;
    }
  }
  return false;
}

/**
 * True when one of the bar's own words (name, links, "Menu") can't be read where it is: page text
 * lies under it, or a picture, or a card too close to the colour of the words (black card, dark text).
 */
function unreadable(header: HTMLElement, lightText: boolean) {
  // Still sliding back in after hiding: test the words where they are about to rest
  const slide = header.getBoundingClientRect().top;
  for (const word of header.querySelectorAll<HTMLElement>('[data-word]')) {
    const box = word.getBoundingClientRect();
    if (!box.width) continue;
    for (let x = box.left + 4; x < box.right; x += 20) {
      for (const y of [box.top - slide + box.height * 0.3, box.top - slide + box.height * 0.7]) {
        // From the top down, as far as the first thing that hides the rest
        for (const el of document.elementsFromPoint(x, y)) {
          if (header.contains(el)) continue;
          if (textAt(el, x, y)) return true;
          const wide = el.getBoundingClientRect().width >= window.innerWidth - 1;
          if (el.matches('img, canvas, video')) {
            if (wide) break;
            return true;
          }
          const [r, g, b, a = 1] =
            getComputedStyle(el)
              .backgroundColor.match(/[\d.]+/g)
              ?.map(Number) ?? [];
          if (r === undefined || a < 0.5) continue;
          // A full-width band is what the colour of the words already follows
          if (!wide && 0.2126 * r + 0.7152 * g + 0.0722 * b < 110 !== lightText) return true;
          break;
        }
      }
    }
  }
  return false;
}

/**
 * Colour of the full-width band under the bar (a section, a Loisirs row), not of a card inside it,
 * and whether it is dark enough to need light text. Read just above the bar's bottom edge: that is
 * where the bar meets the page, so the two must match there.
 */
function bandUnder(header: HTMLElement) {
  const y = (header.firstElementChild?.getBoundingClientRect().height ?? 64) - 2;
  let el: Element | null =
    document.elementsFromPoint(window.innerWidth / 2, y).find((e) => !header.contains(e)) ?? null;
  for (; el; el = el.parentElement) {
    const bg = getComputedStyle(el).backgroundColor;
    const [r, g, b, a = 1] = bg.match(/[\d.]+/g)?.map(Number) ?? [];
    if (a > 0 && r !== undefined && el.getBoundingClientRect().width >= window.innerWidth - 1) {
      return { bg, light: 0.2126 * r + 0.7152 * g + 0.0722 * b < 110 };
    }
  }
  return null;
}

export default function Header() {
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [dark, setDark] = useState(false);
  // Background taken from the band under the bar, while its words can't be read
  const [band, setBand] = useState<{ bg: string; light: boolean } | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  // Hide while scrolling down, show again when scrolling up.
  // The bar is transparent, its text dark over sections marked data-theme="light". While its words
  // can't be read (see unreadable) it takes the colour of the band below, so it still blends in.
  useEffect(() => {
    let last = window.scrollY;
    let down = false;
    let lightText = false;
    let pending = 0;
    const check = () => {
      pending = 0;
      const header = bar.current?.parentElement;
      // Hidden while scrolling down: nothing to read, skip the hit-testing
      if (!header || down) return;
      const below = document
        .elementsFromPoint(window.innerWidth / 2, (bar.current?.offsetHeight ?? 64) / 2)
        // The first one that belongs to a themed section: the intro's empty wrapper lies over the home page
        .find((el) => !header.contains(el) && el.closest('[data-theme]'));
      // Light words on the dark page, dark ones over what stays light (home page, skills review)
      lightText = below?.closest('[data-theme]')?.getAttribute('data-theme') !== 'light';
      setDark(lightText);
      setBand(unreadable(header, lightText) ? bandUnder(header) : null);
    };
    const onScroll = () => {
      const y = window.scrollY;
      down = y > last && y > 240;
      setHidden(down);
      last = y;
      // Hidden: nothing to colour. The hit-testing below is most of what scrolling costs on this page
      if (down) return;
      // At most every 80 ms: the test hit-tests a few dozen points
      if (!pending) pending = window.setTimeout(check, 80);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(pending);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Mobile menu: lock scroll, close on Escape, keep focus inside
  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    const links = panel.current?.querySelectorAll<HTMLElement>('a, button');
    links?.[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
      if (e.key === 'Tab' && links?.length) {
        const first = links[0];
        const last = links[links.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          toggle.current?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          toggle.current?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      lockScroll(false);
    };
  }, [open]);

  const go = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    e.preventDefault();
    setOpen(false);
    // Restart scrolling first: while the menu is open it is stopped and would ignore the jump
    lockScroll(false);
    scrollToHash(href);
  };

  const slide = clsx(
    'ease-out-expo fixed inset-x-0 top-0 z-50 duration-500 motion-reduce:transition-none',
    // Past the status bar of an iPhone too, where the page shows (RUNWAY)
    hidden && !open && '-translate-y-[calc(100%+var(--runway))]',
  );
  const full = band && !open && !hidden;

  return (
    <>
      {/* The bar's colour, an element of its own that leaves the page with it: Safari on iPhone carries the colour of a bar
        at the top of the screen up behind the clock, and kept it there once the bar was clear again */}
      <div
        aria-hidden
        style={full ? ({ '--band': band.bg } as CSSProperties) : undefined}
        className={clsx(
          slide,
          'pointer-events-none h-16 bg-(--band) transition-[translate,background-color,display] transition-discrete md:h-20 starting:bg-transparent',
          !full && 'hidden',
        )}
      />
      {/* On phones only its words are there (visible), not the box: Safari on iPhone looks for a fixed element in the
          middle of the top edge and, once it has found one, even clear, trades the blur behind the clock for a flat colour */}
      <header className={clsx(slide, 'transition-[translate] max-md:invisible')}>
        <div
          ref={bar}
          className={clsx(
            'frame relative z-10 flex h-16 items-center justify-between transition-colors duration-300 md:h-20',
            open || (band ? band.light : dark) ? 'text-white' : 'text-coal',
          )}
        >
          <a
            href="#top"
            onClick={(e) => go(e, '#top')}
            className="text-body visible -mx-2 px-2 py-3 font-medium tracking-tight"
          >
            <span data-word>
              {person.firstName} {person.lastName}
            </span>
          </a>

          <div className="visible -mr-2 flex items-center gap-1 lg:mr-0">
            <nav aria-label={ui.mainNav} className="hidden lg:mr-3 lg:block">
              <ul className="flex items-center gap-3">
                {nav.map((item) => (
                  <li key={item.href}>
                    <a
                      href={item.href}
                      onClick={(e) => go(e, item.href)}
                      className="group text-body relative block px-3 py-3"
                    >
                      <span data-word>{item.label}</span>
                      <span
                        aria-hidden
                        className="ease-out-expo absolute inset-x-3 bottom-2 h-0.5 origin-right scale-x-0 bg-current transition-transform duration-300 group-hover:origin-left group-hover:scale-x-100"
                      />
                    </a>
                  </li>
                ))}
                {/* The CV, one more word of the bar */}
                <li>
                  <a href={person.cv} download className="group text-body relative block px-3 py-3">
                    <span data-word>CV</span>
                    <span
                      aria-hidden
                      className="ease-out-expo absolute inset-x-3 bottom-2 h-0.5 origin-right scale-x-0 bg-current transition-transform duration-300 group-hover:origin-left group-hover:scale-x-100"
                    />
                  </a>
                </li>
              </ul>
            </nav>

            <button
              ref={toggle}
              type="button"
              className="text-body min-h-11 px-2 font-medium lg:hidden"
              aria-expanded={open}
              aria-controls="menu-mobile"
              onClick={() => setOpen((v) => !v)}
            >
              <span data-word>{open ? ui.close : ui.menu}</span>
            </button>
          </div>
        </div>

        <div
          id="menu-mobile"
          ref={panel}
          hidden={!open}
          className="bg-coal visible fixed inset-0 touch-none pt-24 text-white lg:hidden"
        >
          <nav aria-label={ui.menu} className="frame flex h-full flex-col justify-between pb-10">
            <ul>
              {nav.map((item, i) => (
                <li key={item.href} style={{ animationDelay: `${i * 60}ms` }} className="menu-item">
                  <a
                    href={item.href}
                    onClick={(e) => go(e, item.href)}
                    className="display active:text-aurora block py-1.5 text-[min(11vw,6.5svh)]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <a
              href={person.cv}
              download
              className="text-lead text-coal block rounded-lg bg-white px-5 py-4 text-center"
            >
              {ui.downloadCv}
            </a>
          </nav>
        </div>
      </header>
    </>
  );
}
