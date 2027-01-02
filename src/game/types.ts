import type { KeybindMap } from './keybinds';
import type { PerfMetrics } from './perfTracker';
import type { QualityPresetId } from './worldConfig';

export type GamePhase =
  | 'title'
  | 'playing'
  | 'paused'
  | 'upgrades'
  | 'victory'
  | 'shift_over';

export type UpgradeId = 'bladeWidth' | 'heatedBlade' | 'engine' | 'grip' | 'comboMagnet';

export type VehicleKind =
  | 'jcb'
  | 'sedan'
  | 'taxi'
  | 'suv'
  | 'van'
  | 'pickup'
  | 'bus'
  | 'matador'
  | 'audi'
  | 'mercedes'
  | 'bmw'
  | 'ambulance'
  | 'motorbike'
  | 'scooter'
  | 'army_truck'
  | 'army_jeep'
  | 'armored_apc'
  | 'helicopter'
  | 'boat'
  | 'dump_truck'
  | 'road_roller'
  | 'concrete_mixer'
  | 'bulldozer';

export type BuildingKind =
  | 'house'
  | 'shop'
  | 'vegetable_shop'
  | 'mechanic_shop'
  | 'restaurant'
  | 'fruit_market'
  | 'armory'
  | 'pub'
  | 'hotel'
  | 'resort'
  | 'school'
  | 'hospital'
  | 'university'
  | 'zoo_lodge'
  | 'barracks'
  | 'bank'
  | 'station'
  | 'airport'
  | 'skyscraper'
  | 'showroom'
  | 'sports_club'
  | 'gym'
  | 'temple'
  | 'mosque'
  | 'church'
  | 'gurudwara'
  | 'library'
  | 'primary_school'
  | 'secondary_school'
  | 'madrasa'
  | 'coaching_center'
  | 'kindergarten'
  | 'government_office'
  | 'municipal_office'
  | 'police_station'
  | 'fire_station'
  | 'post_office'
  | 'courthouse'
  | 'town_hall'
  | 'clinic'
  | 'dispensary'
  | 'pharmacy'
  | 'diagnostic_lab'
  | 'veterinary_clinic'
  | 'sports_hall'
  | 'swimming_pool'
  | 'stadium'
  | 'cricket_pavilion'
  | 'cinema'
  | 'theatre'
  | 'shrine'
  | 'monastery'
  | 'museum'
  | 'art_gallery'
  | 'cultural_center'
  | 'marketplace'
  | 'supermarket'
  | 'mall'
  | 'cafe'
  | 'bakery'
  | 'grocery_store'
  | 'clothing_store'
  | 'electronics_shop'
  | 'hardware_store'
  | 'barber'
  | 'tailor'
  | 'laundry'
  | 'guest_house'
  | 'houseboat'
  | 'petrol_pump'
  | 'bus_station'
  | 'metro_station'
  | 'parking_garage'
  | 'public_toilet'
  | 'atm_booth'
  | 'telecom_exchange'
  | 'internet_hub'
  | 'company_office'
  | 'it_park'
  | 'coworking_space'
  | 'call_center'
  | 'newspaper_office'
  | 'lawyer_office'
  | 'factory'
  | 'warehouse'
  | 'cold_storage'
  | 'handicraft_workshop'
  | 'carpentry_workshop'
  | 'community_hall'
  | 'wedding_hall'
  | 'exhibition_center'
  | 'social_care_home';

export type ActiveOsMode = 'mac' | 'windows' | null;
export type PlayerPosture = 'standing' | 'sitting' | 'lying';

export interface DictationEntry {
  id: string;
  speaker: string;
  listener: string;
  text: string;
  english?: string;
  languageLabel?: string;
  topic: string;
  distanceM: number;
  timeLabel: string;
}

export interface ChaloBusInfo {
  id: string;
  name: string;
  kind: 'bus' | 'matador';
  routeLabel: string;
  district: string;
  distanceM: number;
  etaSec: number;
  speedKmh: number;
}

export interface BookedRideStatus {
  kind: 'taxi' | 'motorbike' | 'scooter' | 'bus' | 'matador' | 'sawari';
  vehicleName: string;
  driverName: string;
  phase: 'approaching' | 'waiting' | 'driving';
  distanceM: number;
  etaSec: number;
  destinationName: string;
  recoveredCount?: number;
}

export interface NearbyPersonInfo {
  id: string;
  name: string;
  role: string;
  stateName: string;
  districtName: string;
  language: string;
  famousFood: string;
  fruits: string;
  climateLabel: string;
  isIndoor: boolean;
}

