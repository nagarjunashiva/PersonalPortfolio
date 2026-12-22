import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { foley } from '../audio/foley';
import type { PortfolioProfile, ProjectItem } from '../types/portfolio';

export interface MagneticSpotlightMarqueeProps {
  images?: string[];
  projects?: ProjectItem[];
  skillGroups: PortfolioProfile['skillGroups'];
  title?: string[];
  subtitle?: string[];
  paragraphs?: string[][];
  navEmail?: string;
  navLinks?: string;
  footerText?: string;
  reducedMotion?: boolean;
  onInspectProjects?: () => void;
}

const DEFAULT_PARAGRAPHS: string[][] = [
  [
    'AI & MODERN WORKFLOWS',
    'Prompt Engineering · AI-Assisted Coding & Debugging (Cursor, GitHub Copilot) · Structured API Workflows.',
  ],
  [
    'FRONTEND ARCHITECTURE',
    'React.js · TypeScript · JavaScript (ES6+) · Vite · Tailwind CSS · HTML5 · CSS3 · Responsive UI Systems.',
  ],
  [
    'BACKEND & DATA',
    'Python · MongoDB · RESTful APIs · Async State Management · Schema & Persistence Validation.',
  ],
  [
    'TOOLS & DEPLOYMENT',
    'Git Version Control · GitHub Collaboration · Vercel Edge Deployments · Postman Contract Testing.',
  ],
];

