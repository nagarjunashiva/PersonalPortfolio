import * as THREE from 'three';

/**
 * Shared 3-band crisp DataTexture gradient map for MeshToonMaterial.
 * Uses NearestFilter + NoColorSpace for razor-sharp cel shadow bands.
 */
export function createThreeBandGradientMap(): THREE.DataTexture {
  const bands = new Uint8Array([
    68, 68, 68, 255,
    166, 166, 166, 255,
    255, 255, 255, 255,
  ]);
  const tex = new THREE.DataTexture(bands, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export interface CelMaterialOptions {
  color: THREE.ColorRepresentation;
  gradientMap: THREE.DataTexture;
  emissive?: THREE.ColorRepresentation;
  emissiveIntensity?: number;
  rimColor?: THREE.ColorRepresentation;
  rimStrength?: number;
  halftoneStrength?: number;
  wireframe?: boolean;
}

/**
 * Creates a MeshToonMaterial patched with screen-space comic Ben-Day shadow dithering
 * and a crisp cel Fresnel rim highlight.
 */
export function createCelMaterial(options: CelMaterialOptions): THREE.MeshToonMaterial {
  const {
    color,
    gradientMap,
    emissive = 0x000000,
    emissiveIntensity = 0,
    rimColor = 0x38f2ff,
    rimStrength = 0.25,
    halftoneStrength = 0.22,
    wireframe = false,
  } = options;

  const mat = new THREE.MeshToonMaterial({
    color,
    gradientMap,
    emissive,
    emissiveIntensity,
    wireframe,
  });

  const uRimColor = { value: new THREE.Color(rimColor) };
  const uRimStrength = { value: rimStrength };
  const uHalftoneStrength = { value: halftoneStrength };

  mat.userData.celUniforms = {
    uRimColor,
    uRimStrength,
    uHalftoneStrength,
  };

  mat.customProgramCacheKey = () => 'cel-halftone-rim-v2';

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uRimColor = uRimColor;
    shader.uniforms.uRimStrength = uRimStrength;
    shader.uniforms.uHalftoneStrength = uHalftoneStrength;

    shader.fragmentShader =
      `
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uHalftoneStrength;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float celLum = dot(reflectedLight.directDiffuse, vec3(0.299, 0.587, 0.114));
      float shadowZone = 1.0 - smoothstep(0.05, 0.36, celLum);
      vec2 rotCoord = mat2(0.7071, -0.7071, 0.7071, 0.7071) * (gl_FragCoord.xy / 6.2);
      vec2 gridCell = fract(rotCoord) - 0.5;
      float dotDist = length(gridCell);
      float dotMask = step(dotDist, 0.23 * shadowZone);
      outgoingLight *= (1.0 - dotMask * uHalftoneStrength);

      float viewRim = 1.0 - max(dot(normalize(vViewPosition), normal), 0.0);
      float celRim = step(0.74, viewRim);
      outgoingLight += uRimColor * celRim * uRimStrength;
      #include <opaque_fragment>
      `
    );
  };

  return mat;
}

/**
 * Inverted-hull BackSide ShaderMaterial for crisp graphic-novel ink outlines.
 */
export function createInkOutlineMaterial(
  inkColor: THREE.ColorRepresentation = '#060608',
  thickness = 0.014,
  wireframe = false
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    wireframe,
    uniforms: {
      uInkColor: { value: new THREE.Color(inkColor) },
      uThickness: { value: thickness },
    },
    vertexShader: /* glsl */ `
      uniform float uThickness;
      void main() {
        vec3 extruded = position + normalize(normal) * uThickness;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uInkColor;
      void main() {
        gl_FragColor = vec4(uInkColor, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Generates crisp architectural pen-ink edge line segments from a BufferGeometry.
 */
export function createCreaseGeometry(
  geometry: THREE.BufferGeometry,
  thresholdAngle = 24
): THREE.EdgesGeometry {
  return new THREE.EdgesGeometry(geometry, thresholdAngle);
}

/**
 * Recursively disposes GPU geometries, materials, and attached textures under a root Object3D.
 */
export function disposeObjectSubtree(root: THREE.Object3D): void {
  root.traverse((child) => {
    const obj = child as THREE.Object3D & {
      geometry?: THREE.BufferGeometry;
      material?: THREE.Material | THREE.Material[];
      dispose?: () => void;
    };

    if (obj.geometry) {
      obj.geometry.dispose();
    }

    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        const record = mat as unknown as Record<string, unknown>;
        for (const value of Object.values(record)) {
          if (value && typeof value === 'object' && 'isTexture' in value) {
            (value as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }

    if (typeof obj.dispose === 'function' && obj !== root) {
      obj.dispose();
    }
  });
}
