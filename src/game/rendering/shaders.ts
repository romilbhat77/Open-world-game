import * as THREE from 'three';

let webGpuShaderMode = false;

export function setWebGpuShaderMode(enabled: boolean): void {
  webGpuShaderMode = enabled;
}

export function isWebGpuShaderMode(): boolean {
  return webGpuShaderMode;
}

export interface ShaderUniformHandles {
  waterMaterials: THREE.ShaderMaterial[];
  snowUniforms: Array<{ value: number }>;
  wetRoadUniforms: {
    time: { value: number };
    wetness: { value: number };
    nightFactor: { value: number };
    snowFactor: { value: number };
  };
  nightWindowUniforms: {
    time: { value: number };
    nightFactor: { value: number };
  };
  windUniforms: {
    time: { value: number };
    strength: { value: number };
  };
  carPaintTimeUniforms: Array<{ value: number }>;
  update: (
    elapsedSec: number,
    wetness: number,
    snowMeltFactor: number,
    sunDir?: THREE.Vector3,
    nightFactor?: number,
    windStrength?: number,
  ) => void;
}

export function createShaderUniformRegistry(): ShaderUniformHandles {
  const waterMaterials: THREE.ShaderMaterial[] = [];
  const snowUniforms: Array<{ value: number }> = [];
  const wetRoadUniforms = {
    time: { value: 0 },
    wetness: { value: 0.35 },
    nightFactor: { value: 0 },
    snowFactor: { value: 1 },
  };
  const nightWindowUniforms = {
    time: { value: 0 },
    nightFactor: { value: 0 },
  };
  const windUniforms = {
    time: { value: 0 },
    strength: { value: 1.0 },
  };
  const carPaintTimeUniforms: Array<{ value: number }> = [];

  return {
    waterMaterials,
    snowUniforms,
    wetRoadUniforms,
    nightWindowUniforms,
    windUniforms,
    carPaintTimeUniforms,
    update(
      elapsedSec: number,
      wetness: number,
      snowMeltFactor: number,
      sunDir?: THREE.Vector3,
      nightFactor = 0,
      windStrength = 1.0,
    ) {
      const nClamped = THREE.MathUtils.clamp(nightFactor, 0, 1);
      const sClamped = THREE.MathUtils.clamp(snowMeltFactor, 0, 1);
      wetRoadUniforms.time.value = elapsedSec;
      wetRoadUniforms.wetness.value = THREE.MathUtils.clamp(wetness, 0, 1);
      wetRoadUniforms.nightFactor.value = nClamped;
      wetRoadUniforms.snowFactor.value = sClamped;
      nightWindowUniforms.time.value = elapsedSec;
      nightWindowUniforms.nightFactor.value = nClamped;
      windUniforms.time.value = elapsedSec;
      windUniforms.strength.value = THREE.MathUtils.clamp(windStrength, 0.1, 3.0);

      for (let i = 0; i < snowUniforms.length; i++) {
        snowUniforms[i].value = sClamped;
      }
      for (let i = 0; i < carPaintTimeUniforms.length; i++) {
        carPaintTimeUniforms[i].value = elapsedSec;
      }
      for (let i = 0; i < waterMaterials.length; i++) {
        const u = waterMaterials[i]?.uniforms;
        if (!u) continue;
        if (u.uTime) u.uTime.value = elapsedSec;
        if (sunDir && u.uSunDir) (u.uSunDir.value as THREE.Vector3).copy(sunDir).normalize();
      }
    },
  };
}

/**
 * Custom GLSL water shader featuring dual Gerstner swells, Schlick Fresnel
 * sky reflection, Beer-Lambert depth tinting, shore/crest foam, and sun glints.
 */
