import { getDistrictAtPosition, OCEAN_START_Z } from './indiaStates';
import { BuildingKind, FastTravelLandmark, PrayerKind, VehicleKind } from './types';
import { WORLD_CONFIG } from './worldConfig';

// Compact seamless Kashmir Valley + Jammu + all 28 States & 8 UTs!
export const CITY_WORLD_SPAN: number = WORLD_CONFIG.cityWorldSpan;
export const CITY_HALF_SPAN: number = WORLD_CONFIG.cityHalfSpan;
export const JAMMU_CITY_X: number = WORLD_CONFIG.jammuCityX;
export const GULMARG_PASS_X: number = WORLD_CONFIG.gulmargPassX;
export const RAIL_TRACK_Z: number = WORLD_CONFIG.railTrackZ;
export const SRINAGAR_STATION_X: number = WORLD_CONFIG.srinagarStationX;
export const JAMMU_STATION_X: number = WORLD_CONFIG.jammuStationX;

// Compact National India World spanning all 28 States + 8 UTs + Ocean with zero empty gap!
export const WORLD_BOUNDS = { ...WORLD_CONFIG.worldBounds };

export interface RectZone {
  cx: number;
  cz: number;
  w: number;
  d: number;
  isBridge?: boolean;
  hasSnow?: boolean;
  isHighway?: boolean;
  label?: string;
}

export interface LakeZone {
  name: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
}

export interface ParkZone {
  name: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  isJammu?: boolean;
}

export interface HotelPlacement {
  name: string;
  x: number;
  z: number;
  rot: number;
  color: number;
  signKey: 'hotel' | 'resort';
  stories: 4 | 5;
  noSnow?: boolean;
}

export type ShopSubKind =
  | 'shop'
  | 'vegetable_shop'
  | 'mechanic_shop'
  | 'restaurant'
  | 'bakery'
  | 'pharmacy'
  | 'hardware_store'
  | 'clothing_store'
  | 'grocery_store';

export interface BuildingPlacement {
  name: string;
  x: number;
  z: number;
  rot: number;
  color: number;
  roofColor: number;
  scale: number;
  stories: 1 | 2 | 3;
  isShop?: boolean;
  shopKind?: ShopSubKind;
  noSnow?: boolean;
}

export interface SkyscraperPlacement {
  name: string;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  floors: number;
  color: number;
  accent: number;
  hasSpire?: boolean;
  noSnow?: boolean;
}

export interface AirportData {
  id: string;
  name: string;
  cx: number;
  cz: number;
  runwayLen: number;
  terminalX: number;
  terminalZ: number;
  noSnow?: boolean;
}

export interface ShowroomData {
  id: string;
  name: string;
  x: number;
  z: number;
  rot: number;
}

export interface SportsClubData {
  id: string;
  name: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  clubhouseX: number;
  clubhouseZ: number;
}

export interface GymData {
  id: string;
  name: string;
  x: number;
  z: number;
  rot: number;
}

export interface ReligiousSiteData {
  id: string;
  name: string;
  kind: 'temple' | 'mosque' | 'church' | 'gurudwara';
  prayerKind: PrayerKind;
  prayerLabel: string;
  x: number;
  z: number;
  rot: number;
  noSnow?: boolean;
}

export interface BankData {
  id: string;
  name: string;
  x: number;
  z: number;
  rot: number;
  noSnow?: boolean;
}

export interface RailwayStationData {
  id: string;
  name: string;
  x: number;
  z: number;
  rot: number;
  noSnow?: boolean;
}

export interface AmusementParkData {
  name: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  ferrisX: number;
  ferrisZ: number;
  carouselX: number;
  carouselZ: number;
  dropTowerX: number;
  dropTowerZ: number;
}

export interface WaterPoolData {
  name: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  noSnow?: boolean;
}

export interface PetSpawn {
  species: 'dog' | 'cat';
  x: number;
  z: number;
  cx: number;
  cz: number;
  radius: number;
  color: number;
}

export interface PropPlacement {
  x: number;
  z: number;
  rot?: number;
  scale?: number;
}

export interface VehicleSpawn {
  id: string;
  kind: Exclude<VehicleKind, 'jcb'>;
  x: number;
  z: number;
  yaw: number;
  color?: number;
  isTraffic?: boolean;
  routeAxis?: 'x' | 'z';
  routeMin?: number;
  routeMax?: number;
  routeDir?: 1 | -1;
  speed?: number;
  routeLabel?: string;
  isAirPatrol?: boolean;
  patrolCx?: number;
  patrolCz?: number;
  patrolRadius?: number;
  patrolAlt?: number;
}

export interface PedestrianSpawn {
  x: number;
  z: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: 1 | -1;
  speed: number;
  coatColor: number;
  capColor: number;
  isSoldier?: boolean;
}

export interface ZooHabitat {
  cx: number;
  cz: number;
  w: number;
  d: number;
  species: 'bear' | 'snow_leopard' | 'deer' | 'goat' | 'peacock';
  label: string;
}

export interface MilitaryCampData {
  name: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  helipadX: number;
  helipadZ: number;
  barracks: Array<{ id: string; name: string; x: number; z: number; rot: number }>;
}

export interface JammuCityData {
  name: string;
  cx: number;
  cz: number;
  templeX: number;
  templeZ: number;
  gateX: number;
  gateZ: number;
}

