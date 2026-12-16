import clsx from '../lib/clsx';
import { nav, person, ui } from '../data/content';
import { scrollToHash } from '../lib/scroll';

type Link = { label: string; href: string };

const FIND: Link[] = [
  { label: ui.email, href: `mailto:${person.email}` },
  { label: 'LinkedIn', href: person.linkedin },
  { label: 'GitHub', href: person.github },
  { label: ui.downloadCv, href: person.cv },
];
const INFO: Link[] = [
  { label: ui.footer.legal, href: 'mentions-legales.html' },
  { label: ui.footer.top, href: '#top' },
];

function Links({ links, className }: { links: Link[]; className?: string }) {
  return (
    <ul className={clsx('flex flex-wrap', className)}>
      {links.map(({ label, href }) => (
        <li key={label}>
          <a
            href={href}
            download={href === person.cv}
            onClick={(e) => {
              if (!href.startsWith('#')) return;
              e.preventDefault();
              scrollToHash(href);
            }}
            {...(href.startsWith('http') ? { target: '_blank', rel: 'noreferrer' } : {})}
            className="inline-flex min-h-11 items-center underline-offset-4 hover:underline"
          >
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

/** The name as wide as the page, its feet in the grass of the waterfall, or in its snow (.meadow-name in index.css). */
export default function Footer() {
  return (
    // In <main>, with the waterfall it stands on (Scenery): it would lose its role there
    <footer
      role="contentinfo"
      data-theme="dark"
      className="meadow text-ink flex flex-col pt-[clamp(8rem,24vw,24rem)] pb-3"
    >
      {/* On a phone, under the links: it is at the foot of the screen that the meadow is */}
      <p className="meadow-name max-md:order-1">
        {person.firstName} {person.lastName}
      </p>
      <nav
        aria-label={ui.footer.label}
        className="frame flex flex-wrap justify-between gap-x-12 pt-2 font-medium max-md:flex-col max-md:pb-32"
      >
        <Links links={nav} className="gap-x-[clamp(1.25rem,2vw,2rem)]" />
        <Links links={FIND} className="gap-x-[clamp(1.25rem,2vw,2rem)]" />
      </nav>
      {/* To the left: the arrow back to the top comes in the other corner */}
      <div className="frame text-small flex flex-wrap items-center gap-x-6 text-white/85 max-md:order-2 max-md:pt-3">
        <p>
          © 2026 {person.firstName} {person.lastName} · Toulouse
        </p>
        <Links links={INFO} className="gap-x-6" />
      </div>
    </footer>
  );
}
