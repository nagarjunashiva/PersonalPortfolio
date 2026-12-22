import { useRef, useState } from 'react';
import type { ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import { foley } from '../audio/foley';
import {
  IconBrain,
  IconCode,
  IconDatabase,
  IconShield,
  IconSparkAI,
  IconTerminal,
} from './Icons';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface SkillTileSpec {
  name: string;
  pillar: string;
  detail: string;
  accent: 'vermilion' | 'cyan';
  iconKind: 'ai' | 'code' | 'data' | 'ops' | 'terminal';
}

const STAGGERED_SKILL_TILES: SkillTileSpec[] = [
  { name: 'Prompt Eng.', pillar: 'AI Workflows', detail: 'Rapid iteration & AI-assisted logic', accent: 'vermilion', iconKind: 'ai' },
  { name: 'Cursor AI', pillar: 'AI Workflows', detail: 'Prototyping, refactoring & debugging', accent: 'cyan', iconKind: 'ai' },
  { name: 'React.js', pillar: 'Frontend', detail: 'Component state & scalable UI', accent: 'cyan', iconKind: 'code' },
  { name: 'TypeScript', pillar: 'Frontend', detail: 'Strict typed web applications', accent: 'vermilion', iconKind: 'code' },
  { name: 'Python', pillar: 'Backend', detail: 'Backend scripting & logic', accent: 'cyan', iconKind: 'terminal' },
  { name: 'MongoDB', pillar: 'Backend', detail: 'Document schemas & data storage', accent: 'vermilion', iconKind: 'data' },
  { name: 'Git & GitHub', pillar: 'Deployment', detail: 'Version control & source repositories', accent: 'cyan', iconKind: 'ops' },
  { name: 'GitHub Copilot', pillar: 'AI Workflows', detail: 'AI-assisted pair programming', accent: 'cyan', iconKind: 'ai' },
  { name: 'JavaScript ES6+', pillar: 'Frontend', detail: 'Interactive DOM & async fetching', accent: 'vermilion', iconKind: 'code' },
  { name: 'Tailwind CSS', pillar: 'Frontend', detail: 'Clean responsive styling', accent: 'cyan', iconKind: 'code' },
  { name: 'RESTful APIs', pillar: 'Backend', detail: 'API contracts & live data sync', accent: 'vermilion', iconKind: 'data' },
  { name: 'Async Fetch', pillar: 'Backend', detail: 'Optimized asynchronous data loading', accent: 'cyan', iconKind: 'data' },
  { name: 'Vercel', pillar: 'Deployment', detail: 'Full lifecycle production deploys', accent: 'vermilion', iconKind: 'ops' },
  { name: 'Vite', pillar: 'Frontend', detail: 'Fast frontend build pipeline', accent: 'cyan', iconKind: 'code' },
  { name: 'HTML5', pillar: 'Frontend', detail: 'Semantic accessible document markup', accent: 'vermilion', iconKind: 'code' },
  { name: 'CSS3', pillar: 'Frontend', detail: 'Modern layout grids & animations', accent: 'cyan', iconKind: 'code' },
  { name: 'Postman', pillar: 'Tools', detail: 'API testing & payload validation', accent: 'vermilion', iconKind: 'terminal' },
  { name: 'Responsive UI', pillar: 'Frontend', detail: 'Tested across desktop & mobile screens', accent: 'cyan', iconKind: 'code' },
];

interface PillarVisualMeta {
  shortTitle: string;
  accentToken: 'cyan' | 'vermilion';
  icon: ReactNode;
}

const PILLAR_META: PillarVisualMeta[] = [
  { shortTitle: 'AI Workflows', accentToken: 'vermilion', icon: <IconSparkAI width={18} height={18} /> },
  { shortTitle: 'Frontend', accentToken: 'cyan', icon: <IconCode width={18} height={18} /> },
  { shortTitle: 'Backend', accentToken: 'cyan', icon: <IconDatabase width={18} height={18} /> },
  { shortTitle: 'Deploy', accentToken: 'vermilion', icon: <IconShield width={18} height={18} /> },
];

function renderTileIcon(kind: SkillTileSpec['iconKind']) {
  switch (kind) {
    case 'ai':
      return <IconSparkAI width={20} height={20} />;
    case 'code':
      return <IconCode width={20} height={20} />;
    case 'data':
      return <IconDatabase width={20} height={20} />;
    case 'ops':
      return <IconShield width={20} height={20} />;
    case 'terminal':
    default:
      return <IconTerminal width={20} height={20} />;
  }
}

export interface StaggeredSkillsGridProps {
  centerText?: string;
  inModal?: boolean;
  reducedMotion?: boolean;
  compact?: boolean;
}

export function StaggeredSkillsGrid({
  centerText = 'SKILLS',
  inModal = false,
  reducedMotion = false,
  compact = false,
}: StaggeredSkillsGridProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const gridFullRef = useRef<HTMLDivElement | null>(null);
  const [activeBento, setActiveBento] = useState<number>(0);
  const [activeTileIdx, setActiveTileIdx] = useState<number | null>(null);

  useGSAP(
    () => {
      if (!rootRef.current || reducedMotion) return;

      const mm = gsap.matchMedia();
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        if (textRef.current) {
          const chars = textRef.current.querySelectorAll('.char');
          gsap.fromTo(
            chars,
            { y: 12, opacity: inModal ? 0.9 : 0 },
            {
              y: 0,
              opacity: 1,
              stagger: { each: 0.02, from: 'center' },
              duration: 0.28,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
            }
          );
        }

        if (gridFullRef.current) {
          const items = Array.from(gridFullRef.current.querySelectorAll<HTMLElement>('.staggered-item'));
          const colCount = compact || window.innerWidth <= 900 ? 3 : 7;
          const middleCol = Math.floor(colCount / 2);

          items.forEach((el) => {
            const rawCol = Number(el.dataset.col ?? '0');
            const delayFactor = Math.abs((rawCol % colCount) - middleCol) * (inModal ? 0.015 : 0.035);
            gsap.fromTo(
              el,
              { y: 14, opacity: inModal ? 0.88 : 0 },
              {
                y: 0,
                opacity: 1,
                duration: 0.3,
                delay: inModal ? delayFactor : delayFactor,
                ease: 'power3.out',
                clearProps: 'transform,opacity',
                scrollTrigger: inModal
                  ? undefined
                  : {
                      trigger: gridFullRef.current,
                      start: 'top 95%',
                      once: true,
                    },
              }
            );
          });
        }
      });

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [inModal, reducedMotion, compact] }
  );

  // Build 21-slot matrix matching the StaggeredGrid layout (16 = center col-3..5 Row 3 Bento Group)
  const slots: Array<{ slotIdx: number; tileIdx: number } | 'BENTO_GROUP'> = [];
  let tileCursor = 0;
  for (let i = 0; i < 21; i++) {
    if (i === 16) {
      slots.push('BENTO_GROUP');
    } else if (i === 17 || i === 18) {
      continue;
    } else {
      slots.push({ slotIdx: i, tileIdx: tileCursor++ });
    }
  }

  return (
    <section
      ref={rootRef}
      data-blueprint="SKILLS::STAGGERED"
      aria-label="Technical Skills Staggered Grid and Core Pillars"
      className="staggered-skills-wrap"
    >
      {/* Center-Out Split Character Display Heading */}
      <div ref={textRef} className="staggered-skills-headline" aria-label={centerText}>
        {centerText.split('').map((char, idx) => (
          <span key={idx} className="char inline-block" style={{ display: 'inline-block' }}>
            {char === ' ' ? '\u00A0' : char}
          </span>
        ))}
      </div>

      {/* Staggered 7-Col Skill Matrix + Central Expandable 4-Pillar Bento */}
      <div
        ref={gridFullRef}
        className="staggered-skills-grid"
        style={
          compact
            ? {
                gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                gridTemplateRows: 'auto',
              }
            : undefined
        }
      >
        {slots.map((entry) => {
          if (entry === 'BENTO_GROUP') {
            return (
              <div
                key="bento-group"
                data-col={2}
                className="staggered-item staggered-bento-group"
                role="tablist"
                aria-label="Core Technical Skill Pillars"
              >
                {PORTFOLIO_PROFILE.skillGroups.map((group, idx) => {
                  const isActive = activeBento === idx;
                  const meta = PILLAR_META[idx] ?? {
                    shortTitle: group.category.split(' ')[0],
                    accentToken: 'cyan',
                    icon: <IconBrain width={18} height={18} />,
                  };
                  const accentColor =
                    meta.accentToken === 'cyan' ? 'var(--accent-cyan)' : 'var(--accent-vermilion)';

                  return (
                    <button
                      key={group.category}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      data-active={isActive ? 'true' : 'false'}
                      className="staggered-bento-slice"
                      style={{ width: isActive ? '55%' : '15%' }}
                      onMouseEnter={() => setActiveBento(idx)}
                      onFocus={() => setActiveBento(idx)}
                      onClick={() => {
                        foley.playMechanicalClick();
                        setActiveBento(idx);
                      }}
                    >
                      {/* Halftone comic accent bar & subtle corner grid pattern */}
                      <div
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          inset: 0,
                          opacity: isActive ? 0.16 : 0.06,
                          backgroundImage: 'radial-gradient(var(--ink) 1px, transparent 1px)',
                          backgroundSize: '8px 8px',
                          pointerEvents: 'none',
                        }}
                      />

                      {/* Expanded Active State Content */}
                      <div
                        style={{
                          position: isActive ? 'relative' : 'absolute',
                          inset: 0,
                          padding: '12px 14px',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          gap: '8px',
                          opacity: isActive ? 1 : 0,
                          pointerEvents: isActive ? 'auto' : 'none',
                          transition: 'opacity 280ms var(--ease-out)',
                        }}
                      >
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                          <span
                            style={{
                              fontFamily: 'var(--font-display)',
                              fontWeight: 800,
                              fontSize: '0.96rem',
                              color: 'var(--ink)',
                              lineHeight: 1.15,
                            }}
                          >
                            {group.category}
                          </span>
                          <span style={{ color: accentColor, flexShrink: 0 }}>{meta.icon}</span>
                        </div>

                        <p
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.72rem',
                            lineHeight: 1.48,
                            color: 'var(--ink-body)',
                          }}
                        >
                          {group.items.join(' · ')}
                        </p>
                      </div>

                      {/* Collapsed Slice Header */}
                      {!isActive && (
                        <div
                          style={{
                            position: 'absolute',
                            inset: 0,
                            padding: '8px 6px',
                            display: 'flex',
                            flexDirection: compact ? 'row' : 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '8px',
                            color: 'var(--ink-muted)',
                          }}
                        >
                          <span style={{ color: accentColor }}>{meta.icon}</span>
                          <span
                            style={{
                              fontFamily: 'var(--font-mono)',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              letterSpacing: '0.04em',
                              textAlign: 'center',
                            }}
                          >
                            {meta.shortTitle}
                          </span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            );
          }

          const spec = STAGGERED_SKILL_TILES[entry.tileIdx % STAGGERED_SKILL_TILES.length];
          const accentVar =
            spec.accent === 'cyan' ? 'var(--accent-cyan)' : 'var(--accent-vermilion)';

          return (
            <div
              key={`tile-${entry.slotIdx}`}
              data-col={entry.slotIdx % 7}
              data-open={activeTileIdx === entry.slotIdx ? 'true' : 'false'}
              role="button"
              tabIndex={0}
              aria-pressed={activeTileIdx === entry.slotIdx}
              aria-label={`${spec.name} — ${spec.pillar}: ${spec.detail}`}
              className="staggered-item staggered-skill-tile"
              onClick={() => {
                foley.playMechanicalClick();
                setActiveTileIdx((prev) => (prev === entry.slotIdx ? null : entry.slotIdx));
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setActiveTileIdx((prev) => (prev === entry.slotIdx ? null : entry.slotIdx));
                }
              }}
            >
              <span style={{ color: accentVar }}>{renderTileIcon(spec.iconKind)}</span>
              <span
                style={{
                  marginTop: '8px',
                  fontFamily: 'var(--font-display)',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                  color: 'var(--ink)',
                  textAlign: 'center',
                  lineHeight: 1.15,
                }}
              >
                {spec.name}
              </span>
              <span
                style={{
                  marginTop: '3px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.64rem',
                  color: 'var(--ink-muted)',
                }}
              >
                {spec.pillar}
              </span>

              {/* Hover Reveal Comic Plate */}
              <div
                className="staggered-skill-tile-hover"
                style={{ borderTopColor: accentVar }}
              >
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.64rem',
                    fontWeight: 700,
                    color: accentVar,
                  }}
                >
                  {spec.pillar}
                </span>
                <span
                  style={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: '0.73rem',
                    fontWeight: 600,
                    color: 'var(--ink)',
                    lineHeight: 1.25,
                  }}
                >
                  {spec.detail}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
