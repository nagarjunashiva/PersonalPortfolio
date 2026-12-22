import * as THREE from 'three';

export interface AnimatedScreenTexture {
  texture: THREE.CanvasTexture;
  update: (tickIndex: number, isDaylight: boolean) => void;
  dispose: () => void;
}

const clockFmt = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

function drawWinFolder(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  // Back dark gold folder tab
  ctx.fillStyle = '#D99B16';
  ctx.beginPath();
  ctx.roundRect(x, y, w * 0.44, h * 0.28, 3);
  ctx.fill();
  ctx.fillRect(x, y + h * 0.14, w, h * 0.86);

  // Front crisp Windows 11 yellow leaf
  const grad = ctx.createLinearGradient(x, y + h * 0.2, x, y + h);
  grad.addColorStop(0, '#FDE047');
  grad.addColorStop(1, '#F59E0B');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y + h * 0.22, w, h * 0.78, 4);
  ctx.fill();

  // Top highlight strip
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(x + 2, y + h * 0.24, w - 4, 2);
}

/**
 * Primary ultrawide workstation monitor texture:
 * Realistic Windows 11-style Bloom wallpaper, desktop folders, File Explorer window preview & centered taskbar.
 */
export function createCodeScreenTexture(): AnimatedScreenTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  let lastFrameKey = '';

  const update = (tickIndex: number, isDaylight: boolean) => {
    const timeLabel = clockFmt.format(new Date());
    const pulse = tickIndex % 24 < 12 ? 0 : 1;
    const key = `${timeLabel}-${pulse}-${isDaylight ? 'd' : 'n'}`;
    if (!ctx || key === lastFrameKey) return;
    lastFrameKey = key;

    // 1. Windows 11 Bloom Wallpaper Base
    const bgGrad = ctx.createLinearGradient(0, 0, 768, 384);
    if (isDaylight) {
      bgGrad.addColorStop(0, '#D7EAFE');
      bgGrad.addColorStop(0.55, '#9EC9FA');
      bgGrad.addColorStop(1, '#589DF2');
    } else {
      bgGrad.addColorStop(0, '#070E1F');
      bgGrad.addColorStop(0.5, '#0C1C3D');
      bgGrad.addColorStop(1, '#091124');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 768, 384);

    // Layered translucent Windows Bloom flower petals in center-right
    const drawPetal = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      rot: number,
      c1: string,
      c2: string
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      const pg = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, 6, 0, 0, Math.max(rx, ry));
      pg.addColorStop(0, c1);
      pg.addColorStop(1, c2);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    if (isDaylight) {
      drawPetal(430, 175, 165, 105, -0.38, 'rgba(37, 99, 235, 0.72)', 'rgba(96, 165, 250, 0.08)');
      drawPetal(370, 190, 150, 92, 0.45, 'rgba(59, 130, 246, 0.78)', 'rgba(147, 197, 253, 0.05)');
      drawPetal(475, 210, 130, 82, 0.92, 'rgba(14, 165, 233, 0.68)', 'rgba(186, 230, 253, 0.05)');
      drawPetal(418, 150, 110, 68, -0.85, 'rgba(96, 165, 250, 0.8)', 'rgba(219, 234, 254, 0.1)');
    } else {
      drawPetal(430, 175, 172, 108, -0.38, 'rgba(37, 99, 235, 0.62)', 'rgba(15, 23, 42, 0)');
      drawPetal(372, 195, 155, 95, 0.44, 'rgba(56, 189, 248, 0.56)', 'rgba(12, 28, 61, 0)');
      drawPetal(476, 205, 132, 86, 0.92, 'rgba(14, 165, 233, 0.48)', 'rgba(15, 23, 42, 0)');
      drawPetal(418, 150, 112, 68, -0.85, 'rgba(96, 165, 250, 0.68)', 'rgba(30, 58, 138, 0)');
    }

    // 2. Desktop Shortcut Icons (left column)
    const iconText = isDaylight ? '#0F172A' : '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.font = '600 10px sans-serif';

    // Shortcut 1: This PC
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(28, 22, 28, 20);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(30, 24, 24, 16);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(38, 43, 8, 3);
    ctx.fillStyle = iconText;
    ctx.fillText('This PC', 42, 59);

    // Shortcut 2: Recycle Bin
    ctx.strokeStyle = isDaylight ? '#334155' : '#CBD5E1';
    ctx.lineWidth = 1.6;
    ctx.strokeRect(32, 76, 20, 22);
    ctx.fillStyle = iconText;
    ctx.fillText('Recycle Bin', 42, 111);

    // Shortcut 3: Yellow Dino Folder
    drawWinFolder(ctx, 27, 130, 30, 24);
    ctx.fillStyle = iconText;
    ctx.fillText('Dino Game', 42, 168);

    // Shortcut 4: Yellow Breaker Folder
    drawWinFolder(ctx, 27, 186, 30, 24);
    ctx.fillStyle = iconText;
    ctx.fillText('Breaker 2D', 42, 224);

    // 3. Subtle Open File Explorer Preview Window in center-right
    const winX = 248;
    const winY = 58;
    const winW = 368;
    const winH = 232;
    ctx.fillStyle = isDaylight ? 'rgba(255,255,255,0.92)' : 'rgba(28, 30, 36, 0.94)';
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 8);
    ctx.fill();
    ctx.strokeStyle = isDaylight ? 'rgba(15,23,42,0.14)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Window title strip & address bar
    ctx.fillStyle = isDaylight ? '#EEF2F6' : '#262932';
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, 34, [8, 8, 0, 0]);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = isDaylight ? '#1E293B' : '#F1F5F9';
    ctx.font = '600 11px sans-serif';
    ctx.fillText('Games  —  File Explorer', winX + 14, winY + 21);

    // Window caption buttons (- [] x)
    ctx.fillStyle = isDaylight ? '#475569' : '#94A3B8';
    ctx.fillRect(winX + winW - 64, winY + 16, 9, 1.5);
    ctx.strokeRect(winX + winW - 44, winY + 12, 8, 8);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(winX + winW - 24, winY + 12, 8, 8);

    // Two clear yellow folders inside Explorer preview
    drawWinFolder(ctx, winX + 46, winY + 68, 62, 48);
    drawWinFolder(ctx, winX + 186, winY + 68, 62, 48);

    ctx.fillStyle = isDaylight ? '#0F172A' : '#E2E8F0';
    ctx.font = '600 11px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Dino Runner', winX + 77, winY + 134);
    ctx.fillText('Block Breaker', winX + 217, winY + 134);

    // Subtle status strip inside Explorer
    ctx.fillStyle = isDaylight ? '#64748B' : '#94A3B8';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('2 folders  ·  Click monitor to open', winX + 16, winY + winH - 14);

    // 4. Windows 11 Taskbar along bottom edge
    ctx.fillStyle = isDaylight ? 'rgba(241, 245, 249, 0.90)' : 'rgba(18, 22, 32, 0.90)';
    ctx.fillRect(0, 344, 768, 40);
    ctx.fillStyle = isDaylight ? 'rgba(15,23,42,0.1)' : 'rgba(255,255,255,0.09)';
    ctx.fillRect(0, 344, 768, 1);

    // Centered Start 4-pane blue logo
    const sx = 312;
    const sy = 355;
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(sx, sy, 8, 8);
    ctx.fillRect(sx + 10, sy, 8, 8);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(sx, sy + 10, 8, 8);
    ctx.fillRect(sx + 10, sy + 10, 8, 8);

    // Search bar pill
    ctx.fillStyle = isDaylight ? 'rgba(255,255,255,0.85)' : 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(344, 353, 72, 22, 11);
    ctx.fill();
    ctx.fillStyle = isDaylight ? '#64748B' : '#CBD5E1';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Search', 358, 368);

    // File Explorer taskbar icon (highlighted active underline)
    drawWinFolder(ctx, 428, 354, 22, 17);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(434, 377, 10, 2.5);

    // Chrome/Edge browser icon on taskbar
    ctx.fillStyle = pulse === 0 ? '#0EA5E9' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(470, 364, 9, 0, Math.PI * 2);
    ctx.fill();

    // Right system tray clock
    ctx.textAlign = 'right';
    ctx.fillStyle = isDaylight ? '#0F172A' : '#F8FAFC';
    ctx.font = '600 11px sans-serif';
    ctx.fillText(timeLabel, 750, 362);
    ctx.fillStyle = isDaylight ? '#475569' : '#94A3B8';
    ctx.font = '9px sans-serif';
    ctx.fillText('ENG · IN', 750, 375);

    texture.needsUpdate = true;
  };

  update(0, false);

  return {
    texture,
    update,
    dispose: () => texture.dispose(),
  };
}

