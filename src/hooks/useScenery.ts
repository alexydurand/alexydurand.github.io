import { createContext, useContext } from 'react';

export type Season = 'winter' | 'autumn' | 'summer' | 'spring' | 'night';

/** Turns the waterfall behind Loisirs and what follows (components/Scenery.tsx) to a season. */
export const SceneryContext = createContext<((season: Season) => void) | null>(null);

export default function useScenery() {
  return useContext(SceneryContext);
}