export interface KmSignData {
  x: number;
  z: number;
  kmToJammu: number;
  label: string;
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

export interface CityLayout {
  stage: number;
  name: string;
  targetPct: number;
  timeTotal: number;
  shiftBonusBase: number;
  spawn: { x: number; z: number; yaw: number };
  jcbSpawn: { x: number; z: number; yaw: number };
  roads: RectZone[];
  lakes: LakeZone[];
  parks: ParkZone[];
  hotels: HotelPlacement[];
  school: { name: string; x: number; z: number; rot: number };
  hospital: { name: string; x: number; z: number; rot: number };
  university: { name: string; x: number; z: number; rot: number };
  zoo: {
    name: string;
    cx: number;
    cz: number;
    w: number;
    d: number;
    lodgeX: number;
    lodgeZ: number;
    habitats: ZooHabitat[];
  };
  militaryCamp: MilitaryCampData;
  jammuCity: JammuCityData;
  skyscrapers: SkyscraperPlacement[];
  religiousSites: ReligiousSiteData[];
  banks: BankData[];
  railwayStations: RailwayStationData[];
  airports: AirportData[];
  showroom: ShowroomData;
  sportsClub: SportsClubData;
  gym: GymData;
  amusementPark: AmusementParkData;
  waterPools: WaterPoolData[];
  pets: PetSpawn[];
  birdCount: number;
  kmSigns: KmSignData[];
  bazaarSignPos: { x: number; z: number; rot: number };
  buildings: BuildingPlacement[];
  houseboats: PropPlacement[];
  shikaras: PropPlacement[];
  lamps: PropPlacement[];
  snowmen: PropPlacement[];
  bells: Array<{ x: number; z: number }>;
  vehicles: VehicleSpawn[];
  pedestrians: PedestrianSpawn[];
  landmarks: FastTravelLandmark[];
  mood: LightingMood;
  coinMultiplier: number;
}

const MOOD_MORNING: LightingMood = {
  skyColor: 0xbdd7ee,
  fogColor: 0xc8def0,
  fogDensity: 0.00085,
  sunColor: 0xffe4bc,
  sunIntensity: 2.3,
  sunPos: [120, 140, 96],
  hemiSky: 0x9ac3eb,
  hemiGround: 0x6f7f94,
  hemiIntensity: 1.08,
  rimColor: 0xc2dfff,
  rimIntensity: 0.6,
  windowGlow: 1.35,
  lanternIntensity: 1.2,
  exposure: 1.06,
};

const MOOD_GOLDEN: LightingMood = {
  skyColor: 0xe3bfa8,
  fogColor: 0xe2c3b0,
  fogDensity: 0.0009,
  sunColor: 0xffbc78,
  sunIntensity: 2.5,
  sunPos: [140, 78, 70],
  hemiSky: 0x90a6d4,
  hemiGround: 0x7c6862,
  hemiIntensity: 0.96,
  rimColor: 0xffd1aa,
  rimIntensity: 0.7,
  windowGlow: 2.1,
  lanternIntensity: 2.0,
  exposure: 1.06,
};

const MOOD_TWILIGHT: LightingMood = {
  skyColor: 0x344662,
  fogColor: 0x384b68,
  fogDensity: 0.001,
  sunColor: 0xaecbff,
  sunIntensity: 1.55,
  sunPos: [-90, 105, 86],
  hemiSky: 0x6c8bc0,
  hemiGround: 0x2f3c52,
  hemiIntensity: 0.94,
  rimColor: 0xffb36c,
  rimIntensity: 0.65,
  windowGlow: 3.1,
  lanternIntensity: 3.2,
  exposure: 1.18,
};

const MOOD_ALPENGLOW: LightingMood = {
  skyColor: 0x5c5374,
  fogColor: 0x695d7d,
  fogDensity: 0.00095,
  sunColor: 0xffbfa3,
  sunIntensity: 2.0,
  sunPos: [108, 68, -84],
  hemiSky: 0x9aa9d9,
  hemiGround: 0x4b425c,
  hemiIntensity: 0.96,
  rimColor: 0x9fe6e0,
  rimIntensity: 0.7,
  windowGlow: 2.7,
  lanternIntensity: 2.6,
  exposure: 1.14,
};

const HOUSE_COLORS = [0x82573e, 0x9f493c, 0x5c6e5e, 0x4b6279, 0xcbbca4, 0xb68a4d, 0x7c4e48];
const JAMMU_HOUSE_COLORS = [0xe8d5b5, 0xde9e6d, 0xf0e3cc, 0xd4a47e, 0xe6c79c, 0xc97b5b];
const ROOF_COLORS = [0x38434e, 0x4c5851, 0x4a3b34, 0x344650];
const JAMMU_ROOF_COLORS = [0x8c5a3c, 0x9e7b56, 0x7a4e36, 0xa86f44];
const COAT_COLORS = [0x8b2e35, 0x295645, 0x2e4568, 0xb87e28, 0x5f3d58, 0xcec4b4, 0x7d4530, 0x3a7080];
const CAP_COLORS = [0xe8b243, 0x23272c, 0xc9493e, 0xf2ece1, 0x3d6e62, 0xd67c32];

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// Grand multi-acre Landmark coordinates across Kashmir Valley + Gulmarg + 12km Jammu!
const SCHOOL = { name: 'Kashmir Public School', x: -80, z: 28, rot: 0 };
const HOSPITAL = { name: 'Kashmir Central Hospital', x: -290, z: -180, rot: 0 };
const UNIVERSITY = { name: 'Kashmir Grand University', x: 380, z: -240, rot: 0 };
const ZOO = {
  name: 'Kashmir Alpine Zoo',
  cx: -310,
  cz: 240,
  w: 130,
  d: 112,
  lodgeX: -310,
  lodgeZ: 198,
  habitats: [
    { cx: -344, cz: 244, w: 38, d: 32, species: 'bear' as const, label: 'Brown Bear Habitat' },
    { cx: -276, cz: 244, w: 38, d: 32, species: 'snow_leopard' as const, label: 'Snow Leopard Ridge' },
    { cx: -344, cz: 280, w: 38, d: 28, species: 'deer' as const, label: 'Hangul Deer Meadow' },
    { cx: -276, cz: 280, w: 38, d: 28, species: 'goat' as const, label: 'Ibex Cliff' },
    { cx: -310, cz: 252, w: 22, d: 22, species: 'peacock' as const, label: 'Peacock Garden' },
  ],
};

// Fortified Military Camp right beside Gulmarg Pass
const MILITARY_CAMP: MilitaryCampData = {
  name: 'Gulmarg Pass Military Camp',
  cx: 1020,
  cz: -110,
  w: 150,
  d: 110,
  helipadX: 1062,
  helipadZ: -120,
  barracks: [
    { id: 'barracks_alpha', name: 'Alpha Command Barracks', x: 982, z: -126, rot: 0 },
    { id: 'barracks_bravo', name: 'Bravo Quartermaster Hall', x: 982, z: -86, rot: Math.PI },
  ],
};

// Sunny Jammu City — 12 km East along the Express Highway & Railway!
const JAMMU_CITY: JammuCityData = {
  name: 'Jammu City',
  cx: JAMMU_CITY_X,
  cz: 0,
  templeX: JAMMU_CITY_X + 60,
  templeZ: -64,
  gateX: JAMMU_CITY_X - 180,
  gateZ: 0,
};

// Sacred Religious Buildings with live procedural prayer singing!
const RELIGIOUS_SITES: ReligiousSiteData[] = [
  {
    id: 'shrine_temple_kashmir',
    name: 'Shankaracharya Temple',
    kind: 'temple',
    prayerKind: 'bhajan',
    prayerLabel: 'Temple Bhajan',
    x: -165,
    z: -48,
    rot: 0,
  },
  {
    id: 'shrine_mosque_kashmir',
    name: 'Jamia Masjid Srinagar',
    kind: 'mosque',
    prayerKind: 'azan',
    prayerLabel: 'Mosque Prayer',
    x: -175,
    z: 68,
    rot: Math.PI,
  },
  {
    id: 'shrine_church_kashmir',
    name: 'All Saints Heritage Church',
    kind: 'church',
    prayerKind: 'hymn',
    prayerLabel: 'Church Hymn',
    x: 162,
    z: -62,
    rot: -Math.PI / 2,
  },
  {
    id: 'shrine_gurudwara_kashmir',
    name: 'Chatti Padshahi Gurudwara',
    kind: 'gurudwara',
    prayerKind: 'kirtan',
    prayerLabel: 'Gurudwara Kirtan',
    x: 165,
    z: 68,
    rot: -Math.PI / 2,
  },
  {
    id: 'shrine_temple_jammu',
    name: 'Raghunath Temple Jammu',
    kind: 'temple',
    prayerKind: 'bhajan',
    prayerLabel: 'Temple Bhajan',
    x: JAMMU_CITY_X + 60,
    z: -64,
    rot: 0,
    noSnow: true,
  },
];

// Enterable Banks in both Srinagar & Jammu
const BANKS: BankData[] = [
  { id: 'bank_srinagar', name: 'Kashmir National Bank', x: -32, z: -136, rot: 0 },
  { id: 'bank_jammu', name: 'Jammu State Bank', x: JAMMU_CITY_X - 40, z: -140, rot: 0, noSnow: true },
];

// Grand Railway Stations at both ends of the 12km corridor (z = 220, tracks at z = 240)!
const RAILWAY_STATIONS: RailwayStationData[] = [
  { id: 'station_srinagar', name: 'Srinagar Railway Station', x: SRINAGAR_STATION_X, z: 214, rot: 0 },
  { id: 'station_jammu', name: 'Jammu Tawi Station', x: JAMMU_STATION_X, z: 214, rot: 0, noSnow: true },
];

// Srinagar & Jammu Airports (runways, enterable terminals, ATC towers & parked/flying jets!)
const AIRPORTS: AirportData[] = [
  {
    id: 'airport_srinagar',
    name: 'Srinagar Intl Airport',
    cx: -560,
    cz: 360,
    runwayLen: 360,
    terminalX: -560,
    terminalZ: 288,
  },
  {
    id: 'airport_jammu',
    name: 'Jammu Satwari Airport',
    cx: JAMMU_CITY_X - 420,
    cz: 360,
    runwayLen: 360,
    terminalX: JAMMU_CITY_X - 420,
    terminalZ: 288,
    noSnow: true,
  },
];

// Luxury Car Showroom (Audi, Mercedes, BMW)
const SHOWROOM: ShowroomData = {
  id: 'showroom_main',
  name: 'Kashmir Luxury Auto Showroom',
  x: -165,
  z: -135,
  rot: 0,
};

// Sports Club (Football, Basketball, Tennis + enterable clubhouse)
const SPORTS_CLUB: SportsClubData = {
  id: 'sports_club_main',
  name: 'Valley Sports Club',
  cx: 265,
  cz: -28,
  w: 118,
  d: 88,
  clubhouseX: 265,
  clubhouseZ: -64,
};

// Interactive Fitness Gym
const GYM: GymData = {
  id: 'gym_main',
  name: 'Apex Iron Fitness Gym',
  x: -74,
  z: -136,
  rot: 0,
};

// Rideable Amusement Park (Ferris Wheel, Carousel, Swing Tower)!
const AMUSEMENT_PARK: AmusementParkData = {
  name: 'Kashmir Funland Park',
  cx: -140,
  cz: 360,
  w: 120,
  d: 96,
  ferrisX: -172,
  ferrisZ: 360,
  carouselX: -116,
  carouselZ: 356,
  dropTowerX: -142,
  dropTowerZ: 392,
};

// Sparkling Water Pool Complexes!
const WATER_POOLS: WaterPoolData[] = [
  { name: 'Dal Splash Pool Club', cx: 210, cz: 120, w: 46, d: 34 },
  { name: 'Jammu Oasis Pool', cx: JAMMU_CITY_X + 120, cz: 130, w: 44, d: 32, noSnow: true },
];

// 26 Modern Glass & Steel Skyscrapers (tallest = 52 floors, decreasing proportionally by height!)
function generateSkyscrapers(): SkyscraperPlacement[] {
  const towers: SkyscraperPlacement[] = [];
  const glassPalette = [0x334155, 0x1e3a5f, 0x264653, 0x2b3d54, 0x3b4d63, 0x1f2937, 0x3a5a78];
  const accentPalette = [0x38bdf8, 0xfbbf24, 0x94a3b8, 0x34d399, 0xf472b6, 0xe2e8f0];
  const names = [
    'Jhelum Tower', 'Zabarwan Plaza', 'Crown Residency', 'Chinar Corporate',
    'Apex Heights', 'Kashmir One', 'Skyline Spire', 'Saffron Center',
    'Dal View Tower', 'Emirates Square', 'Horizon Trade', 'Pinnacle Hub',
    'Tawi Business', 'Jammu Crown', 'Shivalik Tower', 'Vanguard Heights',
  ];

  // 16 Skyscrapers in Srinagar Financial District
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const h = 64 + (i % 4) * 24 + (i === 2 ? 32 : 0);
    towers.push({
      name: names[i],
      x: -460 + col * 52,
      z: -380 + row * 56,
      w: 22 + (i % 3) * 4,
      d: 22 + ((i + 1) % 3) * 4,
      h,
      floors: 50,
      color: glassPalette[i % glassPalette.length],
      accent: accentPalette[i % accentPalette.length],
      hasSpire: i % 2 === 0,
    });
  }
  for (let i = 0; i < 8; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const h = 68 + ((i * 3) % 4) * 24 + (i === 5 ? 30 : 0);
    towers.push({
      name: names[8 + i],
      x: 240 + col * 54,
      z: 340 + row * 56,
      w: 24 + (i % 2) * 5,
      d: 22 + (i % 3) * 3,
      h,
      floors: 50,
      color: glassPalette[(i + 2) % glassPalette.length],
      accent: accentPalette[(i + 1) % accentPalette.length],
      hasSpire: i % 2 === 1,
    });
  }

