import { Component, Suspense, useEffect, useMemo, useRef } from 'react';
import type { ReactNode } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { KTX2Loader } from 'three-stdlib';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import gsap from 'gsap';
import type { RoomHoverInfo, ThemeMode } from '../types/portfolio';
import { disposeObjectSubtree } from '../three/toonMaterials';
import { createBrainCoreMaterial, createHeadXRayMaterial } from '../three/xrayShader';

/**
 * Drop-In Blender / Mixamo .glb configuration.
 * Flip useCustomGlb to true once public/models/avatar.glb is placed in the project.
 */
export const AVATAR_RIG_CONFIG = {
  useCustomGlb: false,
  url: '/models/avatar.glb',
} as const;

export interface AvatarRigProps {
  paused?: boolean;
  theme: ThemeMode;
  gradientMap: THREE.DataTexture;
  debugMode: boolean;
  isHeadHovered: boolean;
  isBodyIgnoring: boolean;
  pointerNdcRef: React.MutableRefObject<{ x: number; y: number }>;
  onHoverTarget: (info: RoomHoverInfo | null) => void;
  onClickHead: () => void;
  onClickBody: () => void;
}

interface BoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface BoundaryState {
  hasError: boolean;
}

class GlbErrorBoundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = { hasError: false };

  static getDerivedStateFromError(): BoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

/**
 * Drop-In Custom GLB Hook (preserved for external sculpted models in public/models/avatar.glb).
 */
function CustomGlbAvatar({
  debugMode,
  isHeadHovered,
  isBodyIgnoring,
  pointerNdcRef,
  onHoverTarget,
  onClickHead,
  onClickBody,
}: AvatarRigProps) {
  const { gl } = useThree();
  const rootRef = useRef<THREE.Group | null>(null);

  const gltf = useGLTF(AVATAR_RIG_CONFIG.url, true, true, (loader) => {
    loader.setMeshoptDecoder(MeshoptDecoder);
    const ktx2 = new KTX2Loader();
    ktx2.setTranscoderPath('/basis/');
    ktx2.detectSupport(gl);
    loader.setKTX2Loader(ktx2);
  });

  const clonedScene = useMemo(() => {
    const clone = SkeletonUtils.clone(gltf.scene);
    clone.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh) {
        mesh.castShadow = true;
        mesh.receiveShadow = true;
      }
    });
    return clone;
  }, [gltf.scene]);

  const { actions } = useAnimations(gltf.animations, rootRef);

  useEffect(() => {
    const idleAction = actions.Idle ?? Object.values(actions)[0];
    idleAction?.reset().fadeIn(0.35).play();
    return () => {
      Object.values(actions).forEach((action) => action?.fadeOut(0.2));
    };
  }, [actions]);

  useEffect(() => {
    clonedScene.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh && mesh.material instanceof THREE.Material && 'wireframe' in mesh.material) {
        (mesh.material as THREE.MeshStandardMaterial).wireframe = debugMode;
      }
    });
  }, [clonedScene, debugMode]);

  useEffect(() => {
    return () => {
      disposeObjectSubtree(clonedScene);
    };
  }, [clonedScene]);

  const clampYaw = useMemo(() => gsap.utils.clamp(-0.42, 0.42), []);
  const clampPitch = useMemo(() => gsap.utils.clamp(-0.24, 0.24), []);
  const mapYaw = useMemo(() => gsap.utils.mapRange(-1, 1, -0.36, 0.36), []);
  const mapPitch = useMemo(() => gsap.utils.mapRange(-1, 1, 0.2, -0.2), []);

  useFrame((_, delta) => {
    const headBone =
      clonedScene.getObjectByName('Head') ?? clonedScene.getObjectByName('mixamorigHead');
    const neckBone =
      clonedScene.getObjectByName('Neck') ?? clonedScene.getObjectByName('mixamorigNeck');

    const targetYaw = isBodyIgnoring ? -0.52 : clampYaw(mapYaw(pointerNdcRef.current.x));
    const targetPitch = isBodyIgnoring ? -0.08 : clampPitch(mapPitch(pointerNdcRef.current.y));

    if (neckBone) {
      neckBone.rotation.y = THREE.MathUtils.damp(neckBone.rotation.y, targetYaw * 0.38, 7, delta);
      neckBone.rotation.x = THREE.MathUtils.damp(neckBone.rotation.x, targetPitch * 0.35, 7, delta);
    }
    if (headBone) {
      headBone.rotation.y = THREE.MathUtils.damp(headBone.rotation.y, targetYaw * 0.68, 9, delta);
      headBone.rotation.x = THREE.MathUtils.damp(headBone.rotation.x, targetPitch * 0.65, 9, delta);
    }
  });

  return (
    <group
      ref={rootRef}
      position={[-0.34, 0.77, -0.08]}
      onClick={(e) => {
        e.stopPropagation();
        if (e.point.y > 1.05) onClickHead();
        else onClickBody();
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        const isHead = e.point.y > 1.05;
        onHoverTarget({
          target: isHead ? 'head' : 'body',
          label: isHead ? '[ ENTER ARCHIVE ]' : '[ CORE PEDESTAL ]',
          hint: isHead ? 'OPEN PROJECT MAP' : isHeadHovered ? '' : 'DIAGNOSTIC PULSE',
          screenX: e.clientX,
          screenY: e.clientY,
        });
      }}
      onPointerOut={() => onHoverTarget(null)}
    >
      <primitive object={clonedScene} />
    </group>
  );
}

