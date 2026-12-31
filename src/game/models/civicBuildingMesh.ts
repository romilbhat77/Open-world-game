import * as THREE from 'three';
import {
  CIVIC_CATEGORY_LABELS,
  CivicBuildingSpec,
  getCivicBuildingsForState,
} from '../civicBuildingsCatalog';
import type { EnterableBuildingData } from '../cityLayout';
import type { IndianStateDef } from '../indiaStates';
import {
  applyNightWindowShader,
  applyUpwardSnowShader,
  applyWeatheredWallShader,
  ShaderUniformHandles,
} from '../rendering/shaders';
import type { GameTextures } from '../textures';

export interface CivicPlacementPlot {
  dx: number;
  dz: number;
  yaw: number; // rotation around Y so door faces nearest avenue/open space
}

export interface BuiltCivicDistrictResult {
  group: THREE.Group;
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  buildings: EnterableBuildingData[];
  disposables: Array<{ dispose: () => void }>;
}

/**
 * Deterministic distributed placement map across a state's 1200m × 1000m footprint.
 * Strictly avoids:
 *  - Main highway (|dz| < 26)
 *  - Central cross avenue (|dx| < 24)
 *  - Railway track (dz ∈ [222..262])
 *  - Airport runway (dx ∈ [-320..-60], dz ∈ [110..195])
 *  - Central urban hub & districts (dx ∈ [-220..220], dz ∈ [-280..105])
 *  - Ocean shoreline (oceanStartZ = 540 -> keep every building edge strictly <= 505)
 *
 * Spread widely across 7 distinct sectors so civic buildings are dispersed across
 * the whole state rather than clustered in one corner.
 */
export function getCivicPlotsForState(stateId: string): Array<{ spec: CivicBuildingSpec; dx: number; dz: number; yaw: number }> {
  const specs = getCivicBuildingsForState(stateId);
  const slotMap: Record<string, CivicPlacementPlot> = {
    // ── SECTOR A: North-West Education & Cultural Quarter (dx -540..-260, dz -480..-280)
    college_university: { dx: -440, dz: -410, yaw: 0 },
    museum: { dx: -310, dz: -410, yaw: 0 },
    library: { dx: -520, dz: -315, yaw: Math.PI / 2 },
    art_gallery: { dx: -440, dz: -315, yaw: 0 },
    cultural_center: { dx: -340, dz: -315, yaw: 0 },

    // ── SECTOR B: North-East Sports & Recreation Complex (dx +260..+540, dz -470..-250)
    stadium: { dx: 440, dz: -405, yaw: 0 }, // 200x150 -> x: 340..540, z: -480..-330
    indoor_sports_hall: { dx: 295, dz: -335, yaw: 0 },
    swimming_pool: { dx: 295, dz: -425, yaw: 0 },
    cricket_pavilion: { dx: 440, dz: -285, yaw: 0 },

    // ── SECTOR C: Far North Civic & Sacred Boulevard (dx -220..+210, dz -465..-310)
    district_court: { dx: -155, dz: -415, yaw: 0 },
    government_office: { dx: -45, dz: -415, yaw: 0 },
    town_hall: { dx: 65, dz: -415, yaw: 0 },
    municipal_office: { dx: 155, dz: -415, yaw: 0 },
    buddhist_monastery: { dx: -110, dz: -330, yaw: 0 }, // Ladakh only!
    gurdwara: { dx: 120, dz: -325, yaw: 0 },

    // ── SECTOR D: West Avenue Health & Community Strip (dx -540..-280, dz -190..-50)
    hospital: { dx: -455, dz: -115, yaw: 0 }, // 120x80 -> x: -515..-395, z: -155..-75
    clinic: { dx: -325, dz: -145, yaw: 0 },
    diagnostic_lab: { dx: -325, dz: -85, yaw: 0 },
    pharmacy: { dx: -275, dz: -75, yaw: 0 },
    dispensary: { dx: -275, dz: -120, yaw: 0 },
    veterinary_clinic: { dx: -535, dz: -215, yaw: 0 },
    primary_school: { dx: -395, dz: -225, yaw: 0 },

    // ── SECTOR E: East Avenue Services, Schools & Worship (dx +270..+540, dz -200..-45)
    secondary_school: { dx: 445, dz: -155, yaw: 0 },
    police_station: { dx: 310, dz: -155, yaw: 0 },
    fire_station: { dx: 310, dz: -80, yaw: 0 },
    post_office: { dx: 395, dz: -75, yaw: 0 },
    bank_branch: { dx: 465, dz: -75, yaw: 0 },
    coaching_center: { dx: 530, dz: -75, yaw: 0 },
    kindergarten: { dx: 530, dz: -155, yaw: 0 },
    gym: { dx: 295, dz: -225, yaw: 0 },

    // ── SECTOR F: South-West Coastal Entertainment & Heritage (dx -520..-330, dz +65..+195)
    cinema: { dx: -465, dz: 115, yaw: Math.PI },
    theatre: { dx: -465, dz: 185, yaw: Math.PI },
    madrasa: { dx: -380, dz: 65, yaw: Math.PI },
    shrine_dargah: { dx: -535, dz: 115, yaw: Math.PI / 2 },

    // ── SECTOR G: South-East Boulevard & Waterfront Civic Strip (dx +250..+530, dz +65..+190 & +310..+420)
    mosque: { dx: 315, dz: 115, yaw: Math.PI },
    hindu_temple: { dx: 430, dz: 115, yaw: Math.PI },
    church: { dx: 525, dz: 115, yaw: Math.PI },

    // ── Waterfront civic overflow (clear of railway z=240 & ocean z=540)
  };

  // J&K uses wide outer valleys well clear of Dal Lake, Nigeen, Wular, Manasbal, and Srinagar Airport
  if (stateId === 'jk') {
    const jkOverrides: Record<string, CivicPlacementPlot> = {
      stadium: { dx: 760, dz: -330, yaw: 0 },
      hospital: { dx: -760, dz: -160, yaw: 0 },
      college_university: { dx: 740, dz: -120, yaw: 0 },
      district_court: { dx: -740, dz: 95, yaw: Math.PI },
      cinema: { dx: 320, dz: -310, yaw: 0 },
      theatre: { dx: 430, dz: -310, yaw: 0 },
      museum: { dx: -320, dz: -310, yaw: 0 },
      primary_school: { dx: 320, dz: -195, yaw: 0 },
      secondary_school: { dx: 430, dz: -195, yaw: 0 },
      madrasa: { dx: 225, dz: -185, yaw: 0 },
      coaching_center: { dx: 310, dz: -95, yaw: 0 },
      kindergarten: { dx: 390, dz: -95, yaw: 0 },
      library: { dx: -260, dz: -210, yaw: 0 },
      government_office: { dx: -380, dz: -90, yaw: 0 },
      municipal_office: { dx: -470, dz: -90, yaw: 0 },
      police_station: { dx: -450, dz: -210, yaw: 0 },
      fire_station: { dx: -560, dz: -210, yaw: 0 },
      post_office: { dx: -340, dz: 85, yaw: Math.PI },
      bank_branch: { dx: -250, dz: 85, yaw: Math.PI },
      town_hall: { dx: -220, dz: -310, yaw: 0 },
      clinic: { dx: 1380, dz: -135, yaw: 0 },
      dispensary: { dx: 1450, dz: -135, yaw: 0 },
      pharmacy: { dx: 1510, dz: -135, yaw: 0 },
      diagnostic_lab: { dx: 1380, dz: 115, yaw: Math.PI },
      veterinary_clinic: { dx: 1460, dz: 115, yaw: Math.PI },
      gym: { dx: 1620, dz: -135, yaw: 0 },
      indoor_sports_hall: { dx: 1620, dz: -255, yaw: 0 },
      swimming_pool: { dx: 1480, dz: -255, yaw: 0 },
      cricket_pavilion: { dx: 1350, dz: -255, yaw: 0 },
      mosque: { dx: 2240, dz: -145, yaw: 0 },
      hindu_temple: { dx: 2350, dz: -145, yaw: 0 },
      gurdwara: { dx: 2240, dz: -265, yaw: 0 },
      church: { dx: 2360, dz: -265, yaw: 0 },
      shrine_dargah: { dx: 2240, dz: 115, yaw: Math.PI },
      art_gallery: { dx: 2350, dz: 115, yaw: Math.PI },
      cultural_center: { dx: 2140, dz: 125, yaw: Math.PI },
    };
    return specs.map((spec) => {
      const p = jkOverrides[spec.id] ?? slotMap[spec.id] ?? { dx: 600, dz: -380, yaw: 0 };
      return { spec, dx: p.dx, dz: p.dz, yaw: p.yaw };
    });
  }

  return specs.map((spec, idx) => {
    const p = slotMap[spec.id] ?? {
      dx: -480 + (idx % 6) * 190,
      dz: 340 + Math.floor(idx / 6) * 75,
      yaw: Math.PI,
    };
    return { spec, dx: p.dx, dz: p.dz, yaw: p.yaw };
  });
}

