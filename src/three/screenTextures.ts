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
 * Primary widescreen Windows 11 PC workstation monitor texture (1024x540):
 * Crisp Windows 11 Bloom wallpaper, Desktop icons, File Explorer + Projects showcase preview, & centered taskbar.
 */
export function createCodeScreenTexture(): AnimatedScreenTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 540;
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

    // 1. Authentic Windows 11 Bloom Wallpaper Base
    const bgGrad = ctx.createLinearGradient(0, 0, 1024, 540);
    if (isDaylight) {
      bgGrad.addColorStop(0, '#E2EEFF');
      bgGrad.addColorStop(0.55, '#9DC7FA');
      bgGrad.addColorStop(1, '#5897EB');
    } else {
      bgGrad.addColorStop(0, '#050B18');
      bgGrad.addColorStop(0.52, '#0B1D42');
      bgGrad.addColorStop(1, '#070F22');
    }
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 1024, 540);

    // Layered translucent Windows Bloom petals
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
      const pg = ctx.createRadialGradient(-rx * 0.2, -ry * 0.2, 10, 0, 0, Math.max(rx, ry));
      pg.addColorStop(0, c1);
      pg.addColorStop(1, c2);
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    if (isDaylight) {
      drawPetal(590, 240, 220, 140, -0.38, 'rgba(37, 99, 235, 0.72)', 'rgba(96, 165, 250, 0.08)');
      drawPetal(510, 265, 200, 125, 0.45, 'rgba(59, 130, 246, 0.78)', 'rgba(147, 197, 253, 0.05)');
      drawPetal(645, 290, 175, 110, 0.92, 'rgba(14, 165, 233, 0.68)', 'rgba(186, 230, 253, 0.05)');
      drawPetal(570, 205, 145, 90, -0.85, 'rgba(96, 165, 250, 0.8)', 'rgba(219, 234, 254, 0.1)');
    } else {
      drawPetal(590, 240, 228, 145, -0.38, 'rgba(37, 99, 235, 0.64)', 'rgba(15, 23, 42, 0)');
      drawPetal(512, 268, 205, 128, 0.44, 'rgba(56, 189, 248, 0.58)', 'rgba(12, 28, 61, 0)');
      drawPetal(648, 286, 178, 114, 0.92, 'rgba(14, 165, 233, 0.5)', 'rgba(15, 23, 42, 0)');
      drawPetal(570, 205, 148, 92, -0.85, 'rgba(96, 165, 250, 0.72)', 'rgba(30, 58, 138, 0)');
    }

    // 2. Desktop Shortcut Icons Column
    const iconText = isDaylight ? '#0F172A' : '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.font = '600 13px sans-serif';

    // This PC
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(34, 28, 36, 24);
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(37, 31, 30, 18);
    ctx.fillStyle = '#94A3B8';
    ctx.fillRect(46, 53, 12, 4);
    ctx.fillStyle = iconText;
    ctx.fillText('This PC', 52, 74);

    // Projects 3D
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.roundRect(35, 96, 16, 26, 3);
    ctx.fill();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.roundRect(53, 96, 16, 26, 3);
    ctx.fill();
    ctx.fillStyle = iconText;
    ctx.fillText('Projects 3D', 52, 139);

    // Yellow Games Folder
    drawWinFolder(ctx, 33, 160, 38, 30);
    ctx.fillStyle = iconText;
    ctx.fillText('Games', 52, 208);

    // Dino Runner Chrome icon
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(52, 244, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(52, 244, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.arc(52, 244, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = iconText;
    ctx.fillText('Dino Runner', 52, 276);

    // Recycle Bin
    ctx.strokeStyle = isDaylight ? '#334155' : '#CBD5E1';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 298, 24, 28);
    ctx.fillStyle = iconText;
    ctx.fillText('Recycle Bin', 52, 344);

    // 3. Central Windows 11 Explorer + Showcase Card Window
    const winX = 240;
    const winY = 66;
    const winW = 590;
    const winH = 368;
    ctx.fillStyle = isDaylight ? 'rgba(255,255,255,0.94)' : 'rgba(26, 28, 35, 0.94)';
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, winH, 10);
    ctx.fill();
    ctx.strokeStyle = isDaylight ? 'rgba(15,23,42,0.16)' : 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Titlebar
    ctx.fillStyle = isDaylight ? '#EFF3F8' : '#242731';
    ctx.beginPath();
    ctx.roundRect(winX, winY, winW, 44, [10, 10, 0, 0]);
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.fillStyle = isDaylight ? '#0F172A' : '#F8FAFC';
    ctx.font = '600 15px sans-serif';
    ctx.fillText('Workstation  —  File Explorer', winX + 18, winY + 27);

    // Minimize / Maximize / Close controls
    ctx.fillStyle = isDaylight ? '#475569' : '#94A3B8';
    ctx.fillRect(winX + winW - 84, winY + 22, 12, 2);
    ctx.strokeRect(winX + winW - 58, winY + 16, 11, 11);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(winX + winW - 32, winY + 16, 11, 11);

    // Three Crisp Desktop Icons Inside Explorer
    drawWinFolder(ctx, winX + 54, winY + 96, 86, 68);
    drawWinFolder(ctx, winX + 244, winY + 96, 86, 68);
    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.roundRect(winX + 434, winY + 96, 38, 68, 5);
    ctx.fill();
    ctx.fillStyle = '#FF4B2B';
    ctx.beginPath();
    ctx.roundRect(winX + 478, winY + 96, 38, 68, 5);
    ctx.fill();

    ctx.fillStyle = isDaylight ? '#0F172A' : '#F1F5F9';
    ctx.font = '600 14px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Dino Runner', winX + 97, winY + 190);
    ctx.fillText('Block Breaker', winX + 287, winY + 190);
    ctx.fillText('3D Books (11)', winX + 475, winY + 190);

    // Address / hint footer inside Explorer
    ctx.fillStyle = isDaylight ? '#64748B' : '#94A3B8';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('This PC > Desktop  ·  Click monitor or PC tower to interact', winX + 22, winY + winH - 22);

    // 4. Authentic Windows 11 Frosted Bottom Taskbar
    ctx.fillStyle = isDaylight ? 'rgba(241, 245, 249, 0.92)' : 'rgba(17, 21, 31, 0.92)';
    ctx.fillRect(0, 486, 1024, 54);
    ctx.fillStyle = isDaylight ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.1)';
    ctx.fillRect(0, 486, 1024, 1.5);

    // Centered Start 4-pane blue emblem
    const sx = 382;
    const sy = 500;
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(sx, sy, 11, 11);
    ctx.fillRect(sx + 13, sy, 11, 11);
    ctx.fillStyle = '#0284C7';
    ctx.fillRect(sx, sy + 13, 11, 11);
    ctx.fillRect(sx + 13, sy + 13, 11, 11);

    // Search capsule
    ctx.fillStyle = isDaylight ? 'rgba(255,255,255,0.88)' : 'rgba(255,255,255,0.1)';
    ctx.beginPath();
    ctx.roundRect(422, 498, 96, 28, 14);
    ctx.fill();
    ctx.fillStyle = isDaylight ? '#64748B' : '#CBD5E1';
    ctx.font = '13px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('Search', 442, 517);

    // Explorer icon (active indicator line)
    drawWinFolder(ctx, 536, 500, 28, 22);
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(544, 530, 12, 3);

    // Projects Books icon
    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(580, 501, 10, 22);
    ctx.fillStyle = '#0EA5E9';
    ctx.fillRect(592, 501, 10, 22);

    // Chrome Dino icon
    ctx.fillStyle = pulse === 0 ? '#0EA5E9' : '#38BDF8';
    ctx.beginPath();
    ctx.arc(624, 512, 11, 0, Math.PI * 2);
    ctx.fill();

    // Terminal icon
    ctx.fillStyle = '#18181B';
    ctx.beginPath();
    ctx.roundRect(650, 501, 24, 22, 4);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.font = '700 12px monospace';
    ctx.fillText('>_', 655, 516);

    // Right System Tray IST Clock
    ctx.textAlign = 'right';
    ctx.fillStyle = isDaylight ? '#0F172A' : '#F8FAFC';
    ctx.font = '600 14px sans-serif';
    ctx.fillText(timeLabel, 1002, 509);
    ctx.fillStyle = isDaylight ? '#475569' : '#94A3B8';
    ctx.font = '11px sans-serif';
    ctx.fillText('ENG · IN', 1002, 526);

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
