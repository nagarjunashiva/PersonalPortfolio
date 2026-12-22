import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import * as BufferGeometryUtils from 'three/addons/utils/BufferGeometryUtils.js';
import gsap from 'gsap';
import {
  AVATAR_POKE_LINES,
  COFFEE_QUOTES,
  PORTFOLIO_PROFILE,
} from '../data/portfolio';
import type {
  DebugTelemetry,
  HubId,
  RoomHoverInfo,
  ThemeMode,
} from '../types/portfolio';
import {
  createCreaseGeometry,
  createThreeBandGradientMap,
} from '../three/toonMaterials';
import {
  createCodeScreenTexture,
  createStudioEnvironmentTexture,
} from '../three/screenTextures';
import { AvatarRig } from './AvatarRig';
import { CoffeeQuoteModal } from '../components/CoffeeQuoteModal';
import { foley } from '../audio/foley';
import { downloadResumePdf } from '../utils/resume';

export interface DigitalHome3DProps {
  theme: ThemeMode;
  debugMode: boolean;
  pcPoweredOff?: boolean;
  isMobile?: boolean;
  diving: boolean;
  paused: boolean;
  reducedMotion: boolean;
  coffeeCount: number;
  onIncrementCoffee: () => number;
  onToggleTheme: () => void;
  onToggleDebug: () => void;
  onOpenBookshelf: () => void;
  onOpenMonitorShowcase: (hub: HubId) => void;
  onOpenMonitorPC: () => void;
  onOpenSkills: () => void;
  onStartHeadDive: () => void;
  onDiveComplete: () => void;
  onHoverTarget: (info: RoomHoverInfo | null) => void;
  onUpdateTelemetry: (telemetry: DebugTelemetry) => void;
}

interface CameraProxy {
  px: number;
  py: number;
  pz: number;
  tx: number;
  ty: number;
  tz: number;
  fov: number;
}

// Editorial wide framing pushing workstation subtly right so left column breathes cleanly
const REST_CAMERA: CameraProxy = {
  px: -1.16,
  py: 1.44,
  pz: 2.76,
  tx: -0.06,
  ty: 1.0,
  tz: -0.14,
  fov: 37,
};

// Portrait tablet/phone camera framing showing entire workstation + bookshelf + hanging thread in upper band
const PORTRAIT_CAMERA: CameraProxy = {
  px: 0.34,
  py: 1.80,
  pz: 6.08,
  tx: 0.32,
  ty: 0.56,
  tz: -0.24,
  fov: 54,
};

// Dive straight through the Kinetic Optical Core into BrainCanvas
const SKULL_CAMERA: CameraProxy = {
  px: -0.52,
  py: 1.15,
  pz: 0.68,
  tx: -0.56,
  ty: 1.115,
  tz: 0.06,
  fov: 26,
};

function mergeStaticBoxes(
  specs: Array<{
    size: [number, number, number];
    pos: [number, number, number];
    rot?: [number, number, number];
  }>
): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const mat = new THREE.Matrix4();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scale = new THREE.Vector3(1, 1, 1);
  const translation = new THREE.Vector3();

  for (const spec of specs) {
    const geom = new THREE.BoxGeometry(spec.size[0], spec.size[1], spec.size[2]);
    const r = spec.rot ?? [0, 0, 0];
    euler.set(r[0], r[1], r[2]);
    quat.setFromEuler(euler);
    translation.set(spec.pos[0], spec.pos[1], spec.pos[2]);
    mat.compose(translation, quat, scale);
    geom.applyMatrix4(mat);
    parts.push(geom);
  }
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  for (const g of parts) g.dispose();
  return merged;
}

/**
 * Refined frosted architectural clerestory window light gradient with slim horizon diffusion.
 */