/**
 * Secondary angled vertical reference monitor: Clean NLE Timeline / Grading Scope.
 */
export function createTimelineScreenTexture(): AnimatedScreenTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext('2d');

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;

  let lastFrameKey = '';

  const update = (tickIndex: number, isDaylight: boolean) => {
    const step = tickIndex % 24;
    const key = `${step}-${isDaylight ? 'd' : 'n'}`;
    if (!ctx || key === lastFrameKey) return;
    lastFrameKey = key;

    ctx.fillStyle = '#0B0D12';
    ctx.fillRect(0, 0, 512, 384);

    // Program monitor viewport with subtle 2.39:1 cinemascope guide
    ctx.fillStyle = '#131620';
    ctx.fillRect(20, 20, 472, 186);
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 1;
    ctx.strokeRect(20, 20, 472, 186);

    // Subtle letterbox bars & vector reticle
    ctx.fillStyle = '#07080B';
    ctx.fillRect(20, 20, 472, 18);
    ctx.fillRect(20, 188, 472, 18);

    ctx.strokeStyle = 'rgba(90, 200, 250, 0.35)';
    ctx.beginPath();
    ctx.arc(256, 113, 38, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ECEAE4';
    ctx.font = '600 13px monospace';
    ctx.fillText(`01:02:14:${String(step).padStart(2, '0')}  24FPS`, 34, 58);

    // Clean Multi-track NLE timeline
    const tracks = [
      { y: 226, color: '#5AC8FA', label: 'V2', blocks: [[54, 110], [180, 128], [326, 148]] },
      { y: 266, color: '#FF4B2B', label: 'V1', blocks: [[54, 180], [248, 124], [384, 96]] },
      { y: 306, color: '#454C5E', label: 'A1', blocks: [[54, 426]] },
    ];

    ctx.font = '12px monospace';
    for (const track of tracks) {
      ctx.fillStyle = '#717888';
      ctx.fillText(track.label, 20, track.y + 18);
      for (const [bx, bw] of track.blocks) {
        ctx.fillStyle = track.color;
        ctx.fillRect(bx, track.y, bw, 22);
      }
    }

    const playheadX = 62 + (step / 24) * 412;
    ctx.strokeStyle = '#FF4B2B';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(playheadX, 214);
    ctx.lineTo(playheadX, 348);
    ctx.stroke();

    texture.needsUpdate = true;
  };

  update(0, false);

  return {
    texture,
    update,
    dispose: () => texture.dispose(),
  };
}