export function createWaterShaderMaterial(
  options: {
    shallowColor?: THREE.ColorRepresentation;
    deepColor?: THREE.ColorRepresentation;
    skyColor?: THREE.ColorRepresentation;
    sunColor?: THREE.ColorRepresentation;
    opacity?: number;
    waveScale?: number;
  } = {},
): THREE.ShaderMaterial {
  if (webGpuShaderMode) {
    // WebGPU-compatible physical water material (no raw GLSL ShaderMaterial)
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(options.shallowColor ?? 0x1a9ab0).lerp(new THREE.Color(options.deepColor ?? 0x07344d), 0.45),
      roughness: 0.14,
      metalness: 0.15,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: options.opacity ?? 0.9,
    }) as unknown as THREE.ShaderMaterial;
  }
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uShallowColor: { value: new THREE.Color(options.shallowColor ?? 0x1a9ab0) },
      uDeepColor: { value: new THREE.Color(options.deepColor ?? 0x07344d) },
      uSkyColor: { value: new THREE.Color(options.skyColor ?? 0x9ccbf0) },
      uSunColor: { value: new THREE.Color(options.sunColor ?? 0xfff0cf) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.72, 0.52).normalize() },
      uOpacity: { value: options.opacity ?? 0.9 },
      uWaveScale: { value: options.waveScale ?? 1.0 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uWaveScale;
      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vWaveCrest;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        float w1 = sin(worldPos.x * 0.14 + uTime * 1.15) * cos(worldPos.z * 0.11 + uTime * 0.85);
        float w2 = sin((worldPos.x * 0.08 - worldPos.z * 0.18) + uTime * 1.45) * 0.55;
        float w3 = cos(worldPos.x * 0.27 + worldPos.z * 0.23 - uTime * 1.95) * 0.28;
        float h = (w1 + w2 + w3) * 0.14 * uWaveScale;
        worldPos.y += h;

        float dx = (cos(worldPos.x * 0.14 + uTime * 1.15) * 0.14 * cos(worldPos.z * 0.11 + uTime * 0.85)
                  + cos((worldPos.x * 0.08 - worldPos.z * 0.18) + uTime * 1.45) * 0.08 * 0.55) * 0.18 * uWaveScale;
        float dz = (-sin(worldPos.x * 0.14 + uTime * 1.15) * sin(worldPos.z * 0.11 + uTime * 0.85) * 0.11
                  - cos((worldPos.x * 0.08 - worldPos.z * 0.18) + uTime * 1.45) * 0.18 * 0.55) * 0.18 * uWaveScale;

        vNormalW = normalize(vec3(-dx, 1.0, -dz));
        vWorldPos = worldPos.xyz;
        vWaveCrest = smoothstep(0.12, 0.26, h);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uShallowColor;
      uniform vec3 uDeepColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uSunDir;
      uniform float uOpacity;

      varying vec3 vWorldPos;
      varying vec3 vNormalW;
      varying float vWaveCrest;

      float hash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }

      float vnoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash21(i);
        float b = hash21(i + vec2(1.0, 0.0));
        float c = hash21(i + vec2(0.0, 1.0));
        float d = hash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }

      void main() {
        vec2 rippleUv = vWorldPos.xz * 0.35;
        float r1 = vnoise(rippleUv + vec2(uTime * 0.28, uTime * 0.19));
        float r2 = vnoise(rippleUv * 2.2 - vec2(uTime * 0.22, -uTime * 0.31));
        vec3 n = normalize(vNormalW + vec3((r1 - 0.5) * 0.22, 0.0, (r2 - 0.5) * 0.22));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float ndv = clamp(dot(n, V), 0.0, 1.0);
        // Schlick Fresnel reflection (F0 = 0.02 for water)
        float fresnel = 0.02 + 0.98 * pow(1.0 - ndv, 4.2);

        // Beer-Lambert-inspired deep/shallow blend
        float depthMix = clamp(r1 * 0.5 + r2 * 0.3 + (1.0 - ndv) * 0.45, 0.0, 1.0);
        vec3 bodyColor = mix(uShallowColor, uDeepColor, depthMix);

        // Sky reflection & solar specular glint
        vec3 R = reflect(-V, n);
        float skyGrad = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 reflColor = mix(uSkyColor * 0.72, uSkyColor * 1.18, skyGrad);

        vec3 H = normalize(uSunDir + V);
        float sunSpec = pow(max(dot(n, H), 0.0), 192.0) * 1.85;
        float sunBroad = pow(max(dot(n, H), 0.0), 24.0) * 0.22;

        float foamMask = smoothstep(0.64, 0.88, r1 * 0.6 + r2 * 0.45 + vWaveCrest * 0.5);
        vec3 col = mix(bodyColor, reflColor, fresnel * 0.82);
        col += uSunColor * (sunSpec + sunBroad);
        col = mix(col, vec3(0.92, 0.97, 1.0), foamMask * 0.42);

        gl_FragColor = vec4(col, uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.FrontSide,
  });
}

