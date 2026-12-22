import { useCallback, useEffect, useRef, useState } from 'react';
import type { HubId, ThemeMode } from '../types/portfolio';
import { foley } from '../audio/foley';
import { IconArrowLeft, IconClose } from './Icons';

interface MonitorTerminalModalProps {
  theme: ThemeMode;
  onClose: () => void;
  onOpenArchive: (hub: HubId) => void;
}

type PcFolderView = 'desktop' | 'dino' | 'breaker';

const DINO_HI_KEY = 'ns_pc_dino_hi_v1';
const BREAKER_HI_KEY = 'ns_pc_breaker_hi_v1';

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
    // ignore quota/private mode errors
  }
}

/**
 * Folder 01: Offline Browser Dino Runner (60/120fps delta-time HTML5 2D Canvas).
 * Supports Space / Up / Tap to jump and ArrowDown / S / Hold-button to duck.
 */
function OfflineDinoCanvas({ isDaylight }: { isDaylight: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [hiScore, setHiScore] = useState(() => readHighScore(DINO_HI_KEY));
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');

  const controlsRef = useRef({
    ducking: false,
    jumpQueued: false,
  });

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
    const H = 260;
    const GROUND_Y = 216;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    interface Obstacle {
      x: number;
      w: number;
      h: number;
      y: number;
      kind: 'cactus' | 'drone';
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let runDistance = 0;
    let lastUiScore = -1;
    let speed = 340;
    let spawnTimer = 0.7;

    const dino = {
      x: 68,
      y: GROUND_Y - 44,
      vy: 0,
      w: 32,
      h: 44,
      grounded: true,
    };

    let obstacles: Obstacle[] = [];
    const clouds: Array<{ x: number; y: number; w: number }> = [
      { x: 180, y: 54, w: 48 },
      { x: 430, y: 38, w: 60 },
      { x: 640, y: 66, w: 42 },
    ];
    let particles: Array<{ x: number; y: number; vx: number; vy: number; life: number }> = [];

    const resetWorld = () => {
      runDistance = 0;
      speed = 340;
      spawnTimer = 0.75;
      obstacles = [];
      particles = [];
      dino.y = GROUND_Y - 44;
      dino.vy = 0;
      dino.grounded = true;
      lastUiScore = 0;
      setScore(0);
    };

    const drawDino = (ink: string, accent: string, cyan: string, isDucking: boolean, dead: boolean) => {
      ctx.save();
      const bodyH = isDucking && dino.grounded ? 26 : 44;
      const bodyW = isDucking && dino.grounded ? 44 : 32;
      const drawY = isDucking && dino.grounded ? GROUND_Y - bodyH : dino.y;

      // Tail + body silhouette
      ctx.fillStyle = ink;
      ctx.fillRect(dino.x, drawY + 6, bodyW - 6, bodyH - 12);
      // Head / snout block
      ctx.fillRect(dino.x + bodyW - 18, drawY, 20, 18);
      // Dorsal crest accent
      ctx.fillStyle = dead ? accent : cyan;
      ctx.fillRect(dino.x + 2, drawY + 2, 5, 10);
      // Eye
      ctx.fillStyle = isDayRef.current ? '#F3F0E8' : '#07080B';
      ctx.fillRect(dino.x + bodyW - 9, drawY + 5, 4, 4);

      // Stepping legs
      ctx.fillStyle = ink;
      const stride = !dino.grounded ? 0 : Math.floor(elapsed * 14) % 2;
      ctx.fillRect(dino.x + 6, drawY + bodyH - 10, 6, stride === 0 ? 10 : 5);
      ctx.fillRect(dino.x + bodyW - 14, drawY + bodyH - 10, 6, stride === 1 ? 10 : 5);
      ctx.restore();
    };

    let prevStatus: 'ready' | 'playing' | 'over' = statusRef.current;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const curStatus = statusRef.current;
      if (curStatus === 'playing' && prevStatus !== 'playing') {
        resetWorld();
      }
      prevStatus = curStatus;

      const day = isDayRef.current;
      const bg = day ? '#EDE8DC' : '#090B10';
      const ink = day ? '#111318' : '#F2EFE9';
      const muted = day ? '#5C6170' : '#7E869A';
      const vermilion = '#FF3B1D';
      const cyan = day ? '#1B5CFF' : '#38F2FF';

      if (curStatus === 'playing') {
        elapsed += dt;
        speed = Math.min(720, speed + dt * 11);
        runDistance += speed * dt * 0.035;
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

        // Jump input
        if (controlsRef.current.jumpQueued) {
          controlsRef.current.jumpQueued = false;
          if (dino.grounded) {
            dino.vy = -575;
            dino.grounded = false;
            foley.playMechanicalClick();
            for (let p = 0; p < 5; p++) {
              particles.push({
                x: dino.x + 12,
                y: GROUND_Y - 2,
                vx: -40 - Math.random() * 80,
                vy: -20 - Math.random() * 65,
                life: 0.35,
              });
            }
          }
        }

        // Gravity & fast-fall ducking
        const gravity = controlsRef.current.ducking && !dino.grounded ? 2900 : 1720;
        dino.vy += gravity * dt;
        dino.y += dino.vy * dt;
        if (dino.y >= GROUND_Y - 44) {
          dino.y = GROUND_Y - 44;
          dino.vy = 0;
          dino.grounded = true;
        }

        // Cloud parallax
        for (const c of clouds) {
          c.x -= speed * 0.14 * dt;
          if (c.x + c.w < 0) {
            c.x = W + 20 + Math.random() * 80;
            c.y = 32 + Math.random() * 58;
          }
        }

        // Spawn cacti / data drones
        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const spawnDrone = intScore > 160 && Math.random() < 0.32;
          if (spawnDrone) {
            const highAltitude = Math.random() < 0.6;
            obstacles.push({
              x: W + 20,
              w: 34,
              h: 20,
              y: highAltitude ? GROUND_Y - 56 : GROUND_Y - 30,
              kind: 'drone',
            });
          } else {
            const cluster = Math.random() < 0.42;
            const oh = cluster ? 38 : 30 + Math.floor(Math.random() * 14);
            const ow = cluster ? 34 : 20;
            obstacles.push({
              x: W + 20,
              w: ow,
              h: oh,
              y: GROUND_Y - oh,
              kind: 'cactus',
            });
          }
          const minGap = Math.max(0.58, 1.35 - (speed - 340) / 760);
          spawnTimer = minGap + Math.random() * 0.65;
        }

        // Obstacle movement & forgiving hitbox check
        const isDuck = controlsRef.current.ducking && dino.grounded;
        const dinoBox = {
          x: dino.x + 6,
          y: (isDuck ? GROUND_Y - 26 : dino.y) + 5,
          w: (isDuck ? 44 : 32) - 12,
          h: (isDuck ? 26 : 44) - 10,
        };

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const ob = obstacles[i];
          ob.x -= speed * dt;
          if (ob.x + ob.w < -20) {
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

        // Particles update
        for (let i = particles.length - 1; i >= 0; i--) {
          const pt = particles[i];
          pt.x += pt.vx * dt;
          pt.y += pt.vy * dt;
          pt.life -= dt;
          if (pt.life <= 0) particles.splice(i, 1);
        }
      }

      // Draw frame
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle architectural blueprint horizon grid lines
      ctx.strokeStyle = day ? 'rgba(17,19,24,0.08)' : 'rgba(242,239,233,0.06)';
      ctx.lineWidth = 1;
      for (const c of clouds) {
        ctx.strokeRect(c.x, c.y, c.w, 12);
      }

      // Horizon track + scrolling dashes
      ctx.strokeStyle = ink;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = muted;
      const dashOffset = Math.floor((runDistance * 22) % 44);
      for (let x = -dashOffset; x < W; x += 44) {
        ctx.fillRect(x, GROUND_Y + 8, 16, 2);
      }

      // Draw obstacles
      for (const ob of obstacles) {
        if (ob.kind === 'cactus') {
          ctx.fillStyle = vermilion;
          ctx.fillRect(ob.x + Math.floor(ob.w * 0.34), ob.y, Math.floor(ob.w * 0.32), ob.h);
          ctx.fillRect(ob.x, ob.y + 8, ob.w, 6);
          ctx.fillRect(ob.x, ob.y + 2, 5, 10);
          ctx.fillRect(ob.x + ob.w - 5, ob.y + 4, 5, 10);
        } else {
          // Winged drone
          const flap = Math.floor(now / 120) % 2 === 0;
          ctx.fillStyle = cyan;
          ctx.fillRect(ob.x + 6, ob.y + 6, 22, 10);
          ctx.fillRect(ob.x + 12, flap ? ob.y : ob.y + 12, 10, 6);
          ctx.fillStyle = ink;
          ctx.fillRect(ob.x, ob.y + 8, 6, 6);
        }
      }

      // Dust particles
      ctx.fillStyle = muted;
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life * 2.5);
        ctx.fillRect(pt.x, pt.y, 4, 4);
      }
      ctx.globalAlpha = 1;

      drawDino(ink, vermilion, cyan, controlsRef.current.ducking, curStatus === 'over');

      // Ready / Game Over crisp Canvas overlay
      if (curStatus !== 'playing') {
        ctx.fillStyle = day ? 'rgba(237,232,220,0.72)' : 'rgba(9,11,16,0.72)';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = ink;
        ctx.font = 'bold 18px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          curStatus === 'ready'
            ? 'ERR_INTERNET_DISCONNECTED // PRESS SPACE OR TAP TO JUMP'
            : `SYSTEM CRASHED AT ${String(Math.floor(runDistance)).padStart(5, '0')} // TAP TO RETRY`,
          W / 2,
          H / 2 - 4
        );
        ctx.fillStyle = muted;
        ctx.font = '12px monospace';
        ctx.fillText('JUMP: SPACE / UP / TAP   ·   DUCK: DOWN / HOLD BUTTON', W / 2, H / 2 + 22);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.78rem',
        }}
      >
        <span style={{ color: 'var(--accent-vermilion)', fontWeight: 700 }}>
          01_OFFLINE_DINO.EXE · {status === 'playing' ? 'RUNNING 60FPS' : status === 'over' ? 'GAME OVER' : 'STANDBY'}
        </span>
        <div style={{ display: 'flex', gap: '14px', fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ color: 'var(--ink-muted)' }}>HI {String(hiScore).padStart(5, '0')}</span>
          <span style={{ color: 'var(--ink)', fontWeight: 700 }}>{String(score).padStart(5, '0')}</span>
        </div>
      </div>

      <canvas
        ref={canvasRef}
        onPointerDown={(e) => {
          e.preventDefault();
          triggerJump();
        }}
        aria-label="Offline Dino Runner Canvas Game — Tap or press Space to jump"
        style={{
          width: '100%',
          aspectRatio: '720 / 260',
          borderRadius: '6px',
          border: '1px solid var(--panel-stroke)',
          cursor: 'pointer',
          touchAction: 'manipulation',
          display: 'block',
        }}
      />

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '8px', flex: '1 1 auto' }}>
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              triggerJump();
            }}
            className="comic-btn comic-btn-accent"
            style={{ minHeight: '44px', flex: 1 }}
          >
            {status === 'playing' ? 'JUMP [SPACE / TAP]' : status === 'over' ? 'RETRY RUN' : 'START DINO RUN'}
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
            className="hud-pill"
            style={{ minHeight: '44px', padding: '0 16px' }}
          >
            DUCK [DOWN]
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Folder 02: Atelier Block Breaker 2D (60/120fps delta-time HTML5 2D Canvas).
 * Supports touch/mouse pointer X drag, Left/Right arrows, and Space launch.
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
    launchQueued: false,
  });

  const handleLaunch = useCallback(() => {
    if (statusRef.current !== 'playing') {
      foley.playComicPop();
      setStatus('playing');
      inputRef.current.launchQueued = true;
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
    const H = 310;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    interface Brick {
      x: number;
      y: number;
      w: number;
      h: number;
      alive: boolean;
      accent: 'vermilion' | 'cyan';
    }

    const PADDLE_W = 104;
    const PADDLE_H = 12;
    const PADDLE_Y = H - 24;

    const paddle = { x: W / 2 - PADDLE_W / 2 };
    const ball = { x: W / 2, y: PADDLE_Y - 10, vx: 245, vy: -290, r: 7 };
    let curScore = 0;
    let curLives = 3;
    let bricks: Brick[] = [];
    let sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; color: string }> = [];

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
            y: 34 + r * (brickH + 8),
            w: brickW,
            h: brickH,
            alive: true,
            accent: (r + c) % 2 === 0 ? 'vermilion' : 'cyan',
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
      sparks = [];
    };

    buildBricks();

    let rafId = 0;
    let lastTime = performance.now();
    let prevStatus: 'ready' | 'playing' | 'won' | 'over' = statusRef.current;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const curStatus = statusRef.current;
      if (curStatus === 'playing' && (prevStatus === 'over' || prevStatus === 'won')) {
        resetRound(true);
      }
      prevStatus = curStatus;

      const day = isDayRef.current;
      const bg = day ? '#EDE8DC' : '#090B10';
      const ink = day ? '#111318' : '#F2EFE9';
      const muted = day ? '#5C6170' : '#7E869A';
      const vermilion = '#FF3B1D';
      const cyan = day ? '#1B5CFF' : '#38F2FF';

      // Paddle always tracks input cleanly even before launch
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

        // Walls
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

        // Paddle bounce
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

        // Brick collisions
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
            for (let s = 0; s < 5; s++) {
              sparks.push({
                x: b.x + b.w / 2,
                y: b.y + b.h / 2,
                vx: (Math.random() - 0.5) * 180,
                vy: (Math.random() - 0.5) * 180,
                life: 0.35,
                color: b.accent === 'cyan' ? cyan : vermilion,
              });
            }
            break;
          }
        }

        if (remaining === 0) {
          saveHighScore(BREAKER_HI_KEY, Math.max(hiScoreRef.current, curScore));
          setStatus('won');
        }

        // Bottom drain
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

      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i];
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life -= dt;
        if (sp.life <= 0) sparks.splice(i, 1);
      }

      // Draw frame
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Bricks
      for (const b of bricks) {
        if (!b.alive) continue;
        ctx.fillStyle = b.accent === 'cyan' ? cyan : vermilion;
        ctx.fillRect(b.x, b.y, b.w, b.h);
        ctx.strokeStyle = bg;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x, b.y, b.w, b.h);
      }

      // Sparks
      for (const sp of sparks) {
        ctx.fillStyle = sp.color;
        ctx.globalAlpha = Math.max(0, sp.life * 2.4);
        ctx.fillRect(sp.x, sp.y, 4, 4);
      }
      ctx.globalAlpha = 1;

      // Paddle & Ball
      ctx.fillStyle = ink;
      ctx.fillRect(paddle.x, PADDLE_Y, PADDLE_W, PADDLE_H);
      ctx.fillStyle = cyan;
      ctx.fillRect(paddle.x + PADDLE_W * 0.35, PADDLE_Y, PADDLE_W * 0.3, 3);

      ctx.fillStyle = vermilion;
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
      ctx.fill();

      if (curStatus !== 'playing') {
        ctx.fillStyle = day ? 'rgba(237,232,220,0.68)' : 'rgba(9,11,16,0.68)';
        ctx.fillRect(0, 142, W, 86);
        ctx.fillStyle = ink;
        ctx.font = 'bold 17px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          curStatus === 'won'
            ? `SECTOR CLEARED · SCORE ${curScore} // TAP TO PLAY AGAIN`
            : curStatus === 'over'
              ? `SIGNAL LOST · SCORE ${curScore} // TAP TO RESTART`
              : 'ATELIER BREAKER // DRAG PADDLE OR TAP CANVAS TO LAUNCH',
          W / 2,
          178
        );
        ctx.fillStyle = muted;
        ctx.font = '12px monospace';
        ctx.fillText('DESKTOP: MOUSE / ARROWS + SPACE   ·   MOBILE: SLIDE FINGER', W / 2, 204);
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
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '8px',
          fontFamily: 'var(--font-mono)',
          fontSize: '0.78rem',
        }}
      >
        <span style={{ color: 'var(--accent-cyan)', fontWeight: 700 }}>
          02_ATELIER_BREAKER.EXE · LIVES {lives}
        </span>
        <div style={{ display: 'flex', gap: '14px', fontVariantNumeric: 'tabular-nums' }}>
          <span style={{ color: 'var(--ink-muted)' }}>HI {String(hiScore).padStart(4, '0')}</span>
          <span style={{ color: 'var(--ink)', fontWeight: 700 }}>{String(score).padStart(4, '0')}</span>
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
        aria-label="Atelier Block Breaker 2D Canvas Game — Drag finger or move mouse to steer paddle"
        style={{
          width: '100%',
          aspectRatio: '720 / 310',
          borderRadius: '6px',
          border: '1px solid var(--panel-stroke)',
          cursor: 'ew-resize',
          touchAction: 'none',
          display: 'block',
        }}
      />

      <button
        type="button"
        onClick={handleLaunch}
        className="comic-btn comic-btn-cyan"
        style={{ minHeight: '44px' }}
      >
        {status === 'playing' ? 'SLIDE CANVAS OR USE ARROW KEYS' : status === 'over' || status === 'won' ? 'PLAY AGAIN' : 'LAUNCH BALL'}
      </button>
    </div>
  );
}

