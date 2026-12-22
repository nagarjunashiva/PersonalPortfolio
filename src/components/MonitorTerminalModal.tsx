import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { HubId, ProjectItem, ThemeMode } from '../types/portfolio';
import { PORTFOLIO_PROFILE, PORTFOLIO_PROJECTS } from '../data/portfolio';
import { foley } from '../audio/foley';
import {
  BREAKER_HI_KEY,
  BlockBreakerCanvas,
  DINO_HI_KEY,
  OfflineDinoCanvas,
  readHighScore,
} from './win11/WinGames';
import {
  WindowsBooksIcon,
  WindowsBreakerIcon,
  WindowsChromeIcon,
  WindowsFolderIcon,
  WindowsNotepadIcon,
  WindowsPcIcon,
  WindowsRecycleBinIcon,
  WindowsTerminalIcon,
} from './win11/WinIcons';
import { NotepadApp, TerminalApp } from './win11/WinApps';
import { BooksShowcase, type BookCfg } from './win11/BooksShowcase';
import { KineticTextLoader } from './KineticTextLoader';

export interface MonitorTerminalModalProps {
  theme: ThemeMode;
  sfxEnabled: boolean;
  bootFromPowerOff?: boolean;
  reducedMotion?: boolean;
  onBootComplete?: () => void;
  onShutdown?: () => void;
  onToggleSfx: () => void;
  onToggleTheme: () => void;
  onClose: () => void;
  onOpenArchive: (hub: HubId) => void;
  onOpenSkills: () => void;
  onOpenCaseStudy: (project: ProjectItem) => void;
}

type WinAppId = 'explorer' | 'projects' | 'dino' | 'breaker' | 'notepad' | 'terminal';
type PowerPhase = 'booting' | 'on' | 'shutting-down' | 'off';
type ExplorerFolder = 'games' | 'desktop' | 'documents' | 'pictures' | 'this-pc' | 'recycle-bin';

const PROJECT_BOOK_PALETTES = [
  { bg: '#0D2137', ink: '#F8FAFC', backRgb: '248,250,252' },
  { bg: '#2C1418', ink: '#FDFBF4', backRgb: '253,251,244' },
  { bg: '#161622', ink: '#E2E8F0', backRgb: '226,232,240' },
  { bg: '#1D1830', ink: '#F4EFE6', backRgb: '244,239,230' },
  { bg: '#0D272D', ink: '#F8FAFC', backRgb: '248,250,252' },
  { bg: '#2B1B0E', ink: '#FDFBF4', backRgb: '253,251,244' },
];

const istClockFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

const istDateFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const SKILLS_DOC_TEXT = PORTFOLIO_PROFILE.skillGroups
  .map((g) => `[${g.category.toUpperCase()}]\n- ${g.items.join('\n- ')}`)
  .join('\n\n');

const RESUME_DOC_TEXT = `${PORTFOLIO_PROFILE.name}
${PORTFOLIO_PROFILE.role}
${PORTFOLIO_PROFILE.location} | ${PORTFOLIO_PROFILE.phone} | ${PORTFOLIO_PROFILE.email}
LinkedIn: linkedin.com/in/nagarjuna-shiva-a-34b35a217 | GitHub: github.com/nagarjunashiva
Portfolio: personalportfolio-smoky-kappa.vercel.app

PROFESSIONAL SUMMARY
${PORTFOLIO_PROFILE.bio.join(' ')}

TECHNICAL SKILLS
${SKILLS_DOC_TEXT}

EXPERIENCE
${PORTFOLIO_PROFILE.experience
  .map((e) => `${e.role} (${e.company} | ${e.period})\n${e.points.map((p) => `- ${p}`).join('\n')}`)
  .join('\n\n')}

KEY DEPLOYED PROJECTS
${PORTFOLIO_PROJECTS.slice(0, 5)
  .map((p) => `${p.title} — ${p.subtitle} (${p.durationOrStack})\n${p.links[0]?.href ?? ''}\n- ${p.summary}`)
  .join('\n\n')}

EDUCATION
${PORTFOLIO_PROFILE.education.degree} — ${PORTFOLIO_PROFILE.education.institution}
${PORTFOLIO_PROFILE.education.period} | ${PORTFOLIO_PROFILE.education.score}

CERTIFICATIONS
${PORTFOLIO_PROFILE.certifications.map((c) => `- ${c.title} — ${c.issuer}`).join('\n')}`;

const FOLDER_META: Record<ExplorerFolder, { label: string; path: string }> = {
  games: { label: 'Games', path: 'This PC > Desktop > Games' },
  desktop: { label: 'Desktop', path: 'This PC > Desktop' },
  documents: { label: 'Documents', path: 'This PC > Documents' },
  pictures: { label: 'Pictures', path: 'This PC > Pictures' },
  'this-pc': { label: 'This PC', path: 'This PC' },
  'recycle-bin': { label: 'Recycle Bin', path: 'Desktop > Recycle Bin' },
};

/**
 * Interactive Windows 11 Workstation Screen launched by touching/clicking the 3D Desktop Monitor.
 * Features working Start Menu, Desktop Icons, draggable/minimizable/maximizable Windows,
 * multi-directory File Explorer (Games, Desktop, Documents, Pictures, Drives, Recycle Bin),
 * Wi-Fi online/offline switch triggering chrome://dino, Notepad, and interactive Terminal.
 */
