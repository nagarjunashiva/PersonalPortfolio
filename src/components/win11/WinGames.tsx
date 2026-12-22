import { useCallback, useEffect, useRef, useState } from 'react';
import { foley } from '../../audio/foley';

export const DINO_HI_KEY = 'ns_pc_dino_hi_v1';
export const BREAKER_HI_KEY = 'ns_pc_breaker_hi_v1';

export function readHighScore(key: string): number {
  try {
    const raw = localStorage.getItem(key);
    const n = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 0;
  } catch {
    return 0;
  }
}

export function saveHighScore(key: string, val: number): void {
  try {
    localStorage.setItem(key, String(Math.floor(val)));
  } catch {
    // ignore storage errors
  }
}

/**
 * Chrome / Edge Offline Browser Dino Runner (60/120fps delta-time HTML5 2D Canvas).
 */
export function OfflineDinoCanvas({
  isDaylight,
  wifiOnline,
  onToggleWifi,
}: {
  isDaylight: boolean;
  wifiOnline: boolean;
  onToggleWifi: () => void;
}) {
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
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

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
    const H = 240;
    const GROUND_Y = 200;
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
      { x: 160, y: 44, w: 46 },
      { x: 420, y: 30, w: 58 },
      { x: 640, y: 56, w: 40 },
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
      ctx.fillRect(dino.x, y + 8, w - 6, h - 14);
      ctx.fillRect(dino.x - 6, y + 12, 8, 12);
      ctx.fillRect(dino.x + w - 18, y, 20, 18);
      ctx.fillRect(dino.x + w - 8, y + 20, 8, 4);
      ctx.fillStyle = eyeColor;
      ctx.fillRect(dino.x + w - 11, y + 4, 4, 4);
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
            c.y = 26 + Math.random() * 52;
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

      ctx.fillStyle = day ? '#E5E7EB' : '#35373C';
      for (const c of clouds) {
        ctx.fillRect(c.x, c.y, c.w, 10);
        ctx.fillRect(c.x + 10, c.y - 6, c.w * 0.55, 8);
      }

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
            ? 'No internet — Press Space or tap canvas to play Chrome Dino'
            : `Game Over  ·  Score ${String(Math.floor(runDistance)).padStart(5, '0')}  ·  Tap to retry`,
          W / 2,
          92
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif" }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '7px 12px',
          borderRadius: '6px',
          backgroundColor: isDaylight ? '#F1F3F4' : '#292A2D',
          fontSize: '0.78rem',
          color: surfaceText,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <span style={{ fontWeight: 600 }}>chrome://dino</span>
          <span style={{ fontSize: '0.72rem', color: wifiOnline ? '#38BDF8' : '#F87171', fontWeight: 600 }}>
            {wifiOnline ? '· Online Arcade Launch' : '· ERR_INTERNET_DISCONNECTED'}
          </span>
          {!wifiOnline && (
            <button
              type="button"
              onClick={onToggleWifi}
              style={{
                border: '1px solid #38BDF8',
                background: 'transparent',
                color: '#38BDF8',
                borderRadius: '4px',
                padding: '2px 8px',
                fontSize: '0.7rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Reconnect Wi-Fi
            </button>
          )}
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
          aspectRatio: '720 / 240',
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
 * Block Breaker 2D Windows App Game (60/120fps delta-time HTML5 2D Canvas).
 */
export function BlockBreakerCanvas({ isDaylight }: { isDaylight: boolean }) {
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
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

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
    const H = 275;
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
      const brickH = 17;
      const next: Brick[] = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          next.push({
            x: offsetX + c * (brickW + pad),
            y: 26 + r * (brickH + 8),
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
            ? `Sector Cleared! Score: ${curScore}`
            : curStatus === 'over'
              ? `Game Over · Score: ${curScore} · Tap to retry`
              : 'Drag paddle or use Left/Right arrows · Tap to launch',
          W / 2,
          162
        );
        ctx.fillStyle = muted;
        ctx.font = '12px system-ui, -apple-system, sans-serif';
        ctx.fillText('Windows Mini-Arcade · 60fps Canvas', W / 2, 186);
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', fontFamily: "'Segoe UI', system-ui, -apple-system, sans-serif" }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          padding: '7px 12px',
          borderRadius: '6px',
          backgroundColor: isDaylight ? '#F1F5F9' : '#262930',
          fontSize: '0.8rem',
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
          aspectRatio: '720 / 275',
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
