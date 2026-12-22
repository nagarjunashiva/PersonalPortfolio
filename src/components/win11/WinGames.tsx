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
 * Chrome / Edge Offline Browser Dino Runner Pro (60/120fps delta-time HTML5 2D Canvas).
 * Features pixel T-Rex sprite, fast-fall shock puffs, multi-altitude Pterodactyls,
 * parallax mountain ridges, Chrome day/night inversion every 450 pts, and milestone chime popups.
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
  const [speedMult, setSpeedMult] = useState('1.0x');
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
    const GROUND_Y = 202;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    interface Obstacle {
      x: number;
      w: number;
      h: number;
      y: number;
      kind: 'cactus-sm' | 'cactus-tall' | 'cactus-cluster' | 'ptero';
      flapOffset: number;
    }

    interface DustPuff {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      size: number;
    }

    interface FloatingBanner {
      text: string;
      x: number;
      y: number;
      life: number;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let runDistance = 0;
    let lastUiScore = -1;
    let lastSpeedBucket = '';
    let speed = 355;
    let spawnTimer = 0.65;
    let ridgeOffset = 0;
    let stepParticleTimer = 0;

    const dino = { x: 66, y: GROUND_Y - 46, vy: 0, grounded: true, fastFalling: false };
    let obstacles: Obstacle[] = [];
    let dust: DustPuff[] = [];
    let banners: FloatingBanner[] = [];

    const clouds = [
      { x: 150, y: 42, w: 50 },
      { x: 410, y: 28, w: 62 },
      { x: 635, y: 54, w: 42 },
    ];
    const stars = Array.from({ length: 18 }, (_, i) => ({
      x: (i * 97) % W,
      y: 18 + ((i * 53) % 110),
      size: (i % 3) + 1,
    }));

    const spawnDust = (x: number, y: number, count: number, spread = 80) => {
      for (let i = 0; i < count; i++) {
        dust.push({
          x: x + (Math.random() - 0.5) * 14,
          y: y - Math.random() * 4,
          vx: -60 - Math.random() * spread,
          vy: -18 - Math.random() * 45,
          life: 0.32 + Math.random() * 0.2,
          maxLife: 0.52,
          size: 2 + Math.random() * 2.5,
        });
      }
    };

    const resetWorld = () => {
      runDistance = 0;
      speed = 355;
      spawnTimer = 0.65;
      ridgeOffset = 0;
      obstacles = [];
      dust = [];
      banners = [];
      dino.y = GROUND_Y - 46;
      dino.vy = 0;
      dino.grounded = true;
      dino.fastFalling = false;
      lastUiScore = 0;
      setScore(0);
      setSpeedMult('1.0x');
    };

    const drawPixelRex = (ink: string, bg: string, duck: boolean, crashed: boolean) => {
      const x = Math.round(dino.x);
      if (duck && dino.grounded) {
        const y = GROUND_Y - 26;
        ctx.fillStyle = ink;
        // Streamlined ducking torso + head
        ctx.fillRect(x, y + 6, 30, 14);
        ctx.fillRect(x - 10, y + 8, 10, 8);
        ctx.fillRect(x + 28, y + 2, 22, 16);
        ctx.fillRect(x + 34, y + 18, 14, 3);
        ctx.fillStyle = bg;
        ctx.fillRect(x + 36, y + 5, 4, 4);
        ctx.fillStyle = ink;
        const step = Math.floor(elapsed * 16) % 2;
        ctx.fillRect(x + 8, y + 20, 5, step === 0 ? 6 : 3);
        ctx.fillRect(x + 20, y + 20, 5, step === 1 ? 6 : 3);
        // Wind streak dash lines
        ctx.globalAlpha = 0.45;
        ctx.fillRect(x - 24, y + 9, 10, 2);
        ctx.fillRect(x - 18, y + 15, 8, 2);
        ctx.globalAlpha = 1;
        return;
      }

      const y = Math.round(dino.y);
      ctx.fillStyle = ink;
      // Head & Snout
      ctx.fillRect(x + 14, y, 22, 15);
      ctx.fillRect(x + 22, y + 15, 11, 4);
      // Neck & Back Torso
      ctx.fillRect(x + 10, y + 13, 14, 10);
      ctx.fillRect(x + 4, y + 17, 18, 16);
      // Tail
      ctx.fillRect(x - 4, y + 21, 8, 10);
      ctx.fillRect(x - 9, y + 17, 6, 8);
      // Tiny T-Rex Arm
      ctx.fillRect(x + 22, y + 22, 6, 3);
      ctx.fillRect(x + 26, y + 22, 3, 5);
      // Expressive Eye
      ctx.fillStyle = bg;
      if (crashed) {
        ctx.fillRect(x + 20, y + 3, 6, 6);
        ctx.fillStyle = '#EF4444';
        ctx.fillRect(x + 22, y + 5, 2, 2);
      } else {
        ctx.fillRect(x + 21, y + 4, 4, 4);
      }
      // Galloping Legs
      ctx.fillStyle = ink;
      const step = !dino.grounded ? 0 : Math.floor(elapsed * 16) % 2;
      ctx.fillRect(x + 7, y + 33, 5, step === 0 ? 13 : 8);
      ctx.fillRect(x + 7, y + (step === 0 ? 43 : 39), 8, 3);
      ctx.fillRect(x + 15, y + 33, 5, step === 1 ? 13 : 8);
      ctx.fillRect(x + 15, y + (step === 1 ? 43 : 39), 8, 3);
    };

    const drawCactus = (ob: Obstacle, ink: string) => {
      if (ob.kind === 'cactus-cluster') {
        const subW = Math.floor((ob.w - 6) / 2);
        for (let k = 0; k < 2; k++) {
          const cx = ob.x + k * (subW + 6);
          const ch = k === 0 ? ob.h : Math.floor(ob.h * 0.82);
          const cy = GROUND_Y - ch;
          ctx.fillStyle = ink;
          ctx.fillRect(cx + Math.floor(subW * 0.3), cy, Math.max(6, Math.floor(subW * 0.38)), ch);
          ctx.fillRect(cx, cy + 8, subW, 5);
          ctx.fillRect(cx, cy + 3, 4, 9);
          ctx.fillRect(cx + subW - 4, cy + 5, 4, 9);
        }
        return;
      }
      ctx.fillStyle = ink;
      ctx.fillRect(ob.x + Math.floor(ob.w * 0.34), ob.y, Math.max(6, Math.floor(ob.w * 0.34)), ob.h);
      ctx.fillRect(ob.x, ob.y + 9, ob.w, 5);
      ctx.fillRect(ob.x, ob.y + 3, 5, 11);
      ctx.fillRect(ob.x + ob.w - 5, ob.y + 5, 5, 11);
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

      const intScore = Math.floor(runDistance);
      // Chrome-style automatic day/night polarity flip every 450 points
      const cycleNight = Math.floor(intScore / 450) % 2 === 1;
      const nightScene = cycleNight || !isDayRef.current;
      const bg = nightScene ? '#141720' : '#FAFAFA';
      const ink = nightScene ? '#E2E8F0' : '#334155';
      const accent = nightScene ? '#38BDF8' : '#0078D4';
      const muted = nightScene ? '#475569' : '#CBD5E1';

      if (curStatus === 'playing') {
        elapsed += dt;
        speed = Math.min(790, speed + dt * 13);
        const multLabel = `${(speed / 355).toFixed(1)}x`;
        if (multLabel !== lastSpeedBucket) {
          lastSpeedBucket = multLabel;
          setSpeedMult(multLabel);
        }

        runDistance += speed * dt * 0.04;
        ridgeOffset = (ridgeOffset + speed * 0.08 * dt) % 240;

        const nextScore = Math.floor(runDistance);
        if (nextScore !== lastUiScore) {
          lastUiScore = nextScore;
          setScore(nextScore);
          if (nextScore > hiScoreRef.current) {
            hiScoreRef.current = nextScore;
            setHiScore(nextScore);
          }
          if (nextScore > 0 && nextScore % 100 === 0) {
            foley.playComicPop();
            banners.push({ text: `+${nextScore}!`, x: dino.x + 28, y: dino.y - 12, life: 1.0 });
          }
        }

        if (controlsRef.current.jumpQueued) {
          controlsRef.current.jumpQueued = false;
          if (dino.grounded) {
            dino.vy = -590;
            dino.grounded = false;
            dino.fastFalling = false;
            spawnDust(dino.x + 12, GROUND_Y, 6, 70);
            foley.playMechanicalClick();
          }
        }

        const wasGrounded = dino.grounded;
        const fastFall = controlsRef.current.ducking && !dino.grounded;
        if (fastFall) dino.fastFalling = true;
        const gravity = fastFall ? 3300 : 1760;
        dino.vy += gravity * dt;
        dino.y += dino.vy * dt;
        if (dino.y >= GROUND_Y - 46) {
          dino.y = GROUND_Y - 46;
          dino.vy = 0;
          dino.grounded = true;
          if (!wasGrounded) {
            spawnDust(dino.x + 14, GROUND_Y, dino.fastFalling ? 9 : 4, dino.fastFalling ? 115 : 55);
            dino.fastFalling = false;
          }
        }

        stepParticleTimer -= dt;
        if (dino.grounded && stepParticleTimer <= 0) {
          stepParticleTimer = 0.14;
          spawnDust(dino.x + 10, GROUND_Y, 1, 35);
        }

        for (const c of clouds) {
          c.x -= speed * 0.13 * dt;
          if (c.x + c.w < 0) {
            c.x = W + 24 + Math.random() * 80;
            c.y = 24 + Math.random() * 54;
          }
        }

        spawnTimer -= dt;
        if (spawnTimer <= 0) {
          const ptero = nextScore > 120 && Math.random() < 0.34;
          if (ptero) {
            const altRoll = Math.random();
            const py =
              altRoll < 0.45 ? GROUND_Y - 52 : altRoll < 0.78 ? GROUND_Y - 30 : GROUND_Y - 76;
            obstacles.push({
              x: W + 20,
              w: 38,
              h: 22,
              y: py,
              kind: 'ptero',
              flapOffset: Math.random() * 100,
            });
          } else {
            const roll = Math.random();
            if (roll < 0.34 && nextScore > 80) {
              obstacles.push({ x: W + 20, w: 42, h: 36, y: GROUND_Y - 36, kind: 'cactus-cluster', flapOffset: 0 });
            } else if (roll < 0.68) {
              obstacles.push({ x: W + 20, w: 22, h: 44, y: GROUND_Y - 44, kind: 'cactus-tall', flapOffset: 0 });
            } else {
              obstacles.push({ x: W + 20, w: 18, h: 32, y: GROUND_Y - 32, kind: 'cactus-sm', flapOffset: 0 });
            }
          }
          const minGap = Math.max(0.54, 1.28 - (speed - 355) / 760);
          spawnTimer = minGap + Math.random() * 0.58;
        }

        const isDuck = controlsRef.current.ducking && dino.grounded;
        const dinoBox = {
          x: dino.x + 6,
          y: (isDuck ? GROUND_Y - 26 : dino.y) + 5,
          w: (isDuck ? 46 : 30) - 10,
          h: (isDuck ? 26 : 46) - 10,
        };

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const ob = obstacles[i];
          ob.x -= speed * dt;
          if (ob.x + ob.w < -30) {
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
            saveHighScore(DINO_HI_KEY, Math.max(hiScoreRef.current, nextScore));
            foley.playPaperFlick();
            break;
          }
        }
      }

      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) dust.splice(i, 1);
      }
      for (let i = banners.length - 1; i >= 0; i--) {
        banners[i].y -= 28 * dt;
        banners[i].life -= dt;
        if (banners[i].life <= 0) banners.splice(i, 1);
      }

      // Draw frame
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      if (nightScene) {
        ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
        for (const st of stars) ctx.fillRect(st.x, st.y, st.size, st.size);
        // Crescent moon
        ctx.fillStyle = '#FDE68A';
        ctx.beginPath();
        ctx.arc(620, 44, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(625, 41, 10, 0, Math.PI * 2);
        ctx.fill();
      }

      // Distant parallax ridges
      ctx.fillStyle = nightScene ? 'rgba(30, 41, 59, 0.55)' : 'rgba(226, 232, 240, 0.72)';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      for (let rx = -ridgeOffset; rx <= W + 240; rx += 120) {
        ctx.lineTo(rx + 60, GROUND_Y - (rx % 240 === 0 ? 34 : 22));
        ctx.lineTo(rx + 120, GROUND_Y);
      }
      ctx.closePath();
      ctx.fill();

      // Clouds
      ctx.fillStyle = nightScene ? '#293040' : '#E2E8F0';
      for (const c of clouds) {
        ctx.beginPath();
        ctx.roundRect(c.x, c.y, c.w, 11, 5);
        ctx.roundRect(c.x + 12, c.y - 6, c.w * 0.52, 9, 4);
        ctx.fill();
      }

      // Horizon Line & Scrolling Terrain Grains
      ctx.strokeStyle = ink;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(W, GROUND_Y);
      ctx.stroke();

      ctx.fillStyle = muted;
      const offset = Math.floor((runDistance * 24) % 48);
      for (let x = -offset; x < W; x += 48) {
        ctx.fillRect(x, GROUND_Y + 7, 14, 2);
        ctx.fillRect(x + 26, GROUND_Y + 13, 5, 2);
      }

      // Dust particles
      for (const p of dust) {
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife) * 0.7;
        ctx.fillStyle = ink;
        ctx.fillRect(p.x, p.y, p.size, p.size);
      }
      ctx.globalAlpha = 1;

      // Obstacles
      for (const ob of obstacles) {
        if (ob.kind === 'ptero') {
          const flap = Math.floor((now + ob.flapOffset) / 110) % 2 === 0;
          ctx.fillStyle = accent;
          ctx.fillRect(ob.x + 8, ob.y + 7, 22, 8);
          ctx.fillRect(ob.x, ob.y + 9, 9, 4);
          ctx.fillRect(ob.x + 14, flap ? ob.y : ob.y + 13, 10, 7);
          ctx.fillStyle = bg;
          ctx.fillRect(ob.x + 6, ob.y + 9, 2, 2);
        } else {
          drawCactus(ob, ink);
        }
      }

      drawPixelRex(ink, bg, controlsRef.current.ducking, curStatus === 'over');

      // Milestone banners
      ctx.font = '700 13px monospace';
      ctx.textAlign = 'center';
      for (const b of banners) {
        ctx.globalAlpha = Math.min(1, b.life);
        ctx.fillStyle = accent;
        ctx.fillText(b.text, b.x, b.y);
      }
      ctx.globalAlpha = 1;

      if (curStatus !== 'playing') {
        ctx.fillStyle = nightScene ? 'rgba(20, 23, 32, 0.72)' : 'rgba(250, 250, 250, 0.78)';
        ctx.fillRect(W / 2 - 225, 64, 450, 48);
        ctx.fillStyle = ink;
        ctx.font = '700 14px system-ui, -apple-system, sans-serif';
        ctx.fillText(
          curStatus === 'ready'
            ? 'No internet — Press Space or tap canvas to run'
            : `Game Over · Score ${String(intScore).padStart(5, '0')} · Tap to retry`,
          W / 2,
          93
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
          <span style={{ fontWeight: 700 }}>chrome://dino</span>
          <span style={{ fontSize: '0.7rem', color: wifiOnline ? '#38BDF8' : '#F87171', fontWeight: 600 }}>
            {wifiOnline ? `SPD ${speedMult}` : 'ERR_INTERNET_DISCONNECTED'}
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
          Duck / Fast-Fall (Down)
        </button>
      </div>
    </div>
  );
}

