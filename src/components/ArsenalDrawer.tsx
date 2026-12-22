import { useEffect, useState } from 'react';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import {
  IconCheck,
  IconClose,
  IconCopy,
  IconExternal,
  IconPhone,
} from './Icons';
import { foley } from '../audio/foley';
import { AnimatedRays } from './AnimatedRays';
import { RESUME_PDF_FILENAME, RESUME_PDF_PATH } from '../utils/resume';

interface ArsenalDrawerProps {
  onClose: () => void;
}

/**
 * Focused Contact Drawer (replaces legacy Resume & About drawer).
 */
export function ArsenalDrawer({ onClose }: ArsenalDrawerProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);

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
      aria-label="Nagarjuna Shiva A Contact"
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
          maxWidth: '540px',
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
          {/* Sticky Drawer Header */}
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
            <span
              style={{
                fontFamily: 'var(--font-sans)',
                fontSize: '0.94rem',
                fontWeight: 700,
                color: 'var(--ink)',
              }}
            >
              Contact
            </span>

            <button
              type="button"
              onClick={() => {
                foley.playMechanicalClick();
                onClose();
              }}
              className="hud-pill"
              aria-label="Close contact drawer"
            >
              <IconClose width={14} height={14} />
              <span>Close</span>
            </button>
          </div>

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
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
                <a
                  href={`mailto:${PORTFOLIO_PROFILE.email}?subject=Hiring%20Inquiry`}
                  className="comic-btn comic-btn-accent"
                >
                  Say Hello -&gt;
                </a>
                <a
                  href={RESUME_PDF_PATH}
                  download={RESUME_PDF_FILENAME}
                  onClick={() => foley.playPaperFlick()}
                  className="comic-btn comic-btn-cyan"
                >
                  Download Resume PDF ↓
                </a>
              </div>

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
        </div>
      </aside>
    </div>
  );
}