/**
 * Extends a MeshStandardMaterial for physically-inspired snow:
 * adds crisp ice-crystal sparkle glints, cool blue subsurface shadow scatter,
 * and dynamic melt darkening driven by seasonal snowMeltFactor uniform.
 */
export function applySnowPbrShader(
  material: THREE.MeshStandardMaterial,
  registry: ShaderUniformHandles,
): void {
  if (webGpuShaderMode) return;
  const meltUniform = { value: 1.0 };
  registry.snowUniforms.push(meltUniform);
  material.customProgramCacheKey = () => 'unruled-snow-pbr-v1';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uSnowCoverage = meltUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 snowWp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           snowWp = instanceMatrix * snowWp;
         #endif
         snowWp = modelMatrix * snowWp;
         vSnowWorldPos = snowWp.xyz;
         vSnowWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uSnowCoverage;
         varying vec3 vSnowWorldPos;
         varying vec3 vSnowWorldNormal;
         float snowHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
         }
         float snowNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(snowHash(i), snowHash(i + vec2(1.0, 0.0)), f.x),
             mix(snowHash(i + vec2(0.0, 1.0)), snowHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         // Multi-scale world-space drift & tint variation hides repeating snow tile seams
         float snMacro = snowNoise(vSnowWorldPos.xz * 0.032) * 0.65 + snowNoise(vSnowWorldPos.xz * 0.11 + 13.7) * 0.35;
         float snMicro = snowNoise(vSnowWorldPos.xz * 0.42 - 7.3);
         float snTrack = smoothstep(0.55, 0.92, abs(sin(vSnowWorldPos.z * 0.65 + snMacro * 1.4))) * (1.0 - smoothstep(10.0, 18.0, abs(vSnowWorldPos.z)));
         vec3 snowWarm = vec3(0.95, 0.95, 0.96);
         vec3 snowCool = vec3(0.76, 0.84, 0.94);
         diffuseColor.rgb *= mix(snowCool, snowWarm, smoothstep(0.28, 0.78, snMacro));
         diffuseColor.rgb *= mix(0.92, 1.03, snMicro);
         // Subtle compacted blue-grey slush & soil specks along roadside snow shoulders
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.58, 0.60, 0.62), snTrack * 0.22 * uSnowCoverage);
         vec3 sV = normalize(cameraPosition - vSnowWorldPos);
         float rimSSS = pow(1.0 - max(dot(normalize(vSnowWorldNormal), sV), 0.0), 3.0);
         // Subsurface cool ice scattering in oblique winter light
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.74, 0.86, 0.99), rimSSS * 0.26 * uSnowCoverage);
         // Slight slush/damp darkening as spring melt begins
         diffuseColor.rgb *= mix(0.84, 1.0, uSnowCoverage);`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec2 microCell = floor(vSnowWorldPos.xz * 7.5);
         float sparkSeed = snowHash(microCell);
         vec3 sparkDir = normalize(vec3(sparkSeed - 0.5, 0.9, fract(sparkSeed * 19.3) - 0.5));
         vec3 viewDirS = normalize(cameraPosition - vSnowWorldPos);
         float glint = pow(max(dot(reflect(-sparkDir, normalize(vSnowWorldNormal)), viewDirS), 0.0), 48.0);
         float distFade = 1.0 - smoothstep(18.0, 95.0, distance(cameraPosition, vSnowWorldPos));
         gl_FragColor.rgb += vec3(0.95, 0.98, 1.0) * glint * step(0.965, sparkSeed) * 0.9 * distFade * uSnowCoverage;
         #include <dithering_fragment>`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Extends the asphalt road MeshStandardMaterial with dynamic rain/meltwater puddles,
 * tire-track roughness modulation, and Schlick Fresnel specular reflections.
 */
