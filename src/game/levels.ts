export interface RectZone {
  cx: number;
  cz: number;
  w: number;
  d: number;
  isBridge?: boolean;
}

export interface DriftZone {
  x: number;
  z: number;
  radius: number;
  height: number;
}

export interface IceZone {
  x: number;
  z: number;
  rx: number;
  rz: number;
  rot?: number;
}

export interface LakeZone {
  name: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  hasBoats?: boolean;
}

export interface CabinPlacement {
  x: number;
  z: number;
  rot: number;
  color: number;
  roofColor: number;
  scale?: number;
  stories?: 1 | 2 | 3;
  hasAwning?: boolean;
}

export interface PropPlacement {
  x: number;
  z: number;
  rot?: number;
  scale?: number;
}

export interface SchoolPlacement {
  x: number;
  z: number;
  rot: number;
}

export interface LightingMood {
  skyColor: number;
  fogColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPos: [number, number, number];
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  rimColor: number;
  rimIntensity: number;
  windowGlow: number;
  lanternIntensity: number;
  exposure: number;
}

export interface LevelDefinition {
  stage: number;
  name: string;
  targetPct: number;
  timeTotal: number;
  shiftBonusBase: number;
  spawn: { x: number; z: number; yaw: number };
  roads: RectZone[];
  lakes: LakeZone[];
  houseboats: PropPlacement[];
  shikaras: PropPlacement[];
  school: SchoolPlacement;
  drifts: DriftZone[];
  icePatches: IceZone[];
  cabins: CabinPlacement[];
  lamps: PropPlacement[];
  snowmen: PropPlacement[];
  bells: Array<{ x: number; z: number }>;
  hasKiosk?: { x: number; z: number };
  mood: LightingMood;
  snowBaseDepth: number;
  coinMultiplier: number;
}

const MOOD_MORNING: LightingMood = {
  skyColor: 0xd0e2f2,
  fogColor: 0xd0e2f2,
  fogDensity: 0.0062,
  sunColor: 0xffe2b8,
  sunIntensity: 2.35,
  sunPos: [38, 42, 26],
  hemiSky: 0x9ac3eb,
  hemiGround: 0x6f7f94,
  hemiIntensity: 1.08,
  rimColor: 0xc2dfff,
  rimIntensity: 0.65,
  windowGlow: 1.5,
  lanternIntensity: 1.2,
  exposure: 1.05,
};

const MOOD_GOLDEN: LightingMood = {
  skyColor: 0xe6c8b6,
  fogColor: 0xe2c3b2,
  fogDensity: 0.0068,
  sunColor: 0xffbc78,
  sunIntensity: 2.55,
  sunPos: [44, 24, 22],
  hemiSky: 0x90a6d4,
  hemiGround: 0x7c6862,
  hemiIntensity: 0.96,
  rimColor: 0xffd1aa,
  rimIntensity: 0.72,
  windowGlow: 2.2,
  lanternIntensity: 2.1,
  exposure: 1.04,
};

const MOOD_TWILIGHT: LightingMood = {
  skyColor: 0x3b4e6b,
  fogColor: 0x3b4e6b,
  fogDensity: 0.0074,
  sunColor: 0xaecbff,
  sunIntensity: 1.55,
  sunPos: [-28, 34, 26],
  hemiSky: 0x6c8bc0,
  hemiGround: 0x2f3c52,
  hemiIntensity: 0.92,
  rimColor: 0xffb36c,
  rimIntensity: 0.65,
  windowGlow: 3.1,
  lanternIntensity: 3.2,
  exposure: 1.15,
};

const MOOD_ALPENGLOW: LightingMood = {
  skyColor: 0x625a7a,
  fogColor: 0x6d6180,
  fogDensity: 0.007,
  sunColor: 0xffbfa3,
  sunIntensity: 2.0,
  sunPos: [36, 22, -28],
  hemiSky: 0x9aa9d9,
  hemiGround: 0x4b425c,
  hemiIntensity: 0.95,
  rimColor: 0x9fe6e0,
  rimIntensity: 0.7,
  windowGlow: 2.7,
  lanternIntensity: 2.7,
  exposure: 1.12,
};

const KASHMIR_COLORS = {
  walnut: 0x7c563f,
  terracotta: 0x9f493c,
  deodar: 0x5c6e5e,
  indigoSlate: 0x4b6279,
  creamPlaster: 0xcbbca4,
  warmOchre: 0xb68a4d,
  roofTin: 0x38434e,
  roofCopper: 0x4c5851,
  roofWood: 0x4a3b34,
};

