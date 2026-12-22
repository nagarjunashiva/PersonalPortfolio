import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { foley } from '../audio/foley';
import { PORTFOLIO_PROFILE } from '../data/portfolio';
import { RESUME_PDF_FILENAME, RESUME_PDF_PATH } from '../utils/resume';

gsap.registerPlugin(useGSAP);

interface StudioCodexModalProps {
  isOpen: boolean;
  reducedMotion: boolean;
  isMobile?: boolean;
  onClose: () => void;
}

type ChapterId = 'motion' | 'architecture' | 'library' | 'dossier';

const CHAPTERS: Array<{ id: ChapterId; num: string; title: string; subtitle: string }> = [
  { id: 'motion', num: 'VOL I', title: 'Spring Physics Lab', subtitle: 'Live harmonic response & cadence bench' },
  { id: 'architecture', num: 'VOL II', title: 'Systems Pipeline', subtitle: 'Strict TypeScript, AI & edge delivery' },
  { id: 'library', num: 'VOL III', title: 'Annotated Shelf', subtitle: 'Craft references behind the builds' },
  { id: 'dossier', num: 'VOL IV', title: 'Archival CV Folio', subtitle: 'Official one-page PDF & credentials' },
];

const PIPELINE_STAGES = [
  {
    id: 'brief',
    step: '01 · INGEST & SPEC',
    title: 'Prompt & Schema Calibration',
    latency: '14ms validation',
    summary: 'Translate requirements into strict TypeScript domain types and structured JSON contracts before rendering a single component.',
    code: 'type BuildContract = Readonly<{ id: string; strict: true; fallback: null }>;',
    guardrail: 'Zero runtime `any` leaks across form inputs and external REST responses.',
  },
  {
    id: 'state',
    step: '02 · ENGINE & STATE',
    title: 'Predictable State & Filtering',
    latency: '0.4ms memo pass',
    summary: 'Isolate derived queries (Keeper warranty expiries, Cine multi-genre filters) with pure memoized selectors and local persistence.',
    code: 'const activeItems = useMemo(() => filterByWindow(items, range), [items, range]);',
    guardrail: 'Deterministic state transitions and zero cascading re-render waterfalls.',
  },
  {
    id: 'motion',
    step: '03 · FRAME BUDGET',
    title: 'GPU-Only Kinetic Polish',
    latency: '< 8ms frame',
    summary: 'Animate solely composite-layer transforms & opacity inside scoped GSAP contexts with mid-flight interruption cleanup.',
    code: 'gsap.to(el, { y: 0, scale: 1, duration: 0.36, ease: "power3.out" });',
    guardrail: 'Instant `prefers-reduced-motion` bypass on both CSS keyframes and WebGL loops.',
  },
  {
    id: 'edge',
    step: '04 · SHIP TO EDGE',
    title: 'CI Check & Vercel Production',
    latency: '11 live deployments',
    summary: 'Gate every push behind `tsc --noEmit`, Vite bundle tree-shaking, mobile overflow checks, and instant edge rollout.',
    code: 'npm run typecheck && npm run build && vercel --prod',
    guardrail: '11 production web applications live with verified mobile viewports.',
  },
];

