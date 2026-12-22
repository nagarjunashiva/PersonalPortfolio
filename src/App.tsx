import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import type {
  AppView,
  DebugTelemetry,
  HubId,
  ProjectItem,
  RoomHoverInfo,
} from './types/portfolio';
import {
  useReducedMotion,
  useStudioPreferences,
  useViewportBreakpoint,
} from './hooks/useAppState';
import { ComicFilters } from './components/ComicFilters';
import { EditorialHUD } from './components/hud/EditorialHUD';
import { XRayCursor } from './components/XRayCursor';
import { ColdOpen } from './scenes/ColdOpen';
import { BrainCanvas } from './canvas/BrainCanvas';
import { CaseStudyModal } from './components/CaseStudyModal';
import { ArsenalDrawer } from './components/ArsenalDrawer';
import { MonitorTerminalModal } from './components/MonitorTerminalModal';
import { StudioCodexModal } from './components/StudioCodexModal';
import { SkillsSection } from './scenes/SkillsSection';
import { foley } from './audio/foley';

const LazyDigitalHome3D = lazy(() => import('./scenes/DigitalHome3D'));

const INITIAL_TELEMETRY: DebugTelemetry = {
  fps: 60,
  drawCalls: 0,
  triangles: 0,
  geometries: 0,
  textures: 0,
  cursorNdcX: 0,
  cursorNdcY: 0,
};

