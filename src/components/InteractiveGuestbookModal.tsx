import { useCallback, useEffect, useRef, useState } from 'react';
import { useGSAP } from '@gsap/react';
import gsap from 'gsap';
import { foley } from '../audio/foley';

gsap.registerPlugin(useGSAP);

interface InteractiveGuestbookModalProps {
  isOpen: boolean;
  reducedMotion: boolean;
  isMobile?: boolean;
  onClose: () => void;
}

interface StrokePoint {
  x: number;
  y: number;
}

interface BookStroke {
  points: StrokePoint[];
  color: string;
  width: number;
  eraser: boolean;
}

interface GuestbookNote {
  id: string;
  author: string;
  message: string;
  date: string;
  color: string;
  custom?: boolean;
}

interface SpreadMeta {
  index: number;
  rightPageNum: number;
  leftPageNum: number;
  title: string;
  prompt: string;
}

const SPREADS: SpreadMeta[] = [
  {
    index: 0,
    rightPageNum: 1,
    leftPageNum: 2,
    title: 'Freehand Sandbox',
    prompt: 'Sketch anything — wireframes, icons, signatures, or doodles.',
  },
  {
    index: 1,
    rightPageNum: 3,
    leftPageNum: 4,
    title: 'UI Idea & Bug Corner',
    prompt: 'Draw an interface concept or circle a note on the left page.',
  },
  {
    index: 2,
    rightPageNum: 5,
    leftPageNum: 6,
    title: 'Open Playground',
    prompt: 'Your open-source creative canvas inside Nagarjuna’s studio.',
  },
  {
    index: 3,
    rightPageNum: 7,
    leftPageNum: 8,
    title: 'Final Spread',
    prompt: 'Sign the closing sketchbook page before folding the cover.',
  },
];

const INK_SWATCHES: Array<{ label: string; color: string }> = [
  { label: 'India Ink', color: '#16181F' },
  { label: 'Vermilion Ink', color: '#E02F14' },
  { label: 'Blueprint Blue', color: '#0284C7' },
  { label: 'Emerald Ink', color: '#15803D' },
];

const PEN_WEIGHTS: Array<{ label: string; size: number }> = [
  { label: 'S', size: 2.2 },
  { label: 'M', size: 4.8 },
  { label: 'L', size: 9.5 },
];

const STORAGE_STROKES_KEY = 'atelier_guestbook_strokes_v1';
const STORAGE_NOTES_KEY = 'atelier_guestbook_notes_v1';

const DEFAULT_STROKES: Record<number, BookStroke[]> = {
  0: [
    {
      color: '#0284C7',
      width: 3.5,
      eraser: false,
      points: [
        { x: 0.24, y: 0.42 },
        { x: 0.29, y: 0.34 },
        { x: 0.39, y: 0.31 },
        { x: 0.48, y: 0.35 },
        { x: 0.51, y: 0.44 },
        { x: 0.46, y: 0.52 },
        { x: 0.35, y: 0.54 },
        { x: 0.26, y: 0.48 },
        { x: 0.24, y: 0.42 },
      ],
    },
    {
      color: '#E02F14',
      width: 3.2,
      eraser: false,
      points: [
        { x: 0.58, y: 0.45 },
        { x: 0.68, y: 0.42 },
        { x: 0.77, y: 0.44 },
        { x: 0.73, y: 0.39 },
      ],
    },
  ],
};

const DEFAULT_NOTES: Record<number, GuestbookNote[]> = {
  0: [
    {
      id: 'seed-1',
      author: 'Nagarjuna Shiva A',
      message: 'Welcome to the open-source notebook! Draw freely on the right page or write a note here.',
      date: 'Host · Madurai',
      color: '#E02F14',
    },
  ],
  1: [
    {
      id: 'seed-2',
      author: 'Studio Host',
      message: 'Got feedback, UI suggestions, or a quick hello? Scribble or ink your handle on any spread.',
      date: 'Open Source',
      color: '#0284C7',
    },
  ],
};

