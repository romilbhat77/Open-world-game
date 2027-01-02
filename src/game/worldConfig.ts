import type { StateId } from './indiaStates';

export type QualityPresetId = 'low' | 'medium' | 'high' | 'ultra';

export interface QualityPreset {
  id: QualityPresetId;
  label: string;
  description: string;
  pixelRatioCap: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  anisotropy: number;
  fogScale: number;
  crowdScale: number;
  farCullDistance: number;
  particleScale: number;
  toneMappingExposure: number;
  maxTextureSize: number;
  targetFps: number;
  bloomEnabled: boolean;
  mirrorRefreshHz: number;
  vramBudgetMb: number;
  wetRoadReflection: boolean;
  defaultRenderDistance: number;
  shadowFrustumHalf: number;
}

export const RENDER_DISTANCE_MIN = 120;
export const RENDER_DISTANCE_MAX = 700;
export const RENDER_DISTANCE_STEP = 10;
export const RENDER_DISTANCE_DEFAULT = 300;

export interface RenderDistanceTiers {
  base: number;
  tier1TerrainLandmark: number;
  tier2Building: number;
  tier3DynamicActor: number;
  tier4SmallClutter: number;
  cameraFar: number;
  fogNear: number;
  fogFar: number;
}

export function clampRenderDistance(dist: number): number {
  if (!Number.isFinite(dist)) return RENDER_DISTANCE_DEFAULT;
  const snapped = Math.round(dist / RENDER_DISTANCE_STEP) * RENDER_DISTANCE_STEP;
  return Math.max(RENDER_DISTANCE_MIN, Math.min(RENDER_DISTANCE_MAX, snapped));
}

export function computeRenderDistanceTiers(baseDistance: number): RenderDistanceTiers {
  const base = clampRenderDistance(baseDistance);
  const tier1TerrainLandmark = Math.round(base * 1.35);
  const tier2Building = Math.round(base * 1.0);
  const tier3DynamicActor = Math.round(base * 0.55);
  const tier4SmallClutter = Math.round(base * 0.22);
  const cameraFar = Math.max(240, Math.round(base * 1.65));
  const fogNear = Math.round(cameraFar * 0.5);
  const fogFar = cameraFar;
  return {
    base,
    tier1TerrainLandmark,
    tier2Building,
    tier3DynamicActor,
    tier4SmallClutter,
    cameraFar,
    fogNear,
    fogFar,
  };
}

export const WORLD_CONFIG = {
  // Spacious inter-state geography (+20 km / +240 units per state step at 12 units/km)
  cityWorldSpan: 2600,
  cityHalfSpan: 1300,
  gulmargPassX: 950,
  jammuStationX: 1880,
  srinagarStationX: 240,
  jammuCityX: 2000,
  railTrackZ: 240,
  oceanStartZ: 540,
  stateSpacing: 1440,
  firstOtherStateX: 3440,
  nationalRailStartX: 240,
  // Only stream nearby state hubs + one neighbor buffer on each side
  streamRadius: 2250,
  // World boundary including J&K + 35 other States/UTs (+20 km each) + coast
  worldBounds: {
    minX: -1200,
    maxX: 3440 + 35 * 1440 + 1200,
    minZ: -1180,
    maxZ: 1400,
  },
  // Km scale factor for realistic HUD distance readouts
  worldUnitsPerKm: 12,
  // Physics / simulation culling distances
  trafficActiveRadius: 340,
  npcActiveRadius: 280,
  crowdCullDistance: 320,
} as const;

export const NATIONAL_RAIL_END_X =
  WORLD_CONFIG.firstOtherStateX + 34 * WORLD_CONFIG.stateSpacing;

// ---------------------------------------------------------------------------
// Single source of truth for simulated population: EXACTLY 0.44 Billion (440M)
// Shares mirror real-world Indian Census/projection proportions across all 36
// States & Union Territories, allocated via largest-remainder rounding so the
// sum of all entries equals TOTAL_SIMULATED_POPULATION with zero drift.
// ---------------------------------------------------------------------------
export const TOTAL_SIMULATED_POPULATION = 440_000_000;
export const TOTAL_POPULATION_SHORT = '0.44 Billion';
export const TOTAL_POPULATION_LABEL = '0.44 Billion Citizens · 28 States & 8 UTs';

