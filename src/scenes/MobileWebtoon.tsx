import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import {
  BRAIN_HUBS,
  COFFEE_MUG_CAPTIONS,
  PORTFOLIO_PROFILE,
  PORTFOLIO_PROJECTS,
} from '../data/portfolio';
import type { HubId, ProjectItem, ThemeMode } from '../types/portfolio';
import { IconArrowLeft, IconCheck, IconCopy, IconExternal } from '../components/Icons';
import { foley } from '../audio/foley';
import { AnimatedRays } from '../components/AnimatedRays';
import { StaggeredSkillsGrid } from '../components/StaggeredSkillsGrid';

gsap.registerPlugin(ScrollTrigger, useGSAP);

interface MobileWebtoonProps {
  theme: ThemeMode;
  reducedMotion: boolean;
  deckHubRequest: { hub: HubId | null; seq: number } | null;
  onIncrementCoffee: () => number;
  onToggleTheme: () => void;
  onSelectProject: (project: ProjectItem, sourceEl: HTMLElement | null) => void;
  onOpenArsenal: (tab: 'about' | 'contact') => void;
}

export function MobileWebtoon({
  theme,
  reducedMotion,
  deckHubRequest,
  onIncrementCoffee,
  onToggleTheme,
  onSelectProject,
  onOpenArsenal,
}: MobileWebtoonProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [deckOpen, setDeckOpen] = useState(false);
  const [activeHub, setActiveHub] = useState<HubId>('projects');
  const [copied, setCopied] = useState(false);
  const [sipMessage, setSipMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!deckHubRequest) return;
    if (deckHubRequest.hub === null) {
      setDeckOpen(false);
      return;
    }
    setActiveHub(deckHubRequest.hub);
    setDeckOpen(true);
  }, [deckHubRequest]);

  useGSAP(
    () => {
      if (!rootRef.current || reducedMotion) return;
      const sections = rootRef.current.querySelectorAll('.atelier-mobile-block');
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        sections.forEach((panel) => {
          gsap.fromTo(
            panel,
            { y: 18, opacity: 0 },
            {
              y: 0,
              opacity: 1,
              duration: 0.45,
              ease: 'power3.out',
              clearProps: 'transform,opacity',
              scrollTrigger: {
                trigger: panel,
                start: 'top 92%',
                once: true,
              },
            }
          );
        });
      });

      return () => mm.revert();
    },
    { scope: rootRef, dependencies: [reducedMotion] }
  );

  const openDeckWithTransition = useCallback((hub: HubId) => {
    foley.playZoomWhoosh(false);
    setActiveHub(hub);
    setDeckOpen(true);
  }, []);

  const handleCoffeeTap = () => {
    const next = onIncrementCoffee();
    const caption = COFFEE_MUG_CAPTIONS[(next - 1) % COFFEE_MUG_CAPTIONS.length];
    setSipMessage(caption);
    window.setTimeout(() => setSipMessage(null), 2600);
  };

  const isDaylight = theme === 'daylight';

  return (
    <main
      ref={rootRef}
      data-blueprint="MOBILE::ATELIER"
      style={{
        position: 'relative',
        width: '100%',
        paddingTop: 'calc(112px + env(safe-area-inset-top))',
        paddingBottom: 'calc(38px + env(safe-area-inset-bottom))',
        paddingLeft: 'max(16px, env(safe-area-inset-left))',
        paddingRight: 'max(16px, env(safe-area-inset-right))',
        display: 'flex',
        flexDirection: 'column',
        gap: '24px',
        overflowX: 'clip',
      }}
    >
      {/* Mobile Editorial Hero (zero cartoon SVGs) */}
      <section className="atelier-mobile-block" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            color: 'var(--accent-cyan)',
          }}
        >
          <span>{PORTFOLIO_PROFILE.birthDate} · MADURAI</span>
          <span>B.E. CSE · 7.9 CGPA</span>
        </div>

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: 'clamp(2.2rem, 9vw, 3.0rem)',
            lineHeight: 0.98,
            letterSpacing: '-0.035em',
            color: 'var(--ink)',
          }}
        >
          {PORTFOLIO_PROFILE.name}
        </h1>

        <p style={{ fontSize: '0.96rem', lineHeight: 1.58, color: 'var(--ink-body)' }}>
          {PORTFOLIO_PROFILE.headline}
        </p>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '4px' }}>
          <button
            type="button"
            onClick={() => openDeckWithTransition('projects')}
            className="comic-btn comic-btn-accent"
            style={{ flex: '1 1 auto' }}
          >
            Explore Projects
          </button>
          <button
            type="button"
            onClick={() => {
              foley.playPaperFlick();
              document.getElementById('mobile-skills')?.scrollIntoView({
                behavior: reducedMotion ? 'auto' : 'smooth',
                block: 'start',
              });
            }}
            className="hud-pill"
            style={{ minHeight: '40px', padding: '0 12px' }}
          >
            Skills
          </button>
          <button
            type="button"
            onClick={handleCoffeeTap}
            className="hud-pill"
            style={{ minHeight: '40px' }}
          >
            Espresso
          </button>
          <button
            type="button"
            onClick={onToggleTheme}
            className="hud-pill"
            style={{ minHeight: '40px' }}
          >
            {isDaylight ? '2 AM' : 'Day'}
          </button>
        </div>

        {sipMessage && (
          <div
            role="status"
            className="comic-panel"
            style={{
              padding: '10px 12px',
              borderColor: 'var(--accent-vermilion)',
              backgroundColor: 'var(--bg-elevated)',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.76rem',
              color: 'var(--ink)',
            }}
          >
            {sipMessage}
          </div>
        )}
      </section>

      {/* Non-Home Sections Wrapper with AnimatedRays Backdrop */}
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          borderRadius: '10px',
          padding: '18px 14px',
          border: '1px solid var(--panel-stroke)',
          backgroundColor: 'var(--bg-paper)',
          display: 'flex',
          flexDirection: 'column',
          gap: '22px',
        }}
      >
        <AnimatedRays theme={theme} opacity={0.34} />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', gap: '22px' }}>
      {/* Philosophy Manifesto Section */}
      <section
        className="atelier-mobile-block"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          paddingBottom: '14px',
          borderBottom: '1px solid var(--panel-stroke)',
        }}
      >
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
          PHILOSOPHY · DESIGN / DEVELOP
        </span>
        <p style={{ fontSize: '0.92rem', lineHeight: 1.58, color: 'var(--ink)' }}>
          {PORTFOLIO_PROFILE.philosophy}
        </p>
      </section>

      {/* Featured Work Archive — 5 Live Builds */}
      <section
        className="atelier-mobile-block"
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
              FEATURED WORK ARCHIVE · {PORTFOLIO_PROJECTS.length} BUILDS
            </span>
            <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.25rem' }}>
              Projects that define craft & code
            </h2>
          </div>
          <button
            type="button"
            onClick={() => openDeckWithTransition('philosophy')}
            className="hud-link"
            style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--accent-cyan)' }}
          >
            All sections
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            gap: '12px',
            overflowX: 'auto',
            scrollSnapType: 'x mandatory',
            paddingBottom: '6px',
            WebkitOverflowScrolling: 'touch',
          }}
        >
          {PORTFOLIO_PROJECTS.map((proj) => (
            <article
              key={proj.id}
              className="comic-panel"
              style={{
                minWidth: '84%',
                scrollSnapAlign: 'start',
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '12px',
              }}
            >
              <div>
                {proj.imageUrl && (
                  <div style={{ marginBottom: '10px', borderRadius: '5px', overflow: 'hidden', border: '1px solid var(--panel-stroke)', aspectRatio: '16 / 9' }}>
                    <img
                      src={proj.imageUrl}
                      alt={`${proj.title} preview`}
                      style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center', display: 'block' }}
                    />
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>
                  <span>{proj.subtitle}</span>
                  <span>{proj.year}</span>
                </div>
                <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.3rem', marginTop: '6px' }}>
                  {proj.title}
                </h3>
                <p style={{ marginTop: '6px', fontSize: '0.88rem', lineHeight: 1.5, color: 'var(--ink-body)' }}>
                  {proj.tagline}
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  foley.playPaperFlick();
                  onSelectProject(proj, e.currentTarget.closest('article'));
                }}
                className="comic-btn"
                style={{ width: '100%' }}
              >
                Inspect Case Study
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* What I Do & Scroll-Driven Staggered Skills Grid */}
      <section
        id="mobile-skills"
        className="atelier-mobile-block"
        style={{
          paddingTop: '18px',
          borderTop: '1px solid var(--panel-stroke)',
          display: 'flex',
          flexDirection: 'column',
          gap: '14px',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
            ABOUT · WHAT I DO
          </span>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '8px' }}>
            {PORTFOLIO_PROFILE.services.map((srv) => (
              <div key={srv.numeral} className="comic-panel" style={{ padding: '10px 12px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                  {srv.numeral} · {srv.title}
                </span>
                <p style={{ fontSize: '0.82rem', lineHeight: 1.45, color: 'var(--ink-body)', marginTop: '3px' }}>
                  {srv.description}
                </p>
              </div>
            ))}
          </div>
        </div>
        <StaggeredSkillsGrid compact reducedMotion={reducedMotion} />
      </section>

      {/* Experience, Quote & Get In Touch Footer */}
      <section
        className="atelier-mobile-block"
        style={{
          paddingTop: '18px',
          borderTop: '1px solid var(--panel-stroke)',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
        }}
      >
        <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.25rem' }}>
          Get In Touch · Open to Work
        </h2>
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--ink-muted)', lineHeight: 1.5 }}>
          {PORTFOLIO_PROFILE.quote.text} — {PORTFOLIO_PROFILE.quote.author}
        </p>
        {PORTFOLIO_PROFILE.experience.map((exp) => (
          <div key={exp.role} style={{ paddingBottom: '10px', borderBottom: '1px solid var(--panel-stroke)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
              <strong style={{ fontSize: '0.96rem' }}>{exp.role}</strong>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>{exp.period}</span>
            </div>
            <p style={{ fontSize: '0.85rem', color: 'var(--ink-muted)', marginTop: '4px' }}>{exp.points[0]}</p>
          </div>
        ))}
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px' }}>
          <button
            type="button"
            onClick={() => {
              foley.playComicPop();
              void navigator.clipboard?.writeText(PORTFOLIO_PROFILE.email);
              setCopied(true);
              window.setTimeout(() => setCopied(false), 2000);
            }}
            className="comic-btn comic-btn-cyan"
            style={{ flex: 1 }}
          >
            {copied ? <IconCheck /> : <IconCopy />}
            <span>{copied ? 'Email copied' : 'Copy email'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenArsenal('contact')}
            className="comic-btn"
          >
            Full Contact
          </button>
        </div>

        {/* Aligned Channels Grid below Get In Touch */}
        <div style={{ marginTop: '6px' }}>
          <span
            style={{
              display: 'block',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.68rem',
              fontWeight: 700,
              color: 'var(--accent-vermilion)',
              marginBottom: '8px',
            }}
          >
            CHANNELS
          </span>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
              gap: '8px',
            }}
          >
            {PORTFOLIO_PROFILE.socials.map((soc) => (
              <a
                key={soc.label}
                href={soc.href}
                target="_blank"
                rel="noreferrer"
                className="comic-panel"
                style={{
                  padding: '10px 12px',
                  backgroundColor: 'var(--bg-void)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '4px',
                  textDecoration: 'none',
                  color: 'var(--ink)',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.86rem' }}>
                    {soc.label}
                  </span>
                  <IconExternal width={13} height={13} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    color: 'var(--ink-muted)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {soc.handle}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
        </div>
      </div>

      {/* Swipeable Multi-Branch Deck Overlay */}
      {deckOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Project Archive Storyboard Deck"
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 78,
            backgroundColor: 'var(--bg-void)',
            display: 'flex',
            flexDirection: 'column',
            paddingTop: 'calc(16px + env(safe-area-inset-top))',
            paddingBottom: 'calc(18px + env(safe-area-inset-bottom))',
            height: '100dvh',
            overflow: 'hidden',
          }}
        >
          <AnimatedRays theme={theme} opacity={0.38} />
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', padding: '0 14px 12px', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  foley.playZoomWhoosh(true);
                  setDeckOpen(false);
                }}
                className="comic-btn comic-btn-accent"
                style={{ minHeight: '36px', padding: '4px 12px' }}
              >
                <IconArrowLeft width={14} height={14} />
                <span>Studio</span>
              </button>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                Swipe deck · Project Archive
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(6, minmax(0, 1fr))', gap: '4px' }}>
              {BRAIN_HUBS.map((hub) => {
                const shortLabel: Record<HubId, string> = {
                  projects: 'Set I',
                  'projects-ii': 'Set II',
                  philosophy: 'Craft',
                  skills: 'Skills',
                  about: 'About',
                  contact: 'Contact',
                };
                return (
                  <button
                    key={hub.id}
                    type="button"
                    onClick={() => {
                      foley.playMechanicalClick();
                      setActiveHub(hub.id);
                    }}
                    className="hud-pill"
                    style={{
                      width: '100%',
                      justifyContent: 'center',
                      padding: '6px 2px',
                      fontSize: '0.62rem',
                      backgroundColor: activeHub === hub.id ? 'var(--accent-cyan)' : 'var(--bg-paper)',
                      color: activeHub === hub.id ? 'var(--accent-cyan-ink)' : 'var(--ink)',
                      borderColor: activeHub === hub.id ? 'transparent' : 'var(--panel-stroke)',
                    }}
                  >
                    {shortLabel[hub.id]}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            style={{
              position: 'relative',
              zIndex: 1,
              flex: 1,
              display: 'flex',
              alignItems: 'center',
              gap: '14px',
              overflowX: 'auto',
              scrollSnapType: 'x mandatory',
              padding: '10px 14px',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {activeHub === 'skills' ? (
              <div
                className="comic-panel"
                style={{
                  minWidth: '88%',
                  scrollSnapAlign: 'center',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                    TECHNICAL ARSENAL
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.45rem', lineHeight: 1.08, marginTop: '6px' }}>
                    Skills &amp; Engineering Stack
                  </h2>
                  <p style={{ color: 'var(--ink-body)', marginTop: '10px', fontSize: '0.92rem', lineHeight: 1.55 }}>
                    AI workflows (Gemini / OpenAI, prompt engineering, RAG), React, TypeScript, Node.js, MongoDB, PostgreSQL &amp; Vercel delivery.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    foley.playComicPop();
                    setDeckOpen(false);
                    window.setTimeout(() => {
                      document.getElementById('mobile-skills')?.scrollIntoView({
                        behavior: reducedMotion ? 'auto' : 'smooth',
                        block: 'start',
                      });
                    }, 80);
                  }}
                  className="comic-btn comic-btn-accent"
                >
                  Open Skills Section -&gt;
                </button>
              </div>
            ) : activeHub === 'contact' || activeHub === 'about' || activeHub === 'philosophy' ? (
              <div
                className="comic-panel"
                style={{
                  minWidth: '88%',
                  scrollSnapAlign: 'center',
                  padding: '20px',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '14px',
                }}
              >
                <div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                    {activeHub === 'philosophy' ? 'PHILOSOPHY' : activeHub === 'about' ? 'ABOUT & SKILLS' : 'GET IN TOUCH'}
                  </span>
                  <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.45rem', lineHeight: 1.08, marginTop: '6px' }}>
                    {activeHub === 'philosophy'
                      ? 'Every pixel serves a purpose.'
                      : activeHub === 'about'
                        ? 'Crafting at the intersection of design & engineering'
                        : "Let's build something great"}
                  </h2>
                  <p style={{ color: 'var(--ink-body)', marginTop: '10px', fontSize: '0.92rem', lineHeight: 1.55 }}>
                    {activeHub === 'philosophy' ? PORTFOLIO_PROFILE.philosophy : PORTFOLIO_PROFILE.bio[0]}
                  </p>
                  <p style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--accent-cyan)', marginTop: '10px' }}>
                    {PORTFOLIO_PROFILE.education.degree} · {PORTFOLIO_PROFILE.education.score}
                  </p>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      foley.playComicPop();
                      void navigator.clipboard?.writeText(PORTFOLIO_PROFILE.email);
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 2000);
                    }}
                    className="comic-btn comic-btn-cyan"
                  >
                    {copied ? <IconCheck /> : <IconCopy />}
                    <span>{copied ? 'Email copied' : PORTFOLIO_PROFILE.email}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      foley.playPaperFlick();
                      onOpenArsenal('about');
                    }}
                    className="comic-btn"
                  >
                    Full Skills & Resume
                  </button>
                </div>
              </div>
            ) : (
              PORTFOLIO_PROJECTS.filter((p) =>
                activeHub === 'projects-ii' ? p.hub === 'projects-ii' : p.hub === 'projects'
              ).map((proj) => (
                <article
                  key={proj.id}
                  data-flip-id={`case-${proj.id}`}
                  className="comic-panel"
                  style={{
                    minWidth: '88%',
                    scrollSnapAlign: 'center',
                    padding: '18px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '14px',
                    backgroundColor: 'var(--bg-paper)',
                  }}
                >
                  <div>
                    {proj.imageUrl && (
                      <div style={{ marginBottom: '10px', borderRadius: '5px', overflow: 'hidden', border: '1px solid var(--panel-stroke)', aspectRatio: '16 / 9' }}>
                        <img
                          src={proj.imageUrl}
                          alt={`${proj.title} preview`}
                          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top center', display: 'block' }}
                        />
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', color: 'var(--ink-muted)' }}>
                        {proj.year}
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-cyan)' }}>
                        {proj.durationOrStack}
                      </span>
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.5rem', marginTop: '10px', lineHeight: 1.08 }}>
                      {proj.title}
                    </h3>
                    <p style={{ marginTop: '8px', color: 'var(--ink)', fontSize: '0.95rem', lineHeight: 1.4 }}>
                      {proj.tagline}
                    </p>
                    <p style={{ marginTop: '8px', color: 'var(--ink-body)', fontSize: '0.85rem', lineHeight: 1.45 }}>
                      {proj.summary}
                    </p>
                    {proj.metrics[0] && (
                      <div
                        style={{
                          marginTop: '12px',
                          paddingTop: '10px',
                          borderTop: '1px solid var(--panel-stroke)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.75rem',
                        }}
                      >
                        <span style={{ color: 'var(--ink-muted)' }}>{proj.metrics[0].label}</span>
                        <span style={{ color: 'var(--ink)', fontWeight: 700 }}>{proj.metrics[0].value}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '12px' }}>
                      {proj.techStack.map((t) => (
                        <span
                          key={t}
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.72rem',
                            color: 'var(--ink-muted)',
                            backgroundColor: 'var(--bg-void)',
                            padding: '3px 8px',
                            borderRadius: '4px',
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      foley.playPaperFlick();
                      onSelectProject(proj, e.currentTarget.closest('article'));
                    }}
                    className="comic-btn comic-btn-accent"
                  >
                    Open Case Study
                  </button>
                </article>
              ))
            )}
          </div>
        </div>
      )}
    </main>
  );
}