export function MonitorTerminalModal({
  theme,
  sfxEnabled,
  bootFromPowerOff = false,
  reducedMotion = false,
  onBootComplete,
  onShutdown,
  onToggleSfx,
  onToggleTheme,
  onClose,
  onOpenArchive,
  onOpenSkills,
  onOpenCaseStudy,
}: MonitorTerminalModalProps) {
  const isDaylight = theme === 'daylight';

  const [powerPhase, setPowerPhase] = useState<PowerPhase>(bootFromPowerOff ? 'booting' : 'on');
  const [activeApp, setActiveApp] = useState<WinAppId | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [maximized, setMaximized] = useState(false);
  const [startMenuOpen, setStartMenuOpen] = useState(false);
  const [startQuery, setStartQuery] = useState('');
  const [wifiOnline, setWifiOnline] = useState(true);
  const shutdownTimersRef = useRef<number[]>([]);

  const handleShutdown = useCallback(() => {
    if (powerPhase !== 'on') return;
    foley.playPaperFlick();
    setStartMenuOpen(false);
    setPowerPhase('shutting-down');
    const t1 = window.setTimeout(() => {
      setPowerPhase('off');
    }, reducedMotion ? 180 : 620);
    const t2 = window.setTimeout(() => {
      if (onShutdown) onShutdown();
      else onClose();
    }, reducedMotion ? 320 : 1080);
    shutdownTimersRef.current.push(t1, t2);
  }, [powerPhase, reducedMotion, onShutdown, onClose]);

  useEffect(() => {
    return () => {
      shutdownTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  useEffect(() => {
    if (powerPhase !== 'booting') return;
    const bootDelay = reducedMotion ? 850 : 2200;
    const id = window.setTimeout(() => {
      foley.playComicPop();
      setActiveApp(null);
      setMinimized(false);
      setStartMenuOpen(false);
      setPowerPhase('on');
      onBootComplete?.();
    }, bootDelay);
    return () => window.clearTimeout(id);
  }, [powerPhase, reducedMotion, onBootComplete]);

  const [folderHistory, setFolderHistory] = useState<ExplorerFolder[]>(['desktop']);
  const [historyIdx, setHistoryIdx] = useState(0);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchFilter, setSearchFilter] = useState('');
  const [notepadPreset, setNotepadPreset] = useState<string | undefined>(undefined);
  const [recycleItems, setRecycleItems] = useState<string[]>([
    'unused_saas_template.zip',
    'purple_gradient_slop.fig',
    'legacy_layout_v1.bak',
  ]);
  const [now, setNow] = useState(() => new Date());

  // Window drag offset for desktop users
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const currentFolder = folderHistory[historyIdx] ?? 'games';

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const navigateFolder = useCallback(
    (nextFolder: ExplorerFolder) => {
      foley.playMechanicalClick();
      setActiveApp('explorer');
      setMinimized(false);
      setStartMenuOpen(false);
      setSearchFilter('');
      setFolderHistory((prev) => {
        const sliced = prev.slice(0, historyIdx + 1);
        if (sliced[sliced.length - 1] === nextFolder) return sliced;
        const next = [...sliced, nextFolder];
        setHistoryIdx(next.length - 1);
        return next;
      });
    },
    [historyIdx]
  );

  const openAppWindow = useCallback((app: WinAppId, opts?: { folder?: ExplorerFolder; noteText?: string }) => {
    foley.playComicPop();
    setStartMenuOpen(false);
    setMinimized(false);
    if (opts?.folder) {
      setFolderHistory((prev) => {
        const next = [...prev, opts.folder!];
        setHistoryIdx(next.length - 1);
        return next;
      });
    }
    if (opts?.noteText !== undefined) {
      setNotepadPreset(opts.noteText);
    }
    setActiveApp(app);
  }, []);

  const handleToggleWifi = useCallback(() => {
    foley.playMechanicalClick();
    setWifiOnline((prev) => {
      const next = !prev;
      if (!next) {
        // Switching Wi-Fi off mimics losing browser internet -> opens chrome://dino
        setActiveApp('dino');
        setMinimized(false);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      // Non-skippable boot & shutdown sequences block Escape
      if (powerPhase !== 'on') return;
      const openBookClose = document.querySelector(
        '.bs-showcase[data-state="detail"] .bs-close-btn'
      ) as HTMLElement | null;
      if (openBookClose) {
        foley.playPaperFlick();
        openBookClose.click();
        return;
      }
      if (startMenuOpen) {
        setStartMenuOpen(false);
        return;
      }
      if (activeApp && !minimized) {
        foley.playPaperFlick();
        setActiveApp(null);
        return;
      }
      if (maximized) {
        setMaximized(false);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [powerPhase, activeApp, minimized, maximized, startMenuOpen, onClose]);

  const handleTitlePointerDown = (e: React.PointerEvent) => {
    if (maximized || window.innerWidth < 768) return;
    if ((e.target as HTMLElement).closest('button')) return;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: dragOffset.x,
      origY: dragOffset.y,
    };
    const onMove = (ev: PointerEvent) => {
      if (!dragRef.current) return;
      const nx = Math.max(-160, Math.min(160, dragRef.current.origX + (ev.clientX - dragRef.current.startX)));
      const ny = Math.max(-90, Math.min(90, dragRef.current.origY + (ev.clientY - dragRef.current.startY)));
      setDragOffset({ x: nx, y: ny });
    };
    const onUp = () => {
      dragRef.current = null;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const dinoHi = readHighScore(DINO_HI_KEY);
  const breakerHi = readHighScore(BREAKER_HI_KEY);

  const wallpaperBg = isDaylight
    ? 'radial-gradient(circle at 62% 42%, rgba(96, 165, 250, 0.72) 0%, rgba(147, 197, 253, 0.42) 32%, rgba(219, 234, 254, 0.92) 72%, #BFDBFE 100%)'
    : 'radial-gradient(circle at 64% 40%, rgba(56, 189, 248, 0.34) 0%, rgba(37, 99, 235, 0.36) 28%, rgba(15, 23, 42, 0.92) 68%, #070E1F 100%)';

  const winSurface = isDaylight ? '#FFFFFF' : '#1F2024';
  const winChrome = isDaylight ? '#F3F4F6' : '#2B2D32';
  const winSidebar = isDaylight ? '#F8FAFC' : '#24262B';
  const winBorder = isDaylight ? '#E2E8F0' : '#3A3D45';
  const winCard = isDaylight ? '#F8FAFC' : '#26282E';
  const winInk = isDaylight ? '#111827' : '#F3F4F6';
  const winMuted = isDaylight ? '#6B7280' : '#9CA3AF';

  const projectBooks: BookCfg[] = useMemo(
    () =>
      PORTFOLIO_PROJECTS.map((proj, idx) => {
        const pal = PROJECT_BOOK_PALETTES[idx % PROJECT_BOOK_PALETTES.length];
        return {
          id: proj.id,
          title: proj.title,
          author: proj.subtitle,
          year: proj.year,
          stars: 5,
          desc: proj.summary || proj.tagline,
          stackLabel: proj.durationOrStack,
          liveUrl: proj.links[0]?.href,
          images: proj.imageUrl ? { front: proj.imageUrl } : undefined,
          spineBg: pal.bg,
          backBg: pal.bg,
          spineInk: pal.ink,
          backInk: pal.backRgb,
          chapters: [proj.role, ...proj.deliverables, ...proj.techStack.slice(0, 3)],
        };
      }),
    []
  );

  const windowTitle =
    activeApp === 'projects'
      ? 'Projects Showcase — 3D Bookshelf'
      : activeApp === 'dino'
        ? 'Dino Runner — Offline Browser'
        : activeApp === 'breaker'
          ? 'Block Breaker Pro 2D'
          : activeApp === 'notepad'
            ? 'notes.txt — Notepad'
            : activeApp === 'terminal'
              ? 'Command Prompt — C:\\Users\\Nagarjuna'
              : `${FOLDER_META[currentFolder].label} — File Explorer`;

  const pinnedApps = useMemo(
    () => [
      { id: 'projects', label: 'Projects (3D)', icon: <WindowsBooksIcon size={28} />, run: () => openAppWindow('projects') },
      { id: 'explorer', label: 'File Explorer', icon: <WindowsFolderIcon size={28} />, run: () => navigateFolder('games') },
      { id: 'dino', label: 'Dino Runner', icon: <WindowsChromeIcon size={28} />, run: () => openAppWindow('dino') },
      { id: 'breaker', label: 'Block Breaker', icon: <WindowsBreakerIcon size={28} />, run: () => openAppWindow('breaker') },
      { id: 'notepad', label: 'Notepad', icon: <WindowsNotepadIcon size={28} />, run: () => openAppWindow('notepad') },
      { id: 'terminal', label: 'Terminal', icon: <WindowsTerminalIcon size={28} />, run: () => openAppWindow('terminal') },
      {
        id: 'skills',
        label: 'Skills Grid',
        icon: <WindowsPcIcon size={28} />,
        run: () => {
          onClose();
          onOpenSkills();
        },
      },
      {
        id: 'theme',
        label: isDaylight ? '2 AM Mode' : 'Light Mode',
        icon: <WindowsFolderIcon size={28} />,
        run: () => onToggleTheme(),
      },
    ],
    [isDaylight, navigateFolder, onClose, onOpenSkills, onToggleTheme, openAppWindow]
  );

  const filteredPinned = useMemo(() => {
    const q = startQuery.trim().toLowerCase();
    if (!q) return pinnedApps;
    return pinnedApps.filter((a) => a.label.toLowerCase().includes(q));
  }, [pinnedApps, startQuery]);

  const filterMatches = (label: string) => {
    const q = searchFilter.trim().toLowerCase();
    return !q || label.toLowerCase().includes(q);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Windows 11 Workstation PC Monitor"
      onClick={() => {
        if (powerPhase !== 'on') return;
        onClose();
      }}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 86,
        backgroundColor: 'rgba(6, 8, 12, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding:
          'max(8px, env(safe-area-inset-top)) max(8px, env(safe-area-inset-right)) max(8px, env(safe-area-inset-bottom)) max(8px, env(safe-area-inset-left))',
        fontFamily: "'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Realistic Windows 11 Hardware Monitor Shell & Stand */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(1060px, 100%)',
          maxHeight: '95dvh',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div
          className="win-pc-bezel"
          onClick={() => {
            if (startMenuOpen) setStartMenuOpen(false);
          }}
          style={{
            position: 'relative',
            width: '100%',
            height: 'min(672px, 90dvh)',
            overflow: 'hidden',
            display: 'flex',
            flexDirection: 'column',
            background: wallpaperBg,
            backgroundColor: isDaylight ? '#DBEAFE' : '#081022',
          }}
        >
        {/* Subtle Bloom Ribbons */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1040 640"
          preserveAspectRatio="xMidYMid slice"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: isDaylight ? 0.55 : 0.72 }}
        >
          <ellipse cx="640" cy="280" rx="280" ry="155" transform="rotate(-24 640 280)" fill={isDaylight ? '#3B82F6' : '#1D4ED8'} opacity="0.32" />
          <ellipse cx="530" cy="310" rx="240" ry="135" transform="rotate(26 530 310)" fill="#38BDF8" opacity="0.24" />
          <ellipse cx="710" cy="330" rx="195" ry="120" transform="rotate(52 710 330)" fill="#60A5FA" opacity="0.2" />
        </svg>

        {/* Desktop Canvas Area */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            flex: 1,
            minHeight: 0,
            padding: maximized ? '0' : 'clamp(8px, 1.8vw, 18px)',
            display: 'flex',
            alignItems: maximized ? 'stretch' : 'center',
            justifyContent: maximized ? 'stretch' : 'center',
          }}
        >
          {/* Non-skippable Portfolio Loading Boot Screen inside Monitor */}
          {powerPhase === 'booting' && (
            <div
              role="status"
              aria-live="polite"
              aria-label="Portfolio workstation booting"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 40,
                backgroundColor: 'var(--bg-void)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '18px',
                padding: '24px',
              }}
            >
              <KineticTextLoader text="Loading" />
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  letterSpacing: '0.16em',
                  color: 'var(--ink-muted)',
                  textAlign: 'center',
                }}
              >
                {PORTFOLIO_PROFILE.name} · {PORTFOLIO_PROFILE.birthDate} · MADURAI
              </div>
            </div>
          )}

          {/* Windows Shutdown / Screen Powered-Off Overlay */}
          {(powerPhase === 'shutting-down' || powerPhase === 'off') && (
            <div
              role="status"
              aria-live="polite"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                inset: 0,
                zIndex: 45,
                backgroundColor: powerPhase === 'off' ? '#020305' : '#081022',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                color: '#F8FAFC',
                transition: 'background-color 260ms ease',
              }}
            >
              {powerPhase === 'shutting-down' && (
                <>
                  <div
                    className="win-boot-spinner"
                    style={{
                      width: '28px',
                      height: '28px',
                      borderRadius: '999px',
                      border: '2.5px solid rgba(56, 189, 248, 0.25)',
                      borderTopColor: '#38BDF8',
                    }}
                  />
                  <span style={{ fontSize: '0.96rem', fontWeight: 600, letterSpacing: '0.02em' }}>
                    Shutting down...
                  </span>
                </>
              )}
            </div>
          )}
          {/* Real Interactive Desktop Icons Layer (always clickable on desktop behind or when window minimized!) */}
          {!maximized && (
            <div
              className={activeApp && !minimized ? 'win-desktop-rail' : undefined}
              style={{
                position: activeApp && !minimized ? 'absolute' : 'static',
                left: '14px',
                top: '14px',
                zIndex: 2,
                width: activeApp && !minimized ? 'auto' : '100%',
                height: activeApp && !minimized ? 'auto' : '100%',
                display: 'flex',
                flexDirection: 'column',
                gap: '10px',
              }}
            >
              {(!activeApp || minimized) && (
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 600,
                      letterSpacing: '0.06em',
                      color: isDaylight ? '#1E293B' : 'rgba(226, 232, 240, 0.82)',
                      textShadow: isDaylight ? 'none' : '0 1px 2px rgba(0,0,0,0.85)',
                    }}
                  >
                    DESKTOP · OPEN AN APP
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    style={{
                      border: `1px solid ${winBorder}`,
                      borderRadius: '6px',
                      backgroundColor: isDaylight ? 'rgba(255,255,255,0.9)' : 'rgba(18, 22, 32, 0.88)',
                      color: winInk,
                      padding: '6px 10px',
                      minHeight: '32px',
                      fontSize: '0.72rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ← Back to 3D Studio
                  </button>
                </div>
              )}

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: activeApp && !minimized ? '74px' : 'repeat(auto-fill, minmax(74px, 84px))',
                  gap: '10px',
                  width: activeApp && !minimized ? 'auto' : '100%',
                  alignContent: 'start',
                }}
              >
                {[
                  { label: 'This PC', icon: <WindowsPcIcon size={34} />, onClick: () => navigateFolder('this-pc') },
                  { label: 'Projects 3D', icon: <WindowsBooksIcon size={34} />, onClick: () => openAppWindow('projects') },
                  { label: 'Games', icon: <WindowsFolderIcon size={36} />, onClick: () => navigateFolder('games') },
                  { label: 'Dino Runner', icon: <WindowsChromeIcon size={34} />, onClick: () => openAppWindow('dino') },
                  { label: 'Breaker Pro', icon: <WindowsBreakerIcon size={34} />, onClick: () => openAppWindow('breaker') },
                  { label: 'Notepad', icon: <WindowsNotepadIcon size={34} />, onClick: () => openAppWindow('notepad') },
                  { label: 'Terminal', icon: <WindowsTerminalIcon size={34} />, onClick: () => openAppWindow('terminal') },
                  { label: 'Recycle Bin', icon: <WindowsRecycleBinIcon size={34} />, onClick: () => navigateFolder('recycle-bin') },
                ].map((shortcut) => (
                  <button
                    key={shortcut.label}
                    type="button"
                    onClick={shortcut.onClick}
                    className="win-desktop-shortcut"
                    style={{
                      border: 'none',
                      borderRadius: '6px',
                      padding: '6px 4px',
                      background: 'transparent',
                      color: isDaylight ? '#0F172A' : '#F8FAFC',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '4px',
                      cursor: 'pointer',
                      fontSize: '0.68rem',
                      fontWeight: 500,
                      textShadow: isDaylight ? 'none' : '0 1px 3px rgba(0,0,0,0.85)',
                    }}
                  >
                    {shortcut.icon}
                    <span style={{ lineHeight: 1.15 }}>{shortcut.label}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Active Floating / Maximized OS Application Window */}
          {activeApp && !minimized && (
            <div
              style={{
                position: 'relative',
                zIndex: 5,
                width: maximized ? '100%' : 'min(800px, 100%)',
                height: maximized ? '100%' : 'min(548px, 100%)',
                transform: maximized ? 'none' : `translate3d(${dragOffset.x}px, ${dragOffset.y}px, 0)`,
                borderRadius: maximized ? 0 : '8px',
                border: maximized ? 'none' : `1px solid ${winBorder}`,
                backgroundColor: winSurface,
                color: winInk,
                boxShadow: maximized ? 'none' : '0 18px 42px rgba(0, 0, 0, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
              }}
            >
              {/* Draggable Title Bar with Minimize / Maximize / Close */}
              <div
                onPointerDown={handleTitlePointerDown}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  backgroundColor: winChrome,
                  borderBottom: `1px solid ${winBorder}`,
                  paddingLeft: '10px',
                  height: '38px',
                  flexShrink: 0,
                  cursor: maximized ? 'default' : 'grab',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  {activeApp === 'projects' ? (
                    <WindowsBooksIcon size={18} />
                  ) : activeApp === 'dino' ? (
                    <WindowsChromeIcon size={18} />
                  ) : activeApp === 'breaker' ? (
                    <WindowsBreakerIcon size={18} />
                  ) : activeApp === 'notepad' ? (
                    <WindowsNotepadIcon size={18} />
                  ) : activeApp === 'terminal' ? (
                    <WindowsTerminalIcon size={18} />
                  ) : (
                    <WindowsFolderIcon size={20} />
                  )}
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {windowTitle}
                  </span>
                </div>

                <div style={{ display: 'flex', alignItems: 'stretch', height: '100%', flexShrink: 0 }}>
                  {activeApp !== 'explorer' && (
                    <button
                      type="button"
                      onClick={() => setActiveApp('explorer')}
                      style={{
                        border: 'none',
                        borderLeft: `1px solid ${winBorder}`,
                        background: 'transparent',
                        color: winInk,
                        padding: '0 10px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      &lt;- Explorer
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      foley.playMechanicalClick();
                      setMinimized(true);
                    }}
                    aria-label="Minimize window to taskbar"
                    style={{ border: 'none', background: 'transparent', color: winInk, width: '38px', fontSize: '0.85rem', cursor: 'pointer' }}
                  >
                    —
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      foley.playMechanicalClick();
                      setMaximized((m) => !m);
                    }}
                    aria-label={maximized ? 'Restore window size' : 'Maximize window'}
                    style={{ border: 'none', background: 'transparent', color: winInk, width: '38px', fontSize: '0.82rem', cursor: 'pointer' }}
                  >
                    {maximized ? '❐' : '□'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      foley.playMechanicalClick();
                      if (activeApp !== 'explorer') {
                        setActiveApp('explorer');
                      } else {
                        setActiveApp(null);
                      }
                    }}
                    aria-label="Close active window"
                    style={{ border: 'none', background: '#C42B1C', color: '#FFFFFF', width: '44px', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>
              </div>

              {/* File Explorer Toolbar & Live Search Bar */}
              {activeApp === 'explorer' && (
                <>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '7px 10px',
                      backgroundColor: winSurface,
                      borderBottom: `1px solid ${winBorder}`,
                      flexWrap: 'wrap',
                      flexShrink: 0,
                    }}
                  >
                    <button
                      type="button"
                      disabled={historyIdx <= 0}
                      onClick={() => {
                        foley.playMechanicalClick();
                        setHistoryIdx((i) => Math.max(0, i - 1));
                      }}
                      aria-label="Back"
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '4px',
                        border: `1px solid ${winBorder}`,
                        background: 'transparent',
                        color: historyIdx <= 0 ? winMuted : winInk,
                        cursor: historyIdx <= 0 ? 'default' : 'pointer',
                      }}
                    >
                      ←
                    </button>
                    <button
                      type="button"
                      disabled={historyIdx >= folderHistory.length - 1}
                      onClick={() => {
                        foley.playMechanicalClick();
                        setHistoryIdx((i) => Math.min(folderHistory.length - 1, i + 1));
                      }}
                      aria-label="Forward"
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '4px',
                        border: `1px solid ${winBorder}`,
                        background: 'transparent',
                        color: historyIdx >= folderHistory.length - 1 ? winMuted : winInk,
                        cursor: historyIdx >= folderHistory.length - 1 ? 'default' : 'pointer',
                      }}
                    >
                      →
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateFolder(currentFolder === 'games' ? 'desktop' : 'this-pc')}
                      aria-label="Up one level"
                      style={{
                        width: '28px',
                        height: '28px',
                        borderRadius: '4px',
                        border: `1px solid ${winBorder}`,
                        background: 'transparent',
                        color: winInk,
                        cursor: 'pointer',
                      }}
                    >
                      ↑
                    </button>

                    <div
                      style={{
                        flex: '1 1 160px',
                        minWidth: 0,
                        height: '28px',
                        padding: '0 10px',
                        borderRadius: '4px',
                        border: `1px solid ${winBorder}`,
                        backgroundColor: isDaylight ? '#F8FAFC' : '#141519',
                        display: 'flex',
                        alignItems: 'center',
                        fontSize: '0.75rem',
                        color: winInk,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {FOLDER_META[currentFolder].path}
                    </div>

                    <input
                      type="search"
                      value={searchFilter}
                      onChange={(e) => setSearchFilter(e.target.value)}
                      placeholder={`Search ${FOLDER_META[currentFolder].label}`}
                      aria-label="Search current folder"
                      style={{
                        width: '148px',
                        height: '28px',
                        padding: '0 8px',
                        borderRadius: '4px',
                        border: `1px solid ${winBorder}`,
                        backgroundColor: isDaylight ? '#F8FAFC' : '#141519',
                        color: winInk,
                        fontSize: '16px',
                      }}
                    />

                    <button
                      type="button"
                      onClick={() => {
                        foley.playMechanicalClick();
                        setViewMode((m) => (m === 'grid' ? 'list' : 'grid'));
                      }}
                      style={{
                        height: '28px',
                        padding: '0 8px',
                        borderRadius: '4px',
                        border: `1px solid ${winBorder}`,
                        background: 'transparent',
                        color: winInk,
                        fontSize: '0.72rem',
                        cursor: 'pointer',
                      }}
                    >
                      {viewMode === 'grid' ? 'List View' : 'Grid View'}
                    </button>
                  </div>
                </>
              )}

              {/* Window Body */}
              <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', display: 'flex' }}>
                {activeApp === 'explorer' && (
                  <aside
                    className="win-explorer-sidebar"
                    style={{
                      width: '164px',
                      flexShrink: 0,
                      backgroundColor: winSidebar,
                      borderRight: `1px solid ${winBorder}`,
                      padding: '8px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '3px',
                      fontSize: '0.76rem',
                    }}
                  >
                    {(
                      [
                        { id: 'games', label: 'Games (Arcade)' },
                        { id: 'desktop', label: 'Desktop' },
                        { id: 'documents', label: 'Documents' },
                        { id: 'pictures', label: 'Pictures (Builds)' },
                        { id: 'this-pc', label: 'This PC' },
                        { id: 'recycle-bin', label: 'Recycle Bin' },
                      ] as const
                    ).map((item) => {
                      const active = currentFolder === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => navigateFolder(item.id)}
                          style={{
                            textAlign: 'left',
                            padding: '6px 9px',
                            borderRadius: '4px',
                            border: 'none',
                            backgroundColor: active ? (isDaylight ? '#E0F2FE' : '#333741') : 'transparent',
                            color: winInk,
                            fontWeight: active ? 600 : 400,
                            cursor: 'pointer',
                          }}
                        >
                          {item.label}
                        </button>
                      );
                    })}

                    <div style={{ height: '1px', backgroundColor: winBorder, margin: '6px 4px' }} />

                    <button
                      type="button"
                      onClick={() => openAppWindow('projects')}
                      style={{ textAlign: 'left', padding: '6px 9px', border: 'none', background: 'transparent', color: '#F59E0B', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Projects (3D Books)
                    </button>
                    <button
                      type="button"
                      onClick={() => openAppWindow('notepad')}
                      style={{ textAlign: 'left', padding: '6px 9px', border: 'none', background: 'transparent', color: '#38BDF8', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Open Notepad
                    </button>
                    <button
                      type="button"
                      onClick={() => openAppWindow('terminal')}
                      style={{ textAlign: 'left', padding: '6px 9px', border: 'none', background: 'transparent', color: '#38BDF8', fontWeight: 600, cursor: 'pointer' }}
                    >
                      Open Terminal
                    </button>
                  </aside>
                )}

                <div
                  style={{
                    flex: 1,
                    padding: activeApp === 'projects' ? 0 : 'clamp(12px, 2vw, 18px)',
                    minWidth: 0,
                    minHeight: 0,
                    display: activeApp === 'projects' ? 'flex' : 'block',
                  }}
                >
                  {activeApp === 'projects' ? (
                    <BooksShowcase
                      books={projectBooks}
                      heroTitle="Projects"
                      navTitle="Portfolio Volumes · 3D Shelf"
                      isDaylight={isDaylight}
                      onOpenCaseStudy={(book) => {
                        const match = PORTFOLIO_PROJECTS.find((p) => p.id === book.id);
                        if (match) onOpenCaseStudy(match);
                      }}
                    />
                  ) : activeApp === 'dino' ? (
                    <OfflineDinoCanvas isDaylight={isDaylight} wifiOnline={wifiOnline} onToggleWifi={handleToggleWifi} />
                  ) : activeApp === 'breaker' ? (
                    <BlockBreakerCanvas isDaylight={isDaylight} />
                  ) : activeApp === 'notepad' ? (
                    <NotepadApp isDaylight={isDaylight} initialText={notepadPreset} />
                  ) : activeApp === 'terminal' ? (
                    <TerminalApp
                      onLaunchApp={(app) => (app === 'desktop' ? navigateFolder('games') : openAppWindow(app))}
                      onOpenSkills={onOpenSkills}
                      onOpenArchive={() => onOpenArchive('projects')}
                      onExitPC={onClose}
                      onShutdownPC={handleShutdown}
                    />
                  ) : currentFolder === 'games' ? (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: viewMode === 'list' ? '1fr' : 'repeat(auto-fit, minmax(210px, 1fr))',
                        gap: '10px',
                      }}
                    >
                      {[
                        {
                          title: 'Dino Runner',
                          sub: 'File folder · Chrome Offline Pro',
                          meta: `Best: ${String(dinoHi).padStart(5, '0')}`,
                          onClick: () => openAppWindow('dino'),
                        },
                        {
                          title: 'Block Breaker Pro',
                          sub: 'File folder · 4-Level Power-Up Arcade',
                          meta: `Best: ${String(breakerHi).padStart(4, '0')}`,
                          onClick: () => openAppWindow('breaker'),
                        },
                      ]
                        .filter((f) => filterMatches(f.title + f.sub))
                        .map((item) => (
                          <button
                            key={item.title}
                            type="button"
                            onClick={item.onClick}
                            className="win-folder-item"
                            style={{
                              padding: viewMode === 'list' ? '10px 14px' : '14px',
                              borderRadius: '6px',
                              border: `1px solid ${winBorder}`,
                              backgroundColor: winCard,
                              color: winInk,
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                            }}
                          >
                            <WindowsFolderIcon size={viewMode === 'list' ? 32 : 50} />
                            <div style={{ minWidth: 0, flex: 1 }}>
                              <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{item.title}</div>
                              <div style={{ fontSize: '0.73rem', color: winMuted }}>{item.sub}</div>
                              <div style={{ fontSize: '0.7rem', color: '#38BDF8', fontWeight: 600, marginTop: '2px' }}>{item.meta}</div>
                            </div>
                          </button>
                        ))}
                    </div>
                  ) : currentFolder === 'desktop' ? (
                    <div style={{ display: 'grid', gridTemplateColumns: viewMode === 'list' ? '1fr' : 'repeat(auto-fill, minmax(185px, 1fr))', gap: '10px' }}>
                      {[
                        { title: 'Projects 3D Bookshelf', sub: '11 Interactive 3D Project Volumes', icon: <WindowsBooksIcon size={38} />, run: () => openAppWindow('projects') },
                        { title: 'Games (Arcade)', sub: 'Folder · Dino Runner & Breaker Pro', icon: <WindowsFolderIcon size={38} />, run: () => navigateFolder('games') },
                        { title: 'Pictures', sub: '11 Project Captures', icon: <WindowsFolderIcon size={36} />, run: () => navigateFolder('pictures') },
                        { title: 'Documents', sub: 'Resume & Skills notes', icon: <WindowsFolderIcon size={36} />, run: () => navigateFolder('documents') },
                        { title: 'notes.txt', sub: 'Notepad text file', icon: <WindowsNotepadIcon size={36} />, run: () => openAppWindow('notepad') },
                        { title: 'Terminal.exe', sub: 'Windows Command Line', icon: <WindowsTerminalIcon size={36} />, run: () => openAppWindow('terminal') },
                      ]
                        .filter((f) => filterMatches(f.title + f.sub))
                        .map((item) => (
                          <button
                            key={item.title}
                            type="button"
                            onClick={item.run}
                            className="win-folder-item"
                            style={{
                              padding: '12px',
                              borderRadius: '6px',
                              border: `1px solid ${winBorder}`,
                              backgroundColor: winCard,
                              color: winInk,
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                            }}
                          >
                            {item.icon}
                            <div style={{ minWidth: 0 }}>
                              <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.title}</div>
                              <div style={{ fontSize: '0.7rem', color: winMuted }}>{item.sub}</div>
                            </div>
                          </button>
                        ))}
                    </div>
                  ) : currentFolder === 'documents' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {[
                        {
                          title: 'Resume_Nagarjuna_Shiva.txt',
                          desc: 'Complete 1-page Web Developer Resume (Summary, Stack, Experience, Projects, Education)',
                          run: () => openAppWindow('notepad', { noteText: RESUME_DOC_TEXT }),
                        },
                        { title: 'skills_matrix.txt', desc: 'AI Workflows, Frontend, Backend & Deployment', run: () => openAppWindow('notepad', { noteText: SKILLS_DOC_TEXT }) },
                        { title: 'notes.txt', desc: 'Editable portfolio & deployment checklist', run: () => openAppWindow('notepad') },
                      ]
                        .filter((f) => filterMatches(f.title + f.desc))
                        .map((doc) => (
                          <button
                            key={doc.title}
                            type="button"
                            onClick={doc.run}
                            className="win-folder-item"
                            style={{
                              padding: '11px 14px',
                              borderRadius: '6px',
                              border: `1px solid ${winBorder}`,
                              backgroundColor: winCard,
                              color: winInk,
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '12px',
                            }}
                          >
                            <WindowsNotepadIcon size={32} />
                            <div>
                              <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{doc.title}</div>
                              <div style={{ fontSize: '0.74rem', color: winMuted }}>{doc.desc}</div>
                            </div>
                          </button>
                        ))}
                    </div>
                  ) : currentFolder === 'pictures' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '0.76rem', color: winMuted }}>
                          {PORTFOLIO_PROJECTS.length} live project screenshots
                        </span>
                        <button
                          type="button"
                          onClick={() => openAppWindow('projects')}
                          style={{
                            border: 'none',
                            borderRadius: '6px',
                            backgroundColor: '#0078D4',
                            color: '#FFFFFF',
                            padding: '6px 12px',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer',
                          }}
                        >
                          Open in 3D Bookshelf →
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: '10px' }}>
                        {PORTFOLIO_PROJECTS.filter((p) => p.imageUrl && filterMatches(p.title + p.subtitle)).map((proj) => (
                          <button
                            key={proj.id}
                            type="button"
                            onClick={() => onOpenCaseStudy(proj)}
                            className="win-folder-item"
                            style={{
                              padding: '8px',
                              borderRadius: '6px',
                              border: `1px solid ${winBorder}`,
                              backgroundColor: winCard,
                              color: winInk,
                              textAlign: 'left',
                              cursor: 'pointer',
                              display: 'flex',
                              flexDirection: 'column',
                              gap: '6px',
                            }}
                          >
                            <img
                              src={proj.imageUrl}
                              alt={proj.title}
                              loading="lazy"
                              decoding="async"
                              style={{ width: '100%', aspectRatio: '16 / 9', objectFit: 'cover', objectPosition: 'top center', borderRadius: '4px' }}
                            />
                            <div style={{ fontWeight: 600, fontSize: '0.78rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {proj.title}.png
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : currentFolder === 'this-pc' ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
                      {[
                        { name: 'Local Disk (C:)', free: '142 GB free of 256 GB', pct: '45%', run: () => navigateFolder('games') },
                        { name: 'Portfolio Vault (D:)', free: '11 Live Builds Deployed', pct: '68%', run: () => navigateFolder('pictures') },
                      ].map((drive) => (
                        <button
                          key={drive.name}
                          type="button"
                          onClick={drive.run}
                          className="win-folder-item"
                          style={{
                            padding: '14px',
                            borderRadius: '6px',
                            border: `1px solid ${winBorder}`,
                            backgroundColor: winCard,
                            color: winInk,
                            textAlign: 'left',
                            cursor: 'pointer',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '8px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 600, fontSize: '0.88rem' }}>
                            <WindowsPcIcon size={28} />
                            <span>{drive.name}</span>
                          </div>
                          <div style={{ width: '100%', height: '8px', borderRadius: '4px', backgroundColor: isDaylight ? '#E2E8F0' : '#111827', overflow: 'hidden' }}>
                            <div style={{ width: drive.pct, height: '100%', backgroundColor: '#0078D4' }} />
                          </div>
                          <span style={{ fontSize: '0.72rem', color: winMuted }}>{drive.free}</span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.8rem', color: winMuted }}>
                          {recycleItems.length === 0 ? 'Recycle Bin is empty.' : `${recycleItems.length} discarded AI-slop files`}
                        </span>
                        {recycleItems.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              foley.playPaperFlick();
                              setRecycleItems([]);
                            }}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '4px',
                              border: `1px solid ${winBorder}`,
                              background: 'transparent',
                              color: winInk,
                              fontSize: '0.74rem',
                              cursor: 'pointer',
                            }}
                          >
                            Empty Recycle Bin
                          </button>
                        )}
                      </div>
                      {recycleItems.map((f) => (
                        <div
                          key={f}
                          style={{
                            padding: '9px 12px',
                            borderRadius: '4px',
                            border: `1px solid ${winBorder}`,
                            backgroundColor: winCard,
                            fontSize: '0.8rem',
                            color: winMuted,
                          }}
                        >
                          {f}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Windows 11 Start Menu Popup */}
          {startMenuOpen && (
            <div
              role="menu"
              aria-label="Windows Start Menu"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute',
                bottom: '10px',
                left: '50%',
                transform: 'translateX(-50%)',
                zIndex: 25,
                width: 'min(420px, calc(100% - 20px))',
                borderRadius: '8px',
                border: `1px solid ${winBorder}`,
                backgroundColor: isDaylight ? 'rgba(248, 250, 252, 0.97)' : 'rgba(28, 30, 36, 0.97)',
                color: winInk,
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
                padding: '14px',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              <input
                type="search"
                value={startQuery}
                onChange={(e) => setStartQuery(e.target.value)}
                placeholder="Search apps, files & settings"
                aria-label="Windows Start search"
                style={{
                  width: '100%',
                  height: '36px',
                  padding: '0 12px',
                  borderRadius: '18px',
                  border: `1px solid ${winBorder}`,
                  backgroundColor: isDaylight ? '#FFFFFF' : '#141519',
                  color: winInk,
                  fontSize: '16px',
                }}
              />

              <div style={{ fontSize: '0.72rem', fontWeight: 600, color: winMuted }}>Pinned</div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
                {filteredPinned.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={app.run}
                    className="win-folder-item"
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: '1px solid transparent',
                      background: 'transparent',
                      color: winInk,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '5px',
                      cursor: 'pointer',
                      fontSize: '0.68rem',
                      textAlign: 'center',
                    }}
                  >
                    {app.icon}
                    <span style={{ lineHeight: 1.15 }}>{app.label}</span>
                  </button>
                ))}
              </div>

              <div
                style={{
                  paddingTop: '10px',
                  borderTop: `1px solid ${winBorder}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  fontSize: '0.76rem',
                }}
              >
                <span style={{ fontWeight: 600 }}>{PORTFOLIO_PROFILE.name}</span>
                <button
                  type="button"
                  onClick={handleShutdown}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '4px',
                    border: `1px solid ${winBorder}`,
                    backgroundColor: '#C42B1C',
                    color: '#FFFFFF',
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Shut down
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Windows 11 Taskbar */}
        {powerPhase === 'on' && (
        <footer
          className="win-taskbar"
          style={{
            position: 'relative',
            zIndex: 20,
            height: '46px',
            flexShrink: 0,
            backgroundColor: isDaylight ? 'rgba(241, 245, 249, 0.95)' : 'rgba(22, 25, 32, 0.96)',
            borderTop: `1px solid ${winBorder}`,
            padding: '0 10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: winInk,
            fontSize: '0.72rem',
            gap: '8px',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            className="win-desktop-rail"
            style={{
              border: `1px solid ${winBorder}`,
              borderRadius: '4px',
              background: 'transparent',
              color: winInk,
              padding: '4px 9px',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            3D Room
          </button>

          {/* Centered Windows 11 App Dock */}
          <div className="win-taskbar-dock" style={{ display: 'flex', alignItems: 'center', gap: '4px', minWidth: 0 }}>
            {/* Windows Start 4-Pane Logo */}
            <button
              type="button"
              aria-label="Start Menu"
              aria-expanded={startMenuOpen}
              onClick={() => {
                foley.playMechanicalClick();
                setStartMenuOpen((o) => !o);
              }}
              style={{
                border: 'none',
                borderRadius: '4px',
                background: startMenuOpen ? (isDaylight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.1)') : 'transparent',
                padding: '7px',
                cursor: 'pointer',
                display: 'grid',
                gridTemplateColumns: '8px 8px',
                gap: '2px',
              }}
            >
              <span style={{ width: '8px', height: '8px', backgroundColor: '#38BDF8', borderRadius: '1px' }} />
              <span style={{ width: '8px', height: '8px', backgroundColor: '#38BDF8', borderRadius: '1px' }} />
              <span style={{ width: '8px', height: '8px', backgroundColor: '#0284C7', borderRadius: '1px' }} />
              <span style={{ width: '8px', height: '8px', backgroundColor: '#0284C7', borderRadius: '1px' }} />
            </button>

            {[
              { id: 'explorer' as const, label: 'File Explorer', icon: <WindowsFolderIcon size={20} /> },
              { id: 'projects' as const, label: 'Projects 3D Books', icon: <WindowsBooksIcon size={20} /> },
              { id: 'dino' as const, label: 'Chrome Dino', icon: <WindowsChromeIcon size={20} /> },
              { id: 'breaker' as const, label: 'Block Breaker', icon: <WindowsBreakerIcon size={20} /> },
              { id: 'notepad' as const, label: 'Notepad', icon: <WindowsNotepadIcon size={20} /> },
              { id: 'terminal' as const, label: 'Terminal', icon: <WindowsTerminalIcon size={20} /> },
            ].map((dock) => {
              const isFocused = activeApp === dock.id && !minimized;
              const isOpen = activeApp === dock.id;
              return (
                <button
                  key={dock.id}
                  type="button"
                  aria-label={dock.label}
                  onClick={() => {
                    if (isOpen && !minimized) {
                      setMinimized(true);
                    } else {
                      openAppWindow(dock.id);
                    }
                  }}
                  style={{
                    border: 'none',
                    borderRadius: '4px',
                    borderBottom: isFocused ? '2px solid #38BDF8' : isOpen ? '2px solid #64748B' : '2px solid transparent',
                    backgroundColor: isFocused ? (isDaylight ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)') : 'transparent',
                    padding: '4px 6px',
                    cursor: 'pointer',
                  }}
                >
                  {dock.icon}
                </button>
              );
            })}
          </div>

          {/* Right System Tray: Wi-Fi Offline Switch, Audio SFX, Clock */}
          <div className="win-taskbar-tray" style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
            <button
              type="button"
              onClick={handleToggleWifi}
              aria-label={wifiOnline ? 'Disconnect Wi-Fi (Test Chrome Offline Dino)' : 'Reconnect Wi-Fi'}
              title={wifiOnline ? 'Wi-Fi Connected (Click to go Offline)' : 'No Internet (Click to Reconnect)'}
              style={{
                border: `1px solid ${wifiOnline ? winBorder : '#EF4444'}`,
                borderRadius: '4px',
                background: 'transparent',
                color: wifiOnline ? '#38BDF8' : '#EF4444',
                padding: '3px 6px',
                fontSize: '0.68rem',
                fontWeight: 600,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
              }}
            >
              {wifiOnline ? 'Wi-Fi' : 'Offline'}
            </button>

            <button
              type="button"
              onClick={onToggleSfx}
              aria-label={sfxEnabled ? 'Mute sound' : 'Unmute sound'}
              className="win-desktop-rail"
              style={{
                border: `1px solid ${winBorder}`,
                borderRadius: '4px',
                background: 'transparent',
                color: sfxEnabled ? '#38BDF8' : winMuted,
                padding: '3px 6px',
                fontSize: '0.68rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {sfxEnabled ? 'SFX ON' : 'Muted'}
            </button>

            <div className="win-tray-clock" style={{ textAlign: 'right', lineHeight: 1.12, fontVariantNumeric: 'tabular-nums', flexShrink: 0 }}>
              <div style={{ fontWeight: 600 }}>{istClockFmt.format(now)}</div>
              <div style={{ fontSize: '0.62rem', color: winMuted }}>{istDateFmt.format(now)}</div>
            </div>
          </div>
        </footer>
        )}

        {/* Physical Monitor Chin Bezel + Windows Logo + Dynamic Power LED */}
        <div className="win-pc-chin" aria-hidden="true">
          <span>WORKSTATION · 27&quot; QHD IPS</span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', color: powerPhase === 'off' ? '#475569' : '#cbd5e1' }}>
            <span style={{ width: '6px', height: '6px', background: powerPhase === 'off' ? '#334155' : '#38BDF8', display: 'inline-block' }} />
            <span>WINDOWS 11 PC</span>
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
            <span>{powerPhase === 'off' ? 'STBY' : powerPhase === 'shutting-down' ? 'DOWN' : 'PWR'}</span>
            <span
              style={{
                width: '6px',
                height: '6px',
                borderRadius: '999px',
                backgroundColor:
                  powerPhase === 'off' ? '#F59E0B' : powerPhase === 'shutting-down' ? '#EF4444' : '#22C55E',
                boxShadow:
                  powerPhase === 'off'
                    ? '0 0 5px #F59E0B'
                    : powerPhase === 'shutting-down'
                      ? '0 0 6px #EF4444'
                      : '0 0 6px #22C55E',
                display: 'inline-block',
              }}
            />
          </span>
        </div>
        </div>
        {/* Physical Brushed Metal Monitor Stand Neck & Base (Desktop) */}
        <div className="win-pc-stand-neck" aria-hidden="true" />
        <div className="win-pc-stand-neck win-pc-stand-foot" aria-hidden="true" />
      </div>
    </div>
  );
}