const ANNOTATED_BOOKS = [
  {
    title: 'The Design of Everyday Things',
    author: 'Don Norman',
    tag: 'DISCOVERABILITY & FEEDBACK',
    note: 'Why the 3D workstation pairs quiet ambient visuals with crisp signifiers — every object answers clearly when hovered or tapped.',
    appliedIn: 'Applied in: Studio Room X-Ray Signifiers & Windows 11 OS Taskbar',
  },
  {
    title: 'Refactoring UI',
    author: 'Adam Wathan & Steve Schoger',
    tag: 'HIERARCHY & SPACING',
    note: 'Replaced noisy box borders with clear typographic scale, restrained color accents, and disciplined whitespace breathing room.',
    appliedIn: 'Applied in: Keeper Warranty Dashboard & Tala Cacao Storefront',
  },
  {
    title: 'A Philosophy of Software Design',
    author: 'John Ousterhout',
    tag: 'DEEP MODULES',
    note: 'Keep external interfaces dead-simple while encapsulating Web Audio, WebGL texture synthesis, and spring loops cleanly under the hood.',
    appliedIn: 'Applied in: Modular Canvas Games & Procedural Foley Engine',
  },
  {
    title: 'Designing Interfaces',
    author: 'Jenifer Tidwell',
    tag: 'PROGRESSIVE DISCLOSURE',
    note: 'Heavy technical detail stays neatly tucked inside inspectable Spreads, Explorer Windows, and Case Studies instead of cluttering entry.',
    appliedIn: 'Applied in: HMS Operations UI & Online Grievance Workflow',
  },
];

const PRESETS: Array<{ label: string; stiffness: number; damping: number; mass: number }> = [
  { label: 'Snappy UI', stiffness: 310, damping: 24, mass: 1 },
  { label: 'Elastic Pop', stiffness: 220, damping: 10, mass: 1 },
  { label: 'Heavy Folio', stiffness: 120, damping: 20, mass: 1.5 },
  { label: 'Overdamped', stiffness: 160, damping: 30, mass: 1 },
];