export interface FlightStatus {
  fromStateName: string;
  toStateName: string;
  fromAirport: string;
  toAirport: string;
  progress: number;
  etaSec: number;
  altitudeM: number;
  speedKmh: number;
}

export type PrayerKind = 'none' | 'bhajan' | 'azan' | 'hymn' | 'kirtan';

export interface BankTransaction {
  id: number;
  label: string;
  amount: number;
  time: string;
}

export type CameraViewMode = 'chase' | 'close' | 'far_chase' | 'hood' | 'cockpit';

export const CAMERA_VIEW_ORDER: CameraViewMode[] = ['chase', 'close', 'far_chase', 'hood', 'cockpit'];

export const CAMERA_VIEW_LABELS: Record<CameraViewMode, string> = {
  chase: 'Chase',
  close: 'Close',
  far_chase: 'Far Chase',
  hood: 'Hood',
  cockpit: 'Cockpit',
};

export interface TexelDensityEntry {
  surface: string;
  resolution: string;
  worldTileM: number;
  actualPxPerM: number;
  targetPxPerM: number;
  ok: boolean;
}

export interface TexelDebugStats {
  anisotropy: number;
  maxAnisotropy: number;
  mipmapsEnabled: boolean;
  estimatedVramMb: number;
  vramBudgetMb: number;
  entries: TexelDensityEntry[];
}

export interface FastTravelLandmark {
  id: string;
  name: string;
  x: number;
  z: number;
  color: string;
}

export interface UpgradeLevels {
  bladeWidth: number;
  heatedBlade: number;
  engine: number;
  grip: number;
  comboMagnet: number;
}

export interface UpgradeDef {
  id: UpgradeId;
  name: string;
  description: string;
  maxLevel: number;
  costs: number[];
  statLabel: (level: number) => string;
}

export const UPGRADE_DEFS: UpgradeDef[] = [
  {
    id: 'bladeWidth',
    name: 'Wide Loader Bucket',
    description: 'Extends the yellow JCB scoop to clear wider city lanes per pass.',
    maxLevel: 5,
    costs: [0, 75, 165, 310, 520],
    statLabel: (lv) => `${(3.2 + (lv - 1) * 0.75).toFixed(1)}m`,
  },
  {
    id: 'heatedBlade',
    name: 'Heated Edge',
    description: 'Warms the cutting lip so thick drifts melt effortlessly with less drag.',
    maxLevel: 5,
    costs: [0, 90, 195, 350, 580],
    statLabel: (lv) => `${Math.round(55 + (lv - 1) * 24)}%`,
  },
  {
    id: 'engine',
    name: 'Turbo Engine',
    description: 'Higher top speed, stronger boost thrust, and faster recharge for vast highways.',
    maxLevel: 5,
    costs: [0, 85, 180, 330, 550],
    statLabel: (lv) => `${(16.0 + (lv - 1) * 2.8).toFixed(1)} m/s`,
  },
  {
    id: 'grip',
    name: 'Tire Chains',
    description: 'Sharper steering response and confident grip across icy boulevards.',
    maxLevel: 5,
    costs: [0, 70, 150, 285, 480],
    statLabel: (lv) => `${Math.round(56 + (lv - 1) * 11)}%`,
  },
  {
    id: 'comboMagnet',
    name: 'Warm Lantern',
    description: 'Extends combo flow timer, raises payouts, and pulls golden bells.',
    maxLevel: 5,
    costs: [0, 100, 210, 380, 620],
    statLabel: (lv) => `${(3.2 + (lv - 1) * 0.75).toFixed(1)}s`,
  },
];

export const COMBO_TIERS = [
  { streak: 0, mult: 1 },
  { streak: 12, mult: 2 },
  { streak: 30, mult: 3 },
  { streak: 58, mult: 4 },
  { streak: 95, mult: 5 },
  { streak: 145, mult: 6 },
  { streak: 210, mult: 8 },
] as const;

export function getComboMultiplier(streak: number): number {
  let mult = 1;
  for (const tier of COMBO_TIERS) {
    if (streak >= tier.streak) {
      mult = tier.mult;
    }
  }
  return mult;
}

export function getNextComboThreshold(streak: number): { current: number; next: number | null } {
  let current = 0;
  for (let i = 0; i < COMBO_TIERS.length; i++) {
    if (streak >= COMBO_TIERS[i].streak) {
      current = COMBO_TIERS[i].streak;
    } else {
      return { current, next: COMBO_TIERS[i].streak };
    }
  }
  return { current, next: null };
}

