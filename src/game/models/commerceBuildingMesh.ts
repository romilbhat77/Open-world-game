import * as THREE from 'three';
import {
  COMMERCE_CATEGORY_LABELS,
  CommerceBuildingSpec,
  getCommerceBuildingsForState,
} from '../commerceBuildingsCatalog';
import type { EnterableBuildingData } from '../cityLayout';
import type { IndianStateDef } from '../indiaStates';
import { OCEAN_START_Z } from '../indiaStates';
import {
  applyNightWindowShader,
  applyUpwardSnowShader,
  applyWeatheredWallShader,
  ShaderUniformHandles,
} from '../rendering/shaders';
import type { GameTextures } from '../textures';
import { buildInstancedStreetStructures } from './streetStructuresInstanced';

export interface BuiltCommerceResult {
  group: THREE.Group;
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  buildings: EnterableBuildingData[];
  disposables: Array<{ dispose: () => void }>;
}

interface PlacementPlot {
  dx: number;
  dz: number;
  yaw: number;
  worldAbs?: boolean;
  waterY?: number;
}

/**
 * Spacious, non-overlapping placement slots across the expanded 1440m state footprint
 * (dx: -700..+700, dz: -680..+505). Keeps >= 20–40m separation from every civic building,
 * highway (|dz|<26), cross avenue (|dx|<24), railway (dz 224..262), and airport runway.
 * Houseboats are strictly placed on real water (Dal Lake in J&K, ocean in coastal states).
 */