export function StudioCodexModal({
  isOpen,
  reducedMotion,
  isMobile = false,
  onClose,
}: StudioCodexModalProps) {
  const [chapterIdx, setChapterIdx] = useState(0);
  const [flipDir, setFlipDir] = useState<1 | -1>(1);
  const [stageIdx, setStageIdx] = useState(0);
  const [stiffness, setStiffness] = useState(310);
  const [damping, setDamping] = useState(24);
  const [mass, setMass] = useState(1);
  const [cadenceStep, setCadenceStep] = useState<'60fps' | '12fps'>('60fps');
  const [puckImpulseSeq, setPuckImpulseSeq] = useState(0);
  const [downloadedFeedback, setDownloadedFeedback] = useState(false);

  const modalRef = useRef<HTMLDivElement | null>(null);
  const spreadRef = useRef<HTMLDivElement | null>(null);
  const puckRef = useRef<HTMLDivElement | null>(null);
  const ribbonRef = useRef<HTMLAnchorElement | null>(null);
  const dlTimerRef = useRef<number | null>(null);

  const chapter = CHAPTERS[chapterIdx] ?? CHAPTERS[0];

  useEffect(() => {
    return () => {
      if (dlTimerRef.current !== null) window.clearTimeout(dlTimerRef.current);
    };
  }, []);

  const switchChapter = useCallback(
    (nextIdx: number) => {
      const clamped = ((nextIdx % CHAPTERS.length) + CHAPTERS.length) % CHAPTERS.length;
      if (clamped === chapterIdx) return;
      foley.playPaperFlick();
      setFlipDir(clamped > chapterIdx ? 1 : -1);
      setChapterIdx(clamped);
    },
    [chapterIdx]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        foley.playMechanicalClick();
        onClose();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        switchChapter(chapterIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        switchChapter(chapterIdx - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, chapterIdx, switchChapter, onClose]);

  useGSAP(
    () => {
      if (!isOpen || !modalRef.current) return;
      if (reducedMotion) {
        gsap.set(modalRef.current, { opacity: 1, scale: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        modalRef.current,
        { opacity: 0, y: 24, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.38, ease: 'power3.out', clearProps: 'transform' }
      );
    },
    { scope: modalRef, dependencies: [isOpen, reducedMotion], revertOnUpdate: true }
  );

  useGSAP(
    () => {
      if (!isOpen || !spreadRef.current) return;
      if (reducedMotion) {
        gsap.set(spreadRef.current, { opacity: 1, rotateY: 0, x: 0 });
        return;
      }
      gsap.fromTo(
        spreadRef.current,
        { opacity: 0.35, rotateY: flipDir * 9, x: flipDir * 16 },
        {
          opacity: 1,
          rotateY: 0,
          x: 0,
          duration: 0.42,
          ease: 'power3.out',
          transformPerspective: 1400,
          clearProps: 'transform',
        }
      );
    },
    { scope: modalRef, dependencies: [isOpen, chapterIdx, reducedMotion], revertOnUpdate: true }
  );

  // Analytical spring displacement curve points for live SVG plot
  const waveData = useMemo(() => {
    const pts: string[] = [];
    const samples = 72;
    let x = 1; // initial normalized displacement
    let v = 0;
    const totalTime = 1.6;
    const dt = totalTime / samples;
    const k = stiffness;
    const c = damping;
    const m = mass;

    for (let i = 0; i <= samples; i++) {
      const tNorm = i / samples;
      const sx = 12 + tNorm * 276;
      const clampedX = Math.max(-0.55, Math.min(1.15, x));
      // Target equilibrium sits around y=62; start offset down at +42
      const sy = 58 + clampedX * 36;
      pts.push(`${i === 0 ? 'M' : 'L'} ${sx.toFixed(1)} ${sy.toFixed(1)}`);

      const accel = (-k * x - c * v) / m;
      v += accel * dt;
      x += v * dt;
    }

    // Damping ratio zeta
    const zeta = damping / (2 * Math.sqrt(stiffness * mass));
    const regime = zeta < 0.92 ? 'Underdamped Bounce' : zeta < 1.08 ? 'Critically Damped' : 'Overdamped Smooth';
    return { path: pts.join(' '), zeta: zeta.toFixed(2), regime };
  }, [stiffness, damping, mass]);

  // Run physical puck preview using actual computed wave points
  useEffect(() => {
    if (!isOpen || chapter.id !== 'motion' || !puckRef.current || reducedMotion) return;
    const puck = puckRef.current;
    gsap.killTweensOf(puck);

    let x = -1;
    let v = 0;
    let lastTime = performance.now();
    let frameCount = 0;
    let rafId = 0;

    const tick = (now: number) => {
      const rawDt = Math.min(0.032, (now - lastTime) / 1000);
      lastTime = now;
      frameCount += 1;

      if (cadenceStep === '12fps' && frameCount % 5 !== 0) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      const dt = cadenceStep === '12fps' ? Math.min(0.085, rawDt * 4.5) : rawDt;
      const accel = (-stiffness * x - damping * v) / mass;
      v += accel * dt;
      x += v * dt;

      // Map x (-1..0..+0.5) to track progress (0 -> 100%)
      const progress = 0.5 + x * 0.42;
      const clampedPx = Math.max(4, Math.min(92, progress * 92));
      puck.style.left = `${clampedPx}%`;

      if (Math.abs(x) > 0.002 || Math.abs(v) > 0.01) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        puck.style.left = '46%';
      }
    };

    puck.style.left = '4%';
    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, chapter.id, stiffness, damping, mass, cadenceStep, puckImpulseSeq, reducedMotion]);

  if (!isOpen) return null;

  const activeStage = PIPELINE_STAGES[stageIdx] ?? PIPELINE_STAGES[0];

  const handleRibbonPull = () => {
    foley.playPaperFlick();
    setDownloadedFeedback(true);
    if (ribbonRef.current && !reducedMotion) {
      gsap.fromTo(
        ribbonRef.current,
        { y: 0 },
        { y: 12, duration: 0.16, yoyo: true, repeat: 1, ease: 'power2.out', clearProps: 'transform' }
      );
    }
    if (dlTimerRef.current !== null) window.clearTimeout(dlTimerRef.current);
    dlTimerRef.current = window.setTimeout(() => setDownloadedFeedback(false), 2600);
  };

  return (
    <div
      className="codex-backdrop"
      onClick={() => {
        foley.playMechanicalClick();
        onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-label="Studio Engineering Codex Monograph"
        className="codex-book-shell"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Archival Book Spine Toolbar */}
        <header className="codex-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.68rem',
                fontWeight: 700,
                letterSpacing: '0.1em',
                color: 'var(--accent-vermilion)',
                flexShrink: 0,
              }}
            >
              STUDIO SHELF // CODEX
            </span>
            {!isMobile && (
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                {chapter.num} · {chapter.subtitle}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
            {CHAPTERS.map((ch, idx) => {
              const active = idx === chapterIdx;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => switchChapter(idx)}
                  aria-pressed={active}
                  className={active ? 'codex-tab codex-tab-active' : 'codex-tab'}
                >
                  <span>{ch.num}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                foley.playMechanicalClick();
                onClose();
              }}
              aria-label="Close Studio Codex"
              className="codex-close-btn"
            >
              ✕
            </button>
          </div>
        </header>

        {/* Two-Page Spread Body with Center Gutter */}
        <div ref={spreadRef} className="codex-spread">
          {chapter.id === 'motion' && (
            <>
              <section className="codex-page codex-page-left">
                <div className="codex-page-eyebrow">01 · INTERACTION THESIS</div>
                <h2 className="codex-page-title">Physical Motion Lab</h2>
                <p className="codex-page-lead">
                  Interfaces feel alive when every click carries mass and stays interruptible mid-flight. Dial the spring constants on the right page to feel the exact parameters used across this studio.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '4px' }}>
                  {PRESETS.map((preset) => {
                    const selected = stiffness === preset.stiffness && damping === preset.damping;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          foley.playMechanicalClick();
                          setStiffness(preset.stiffness);
                          setDamping(preset.damping);
                          setMass(preset.mass);
                          setPuckImpulseSeq((s) => s + 1);
                        }}
                        className={selected ? 'codex-preset codex-preset-active' : 'codex-preset'}
                      >
                        <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{preset.label}</div>
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', opacity: 0.78 }}>
                          k={preset.stiffness} · d={preset.damping}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="codex-footnote">
                  <span>ζ = {waveData.zeta}</span>
                  <span>{waveData.regime}</span>
                </div>
              </section>

              <div className="codex-spine-gutter" aria-hidden="true" />

              <section className="codex-page codex-page-right">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                  <span className="codex-page-eyebrow">LIVE OSCILLOSCOPE</span>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {(['60fps', '12fps'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => {
                          foley.playMechanicalClick();
                          setCadenceStep(mode);
                          setPuckImpulseSeq((s) => s + 1);
                        }}
                        className={cadenceStep === mode ? 'codex-chip codex-chip-active' : 'codex-chip'}
                      >
                        {mode === '12fps' ? '12fps Stepped' : '60fps Smooth'}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Live Harmonic Waveform Graph */}
                <div className="codex-scope-box">
                  <svg viewBox="0 0 300 116" width="100%" height="108" role="img" aria-label="Spring damping waveform">
                    <line x1="12" y1="58" x2="288" y2="58" stroke="var(--panel-stroke)" strokeDasharray="4 4" />
                    <path d={waveData.path} fill="none" stroke="var(--accent-vermilion)" strokeWidth="2.4" strokeLinecap="round" />
                  </svg>
                </div>

                {/* Kinetic Track + Physical Puck */}
                <div className="codex-track" aria-hidden="true">
                  <div className="codex-track-center" />
                  <div ref={puckRef} className="codex-track-puck" />
                </div>

                {/* Live Sliders + Fire Impulse */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <label className="codex-slider-row">
                    <span>STIFFNESS ({stiffness})</span>
                    <input
                      type="range"
                      min={80}
                      max={420}
                      step={10}
                      value={stiffness}
                      onChange={(e) => setStiffness(Number(e.target.value))}
                    />
                  </label>
                  <label className="codex-slider-row">
                    <span>DAMPING ({damping})</span>
                    <input
                      type="range"
                      min={6}
                      max={34}
                      step={1}
                      value={damping}
                      onChange={(e) => setDamping(Number(e.target.value))}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => {
                      foley.playComicPop();
                      setPuckImpulseSeq((s) => s + 1);
                    }}
                    className="comic-btn comic-btn-accent"
                    style={{ width: '100%', minHeight: '42px', marginTop: '2px' }}
                  >
                    FIRE SPRING IMPULSE ↻
                  </button>
                </div>
              </section>
            </>
          )}

          {chapter.id === 'architecture' && (
            <>
              <section className="codex-page codex-page-left">
                <div className="codex-page-eyebrow">02 · PRODUCTION ENGINEERING</div>
                <h2 className="codex-page-title">End-to-End Architecture</h2>
                <p className="codex-page-lead">
                  How each application moves from initial prompt &amp; data contract through strict TypeScript state into production Vercel deployments.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '4px' }}>
                  {PIPELINE_STAGES.map((st, idx) => {
                    const selected = idx === stageIdx;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => {
                          foley.playMechanicalClick();
                          setStageIdx(idx);
                        }}
                        className={selected ? 'codex-stage-btn codex-stage-active' : 'codex-stage-btn'}
                      >
                        <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                          {st.step}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{st.title}</div>
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className="codex-spine-gutter" aria-hidden="true" />

              <section className="codex-page codex-page-right">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="codex-page-eyebrow">{activeStage.step}</span>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                    {activeStage.latency}
                  </span>
                </div>

                <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.38rem', fontWeight: 800, lineHeight: 1.15 }}>
                  {activeStage.title}
                </h3>

                <p style={{ fontSize: '0.92rem', lineHeight: 1.6, color: 'var(--ink-body)' }}>{activeStage.summary}</p>

                <pre className="codex-code-block">
                  <code>{activeStage.code}</code>
                </pre>

                <div className="codex-guardrail-box">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.65rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                    INVARIANT GUARDRAIL
                  </div>
                  <div style={{ fontSize: '0.84rem', lineHeight: 1.45, color: 'var(--ink)' }}>{activeStage.guardrail}</div>
                </div>
              </section>
            </>
          )}

          {chapter.id === 'library' && (
            <>
              <section className="codex-page codex-page-left">
                <div className="codex-page-eyebrow">03 · STUDIO READING LIST</div>
                <h2 className="codex-page-title">Annotated Craft Volumes</h2>
                <p className="codex-page-lead">
                  Four engineering and design references kept within arm&apos;s reach—directly shaping typography, component modularity, and spatial feedback.
                </p>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '6px' }}>
                  {ANNOTATED_BOOKS.slice(0, 2).map((book) => (
                    <article key={book.title} className="codex-note-card">
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                        {book.tag}
                      </div>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem', fontWeight: 800, marginTop: '3px' }}>
                        {book.title}
                      </h3>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{book.author}</div>
                      <p style={{ fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--ink-body)', marginTop: '6px' }}>{book.note}</p>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--accent-cyan)', marginTop: '6px' }}>
                        {book.appliedIn}
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              <div className="codex-spine-gutter" aria-hidden="true" />

              <section className="codex-page codex-page-right">
                <div className="codex-page-eyebrow">CONTINUED · MARGIN NOTES</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '4px' }}>
                  {ANNOTATED_BOOKS.slice(2, 4).map((book) => (
                    <article key={book.title} className="codex-note-card">
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                        {book.tag}
                      </div>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.02rem', fontWeight: 800, marginTop: '3px' }}>
                        {book.title}
                      </h3>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>{book.author}</div>
                      <p style={{ fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--ink-body)', marginTop: '6px' }}>{book.note}</p>
                      <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--accent-cyan)', marginTop: '6px' }}>
                        {book.appliedIn}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}

          {chapter.id === 'dossier' && (
            <>
              <section className="codex-page codex-page-left">
                <div className="codex-page-eyebrow">04 · ARCHIVAL DOSSIER</div>
                <h2 className="codex-page-title">{PORTFOLIO_PROFILE.name}</h2>
                <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--accent-cyan)', fontWeight: 600 }}>
                  {PORTFOLIO_PROFILE.role}
                </div>
                <p className="codex-page-lead">{PORTFOLIO_PROFILE.headline}</p>

                <div className="codex-guardrail-box">
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                    EDUCATION &amp; CERTIFICATIONS
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.92rem', marginTop: '4px' }}>
                    {PORTFOLIO_PROFILE.education.degree} ({PORTFOLIO_PROFILE.education.score})
                  </div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--ink-muted)' }}>
                    {PORTFOLIO_PROFILE.education.institution} · {PORTFOLIO_PROFILE.education.period}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--ink-body)', marginTop: '6px' }}>
                    • {PORTFOLIO_PROFILE.certifications[0].title} ({PORTFOLIO_PROFILE.certifications[0].issuer})
                    <br />• {PORTFOLIO_PROFILE.certifications[1].title} ({PORTFOLIO_PROFILE.certifications[1].issuer})
                  </div>
                </div>
              </section>

              <div className="codex-spine-gutter" aria-hidden="true" />

              <section className="codex-page codex-page-right">
                <div className="codex-page-eyebrow">EXPERIENCE &amp; OFFICIAL PDF</div>
                <div className="codex-note-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '8px' }}>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.05rem', fontWeight: 800 }}>
                      {PORTFOLIO_PROFILE.experience[0].role}
                    </h3>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--accent-cyan)' }}>
                      {PORTFOLIO_PROFILE.experience[0].period}
                    </span>
                  </div>
                  <ul style={{ margin: '8px 0 0', paddingLeft: '16px', fontSize: '0.84rem', lineHeight: 1.5, color: 'var(--ink-body)' }}>
                    {PORTFOLIO_PROFILE.experience[0].points.map((pt) => (
                      <li key={pt} style={{ marginBottom: '4px' }}>
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>

                <a
                  href={RESUME_PDF_PATH}
                  download={RESUME_PDF_FILENAME}
                  onClick={handleRibbonPull}
                  className="comic-btn comic-btn-accent"
                  style={{ width: '100%', minHeight: '48px', marginTop: 'auto' }}
                >
                  {downloadedFeedback ? 'CV PDF DOWNLOADING ✓' : 'PULL RIBBON · DOWNLOAD OFFICIAL CV (PDF) ↓'}
                </a>
              </section>
            </>
          )}
        </div>

        {/* Bottom Page Footer Navigation + Protruding Vermilion Bookmark Ribbon */}
        <footer className="codex-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              onClick={() => switchChapter(chapterIdx - 1)}
              className="hud-pill"
              aria-label="Previous codex chapter"
              style={{ minHeight: '36px' }}
            >
              ← Prev
            </button>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
              {chapterIdx + 1} / {CHAPTERS.length}
            </span>
            <button
              type="button"
              onClick={() => switchChapter(chapterIdx + 1)}
              className="hud-pill"
              aria-label="Next codex chapter"
              style={{ minHeight: '36px' }}
            >
              Next →
            </button>
          </div>

          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--ink-muted)' }}>
            {isMobile ? 'Tap tabs above to flip' : '← / → flip · ESC closes'}
          </span>
        </footer>

        {/* Protruding Physical Vermilion Bookmark Ribbon Hanging Outside Book Bottom-Right */}
        <a
          ref={ribbonRef}
          href={RESUME_PDF_PATH}
          download={RESUME_PDF_FILENAME}
          onClick={handleRibbonPull}
          className="codex-hanging-ribbon"
          aria-label="Download Official Resume PDF"
          title="Pull bookmark thread to download CV PDF"
        >
          <span className="codex-ribbon-cord" aria-hidden="true" />
          <span className="codex-ribbon-tab">{downloadedFeedback ? 'CV SAVED ✓' : 'CV PDF ↓'}</span>
        </a>
      </div>
    </div>
  );
}