function makeCivicSignTexture(
  title: string,
  subtitle: string,
  bgHex: number,
  accentHex: number,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const bg = `#${bgHex.toString(16).padStart(6, '0')}`;
  const ac = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = bg;
  ctx.fillRect(6, 6, 500, 116);
  ctx.fillStyle = ac;
  ctx.fillRect(6, 6, 18, 116);
  ctx.fillRect(6, 108, 500, 14);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText(title.toUpperCase().slice(0, 22), 36, 56);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '19px monospace';
  ctx.fillText(subtitle.slice(0, 34), 36, 92);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function makeScoreboardTexture(stateName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 20px monospace';
  ctx.fillText(`${stateName.slice(0, 10).toUpperCase()} XI`, 18, 38);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 28px monospace';
  ctx.fillText('184 / 4  (18.2)', 18, 78);
  ctx.fillStyle = '#94a3b8';
  ctx.font = '16px monospace';
  ctx.fillText('TARGET: 192', 18, 108);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeClockFaceTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fefce8';
  ctx.beginPath();
  ctx.arc(64, 64, 60, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 8;
  ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(64 + Math.sin(a) * 44, 64 - Math.cos(a) * 44);
    ctx.lineTo(64 + Math.sin(a) * 53, 64 - Math.cos(a) * 53);
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.strokeStyle = '#1e293b';
    ctx.stroke();
  }
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64, 32);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(90, 64);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Deterministic building height within spec's exact [minHeight, maxHeight] meter range.
 */
function pickHeight(spec: CivicBuildingSpec, seed: number): number {
  const t = ((Math.sin(seed * 12.9898 + spec.width * 78.233) * 43758.5453) % 1 + 1) % 1;
  return spec.minHeight + t * (spec.maxHeight - spec.minHeight);
}

export function buildCivicBuildingsForState(
  centerX: number,
  state: IndianStateDef,
  textures: GameTextures,
  shaderRegistry?: ShaderUniformHandles,
): BuiltCivicDistrictResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const buildings: EnterableBuildingData[] = [];

  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Shared materials pool across all civic buildings in this state chunk (minimizes draw calls & shaders!)
  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const getMat = (
    key: string,
    color: number,
    roughness = 0.72,
    metalness = 0.05,
    opts?: { emissive?: number; emissiveIntensity?: number; map?: THREE.Texture; weathered?: boolean; upwardSnow?: boolean; transparent?: boolean; opacity?: number },
  ): THREE.MeshStandardMaterial => {
    const cached = matCache.get(key);
    if (cached) return cached;
    const mat = track(
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        ...(opts?.map ? { map: opts.map } : {}),
        ...(opts?.emissive !== undefined ? { emissive: opts.emissive, emissiveIntensity: opts.emissiveIntensity ?? 0.5 } : {}),
        ...(opts?.transparent ? { transparent: true, opacity: opts.opacity ?? 0.8 } : {}),
      }),
    );
    if (shaderRegistry) {
      if (opts?.weathered) {
        applyWeatheredWallShader(mat, (color % 7) * 0.5);
      } else if (opts?.upwardSnow && state.snowFactor > 0.05) {
        applyUpwardSnowShader(mat, shaderRegistry);
      }
    }
    matCache.set(key, mat);
    return mat;
  };

  // Shared night-glowing window material
  const winMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e3a5f,
      roughness: 0.14,
      metalness: 0.72,
    }),
  );
  if (shaderRegistry) {
    applyNightWindowShader(winMat, shaderRegistry);
  }

  const stoneMat = getMat('stone', 0xcbd5e1, 0.85, 0.04, { upwardSnow: true });
  const darkMetalMat = getMat('dark_metal', 0x334155, 0.42, 0.65);
  const goldMat = getMat('gold', 0xd9a441, 0.24, 0.86);
  const whiteMat = getMat('white', 0xf8fafc, 0.62, 0.04);
  const woodMat = getMat('wood', 0x6f4228, 0.78, 0.02);
  const glassDoorMat = getMat('glass_door', 0xbae6fd, 0.12, 0.4, { emissive: 0x38bdf8, emissiveIntensity: 0.28, transparent: true, opacity: 0.86 });
  const turfMat = getMat('turf', 0x2f8544, 0.92, 0.0);
  const courtMat = getMat('court', 0x94a3b8, 0.88, 0.0, { upwardSnow: true });
  const waterPoolMat = getMat('water_pool', 0x0ea5e9, 0.12, 0.25, { emissive: 0x0284c7, emissiveIntensity: 0.25, transparent: true, opacity: 0.86 });
  const redMat = getMat('red', 0xdc2626, 0.55, 0.15);
  const greenMat = getMat('green', 0x16a34a, 0.6, 0.08);
  const saffronMat = getMat('saffron', 0xf97316, 0.62, 0.05);
  const yellowMat = getMat('yellow', 0xfacc15, 0.5, 0.1);
  const tricolorWhite = getMat('tri_w', 0xffffff, 0.6);
  const lampGlowMat = getMat('lamp_glow', 0xfef08a, 0.2, 0.0, { emissive: 0xfde047, emissiveIntensity: 1.5 });
  const clockTex = track(makeClockFaceTexture());
  const scoreboardTex = track(makeScoreboardTexture(state.name));

  // Reusable small unit geometries
  const unitBox = track(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = track(new THREE.CylinderGeometry(0.5, 0.5, 1, 12));
  const domeGeo = track(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.58));

  const addScaled = (
    parent: THREE.Group,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    sx: number,
    sy: number,
    sz: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  const addFlagpole = (parent: THREE.Group, x: number, z: number, height: number, flagMat: THREE.Material, tricolor = false) => {
    addScaled(parent, unitCyl, darkMetalMat, 0.18, height, 0.18, x, height * 0.5, z);
    if (tricolor) {
      addScaled(parent, unitBox, saffronMat, 1.8, 0.36, 0.06, x + 0.95, height - 0.38, z);
      addScaled(parent, unitBox, tricolorWhite, 1.8, 0.36, 0.06, x + 0.95, height - 0.74, z);
      addScaled(parent, unitBox, greenMat, 1.8, 0.36, 0.06, x + 0.95, height - 1.1, z);
    } else {
      addScaled(parent, unitBox, flagMat, 1.6, 1.1, 0.06, x + 0.85, height - 0.7, z);
    }
  };

  const addShoeRacks = (parent: THREE.Group, x: number, z: number) => {
    addScaled(parent, unitBox, woodMat, 2.8, 0.95, 0.7, x, 0.48, z);
    addScaled(parent, unitBox, woodMat, 2.8, 0.08, 0.8, x, 0.98, z);
  };

  const addSignboard = (parent: THREE.Group, spec: CivicBuildingSpec, w: number, h: number, d: number, frontZ: number) => {
    const signTex = track(makeCivicSignTexture(spec.name, spec.openingHours, spec.roofHex, spec.accentHex));
    const signMat = track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42, emissive: 0x1e293b, emissiveIntensity: 0.22 }));
    const signW = Math.min(w * 0.82, Math.max(4.6, Math.min(13.5, spec.name.length * 0.48)));
    const signH = Math.max(1.25, Math.min(2.4, signW * 0.22));
    const signY = Math.min(h - 0.6, Math.max(3.6, spec.minHeight * 0.72));
    const sign = new THREE.Mesh(track(new THREE.BoxGeometry(signW, signH, 0.24)), signMat);
    sign.position.set(0, signY, frontZ + 0.16);
    parent.add(sign);
  };

  const addWindowBands = (parent: THREE.Group, w: number, d: number, h: number, count: number) => {
    const bands = Math.max(1, Math.min(count, Math.floor((h - 1.5) / 3.1)));
    for (let i = 0; i < bands; i++) {
      const y = 2.6 + i * ((h - 3.6) / Math.max(1, bands));
      addScaled(parent, unitBox, winMat, w * 0.84, 1.35, d + 0.14, 0, y, 0);
    }
  };

  const plots = getCivicPlotsForState(state.id);

  for (let i = 0; i < plots.length; i++) {
    const { spec, dx, dz, yaw } = plots[i];
    const worldX = centerX + dx;
    const worldZ = dz;
    const w = spec.width;
    const d = spec.depth;
    const h = pickHeight(spec, i + state.id.charCodeAt(0) * 13);

    const g = new THREE.Group();
    g.position.set(worldX, 0, worldZ);
    g.rotation.y = yaw;

    const wallMat = getMat(`wall_${spec.wallHex}`, spec.wallHex, 0.78, 0.03, {
      map: textures.plasterMap,
      weathered: true,
    });
    const roofMat = getMat(`roof_${spec.roofHex}`, spec.roofHex, 0.68, 0.08, {
      upwardSnow: true,
    });
    const accentMat = getMat(`acc_${spec.accentHex}`, spec.accentHex, 0.44, 0.2);

    // Special architectural layout for STADIUM (massive open bowl with stands, green pitch & 4 floodlights)
    if (spec.id === 'stadium') {
      const standH = h;
      const thick = 22;
      // Ground green cricket/football pitch
      addScaled(g, unitBox, turfMat, w - 12, 0.14, d - 12, 0, 0.07, 0);
      addScaled(g, unitBox, whiteMat, 22, 0.16, 3.2, 0, 0.09, 0); // cricket pitch strip
      // Perimeter stadium bowl stands (4 sides leaving south entry archway visually crisp)
      addScaled(g, unitBox, wallMat, w, standH, thick, 0, standH * 0.5, -d * 0.5 + thick * 0.5);
      addScaled(g, unitBox, wallMat, w * 0.42, standH, thick, -w * 0.29, standH * 0.5, d * 0.5 - thick * 0.5);
      addScaled(g, unitBox, wallMat, w * 0.42, standH, thick, w * 0.29, standH * 0.5, d * 0.5 - thick * 0.5);
      addScaled(g, unitBox, roofMat, w * 0.18, standH * 0.55, thick, 0, standH * 0.72, d * 0.5 - thick * 0.5);
      addScaled(g, unitBox, wallMat, thick, standH, d - thick * 2, -w * 0.5 + thick * 0.5, standH * 0.5, 0);
      addScaled(g, unitBox, wallMat, thick, standH, d - thick * 2, w * 0.5 - thick * 0.5, standH * 0.5, 0);
      // Roof canopy ring
      addScaled(g, unitBox, roofMat, w + 4, 1.2, thick + 3, 0, standH + 0.6, -d * 0.5 + thick * 0.5);
      addScaled(g, unitBox, roofMat, w + 4, 1.2, thick + 3, 0, standH + 0.6, d * 0.5 - thick * 0.5);
      addScaled(g, unitBox, roofMat, thick + 3, 1.2, d + 4, -w * 0.5 + thick * 0.5, standH + 0.6, 0);
      addScaled(g, unitBox, roofMat, thick + 3, 1.2, d + 4, w * 0.5 - thick * 0.5, standH + 0.6, 0);
      // 4 Tall Floodlight Masts
      const mastH = spec.accentFeatureHeight ?? 42;
      for (const mx of [-w * 0.46, w * 0.46]) {
        for (const mz of [-d * 0.44, d * 0.44]) {
          addScaled(g, unitCyl, darkMetalMat, 1.4, mastH, 1.4, mx, mastH * 0.5, mz);
          addScaled(g, unitBox, lampGlowMat, 8.5, 3.2, 1.4, mx, mastH + 1.0, mz);
        }
      }
      // Ticket booths beside main entrance
      addScaled(g, unitBox, accentMat, 6, 3.5, 4, -14, 1.75, d * 0.5 + 3);
      addScaled(g, unitBox, accentMat, 6, 3.5, 4, 14, 1.75, d * 0.5 + 3);
      addSignboard(g, spec, 28, standH * 0.5, d, d * 0.5);
    } else {
      // Standard composite building body + plinth + parapet roof + doorway + windows
      addScaled(g, unitBox, stoneMat, w + 1.2, 0.55, d + 1.2, 0, 0.275, 0);
      addScaled(g, unitBox, wallMat, w, h, d, 0, h * 0.5 + 0.3, 0);
      addScaled(g, unitBox, roofMat, w + 1.0, 0.75, d + 1.0, 0, h + 0.65, 0);
      addWindowBands(g, w, d, h, spec.floors);
      addScaled(g, unitBox, glassDoorMat, Math.min(4.2, w * 0.36), Math.min(3.4, h * 0.75), 0.28, 0, Math.min(1.7, h * 0.375) + 0.3, d * 0.5 + 0.08);
      addScaled(g, unitBox, accentMat, Math.min(6.4, w * 0.6), 0.38, 2.4, 0, Math.min(3.9, h * 0.88), d * 0.5 + 1.15);
      addSignboard(g, spec, w, h, d, d * 0.5);

      // Distinctive entrance & architectural features for EACH of the remaining 36 building types
      switch (spec.id) {
        case 'primary_school':
          addScaled(g, unitBox, courtMat, w * 0.8, 0.14, 8, 0, 0.07, d * 0.5 + 4);
          addFlagpole(g, -w * 0.32, d * 0.5 + 5.5, 9, saffronMat, true);
          addScaled(g, unitBox, accentMat, 1.0, 2.8, 0.8, -5.5, 1.4, d * 0.5 + 7.5);
          addScaled(g, unitBox, accentMat, 1.0, 2.8, 0.8, 5.5, 1.4, d * 0.5 + 7.5);
          break;
        case 'secondary_school':
          addScaled(g, unitBox, turfMat, 24, 0.12, 18, w * 0.5 + 14, 0.06, 0);
          addScaled(g, unitBox, whiteMat, 0.2, 2.4, 6.0, w * 0.5 + 24, 1.2, 0);
          addFlagpole(g, -w * 0.35, d * 0.5 + 4.5, 10, accentMat, true);
          break;
        case 'college_university':
          for (let s = 0; s < 3; s++) {
            addScaled(g, unitBox, stoneMat, 18 - s * 2, 0.35, 2.2, 0, 0.18 + s * 0.3, d * 0.5 + 2.8 - s * 1.1);
          }
          for (const px of [-7.5, -2.5, 2.5, 7.5]) {
            addScaled(g, unitCyl, whiteMat, 1.1, h * 0.82, 1.1, px, h * 0.41 + 0.5, d * 0.5 + 1.8);
          }
          addScaled(g, unitBox, turfMat, w * 0.65, 0.12, 9, 0, 0.06, d * 0.5 + 7.5);
          break;
        case 'library':
          addScaled(g, unitBox, stoneMat, 12, 0.6, 2.6, 0, 0.3, d * 0.5 + 1.4);
          addScaled(g, unitBox, glassDoorMat, 6.0, 3.6, 0.25, 0, 2.1, d * 0.5 + 0.2);
          addScaled(g, unitBox, goldMat, 1.2, 0.5, 0.5, -4.0, 3.4, d * 0.5 + 0.8);
          addScaled(g, unitBox, goldMat, 1.2, 0.5, 0.5, 4.0, 3.4, d * 0.5 + 0.8);
          break;
        case 'madrasa': {
          const dMesh = addScaled(g, domeGeo, accentMat, 3.8, 3.6, 3.8, 0, h + 0.9, 0);
          dMesh.castShadow = false;
          addScaled(g, unitBox, greenMat, 4.0, 3.6, 0.3, 0, 2.1, d * 0.5 + 0.22);
          addShoeRacks(g, -4.5, d * 0.5 + 2.2);
          addShoeRacks(g, 4.5, d * 0.5 + 2.2);
          break;
        }
        case 'coaching_center':
          addScaled(g, unitBox, accentMat, 1.4, h * 0.92, 0.6, -w * 0.38, h * 0.5 + 0.4, d * 0.5 + 0.5);
          addScaled(g, unitBox, accentMat, 1.4, h * 0.92, 0.6, w * 0.38, h * 0.5 + 0.4, d * 0.5 + 0.5);
          break;
        case 'kindergarten':
          addScaled(g, unitBox, turfMat, w * 0.9, 0.12, 7.5, 0, 0.06, d * 0.5 + 4.0);
          addScaled(g, unitBox, yellowMat, 1.2, 2.2, 0.6, -3.2, 1.1, d * 0.5 + 7.2);
          addScaled(g, unitBox, redMat, 1.2, 2.2, 0.6, 3.2, 1.1, d * 0.5 + 7.2);
          addScaled(g, unitBox, greenMat, 6.8, 0.4, 0.4, 0, 2.2, d * 0.5 + 7.2);
          break;
        case 'government_office':
          addScaled(g, unitBox, stoneMat, 16, 0.8, 3.6, 0, 0.4, d * 0.5 + 1.8);
          addScaled(g, unitBox, darkMetalMat, 2.4, 2.4, 2.4, 10, 1.2, d * 0.5 + 3.2);
          addFlagpole(g, -11, d * 0.5 + 4.5, 13, saffronMat, true);
          break;
        case 'municipal_office':
          addScaled(g, unitBox, stoneMat, 10, 0.25, 3.8, 0, 2.6, d * 0.5 + 2.8);
          addScaled(g, unitBox, woodMat, 3.6, 0.55, 0.7, -4.5, 0.35, d * 0.5 + 3.0);
          addScaled(g, unitBox, woodMat, 3.6, 0.55, 0.7, 4.5, 0.35, d * 0.5 + 3.0);
          break;
        case 'police_station':
          addScaled(g, unitBox, redMat, 4.5, 0.45, 0.3, -2.5, h + 1.2, d * 0.5 + 0.2);
          addScaled(g, unitBox, getMat('pol_blue', 0x2563eb, 0.45), 4.5, 0.45, 0.3, 2.5, h + 1.2, d * 0.5 + 0.2);
          // 2 parked police jeeps outside
          for (const jx of [-8, 8]) {
            addScaled(g, unitBox, getMat('jeep_khaki', 0x4b5563, 0.5), 2.1, 1.5, 4.2, jx, 0.9, d * 0.5 + 4.8);
            addScaled(g, unitBox, lampGlowMat, 0.9, 0.22, 0.3, jx, 1.78, d * 0.5 + 4.8);
          }
          break;
        case 'fire_station': {
          const towerH = spec.accentFeatureHeight ?? 16;
          // Tall hose drying tower
          addScaled(g, unitBox, wallMat, 4.8, towerH, 4.8, -w * 0.42, towerH * 0.5, -d * 0.2);
          addScaled(g, unitBox, redMat, 5.4, 0.9, 5.4, -w * 0.42, towerH + 0.45, -d * 0.2);
          // Large roller doors
          for (const rx of [-6.5, 0, 6.5]) {
            addScaled(g, unitBox, redMat, 4.8, 4.2, 0.32, rx, 2.1, d * 0.5 + 0.18);
          }
          break;
        }
        case 'post_office':
          // Iconic red cylindrical India Post letterbox outside!
          addScaled(g, unitCyl, redMat, 0.72, 1.45, 0.72, 4.5, 0.75, d * 0.5 + 2.6);
          addScaled(g, unitCyl, darkMetalMat, 0.78, 0.18, 0.78, 4.5, 1.52, d * 0.5 + 2.6);
          addScaled(g, unitBox, yellowMat, 8.2, 0.35, 3.0, 0, 3.2, d * 0.5 + 1.5);
          break;
        case 'district_court':
          addScaled(g, unitBox, stoneMat, 22, 1.1, 4.2, 0, 0.55, d * 0.5 + 2.1);
          for (const px of [-9, -5.4, -1.8, 1.8, 5.4, 9]) {
            addScaled(g, unitCyl, whiteMat, 1.0, h * 0.86, 1.0, px, h * 0.43 + 0.8, d * 0.5 + 1.9);
          }
          addScaled(g, unitBox, accentMat, 21, 1.2, 2.4, 0, h - 0.1, d * 0.5 + 1.4);
          break;
        case 'bank_branch':
          // Recessed glowing ATM bay beside front entrance
          addScaled(g, unitBox, getMat('atm_cyan', 0x0284c7, 0.35, 0.25, { emissive: 0x0ea5e9, emissiveIntensity: 0.4 }), 2.8, 2.8, 1.8, w * 0.34, 1.45, d * 0.5 + 0.9);
          addScaled(g, unitBox, lampGlowMat, 1.0, 0.8, 0.2, w * 0.34, 1.65, d * 0.5 + 1.82);
          break;
        case 'town_hall': {
          const clockTowerH = spec.accentFeatureHeight ?? 17;
          addScaled(g, unitBox, wallMat, 6.2, clockTowerH, 6.2, 0, clockTowerH * 0.5, 0);
          addScaled(g, unitBox, roofMat, 6.8, 1.2, 6.8, 0, clockTowerH + 0.6, 0);
          const clockMesh = new THREE.Mesh(
            track(new THREE.CircleGeometry(1.8, 20)),
            track(new THREE.MeshBasicMaterial({ map: clockTex })),
          );
          clockMesh.position.set(0, clockTowerH - 2.2, 3.16);
          g.add(clockMesh);
          for (const px of [-6.5, -2.2, 2.2, 6.5]) {
            addScaled(g, unitCyl, whiteMat, 0.95, h * 0.85, 0.95, px, h * 0.425 + 0.5, d * 0.5 + 1.6);
          }
          break;
        }
        case 'hospital':
          // Large ambulance bay canopy + red cross + parked ambulance + car park
          addScaled(g, unitBox, whiteMat, 16, 0.6, 9, -12, 4.4, d * 0.5 + 4.5);
          addScaled(g, unitBox, redMat, 4.8, 1.2, 0.3, 0, h - 2.2, d * 0.5 + 0.28);
          addScaled(g, unitBox, redMat, 1.2, 4.8, 0.3, 0, h - 2.2, d * 0.5 + 0.28);
          addScaled(g, unitBox, whiteMat, 2.6, 2.2, 5.2, -12, 1.15, d * 0.5 + 5.2);
          addScaled(g, unitBox, redMat, 2.68, 0.38, 2.2, -12, 1.4, d * 0.5 + 5.2);
          addScaled(g, unitBox, courtMat, 28, 0.14, 10, 18, 0.07, d * 0.5 + 5.2);
          break;
        case 'clinic':
          addScaled(g, unitBox, redMat, 1.4, 0.4, 0.24, 0, h - 0.9, d * 0.5 + 0.24);
          addScaled(g, unitBox, redMat, 0.4, 1.4, 0.24, 0, h - 0.9, d * 0.5 + 0.24);
          // Wheelchair ramp
          addScaled(g, unitBox, stoneMat, 5.5, 0.28, 1.8, -5.0, 0.25, d * 0.5 + 1.8);
          break;
        case 'dispensary':
          addScaled(g, unitBox, woodMat, 2.6, 0.55, 0.7, -3.5, 0.35, d * 0.5 + 1.8);
          addScaled(g, unitBox, woodMat, 2.6, 0.55, 0.7, 3.5, 0.35, d * 0.5 + 1.8);
          break;
        case 'pharmacy':
          // Glowing green cross + roller shutter box
          addScaled(g, unitBox, getMat('rx_green', 0x22c55e, 0.25, 0.0, { emissive: 0x16a34a, emissiveIntensity: 1.4 }), 1.2, 0.36, 0.24, 0, h + 0.9, d * 0.5 + 0.2);
          addScaled(g, unitBox, getMat('rx_green', 0x22c55e, 0.25, 0.0, { emissive: 0x16a34a, emissiveIntensity: 1.4 }), 0.36, 1.2, 0.24, 0, h + 0.9, d * 0.5 + 0.2);
          addScaled(g, unitBox, darkMetalMat, 4.2, 0.55, 0.45, 0, 3.0, d * 0.5 + 0.22);
          break;
        case 'diagnostic_lab':
          addScaled(g, unitBox, glassDoorMat, 2.6, 1.2, 0.3, 3.5, 1.6, d * 0.5 + 0.25);
          addScaled(g, unitBox, stoneMat, 2.8, 0.16, 0.8, 3.5, 1.0, d * 0.5 + 0.55);
          break;
        case 'veterinary_clinic':
          addScaled(g, unitBox, greenMat, 0.35, 1.4, 8, -w * 0.5, 0.7, d * 0.5 + 4);
          addScaled(g, unitBox, greenMat, 0.35, 1.4, 8, w * 0.5, 0.7, d * 0.5 + 4);
          break;
        case 'gym':
          addScaled(g, unitBox, glassDoorMat, w * 0.82, Math.min(3.8, h * 0.78), 0.24, 0, 2.1, d * 0.5 + 0.18);
          addScaled(g, unitBox, lampGlowMat, w * 0.6, 0.3, 0.35, 0, h + 0.9, d * 0.5 + 0.25);
          break;
        case 'indoor_sports_hall': {
          const vault = new THREE.Mesh(
            track(new THREE.CylinderGeometry(d * 0.52, d * 0.52, w, 16, 1, false, 0, Math.PI)),
            roofMat,
          );
          vault.rotation.z = Math.PI / 2;
          vault.rotation.x = Math.PI / 2;
          vault.scale.set(1, 1, 0.4);
          vault.position.y = h + 0.5;
          g.add(vault);
          addScaled(g, unitBox, accentMat, 1.4, 5.2, 0.2, -9, 3.6, d * 0.5 + 0.3);
          addScaled(g, unitBox, accentMat, 1.4, 5.2, 0.2, 9, 3.6, d * 0.5 + 0.3);
          break;
        }
        case 'swimming_pool':
          addScaled(g, unitBox, waterPoolMat, w * 0.66, 0.25, 4.0, 0, 0.14, d * 0.5 + 3.0);
          addScaled(g, unitBox, stoneMat, w * 0.78, 0.18, 5.2, 0, 0.09, d * 0.5 + 3.0);
          break;
        case 'cricket_pavilion': {
          const sbMat = track(new THREE.MeshBasicMaterial({ map: scoreboardTex }));
          const sb = new THREE.Mesh(track(new THREE.BoxGeometry(6.0, 3.0, 0.35)), sbMat);
          sb.position.set(w * 0.42, 4.0, d * 0.5 + 1.2);
          g.add(sb);
          // Practice nets cage beside pavilion
          addScaled(g, unitBox, darkMetalMat, 8, 3.2, 0.18, -w * 0.45, 1.6, d * 0.5 + 5.5);
          addScaled(g, unitBox, turfMat, 8, 0.12, 12, -w * 0.45, 0.06, d * 0.5 + 2.5);
          break;
        }
        case 'cinema':
          // Glowing marquee canopy + poster frames
          addScaled(g, unitBox, lampGlowMat, 18, 1.4, 3.4, 0, 4.8, d * 0.5 + 1.8);
          addScaled(g, unitBox, redMat, 18.6, 0.4, 3.8, 0, 5.65, d * 0.5 + 1.8);
          for (const px of [-9, -4.5, 4.5, 9]) {
            addScaled(g, unitBox, accentMat, 2.2, 3.1, 0.22, px, 2.6, d * 0.5 + 0.24);
          }
          break;
        case 'theatre':
          for (const px of [-6.5, 6.5]) {
            addScaled(g, unitBox, goldMat, 2.4, 3.4, 0.25, px, 2.6, d * 0.5 + 0.24);
          }
          addScaled(g, unitBox, redMat, 3.2, 2.8, 0.3, w * 0.5 + 0.18, 1.4, 0); // stage door
          break;
        case 'mosque': {
          // Central dome + 4 tall minarets + courtyard + ablution tank + shoe racks
          const minH = spec.accentFeatureHeight ?? 30;
          addScaled(g, domeGeo, whiteMat, 6.5, 6.2, 6.5, 0, h + 0.7, 0);
          addScaled(g, unitCyl, goldMat, 0.35, 3.0, 0.35, 0, h + 7.4, 0);
          for (const mx of [-w * 0.44, w * 0.44]) {
            for (const mz of [-d * 0.44, d * 0.44]) {
              addScaled(g, unitCyl, whiteMat, 1.9, minH, 1.9, mx, minH * 0.5, mz);
              addScaled(g, domeGeo, accentMat, 1.25, 1.6, 1.25, mx, minH, mz);
            }
          }
          // Ablution tank in front courtyard
          addScaled(g, unitBox, waterPoolMat, 7.0, 0.4, 4.8, 0, 0.22, d * 0.5 + 4.4);
          addShoeRacks(g, -6.5, d * 0.5 + 2.2);
          addShoeRacks(g, 6.5, d * 0.5 + 2.2);
          break;
        }
        case 'hindu_temple': {
          const towH = spec.accentFeatureHeight ?? 23;
          // Tiered shikhara/gopuram spire
          for (let t = 0; t < 4; t++) {
            const s = 10 - t * 2.1;
            addScaled(g, unitBox, t % 2 === 0 ? accentMat : roofMat, s, (towH - h) * 0.26, s, 0, h + 1.2 + t * ((towH - h) * 0.24), 0);
          }
          addScaled(g, unitCyl, goldMat, 0.4, 2.2, 0.4, 0, towH + 1.0, 0);
          // Stepped entrance + hanging bell frame + shoe racks
          addScaled(g, unitBox, stoneMat, 8.0, 0.65, 2.6, 0, 0.32, d * 0.5 + 1.4);
          addScaled(g, unitCyl, goldMat, 0.55, 0.75, 0.55, 0, 3.3, d * 0.5 + 1.6);
          addShoeRacks(g, -5.5, d * 0.5 + 2.0);
          break;
        }
        case 'gurdwara': {
          const domeH = spec.accentFeatureHeight ?? 19;
          addScaled(g, domeGeo, goldMat, 6.2, domeH - h + 1.2, 6.2, 0, h + 0.6, 0);
          // Sarovar holy water pool + Nishan Sahib saffron flagpole
          addScaled(g, unitBox, waterPoolMat, 14.0, 0.3, 6.2, 0, 0.16, d * 0.5 + 5.2);
          addFlagpole(g, -w * 0.36, d * 0.5 + 4.5, 18, saffronMat, false);
          addShoeRacks(g, 7.5, d * 0.5 + 2.0);
          break;
        }
        case 'church': {
          const stH = spec.accentFeatureHeight ?? 26;
          addScaled(g, unitBox, wallMat, 4.8, stH - h, 4.8, 0, h + (stH - h) * 0.5, d * 0.35);
          const spire = new THREE.Mesh(track(new THREE.ConeGeometry(3.2, 7.2, 4)), roofMat);
          spire.position.set(0, stH + 3.4, d * 0.35);
          spire.rotation.y = Math.PI * 0.25;
          g.add(spire);
          // Cross atop steeple
          addScaled(g, unitBox, goldMat, 0.35, 3.0, 0.35, 0, stH + 7.8, d * 0.35);
          addScaled(g, unitBox, goldMat, 1.9, 0.35, 0.35, 0, stH + 8.3, d * 0.35);
          addScaled(g, unitBox, stoneMat, 8.2, 0.7, 2.5, 0, 0.35, d * 0.5 + 1.3);
          break;
        }
        case 'shrine_dargah':
          addScaled(g, domeGeo, greenMat, 4.6, spec.accentFeatureHeight ? spec.accentFeatureHeight - h : 5.2, 4.6, 0, h + 0.7, 0);
          // Colorful flower stall awning in front courtyard
          addScaled(g, unitBox, getMat('flower_pink', 0xec4899, 0.65), 4.2, 1.2, 1.8, -5.0, 0.6, d * 0.5 + 3.2);
          addScaled(g, unitBox, yellowMat, 4.2, 0.2, 2.2, -5.0, 2.4, d * 0.5 + 3.2);
          addShoeRacks(g, 4.8, d * 0.5 + 2.2);
          break;
        case 'buddhist_monastery': {
          // Distinctive Ladakh maroon frieze + gold finial + prayer flag strings!
          addScaled(g, unitBox, roofMat, w + 0.4, 1.9, d + 0.4, 0, h - 0.6, 0);
          addScaled(g, unitCyl, goldMat, 1.6, 2.6, 1.6, 0, h + 2.0, 0);
          addScaled(g, unitBox, stoneMat, 10, 0.85, 3.8, 0, 0.42, d * 0.5 + 1.9);
          // Prayer flag lines across front poles
          const flagCols = [0x2563eb, 0xf8fafc, 0xdc2626, 0x16a34a, 0xfacc15];
          addScaled(g, unitCyl, woodMat, 0.3, 6.2, 0.3, -9.5, 3.1, d * 0.5 + 4.8);
          addScaled(g, unitCyl, woodMat, 0.3, 6.2, 0.3, 9.5, 3.1, d * 0.5 + 4.8);
          for (let f = 0; f < 10; f++) {
            const fm = getMat(`pflag_${f % 5}`, flagCols[f % 5], 0.8);
            addScaled(g, unitBox, fm, 1.1, 0.9, 0.08, -7.8 + f * 1.72, 5.4, d * 0.5 + 4.8);
          }
          break;
        }
        case 'museum':
          addScaled(g, unitBox, stoneMat, w * 0.88, 0.2, 9, 0, 0.1, d * 0.5 + 4.6);
          for (const bx of [-12, -4, 4, 12]) {
            addScaled(g, unitBox, accentMat, 1.5, 4.6, 0.2, bx, 4.8, d * 0.5 + 0.28);
          }
          break;
        case 'art_gallery':
          addScaled(g, unitBox, glassDoorMat, w * 0.72, h * 0.65, 0.25, 0, h * 0.34 + 0.3, d * 0.5 + 0.18);
          addScaled(g, unitBox, accentMat, 1.4, 3.8, 0.16, -w * 0.38, 3.2, d * 0.5 + 0.55);
          addScaled(g, unitBox, getMat('gal_amber', 0xf59e0b, 0.5), 1.4, 3.8, 0.16, w * 0.38, 3.2, d * 0.5 + 0.55);
          break;
        case 'cultural_center':
          addScaled(g, unitBox, accentMat, 2.2, 3.2, 0.22, -6.2, 2.8, d * 0.5 + 0.24);
          addScaled(g, unitBox, yellowMat, 2.2, 3.2, 0.22, 6.2, 2.8, d * 0.5 + 0.24);
          addScaled(g, unitBox, darkMetalMat, 2.8, 2.8, 0.3, w * 0.5 + 0.18, 1.4, 0);
          break;
        default:
          break;
      }
    }

    group.add(g);

    // Collision AABB (skip blocking inside of stadium entrance; keep stadium walls solid via perimeter boxes)
    if (spec.id === 'stadium') {
      boxes.push({ minX: worldX - w * 0.5, maxX: worldX + w * 0.5, minZ: worldZ - d * 0.5, maxZ: worldZ - d * 0.5 + 22 });
      boxes.push({ minX: worldX - w * 0.5, maxX: worldX - w * 0.5 + 22, minZ: worldZ - d * 0.5, maxZ: worldZ + d * 0.5 });
      boxes.push({ minX: worldX + w * 0.5 - 22, maxX: worldX + w * 0.5, minZ: worldZ - d * 0.5, maxZ: worldZ + d * 0.5 });
    } else {
      const rotSwap = Math.abs(Math.sin(yaw)) > 0.7;
      const hw = rotSwap ? d * 0.5 + 0.3 : w * 0.5 + 0.3;
      const hd = rotSwap ? w * 0.5 + 0.3 : d * 0.5 + 0.3;
      boxes.push({ minX: worldX - hw, maxX: worldX + hw, minZ: worldZ - hd, maxZ: worldZ + hd });
    }

    // Door coordinates rotated to face building's front
    const localDoorZ = d * 0.5 + 2.8;
    const doorX = worldX + Math.sin(yaw) * localDoorZ;
    const doorZ = worldZ + Math.cos(yaw) * localDoorZ;

    buildings.push({
      id: `${state.id}_civic_${spec.id}`,
      name: `${spec.name} (${state.capital})`,
      kind: spec.kind,
      doorX,
      doorZ,
      doorYaw: yaw,
      totalFloors: spec.floors,
      civicId: spec.id,
      osmTag: spec.osmTag,
      openingHours: spec.openingHours,
      busyTimes: spec.busyTimes,
      entranceDesc: `${CIVIC_CATEGORY_LABELS[spec.category]} · ${spec.entrance}`,
      interiorTemplate: spec.interiorTemplate,
    });
  }

  return { group, boxes, buildings, disposables };
}