export interface SaveData {
  coins: number;
  bestScore: number;
  highestStage: number;
  upgrades: UpgradeLevels;
  muted: boolean;
  qualityPreset?: QualityPresetId;
  renderDistance?: number;
}

export const DEFAULT_SAVE: SaveData = {
  coins: 0,
  bestScore: 0,
  highestStage: 1,
  upgrades: {
    bladeWidth: 1,
    heatedBlade: 1,
    engine: 1,
    grip: 1,
    comboMagnet: 1,
  },
  muted: false,
  qualityPreset: 'medium',
  renderDistance: 240,
};

export interface ScorePopup {
  id: number;
  text: string;
  x: number;
  y: number;
  color: string;
  life: number;
}

export interface MinimapVehicle {
  x: number;
  z: number;
  kind: VehicleKind;
  isActive: boolean;
}

export interface MinimapSnapshot {
  worldSpan: number;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  onFoot: boolean;
  insideBuilding: boolean;
  trainX: number;
  trainZ: number;
  vehicles: MinimapVehicle[];
  landmarks: FastTravelLandmark[];
}

export interface HudSnapshot {
  phase: GamePhase;
  stage: number;
  stageName: string;
  clearedPct: number;
  targetPct: number;
  timeLeft: number;
  timeTotal: number;
  coins: number;
  shiftCoins: number;
  score: number;
  bestScore: number;
  comboStreak: number;
  comboMult: number;
  comboRatio: number;
  nextComboProgress: number;
  boostCharge: number;
  isBoosting: boolean;
  bellsCollected: number;
  bellsTotal: number;
  upgrades: UpgradeLevels;
  muted: boolean;
  lastShiftBonus: number;
  lastSpeedBonus: number;
  spotlessBonus: boolean;
  maxComboThisShift: number;
  popups: ScorePopup[];
  hasMoved: boolean;
  isTouchDevice: boolean;
  webglError: string | null;
  playerMode: 'vehicle' | 'on_foot';
  cameraMode: CameraViewMode;
  activeVehicleName: string;
  activeVehicleKind: VehicleKind | null;
  nearbyVehicleName: string | null;
  insideBuildingName: string | null;
  insideBuildingKind: BuildingKind | null;
  nearbyBuildingName: string | null;
  nearbyBuildingKind: BuildingKind | null;
  nearbyBuildingMeta?: {
    categoryLabel: string;
    osmTag: string;
    openingHours: string;
    busyTimes: string;
    entrance: string;
    statusLabel: string;
    isOpen: boolean;
    isBusy: boolean;
  } | null;
  insideBuildingMeta?: {
    categoryLabel: string;
    osmTag: string;
    openingHours: string;
    busyTimes: string;
    statusLabel: string;
    isOpen: boolean;
    isBusy: boolean;
  } | null;
  minimap: MinimapSnapshot;
  districtLabel: string;
  biomeLabel: string;
  speedKmh: number;
  altitudeM: number;
  distanceToJammuKm: number;
  prayerKind: PrayerKind;
  prayerLabel: string;
  bankBalance: number;
  bankTransactions: BankTransaction[];
  activeRideName: string | null;
  nearbyRideName: string | null;
  trainRiding: boolean;
  trainNearby: boolean;
  trainEtaSec: number;
  trainProgress: number;
  trainFromName: string;
  trainToName: string;
  transitionLabel: string | null;
  currentFloor: number;
  totalFloors: number;
  nearbyNpcCount: number;
  chaloBuses: ChaloBusInfo[];
  bookedRide: BookedRideStatus | null;
  gymReps: number;
  gymActiveExercise: string | null;
  gymNearbyExercise: string | null;
  showroomNearbyCar: string | null;
  stateId: string;
  stateName: string;
  temperatureC: number;
  climateLabel: string;
  insideFloorLabel: string;
  classroomNearbyGrade: number | null;
  classroomNearbyLabel: string | null;
  classroomSeatedGrade: number | null;
  nearbyMapEntities: Array<{
    x: number;
    z: number;
    kind: 'bus' | 'matador' | 'car' | 'ped' | 'station' | 'airport' | 'shrine';
    label?: string;
  }>;
  currentSongId: number | null;
  isSongPlaying: boolean;
  currentDistrictName: string;
  currentStateKind: 'state' | 'ut';
  currentRegion: string;
  currentStateFruits: string[];
  currentStateShops: string[];
  currentStateFood: string;
  currentStateLanguage: string;
  nearbyPerson: NearbyPersonInfo | null;
  flightStatus: FlightStatus | null;
  oceanNearby: boolean;
  airportNearbyName: string | null;
  activeAmbientTalk: {
    speaker: string;
    listener: string;
    text: string;
    english?: string;
    languageLabel?: string;
    cadenceNote?: string;
    topic: string;
    distanceM: number;
  } | null;
  trafficAlert: {
    vehicleName: string;
    shoutText: string;
    language: string;
  } | null;
  worldPopulationLabel: string;
  qualityPreset: QualityPresetId;
  renderDistance: number;
  timeOfDay: number;
  dayNightAuto: boolean;
  showPerfOverlay: boolean;
  showTexelOverlay: boolean;
  texelStats: TexelDebugStats;
  perfStats: PerfMetrics;
  activeAirDensityKgM3: number;
  activeGear: number;
  activeRpm: number;
  nearComputer: boolean;
  computerOpen: boolean;
  activeOsMode: ActiveOsMode;
  nearMacLaptop: boolean;
  nearWindowsPc: boolean;
  nearDressingRoom: boolean;
  nearBookshelf: boolean;
  nearChair: boolean;
  nearBed: boolean;
  nearRemote?: boolean;
  holdingRemote?: boolean;
  nearTv?: boolean;
  nearHorse?: boolean;
  ridingHorse?: boolean;
  ridingHorseLabel?: string;
  nearGardenCar?: boolean;
  nearMainGate?: boolean;
  mainGateOpen?: boolean;
  smartTv?: {
    open: boolean;
    poweredOn: boolean;
    channelId: number;
    volume: number;
    muted: boolean;
    activePackId?: string;
  };
  playerPosture: PlayerPosture;
  sleepPoseLabel: string;
  flashlightOn?: boolean;
  isSwimming?: boolean;
  isUnderwater?: boolean;
  waterDepthM?: number;
  waterExposureSec?: number;
  waterWarning?: string | null;
  rescuePhase?: 'none' | 'blackout' | 'recovered';
  rescueElapsedSec?: number;
  rescueDialogue?: { speaker: string; text: string } | null;
  vehicleSinking?: boolean;
  vehicleDamagePct?: number;
  wantedLevel?: number;
  wantedReason?: string | null;
  witnessAlert?: string | null;
  policeEtaSec?: number;
  tollMessages?: Array<{ id: number; title: string; body: string; time: string }>;
  keybinds?: KeybindMap;
  handAction?: 'none' | 'pickup' | 'curls' | 'pushups' | 'jacks' | 'stretch' | 'wave' | 'clap';
  heldItemName?: string | null;
  heldItemInfo?: {
    id: string;
    name: string;
    isTool: boolean;
    paid: boolean;
    price: number;
    shopId: string | null;
    useLabel: string;
  } | null;
  nearbyDoorPrompt?: {
    id: string;
    label: string;
    isOpen: boolean;
  } | null;
  nearbyItemPrompt?: {
    id: string;
    name: string;
    price: number;
    isTool: boolean;
    fromShelf: boolean;
  } | null;
  insideShop?: {
    id: string;
    name: string;
    shopKind: string;
    shopkeeperName: string;
    nearCounter: boolean;
  } | null;
  shopkeeperGreeting?: string | null;
  shopWarning?: string | null;
  activeShopMenu?: {
    shopId: string;
    shopName: string;
    shopKind: string;
    shopkeeperName: string;
    greeting: string;
    items: Array<{
      templateId: string;
      name: string;
      price: number;
      isTool: boolean;
      description: string;
    }>;
  } | null;
  construction?: {
    bricks: number;
    sand: number;
    stones: number;
    nearSiteName: string | null;
    nearSiteState: string | null;
    nearSiteStage: number;
    nearSiteMaxStage: number;
    nearPile: 'bricks' | 'sand' | 'stones' | null;
    nearBuildPad: boolean;
    stageCost: { bricks: number; sand: number; stones: number };
    nextStageLabel: string;
    totalSites: number;
    completedSites: number;
  } | null;
  gameDay: number;
  calendarDateLabel: string;
  clockTimeLabel: string;
  seasonLabel: 'Winter' | 'Spring Thaw' | 'Summer';
  snowMeltPct: number;
  dictationLog: DictationEntry[];
  tickets: import('./travelTypes').TravelTicket[];
  activeTicketId: string | null;
  insideTerminalName?: string | null;
  boardedTransit?: {
    mode: import('./travelTypes').TravelMode;
    phase: 'walk_aisle' | 'waiting_departure' | 'door_closing' | 'departing' | 'cruising' | 'arriving' | 'arrived';
    seatNumber: string;
    nearSeatId: string | null;
    nearSeatIsAssigned: boolean;
    destStateName: string;
    destTerminalName: string;
    progress: number;
    etaSec: number;
  } | null;
  travelActionPrompt?: {
    kind: 'checkin' | 'board' | 'sit_seat' | 'wrong_seat' | 'wait_lounge' | 'wait_seated' | 'in_transit' | 'disembark';
    label: string;
    detail?: string;
    subLabel?: string;
    terminalId?: string;
    ticketId?: string;
    canWaitClock?: boolean;
  } | null;
  currentColonyName: string;
  nearestAddressLabel: string;
  gpsWaypoint: GpsWaypoint | null;
  gpsDistanceM: number;
  gpsBearingDeg: number;
  nearbyLiftPrompt?: {
    buildingId: string;
    buildingName: string;
    currentFloor: number;
    cabFloor: number;
    totalFloors: number;
    state: 'idle' | 'calling' | 'doors_open' | 'moving';
    targetFloor: number;
    insideCab: boolean;
  } | null;
}