  // 10 Tall Modern Skyscrapers in Jammu Financial District
  for (let i = 0; i < 10; i++) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    const h = 72 + ((i * 2) % 5) * 22;
    towers.push({
      name: `Jammu Tower ${i + 1}`,
      x: JAMMU_CITY_X - 110 + col * 55,
      z: -245 - row * 60,
      w: 24 + (i % 3) * 3,
      d: 24,
      h,
      floors: 50,
      color: glassPalette[(i + 3) % glassPalette.length],
      accent: accentPalette[(i + 2) % accentPalette.length],
      hasSpire: i % 2 === 0,
      noSnow: true,
    });
  }

  // Assign exact floor counts proportional to height: tallest = 54 floors, decreasing smoothly!
  const maxH = Math.max(...towers.map((t) => t.h));
  for (const t of towers) {
    t.floors = Math.max(20, Math.round((t.h / maxH) * 54));
  }

  return towers;
}

const CACHED_SKYSCRAPERS = generateSkyscrapers();

// Friendly roaming Dogs & Cats across Srinagar parks, streets & Jammu!
function generatePets(): PetSpawn[] {
  const rand = seededRand(884211);
  const pets: PetSpawn[] = [];
  const zones = [
    { cx: -32, cz: 28, r: 14 },
    { cx: 16, cz: 28, r: 14 },
    { cx: -80, cz: -82, r: 14 },
    { cx: -18, cz: 6, r: 22 },
    { cx: -140, cz: 360, r: 28 },
    { cx: 380, cz: -195, r: 28 },
    { cx: JAMMU_CITY_X - 40, cz: 48, r: 20 },
  ];
  const dogCols = [0x8f5b34, 0xd4b185, 0x3b3532, 0xb8763e, 0xe8dfd0];
  const catCols = [0xf29f4b, 0x262626, 0x9ca3af, 0xf5efe6, 0x7c5338];
  for (const z of zones) {
    for (let i = 0; i < 4; i++) {
      const species = i % 2 === 0 ? 'dog' : 'cat';
      pets.push({
        species,
        x: z.cx + (rand() - 0.5) * z.r,
        z: z.cz + (rand() - 0.5) * z.r,
        cx: z.cx,
        cz: z.cz,
        radius: z.r,
        color: species === 'dog' ? dogCols[Math.floor(rand() * dogCols.length)] : catCols[Math.floor(rand() * catCols.length)],
      });
    }
  }
  return pets;
}

const CACHED_PETS = generatePets();

// KM Milestone signs along the 12km Gulmarg–Jammu highway
const KM_SIGNS: KmSignData[] = [
  { x: 1180, z: -11, kmToJammu: 2, label: '2 KM TO JAMMU' },
  { x: 1420, z: -11, kmToJammu: 1, label: '1 KM TO JAMMU' },
  { x: 1760, z: -11, kmToJammu: 0, label: 'JAMMU CITY' },
];

export const MANSION_ESTATE = {
  cx: -102,
  cz: -248,
  minX: -160,
  maxX: -44,
  minZ: -318,
  maxZ: -188,
  houseCx: -102,
  houseCz: -244,
  spawnX: -102,
  spawnZ: -229,
  spawnYaw: Math.PI,
  gateX: -112,
  gateZ: -190,
  gateHalfW: 5.5,
} as const;

export const FAST_TRAVEL_LANDMARKS: FastTravelLandmark[] = [
  { id: 'home', name: 'Luxury Mansion', x: MANSION_ESTATE.spawnX, z: MANSION_ESTATE.spawnZ, color: '#ef4444' },
  { id: 'center', name: 'City Center', x: -18, z: 4.5, color: '#f4c44e' },
  { id: 'forest', name: 'Pinewood Forest', x: -1360, z: -480, color: '#16a34a' },
  { id: 'heritage_mansion', name: 'Heritage Manor', x: -1180, z: -318, color: '#d97706' },
  { id: 'pahalgam_town', name: 'Pahalgam New Town', x: -1660, z: 240, color: '#14b8a6' },
  { id: 'station_srinagar', name: 'Srinagar Station', x: SRINAGAR_STATION_X, z: 226, color: '#0ea5e9' },
  { id: 'bus_stand_srinagar', name: 'Srinagar Bus Stand', x: 24, z: 152, color: '#f59e0b' },
  { id: 'amusement', name: 'Funland Park', x: AMUSEMENT_PARK.cx, z: 312, color: '#ec4899' },
  { id: 'pool', name: 'Splash Pool', x: 210, z: 98, color: '#06b6d4' },
  { id: 'airport_srinagar', name: 'Srinagar Airport', x: -560, z: 266, color: '#0284c7' },
  { id: 'airport_jammu', name: 'Jammu Airport', x: JAMMU_CITY_X - 420, z: 266, color: '#f59e0b' },
  { id: 'showroom', name: 'Car Showroom', x: -165, z: -118, color: '#e11d48' },
  { id: 'sports_club', name: 'Sports Club', x: 265, z: -80, color: '#22c55e' },
  { id: 'gym', name: 'Fitness Gym', x: -74, z: -120, color: '#f97316' },
  { id: 'dal_lake', name: 'Dal Lake', x: 79, z: -56, color: '#38bdf8' },
  { id: 'school', name: 'School', x: -80, z: 56, color: '#fb7185' },
  { id: 'hospital', name: 'Hospital', x: -290, z: -140, color: '#ef4444' },
  { id: 'university', name: 'University', x: 380, z: -170, color: '#a78bfa' },
  { id: 'zoo', name: 'Alpine Zoo', x: -310, z: 182, color: '#4ade80' },
  { id: 'temple', name: 'Temple (Bhajan)', x: -165, z: -32, color: '#f97316' },
  { id: 'mosque', name: 'Mosque', x: -175, z: 52, color: '#10b981' },
  { id: 'church', name: 'Church', x: 162, z: -46, color: '#e2e8f0' },
  { id: 'gurudwara', name: 'Gurudwara', x: 165, z: 52, color: '#facc15' },
  { id: 'bank', name: 'National Bank', x: -32, z: -120, color: '#14b8a6' },
  { id: 'skyscrapers', name: 'Skyscrapers', x: -380, z: -320, color: '#64748b' },
  { id: 'military_camp', name: 'Military Camp', x: 1020, z: -30, color: '#6b7e47' },
  { id: 'jammu_station', name: 'Jammu Station', x: JAMMU_STATION_X, z: 226, color: '#f59e0b' },
  { id: 'bus_stand_jammu', name: 'Jammu Bus Stand', x: JAMMU_CITY_X - 118, z: 152, color: '#f97316' },
  { id: 'jammu_city', name: 'Jammu City', x: JAMMU_CITY_X - 95, z: 0, color: '#fb923c' },
];

