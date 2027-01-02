import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const CinematicGradeAoShader = {
  uniforms: {
    tDiffuse: { value: null },
    uResolution: { value: new THREE.Vector2(1280, 720) },
    uAoEnabled: { value: 1.0 },
    uAoStrength: { value: 0.22 },
    uVignette: { value: 0.1 },
    uChromatic: { value: 0.0 },
    uContrast: { value: 1.04 },
    uSaturation: { value: 1.06 },
    uSharpen: { value: 0.18 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform vec2 uResolution;
    uniform float uAoEnabled;
    uniform float uAoStrength;
    uniform float uVignette;
    uniform float uChromatic;
    uniform float uContrast;
    uniform float uSaturation;
    uniform float uSharpen;
    varying vec2 vUv;

    float lumaOf(vec3 c) {
      return dot(c, vec3(0.2126, 0.7152, 0.0722));
    }

    // Tone-compress HDR linear luma to [0, 1] so bright skies & snow never create dark halo rings
    float safeLuma(vec3 c) {
      float l = max(0.0, lumaOf(c));
      return l / (1.0 + l);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);
      vec2 texel = 1.0 / max(uResolution, vec2(1.0));

      vec3 col;
      if (uChromatic > 0.0002) {
        vec2 shift = centered * uChromatic * dist;
        col.r = texture2D(tDiffuse, vUv + shift).r;
        col.g = texture2D(tDiffuse, vUv).g;
        col.b = texture2D(tDiffuse, vUv - shift).b;
      } else {
        col = texture2D(tDiffuse, vUv).rgb;
      }

      col = max(col, 0.0);

      vec3 cR = max(texture2D(tDiffuse, vUv + vec2(texel.x, 0.0)).rgb, 0.0);
      vec3 cL = max(texture2D(tDiffuse, vUv - vec2(texel.x, 0.0)).rgb, 0.0);
      vec3 cU = max(texture2D(tDiffuse, vUv + vec2(0.0, texel.y)).rgb, 0.0);
      vec3 cD = max(texture2D(tDiffuse, vUv - vec2(0.0, texel.y)).rgb, 0.0);

      // Gentle unsharp mask for crisp architectural trims, wires, and brick joints
      if (uSharpen > 0.001) {
        vec3 blur = (cR + cL + cU + cD) * 0.25;
        vec3 detail = clamp(col - blur, vec3(-0.16), vec3(0.16));
        col = max(col + detail * uSharpen, 0.0);
      }

      // Multi-ring HDR-safe crevice & wall-base ambient occlusion (1px + 3px radius)
      // Masks out high-luminance sky silhouettes so sunlit roofs/snow stay clean.
      if (uAoEnabled > 0.5) {
        float lumC = safeLuma(col);
        float avgNear = (safeLuma(cR) + safeLuma(cL) + safeLuma(cU) + safeLuma(cD)) * 0.25;

        vec2 off = texel * 3.0;
        float d1 = safeLuma(max(texture2D(tDiffuse, vUv + vec2( off.x,  off.y)).rgb, 0.0));
        float d2 = safeLuma(max(texture2D(tDiffuse, vUv + vec2(-off.x,  off.y)).rgb, 0.0));
        float d3 = safeLuma(max(texture2D(tDiffuse, vUv + vec2( off.x, -off.y)).rgb, 0.0));
        float d4 = safeLuma(max(texture2D(tDiffuse, vUv + vec2(-off.x, -off.y)).rgb, 0.0));
        float avgWide = (d1 + d2 + d3 + d4) * 0.25;

        float skyMask = 1.0 - smoothstep(0.56, 0.86, lumC);
        float nearCrease = clamp((avgNear - lumC) * 1.35, 0.0, 0.42);
        float wideCrease = clamp((avgWide - lumC) * 0.95, 0.0, 0.36);
        float ao = (nearCrease * 0.62 + wideCrease * 0.38) * skyMask;
        col *= 1.0 - ao * uAoStrength;
      }

      // Gentle linear-safe contrast around photographic 18% middle grey (preserves snow highlights)
      col = max(pow(max(col, 0.0001) / 0.18, vec3(uContrast)) * 0.18, 0.0);

      // Subtle natural saturation balance
      float luma = lumaOf(col);
      col = max(mix(vec3(luma), col, uSaturation), 0.0);

      // Subtle optical edge vignette
      float vig = 1.0 - smoothstep(0.56, 0.99, dist) * uVignette;
      col *= vig;

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

export interface PostPipeline {
  composer: EffectComposer;
  bloomPass: UnrealBloomPass;
  gradePass: ShaderPass;
  smaaPass: SMAAPass;
  outputPass: OutputPass;
  setQuality: (bloomEnabled: boolean, aoEnabled: boolean, isUltra?: boolean) => void;
  setSpeedRatio: (speed01: number) => void;
  setSize: (width: number, height: number) => void;
  render: () => void;
  dispose: () => void;
}

export function createPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number,
  bloomEnabled: boolean,
  aoEnabled: boolean,
  isUltra = false,
): PostPipeline {
  const safeW = Math.max(1, width);
  const safeH = Math.max(1, height);
  const pr = renderer.getPixelRatio();
  const rtW = Math.max(1, Math.floor(safeW * pr));
  const rtH = Math.max(1, Math.floor(safeH * pr));
  const bloomW = Math.max(1, Math.floor(rtW * 0.5));
  const bloomH = Math.max(1, Math.floor(rtH * 0.5));

  // Explicit HalfFloatType render target with no stencil/MSAA to avoid integrated-GPU stalls
  const renderTarget = new THREE.WebGLRenderTarget(rtW, rtH, {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    depthBuffer: true,
    stencilBuffer: false,
    samples: 0,
  });

  const composer = new EffectComposer(renderer, renderTarget);
  composer.setPixelRatio(pr);
  composer.setSize(safeW, safeH);
  composer.addPass(new RenderPass(scene, camera));

  // Half-resolution HDR bloom pass (threshold 2.25) so only bright lights/glints bloom fast
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(bloomW, bloomH),
    isUltra ? 0.065 : 0.048,
    0.24,
    2.25,
  );
  bloomPass.enabled = bloomEnabled;
  composer.addPass(bloomPass);

  const gradePass = new ShaderPass(CinematicGradeAoShader);
  gradePass.uniforms.uResolution.value.set(rtW, rtH);
  gradePass.uniforms.uAoEnabled.value = aoEnabled ? 1.0 : 0.0;
  gradePass.uniforms.uAoStrength.value = isUltra ? 0.24 : 0.18;
  gradePass.uniforms.uContrast.value = isUltra ? 1.05 : aoEnabled ? 1.04 : 1.02;
  gradePass.uniforms.uSaturation.value = isUltra ? 1.08 : aoEnabled ? 1.06 : 1.02;
  gradePass.uniforms.uSharpen.value = isUltra ? 0.22 : aoEnabled ? 0.14 : 0.0;
  composer.addPass(gradePass);

  // SMAAPass runs in linear-sRGB before OutputPass; keep enabled only on Ultra since WebGLRenderer uses antialias: true
  const smaaPass = new SMAAPass();
  smaaPass.setSize(rtW, rtH);
  smaaPass.enabled = isUltra;
  composer.addPass(smaaPass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  return {
    composer,
    bloomPass,
    gradePass,
    smaaPass,
    outputPass,
    setQuality(nextBloom: boolean, nextAo: boolean, nextUltra = false) {
      bloomPass.enabled = nextBloom;
      bloomPass.strength = nextUltra ? 0.065 : 0.048;
      bloomPass.threshold = 2.25;
      bloomPass.radius = 0.24;
      gradePass.uniforms.uAoEnabled.value = nextAo ? 1.0 : 0.0;
      gradePass.uniforms.uAoStrength.value = nextUltra ? 0.24 : 0.18;
      gradePass.uniforms.uContrast.value = nextUltra ? 1.05 : nextAo ? 1.04 : 1.02;
      gradePass.uniforms.uSaturation.value = nextUltra ? 1.08 : nextAo ? 1.06 : 1.02;
      gradePass.uniforms.uSharpen.value = nextUltra ? 0.22 : nextAo ? 0.14 : 0.0;
      smaaPass.enabled = nextUltra;
    },
    setSpeedRatio(speed01: number) {
      const clamped = THREE.MathUtils.clamp(speed01, 0, 1);
      gradePass.uniforms.uChromatic.value = clamped * 0.0022;
      gradePass.uniforms.uVignette.value = 0.1 + clamped * 0.1;
    },
    setSize(w: number, h: number) {
      const nw = Math.max(1, w);
      const nh = Math.max(1, h);
      const ratio = renderer.getPixelRatio();
      const targetW = Math.max(1, Math.floor(nw * ratio));
      const targetH = Math.max(1, Math.floor(nh * ratio));
      composer.setPixelRatio(ratio);
      composer.setSize(nw, nh);
      bloomPass.setSize(Math.max(1, Math.floor(targetW * 0.5)), Math.max(1, Math.floor(targetH * 0.5)));
      gradePass.uniforms.uResolution.value.set(targetW, targetH);
      smaaPass.setSize(targetW, targetH);
    },
    render() {
      composer.render();
    },
    dispose() {
      bloomPass.dispose();
      smaaPass.dispose();
      outputPass.dispose();
      composer.dispose();
      renderTarget.dispose();
    },
  };
}
