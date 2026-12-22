import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { HubId, ThemeMode } from '../types/portfolio';
import { foley } from '../audio/foley';

interface MonitorTerminalModalProps {
  theme: ThemeMode;
  onClose: () => void;
  onOpenArchive: (hub: HubId) => void;
}

type PcFolderView = 'desktop' | 'dino' | 'breaker';

const DINO_HI_KEY = 'ns_pc_dino_hi_v1';
const BREAKER_HI_KEY = 'ns_pc_breaker_hi_v1';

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

function readHighScore(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    const n = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

function saveHighScore(key: string, val: number): void {
  try {
    localStorage.setItem(key, String(Math.floor(val)));
  } catch {
    // ignore storage errors
  }
}

/** Authentic yellow Windows 11 Manila folder vector icon */
function WindowsFolderIcon({ size = 56 }: { size?: number }) {
  const gradId = useId();
  const height = Math.round(size * 0.82);
  return (
    <svg width={size} height={height} viewBox="0 0 56 46" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path
        d="M3 7 C3 4.8 4.8 3 7 3 H20.5 L25.5 8 H49 C51.2 8 53 9.8 53 12 V39 C53 41.2 51.2 43 49 43 H7 C4.8 43 3 41.2 3 39 Z"
        fill="#D99B16"
      />
      <rect x="6" y="10" width="44" height="6" rx="2" fill="#FEF3C7" opacity="0.72" />
      <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FDE047" />
        <stop offset="100%" stopColor="#F59E0B" />
      </linearGradient>
      <rect x="3" y="13" width="50" height="30" rx="4" fill={`url(#${gradId})`} />
      <rect x="4" y="14" width="48" height="1.5" rx="0.75" fill="rgba(255,255,255,0.55)" />
    </svg>
  );
}

/**
 * Folder 1: Classic Chrome/Edge Offline Browser Dino Runner (60/120fps delta-time HTML5 2D Canvas).
 */
function OfflineDinoCanvas({ isDaylight }: { isDaylight: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [hiScore, setHiScore] = useState(() => readHighScore(DINO_HI_KEY));
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');

  const controlsRef = useRef({ ducking: false, jumpQueued: false });
  const statusRef = useRef<'ready' | 'playing' | 'over'>('ready');
  statusRef.current = status;

  const isDayRef = useRef(isDaylight);
  isDayRef.current = isDaylight;

  const hiScoreRef = useRef(hiScore);
  hiScoreRef.current = hiScore;

  const triggerJump = useCallback(() => {
    if (statusRef.current === 'ready' || statusRef.current === 'over') {
      foley.playComicPop();
      setStatus('playing');
      controlsRef.current.jumpQueued = true;
      return;
    }
    controlsRef.current.jumpQueued = true;
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        triggerJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        controlsRef.current.ducking = true;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        controlsRef.current.ducking = false;
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [triggerJump]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 250;
    const GROUND_Y = 208;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    interface Obstacle {
      x: number;
      w: number;
      h: number;
      y: number;
      kind: 'cactus' | 'ptero';
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let runDistance = 0;
    let lastUiScore = -1;
    let speed = 345;
    let spawnTimer = 0.65;

    const dino = { x: 64, y: GROUND_Y - 44, vy: 0, grounded: true };
    let obstacles: Obstacle[] = [];
    const clouds = [
      { x: 160, y: 46, w: 46 },
      { x: 420, y: 32, w: 58 },
      { x: 640, y: 58, w: 40 },
    ];

    const resetWorld = () => {
      runDistance = 0;
      speed = 345;
      spawnTimer = 0.7;
      obstacles = [];
      dino.y = GROUND_Y - 44;
      dino.vy = 0;
      dino.grounded = true;
      lastUiScore = 0;
      setScore(0);
    };

    const drawTRex = (ink: string, eyeColor: string, duck: boolean) => {
      const h = duck && dino.grounded ? 26 : 44;
      const w = duck && dino.grounded ? 44 : 32;
      const y = duck && dino.grounded ? GROUND_Y - h : dino.y;

      ctx.fillStyle = ink;
      // Torso + tail
      ctx.fillRect(dino.x, y + 8, w - 6, h - 14);
      ctx.fillRect(dino.x - 6, y + 12, 8, 12);
      // Head
      ctx.fillRect(dino.x + w - 18, y, 20, 18);
      // Tiny arm
      ctx.fillRect(dino.x + w - 8, y + 20, 8, 4);
      // Eye
      ctx.fillStyle = eyeColor;
      ctx.fillRect(dino.x + w - 11, y + 4, 4, 4);
      // Alternating legs
      ctx.fillStyle = ink;
      const step = !dino.grounded ? 0 : Math.floor(elapsed * 14) % 2;
      ctx.fillRect(dino.x + 6, y + h - 8, 5, step === 0 ? 8 : 4);
      ctx.fillRect(dino.x + w - 15, y + h - 8, 5, step === 1 ? 8 : 4);
    };

    let prevStatus = statusRef.current;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const curStatus = statusRef.current;
      if (curStatus === 'playing' && prevStatus !== 'playing') {
        resetWorld();
      }
      prevStatus = curStatus;

      const day = isDayRef.current;
      const bg = day ? '#FFFFFF' : '#202124';
      const ink = day ? '#535353' : '#ACACAC';
      const muted = day ? '#757575' : '#80868B';

      if (curStatus === 'playing') {
        elapsed += dt;
        speed = Math.min(730, speed + dt * 11);
        runDistance += speed * dt * 0.036;
        const intScore = Math.floor(runDistance);
        if (intScore !== lastUiScore) {
          lastUiScore = intScore;
          setScore(intScore);
          if (intScore > hiScoreRef.current) {
            hiScoreRef.current = intScore;
            setHiScore(intScore);
          }
          if (intScore > 0 && intScore % 100 === 0) {
            foley.playComicPop();
          }
        }

        if (controlsRef.current.jumpQueued) {
          controlsRef.current.jumpQueued = false;
          if (dino.grounded) {
            dino.vy = -575;
            dino.grounded = false;
            foley.playMechanicalClick();
          }
        }

        const gravity = controlsRef.current.ducking && !dino.grounded ? 2900 : 1720;
        dino.vy += gravity * dt;
        dino.y += dino.vy * dt;
        if (dino.y >= GROUND_Y - 44) {
          dino.y = GROUND_Y - 44;
          dino.vy = 0;
          dino.grounded = true;
        }

        for (const c of clouds) {
          c.x -= speed * 0.14 * dt;
          if (c.x + c.w < 0) {
            c.x = W + 24 + Math.random() * 80;
            c.y = 28 + Math.random() * 54;
          }
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const ptero = intScore > 160 && Math.random() < 0.32;
          if (ptero) {
            obstacles.push({
              x: W + 20,
              w: 34,
              h: 20,
              y: Math.random() < 0.6 ? GROUND_Y - 56 : GROUND_Y - 28,
              kind: 'ptero',
            });
          } else {
            const cluster = Math.random() < 0.42;
            const oh = cluster ? 38 : 30 + Math.floor(Math.random() * 14);
            obstacles.push({
              x: W + 20,
              w: cluster ? 34 : 18,
              h: oh,
              y: GROUND_Y - oh,
              kind: 'cactus',
            });
          }
          const minGap = Math.max(0.58, 1.35 - (speed - 345) / 760);
          spawnTimer = minGap + Math.random() * 0.65;
        }

        const isDuck = controlsRef.current.ducking && dino.grounded;
        const dinoBox = {
          x: dino.x + 5,
          y: (isDuck ? GROUND_Y - 26 : dino.y) + 5,
          w: (isDuck ? 44 : 32) - 10,
          h: (isDuck ? 26 : 44) - 9,
        };

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const ob = obstacles[i];
          ob.x -= speed * dt;
          if (ob.x + ob.w < -24) {
            obstacles.splice(i, 1);
            continue;
          }
          if (
            dinoBox.x < ob.x + ob.w - 4 &&
            dinoBox.x + dinoBox.w > ob.x + 4 &&
            dinoBox.y < ob.y + ob.h - 4 &&
            dinoBox.y + dinoBox.h > ob.y + 4
          ) {
            setStatus('over');
            saveHighScore(DINO_HI_KEY, Math.max(hiScoreRef.current, intScore));
            foley.playPaperFlick();
            break;
          }
        }
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle classic cloud silhouettes
      ctx.fillStyle = day ? '#E5E7EB' : '#35373C';
      for (const c of clouds) {
        ctx.fillRect(c.x, c.y, c.w, 10);
        ctx.fillRect(c.x + 10, c.y - 6, c.w * 0.55, 8);
      }

      // Ground horizon + pebbles
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = muted;
      const offset = Math.floor((runDistance * 22) % 44);
      for (let x = -offset; x < W; x += 44) {
        ctx.fillRect(x, GROUND_Y + 7, 14, 2);
      }

      // Obstacles
      ctx.fillStyle = ink;
      for (const ob of obstacles) {
        if (ob.kind === 'cactus') {
          ctx.fillRect(ob.x + Math.floor(ob.w * 0.34), ob.y, Math.floor(ob.w * 0.32), ob.h);
          ctx.fillRect(ob.x, ob.y + 8, ob.w, 5);
          ctx.fillRect(ob.x, ob.y + 2, 5, 10);
          ctx.fillRect(ob.x + ob.w - 5, ob.y + 4, 5, 10);
        } else {
          const flap = Math.floor(now / 120) % 2 === 0;
          ctx.fillRect(ob.x + 6, ob.y + 6, 22, 8);
          ctx.fillRect(ob.x + 12, flap ? ob.y : ob.y + 11, 10, 6);
          ctx.fillRect(ob.x, ob.y + 7, 6, 5);
        }
      }

      drawTRex(ink, bg, controlsRef.current.ducking);

      if (curStatus !== 'playing') {
        ctx.fillStyle = ink;
        ctx.font = '600 14px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          curStatus === 'ready'
            ? 'Press Space or tap to play'
            : `Game Over  ·  Score ${String(Math.floor(runDistance)).padStart(5, '0')}  ·  Tap to restart`,
          W / 2,
          96
        );
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const surfaceText = isDaylight ? '#202124' : '#E8EAED';
  const surfaceMuted = isDaylight ? '#5F6368' : '#9AA0A6';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif" }}>
      {/* Fake Browser Offline Header mirroring Chrome chrome://dino */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          borderRadius: '6px',
          backgroundColor: isDaylight ? '#F1F3F4' : '#292A2D',
          fontSize: '0.8rem',
          color: surfaceText,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ color: surfaceMuted }}>chrome://dino</span>
          <span style={{ fontSize: '0.72rem', color: surfaceMuted }}>· ERR_INTERNET_DISCONNECTED</span>
        </div>
        <div style={{ display: 'flex', gap: '14px', fontFamily: 'monospace', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ color: surfaceMuted }}>HI {String(hiScore).padStart(5, '0')}</span>
          <span>{String(score).padStart(5, '0')}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          e.preventDefault();
          triggerJump();
        }}
        aria-label="Chrome Offline Dino Game Canvas"
        style={{
          width: '100%',
          aspectRatio: '720 / 250',
          borderRadius: '6px',
          border: `1px solid ${isDaylight ? '#DADCE0' : '#3C4043'}`,
          cursor: 'pointer',
          touchAction: 'manipulation',
          display: 'block',
        }}
      />

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            triggerJump();
          }}
          style={{
            minHeight: '42px',
            flex: '1 1 180px',
            padding: '0 16px',
            borderRadius: '6px',
            border: 'none',
            backgroundColor: '#0078D4',
            color: '#FFFFFF',
            fontWeight: 600,
            fontSize: '0.86rem',
            cursor: 'pointer',
          }}
        >
          {status === 'playing' ? 'Jump (Space / Tap)' : status === 'over' ? 'Restart Dino Run' : 'Start Dino Run'}
        </button>

        <button
          type="button"
          onPointerDown={(e) => {
            e.preventDefault();
            controlsRef.current.ducking = true;
          }}
          onPointerUp={() => {
            controlsRef.current.ducking = false;
          }}
          onPointerLeave={() => {
            controlsRef.current.ducking = false;
          }}
          onPointerCancel={() => {
            controlsRef.current.ducking = false;
          }}
          style={{
            minHeight: '42px',
            padding: '0 18px',
            borderRadius: '6px',
            border: `1px solid ${isDaylight ? '#D1D5DB' : '#40444B'}`,
            backgroundColor: isDaylight ? '#F3F4F6' : '#2D3036',
            color: surfaceText,
            fontWeight: 600,
            fontSize: '0.84rem',
            cursor: 'pointer',
          }}
        >
          Duck (Down)
        </button>
      </div>
    </div>
  );
}