// Roads: City boulevards + Connectors + Pahalgam New Town + West Forest Highway + 12km Highway!
const ROADS: RectZone[] = [
  // Central City North-South Boulevards (with plowable crisp snow tiles!)
  { cx: -104, cz: 0, w: 9.2, d: 226, hasSnow: true, label: 'West Valley Ave' },
  { cx: -56, cz: 0, w: 9.2, d: 226, hasSnow: true, label: 'School & Park Ave' },
  { cx: -8, cz: 0, w: 10.0, d: 226, hasSnow: true, label: 'Residency Avenue' },
  { cx: 40, cz: 0, w: 9.8, d: 226, hasSnow: true, label: 'Dal Lakeshore Blvd' },

  // Central City East-West Boulevards (with plowable crisp snow tiles!)
  { cx: -32, cz: -108, w: 154, d: 9.2, hasSnow: true, label: 'North Ring Road' },
  { cx: -32, cz: -56, w: 154, d: 9.6, hasSnow: true, label: 'Hotel & Bazaar Road' },
  { cx: -32, cz: 0, w: 154, d: 10.4, hasSnow: true, label: 'Grand Main Boulevard' },
  { cx: -32, cz: 56, w: 154, d: 9.6, hasSnow: true, label: 'Chinar Garden Road' },
  { cx: -32, cz: 108, w: 154, d: 9.2, hasSnow: true, label: 'South Ring Road' },

  // Scenic Bridges across Dal Lake
  { cx: 79, cz: -56, w: 72, d: 8.8, isBridge: true, hasSnow: true, label: 'North Dal Bridge' },
  { cx: 79, cz: 56, w: 72, d: 8.8, isBridge: true, hasSnow: true, label: 'South Dal Bridge' },
  { cx: 112, cz: 0, w: 9.2, d: 124, hasSnow: true, label: 'East Resort Promenade' },

  // Outer Connector Avenues & Connected Mansion Estate Driveway
  { cx: -112, cz: -164, w: 10.5, d: 52.0, isHighway: false, hasSnow: false, label: 'Mansion Estate Driveway' },
  { cx: -195, cz: -140, w: 220, d: 11.0, isHighway: true, hasSnow: false, label: 'Hospital Expressway' },
  { cx: -290, cz: -70, w: 11.0, d: 150, isHighway: true, hasSnow: false, label: 'Medical Center Blvd' },
  { cx: 230, cz: -162, w: 320, d: 11.0, isHighway: true, hasSnow: false, label: 'University Parkway' },
  { cx: 380, cz: -100, w: 11.0, d: 175, isHighway: true, hasSnow: false, label: 'Campus Avenue' },
  { cx: -206, cz: 182, w: 225, d: 11.0, isHighway: true, hasSnow: false, label: 'Alpine Zoo Parkway' },
  { cx: -310, cz: 92, w: 11.0, d: 190, isHighway: true, hasSnow: false, label: 'Wildlife Park Road' },
  { cx: 1020, cz: -32, w: 12.0, d: 72, isHighway: true, hasSnow: false, label: 'Military Camp Gate Rd' },
  // Station, Funland & Skyscraper roads
  { cx: 120, cz: 195, w: 280, d: 11.0, isHighway: true, hasSnow: false, label: 'Railway Station Road' },
  { cx: -140, cz: 260, w: 11.0, d: 160, isHighway: true, hasSnow: false, label: 'Funland Avenue' },
  { cx: -360, cz: -320, w: 240, d: 11.0, isHighway: true, hasSnow: false, label: 'Skyline Financial Blvd' },
  { cx: 320, cz: 310, w: 240, d: 11.0, isHighway: true, hasSnow: false, label: 'South Towers Ave' },
  { cx: 210, cz: 90, w: 110, d: 10.0, isHighway: true, hasSnow: false, label: 'Splash Pool Road' },
  { cx: -435, cz: 268, w: 280, d: 12.0, isHighway: true, hasSnow: false, label: 'Srinagar Airport Road' },
  { cx: -560, cz: 140, w: 12.0, d: 280, isHighway: true, hasSnow: false, label: 'Airport Express Link' },
  { cx: 195, cz: -84, w: 180, d: 10.0, isHighway: true, hasSnow: false, label: 'Sports Club Lane' },
  { cx: JAMMU_CITY_X - 240, cz: 268, w: 400, d: 12.0, isHighway: true, hasSnow: false, label: 'Jammu Airport Road' },

  // Compact Inter-Valley National Highways & Direct Srinagar ↔ Jammu Expressway!
  { cx: -8, cz: 0, w: 14.0, d: 2000, isHighway: true, hasSnow: false, label: 'NH-44 Kashmir North-South' },
  { cx: 1300, cz: 0, w: 2600, d: 15.0, isHighway: true, hasSnow: false, label: 'Srinagar–Jammu Expressway' },

  // West Valley Express Link -> Heritage Manor & Pahalgam New Town (north of OCEAN_START_Z = 540!)
  { cx: -1280, cz: 0, w: 1220, d: 13.0, isHighway: true, hasSnow: false, label: 'Pahalgam Express Link' },
  { cx: -1180, cz: -165, w: 10.5, d: 330, isHighway: true, hasSnow: false, label: 'Heritage Estate Drive' },
  { cx: -1660, cz: 240, w: 11.5, d: 420, isHighway: false, hasSnow: true, label: 'Pahalgam Main Boulevard' },
  { cx: -1780, cz: 240, w: 10.0, d: 360, isHighway: false, hasSnow: true, label: 'Lidder River Avenue' },
  { cx: -1540, cz: 240, w: 10.0, d: 360, isHighway: false, hasSnow: true, label: 'Chinar Hill Road' },
  { cx: -1660, cz: 100, w: 420, d: 10.5, isHighway: false, hasSnow: true, label: 'Pahalgam North Ring' },
  { cx: -1660, cz: 240, w: 420, d: 11.5, isHighway: false, hasSnow: true, label: 'Pahalgam Town Square' },
  { cx: -1660, cz: 380, w: 420, d: 10.5, isHighway: false, hasSnow: true, label: 'Pahalgam South Bypass' },

  // Outer Ring Highway in Kashmir Valley
  { cx: 0, cz: -680, w: 1380, d: 12.0, isHighway: true, hasSnow: false, label: 'North Ring Highway' },
  { cx: 0, cz: 680, w: 1380, d: 12.0, isHighway: true, hasSnow: false, label: 'South Ring Highway' },
  { cx: -680, cz: 0, w: 12.0, d: 1380, isHighway: true, hasSnow: false, label: 'West Valley Highway' },
  { cx: 680, cz: 0, w: 12.0, d: 1380, isHighway: true, hasSnow: false, label: 'East Valley Highway' },

  // Jammu City Boulevard Network (warm snow-free plain)
  { cx: JAMMU_CITY_X - 80, cz: 0, w: 10.5, d: 440, hasSnow: false, label: 'Jammu Residency Rd' },
  { cx: JAMMU_CITY_X, cz: 0, w: 11.5, d: 440, hasSnow: false, label: 'Raghunath Bazaar Rd' },
  { cx: JAMMU_CITY_X + 80, cz: 0, w: 10.5, d: 440, hasSnow: false, label: 'Tawi Riverfront Rd' },
  { cx: JAMMU_CITY_X, cz: -90, w: 320, d: 10.5, hasSnow: false, label: 'Jammu North Ring' },
  { cx: JAMMU_CITY_X, cz: 90, w: 320, d: 10.5, hasSnow: false, label: 'Jammu South Ring' },
  { cx: JAMMU_CITY_X - 60, cz: 196, w: 260, d: 11.0, hasSnow: false, label: 'Jammu Station Rd' },
];

const LAKES: LakeZone[] = [
  { name: 'Dal Lake', cx: 76, cz: 0, w: 62, d: 226 },
  { name: 'Nigeen Lake', cx: -80, cz: 82, w: 36, d: 38 },
  { name: 'Wular Outer Lake', cx: 520, cz: 420, w: 220, d: 160 },
  { name: 'Manasbal Outer Lake', cx: -520, cz: -460, w: 170, d: 140 },
];

const PARKS: ParkZone[] = [
  { name: 'Chinar Central Park', cx: -32, cz: 28, w: 36, d: 40 },
  { name: 'Nishat Mughal Garden', cx: -80, cz: -82, w: 36, d: 38 },
  { name: 'Lakeside Park', cx: 16, cz: 28, w: 36, d: 40 },
  { name: 'Shalimar Outer Park', cx: 480, cz: 200, w: 96, d: 88 },
  { name: 'Pahalgam Cedar Park', cx: -1720, cz: 170, w: 56, d: 52 },
  { name: 'Bagh-e-Bahu Garden (Jammu)', cx: JAMMU_CITY_X - 40, cz: 48, w: 54, d: 52, isJammu: true },
];

const HOTELS: HotelPlacement[] = [
  { name: 'Grand Himalaya Hotel', x: 16, z: -28, rot: 0, color: 0xdccbb2, signKey: 'hotel', stories: 5 },
  { name: 'Dal View Resort', x: 128, z: -18, rot: -Math.PI / 2, color: 0xc2d0dc, signKey: 'resort', stories: 5 },
  { name: 'Chinar Palace Hotel', x: -32, z: -28, rot: 0, color: 0xc8b29b, signKey: 'hotel', stories: 4 },
  { name: 'Zabarwan Resort', x: 128, z: 22, rot: -Math.PI / 2, color: 0xd9c2a6, signKey: 'resort', stories: 4 },
  { name: 'Gulmarg Peak Resort', x: 860, z: -48, rot: 0, color: 0xcdd8e0, signKey: 'resort', stories: 5 },
  { name: 'Pahalgam Pine Hotel', x: -860, z: -48, rot: 0, color: 0xd9c5ae, signKey: 'hotel', stories: 5 },
  { name: 'Tawi Royal Hotel', x: JAMMU_CITY_X - 40, z: -44, rot: 0, color: 0xf0d6b0, signKey: 'hotel', stories: 5, noSnow: true },
  { name: 'Jammu Heritage Resort', x: JAMMU_CITY_X + 120, z: 44, rot: -Math.PI / 2, color: 0xe8c79c, signKey: 'resort', stories: 4, noSnow: true },
];

const BAZAAR_SIGN = { x: 16, z: -61.8, rot: 0 };

const HOUSEBOATS: PropPlacement[] = [
  { x: 58, z: -88, rot: 0.04, scale: 1.2 },
  { x: 58, z: -32, rot: -0.05, scale: 1.15 },
  { x: 58, z: 20, rot: 0.05, scale: 1.25 },
  { x: 58, z: 86, rot: -0.04, scale: 1.18 },
  { x: 96, z: -90, rot: Math.PI + 0.06, scale: 1.22 },
  { x: 96, z: -26, rot: Math.PI - 0.04, scale: 1.15 },
  { x: 96, z: 28, rot: Math.PI + 0.04, scale: 1.2 },
  { x: 96, z: 88, rot: Math.PI - 0.05, scale: 1.12 },
];

const SHIKARAS: PropPlacement[] = [
  { x: 74, z: -24, rot: 0.5, scale: 1.1 },
  { x: 78, z: 16, rot: -0.7, scale: 1.05 },
  { x: 72, z: 78, rot: 0.9, scale: 1.08 },
  { x: 76, z: -76, rot: -0.4, scale: 1.0 },
  { x: -80, z: 82, rot: 0.35, scale: 0.95 },
  { x: -72, z: 74, rot: -0.8, scale: 0.9 },
];