export function MagneticSpotlightMarquee({
  images,
  projects = [],
  skillGroups,
  title = ['TECHNICAL', 'SKILLS &', 'ARSENAL'],
  subtitle = ['REACT · TYPESCRIPT', 'AI-AUGMENTED DELIVERY'],
  paragraphs = DEFAULT_PARAGRAPHS,
  navEmail = 'nagarjunashiva5901@gmail.com',
  navLinks = 'AI Workflows, React.js, TypeScript, Vercel Edge',
  footerText = '11 LIVE PRODUCTION BUILDS · CURSOR SPOTLIGHT TO EXPLORE',
  reducedMotion = false,
  onInspectProjects,
}: MagneticSpotlightMarqueeProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [hoveredWakeIdx, setHoveredWakeIdx] = useState<number | null>(null);
  const [spotlightActive, setSpotlightActive] = useState(false);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || reducedMotion) return;

    const spotXTo = gsap.quickTo(el, '--msm-x', { duration: 0.24, ease: 'power3.out' });
    const spotYTo = gsap.quickTo(el, '--msm-y', { duration: 0.24, ease: 'power3.out' });

    const rectInit = el.getBoundingClientRect();
    el.style.setProperty('--msm-x', `${(rectInit.width * 0.5).toFixed(0)}px`);
    el.style.setProperty('--msm-y', `${(rectInit.height * 0.35).toFixed(0)}px`);

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return;
      const r = el.getBoundingClientRect();
      setSpotlightActive(true);
      spotXTo(e.clientX - r.left);
      spotYTo(e.clientY - r.top);
    };

    const onPointerLeave = () => {
      setSpotlightActive(false);
    };

    el.addEventListener('pointermove', onPointerMove, { passive: true });
    el.addEventListener('pointerleave', onPointerLeave, { passive: true });
    return () => {
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerleave', onPointerLeave);
    };
  }, [reducedMotion]);

  const handleCopyEmail = () => {
    foley.playComicPop();
    void navigator.clipboard?.writeText(navEmail);
    setCopiedEmail(true);
    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedEmail(false), 1800);
  };

  const trackCards =
    projects.length > 0
      ? projects
          .filter((p) => Boolean(p.imageUrl))
          .map((p) => ({
            id: p.id,
            title: p.title,
            stack: p.techStack.slice(0, 2).join(' · '),
            year: p.year,
            img: p.imageUrl ?? '',
          }))
      : (images ?? []).map((src, idx) => ({
          id: `img-${idx}`,
          title: `Production Build ${idx + 1}`,
          stack: 'React · TypeScript',
          year: '2026',
          img: src,
        }));

  const loopCards = [...trackCards, ...trackCards];
  const linkTags = navLinks
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <section
      ref={stageRef}
      data-blueprint="SKILLS::MAGNETIC_SPOTLIGHT_MARQUEE"
      aria-label="Magnetic Spotlight Skills Showcase"
      className={`msm-stage ${spotlightActive ? 'msm-spotlight-on' : ''}`}
    >
      {/* Dynamic Cursor Radial Spotlight Illumination Layer */}
      <div className="msm-spotlight-glow" aria-hidden="true" />
      <div className="msm-dot-overlay" aria-hidden="true" />

      {/* Top Spotlight Nav Strip (navLinks + navEmail) */}
      <div className="msm-topbar">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          {linkTags.map((tag) => (
            <span key={tag} className="msm-nav-chip">
              {tag}
            </span>
          ))}
        </div>
        <button
          type="button"
          onClick={handleCopyEmail}
          className="msm-email-btn"
          aria-label="Copy developer email from marquee header"
        >
          {copiedEmail ? 'EMAIL COPIED ✓' : navEmail}
        </button>
      </div>

      {/* Stacked Display Headline + Dual Subtitle */}
      <div className="msm-hero-row">
        <div className="msm-title-stack">
          {title.map((line) => (
            <div key={line} className="msm-title-line">
              {line}
            </div>
          ))}
        </div>

        <div className="msm-subtitle-stack">
          {subtitle.map((line, i) => (
            <span key={line} style={{ color: i === 0 ? 'var(--accent-vermilion)' : 'var(--accent-cyan)' }}>
              {line}
            </span>
          ))}
        </div>
      </div>

      {/* Interactive Wake Paragraph Rows + Grouped Technical Skill Tags */}
      <div className="msm-wake-grid">
        {paragraphs.map((block, idx) => {
          const isWoken = hoveredWakeIdx === null || hoveredWakeIdx === idx;
          const group = skillGroups[idx];
          return (
            <div
              key={block[0] ?? idx}
              className={`msm-wake-row ${hoveredWakeIdx === idx ? 'msm-wake-row-focused' : ''}`}
              style={{ opacity: isWoken ? 1 : 0.45 }}
              onMouseEnter={() => setHoveredWakeIdx(idx)}
              onMouseLeave={() => setHoveredWakeIdx(null)}
            >
              <div className="msm-wake-label">{block[0]}</div>
              <p className="msm-wake-copy">{block[1]}</p>
              {group && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '6px' }}>
                  {group.items.map((item) => (
                    <span key={item} className="comic-chip">
                      {item}
                    </span>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {skillGroups.length > paragraphs.length && (
          <div
            className={`msm-wake-row ${hoveredWakeIdx === 99 ? 'msm-wake-row-focused' : ''}`}
            style={{ opacity: hoveredWakeIdx === null || hoveredWakeIdx === 99 ? 1 : 0.45 }}
            onMouseEnter={() => setHoveredWakeIdx(99)}
            onMouseLeave={() => setHoveredWakeIdx(null)}
          >
            <div className="msm-wake-label">{skillGroups[skillGroups.length - 1]?.category}</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '4px' }}>
              {skillGroups[skillGroups.length - 1]?.items.map((item) => (
                <span key={item} className="comic-chip">
                  {item}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Continuous Seamless Horizontal Spotlight Marquee Track */}
      <div className="msm-marquee-viewport" aria-label="Deployed builds visual marquee">
        <div className={`msm-marquee-track ${reducedMotion ? 'msm-marquee-reduced' : ''}`}>
          {loopCards.map((item, idx) => (
            <button
              key={`${item.id}-${idx}`}
              type="button"
              onClick={() => {
                foley.playComicPop();
                onInspectProjects?.();
              }}
              className="msm-marquee-card"
              aria-label={`Inspect ${item.title}`}
            >
              <div className="msm-marquee-img-wrap">
                <img
                  src={item.img}
                  alt={`${item.title} build preview`}
                  loading="lazy"
                  decoding="async"
                />
              </div>
              <div className="msm-marquee-meta">
                <span className="msm-marquee-title">{item.title}</span>
                <span className="msm-marquee-stack">
                  {item.stack} · {item.year}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Footer Tracking Strip */}
      <div className="msm-footer-bar">
        <span>{footerText}</span>
        <span>{trackCards.length} PRODUCTION DEPLOYMENTS</span>
      </div>
    </section>
  );
}
