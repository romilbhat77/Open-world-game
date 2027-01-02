import * as THREE from 'three';
import {
  buildProceduralAsphalt,
  buildProceduralBrick,
  buildProceduralDirt,
  buildProceduralParkGrass,
  buildProceduralPlaster,
  buildProceduralSnow,
  buildProceduralTerrain,
  buildProceduralTimber,
  buildProceduralWater,
} from './proceduralPbr';

import { TexelDebugStats } from './types';
import { TEXEL_TARGETS } from './worldConfig';

export interface GameTextures {
  asphaltMap: THREE.CanvasTexture;
  asphaltBump: THREE.CanvasTexture;
  asphaltNormal: THREE.CanvasTexture;
  asphaltRoughness: THREE.CanvasTexture;
  snowMap: THREE.CanvasTexture;
  snowBump: THREE.CanvasTexture;
  snowNormal: THREE.CanvasTexture;
  snowRoughness: THREE.CanvasTexture;
  jammuTerrainMap: THREE.CanvasTexture;
  jammuTerrainNormal: THREE.CanvasTexture;
  bladeChevronMap: THREE.CanvasTexture;
  timberMap: THREE.CanvasTexture;
  timberNormal: THREE.CanvasTexture;
  plasterMap: THREE.CanvasTexture;
  plasterNormal: THREE.CanvasTexture;
  brickMap: THREE.CanvasTexture;
  brickNormal: THREE.CanvasTexture;
  brickRoughness: THREE.CanvasTexture;
  dirtMap: THREE.CanvasTexture;
  dirtNormal: THREE.CanvasTexture;
  dirtRoughness: THREE.CanvasTexture;
  waterMap: THREE.CanvasTexture;
  waterNormal: THREE.CanvasTexture;
  schoolSignMap: THREE.CanvasTexture;
  hotelSignMap: THREE.CanvasTexture;
  resortSignMap: THREE.CanvasTexture;
  bazaarSignMap: THREE.CanvasTexture;
  hospitalSignMap: THREE.CanvasTexture;
  universitySignMap: THREE.CanvasTexture;
  zooSignMap: THREE.CanvasTexture;
  vegShopSignMap: THREE.CanvasTexture;
  mechanicSignMap: THREE.CanvasTexture;
  restaurantSignMap: THREE.CanvasTexture;
  dhabaSignMap: THREE.CanvasTexture;
  armyCampSignMap: THREE.CanvasTexture;
  jammuGateSignMap: THREE.CanvasTexture;
  redCrossMap: THREE.CanvasTexture;
  parkGrassMap: THREE.CanvasTexture;
  interiorWoodMap: THREE.CanvasTexture;
  interiorTileMap: THREE.CanvasTexture;
  rugMap: THREE.CanvasTexture;
  chalkboardMap: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  particleSoft: THREE.CanvasTexture;
  haloGlow: THREE.CanvasTexture;
  setAnisotropy: (aniso: number) => void;
  getTexelStats: (anisotropy: number, maxAnisotropy: number, vramBudgetMb: number, shadowMapSize: number) => TexelDebugStats;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  isColor: boolean,
  repeatX = 1,
  repeatY = 1,
  wrap: THREE.Wrapping = THREE.RepeatWrapping,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrap;
  tex.wrapT = wrap;
  tex.repeat.set(repeatX, repeatY);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.max(1, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function createAsphaltTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const proc = buildProceduralAsphalt(512);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 6, 6),
    bump: configureTexture(proc.bump, anisotropy, false, 6, 6),
    normal: configureTexture(proc.normal, anisotropy, false, 6, 6),
    roughness: configureTexture(proc.roughness, anisotropy, false, 6, 6),
  };
}

function createSnowTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  // Capped to 256x256 for 4 GB RAM / integrated GPU VRAM budget
  const proc = buildProceduralSnow(256);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 32, 32),
    bump: configureTexture(proc.bump, anisotropy, false, 32, 32),
    normal: configureTexture(proc.normal, anisotropy, false, 32, 32),
    roughness: configureTexture(proc.roughness, anisotropy, false, 32, 32),
  };
}

function createJammuTerrainTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const proc = buildProceduralTerrain(256);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 24, 24),
    normal: configureTexture(proc.normal, anisotropy, false, 24, 24),
  };
}

function createBladeChevronTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f2b705';
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#181b1f';
  for (let x = -64; x < c.width + 64; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, c.height);
    ctx.lineTo(x + 16, c.height);
    ctx.lineTo(x + 44, 0);
    ctx.lineTo(x + 28, 0);
    ctx.closePath();
    ctx.fill();
  }
  return configureTexture(c, anisotropy, true, 1, 1, THREE.ClampToEdgeWrapping);
}

function createTimberTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const proc = buildProceduralTimber(256);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 1, 1),
    normal: configureTexture(proc.normal, anisotropy, false, 1, 1),
  };
}

function createPlasterTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const proc = buildProceduralPlaster(256);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 1, 1),
    normal: configureTexture(proc.normal, anisotropy, false, 1, 1),
  };
}

function createBrickTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const proc = buildProceduralBrick(256);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 2, 2),
    normal: configureTexture(proc.normal, anisotropy, false, 2, 2),
    roughness: configureTexture(proc.roughness, anisotropy, false, 2, 2),
  };
}

function createDirtTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const proc = buildProceduralDirt(256);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 8, 8),
    normal: configureTexture(proc.normal, anisotropy, false, 8, 8),
    roughness: configureTexture(proc.roughness, anisotropy, false, 8, 8),
  };
}

function createParkGrassTexture(anisotropy: number): THREE.CanvasTexture {
  return configureTexture(buildProceduralParkGrass(256), anisotropy, true, 4, 4);
}

function createWaterTextures(anisotropy: number): {
  map: THREE.CanvasTexture;
  normal: THREE.CanvasTexture;
} {
  const proc = buildProceduralWater(256);
  return {
    map: configureTexture(proc.albedo, anisotropy, true, 6, 4),
    normal: configureTexture(proc.normal, anisotropy, false, 6, 4),
  };
}

function createInteriorWoodTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#8b5e3c';
  ctx.fillRect(0, 0, 256, 256);
  const rand = seededRand(3341);
  const rows = 12;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * 40;
    for (let x = -40; x < 256; x += 80) {
      const lum = Math.floor((rand() - 0.5) * 28);
      ctx.fillStyle = `rgb(${138 + lum},${94 + Math.floor(lum * 0.7)},${60 + Math.floor(lum * 0.5)})`;
      ctx.fillRect(x + offset + 1, r * rh + 1, 78, rh - 2);
      ctx.fillStyle = 'rgba(42,24,12,0.32)';
      ctx.fillRect(x + offset, r * rh, 80, 1);
    }
  }
  return configureTexture(c, anisotropy, true, 3, 3);
}

function createInteriorTileTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const step = 32;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      const alt = ((x + y) / step) % 2 === 0;
      ctx.fillStyle = alt ? '#e8ecef' : '#cfd8df';
      ctx.fillRect(x, y, step, step);
      ctx.strokeStyle = '#9aa8b4';
      ctx.lineWidth = 1;
      ctx.strokeRect(x, y, step, step);
    }
  }
  return configureTexture(c, anisotropy, true, 4, 4);
}

function createKashmiriRugTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7e1e26';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#d9a441';
  ctx.lineWidth = 9;
  ctx.strokeRect(10, 10, 236, 236);
  ctx.strokeStyle = '#204952';
  ctx.lineWidth = 5;
  ctx.strokeRect(24, 24, 208, 208);
  ctx.strokeStyle = '#f2d089';
  ctx.lineWidth = 2;
  ctx.strokeRect(33, 33, 190, 190);
  ctx.fillStyle = '#1f454e';
  ctx.beginPath();
  ctx.moveTo(128, 65);
  ctx.lineTo(191, 128);
  ctx.lineTo(128, 191);
  ctx.lineTo(65, 128);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e8b64d';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = '#d49a35';
  ctx.beginPath();
  ctx.arc(128, 128, 18, 0, Math.PI * 2);
  ctx.fill();
  return configureTexture(c, anisotropy, true, 1, 1, THREE.ClampToEdgeWrapping);
}

function createChalkboardTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1e4234';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#6c492c';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = 'rgba(242, 246, 240, 0.9)';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('Welcome to Kashmir', 128, 38);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Geography · History · Science', 128, 66);
  ctx.fillText('2 + 2 = 4   ·   E = mc²', 128, 92);
  return configureTexture(c, anisotropy, true, 1, 1, THREE.ClampToEdgeWrapping);
}

function createRedCrossTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 120, 120);
  ctx.fillStyle = '#d62828';
  ctx.fillRect(50, 22, 28, 84);
  ctx.fillRect(22, 50, 84, 28);
  return configureTexture(c, anisotropy, true, 1, 1, THREE.ClampToEdgeWrapping);
}

function createSignTexture(
  anisotropy: number,
  line1: string,
  line2: string,
  bg: string,
  border: string,
  subColor: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = border;
  ctx.lineWidth = 4;
  ctx.strokeRect(5, 5, c.width - 10, c.height - 10);
  ctx.fillStyle = '#f9f5ee';
  ctx.font = 'bold 19px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(line1, c.width / 2, 23);
  ctx.fillStyle = subColor;
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.fillText(line2, c.width / 2, 45);
  return configureTexture(c, anisotropy, true, 1, 1, THREE.ClampToEdgeWrapping);
}