function generateCityBuildings(): BuildingPlacement[] {
  const rand = seededRand(202604);
  const list: BuildingPlacement[] = [];
  let houseNum = 1;
  let shopNum = 1;

  const shopNames = ['Kashmir Kirana Store', 'Dal Bakery House', 'Chinar Pharmacy', 'Valley Hardware', 'Pashmina Clothing', 'Saffron Tea Cafe', 'Spice Bazaar', 'Dry Fruit Mart'];

  // Dedicated realistic 2.5x-3x street-front walk-in shops right near spawn (clear of roads, hotels & parks!)
  list.push(
    { name: 'Kashmir Fresh Vegetable Mart', x: -41, z: -17.6, rot: 0, color: 0xdccbb2, roofColor: 0x31543d, scale: 1.05, stories: 1, isShop: true, shopKind: 'vegetable_shop' },
    { name: 'Residency Auto Mechanic', x: -23, z: -17.6, rot: 0, color: 0x7c8a96, roofColor: 0x38434e, scale: 1.08, stories: 1, isShop: true, shopKind: 'mechanic_shop' },
    { name: 'Shalimar Wazwan Restaurant', x: 7, z: -17.6, rot: 0, color: 0xa84b3e, roofColor: 0x4a3b34, scale: 1.1, stories: 1, isShop: true, shopKind: 'restaurant' },
    { name: 'Chinar Kirana & Bakery', x: 26, z: -17.6, rot: 0, color: 0xfef3c7, roofColor: 0x92400e, scale: 1.05, stories: 1, isShop: true, shopKind: 'bakery' },
    { name: 'Highway Kashmiri Restaurant', x: 895, z: -22, rot: 0, color: 0xb68a4d, roofColor: 0x4a3b34, scale: 1.1, stories: 1, isShop: true, shopKind: 'restaurant' },
  );

  // Sunny Jammu 2.5x street walk-in shops & dhaba (widely spaced along z = -22, clear of road!)
  list.push(
    { name: 'Jammu Vaishno Dhaba', x: JAMMU_CITY_X - 54, z: -22, rot: 0, color: 0xe6c79c, roofColor: 0x8c5a3c, scale: 1.12, stories: 1, isShop: true, shopKind: 'restaurant', noSnow: true },
    { name: 'Tawi Fresh Sabzi Mandi', x: JAMMU_CITY_X - 24, z: -22, rot: 0, color: 0xf0e3cc, roofColor: 0x5c7c48, scale: 1.08, stories: 1, isShop: true, shopKind: 'vegetable_shop', noSnow: true },
    { name: 'Jammu Express Mechanic', x: JAMMU_CITY_X + 24, z: -22, rot: 0, color: 0xd4a47e, roofColor: 0x7a4e36, scale: 1.1, stories: 1, isShop: true, shopKind: 'mechanic_shop', noSnow: true },
    { name: 'Raghunath Hardware & Tools', x: JAMMU_CITY_X + 54, z: -22, rot: 0, color: 0xffedd5, roofColor: 0x9a3412, scale: 1.08, stories: 1, isShop: true, shopKind: 'hardware_store', noSnow: true },
    { name: 'Highway Stop Dhaba (6km)', x: 5995, z: -22, rot: 0, color: 0xe8d5b5, roofColor: 0x8c5a3c, scale: 1.1, stories: 1, isShop: true, shopKind: 'restaurant', noSnow: true },
    { name: 'Foothills Mechanic Bay', x: 6025, z: -22, rot: 0, color: 0x9aa4ad, roofColor: 0x5a4c42, scale: 1.06, stories: 1, isShop: true, shopKind: 'mechanic_shop', noSnow: true },
  );

  const fillBlock = (
    cx: number,
    cz: number,
    cols: number,
    rows: number,
    spacingX: number,
    spacingZ: number,
    isShopBlock: boolean,
    noSnow = false,
  ) => {
    const startX = cx - (cols - 1) * spacingX * 0.5;
    const startZ = cz - (rows - 1) * spacingZ * 0.5;
    const shopCycle: ShopSubKind[] = [
      'grocery_store',
      'bakery',
      'pharmacy',
      'hardware_store',
      'clothing_store',
      'vegetable_shop',
      'mechanic_shop',
      'restaurant',
    ];
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = startX + c * spacingX;
        const z = startZ + r * spacingZ;
        const rot = r === 0 ? Math.PI : 0;
        const stories = (isShopBlock ? 1 : rand() > 0.68 ? 3 : rand() > 0.2 ? 2 : 1) as 1 | 2 | 3;
        let shopKind: ShopSubKind | undefined = undefined;
        let name: string;
        if (isShopBlock) {
          shopKind = shopCycle[(shopNum - 1) % shopCycle.length];
          const labelMap: Record<ShopSubKind, string> = {
            grocery_store: 'Kirana Store',
            bakery: 'Bakery House',
            pharmacy: 'City Pharmacy',
            hardware_store: 'Hardware Store',
            clothing_store: 'Clothing Showroom',
            vegetable_shop: 'Fresh Sabzi Mart',
            mechanic_shop: 'Auto Workshop',
            restaurant: 'Family Restaurant',
            shop: shopNames[(shopNum - 1) % shopNames.length],
          };
          name = `${labelMap[shopKind]} #${shopNum++}`;
        } else {
          name = noSnow ? `Jammu Home #${houseNum++}` : `Heritage Home #${houseNum++}`;
        }
        list.push({
          name,
          x,
          z,
          rot,
          color: (noSnow ? JAMMU_HOUSE_COLORS : HOUSE_COLORS)[Math.floor(rand() * (noSnow ? JAMMU_HOUSE_COLORS : HOUSE_COLORS).length)],
          roofColor: (noSnow ? JAMMU_ROOF_COLORS : ROOF_COLORS)[Math.floor(rand() * (noSnow ? JAMMU_ROOF_COLORS : ROOF_COLORS).length)],
          scale: isShopBlock ? 1.0 + rand() * 0.08 : 0.96 + rand() * 0.22,
          stories,
          isShop: isShopBlock,
          shopKind,
          noSnow,
        });
      }
    }
  };

  // Expanded 2x2 walk-in shop blocks (each shop ~13m x 11m, generous 5m+ walkways & road clearance!)
  fillBlock(16, -82, 2, 2, 18.0, 20.0, true);
  fillBlock(-32, -82, 2, 2, 18.0, 20.0, true);
  // Block (16, 82) reserved for the Srinagar Civic Tower Construction Site!
  fillBlock(-80, -28, 3, 3, 10.5, 11.2, false);
  fillBlock(-32, 82, 4, 3, 8.8, 10.8, false);
  fillBlock(-126, -82, 2, 3, 10.4, 11.2, false);
  fillBlock(-126, -28, 2, 3, 10.4, 11.2, false);
  fillBlock(-126, 28, 2, 3, 10.4, 11.2, false);
  fillBlock(-126, 82, 2, 3, 10.4, 11.2, false);
  fillBlock(130, -82, 2, 3, 10.2, 11.5, false);
  fillBlock(130, 82, 2, 3, 10.2, 11.5, false);
  fillBlock(-290, -108, 3, 1, 16.5, 16.0, true);
  fillBlock(320, -124, 3, 1, 17.5, 16.0, true);
  fillBlock(0, -860, 4, 2, 16.0, 16.0, false);
  fillBlock(0, 860, 4, 2, 16.0, 16.0, false);
  fillBlock(-910, 38, 3, 2, 16.0, 16.0, false);
  fillBlock(910, 38, 3, 2, 16.0, 16.0, false);

  fillBlock(JAMMU_CITY_X - 40, -125, 3, 2, 18.0, 20.0, true, true);
  fillBlock(JAMMU_CITY_X + 40, 48, 3, 2, 18.0, 20.0, true, true);
  fillBlock(JAMMU_CITY_X - 125, 48, 2, 3, 13.0, 14.5, false, true);
  fillBlock(JAMMU_CITY_X - 125, -48, 2, 3, 13.0, 14.5, false, true);
  fillBlock(JAMMU_CITY_X + 125, -48, 2, 3, 13.0, 14.5, false, true);
  fillBlock(JAMMU_CITY_X + 40, 125, 4, 2, 13.5, 14.0, false, true);

  // Connected Second Sister City: Pahalgam New Town (north of ocean at z: 40..440)
  list.push(
    { name: 'Lidder River Wazwan Cafe', x: -1690, z: 222, rot: 0, color: 0xa84b3e, roofColor: 0x4a3b34, scale: 1.08, stories: 1, isShop: true, shopKind: 'restaurant' },
    { name: 'Pahalgam Pine Bakery', x: -1630, z: 222, rot: 0, color: 0xfef3c7, roofColor: 0x92400e, scale: 1.05, stories: 1, isShop: true, shopKind: 'bakery' },
  );
  fillBlock(-1600, 170, 2, 2, 18.0, 20.0, true);
  fillBlock(-1720, 310, 3, 2, 13.5, 14.5, false);
  fillBlock(-1600, 310, 3, 2, 13.5, 14.5, false);

  return list;
}

