import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import type { HubId } from '../types/portfolio';
import { foley } from '../audio/foley';

export type ScatterVisualId =
  | 'pixel-purpose'
  | 'web-design'
  | 'web-dev'
  | 'app-design'
  | 'skills-matrix'
  | 'freelance-deploy'
  | 'education-degree'
  | 'quote-code'
  | 'contact-email'
  | 'contact-github'
  | 'contact-linkedin'
  | 'contact-instagram'
  | 'contact-social'
  | 'contact-phone';

export interface ScatterCardItem {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accent: 'cyan' | 'vermilion';
  imageUrl?: string;
  visualId?: ScatterVisualId;
  onActivate: (sourceEl: HTMLElement | null) => void;
}

export interface ScatterChapter {
  id: HubId;
  code: string;
  heading: string;
  subline: string;
  cards: ScatterCardItem[];
  actionLabel?: string;
  onAction?: () => void;
}

interface ImageScatterProps {
  chapters: ScatterChapter[];
  activeChapterIndex: number;
  onChangeChapter: (nextIndex: number) => void;
  reducedMotion: boolean;
}

interface PlacedSlot {
  left: number;
  top: number;
  rotation: number;
  edgeX: number;
  edgeY: number;
  edgeRot: number;
}

function getOrbitPlacement(
  index: number,
  total: number,
  chapterSeed: number,
  width: number,
  height: number,
  cardW: number,
  cardH: number
): PlacedSlot {
  const hash = Math.sin((chapterSeed + 1) * 19.3 + index * 7.7);

  let left = 0;
  let top = 0;
  let cardCenterX = 0;
  let cardCenterY = 0;

  if (width < 768) {
    // Portrait phone / narrow mobile constellation: crisp upper & lower card bands around open middle headline
    if (total <= 4) {
      const slots = [
        { xRatio: 0.27, yRatio: 0.255 },
        { xRatio: 0.73, yRatio: 0.255 },
        { xRatio: 0.27, yRatio: 0.705 },
        { xRatio: 0.73, yRatio: 0.705 },
      ];
      const slot = slots[index] ?? slots[0];
      cardCenterX = width * slot.xRatio + hash * 4;
      cardCenterY = height * slot.yRatio;
      left = Math.max(12, Math.min(width - cardW - 12, cardCenterX - cardW * 0.5));
      top = Math.max(102, Math.min(height - cardH - 96, cardCenterY - cardH * 0.5));
    } else {
      const topRow = [
        { xRatio: 0.185, yRatio: 0.245 },
        { xRatio: 0.50, yRatio: 0.235 },
        { xRatio: 0.815, yRatio: 0.245 },
      ];
      const bottomRow =
        total === 5
          ? [
              { xRatio: 0.30, yRatio: 0.705 },
              { xRatio: 0.70, yRatio: 0.705 },
            ]
          : [
              { xRatio: 0.185, yRatio: 0.705 },
              { xRatio: 0.50, yRatio: 0.715 },
              { xRatio: 0.815, yRatio: 0.705 },
            ];
      const slot = index < 3 ? topRow[index] : bottomRow[index - 3] ?? topRow[0];
      cardCenterX = width * slot.xRatio;
      cardCenterY = height * slot.yRatio;
      left = Math.max(10, Math.min(width - cardW - 10, cardCenterX - cardW * 0.5));
      top = Math.max(102, Math.min(height - cardH - 96, cardCenterY - cardH * 0.5));
    }
  } else if (total === 6) {
    // 6-card clean 3-left / 3-right arc leaving the central title corridor completely open down to 1280x680
    const slots = [
      { xRatio: 0.145, yRatio: 0.215 },
      { xRatio: 0.855, yRatio: 0.215 },
      { xRatio: 0.095, yRatio: 0.50 },
      { xRatio: 0.905, yRatio: 0.50 },
      { xRatio: 0.15, yRatio: 0.785 },
      { xRatio: 0.85, yRatio: 0.785 },
    ];
    const slot = slots[index] ?? slots[0];
    cardCenterX = width * slot.xRatio + hash * 4;
    cardCenterY = height * slot.yRatio;
    left = Math.max(18, Math.min(width - cardW - 18, cardCenterX - cardW * 0.5));
    top = Math.max(76, Math.min(height - cardH - 104, cardCenterY - cardH * 0.5));
  } else if (total === 5) {
    // 5-card landscape-balanced stage leaving generous central & upper lanes free down to 1280x680
    const slots = [
      { xRatio: 0.16, yRatio: 0.25 },
      { xRatio: 0.84, yRatio: 0.25 },
      { xRatio: 0.16, yRatio: 0.72 },
      { xRatio: 0.50, yRatio: 0.79 },
      { xRatio: 0.84, yRatio: 0.72 },
    ];
    const slot = slots[index] ?? slots[0];
    cardCenterX = width * slot.xRatio + (index === 3 ? 0 : hash * 8);
    cardCenterY = height * slot.yRatio + (index === 3 ? 0 : hash * 8);
    left = Math.max(22, Math.min(width - cardW - 22, cardCenterX - cardW * 0.5));
    top = Math.max(84, Math.min(height - cardH - 84, cardCenterY - cardH * 0.5));
  } else if (total === 4) {
    const slots = [
      { xRatio: 0.20, yRatio: 0.27 },
      { xRatio: 0.80, yRatio: 0.27 },
      { xRatio: 0.80, yRatio: 0.71 },
      { xRatio: 0.20, yRatio: 0.71 },
    ];
    const slot = slots[index] ?? slots[0];
    cardCenterX = width * slot.xRatio + hash * 10;
    cardCenterY = height * slot.yRatio + hash * 8;
    left = Math.max(24, Math.min(width - cardW - 24, cardCenterX - cardW * 0.5));
    top = Math.max(84, Math.min(height - cardH - 84, cardCenterY - cardH * 0.5));
  } else {
    const cx = width * 0.5;
    const cy = height * 0.47;
    const angle = -Math.PI * 0.78 + (index * Math.PI * 2) / Math.max(1, total) + hash * 0.1;
    const rx = Math.min(Math.max(width * 0.345, 295), 485);
    const ry = Math.min(Math.max(height * 0.285, 175), 240);
    cardCenterX = cx + Math.cos(angle) * rx;
    cardCenterY = cy + Math.sin(angle) * ry;
    left = Math.max(22, Math.min(width - cardW - 22, cardCenterX - cardW * 0.5));
    top = Math.max(76, Math.min(height - cardH - 72, cardCenterY - cardH * 0.5));
  }

  const rotation = (index % 2 === 0 ? -1 : 1) * (3.5 + Math.abs(hash) * 7.5);

  const distLeft = cardCenterX;
  const distRight = width - cardCenterX;
  const distTop = cardCenterY;
  const distBottom = height - cardCenterY;
  const minDist = Math.min(distLeft, distRight, distTop, distBottom);
  const drift = hash * 80;

  let edgeX = left;
  let edgeY = top;
  if (minDist === distLeft) {
    edgeX = -cardW - 60;
    edgeY = top + drift;
  } else if (minDist === distRight) {
    edgeX = width + 60;
    edgeY = top + drift;
  } else if (minDist === distTop) {
    edgeX = left + drift;
    edgeY = -cardH - 60;
  } else {
    edgeX = left + drift;
    edgeY = height + 60;
  }

  return {
    left,
    top,
    rotation,
    edgeX,
    edgeY,
    edgeRot: rotation + (hash >= 0 ? 22 : -22),
  };
}

