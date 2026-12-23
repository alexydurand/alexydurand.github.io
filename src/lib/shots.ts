import type { Project } from '../data/content';

// The screenshots, one per project
const FILES = import.meta.glob<string>('../assets/projects/*.webp', { eager: true, import: 'default' }); // prettier-ignore

// And those of the missions (`shots` in content.ts)
const MISSIONS = import.meta.glob<string>('../assets/missions/*.webp', { eager: true, import: 'default' }); // prettier-ignore

// The night each project's window is open on (scene/render.sh), small on the wall, large once the camera is in it
const NIGHTS = import.meta.glob<string>('../assets/nights/*.webp', { eager: true, import: 'default' }); // prettier-ignore

export const night = (id: Project['id'], large = false) =>
  NIGHTS[`../assets/nights/${id}${large ? '-large' : ''}.webp`];

export const shot = (id: Project['id']) => FILES[`../assets/projects/${id}.webp`];

export const missionShot = (file: string) => MISSIONS[`../assets/missions/${file}.webp`];
