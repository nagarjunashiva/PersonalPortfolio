import * as THREE from 'three';

export interface AnimatedScreenTexture {
  texture: THREE.CanvasTexture;
  update: (tickIndex: number, isDaylight: boolean) => void;
  dispose: () => void;
}

/**
 * Primary ultrawide workstation reference monitor: crisp TypeScript/GLSL shader telemetry.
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
    const step = tickIndex % 24;
    const key = `${step}-${isDaylight ? 'd' : 'n'}`;
    if (!ctx || key === lastFrameKey) return;
    lastFrameKey = key;

    const bg = '#0B0D12';
    const panelBg = '#12151E';
    const ink = '#ECEAE4';
    const cyan = '#5AC8FA';
    const accent = '#FF4B2B';
    const muted = '#717888';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 768, 384);

    // Subtle left file rail
    ctx.fillStyle = panelBg;
    ctx.fillRect(0, 0, 168, 384);
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(168, 0);
    ctx.lineTo(168, 384);
    ctx.stroke();

    // Header chrome
    ctx.fillStyle = muted;
    ctx.font = '600 12px monospace';
    ctx.fillText('WORKSPACE', 20, 32);
    const files = ['core-shader.glsl', 'kinetic-rig.ts', 'keeper-sync.ts', 'cine-api.ts', 'grievance.ts'];
    files.forEach((f, idx) => {
      ctx.fillStyle = idx === 0 ? cyan : muted;
      ctx.fillText(f, 20, 68 + idx * 28);
    });

    // Code lines cleanly spaced
    const lines = [
      { c: muted, t: '// PROCEDURAL SPATIAL CORE + FRESNEL FIELD' },
      { c: cyan, t: 'uniform vec3 uPrimary, uPulse;' },
      { c: ink, t: 'float fresnel = pow(1.0 - max(dot(N, V), 0.0), 2.8);' },
      { c: accent, t: 'float wave = sin(vPos.y * 8.0 - uTime * 2.2) * 0.5 + 0.5;' },
      { c: ink, t: 'vec3 core = mix(uPrimary, uPulse, fresnel * 0.8 + wave * 0.25);' },
      { c: cyan, t: 'gl_FragColor = vec4(core, 1.0);' },
      { c: muted, t: '// REACT 19 + THREE r187 + GSAP 3.15' },
    ];

    ctx.font = '15px monospace';
    lines.forEach((line, idx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillText(String(idx + 1).padStart(2, '0'), 194, 58 + idx * 30);
      ctx.fillStyle = line.c;
      ctx.fillText(line.t, 232, 58 + idx * 30);
    });

    if (step % 2 === 0) {
      ctx.fillStyle = cyan;
      ctx.fillRect(496, 224, 9, 17);
    }

    // Precision bottom waveform oscilloscope
    ctx.strokeStyle = 'rgba(255,255,255,0.06)';
    ctx.strokeRect(194, 286, 540, 74);

    ctx.strokeStyle = cyan;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 204; x < 724; x += 6) {
      const amp = Math.sin(x * 0.035 + step * 0.45) * Math.cos(x * 0.012);
      const y = 323 + amp * 24;
      if (x === 204) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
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