function loadSavedStrokes(): Record<number, BookStroke[]> {
  if (typeof window === 'undefined') return DEFAULT_STROKES;
  try {
    const raw = window.localStorage.getItem(STORAGE_STROKES_KEY);
    if (!raw) return DEFAULT_STROKES;
    const parsed = JSON.parse(raw) as Record<number, BookStroke[]>;
    return parsed && typeof parsed === 'object' ? parsed : DEFAULT_STROKES;
  } catch {
    return DEFAULT_STROKES;
  }
}

function loadSavedNotes(): Record<number, GuestbookNote[]> {
  if (typeof window === 'undefined') return DEFAULT_NOTES;
  try {
    const raw = window.localStorage.getItem(STORAGE_NOTES_KEY);
    if (!raw) return DEFAULT_NOTES;
    const parsed = JSON.parse(raw) as Record<number, GuestbookNote[]>;
    return parsed && typeof parsed === 'object' ? parsed : DEFAULT_NOTES;
  } catch {
    return DEFAULT_NOTES;
  }
}

function renderStrokesToCanvas(canvas: HTMLCanvasElement, strokes: BookStroke[], activeStroke?: BookStroke | null) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  if (w < 10 || h < 10) return;

  const targetW = Math.round(w * dpr);
  const targetH = Math.round(h * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);

  const drawOne = (st: BookStroke) => {
    if (st.points.length === 0) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = st.width;
    if (st.eraser) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = st.color;
    }

    ctx.beginPath();
    if (st.points.length === 1) {
      const p = st.points[0];
      ctx.arc(p.x * w, p.y * h, st.width * 0.5, 0, Math.PI * 2);
      ctx.fillStyle = st.color;
      ctx.fill();
    } else {
      ctx.moveTo(st.points[0].x * w, st.points[0].y * h);
      for (let i = 1; i < st.points.length - 1; i++) {
        const midX = ((st.points[i].x + st.points[i + 1].x) * 0.5) * w;
        const midY = ((st.points[i].y + st.points[i + 1].y) * 0.5) * h;
        ctx.quadraticCurveTo(st.points[i].x * w, st.points[i].y * h, midX, midY);
      }
      const last = st.points[st.points.length - 1];
      ctx.lineTo(last.x * w, last.y * h);
      ctx.stroke();
    }
    ctx.restore();
  };

  for (const stroke of strokes) {
    drawOne(stroke);
  }
  if (activeStroke) {
    drawOne(activeStroke);
  }
}

interface ScribblePadProps {
  pageIndex: number;
  strokes: BookStroke[];
  inkColor: string;
  penWidth: number;
  isEraser: boolean;
  interactive: boolean;
  onCommitStroke: (pageIndex: number, stroke: BookStroke) => void;
}

function ScribblePad({
  pageIndex,
  strokes,
  inkColor,
  penWidth,
  isEraser,
  interactive,
  onCommitStroke,
}: ScribblePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<BookStroke | null>(null);
  const drawingRef = useRef(false);

  const redraw = useCallback(() => {
    if (!canvasRef.current) return;
    renderStrokesToCanvas(canvasRef.current, strokes, activeStrokeRef.current);
  }, [strokes]);

  useEffect(() => {
    redraw();
  }, [redraw]);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => redraw());
    ro.observe(el);
    return () => ro.disconnect();
  }, [redraw]);

  const getNormalizedPoint = (e: React.PointerEvent<HTMLCanvasElement>): StrokePoint => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)));
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    const pt = getNormalizedPoint(e);
    activeStrokeRef.current = {
      points: [pt],
      color: inkColor,
      width: isEraser ? Math.max(14, penWidth * 2.5) : penWidth,
      eraser: isEraser,
    };
    redraw();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    e.stopPropagation();
    const pt = getNormalizedPoint(e);
    const pts = activeStrokeRef.current.points;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) > 0.002) {
      pts.push(pt);
      redraw();
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !activeStrokeRef.current) return;
    e.stopPropagation();
    drawingRef.current = false;
    const committed = activeStrokeRef.current;
    activeStrokeRef.current = null;
    if (committed.points.length > 0) {
      onCommitStroke(pageIndex, committed);
    }
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore if capture already released
    }
  };

  return (
    <canvas
      ref={canvasRef}
      data-scribble-page={pageIndex}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishStroke}
      onPointerCancel={finishStroke}
      onClick={(e) => e.stopPropagation()}
      aria-label={`Freehand scribble canvas for page ${pageIndex + 1}`}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
        touchAction: 'none',
        cursor: interactive ? (isEraser ? 'cell' : 'crosshair') : 'default',
      }}
    />
  );
}

