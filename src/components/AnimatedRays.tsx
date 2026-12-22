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
 * tuned for Obsidian (2 AM) and Daylight Atelier palettes using pure GPU
 * transform-only compositing (zero per-frame blur or background-position repaints).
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

  const layerOpacity = opacity ?? (isDark ? 0.44 : 0.3);

  const raysGradient = isDark
    ? 'repeating-linear-gradient(108deg, rgba(96, 165, 250, 0.22) 0%, rgba(232, 121, 249, 0.16) 9%, rgba(11, 12, 16, 0) 16%, rgba(94, 234, 212, 0.2) 24%, rgba(255, 59, 29, 0.11) 31%, rgba(11, 12, 16, 0) 38%)'
    : 'repeating-linear-gradient(108deg, rgba(27, 92, 255, 0.16) 0%, rgba(224, 47, 20, 0.11) 11%, rgba(243, 240, 232, 0) 20%, rgba(27, 92, 255, 0.13) 29%, rgba(243, 240, 232, 0) 38%)';

  return (
    <div
      aria-hidden={!children}
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        overflow: 'hidden',
        contain: 'strict',
        pointerEvents: 'none',
        zIndex: 0,
      }}
    >
      {/* Pure transform-animated compositor sheet fading toward bottom-left */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: layerOpacity,
          maskImage: 'radial-gradient(ellipse at 85% 8%, black 28%, transparent 74%)',
          WebkitMaskImage: 'radial-gradient(ellipse at 85% 8%, black 28%, transparent 74%)',
          pointerEvents: 'none',
        }}
      >
        <div
          className="animate-aurora-bg"
          style={{
            position: 'absolute',
            top: '-18%',
            left: '-22%',
            width: '150%',
            height: '136%',
            backgroundImage: raysGradient,
            willChange: 'transform',
            transform: 'translate3d(0, 0, 0)',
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
