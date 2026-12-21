import * as THREE from 'three';

/**
 * Translucent optical lattice outer shell shader:
 * Rest state renders sleek smoked smoked-chrome metallic edges;
 * Hover state opens an iridescent optical scan aperture showing the volumetric energy core inside.
 */
export function createHeadXRayMaterial(
  baseColor: THREE.ColorRepresentation,
  xrayColor: THREE.ColorRepresentation
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uBaseColor: { value: new THREE.Color(baseColor) },
      uXrayColor: { value: new THREE.Color(xrayColor) },
      uLightDir: { value: new THREE.Vector3(0.45, 0.82, 0.55).normalize() },
      uXrayMix: { value: 0 },
      uTime: { value: 0 },
    },
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vLocalPos = position;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uXrayColor;
      uniform vec3 uLightDir;
      uniform float uXrayMix;
      uniform float uTime;

      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vLocalPos;

      void main() {
        vec3 n = normalize(vNormalWorld);
        vec3 v = normalize(vViewDir);
        float ndl = max(dot(n, normalize(uLightDir)), 0.0);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.5);

        // Smoked anodized surface shading with subtle rim specular
        vec3 metalShade = uBaseColor * (0.28 + 0.72 * ndl) + uXrayColor * fresnel * 0.42;

        // Fine precision latitude contours on hover
        float ringPattern = smoothstep(0.92, 0.98, abs(sin(vLocalPos.y * 28.0 - uTime * 1.6)));
        vec3 hoverGlow = uXrayColor * (0.55 + fresnel * 1.15 + ringPattern * 0.4);

        vec3 finalColor = mix(metalShade, hoverGlow, uXrayMix * 0.85);
        float alpha = mix(0.32 + fresnel * 0.52, 0.14 + fresnel * 0.72 + ringPattern * 0.25, uXrayMix);

        gl_FragColor = vec4(finalColor, clamp(alpha, 0.08, 0.95));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}

/**
 * Procedural GLSL Iridescent Spatial Core Sphere inside the gimbal aperture.
 */
export function createBrainCoreMaterial(
  primaryColor: THREE.ColorRepresentation,
  pulseColor: THREE.ColorRepresentation
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uPrimary: { value: new THREE.Color(primaryColor) },
      uPulse: { value: new THREE.Color(pulseColor) },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying float vDisplacement;

      void main() {
        vec3 pos = position;
        float harmonic = sin(pos.x * 18.0 + uTime * 1.8) * cos(pos.y * 16.0 - uTime * 1.4) * sin(pos.z * 14.0 + uTime * 1.1);
        pos += normal * harmonic * 0.012;
        vDisplacement = harmonic;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vec4 worldPos = modelMatrix * vec4(pos, 1.0);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uPrimary;
      uniform vec3 uPulse;
      uniform float uTime;

      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying float vDisplacement;

      void main() {
        vec3 n = normalize(vNormalWorld);
        vec3 v = normalize(vViewDir);
        float fresnel = pow(1.0 - max(dot(n, v), 0.0), 2.1);

        float shimmer = 0.5 + 0.5 * sin(vDisplacement * 14.0 + uTime * 2.1);
        vec3 darkObsidian = vec3(0.05, 0.06, 0.09);
        vec3 energy = mix(uPrimary, uPulse, shimmer * 0.65);
        vec3 col = mix(darkObsidian, energy, fresnel * 0.92 + shimmer * 0.35);

        gl_FragColor = vec4(col * 1.15, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
}