function createRadialTexture(stops: Array<[number, string]>, size = 64): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createGameTextures(renderer: THREE.WebGLRenderer): GameTextures {
  const anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const asphalt = createAsphaltTextures(anisotropy);
  const snow = createSnowTextures(anisotropy);
  const jammuTerrain = createJammuTerrainTextures(anisotropy);
  const bladeChevronMap = createBladeChevronTexture(anisotropy);
  const timber = createTimberTextures(anisotropy);
  const plaster = createPlasterTextures(anisotropy);
  const brick = createBrickTextures(anisotropy);
  const dirt = createDirtTextures(anisotropy);
  const water = createWaterTextures(anisotropy);
  const parkGrassMap = createParkGrassTexture(anisotropy);
  const interiorWoodMap = createInteriorWoodTexture(anisotropy);
  const interiorTileMap = createInteriorTileTexture(anisotropy);
  const rugMap = createKashmiriRugTexture(anisotropy);
  const chalkboardMap = createChalkboardTexture(anisotropy);
  const redCrossMap = createRedCrossTexture(anisotropy);

  const schoolSignMap = createSignTexture(anisotropy, 'KASHMIR PUBLIC', 'SCHOOL', '#183c36', '#f2c46d', '#f2c46d');
  const hotelSignMap = createSignTexture(anisotropy, 'GRAND HIMALAYA', 'HOTEL', '#3d1d24', '#f2c46d', '#ffd784');
  const resortSignMap = createSignTexture(anisotropy, 'DAL VIEW', 'RESORT & SPA', '#1d2f45', '#e8a849', '#9ad9e8');
  const bazaarSignMap = createSignTexture(anisotropy, 'LAL CHOWK', 'BAZAAR', '#5a2e1f', '#f4c14e', '#ffe0a3');
  const hospitalSignMap = createSignTexture(anisotropy, 'KASHMIR CENTRAL', 'HOSPITAL', '#16425b', '#e63946', '#f1faee');
  const universitySignMap = createSignTexture(anisotropy, 'KASHMIR GRAND', 'UNIVERSITY', '#2b2d42', '#e8a849', '#f2c46d');
  const zooSignMap = createSignTexture(anisotropy, 'KASHMIR ALPINE', 'WILDLIFE ZOO', '#284b36', '#d9a441', '#f4e3b2');
  const vegShopSignMap = createSignTexture(anisotropy, 'FRESH VEGETABLES', '& FRUITS MARKET', '#1f5e34', '#f2c46d', '#bef264');
  const mechanicSignMap = createSignTexture(anisotropy, 'AUTO MECHANIC', '& TYRE GARAGE', '#2b303a', '#f59e0b', '#fbbf24');
  const restaurantSignMap = createSignTexture(anisotropy, 'ROYAL RESTAURANT', 'WAZWAN & TEA', '#6e2124', '#f2c46d', '#fde68a');
  const dhabaSignMap = createSignTexture(anisotropy, 'JAMMU DHABA', 'HOT MEALS & CHAI', '#7c3419', '#fbbf24', '#fef08a');
  const armyCampSignMap = createSignTexture(anisotropy, 'GULMARG PASS', 'MILITARY CAMP', '#2d3b28', '#e8a849', '#fef08a');
  const jammuGateSignMap = createSignTexture(anisotropy, 'WELCOME TO', 'SUNNY JAMMU CITY', '#7c2d12', '#facc15', '#fef08a');

  const contactShadow = createRadialTexture([
    [0, 'rgba(18, 28, 42, 0.58)'],
    [0.52, 'rgba(18, 28, 42, 0.25)'],
    [1, 'rgba(18, 28, 42, 0)'],
  ]);
  const particleSoft = createRadialTexture([
    [0, 'rgba(255, 255, 255, 1)'],
    [0.55, 'rgba(235, 245, 255, 0.78)'],
    [1, 'rgba(235, 245, 255, 0)'],
  ]);
  const haloGlow = createRadialTexture([
    [0, 'rgba(255, 204, 120, 0.68)'],
    [0.45, 'rgba(255, 180, 90, 0.22)'],
    [1, 'rgba(255, 160, 60, 0)'],
  ]);

  const list = [
    asphalt.map,
    asphalt.bump,
    asphalt.normal,
    asphalt.roughness,
    snow.map,
    snow.bump,
    snow.normal,
    snow.roughness,
    jammuTerrain.map,
    jammuTerrain.normal,
    bladeChevronMap,
    timber.map,
    timber.normal,
    plaster.map,
    plaster.normal,
    brick.map,
    brick.normal,
    brick.roughness,
    dirt.map,
    dirt.normal,
    dirt.roughness,
    water.map,
    water.normal,
    parkGrassMap,
    interiorWoodMap,
    interiorTileMap,
    rugMap,
    chalkboardMap,
    redCrossMap,
    schoolSignMap,
    hotelSignMap,
    resortSignMap,
    bazaarSignMap,
    hospitalSignMap,
    universitySignMap,
    zooSignMap,
    vegShopSignMap,
    mechanicSignMap,
    restaurantSignMap,
    dhabaSignMap,
    armyCampSignMap,
    jammuGateSignMap,
    contactShadow,
    particleSoft,
    haloGlow,
  ];

  return {
    asphaltMap: asphalt.map,
    asphaltBump: asphalt.bump,
    asphaltNormal: asphalt.normal,
    asphaltRoughness: asphalt.roughness,
    snowMap: snow.map,
    snowBump: snow.bump,
    snowNormal: snow.normal,
    snowRoughness: snow.roughness,
    jammuTerrainMap: jammuTerrain.map,
    jammuTerrainNormal: jammuTerrain.normal,
    bladeChevronMap,
    timberMap: timber.map,
    timberNormal: timber.normal,
    plasterMap: plaster.map,
    plasterNormal: plaster.normal,
    brickMap: brick.map,
    brickNormal: brick.normal,
    brickRoughness: brick.roughness,
    dirtMap: dirt.map,
    dirtNormal: dirt.normal,
    dirtRoughness: dirt.roughness,
    waterMap: water.map,
    waterNormal: water.normal,
    schoolSignMap,
    hotelSignMap,
    resortSignMap,
    bazaarSignMap,
    hospitalSignMap,
    universitySignMap,
    zooSignMap,
    vegShopSignMap,
    mechanicSignMap,
    restaurantSignMap,
    dhabaSignMap,
    armyCampSignMap,
    jammuGateSignMap,
    redCrossMap,
    parkGrassMap,
    interiorWoodMap,
    interiorTileMap,
    rugMap,
    chalkboardMap,
    contactShadow,
    particleSoft,
    haloGlow,
    setAnisotropy: (nextAniso: number) => {
      const clamped = Math.max(1, Math.min(4, Math.round(nextAniso)));
      for (const t of list) {
        if (t !== contactShadow && t !== particleSoft && t !== haloGlow) {
          t.anisotropy = clamped;
          t.needsUpdate = true;
        }
      }
    },
    getTexelStats: (aniso: number, maxAniso: number, vramBudgetMb: number, shadowMapSize: number): TexelDebugStats => {
      let bytes = 0;
      for (const t of list) {
        const img = t.image as { width?: number; height?: number } | undefined;
        const w = img?.width ?? 0;
        const h = img?.height ?? 0;
        // RGBA8 + mip chain (~1.33x)
        bytes += w * h * 4 * 1.333;
      }
      // Include depth shadow map (D24/32 ~4 bytes/px) + cockpit cluster canvas (512x192)
      bytes += shadowMapSize * shadowMapSize * 4;
      bytes += 512 * 192 * 4 * 1.333;
      const vramMb = Number((bytes / (1024 * 1024)).toFixed(1));
      const asphaltPxM = Math.round((asphalt.map.image.width * 6) / 14);
      const vehiclePxM = Math.round(512 / 1.0); // cockpit cluster & chevron hero scale
      const buildingPxM = Math.round((plaster.map.image.width * 1) / 2.2);
      const terrainPxM = Math.round((snow.map.image.width * 32) / 240);
      return {
        estimatedVramMb: vramMb,
        vramBudgetMb,
        anisotropy: aniso,
        maxAnisotropy: maxAniso,
        mipmapsEnabled: true,
        entries: [
          { surface: 'Hero / Cockpit Cluster', resolution: '512×192', worldTileM: 1.0, actualPxPerM: vehiclePxM, targetPxPerM: TEXEL_TARGETS.heroVehiclePxPerM, ok: vehiclePxM >= TEXEL_TARGETS.heroVehiclePxPerM * 0.85 },
          { surface: 'Asphalt Road (PBR)', resolution: `${asphalt.map.image.width}²`, worldTileM: 2.3, actualPxPerM: asphaltPxM, targetPxPerM: TEXEL_TARGETS.buildingRoadPxPerM, ok: asphaltPxM >= TEXEL_TARGETS.buildingRoadPxPerM * 0.85 },
          { surface: 'Building Plaster/Wood', resolution: `${plaster.map.image.width}²`, worldTileM: 2.2, actualPxPerM: buildingPxM, targetPxPerM: TEXEL_TARGETS.buildingRoadPxPerM, ok: buildingPxM >= TEXEL_TARGETS.buildingRoadPxPerM * 0.85 },
          { surface: 'Valley Snow Terrain', resolution: `${snow.map.image.width}²`, worldTileM: 7.5, actualPxPerM: terrainPxM, targetPxPerM: TEXEL_TARGETS.terrainPxPerM, ok: terrainPxM >= TEXEL_TARGETS.terrainPxPerM * 0.85 },
        ],
      };
    },
    dispose: () => {
      for (const t of list) t.dispose();
    },
  };
}