export function getCommercePlotsForState(
  state: IndianStateDef,
): Array<{ spec: CommerceBuildingSpec; plot: PlacementPlot }> {
  const specs = getCommerceBuildingsForState(state.id, state.hasCoast, Boolean(state.hasMetro));
  const slotMap: Record<string, PlacementPlot> = {
    // ── Far North Mega-Hubs Row 1 (dz = -630, 270–305m center-to-center spacing between BIG buildings!)
    shopping_mall: { dx: -560, dz: -630, yaw: 0 }, // 90x60
    it_park: { dx: -280, dz: -630, yaw: 0 }, // 80x50 (280m from mall)
    airport_terminal_osm: { dx: 15, dz: -630, yaw: 0 }, // 150x60 (295m from IT park)
    railway_station_osm: { dx: 320, dz: -630, yaw: 0 }, // 120x30 (305m from airport)
    bus_station: { dx: 590, dz: -630, yaw: 0 }, // 80x50 (270m from rail)

    // ── Far North Industrial & Events Row 2 (dz = -885, 255m north of Row 1, 250–300m c2c between BIG buildings!)
    factory: { dx: -560, dz: -885, yaw: 0 }, // 90x60
    warehouse: { dx: -300, dz: -885, yaw: 0 }, // 60x30 (260m from factory)
    cold_storage: { dx: -50, dz: -885, yaw: 0 }, // 50x30 (250m from warehouse)
    exhibition_center: { dx: 225, dz: -885, yaw: 0 }, // 80x60 (275m from cold storage)
    event_ground: { dx: 525, dz: -885, yaw: 0 }, // 100x80 open land w/ props (300m from exhibition)

    // ── Mid-North Offices, Workshops & Community Strip (dz = -758, clear between Row 1 & Row 2)
    company_office: { dx: -580, dz: -758, yaw: 0 }, // 30x20
    coworking_space: { dx: -435, dz: -758, yaw: 0 }, // 20x15
    newspaper_office: { dx: -285, dz: -758, yaw: 0 }, // 25x15
    lawyer_office: { dx: -140, dz: -758, yaw: 0 }, // 10x8
    handicraft_workshop: { dx: 140, dz: -758, yaw: 0 }, // 15x10
    carpentry_workshop: { dx: 285, dz: -758, yaw: 0 }, // 15x12
    community_hall: { dx: 435, dz: -758, yaw: 0 }, // 30x20
    social_care_home: { dx: 580, dz: -758, yaw: 0 }, // 30x20

    // ── Far West Food & Shops Strip (dx: -635, spaced cleanly every 34–42m!)
    supermarket: { dx: -635, dz: -465, yaw: Math.PI / 2 },
    restaurant_osm: { dx: -635, dz: -410, yaw: Math.PI / 2 },
    cafe: { dx: -635, dz: -368, yaw: Math.PI / 2 },
    food_stall: { dx: -635, dz: -332, yaw: Math.PI / 2 },
    bakery: { dx: -635, dz: -294, yaw: Math.PI / 2 },
    grocery_store: { dx: -635, dz: -254, yaw: Math.PI / 2 },
    greengrocer: { dx: -635, dz: -214, yaw: Math.PI / 2 },
    clothing_store: { dx: -635, dz: -168, yaw: Math.PI / 2 },
    electronics_shop: { dx: -635, dz: -116, yaw: Math.PI / 2 },
    barber: { dx: -635, dz: -70, yaw: Math.PI / 2 },
    tailor: { dx: -635, dz: 68, yaw: Math.PI / 2 },
    laundry: { dx: -635, dz: 112, yaw: Math.PI / 2 },
    car_workshop: { dx: -635, dz: 168, yaw: Math.PI / 2 },
    guest_house: { dx: -445, dz: 298, yaw: Math.PI },

    // ── Far East Utilities Strip (dx: +635, spaced cleanly >=32m apart!)
    power_substation: { dx: 635, dz: -455, yaw: -Math.PI / 2 },
    water_pumping_station: { dx: 635, dz: -390, yaw: -Math.PI / 2 },
    water_tower: { dx: 635, dz: -325, yaw: -Math.PI / 2 },
    telephone_exchange: { dx: 635, dz: -260, yaw: -Math.PI / 2 },
    internet_hub: { dx: 635, dz: -195, yaw: -Math.PI / 2 },
    mobile_tower: { dx: 635, dz: -135, yaw: -Math.PI / 2 },
    waste_collection: { dx: 635, dz: -78, yaw: -Math.PI / 2 },
    recycling_point: { dx: 635, dz: 72, yaw: -Math.PI / 2 },
    public_toilet: { dx: 635, dz: 118, yaw: -Math.PI / 2 },
    atm_booth: { dx: 635, dz: 162, yaw: -Math.PI / 2 },

    // ── South Boulevard Big Venues & Transport (dz = 395, 240–280m c2c spacing between BIG buildings!)
    marketplace: { dx: -565, dz: 395, yaw: Math.PI }, // 60x40
    wedding_hall: { dx: -285, dz: 395, yaw: Math.PI }, // 50x35 (280m from market)
    call_center: { dx: -45, dz: 395, yaw: Math.PI }, // 40x25 (240m from wedding hall)
    metro_station: { dx: 210, dz: 395, yaw: Math.PI }, // Metro-enabled states only! (255m from call center)
    parking_garage: { dx: 455, dz: 395, yaw: Math.PI }, // 50x30 (245m from metro)
    hotel_osm: { dx: 635, dz: 395, yaw: Math.PI }, // 40x25

    // ── South Service Pads (dz = 298, clear of rail z=240 & South Blvd z=395)
    petrol_pump: { dx: -635, dz: 298, yaw: Math.PI },
    ev_charging: { dx: -565, dz: 298, yaw: Math.PI },
    taxi_stand: { dx: -505, dz: 298, yaw: Math.PI },
    helipad: { dx: 595, dz: 300, yaw: 0 },

    // ── Water-only Houseboat
    houseboat: state.id === 'jk'
      ? { dx: 76, dz: -34, yaw: 0, worldAbs: true, waterY: -0.18 } // Floating on Dal Lake!
      : { dx: -165, dz: OCEAN_START_Z + 62, yaw: Math.PI / 2, waterY: -0.18 }, // Floating on Ocean!
  };

  // J&K keeps all big buildings 240–305m apart on open northern/southern valleys, clear of Dal Lake & Jammu center
  if (state.id === 'jk') {
    const jkOverrides: Record<string, PlacementPlot> = {
      power_substation: { dx: 920, dz: -260, yaw: -Math.PI / 2 },
      water_pumping_station: { dx: 920, dz: -190, yaw: -Math.PI / 2 },
      water_tower: { dx: 920, dz: -125, yaw: -Math.PI / 2 },
      telephone_exchange: { dx: 920, dz: -65, yaw: -Math.PI / 2 },
      internet_hub: { dx: 920, dz: 90, yaw: -Math.PI / 2 },
      mobile_tower: { dx: 920, dz: 155, yaw: -Math.PI / 2 },
      waste_collection: { dx: -920, dz: -260, yaw: Math.PI / 2 },
      recycling_point: { dx: -920, dz: -195, yaw: Math.PI / 2 },
      public_toilet: { dx: -920, dz: -135, yaw: Math.PI / 2 },
      atm_booth: { dx: -920, dz: -80, yaw: Math.PI / 2 },
      houseboat: { dx: 76, dz: -34, yaw: 0, worldAbs: true, waterY: -0.18 },
    };
    return specs.map((spec) => ({
      spec,
      plot: jkOverrides[spec.id] ?? slotMap[spec.id] ?? { dx: -740, dz: -360, yaw: 0 },
    }));
  }

  return specs.map((spec, idx) => ({
    spec,
    plot: slotMap[spec.id] ?? {
      dx: -540 + (idx % 6) * 180,
      dz: 425 + Math.floor(idx / 6) * 45,
      yaw: Math.PI,
    },
  }));
}