interface NotesWallProps {
  pageIndex: number;
  notes: GuestbookNote[];
  accentColor: string;
  onAddNote: (pageIndex: number, author: string, message: string, color: string) => void;
  onDeleteNote: (pageIndex: number, noteId: string) => void;
}

function NotesWall({ pageIndex, notes, accentColor, onAddNote, onDeleteNote }: NotesWallProps) {
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const trimmed = message.trim();
    if (!trimmed) return;
    foley.playPaperFlick();
    onAddNote(pageIndex, author.trim() || 'Guest Creator', trimmed, accentColor);
    setMessage('');
  };

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '10px', minHeight: 0 }}
    >
      <div
        style={{
          flex: 1,
          minHeight: 0,
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          paddingRight: '4px',
        }}
      >
        {notes.length === 0 ? (
          <div style={{ fontSize: '0.82rem', color: '#6B7280', fontStyle: 'italic', marginTop: '12px' }}>
            Blank ruled spread — leave the first signature below.
          </div>
        ) : (
          notes.map((note) => (
            <div
              key={note.id}
              style={{
                padding: '9px 11px',
                borderRadius: '6px',
                backgroundColor: 'rgba(20, 22, 29, 0.04)',
                borderLeft: `3px solid ${note.color}`,
                display: 'flex',
                flexDirection: 'column',
                gap: '4px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '0.78rem', color: '#14161D' }}>{note.author}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: '#6B7280' }}>
                    {note.date}
                  </span>
                  {note.custom && (
                    <button
                      type="button"
                      onClick={() => onDeleteNote(pageIndex, note.id)}
                      aria-label="Remove your note"
                      style={{
                        border: 'none',
                        background: 'transparent',
                        color: '#9CA3AF',
                        fontSize: '0.78rem',
                        cursor: 'pointer',
                        padding: '0 2px',
                      }}
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
              <p style={{ margin: 0, fontSize: '0.81rem', lineHeight: 1.45, color: '#272A35' }}>{note.message}</p>
            </div>
          ))
        )}
      </div>

      {/* Inline Write Note / Sign Book Composer */}
      <form
        onSubmit={handleSubmit}
        style={{
          borderTop: '1px dashed rgba(20, 22, 29, 0.16)',
          paddingTop: '9px',
          display: 'flex',
          flexDirection: 'column',
          gap: '6px',
          flexShrink: 0,
        }}
      >
        <input
          type="text"
          maxLength={32}
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
          placeholder="Your name or @handle"
          aria-label="Author name for guestbook note"
          className="guestbook-paper-input"
        />
        <div style={{ display: 'flex', gap: '6px' }}>
          <input
            type="text"
            maxLength={140}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write a note, doodle prompt, or say hi..."
            aria-label="Write message in guestbook"
            className="guestbook-paper-input"
            style={{ flex: 1 }}
          />
          <button type="submit" className="guestbook-sign-btn">
            Sign ✎
          </button>
        </div>
      </form>
    </div>
  );
}

export function InteractiveGuestbookModal({
  isOpen,
  reducedMotion,
  isMobile = false,
  onClose,
}: InteractiveGuestbookModalProps) {
  const [bookOpen, setBookOpen] = useState(false);
  const [coverHover, setCoverHover] = useState(false);
  const [currentPageIndex, setCurrentPageIndex] = useState(-1);
  const [inkColor, setInkColor] = useState(INK_SWATCHES[0].color);
  const [penWidth, setPenWidth] = useState(PEN_WEIGHTS[1].size);
  const [isEraser, setIsEraser] = useState(false);
  const [mobileMode, setMobileMode] = useState<'draw' | 'notes'>('draw');
  const [strokesByPage, setStrokesByPage] = useState<Record<number, BookStroke[]>>(() => loadSavedStrokes());
  const [notesByPage, setNotesByPage] = useState<Record<number, GuestbookNote[]>>(() => loadSavedNotes());

  const modalShellRef = useRef<HTMLDivElement | null>(null);

  // Persist user scribbles & written notes in browser localStorage
  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_STROKES_KEY, JSON.stringify(strokesByPage));
    } catch {
      // ignore storage quota
    }
  }, [strokesByPage]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(notesByPage));
    } catch {
      // ignore storage quota
    }
  }, [notesByPage]);

  const handleOpenBook = useCallback(() => {
    foley.playPaperFlick();
    setBookOpen(true);
    setCoverHover(false);
  }, []);

  const nextPage = useCallback(() => {
    if (currentPageIndex < SPREADS.length - 1) {
      foley.playPaperFlick();
      setCurrentPageIndex((p) => p + 1);
    }
  }, [currentPageIndex]);

  const prevPage = useCallback(() => {
    if (currentPageIndex >= 0) {
      foley.playPaperFlick();
      setCurrentPageIndex((p) => p - 1);
    }
  }, [currentPageIndex]);

  const restartBook = useCallback(() => {
    foley.playPaperFlick();
    setCurrentPageIndex(-1);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      setBookOpen(false);
      setCurrentPageIndex(-1);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (e.key === 'Escape') {
        e.stopPropagation();
        foley.playMechanicalClick();
        onClose();
        return;
      }
      if (!bookOpen || isTyping) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextPage();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, bookOpen, nextPage, prevPage, onClose]);

  useGSAP(
    () => {
      if (!isOpen || !modalShellRef.current) return;
      if (reducedMotion) {
        gsap.set(modalShellRef.current, { opacity: 1, scale: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        modalShellRef.current,
        { opacity: 0, y: 20, scale: 0.96 },
        { opacity: 1, y: 0, scale: 1, duration: 0.36, ease: 'power3.out', clearProps: 'transform' }
      );
    },
    { scope: modalShellRef, dependencies: [isOpen, reducedMotion], revertOnUpdate: true }
  );

  const handleCommitStroke = useCallback((pageIdx: number, stroke: BookStroke) => {
    setStrokesByPage((prev) => ({
      ...prev,
      [pageIdx]: [...(prev[pageIdx] ?? []), stroke],
    }));
  }, []);

  const handleUndo = useCallback(() => {
    const activePageIdx = Math.min(SPREADS.length - 1, Math.max(0, currentPageIndex + 1));
    foley.playMechanicalClick();
    setStrokesByPage((prev) => {
      const list = prev[activePageIdx] ?? [];
      if (list.length === 0) return prev;
      return { ...prev, [activePageIdx]: list.slice(0, -1) };
    });
  }, [currentPageIndex]);

  const handleClearPage = useCallback(() => {
    const activePageIdx = Math.min(SPREADS.length - 1, Math.max(0, currentPageIndex + 1));
    foley.playPaperFlick();
    setStrokesByPage((prev) => ({ ...prev, [activePageIdx]: [] }));
  }, [currentPageIndex]);

  const handleExportPng = useCallback(() => {
    const activePageIdx = Math.min(SPREADS.length - 1, Math.max(0, currentPageIndex + 1));
    const sourceCanvas = document.querySelector<HTMLCanvasElement>(`canvas[data-scribble-page="${activePageIdx}"]`);
    if (!sourceCanvas) return;
    foley.playComicPop();

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = sourceCanvas.width || 800;
    exportCanvas.height = sourceCanvas.height || 1000;
    const ctx = exportCanvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#FDFBF7';
      ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
      ctx.drawImage(sourceCanvas, 0, 0);
      const link = document.createElement('a');
      link.download = `nagarjuna-guestbook-page-${activePageIdx + 1}.png`;
      link.href = exportCanvas.toDataURL('image/png');
      link.click();
    }
  }, [currentPageIndex]);

  const handleAddNote = useCallback((pageIdx: number, author: string, message: string, color: string) => {
    const entry: GuestbookNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author,
      message,
      date: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
      color: color === '#16181F' ? '#E02F14' : color,
      custom: true,
    };
    setNotesByPage((prev) => ({
      ...prev,
      [pageIdx]: [...(prev[pageIdx] ?? []), entry],
    }));
  }, []);

  const handleDeleteNote = useCallback((pageIdx: number, noteId: string) => {
    foley.playMechanicalClick();
    setNotesByPage((prev) => ({
      ...prev,
      [pageIdx]: (prev[pageIdx] ?? []).filter((n) => n.id !== noteId),
    }));
  }, []);

  if (!isOpen) return null;

  // Which spread index (0..3) is currently active on the right scribble face
  const activeSpreadIdx = Math.min(SPREADS.length - 1, Math.max(0, currentPageIndex + 1));
  const spreadMeta = SPREADS[activeSpreadIdx];
  const isAtBackCover = currentPageIndex >= SPREADS.length - 1;

  const pageWidthPx = 390;
  const pageHeightPx = 505;
  const coverDuration = reducedMotion ? '0.05s' : '1.15s';
  const pageDuration = reducedMotion ? '0.05s' : '0.6s';

  return (
    <div
      className="guestbook-backdrop"
      onClick={() => {
        foley.playMechanicalClick();
        onClose();
      }}
    >
      <div
        ref={modalShellRef}
        role="dialog"
        aria-modal="true"
        aria-label="Open Source Interactive Sketchbook"
        className="guestbook-stage"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Pen Palette & Book Controls Bar */}
        <header className="guestbook-toolbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', flex: 1, minWidth: 0 }}>
            <span className="guestbook-brand-tag">OPEN SOURCE BOOK</span>
            {bookOpen && !isAtBackCover && (
              <>
                <div className="guestbook-tool-group" role="group" aria-label="Ink colors">
                  {INK_SWATCHES.map((sw) => {
                    const active = !isEraser && inkColor === sw.color;
                    return (
                      <button
                        key={sw.color}
                        type="button"
                        onClick={() => {
                          setIsEraser(false);
                          setInkColor(sw.color);
                        }}
                        aria-label={sw.label}
                        title={sw.label}
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '999px',
                          backgroundColor: sw.color,
                          border: active ? '2.5px solid var(--accent-cyan)' : '1.5px solid rgba(255,255,255,0.28)',
                          transform: active ? 'scale(1.16)' : 'scale(1)',
                          cursor: 'pointer',
                          transition: 'transform 140ms ease',
                        }}
                      />
                    );
                  })}
                </div>

                <div className="guestbook-tool-group" role="group" aria-label="Stroke size">
                  {PEN_WEIGHTS.map((pw) => {
                    const active = !isEraser && penWidth === pw.size;
                    return (
                      <button
                        key={pw.label}
                        type="button"
                        onClick={() => {
                          setIsEraser(false);
                          setPenWidth(pw.size);
                        }}
                        className={active ? 'guestbook-tool-pill guestbook-tool-pill-active' : 'guestbook-tool-pill'}
                      >
                        {pw.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setIsEraser((v) => !v)}
                    className={isEraser ? 'guestbook-tool-pill guestbook-tool-pill-active' : 'guestbook-tool-pill'}
                  >
                    Eraser
                  </button>
                </div>

                <div className="guestbook-tool-group">
                  <button type="button" onClick={handleUndo} className="guestbook-tool-pill" title="Undo stroke">
                    Undo
                  </button>
                  <button type="button" onClick={handleClearPage} className="guestbook-tool-pill" title="Clear page sketch">
                    Clear
                  </button>
                  <button type="button" onClick={handleExportPng} className="guestbook-tool-pill" title="Download sketch PNG">
                    Save PNG
                  </button>
                </div>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              foley.playMechanicalClick();
              onClose();
            }}
            aria-label="Close Open Source Book"
            className="guestbook-close-btn"
          >
            ✕
          </button>
        </header>

        {/* Responsive Book Stage: 3D Interactive Book on Desktop, Single tactile Flip Sheet on Mobile */}
        {isMobile ? (
          <div className="guestbook-mobile-book">
            {!bookOpen ? (
              <div
                onClick={handleOpenBook}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') handleOpenBook();
                }}
                className="guestbook-cover-card guestbook-mobile-cover"
              >
                <div className="guestbook-cover-spine" aria-hidden="true" />
                <div className="guestbook-cover-inner">
                  <span className="guestbook-cover-kicker">VOL. 01 · COMMUNITY EDITION</span>
                  <h2 className="guestbook-cover-title">
                    Open Source
                    <br />
                    Sketchbook
                  </h2>
                  <p className="guestbook-cover-author">Nagarjuna Shiva A · Write &amp; Scribble</p>
                  <span className="guestbook-cover-cta">Tap to Open Book →</span>
                </div>
              </div>
            ) : (
              <div className="guestbook-mobile-sheet">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => setMobileMode('draw')}
                      className={mobileMode === 'draw' ? 'guestbook-tool-pill guestbook-tool-pill-active' : 'guestbook-tool-pill'}
                      style={{ color: mobileMode === 'draw' ? '#fff' : '#374151', borderColor: '#d1d5db' }}
                    >
                      ✎ Scribble P.{spreadMeta.rightPageNum}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileMode('notes')}
                      className={mobileMode === 'notes' ? 'guestbook-tool-pill guestbook-tool-pill-active' : 'guestbook-tool-pill'}
                      style={{ color: mobileMode === 'notes' ? '#fff' : '#374151', borderColor: '#d1d5db' }}
                    >
                      ✍ Notes Wall
                    </button>
                  </div>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: '#6b7280' }}>
                    {activeSpreadIdx + 1} / {SPREADS.length}
                  </span>
                </div>

                {mobileMode === 'draw' ? (
                  <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <strong style={{ fontSize: '0.92rem', color: '#14161D' }}>{spreadMeta.title}</strong>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: '#6b7280' }}>
                        PAGE {spreadMeta.rightPageNum}
                      </span>
                    </div>
                    <div className="guestbook-dot-paper" style={{ flex: 1, minHeight: '280px' }}>
                      <ScribblePad
                        pageIndex={activeSpreadIdx}
                        strokes={strokesByPage[activeSpreadIdx] ?? []}
                        inkColor={inkColor}
                        penWidth={penWidth}
                        isEraser={isEraser}
                        interactive
                        onCommitStroke={handleCommitStroke}
                      />
                    </div>
                  </div>
                ) : (
                  <div style={{ flex: 1, minHeight: '290px', display: 'flex', flexDirection: 'column' }}>
                    <NotesWall
                      pageIndex={activeSpreadIdx}
                      notes={notesByPage[activeSpreadIdx] ?? []}
                      accentColor={inkColor}
                      onAddNote={handleAddNote}
                      onDeleteNote={handleDeleteNote}
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="guestbook-3d-viewport">
            <div
              className="guestbook-3d-container"
              style={{
                width: `${pageWidthPx}px`,
                height: `${pageHeightPx}px`,
                transform: `translateX(${bookOpen ? pageWidthPx / 2 : 0}px)`,
                transition: `transform ${coverDuration} cubic-bezier(0.25, 0, 0, 1)`,
              }}
            >
              {/* Front Cover (Swings open -180deg cleanly like InteractiveBook) */}
              <div
                onClick={!bookOpen ? handleOpenBook : undefined}
                onMouseEnter={() => !bookOpen && setCoverHover(true)}
                onMouseLeave={() => setCoverHover(false)}
                style={{
                  position: 'absolute',
                  inset: 0,
                  transformOrigin: 'left center',
                  transformStyle: 'preserve-3d',
                  transform: `rotateY(${bookOpen ? -180 : coverHover ? -14 : 0}deg)`,
                  zIndex: bookOpen ? 0 : 120,
                  transition: `transform ${coverDuration} cubic-bezier(0.25, 0, 0, 1), z-index 0s linear ${
                    bookOpen ? '0.6s' : '0.4s'
                  }`,
                }}
              >
                {/* Cover Front Face */}
                <div
                  className="guestbook-cover-card"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backfaceVisibility: 'hidden',
                    transform: 'translateZ(6px)',
                    cursor: bookOpen ? 'default' : 'pointer',
                  }}
                >
                  <div className="guestbook-cover-spine" aria-hidden="true" />
                  <div className="guestbook-cover-inner">
                    <span className="guestbook-cover-kicker">OPEN SOURCE EDITION · SANDBOX</span>
                    <h2 className="guestbook-cover-title">
                      Studio
                      <br />
                      Sketchbook
                    </h2>
                    <p className="guestbook-cover-author">Nagarjuna Shiva A · Write &amp; Scribble</p>
                    <div className="guestbook-cover-rule" aria-hidden="true" />
                    <span className="guestbook-cover-cta">Click Cover to Open →</span>
                  </div>
                </div>

                {/* Inner Front Cover (Left side when pageIndex === -1) */}
                <div
                  className="guestbook-inner-cover"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    backfaceVisibility: 'hidden',
                    transform: 'rotateY(180deg) translateZ(0.5px)',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', height: '100%', justifyContent: 'space-between' }}>
                    <div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.66rem', color: '#E02F14', fontWeight: 700, letterSpacing: '0.09em' }}>
                        OPEN SOURCE PLAYGROUND
                      </span>
                      <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.55rem', fontWeight: 800, color: '#14161D', margin: '8px 0 8px', lineHeight: 1.08 }}>
                        Community Notebook
                      </h3>
                      <p style={{ fontSize: '0.86rem', lineHeight: 1.55, color: '#4B5563', margin: 0 }}>
                        Use the pen colors above to draw freehand on the right canvas, or post notes directly on any spread. Every doodle and signature persists locally in your browser.
                      </p>
                    </div>

                    {/* Welcome Spread Notes Composer */}
                    <div style={{ flex: 1, minHeight: 0, marginTop: '14px', display: 'flex', flexDirection: 'column' }}>
                      <NotesWall
                        pageIndex={0}
                        notes={notesByPage[0] ?? []}
                        accentColor={inkColor}
                        onAddNote={handleAddNote}
                        onDeleteNote={handleDeleteNote}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Flipping Double-Sided Physical Book Leaves */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  zIndex: 0,
                  transformStyle: 'preserve-3d',
                  opacity: bookOpen ? 1 : 0,
                  transition: 'opacity 180ms ease',
                }}
              >
                {SPREADS.map((page, index) => {
                  const isFlipped = index <= currentPageIndex;
                  const isFrontInteractive = bookOpen && index === currentPageIndex + 1;
                  const isBackInteractive = bookOpen && index === currentPageIndex;
                  const nextNotePageIdx = Math.min(SPREADS.length - 1, index + 1);

                  return (
                    <div
                      key={page.index}
                      style={{
                        position: 'absolute',
                        inset: 0,
                        transformOrigin: 'left center',
                        transformStyle: 'preserve-3d',
                        transform: `rotateY(${isFlipped ? -180 : 0}deg)`,
                        zIndex: isFlipped ? index + 1 : SPREADS.length - index,
                        transition: `transform ${pageDuration} cubic-bezier(0.645, 0.045, 0.355, 1), z-index 0s linear ${
                          isFlipped ? '0.3s' : '0.25s'
                        }`,
                        pointerEvents: isFrontInteractive || isBackInteractive ? 'auto' : 'none',
                      }}
                    >
                      {/* Leaf Front Face (Right Side — Drawing & Scribbling Surface) */}
                      <div
                        className="guestbook-leaf-front"
                        style={{
                          transform: 'translateZ(0.5px)',
                          pointerEvents: isFrontInteractive ? 'auto' : 'none',
                        }}
                      >
                        <div className="guestbook-spine-shadow-left" aria-hidden="true" />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <div>
                            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: '#E02F14', fontWeight: 700 }}>
                              DRAWING CANVAS · {page.title.toUpperCase()}
                            </div>
                            <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{page.prompt}</div>
                          </div>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#9CA3AF', fontWeight: 700 }}>
                            {String(page.rightPageNum).padStart(2, '0')}
                          </span>
                        </div>

                        <div className="guestbook-dot-paper" style={{ flex: 1, minHeight: 0 }}>
                          <ScribblePad
                            pageIndex={index}
                            strokes={strokesByPage[index] ?? []}
                            inkColor={inkColor}
                            penWidth={penWidth}
                            isEraser={isEraser}
                            interactive={isFrontInteractive}
                            onCommitStroke={handleCommitStroke}
                          />
                        </div>
                      </div>

                      {/* Leaf Back Face (Left Side — Open Source Notes & Signatures Wall) */}
                      <div
                        className="guestbook-leaf-back"
                        style={{
                          transform: 'rotateY(180deg) translateZ(0.5px)',
                          pointerEvents: isBackInteractive ? 'auto' : 'none',
                        }}
                      >
                        <div className="guestbook-spine-shadow-right" aria-hidden="true" />
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: '#9CA3AF', fontWeight: 700 }}>
                            {String(page.leftPageNum).padStart(2, '0')}
                          </span>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.62rem', color: '#0284C7', fontWeight: 700 }}>
                            COMMUNITY NOTES &amp; SIGNATURES
                          </span>
                        </div>

                        <NotesWall
                          pageIndex={nextNotePageIdx}
                          notes={notesByPage[nextNotePageIdx] ?? []}
                          accentColor={inkColor}
                          onAddNote={handleAddNote}
                          onDeleteNote={handleDeleteNote}
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Static Back Cover ("The End · Read Again") */}
                <div
                  className="guestbook-leaf-front"
                  style={{
                    transform: 'translateZ(-1px)',
                    zIndex: -1,
                    justifyContent: 'center',
                    alignItems: 'center',
                    textAlign: 'center',
                    pointerEvents: bookOpen && isAtBackCover ? 'auto' : 'none',
                  }}
                >
                  <div className="guestbook-spine-shadow-left" aria-hidden="true" />
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: '#E02F14', fontWeight: 700, letterSpacing: '0.08em' }}>
                    COLOPHON · FIN
                  </span>
                  <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, color: '#14161D', margin: '8px 0 6px' }}>
                    End of Sketchbook
                  </h3>
                  <p style={{ fontSize: '0.86rem', color: '#6B7280', maxWidth: '28ch', margin: '0 0 16px' }}>
                    Every doodle and signed message you leave stays saved cleanly on these pages.
                  </p>
                  <button
                    type="button"
                    onClick={restartBook}
                    className="comic-btn comic-btn-accent"
                  >
                    Read &amp; Scribble Again ↻
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Scrubber & Page Flip Footer */}
        <footer className="guestbook-footer">
          {!bookOpen ? (
            <button type="button" onClick={handleOpenBook} className="comic-btn comic-btn-accent">
              Open Book Cover →
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap', justifyContent: 'center' }}>
              <button
                type="button"
                onClick={prevPage}
                disabled={currentPageIndex < 0}
                aria-label="Previous book page"
                className="hud-pill"
                style={{ opacity: currentPageIndex < 0 ? 0.4 : 1 }}
              >
                ← Prev
              </button>

              {!isMobile && (
                <input
                  type="range"
                  min={-1}
                  max={SPREADS.length - 1}
                  step={1}
                  value={currentPageIndex}
                  aria-label="Flip through pages slider"
                  onChange={(e) => {
                    foley.playPaperFlick();
                    setCurrentPageIndex(parseInt(e.target.value, 10));
                  }}
                  style={{ width: '130px', accentColor: 'var(--accent-vermilion)', cursor: 'pointer' }}
                />
              )}

              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--ink-muted)' }}>
                Spread {currentPageIndex + 2} / {SPREADS.length + 1}
              </span>

              <button
                type="button"
                onClick={nextPage}
                disabled={currentPageIndex >= SPREADS.length - 1}
                aria-label="Next book page"
                className="hud-pill"
                style={{ opacity: currentPageIndex >= SPREADS.length - 1 ? 0.4 : 1 }}
              >
                Next →
              </button>

              <button
                type="button"
                onClick={() => {
                  foley.playPaperFlick();
                  setBookOpen(false);
                  setCurrentPageIndex(-1);
                }}
                className="hud-pill"
              >
                Close Cover
              </button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}
