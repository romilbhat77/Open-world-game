import * as THREE from 'three';

function hash2D(ix: number, iy: number, seed: number): number {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) >>> 0;
  n = Math.imul(n, 1274126177) >>> 0;
  return (n ^ (n >>> 16)) >>> 0;
}

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function gradDot(hash: number, dx: number, dy: number): number {
  const angle = ((hash & 255) / 256) * Math.PI * 2;
  return Math.cos(angle) * dx + Math.sin(angle) * dy;
}

/**
 * Tileable 2D Perlin-style gradient noise on integer period [0, period).
 * Returns value approximately in [-1, 1].
 */
export function tileableGradientNoise2D(
  x: number,
  y: number,
  periodX: number,
  periodY: number,
  seed: number,
): number {
  const px = Math.max(1, Math.round(periodX));
  const py = Math.max(1, Math.round(periodY));

  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = x - x0;
  const fy = y - y0;

  const u = fade(fx);
  const v = fade(fy);

  const wx0 = ((x0 % px) + px) % px;
  const wy0 = ((y0 % py) + py) % py;
  const wx1 = (wx0 + 1) % px;
  const wy1 = (wy0 + 1) % py;

  const n00 = gradDot(hash2D(wx0, wy0, seed), fx, fy);
  const n10 = gradDot(hash2D(wx1, wy0, seed), fx - 1, fy);
  const n01 = gradDot(hash2D(wx0, wy1, seed), fx, fy - 1);
  const n11 = gradDot(hash2D(wx1, wy1, seed), fx - 1, fy - 1);

  return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v) * 1.414;
}

/**
 * Multi-octave tileable Fractal Brownian Motion (fBM) returning [0, 1].
 */
export function tileableFbm2D(
  u: number,
  v: number,
  baseFreqX: number,
  baseFreqY: number,
  octaves: number,
  seed: number,
): number {
  let value = 0;
  let amp = 0.5;
  let ampSum = 0;
  let freqX = baseFreqX;
  let freqY = baseFreqY;

  for (let o = 0; o < octaves; o++) {
    value += tileableGradientNoise2D(u * freqX, v * freqY, freqX, freqY, seed + o * 97) * amp;
    ampSum += amp;
    amp *= 0.5;
    freqX *= 2;
    freqY *= 2;
  }

  return Math.max(0, Math.min(1, 0.5 + 0.5 * (value / Math.max(0.0001, ampSum))));
}

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

/**
 * Converts a normalized Float32Array heightmap [0..1] into a tangent-space normal map canvas
 * using Sobel edge filtering with wrap-around tiling.
 */