function createArchitecturalSkyTexture(isDaylight: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (isDaylight) {
      grad.addColorStop(0, '#D7E2EE');
      grad.addColorStop(0.55, '#EBE7DC');
      grad.addColorStop(1, '#D2CBC0');
    } else {
      grad.addColorStop(0, '#090D18');
      grad.addColorStop(0.55, '#131B2E');
      grad.addColorStop(1, '#1E2538');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle soft atmospheric light orb
    const orb = ctx.createRadialGradient(360, 128, 8, 360, 128, 120);
    if (isDaylight) {
      orb.addColorStop(0, 'rgba(255, 246, 224, 0.95)');
      orb.addColorStop(1, 'rgba(255, 246, 224, 0)');
    } else {
      orb.addColorStop(0, 'rgba(130, 195, 255, 0.28)');
      orb.addColorStop(1, 'rgba(90, 200, 250, 0)');
    }
    ctx.fillStyle = orb;
    ctx.fillRect(0, 0, 512, 512);

    // Horizontal architectural louver diffusing lines
    ctx.strokeStyle = isDaylight ? 'rgba(17,19,24,0.06)' : 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 2;
    for (let y = 32; y < 512; y += 36) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

interface StudioWorldProps extends Omit<DigitalHome3DProps, 'coffeeCount' | 'onIncrementCoffee'> {
  coffeeBrewSeq: number;
  resumePullSeq: number;
  cvThreadDomRef: RefObject<HTMLDivElement | null>;
  onTriggerCoffee: () => void;
  onPullResumeThread: () => void;
  onAvatarBubble: (caption: string) => void;
}

function StudioWorld({
  paused,
  theme,
  debugMode,
  pcPoweredOff = false,
  diving,
  reducedMotion,
  coffeeBrewSeq,
  resumePullSeq,
  cvThreadDomRef,
  onTriggerCoffee,
  onPullResumeThread,
  onToggleTheme,
  onToggleDebug,
  onOpenBookshelf,
  onOpenMonitorPC,
  onStartHeadDive,
  onDiveComplete,
  onHoverTarget,
  onUpdateTelemetry,
  onAvatarBubble,
}: StudioWorldProps) {
  const isDaylight = theme === 'daylight';
  const { camera, gl, scene, invalidate, size } = useThree();
  const isPortrait = size.width < 900 || size.width < size.height * 1.02;

  const pointerNdcRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cameraProxyRef = useRef<CameraProxy>({
    ...(size.width < 900 || size.width < size.height * 1.02 ? PORTRAIT_CAMERA : REST_CAMERA),
  });
  const diveTweenRef = useRef<gsap.core.Timeline | null>(null);
  const lookTargetVec = useMemo(() => new THREE.Vector3(), []);

  const [headHovered, setHeadHovered] = useState(false);
  const [pokeStage, setPokeStage] = useState(0);
  const [bodyIgnoring, setBodyIgnoring] = useState(false);
  const ignoreTimeoutRef = useRef<number | null>(null);

  const slatsInstancedRef = useRef<THREE.InstancedMesh | null>(null);
  const keycapsInstancedRef = useRef<THREE.InstancedMesh | null>(null);
  const booksInstancedRef = useRef<THREE.InstancedMesh | null>(null);
  const coffeeCupAnimRef = useRef<THREE.Group | null>(null);
  const resumeThreadGroupRef = useRef<THREE.Group | null>(null);
  const resumeFolioRef = useRef<THREE.Group | null>(null);
  const threadProjectVec = useMemo(() => new THREE.Vector3(), []);
  const coffeePourBurstRef = useRef(0);
  const steamGroupRef = useRef<THREE.Group | null>(null);
  const [threadHovered, setThreadHovered] = useState(false);

  const timer = useMemo(() => {
    const t = new THREE.Timer();
    t.connect(document);
    return t;
  }, []);

  const gradientMap = useMemo(() => createThreeBandGradientMap(), []);
  const codeScreen = useMemo(() => createCodeScreenTexture(), []);
  const skyTextures = useMemo(
    () => ({
      night: createArchitecturalSkyTexture(false),
      day: createArchitecturalSkyTexture(true),
    }),
    []
  );
  const envTexture = useMemo(() => createStudioEnvironmentTexture(false), []);

  useEffect(() => {
    scene.environment = envTexture;
    return () => {
      if (scene.environment === envTexture) {
        scene.environment = null;
      }
      envTexture.dispose();
      skyTextures.night.dispose();
      skyTextures.day.dispose();
    };
  }, [scene, envTexture, skyTextures]);

  useEffect(() => {
    scene.environmentIntensity = isDaylight ? 0.85 : 0.92;
  }, [scene, isDaylight]);

  useEffect(() => {
    return () => {
      timer.dispose();
      gradientMap.dispose();
      codeScreen.dispose();
      if (ignoreTimeoutRef.current !== null) {
        window.clearTimeout(ignoreTimeoutRef.current);
      }
    };
  }, [timer, gradientMap, codeScreen]);

  const mergedGeoms = useMemo(() => {
    const deskArchitecture = mergeStaticBoxes([
      // Sleek beveled matte slate workstation L-top (y top = 0.765)
      { size: [2.46, 0.046, 0.96], pos: [0.14, 0.742, -0.34] },
      { size: [0.88, 0.046, 1.54], pos: [0.98, 0.742, 0.43] },
      // Mitered structural metal legs
      { size: [0.05, 0.72, 0.84], pos: [-0.96, 0.36, -0.34] },
      { size: [0.05, 0.72, 1.38], pos: [1.38, 0.36, 0.42] },
      // Rear cable management modesty tray
      { size: [2.20, 0.09, 0.05], pos: [0.16, 0.64, -0.74] },
    ]);

    const peripheralHardware = mergeStaticBoxes([
      // Primary charcoal wool desk pad
      { size: [0.94, 0.008, 0.42], pos: [0.28, 0.769, -0.02], rot: [0, -0.10, 0] },
      // Secondary stitched leather blotter on right workstation peninsula
      { size: [0.54, 0.006, 0.64], pos: [1.02, 0.768, 0.56], rot: [0, 0.04, 0] },
      // Sculpted matte aluminum pen tray & bevelled drafting ruler on right peninsula
      { size: [0.068, 0.018, 0.17], pos: [1.20, 0.778, 0.50], rot: [0, -0.14, 0] },
      { size: [0.032, 0.005, 0.26], pos: [0.89, 0.772, 0.62], rot: [0, 0.34, 0] },
      // Sleek cantilevered anodized desk tablet easel on right peninsula (replaces blocky box)
      { size: [0.22, 0.008, 0.15], pos: [1.24, 0.773, 0.28], rot: [0, -0.28, 0] },
      { size: [0.21, 0.135, 0.008], pos: [1.24, 0.835, 0.25], rot: [-0.38, -0.28, 0] },
      // Machined aluminum keyboard tray chassis
      { size: [0.44, 0.02, 0.16], pos: [0.24, 0.783, -0.02], rot: [0, -0.10, 0] },
      // Sculptural ergonomic mouse
      { size: [0.068, 0.028, 0.115], pos: [0.58, 0.787, 0.01], rot: [0, -0.16, 0] },
      // Machined rotary studio encoder dial
      { size: [0.058, 0.022, 0.058], pos: [-0.04, 0.784, 0.03] },
      // Compact tilted nearfield studio monitor speakers (decoupled isolation stands)
      { size: [0.135, 0.22, 0.16], pos: [-0.22, 0.88, -0.58], rot: [-0.08, 0.28, 0] },
      { size: [0.135, 0.22, 0.16], pos: [1.01, 0.88, -0.50], rot: [-0.08, -0.44, 0] },
    ]);

    const roomArchitecture = mergeStaticBoxes([
      { size: [10.0, 5.2, 0.16], pos: [0.2, 2.4, -1.48] }, // back wall
      { size: [0.16, 5.2, 7.6], pos: [3.2, 2.4, 0.4] }, // right wall
      // Deep architectural window mullion frame + interior display sill
      { size: [1.92, 0.06, 0.12], pos: [-1.18, 2.52, -1.36] },
      { size: [1.94, 0.055, 0.22], pos: [-1.18, 1.02, -1.31] },
      { size: [0.06, 1.54, 0.12], pos: [-2.10, 1.77, -1.36] },
      { size: [0.06, 1.54, 0.12], pos: [-0.26, 1.77, -1.36] },
      { size: [0.04, 1.48, 0.09], pos: [-1.18, 1.77, -1.36] },
      // Subtle exterior-frame architectural venetian slats inside window opening
      { size: [1.76, 0.012, 0.045], pos: [-1.18, 2.26, -1.35], rot: [-0.25, 0, 0] },
      { size: [1.76, 0.012, 0.045], pos: [-1.18, 2.04, -1.35], rot: [-0.25, 0, 0] },
      { size: [1.76, 0.012, 0.045], pos: [-1.18, 1.82, -1.35], rot: [-0.25, 0, 0] },
      { size: [1.76, 0.012, 0.045], pos: [-1.18, 1.60, -1.35], rot: [-0.25, 0, 0] },
      { size: [1.76, 0.012, 0.045], pos: [-1.18, 1.38, -1.35], rot: [-0.25, 0, 0] },
      // Shadow-line recessed baseboard
      { size: [10.0, 0.10, 0.04], pos: [0.2, 0.05, -1.39] },
    ]);

    const roomFloor = new THREE.BoxGeometry(10.0, 0.12, 7.6);
    roomFloor.translate(0.2, -0.06, 0.4);

    // Floating elevated architectural monograph shelf unit (clear above SFF workstation)
    const bookshelfFrame = mergeStaticBoxes([
      { size: [0.96, 0.036, 0.34], pos: [1.74, 1.68, -1.24] },
      { size: [0.96, 0.036, 0.34], pos: [1.74, 1.14, -1.24] },
      { size: [0.038, 1.24, 0.34], pos: [1.28, 1.41, -1.24] },
      { size: [0.038, 1.24, 0.34], pos: [2.20, 1.41, -1.24] },
    ]);

    // Physical hanging silk vermilion bookmark cord draping visibly below lower shelf lip
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.04, -0.04),
      new THREE.Vector3(0, 0.0, 0.055),
      new THREE.Vector3(0, -0.09, 0.09),
      new THREE.Vector3(0.004, -0.21, 0.098),
      new THREE.Vector3(0.006, -0.32, 0.104),
    ]);
    const resumeThreadGeo = new THREE.TubeGeometry(ribbonCurve, 24, 0.0048, 8, false);

    const deskEdges = createCreaseGeometry(deskArchitecture, 26);

    return {
      deskArchitecture,
      peripheralHardware,
      roomArchitecture,
      roomFloor,
      bookshelfFrame,
      resumeThreadGeo,
      deskEdges,
    };
  }, []);

  useEffect(() => {
    return () => {
      Object.values(mergedGeoms).forEach((g) => g.dispose());
    };
  }, [mergedGeoms]);

  // Populate 34 vertical walnut acoustic timber slats (1 InstancedMesh draw call)
  useEffect(() => {
    const slats = slatsInstancedRef.current;
    if (!slats) return;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 34; i++) {
      const x = -0.18 + i * 0.095;
      dummy.position.set(x, 1.9, -1.38);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(0.042, 3.6, 0.045);
      dummy.updateMatrix();
      slats.setMatrixAt(i, dummy.matrix);
    }
    slats.instanceMatrix.needsUpdate = true;
  }, []);

  // Populate 60 tactile machined mechanical keycaps (1 InstancedMesh draw call)
  useEffect(() => {
    const keys = keycapsInstancedRef.current;
    if (!keys) return;
    const dummy = new THREE.Object3D();
    const rotY = -0.10;
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const originX = 0.24;
    const originY = 0.799;
    const originZ = -0.02;

    const accent = new THREE.Color(isDaylight ? '#D93616' : '#FF4B2B');
    const darkKey = new THREE.Color(isDaylight ? '#323642' : '#1E212B');
    const lightKey = new THREE.Color(isDaylight ? '#F3F0E8' : '#D9D6CE');

    let idx = 0;
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 15; col++) {
        const lx = -0.182 + col * 0.026;
        const lz = -0.046 + row * 0.029;
        const wx = originX + lx * cosY + lz * sinY;
        const wz = originZ - lx * sinY + lz * cosY;

        dummy.position.set(wx, originY, wz);
        dummy.rotation.set(0, rotY, 0);
        dummy.scale.set(0.021, 0.011, 0.021);
        dummy.updateMatrix();
        keys.setMatrixAt(idx, dummy.matrix);

        if (row === 0 && col === 0) {
          keys.setColorAt(idx, accent); // anodized ESC cap
        } else if (row === 3 && col >= 4 && col <= 9) {
          keys.setColorAt(idx, lightKey); // clean spacebar row
        } else {
          keys.setColorAt(idx, darkKey);
        }
        idx++;
      }
    }
    keys.instanceMatrix.needsUpdate = true;
    if (keys.instanceColor) keys.instanceColor.needsUpdate = true;
  }, [isDaylight]);

  // Curated architectural hardcover volumes on shelf (slots paired beside Hero Resume Folio)
  useEffect(() => {
    const books = booksInstancedRef.current;
    if (!books) return;
    const dummy = new THREE.Object3D();
    const palette = ['#232732', '#333846', '#DDD6C8', '#988F82', '#171A22', '#A84432'];
    const color = new THREE.Color();

    // Lower shelf (left set x=1.39..1.58, Hero Resume Folio sits clear at x=1.70, right set x=1.82..1.90) + Upper shelf
    const specs: Array<{ pos: [number, number, number]; rotZ?: number; size: [number, number, number]; col: number }> = [
      { pos: [1.39, 1.28, -1.23], size: [0.048, 0.25, 0.22], col: 0 },
      { pos: [1.45, 1.295, -1.22], size: [0.052, 0.28, 0.22], col: 1 },
      { pos: [1.515, 1.27, -1.24], size: [0.044, 0.23, 0.21], col: 2 },
      { pos: [1.58, 1.285, -1.23], size: [0.056, 0.26, 0.22], col: 4 },
      { pos: [1.815, 1.275, -1.23], size: [0.046, 0.24, 0.21], col: 5 },
      { pos: [1.89, 1.285, -1.22], rotZ: 0.11, size: [0.048, 0.26, 0.22], col: 3 },
      // Upper shelf vertical set
      { pos: [1.41, 1.835, -1.23], size: [0.052, 0.28, 0.22], col: 4 },
      { pos: [1.48, 1.825, -1.22], size: [0.046, 0.26, 0.21], col: 2 },
      { pos: [1.55, 1.84, -1.23], size: [0.056, 0.29, 0.22], col: 0 },
      { pos: [1.63, 1.815, -1.24], size: [0.044, 0.24, 0.21], col: 5 },
      // Upper-right horizontal stacked coffee-table monographs
      { pos: [1.94, 1.725, -1.22], rotZ: Math.PI / 2, size: [0.042, 0.26, 0.21], col: 1 },
      { pos: [1.93, 1.768, -1.22], rotZ: Math.PI / 2, size: [0.036, 0.24, 0.20], col: 2 },
    ];

    specs.forEach((sp, i) => {
      dummy.position.set(sp.pos[0], sp.pos[1], sp.pos[2]);
      dummy.rotation.set(0, 0, sp.rotZ ?? 0);
      dummy.scale.set(sp.size[0], sp.size[1], sp.size[2]);
      dummy.updateMatrix();
      books.setMatrixAt(i, dummy.matrix);
      color.set(palette[sp.col % palette.length]);
      books.setColorAt(i, color);
    });
    books.instanceMatrix.needsUpdate = true;
    if (books.instanceColor) books.instanceColor.needsUpdate = true;
  }, []);

  const accentHex = isDaylight ? '#0E63E5' : '#5AC8FA';
  const vermilionHex = isDaylight ? '#D93616' : '#FF4B2B';

  const mats = useMemo(() => {
    const wall = new THREE.MeshStandardMaterial({
      color: '#0E1117',
      roughness: 0.9,
      metalness: 0.04,
    });
    const slats = new THREE.MeshStandardMaterial({
      color: '#2F241D',
      roughness: 0.66,
      metalness: 0.08,
    });
    const floor = new THREE.MeshStandardMaterial({
      color: '#0A0C11',
      roughness: 0.82,
      metalness: 0.08,
    });
    const rug = new THREE.MeshStandardMaterial({
      color: '#13161E',
      roughness: 0.94,
      metalness: 0.02,
    });
    const desk = new THREE.MeshStandardMaterial({
      color: '#1D2029',
      roughness: 0.40,
      metalness: 0.30,
    });
    const hardware = new THREE.MeshStandardMaterial({
      color: '#151820',
      roughness: 0.48,
      metalness: 0.38,
    });
    const brushedMetal = new THREE.MeshStandardMaterial({
      color: '#343A47',
      roughness: 0.26,
      metalness: 0.86,
    });
    const speakerRing = new THREE.MeshStandardMaterial({
      color: '#3A4150',
      roughness: 0.35,
      metalness: 0.65,
    });
    const copperAccent = new THREE.MeshStandardMaterial({
      color: '#B87333',
      roughness: 0.32,
      metalness: 0.82,
    });
    const folioPaper = new THREE.MeshStandardMaterial({
      color: '#EAE3D4',
      roughness: 0.72,
      metalness: 0.04,
    });
    const resumeThreadMat = new THREE.MeshStandardMaterial({
      color: '#FF4B2B',
      emissive: '#FF4B2B',
      emissiveIntensity: 0.22,
      roughness: 0.45,
      metalness: 0.1,
    });
    const ceramic = new THREE.MeshStandardMaterial({
      color: '#E7E4DC',
      roughness: 0.34,
      metalness: 0.06,
    });
    const instancedBook = new THREE.MeshStandardMaterial({
      roughness: 0.72,
      metalness: 0.05,
    });
    const instancedKeycaps = new THREE.MeshStandardMaterial({
      roughness: 0.45,
      metalness: 0.25,
    });
    const crease = new THREE.LineBasicMaterial({
      color: '#2B303C',
      transparent: true,
      opacity: 0.35,
    });
    const screenCodeMat = new THREE.MeshBasicMaterial({
      map: codeScreen.texture,
    });
    const windowSkyMat = new THREE.MeshBasicMaterial();

    return {
      wall,
      slats,
      floor,
      rug,
      desk,
      hardware,
      brushedMetal,
      speakerRing,
      copperAccent,
      folioPaper,
      resumeThreadMat,
      ceramic,
      instancedBook,
      instancedKeycaps,
      crease,
      screenCodeMat,
      windowSkyMat,
    };
  }, [codeScreen.texture]);

  // Update colors & wireframe in-place so theme swaps never stall WebGL with PMREM recompiles
  useEffect(() => {
    mats.wall.color.set(isDaylight ? '#EFECE3' : '#0E1117');
    mats.slats.color.set(isDaylight ? '#B69676' : '#2F241D');
    mats.floor.color.set(isDaylight ? '#E2DDD1' : '#0A0C11');
    mats.rug.color.set(isDaylight ? '#D6D0C2' : '#13161E');
    mats.desk.color.set(isDaylight ? '#E4DFD4' : '#1D2029');
    mats.hardware.color.set(isDaylight ? '#2A2E38' : '#151820');
    mats.brushedMetal.color.set(isDaylight ? '#C4C0B7' : '#343A47');
    mats.speakerRing.color.set(isDaylight ? '#9EA4B0' : '#3A4150');
    mats.copperAccent.color.set(isDaylight ? '#A86227' : '#C47D3E');
    mats.folioPaper.color.set(isDaylight ? '#FAF7F0' : '#EAE3D4');
    mats.resumeThreadMat.color.set(vermilionHex);
    mats.resumeThreadMat.emissive.set(vermilionHex);
    mats.resumeThreadMat.emissiveIntensity = threadHovered ? 0.65 : 0.22;
    mats.ceramic.color.set(isDaylight ? '#FAF8F4' : '#E7E4DC');
    mats.crease.color.set(isDaylight ? '#111318' : '#2B303C');
    mats.crease.opacity = debugMode ? 0.85 : 0.35;
    mats.windowSkyMat.map = isDaylight ? skyTextures.day : skyTextures.night;
    mats.windowSkyMat.needsUpdate = true;

    const wfTargets = [
      mats.wall,
      mats.slats,
      mats.floor,
      mats.rug,
      mats.desk,
      mats.hardware,
      mats.brushedMetal,
      mats.speakerRing,
      mats.copperAccent,
      mats.folioPaper,
      mats.resumeThreadMat,
      mats.ceramic,
      mats.instancedBook,
      mats.instancedKeycaps,
      mats.screenCodeMat,
      mats.windowSkyMat,
    ];
    for (const mat of wfTargets) {
      mat.wireframe = debugMode;
    }
  }, [mats, isDaylight, accentHex, vermilionHex, threadHovered, debugMode]);

  useEffect(() => {
    return () => {
      Object.values(mats).forEach((m) => m.dispose());
    };
  }, [mats]);

  useEffect(() => {
    diveTweenRef.current?.kill();

    let safetyTimer: number | null = null;

    if (diving) {
      foley.playZoomWhoosh(false);
      if (reducedMotion) {
        Object.assign(cameraProxyRef.current, SKULL_CAMERA);
        onDiveComplete();
        return;
      }
      let completed = false;
      const finishDive = () => {
        if (completed) return;
        completed = true;
        if (safetyTimer !== null) window.clearTimeout(safetyTimer);
        onDiveComplete();
      };
      const tl = gsap.timeline({ onComplete: finishDive });
      tl.to(cameraProxyRef.current, {
        ...SKULL_CAMERA,
        duration: 0.85,
        ease: 'power4.inOut',
      });
      // Guarantee crisp completion even if WebGL runs under low-FPS / software rasterization
      safetyTimer = window.setTimeout(finishDive, 1200);
      diveTweenRef.current = tl;
    } else {
      const targetRest = isPortrait ? PORTRAIT_CAMERA : REST_CAMERA;
      const tl = gsap.timeline();
      tl.to(cameraProxyRef.current, {
        ...targetRest,
        duration: reducedMotion ? 0.15 : 0.65,
        ease: 'power3.out',
      });
      diveTweenRef.current = tl;
    }

    return () => {
      diveTweenRef.current?.kill();
      if (safetyTimer !== null) window.clearTimeout(safetyTimer);
    };
  }, [diving, reducedMotion, onDiveComplete, isPortrait]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      pointerNdcRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerNdcRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  const handleHover = useCallback(
    (info: RoomHoverInfo | null) => {
      setHeadHovered(info?.target === 'head');
      onHoverTarget(info);
    },
    [onHoverTarget]
  );

  useEffect(() => {
    if (!paused) return;
    setHeadHovered(false);
    onHoverTarget(null);
    invalidate();
    const raf = window.requestAnimationFrame(() => invalidate());
    return () => window.cancelAnimationFrame(raf);
  }, [paused, invalidate, onHoverTarget]);

  const handleBodyPoke = useCallback(() => {
    const nextStage = (pokeStage % 3) + 1;
    setPokeStage(nextStage);
    foley.playMechanicalClick();
    onAvatarBubble(AVATAR_POKE_LINES[nextStage - 1]);

    if (nextStage === 3) {
      setBodyIgnoring(true);
      if (ignoreTimeoutRef.current !== null) {
        window.clearTimeout(ignoreTimeoutRef.current);
      }
      ignoreTimeoutRef.current = window.setTimeout(() => {
        setBodyIgnoring(false);
        ignoreTimeoutRef.current = null;
      }, 6000);
    }
  }, [pokeStage, onAvatarBubble]);

  const handleCoffeeClick = useCallback(() => {
    onTriggerCoffee();
  }, [onTriggerCoffee]);

  useEffect(() => {
    if (coffeeBrewSeq === 0 || !coffeeCupAnimRef.current) return;
    coffeePourBurstRef.current = 1;
    if (reducedMotion) return;

    const cup = coffeeCupAnimRef.current;
    gsap.killTweensOf(cup.position);
    gsap.killTweensOf(cup.rotation);
    gsap.killTweensOf(cup.scale);

    const tl = gsap.timeline();
    tl.to(cup.position, { y: 0.145, duration: 0.24, ease: 'power3.out' }, 0)
      .to(cup.rotation, { z: -0.34, x: 0.14, y: 0.28, duration: 0.28, ease: 'power3.out' }, 0)
      .to(cup.scale, { x: 1.07, y: 1.07, z: 1.07, duration: 0.22, ease: 'power2.out' }, 0)
      .to(cup.position, { y: 0, duration: 0.56, ease: 'bounce.out' }, 0.36)
      .to(cup.rotation, { z: 0, x: 0, y: 0, duration: 0.52, ease: 'elastic.out(1, 0.55)' }, 0.34)
      .to(cup.scale, { x: 1, y: 1, z: 1, duration: 0.42, ease: 'power2.out' }, 0.36);

    return () => {
      tl.kill();
    };
  }, [coffeeBrewSeq, reducedMotion]);

  useEffect(() => {
    if (resumePullSeq === 0 || !resumeThreadGroupRef.current || reducedMotion) return;
    const thread = resumeThreadGroupRef.current;
    gsap.killTweensOf(thread.position);
    const tl = gsap.timeline();
    tl.to(thread.position, { y: 1.11, duration: 0.16, ease: 'power3.out' })
      .to(thread.position, { y: 1.155, duration: 0.48, ease: 'elastic.out(1, 0.45)' });

    if (resumeFolioRef.current) {
      gsap.killTweensOf(resumeFolioRef.current.rotation);
      gsap.timeline()
        .to(resumeFolioRef.current.rotation, { x: 0.08, duration: 0.16, ease: 'power2.out' })
        .to(resumeFolioRef.current.rotation, { x: 0, duration: 0.42, ease: 'power2.out' });
    }
    return () => {
      tl.kill();
    };
  }, [resumePullSeq, reducedMotion]);

  const fpsAccumulator = useRef({ frames: 0, time: 0, lastTick12: -1 });

  useEffect(() => {
    codeScreen.update(Math.max(0, fpsAccumulator.current.lastTick12), isDaylight, !pcPoweredOff);
    invalidate();
  }, [codeScreen, isDaylight, pcPoweredOff, invalidate]);

  useFrame((_, rawDelta) => {
    timer.update();
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = timer.getElapsed();

    const acc = fpsAccumulator.current;
    acc.frames += 1;
    acc.time += delta;

    const tick12 = Math.floor(elapsed * 12);
    if (tick12 !== acc.lastTick12) {
      acc.lastTick12 = tick12;
      codeScreen.update(tick12, isDaylight, !pcPoweredOff);
    }

    coffeePourBurstRef.current = Math.max(0, coffeePourBurstRef.current - delta * 0.55);
    if (steamGroupRef.current && !reducedMotion) {
      const burst = coffeePourBurstRef.current;
      const speedBoost = 1 + burst * 1.4;
      const liftRange = 0.24 + burst * 0.17;
      const count = steamGroupRef.current.children.length;
      steamGroupRef.current.children.forEach((puff, i) => {
        const phase = ((elapsed * 0.48 * speedBoost + i / count) % 1 + 1) % 1;
        puff.position.y = 0.89 + phase * liftRange;
        puff.position.x = -0.16 + Math.sin(phase * Math.PI * 2 + i * 1.3) * (0.015 + burst * 0.012);
        puff.position.z = 0.18 + Math.cos(phase * Math.PI * 2 + i * 0.9) * (0.008 + burst * 0.008);
        const envelope = Math.sin(phase * Math.PI);
        puff.scale.setScalar((0.45 + burst * 0.42) * envelope);
      });
    }

    if (acc.time >= 0.35) {
      const fps = Math.round(acc.frames / acc.time);
      acc.frames = 0;
      acc.time = 0;
      if (debugMode) {
        onUpdateTelemetry({
          fps,
          drawCalls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          geometries: gl.info.memory.geometries,
          textures: gl.info.memory.textures,
          cursorNdcX: pointerNdcRef.current.x,
          cursorNdcY: pointerNdcRef.current.y,
        });
      }
    }

    const proxy = cameraProxyRef.current;
    const parallaxScale = diving || reducedMotion || isPortrait ? 0 : 1;
    const targetCamX = proxy.px + pointerNdcRef.current.x * 0.11 * parallaxScale;
    const targetCamY = proxy.py + pointerNdcRef.current.y * 0.06 * parallaxScale;

    camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamX, 8, delta);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamY, 8, delta);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, proxy.pz, 10, delta);

    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - proxy.fov) > 0.05) {
      camera.fov = THREE.MathUtils.damp(camera.fov, proxy.fov, 10, delta);
      camera.updateProjectionMatrix();
    }

    lookTargetVec.set(proxy.tx, proxy.ty, proxy.tz);
    camera.lookAt(lookTargetVec);

    // Subtle sway + 60fps screen-space projection for hanging Bookshelf Resume Bookmark Thread pill
    if (resumeThreadGroupRef.current && !reducedMotion) {
      resumeThreadGroupRef.current.rotation.z =
        Math.sin(elapsed * 1.15) * (threadHovered ? 0.036 : 0.018);
    }

    const domAnchor = cvThreadDomRef.current;
    if (domAnchor) {
      threadProjectVec.set(1.706, 0.815, -1.026);
      threadProjectVec.project(camera);
      const visible = !paused && !diving && threadProjectVec.z <= 1;
      if (visible) {
        const rawX = (threadProjectVec.x * 0.5 + 0.5) * size.width;
        const rawY = (-threadProjectVec.y * 0.5 + 0.5) * size.height;
        const isNarrow = size.width < 640;
        const measuredW = domAnchor.offsetWidth || (isNarrow ? 126 : 156);
        const safeX = Math.max(14, Math.min(size.width - measuredW - 14, rawX - measuredW * 0.35));
        const safeY = isNarrow
          ? Math.max(128, Math.min(size.height - 250, rawY + 14))
          : Math.max(88, Math.min(size.height - 70, rawY + 10));
        domAnchor.style.transform = `translate3d(${safeX.toFixed(1)}px, ${safeY.toFixed(1)}px, 0)`;
        domAnchor.style.opacity = '1';
      } else {
        domAnchor.style.opacity = '0';
      }
    }
  });

  return (
    <>
      <color attach="background" args={[isDaylight ? '#ECE8DF' : '#08090D']} />
      <fog attach="fog" args={[isDaylight ? '#ECE8DF' : '#08090D', 5.2, 12.5]} />

      {/* Crisp Atmospheric Fill + Architectural Chiaroscuro Key Rig */}
      <ambientLight intensity={isDaylight ? 0.58 : 0.06} />
      <hemisphereLight
        intensity={isDaylight ? 1.25 : 0.55}
        color={isDaylight ? '#FFF8EE' : '#9EB6E0'}
        groundColor={isDaylight ? '#CEC7B8' : '#141720'}
      />
      <directionalLight
        castShadow
        position={isDaylight ? [2.8, 4.6, 2.8] : [-2.2, 3.8, 2.2]}
        intensity={isDaylight ? 2.15 : 1.35}
        color={isDaylight ? '#FFF4E2' : '#B7D4F5'}
        shadow-mapSize={[512, 512]}
        shadow-bias={-0.0004}
        shadow-camera-left={-2.8}
        shadow-camera-right={2.8}
        shadow-camera-top={2.8}
        shadow-camera-bottom={-2.8}
      />
      {/* Desk Lamp Warm Tungsten Pool */}
      <pointLight
        position={[-0.52, 1.24, -0.38]}
        intensity={isDaylight ? 0.7 : 2.8}
        distance={3.6}
        color={isDaylight ? '#FFEAD0' : '#FFB088'}
      />
      {/* Display Cool Optical Reflection */}
      <pointLight
        position={[0.46, 1.2, -0.18]}
        intensity={pcPoweredOff ? 0 : isDaylight ? 0.3 : 1.2}
        distance={3.2}
        color={accentHex}
      />
      {/* Warm Gallery Accent Wash illuminating Bookshelf & Hanging Resume Bookmark */}
      <pointLight
        position={[1.72, 1.62, -0.94]}
        intensity={isDaylight ? 0.45 : 1.1}
        distance={2.8}
        color="#FFE2BE"
      />

      {/* Floor & Matte Studio Carpet */}
      <mesh geometry={mergedGeoms.roomFloor} material={mats.floor} receiveShadow />
      <mesh position={[0.25, 0.005, 0.05]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={mats.rug}>
        <planeGeometry args={[2.8, 2.1]} />
      </mesh>

      {/* Back Wall + 34 Acoustic Timber Slats */}
      <mesh geometry={mergedGeoms.roomArchitecture} material={mats.wall} receiveShadow />
      <instancedMesh
        ref={slatsInstancedRef}
        args={[undefined, undefined, 34]}
        material={mats.slats}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>

      {/* Clerestory Diffused Architectural Window (Toggles Midnight <-> Daylight) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onToggleTheme();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleHover({
            target: 'window',
            label: '[ LIGHTING MODE ]',
            hint: isDaylight ? 'SWITCH TO MIDNIGHT ATELIER' : 'SWITCH TO DAYLIGHT STUDIO',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => handleHover(null)}
      >
        <mesh position={[-1.18, 1.77, -1.39]} material={mats.windowSkyMat}>
          <planeGeometry args={[1.82, 1.48]} />
        </mesh>
      </group>

      {/* Workstation Desk + Peripherals + 60 Instanced Keycaps */}
      <mesh geometry={mergedGeoms.deskArchitecture} material={mats.desk} castShadow receiveShadow />
      <mesh geometry={mergedGeoms.peripheralHardware} material={mats.hardware} castShadow receiveShadow />
      <lineSegments geometry={mergedGeoms.deskEdges} material={mats.crease} />
      <instancedMesh
        ref={keycapsInstancedRef}
        args={[undefined, undefined, 60]}
        material={mats.instancedKeycaps}
        castShadow
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>

      {/* Tilted Satin Studio Monitor Speakers (No bright glowing rings) */}
      <mesh position={[-0.22, 0.895, -0.54]} rotation={[-0.08, 0.28, 0]} material={mats.speakerRing}>
        <torusGeometry args={[0.036, 0.004, 10, 28]} />
      </mesh>
      <mesh position={[-0.22, 0.895, -0.535]} rotation={[Math.PI / 2 - 0.08, 0, -0.28]} material={mats.brushedMetal}>
        <cylinderGeometry args={[0.012, 0.012, 0.008, 16]} />
      </mesh>
      <mesh position={[0.985, 0.895, -0.455]} rotation={[-0.08, -0.44, 0]} material={mats.speakerRing}>
        <torusGeometry args={[0.036, 0.004, 10, 28]} />
      </mesh>
      <mesh position={[0.985, 0.895, -0.45]} rotation={[Math.PI / 2 - 0.08, 0, 0.44]} material={mats.brushedMetal}>
        <cylinderGeometry args={[0.012, 0.012, 0.008, 16]} />
      </mesh>

      {/* Primary Windows 11 PC Widescreen Monitor (Opens Workstation OS, 3D Project Books & 2 Games) */}
      <group position={[0.42, 1.15, -0.44]} rotation={[0, -0.07, 0]}>
        {/* Ergonomic anodized VESA column & beveled foot */}
        <mesh position={[0, -0.24, -0.055]} material={mats.brushedMetal} castShadow>
          <boxGeometry args={[0.072, 0.30, 0.044]} />
        </mesh>
        <mesh position={[0, -0.376, -0.005]} material={mats.brushedMetal} castShadow>
          <boxGeometry args={[0.36, 0.014, 0.21]} />
        </mesh>
        <group
          onClick={(e) => {
            e.stopPropagation();
            foley.playComicPop();
            onOpenMonitorPC();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            handleHover({
              target: 'monitor',
              label: pcPoweredOff ? '[ WINDOWS 11 PC · OFF ]' : '[ WINDOWS 11 PC ]',
              hint: pcPoweredOff ? 'CLICK TO BOOT & LOAD WORKSTATION' : 'OPEN WINDOWS 11 HOME DESKTOP',
              screenX: e.clientX,
              screenY: e.clientY,
            });
          }}
          onPointerOut={() => handleHover(null)}
        >
          {/* Outer monitor bezel chassis */}
          <mesh material={mats.hardware} castShadow>
            <boxGeometry args={[1.18, 0.65, 0.032]} />
          </mesh>
          {/* Raised brushed metallic bottom chin bezel */}
          <mesh position={[0, -0.305, 0.012]} material={mats.brushedMetal}>
            <boxGeometry args={[1.18, 0.038, 0.016]} />
          </mesh>
          {/* Centered Windows 4-pane blue LED emblem on monitor chin */}
          <mesh position={[-0.006, -0.299, 0.022]}>
            <planeGeometry args={[0.009, 0.009]} />
            <meshBasicMaterial color={pcPoweredOff ? '#1F242D' : '#38BDF8'} />
          </mesh>
          <mesh position={[0.006, -0.299, 0.022]}>
            <planeGeometry args={[0.009, 0.009]} />
            <meshBasicMaterial color={pcPoweredOff ? '#1F242D' : '#38BDF8'} />
          </mesh>
          <mesh position={[-0.006, -0.311, 0.022]}>
            <planeGeometry args={[0.009, 0.009]} />
            <meshBasicMaterial color={pcPoweredOff ? '#181C24' : '#0284C7'} />
          </mesh>
          <mesh position={[0.006, -0.311, 0.022]}>
            <planeGeometry args={[0.009, 0.009]} />
            <meshBasicMaterial color={pcPoweredOff ? '#181C24' : '#0284C7'} />
          </mesh>
          {/* Right-corner subtle monitor power status LED */}
          <mesh position={[0.45, -0.305, 0.022]}>
            <sphereGeometry args={[0.006, 10, 10]} />
            <meshBasicMaterial color={pcPoweredOff ? '#F59E0B' : '#22C55E'} />
          </mesh>
          {/* Top clip-on HD Webcam bar */}
          <mesh position={[0, 0.338, 0.008]} material={mats.hardware} castShadow>
            <boxGeometry args={[0.14, 0.024, 0.036]} />
          </mesh>
          <mesh position={[0, 0.338, 0.028]}>
            <cylinderGeometry args={[0.007, 0.007, 0.006, 12]} />
            <meshBasicMaterial color={pcPoweredOff ? '#1E232C' : '#38BDF8'} />
          </mesh>
          {/* Active 16:9 Windows 11 Display Plane */}
          <mesh position={[0, 0.015, 0.018]} material={mats.screenCodeMat}>
            <planeGeometry args={[1.12, 0.575]} />
          </mesh>
        </group>

        {/* Precision Debug CAD Wireframe Button on Chin Right Edge */}
        <mesh
          position={[0.53, -0.305, 0.024]}
          onClick={(e) => {
            e.stopPropagation();
            onToggleDebug();
          }}
          onPointerOver={(e) => {
            e.stopPropagation();
            handleHover({
              target: 'debug-sticker',
              label: '[ CAD TELEMETRY ]',
              hint: debugMode ? 'EXIT WIREFRAME VIEW' : 'INSPECT GEOMETRY & FPS',
              screenX: e.clientX,
              screenY: e.clientY,
            });
          }}
          onPointerOut={() => handleHover(null)}
        >
          <boxGeometry args={[0.082, 0.024, 0.012]} />
          <meshBasicMaterial color={debugMode ? accentHex : vermilionHex} />
        </mesh>
      </group>

      {/* Precision SFF Anodized Aluminum & Smoked Glass Workstation Tower */}
      <group
        position={[1.18, 0.768, -0.14]}
        rotation={[0, -0.34, 0]}
        onClick={(e) => {
          e.stopPropagation();
          foley.playComicPop();
          onOpenMonitorPC();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleHover({
            target: 'monitor',
            label: pcPoweredOff ? '[ WORKSTATION SFF · OFF ]' : '[ WORKSTATION SFF-01 ]',
            hint: pcPoweredOff ? 'CLICK TO BOOT & LOAD WINDOWS 11' : 'OPEN WINDOWS 11 DESKTOP & BUILDS',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => handleHover(null)}
      >
        {/* 4 Machined Cylindrical Aluminum Isolation Feet */}
        {([-0.056, 0.056] as const).flatMap((fx) =>
          ([-0.125, 0.125] as const).map((fz) => (
            <mesh key={`foot-${fx}-${fz}`} position={[fx, 0.008, fz]} material={mats.brushedMetal} castShadow>
              <cylinderGeometry args={[0.014, 0.016, 0.016, 18]} />
            </mesh>
          ))
        )}
        {/* Main Matte Anodized SFF Unibody Chassis */}
        <mesh position={[0, 0.168, 0]} material={mats.hardware} castShadow receiveShadow>
          <boxGeometry args={[0.155, 0.305, 0.32]} />
        </mesh>
        {/* Mitered Brushed Aluminum Top Cap & Dark Exhaust Plate */}
        <mesh position={[0, 0.324, 0]} material={mats.brushedMetal} castShadow>
          <boxGeometry args={[0.158, 0.009, 0.324]} />
        </mesh>
        <mesh position={[0, 0.329, -0.01]} material={mats.hardware}>
          <boxGeometry args={[0.112, 0.003, 0.245]} />
        </mesh>
        {/* Vertical Brushed Titanium Front Fascia Perimeter Frame */}
        <mesh position={[0, 0.168, 0.157]} material={mats.brushedMetal}>
          <boxGeometry args={[0.158, 0.308, 0.011]} />
        </mesh>
        <mesh position={[0, 0.205, 0.163]} material={mats.hardware}>
          <boxGeometry args={[0.132, 0.205, 0.004]} />
        </mesh>
        {/* 9 CNC-Machined Horizontal Intake Louver Blades (zero neon circles) */}
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((row) => (
          <mesh key={`louver-${row}`} position={[0, 0.125 + row * 0.02, 0.166]} material={mats.brushedMetal}>
            <boxGeometry args={[0.122, 0.005, 0.006]} />
          </mesh>
        ))}
        {/* Tactile Machined Power Button + Pinpoint Status LED & USB-C Port */}
        <mesh position={[-0.042, 0.068, 0.165]} rotation={[Math.PI / 2, 0, 0]} material={mats.hardware}>
          <cylinderGeometry args={[0.011, 0.011, 0.004, 18]} />
        </mesh>
        <mesh position={[-0.042, 0.068, 0.168]}>
          <sphereGeometry args={[0.0026, 8, 8]} />
          <meshBasicMaterial color={pcPoweredOff ? '#B45309' : accentHex} />
        </mesh>
        <mesh position={[0.018, 0.068, 0.165]} material={mats.hardware}>
          <boxGeometry args={[0.018, 0.005, 0.004]} />
        </mesh>
        {/* Smoked Glass Left Window Cavity with Internal GPU & Copper Heatpipe */}
        <mesh position={[-0.079, 0.172, 0]} material={mats.brushedMetal}>
          <boxGeometry args={[0.005, 0.245, 0.25]} />
        </mesh>
        <mesh position={[-0.083, 0.155, -0.005]} material={mats.brushedMetal}>
          <boxGeometry args={[0.004, 0.026, 0.21]} />
        </mesh>
        <mesh position={[-0.084, 0.198, 0.01]} material={mats.copperAccent}>
          <boxGeometry args={[0.004, 0.008, 0.18]} />
        </mesh>
      </group>

      {/* Cantilever Architect Desk Lamp (Toggles Midnight <-> Daylight) */}
      <group
        position={[-0.82, 0.768, -0.54]}
        onClick={(e) => {
          e.stopPropagation();
          onToggleTheme();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleHover({
            target: 'lamp',
            label: '[ STUDIO LAMP ]',
            hint: isDaylight ? 'DIM TO MIDNIGHT MODE' : 'SWITCH TO DAYLIGHT',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => handleHover(null)}
      >
        <mesh position={[0, 0.014, 0]} material={mats.brushedMetal} castShadow>
          <cylinderGeometry args={[0.095, 0.105, 0.028, 36]} />
        </mesh>
        <mesh position={[0.04, 0.26, 0.03]} rotation={[0.14, 0, -0.18]} material={mats.hardware} castShadow>
          <cylinderGeometry args={[0.011, 0.011, 0.52, 16]} />
        </mesh>
        <mesh position={[0.16, 0.49, 0.08]} rotation={[0.2, 0, -1.05]} material={mats.hardware} castShadow>
          <cylinderGeometry args={[0.01, 0.01, 0.34, 16]} />
        </mesh>
        <mesh position={[0.28, 0.48, 0.14]} rotation={[0.22, 0, -0.45]} material={mats.brushedMetal} castShadow>
          <cylinderGeometry args={[0.055, 0.082, 0.14, 32]} />
        </mesh>
        <mesh position={[0.295, 0.42, 0.155]}>
          <sphereGeometry args={[0.032, 16, 16]} />
          <meshBasicMaterial color={isDaylight ? '#FFF4DE' : '#FFE0C2'} />
        </mesh>
      </group>

      {/* Pour-Over Espresso Cup on Circular Coaster */}
      <group
        position={[-0.16, 0.768, 0.18]}
        onClick={(e) => {
          e.stopPropagation();
          handleCoffeeClick();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleHover({
            target: 'mug',
            label: '[ STUDIO ESPRESSO ]',
            hint: 'POUR BREW & VIEW QUOTE',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => handleHover(null)}
      >
        <mesh position={[0, 0.005, 0]} material={mats.hardware} receiveShadow>
          <cylinderGeometry args={[0.068, 0.068, 0.01, 32]} />
        </mesh>
        <group ref={coffeeCupAnimRef}>
          <mesh position={[0, 0.055, 0]} material={mats.ceramic} castShadow>
            <cylinderGeometry args={[0.044, 0.036, 0.092, 28]} />
          </mesh>
          <mesh position={[0.039, 0.056, 0]} rotation={[0, 0, -Math.PI / 2]} material={mats.ceramic} castShadow>
            <torusGeometry args={[0.021, 0.0055, 10, 22, Math.PI]} />
          </mesh>
          <mesh position={[0, 0.098, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.038, 24]} />
            <meshBasicMaterial color="#24130A" />
          </mesh>
          <mesh position={[0, 0.099, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.022, 0.036, 24]} />
            <meshBasicMaterial color="#B7783C" transparent opacity={0.78} />
          </mesh>
        </group>
      </group>

      {/* Dynamic Rising Steam Wisps */}
      <group ref={steamGroupRef}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <mesh key={idx} position={[-0.16, 0.89 + idx * 0.048, 0.18]}>
            <sphereGeometry args={[0.013, 10, 10]} />
            <meshBasicMaterial color={isDaylight ? '#8E887E' : '#F2EFE9'} transparent opacity={0.28} />
          </mesh>
        ))}
      </group>

      {/* Floating Monograph Shelf (Opens Extraordinary Interactive Engineering Codex) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          foley.playPaperFlick();
          onOpenBookshelf();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          handleHover({
            target: 'bookshelf',
            label: '[ ENGINEERING CODEX ]',
            hint: 'OPEN INTERACTIVE SPRING LAB & FIELD LIBRARY',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => handleHover(null)}
      >
        <mesh geometry={mergedGeoms.bookshelfFrame} material={mats.desk} castShadow receiveShadow />
        <instancedMesh
          ref={booksInstancedRef}
          args={[undefined, undefined, 12]}
          material={mats.instancedBook}
          castShadow
        >
          <boxGeometry args={[1, 1, 1]} />
        </instancedMesh>
        {/* Machined brass bookend cube on upper shelf right */}
        <mesh position={[2.09, 1.725, -1.21]} material={mats.copperAccent} castShadow>
          <boxGeometry args={[0.045, 0.045, 0.045]} />
        </mesh>
      </group>

      {/* Hero Curriculum Vitae Hardcover Folio + Visible Silk Hanging Bookmark Thread (Downloads Real PDF CV) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onPullResumeThread();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          setThreadHovered(true);
          handleHover({
            target: 'resume-thread',
            label: '[ CURRICULUM VITAE ]',
            hint: 'PULL BOOKMARK THREAD · DOWNLOAD PDF CV',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => {
          setThreadHovered(false);
          handleHover(null);
        }}
      >
        {/* Signature Cream Cloth Resume Book Pulled Proud in Unobstructed Open Shelf Bay */}
        <group ref={resumeFolioRef} position={[1.70, 1.285, -1.145]} rotation={[0, 0.08, 0]}>
          <mesh material={mats.folioPaper} castShadow>
            <boxGeometry args={[0.058, 0.27, 0.23]} />
          </mesh>
          <mesh position={[0, 0.04, 0.116]} material={mats.resumeThreadMat}>
            <boxGeometry args={[0.058, 0.036, 0.004]} />
          </mesh>
          <mesh position={[0, -0.05, 0.116]} material={mats.copperAccent}>
            <boxGeometry args={[0.058, 0.008, 0.004]} />
          </mesh>
        </group>

        {/* Visible Silk Bookmark Thread Cascading Outside Shelf + Weighted Tab */}
        <group ref={resumeThreadGroupRef} position={[1.70, 1.155, -1.13]}>
          <mesh geometry={mergedGeoms.resumeThreadGeo} material={mats.resumeThreadMat} castShadow />
          {/* Hanging Weighted Stitched Vermilion & Brass Bookmark Tag */}
          <mesh position={[0.006, -0.34, 0.104]} material={mats.resumeThreadMat} castShadow>
            <boxGeometry args={[0.028, 0.042, 0.006]} />
          </mesh>
          <mesh position={[0.006, -0.316, 0.104]} material={mats.copperAccent}>
            <boxGeometry args={[0.032, 0.009, 0.008]} />
          </mesh>
          {/* Generous Invisible Hit Collider for Easy Thread Clicks */}
          <mesh position={[0, -0.14, 0.06]} visible={false}>
            <boxGeometry args={[0.16, 0.44, 0.18]} />
            <meshBasicMaterial transparent opacity={0} />
          </mesh>
        </group>
      </group>

      {/* Kinetic Optical Mind Core Sculpture (or Drop-In Custom GLB Avatar) */}
      <AvatarRig
        paused={paused}
        theme={theme}
        gradientMap={gradientMap}
        debugMode={debugMode}
        isHeadHovered={headHovered}
        isBodyIgnoring={bodyIgnoring}
        pointerNdcRef={pointerNdcRef}
        onHoverTarget={handleHover}
        onClickHead={onStartHeadDive}
        onClickBody={handleBodyPoke}
      />
    </>
  );
}

export default function DigitalHome3D(props: DigitalHome3DProps) {
  const {
    paused,
    diving,
    isMobile = false,
    coffeeCount,
    onIncrementCoffee,
    onStartHeadDive,
    onOpenMonitorPC,
    onOpenSkills,
    onHoverTarget: onHoverTargetProp,
  } = props;
  const initialRestCam =
    typeof window !== 'undefined' && (window.innerWidth < 900 || window.innerWidth < window.innerHeight * 1.02)
      ? PORTRAIT_CAMERA
      : REST_CAMERA;
  const [coffeeQuoteOpen, setCoffeeQuoteOpen] = useState(false);
  const [coffeeBrewCount, setCoffeeBrewCount] = useState(() => Math.max(1, coffeeCount));
  const [coffeeBrewSeq, setCoffeeBrewSeq] = useState(0);
  const [resumePullSeq, setResumePullSeq] = useState(0);
  const [resumeToast, setResumeToast] = useState(false);
  const [avatarBubble, setAvatarBubble] = useState<string | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState(false);
  const [scrollCueVisible, setScrollCueVisible] = useState(false);
  const avatarTimerRef = useRef<number | null>(null);
  const scrollCueTimerRef = useRef<number | null>(null);
  const resumeToastTimerRef = useRef<number | null>(null);
  const cvThreadDomRef = useRef<HTMLDivElement | null>(null);

  const handleForwardHover = useCallback(
    (info: RoomHoverInfo | null) => {
      setHoveredTarget(Boolean(info?.target));
      onHoverTargetProp(info);
    },
    [onHoverTargetProp]
  );

  useEffect(() => {
    return () => {
      if (avatarTimerRef.current !== null) window.clearTimeout(avatarTimerRef.current);
      if (scrollCueTimerRef.current !== null) window.clearTimeout(scrollCueTimerRef.current);
      if (resumeToastTimerRef.current !== null) window.clearTimeout(resumeToastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (paused || diving) {
      setScrollCueVisible(false);
      return;
    }
    const showGuideCue = () => {
      setScrollCueVisible(true);
      if (scrollCueTimerRef.current !== null) window.clearTimeout(scrollCueTimerRef.current);
      scrollCueTimerRef.current = window.setTimeout(() => {
        setScrollCueVisible(false);
      }, 5500);
    };
    const handleWheelPrompt = (e: WheelEvent) => {
      if (e.deltaY <= 8) return;
      showGuideCue();
    };
    let touchStartY = 0;
    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
    };
    const onTouchEnd = (e: TouchEvent) => {
      const endY = e.changedTouches[0]?.clientY ?? touchStartY;
      if (Math.abs(touchStartY - endY) > 36) {
        showGuideCue();
      }
    };
    const onKeyClose = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setScrollCueVisible(false);
    };
    window.addEventListener('wheel', handleWheelPrompt, { passive: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true });
    window.addEventListener('touchend', onTouchEnd, { passive: true });
    window.addEventListener('keydown', onKeyClose);
    return () => {
      window.removeEventListener('wheel', handleWheelPrompt);
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchend', onTouchEnd);
      window.removeEventListener('keydown', onKeyClose);
    };
  }, [paused, diving]);

  const triggerCoffeePour = useCallback(() => {
    const next = onIncrementCoffee();
    foley.playCeramicClink();
    setCoffeeBrewCount(next);
    setCoffeeBrewSeq((seq) => seq + 1);
    setCoffeeQuoteOpen(true);
  }, [onIncrementCoffee]);

  const triggerResumePull = useCallback(() => {
    foley.playPaperFlick();
    setResumePullSeq((seq) => seq + 1);
    downloadResumePdf();
    setResumeToast(true);
    if (resumeToastTimerRef.current !== null) window.clearTimeout(resumeToastTimerRef.current);
    resumeToastTimerRef.current = window.setTimeout(() => setResumeToast(false), 3000);
  }, []);

  const showAvatarBubble = useCallback((caption: string) => {
    setAvatarBubble(caption);
    if (avatarTimerRef.current !== null) window.clearTimeout(avatarTimerRef.current);
    avatarTimerRef.current = window.setTimeout(() => setAvatarBubble(null), 3600);
  }, []);

  return (
    <main
      data-blueprint="ROOM::CANVAS"
      aria-label="Nagarjuna Shiva A Creative Engineering Atelier"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 10,
        overflow: 'hidden',
        cursor: hoveredTarget ? 'pointer' : 'default',
      }}
    >
      <Canvas
        shadows={!isMobile}
        dpr={isMobile ? [1, 1.5] : [1, 2]}
        frameloop={paused ? 'demand' : 'always'}
        camera={{
          position: [initialRestCam.px, initialRestCam.py, initialRestCam.pz],
          fov: initialRestCam.fov,
          near: 0.1,
          far: 40,
        }}
        gl={{ powerPreference: 'high-performance', antialias: true }}
        onPointerMissed={() => {
          setHoveredTarget(false);
          onHoverTargetProp(null);
        }}
      >
        <StudioWorld
          {...props}
          coffeeBrewSeq={coffeeBrewSeq}
          resumePullSeq={resumePullSeq}
          cvThreadDomRef={cvThreadDomRef}
          onTriggerCoffee={triggerCoffeePour}
          onPullResumeThread={triggerResumePull}
          onHoverTarget={handleForwardHover}
          onAvatarBubble={showAvatarBubble}
        />
      </Canvas>

      {/* Hanging Bookshelf Bookmark Thread Tag Button (Projected to 3D Silk Thread Tip) */}
      {!paused && !diving && !scrollCueVisible && !coffeeQuoteOpen && (
        <div
          ref={cvThreadDomRef}
          className="cv-thread-anchor"
          style={{ opacity: 0 }}
        >
          <button
            type="button"
            onClick={triggerResumePull}
            className="cv-thread-btn"
            aria-label="Download Official Resume PDF via Bookmark Thread"
          >
            <span className="cv-thread-dot" aria-hidden="true" />
            <span>DOWNLOAD CV ↓</span>
          </button>
        </div>
      )}

      {/* Editorial Left-Side Hero Signature (pinned cleanly over studio negative space) */}
      {!diving && !paused && (
        <section
          aria-label="Hero Introduction"
          style={{
            position: 'fixed',
            bottom: isMobile ? 'max(14px, env(safe-area-inset-bottom))' : 'max(20px, env(safe-area-inset-bottom))',
            left: isMobile ? 'max(14px, env(safe-area-inset-left))' : 'max(18px, env(safe-area-inset-left))',
            right: isMobile ? 'max(14px, env(safe-area-inset-right))' : 'auto',
            zIndex: 30,
            maxWidth: isMobile ? '100%' : '420px',
            padding: isMobile ? '16px 16px 12px' : '18px 24px 16px 18px',
            borderRadius: '8px',
            background:
              props.theme === 'daylight'
                ? isMobile
                  ? 'linear-gradient(to top, rgba(243, 240, 232, 0.96) 55%, rgba(243, 240, 232, 0) 100%)'
                  : 'radial-gradient(ellipse at 30% 60%, rgba(243, 240, 232, 0.92) 0%, rgba(243, 240, 232, 0.72) 70%, rgba(243, 240, 232, 0) 100%)'
                : isMobile
                  ? 'linear-gradient(to top, rgba(7, 8, 11, 0.95) 55%, rgba(7, 8, 11, 0) 100%)'
                  : 'radial-gradient(ellipse at 30% 60%, rgba(7, 8, 11, 0.84) 0%, rgba(7, 8, 11, 0.45) 70%, rgba(7, 8, 11, 0) 100%)',
            pointerEvents: 'none',
            display: 'flex',
            flexDirection: 'column',
            gap: isMobile ? '9px' : '12px',
          }}
        >
          <h1
            style={{
              fontFamily: 'var(--font-display)',
              fontWeight: 800,
              fontSize: isMobile ? 'clamp(1.72rem, 7.6vw, 2.5rem)' : 'clamp(2.25rem, 3.8vw, 3.25rem)',
              lineHeight: 0.96,
              letterSpacing: '-0.035em',
              color: 'var(--ink)',
            }}
          >
            {PORTFOLIO_PROFILE.name}
          </h1>

          <p
            style={{
              fontSize: isMobile ? '0.88rem' : '0.96rem',
              lineHeight: 1.5,
              color: 'var(--ink-body)',
              maxWidth: '40ch',
            }}
          >
            Computer Science graduate (7.9 CGPA) and Web Developer crafting modern React/TypeScript web apps, RESTful APIs &amp; AI-assisted workflows.
          </p>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '10px',
              marginTop: '2px',
              pointerEvents: 'auto',
            }}
          >
            <button
              type="button"
              onClick={onStartHeadDive}
              aria-label="Dive into Optical Core to open Spatial Project Map"
              className="comic-btn comic-btn-accent"
              style={isMobile ? { minHeight: '44px', flex: '1 1 auto' } : undefined}
            >
              Explore Archive
            </button>

            <button
              type="button"
              onClick={() => {
                foley.playPaperFlick();
                setScrollCueVisible(false);
                onOpenSkills();
              }}
              aria-label="Open dedicated Skills section"
              className="hud-pill"
              style={{ minHeight: isMobile ? '44px' : '40px', padding: '0 16px' }}
            >
              Skills
            </button>
          </div>

          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: isMobile ? '0.68rem' : '0.7rem',
              color: 'var(--ink-muted)',
              marginTop: '1px',
            }}
          >
            {isMobile
              ? 'Tap the optical core for archive or Windows PC for 3D books & games'
              : 'Click optical core for archive · Windows PC for 3D project books & games'}
          </div>
        </section>
      )}

      {/* Centered Architectural Studio Index Modal (Triggered on Scroll) */}
      {!paused && !diving && scrollCueVisible && (
        <div
          onClick={() => setScrollCueVisible(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 66,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '20px',
            backgroundColor: 'rgba(7, 8, 11, 0.68)',
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Interactive Studio Room Index"
            className="studio-guide-card"
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
              <div>
                <div
                  style={{
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.68rem',
                    fontWeight: 600,
                    letterSpacing: '0.1em',
                    color: 'var(--ink-muted)',
                    textTransform: 'uppercase',
                  }}
                >
                  Interactive Room Directory
                </div>
                <h2
                  style={{
                    marginTop: '4px',
                    fontFamily: 'var(--font-display)',
                    fontSize: '1.35rem',
                    fontWeight: 800,
                    letterSpacing: '-0.025em',
                    lineHeight: 1.15,
                    color: 'var(--ink)',
                  }}
                >
                  Explore Studio Objects
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setScrollCueVisible(false)}
                aria-label="Close studio index"
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '999px',
                  border: '1px solid var(--panel-stroke)',
                  background: 'transparent',
                  color: 'var(--ink-muted)',
                  fontSize: '0.9rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  flexShrink: 0,
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ height: '1px', backgroundColor: 'var(--panel-stroke)', opacity: 0.7 }} />

            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {[
                {
                  num: '01',
                  title: 'Optical Core',
                  detail: 'Project Archive & Case Studies',
                  aria: 'Open Optical Core Archive',
                  run: () => {
                    foley.playZoomWhoosh(false);
                    setScrollCueVisible(false);
                    onStartHeadDive();
                  },
                },
                {
                  num: '02',
                  title: 'Windows 11 PC',
                  detail: 'Home Desktop, 3D Project Books & 2 Games',
                  aria: 'Open Windows 11 Monitor PC',
                  run: () => {
                    foley.playComicPop();
                    setScrollCueVisible(false);
                    onOpenMonitorPC();
                  },
                },
                {
                  num: '03',
                  title: 'Bookshelf Codex',
                  detail: 'Interactive Spring Physics Lab & Field Library',
                  aria: 'Open Studio Bookshelf Codex',
                  run: () => {
                    foley.playPaperFlick();
                    setScrollCueVisible(false);
                    props.onOpenBookshelf();
                  },
                },
                {
                  num: '04',
                  title: 'Studio Lamp',
                  detail: props.theme === 'daylight' ? 'Switch to 2:00 AM Mode' : 'Switch to Daylight Mode',
                  aria: 'Toggle Studio Lighting Mode',
                  run: () => {
                    foley.playMechanicalClick();
                    props.onToggleTheme();
                  },
                },
                {
                  num: '05',
                  title: 'Studio Espresso',
                  detail: 'Pour a fresh brew & studio quote',
                  aria: 'Pour Studio Espresso Quote',
                  run: () => {
                    setScrollCueVisible(false);
                    triggerCoffeePour();
                  },
                },
                {
                  num: '06',
                  title: 'Resume Bookmark Thread',
                  detail: 'Download official Resume PDF',
                  aria: 'Download Official Resume PDF',
                  run: () => {
                    setScrollCueVisible(false);
                    triggerResumePull();
                  },
                },
              ].map((row) => (
                <button
                  key={row.num}
                  type="button"
                  onClick={row.run}
                  aria-label={row.aria}
                  className="studio-guide-row"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', minWidth: 0 }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: 'var(--accent-vermilion)',
                        flexShrink: 0,
                      }}
                    >
                      {row.num}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', lineHeight: 1.2 }}>{row.title}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--ink-muted)', marginTop: '2px' }}>{row.detail}</div>
                    </div>
                  </div>
                  <span className="studio-guide-arrow" aria-hidden="true">
                    →
                  </span>
                </button>
              ))}
            </div>

            <div
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: '0.68rem',
                color: 'var(--ink-muted)',
                paddingTop: '4px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>Click objects directly in 3D room or pick above</span>
              <span>ESC</span>
            </div>
          </div>
        </div>
      )}

      {/* Animated Studio Espresso Quote Pop-Up */}
      <CoffeeQuoteModal
        isOpen={!paused && !diving && coffeeQuoteOpen}
        brewCount={coffeeBrewCount}
        brewSeq={coffeeBrewSeq}
        quoteItem={COFFEE_QUOTES[(Math.max(1, coffeeBrewCount) - 1) % COFFEE_QUOTES.length]}
        reducedMotion={props.reducedMotion}
        onNextBrew={triggerCoffeePour}
        onClose={() => setCoffeeQuoteOpen(false)}
      />

      {resumeToast && (
        <div
          role="status"
          aria-live="polite"
          className="comic-panel"
          style={{
            position: 'fixed',
            top: 'max(78px, env(safe-area-inset-top))',
            right: 'max(28px, env(safe-area-inset-right))',
            zIndex: 55,
            padding: '10px 14px',
            borderColor: 'var(--accent-vermilion)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--ink)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.76rem',
            fontWeight: 600,
          }}
        >
          Downloading Nagarjuna_Shiva_A_Resume.pdf
        </div>
      )}

      {avatarBubble && (
        <div
          role="status"
          aria-live="polite"
          className="comic-panel"
          style={{
            position: 'fixed',
            top: 'max(78px, env(safe-area-inset-top))',
            right: 'max(28px, env(safe-area-inset-right))',
            zIndex: 55,
            padding: '10px 14px',
            borderColor: 'var(--accent-cyan)',
            backgroundColor: 'var(--bg-elevated)',
            color: 'var(--ink)',
            fontFamily: 'var(--font-mono)',
            fontSize: '0.76rem',
          }}
        >
          {avatarBubble}
        </div>
      )}
    </main>
  );
}
