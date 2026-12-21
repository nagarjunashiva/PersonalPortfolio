import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { Flip } from 'gsap/Flip';
import { useGSAP } from '@gsap/react';
import type { ProjectItem, ThemeMode } from '../types/portfolio';
import { PORTFOLIO_PROJECTS } from '../data/portfolio';
import { AnimatedRays } from './AnimatedRays';
import { IconArrowLeft, IconClose, IconExternal } from './Icons';
import { foley } from '../audio/foley';

interface CaseStudyModalProps {
  project: ProjectItem;
  flipSourceRect: DOMRect | null;
  theme: ThemeMode;
  reducedMotion: boolean;
  onClose: () => void;
  onSwitchProject: (next: ProjectItem) => void;
}

function InteractiveCaseStage({
  project,
}: {
  project: ProjectItem;
  theme: ThemeMode;
  reducedMotion: boolean;
}) {
  if (project.imageUrl) {
    return (
      <div
        style={{
          width: '100%',
          aspectRatio: '16 / 9',
          maxHeight: '240px',
          flexShrink: 0,
          borderRadius: '6px',
          border: '1px solid var(--panel-stroke)',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-paper)',
        }}
      >
        <img
          src={project.imageUrl}
          alt={`${project.title} live interface preview`}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition: 'top center',
            display: 'block',
          }}
        />
      </div>
    );
  }

  return null;
}