/**
 * Semantic, 1:1 visual illustrations tailored exclusively to each Philosophy, About, or Contact card,
 * paired with real PNG app screenshots for Featured Work cards.
 */
function ScatterCardVisual({ card }: { card: ScatterCardItem }) {
  if (card.imageUrl) {
    return (
      <img
        src={card.imageUrl}
        alt={`${card.title} application preview`}
        loading="eager"
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          objectPosition: 'top center',
          display: 'block',
          pointerEvents: 'none',
        }}
      />
    );
  }

  const primary = card.accent === 'cyan' ? 'var(--accent-cyan)' : 'var(--accent-vermilion)';
  const secondary = card.accent === 'cyan' ? 'var(--accent-vermilion)' : 'var(--accent-cyan)';
  const vid = card.visualId ?? 'pixel-purpose';

  return (
    <svg
      viewBox="0 0 260 154"
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={{ display: 'block' }}
    >
      <rect width="260" height="154" fill="var(--bg-void)" />
      <g opacity="0.14" stroke="var(--ink-border)" strokeWidth="1">
        <line x1="65" y1="0" x2="65" y2="154" />
        <line x1="130" y1="0" x2="130" y2="154" />
        <line x1="195" y1="0" x2="195" y2="154" />
        <line x1="0" y1="51" x2="260" y2="51" />
        <line x1="0" y1="102" x2="260" y2="102" />
      </g>

      {vid === 'pixel-purpose' && (
        <g>
          <rect x="44" y="24" width="172" height="106" rx="4" fill="none" stroke={primary} strokeWidth="1.5" />
          <line x1="130" y1="12" x2="130" y2="142" stroke={secondary} strokeWidth="1" strokeDasharray="3 3" />
          <line x1="28" y1="77" x2="232" y2="77" stroke={secondary} strokeWidth="1" strokeDasharray="3 3" />
          <rect x="118" y="65" width="24" height="24" fill={primary} opacity="0.9" />
          <text x="130" y="54" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="9">1 PX GRID · 1:1 INTENT</text>
        </g>
      )}

      {vid === 'web-design' && (
        <g>
          {/* Desktop browser window */}
          <rect x="26" y="22" width="144" height="106" rx="5" fill="var(--bg-paper)" stroke="var(--ink-border)" />
          <circle cx="38" cy="33" r="3" fill={secondary} />
          <circle cx="48" cy="33" r="3" fill={primary} />
          <line x1="26" y1="42" x2="170" y2="42" stroke="var(--panel-stroke)" />
          <rect x="36" y="52" width="70" height="14" rx="2" fill={primary} opacity="0.88" />
          <rect x="36" y="72" width="122" height="8" rx="2" fill="var(--ink-muted)" opacity="0.35" />
          <rect x="36" y="86" width="56" height="30" rx="3" fill="var(--bg-void)" stroke={primary} />
          <rect x="100" y="86" width="58" height="30" rx="3" fill="var(--bg-void)" stroke="var(--panel-stroke)" />
          {/* Phone responsive viewport beside */}
          <rect x="182" y="38" width="52" height="90" rx="7" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.5" />
          <rect x="190" y="50" width="36" height="12" rx="2" fill={secondary} opacity="0.85" />
          <rect x="190" y="68" width="36" height="44" rx="2" fill="var(--bg-void)" stroke="var(--panel-stroke)" />
        </g>
      )}

      {vid === 'web-dev' && (
        <g>
          {/* Architecture pipeline: UI -> API -> DB */}
          <rect x="22" y="54" width="58" height="46" rx="4" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.4" />
          <text x="51" y="76" textAnchor="middle" fill={primary} fontFamily="monospace" fontSize="10" fontWeight="700">REACT</text>
          <text x="51" y="90" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8">UI</text>

          <line x1="80" y1="77" x2="101" y2="77" stroke={secondary} strokeWidth="1.8" />

          <rect x="101" y="54" width="58" height="46" rx="4" fill="var(--bg-paper)" stroke={secondary} strokeWidth="1.4" />
          <text x="130" y="76" textAnchor="middle" fill={secondary} fontFamily="monospace" fontSize="10" fontWeight="700">NODE</text>
          <text x="130" y="90" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8">REST</text>

          <line x1="159" y1="77" x2="180" y2="77" stroke={primary} strokeWidth="1.8" />

          <rect x="180" y="54" width="58" height="46" rx="4" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.4" />
          <text x="209" y="76" textAnchor="middle" fill={primary} fontFamily="monospace" fontSize="10" fontWeight="700">MONGO</text>
          <text x="209" y="90" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8">DB</text>
        </g>
      )}

      {vid === 'app-design' && (
        <g>
          {/* Sleek phone wireframe with bottom tab bar */}
          <rect x="92" y="14" width="76" height="126" rx="12" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.6" />
          <rect x="118" y="21" width="24" height="3" rx="1.5" fill="var(--ink-muted)" />
          <rect x="102" y="34" width="56" height="32" rx="4" fill={primary} opacity="0.22" stroke={primary} />
          <rect x="102" y="74" width="25" height="32" rx="4" fill="var(--bg-void)" stroke="var(--panel-stroke)" />
          <rect x="133" y="74" width="25" height="32" rx="4" fill="var(--bg-void)" stroke={secondary} />
          <rect x="102" y="114" width="56" height="14" rx="4" fill={secondary} opacity="0.85" />
        </g>
      )}

      {vid === 'skills-matrix' && (
        <g>
          {[
            ['HTML', 'CSS', 'JS', 'TS'],
            ['REACT', 'NODE', 'PY', 'SQL'],
            ['MONGO', 'VITE', 'GIT', 'LLM'],
          ].map((row, rIdx) =>
            row.map((lbl, cIdx) => {
              const bx = 28 + cIdx * 52;
              const by = 24 + rIdx * 36;
              const isHi = (rIdx + cIdx) % 3 === 0;
              return (
                <g key={lbl}>
                  <rect
                    x={bx}
                    y={by}
                    width="44"
                    height="28"
                    rx="4"
                    fill="var(--bg-paper)"
                    stroke={isHi ? primary : 'var(--panel-stroke)'}
                  />
                  <text
                    x={bx + 22}
                    y={by + 17}
                    textAnchor="middle"
                    fill={isHi ? primary : 'var(--ink)'}
                    fontFamily="monospace"
                    fontSize="8.5"
                    fontWeight="700"
                  >
                    {lbl}
                  </text>
                </g>
              );
            })
          )}
        </g>
      )}

      {vid === 'freelance-deploy' && (
        <g>
          <rect x="34" y="28" width="192" height="98" rx="6" fill="var(--bg-paper)" stroke="var(--ink-border)" />
          <text x="50" y="54" fill={primary} fontFamily="monospace" fontSize="10" fontWeight="700">$ vercel --prod</text>
          <text x="50" y="76" fill="var(--ink-body)" fontFamily="monospace" fontSize="9">✓ tsc --noEmit clean</text>
          <text x="50" y="96" fill="var(--ink-body)" fontFamily="monospace" fontSize="9">✓ 2023 – Present LIVE</text>
          <polygon points="204,44 214,60 194,60" fill={secondary} />
        </g>
      )}

      {vid === 'education-degree' && (
        <g>
          <rect x="34" y="26" width="192" height="102" rx="6" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.4" />
          <text x="130" y="56" textAnchor="middle" fill={secondary} fontFamily="monospace" fontSize="10" fontWeight="700">PSNA COLLEGE · 2019–2023</text>
          <text x="130" y="82" textAnchor="middle" fill="var(--ink)" fontFamily="sans-serif" fontSize="16" fontWeight="800">B.E. CSE</text>
          <rect x="78" y="96" width="104" height="20" rx="4" fill={primary} opacity="0.2" stroke={primary} />
          <text x="130" y="109" textAnchor="middle" fill={primary} fontFamily="monospace" fontSize="10" fontWeight="700">CGPA 7.9 / 10</text>
        </g>
      )}

      {vid === 'quote-code' && (
        <g>
          <text x="42" y="52" fill={primary} fontFamily="Georgia, serif" fontSize="42" fontWeight="700">“</text>
          <text x="130" y="74" textAnchor="middle" fill="var(--ink)" fontFamily="sans-serif" fontSize="11.5" fontWeight="700">Code is like humor.</text>
          <text x="130" y="92" textAnchor="middle" fill="var(--ink-body)" fontFamily="sans-serif" fontSize="10">When you explain it, it&apos;s bad.</text>
          <text x="130" y="118" textAnchor="middle" fill={secondary} fontFamily="monospace" fontSize="9">— CORY HOUSE</text>
        </g>
      )}

      {vid === 'contact-email' && (
        <g>
          <rect x="44" y="34" width="172" height="86" rx="6" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.5" />
          <polyline points="46,38 130,86 214,38" fill="none" stroke={primary} strokeWidth="1.5" />
          <circle cx="196" cy="50" r="6" fill={secondary} />
          <text x="130" y="108" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8.5">OPEN TO WORK · MADURAI</text>
        </g>
      )}

      {vid === 'contact-github' && (
        <g>
          {Array.from({ length: 7 }, (_, c) =>
            Array.from({ length: 4 }, (_, r) => {
              const active = (c * 3 + r * 5) % 4 !== 0;
              return (
                <rect
                  key={`${c}-${r}`}
                  x={42 + c * 26}
                  y={32 + r * 24}
                  width="18"
                  height="18"
                  rx="3"
                  fill={active ? primary : 'var(--bg-paper)'}
                  opacity={active ? (0.35 + ((c + r) % 3) * 0.28) : 0.6}
                />
              );
            })
          )}
        </g>
      )}

      {vid === 'contact-linkedin' && (
        <g>
          <rect x="44" y="28" width="172" height="98" rx="8" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.6" />
          <text x="130" y="76" textAnchor="middle" fill={primary} fontFamily="sans-serif" fontSize="34" fontWeight="800">in</text>
          <text x="130" y="106" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8.5">NAGARJUNA SHIVA A · LINKEDIN</text>
        </g>
      )}

      {vid === 'contact-instagram' && (
        <g>
          <rect x="44" y="28" width="172" height="98" rx="8" fill="var(--bg-paper)" stroke={secondary} strokeWidth="1.6" />
          <rect x="108" y="42" width="44" height="44" rx="12" fill="none" stroke={secondary} strokeWidth="2.2" />
          <circle cx="130" cy="64" r="10" fill="none" stroke={secondary} strokeWidth="2.2" />
          <circle cx="142" cy="52" r="2.5" fill={primary} />
          <text x="130" y="108" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8.5">@NAGARJUNA_SHIVA_</text>
        </g>
      )}

      {vid === 'contact-social' && (
        <g>
          <rect x="34" y="34" width="88" height="86" rx="6" fill="var(--bg-paper)" stroke={secondary} strokeWidth="1.4" />
          <text x="78" y="80" textAnchor="middle" fill={secondary} fontFamily="sans-serif" fontSize="22" fontWeight="800">in</text>
          <text x="78" y="104" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8">LINKEDIN</text>

          <rect x="138" y="34" width="88" height="86" rx="6" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.4" />
          <rect x="167" y="54" width="30" height="30" rx="8" fill="none" stroke={primary} strokeWidth="2" />
          <circle cx="182" cy="69" r="6" fill="none" stroke={primary} strokeWidth="1.8" />
          <text x="182" y="104" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8">@NAGARJUNA</text>
        </g>
      )}

      {vid === 'contact-phone' && (
        <g>
          <rect x="34" y="28" width="192" height="98" rx="6" fill="var(--bg-paper)" stroke={primary} strokeWidth="1.5" />
          <text x="52" y="54" fill={secondary} fontFamily="monospace" fontSize="9" fontWeight="700">DIRECT LINE · IST</text>
          <text x="130" y="84" textAnchor="middle" fill="var(--ink)" fontFamily="monospace" fontSize="15" fontWeight="700">+91 9080813367</text>
          <text x="130" y="108" textAnchor="middle" fill="var(--ink-muted)" fontFamily="monospace" fontSize="8.5">MADURAI · AVAILABLE RELOCATION</text>
        </g>
      )}
    </svg>
  );
}