function generateCityLamps(): PropPlacement[] {
  const lamps: PropPlacement[] = [];
  for (const x of [-98, -50, -2, 46]) {
    for (let z = -96; z <= 96; z += 28) {
      lamps.push({ x, z });
    }
  }
  for (const x of [58, 79, 100]) {
    lamps.push({ x, z: -60.6 });
    lamps.push({ x, z: -51.4 });
    lamps.push({ x, z: 51.4 });
    lamps.push({ x, z: 60.6 });
  }
  for (const x of [JAMMU_CITY_X - 88, JAMMU_CITY_X - 8, JAMMU_CITY_X + 72]) {
    for (let z = -110; z <= 110; z += 44) {
      lamps.push({ x, z });
    }
  }
  return lamps;
}

function generateVehicles(): VehicleSpawn[] {
  return [
    // Parked drivable vehicles right near player open-world spawn!
    { id: 'park_bike_1', kind: 'motorbike', x: -13.5, z: 2.8, yaw: Math.PI / 2 },
    { id: 'park_scooter_1', kind: 'scooter', x: -21.5, z: 3.2, yaw: Math.PI / 2 },
    { id: 'park_sedan_1', kind: 'sedan', x: -16, z: -10.5, yaw: Math.PI / 2, color: 0xb83330 },
    { id: 'park_suv_1', kind: 'suv', x: 16, z: -10.0, yaw: -Math.PI / 2, color: 0x245646 },
    { id: 'park_bus_1', kind: 'bus', x: 2, z: 11.2, yaw: Math.PI / 2 },
    { id: 'park_taxi_1', kind: 'taxi', x: -64, z: 14, yaw: 0 },
    { id: 'park_van_1', kind: 'van', x: -68, z: -4, yaw: Math.PI / 2 },
    { id: 'park_pickup_1', kind: 'pickup', x: -28, z: 5.5, yaw: Math.PI },
    { id: 'park_bike_2', kind: 'motorbike', x: 12, z: 5.2, yaw: -Math.PI / 2 },
    { id: 'park_scooter_2', kind: 'scooter', x: 32, z: -5.5, yaw: Math.PI / 2 },
    { id: 'park_sedan_2', kind: 'sedan', x: 108, z: -18, yaw: 0, color: 0xb83330 },
    { id: 'park_suv_2', kind: 'suv', x: 108, z: 22, yaw: Math.PI, color: 0x245646 },
    { id: 'park_taxi_2', kind: 'taxi', x: 14, z: -60, yaw: Math.PI / 2 },
    { id: 'park_amb_1', kind: 'ambulance', x: -272, z: -150, yaw: -Math.PI / 2 },
    { id: 'park_amb_2', kind: 'ambulance', x: -308, z: -150, yaw: Math.PI / 2 },
    { id: 'park_uni_suv', kind: 'suv', x: 364, z: -172, yaw: 0, color: 0x245646 },
    { id: 'park_uni_bus', kind: 'bus', x: 392, z: -168, yaw: Math.PI / 2 },
    { id: 'park_uni_bike', kind: 'motorbike', x: 348, z: -170, yaw: Math.PI },
    { id: 'park_zoo_van', kind: 'van', x: -294, z: 190, yaw: -Math.PI / 2 },
    { id: 'park_zoo_scooter', kind: 'scooter', x: -322, z: 190, yaw: Math.PI / 2 },
    { id: 'park_station_taxi', kind: 'taxi', x: SRINAGAR_STATION_X - 18, z: 196, yaw: Math.PI / 2 },
    { id: 'park_station_bus', kind: 'bus', x: SRINAGAR_STATION_X + 20, z: 196, yaw: -Math.PI / 2 },

    // Military Camp
    { id: 'army_jeep_1', kind: 'army_jeep', x: 1004, z: -72, yaw: 0 },
    { id: 'army_jeep_2', kind: 'army_jeep', x: 1034, z: -72, yaw: Math.PI },
    { id: 'army_truck_1', kind: 'army_truck', x: 1018, z: -102, yaw: Math.PI / 2 },
    { id: 'army_truck_2', kind: 'army_truck', x: 1018, z: -118, yaw: -Math.PI / 2 },
    { id: 'armored_apc_1', kind: 'armored_apc', x: 1038, z: -136, yaw: Math.PI },
    { id: 'armored_apc_2', kind: 'armored_apc', x: 966, z: -78, yaw: Math.PI / 2 },
    { id: 'army_heli_player', kind: 'helicopter', x: MILITARY_CAMP.helipadX, z: MILITARY_CAMP.helipadZ, yaw: -Math.PI / 2 },
    { id: 'army_heli_2', kind: 'helicopter', x: MILITARY_CAMP.helipadX - 24, z: MILITARY_CAMP.helipadZ + 8, yaw: -Math.PI / 2 },
    // Coastal Military Helipad close to ocean!
    { id: 'coastal_heli_1', kind: 'helicopter', x: 220, z: OCEAN_START_Z - 42, yaw: 0 },
    // Drivable Coastal Boats moored at main boat pier & offshore islands!
    { id: 'coastal_boat_pier_1', kind: 'boat', x: -11, z: OCEAN_START_Z + 28, yaw: 0, color: 0xf8fafc },
    { id: 'coastal_boat_pier_2', kind: 'boat', x: 11, z: OCEAN_START_Z + 28, yaw: 0, color: 0x0284c7 },
    { id: 'island_boat_1', kind: 'boat', x: -145, z: OCEAN_START_Z + 174, yaw: Math.PI, color: 0xf59e0b },
    {
      id: 'army_heli_patrol',
      kind: 'helicopter',
      x: 1020,
      z: -110,
      yaw: 0,
      isAirPatrol: true,
      patrolCx: 1020,
      patrolCz: -80,
      patrolRadius: 95,
      patrolAlt: 34,
    },

    // Sunny Jammu City Vehicles
    { id: 'jammu_bike_1', kind: 'motorbike', x: JAMMU_CITY_X - 75, z: -4, yaw: Math.PI / 2 },
    { id: 'jammu_scooter_1', kind: 'scooter', x: JAMMU_CITY_X - 35, z: 4, yaw: -Math.PI / 2 },
    { id: 'jammu_taxi_1', kind: 'taxi', x: JAMMU_CITY_X + 18, z: -6, yaw: 0 },
    { id: 'jammu_bus_1', kind: 'bus', x: JAMMU_CITY_X - 18, z: 12, yaw: Math.PI / 2 },
    { id: 'jammu_sedan_1', kind: 'sedan', x: JAMMU_CITY_X - 60, z: -12, yaw: Math.PI / 2, color: 0xb83330 },
    { id: 'jammu_suv_1', kind: 'suv', x: JAMMU_CITY_X + 60, z: 12, yaw: -Math.PI / 2, color: 0x245646 },

    // Live cruising AI traffic (cars, bikes, scooters & PUBLIC BUSES!)
    { id: 'ai_1', kind: 'taxi', x: -42, z: 2.6, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: -100, routeMax: 36, routeDir: 1, speed: 10.5 },
    { id: 'ai_2', kind: 'sedan', x: 18, z: -2.6, yaw: -Math.PI / 2, color: 0xb83330, isTraffic: true, routeAxis: 'x', routeMin: -100, routeMax: 36, routeDir: -1, speed: 12.2 },
    { id: 'ai_3', kind: 'suv', x: 42.4, z: -42, yaw: 0, color: 0x245646, isTraffic: true, routeAxis: 'z', routeMin: -102, routeMax: 102, routeDir: 1, speed: 11.4 },
    { id: 'ai_4', kind: 'van', x: 37.6, z: 44, yaw: Math.PI, isTraffic: true, routeAxis: 'z', routeMin: -102, routeMax: 102, routeDir: -1, speed: 9.8 },
    { id: 'ai_5', kind: 'pickup', x: -53.6, z: -10, yaw: 0, isTraffic: true, routeAxis: 'z', routeMin: -102, routeMax: 102, routeDir: 1, speed: 10.8 },
    { id: 'ai_6', kind: 'sedan', x: -20, z: -53.6, yaw: Math.PI / 2, color: 0xb83330, isTraffic: true, routeAxis: 'x', routeMin: -100, routeMax: 108, routeDir: 1, speed: 11.8 },
    { id: 'ai_7', kind: 'taxi', x: 24, z: 58.4, yaw: -Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: -100, routeMax: 108, routeDir: -1, speed: 10.2 },
    { id: 'ai_8', kind: 'motorbike', x: -10.4, z: 68, yaw: Math.PI, isTraffic: true, routeAxis: 'z', routeMin: -102, routeMax: 102, routeDir: -1, speed: 14.5 },
    { id: 'ai_9', kind: 'scooter', x: 2.0, z: -58.4, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: -100, routeMax: 108, routeDir: 1, speed: 10.0 },
    { id: 'ai_bus_1', kind: 'bus', x: -70, z: -2.8, yaw: -Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: -100, routeMax: 36, routeDir: -1, speed: 8.6, routeLabel: 'Route 1 · Lal Chowk ↔ Dal Lake' },
    { id: 'ai_bus_2', kind: 'bus', x: 42.4, z: 18, yaw: 0, isTraffic: true, routeAxis: 'z', routeMin: -102, routeMax: 102, routeDir: 1, speed: 8.4, routeLabel: 'Route 2 · Lakeshore Shuttle' },
    { id: 'ai_bus_hwy', kind: 'bus', x: 1220, z: 4.0, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: 680, routeMax: 1860, routeDir: 1, speed: 20, routeLabel: 'SR-JM Express Bus' },
    { id: 'ai_matador_1', kind: 'matador', x: -12, z: 3.4, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: -100, routeMax: 38, routeDir: 1, speed: 11.4, routeLabel: 'Matador 10 · Residency Line' },
    { id: 'ai_matador_2', kind: 'matador', x: -420, z: 268, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: -560, routeMax: -300, routeDir: 1, speed: 13.5, routeLabel: 'Matador 24 · Srinagar Airport' },
    { id: 'ai_matador_3', kind: 'matador', x: 240, z: -162, yaw: -Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: 110, routeMax: 380, routeDir: -1, speed: 12.2, routeLabel: 'Matador 7 · University Express' },
    { id: 'ai_matador_hwy', kind: 'matador', x: 1540, z: -4.0, yaw: -Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: 680, routeMax: 1860, routeDir: -1, speed: 22, routeLabel: 'Matador Highway · Srinagar ↔ Jammu' },
    // Fast highway cruisers along the compact Srinagar–Jammu road
    { id: 'ai_hwy_1', kind: 'sedan', x: -4.2, z: -340, yaw: 0, color: 0xb83330, isTraffic: true, routeAxis: 'z', routeMin: -660, routeMax: 660, routeDir: 1, speed: 22 },
    { id: 'ai_hwy_2', kind: 'suv', x: -11.6, z: 320, yaw: Math.PI, color: 0x2c5c4a, isTraffic: true, routeAxis: 'z', routeMin: -660, routeMax: 660, routeDir: -1, speed: 23 },
    { id: 'ai_hwy_army', kind: 'army_truck', x: 1140, z: 3.6, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: 680, routeMax: 1860, routeDir: 1, speed: 21 },
    { id: 'ai_hwy_jeep', kind: 'army_jeep', x: 1420, z: -3.6, yaw: -Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: 680, routeMax: 1860, routeDir: -1, speed: 24 },
    { id: 'ai_hwy_bike', kind: 'motorbike', x: 1680, z: 3.8, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: 720, routeMax: 1920, routeDir: 1, speed: 26 },
    // Jammu City live traffic + Matador!
    { id: 'ai_jammu_1', kind: 'taxi', x: JAMMU_CITY_X - 40, z: 2.8, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: JAMMU_CITY_X - 140, routeMax: JAMMU_CITY_X + 140, routeDir: 1, speed: 12 },
    { id: 'ai_jammu_2', kind: 'scooter', x: JAMMU_CITY_X + 50, z: -2.8, yaw: -Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: JAMMU_CITY_X - 140, routeMax: JAMMU_CITY_X + 140, routeDir: -1, speed: 10 },
    { id: 'ai_jammu_3', kind: 'motorbike', x: JAMMU_CITY_X + 2.8, z: -50, yaw: 0, isTraffic: true, routeAxis: 'z', routeMin: -120, routeMax: 120, routeDir: 1, speed: 14 },
    { id: 'ai_jammu_bus', kind: 'bus', x: JAMMU_CITY_X - 2.8, z: 42, yaw: Math.PI, isTraffic: true, routeAxis: 'z', routeMin: -140, routeMax: 140, routeDir: -1, speed: 9.0, routeLabel: 'Jammu City Bus · JMU-01' },
    { id: 'ai_jammu_matador', kind: 'matador', x: JAMMU_CITY_X - 220, z: 268, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: JAMMU_CITY_X - 420, routeMax: JAMMU_CITY_X - 40, routeDir: 1, speed: 13.0, routeLabel: 'Jammu Airport Matador' },
    // Pahalgam New Town traffic & parked vehicles
    { id: 'pahalgam_sedan_1', kind: 'sedan', x: -1680, z: 230, yaw: Math.PI / 2, color: 0x0f766e },
    { id: 'pahalgam_bike_1', kind: 'motorbike', x: -1648, z: 230, yaw: -Math.PI / 2 },
    { id: 'ai_pahalgam_1', kind: 'taxi', x: -1720, z: 243, yaw: Math.PI / 2, isTraffic: true, routeAxis: 'x', routeMin: -1840, routeMax: -1480, routeDir: 1, speed: 11.5 },
    { id: 'ai_pahalgam_2', kind: 'bus', x: -1660, z: 190, yaw: 0, isTraffic: true, routeAxis: 'z', routeMin: 60, routeMax: 410, routeDir: 1, speed: 9.5, routeLabel: 'Pahalgam Town Shuttle' },
    { id: 'ai_pahalgam_hwy', kind: 'suv', x: -1120, z: 3.5, yaw: -Math.PI / 2, color: 0x1e3a8a, isTraffic: true, routeAxis: 'x', routeMin: -1660, routeMax: -680, routeDir: -1, speed: 19.0 },
    // Luxury Cars parked outside showroom & city center!
    { id: 'show_audi_ext', kind: 'audi', x: SHOWROOM.x - 10, z: SHOWROOM.z + 18, yaw: Math.PI / 2 },
    { id: 'show_merc_ext', kind: 'mercedes', x: SHOWROOM.x, z: SHOWROOM.z + 18, yaw: Math.PI / 2 },
    { id: 'show_bmw_ext', kind: 'bmw', x: SHOWROOM.x + 10, z: SHOWROOM.z + 18, yaw: Math.PI / 2 },
  ];
}

