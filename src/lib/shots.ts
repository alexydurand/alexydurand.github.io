import type { Project } from '../data/content';

// The screenshots, three per project: name-desktop, -tablet and -phone.webp, each with the shape of the picture on that
// screen (0.94, 1.86 and 1.27). Bomberman has a single one, the only picture left of it, cropped to each shape
const FILES = import.meta.glob<string>('../assets/projects/*.webp', { eager: true, import: 'default' }); // prettier-ignore

export type Shape = 'desktop' | 'tablet' | 'phone';

export const shot = (id: Project['id'], shape: Shape) =>
  FILES[`../assets/projects/${id}-${shape}.webp`] ?? FILES[`../assets/projects/${id}.webp`];
