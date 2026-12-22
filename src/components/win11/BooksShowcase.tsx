import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export interface BookCfg {
  id: string;
  title: string;
  author: string;
  year: string;
  stars: number;
  desc: string;
  stackLabel?: string;
  liveUrl?: string;
  front?: (x: CanvasRenderingContext2D, w: number, h: number) => void;
  back?: (x: CanvasRenderingContext2D, w: number, h: number) => void;
  spine?: (x: CanvasRenderingContext2D, w: number, h: number) => void;
  images?: {
    front?: string;
    back?: string;
    spine?: string;
  };
  edge?: string;
  backBg?: string;
  backInk?: string;
  spineBg?: string;
  spineInk?: string;
  spineFont?: string;
  chapters?: string[];
}

export interface BooksShowcaseProps {
  books: BookCfg[];
  heroTitle?: string;
  navTitle?: string;
  isDaylight?: boolean;
  showNav?: boolean;
  showDetailPanel?: boolean;
  showCarousel?: boolean;
  className?: string;
  onBookSelect?: (book: BookCfg | null) => void;
  onOpenCaseStudy?: (book: BookCfg) => void;
}

class Spring {
  v: number;
  t: number;
  vel: number;
  k: number;
  d: number;
  constructor(v: number, k = 120, d = 14) {
    this.v = v;
    this.t = v;
    this.vel = 0;
    this.k = k;
    this.d = d;
  }
  set(v: number) {
    this.v = v;
    this.t = v;
    this.vel = 0;
    return this;
  }
  update(dt: number) {
    const a = this.k * (this.t - this.v) - this.d * this.vel;
    this.vel += a * dt;
    this.v += this.vel * dt;
    return this.v;
  }
}

interface ExitSegment {
  d: number;
  from: number;
  to: number;
  ease: (t: number) => number;
  end?: () => void;
}

interface FloatingLeaf {
  mesh: THREE.Mesh;
  hx: number;
  hy: number;
  hz: number;
  sp: number;
  ph: number;
  rv: THREE.Vector3;
  kick: THREE.Vector3;
  size: number;
  s: Spring;
}

interface BookInstance {
  cfg: BookCfg;
  index: number;
  root: THREE.Group;
  float: THREE.Group;
  pivot: THREE.Group;
  backPivot: THREE.Group;
  frontMesh: THREE.Mesh;
  spine: THREE.Mesh;
  block: THREE.Mesh;
  pages: THREE.Group[];
  pageF: number[];
  pagesB: THREE.Group[];
  pageFB: number[];
  hit: THREE.Mesh;
  springs: Record<string, Spring>;
  phase: number;
  slotScale: number;
  scr: { x: number; y: number };
  orbY: number;
  orbYv: number;
  orbPhase: 'idle' | 'drag' | 'spin' | 'return';
  orbTarget: number;
  orbXs: Spring;
  exit: { segs: ExitSegment[]; i: number; t: number } | null;
}

function mkCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function drawSpaced(x: CanvasRenderingContext2D, text: string, cx: number, y: number, ls: number) {
  const prev = x.textAlign;
  x.textAlign = 'left';
  const chars = [...text];
  let tot = 0;
  const ws = chars.map((ch) => {
    const w = x.measureText(ch).width;
    tot += w;
    return w;
  });
  tot += ls * Math.max(0, chars.length - 1);
  let px = cx - tot / 2;
  chars.forEach((ch, i) => {
    x.fillText(ch, px, y);
    px += ws[i] + ls;
  });
  x.textAlign = prev;
}

function rr(x: CanvasRenderingContext2D, px: number, py: number, w: number, h: number, r: number) {
  x.beginPath();
  x.moveTo(px + r, py);
  x.arcTo(px + w, py, px + w, py + h, r);
  x.arcTo(px + w, py + h, px, py + h, r);
  x.arcTo(px, py + h, px, py, r);
  x.arcTo(px, py, px + w, py, r);
  x.closePath();
}

function trimToWidth(x: CanvasRenderingContext2D, text: string, maxW: number) {
  if (x.measureText(text).width <= maxW) return text;
  let t = text;
  while (t.length > 1 && x.measureText(t + '...').width > maxW) t = t.slice(0, -1);
  return t + '...';
}

function ChevronLeft() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}

function ChevronRight() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 18l6-6-6-6" />
    </svg>
  );
}

/**
 * 3D Interactive Bookshelf Project Showcase (ported cleanly from VengeanceUI books-showcase).
 * Renders tactile 3D hardcover volumes with real project screenshot covers, spring physics,
 * fanning index pages, drag-to-orbit inspection, and direct live launch + case-study triggers.
 */