/**
 * Folder 2: Block Breaker 2D Windows App Game (60/120fps delta-time HTML5 2D Canvas).
 */
function BlockBreakerCanvas({ isDaylight }: { isDaylight: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [hiScore, setHiScore] = useState(() => readHighScore(BREAKER_HI_KEY));
  const [status, setStatus] = useState<'ready' | 'playing' | 'won' | 'over'>('ready');

  const statusRef = useRef<'ready' | 'playing' | 'won' | 'over'>('ready');
  statusRef.current = status;

  const isDayRef = useRef(isDaylight);
  isDayRef.current = isDaylight;

  const hiScoreRef = useRef(hiScore);
  hiScoreRef.current = hiScore;

  const inputRef = useRef({
    left: false,
    right: false,
    pointerX: null as number | null,
  });

  const handleLaunch = useCallback(() => {
    if (statusRef.current !== 'playing') {
      foley.playComicPop();
      setStatus('playing');
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        inputRef.current.left = true;
        inputRef.current.pointerX = null;
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        inputRef.current.right = true;
        inputRef.current.pointerX = null;
      } else if (e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        handleLaunch();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') inputRef.current.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') inputRef.current.right = false;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [handleLaunch]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 720;
    const H = 290;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    interface Brick {
      x: number;
      y: number;
      w: number;
      h: number;
      alive: boolean;
      color: string;
    }

    const rowColors = ['#0078D4', '#38BDF8', '#F59E0B', '#EF4444'];
    const PADDLE_W = 104;
    const PADDLE_H = 12;
    const PADDLE_Y = H - 24;

    const paddle = { x: W / 2 - PADDLE_W / 2 };
    const ball = { x: W / 2, y: PADDLE_Y - 10, vx: 245, vy: -290, r: 7 };
    let curScore = 0;
    let curLives = 3;
    let bricks: Brick[] = [];

    const buildBricks = () => {
      const rows = 4;
      const cols = 8;
      const pad = 10;
      const offsetX = 28;
      const brickW = Math.floor((W - offsetX * 2 - pad * (cols - 1)) / cols);
      const brickH = 18;
      const next: Brick[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          next.push({
            x: offsetX + c * (brickW + pad),
            y: 30 + r * (brickH + 8),
            w: brickW,
            h: brickH,
            alive: true,
            color: rowColors[r % rowColors.length],
          });
        }
      }
      bricks = next;
    };

    const resetRound = (fullReset: boolean) => {
      if (fullReset) {
        curScore = 0;
        curLives = 3;
        setScore(0);
        setLives(3);
        buildBricks();
      }
      paddle.x = W / 2 - PADDLE_W / 2;
      ball.x = paddle.x + PADDLE_W / 2;
      ball.y = PADDLE_Y - ball.r - 2;
      ball.vx = (Math.random() < 0.5 ? -1 : 1) * 245;
      ball.vy = -290;
    };

    buildBricks();

    let rafId = 0;
    let lastTime = performance.now();
    let prevStatus = statusRef.current;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const curStatus = statusRef.current;
      if (curStatus === 'playing' && (prevStatus === 'over' || prevStatus === 'won')) {
        resetRound(true);
      }
      prevStatus = curStatus;

      const day = isDayRef.current;
      const bg = day ? '#F8FAFC' : '#181A1F';
      const ink = day ? '#0F172A' : '#F8FAFC';
      const muted = day ? '#64748B' : '#94A3B8';

      if (inputRef.current.pointerX !== null) {
        paddle.x = Math.max(8, Math.min(W - PADDLE_W - 8, inputRef.current.pointerX - PADDLE_W / 2));
      } else {
        if (inputRef.current.left) paddle.x -= 480 * dt;
        if (inputRef.current.right) paddle.x += 480 * dt;
        paddle.x = Math.max(8, Math.min(W - PADDLE_W - 8, paddle.x));
      }

      if (curStatus === 'playing') {
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;

        if (ball.x - ball.r <= 6) {
          ball.x = 6 + ball.r;
          ball.vx = Math.abs(ball.vx);
          foley.playMechanicalClick();
        } else if (ball.x + ball.r >= W - 6) {
          ball.x = W - 6 - ball.r;
          ball.vx = -Math.abs(ball.vx);
          foley.playMechanicalClick();
        }
        if (ball.y - ball.r <= 8) {
          ball.y = 8 + ball.r;
          ball.vy = Math.abs(ball.vy);
          foley.playMechanicalClick();
        }

        if (
          ball.vy > 0 &&
          ball.y + ball.r >= PADDLE_Y &&
          ball.y - ball.r <= PADDLE_Y + PADDLE_H &&
          ball.x >= paddle.x - 6 &&
          ball.x <= paddle.x + PADDLE_W + 6
        ) {
          const hitOffset = (ball.x - (paddle.x + PADDLE_W / 2)) / (PADDLE_W / 2);
          ball.vx = hitOffset * 360;
          ball.vy = -Math.min(440, Math.abs(ball.vy) * 1.015);
          ball.y = PADDLE_Y - ball.r;
          foley.playMechanicalClick();
        }

        let remaining = 0;
        for (const b of bricks) {
          if (!b.alive) continue;
          remaining++;
          if (
            ball.x + ball.r > b.x &&
            ball.x - ball.r < b.x + b.w &&
            ball.y + ball.r > b.y &&
            ball.y - ball.r < b.y + b.h
          ) {
            b.alive = false;
            remaining--;
            ball.vy = -ball.vy;
            curScore += 10;
            setScore(curScore);
            if (curScore > hiScoreRef.current) {
              hiScoreRef.current = curScore;
              setHiScore(curScore);
            }
            foley.playComicPop();
            break;
          }
        }

        if (remaining === 0) {
          saveHighScore(BREAKER_HI_KEY, Math.max(hiScoreRef.current, curScore));
          setStatus('won');
        }

        if (ball.y - ball.r > H) {
          curLives -= 1;
          setLives(curLives);
          foley.playPaperFlick();
          if (curLives <= 0) {
            saveHighScore(BREAKER_HI_KEY, Math.max(hiScoreRef.current, curScore));
            setStatus('over');
          } else {
            resetRound(false);
            setStatus('ready');
          }
        }
      } else if (curStatus === 'ready') {
        ball.x = paddle.x + PADDLE_W / 2;
        ball.y = PADDLE_Y - ball.r - 2;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 3);
        ctx.fill();
      }

      ctx.fillStyle = '#0078D4';
      ctx.beginPath();
      ctx.roundRect(paddle.x, PADDLE_Y, PADDLE_W, PADDLE_H, 5);
      ctx.fill();

      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();

      if (curStatus !== 'playing') {
        ctx.fillStyle = ink;
        ctx.font = '600 15px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          curStatus === 'won'
            ? `You cleared every block! Score: ${curScore}`
            : curStatus === 'over'
              ? `Game Over · Score: ${curScore} · Tap to play again`
              : 'Drag paddle or use Left/Right arrows · Tap to launch',
          W / 2,
          172
        );
        ctx.fillStyle = muted;
        ctx.font = '12px system-ui, -apple-system, sans-serif';
        ctx.fillText('Windows Mini-Arcade · 60fps Canvas', W / 2, 196);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const updatePointerX = (clientX: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0) return;
    inputRef.current.pointerX = ((clientX - rect.left) / rect.width) * 720;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif" }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '8px 12px',
          borderRadius: '6px',
          backgroundColor: isDaylight ? '#F1F5F9' : '#262930',
          fontSize: '0.82rem',
          color: isDaylight ? '#0F172A' : '#F8FAFC',
        }}
      >
        <span style={{ fontWeight: 600 }}>Block Breaker 2D · Lives: {lives}</span>
        <div style={{ display: 'flex', gap: '14px', fontFamily: 'monospace', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ opacity: 0.65 }}>HI {String(hiScore).padStart(4, '0')}</span>
          <span>{String(score).padStart(4, '0')}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          updatePointerX(e.clientX);
          handleLaunch();
        }}
        onPointerMove={(e) => {
          updatePointerX(e.clientX);
        }}
        aria-label="Block Breaker 2D Canvas Game"
        style={{
          width: '100%',
          aspectRatio: '720 / 290',
          borderRadius: '6px',
          border: `1px solid ${isDaylight ? '#CBD5E1' : '#334155'}`,
          cursor: 'ew-resize',
          touchAction: 'none',
          display: 'block',
        }}
      />

      <button
        type="button"
        onClick={handleLaunch}
        style={{
          minHeight: '42px',
          borderRadius: '6px',
          border: 'none',
          backgroundColor: '#0078D4',
          color: '#FFFFFF',
          fontWeight: 600,
          fontSize: '0.86rem',
          cursor: 'pointer',
        }}
      >
        {status === 'playing' ? 'Slide canvas or use Left / Right keys' : status === 'over' || status === 'won' ? 'Play Again' : 'Launch Ball'}
      </button>
    </div>
  );
}