/**
 * Architectural Kinetic Optical Core Sculpture:
 * Machined brushed-titanium gimbals + geodesic smoked glass housing + GLSL harmonic energy core.
 * Replaces figurine primitives with high-craft precision hardware geometry.
 */
function KineticOpticalCore({
  paused = false,
  theme,
  debugMode,
  isHeadHovered,
  isBodyIgnoring,
  pointerNdcRef,
  onHoverTarget,
  onClickHead,
  onClickBody,
}: AvatarRigProps) {
  const outerGimbalRef = useRef<THREE.Group | null>(null);
  const innerGimbalRef = useRef<THREE.Group | null>(null);
  const coreMeshRef = useRef<THREE.Mesh | null>(null);
  const shellMeshRef = useRef<THREE.Mesh | null>(null);

  const timer = useMemo(() => {
    const t = new THREE.Timer();
    t.connect(document);
    return t;
  }, []);

  useEffect(() => {
    return () => {
      timer.dispose();
    };
  }, [timer]);

  const isDaylight = theme === 'daylight';
  const accentHex = isDaylight ? '#0E63E5' : '#5AC8FA';
  const vermilionHex = isDaylight ? '#D93616' : '#FF4B2B';

  const materials = useMemo(() => {
    const titanium = new THREE.MeshStandardMaterial({
      color: '#2E323D',
      metalness: 0.88,
      roughness: 0.24,
    });
    const anodizedDark = new THREE.MeshStandardMaterial({
      color: '#14161D',
      metalness: 0.72,
      roughness: 0.36,
    });
    const brassRing = new THREE.MeshStandardMaterial({
      color: '#FF4B2B',
      metalness: 0.82,
      roughness: 0.22,
    });
    const headShell = createHeadXRayMaterial('#242936', '#5AC8FA');
    const brainCore = createBrainCoreMaterial('#5AC8FA', '#FF4B2B');

    return {
      titanium,
      anodizedDark,
      brassRing,
      headShell,
      brainCore,
    };
  }, []);

  useEffect(() => {
    materials.titanium.color.set(isDaylight ? '#C9C5BC' : '#2E323D');
    materials.anodizedDark.color.set(isDaylight ? '#343740' : '#14161D');
    materials.brassRing.color.set(vermilionHex);
    materials.titanium.wireframe = debugMode;
    materials.anodizedDark.wireframe = debugMode;
    materials.brassRing.wireframe = debugMode;
    materials.headShell.uniforms.uBaseColor.value.set(isDaylight ? '#555A66' : '#242936');
    materials.headShell.uniforms.uXrayColor.value.set(accentHex);
    materials.brainCore.uniforms.uPrimary.value.set(accentHex);
    materials.brainCore.uniforms.uPulse.value.set(vermilionHex);
  }, [materials, isDaylight, accentHex, vermilionHex, debugMode]);

  useEffect(() => {
    return () => {
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [materials]);

  useEffect(() => {
    if (paused) {
      materials.headShell.uniforms.uXrayMix.value = 0;
    }
  }, [paused, materials]);

  const clampYaw = useMemo(() => gsap.utils.clamp(-0.55, 0.55), []);
  const clampPitch = useMemo(() => gsap.utils.clamp(-0.35, 0.35), []);
  const mapYaw = useMemo(() => gsap.utils.mapRange(-1, 1, -0.45, 0.45), []);
  const mapPitch = useMemo(() => gsap.utils.mapRange(-1, 1, 0.3, -0.3), []);

  useFrame((_, rawDelta) => {
    timer.update();
    const delta = Math.min(rawDelta, 0.05);
    const elapsed = timer.getElapsed();

    materials.headShell.uniforms.uTime.value = elapsed;
    const targetXray = isHeadHovered && !paused ? 1.0 : 0.0;
    materials.headShell.uniforms.uXrayMix.value = paused
      ? 0.0
      : THREE.MathUtils.damp(
          materials.headShell.uniforms.uXrayMix.value as number,
          targetXray,
          10,
          delta
        );
    materials.headShell.wireframe = debugMode;
    materials.brainCore.uniforms.uTime.value = elapsed;
    materials.brainCore.wireframe = debugMode;

    const targetYaw = isBodyIgnoring ? -0.9 : clampYaw(mapYaw(pointerNdcRef.current.x));
    const targetPitch = isBodyIgnoring ? -0.25 : clampPitch(mapPitch(pointerNdcRef.current.y));

    if (outerGimbalRef.current) {
      outerGimbalRef.current.rotation.y = THREE.MathUtils.damp(
        outerGimbalRef.current.rotation.y,
        targetYaw + Math.sin(elapsed * 0.45) * 0.14,
        5,
        delta
      );
      outerGimbalRef.current.rotation.x = THREE.MathUtils.damp(
        outerGimbalRef.current.rotation.x,
        targetPitch * 0.6 + 0.18,
        5,
        delta
      );
    }

    if (innerGimbalRef.current) {
      const spinSpeed = isHeadHovered ? 1.15 : 0.38;
      innerGimbalRef.current.rotation.z += delta * spinSpeed;
      innerGimbalRef.current.rotation.x = THREE.MathUtils.damp(
        innerGimbalRef.current.rotation.x,
        targetPitch + Math.cos(elapsed * 0.7) * 0.25,
        6,
        delta
      );
    }

    if (coreMeshRef.current && shellMeshRef.current) {
      const floatY = Math.sin(elapsed * 1.4) * 0.008;
      coreMeshRef.current.position.y = floatY;
      shellMeshRef.current.position.y = floatY;
      shellMeshRef.current.rotation.y -= delta * (isHeadHovered ? 0.45 : 0.16);
    }
  });

  return (
    <group position={[-0.56, 0.765, 0.06]} name="KineticCoreAssembly">
      {/* Machined Anodized Pedestal Plinth (Click cycles diagnostic notes) */}
      <group
        onClick={(e) => {
          e.stopPropagation();
          onClickBody();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverTarget({
            target: 'body',
            label: '[ ATELIER PLINTH ]',
            hint: isBodyIgnoring ? 'CALIBRATING LOCK' : 'CYCLE STUDIO NOTE',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => onHoverTarget(null)}
      >
        <mesh position={[0, 0.016, 0]} castShadow receiveShadow material={materials.anodizedDark}>
          <cylinderGeometry args={[0.19, 0.21, 0.032, 48]} />
        </mesh>
        <mesh position={[0, 0.038, 0]} castShadow material={materials.titanium}>
          <cylinderGeometry args={[0.135, 0.16, 0.018, 48]} />
        </mesh>
        {/* Subtle vertical twin stator pillars */}
        <mesh position={[-0.24, 0.21, 0]} castShadow material={materials.titanium}>
          <cylinderGeometry args={[0.009, 0.011, 0.34, 16]} />
        </mesh>
        <mesh position={[0.24, 0.21, 0]} castShadow material={materials.titanium}>
          <cylinderGeometry args={[0.009, 0.011, 0.34, 16]} />
        </mesh>
        <mesh position={[0, 0.032, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.brassRing}>
          <ringGeometry args={[0.165, 0.172, 48]} />
        </mesh>
      </group>

      {/* Gimbaled Spatial Core (Click dives straight into Brain Archive) */}
      <group
        position={[0, 0.35, 0]}
        onClick={(e) => {
          e.stopPropagation();
          onClickHead();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          onHoverTarget({
            target: 'head',
            label: '[ ENTER ARCHIVE ]',
            hint: 'DIVE INTO PROJECT MAP',
            screenX: e.clientX,
            screenY: e.clientY,
          });
        }}
        onPointerOut={() => onHoverTarget(null)}
      >
        <group ref={outerGimbalRef}>
          <mesh castShadow material={materials.titanium}>
            <torusGeometry args={[0.235, 0.01, 18, 72]} />
          </mesh>

          <group ref={innerGimbalRef} rotation={[0.45, 0.35, 0]}>
            <mesh material={materials.brassRing}>
              <torusGeometry args={[0.192, 0.006, 16, 64]} />
            </mesh>
          </group>
        </group>

        {/* Translucent Smoked Optical Outer Shell */}
        <mesh ref={shellMeshRef} material={materials.headShell}>
          <icosahedronGeometry args={[0.15, 2]} />
        </mesh>

        {/* Animated GLSL Volumetric Core */}
        <mesh ref={coreMeshRef} material={materials.brainCore}>
          <icosahedronGeometry args={[0.105, 4]} />
        </mesh>
      </group>
    </group>
  );
}

export function AvatarRig(props: AvatarRigProps) {
  if (AVATAR_RIG_CONFIG.useCustomGlb) {
    return (
      <GlbErrorBoundary fallback={<KineticOpticalCore {...props} />}>
        <Suspense fallback={<KineticOpticalCore {...props} />}>
          <CustomGlbAvatar {...props} />
        </Suspense>
      </GlbErrorBoundary>
    );
  }
  return <KineticOpticalCore {...props} />;
}
