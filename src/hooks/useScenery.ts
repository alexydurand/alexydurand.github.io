import { createContext, useContext } from 'react';

export type Season = 'winter' | 'autumn' | 'summer' | 'spring' | 'night';

/** Turns the waterfall behind Loisirs and what follows (components/Scenery.tsx) to a season; null: the hour's own. */
export const SceneryContext = createContext<((season: Season | null) => void) | null>(null);

export default function useScenery() {
  return useContext(SceneryContext);
}
