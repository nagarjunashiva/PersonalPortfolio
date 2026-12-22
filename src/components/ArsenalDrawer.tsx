import { useEffect, useState } from 'react';
import { PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS } from '../data/portfolio';
import {
  IconCheck,
  IconClose,
  IconCopy,
  IconExternal,
  IconPhone,
  IconReset,
} from './Icons';
import { foley } from '../audio/foley';
import { AnimatedRays } from './AnimatedRays';
import { StaggeredSkillsGrid } from './StaggeredSkillsGrid';

interface ArsenalDrawerProps {
  initialTab: 'about' | 'contact';
  coffeeCount: number;
  reducedMotion?: boolean;
  onClose: () => void;
  onReplayOrigin: () => void;
}

export function ArsenalDrawer({
  initialTab,
  coffeeCount,
  reducedMotion = false,
  onClose,
  onReplayOrigin,
}: ArsenalDrawerProps) {
  const [activeTab, setActiveTab] = useState<'about' | 'contact'>(initialTab);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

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

  const handleCopyEmail = () => {
    foley.playComicPop();
    void navigator.clipboard?.writeText(PORTFOLIO_PROFILE.email);
    setCopiedEmail(true);
    window.setTimeout(() => setCopiedEmail(false), 2200);
  };

  const handleCopyPhone = () => {
    foley.playComicPop();
    void navigator.clipboard?.writeText(PORTFOLIO_PROFILE.phone);
    setCopiedPhone(true);
    window.setTimeout(() => setCopiedPhone(false), 2200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Nagarjuna Shiva A Origin, Staggered Skills & Contact"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 88,
        backgroundColor: 'rgba(11, 11, 13, 0.78)',
        display: 'flex',
        justifyContent: 'flex-end',
      }}
    >
      <aside
        onClick={(e) => e.stopPropagation()}
        className="comic-panel"
        style={{
          position: 'relative',
          width: '100%',
          maxWidth: activeTab === 'about' ? '1060px' : '540px',
          height: '100dvh',
          overflow: 'hidden',
          backgroundColor: 'var(--bg-void)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <AnimatedRays opacity={0.32} />
        <div
          data-drawer-scroller="true"
          style={{
            position: 'relative',
            zIndex: 1,
            flex: 1,
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            padding:
              '0 max(18px, env(safe-area-inset-right)) max(24px, env(safe-area-inset-bottom)) max(18px, env(safe-area-inset-left))',
            display: 'flex',
            flexDirection: 'column',
            gap: '22px',
          }}
        >
        {/* Sticky Header Tabs */}
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 12,
            backgroundColor: 'var(--bg-void)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid var(--panel-stroke)',
            paddingTop: 'max(18px, env(safe-area-inset-top))',
            paddingBottom: '12px',
            gap: '8px',
          }}
        >
          <div style={{ display: 'flex', gap: '12px' }}>
            <button
              type="button"
              onClick={() => {
                foley.playMechanicalClick();
                setActiveTab('about');
              }}
              className="hud-link"
              aria-pressed={activeTab === 'about'}
            >
              Resume &amp; About
            </button>
            <button
              type="button"
              onClick={() => {
                foley.playMechanicalClick();
                setActiveTab('contact');
              }}
              className="hud-link"
              aria-pressed={activeTab === 'contact'}
            >
              Contact
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              foley.playMechanicalClick();
              onClose();
            }}
            className="hud-pill"
            aria-label="Close drawer"
          >
            <IconClose width={14} height={14} />
            <span>Close</span>
          </button>
        </div>

        {activeTab === 'about' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            {/* Header & Professional Summary */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                {PORTFOLIO_PROFILE.role.toUpperCase()} · {PORTFOLIO_PROFILE.location.toUpperCase()}
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: 'clamp(1.65rem, 3vw, 2.25rem)',
                  lineHeight: 1.06,
                  maxWidth: '34ch',
                }}
              >
                Professional Summary
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px', marginTop: '4px' }}>
                {PORTFOLIO_PROFILE.bio.map((para) => (
                  <p
                    key={para}
                    style={{
                      fontSize: '0.96rem',
                      lineHeight: 1.62,
                      color: 'var(--ink-body)',
                      maxWidth: '62ch',
                    }}
                  >
                    {para}
                  </p>
                ))}
              </div>
            </div>

            {/* Key Deployed Projects (From Resume) */}
            <section style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                KEY DEPLOYED PROJECTS (RESUME HIGHLIGHTS)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px' }}>
                {PORTFOLIO_PROJECTS.slice(0, 5).map((proj) => {
                  const href = proj.links[0]?.href ?? '#';
                  const shortUrl = href.replace(/^https?:\/\//, '').replace(/\/$/, '');
                  return (
                    <a
                      key={proj.id}
                      href={href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => foley.playMechanicalClick()}
                      className="comic-panel"
                      style={{
                        padding: '14px 16px',
                        backgroundColor: 'var(--bg-paper)',
                        borderColor: 'var(--panel-stroke)',
                        textDecoration: 'none',
                        color: 'var(--ink)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem' }}>
                          {proj.title}
                        </strong>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: '0.68rem',
                            color: 'var(--accent-cyan)',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {shortUrl} ↗
                        </span>
                      </div>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                        {proj.subtitle} · {proj.durationOrStack}
                      </div>
                      <p style={{ fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--ink-body)' }}>
                        {proj.summary}
                      </p>
                    </a>
                  );
                })}
              </div>
            </section>

            {/* Philosophy & What I Do */}
            <div
              style={{
                padding: '16px 18px',
                borderRadius: '8px',
                border: '1px solid var(--panel-stroke)',
                backgroundColor: 'var(--bg-paper)',
                display: 'flex',
                flexDirection: 'column',
                gap: '14px',
              }}
            >
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                PHILOSOPHY · DESIGN / DEVELOP
              </div>
              <p style={{ fontSize: '0.96rem', lineHeight: 1.6, color: 'var(--ink)' }}>
                {PORTFOLIO_PROFILE.philosophy}
              </p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '12px', paddingTop: '8px', borderTop: '1px solid var(--panel-stroke)' }}>
                {PORTFOLIO_PROFILE.services.map((srv) => (
                  <div key={srv.numeral} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                      {srv.numeral} · WHAT I DO
                    </span>
                    <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem', color: 'var(--ink)' }}>
                      {srv.title}
                    </strong>
                    <p style={{ fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--ink-muted)' }}>
                      {srv.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Interactive Staggered Skills Showcase + Expanding 4-Pillar Bento */}
            <div
              style={{
                paddingTop: '18px',
                paddingBottom: '10px',
                borderTop: '1px solid var(--panel-stroke)',
                borderBottom: '1px solid var(--panel-stroke)',
              }}
            >
              <StaggeredSkillsGrid
                centerText="SKILLS"
                inModal
                reducedMotion={reducedMotion}
              />
            </div>

            {/* Experience, Education & Certifications (Specimen Editorial Layout) */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
                gap: '24px',
              }}
            >
              {/* Experience */}
              <section style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <h3 style={{ fontSize: '0.88rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                  Experience
                </h3>
                {PORTFOLIO_PROFILE.experience.map((exp) => (
                  <div
                    key={exp.role}
                    style={{
                      paddingBottom: '14px',
                      borderBottom: '1px solid var(--panel-stroke)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px', flexWrap: 'wrap' }}>
                      <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.04rem', color: 'var(--ink)' }}>
                        {exp.role}
                      </strong>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-cyan)' }}>
                        {exp.period}
                      </span>
                    </div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '2px' }}>
                      {exp.company} · {exp.mode}
                    </div>
                    <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '8px' }}>
                      {exp.points.map((pt) => (
                        <li
                          key={pt}
                          style={{
                            paddingLeft: '10px',
                            borderLeft: '2px solid var(--panel-stroke)',
                            fontSize: '0.9rem',
                            lineHeight: 1.55,
                            color: 'var(--ink-body)',
                          }}
                        >
                          {pt}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </section>

              {/* Education & Certifications */}
              <section style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
                <div>
                  <h3 style={{ fontSize: '0.88rem', color: 'var(--accent-cyan)', fontWeight: 700, marginBottom: '10px' }}>
                    Education
                  </h3>
                  <div style={{ paddingBottom: '14px', borderBottom: '1px solid var(--panel-stroke)' }}>
                    <div style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.04rem', color: 'var(--ink)' }}>
                      {PORTFOLIO_PROFILE.education.degree}
                    </div>
                    <div style={{ fontSize: '0.94rem', color: 'var(--ink-body)', marginTop: '4px' }}>
                      {PORTFOLIO_PROFILE.education.institution}
                    </div>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        marginTop: '6px',
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.75rem',
                        color: 'var(--ink-muted)',
                      }}
                    >
                      <span>{PORTFOLIO_PROFILE.education.period}</span>
                      <span style={{ color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                        {PORTFOLIO_PROFILE.education.score}
                      </span>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 style={{ fontSize: '0.88rem', color: 'var(--accent-cyan)', fontWeight: 700, marginBottom: '10px' }}>
                    Certifications
                  </h3>
                  <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                    {PORTFOLIO_PROFILE.certifications.map((cert) => (
                      <li
                        key={cert.title}
                        style={{
                          paddingLeft: '10px',
                          borderLeft: '2px solid var(--accent-cyan)',
                        }}
                      >
                        <div style={{ fontSize: '0.94rem', fontWeight: 600, color: 'var(--ink)' }}>
                          {cert.title}
                        </div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--ink-muted)', marginTop: '2px' }}>
                          {cert.issuer}
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              </section>
            </div>

            {/* Footer Controls */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                paddingTop: '14px',
                borderTop: '1px solid var(--panel-stroke)',
              }}
            >
              <button
                type="button"
                onClick={() => {
                  foley.playPaperFlick();
                  onClose();
                  onReplayOrigin();
                }}
                className="comic-btn comic-btn-accent"
              >
                <IconReset />
                <span>Replay Origin</span>
              </button>

              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem', color: 'var(--ink-muted)' }} className="tabular-nums">
                {PORTFOLIO_PROFILE.quote.text} — {PORTFOLIO_PROFILE.quote.author} · Log ({coffeeCount})
              </span>
            </div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div>
              <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                GET IN TOUCH · OPEN TO WORK · AVAILABLE RELOCATION
              </div>
              <h2
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: '1.85rem',
                  lineHeight: 1.08,
                  marginTop: '6px',
                  marginBottom: '10px',
                }}
              >
                Let&apos;s build something great
              </h2>
              <p style={{ fontSize: '0.94rem', lineHeight: 1.55, color: 'var(--ink-body)', marginBottom: '14px' }}>
                Looking forward to connecting with recruiters for exciting opportunities, new projects, creative ideas, or collaborations.
              </p>
              <a
                href={`mailto:${PORTFOLIO_PROFILE.email}?subject=Hiring%20Inquiry`}
                className="comic-btn comic-btn-accent"
                style={{ marginBottom: '14px' }}
              >
                Say Hello -&gt;
              </a>

              <div
                style={{
                  paddingTop: '14px',
                  paddingBottom: '14px',
                  borderTop: '1px solid var(--panel-stroke)',
                  borderBottom: '1px solid var(--panel-stroke)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.88rem', overflowWrap: 'anywhere', color: 'var(--ink)' }}>
                  {PORTFOLIO_PROFILE.email}
                </span>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="comic-btn comic-btn-cyan"
                  style={{ minHeight: '36px', padding: '4px 12px' }}
                >
                  {copiedEmail ? <IconCheck /> : <IconCopy />}
                  <span>{copiedEmail ? 'Copied' : 'Copy email'}</span>
                </button>
              </div>

              <div
                style={{
                  paddingTop: '14px',
                  paddingBottom: '14px',
                  borderBottom: '1px solid var(--panel-stroke)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <a
                  href={`tel:${PORTFOLIO_PROFILE.phone.replace(/\s+/g, '')}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', fontFamily: 'var(--font-mono)', fontSize: '0.88rem', color: 'var(--ink)' }}
                >
                  <IconPhone width={15} height={15} />
                  <span>{PORTFOLIO_PROFILE.phone}</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyPhone}
                  className="hud-pill"
                >
                  {copiedPhone ? <IconCheck width={14} height={14} /> : <IconCopy width={14} height={14} />}
                  <span>{copiedPhone ? 'Copied' : 'Copy phone'}</span>
                </button>
              </div>
            </div>

            <div>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: '10px',
                }}
              >
                <h3 style={{ fontSize: '0.84rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-vermilion)', fontWeight: 700, margin: 0, letterSpacing: '0.06em' }}>
                  CHANNELS · LINKS
                </h3>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                  MADURAI · IST
                </span>
              </div>
              <ul
                style={{
                  listStyle: 'none',
                  margin: 0,
                  padding: 0,
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
                  gap: '10px',
                }}
              >
                {PORTFOLIO_PROFILE.socials.map((soc) => (
                  <li key={soc.label} style={{ margin: 0, padding: 0 }}>
                    <a
                      href={soc.href}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => foley.playMechanicalClick()}
                      className="comic-panel"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        gap: '8px',
                        width: '100%',
                        padding: '12px 14px',
                        backgroundColor: 'var(--bg-void)',
                        borderColor: 'var(--panel-stroke)',
                        color: 'var(--ink)',
                        textDecoration: 'none',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                        <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '0.96rem', color: 'var(--ink)' }}>
                          {soc.label}
                        </span>
                        <IconExternal width={14} height={14} style={{ color: 'var(--accent-cyan)', flexShrink: 0 }} />
                      </div>
                      <span
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: '0.76rem',
                          color: 'var(--ink-muted)',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {soc.handle}
                      </span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        </div>
      </aside>
    </div>
  );
}