export interface EnterableBuildingSlot {
  id: string;
  name: string;
  kind:
    | 'house'
    | 'school'
    | 'hospital'
    | 'office'
    | 'library'
    | 'religious'
    | 'commercial'
    | 'sports'
    | 'civic';
  cx: number;
  cz: number;
  yaw: number;
  width: number;
  depth: number;
  height: number;
  totalFloors: number;
  seed: number;
  hasLift: boolean;
  wallHex: number;
  roofHex: number;
  accentHex: number;
  noSnow?: boolean;
  proxyGroup?: import('three').Object3D;
  outerColliderBox?: { minX: number; maxX: number; minZ: number; maxZ: number };
  outerColliderObb?: { cx: number; cz: number; halfW: number; halfD: number; yaw: number };
  doorOpenWidth?: number;
  doorOpenHeight?: number;
}

export type AddressCategory =
  | 'shop'
  | 'public'
  | 'park'
  | 'zoo'
  | 'airport'
  | 'station'
  | 'bus_stand'
  | 'hospital'
  | 'house';

export interface GpsWaypoint {
  id: string;
  name: string;
  buildingNo?: string;
  fullAddress: string;
  colony: string;
  stateId: import('./indiaStates').StateId;
  stateName: string;
  category: AddressCategory;
  subType?: string;
  x: number;
  z: number;
}

