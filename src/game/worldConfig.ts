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
  maxActivePeds: number;
  maxActiveTraffic: number;
}

export const RENDER_DISTANCE_MIN = 120;
export const RENDER_DISTANCE_MAX = 700;
export const RENDER_DISTANCE_STEP = 10;
export const RENDER_DISTANCE_DEFAULT = 180;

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
  // Fortnite hierarchical LODs + GTA horizon fog wall
  //   Landmarks & Mountains: 1.3x | Merged Buildings: 1.0x | Trees/Traffic/NPCs: 0.5x | Small Clutter: 0.22x
  const tier1TerrainLandmark = Math.round(base * 1.3);
  const tier2Building = base;
  const tier3DynamicActor = Math.round(base * 0.5);
  const tier4SmallClutter = Math.min(50, Math.round(base * 0.22));
  const fogNear = Math.round(base * 0.48);
  const fogFar = base;
  const cameraFar = Math.round(base * 1.15);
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
  // 2X Expanded Kashmir Valley + Pinewood Forest + Pahalgam New Town + Jammu Corridor
  cityWorldSpan: 5200,
  cityHalfSpan: 2600,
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
  // Expanded 2X playable boundary (Pahalgam Town + Pinewood Forest West .. Sunny Jammu East)
  worldBounds: {
    minX: -2400,
    maxX: 4800,
    minZ: -2360,
    maxZ: 2400,
  },
  // Km scale factor for realistic HUD distance readouts
  worldUnitsPerKm: 12,
  // Physics / simulation culling distances
  trafficActiveRadius: 110,
  npcActiveRadius: 60,
  crowdCullDistance: 60,
} as const;

export const NATIONAL_RAIL_END_X = WORLD_CONFIG.jammuStationX + 260;

// ---------------------------------------------------------------------------
// Single source of truth for simulated population: EXACTLY 0.44 Billion (440M)
// Shares mirror real-world Indian Census/projection proportions across all 36
// States & Union Territories, allocated via largest-remainder rounding so the
// sum of all entries equals TOTAL_SIMULATED_POPULATION with zero drift.
// ---------------------------------------------------------------------------
export const TOTAL_SIMULATED_POPULATION = 440_000_000;
export const TOTAL_POPULATION_SHORT = '0.44 Billion';
export const TOTAL_POPULATION_LABEL = '0.44 Billion Citizens · Jammu & Kashmir';

// Real-world reference population weight (Jammu & Kashmir baseline)
const REAL_WORLD_POPULATION_WEIGHTS_M: Record<StateId, number> = {
  jk: 13.7,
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
    label: 'Ultra-Smooth 4GB',
    description: 'Locked 120+ FPS · blob shadows, 8 peds / 4 cars',
    pixelRatioCap: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 512,
    anisotropy: 2,
    fogScale: 1.2,
    crowdScale: 0.35,
    farCullDistance: 140,
    particleScale: 0.4,
    toneMappingExposure: 1.15,
    maxTextureSize: 256,
    targetFps: 120,
    bloomEnabled: false,
    mirrorRefreshHz: 0,
    vramBudgetMb: 350,
    wetRoadReflection: false,
    defaultRenderDistance: 140,
    shadowFrustumHalf: 32,
    maxActivePeds: 8,
    maxActiveTraffic: 4,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced 120+ FPS default (180m) · crisp lights, 12 peds / 8 cars',
    pixelRatioCap: 1.0,
    shadowsEnabled: false,
    shadowMapSize: 512,
    anisotropy: 4,
    fogScale: 1.0,
    crowdScale: 0.55,
    farCullDistance: 180,
    particleScale: 0.7,
    toneMappingExposure: 1.15,
    maxTextureSize: 512,
    targetFps: 120,
    bloomEnabled: false,
    mirrorRefreshHz: 0,
    vramBudgetMb: 350,
    wetRoadReflection: true,
    defaultRenderDistance: 180,
    shadowFrustumHalf: 32,
    maxActivePeds: 12,
    maxActiveTraffic: 8,
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'Crisp 240m vista with directional shadows & bloom',
    pixelRatioCap: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    anisotropy: 4,
    fogScale: 0.85,
    crowdScale: 0.85,
    farCullDistance: 240,
    particleScale: 1.0,
    toneMappingExposure: 1.15,
    maxTextureSize: 512,
    targetFps: 90,
    bloomEnabled: true,
    mirrorRefreshHz: 6,
    vramBudgetMb: 512,
    wetRoadReflection: true,
    defaultRenderDistance: 240,
    shadowFrustumHalf: 32,
    maxActivePeds: 12,
    maxActiveTraffic: 10,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    description: 'Extended 320m draw distance, crisp directional shadows & HDR bloom',
    pixelRatioCap: 1.25,
    shadowsEnabled: true,
    shadowMapSize: 1024,
    anisotropy: 4,
    fogScale: 0.7,
    crowdScale: 1.0,
    farCullDistance: 320,
    particleScale: 1.1,
    toneMappingExposure: 1.15,
    maxTextureSize: 512,
    targetFps: 90,
    bloomEnabled: true,
    mirrorRefreshHz: 10,
    vramBudgetMb: 768,
    wetRoadReflection: true,
    defaultRenderDistance: 320,
    shadowFrustumHalf: 36,
    maxActivePeds: 14,
    maxActiveTraffic: 12,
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
