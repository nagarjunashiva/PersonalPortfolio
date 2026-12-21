import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import type { ThemeMode } from '../types/portfolio';

export interface AnimatedRaysProps {
  className?: string;
  theme?: ThemeMode;
  opacity?: number;
  children?: ReactNode;
}

/**
 * Ambient diagonal light-rays backdrop inspired by VengeanceUI's AnimatedRays,
 * tuned to Obsidian (2 AM) and Daylight Atelier palettes without external CSS deps.
 */
export function AnimatedRays({
  className = '',
  theme,
  opacity,
  children,
}: AnimatedRaysProps) {
  const [isDark, setIsDark] = useState<boolean>(() => {
    if (theme) return theme !== 'daylight';
    if (typeof document === 'undefined') return true;
    return (
      document.documentElement.dataset.theme !== 'daylight' &&
      !document.documentElement.classList.contains('light')
    );
  });

  useEffect(() => {
    if (theme) {
      setIsDark(theme !== 'daylight');
      return;
    }
    const sync = () => {
      setIsDark(document.documentElement.dataset.theme !== 'daylight');
    };
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme', 'class'],
    });
    return () => observer.disconnect();
  }, [theme]);

  const stripeColor = isDark ? '#000000' : '#ffffff';
  const stripes = `repeating-linear-gradient(
    100deg,
    ${stripeColor} 0%,
    ${stripeColor} 7%,
    transparent 10%,
    transparent 12%,
    ${stripeColor} 16%
  )`;
  const rainbow = `repeating-linear-gradient(
    100deg,
    #60a5fa 10%,
    #e879f9 15%,
    #60a5fa 20%,
    #5eead4 25%,
    #60a5fa 30%
  )`;

  const layerOpacity = opacity ?? (isDark ? 0.48 : 0.36);

  return (
    <div
      aria-hidden={!children}
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: '-10px',
          backgroundImage: `${stripes}, ${rainbow}`,
          backgroundSize: '300%, 200%',
          backgroundPosition: '50% 50%, 50% 50%',
          filter: isDark
            ? `blur(10px) opacity(${Math.round(layerOpacity * 100)}%) saturate(185%)`
            : `blur(10px) opacity(${Math.round(layerOpacity * 100)}%) invert(100%)`,
          maskImage: 'radial-gradient(ellipse at 100% 0%, black 40%, transparent 72%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 100% 0%, black 40%, transparent 72%)',
          willChange: 'transform',
        }}
      >
        <div
          className="animate-aurora-bg"
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `${stripes}, ${rainbow}`,
            backgroundSize: '200%, 100%',
            mixBlendMode: 'difference',
          }}
        />
      </div>

      {children && (
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            width: '100%',
            height: '100%',
            pointerEvents: 'auto',
          }}
        >
          {children}
        </div>
      )}
    </div>
  );
}

export default AnimatedRays;
