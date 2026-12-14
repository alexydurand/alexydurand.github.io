import type { Project } from '../data/content';
import { shot } from '../lib/shots';

/** The screenshot of a project, in the shape this screen asks for. */
export default function ProjectFragment({ id }: { id: Project['id'] }) {
  return (
    <picture className="block size-full">
      <source media="(min-width: 64rem)" srcSet={shot(id, 'desktop')} />
      <source media="(min-width: 48rem)" srcSet={shot(id, 'tablet')} />
      <img
        src={shot(id, 'phone')}
        alt=""
        width={900}
        height={708}
        loading="lazy"
        decoding="async"
        draggable={false}
        className="size-full object-cover object-top"
      />
    </picture>
  );
}