export function CaseStudyModal({
  project,
  flipSourceRect,
  theme,
  reducedMotion,
  onClose,
  onSwitchProject,
}: CaseStudyModalProps) {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);

  const currentIndex = PORTFOLIO_PROJECTS.findIndex((p) => p.id === project.id);
  const prevProject =
    PORTFOLIO_PROJECTS[(currentIndex - 1 + PORTFOLIO_PROJECTS.length) % PORTFOLIO_PROJECTS.length];
  const nextProject = PORTFOLIO_PROJECTS[(currentIndex + 1) % PORTFOLIO_PROJECTS.length];

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(
        {
          reduceMotion: '(prefers-reduced-motion: reduce)',
          normal: '(prefers-reduced-motion: no-preference)',
        },
        (context) => {
          const panel = panelRef.current;
          const backdrop = backdropRef.current;
          if (!panel || !backdrop) return;

          const isReduced = reducedMotion || Boolean(context.conditions?.reduceMotion);
          if (isReduced) {
            gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2 });
            return;
          }

          gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.26, ease: 'power2.out' });

          if (flipSourceRect && flipSourceRect.width > 0 && flipSourceRect.height > 0) {
            const targetRect = panel.getBoundingClientRect();
            const dx = flipSourceRect.left + flipSourceRect.width / 2 - (targetRect.left + targetRect.width / 2);
            const dy = flipSourceRect.top + flipSourceRect.height / 2 - (targetRect.top + targetRect.height / 2);
            const sx = Math.max(0.18, flipSourceRect.width / targetRect.width);
            const sy = Math.max(0.18, flipSourceRect.height / targetRect.height);

            gsap.set(panel, { x: dx, y: dy, scaleX: sx, scaleY: sy });
            const firstState = Flip.getState(panel);
            gsap.set(panel, { clearProps: 'transform' });

            Flip.from(firstState, {
              duration: 0.48,
              ease: 'power4.out',
              scale: true,
              clearProps: 'transform,opacity',
            });
          } else {
            gsap.fromTo(
              panel,
              { scale: 0.94, y: 18, autoAlpha: 0 },
              { scale: 1, y: 0, autoAlpha: 1, duration: 0.34, ease: 'power3.out' }
            );
          }
        }
      );

      return () => mm.revert();
    },
    { scope: backdropRef, dependencies: [project.id, flipSourceRect, reducedMotion] }
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      ref={backdropRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="case-study-title"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        backgroundColor: 'rgba(7, 8, 11, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding:
          'max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left))',
      }}
    >
      <AnimatedRays theme={theme} opacity={0.38} />
      <article
        ref={panelRef}
        data-flip-id={`case-${project.id}`}
        onClick={(e) => e.stopPropagation()}
        className="comic-panel"
        style={{
          position: 'relative',
          zIndex: 1,
          width: '100%',
          maxWidth: '840px',
          maxHeight: '90dvh',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          backgroundColor: 'var(--bg-void)',
          padding: 'clamp(18px, 2.5vw, 28px)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        {/* Header Bar */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            borderBottom: '1px solid var(--panel-stroke)',
            paddingBottom: '12px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.74rem',
                fontWeight: 700,
                color: project.accentToken === 'cyan' ? 'var(--accent-cyan)' : 'var(--accent-vermilion)',
              }}
            >
              {project.subtitle} · {project.year}
            </span>
            {project.isStarterTemplate && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                (Sample showcase entry)
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              foley.playMechanicalClick();
              onClose();
            }}
            className="hud-pill"
            aria-label="Close case study"
          >
            <IconClose width={14} height={14} />
            <span>Close</span>
          </button>
        </div>

        {/* Title & Editorial Lead */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <h2
            id="case-study-title"
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: 'clamp(1.85rem, 4vw, 2.75rem)',
              lineHeight: 1.02,
              letterSpacing: '-0.03em',
            }}
          >
            {project.title}
          </h2>
          <p style={{ fontSize: '1.06rem', maxWidth: '64ch', color: 'var(--ink-body)', lineHeight: 1.62 }}>
            {project.summary}
          </p>
        </div>

        {/* Interactive Stage */}
        <InteractiveCaseStage project={project} theme={theme} reducedMotion={reducedMotion} />

        {/* Metrics & Specs Strip (hairline divider, no nested card boxes) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
            gap: '16px',
            paddingTop: '14px',
            paddingBottom: '14px',
            borderTop: '1px solid var(--panel-stroke)',
            borderBottom: '1px solid var(--panel-stroke)',
          }}
        >
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>Role</div>
            <div style={{ fontWeight: 700, marginTop: '2px' }}>{project.role}</div>
          </div>
          {project.metrics.map((m) => (
            <div key={m.label}>
              <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)' }}>{m.label}</div>
              <div
                className="tabular-nums"
                style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.2rem', marginTop: '2px' }}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>

        {/* Editorial Reading Columns (62ch comfortable measure, high-contrast body tone) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap: '28px',
          }}
        >
          <div style={{ maxWidth: '60ch' }}>
            <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-vermilion)', fontWeight: 700, marginBottom: '8px' }}>
              The Friction
            </h3>
            <p style={{ fontSize: '1rem', lineHeight: 1.65, color: 'var(--ink-body)' }}>
              {project.challenge}
            </p>
          </div>

          <div style={{ maxWidth: '60ch' }}>
            <h3 style={{ fontSize: '0.9rem', color: 'var(--accent-cyan)', fontWeight: 700, marginBottom: '8px' }}>
              Engineering & Cut
            </h3>
            <p style={{ fontSize: '1rem', lineHeight: 1.65, color: 'var(--ink-body)' }}>
              {project.execution}
            </p>
          </div>
        </div>

        {/* Clean Specimen Definition Row (no repeated bordered pills inside document) */}
        <dl
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            paddingTop: '14px',
            borderTop: '1px solid var(--panel-stroke)',
          }}
        >
          <div>
            <dt style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              Stack
            </dt>
            <dd style={{ marginTop: '4px', fontSize: '0.92rem', color: 'var(--ink)', fontWeight: 600 }}>
              {project.techStack.join(' · ')}
            </dd>
          </div>
          <div>
            <dt style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              Deliverables
            </dt>
            <dd style={{ marginTop: '4px', fontSize: '0.92rem', color: 'var(--ink-body)' }}>
              {project.deliverables.join(' · ')}
            </dd>
          </div>
        </dl>

        {/* Footer Links & Next/Prev Navigation */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
            borderTop: '1px solid var(--panel-stroke)',
            paddingTop: '16px',
          }}
        >
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {project.links.map((link) => {
              const isExternal = /^https?:\/\//i.test(link.href);
              return (
                <a
                  key={link.label}
                  href={link.href}
                  target={isExternal ? '_blank' : undefined}
                  rel={isExternal ? 'noreferrer' : undefined}
                  onClick={(e) => {
                    if (!isExternal) e.preventDefault();
                    foley.playMechanicalClick();
                  }}
                  className="comic-btn comic-btn-accent"
                >
                  <span>{link.label}</span>
                  <IconExternal />
                </a>
              );
            })}
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                foley.playPaperFlick();
                onSwitchProject(prevProject);
              }}
              className="hud-pill"
            >
              <IconArrowLeft width={14} height={14} />
              <span>Previous</span>
            </button>
            <button
              type="button"
              onClick={() => {
                foley.playPaperFlick();
                onSwitchProject(nextProject);
              }}
              className="comic-btn comic-btn-cyan"
              style={{ minHeight: '36px', padding: '4px 12px' }}
            >
              <span>Next Project</span>
            </button>
          </div>
        </div>
      </article>
    </div>
  );
}