// Real-world reference population weights (in millions, ~1,440M baseline)
const REAL_WORLD_POPULATION_WEIGHTS_M: Record<StateId, number> = {
  up: 237.9,
  bihar: 130.7,
  maharashtra: 127.3,
  wb: 99.6,
  mp: 87.7,
  tn: 77.2,
  rajasthan: 81.9,
  karnataka: 68.1,
  gujarat: 72.4,
  ap: 53.4,
  odisha: 46.7,
  telangana: 38.5,
  kerala: 35.9,
  jharkhand: 40.1,
  assam: 36.1,
  punjab: 31.0,
  chhattisgarh: 30.6,
  haryana: 30.7,
  delhi: 21.8,
  jk: 13.7,
  uttarakhand: 11.8,
  hp: 7.5,
  tripura: 4.2,
  meghalaya: 3.4,
  manipur: 3.2,
  nagaland: 2.2,
  goa: 1.58,
  arunachal: 1.57,
  puducherry: 1.68,
  mizoram: 1.25,
  chandigarh: 1.24,
  sikkim: 0.69,
  daman_diu: 0.64,
  andaman: 0.41,
  ladakh: 0.30,
  lakshadweep: 0.07,
};

function computeExactStatePopulations(): Record<StateId, number> {
  const ids = Object.keys(REAL_WORLD_POPULATION_WEIGHTS_M) as StateId[];
  const totalWeight = ids.reduce((acc, id) => acc + REAL_WORLD_POPULATION_WEIGHTS_M[id], 0);
  const result = {} as Record<StateId, number>;
  const remainders: { id: StateId; rem: number }[] = [];
  let assigned = 0;

  for (const id of ids) {
    const exact = (REAL_WORLD_POPULATION_WEIGHTS_M[id] / totalWeight) * TOTAL_SIMULATED_POPULATION;
    const floored = Math.floor(exact);
    result[id] = floored;
    assigned += floored;
    remainders.push({ id, rem: exact - floored });
  }

  let left = TOTAL_SIMULATED_POPULATION - assigned;
  remainders.sort((a, b) => b.rem - a.rem);
  for (let i = 0; i < remainders.length && left > 0; i++, left--) {
    result[remainders[i].id] += 1;
  }
  return result;
}

export const STATE_POPULATIONS: Record<StateId, number> = computeExactStatePopulations();

export function getStatePopulation(stateId: StateId): number {
  return STATE_POPULATIONS[stateId] ?? 0;
}

export function formatPopulationCompact(pop: number): string {
  if (pop >= 100_000_000) return `${(pop / 100_000_000).toFixed(2)}B`;
  if (pop >= 10_000_000) return `${(pop / 10_000_000).toFixed(2)} Cr`;
  if (pop >= 1_000_000) return `${(pop / 100_000).toFixed(0)} Lakh`;
  if (pop >= 100_000) return `${(pop / 100_000).toFixed(1)} Lakh`;
  if (pop >= 1_000) return `${Math.round(pop / 1_000)}K`;
  return `${pop}`;
}

export function getStatePopulationLabel(stateId: StateId): string {
  return formatPopulationCompact(getStatePopulation(stateId));
}

export function getStateDensityFactor(stateId: StateId): number {
  const pop = getStatePopulation(stateId);
  // Normalized 0.45..1.35 scale so small UTs stay lively while UP/MH feel denser
  const norm = Math.sqrt(Math.max(pop, 20_000) / 14_000_000);
  return Math.max(0.45, Math.min(1.35, norm));
}

export function getCrowdCountForState(stateId: StateId, baseCount: number, qualityScale = 1): number {
  const scaled = Math.round(baseCount * getStateDensityFactor(stateId) * qualityScale);
  return Math.max(18, Math.min(140, scaled));
}

