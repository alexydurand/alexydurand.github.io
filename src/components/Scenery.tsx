import { useCallback, useMemo, useRef, type ReactNode } from 'react';
import ShaderCanvas from './ShaderCanvas';
import useMediaQuery from '../hooks/useMediaQuery';
import { SceneryContext } from '../hooks/useScenery';
import { createWaterfall, SEASON } from '../lib/waterfall';

/**
 * The pixel-art waterfall behind Loisirs and Voyages, which scroll over it: it stays on screen all along
 * them. Above Hong Kong, which waits under the collage until Voyages fades both out.
 */
export default function Scenery({ children }: { children: ReactNode }) {
  const layer = useRef<HTMLDivElement>(null);
  const scene = useRef<ReturnType<typeof createWaterfall>>(null);
  // The season asked for, also for a scene made again (another pixel size)
  const current = useRef<number>(SEASON.winter);
  // Pixels of 3 CSS px, 2 on a phone: about as many across as in Alexy's video
  const pixel = useMediaQuery('(min-width: 768px)') ? 3 : 2;
  const create = useCallback(
    (canvas: HTMLCanvasElement) => (scene.current = createWaterfall(canvas, current.current)),
    [],
  );
  const value = useMemo(
    () => ({
      season(s: number) {
        current.current = s;
        scene.current?.season(s);
      },
      fade(opacity: number) {
        if (layer.current) layer.current.style.opacity = String(opacity);
      },
    }),
    [],
  );

  return (
    <div className="relative z-[5]">
      <div ref={layer} aria-hidden className="absolute inset-0">
        <div className="sticky top-0 h-lvh">
          <ShaderCanvas create={create} pixel={pixel} />
        </div>
        {/* Stage's black melting into the scene, slowly at first (Alexy's request, despite the no-gradient rule) */}
        <div className="from-bg via-bg/60 absolute inset-x-0 top-0 h-[55svh] bg-linear-to-b from-15% via-50% to-transparent" />
      </div>
      <SceneryContext value={value}>{children}</SceneryContext>
    </div>
  );
}