function makeSignTexture(title: string, subtitle: string, bgHex: number, accentHex: number): THREE.CanvasTexture {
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
  tex.needsUpdate = true;
  return tex;
}

function pickHeight(spec: CommerceBuildingSpec, seed: number): number {
  const t = ((Math.sin(seed * 19.31 + spec.width * 41.7) * 43758.5453) % 1 + 1) % 1;
  return spec.minHeight + t * (spec.maxHeight - spec.minHeight);
}

export function buildCommerceBuildingsForState(
  centerX: number,
  state: IndianStateDef,
  textures: GameTextures,
  shaderRegistry?: ShaderUniformHandles,
): BuiltCommerceResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const buildings: EnterableBuildingData[] = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Mount instanced small street structures (streetlights, benches, bins, post boxes, water points, signals, bus stops)
  const instanced = buildInstancedStreetStructures(centerX, 1340);
  group.add(instanced.group);
  disposables.push(...instanced.disposables);

  // Shared materials pool
  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const getMat = (
    key: string,
    color: number,
    roughness = 0.72,
    metalness = 0.08,
    opts?: { map?: THREE.Texture; emissive?: number; emissiveIntensity?: number; weathered?: boolean; upwardSnow?: boolean; transparent?: boolean; opacity?: number },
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
        ...(opts?.transparent ? { transparent: true, opacity: opts.opacity ?? 0.82 } : {}),
      }),
    );
    if (shaderRegistry) {
      if (opts?.weathered) applyWeatheredWallShader(mat, (color % 9) * 0.45);
      else if (opts?.upwardSnow && state.snowFactor > 0.05) applyUpwardSnowShader(mat, shaderRegistry);
    }
    matCache.set(key, mat);
    return mat;
  };

  const winMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.14, metalness: 0.72 }));
  if (shaderRegistry) applyNightWindowShader(winMat, shaderRegistry);

  const unitBox = track(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = track(new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
  const steelMat = getMat('steel', 0x475569, 0.4, 0.72);
  const stoneMat = getMat('stone', 0xcbd5e1, 0.84, 0.04, { upwardSnow: true });
  const woodMat = getMat('wood', 0x6f4228, 0.78, 0.02);
  const glassMat = getMat('glass', 0xbae6fd, 0.12, 0.35, { emissive: 0x38bdf8, emissiveIntensity: 0.25, transparent: true, opacity: 0.82 });
  const redMat = getMat('red', 0xdc2626, 0.5, 0.12);
  const greenMat = getMat('green', 0x16a34a, 0.58, 0.08);
  const yellowMat = getMat('yellow', 0xfacc15, 0.48, 0.1);
  const blueMat = getMat('blue', 0x2563eb, 0.48, 0.12);
  const orangeMat = getMat('orange', 0xf97316, 0.52, 0.1);
  const whiteMat = getMat('white', 0xf8fafc, 0.65, 0.04);
  const glowMat = getMat('glow', 0xfef08a, 0.2, 0, { emissive: 0xfde047, emissiveIntensity: 1.4 });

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

  const addSignboard = (parent: THREE.Group, spec: CommerceBuildingSpec, w: number, h: number, frontZ: number) => {
    const signTex = track(makeSignTexture(spec.name, spec.openingHours, spec.roofHex, spec.accentHex));
    const signMat = track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42, emissive: 0x1e293b, emissiveIntensity: 0.2 }));
    const signW = Math.min(w * 0.85, Math.max(3.2, Math.min(13.0, spec.name.length * 0.48)));
    const signH = Math.max(0.95, Math.min(2.2, signW * 0.22));
    const signY = Math.max(2.6, Math.min(h - 0.5, spec.minHeight * 0.78 + 0.9));
    const sign = new THREE.Mesh(track(new THREE.BoxGeometry(signW, signH, 0.22)), signMat);
    sign.position.set(0, signY, frontZ + 0.16);
    parent.add(sign);
  };

  const placements = getCommercePlotsForState(state);

  for (let i = 0; i < placements.length; i++) {
    const { spec, plot } = placements[i];
    const worldX = plot.worldAbs ? plot.dx : centerX + plot.dx;
    const worldZ = plot.dz;
    const w = spec.width;
    const d = spec.depth;
    const h = Math.max(0.35, pickHeight(spec, i + state.id.charCodeAt(0) * 17));
    const baseY = plot.waterY ?? 0;

    const g = new THREE.Group();
    g.position.set(worldX, baseY, worldZ);
    g.rotation.y = plot.yaw;

    const wallMat = getMat(`cwall_${spec.wallHex}`, spec.wallHex, 0.78, 0.04, { map: textures.plasterMap, weathered: true });
    const roofMat = getMat(`croof_${spec.roofHex}`, spec.roofHex, 0.65, 0.1, { upwardSnow: true });
    const accentMat = getMat(`cacc_${spec.accentHex}`, spec.accentHex, 0.44, 0.22);

    // Custom architectural silhouettes for standout structures
    if (spec.id === 'helipad') {
      addScaled(g, unitBox, steelMat, w, 0.28, d, 0, 0.14, 0);
      addScaled(g, unitBox, yellowMat, 12, 0.32, 1.8, -4.5, 0.16, 0); // H left
      addScaled(g, unitBox, yellowMat, 12, 0.32, 1.8, 4.5, 0.16, 0); // H right
      addScaled(g, unitBox, yellowMat, 1.8, 0.32, 9.0, 0, 0.16, 0); // H crossbar
      // Windsock mast
      addScaled(g, unitCyl, whiteMat, 0.3, 6.2, 0.3, w * 0.42, 3.1, -d * 0.4);
      addScaled(g, unitBox, orangeMat, 2.2, 0.75, 0.75, w * 0.42 + 1.1, 5.9, -d * 0.4);
    } else if (spec.id === 'water_tower') {
      for (const [lx, lz] of [[-3.2, -3.2], [3.2, -3.2], [-3.2, 3.2], [3.2, 3.2]]) {
        addScaled(g, unitCyl, steelMat, 0.65, h * 0.72, 0.65, lx, h * 0.36, lz);
      }
      addScaled(g, unitCyl, accentMat, w * 0.92, h * 0.28, d * 0.92, 0, h * 0.84, 0);
      addScaled(g, unitCyl, roofMat, w * 0.98, 1.2, d * 0.98, 0, h + 0.4, 0);
    } else if (spec.id === 'mobile_tower') {
      addScaled(g, unitBox, stoneMat, w, 0.4, d, 0, 0.2, 0);
      addScaled(g, unitBox, steelMat, 1.8, 2.2, 1.4, -1.2, 1.3, 0); // equipment cabinet
      addScaled(g, unitCyl, redMat, 0.85, h, 0.85, 0.6, h * 0.5, 0);
      addScaled(g, unitBox, whiteMat, 2.4, 1.2, 0.4, 0.6, h * 0.88, 0.55);
      addScaled(g, unitBox, redMat, 0.5, 0.5, 0.5, 0.6, h + 0.4, 0); // beacon
    } else if (spec.id === 'houseboat') {
      // Wooden floating hull + carved cedar deck + roof terrace + entry steps
      addScaled(g, unitBox, woodMat, w, 1.2, d + 0.6, 0, 0.4, 0);
      addScaled(g, unitBox, wallMat, w * 0.78, h - 0.8, d * 0.84, -1.2, h * 0.5 + 0.4, 0);
      addScaled(g, unitBox, roofMat, w * 0.84, 0.45, d * 0.96, -1.2, h + 0.2, 0);
      addScaled(g, unitBox, accentMat, 4.8, 0.25, d * 0.92, w * 0.36, 1.0, 0); // front veranda deck
      addScaled(g, unitBox, glowMat, 2.0, 1.6, 0.2, w * 0.24, 1.8, 0);
    } else if (spec.id === 'petrol_pump') {
      // Overhead steel canopy + fuel islands + price board + side kiosk
      addScaled(g, unitBox, roofMat, w, 0.9, d * 0.72, 0, h, 0);
      addScaled(g, unitBox, accentMat, w + 0.4, 0.45, d * 0.74, 0, h + 0.45, 0);
      for (const px of [-9, 0, 9]) {
        addScaled(g, unitCyl, whiteMat, 0.6, h, 0.6, px, h * 0.5, -2.5);
        addScaled(g, unitBox, orangeMat, 1.4, 1.9, 0.8, px, 1.0, 2.2);
      }
      addScaled(g, unitBox, wallMat, 8.5, 3.6, 5.2, -w * 0.32, 1.8, -d * 0.32); // kiosk
      addScaled(g, unitBox, yellowMat, 1.8, 4.6, 0.4, w * 0.42, 2.3, d * 0.42); // price board
    } else if (spec.id === 'ev_charging') {
      addScaled(g, unitBox, stoneMat, w, 0.16, d, 0, 0.08, 0);
      for (const cx of [-4.2, -1.4, 1.4, 4.2]) {
        addScaled(g, unitBox, greenMat, 0.55, 2.2, 0.45, cx, 1.15, -1.5);
        addScaled(g, unitBox, glowMat, 0.42, 0.45, 0.12, cx, 1.6, -1.24);
      }
    } else if (spec.id === 'taxi_stand') {
      addScaled(g, unitBox, stoneMat, w, 0.14, d, 0, 0.07, 0);
      addScaled(g, unitBox, yellowMat, 2.6, 2.8, 0.25, -w * 0.42, 1.4, 0);
      for (const tx of [-5, 1, 7]) {
        addScaled(g, unitBox, yellowMat, 2.1, 1.4, 4.0, tx, 0.78, 0.6);
        addScaled(g, unitBox, steelMat, 1.8, 0.55, 2.0, tx, 1.62, 0.6);
      }
    } else if (spec.id === 'power_substation' || spec.id === 'water_pumping_station') {
      addScaled(g, unitBox, stoneMat, w, 0.24, d, 0, 0.12, 0);
      addScaled(g, unitBox, wallMat, w * 0.42, h, d * 0.48, -w * 0.2, h * 0.5 + 0.2, -d * 0.1);
      addScaled(g, unitBox, roofMat, w * 0.45, 0.5, d * 0.52, -w * 0.2, h + 0.4, -d * 0.1);
      // Transformers / pipes inside fenced yard
      for (let t = 0; t < 3; t++) {
        addScaled(
          g,
          spec.id === 'power_substation' ? unitBox : unitCyl,
          spec.id === 'power_substation' ? steelMat : blueMat,
          3.2,
          spec.id === 'power_substation' ? 3.4 : 2.6,
          3.2,
          w * 0.18 + t * 4.5,
          1.7,
          2.0,
        );
      }
      // Perimeter security fence rails
      addScaled(g, unitBox, accentMat, w, 1.8, 0.18, 0, 0.9, d * 0.49);
      addScaled(g, unitBox, accentMat, w, 1.8, 0.18, 0, 0.9, -d * 0.49);
      addScaled(g, unitBox, accentMat, 0.18, 1.8, d, -w * 0.49, 0.9, 0);
      addScaled(g, unitBox, accentMat, 0.18, 1.8, d, w * 0.49, 0.9, 0);
    } else if (spec.id === 'waste_collection' || spec.id === 'recycling_point') {
      addScaled(g, unitBox, stoneMat, w, 0.16, d, 0, 0.08, 0);
      const binCols = [greenMat, blueMat, yellowMat, redMat];
      const count = spec.id === 'waste_collection' ? 4 : 3;
      for (let b = 0; b < count; b++) {
        addScaled(g, unitBox, binCols[b % 4], w / (count + 1), h, d * 0.55, -w * 0.35 + b * (w * 0.7 / Math.max(1, count - 1)), h * 0.5 + 0.1, 0);
      }
    } else if (spec.id === 'food_stall') {
      addScaled(g, unitBox, wallMat, w, h * 0.5, d, 0, h * 0.25, 0);
      addScaled(g, unitBox, accentMat, w + 0.6, 0.28, d + 0.8, 0, h, 0.2);
      for (const px of [-w * 0.46, w * 0.46]) {
        addScaled(g, unitCyl, steelMat, 0.12, h, 0.12, px, h * 0.5, d * 0.46);
      }
    } else if (spec.id === 'event_ground') {
      // Open-land Event Ground (NOT a building!): turf field + perimeter barriers + entrance gate + raised stage + floodlights
      const turfMat = getMat('ev_turf', 0x4d7c0f, 0.92, 0.0, { upwardSnow: true });
      addScaled(g, unitBox, turfMat, w, 0.14, d, 0, 0.07, 0);
      // Perimeter crowd barriers with open front entrance gap
      addScaled(g, unitBox, yellowMat, w, 1.15, 0.35, 0, 0.65, -d * 0.49);
      addScaled(g, unitBox, yellowMat, 0.35, 1.15, d, -w * 0.49, 0.65, 0);
      addScaled(g, unitBox, yellowMat, 0.35, 1.15, d, w * 0.49, 0.65, 0);
      addScaled(g, unitBox, yellowMat, w * 0.38, 1.15, 0.35, -w * 0.31, 0.65, d * 0.49);
      addScaled(g, unitBox, yellowMat, w * 0.38, 1.15, 0.35, w * 0.31, 0.65, d * 0.49);
      // Decorated entrance arch gate
      addScaled(g, unitBox, redMat, 1.2, 5.8, 1.2, -9.5, 2.9, d * 0.49);
      addScaled(g, unitBox, redMat, 1.2, 5.8, 1.2, 9.5, 2.9, d * 0.49);
      addScaled(g, unitBox, accentMat, 21.0, 1.2, 1.4, 0, 5.8, d * 0.49);
      // Raised open stage + canopy truss + speaker stacks
      addScaled(g, unitBox, steelMat, 26, 1.4, 14, 0, 0.7, -d * 0.32);
      addScaled(g, unitBox, woodMat, 25, 0.18, 13, 0, 1.48, -d * 0.32);
      for (const sx of [-12, 12]) {
        addScaled(g, unitCyl, steelMat, 0.4, 6.2, 0.4, sx, 4.4, -d * 0.32 - 5.5);
        addScaled(g, unitCyl, steelMat, 0.4, 6.2, 0.4, sx, 4.4, -d * 0.32 + 5.5);
        addScaled(g, unitBox, steelMat, 2.8, 4.0, 2.2, sx * 1.15, 3.4, -d * 0.32 + 2.0); // speaker tower
      }
      addScaled(g, unitBox, blueMat, 27, 0.45, 14.5, 0, 7.6, -d * 0.32);
      // Four corner floodlight masts
      for (const [fx, fz] of [[-w * 0.42, -d * 0.4], [w * 0.42, -d * 0.4], [-w * 0.42, d * 0.38], [w * 0.42, d * 0.38]]) {
        addScaled(g, unitCyl, steelMat, 0.35, 10.5, 0.35, fx, 5.25, fz);
        addScaled(g, unitBox, glowMat, 2.2, 0.85, 0.45, fx, 10.4, fz);
      }
      addSignboard(g, spec, 20, 6.5, d * 0.49 + 0.6);
    } else {
      // Standard detailed composite building (plinth + weathered wall + roof + windows + glass door + canopy + signboard)
      addScaled(g, unitBox, stoneMat, w + 1.0, 0.45, d + 1.0, 0, 0.225, 0);
      addScaled(g, unitBox, wallMat, w, h, d, 0, h * 0.5 + 0.25, 0);
      addScaled(g, unitBox, roofMat, w + 0.8, 0.65, d + 0.8, 0, h + 0.5, 0);
      const bands = Math.max(1, Math.min(spec.floors, Math.floor((h - 1.2) / 3.0)));
      for (let b = 0; b < bands; b++) {
        addScaled(g, unitBox, winMat, w * 0.84, 1.25, d + 0.14, 0, 2.2 + b * ((h - 2.6) / Math.max(1, bands)), 0);
      }
      addScaled(g, unitBox, glassMat, Math.min(4.8, w * 0.42), Math.min(3.2, h * 0.78), 0.26, 0, Math.min(1.6, h * 0.39) + 0.25, d * 0.5 + 0.08);
      addScaled(g, unitBox, accentMat, Math.min(6.4, w * 0.65), 0.34, 2.2, 0, Math.min(3.6, h * 0.88), d * 0.5 + 1.05);
      addSignboard(g, spec, w, h, d * 0.5);

      // Extra recognizable touches per building type
      if (spec.id === 'marketplace') {
        const awCols = [redMat, yellowMat, greenMat, blueMat];
        for (let k = -2; k <= 2; k++) {
          addScaled(g, unitBox, awCols[Math.abs(k) % 4], 9.0, 0.3, 4.0, k * 10.5, 3.6, d * 0.5 + 1.8);
        }
      } else if (spec.id === 'barber') {
        addScaled(g, unitCyl, redMat, 0.32, 1.1, 0.32, -w * 0.42, 2.1, d * 0.5 + 0.35);
        addScaled(g, unitCyl, blueMat, 0.34, 0.4, 0.34, -w * 0.42, 2.1, d * 0.5 + 0.35);
      } else if (spec.id === 'car_workshop') {
        addScaled(g, unitBox, steelMat, w * 0.55, 3.8, 0.3, 0, 2.0, d * 0.5 + 0.16);
        addScaled(g, unitCyl, steelMat, 1.4, 1.6, 1.4, w * 0.42, 0.8, d * 0.5 + 1.2);
      } else if (spec.id === 'internet_hub') {
        for (const cx of [-7, 0, 7]) {
          addScaled(g, unitBox, steelMat, 3.0, 2.0, 2.4, cx, h + 1.6, 0);
        }
      } else if (spec.id === 'bus_station') {
        for (const bx of [-24, -8, 8, 24]) {
          addScaled(g, unitBox, yellowMat, 12.0, 0.4, 6.0, bx, 4.2, d * 0.5 + 3.0);
        }
      } else if (spec.id === 'railway_station_osm') {
        addScaled(g, unitBox, wallMat, 8.0, h + 5.0, 8.0, 0, (h + 5.0) * 0.5, 0);
        addScaled(g, unitBox, glowMat, 3.2, 3.2, 0.25, 0, h + 2.8, 4.05);
      } else if (spec.id === 'metro_station') {
        addScaled(g, unitBox, blueMat, w * 0.9, 1.2, 2.2, 0, h + 0.9, d * 0.5 + 0.2);
      } else if (spec.id === 'shopping_mall') {
        addScaled(g, unitBox, glassMat, w * 0.65, h * 0.82, 0.3, 0, h * 0.42 + 0.2, d * 0.5 + 0.16);
      } else if (spec.id === 'it_park') {
        // Glass curtain tower wing + security gatehouse
        addScaled(g, unitBox, glassMat, w * 0.78, h * 0.86, 0.35, 0, h * 0.44 + 0.2, d * 0.5 + 0.18);
        addScaled(g, unitBox, steelMat, 5.5, 3.2, 4.2, -w * 0.38, 1.6, d * 0.5 + 5.5);
      } else if (spec.id === 'factory') {
        // Tall industrial chimney + guard hut
        addScaled(g, unitCyl, redMat, 3.6, 22.0, 2.8, w * 0.36, 11.0, -d * 0.28);
        addScaled(g, unitCyl, whiteMat, 3.0, 2.2, 3.0, w * 0.36, 19.2, -d * 0.28);
        addScaled(g, unitBox, stoneMat, 5.0, 3.2, 4.0, -w * 0.4, 1.6, d * 0.5 + 4.5);
      } else if (spec.id === 'warehouse' || spec.id === 'cold_storage') {
        // Dual roller doors + loading dock apron
        addScaled(g, unitBox, steelMat, w * 0.28, 4.2, 0.3, -w * 0.22, 2.2, d * 0.5 + 0.16);
        addScaled(g, unitBox, steelMat, w * 0.28, 4.2, 0.3, w * 0.22, 2.2, d * 0.5 + 0.16);
        addScaled(g, unitBox, stoneMat, w * 0.88, 0.9, 5.5, 0, 0.45, d * 0.5 + 2.8);
        if (spec.id === 'cold_storage') {
          for (const cx of [-12, -8, 8, 12]) {
            addScaled(g, unitBox, orangeMat, 2.2, 1.6, 2.2, cx, 1.7, d * 0.5 + 3.2); // apple crates
          }
        }
      } else if (spec.id === 'wedding_hall') {
        // Decorated marigold/gold entrance arch
        addScaled(g, unitBox, yellowMat, 1.4, 6.2, 1.4, -5.8, 3.1, d * 0.5 + 4.2);
        addScaled(g, unitBox, yellowMat, 1.4, 6.2, 1.4, 5.8, 3.1, d * 0.5 + 4.2);
        addScaled(g, unitBox, redMat, 13.4, 1.4, 1.6, 0, 6.2, d * 0.5 + 4.2);
      } else if (spec.id === 'exhibition_center') {
        // Flag banners framing wide plaza entrance
        for (const bx of [-22, -14, 14, 22]) {
          addScaled(g, unitCyl, steelMat, 0.22, 9.0, 0.22, bx, 4.5, d * 0.5 + 4.5);
          addScaled(g, unitBox, bx < 0 ? orangeMat : blueMat, 1.8, 3.6, 0.14, bx + 1.0, 6.8, d * 0.5 + 4.5);
        }
      } else if (spec.id === 'carpentry_workshop') {
        // Stacked timber planks outside wide shutter
        addScaled(g, unitBox, woodMat, 4.2, 1.2, 2.2, w * 0.34, 0.6, d * 0.5 + 1.6);
      } else if (spec.id === 'social_care_home') {
        // Accessibility ramp + front garden planters
        addScaled(g, unitBox, stoneMat, 8.5, 0.45, 3.2, -5.5, 0.22, d * 0.5 + 1.6);
        addScaled(g, unitBox, greenMat, 5.0, 0.85, 2.6, 6.5, 0.42, d * 0.5 + 1.6);
      }
    }

    group.add(g);

    // Solid collision box (skip helipad flat pad, water-only houseboat & open-land event_ground!)
    if (spec.id !== 'helipad' && spec.id !== 'houseboat' && spec.id !== 'event_ground') {
      const rotSwap = Math.abs(Math.sin(plot.yaw)) > 0.7;
      const hw = rotSwap ? d * 0.5 + 0.25 : w * 0.5 + 0.25;
      const hd = rotSwap ? w * 0.5 + 0.25 : d * 0.5 + 0.25;
      boxes.push({ minX: worldX - hw, maxX: worldX + hw, minZ: worldZ - hd, maxZ: worldZ + hd });
    }

    // Rule: interiorTemplate === 'none' means NO enterable interior!
    if (spec.interiorTemplate !== 'none' && spec.kind) {
      const localDoorZ = d * 0.5 + 2.8;
      const doorX = worldX + Math.sin(plot.yaw) * localDoorZ;
      const doorZ = worldZ + Math.cos(plot.yaw) * localDoorZ;
      buildings.push({
        id: `${state.id}_com_${spec.id}`,
        name: `${spec.name} (${state.capital})`,
        kind: spec.kind,
        doorX,
        doorZ,
        doorYaw: plot.yaw,
        totalFloors: spec.floors,
        civicId: spec.id,
        osmTag: spec.osmTag,
        openingHours: spec.openingHours,
        busyTimes: spec.busyTimes,
        entranceDesc: `${COMMERCE_CATEGORY_LABELS[spec.category]} · ${spec.entrance}`,
        interiorTemplate: spec.interiorTemplate,
      });
    }
  }

  return { group, boxes, buildings, disposables };
}