/**
 * Diegetic Workstation Monitor OS Modal ("PC mode") opened when clicking/tapping
 * the 3D Ultrawide Workstation Monitor in the room.
 * Hosts two interactive folders containing two playable 60fps 2D Canvas mini-games.
 */
export function MonitorTerminalModal({
  theme,
  onClose,
  onOpenArchive,
}: MonitorTerminalModalProps) {
  const [folderView, setFolderView] = useState<PcFolderView>('desktop');
  const isDaylight = theme === 'daylight';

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Atelier Workstation PC Monitor Desktop"
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 86,
        backgroundColor: 'rgba(7, 8, 11, 0.84)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding:
          'max(14px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) max(14px, env(safe-area-inset-bottom)) max(14px, env(safe-area-inset-left))',
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="comic-panel"
        style={{
          width: 'min(820px, 100%)',
          maxHeight: '92dvh',
          overflowY: 'auto',
          overscrollBehavior: 'contain',
          backgroundColor: 'var(--bg-void)',
          borderColor: 'var(--accent-cyan)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        {/* Monitor OS Window Chrome Header */}
        <header
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px',
            padding: '12px 16px',
            backgroundColor: 'var(--bg-paper)',
            borderBottom: '1px solid var(--panel-stroke)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <span
              style={{
                width: '8px',
                height: '8px',
                borderRadius: '9999px',
                backgroundColor: 'var(--accent-vermilion)',
                display: 'inline-block',
              }}
            />
            <span
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.76rem',
                fontWeight: 700,
                color: 'var(--ink)',
              }}
            >
              ATELIER_OS // ~/Desktop/{folderView === 'desktop' ? 'arcade' : folderView === 'dino' ? '01_offline_dino' : '02_atelier_breaker'}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {folderView !== 'desktop' && (
              <button
                type="button"
                onClick={() => {
                  foley.playPaperFlick();
                  setFolderView('desktop');
                }}
                className="hud-pill"
                style={{ minHeight: '36px', padding: '0 12px' }}
              >
                <IconArrowLeft width={13} height={13} />
                <span>Folders</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                foley.playMechanicalClick();
                onClose();
              }}
              className="hud-pill"
              aria-label="Power off workstation monitor"
              style={{ minHeight: '36px', padding: '0 12px' }}
            >
              <IconClose width={13} height={13} />
              <span>Close PC</span>
            </button>
          </div>
        </header>

        {/* Monitor Screen Body */}
        <div style={{ padding: 'clamp(16px, 2.5vw, 24px)', display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {folderView === 'desktop' ? (
            <>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-vermilion)' }}>
                  LOCAL ARCADE DIRECTORY · NO_SIGNAL PLAYGROUND
                </span>
                <h2 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: 'clamp(1.45rem, 3vw, 1.95rem)', lineHeight: 1.06 }}>
                  Workstation Folders
                </h2>
                <p style={{ fontSize: '0.9rem', color: 'var(--ink-body)', lineHeight: 1.5 }}>
                  Open a folder below to launch an offline-style 2D canvas mini-game on keyboard or touch screen.
                </p>
              </div>

              {/* Two Interactive PC Desktop Game Folders */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '14px',
                }}
              >
                {/* Folder 01: Offline Dino */}
                <button
                  type="button"
                  onClick={() => {
                    foley.playComicPop();
                    setFolderView('dino');
                  }}
                  className="comic-panel"
                  style={{
                    padding: '18px',
                    textAlign: 'left',
                    backgroundColor: 'var(--bg-paper)',
                    borderColor: 'var(--panel-stroke)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    {/* Vector Graphic-Novel Folder Icon */}
                    <svg width="46" height="38" viewBox="0 0 46 38" aria-hidden="true">
                      <path d="M2 6 L16 6 L20 11 L44 11 L44 35 L2 35 Z" fill="var(--bg-void)" stroke="var(--accent-vermilion)" strokeWidth="1.8" />
                      <rect x="20" y="18" width="12" height="10" fill="var(--accent-cyan)" opacity="0.85" />
                      <rect x="26" y="15" width="8" height="6" fill="var(--accent-vermilion)" />
                    </svg>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-vermilion)', fontWeight: 700 }}>
                      HI {String(dinoHi).padStart(5, '0')}
                    </span>
                  </div>

                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                      FOLDER 01 · DINO.EXE
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.22rem', marginTop: '3px', color: 'var(--ink)' }}>
                      01_offline_dino/
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--ink-body)', marginTop: '6px', lineHeight: 1.45 }}>
                      Offline browser runner — leap over glitch cacti &amp; duck incoming data drones.
                    </p>
                  </div>

                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                    Open Folder -&gt;
                  </span>
                </button>

                {/* Folder 02: Atelier Block Breaker */}
                <button
                  type="button"
                  onClick={() => {
                    foley.playComicPop();
                    setFolderView('breaker');
                  }}
                  className="comic-panel"
                  style={{
                    padding: '18px',
                    textAlign: 'left',
                    backgroundColor: 'var(--bg-paper)',
                    borderColor: 'var(--panel-stroke)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <svg width="46" height="38" viewBox="0 0 46 38" aria-hidden="true">
                      <path d="M2 6 L16 6 L20 11 L44 11 L44 35 L2 35 Z" fill="var(--bg-void)" stroke="var(--accent-cyan)" strokeWidth="1.8" />
                      <rect x="11" y="16" width="10" height="4" fill="var(--accent-vermilion)" />
                      <rect x="24" y="16" width="10" height="4" fill="var(--accent-cyan)" />
                      <rect x="17" y="29" width="12" height="3" fill="var(--ink)" />
                    </svg>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.68rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                      HI {String(breakerHi).padStart(4, '0')}
                    </span>
                  </div>

                  <div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                      FOLDER 02 · BREAKER.EXE
                    </div>
                    <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.22rem', marginTop: '3px', color: 'var(--ink)' }}>
                      02_atelier_breaker/
                    </h3>
                    <p style={{ fontSize: '0.84rem', color: 'var(--ink-body)', marginTop: '6px', lineHeight: 1.45 }}>
                      2D brick breaker — drag paddle by touch or mouse &amp; clear every block sector.
                    </p>
                  </div>

                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', color: 'var(--accent-cyan)', fontWeight: 700 }}>
                    Open Folder -&gt;
                  </span>
                </button>
              </div>

              {/* Workstation Taskbar Shortcuts */}
              <div
                style={{
                  paddingTop: '12px',
                  borderTop: '1px solid var(--panel-stroke)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '10px',
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem', color: 'var(--ink-muted)' }}>
                  ESC returns to desktop folders · Works with keyboard &amp; touch
                </span>
                <button
                  type="button"
                  onClick={() => {
                    foley.playPaperFlick();
                    onClose();
                    onOpenArchive('projects');
                  }}
                  className="hud-pill"
                  style={{ minHeight: '34px', padding: '0 12px' }}
                >
                  Open Flagship Archive -&gt;
                </button>
              </div>
            </>
          ) : folderView === 'dino' ? (
            <OfflineDinoCanvas isDaylight={isDaylight} />
          ) : (
            <BlockBreakerCanvas isDaylight={isDaylight} />
          )}
        </div>
      </div>
    </div>
  );
}