export function BooksShowcase({
  books = [],
  heroTitle = 'Projects',
  navTitle = 'Deployed Builds · 3D Shelf',
  isDaylight = false,
  showNav = true,
  showDetailPanel = true,
  showCarousel = true,
  className,
  onBookSelect,
  onOpenCaseStudy,
}: BooksShowcaseProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const openBtnRef = useRef<HTMLButtonElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const dpRef = useRef<HTMLDivElement | null>(null);
  const shiftCarouselRef = useRef<(dir: 1 | -1) => void>(() => {});

  const onBookSelectRef = useRef(onBookSelect);
  useEffect(() => {
    onBookSelectRef.current = onBookSelect;
  }, [onBookSelect]);

  const [uiMode, setUiMode] = useState<'hero' | 'opening' | 'detail' | 'closing'>('hero');
  const [selectedCfg, setSelectedCfg] = useState<BookCfg | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    const canvasEl = canvasRef.current;
    if (!root || !canvasEl || books.length === 0) return;

    let cancelled = false;
    const timeouts: ReturnType<typeof setTimeout>[] = [];
    const setT = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        if (!cancelled) fn();
      }, ms);
      timeouts.push(id);
      return id;
    };

    const RM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const lowPowerDevice =
      RM || window.matchMedia('(max-width: 900px)').matches || (navigator.hardwareConcurrency ?? 8) <= 4;
    const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, antialias: !lowPowerDevice, alpha: true });
    } catch {
      return;
    }

    const dims = { w: 1, h: 1 };
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPowerDevice ? 1 : 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    renderer.shadowMap.enabled = !lowPowerDevice;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);
    camera.position.set(0, 0.1, 9.6);

    function envBlob(x: CanvasRenderingContext2D, cx: number, cy: number, r: number, rgb: string, a: number) {
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
      g.addColorStop(0, `rgba(${rgb},${a})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      x.fillStyle = g;
      x.beginPath();
      x.arc(cx, cy, r, 0, 6.2832);
      x.fill();
    }

    {
      const c = mkCanvas(512, 256);
      const x = c.getContext('2d')!;
      const g = x.createLinearGradient(0, 0, 0, 256);
      g.addColorStop(0, '#5a6ba6');
      g.addColorStop(0.55, '#262e52');
      g.addColorStop(1, '#0a0d1d');
      x.fillStyle = g;
      x.fillRect(0, 0, 512, 256);
      envBlob(x, 140, 66, 95, '255,255,255', 0.95);
      envBlob(x, 405, 84, 55, '255,214,168', 0.55);
      envBlob(x, 256, 150, 120, '255,155,185', 0.28);
      const tx = new THREE.CanvasTexture(c);
      tx.mapping = THREE.EquirectangularReflectionMapping;
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromEquirectangular(tx).texture;
      tx.dispose();
      pmrem.dispose();
    }

    const hemi = new THREE.HemisphereLight(0x8fa0d8, 0x0d1024, 0.36);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xffffff, 0.85);
    key.position.set(3.5, 5, 6);
    key.castShadow = !lowPowerDevice;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -4;
    key.shadow.camera.right = 4;
    key.shadow.camera.top = 4;
    key.shadow.camera.bottom = -4;
    key.shadow.bias = -0.0004;
    scene.add(key);
    const fillLight = new THREE.DirectionalLight(0xa9b6ff, 0.24);
    fillLight.position.set(-4, 1, 4);
    scene.add(fillLight);
    const rim = new THREE.DirectionalLight(0xff8c6b, 0.32);
    rim.position.set(-2, 3, -5);
    scene.add(rim);

    const bookRoot = new THREE.Group();
    scene.add(bookRoot);

    function tex(c: HTMLCanvasElement) {
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = ANISO;
      return t;
    }

    function noiseTexture(base: number, amp: number, scratches: boolean) {
      const s = 256;
      const c = mkCanvas(s, s);
      const x = c.getContext('2d')!;
      const img = x.createImageData(s, s);
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = base + (Math.random() - 0.5) * 2 * amp;
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      x.putImageData(img, 0, 0);
      if (scratches) {
        x.strokeStyle = 'rgba(200,200,200,0.22)';
        x.lineWidth = 1;
        for (let i = 0; i < 5; i++) {
          x.beginPath();
          const y = Math.random() * s;
          x.moveTo(0, y);
          x.lineTo(s, y + (Math.random() - 0.5) * 22);
          x.stroke();
        }
      }
      return new THREE.CanvasTexture(c);
    }

    const laminateBump = noiseTexture(128, 10, true);
    const clothBump = (() => {
      const s = 128;
      const c = mkCanvas(s, s);
      const x = c.getContext('2d')!;
      x.fillStyle = '#808080';
      x.fillRect(0, 0, s, s);
      for (let i = 0; i < s; i += 2) {
        x.fillStyle = i % 4 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(0,0,0,0.22)';
        x.fillRect(i, 0, 1, s);
        x.fillRect(0, i, s, 1);
      }
      return new THREE.CanvasTexture(c);
    })();

    function striationTexture(vertical: boolean) {
      const s = 512;
      const c = mkCanvas(s, s);
      const x = c.getContext('2d')!;
      x.fillStyle = '#ece4d2';
      x.fillRect(0, 0, s, s);
      let p = 0;
      while (p < s) {
        const w = 1 + Math.random() * 2.4;
        const tone = Math.random();
        x.fillStyle =
          tone < 0.12 ? 'rgba(140,125,95,0.5)' : tone < 0.5 ? 'rgba(255,255,252,0.55)' : 'rgba(190,178,150,0.45)';
        if (vertical) x.fillRect(p, 0, w, s);
        else x.fillRect(0, p, s, w);
        p += w + 0.6 + Math.random() * 1.6;
      }
      return tex(c);
    }

    const striV = striationTexture(true);
    const striH = striationTexture(false);
    const endpaperTex = (() => {
      const s = 512;
      const c = mkCanvas(s, s);
      const x = c.getContext('2d')!;
      x.fillStyle = '#f3edde';
      x.fillRect(0, 0, s, s);
      const g = x.createLinearGradient(0, 0, s, 0);
      g.addColorStop(0, 'rgba(0,0,0,0.08)');
      g.addColorStop(0.14, 'rgba(0,0,0,0)');
      g.addColorStop(0.86, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0.08)');
      x.fillStyle = g;
      x.fillRect(0, 0, s, s);
      return tex(c);
    })();

    const blobTex = (() => {
      const s = 256;
      const c = mkCanvas(s, s);
      const x = c.getContext('2d')!;
      const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(0,0,0,0.82)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = g;
      x.fillRect(0, 0, s, s);
      return new THREE.CanvasTexture(c);
    })();

    /**
     * Paints a bespoke hardcover project front canvas AND asynchronously composites
     * the live website screenshot cleanly into its editorial viewport box.
     */
    function paintFramedProjectCover(
      material: THREE.MeshStandardMaterial,
      cfg: BookCfg,
      index: number
    ) {
      const W = 1024;
      const H = 1536;
      const c = mkCanvas(W, H);
      const x = c.getContext('2d')!;

      const drawBase = (loadedImg?: HTMLImageElement) => {
        const bg = cfg.spineBg ?? '#151c30';
        const ink = cfg.spineInk ?? '#f8fafc';
        x.fillStyle = bg;
        x.fillRect(0, 0, W, H);

        // Fine hardcover border rules
        x.strokeStyle = 'rgba(255,255,255,0.28)';
        x.lineWidth = 4;
        x.strokeRect(48, 48, W - 96, H - 96);
        x.strokeStyle = 'rgba(255,255,255,0.12)';
        x.lineWidth = 2;
        x.strokeRect(66, 66, W - 132, H - 132);

        // Header number + Year
        x.fillStyle = '#38bdf8';
        x.font = '700 32px monospace';
        x.textAlign = 'left';
        x.fillText(`BUILD ${String(index + 1).padStart(2, '0')} // ${cfg.year}`, 96, 148);

        // Title wrap
        x.fillStyle = ink;
        x.font = '800 84px Georgia, serif';
        const words = cfg.title.split(' ');
        let line = '';
        const lines: string[] = [];
        for (const word of words) {
          const test = line ? `${line} ${word}` : word;
          if (x.measureText(test).width > W - 192 && line) {
            lines.push(line);
            line = word;
          } else {
            line = test;
          }
        }
        if (line) lines.push(line);
        lines.slice(0, 3).forEach((l, li) => {
          x.fillText(l, 96, 260 + li * 94);
        });

        // Framed 16:9 Website Screenshot Viewport on Jacket
        const frameX = 96;
        const frameY = 540;
        const frameW = W - 192;
        const frameH = Math.round((frameW * 9) / 16);

        x.fillStyle = '#090c14';
        rr(x, frameX, frameY, frameW, frameH, 18);
        x.fill();

        if (loadedImg && loadedImg.naturalWidth > 0) {
          x.save();
          rr(x, frameX + 8, frameY + 8, frameW - 16, frameH - 16, 14);
          x.clip();
          x.drawImage(loadedImg, frameX + 8, frameY + 8, frameW - 16, frameH - 16);
          x.restore();
        } else {
          x.fillStyle = '#1e293b';
          x.fillRect(frameX + 16, frameY + 16, frameW - 32, frameH - 32);
          x.fillStyle = '#38bdf8';
          x.font = '600 32px monospace';
          x.textAlign = 'center';
          x.fillText(cfg.title.toUpperCase(), W / 2, frameY + frameH / 2 + 10);
          x.textAlign = 'left';
        }

        // Subtitle + Stack along footer
        x.fillStyle = ink;
        x.globalAlpha = 0.88;
        x.font = 'italic 38px Georgia, serif';
        x.fillText(trimToWidth(x, cfg.author, W - 192), 96, frameY + frameH + 104);
        x.globalAlpha = 0.72;
        x.font = '600 28px monospace';
        x.fillText(trimToWidth(x, cfg.stackLabel ?? 'React · TypeScript · Vercel', W - 192), 96, H - 150);
        x.globalAlpha = 1;
      };

      drawBase();
      const baseTex = tex(c);
      material.map = baseTex;
      material.needsUpdate = true;

      const src = cfg.images?.front;
      if (!src) return;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled) return;
        drawBase(img);
        baseTex.needsUpdate = true;
      };
      img.src = src;
    }

    function paintBack(x: CanvasRenderingContext2D, w: number, h: number, o: { backBg: string; backInk: string }) {
      x.fillStyle = o.backBg;
      x.fillRect(0, 0, w, h);
      const ink = o.backInk;
      x.fillStyle = `rgba(${ink},0.55)`;
      rr(x, 150, 190, w - 460, 28, 14);
      x.fill();
      for (let i = 0; i < 9; i++) {
        const lw = i === 8 ? w - 560 : w - 300 - ((i * 37) % 180);
        x.fillStyle = `rgba(${ink},0.22)`;
        rr(x, 150, 300 + i * 56, lw, 15, 7);
        x.fill();
      }
      x.fillStyle = '#fff';
      rr(x, w - 330, h - 262, 236, 152, 8);
      x.fill();
      x.fillStyle = '#111';
      let bx = w - 310;
      let idx = 0;
      while (bx < w - 118) {
        const bw = 2 + (idx % 5);
        if (idx % 2 === 0) x.fillRect(bx, h - 242, bw, 96);
        bx += bw + 4;
        idx++;
      }
      x.font = '600 20px monospace';
      x.textAlign = 'center';
      x.fillText('VERCEL · LIVE', w - 212, h - 122);
      x.textAlign = 'left';
    }

    function paintSpine(
      x: CanvasRenderingContext2D,
      w: number,
      h: number,
      o: { spineBg: string; spineInk: string; spineFont: string; title: string; author: string }
    ) {
      x.fillStyle = o.spineBg;
      x.fillRect(0, 0, w, h);
      x.save();
      x.translate(w / 2, h / 2);
      x.rotate(Math.PI / 2);
      x.fillStyle = o.spineInk;
      x.font = o.spineFont;
      drawSpaced(x, trimToWidth(x, o.title.toUpperCase(), h * 0.56), -h * 0.08, 15, 5);
      x.globalAlpha = 0.8;
      x.font = '600 24px monospace';
      drawSpaced(x, o.author, h * 0.34, 9, 4);
      x.globalAlpha = 1;
      x.restore();
    }

    function makeIndexPageTex(chapters?: string[]) {
      const w = 1024;
      const h = 1536;
      const c = mkCanvas(w, h);
      const x = c.getContext('2d')!;
      x.fillStyle = '#f4efdf';
      x.fillRect(0, 0, w, h);
      x.fillStyle = '#2f2a23';
      x.textAlign = 'center';
      x.font = '700 76px Georgia';
      x.fillText('ARCHITECTURE', w / 2, 190);
      x.globalAlpha = 0.28;
      x.fillRect(200, 226, w - 400, 3);
      x.globalAlpha = 1;

      const list = chapters && chapters.length ? chapters : ['UI Architecture', 'State & API', 'Deployment'];
      x.textAlign = 'left';
      x.font = '500 42px Georgia';
      let y = 320;
      for (let i = 0; i < Math.min(8, list.length); i++) {
        const n = String(i + 1).padStart(2, '0');
        const left = `${n}. ${trimToWidth(x, list[i], 680)}`;
        x.fillStyle = '#2f2a23';
        x.fillText(left, 130, y);
        x.globalAlpha = 0.2;
        x.fillRect(130, y + 18, w - 260, 2);
        x.globalAlpha = 1;
        y += 116;
      }
      return tex(c);
    }

    const N = books.length;
    const VISIBLE = Math.min(3, N);
    const W = 1.42;
    const H = 2.14;
    const T = 0.34;
    const CT = 0.032;
    const OV = 0.05;
    const PAGE_N = lowPowerDevice ? 6 : 9;
    const BACK_PAGE_N = lowPowerDevice ? 3 : 4;
    const PW = W - 0.02;
    const PH = H - 0.02;
    const BLOCK_D = 0.245;
    const BLOCK_Z = -0.0205;
    const PIVOT_Z = T / 2 + CT / 2;
    const BPIVOT_Z = -(T / 2 + CT / 2);
    const HINGE_OVERLAP = 0.05;

    const coverGeo = new THREE.BoxGeometry(W + OV, H + OV * 2, CT);
    const blockGeo = new THREE.BoxGeometry(W - 0.015, H, BLOCK_D);
    const pageGeo = new THREE.PlaneGeometry(PW, PH);
    const spineGeo = new THREE.BoxGeometry(0.028, H + OV * 2, T + CT * 2 + 0.006);
    const hitGeo = new THREE.BoxGeometry(1.8, 2.5, 1.15);
    const blobGeo = new THREE.PlaneGeometry(1, 1);
    const hitMat = new THREE.MeshBasicMaterial({ visible: false });

    const std = (o: THREE.MeshStandardMaterialParameters) =>
      new THREE.MeshStandardMaterial({ metalness: 0.02, ...o });

    const paperFlat = std({ color: 0xf2ecdd, roughness: 0.95, envMapIntensity: 0.2 });
    const striMatV = std({ map: striV, bumpMap: striV, bumpScale: 0.0025, roughness: 0.95, envMapIntensity: 0.2 });
    const striMatH = std({ map: striH, bumpMap: striH, bumpScale: 0.0025, roughness: 0.95, envMapIntensity: 0.2 });
    const endpaperMat = std({ map: endpaperTex, roughness: 0.9, envMapIntensity: 0.25 });
    const pageMats = [0xf4eee0, 0xf1ebdb, 0xf6f0e3].map((col) =>
      std({ color: col, roughness: 0.92, envMapIntensity: 0.22, side: THREE.DoubleSide })
    );

    const bookInstances: BookInstance[] = [];
    const hitMeshes: THREE.Mesh[] = [];

    function buildBook(cfg: BookCfg, index: number): BookInstance {
      const root = new THREE.Group();
      const float = new THREE.Group();
      root.add(float);
      bookRoot.add(root);

      const indexPageMat = std({
        map: makeIndexPageTex(cfg.chapters),
        roughness: 0.92,
        envMapIntensity: 0.2,
        side: THREE.DoubleSide,
      });

      const edgeColor = cfg.edge ?? '#eee4cf';
      const mEdge = std({ color: edgeColor, bumpMap: laminateBump, bumpScale: 0.0035, roughness: 0.68, envMapIntensity: 0.3 });
      const mFront = std({ bumpMap: laminateBump, bumpScale: 0.0035, roughness: 0.54, envMapIntensity: 0.28 });
      const mBack = std({ bumpMap: laminateBump, bumpScale: 0.0035, roughness: 0.58, envMapIntensity: 0.26 });
      const mSpine = std({ bumpMap: clothBump, bumpScale: 0.006, roughness: 0.78, envMapIntensity: 0.22 });

      paintFramedProjectCover(mFront, cfg, index);

      const backC = mkCanvas(1024, 1536);
      paintBack(backC.getContext('2d')!, 1024, 1536, {
        backBg: cfg.backBg ?? cfg.spineBg ?? '#192238',
        backInk: cfg.backInk ?? '255,255,255',
      });
      mBack.map = tex(backC);

      const spineC = mkCanvas(220, 1536);
      paintSpine(spineC.getContext('2d')!, 220, 1536, {
        spineBg: cfg.spineBg ?? '#192238',
        spineInk: cfg.spineInk ?? '#ffffff',
        spineFont: cfg.spineFont ?? '700 40px Georgia',
        title: cfg.title,
        author: cfg.year,
      });
      mSpine.map = tex(spineC);

      const backPivot = new THREE.Group();
      backPivot.position.set(-W / 2 - HINGE_OVERLAP, 0, BPIVOT_Z);
      const backMesh = new THREE.Mesh(coverGeo, [mEdge, mEdge, mEdge, mEdge, endpaperMat, mBack]);
      backMesh.position.x = (W + OV) / 2;
      backMesh.castShadow = backMesh.receiveShadow = true;
      backPivot.add(backMesh);
      float.add(backPivot);

      const pivot = new THREE.Group();
      pivot.position.set(-W / 2 - HINGE_OVERLAP, 0, PIVOT_Z);
      const frontMesh = new THREE.Mesh(coverGeo, [mEdge, mEdge, mEdge, mEdge, mFront, endpaperMat]);
      frontMesh.position.x = (W + OV) / 2;
      frontMesh.castShadow = frontMesh.receiveShadow = true;
      pivot.add(frontMesh);
      float.add(pivot);

      const spine = new THREE.Mesh(spineGeo, mSpine);
      spine.position.set(-W / 2 - 0.013, 0, 0);
      spine.castShadow = true;
      float.add(spine);

      const block = new THREE.Mesh(blockGeo, [striMatV, paperFlat, striMatH, striMatH, paperFlat, paperFlat]);
      block.position.set(-0.0075, 0, BLOCK_Z);
      block.castShadow = block.receiveShadow = true;
      float.add(block);

      const pages: THREE.Group[] = [];
      const pageF: number[] = [];
      for (let i = 0; i < PAGE_N; i++) {
        const pp = new THREE.Group();
        pp.position.set(-W / 2 + 0.01, (Math.random() - 0.5) * 0.006, 0.166 - i * 0.0042);
        const pm = new THREE.Mesh(pageGeo, i === 0 ? indexPageMat : pageMats[i % 3]);
        pm.position.x = PW / 2;
        pm.rotation.z = (Math.random() - 0.5) * 0.006;
        pp.add(pm);
        float.add(pp);
        pages.push(pp);
        pageF.push(0.3 * Math.pow(1 - i / PAGE_N, 2.6));
      }

      const pagesB: THREE.Group[] = [];
      const pageFB: number[] = [];
      for (let i = 0; i < BACK_PAGE_N; i++) {
        const pp = new THREE.Group();
        pp.position.set(-W / 2 + 0.01, (Math.random() - 0.5) * 0.006, -0.166 + i * 0.0042);
        const pm = new THREE.Mesh(pageGeo, pageMats[i % 3]);
        pm.position.x = PW / 2;
        pm.rotation.z = (Math.random() - 0.5) * 0.006;
        pp.add(pm);
        float.add(pp);
        pagesB.push(pp);
        pageFB.push(0.3 * Math.pow(1 - i / BACK_PAGE_N, 2.6));
      }

      const blob = new THREE.Mesh(
        blobGeo,
        new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0.44, depthWrite: false })
      );
      blob.scale.set(3.1, 3.9, 1);
      blob.position.set(0.1, -0.3, -0.85);
      blob.renderOrder = -5;
      root.add(blob);

      const hit = new THREE.Mesh(hitGeo, hitMat);
      float.add(hit);

      const b: BookInstance = {
        cfg,
        index,
        root,
        float,
        pivot,
        backPivot,
        frontMesh,
        spine,
        block,
        pages,
        pageF,
        pagesB,
        pageFB,
        hit,
        springs: {
          px: new Spring(0, 26, 8.6),
          py: new Spring(0, 26, 8.6),
          pz: new Spring(0, 26, 8.6),
          rx: new Spring(0, 26, 8.6),
          ry: new Spring(0, 26, 8.6),
          rz: new Spring(0, 26, 8.6),
          sc: new Spring(1, 26, 8.6),
          tiltX: new Spring(0, 120, 13),
          tiltY: new Spring(0, 120, 13),
          lift: new Spring(0, 120, 13),
          cover: new Spring(0, 95, 13),
          coverB: new Spring(0, 95, 13),
          drag: new Spring(0, 160, 16),
        },
        phase: Math.random() * 6.28,
        slotScale: 1,
        scr: { x: 0, y: 0 },
        orbY: 0,
        orbYv: 0,
        orbPhase: 'idle',
        orbTarget: 0,
        orbXs: new Spring(0, 60, 12),
        exit: null,
      };
      bookInstances.push(b);
      return b;
    }

    books.forEach(buildBook);
    const bookByHit = (m: THREE.Object3D) => bookInstances.find((b) => b.hit === m) ?? null;

    // Subtle Floating Geometric Shards in Detail View
    const leaves = {
      items: [] as FloatingLeaf[],
      anchor: null as BookInstance | null,
      activate(book: BookInstance) {
        this.anchor = book;
        this.items.forEach((l) => {
          l.kick.set(-l.hx + (Math.random() - 0.5) * 0.6, -l.hy + (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.5);
          l.s.t = l.size;
          l.mesh.visible = true;
        });
      },
      deactivate() {
        this.items.forEach((l) => {
          l.s.t = 0;
        });
      },
      push(dx: number, dy: number) {
        if (!this.anchor) return;
        this.items.forEach((l) => {
          l.kick.x += dx * 2.2 * Math.random();
          l.kick.y += -dy * 2.2 * Math.random();
        });
      },
      update(dt: number, t: number) {
        if (!this.anchor) return;
        const ap = this.anchor.root.position;
        const w = RM ? 0.15 : 1;
        this.items.forEach((l) => {
          l.kick.multiplyScalar(Math.exp(-1.15 * dt));
          l.mesh.position.set(
            ap.x + l.hx + Math.sin(t * l.sp + l.ph) * 0.35 * w + l.kick.x,
            ap.y + l.hy + Math.cos(t * l.sp * 0.83 + l.ph * 1.3) * 0.25 * w + l.kick.y,
            ap.z * 0.4 + l.hz + l.kick.z
          );
          l.mesh.rotation.x += l.rv.x * dt * (0.3 + w);
          l.mesh.rotation.y += l.rv.y * dt * (0.3 + w);
          l.mesh.rotation.z += l.rv.z * dt * (0.3 + w);
          const sc = l.s.update(dt);
          l.mesh.scale.setScalar(Math.max(sc, 0.0001));
          if (l.s.t === 0 && sc < 0.01) l.mesh.visible = false;
        });
      },
    };

    {
      const shape = new THREE.Shape();
      shape.moveTo(0, -0.45);
      shape.bezierCurveTo(0.28, -0.22, 0.28, 0.2, 0, 0.48);
      shape.bezierCurveTo(-0.28, 0.2, -0.28, -0.22, 0, -0.45);
      const geo = new THREE.ShapeGeometry(shape, 8);
      const cols = [0x38bdf8, 0xff6b4a, 0x0ea5e9, 0x60a5fa];
      for (let i = 0; i < 12; i++) {
        const mat = std({ color: cols[i % cols.length], roughness: 0.45, envMapIntensity: 0.3, side: THREE.DoubleSide });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.visible = false;
        bookRoot.add(mesh);
        leaves.items.push({
          mesh,
          hx: (Math.random() - 0.5) * 4.4,
          hy: (Math.random() - 0.5) * 3.0,
          hz: -0.4 + Math.random() * 1.2,
          sp: 0.25 + Math.random() * 0.45,
          ph: Math.random() * 6.28,
          rv: new THREE.Vector3((Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 0.8),
          kick: new THREE.Vector3(),
          size: 0.12 + Math.random() * 0.14,
          s: new Spring(0, 60, 10),
        });
      }
    }

    const state: {
      mode: 'hero' | 'opening' | 'detail' | 'closing';
      selected: BookInstance | null;
      hovered: BookInstance | null;
      pillLock: BookInstance | null;
      kbIndex: number;
    } = { mode: 'hero', selected: null, hovered: null, pillLock: null, kbIndex: -1 };

    interface Slot {
      p: [number, number, number];
      r: [number, number, number];
      s: number;
    }
    const SLOTS: { hero: Slot[]; detail: Slot | null; portrait: boolean } = { hero: [], detail: null, portrait: false };

    function computeSlots() {
      const a = dims.w / Math.max(1, dims.h);
      const portrait = a < 0.85;
      const fit = portrait ? clamp(a / 1.05, 0.4, 0.72) : clamp(a / 1.68, 0.56, 0.92);
      bookRoot.scale.setScalar(fit);
      bookRoot.position.y = -(1 - fit) * 0.14;
      SLOTS.portrait = portrait;

      SLOTS.hero = portrait
        ? [
            { p: [-1.3, 0.0, -0.12], r: [-0.045, 0.4, 0.185], s: 1.06 },
            { p: [0.16, 0.22, 0.58], r: [-0.05, -0.1, -0.035], s: 1.14 },
            { p: [1.52, -0.04, -0.34], r: [-0.045, -0.42, -0.17], s: 1.06 },
          ]
        : [
            { p: [-2.02, 0.06, -0.12], r: [-0.045, 0.4, 0.185], s: 1.02 },
            { p: [0.16, 0.22, 0.58], r: [-0.05, -0.1, -0.035], s: 1.12 },
            { p: [2.22, 0.02, -0.34], r: [-0.045, -0.42, -0.17], s: 1.02 },
          ];

      if (!showDetailPanel) {
        SLOTS.detail = { p: [0, 0, 0.75], r: [0.02, 0.34, -0.03], s: portrait ? 0.9 : 0.98 };
        return;
      }

      if (portrait) {
        const el = dpRef.current;
        const panelH = el && el.offsetHeight > 40 ? el.offsetHeight : dims.h * 0.44;
        const gap = dims.h * 0.035;
        const navB = dims.h * 0.1;
        const freeTop = navB;
        const freeBot = Math.max(dims.h - panelH - gap, freeTop + 130);
        const midPx = (freeTop + freeBot) / 2;
        const T13 = 0.23087;
        const camZp = 9.9;
        const zw = 0.8 * fit;
        const rootY = -(1 - fit) * 0.14;
        const yw = 0.1 + (1 - (2 * midPx) / dims.h) * T13 * (camZp - zw);
        const availW = (((freeBot - freeTop) * 0.9) / dims.h) * 2 * T13 * (camZp - zw);
        const s = clamp(availW / fit / 2.65, 0.42, 0.88);
        SLOTS.detail = { p: [0, (yw - rootY) / fit, 0.8], r: [0.02, 0.34, -0.02], s };
      } else {
        SLOTS.detail = { p: [-1.42, 0.04, 0.82], r: [0.03, 0.36, -0.02], s: 0.92 };
      }
    }

    function setTargets(b: BookInstance, slot: Slot) {
      const s = b.springs;
      s.px.t = slot.p[0];
      s.py.t = slot.p[1];
      s.pz.t = slot.p[2];
      s.rx.t = slot.r[0];
      s.ry.t = slot.r[1];
      s.rz.t = slot.r[2];
      b.slotScale = slot.s;
    }

    const EASE = {
      hold: () => 1,
      outQuad: (t: number) => 1 - (1 - t) * (1 - t),
      outQuint: (t: number) => 1 - Math.pow(1 - t, 5),
      inOutSine: (t: number) => -(Math.cos(Math.PI * t) - 1) / 2,
    };
    const LIFT = 0.36;
    const CLEAR = 4.2;

    function playY(b: BookInstance, segs: ExitSegment[]) {
      b.exit = { segs, i: 0, t: 0 };
    }
    function stepY(b: BookInstance, dt: number) {
      const ex = b.exit!;
      const s = b.springs;
      ex.t += dt;
      let seg = ex.segs[ex.i];
      while (seg && ex.t >= seg.d) {
        ex.t -= seg.d;
        s.py.v = seg.to;
        if (seg.end) seg.end();
        seg = ex.segs[++ex.i];
      }
      if (seg) s.py.v = seg.from + (seg.to - seg.from) * seg.ease(ex.t / seg.d);
      else b.exit = null;
      s.py.t = s.py.v;
      s.py.vel = 0;
    }
    function pinInPlace(b: BookInstance) {
      const s = b.springs;
      s.px.t = s.px.v;
      s.pz.t = s.pz.v;
      s.rx.t = s.rx.v;
      s.ry.t = s.ry.v;
      s.rz.t = s.rz.v;
    }
    function sendOut(b: BookInstance, i: number, delay: number) {
      const y0 = SLOTS.hero[i].p[1];
      const here = b.springs.py.v;
      const apex = y0 + LIFT;
      b.root.visible = true;
      pinInPlace(b);
      playY(b, [
        { d: delay, from: here, to: here, ease: EASE.hold },
        { d: 0.28, from: here, to: apex, ease: EASE.outQuad },
        { d: 0.85, from: apex, to: y0 - CLEAR, ease: EASE.inOutSine, end: () => { b.root.visible = false; } },
      ]);
    }
    function bringBack(b: BookInstance, i: number, delay: number) {
      const here = b.springs.py.v;
      b.root.visible = true;
      pinInPlace(b);
      playY(b, [
        { d: delay, from: here, to: here, ease: EASE.hold },
        { d: 0.95, from: here, to: SLOTS.hero[i].p[1], ease: EASE.outQuint },
      ]);
    }

    function windowIndices(start: number, total: number, count: number) {
      const arr: number[] = [];
      for (let i = 0; i < count; i++) arr.push((start + i) % total);
      return arr;
    }

    let carouselStart = 0;
    let currentWindow: number[] = windowIndices(0, N, VISIBLE);
    let carouselBusy = false;

    function rebuildHitMeshes() {
      hitMeshes.length = 0;
      currentWindow.forEach((bi) => hitMeshes.push(bookInstances[bi].hit));
    }

    function applyMode() {
      if (state.mode === 'hero' || state.mode === 'closing') {
        currentWindow.forEach((bi, i) => {
          const slot = SLOTS.hero[i];
          if (slot) setTargets(bookInstances[bi], slot);
        });
      } else if (state.selected && SLOTS.detail) {
        setTargets(state.selected, SLOTS.detail);
      }
    }

    function shiftCarousel(dir: 1 | -1) {
      if (carouselBusy || state.mode !== 'hero' || N <= VISIBLE) return;
      carouselBusy = true;
      const outgoing = currentWindow;
      carouselStart = (((carouselStart + dir) % N) + N) % N;
      const incoming = windowIndices(carouselStart, N, VISIBLE);
      const toHide = outgoing.filter((bi) => !incoming.includes(bi));

      toHide.forEach((bi) => {
        const oldIdx = outgoing.indexOf(bi);
        const slot = SLOTS.hero[oldIdx];
        const b = bookInstances[bi];
        if (slot) b.springs.px.t = slot.p[0] - dir * 6.5;
      });
      setT(() => toHide.forEach((bi) => { bookInstances[bi].root.visible = false; }), 650);

      incoming.forEach((bi, i) => {
        const slot = SLOTS.hero[i];
        if (!slot) return;
        const b = bookInstances[bi];
        const alreadyOnScreen = outgoing.includes(bi);
        b.root.visible = true;
        if (!alreadyOnScreen) {
          b.springs.px.set(slot.p[0] + dir * 6.5);
          b.springs.py.set(slot.p[1]);
          b.springs.pz.set(slot.p[2]);
          b.springs.rx.set(slot.r[0]);
          b.springs.ry.set(slot.r[1]);
          b.springs.rz.set(slot.r[2]);
          b.springs.sc.set(slot.s * 0.92);
        }
        setTargets(b, slot);
      });

      currentWindow = incoming;
      rebuildHitMeshes();
      setT(() => { carouselBusy = false; }, 680);
    }
    shiftCarouselRef.current = shiftCarousel;

    const camX = new Spring(0, 22, 8.2);
    const camY = new Spring(0.1, 22, 8.2);
    const camZ = new Spring(9.6, 22, 8.2);
    const lookX = new Spring(0, 22, 8.2);
    const lookY = new Spring(0, 22, 8.2);
    const parX = new Spring(0, 60, 10);
    const parY = new Spring(0, 60, 10);

    function camTo(mode: string) {
      if (mode === 'detail') {
        camX.t = 0;
        camZ.t = SLOTS.portrait ? 10.4 : 9.8;
        lookX.t = 0;
        lookY.t = SLOTS.portrait ? 0 : 0.06;
      } else {
        camX.t = 0;
        camZ.t = 9.6;
        lookX.t = 0;
        lookY.t = 0;
      }
    }

    const pillX = new Spring(0, 190, 23);
    const pillY = new Spring(0, 190, 23);
    let pillOn = false;
    function showPill() {
      openBtnRef.current?.classList.add('is-visible');
      pillOn = true;
    }
    function hidePill() {
      openBtnRef.current?.classList.remove('is-visible');
      pillOn = false;
    }

    function open(book: BookInstance | null) {
      if (state.mode !== 'hero' || !book) return;
      state.mode = 'opening';
      setUiMode('opening');
      state.selected = book;
      state.pillLock = null;
      state.kbIndex = -1;
      hidePill();
      book.exit = null;
      setSelectedCfg(book.cfg);
      onBookSelectRef.current?.(book.cfg);
      computeSlots();

      let out = 0;
      currentWindow.forEach((bi, i) => {
        const b = bookInstances[bi];
        if (b !== book) sendOut(b, i, out++ * 0.08);
      });

      setT(() => {
        if (state.mode !== 'opening' && state.mode !== 'detail') return;
        book.orbY = RM ? 0 : -6.2832;
        book.orbYv = RM ? 0 : 4.2;
        book.orbPhase = 'return';
        book.orbTarget = 0;
        book.orbXs.set(0);
        applyMode();
        camTo('detail');
      }, 420);

      setT(() => leaves.activate(book), 640);
      setT(() => {
        if (state.mode === 'opening') {
          currentWindow.forEach((bi) => {
            const sibling = bookInstances[bi];
            if (sibling !== book) {
              sibling.exit = null;
              sibling.root.visible = false;
            }
          });
          state.mode = 'detail';
          setUiMode('detail');
        }
      }, 880);
    }

    function close() {
      if (state.mode !== 'detail') return;
      state.mode = 'closing';
      setUiMode('closing');
      onBookSelectRef.current?.(null);
      leaves.deactivate();
      orbit.drag = false;
      const b = state.selected;
      if (b) {
        b.orbTarget = Math.round(b.orbY / 6.2832) * 6.2832 + 6.2832;
        b.orbYv = Math.max(b.orbYv, 3);
        b.orbPhase = 'return';
        b.orbXs.t = 0;
      }
      setT(() => {
        applyMode();
        camTo('hero');
        let back = 0;
        currentWindow.forEach((bi, i) => {
          const bk = bookInstances[bi];
          if (bk !== b) bringBack(bk, i, 0.72 + back++ * 0.1);
        });
      }, 220);
      setT(() => {
        if (state.mode === 'closing') {
          state.mode = 'hero';
          setUiMode('hero');
          state.selected = null;
          setSelectedCfg(null);
        }
      }, 1400);
    }

    const onCloseClick = () => close();
    const closeBtn = closeBtnRef.current;
    closeBtn?.addEventListener('click', onCloseClick);

    const ptr = {
      ndcX: 0,
      ndcY: 0,
      cx: 0,
      cy: 0,
      lastX: 0,
      lastY: 0,
      down: false,
      downX: 0,
      moved: 0,
      t0: 0,
      type: 'mouse',
      seen: false,
      id: null as number | null,
    };
    const isTouch = () => ptr.type === 'touch' || ptr.type === 'pen';
    let dragBook: BookInstance | null = null;
    let rayBook: BookInstance | null = null;
    const orbit = { drag: false, dxAcc: 0, dyAcc: 0 };
    const ray = new THREE.Raycaster();
    const rayPointer = new THREE.Vector2();
    const tmpV = new THREE.Vector3();

    const canvas = canvasEl;
    const onContextMenu = (e: Event) => e.preventDefault();
    canvas.addEventListener('contextmenu', onContextMenu);

    const onPointerLeave = () => {
      rayBook = null;
      state.pillLock = null;
      state.kbIndex = -1;
    };
    canvas.addEventListener('pointerleave', onPointerLeave);

    const localXY = (e: PointerEvent) => {
      const r = root.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };

    const onPointerMove = (e: PointerEvent) => {
      if (ptr.id !== null && e.pointerId !== ptr.id) return;
      const { x: cx, y: cy } = localXY(e);
      const dxN = (cx - ptr.lastX) / dims.w;
      const dyN = (cy - ptr.lastY) / dims.h;
      ptr.lastX = cx;
      ptr.lastY = cy;
      ptr.cx = cx;
      ptr.cy = cy;
      ptr.ndcX = (cx / dims.w) * 2 - 1;
      ptr.ndcY = -(cy / dims.h) * 2 + 1;
      ptr.type = e.pointerType || 'mouse';
      ptr.seen = true;
      if (state.mode === 'detail') leaves.push(dxN, dyN);
      if (ptr.down && dragBook) {
        ptr.moved += Math.abs(dxN * dims.w) + Math.abs(dyN * dims.h);
        dragBook.springs.drag.t = clamp(((ptr.downX - cx) / dims.w) * 3.4, 0, 1.0);
      }
      if (ptr.down && orbit.drag) {
        orbit.dxAcc += dxN;
        orbit.dyAcc += dyN;
        ptr.moved += Math.abs(dxN * dims.w) + Math.abs(dyN * dims.h);
      }
    };
    canvas.addEventListener('pointermove', onPointerMove);

    const onPointerDown = (e: PointerEvent) => {
      if (ptr.id !== null) return;
      root.focus({ preventScroll: true });
      ptr.id = e.pointerId;
      const { x: cx, y: cy } = localXY(e);
      ptr.cx = cx;
      ptr.cy = cy;
      ptr.lastX = cx;
      ptr.lastY = cy;
      ptr.ndcX = (cx / dims.w) * 2 - 1;
      ptr.ndcY = -(cy / dims.h) * 2 + 1;
      ptr.type = e.pointerType || 'mouse';
      ptr.seen = true;
      castRay();
      if (state.mode === 'hero' && rayBook) {
        ptr.down = true;
        dragBook = rayBook;
        ptr.downX = cx;
        ptr.moved = 0;
        ptr.t0 = performance.now();
        canvas.setPointerCapture(e.pointerId);
      } else if (state.mode === 'detail' && rayBook === state.selected) {
        ptr.down = true;
        orbit.drag = true;
        orbit.dxAcc = 0;
        orbit.dyAcc = 0;
        ptr.moved = 0;
        ptr.t0 = performance.now();
        canvas.setPointerCapture(e.pointerId);
      } else {
        state.pillLock = null;
        state.kbIndex = -1;
      }
    };
    canvas.addEventListener('pointerdown', onPointerDown);

    const onPointerUp = (e: PointerEvent) => {
      if (ptr.id !== null && e.pointerId !== ptr.id) return;
      ptr.id = null;
      orbit.drag = false;
      if (dragBook) {
        const slop = isTouch() ? 26 : 14;
        const limit = isTouch() ? 650 : 450;
        const wasDrag = ptr.moved > slop;
        dragBook.springs.drag.t = 0;
        if (!wasDrag && state.mode === 'hero' && performance.now() - ptr.t0 < limit) open(dragBook);
        dragBook = null;
      }
      ptr.down = false;
      if (isTouch()) rayBook = null;
    };
    window.addEventListener('pointerup', onPointerUp);

    const cancelPointer = (e?: PointerEvent) => {
      if (e && ptr.id !== null && e.pointerId !== ptr.id) return;
      ptr.id = null;
      ptr.down = false;
      orbit.drag = false;
      if (dragBook) {
        dragBook.springs.drag.t = 0;
        dragBook = null;
      }
      if (isTouch()) rayBook = null;
    };
    window.addEventListener('pointercancel', cancelPointer);
    canvas.addEventListener('lostpointercapture', cancelPointer);

    const onKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && state.mode === 'detail') {
        e.stopPropagation();
        close();
        return;
      }
      if (state.mode !== 'hero') return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        if (e.shiftKey) {
          shiftCarousel(e.key === 'ArrowRight' ? 1 : -1);
        } else {
          const d = e.key === 'ArrowRight' ? 1 : -1;
          state.kbIndex = ((state.kbIndex < 0 ? (d > 0 ? -1 : 1) : state.kbIndex) + d + VISIBLE) % VISIBLE;
          state.pillLock = null;
        }
        e.preventDefault();
      }
      if (e.key === 'Enter') {
        const kbTarget =
          state.kbIndex >= 0
            ? bookInstances[currentWindow[state.kbIndex]]
            : bookInstances[currentWindow[Math.min(1, VISIBLE - 1)]];
        const target = state.hovered || kbTarget;
        if (target) open(target);
      }
    };
    root.addEventListener('keydown', onKeydown);

    function castRay() {
      rayPointer.set(ptr.ndcX, ptr.ndcY);
      ray.setFromCamera(rayPointer, camera);
      const hits = ray.intersectObjects(hitMeshes, false);
      rayBook = hits.length > 0 ? bookByHit(hits[0].object) : null;
    }

    const timer = new THREE.Timer();
    timer.connect(document);
    const idle = RM ? 0 : 1;
    const DETAIL_OPEN_ANGLE = 0.88;
    const DETAIL_OPEN_SWAY = 0.035;

    function screenPos(b: BookInstance) {
      b.root.getWorldPosition(tmpV).project(camera);
      b.scr.x = (tmpV.x * 0.5 + 0.5) * dims.w;
      b.scr.y = (-tmpV.y * 0.5 + 0.5) * dims.h;
    }

    function tickBook(b: BookInstance, dt: number, t: number) {
      const s = b.springs;
      const isHov = state.hovered === b;
      const inDetail = state.mode === 'detail' && state.selected === b;
      const orbitActive = state.selected === b && state.mode !== 'hero';

      let activity = 0;
      if (orbitActive) {
        if (orbit.drag && inDetail) {
          const step = orbit.dxAcc * 6.5;
          orbit.dxAcc = 0;
          b.orbY += step;
          b.orbYv = clamp(b.orbYv * 0.5 + (step / Math.max(dt, 0.001)) * 0.5, -14, 14);
          b.orbXs.t = clamp(b.orbXs.t + orbit.dyAcc * 3.2, -0.55, 0.55);
          orbit.dyAcc = 0;
          b.orbPhase = 'drag';
        } else {
          b.orbXs.t = 0;
          if (b.orbPhase === 'drag') {
            if (Math.abs(b.orbYv) > 0.6) b.orbPhase = 'spin';
            else {
              b.orbPhase = 'return';
              b.orbTarget = Math.round((b.orbY + b.orbYv * 1.2) / Math.PI) * Math.PI;
            }
          }
          if (b.orbPhase === 'spin') {
            b.orbYv *= Math.exp(-0.9 * dt);
            b.orbY += b.orbYv * dt;
            if (Math.abs(b.orbYv) < 0.5) {
              b.orbPhase = 'return';
              b.orbTarget = Math.round((b.orbY + b.orbYv * 1.2) / Math.PI) * Math.PI;
            }
          } else if (b.orbPhase === 'return') {
            const acc = 16 * (b.orbTarget - b.orbY) - 8 * b.orbYv;
            b.orbYv += acc * dt;
            b.orbY += b.orbYv * dt;
            if (Math.abs(b.orbTarget - b.orbY) < 0.002 && Math.abs(b.orbYv) < 0.01) {
              b.orbY = b.orbTarget;
              b.orbYv = 0;
              b.orbPhase = 'idle';
            }
          }
        }
        const distRest = Math.abs(b.orbY - Math.round(b.orbY / 6.2832) * 6.2832);
        activity = clamp(Math.abs(b.orbYv) * 1.5 + (orbit.drag ? 1 : 0) + distRest * 2, 0, 1);
      }
      b.orbXs.update(dt);

      const coverBase = inDetail ? DETAIL_OPEN_ANGLE + Math.sin(t * 0.8 + b.phase) * DETAIL_OPEN_SWAY * idle : 0;
      const fan = orbitActive ? clamp(b.orbYv * 0.16, 0, 0.75) : 0;
      const fanB = orbitActive ? clamp(-b.orbYv * 0.16, 0, 0.75) : 0;
      const coverBBase = inDetail ? 0.2 + Math.sin(t * 0.8 + b.phase + 1.7) * 0.02 * idle : 0;

      if (isHov && ptr.seen && state.mode === 'hero') {
        const dxN = (ptr.cx - b.scr.x) / (dims.w * 0.25);
        const dyN = (b.scr.y - ptr.cy) / (dims.h * 0.3);
        s.tiltY.t = clamp(dxN * 0.28, -0.15, 0.15);
        s.tiltX.t = clamp(-dyN * 0.1, -0.09, 0.1);
        s.lift.t = 0.3;
      } else {
        s.tiltY.t = 0;
        s.tiltX.t = 0;
        s.lift.t = 0;
      }
      s.cover.t = coverBase + fan;
      s.coverB.t = coverBBase + fanB;
      s.sc.t = b.slotScale * (isHov && state.mode === 'hero' ? 1.09 : 1);

      s.px.update(dt);
      if (b.exit) stepY(b, dt);
      else s.py.update(dt);
      s.pz.update(dt);
      s.rx.update(dt);
      s.ry.update(dt);
      s.rz.update(dt);
      s.sc.update(dt);
      s.tiltX.update(dt);
      s.tiltY.update(dt);
      s.lift.update(dt);
      s.cover.update(dt);
      s.coverB.update(dt);
      s.drag.update(dt);

      b.float.position.y = Math.sin(t * 0.7 + b.phase) * 0.035 * idle;
      b.float.rotation.z = Math.sin(t * 0.9 + b.phase * 1.7) * 0.006 * idle;

      b.root.position.set(s.px.v, s.py.v, s.pz.v + s.lift.v);
      const sway = inDetail ? Math.sin(t * 0.45 + b.phase) * 0.035 * idle * (1 - activity) : 0;
      const swing = clamp(-s.px.vel * 0.12, -0.5, 0.5);
      b.root.rotation.set(s.rx.v + s.tiltX.v + b.orbXs.v, s.ry.v + s.tiltY.v + b.orbY + sway + swing, s.rz.v);
      b.root.scale.setScalar(Math.max(s.sc.v, 0.001));

      const ang = Math.max(0, s.cover.v + s.drag.v);
      const angB = Math.max(0, s.coverB.v);
      b.pivot.rotation.y = -ang;
      b.pivot.position.z = PIVOT_Z + ang * 0.022;
      b.backPivot.rotation.y = angB;
      b.backPivot.position.z = BPIVOT_Z - angB * 0.022;
      b.spine.rotation.y = -ang * 0.16 + angB * 0.16;
      b.block.scale.z = 1 - (ang + angB) * 0.05;
      b.block.position.z = BLOCK_Z - ang * 0.006 + angB * 0.006;
      for (let i = 0; i < PAGE_N; i++) {
        const fl = idle * Math.sin(t * 1.15 + b.phase + i * 0.6) * 0.006 * (1 - i / PAGE_N);
        b.pages[i].rotation.y = -(ang * b.pageF[i] + Math.max(0, fl));
      }
      for (let i = 0; i < BACK_PAGE_N; i++) b.pagesB[i].rotation.y = angB * b.pageFB[i];
    }

    let rafId = 0;
    let isInViewport = true;
    let lastFrameTime = 0;
    const frameInterval = 1000 / (lowPowerDevice ? 30 : 60);

    function animate(timestamp = performance.now()) {
      if (cancelled || !isInViewport || document.hidden) {
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(animate);
      if (timestamp - lastFrameTime < frameInterval) return;
      lastFrameTime = timestamp;
      timer.update(timestamp);
      const dt = Math.min(timer.getDelta(), 0.05);
      const t = timer.getElapsed();

      if (ptr.seen && (ptr.type === 'mouse' || ptr.down)) castRay();
      let hov: BookInstance | null = null;
      if (state.mode === 'hero') {
        const kb = state.kbIndex >= 0 ? bookInstances[currentWindow[state.kbIndex]] : null;
        hov = rayBook || state.pillLock || kb || null;
      } else if (state.mode === 'detail') {
        hov = rayBook === state.selected ? rayBook : null;
      }
      state.hovered = hov;
      canvas.style.cursor =
        state.mode === 'hero' && hov
          ? 'pointer'
          : state.mode === 'detail' && state.selected
            ? orbit.drag
              ? 'grabbing'
              : rayBook === state.selected
                ? 'grab'
                : 'default'
            : 'default';

      bookInstances.forEach((b) => screenPos(b));
      bookInstances.forEach((b) => tickBook(b, dt, t));
      leaves.update(dt, t);

      parX.t = RM ? 0 : ptr.ndcX * 0.02;
      parY.t = RM ? 0 : -ptr.ndcY * 0.012;
      bookRoot.rotation.y = parX.update(dt);
      bookRoot.rotation.x = parY.update(dt);

      camera.position.set(camX.update(dt), camY.update(dt), camZ.update(dt));
      camera.lookAt(lookX.update(dt), lookY.update(dt), 0);

      if (state.mode === 'hero' && state.hovered && ptr.seen && !isTouch() && !(ptr.down && ptr.moved > 14)) {
        const tx = ptr.cx;
        const ty = ptr.cy + 34;
        if (!pillOn) {
          pillX.set(tx);
          pillY.set(ty);
        }
        pillX.t = tx;
        pillY.t = ty;
        if (openBtnRef.current) {
          openBtnRef.current.style.left = `${pillX.update(dt)}px`;
          openBtnRef.current.style.top = `${pillY.update(dt)}px`;
        }
        if (!pillOn) showPill();
      } else {
        hidePill();
      }

      renderer.render(scene, camera);
    }

    function resumeAnimation() {
      if (!rafId && !cancelled && isInViewport && !document.hidden) animate();
    }

    function relayout() {
      if (!root) return;
      const r = root.getBoundingClientRect();
      dims.w = Math.max(1, Math.round(r.width));
      dims.h = Math.max(1, Math.round(r.height));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, lowPowerDevice ? 1 : 1.5));
      renderer.setSize(dims.w, dims.h);
      camera.aspect = dims.w / dims.h;
      camera.updateProjectionMatrix();
      computeSlots();
      applyMode();
      camTo(state.mode === 'detail' || state.mode === 'opening' ? 'detail' : 'hero');
    }

    relayout();
    currentWindow.forEach((bi, i) => {
      const b = bookInstances[bi];
      const slot = SLOTS.hero[i];
      if (!slot) return;
      const s = b.springs;
      s.px.set(slot.p[0]);
      s.py.set(slot.p[1] - 2.2);
      s.pz.set(slot.p[2]);
      s.rx.set(slot.r[0]);
      s.ry.set(slot.r[1]);
      s.rz.set(slot.r[2] + 0.25 * (i === 1 ? -1 : Math.sign(slot.p[0])));
      s.sc.set(slot.s);
      b.slotScale = slot.s;
      setT(() => setTargets(b, slot), 60 + i * 90);
    });
    bookInstances.forEach((b, idx) => {
      if (!currentWindow.includes(idx)) b.root.visible = false;
    });
    rebuildHitMeshes();
    camTo('hero');
    animate();

    const visibilityObserver = new IntersectionObserver(
      ([entry]) => {
        isInViewport = entry.isIntersecting;
        if (isInViewport) resumeAnimation();
        else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '120px' }
    );
    visibilityObserver.observe(root);

    const onVisibilityChange = () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        resumeAnimation();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const ro = new ResizeObserver(() => relayout());
    ro.observe(root);
    window.addEventListener('resize', relayout);

    return () => {
      cancelled = true;
      if (rafId) cancelAnimationFrame(rafId);
      timeouts.forEach((id) => clearTimeout(id));
      visibilityObserver.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      timer.dispose();
      ro.disconnect();
      window.removeEventListener('resize', relayout);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', cancelPointer);
      root.removeEventListener('keydown', onKeydown);
      canvas.removeEventListener('contextmenu', onContextMenu);
      canvas.removeEventListener('pointerleave', onPointerLeave);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('lostpointercapture', cancelPointer);
      closeBtn?.removeEventListener('click', onCloseClick);

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            for (const val of Object.values(m)) {
              if (val instanceof THREE.Texture) val.dispose();
            }
            m.dispose();
          });
        }
      });
      scene.environment?.dispose();
      scene.environment = null;
      renderer.dispose();
    };
  }, [books, showDetailPanel]);

  const canCarousel = showCarousel && books.length > 3;

  return (
    <div
      ref={rootRef}
      tabIndex={0}
      role="region"
      aria-label={`${heroTitle} 3D Books Showcase`}
      data-state={uiMode}
      data-theme={isDaylight ? 'light' : 'dark'}
      data-mounted={mounted ? 'true' : 'false'}
      className={className ? `bs-showcase ${className}` : 'bs-showcase'}
    >
      <div className="bs-hero-word">
        <span>{heroTitle}</span>
      </div>

      <canvas ref={canvasRef} aria-hidden="true" className="bs-canvas" />

      {showNav && (
        <nav className="bs-nav" style={{ opacity: uiMode === 'hero' ? 1 : 0 }}>
          <div className="bs-nav-title">{navTitle}</div>
          <div className="bs-nav-hint">Click any volume to inspect · Arrows shift carousel</div>
        </nav>
      )}

      {canCarousel && (
        <>
          <button
            type="button"
            aria-label="Previous projects"
            onClick={() => shiftCarouselRef.current(-1)}
            className="bs-carousel-btn bs-carousel-prev"
            style={{
              opacity: uiMode === 'hero' ? 1 : 0,
              pointerEvents: uiMode === 'hero' ? 'auto' : 'none',
            }}
          >
            <ChevronLeft />
          </button>
          <button
            type="button"
            aria-label="Next projects"
            onClick={() => shiftCarouselRef.current(1)}
            className="bs-carousel-btn bs-carousel-next"
            style={{
              opacity: uiMode === 'hero' ? 1 : 0,
              pointerEvents: uiMode === 'hero' ? 'auto' : 'none',
            }}
          >
            <ChevronRight />
          </button>
        </>
      )}

      <button ref={openBtnRef} tabIndex={-1} aria-hidden="true" className="bs-open-slip">
        Open Volume
      </button>

      <button
        ref={closeBtnRef}
        type="button"
        aria-label="Close project volume"
        className="bs-close-btn"
        style={{
          opacity: uiMode === 'detail' ? 1 : 0,
          pointerEvents: uiMode === 'detail' ? 'auto' : 'none',
        }}
      >
        &#10005;
      </button>

      {showDetailPanel && (
        <div ref={dpRef} aria-live="polite" className="bs-detail-panel">
          <h1 className="bs-detail-title bs-dp-item bs-dp-1">{selectedCfg?.title}</h1>
          <p className="bs-detail-desc bs-dp-item bs-dp-2">{selectedCfg?.desc}</p>

          <div className="bs-detail-meta bs-dp-item bs-dp-3">
            <div style={{ display: 'flex', gap: '4px' }}>
              {[0, 1, 2, 3, 4].map((i) => (
                <svg
                  key={i}
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  style={{ fill: 'var(--bs-pink)', opacity: i < (selectedCfg?.stars ?? 5) ? 1 : 0.25 }}
                >
                  <path d="M12 2.6l2.8 6 6.6.6-5 4.4 1.5 6.5L12 16.7 6.1 20.1l1.5-6.5-5-4.4 6.6-.6z" />
                </svg>
              ))}
            </div>
            <span style={{ height: '16px', width: '1px', background: 'rgba(207,215,243,0.3)' }} />
            <span style={{ fontSize: '0.84rem', color: '#98a4d6', fontWeight: 600 }}>
              {selectedCfg?.stackLabel ?? selectedCfg?.author}
            </span>
            <span style={{ marginLeft: 'auto', fontSize: '0.84rem', color: '#98a4d6', fontStyle: 'italic' }}>
              {selectedCfg?.year}
            </span>
          </div>

          <div className="bs-detail-rule bs-dp-item bs-dp-4" />

          <div className="bs-detail-actions bs-dp-item bs-dp-5">
            {selectedCfg?.liveUrl && (
              <a
                href={selectedCfg.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="bs-pill-btn bs-pill-primary"
              >
                Visit Live Site ↗
              </a>
            )}
            {selectedCfg && onOpenCaseStudy && (
              <button
                type="button"
                onClick={() => onOpenCaseStudy(selectedCfg)}
                className="bs-pill-btn bs-pill-accent"
              >
                Full Case Study
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default BooksShowcase;