export const SAVE_STORAGE_KEY = 'unruled_save_v1';
const LEGACY_SAVE_STORAGE_KEY = 'snowdrift_lane_save_v1';

export function loadSaveData(): SaveData {
  try {
    const raw =
      window.localStorage.getItem(SAVE_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_SAVE_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_SAVE.upgrades } };
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 0,
      bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? Math.max(0, Math.floor(parsed.bestScore)) : 0,
      highestStage: typeof parsed.highestStage === 'number' && Number.isFinite(parsed.highestStage) ? Math.max(1, Math.floor(parsed.highestStage)) : 1,
      upgrades: {
        bladeWidth: clampLv(parsed.upgrades?.bladeWidth),
        heatedBlade: clampLv(parsed.upgrades?.heatedBlade),
        engine: clampLv(parsed.upgrades?.engine),
        grip: clampLv(parsed.upgrades?.grip),
        comboMagnet: clampLv(parsed.upgrades?.comboMagnet),
      },
      muted: Boolean(parsed.muted),
      qualityPreset:
        parsed.qualityPreset === 'low' ||
        parsed.qualityPreset === 'medium' ||
        parsed.qualityPreset === 'high' ||
        parsed.qualityPreset === 'ultra'
          ? parsed.qualityPreset
          : 'medium',
      renderDistance:
        typeof parsed.renderDistance === 'number' && Number.isFinite(parsed.renderDistance)
          ? Math.max(120, Math.min(700, Math.round(parsed.renderDistance / 10) * 10))
          : 240,
    };
  } catch {
    return { ...DEFAULT_SAVE, upgrades: { ...DEFAULT_SAVE.upgrades } };
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

function clampLv(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(5, Math.floor(value)));
}
