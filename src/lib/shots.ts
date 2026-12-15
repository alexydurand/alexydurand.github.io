import type { Project } from '../data/content';

// The screenshots, three per project: name-desktop, -tablet and -phone.webp, each with the shape of the picture on that
// screen (0.94, 1.86 and 1.27). Bomberman has a single one, the only picture left of it, cropped to each shape
const FILES = import.meta.glob<string>('../assets/projects/*.webp', { eager: true, import: 'default' }); // prettier-ignore

export type Shape = 'desktop' | 'tablet' | 'phone';

// The night each project's window is open on (scene/render.sh), small on the wall, large once the camera is in it
const NIGHTS = import.meta.glob<string>('../assets/nights/*.webp', { eager: true, import: 'default' }); // prettier-ignore

export const night = (id: Project['id'], large = false) =>
  NIGHTS[`../assets/nights/${id}${large ? '-large' : ''}.webp`];

export const shot = (id: Project['id'], shape: Shape) =>
  FILES[`../assets/projects/${id}-${shape}.webp`] ?? FILES[`../assets/projects/${id}.webp`];
