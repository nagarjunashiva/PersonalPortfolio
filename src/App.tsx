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
import { MobileWebtoon } from './scenes/MobileWebtoon';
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
    resetColdOpenForReplay,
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

  const [arsenalTab, setArsenalTab] = useState<'about' | 'contact' | null>(null);
  const [mobileDeckRequest, setMobileDeckRequest] = useState<{ hub: HubId | null; seq: number } | null>(null);

  const handleColdOpenDone = useCallback(() => {
    markColdOpenComplete();
    setActiveView('room');
  }, [markColdOpenComplete]);

  const handleReplayOrigin = useCallback(() => {
    resetColdOpenForReplay();
    setDiving(false);
    setSelectedCase(null);
    setArsenalTab(null);
    setActiveView('cold-open');
  }, [resetColdOpenForReplay]);

  const handleNavigateHome = useCallback(() => {
    foley.playMechanicalClick();
    if (activeView === 'brain' || diving) {
      foley.playZoomWhoosh(true);
    }
    setDiving(false);
    setSelectedCase(null);
    setArsenalTab(null);
    setActiveHub(null);
    setMobileDeckRequest((prev) => ({ hub: null, seq: (prev?.seq ?? 0) + 1 }));
    setActiveView('room');
  }, [activeView, diving]);

  const handleNavigateHub = useCallback(
    (hub: HubId) => {
      foley.playPaperFlick();
      setHoverInfo(null);
      setSelectedCase(null);
      setArsenalTab(null);
      setActiveHub(hub);
      if (isMobile) {
        if (hub === 'skills') {
          document.getElementById('mobile-skills')?.scrollIntoView({
            behavior: reducedMotion ? 'auto' : 'smooth',
            block: 'start',
          });
        } else if (hub === 'about' || hub === 'contact') {
          setArsenalTab(hub);
        } else {
          setMobileDeckRequest((prev) => ({ hub, seq: (prev?.seq ?? 0) + 1 }));
        }
        return;
      }
      setDiving(false);
      setActiveHub(hub);
      setHubSeq((s) => s + 1);
      setActiveView('brain');
    },
    [isMobile, reducedMotion]
  );

  const handleOpenSkills = useCallback(() => {
    foley.playPaperFlick();
    setHoverInfo(null);
    setSelectedCase(null);
    setArsenalTab(null);
    setDiving(false);
    if (isMobile) {
      document.getElementById('mobile-skills')?.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
      return;
    }
    setActiveView('skills');
  }, [isMobile, reducedMotion]);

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

  // Global ESC interruptibility stack (case study -> arsenal -> mid-dive abort -> brain exit)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (selectedCase) {
        setSelectedCase(null);
        return;
      }
      if (arsenalTab) {
        setArsenalTab(null);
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
  }, [selectedCase, arsenalTab, diving, activeView]);

  const r3fPaused =
    isMobile ||
    activeView === 'brain' ||
    activeView === 'skills' ||
    Boolean(selectedCase) ||
    Boolean(arsenalTab);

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
        onOpenArsenal={(tab) => {
          foley.playPaperFlick();
          setHoverInfo(null);
          setArsenalTab(tab);
        }}
      />

      {/* Desktop R3F 3D Studio (Lazy-loaded so Cold Open + HUD hit instant First Paint) */}
      {!isMobile && (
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
            paused={r3fPaused}
            diving={diving}
            reducedMotion={reducedMotion}
            coffeeCount={coffeeCount}
            onIncrementCoffee={incrementCoffee}
            onToggleTheme={toggleTheme}
            onToggleDebug={toggleDebugMode}
            onOpenBookshelf={handleOpenSkills}
            onOpenMonitorShowcase={(hub) => {
              setActiveHub(hub ?? 'projects');
              setHubSeq((s) => s + 1);
              setActiveView('brain');
            }}
            onOpenSkills={handleOpenSkills}
            onStartHeadDive={handleStartHeadDive}
            onDiveComplete={handleDiveComplete}
            onHoverTarget={setHoverInfo}
            onUpdateTelemetry={setTelemetry}
          />
        </Suspense>
      )}

      {/* Mobile Touch-First Vertical Webtoon (< 768px) */}
      {isMobile && activeView !== 'cold-open' && (
        <MobileWebtoon
          theme={theme}
          reducedMotion={reducedMotion}
          deckHubRequest={mobileDeckRequest}
          onIncrementCoffee={incrementCoffee}
          onToggleTheme={toggleTheme}
          onSelectProject={handleSelectProject}
          onOpenArsenal={(tab) => setArsenalTab(tab)}
        />
      )}

      {/* Act I: Minimalist Loader + 2.5s Deadpan Comic Cold Open */}
      {activeView === 'cold-open' && (
        <ColdOpen onComplete={handleColdOpenDone} reducedMotion={reducedMotion} />
      )}

      {/* Act III: ImageScatter Archive over AnimatedRays */}
      {activeView === 'brain' && !isMobile && (
        <BrainCanvas
          theme={theme}
          initialHub={activeHub}
          hubSeq={hubSeq}
          reducedMotion={reducedMotion}
          onExitToRoom={handleNavigateHome}
          onSelectProject={handleSelectProject}
          onOpenSkills={handleOpenSkills}
          onOpenArsenal={(tab) => setArsenalTab(tab)}
        />
      )}

      {/* Dedicated Outer Skills Section */}
      {activeView === 'skills' && !isMobile && (
        <SkillsSection
          theme={theme}
          reducedMotion={reducedMotion}
          onExitToRoom={handleNavigateHome}
          onNavigateHub={handleNavigateHub}
          onOpenContact={() => setArsenalTab('contact')}
        />
      )}

      {/* Desktop Diegetic X-Ray Cursor */}
      {!isMobile && activeView === 'room' && !selectedCase && !arsenalTab && (
        <XRayCursor
          hoverInfo={hoverInfo}
          enabled={!diving}
          reducedMotion={reducedMotion}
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

      {/* Origin, Skills Arsenal & Contact Drawer */}
      {arsenalTab && (
        <ArsenalDrawer
          initialTab={arsenalTab}
          coffeeCount={coffeeCount}
          reducedMotion={reducedMotion}
          onClose={() => setArsenalTab(null)}
          onReplayOrigin={handleReplayOrigin}
        />
      )}
    </>
  );
}