// Optimized crowd (~0.44B population density — ~70% fewer individual rigs for smoother FPS & lower RAM!)
function generatePedestrians(): PedestrianSpawn[] {
  const rand = seededRand(718293);
  const peds: PedestrianSpawn[] = [];
  const corridors: Array<{ axis: 'x' | 'z'; fixed: number; min: number; max: number; count: number; isSoldier?: boolean }> = [
    // Srinagar City Center & Bazaar
    { axis: 'x', fixed: 6.8, min: -98, max: 36, count: 7 },
    { axis: 'x', fixed: -6.8, min: -98, max: 36, count: 7 },
    { axis: 'z', fixed: 46.8, min: -98, max: 98, count: 5 },
    { axis: 'z', fixed: -14.8, min: -94, max: 94, count: 5 },
    { axis: 'x', fixed: -62.8, min: -94, max: 34, count: 4 },
    { axis: 'x', fixed: 62.8, min: -94, max: 34, count: 4 },
    { axis: 'z', fixed: -62.8, min: -46, max: 46, count: 4 },
    // Hospital, University & Zoo
    { axis: 'x', fixed: -146, min: -330, max: -250, count: 4 },
    { axis: 'x', fixed: -176, min: 300, max: 460, count: 5 },
    { axis: 'x', fixed: 222, min: -350, max: -270, count: 4 },
    // Religious Shrines
    { axis: 'x', fixed: -30, min: -182, max: -148, count: 2 },
    { axis: 'x', fixed: 50, min: -192, max: -158, count: 2 },
    { axis: 'z', fixed: 146, min: -78, max: -46, count: 2 },
    { axis: 'z', fixed: 148, min: 52, max: 84, count: 2 },
    // Railway Stations, Funland Park & Splash Pool
    { axis: 'x', fixed: 226, min: SRINAGAR_STATION_X - 42, max: SRINAGAR_STATION_X + 42, count: 4 },
    { axis: 'x', fixed: 226, min: JAMMU_STATION_X - 42, max: JAMMU_STATION_X + 42, count: 4 },
    { axis: 'x', fixed: 325, min: AMUSEMENT_PARK.cx - 48, max: AMUSEMENT_PARK.cx + 48, count: 4 },
    { axis: 'x', fixed: 100, min: 192, max: 228, count: 2 },
    // Gulmarg Pass Military Camp Soldiers
    { axis: 'x', fixed: -62, min: 958, max: 1078, count: 3, isSoldier: true },
    { axis: 'x', fixed: -102, min: 958, max: 1045, count: 2, isSoldier: true },
    { axis: 'z', fixed: 960, min: -155, max: -65, count: 2, isSoldier: true },
    { axis: 'z', fixed: 1048, min: -155, max: -65, count: 2, isSoldier: true },
    // Sunny Jammu City crowd
    { axis: 'x', fixed: 8.5, min: JAMMU_CITY_X - 130, max: JAMMU_CITY_X + 130, count: 5 },
    { axis: 'x', fixed: -8.5, min: JAMMU_CITY_X - 130, max: JAMMU_CITY_X + 130, count: 5 },
    { axis: 'z', fixed: JAMMU_CITY_X + 8.5, min: -115, max: 115, count: 4 },
    // Pahalgam New Town crowd
    { axis: 'x', fixed: 233, min: -1760, max: -1560, count: 6 },
    { axis: 'x', fixed: 107, min: -1760, max: -1560, count: 4 },
    { axis: 'z', fixed: -1653, min: 130, max: 350, count: 5 },
  ];

  for (const cor of corridors) {
    for (let i = 0; i < cor.count; i++) {
      const pos = cor.min + rand() * (cor.max - cor.min);
      const dir = rand() > 0.5 ? 1 : -1;
      peds.push({
        x: cor.axis === 'x' ? pos : cor.fixed,
        z: cor.axis === 'z' ? pos : cor.fixed,
        axis: cor.axis,
        min: cor.min,
        max: cor.max,
        dir,
        speed: cor.isSoldier ? 1.55 + rand() * 0.55 : 1.3 + rand() * 0.9,
        coatColor: COAT_COLORS[Math.floor(rand() * COAT_COLORS.length)],
        capColor: CAP_COLORS[Math.floor(rand() * CAP_COLORS.length)],
        isSoldier: cor.isSoldier,
      });
    }
  }
  return peds;
}

