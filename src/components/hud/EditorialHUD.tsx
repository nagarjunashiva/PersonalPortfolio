import { useEffect, useState } from 'react';
import type { AppView, DebugTelemetry, HubId, ThemeMode } from '../../types/portfolio';
import { PORTFOLIO_PROFILE } from '../../data/portfolio';
import {
  IconArrowLeft,
  IconMoon2AM,
  IconSunDay,
  IconVolumeOff,
  IconVolumeOn,
  IconWireframe,
} from '../Icons';

interface EditorialHUDProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  sfxEnabled: boolean;
  onToggleSfx: () => void;
  debugMode: boolean;
  onToggleDebug: () => void;
  activeView: AppView;
  activeHub: HubId | null;
  telemetry: DebugTelemetry;
  isMobile: boolean;
  onNavigateHome: () => void;
  onNavigateHub: (hub: HubId) => void;
  onOpenSkills: () => void;
  onOpenContact: () => void;
}

const istFormatter = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export function EditorialHUD({
  theme,
  onToggleTheme,
  sfxEnabled,
  onToggleSfx,
  debugMode,
  onToggleDebug,
  activeView,
  activeHub,
  telemetry,
  isMobile,
  onNavigateHome,
  onNavigateHub,
  onOpenSkills,
  onOpenContact,
}: EditorialHUDProps) {
  const [nowDate, setNowDate] = useState<Date>(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowDate(new Date());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const istTime = istFormatter.format(nowDate);

  return (
    <>
      <header
        data-blueprint="HUD::BAR"
        style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          zIndex: 60,
          paddingTop: 'max(10px, env(safe-area-inset-top))',
          paddingLeft: 'max(16px, env(safe-area-inset-left))',
          paddingRight: 'max(16px, env(safe-area-inset-right))',
          paddingBottom: isMobile ? '10px' : '12px',
          background: isMobile
            ? 'var(--bg-void)'
            : theme === 'daylight'
              ? 'linear-gradient(to bottom, rgba(243, 240, 232, 0.94) 0%, rgba(243, 240, 232, 0.62) 60%, transparent 100%)'
              : 'linear-gradient(to bottom, rgba(7, 8, 11, 0.78) 0%, transparent 100%)',
          borderBottom: isMobile ? '1px solid var(--panel-stroke)' : 'none',
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            display: 'flex',
            flexDirection: isMobile ? 'column' : 'row',
            alignItems: isMobile ? 'stretch' : 'center',
            justifyContent: 'space-between',
            gap: isMobile ? '6px' : '16px',
            maxWidth: '1560px',
            margin: '0 auto',
          }}
        >
          {/* Top-Left Wordmark + Live 24 FPS // Madurai IST Readout */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isMobile ? 'space-between' : 'flex-start',
              gap: isMobile ? '8px' : '14px',
              pointerEvents: 'auto',
              minWidth: 0,
            }}
          >
            <button
              type="button"
              onClick={onNavigateHome}
              aria-label="Nagarjuna Shiva — Return to Studio"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                minHeight: '36px',
                padding: '2px 0',
                background: 'none',
                border: 'none',
                color: 'var(--ink)',
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-display)',
                  fontWeight: 800,
                  fontSize: isMobile ? '0.96rem' : '1.15rem',
                  letterSpacing: '-0.03em',
                  lineHeight: 1,
                }}
              >
                {PORTFOLIO_PROFILE.name}
              </span>
            </button>

            {isMobile ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0, pointerEvents: 'auto' }}>
                {(activeView === 'brain' || activeView === 'skills') && (
                  <button
                    type="button"
                    onClick={onNavigateHome}
                    className="hud-pill"
                    style={{
                      minHeight: '32px',
                      padding: '2px 8px',
                      fontSize: '0.66rem',
                      backgroundColor: 'var(--accent-cyan)',
                      color: 'var(--accent-cyan-ink)',
                      borderColor: 'var(--shadow-color)',
                    }}
                  >
                    <IconArrowLeft width={12} height={12} />
                    <span>Room</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onToggleSfx}
                  className="hud-pill"
                  aria-pressed={sfxEnabled}
                  aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  style={{
                    minHeight: '32px',
                    padding: '2px 7px',
                    fontSize: '0.66rem',
                    color: sfxEnabled ? 'var(--accent-cyan)' : 'var(--ink-muted)',
                    borderColor: sfxEnabled ? 'var(--accent-cyan)' : 'var(--panel-stroke)',
                  }}
                >
                  <span>{sfxEnabled ? '[SFX: ON]' : '[SFX: OFF]'}</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="hud-pill"
                  aria-pressed={theme === 'daylight'}
                  aria-label={theme === '2am' ? 'Switch to Daylight mode' : 'Switch to 2:00 AM mode'}
                  style={{ minHeight: '32px', padding: '2px 7px', fontSize: '0.66rem' }}
                >
                  <span>{theme === '2am' ? '2AM' : 'Day'}</span>
                </button>
              </div>
            ) : (
              <span
                className="tabular-nums"
                aria-label={`Madurai ${istTime} IST`}
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  color: 'var(--ink-muted)',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                <span style={{ color: 'var(--accent-vermilion)', fontWeight: 700 }}>MADURAI</span>
                {' · '}
                <span style={{ color: 'var(--ink)' }}>{istTime} IST</span>
              </span>
            )}
          </div>

          {/* Top-Right Quiet Editorial Nav + Utility Controls */}
          <nav
            aria-label="Primary portfolio navigation"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: isMobile ? 'space-between' : 'flex-end',
              gap: isMobile ? '8px' : '14px',
              pointerEvents: 'auto',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: isMobile ? 'space-between' : 'flex-start',
                width: isMobile ? '100%' : 'auto',
                gap: isMobile ? '4px' : '10px',
                flexShrink: 0,
              }}
            >
              {!isMobile && (activeView === 'brain' || activeView === 'skills') && (
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="hud-pill"
                  style={{
                    backgroundColor: 'var(--accent-cyan)',
                    color: 'var(--accent-cyan-ink)',
                    borderColor: 'var(--shadow-color)',
                  }}
                >
                  <IconArrowLeft width={14} height={14} />
                  <span>Room</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onNavigateHub('projects')}
                className="hud-link"
                style={isMobile ? { fontSize: '0.78rem', padding: '4px 6px', minHeight: '40px' } : undefined}
                aria-pressed={activeView === 'brain' && activeHub === 'projects'}
              >
                Projects
              </button>

              <button
                type="button"
                onClick={() => onNavigateHub('philosophy')}
                className="hud-link"
                style={isMobile ? { fontSize: '0.78rem', padding: '4px 6px', minHeight: '40px' } : undefined}
                aria-pressed={activeView === 'brain' && activeHub === 'philosophy'}
              >
                Philosophy
              </button>

              <button
                type="button"
                onClick={onOpenSkills}
                className="hud-link"
                style={isMobile ? { fontSize: '0.78rem', padding: '4px 6px', minHeight: '40px' } : undefined}
                aria-pressed={activeView === 'skills'}
              >
                Skills
              </button>

              <button
                type="button"
                onClick={() => onNavigateHub('about')}
                className="hud-link"
                style={isMobile ? { fontSize: '0.78rem', padding: '4px 6px', minHeight: '40px' } : undefined}
                aria-pressed={activeView === 'brain' && activeHub === 'about'}
              >
                About
              </button>

              <button
                type="button"
                onClick={onOpenContact}
                className="hud-link"
                style={isMobile ? { fontSize: '0.78rem', padding: '4px 6px', minHeight: '40px' } : undefined}
              >
                Contact
              </button>
            </div>

            {isMobile ? null : (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
                <button
                  type="button"
                  onClick={onToggleSfx}
                  className="hud-pill"
                  aria-pressed={sfxEnabled}
                  aria-label={sfxEnabled ? 'Mute sound effects' : 'Enable sound effects'}
                  style={{
                    color: sfxEnabled ? 'var(--accent-cyan)' : 'var(--ink-muted)',
                    borderColor: sfxEnabled ? 'var(--accent-cyan)' : 'var(--panel-stroke)',
                  }}
                >
                  {sfxEnabled ? <IconVolumeOn width={14} height={14} /> : <IconVolumeOff width={14} height={14} />}
                  <span>{sfxEnabled ? '[SFX: ON]' : '[SFX: OFF]'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="hud-pill"
                  aria-pressed={theme === 'daylight'}
                  aria-label={theme === '2am' ? 'Switch to Daylight mode' : 'Switch to 2:00 AM mode'}
                >
                  {theme === '2am' ? <IconMoon2AM width={14} height={14} /> : <IconSunDay width={14} height={14} />}
                  <span>{theme === '2am' ? '2 AM' : 'Day'}</span>
                </button>

                {debugMode && (
                  <button
                    type="button"
                    onClick={onToggleDebug}
                    className="hud-pill"
                    aria-label="Exit wireframe debug mode"
                    style={{
                      backgroundColor: 'var(--accent-cyan)',
                      color: 'var(--accent-cyan-ink)',
                      borderColor: 'var(--shadow-color)',
                    }}
                  >
                    <IconWireframe width={14} height={14} />
                    <span>Debug</span>
                  </button>
                )}
              </div>
            )}
          </nav>
        </div>
      </header>

      {/* Global Raw Blueprint Mode Telemetry Bar */}
      {debugMode && (
        <aside
          aria-label="WebGL and viewport debug telemetry"
          className="comic-panel tabular-nums"
          style={{
            position: 'fixed',
            bottom: 'max(14px, env(safe-area-inset-bottom))',
            left: 'max(14px, env(safe-area-inset-left))',
            zIndex: 75,
            padding: '8px 12px',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.72rem',
            lineHeight: 1.45,
            backgroundColor: 'var(--bg-void)',
            borderColor: 'var(--accent-cyan)',
            color: 'var(--accent-cyan)',
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            alignItems: 'center',
          }}
        >
          <span>RAW BLUEPRINT</span>
          <span>FPS {telemetry.fps}</span>
          <span>CALLS {telemetry.drawCalls}</span>
          <span>TRIS {telemetry.triangles.toLocaleString()}</span>
          <span>GEOM {telemetry.geometries}</span>
          <span>TEX {telemetry.textures}</span>
          <span>
            VEC ({telemetry.cursorNdcX.toFixed(2)}, {telemetry.cursorNdcY.toFixed(2)})
          </span>
        </aside>
      )}
    </>
  );
}