/**
 * Interactive adaptation of VengeanceUI ImageScatter:
 * Centered headline orbited by responsive screenshot/editorial cards sliding in from screen edges.
 */
export function ImageScatter({
  chapters,
  activeChapterIndex,
  onChangeChapter,
  reducedMotion,
}: ImageScatterProps) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const headingRef = useRef<HTMLDivElement | null>(null);
  const currentGroupRef = useRef<HTMLDivElement | null>(null);
  const exitingGroupRef = useRef<HTMLDivElement | null>(null);

  const [renderedIndex, setRenderedIndex] = useState(activeChapterIndex);
  const [exitingIndex, setExitingIndex] = useState<number | null>(null);
  const [hoverPaused, setHoverPaused] = useState(false);

  const [dims, setDims] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const syncSize = () => {
      setDims({ w: el.clientWidth || window.innerWidth, h: el.clientHeight || window.innerHeight });
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (activeChapterIndex === renderedIndex) return;
    setExitingIndex(renderedIndex);
    setRenderedIndex(activeChapterIndex);
  }, [activeChapterIndex, renderedIndex]);

  useEffect(() => {
    if (hoverPaused || chapters.length <= 1) return;
    const id = window.setInterval(() => {
      onChangeChapter((activeChapterIndex + 1) % chapters.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [hoverPaused, activeChapterIndex, chapters.length, onChangeChapter]);

  const wheelLockRef = useRef(0);
  const handleWheel = useCallback(
    (e: React.WheelEvent) => {
      if (Math.abs(e.deltaY) < 18) return;
      const now = performance.now();
      if (now - wheelLockRef.current < 560) return;
      wheelLockRef.current = now;
      const dir = e.deltaY > 0 ? 1 : -1;
      onChangeChapter((activeChapterIndex + dir + chapters.length) % chapters.length);
    },
    [activeChapterIndex, chapters.length, onChangeChapter]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        foley.playPaperFlick();
        onChangeChapter((activeChapterIndex + 1) % chapters.length);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        foley.playPaperFlick();
        onChangeChapter((activeChapterIndex - 1 + chapters.length) % chapters.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeChapterIndex, chapters.length, onChangeChapter]);

  const activeChapter = chapters[renderedIndex] ?? chapters[0];
  const exitingChapter = exitingIndex !== null ? chapters[exitingIndex] : null;

  // Horizontal swipe support for mobile touch screens
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (!touchStartRef.current || chapters.length <= 1) return;
      const t = e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - touchStartRef.current.x;
      const dy = t.clientY - touchStartRef.current.y;
      touchStartRef.current = null;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.35) {
        foley.playPaperFlick();
        const dir = dx < 0 ? 1 : -1;
        onChangeChapter((activeChapterIndex + dir + chapters.length) % chapters.length);
      }
    },
    [activeChapterIndex, chapters.length, onChangeChapter]
  );

  // Height-aware widescreen card aspect on desktop; crisp portrait bands on mobile (< 768px)
  const isPortrait = dims.w < 768;
  const cardCount = activeChapter.cards.length;
  const isSixCardFlank = cardCount >= 6;
  const isBottomCenterLayout = !isPortrait && cardCount === 5;
  const cardW = Math.round(
    isPortrait
      ? cardCount <= 4
        ? Math.max(134, Math.min(170, (dims.w - 40) / 2))
        : Math.max(96, Math.min(126, (dims.w - 44) / 3))
      : isSixCardFlank
        ? Math.max(158, Math.min(226, dims.w * 0.16, dims.h * 0.245))
        : cardCount >= 5
          ? Math.max(176, Math.min(256, dims.w * 0.19, dims.h * 0.31))
          : Math.max(190, Math.min(272, dims.w * 0.2, dims.h * 0.35))
  );
  const cardH = Math.round(
    isPortrait
      ? cardCount <= 4
        ? cardW * 0.74
        : cardW * 0.9
      : isSixCardFlank
        ? cardW * 0.74
        : cardW * 0.8
  );

  const activePlacements = useMemo(
    () =>
      activeChapter.cards.map((_, i) =>
        getOrbitPlacement(i, activeChapter.cards.length, renderedIndex, dims.w, dims.h, cardW, cardH)
      ),
    [activeChapter, renderedIndex, dims.w, dims.h, cardW, cardH]
  );

  const exitingPlacements = useMemo(() => {
    if (!exitingChapter || exitingIndex === null) return [];
    return exitingChapter.cards.map((_, i) =>
      getOrbitPlacement(i, exitingChapter.cards.length, exitingIndex, dims.w, dims.h, cardW, cardH)
    );
  }, [exitingChapter, exitingIndex, dims.w, dims.h, cardW, cardH]);

  useGSAP(
    () => {
      const group = currentGroupRef.current;
      const heading = headingRef.current;
      if (!group) return;
      const els = [...group.querySelectorAll<HTMLElement>('.scatter-card')];

      if (reducedMotion) {
        gsap.fromTo(els, { opacity: 0 }, { opacity: 1, duration: 0.24, clearProps: 'opacity' });
        if (heading) gsap.fromTo(heading, { opacity: 0 }, { opacity: 1, duration: 0.22 });
        return;
      }

      if (heading) {
        gsap.fromTo(heading, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: 0.45, ease: 'power3.out' });
      }

      els.forEach((el, idx) => {
        const slot = activePlacements[idx];
        if (!slot) return;
        gsap.fromTo(
          el,
          { x: slot.edgeX, y: slot.edgeY, rotation: slot.edgeRot, opacity: 0, force3D: true },
          {
            x: slot.left,
            y: slot.top,
            rotation: slot.rotation,
            opacity: 1,
            duration: 0.56,
            delay: idx * 0.045,
            ease: 'power3.out',
            force3D: true,
          }
        );
      });
    },
    { scope: stageRef, dependencies: [renderedIndex, dims.w, dims.h, reducedMotion] }
  );

  useGSAP(
    () => {
      if (exitingIndex === null || !exitingGroupRef.current) return;
      const els = [...exitingGroupRef.current.querySelectorAll<HTMLElement>('.scatter-card')];

      if (reducedMotion || els.length === 0) {
        setExitingIndex(null);
        return;
      }

      const tl = gsap.timeline({ onComplete: () => setExitingIndex(null) });
      els.forEach((el, idx) => {
        const slot = exitingPlacements[idx];
        if (!slot) return;
        tl.to(
          el,
          { x: slot.edgeX, y: slot.edgeY, rotation: slot.edgeRot, opacity: 0, duration: 0.44, ease: 'power2.in', force3D: true },
          idx * 0.025
        );
      });
    },
    { scope: stageRef, dependencies: [exitingIndex, reducedMotion] }
  );

  return (
    <div
      ref={stageRef}
      onWheel={handleWheel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
        touchAction: 'pan-y',
      }}
    >
      {/* Exiting Cards Layer */}
      {exitingChapter && (
        <div
          ref={exitingGroupRef}
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 12 }}
        >
          {exitingChapter.cards.map((card, i) => {
            const slot = exitingPlacements[i];
            return (
              <div
                key={`exit-${exitingChapter.id}-${card.id}`}
                className="scatter-card"
                style={{
                  width: `${cardW}px`,
                  height: `${cardH}px`,
                  transform: `translate3d(${slot?.left ?? 0}px, ${slot?.top ?? 0}px, 0) rotate(${slot?.rotation ?? 0}deg)`,
                }}
              >
                <div className="scatter-card-media">
                  <ScatterCardVisual card={card} />
                </div>
                <div className="scatter-card-meta">
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.64rem', color: 'var(--accent-cyan)' }}>
                    {card.badge}
                  </span>
                  <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '0.94rem', color: 'var(--ink)' }}>
                    {card.title}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Active Scattered Cards Layer */}
      <div
        ref={currentGroupRef}
        style={{ position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 16 }}
      >
        {activeChapter.cards.map((card, i) => {
          const slot = activePlacements[i];
          return (
            <button
              key={`active-${activeChapter.id}-${card.id}`}
              type="button"
              onMouseEnter={() => {
                setHoverPaused(true);
                foley.playPaperFlick();
              }}
              onMouseLeave={() => setHoverPaused(false)}
              onFocus={() => setHoverPaused(true)}
              onBlur={() => setHoverPaused(false)}
              onClick={(e) => {
                foley.playComicPop();
                card.onActivate(e.currentTarget);
              }}
              className="scatter-card"
              style={{
                width: `${cardW}px`,
                height: `${cardH}px`,
                padding: 0,
                textAlign: 'left',
                pointerEvents: 'auto',
                transform: `translate3d(${slot?.left ?? 0}px, ${slot?.top ?? 0}px, 0) rotate(${slot?.rotation ?? 0}deg)`,
              }}
              aria-label={`Open ${card.title} — ${card.subtitle}`}
            >
              <div className="scatter-card-media">
                <ScatterCardVisual card={card} />
              </div>
              <div className="scatter-card-meta">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                  <span
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: cardW < 130 ? '0.56rem' : '0.62rem',
                      fontWeight: 700,
                      color: card.accent === 'cyan' ? 'var(--accent-cyan)' : 'var(--accent-vermilion)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      minWidth: 0,
                    }}
                  >
                    {card.badge}
                  </span>
                  {cardW >= 135 && (
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.6rem', color: 'var(--ink-muted)', flexShrink: 0, whiteSpace: 'nowrap' }}>
                      Inspect -&gt;
                    </span>
                  )}
                </div>
                <span
                  style={{
                    fontFamily: 'var(--font-display)',
                    fontWeight: 800,
                    fontSize: cardW < 130 ? '0.74rem' : '0.92rem',
                    lineHeight: 1.12,
                    color: 'var(--ink)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {card.title}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Centered Editorial Title positioned safely clear above lower center slot */}
      <div
        ref={headingRef}
        style={{
          position: 'relative',
          zIndex: 14,
          maxWidth: '470px',
          padding: '0 20px',
          marginTop: isBottomCenterLayout ? '-19vh' : '0',
          textAlign: 'center',
          pointerEvents: 'none',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '8px',
        }}
      >
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: '0.7rem',
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            color: 'var(--accent-vermilion)',
            fontWeight: 700,
          }}
        >
          {String(renderedIndex + 1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')} · {activeChapter.code}
        </span>

        <h1
          style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: 'clamp(1.85rem, 3.6vw, 3.35rem)',
            lineHeight: 0.98,
            letterSpacing: '-0.035em',
            color: 'var(--ink)',
          }}
        >
          {activeChapter.heading}
        </h1>

        <p
          style={{
            fontFamily: 'var(--font-sans)',
            fontSize: '0.9rem',
            lineHeight: 1.48,
            color: 'var(--ink-body)',
            maxWidth: '34ch',
          }}
        >
          {activeChapter.subline}
        </p>

        {activeChapter.actionLabel && activeChapter.onAction && (
          <button
            type="button"
            onClick={() => {
              foley.playComicPop();
              activeChapter.onAction?.();
            }}
            className="comic-btn comic-btn-accent"
            style={{
              pointerEvents: 'auto',
              marginTop: '10px',
              minHeight: '38px',
              padding: '0 16px',
              fontSize: '0.82rem',
            }}
          >
            <span>{activeChapter.actionLabel}</span>
          </button>
        )}
      </div>
    </div>
  );
}