// Full Kashmir-inspired winter city road network (64 × 64 world units)
const CITY_ROADS: RectZone[] = [
  // Lakeshore Boulevard (North-South running alongside Dal Lake)
  { cx: 8.0, cz: 0, w: 5.0, d: 52.0 },
  // Residency Main Street (Grand East-West City Avenue)
  { cx: -6.5, cz: -1.0, w: 34.0, d: 5.2 },
  // School Avenue (North-South serving Kashmir Public School)
  { cx: -14.2, cz: -10.5, w: 4.8, d: 24.0 },
  // School Gate Courtyard Loop
  { cx: -21.2, cz: -10.8, w: 10.5, d: 5.6 },
  // North Bazaar Road (connecting School to Lakeshore)
  { cx: -3.8, cz: -16.8, w: 28.0, d: 4.8 },
  // Chinar Lane (connecting Residency Rd to Market Loop)
  { cx: -10.2, cz: 5.5, w: 4.6, d: 16.0 },
  // Old City Market Loop
  { cx: -2.2, cz: 12.0, w: 25.0, d: 4.8 },
  // South Boulevard
  { cx: -2.5, cz: 23.0, w: 34.0, d: 4.8 },
  // Scenic Lake Bridge Causeway spanning Dal Lake!
  { cx: 18.2, cz: 12.0, w: 16.8, d: 4.4, isBridge: true },
];

const CITY_LAKES: LakeZone[] = [
  // Grand Dal Lake on the eastern flank of the city
  { name: 'Dal Lake', cx: 21.8, cz: 0.0, w: 20.4, d: 54.0, hasBoats: true },
  // Scenic Nigeen Pond on the southwest edge
  { name: 'Nigeen Pond', cx: -22.8, cz: 12.5, w: 11.8, d: 12.2, hasBoats: false },
];

const CITY_HOUSEBOATS: PropPlacement[] = [
  { x: 16.2, z: -16.5, rot: 0.04, scale: 1.05 },
  { x: 16.4, z: -6.8, rot: -0.06, scale: 0.96 },
  { x: 25.6, z: -11.0, rot: Math.PI + 0.05, scale: 1.1 },
  { x: 17.5, z: 20.2, rot: 0.08, scale: 1.0 },
];

const CITY_SHIKARAS: PropPlacement[] = [
  { x: 22.8, z: -2.2, rot: 0.65, scale: 1.0 },
  { x: 23.4, z: 20.5, rot: -0.8, scale: 0.95 },
  { x: -22.5, z: 12.2, rot: 0.35, scale: 0.85 },
];

const CITY_CABINS: CabinPlacement[] = [
  // North Bazaar Market Row (colorful Kashmiri timber & tin-roof shops)
  { x: -10.0, z: -23.2, rot: 0, color: KASHMIR_COLORS.terracotta, roofColor: KASHMIR_COLORS.roofTin, scale: 1.0, stories: 2, hasAwning: true },
  { x: -3.2, z: -23.2, rot: 0, color: KASHMIR_COLORS.creamPlaster, roofColor: KASHMIR_COLORS.roofCopper, scale: 1.04, stories: 3, hasAwning: true },
  { x: 3.0, z: -23.2, rot: 0, color: KASHMIR_COLORS.indigoSlate, roofColor: KASHMIR_COLORS.roofTin, scale: 0.98, stories: 2, hasAwning: true },

  // Central Heritage Quarter (between Residency Rd & North Bazaar)
  { x: -8.2, z: -9.2, rot: Math.PI, color: KASHMIR_COLORS.walnut, roofColor: KASHMIR_COLORS.roofWood, scale: 1.0, stories: 2, hasAwning: true },
  { x: -1.8, z: -9.2, rot: Math.PI, color: KASHMIR_COLORS.terracotta, roofColor: KASHMIR_COLORS.roofTin, scale: 1.08, stories: 3, hasAwning: true },
  { x: 3.2, z: -9.2, rot: -Math.PI / 2, color: KASHMIR_COLORS.deodar, roofColor: KASHMIR_COLORS.roofCopper, scale: 0.88, stories: 2 },

  // South Market Quarter (between Residency Rd & Old City Loop)
  { x: -4.2, z: 5.5, rot: 0, color: KASHMIR_COLORS.warmOchre, roofColor: KASHMIR_COLORS.roofWood, scale: 0.96, stories: 2, hasAwning: true },
  { x: 2.2, z: 5.5, rot: 0, color: KASHMIR_COLORS.indigoSlate, roofColor: KASHMIR_COLORS.roofTin, scale: 1.02, stories: 3, hasAwning: true },

  // South Residential Quarter (between Market Loop & South Blvd)
  { x: -6.2, z: 17.5, rot: Math.PI, color: KASHMIR_COLORS.creamPlaster, roofColor: KASHMIR_COLORS.roofTin, scale: 0.96, stories: 2 },
  { x: 0.8, z: 17.5, rot: Math.PI, color: KASHMIR_COLORS.walnut, roofColor: KASHMIR_COLORS.roofCopper, scale: 1.02, stories: 2 },

  // Westside Houses near Residency Rd
  { x: -20.6, z: 4.5, rot: Math.PI / 2, color: KASHMIR_COLORS.terracotta, roofColor: KASHMIR_COLORS.roofWood, scale: 0.94, stories: 2 },
  { x: -15.4, z: 17.5, rot: Math.PI, color: KASHMIR_COLORS.deodar, roofColor: KASHMIR_COLORS.roofTin, scale: 0.92, stories: 2 },
];