export function applyWetRoadPbrShader(
  material: THREE.MeshStandardMaterial,
  registry: ShaderUniformHandles,
): void {
  if (webGpuShaderMode) return;
  material.customProgramCacheKey = () => 'unruled-wet-road-pbr-v2';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWetTime = registry.wetRoadUniforms.time;
    shader.uniforms.uWetness = registry.wetRoadUniforms.wetness;
    shader.uniforms.uNightFactor = registry.wetRoadUniforms.nightFactor;
    shader.uniforms.uRoadSnow = registry.wetRoadUniforms.snowFactor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vRoadWorldPos;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vRoadWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWetTime;
         uniform float uWetness;
         uniform float uNightFactor;
         uniform float uRoadSnow;
         varying vec3 vRoadWorldPos;
         float roadHash(vec2 p) {
           p = fract(p * vec2(234.34, 435.345));
           p += dot(p, p + 34.23);
           return fract(p.x * p.y);
         }
         float roadNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(roadHash(i), roadHash(i + vec2(1.0, 0.0)), f.x),
             mix(roadHash(i + vec2(0.0, 1.0)), roadHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
         float nPuddle = roadNoise(vRoadWorldPos.xz * 0.075) * 0.65 + roadNoise(vRoadWorldPos.xz * 0.22) * 0.35;
         float puddleMask = smoothstep(0.60 - uWetness * 0.34, 0.76 - uWetness * 0.24, nPuddle) * uWetness;
         // Smooth dark glossy rubber wear in traffic wheel tracks
         float trackBand = smoothstep(0.68, 0.96, abs(sin(vRoadWorldPos.z * 0.55)));
         roughnessFactor = mix(roughnessFactor, 0.36, trackBand * 0.25);
         roughnessFactor = mix(roughnessFactor, 0.06, puddleMask * 0.94);`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float nColor = roadNoise(vRoadWorldPos.xz * 0.075) * 0.65 + roadNoise(vRoadWorldPos.xz * 0.22) * 0.35;
         float wetDark = smoothstep(0.60 - uWetness * 0.34, 0.76 - uWetness * 0.24, nColor) * uWetness;
         diffuseColor.rgb *= mix(1.0, 0.52, wetDark);
         // Age-based dirt patches & mossy edge dusting along road shoulders
         float wearAge = roadNoise(vRoadWorldPos.xz * 0.025);
         float mossPatch = smoothstep(0.62, 0.85, roadNoise(vRoadWorldPos.xz * 0.16)) * smoothstep(6.2, 9.2, abs(vRoadWorldPos.z));
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.18, 0.24, 0.13), mossPatch * 0.55 * (1.0 - uRoadSnow * 0.65));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.82 + vec3(0.05, 0.04, 0.03), wearAge * 0.35);
         // Melted snow lingering along road edges when cold
         float slushEdge = smoothstep(5.4, 9.0, abs(vRoadWorldPos.z)) * smoothstep(0.35, 0.75, nColor) * uRoadSnow * 0.55;
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.84, 0.88, 0.92), slushEdge);`,
      )
      .replace(
        '#include <dithering_fragment>',
        `float nRef = roadNoise(vRoadWorldPos.xz * 0.075) * 0.65 + roadNoise(vRoadWorldPos.xz * 0.22) * 0.35;
         float rPuddle = smoothstep(0.60 - uWetness * 0.34, 0.76 - uWetness * 0.24, nRef) * uWetness;
         vec3 rView = normalize(cameraPosition - vRoadWorldPos);
         float rFresnel = pow(1.0 - max(rView.y, 0.0), 3.3);
         float ripple = sin(vRoadWorldPos.x * 3.1 + uWetTime * 2.4) * cos(vRoadWorldPos.z * 3.1 - uWetTime * 2.0) * 0.045;
         vec3 daySky = vec3(0.56, 0.70, 0.88) + ripple;
         vec3 nightSky = vec3(0.09, 0.14, 0.24) + ripple * 0.35;
         vec3 skyBounce = mix(daySky, nightSky, uNightFactor);
         // Warm amber streetlight & neon shop-sign reflections smeared across wet night pavement
         float shopBand = smoothstep(4.5, 9.0, abs(vRoadWorldPos.z));
         float signHue = roadNoise(vec2(floor(vRoadWorldPos.x * 0.08), 1.3));
         vec3 signTint = mix(vec3(1.0, 0.66, 0.26), vec3(0.95, 0.32, 0.42), step(0.55, signHue));
         signTint = mix(signTint, vec3(0.28, 0.78, 1.0), step(0.82, signHue));
         float streak = pow(max(0.0, sin(vRoadWorldPos.x * 0.26) * 0.5 + 0.5), 4.0);
         vec3 nightNeon = signTint * streak * shopBand * uNightFactor * 0.65;
         gl_FragColor.rgb = mix(gl_FragColor.rgb, skyBounce, rPuddle * rFresnel * 0.56);
         gl_FragColor.rgb += nightNeon * (0.28 + rPuddle * 0.92) * (0.35 + rFresnel * 0.65);
         #include <dithering_fragment>`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Adds world-space building weathering to wall materials:
 * darker damp water stains rising from ground level, vertical rust drips,
 * and peeling paint patches that vary naturally across every building.
 */
export function applyWeatheredWallShader(
  material: THREE.MeshStandardMaterial,
  seedOffset = 0,
): void {
  if (webGpuShaderMode) return;
  material.customProgramCacheKey = () => `unruled-weathered-wall-${Math.round(seedOffset * 10)}`;
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWallWorldPos;
         varying vec3 vWallNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 ww = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           ww = instanceMatrix * ww;
         #endif
         ww = modelMatrix * ww;
         vWallWorldPos = ww.xyz;
         vWallNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWallWorldPos;
         varying vec3 vWallNormal;
         float wHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
         }
         float wNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
             mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float sideCoord = abs(vWallNormal.x) > 0.5 ? vWallWorldPos.z : vWallWorldPos.x;
         // Lower-wall damp / splashback water stain (darker & slightly mossy near ground)
         float groundRise = 1.0 - smoothstep(0.0, 2.75 + wNoise(vec2(sideCoord * 0.25, 1.0)) * 1.1, vWallWorldPos.y);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.56 * vec3(0.92, 0.96, 0.88), groundRise * 0.62);
         // Vertical rainwater / rust streaks dripping down walls
         float drip = smoothstep(0.66, 0.92, wNoise(vec2(sideCoord * 0.65, vWallWorldPos.y * 0.08)));
         float topMask = smoothstep(1.2, 6.0, vWallWorldPos.y);
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.46, 0.25, 0.14), drip * topMask * 0.26);
         // Subtle peeling paint blotches
         float peel = smoothstep(0.72, 0.84, wNoise(vec2(sideCoord * 0.42, vWallWorldPos.y * 0.42)));
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.78 + vec3(0.08, 0.06, 0.04), peel * 0.35);`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Adds warm glowing night interiors to building window meshes:
 * per-window deterministic lit/dark mix, half-drawn curtains, and subtle flickering TVs.
 */
export function applyNightWindowShader(
  material: THREE.MeshStandardMaterial,
  registry: ShaderUniformHandles,
): void {
  if (webGpuShaderMode) return;
  material.customProgramCacheKey = () => 'unruled-night-window-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWinTime = registry.nightWindowUniforms.time;
    shader.uniforms.uWinNight = registry.nightWindowUniforms.nightFactor;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vWinWorldPos;
         varying vec2 vWinUv;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 winWp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           winWp = instanceMatrix * winWp;
         #endif
         winWp = modelMatrix * winWp;
         vWinWorldPos = winWp.xyz;
         vWinUv = uv;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWinTime;
         uniform float uWinNight;
         varying vec3 vWinWorldPos;
         varying vec2 vWinUv;
         float winHash(vec3 p) {
           p = fract(p * 0.3183099 + vec3(0.11, 0.27, 0.43));
           p *= 17.0;
           return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
         }`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         vec3 winCell = floor(vWinWorldPos * 0.55);
         float winSeed = winHash(winCell);
         float isLit = step(0.32, winSeed);
         float isTv = step(0.82, winSeed);
         float hasCurtain = step(0.45, fract(winSeed * 7.13));
         float curtainMask = mix(1.0, smoothstep(0.08, 0.38, abs(vWinUv.x - 0.5)) * 0.55 + 0.45, hasCurtain);
         vec3 warmRoom = mix(vec3(1.0, 0.72, 0.34), vec3(1.0, 0.86, 0.56), fract(winSeed * 3.7));
         float tvFlicker = 0.72 + 0.28 * sin(uWinTime * 9.5 + winSeed * 40.0) * cos(uWinTime * 5.2 + winSeed * 17.0);
         vec3 tvRoom = vec3(0.42, 0.68, 1.0) * tvFlicker;
         vec3 nightGlow = mix(warmRoom, tvRoom, isTv) * isLit * curtainMask;
         totalEmissiveRadiance += nightGlow * uWinNight * 1.45;`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Extends vehicle MeshPhysicalMaterial paint with metallic micro-flake glints
 * and dual-tone Fresnel clearcoat depth.
 */
export function applyCarPaintFlakeShader(
  material: THREE.MeshPhysicalMaterial,
  registry: ShaderUniformHandles,
): void {
  if (webGpuShaderMode) return;
  const timeUniform = { value: 0 };
  registry.carPaintTimeUniforms.push(timeUniform);
  material.customProgramCacheKey = () => 'unruled-carpaint-flake-v1';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPaintTime = timeUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vPaintWorldPos;
         varying vec3 vPaintWorldNormal;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vPaintWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
         vPaintWorldNormal = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uPaintTime;
         varying vec3 vPaintWorldPos;
         varying vec3 vPaintWorldNormal;
         float paintHash(vec3 p) {
           p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3));
           p *= 17.0;
           return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
         }`,
      )
      .replace(
        '#include <dithering_fragment>',
        `vec3 pV = normalize(cameraPosition - vPaintWorldPos);
         vec3 pN = normalize(vPaintWorldNormal);
         float coatFresnel = pow(1.0 - max(dot(pN, pV), 0.0), 4.0);
         float flake = paintHash(floor(vPaintWorldPos * 110.0));
         float nearMask = 1.0 - smoothstep(6.0, 28.0, distance(cameraPosition, vPaintWorldPos));
         float sparkle = step(0.95, flake) * (0.35 + 0.65 * max(dot(pN, normalize(vec3(0.4, 0.85, 0.35))), 0.0));
         gl_FragColor.rgb += gl_FragColor.rgb * coatFresnel * 0.26 + vec3(0.9, 0.94, 1.0) * sparkle * 0.18 * nearMask;
         #include <dithering_fragment>`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Vertex-level swaying cloth shader for balcony laundry driven by the shared
 * world-space wind noise field (same wind also drives scarf/hair sway).
 */
export function applyWindClothShader(
  material: THREE.MeshStandardMaterial,
  registry: ShaderUniformHandles,
): void {
  if (webGpuShaderMode) return;
  material.customProgramCacheKey = () => 'unruled-wind-cloth-v1';
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = registry.windUniforms.time;
    shader.uniforms.uWindStrength = registry.windUniforms.strength;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uWindTime;
         uniform float uWindStrength;`,
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vec4 clothWorld = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           clothWorld = instanceMatrix * clothWorld;
         #endif
         clothWorld = modelMatrix * clothWorld;
         // Pin top edge (local y > 0.2), let bottom edge ripple & swing freely
         float hang = clamp((0.34 - position.y) / 0.68, 0.0, 1.0);
         float gust = sin(uWindTime * 2.1 + clothWorld.x * 0.35 + clothWorld.z * 0.22);
         float flutter = sin(uWindTime * 5.8 + clothWorld.x * 1.4 - position.y * 4.5) * 0.35;
         transformed.z += (gust * 0.14 + flutter * 0.08) * hang * hang * uWindStrength;
         transformed.x += cos(uWindTime * 1.7 + clothWorld.z * 0.4) * 0.04 * hang * uWindStrength;`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Upward-facing snow accumulation shader for roofs, ledges, and trims.
 * Blends crisp uneven snow wherever world normal faces upward based on noise
 * and live world snow accumulation uniform.
 */
export function applyUpwardSnowShader(
  material: THREE.MeshStandardMaterial,
  registry: ShaderUniformHandles,
): void {
  if (webGpuShaderMode) return;
  const snowUniform = { value: 1.0 };
  registry.snowUniforms.push(snowUniform);
  material.customProgramCacheKey = () => 'unruled-upward-snow-v1';

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uRoofSnow = snowUniform;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         varying vec3 vUpSnowPos;
         varying vec3 vUpSnowNorm;`,
      )
      .replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vec4 upWp = vec4(transformed, 1.0);
         #ifdef USE_INSTANCING
           upWp = instanceMatrix * upWp;
         #endif
         upWp = modelMatrix * upWp;
         vUpSnowPos = upWp.xyz;
         vUpSnowNorm = normalize(mat3(modelMatrix) * objectNormal);`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uRoofSnow;
         varying vec3 vUpSnowPos;
         varying vec3 vUpSnowNorm;
         float upHash(vec2 p) {
           return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
         }
         float upNoise(vec2 p) {
           vec2 i = floor(p);
           vec2 f = fract(p);
           f = f * f * (3.0 - 2.0 * f);
           return mix(
             mix(upHash(i), upHash(i + vec2(1.0, 0.0)), f.x),
             mix(upHash(i + vec2(0.0, 1.0)), upHash(i + vec2(1.0, 1.0)), f.x),
             f.y
           );
         }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
         float upFace = smoothstep(0.45, 0.88, vUpSnowNorm.y);
         float breakup = upNoise(vUpSnowPos.xz * 0.45) * 0.6 + upNoise(vUpSnowPos.xz * 1.4) * 0.4;
         float cover = smoothstep(0.28 - uRoofSnow * 0.25, 0.65 - uRoofSnow * 0.12, upFace * breakup) * uRoofSnow;
         diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.93, 0.96, 1.0), cover * 0.92);`,
      );
  };
  material.needsUpdate = true;
}

/**
 * Low-spot puddle shader reflecting the sky/night neon with slowly moving ripple normals.
 */
export function createPuddleMaterial(
  registry: ShaderUniformHandles,
): THREE.ShaderMaterial {
  if (webGpuShaderMode) {
    return new THREE.MeshPhysicalMaterial({
      color: 0x3b6384,
      roughness: 0.08,
      metalness: 0.35,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    }) as unknown as THREE.ShaderMaterial;
  }
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: registry.wetRoadUniforms.time,
      uWetness: registry.wetRoadUniforms.wetness,
      uNightFactor: registry.wetRoadUniforms.nightFactor,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec4 wp = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          wp = instanceMatrix * wp;
        #endif
        wp = modelMatrix * wp;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uWetness;
      uniform float uNightFactor;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float pHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float pNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(pHash(i), pHash(i + vec2(1.0, 0.0)), f.x),
          mix(pHash(i + vec2(0.0, 1.0)), pHash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float wobble = pNoise(vWorldPos.xz * 0.4) * 0.25;
        float edge = 1.0 - smoothstep(0.52, 0.96, length(centered) + wobble);
        if (edge < 0.02 || uWetness < 0.05) discard;

        // Animated rain ripple normal perturbation
        float r1 = sin(length(vUv - vec2(0.42, 0.56)) * 28.0 - uTime * 3.8);
        float r2 = sin(length(vUv - vec2(0.68, 0.35)) * 22.0 - uTime * 3.1 + 1.5);
        vec3 n = normalize(vec3((r1 + r2) * 0.045, 1.0, (r1 - r2) * 0.045));

        vec3 V = normalize(cameraPosition - vWorldPos);
        float fresnel = 0.08 + 0.92 * pow(1.0 - max(dot(n, V), 0.0), 3.6);
        vec3 daySky = vec3(0.58, 0.75, 0.94);
        vec3 nightSky = vec3(0.08, 0.13, 0.24) + vec3(0.45, 0.28, 0.12) * max(0.0, sin(vWorldPos.x * 0.35));
        vec3 col = mix(daySky, nightSky, uNightFactor) + vec3(0.06) * (r1 + r2);
        gl_FragColor = vec4(col, edge * clamp(0.28 + fresnel * 0.62, 0.0, 0.86) * uWetness);
      }
    `,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
  });
  return mat;
}