/**
 * Authentic Windows 11 Desktop & Classic File Explorer PC Window.
 * Opened from the 3D Monitor on Home. Displays normal Windows yellow folders for 2 playable 2D games.
 */
export function MonitorTerminalModal({
  theme,
  onClose,
  onOpenArchive,
}: MonitorTerminalModalProps) {
  const [folderView, setFolderView] = useState<PcFolderView>('desktop');
  const [now, setNow] = useState(() => new Date());
  const isDaylight = theme === 'daylight';

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      if (folderView !== 'desktop') {
        foley.playPaperFlick();
        setFolderView('desktop');
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [folderView, onClose]);

  const dinoHi = readHighScore(DINO_HI_KEY);
  const breakerHi = readHighScore(BREAKER_HI_KEY);

  const wallpaperBg = isDaylight
    ? 'radial-gradient(circle at 62% 42%, rgba(96, 165, 250, 0.72) 0%, rgba(147, 197, 253, 0.42) 32%, rgba(219, 234, 254, 0.92) 72%, #BFDBFE 100%)'
    : 'radial-gradient(circle at 64% 40%, rgba(56, 189, 248, 0.34) 0%, rgba(37, 99, 235, 0.36) 28%, rgba(15, 23, 42, 0.92) 68%, #070E1F 100%)';

  const winSurface = isDaylight ? '#FFFFFF' : '#1F2024';
  const winChrome = isDaylight ? '#F3F4F6' : '#2B2D32';
  const winSidebar = isDaylight ? '#F8FAFC' : '#24262B';
  const winBorder = isDaylight ? '#E2E8F0' : '#3A3D45';
  const winInk = isDaylight ? '#111827' : '#F3F4F6';
  const winMuted = isDaylight ? '#6B7280' : '#9CA3AF';

  const pathLabel =
    folderView === 'desktop'
      ? 'This PC  >  Desktop  >  Games'
      : folderView === 'dino'
        ? 'This PC  >  Desktop  >  Games  >  Dino Runner (Offline)'
        : 'This PC  >  Desktop  >  Games  >  Block Breaker 2D';

  const windowTitle =
    folderView === 'desktop'
      ? 'Games — File Explorer'
      : folderView === 'dino'
        ? 'Dino Runner — Offline Browser'
        : 'Block Breaker 2D';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Windows Desktop File Explorer — Games"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 86,
        backgroundColor: 'rgba(6, 8, 12, 0.82)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding:
          'max(10px, env(safe-area-inset-top)) max(10px, env(safe-area-inset-right)) max(10px, env(safe-area-inset-bottom)) max(10px, env(safe-area-inset-left))',
        fontFamily: "'Segoe UI', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
      }}
    >
      {/* Realistic Monitor Bezel Housing Full Windows 11 Desktop Screen */}
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          position: 'relative',
          width: 'min(980px, 100%)',
          height: 'min(660px, 90dvh)',
          borderRadius: '10px',
          border: '6px solid #14161B',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          background: wallpaperBg,
          backgroundColor: isDaylight ? '#DBEAFE' : '#081022',
        }}
      >
        {/* Decorative Subtle Windows Bloom Ribbons on Wallpaper */}
        <svg
          aria-hidden="true"
          viewBox="0 0 980 620"
          preserveAspectRatio="xMidYMid slice"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', opacity: isDaylight ? 0.55 : 0.72 }}
        >
          <ellipse cx="620" cy="270" rx="260" ry="150" transform="rotate(-24 620 270)" fill={isDaylight ? '#3B82F6' : '#1D4ED8'} opacity="0.32" />
          <ellipse cx="520" cy="300" rx="230" ry="130" transform="rotate(26 520 300)" fill="#38BDF8" opacity="0.24" />
          <ellipse cx="690" cy="320" rx="190" ry="115" transform="rotate(52 690 320)" fill="#60A5FA" opacity="0.2" />
        </svg>

        {/* Desktop Area (Left Desktop Icons + Centered Windows File Explorer Window) */}
        <div
          style={{
            position: 'relative',
            zIndex: 1,
            flex: 1,
            minHeight: 0,
            padding: 'clamp(10px, 2vw, 22px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '16px',
          }}
        >
          {/* Left Desktop Shortcuts Strip (hidden on narrow mobile < 720px so Explorer fits cleanly) */}
          <div
            className="win-desktop-rail"
            style={{
              alignSelf: 'flex-start',
              display: 'flex',
              flexDirection: 'column',
              gap: '14px',
              width: '78px',
              flexShrink: 0,
            }}
          >
            <button
              type="button"
              onClick={() => {
                foley.playMechanicalClick();
                setFolderView('desktop');
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: isDaylight ? '#0F172A' : '#F8FAFC',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer',
                fontSize: '0.68rem',
                textShadow: isDaylight ? 'none' : '0 1px 3px rgba(0,0,0,0.8)',
              }}
            >
              <WindowsFolderIcon size={38} />
              <span>Games</span>
            </button>

            <button
              type="button"
              onClick={() => {
                foley.playPaperFlick();
                onClose();
                onOpenArchive('projects');
              }}
              style={{
                border: 'none',
                background: 'transparent',
                color: isDaylight ? '#0F172A' : '#F8FAFC',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '4px',
                cursor: 'pointer',
                fontSize: '0.68rem',
                textShadow: isDaylight ? 'none' : '0 1px 3px rgba(0,0,0,0.8)',
              }}
            >
              <WindowsFolderIcon size={38} />
              <span>Projects</span>
            </button>
          </div>

          {/* Authentic Windows 11 File Explorer Window */}
          <div
            style={{
              width: 'min(780px, 100%)',
              maxHeight: '100%',
              borderRadius: '8px',
              border: `1px solid ${winBorder}`,
              backgroundColor: winSurface,
              color: winInk,
              boxShadow: '0 18px 42px rgba(0, 0, 0, 0.42)',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
            }}
          >
            {/* Title Bar with Tab & Window Caption Controls */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: winChrome,
                borderBottom: `1px solid ${winBorder}`,
                paddingLeft: '10px',
                height: '38px',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
                <WindowsFolderIcon size={20} />
                <span
                  style={{
                    fontSize: '0.8rem',
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {windowTitle}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'stretch', height: '100%', flexShrink: 0 }}>
                {folderView !== 'desktop' && (
                  <button
                    type="button"
                    onClick={() => {
                      foley.playMechanicalClick();
                      setFolderView('desktop');
                    }}
                    style={{
                      border: 'none',
                      borderLeft: `1px solid ${winBorder}`,
                      background: 'transparent',
                      color: winInk,
                      padding: '0 12px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    &lt;- Folders
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Minimize monitor window"
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: winInk,
                    width: '40px',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  —
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close File Explorer window"
                  style={{
                    border: 'none',
                    background: '#C42B1C',
                    color: '#FFFFFF',
                    width: '44px',
                    fontSize: '0.9rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Explorer Toolbar & Breadcrumb Path Strip */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                backgroundColor: winSurface,
                borderBottom: `1px solid ${winBorder}`,
                flexShrink: 0,
              }}
            >
              <button
                type="button"
                disabled={folderView === 'desktop'}
                onClick={() => {
                  foley.playMechanicalClick();
                  setFolderView('desktop');
                }}
                aria-label="Back to Games folder"
                style={{
                  width: '28px',
                  height: '28px',
                  borderRadius: '4px',
                  border: `1px solid ${winBorder}`,
                  background: 'transparent',
                  color: folderView === 'desktop' ? winMuted : winInk,
                  cursor: folderView === 'desktop' ? 'default' : 'pointer',
                  flexShrink: 0,
                }}
              >
                ←
              </button>

              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  height: '28px',
                  padding: '0 10px',
                  borderRadius: '4px',
                  border: `1px solid ${winBorder}`,
                  backgroundColor: isDaylight ? '#F8FAFC' : '#141519',
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '0.76rem',
                  color: winInk,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {pathLabel}
              </div>
            </div>

            {/* Main Explorer Body */}
            <div
              style={{
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                overscrollBehavior: 'contain',
                display: 'flex',
              }}
            >
              {/* Left Navigation Pane (shown inside Desktop folder list on larger widths) */}
              {folderView === 'desktop' && (
                <aside
                  className="win-explorer-sidebar"
                  style={{
                    width: '172px',
                    flexShrink: 0,
                    backgroundColor: winSidebar,
                    borderRight: `1px solid ${winBorder}`,
                    padding: '10px 8px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '4px',
                    fontSize: '0.78rem',
                  }}
                >
                  {[
                    { label: 'Desktop', active: true, onClick: () => setFolderView('desktop') },
                    { label: 'Dino Runner', active: false, onClick: () => setFolderView('dino') },
                    { label: 'Block Breaker 2D', active: false, onClick: () => setFolderView('breaker') },
                    {
                      label: 'Projects Archive ->',
                      active: false,
                      onClick: () => {
                        onClose();
                        onOpenArchive('projects');
                      },
                    },
                  ].map((nav) => (
                    <button
                      key={nav.label}
                      type="button"
                      onClick={nav.onClick}
                      style={{
                        textAlign: 'left',
                        padding: '7px 10px',
                        borderRadius: '4px',
                        border: 'none',
                        backgroundColor: nav.active
                          ? isDaylight
                            ? '#E0F2FE'
                            : '#333741'
                          : 'transparent',
                        color: winInk,
                        fontWeight: nav.active ? 600 : 400,
                        cursor: 'pointer',
                      }}
                    >
                      {nav.label}
                    </button>
                  ))}
                </aside>
              )}

              {/* Content Pane */}
              <div style={{ flex: 1, padding: 'clamp(14px, 2vw, 20px)', minWidth: 0 }}>
                {folderView === 'desktop' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                        gap: '12px',
                      }}
                    >
                      {/* Folder 1: Windows Manila Folder -> Dino Runner */}
                      <button
                        type="button"
                        onClick={() => {
                          foley.playComicPop();
                          setFolderView('dino');
                        }}
                        className="win-folder-item"
                        style={{
                          padding: '14px',
                          borderRadius: '6px',
                          border: `1px solid ${winBorder}`,
                          backgroundColor: isDaylight ? '#F8FAFC' : '#26282E',
                          color: winInk,
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                        }}
                      >
                        <WindowsFolderIcon size={54} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>Dino Runner</div>
                          <div style={{ fontSize: '0.74rem', color: winMuted, marginTop: '2px' }}>
                            File folder · Chrome Offline Game
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#38BDF8', marginTop: '4px', fontWeight: 600 }}>
                            Best: {String(dinoHi).padStart(5, '0')}
                          </div>
                        </div>
                      </button>

                      {/* Folder 2: Windows Manila Folder -> Block Breaker 2D */}
                      <button
                        type="button"
                        onClick={() => {
                          foley.playComicPop();
                          setFolderView('breaker');
                        }}
                        className="win-folder-item"
                        style={{
                          padding: '14px',
                          borderRadius: '6px',
                          border: `1px solid ${winBorder}`,
                          backgroundColor: isDaylight ? '#F8FAFC' : '#26282E',
                          color: winInk,
                          textAlign: 'left',
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '14px',
                        }}
                      >
                        <WindowsFolderIcon size={54} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.94rem' }}>Block Breaker 2D</div>
                          <div style={{ fontSize: '0.74rem', color: winMuted, marginTop: '2px' }}>
                            File folder · Arcade Paddle Game
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#38BDF8', marginTop: '4px', fontWeight: 600 }}>
                            Best: {String(breakerHi).padStart(4, '0')}
                          </div>
                        </div>
                      </button>
                    </div>

                    <div
                      style={{
                        paddingTop: '10px',
                        borderTop: `1px solid ${winBorder}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '8px',
                        fontSize: '0.74rem',
                        color: winMuted,
                      }}
                    >
                      <span>2 items · Click or tap any folder to open</span>
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onOpenArchive('projects');
                        }}
                        style={{
                          border: 'none',
                          background: 'transparent',
                          color: '#38BDF8',
                          fontWeight: 600,
                          fontSize: '0.75rem',
                          cursor: 'pointer',
                          padding: 0,
                        }}
                      >
                        Open Portfolio Projects -&gt;
                      </button>
                    </div>
                  </div>
                ) : folderView === 'dino' ? (
                  <OfflineDinoCanvas isDaylight={isDaylight} />
                ) : (
                  <BlockBreakerCanvas isDaylight={isDaylight} />
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Authentic Bottom Windows 11 Taskbar */}
        <footer
          style={{
            position: 'relative',
            zIndex: 2,
            height: '44px',
            flexShrink: 0,
            backgroundColor: isDaylight ? 'rgba(241, 245, 249, 0.94)' : 'rgba(24, 27, 34, 0.94)',
            borderTop: `1px solid ${winBorder}`,
            padding: '0 12px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            color: winInk,
            fontSize: '0.72rem',
          }}
        >
          <button
            type="button"
            onClick={onClose}
            style={{
              border: `1px solid ${winBorder}`,
              borderRadius: '4px',
              background: 'transparent',
              color: winInk,
              padding: '4px 10px',
              fontSize: '0.72rem',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Back to Studio
          </button>

          {/* Centered Taskbar App Icons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* 4-pane Windows Start Button */}
            <button
              type="button"
              aria-label="Windows Start (Show Folders)"
              onClick={() => setFolderView('desktop')}
              style={{
                border: 'none',
                background: 'transparent',
                padding: '6px',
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

            <button
              type="button"
              aria-label="File Explorer"
              onClick={() => setFolderView('desktop')}
              style={{
                border: 'none',
                borderBottom: folderView === 'desktop' ? '2px solid #38BDF8' : '2px solid transparent',
                background: 'transparent',
                padding: '4px 6px',
                cursor: 'pointer',
              }}
            >
              <WindowsFolderIcon size={22} />
            </button>
          </div>

          {/* Right System Tray Date & Clock */}
          <div style={{ textAlign: 'right', lineHeight: 1.15, fontVariantNumeric: 'tabular-nums' }}>
            <div style={{ fontWeight: 600 }}>{istClockFmt.format(now)}</div>
            <div style={{ fontSize: '0.64rem', color: winMuted }}>{istDateFmt.format(now)}</div>
          </div>
        </footer>
      </div>
    </div>
  );
}