export default function App() {
  const reducedMotion = useReducedMotion();
  const isMobile = useViewportBreakpoint(899);
  const {
    theme,
    toggleTheme,
    sfxEnabled,
    toggleSfx,
    debugMode,
    toggleDebugMode,
    coffeeCount,
    incrementCoffee,
    coldOpenSeen,
    markColdOpenComplete,
  } = useStudioPreferences();

  const [activeView, setActiveView] = useState<AppView>(coldOpenSeen ? 'room' : 'cold-open');
  const [diving, setDiving] = useState(false);
  const [activeHub, setActiveHub] = useState<HubId | null>(null);
  const [hubSeq, setHubSeq] = useState(0);
  const [hoverInfo, setHoverInfo] = useState<RoomHoverInfo | null>(null);
  const [telemetry, setTelemetry] = useState<DebugTelemetry>(INITIAL_TELEMETRY);

  const [selectedCase, setSelectedCase] = useState<{
    project: ProjectItem;
    sourceRect: DOMRect | null;
  } | null>(null);

  const [contactOpen, setContactOpen] = useState(false);
  const [codexOpen, setCodexOpen] = useState(false);
  const [monitorPCOpen, setMonitorPCOpen] = useState(false);
  const [pcPoweredOff, setPcPoweredOff] = useState(false);

  const handleColdOpenDone = useCallback(() => {
    markColdOpenComplete();
    setActiveView('room');
  }, [markColdOpenComplete]);

  const handleNavigateHome = useCallback(() => {
    foley.playMechanicalClick();
    if (activeView === 'brain' || diving) {
      foley.playZoomWhoosh(true);
    }
    setDiving(false);
    setSelectedCase(null);
    setContactOpen(false);
    setCodexOpen(false);
    setMonitorPCOpen(false);
    setActiveHub(null);
    setActiveView('room');
  }, [activeView, diving]);

  const handleNavigateHub = useCallback((hub: HubId) => {
    foley.playPaperFlick();
    setHoverInfo(null);
    setSelectedCase(null);
    setContactOpen(false);
    setCodexOpen(false);
    setMonitorPCOpen(false);
    setDiving(false);
    setActiveHub(hub);
    setHubSeq((s) => s + 1);
    setActiveView('brain');
  }, []);

  const handleOpenSkills = useCallback(() => {
    foley.playPaperFlick();
    setHoverInfo(null);
    setSelectedCase(null);
    setContactOpen(false);
    setCodexOpen(false);
    setMonitorPCOpen(false);
    setDiving(false);
    setActiveView('skills');
  }, []);

  const handleStartHeadDive = useCallback(() => {
    setHoverInfo(null);
    setActiveHub(null);
    setDiving(true);
  }, []);

  const handleDiveComplete = useCallback(() => {
    setDiving(false);
    setActiveView('brain');
  }, []);

  const handleSelectProject = useCallback(
    (project: ProjectItem, sourceEl: HTMLElement | null) => {
      const rect = sourceEl ? sourceEl.getBoundingClientRect() : null;
      setSelectedCase({ project, sourceRect: rect });
    },
    []
  );

  // Global ESC interruptibility stack (case study -> monitor PC -> arsenal -> mid-dive abort -> brain exit)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedCase) {
        setSelectedCase(null);
        return;
      }
      if (monitorPCOpen) {
        return;
      }
      if (codexOpen) {
        setCodexOpen(false);
        return;
      }
      if (contactOpen) {
        setContactOpen(false);
        return;
      }
      if (diving) {
        foley.playZoomWhoosh(true);
        setDiving(false);
        return;
      }
      if (activeView === 'brain' || activeView === 'skills') {
        foley.playZoomWhoosh(true);
        setActiveView('room');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedCase, monitorPCOpen, codexOpen, contactOpen, diving, activeView]);

  const r3fPaused =
    activeView === 'brain' ||
    activeView === 'skills' ||
    monitorPCOpen ||
    codexOpen ||
    Boolean(selectedCase) ||
    contactOpen;

  return (
    <>
      <ComicFilters
        reducedMotion={reducedMotion}
        active={activeView !== 'brain' && activeView !== 'skills'}
      />

      <EditorialHUD
        theme={theme}
        onToggleTheme={toggleTheme}
        sfxEnabled={sfxEnabled}
        onToggleSfx={toggleSfx}
        debugMode={debugMode}
        onToggleDebug={toggleDebugMode}
        activeView={activeView}
        activeHub={activeHub}
        telemetry={telemetry}
        isMobile={isMobile}
        onNavigateHome={handleNavigateHome}
        onNavigateHub={handleNavigateHub}
        onOpenSkills={handleOpenSkills}
        onOpenContact={() => {
          foley.playPaperFlick();
          setHoverInfo(null);
          setContactOpen(true);
        }}
      />

      {/* Unified 3D Studio Home (Desktop + Tablet + 60fps Mobile Portrait Framing) */}
      <Suspense
        fallback={
          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'var(--bg-void)',
            }}
          />
        }
      >
        <LazyDigitalHome3D
          theme={theme}
          debugMode={debugMode}
          pcPoweredOff={pcPoweredOff}
          isMobile={isMobile}
          paused={r3fPaused}
          diving={diving}
          reducedMotion={reducedMotion}
          coffeeCount={coffeeCount}
          onIncrementCoffee={incrementCoffee}
          onToggleTheme={toggleTheme}
          onToggleDebug={toggleDebugMode}
          onOpenBookshelf={() => {
            setHoverInfo(null);
            setCodexOpen(true);
          }}
          onOpenMonitorShowcase={(hub) => {
            setActiveHub(hub ?? 'projects');
            setHubSeq((s) => s + 1);
            setActiveView('brain');
          }}
          onOpenMonitorPC={() => {
            setHoverInfo(null);
            setMonitorPCOpen(true);
          }}
          onOpenSkills={handleOpenSkills}
          onStartHeadDive={handleStartHeadDive}
          onDiveComplete={handleDiveComplete}
          onHoverTarget={setHoverInfo}
          onUpdateTelemetry={setTelemetry}
        />
      </Suspense>

      {/* Act I: Minimalist Loader + 2.5s Deadpan Comic Cold Open */}
      {activeView === 'cold-open' && (
        <ColdOpen onComplete={handleColdOpenDone} reducedMotion={reducedMotion} />
      )}

      {/* Act III: ImageScatter Archive over AnimatedRays (Responsive across Desktop & Mobile) */}
      {activeView === 'brain' && (
        <BrainCanvas
          theme={theme}
          isMobile={isMobile}
          initialHub={activeHub}
          hubSeq={hubSeq}
          reducedMotion={reducedMotion}
          onExitToRoom={handleNavigateHome}
          onSelectProject={handleSelectProject}
          onOpenSkills={handleOpenSkills}
          onOpenContact={() => setContactOpen(true)}
        />
      )}

      {/* Dedicated Outer Skills Section (Responsive across Desktop & Mobile) */}
      {activeView === 'skills' && (
        <SkillsSection
          theme={theme}
          reducedMotion={reducedMotion}
          onExitToRoom={handleNavigateHome}
          onNavigateHub={handleNavigateHub}
          onOpenContact={() => setContactOpen(true)}
        />
      )}

      {/* Desktop Diegetic X-Ray Cursor */}
      {!isMobile && activeView === 'room' && !selectedCase && !contactOpen && !codexOpen && !monitorPCOpen && (
        <XRayCursor
          hoverInfo={hoverInfo}
          enabled={!diving}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Interactive Windows 11 Workstation PC Modal */}
      {monitorPCOpen && (
        <MonitorTerminalModal
          theme={theme}
          sfxEnabled={sfxEnabled}
          bootFromPowerOff={pcPoweredOff}
          reducedMotion={reducedMotion}
          onBootComplete={() => setPcPoweredOff(false)}
          onShutdown={() => {
            setPcPoweredOff(true);
            setMonitorPCOpen(false);
          }}
          onToggleSfx={toggleSfx}
          onToggleTheme={toggleTheme}
          onClose={() => setMonitorPCOpen(false)}
          onOpenArchive={(hub) => handleNavigateHub(hub)}
          onOpenSkills={handleOpenSkills}
          onOpenCaseStudy={(proj) => {
            setMonitorPCOpen(false);
            handleSelectProject(proj, null);
          }}
        />
      )}

      {/* GSAP Flip Case Study Drawer */}
      {selectedCase && (
        <CaseStudyModal
          project={selectedCase.project}
          flipSourceRect={selectedCase.sourceRect}
          theme={theme}
          reducedMotion={reducedMotion}
          onClose={() => setSelectedCase(null)}
          onSwitchProject={(next) =>
            setSelectedCase({ project: next, sourceRect: null })
          }
        />
      )}

      {/* Interactive Studio Bookshelf Codex Monograph */}
      <StudioCodexModal
        isOpen={codexOpen}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
        onClose={() => setCodexOpen(false)}
      />

      {/* Contact Drawer */}
      {contactOpen && (
        <ArsenalDrawer onClose={() => setContactOpen(false)} />
      )}
    </>
  );
}