export function createNormalCanvasFromHeight(
  height: Float32Array,
  size: number,
  strength: number,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const sample = (x: number, y: number): number => {
    const wx = ((x % size) + size) % size;
    const wy = ((y % size) + size) % size;
    return height[wy * size + wx];
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const tl = sample(x - 1, y - 1);
      const t = sample(x, y - 1);
      const tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y);
      const r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1);
      const b = sample(x, y + 1);
      const br = sample(x + 1, y + 1);

      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.sqrt(dx * dx + dy * dy + dz * dz);

      const idx = (y * size + x) * 4;
      d[idx] = clampByte((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = clampByte((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = clampByte((dz * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export function createRoughnessCanvasFromHeight(
  height: Float32Array,
  size: number,
  minRoughness: number,
  maxRoughness: number,
  invert = true,
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let i = 0; i < size * size; i++) {
    const h = invert ? 1 - height[i] : height[i];
    const v = clampByte((minRoughness + (maxRoughness - minRoughness) * h) * 255);
    const idx = i * 4;
    d[idx] = v;
    d[idx + 1] = v;
    d[idx + 2] = v;
    d[idx + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export interface ProceduralSurfaceCanvases {
  albedo: HTMLCanvasElement;
  bump: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  roughness: HTMLCanvasElement;
}

export function buildProceduralAsphalt(size = 512): ProceduralSurfaceCanvases {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const btx = bump.getContext('2d')!;
  const bImg = btx.createImageData(size, size);
  const bd = bImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileableFbm2D(u, v, 6, 6, 3, 101);
      const mid = tileableFbm2D(u, v, 20, 20, 3, 211);
      const grain = ((hash2D(x, y, 8831) & 1023) / 1023) * 0.22;
      // Dual-lane weathered tire tracks & dark rubber skid marks
      const laneA = Math.exp(-Math.pow((u - 0.28) * 14, 2));
      const laneB = Math.exp(-Math.pow((u - 0.72) * 14, 2));
      const tirePolish = (laneA + laneB) * (0.45 + 0.55 * mid);
      const skidMask = Math.max(
        0,
        Math.sin(v * Math.PI * 6 + macro * 2.1) > 0.78 ? (laneA * 0.9 + laneB * 0.45) : 0,
      );
      // Spider/frost crack network with dark recessed crevices
      const ridge1 = Math.abs(tileableGradientNoise2D(u * 10, v * 10, 10, 10, 409));
      const ridge2 = Math.abs(tileableGradientNoise2D(u * 20, v * 20, 20, 20, 617));
      const crack = (ridge1 < 0.036 ? (0.036 - ridge1) / 0.036 : 0) * 0.8 +
        (ridge2 < 0.02 ? (0.02 - ridge2) / 0.02 : 0) * 0.45;
      // Subtle iridescent oil stains near lane centers
      const oilPatch = tileableFbm2D(u, v, 5, 5, 2, 919);
      const oil = oilPatch > 0.73 ? (oilPatch - 0.73) / 0.27 : 0;
      const oilCenterMask = Math.exp(-Math.pow((u - 0.5) * 3.8, 2));
      const oilAmt = oil * oilCenterMask * 0.85;
      // Road-edge dirt & green moss creeping in from curbs
      const edgeDist = Math.min(u, 1 - u);
      const edgeFactor = Math.max(0, 1 - edgeDist / 0.14);
      const mossNoise = tileableFbm2D(u, v, 12, 12, 3, 1483);
      const mossAmt = edgeFactor * edgeFactor * Math.max(0, mossNoise - 0.42) * 1.65;
      const dirtAmt = edgeFactor * (0.25 + 0.55 * macro);

      const h = Math.max(0, Math.min(1, macro * 0.4 + mid * 0.35 + grain - crack * 0.42 + mossAmt * 0.15));
      const i = y * size + x;
      height[i] = h;

      let r = 34 + h * 34 + tirePolish * 16 - crack * 18 - skidMask * 16;
      let g = 37 + h * 34 + tirePolish * 16 - crack * 18 - skidMask * 16;
      let b = 42 + h * 35 + tirePolish * 20 - crack * 16 - skidMask * 15;
      // Warm dusty dirt near road edges
      r = lerp(r, 98 + mid * 24, dirtAmt * 0.58);
      g = lerp(g, 86 + mid * 20, dirtAmt * 0.58);
      b = lerp(b, 68 + mid * 16, dirtAmt * 0.58);
      // Damp curb moss patches
      r = lerp(r, 48 + mid * 18, Math.min(0.85, mossAmt));
      g = lerp(g, 76 + mid * 26, Math.min(0.85, mossAmt));
      b = lerp(b, 38 + mid * 14, Math.min(0.85, mossAmt));
      // Subtle dark oil stain with faint teal/amber sheen
      if (oilAmt > 0.02) {
        const sheen = Math.sin((u + v) * 42) * 0.5 + 0.5;
        r = lerp(r, 20 + sheen * 18, oilAmt * 0.65);
        g = lerp(g, 20 + (1 - sheen) * 20, oilAmt * 0.65);
        b = lerp(b, 26 + sheen * 24, oilAmt * 0.65);
      }

      const idx = i * 4;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;

      const bv = clampByte(h * 255);
      bd[idx] = bv;
      bd[idx + 1] = bv;
      bd[idx + 2] = bv;
      bd[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  btx.putImageData(bImg, 0, 0);

  return {
    albedo,
    bump,
    normal: createNormalCanvasFromHeight(height, size, 2.7),
    roughness: createRoughnessCanvasFromHeight(height, size, 0.44, 0.92, true),
  };
}

export function buildProceduralSnow(size = 256): ProceduralSurfaceCanvases {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const btx = bump.getContext('2d')!;
  const bImg = btx.createImageData(size, size);
  const bd = bImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      // Anisotropic wind-swept snow drifts
      const drift = tileableFbm2D(u, v, 4, 10, 4, 991);
      const powder = tileableFbm2D(u, v, 18, 18, 2, 1307);
      const sparkleSeed = hash2D(x, y, 7919) & 4095;
      const sparkle = sparkleSeed > 4065 ? 0.14 : 0;

      const h = Math.max(0, Math.min(1, drift * 0.72 + powder * 0.28 + sparkle * 0.4));
      const i = y * size + x;
      height[i] = h;

      const idx = i * 4;
      d[idx] = clampByte(208 + h * 47 + sparkle * 30);
      d[idx + 1] = clampByte(223 + h * 32 + sparkle * 24);
      d[idx + 2] = clampByte(241 + h * 14 + sparkle * 14);
      d[idx + 3] = 255;

      const bv = clampByte(h * 255);
      bd[idx] = bv;
      bd[idx + 1] = bv;
      bd[idx + 2] = bv;
      bd[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  btx.putImageData(bImg, 0, 0);

  return {
    albedo,
    bump,
    normal: createNormalCanvasFromHeight(height, size, 1.8),
    roughness: createRoughnessCanvasFromHeight(height, size, 0.58, 0.94, true),
  };
}

export function buildProceduralTerrain(size = 256): { albedo: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileableFbm2D(u, v, 5, 5, 4, 6021);
      const detail = tileableFbm2D(u, v, 16, 16, 2, 6197);
      const h = macro * 0.68 + detail * 0.32;
      const i = y * size + x;
      height[i] = h;

      // Blend warm sandy loam, olive meadow, and lush green tufts
      const dry = Math.max(0, Math.min(1, (h - 0.48) * 2.2));
      const r = lerp(96, 168, dry) + (detail - 0.5) * 20;
      const g = lerp(124, 150, dry) + (detail - 0.5) * 18;
      const b = lerp(70, 98, dry) + (detail - 0.5) * 12;

      const idx = i * 4;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return {
    albedo,
    normal: createNormalCanvasFromHeight(height, size, 1.9),
  };
}

export function buildProceduralPlaster(size = 256): { albedo: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(y / 32);
    const inHorzJoint = y % 32 < 2;
    const offset = row % 2 === 0 ? 0 : 32;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const inVertJoint = (x + offset) % 64 < 2;
      const stucco = tileableFbm2D(u, v, 10, 10, 3, 2219);
      const grime = tileableFbm2D(u, v, 4, 4, 2, 2309);
      // Peeling paint patches revealing recessed raw undercoat
      const peelNoise = tileableFbm2D(u, v, 6, 6, 3, 2741);
      const isPeel = peelNoise > 0.72;
      const peelEdge = Math.abs(peelNoise - 0.72) < 0.025 ? 0.25 : 0;
      // Vertical rust & water runoff streaks
      const streak = tileableFbm2D(u, v * 0.25, 14, 3, 2, 3119);
      const rustMask = Math.max(0, streak - 0.68) * 3.1 * (0.35 + 0.65 * Math.sin(v * Math.PI));
      // Lower damp/water stain darker near bottom of texture
      const damp = Math.pow(Math.max(0, v - 0.48) / 0.52, 1.55) * (0.45 + 0.55 * grime);
      const joint = inHorzJoint || inVertJoint ? 0.28 : 0;
      const h = Math.max(0, Math.min(1, stucco * 0.72 + grime * 0.28 - joint - (isPeel ? 0.16 : 0) + peelEdge));
      const i = y * size + x;
      height[i] = h;

      let r = 204 + stucco * 34 - grime * 22 - joint * 58;
      let g = 199 + stucco * 32 - grime * 22 - joint * 58;
      let b = 192 + stucco * 28 - grime * 20 - joint * 56;
      if (isPeel) {
        r = lerp(r, 152 + stucco * 22, 0.72);
        g = lerp(g, 134 + stucco * 18, 0.72);
        b = lerp(b, 118 + stucco * 15, 0.72);
      }
      if (rustMask > 0.02) {
        r = lerp(r, 138, rustMask * 0.46);
        g = lerp(g, 74, rustMask * 0.46);
        b = lerp(b, 44, rustMask * 0.46);
      }
      // Damp moss-tinted darkening lower on the wall
      r = lerp(r, r * 0.58 - 6, damp * 0.68);
      g = lerp(g, g * 0.62, damp * 0.68);
      b = lerp(b, b * 0.56 - 4, damp * 0.68);

      const idx = i * 4;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return {
    albedo,
    normal: createNormalCanvasFromHeight(height, size, 2.5),
  };
}

export function buildProceduralTimber(size = 256): { albedo: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const plankH = size / 8;
  for (let y = 0; y < size; y++) {
    const v = y / size;
    const plankIdx = Math.floor(y / plankH);
    const localY = y % plankH;
    const seam = localY < 2 ? 0.42 : 0;
    const plankBias = ((hash2D(plankIdx, 11, 771) & 255) / 255 - 0.5) * 0.14;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const grain = tileableFbm2D(u, v, 3, 24, 3, 771 + plankIdx * 17);
      const ring = Math.sin((v * 28 + grain * 2.4) * Math.PI) * 0.5 + 0.5;
      const h = Math.max(0, Math.min(1, grain * 0.62 + ring * 0.28 + plankBias - seam));
      const i = y * size + x;
      height[i] = h;

      const shade = 205 + h * 46 - seam * 80;
      const idx = i * 4;
      d[idx] = clampByte(shade);
      d[idx + 1] = clampByte(shade - 2);
      d[idx + 2] = clampByte(shade - 6);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return {
    albedo,
    normal: createNormalCanvasFromHeight(height, size, 2.0),
  };
}

export function buildProceduralParkGrass(size = 256): HTMLCanvasElement {
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const blades = tileableFbm2D(u, v, 14, 14, 3, 4499);
      const frost = tileableFbm2D(u, v, 4, 4, 2, 4637);
      const snowMix = frost > 0.64 ? (frost - 0.64) / 0.36 : 0;

      const gr = lerp(52, 86, blades);
      const gg = lerp(84, 128, blades);
      const gb = lerp(60, 88, blades);
      const idx = (y * size + x) * 4;
      d[idx] = clampByte(lerp(gr, 232, snowMix * 0.68));
      d[idx + 1] = clampByte(lerp(gg, 242, snowMix * 0.68));
      d[idx + 2] = clampByte(lerp(gb, 250, snowMix * 0.68));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return albedo;
}

export function buildProceduralWater(size = 256): { albedo: HTMLCanvasElement; normal: HTMLCanvasElement } {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const waveA = tileableFbm2D(u, v, 6, 12, 3, 5123);
      const waveB = tileableFbm2D(u, v, 12, 6, 2, 5231);
      const h = waveA * 0.6 + waveB * 0.4;
      const crest = Math.max(0, (h - 0.62) / 0.38);
      const i = y * size + x;
      height[i] = h;

      const idx = i * 4;
      d[idx] = clampByte(lerp(24, 165, crest * 0.72) + waveA * 18);
      d[idx + 1] = clampByte(lerp(88, 224, crest * 0.68) + waveA * 24);
      d[idx + 2] = clampByte(lerp(116, 244, crest * 0.62) + waveA * 28);
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return {
    albedo,
    normal: createNormalCanvasFromHeight(height, size, 1.5),
  };
}

let sharedShadowGeo: THREE.PlaneGeometry | null = null;

const _sharedBlobMatCache = new Map<number, THREE.MeshBasicMaterial>();

/**
 * Creates a grounded soft ambient-occlusion contact shadow disc mesh.
 * Positioned slightly above ground with polygonOffset to prevent z-fighting across roads and plazas.
 * Reuses shared geometry and material instances for low VRAM usage.
 */
export function createContactShadowDisc(
  shadowTex: THREE.Texture,
  radiusX: number,
  radiusZ = radiusX,
  opacity = 0.62,
  yOffset = 0.03,
): THREE.Mesh {
  if (!sharedShadowGeo) {
    sharedShadowGeo = new THREE.PlaneGeometry(2, 2);
    sharedShadowGeo.rotateX(-Math.PI / 2);
  }
  const opKey = Math.round(opacity * 100);
  let mat = _sharedBlobMatCache.get(opKey);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: opKey / 100,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    _sharedBlobMatCache.set(opKey, mat);
  }
  const mesh = new THREE.Mesh(sharedShadowGeo, mat);
  mesh.scale.set(radiusX, 1, radiusZ);
  mesh.position.y = yOffset;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  mesh.userData.noMerge = true;
  return mesh;
}

/**
 * Procedural running-bond brick masonry PBR set (albedo, bump, normal, roughness).
 * Tileable seamlessly on all 4 edges with mortar joints and kiln-fired color variance.
 */
export function buildProceduralBrick(size = 256): ProceduralSurfaceCanvases {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const btx = bump.getContext('2d')!;
  const bImg = btx.createImageData(size, size);
  const bd = bImg.data;

  const rows = 12;
  const cols = 6;
  const rowH = size / rows;
  const colW = size / cols;
  const mortarPx = Math.max(2, Math.round(size * 0.008));

  for (let y = 0; y < size; y++) {
    const v = y / size;
    const row = Math.floor(y / rowH);
    const localY = y - row * rowH;
    const stagger = (row % 2) * (colW * 0.5);
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const sx = (x + stagger) % size;
      const col = Math.floor(sx / colW);
      const localX = sx - col * colW;

      const edgeY = Math.min(localY, rowH - localY);
      const edgeX = Math.min(localX, colW - localX);
      const minEdge = Math.min(edgeX, edgeY);

      const chip = tileableFbm2D(u, v, 24, 24, 2, 3109);
      const mortarThreshold = mortarPx + (chip - 0.5) * 1.8;
      const isMortar = minEdge < mortarThreshold;

      const grain = tileableFbm2D(u, v, 14, 14, 3, 3313);
      const i = y * size + x;
      const idx = i * 4;

      if (isMortar) {
        const h = 0.14 + grain * 0.16;
        height[i] = h;
        const mShade = 166 + grain * 36;
        d[idx] = clampByte(mShade + 4);
        d[idx + 1] = clampByte(mShade);
        d[idx + 2] = clampByte(mShade - 8);
        d[idx + 3] = 255;
        const bv = clampByte(h * 255);
        bd[idx] = bv;
        bd[idx + 1] = bv;
        bd[idx + 2] = bv;
        bd[idx + 3] = 255;
      } else {
        const bh = (hash2D(col, row, 7127) & 255) / 255;
        const bevel = Math.min(1, (minEdge - mortarThreshold) / 5.0);
        const h = Math.max(0.25, Math.min(1, 0.58 + grain * 0.24 + bevel * 0.22 - (1 - bh) * 0.08));
        height[i] = h;

        const rBase = lerp(128, 178, bh) + (grain - 0.5) * 28 - (1 - bevel) * 22;
        const gBase = lerp(56, 86, bh) + (grain - 0.5) * 18 - (1 - bevel) * 14;
        const bBase = lerp(42, 66, bh) + (grain - 0.5) * 14 - (1 - bevel) * 10;
        d[idx] = clampByte(rBase);
        d[idx + 1] = clampByte(gBase);
        d[idx + 2] = clampByte(bBase);
        d[idx + 3] = 255;
        const bv = clampByte(h * 255);
        bd[idx] = bv;
        bd[idx + 1] = bv;
        bd[idx + 2] = bv;
        bd[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
  btx.putImageData(bImg, 0, 0);

  return {
    albedo,
    bump,
    normal: createNormalCanvasFromHeight(height, size, 2.8),
    roughness: createRoughnessCanvasFromHeight(height, size, 0.68, 0.96, true),
  };
}

/**
 * Procedural packed dirt & gravel soil PBR set with pebbles, loam, and moisture variation.
 */
export function buildProceduralDirt(size = 256): ProceduralSurfaceCanvases {
  const height = new Float32Array(size * size);
  const albedo = document.createElement('canvas');
  albedo.width = size;
  albedo.height = size;
  const ctx = albedo.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;

  const bump = document.createElement('canvas');
  bump.width = size;
  bump.height = size;
  const btx = bump.getContext('2d')!;
  const bImg = btx.createImageData(size, size);
  const bd = bImg.data;

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const macro = tileableFbm2D(u, v, 5, 5, 4, 9011);
      const mid = tileableFbm2D(u, v, 18, 18, 3, 9137);
      const pebbleNoise = tileableGradientNoise2D(u * 32, v * 32, 32, 32, 9277);
      const pebble = Math.max(0, pebbleNoise - 0.35) * 1.3;
      const grit = ((hash2D(x, y, 4099) & 255) / 255) * 0.14;
      const h = Math.max(0, Math.min(1, macro * 0.45 + mid * 0.34 + pebble * 0.28 + grit));

      const i = y * size + x;
      height[i] = h;
      const damp = macro < 0.38 ? (0.38 - macro) / 0.38 : 0;
      const idx = i * 4;
      const r = lerp(84, 146, mid) - damp * 26 + pebble * 28;
      const g = lerp(64, 114, mid) - damp * 20 + pebble * 24;
      const b = lerp(42, 74, mid) - damp * 12 + pebble * 20;
      d[idx] = clampByte(r);
      d[idx + 1] = clampByte(g);
      d[idx + 2] = clampByte(b);
      d[idx + 3] = 255;

      const bv = clampByte(h * 255);
      bd[idx] = bv;
      bd[idx + 1] = bv;
      bd[idx + 2] = bv;
      bd[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  btx.putImageData(bImg, 0, 0);

  return {
    albedo,
    bump,
    normal: createNormalCanvasFromHeight(height, size, 2.5),
    roughness: createRoughnessCanvasFromHeight(height, size, 0.56, 0.96, true),
  };
}

export type ProceduralRoomRole =
  | 'living'
  | 'bedroom'
  | 'kitchen'
  | 'bathroom'
  | 'study'
  | 'lobby'
  | 'shop'
  | 'archive';

export interface ProceduralRoomRect {
  id: string;
  role: ProceduralRoomRole;
  x: number;
  z: number;
  w: number;
  d: number;
  doorSide: 'n' | 's' | 'e' | 'w';
  hasWindow: boolean;
}

/**
 * Deterministic BSP-style procedural architectural floorplan generator.
 * Produces clean non-overlapping rooms, exterior window placement, and doorway sides.
 */
export function generateBuildingLayout(
  seed: number,
  widthM: number,
  depthM: number,
  preset: 'house' | 'office' | 'shop' | 'library' = 'house',
): ProceduralRoomRect[] {
  const rand = (() => {
    let s = seed >>> 0;
    return () => {
      s = Math.imul(s, 1664525) + 1013904223;
      return ((s >>> 0) % 10000) / 10000;
    };
  })();

  const rolesByPreset: Record<typeof preset, ProceduralRoomRole[]> = {
    house: ['living', 'kitchen', 'bedroom', 'study', 'bathroom'],
    office: ['lobby', 'study', 'study', 'archive', 'bathroom'],
    shop: ['shop', 'shop', 'archive', 'study', 'bathroom'],
    library: ['lobby', 'archive', 'archive', 'study', 'study'],
  };

  const roles = rolesByPreset[preset];
  const rooms: ProceduralRoomRect[] = [];
  const halfW = widthM * 0.5;
  const halfD = depthM * 0.5;
  const splitX = widthM * (0.42 + rand() * 0.16) - halfW;
  const splitZ = depthM * (0.44 + rand() * 0.12) - halfD;
  const leftW = splitX + halfW;
  const rightW = halfW - splitX;
  const topD = splitZ + halfD;
  const botD = halfD - splitZ;

  rooms.push({
    id: 'r0',
    role: roles[0],
    x: -halfW + leftW * 0.5,
    z: -halfD + topD * 0.5,
    w: leftW,
    d: topD,
    doorSide: 's',
    hasWindow: true,
  });
  rooms.push({
    id: 'r1',
    role: roles[1],
    x: splitX + rightW * 0.5,
    z: -halfD + topD * 0.5,
    w: rightW,
    d: topD,
    doorSide: 's',
    hasWindow: true,
  });
  rooms.push({
    id: 'r2',
    role: roles[2],
    x: -halfW + leftW * 0.5,
    z: splitZ + botD * 0.5,
    w: leftW,
    d: botD,
    doorSide: 'n',
    hasWindow: true,
  });

  const subSplit = splitX + rightW * (0.55 + rand() * 0.1);
  const subLeftW = subSplit - splitX;
  const subRightW = halfW - subSplit;
  rooms.push({
    id: 'r3',
    role: roles[3],
    x: splitX + subLeftW * 0.5,
    z: splitZ + botD * 0.5,
    w: subLeftW,
    d: botD,
    doorSide: 'n',
    hasWindow: true,
  });
  rooms.push({
    id: 'r4',
    role: roles[4],
    x: subSplit + subRightW * 0.5,
    z: splitZ + botD * 0.5,
    w: subRightW,
    d: botD,
    doorSide: 'w',
    hasWindow: false,
  });

  return rooms;
}

