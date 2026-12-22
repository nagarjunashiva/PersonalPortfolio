import { foley } from '../audio/foley';
import { AnimatedRays } from '../components/AnimatedRays';
import { StaggeredSkillsGrid } from '../components/StaggeredSkillsGrid';
import { IconArrowLeft, IconExternal } from '../components/Icons';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import type { HubId, ThemeMode } from '../types/portfolio';

interface SkillsSectionProps {
  theme: ThemeMode;
  reducedMotion: boolean;
  onExitToRoom: () => void;
  onNavigateHub: (hub: HubId) => void;
  onOpenContact: () => void;
}

export function SkillsSection({
  theme,
  reducedMotion,
  onExitToRoom,
  onNavigateHub,
  onOpenContact,
}: SkillsSectionProps) {
  return (
    <section
      aria-label="Skills and Technical Capabilities"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 52,
        backgroundColor: 'var(--bg-void)',
        overflowY: 'auto',
        overflowX: 'hidden',
      }}
    >
      <AnimatedRays theme={theme} opacity={0.44} />

      <div
        style={{
          position: 'relative',
          zIndex: 2,
          width: '100%',
          maxWidth: '1120px',
          margin: '0 auto',
          padding: 'calc(max(114px, 12vh) + env(safe-area-inset-top)) max(18px, env(safe-area-inset-left)) max(64px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-right))',
          display: 'flex',
          flexDirection: 'column',
          gap: '32px',
        }}
      >
        {/* Top Action & Eyebrow Row */}
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '14px',
            paddingBottom: '16px',
            borderBottom: '1px solid var(--panel-stroke)',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.74rem',
                fontWeight: 700,
                color: 'var(--accent-cyan)',
                letterSpacing: '0.06em',
              }}
            >
              SKILLS & TECHNICAL ARSENAL · MADURAI STUDIO
            </span>
            <h1
              style={{
                fontFamily: 'var(--font-display)',
                fontWeight: 800,
                fontSize: 'clamp(1.75rem, 3.4vw, 2.65rem)',
                lineHeight: 1.02,
                color: 'var(--ink)',
              }}
            >
              Full-Stack Engineering, AI Workflows & 24fps Motion
            </h1>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                foley.playPaperFlick();
                onExitToRoom();
              }}
              className="hud-pill"
              style={{ minHeight: '38px', padding: '0 14px' }}
            >
              <IconArrowLeft width={14} height={14} />
              <span>Back to room</span>
            </button>
            <button
              type="button"
              onClick={() => {
                foley.playComicPop();
                onNavigateHub('projects');
              }}
              className="comic-btn comic-btn-accent"
              style={{ minHeight: '38px', padding: '0 16px' }}
            >
              <span>Inspect Projects -&gt;</span>
            </button>
          </div>
        </header>

        {/* Interactive VengeanceUI Staggered Skills & Pillar Bento */}
        <StaggeredSkillsGrid centerText="SKILLS" inModal reducedMotion={reducedMotion} />

        {/* Categorized Technical Stack Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
            gap: '14px',
          }}
        >
          {PORTFOLIO_PROFILE.skillGroups.map((group) => (
            <article
              key={group.category}
              className="comic-panel"
              style={{
                padding: '18px',
                backgroundColor: 'var(--bg-paper)',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <h2
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: 'var(--accent-vermilion)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                }}
              >
                {group.category}
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px' }}>
                {group.items.map((item) => (
                  <span key={item} className="tag-chip">
                    {item}
                  </span>
                ))}
              </div>
            </article>
          ))}
        </div>

        {/* What I Do — 3 Core Practices */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '12px',
            paddingTop: '14px',
            borderTop: '1px solid var(--panel-stroke)',
          }}
        >
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: '0.74rem',
              fontWeight: 700,
              color: 'var(--accent-cyan)',
              letterSpacing: '0.06em',
            }}
          >
            CAPABILITIES · WHAT I DO
          </span>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '12px',
            }}
          >
            {PORTFOLIO_PROFILE.services.map((srv) => (
              <div
                key={srv.numeral}
                className="comic-panel"
                style={{ padding: '16px', backgroundColor: 'var(--bg-paper)' }}
              >
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    color: 'var(--accent-cyan)',
                  }}
                >
                  {srv.numeral} · {srv.title}
                </div>
                <p style={{ marginTop: '6px', fontSize: '0.9rem', lineHeight: 1.55, color: 'var(--ink-body)' }}>
                  {srv.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Clean Footer Redirect Bar */}
        <footer
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '12px',
            paddingTop: '16px',
            borderTop: '1px solid var(--panel-stroke)',
          }}
        >
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--ink-muted)' }}>
            {PORTFOLIO_PROFILE.education.degree} · {PORTFOLIO_PROFILE.education.institution} ({PORTFOLIO_PROFILE.education.score})
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <button
              type="button"
              onClick={() => {
                foley.playPaperFlick();
                onOpenContact();
              }}
              className="comic-btn comic-btn-cyan"
              style={{ minHeight: '38px', padding: '0 14px' }}
            >
              <span>Get In Touch</span>
              <IconExternal width={14} height={14} />
            </button>
          </div>
        </footer>
      </div>
    </section>
  );
}