/**
 * Block Breaker Pro 2D Game (60/120fps HTML5 2D Canvas).
 * Features 4 multi-formation levels, 2-hit armored steel bricks, combo multiplier (x1..x5),
 * collectible power-up capsules (WIDE, MULTI-BALL, PIERCING FIRE, +1 LIFE), particle bursts & ball trail.
 */
export function BlockBreakerCanvas({ isDaylight }: { isDaylight: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [lives, setLives] = useState(3);
  const [level, setLevel] = useState(1);
  const [hiScore, setHiScore] = useState(() => readHighScore(BREAKER_HI_KEY));
  const [status, setStatus] = useState<'ready' | 'playing' | 'over'>('ready');

  const statusRef = useRef<'ready' | 'playing' | 'over'>('ready');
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
    const H = 290;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    interface Brick {
      x: number;
      y: number;
      w: number;
      h: number;
      hp: number;
      maxHp: number;
      color: string;
    }

    interface Ball {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      trail: Array<{ x: number; y: number }>;
    }

    type PowerKind = 'wide' | 'multi' | 'fire' | 'life';
    interface Capsule {
      x: number;
      y: number;
      vy: number;
      kind: PowerKind;
    }

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      color: string;
    }

    interface Popup {
      text: string;
      x: number;
      y: number;
      life: number;
      color: string;
    }

    const rowColors = ['#EF4444', '#F59E0B', '#38BDF8', '#22C55E', '#A855F7'];
    const BASE_PADDLE_W = 104;
    const PADDLE_H = 12;
    const PADDLE_Y = H - 24;

    const paddle = { x: W / 2 - BASE_PADDLE_W / 2, w: BASE_PADDLE_W };
    let balls: Ball[] = [];
    let bricks: Brick[] = [];
    let capsules: Capsule[] = [];
    let particles: Particle[] = [];
    let popups: Popup[] = [];

    let curScore = 0;
    let curLives = 3;
    let curLevel = 1;
    let combo = 1;
    let wideTimer = 0;
    let fireTimer = 0;
    let shakeTimer = 0;
    const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const buildLevel = (lvl: number) => {
      const stage = ((lvl - 1) % 4) + 1;
      const rows = stage === 4 ? 5 : 4;
      const cols = 9;
      const pad = 8;
      const offsetX = 24;
      const brickW = Math.floor((W - offsetX * 2 - pad * (cols - 1)) / cols);
      const brickH = 16;
      const next: Brick[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (stage === 2 && Math.abs(c - 4) + r > 5) continue;
          if (stage === 3 && (r + c) % 2 === 1 && r > 0) continue;

          const armored =
            (stage === 2 && r === 0) ||
            (stage === 3 && r === 0 && c % 2 === 0) ||
            (stage === 4 && (r === 0 || (r === 2 && (c === 2 || c === 6))));
          const maxHp = armored ? 2 : 1;

          next.push({
            x: offsetX + c * (brickW + pad),
            y: 30 + r * (brickH + 7),
            w: brickW,
            h: brickH,
            hp: maxHp,
            maxHp,
            color: armored ? '#94A3B8' : rowColors[(r + stage - 1) % rowColors.length],
          });
        }
      }
      bricks = next;
    };

    const resetBallAndPaddle = (fullReset: boolean) => {
      if (fullReset) {
        curScore = 0;
        curLives = 3;
        curLevel = 1;
        setScore(0);
        setLives(3);
        setLevel(1);
        buildLevel(1);
      }
      combo = 1;
      wideTimer = 0;
      fireTimer = 0;
      capsules = [];
      paddle.w = BASE_PADDLE_W;
      paddle.x = W / 2 - paddle.w / 2;
      const speedBoost = 1 + (curLevel - 1) * 0.08;
      balls = [
        {
          x: paddle.x + paddle.w / 2,
          y: PADDLE_Y - 8,
          vx: (Math.random() < 0.5 ? -1 : 1) * 255 * speedBoost,
          vy: -310 * speedBoost,
          r: 7,
          trail: [],
        },
      ];
    };

    buildLevel(1);
    resetBallAndPaddle(false);

    let rafId = 0;
    let lastTime = performance.now();
    let prevStatus = statusRef.current;

    const spawnBurst = (x: number, y: number, color: string, count = 8) => {
      for (let i = 0; i < count; i++) {
        const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const sp = 70 + Math.random() * 140;
        particles.push({
          x,
          y,
          vx: Math.cos(ang) * sp,
          vy: Math.sin(ang) * sp,
          life: 0.35 + Math.random() * 0.18,
          color,
        });
      }
    };

    const maybeSpawnPower = (b: Brick) => {
      if (Math.random() > 0.24) return;
      const pool: PowerKind[] = ['wide', 'multi', 'fire', 'life'];
      const kind = pool[Math.floor(Math.random() * pool.length)];
      capsules.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, vy: 130, kind });
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const curStatus = statusRef.current;
      if (curStatus === 'playing' && prevStatus === 'over') {
        resetBallAndPaddle(true);
      }
      prevStatus = curStatus;

      const day = isDayRef.current;
      const bg = day ? '#F8FAFC' : '#12151C';
      const ink = day ? '#0F172A' : '#F8FAFC';

      if (wideTimer > 0) {
        wideTimer = Math.max(0, wideTimer - dt);
        paddle.w = wideTimer > 0 ? 154 : BASE_PADDLE_W;
      }
      if (fireTimer > 0) {
        fireTimer = Math.max(0, fireTimer - dt);
      }
      if (shakeTimer > 0) {
        shakeTimer = Math.max(0, shakeTimer - dt);
      }

      if (inputRef.current.pointerX !== null) {
        paddle.x = Math.max(8, Math.min(W - paddle.w - 8, inputRef.current.pointerX - paddle.w / 2));
      } else {
        if (inputRef.current.left) paddle.x -= 520 * dt;
        if (inputRef.current.right) paddle.x += 520 * dt;
        paddle.x = Math.max(8, Math.min(W - paddle.w - 8, paddle.x));
      }

      if (curStatus === 'playing') {
        // Move Falling Power Capsules
        for (let ci = capsules.length - 1; ci >= 0; ci--) {
          const cap = capsules[ci];
          cap.y += cap.vy * dt;
          if (
            cap.y + 9 >= PADDLE_Y &&
            cap.y - 9 <= PADDLE_Y + PADDLE_H &&
            cap.x >= paddle.x - 10 &&
            cap.x <= paddle.x + paddle.w + 10
          ) {
            foley.playComicPop();
            if (cap.kind === 'wide') {
              wideTimer = 10;
              popups.push({ text: 'WIDE PADDLE!', x: cap.x, y: PADDLE_Y - 12, life: 0.9, color: '#38BDF8' });
            } else if (cap.kind === 'fire') {
              fireTimer = 7;
              popups.push({ text: 'FIREBALL!', x: cap.x, y: PADDLE_Y - 12, life: 0.9, color: '#FF4B2B' });
            } else if (cap.kind === 'life') {
              curLives = Math.min(5, curLives + 1);
              setLives(curLives);
              popups.push({ text: '+1 LIFE!', x: cap.x, y: PADDLE_Y - 12, life: 0.9, color: '#22C55E' });
            } else if (cap.kind === 'multi' && balls.length > 0 && balls.length < 6) {
              const ref = balls[0];
              balls.push(
                { x: ref.x, y: ref.y, vx: ref.vx + 95, vy: -Math.abs(ref.vy), r: 7, trail: [] },
                { x: ref.x, y: ref.y, vx: ref.vx - 95, vy: -Math.abs(ref.vy), r: 7, trail: [] }
              );
              popups.push({ text: 'MULTI-BALL!', x: cap.x, y: PADDLE_Y - 12, life: 0.9, color: '#A855F7' });
            }
            capsules.splice(ci, 1);
            continue;
          }
          if (cap.y > H + 16) capsules.splice(ci, 1);
        }

        // Move & Collide Active Balls
        for (let bi = balls.length - 1; bi >= 0; bi--) {
          const ball = balls[bi];
          ball.trail.push({ x: ball.x, y: ball.y });
          if (ball.trail.length > 6) ball.trail.shift();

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
            ball.x <= paddle.x + paddle.w + 6
          ) {
            combo = 1;
            const hitOffset = (ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2);
            ball.vx = hitOffset * 375;
            ball.vy = -Math.min(480, Math.abs(ball.vy) * 1.015);
            ball.y = PADDLE_Y - ball.r;
            foley.playMechanicalClick();
          }

          for (const b of bricks) {
            if (b.hp <= 0) continue;
            if (
              ball.x + ball.r > b.x &&
              ball.x - ball.r < b.x + b.w &&
              ball.y + ball.r > b.y &&
              ball.y - ball.r < b.y + b.h
            ) {
              const overlapX = Math.min(ball.x + ball.r - b.x, b.x + b.w - (ball.x - ball.r));
              const overlapY = Math.min(ball.y + ball.r - b.y, b.y + b.h - (ball.y - ball.r));
              if (fireTimer <= 0 || b.maxHp > 1) {
                if (overlapX < overlapY) ball.vx = -ball.vx;
                else ball.vy = -ball.vy;
              }
              b.hp = fireTimer > 0 ? 0 : b.hp - 1;
              if (b.hp <= 0) {
                const pts = (b.maxHp > 1 ? 25 : 10) * combo;
                curScore += pts;
                combo = Math.min(5, combo + 1);
                spawnBurst(b.x + b.w / 2, b.y + b.h / 2, b.color, 9);
                maybeSpawnPower(b);
                if (!RM) shakeTimer = 0.08;
                popups.push({
                  text: combo > 2 ? `+${pts} x${combo - 1}` : `+${pts}`,
                  x: b.x + b.w / 2,
                  y: b.y + 4,
                  life: 0.65,
                  color: fireTimer > 0 ? '#FF4B2B' : '#38BDF8',
                });
                foley.playComicPop();
              } else {
                curScore += 5;
                spawnBurst(b.x + b.w / 2, b.y + b.h / 2, '#E2E8F0', 4);
                foley.playMechanicalClick();
              }
              setScore(curScore);
              if (curScore > hiScoreRef.current) {
                hiScoreRef.current = curScore;
                setHiScore(curScore);
              }
              break;
            }
          }

          if (ball.y - ball.r > H + 8) {
            balls.splice(bi, 1);
          }
        }

        if (balls.length === 0) {
          curLives -= 1;
          setLives(curLives);
          foley.playPaperFlick();
          if (curLives <= 0) {
            saveHighScore(BREAKER_HI_KEY, Math.max(hiScoreRef.current, curScore));
            setStatus('over');
          } else {
            resetBallAndPaddle(false);
            setStatus('ready');
          }
        } else if (bricks.every((b) => b.hp <= 0)) {
          curLevel += 1;
          setLevel(curLevel);
          saveHighScore(BREAKER_HI_KEY, Math.max(hiScoreRef.current, curScore));
          buildLevel(curLevel);
          resetBallAndPaddle(false);
          popups.push({ text: `LEVEL ${curLevel}!`, x: W / 2, y: 150, life: 1.4, color: '#22C55E' });
          foley.playComicPop();
        }
      } else if (curStatus === 'ready' && balls[0]) {
        balls[0].x = paddle.x + paddle.w / 2;
        balls[0].y = PADDLE_Y - balls[0].r - 2;
      }

      for (let pi = particles.length - 1; pi >= 0; pi--) {
        const pt = particles[pi];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 260 * dt;
        pt.life -= dt;
        if (pt.life <= 0) particles.splice(pi, 1);
      }
      for (let ui = popups.length - 1; ui >= 0; ui--) {
        popups[ui].y -= 24 * dt;
        popups[ui].life -= dt;
        if (popups[ui].life <= 0) popups.splice(ui, 1);
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (shakeTimer > 0 && !RM) {
        ctx.translate((Math.random() - 0.5) * 4, (Math.random() - 0.5) * 4);
      }
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle Arcade Grid Floor Lines
      ctx.strokeStyle = day ? 'rgba(15,23,42,0.04)' : 'rgba(255,255,255,0.035)';
      ctx.lineWidth = 1;
      for (let gx = 48; gx < W; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }

      // Draw Bricks with Top Specular Bevel & Cracks
      for (const b of bricks) {
        if (b.hp <= 0) continue;
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.roundRect(b.x, b.y, b.w, b.h, 3);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(b.x + 2, b.y + 1, b.w - 4, 3);
        if (b.maxHp > 1 && b.hp === 1) {
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(b.x + b.w * 0.25, b.y + 2);
          ctx.lineTo(b.x + b.w * 0.5, b.y + b.h * 0.6);
          ctx.lineTo(b.x + b.w * 0.72, b.y + b.h - 2);
          ctx.stroke();
        }
      }

      // Falling Capsules
      const capColor: Record<PowerKind, string> = {
        wide: '#38BDF8',
        multi: '#A855F7',
        fire: '#FF4B2B',
        life: '#22C55E',
      };
      const capText: Record<PowerKind, string> = {
        wide: 'W',
        multi: 'M',
        fire: 'F',
        life: '+1',
      };
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      for (const cap of capsules) {
        ctx.fillStyle = capColor[cap.kind];
        ctx.beginPath();
        ctx.roundRect(cap.x - 14, cap.y - 8, 28, 16, 8);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.fillText(capText[cap.kind], cap.x, cap.y + 3.5);
      }

      // Particles
      for (const pt of particles) {
        ctx.globalAlpha = Math.max(0, pt.life * 2);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x, pt.y, 4, 4);
      }
      ctx.globalAlpha = 1;

      // Paddle with Accent Halo
      ctx.fillStyle = wideTimer > 0 ? '#38BDF8' : '#0078D4';
      ctx.beginPath();
      ctx.roundRect(paddle.x, PADDLE_Y, paddle.w, PADDLE_H, 6);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(paddle.x + 8, PADDLE_Y + 2, paddle.w - 16, 2);

      // Ball Trails + Spheres
      for (const ball of balls) {
        ball.trail.forEach((tr, ti) => {
          ctx.globalAlpha = (ti + 1) / (ball.trail.length + 2) * 0.45;
          ctx.fillStyle = fireTimer > 0 ? '#FF4B2B' : '#F59E0B';
          ctx.beginPath();
          ctx.arc(tr.x, tr.y, ball.r * ((ti + 2) / 8), 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.fillStyle = fireTimer > 0 ? '#FF4B2B' : '#F59E0B';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active Power-Up Status Chips inside Canvas
      ctx.textAlign = 'left';
      ctx.font = '700 11px monospace';
      let chipX = 14;
      if (wideTimer > 0) {
        ctx.fillStyle = '#38BDF8';
        ctx.fillText(`WIDE ${wideTimer.toFixed(1)}s`, chipX, 18);
        chipX += 86;
      }
      if (fireTimer > 0) {
        ctx.fillStyle = '#FF4B2B';
        ctx.fillText(`FIRE ${fireTimer.toFixed(1)}s`, chipX, 18);
      }

      // Popups
      ctx.textAlign = 'center';
      ctx.font = '700 12px monospace';
      for (const pop of popups) {
        ctx.globalAlpha = Math.min(1, pop.life * 1.4);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
      }
      ctx.globalAlpha = 1;

      if (curStatus !== 'playing') {
        ctx.fillStyle = ink;
        ctx.font = '700 15px system-ui, -apple-system, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(
          curStatus === 'over'
            ? `Game Over · Score ${curScore} · Tap to play again`
            : 'Drag paddle or use Left/Right arrows · Catch [W][M][F][+1] power-ups',
          W / 2,
          196
        );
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
          fontSize: '0.78rem',
          color: isDaylight ? '#0F172A' : '#F8FAFC',
        }}
      >
        <span style={{ fontWeight: 700 }}>Block Breaker Pro · Lv {level} · Lives: {lives}</span>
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
        aria-label="Block Breaker Pro 2D Canvas Game"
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
        {status === 'playing' ? 'Slide canvas or Left / Right keys · Catch capsules' : status === 'over' ? 'Play Again' : 'Launch Ball'}
      </button>
    </div>
  );
}
