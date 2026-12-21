import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import { KineticTextLoader } from '../components/KineticTextLoader';
import { foley } from '../audio/foley';

interface ColdOpenProps {
  onComplete: () => void;
  reducedMotion: boolean;
}

/**
 * Act I: VengeanceUI KineticTextLoader Loading Screen (~2.3s total cycle, immediately skippable).
 * Plays smoothly on page load/reload with Roboto 300 typography before sliding up into the 3D Atelier.
 */
export function ColdOpen({ onComplete, reducedMotion }: ColdOpenProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const shutterRef = useRef<HTMLDivElement | null>(null);
  const wordmarkMaskRef = useRef<HTMLDivElement | null>(null);
  const finishedRef = useRef(false);

  const finishColdOpen = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    onComplete();
  }, [onComplete]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        foley.playPaperFlick();
        finishColdOpen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finishColdOpen]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: reduce)', () => {
        const tl = gsap.timeline({ onComplete: finishColdOpen });
        tl.to(containerRef.current, { autoAlpha: 1, duration: 0.2 }).to(
          shutterRef.current,
          { autoAlpha: 0, duration: 0.3 },
          '+=0.65'
        );
      });

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        gsap.set(wordmarkMaskRef.current, { yPercent: 110 });

        const tl = gsap.timeline({ onComplete: finishColdOpen });

        tl.to(wordmarkMaskRef.current, {
          yPercent: 0,
          duration: 0.42,
          ease: 'expo.out',
        }).to(
          shutterRef.current,
          {
            yPercent: -100,
            duration: 0.52,
            ease: 'power4.inOut',
            onStart: () => foley.playPaperFlick(),
          },
          '+=1.48'
        );
      });

      return () => mm.revert();
    },
    { scope: containerRef, dependencies: [reducedMotion] }
  );

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Portfolio Introduction Sequence"
      onClick={() => {
        foley.playPaperFlick();
        finishColdOpen();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        cursor: 'pointer',
        pointerEvents: 'auto',
      }}
    >
      <div
        ref={shutterRef}
        style={{
          position: 'absolute',
          inset: 0,
          backgroundColor: 'var(--bg-void)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '22px',
          padding: '84px 24px 36px',
          overflow: 'hidden',
        }}
      >
        <KineticTextLoader text="Loading" />

        <div style={{ overflow: 'hidden', padding: '2px 4px', textAlign: 'center' }}>
          <div
            ref={wordmarkMaskRef}
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.78rem',
              fontWeight: 600,
              letterSpacing: '0.16em',
              color: 'var(--ink-muted)',
            }}
          >
            {PORTFOLIO_PROFILE.name} · {PORTFOLIO_PROFILE.birthDate} · MADURAI
          </div>
        </div>

        {/* Quiet Skip Prompt */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            foley.playPaperFlick();
            finishColdOpen();
          }}
          className="hud-pill"
          style={{
            position: 'fixed',
            bottom: 'max(18px, env(safe-area-inset-bottom))',
            right: 'max(18px, env(safe-area-inset-right))',
            zIndex: 4,
          }}
        >
          Skip intro (Space / Esc)
        </button>
      </div>
    </div>
  );
}