export function getTotalSimulatedPopulation(): number {
  return (Object.keys(STATE_POPULATIONS) as StateId[]).reduce(
    (sum, id) => sum + STATE_POPULATIONS[id],
    0,
  );
}

// ---------------------------------------------------------------------------
// Quality Settings (Low / Medium / High / Ultra)
// ---------------------------------------------------------------------------
export const QUALITY_PRESETS: Record<QualityPresetId, QualityPreset> = {
  low: {
    id: 'low',
    label: 'Low',
    description: 'Smooth 30+ FPS on integrated GPUs & older laptops',
    pixelRatioCap: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 512,
    anisotropy: 2,
    fogScale: 1.2,
    crowdScale: 0.45,
    farCullDistance: 150,
    particleScale: 0.45,
    toneMappingExposure: 1.15,
    maxTextureSize: 256,
    targetFps: 30,
    bloomEnabled: false,
    mirrorRefreshHz: 0,
    vramBudgetMb: 512,
    wetRoadReflection: false,
    defaultRenderDistance: 150,
    shadowFrustumHalf: 45,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced 60 FPS default (300m) with soft shadows & PBR detail',
    pixelRatioCap: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    anisotropy: 4,
    fogScale: 0.95,
    crowdScale: 0.72,
    farCullDistance: 300,
    particleScale: 0.75,
    toneMappingExposure: 1.15,
    maxTextureSize: 512,
    targetFps: 60,
    bloomEnabled: false,
    mirrorRefreshHz: 4,
    vramBudgetMb: 1024,
    wetRoadReflection: true,
    defaultRenderDistance: 300,
    shadowFrustumHalf: 65,
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'Extended 600m vista with crisp shadows, HDR lighting & subtle AO',
    pixelRatioCap: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    anisotropy: 8,
    fogScale: 0.68,
    crowdScale: 1.0,
    farCullDistance: 600,
    particleScale: 1.0,
    toneMappingExposure: 1.15,
    maxTextureSize: 512,
    targetFps: 60,
    bloomEnabled: true,
    mirrorRefreshHz: 10,
    vramBudgetMb: 2048,
    wetRoadReflection: true,
    defaultRenderDistance: 600,
    shadowFrustumHalf: 90,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    description: 'Max 700m draw distance, 1K shadows, 16× anisotropy & wet reflections',
    pixelRatioCap: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    anisotropy: 16,
    fogScale: 0.54,
    crowdScale: 1.25,
    farCullDistance: 700,
    particleScale: 1.25,
    toneMappingExposure: 1.15,
    maxTextureSize: 1024,
    targetFps: 60,
    bloomEnabled: true,
    mirrorRefreshHz: 15,
    vramBudgetMb: 2048,
    wetRoadReflection: true,
    defaultRenderDistance: 700,
    shadowFrustumHalf: 90,
  },
};

export const QUALITY_PRESET_ORDER: QualityPresetId[] = ['low', 'medium', 'high', 'ultra'];
export const UI_QUALITY_PRESET_ORDER: QualityPresetId[] = ['low', 'medium', 'high'];

// Physically grounded texel density targets (pixels per meter)
export const TEXEL_TARGETS = {
  heroVehiclePxPerM: 512,
  buildingRoadPxPerM: 256,
  terrainPxPerM: 64,
} as const;

// ---------------------------------------------------------------------------
// Day / Night & Seasonal Cycle Configuration (Latitude-aware: Srinagar 34.08°N)
// 24 real-world minutes = 24 in-game hours (1 real minute = 1 game hour).
// Snow gradually melts after Day 45 and disappears completely by Day 60 (2 months).
// ---------------------------------------------------------------------------
export const DAY_NIGHT_CONFIG = {
  cycleDurationSec: 1440,
  defaultHour: 15.2,
  nightStartHour: 18.0,
  nightEndHour: 5.5,
  latitudeDeg: 34.08,
  dayOfYear: 45, // crisp winter Kashmir valley sun arc at Day 1
  snowMeltStartDay: 45,
  snowMeltEndDay: 60,
} as const;