/**
 * Instantaneous (<0.5ms) GPU-friendly studio softbox IBL reflection map via equirectangular canvas.
 * Avoids PMREM CubeCamera multi-pass stalls while lighting brushed aluminum & titanium hardware cleanly.
 */
export function createStudioEnvironmentTexture(isDaylight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const baseGrad = ctx.createLinearGradient(0, 0, 0, 128);
    if (isDaylight) {
      baseGrad.addColorStop(0, '#F5F2EA');
      baseGrad.addColorStop(0.5, '#DDD7CA');
      baseGrad.addColorStop(1, '#58534C');
    } else {
      baseGrad.addColorStop(0, '#1B2234');
      baseGrad.addColorStop(0.52, '#0D1018');
      baseGrad.addColorStop(1, '#040508');
    }
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, 256, 128);

    // Overhead linear softbox strip
    const topStrip = ctx.createRadialGradient(128, 18, 4, 128, 18, 72);
    topStrip.addColorStop(0, isDaylight ? 'rgba(255,252,244,0.95)' : 'rgba(235,244,255,0.75)');
    topStrip.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = topStrip;
    ctx.fillRect(0, 0, 256, 128);

    // Left cool fill softbox
    const coolStrip = ctx.createRadialGradient(42, 58, 4, 42, 58, 52);
    coolStrip.addColorStop(0, isDaylight ? 'rgba(180,210,255,0.65)' : 'rgba(90,200,250,0.68)');
    coolStrip.addColorStop(1, 'rgba(90,200,250,0)');
    ctx.fillStyle = coolStrip;
    ctx.fillRect(0, 0, 256, 128);

    // Right warm vermilion rim highlight
    const warmRim = ctx.createRadialGradient(216, 64, 4, 216, 64, 44);
    warmRim.addColorStop(0, isDaylight ? 'rgba(255,140,100,0.45)' : 'rgba(255,75,43,0.52)');
    warmRim.addColorStop(1, 'rgba(255,75,43,0)');
    ctx.fillStyle = warmRim;
    ctx.fillRect(0, 0, 256, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