const CACHED_BUILDINGS = generateCityBuildings();
const CACHED_LAMPS = generateCityLamps();

export function getCityLayout(stageNumber: number): CityLayout {
  const cycle = (stageNumber - 1) % 4;
  const loopTier = Math.floor((stageNumber - 1) / 4);
  const moods = [MOOD_MORNING, MOOD_GOLDEN, MOOD_TWILIGHT, MOOD_ALPENGLOW];
  const names = [
    'Srinagar Grand Valley',
    'Dal Lake Golden Hour',
    'Lal Chowk Twilight',
    'Zabarwan High Noon',
  ];

  return {
    stage: stageNumber,
    name: loopTier > 0 ? `${names[cycle]} · ${loopTier + 1}` : names[cycle],
    targetPct: 72,
    timeTotal: Math.max(240, 420 - loopTier * 15),
    shiftBonusBase: 480 + cycle * 90 + loopTier * 140,
    spawn: { x: MANSION_ESTATE.spawnX, z: MANSION_ESTATE.spawnZ, yaw: MANSION_ESTATE.spawnYaw },
    jcbSpawn: { x: 16.0, z: 68.5, yaw: 0 },
    roads: ROADS,
    lakes: LAKES,
    parks: PARKS,
    hotels: HOTELS,
    school: SCHOOL,
    hospital: HOSPITAL,
    university: UNIVERSITY,
    zoo: ZOO,
    militaryCamp: MILITARY_CAMP,
    jammuCity: JAMMU_CITY,
    skyscrapers: CACHED_SKYSCRAPERS,
    religiousSites: RELIGIOUS_SITES,
    banks: BANKS,
    railwayStations: RAILWAY_STATIONS,
    airports: AIRPORTS,
    showroom: SHOWROOM,
    sportsClub: SPORTS_CLUB,
    gym: GYM,
    amusementPark: AMUSEMENT_PARK,
    waterPools: WATER_POOLS,
    pets: CACHED_PETS,
    birdCount: 44,
    kmSigns: KM_SIGNS,
    bazaarSignPos: BAZAAR_SIGN,
    buildings: CACHED_BUILDINGS,
    houseboats: HOUSEBOATS,
    shikaras: SHIKARAS,
    lamps: CACHED_LAMPS,
    snowmen: [
      { x: -32, z: 22, rot: 0.3, scale: 1.2 },
      { x: 16, z: 22, rot: -0.5, scale: 1.15 },
      { x: -72, z: 14, rot: 0.8, scale: 1.1 },
      { x: -80, z: -76, rot: 0.1, scale: 1.25 },
      { x: 16, z: -16, rot: -0.9, scale: 1.15 },
    ],
    bells: [
      { x: 40, z: 0 },
      { x: 79, z: -56 },
      { x: 79, z: 56 },
      { x: 112, z: 0 },
      { x: -56, z: 28 },
      { x: -8, z: -56 },
      { x: -8, z: 56 },
      { x: -290, z: -140 },
      { x: 380, z: -170 },
      { x: -310, z: 182 },
      { x: AMUSEMENT_PARK.cx, z: 325 },
      { x: SRINAGAR_STATION_X, z: 226 },
      { x: 1020, z: -60 },
      { x: JAMMU_CITY_X, z: 0 },
    ],
    vehicles: generateVehicles(),
    pedestrians: generatePedestrians(),
    landmarks: FAST_TRAVEL_LANDMARKS,
    mood: moods[cycle],
    coinMultiplier: 1 + loopTier * 0.45 + cycle * 0.15,
  };
}

export function getBiomeAt(x: number): { id: 'kashmir' | 'foothills' | 'jammu'; label: string; snowFactor: number } {
  if (x < 950) return { id: 'kashmir', label: 'Kashmir Snow Valley', snowFactor: 1.0 };
  if (x < 1550) {
    const t = Math.max(0, Math.min(1, 1 - (x - 950) / 600));
    return { id: 'foothills', label: 'Gulmarg–Jammu Foothills', snowFactor: t };
  }
  return { id: 'jammu', label: 'Sunny Jammu Plains', snowFactor: 0.0 };
}

export function getDistrictNameAt(x: number, z: number): string {
  if (z >= OCEAN_START_Z + 80) {
    return x > 24000 ? 'Bay of Bengal · Deep Ocean' : 'Arabian Sea · Indian Ocean';
  }
  if (x >= 2840) {
    const info = getDistrictAtPosition(x, z);
    return `${info.district.name} · ${info.subPlace}`;
  }
  if (x >= JAMMU_CITY_X - 280 && Math.abs(z - 214) < 55) return 'Jammu Tawi Station';
  if (x >= JAMMU_CITY_X - 240) return 'Jammu District City';
  if (x > 1050 && x < JAMMU_CITY_X - 240) {
    const km = Math.max(1, Math.round((JAMMU_CITY_X - x) / 450));
    return `Jammu Hwy · ${km} km`;
  }
  if (
    x >= MANSION_ESTATE.minX - 4 &&
    x <= MANSION_ESTATE.maxX + 4 &&
    z >= MANSION_ESTATE.minZ - 4 &&
    z <= MANSION_ESTATE.maxZ + 4
  ) {
    return 'Residency Luxury Estate';
  }
  if (Math.hypot(x - SRINAGAR_STATION_X, z - 214) < 68) return 'Srinagar Railway Station';
  if (Math.hypot(x - AIRPORTS[0].cx, z - AIRPORTS[0].cz) < 220) return 'Srinagar Intl Airport';
  if (Math.hypot(x - AIRPORTS[1].cx, z - AIRPORTS[1].cz) < 220) return 'Jammu Satwari Airport';
  if (Math.hypot(x - SHOWROOM.x, z - SHOWROOM.z) < 38) return 'Luxury Car Showroom';
  if (Math.hypot(x - SPORTS_CLUB.cx, z - SPORTS_CLUB.cz) < 75) return 'Valley Sports Club';
  if (Math.hypot(x - GYM.x, z - GYM.z) < 24) return 'Apex Iron Gym';
  if (Math.hypot(x - AMUSEMENT_PARK.cx, z - AMUSEMENT_PARK.cz) < 76) return 'Kashmir Funland Park';
  if (Math.hypot(x - 210, z - 120) < 42) return 'Dal Splash Pool Club';
  for (const r of RELIGIOUS_SITES) {
    if (Math.hypot(x - r.x, z - r.z) < 38) return r.name;
  }
  for (const b of BANKS) {
    if (Math.hypot(x - b.x, z - b.z) < 28) return b.name;
  }
  if (Math.abs(x - MILITARY_CAMP.cx) < MILITARY_CAMP.w * 0.56 && Math.abs(z - MILITARY_CAMP.cz) < MILITARY_CAMP.d * 0.58) {
    return 'Gulmarg Military Camp';
  }
  if (Math.hypot(x - HOSPITAL.x, z - HOSPITAL.z) < 92) return 'Kashmir Central Hospital';
  if (Math.hypot(x - UNIVERSITY.x, z - UNIVERSITY.z) < 120) return 'Kashmir Grand University';
  if (Math.hypot(x - ZOO.cx, z - ZOO.cz) < 96) return 'Kashmir Alpine Zoo';
  if (x > 46 && Math.abs(z) < 110 && x < 106) return 'Dal Lake Bridges';
  if (x >= 106 && Math.abs(z) < 140) return 'East Resort Shore';
  if (x < -58 && x > -106 && z > 8 && z < 48) return 'Kashmir Public School';
  if (x < -60 && x > -106 && z > 62 && z < 110) return 'Nigeen Lake';
  if (x > -52 && x < -12 && z > 8 && z < 48) return 'Chinar Central Park';
  if (x > -4 && x < 36 && z > 8 && z < 48) return 'Lakeside Park';
  if (x < -60 && x > -106 && z < -62 && z > -110) return 'Nishat Mughal Garden';
  if (x > -52 && x < 36 && z < -62 && z > -110) return 'Lal Chowk Bazaar';
  if (x > -4 && x < 36 && z < -8 && z > -48) return 'Grand Himalaya Hotel';
  if (x > -52 && x < -12 && z < -8 && z > -48) return 'Chinar Palace Quarter';
  if (x < -220 && z < -250) return 'Srinagar Financial District';
  if (x > 200 && z > 290) return 'South Skyline Towers';
  if (Math.abs(x) < 150 && Math.abs(z) < 150) return 'Residency Boulevard';
  if (z < -400) return 'North Valley Highway';
  if (z > 400) return 'South Valley Highway';
  if (Math.hypot(x + 1180, z + 360) < 62) return 'Grand Heritage Manor';
  if (x <= -920 && z <= -120) return 'Pinewood Royal Forest';
  if (x <= -1350 && z > -120 && z <= 480) return 'Pahalgam New Town';
  if (x > 400) return 'Gulmarg East Pass';
  if (x < -400) return 'Pahalgam West Pass';
  return 'Greater Kashmir Valley';
}

export type EnterableBuildingData = {
  id: string;
  name: string;
  kind: BuildingKind;
  doorX: number;
  doorZ: number;
  doorYaw: number;
  totalFloors?: number;
  civicId?: string;
  osmTag?: string;
  openingHours?: string;
  busyTimes?: string;
  entranceDesc?: string;
  interiorTemplate?: string;
};
