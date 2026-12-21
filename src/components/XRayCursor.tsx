import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import type { RoomHoverInfo } from '../types/portfolio';

interface XRayCursorProps {
  hoverInfo: RoomHoverInfo | null;
  enabled: boolean;
  reducedMotion: boolean;
}

/**
 * Lightweight hover label tag for 3D room props without any stylized cursor ring/reticle.
 * Uses the system's standard pointer while showing `[ ENTER MIND ]` / prop hints on hover.
 */
export function XRayCursor({ hoverInfo, enabled, reducedMotion }: XRayCursorProps) {
  const tagRef = useRef<HTMLDivElement | null>(null);
  const [finePointer, setFinePointer] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const sync = () => setFinePointer(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!enabled || !finePointer || !tagRef.current) return;

    const el = tagRef.current;
    const xTo = reducedMotion
      ? (v: number) => gsap.set(el, { x: v })
      : gsap.quickTo(el, 'x', { duration: 0.12, ease: 'power3.out' });
    const yTo = reducedMotion
      ? (v: number) => gsap.set(el, { y: v })
      : gsap.quickTo(el, 'y', { duration: 0.12, ease: 'power3.out' });

    const clampPos = (cx: number, cy: number) => {
      xTo(Math.min(window.innerWidth - 190, Math.max(12, cx + 14)));
      yTo(Math.min(window.innerHeight - 64, Math.max(12, cy + 16)));
    };

    if (hoverInfo) {
      clampPos(hoverInfo.screenX, hoverInfo.screenY);
    }

    const handleMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      clampPos(e.clientX, e.clientY);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    return () => {
      window.removeEventListener('pointermove', handleMove);
    };
  }, [enabled, finePointer, reducedMotion, hoverInfo]);

  if (!enabled || !finePointer || !hoverInfo?.target) return null;

  const isHead = hoverInfo.target === 'head';

  return (
    <div
      ref={tagRef}
      aria-hidden="true"
      className="comic-panel"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        pointerEvents: 'none',
        zIndex: 70,
        whiteSpace: 'nowrap',
        padding: '4px 8px',
        backgroundColor: isHead ? 'var(--accent-cyan)' : 'var(--bg-void)',
        color: isHead ? 'var(--accent-cyan-ink)' : 'var(--ink)',
        borderColor: isHead ? 'var(--shadow-color)' : 'var(--accent-cyan)',
        fontFamily: 'var(--font-mono)',
        fontSize: '0.68rem',
        fontWeight: 700,
        letterSpacing: '0.06em',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: '1px',
      }}
    >
      <span>{hoverInfo.label}</span>
      {hoverInfo.hint && (
        <span
          style={{
            fontSize: '0.6rem',
            opacity: 0.85,
            fontWeight: 500,
          }}
        >
          {hoverInfo.hint}
        </span>
      )}
    </div>
  );
}
