import type { HTMLAttributes } from 'react';

export interface KineticTextLoaderProps extends HTMLAttributes<HTMLDivElement> {
  text?: string;
}

/**
 * KineticTextLoader adapted from VengeanceUI with orbiting dot and elastic L / ı glyphs.
 */
export function KineticTextLoader({
  className = '',
  text = 'Loading',
  style,
  ...props
}: KineticTextLoaderProps) {
  const letters = text.split('');

  return (
    <div
      className={`ktl-root ${className}`}
      style={{
        position: 'relative',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontWeight: 300,
        fontFamily: "'Roboto', var(--font-sans), sans-serif",
        ...style,
      }}
      {...props}
    >
      <div className="ktl-stage">
        <div className="ktl-dot" aria-hidden="true" />
        <p className="ktl-word" aria-label={text}>
          {letters.map((char, index) => {
            if (index === 0 && char.toUpperCase() === 'L') {
              return (
                <span key={index} className="ktl-glyph ktl-glyph-bounce">
                  {char}
                </span>
              );
            }

            if (index === 4 && char.toLowerCase() === 'i') {
              return (
                <span key={index} className="ktl-glyph ktl-glyph-stretch">
                  {char === 'i' ? 'ı' : char}
                </span>
              );
            }

            return (
              <span key={index} className="ktl-glyph">
                {char}
              </span>
            );
          })}
        </p>
      </div>
    </div>
  );
}

export default KineticTextLoader;
