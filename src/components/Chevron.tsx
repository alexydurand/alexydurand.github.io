import clsx from '../lib/clsx';

/** The bare ">" that stands for the 3D keys on phones (Mes loisirs, Écrivez-moi, back to top). The caller turns it. */
export default function Chevron({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={clsx('size-8 shrink-0', className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
    >
      <path d="m8 4 8 8-8 8" />
    </svg>
  );
}