const CITY_LAMPS: PropPlacement[] = [
  { x: 4.8, z: -13.5 },
  { x: 4.8, z: -4.2 },
  { x: 4.8, z: 8.6 },
  { x: 4.8, z: 19.6 },
  { x: -17.0, z: -4.2 },
  { x: -17.0, z: -15.0 },
  { x: -7.0, z: -19.8 },
  { x: -0.5, z: 2.4 },
  { x: -7.2, z: 14.8 },
  { x: 2.8, z: 20.0 },
  { x: 14.2, z: 9.2 },
  { x: 21.8, z: 9.2 },
  { x: 14.2, z: 14.8 },
  { x: 21.8, z: 14.8 },
];

const CITY_SNOWMEN: PropPlacement[] = [
  { x: -17.5, z: -7.2, rot: 0.4, scale: 1.0 },
  { x: 4.4, z: 2.6, rot: -0.7, scale: 0.95 },
  { x: -14.8, z: 6.2, rot: 0.6, scale: 1.05 },
  { x: 26.8, z: 15.2, rot: -1.1, scale: 0.92 },
];

export function getLevelDefinition(stageNumber: number): LevelDefinition {
  const cycle = (stageNumber - 1) % 4;
  const loopTier = Math.floor((stageNumber - 1) / 4);
  const coinMultiplier = 1 + loopTier * 0.45 + cycle * 0.14;
  const extraDepth = Math.min(0.4, loopTier * 0.14);
  const suffix = loopTier > 0 ? ` · Winter ${loopTier + 1}` : '';

  const moods = [MOOD_MORNING, MOOD_GOLDEN, MOOD_TWILIGHT, MOOD_ALPENGLOW];
  const names = [
    `Dal Lakeshore${suffix}`,
    `Residency Bazaar${suffix}`,
    `Chinar Twilight${suffix}`,
    `Zabarwan Noon${suffix}`,
  ];

  return {
    stage: stageNumber,
    name: names[cycle],
    targetPct: 88,
    timeTotal: Math.max(150, 210 - loopTier * 10 - cycle * 6),
    shiftBonusBase: 260 + cycle * 70 + loopTier * 120,
    snowBaseDepth: 0.72 + cycle * 0.08 + extraDepth,
    coinMultiplier,
    // Spawn on grand Residency Main Street facing east straight toward Lakeshore & Dal Lake!
    spawn: { x: -14.2, z: -1.0, yaw: Math.PI / 2 },
    roads: CITY_ROADS,
    lakes: CITY_LAKES,
    houseboats: CITY_HOUSEBOATS,
    shikaras: CITY_SHIKARAS,
    school: { x: -22.2, z: -19.2, rot: 0 },
    hasKiosk: { x: 26.8, z: 12.0 }, // Scenic Island Pier Gazebo across the Lake Bridge!
    drifts: [
      { x: -3.5, z: -1.0, radius: 3.0, height: 0.56 + extraDepth * 0.4 },
      { x: 8.0, z: -8.5, radius: 2.8, height: 0.6 },
      { x: 8.0, z: 5.5, radius: 2.6, height: 0.58 },
      { x: -4.0, z: -16.8, radius: 2.8, height: 0.62 },
      { x: -21.2, z: -10.8, radius: 2.6, height: 0.52 },
      { x: 18.2, z: 12.0, radius: 2.5, height: 0.55 },
      { x: -3.0, z: 23.0, radius: 3.0, height: 0.62 },
    ],
    icePatches: [
      { x: 8.0, z: 16.5, rx: 1.9, rz: 3.2, rot: 0 },
      { x: -10.2, z: 6.2, rx: 1.7, rz: 2.8, rot: 0.1 },
      { x: 2.0, z: -16.8, rx: 3.0, rz: 1.6, rot: 0 },
      { x: -15.5, z: -1.0, rx: 2.4, rz: 1.5, rot: 0 },
    ],
    cabins: CITY_CABINS,
    lamps: CITY_LAMPS,
    snowmen: CITY_SNOWMEN,
    bells: [
      { x: 8.0, z: -21.0 },
      { x: -21.2, z: -10.8 },
      { x: 22.8, z: 12.0 },
      { x: -10.2, z: 12.0 },
      { x: 8.0, z: 23.0 },
      { x: -16.5, z: 23.0 },
      { x: -3.8, z: -16.8 },
    ],
    mood: moods[cycle],
  };
}
