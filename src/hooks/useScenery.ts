import { createContext, useContext } from 'react';

/** Reaches the waterfall behind Loisirs and Voyages (components/Scenery.tsx). */
export type Scenery = {
  /** Turns it to this season (SEASON in lib/waterfall.ts). */
  season: (season: number) => void;
  /** Sets its opacity: Voyages fades it out with the collage, onto the Hong Kong flight. */
  fade: (opacity: number) => void;
};

export const SceneryContext = createContext<Scenery | null>(null);

export default function useScenery() {
  return useContext(SceneryContext);
}
