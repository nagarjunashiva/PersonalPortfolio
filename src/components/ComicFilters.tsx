import { useRef } from 'react';
import { useSteppedCadence } from '../hooks/useSteppedCadence';

interface ComicFiltersProps {
  reducedMotion: boolean;
  active: boolean;
}

export function ComicFilters({ reducedMotion, active }: ComicFiltersProps) {
  const turbulenceRef = useRef<SVGFETurbulenceElement | null>(null);
  useSteppedCadence(turbulenceRef, active, reducedMotion);

  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden', pointerEvents: 'none' }}
    >
      <defs>
        <filter id="comic-line-boil" x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence
            ref={turbulenceRef}
            type="fractalNoise"
            baseFrequency="0.022"
            numOctaves="1"
            seed="1"
            result="noise"
          />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.75" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}
