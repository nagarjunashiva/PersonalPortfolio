import { useEffect } from 'react';

/**
 * Drives the global SVG <feTurbulence> seed at a deliberate 12fps (83ms) stepped cadence
 * ("Animated on Twos") without React re-renders. Automatically pauses when reduced motion
 * is active or the tab is backgrounded.
 */
export function useSteppedCadence(
  turbulenceRef: React.RefObject<SVGFETurbulenceElement | null>,
  enabled: boolean,
  reducedMotion: boolean
): void {
  useEffect(() => {
    if (!enabled || reducedMotion) return;

    let seed = 1;
    let lastTick = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (document.visibilityState === 'visible' && now - lastTick >= 83) {
        lastTick = now;
        seed = (seed % 16) + 1;
        if (turbulenceRef.current) {
          turbulenceRef.current.setAttribute('seed', String(seed));
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [turbulenceRef, enabled, reducedMotion]);
}
