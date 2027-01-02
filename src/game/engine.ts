import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSM } from 'three/addons/csm/CSM.js';
import { Cc0AssetBundle, loadPolyHavenCc0Assets } from './rendering/cc0Assets';
import { LodTierCategory, WorldLodManager } from './rendering/lodManager';
import { SpatialChunkGrid } from './rendering/spatialChunkGrid';
import { createPostPipeline, PostPipeline } from './rendering/postPipeline';
import {
  applyCarPaintFlakeShader,
  applyNightWindowShader,
  applySnowPbrShader,
  applyWeatheredWallShader,
  applyWetRoadPbrShader,
  createShaderUniformRegistry,
  createWaterShaderMaterial,
  setWebGpuShaderMode,
  ShaderUniformHandles,
} from './rendering/shaders';
import { computeSolarPosition } from './rendering/sunCalc';
import { ActiveAmbientTalk, createAmbientTalkController } from './ambientTalk';
import { CozySynthAudio } from './audio';
import {
  CITY_WORLD_SPAN,
  CityLayout,
  EnterableBuildingData,
  getBiomeAt,
  getCityLayout,
  getDistrictNameAt,
  JAMMU_CITY_X,
  JAMMU_STATION_X,
  MANSION_ESTATE,
  RAIL_TRACK_Z,
  SRINAGAR_STATION_X,
  WORLD_BOUNDS,
} from './cityLayout';
import {
  CIVIC_CATEGORY_LABELS,
  getCivicOpenStatus,
  getCivicSpecById,
} from './civicBuildingsCatalog';
import { HomeState, loadHomeState, saveHomeState } from './homeState';
import { hexStringToInt, loadOutfit, OutfitConfig } from './outfitState';
import {
  getDistrictAtPosition,
  getFloorDescription,
  getNationalStationPositions,
  getStateAtX,
  INDIAN_STATES,
  NATIONAL_RAIL_END_X,
  NATIONAL_RAIL_START_X,
  OCEAN_START_Z,
  SongSpec,
  StateId,
} from './indiaStates';
import { isOutsidePeninsulaCoast } from './peninsulaMap';
import { getPrimaryLanguageForState, WORLD_INDIA_POPULATION_LABEL } from './indiaSystemsData';
import { buildKashmirCity, BuiltCityRefs } from './models/cityBuilder';
import {
  buildConstructionSitesSystem,
  BuiltConstructionSitesSystem,
  ConstructionProgressSave,
  getConstructionSites,
  loadConstructionSave,
  MaterialKind,
  saveConstructionSave,
  STAGE_COST,
  STAGE_LABELS,
} from './models/constructionSites';
import { createGoldenBellMesh } from './models/environment';
import { buildHeroStreetKit, HeroStreetSystem } from './models/heroStreetKit';
import {
  findNearestPhysicalDoor,
  PhysicalDoorRef,
  stepPhysicalDoors,
} from './models/hingedDoors';
import { buildIndiaStatesWorld, BuiltStatesRefs } from './models/indiaStatesBuilder';
import { buildBuildingInterior, INTERIOR_ORIGIN_Y, InteriorSceneRef } from './models/interiors';
import {
  NearbyLiftInfo,
  StreamedInteriorManager,
} from './models/streamedInteriors';
import {
  buildMansionEstate,
  BuiltMansionEstate,
  EstateHorse,
} from './models/mansionEstate';
import { createPlowTruck, PlowTruckRig } from './models/plowTruck';
import { buildStreetDetailsSystem, StreetLifeSystem } from './models/streetDetails';
import {
  getCatalogItemsForShopKind,
  WalkInShopRef,
} from './models/walkInShopBuilder';
import {
  buildCoastalWorld,
  buildJungleWildlife,
  buildRescueCrowdGroup,
  buildSkyCelestials,
  buildTollPlazas,
  CoastalWorldSystem,
  JungleWildlifeSystem,
  SkyCelestials,
  TollPlazaSystem,
} from './models/worldFeatures';
import {
  DEFAULT_KEYBINDS,
  KeybindAction,
  KeybindMap,
  loadKeybinds,
  saveKeybinds,
} from './keybinds';
import { SmartTvAudioEngine } from './smartTvAudio';
import {
  AirtelDthPackId,
  TOTAL_SMART_TV_CHANNELS,
  getSmartTvChannelById,
  getSmartTvChannels,
  isChannelInPack,
  renderSmartTvFrame,
} from './smartTvCatalog';
import { CockpitInteriorRig } from './models/vehicleInterior';
import {
  CharacterRig,
  createPersonCharacter,
  createRoadVehicle,
  GenericVehicleRig,
  getVehicleCollisionRadius,
  getVehicleDisplayName,
} from './models/vehicles';
import { modelAssetCache } from './rendering/modelAssetCache';
import { mergeStaticByMaterial } from './rendering/staticMeshMerger';
import { createGameTextures, GameTextures } from './textures';
import { CrowdPersonRef } from './models/crowdHumans';
import {
  BoardableTransitCraft,
  createBoardableTransitCraft,
} from './models/boardableTransit';
import { WalkableTerminalRef } from './models/travelTerminals';
import {
  computeTicketQuote,
  formatCalendarDate,
  formatClock12h,
  formatClock24h,
  fromAbsoluteGameMinutes,
  generatePnr,
  getSeatsForMode,
  getTerminalForState,
  loadTravelSave,
  persistTravelSave,
  toAbsoluteGameMinutes,
  TravelMode,
  TravelTicket,
} from './travelTypes';
import {
  AABB,
  aabbToObb,
  applyCollisionImpulse,
  bodyToObb,
  createRigidBody,
  FIXED_DT,
  FixedTimestepLoop,
  getVehiclePhysicsProps,
  HUMAN_CAPSULE_RADIUS,
  HUMAN_DEFAULT_MASS,
  integrateRigidBody,
  OBB,
  ObstacleSpatialGrid,
  raycastAabb2D,
  resolveCapsulePair,
  resolveCircleVsAabbs,
  resolveCircleVsObb,
  resolveObbSatMtv,
  RigidBodyState,
} from './physics/deterministicPhysics';
import { PhysicsWorkerBridge } from './physics/physicsWorkerBridge';
import {
  CameraSpringState,
  createCameraSpring,
  createVehicleDynamicsState,
  getAirDensityAtAltitude,
  getVehiclePhysicsSpec,
  stepCameraSpring,
  stepVehicleDynamics,
  VehicleDynamicsState,
} from './physics/vehiclePhysics';
import { PerfTracker } from './perfTracker';
import { createContactShadowDisc } from './proceduralPbr';
import {
  clampRenderDistance,
  computeRenderDistanceTiers,
  DAY_NIGHT_CONFIG,
  QUALITY_PRESETS,
  QualityPresetId,
  RENDER_DISTANCE_DEFAULT,
  RenderDistanceTiers,
  TOTAL_SIMULATED_POPULATION,
  WORLD_CONFIG,
} from './worldConfig';
import { WorldSystemsEcs } from './worldSystems';
import {
  ActiveOsMode,
  BankTransaction,
  BookedRideStatus,
  CAMERA_VIEW_ORDER,
  CameraViewMode,
  ChaloBusInfo,
  DictationEntry,
  EnterableBuildingSlot,
  FlightStatus,
  GamePhase,
  getComboMultiplier,
  getNextComboThreshold,
  GpsWaypoint,
  HudSnapshot,
  loadSaveData,
  NearbyPersonInfo,
  persistSaveData,
  PlayerPosture,
  PrayerKind,
  SaveData,
  ScorePopup,
  UPGRADE_DEFS,
  UpgradeId,
  VehicleKind,
} from './types';
import { formatDistanceMeters, getNearestAddressAtPosition } from './worldAddresses';
import {
  WORLD_ITEM_TEMPLATES,
  WorldItemInstance,
  WorldItemSystem,
  WorldItemTemplateId,
} from './worldItems';

const TRAIN_TRIP_SECONDS = 330; // ~5.5 minutes real travel time Srinagar <-> Jammu!
const TRAIN_DWELL_SECONDS = 12;

const TILE_STEP = 2.4;
const MAX_SPRAY = 240;
const MAX_SMOKE = 95;
const MAX_SCARS = 32;
const MAX_FLAKES = 420;

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _colorTmp = new THREE.Color();
const _skyNight = new THREE.Color(0x03060c);
const _skyDusk = new THREE.Color(0xd96e3b);
const _bgUnderwater = new THREE.Color(0x063b52);
const _fogUnderwater = new THREE.Color(0x08465e);
const _fogDusk = new THREE.Color(0xc96a3f);
const _fogNight = new THREE.Color(0x050912);
const _fogTarget = new THREE.Color();
const _sunBase = new THREE.Color(0xffecd0);
const _sunDusk = new THREE.Color(0xff8e47);
const _sunNight = new THREE.Color(0x8bb0e8);
const _sunTarget = new THREE.Color();

interface SnowTile {
  x: number;
  z: number;
  baseY: number;
  cleared: boolean;
  isDeep: boolean;
}

interface DrivableVehicle {
  id: string;
  kind: VehicleKind;
  name: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  exteriorShell?: THREE.Group;
  cockpit?: CockpitInteriorRig;
  boundingRadius?: number;
  visualCenterY?: number;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  getDriverDoorPivot?: () => THREE.Group | undefined;
  headlightGlowLeft: THREE.Mesh;
  headlightGlowRight: THREE.Mesh;
  headlightMat?: THREE.MeshStandardMaterial;
  brakeLightMat?: THREE.MeshStandardMaterial;
  leftSignalMat?: THREE.MeshStandardMaterial;
  rightSignalMat?: THREE.MeshStandardMaterial;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  radius: number;
  wheelSpin: number;
  steerAngle: number;
  maxSpeedBase: number;
  gripBase: number;
  isTraffic: boolean;
  isAirPatrol?: boolean;
  patrolCx?: number;
  patrolCz?: number;
  patrolRadius?: number;
  patrolAlt?: number;
  patrolAngle?: number;
  mainRotor?: THREE.Group;
  tailRotor?: THREE.Group;
  riderGroup?: THREE.Group;
  driverGroup?: THREE.Group;
  routeLabel?: string;
  routeAxis?: 'x' | 'z';
  routeMin?: number;
  routeMax?: number;
  routeDir?: 1 | -1;
  aiSpeed?: number;
  isPoliceCar?: boolean;
  policeBeacons?: { red: THREE.Mesh; blue: THREE.Mesh };
  dentLevel?: number;
  accidentPauseTimer?: number;
  rigidBody?: RigidBodyState;
  dynamics?: VehicleDynamicsState;
  dispose: () => void;
}

interface PedestrianEntity {
  rig: CharacterRig;
  x: number;
  z: number;
  y?: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: 1 | -1;
  speed: number;
  walkPhase: number;
  isSoldier?: boolean;
  mass?: number;
  state?: 'walk' | 'stagger' | 'airborne' | 'downed' | 'panic' | 'call_police';
  vx?: number;
  vy?: number;
  vz?: number;
  stateTimer?: number;
  fallPitch?: number;
  tumbleYaw?: number;
  panicX?: number;
  panicZ?: number;
  animAccum?: number;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  size: number;
  gold: boolean;
  dark?: boolean;
}

interface ActivePopup {
  id: number;
  text: string;
  wx: number;
  wy: number;
  wz: number;
  color: string;
  age: number;
  duration: number;
}

interface BellEntity {
  group: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  baseY: number;
  phase: number;
  dispose: () => void;
}

export class SnowplowGameEngine {
  private container: HTMLElement;
  private onSnapshot: (snap: HudSnapshot) => void;
  private renderer: THREE.WebGLRenderer;
  private isWebGpu = false;
  private renderBackendLabel = 'WebGL2';
  private physicsWorker: PhysicsWorkerBridge | null = null;
  private isSoftwareGl: boolean;
  private isIntegratedGpu: boolean;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private textures: GameTextures;
  private audio: CozySynthAudio;

  // Lights
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;

  // World
  private layout: CityLayout;
  private cityRefs: BuiltCityRefs | null = null;
  private roadGroup: THREE.Group;
  private snowTileMesh: THREE.InstancedMesh | null = null;
  private snowTileGeo: THREE.BoxGeometry;
  private snowTileMat: THREE.MeshStandardMaterial;
  private snowTiles: SnowTile[] = [];
  private tileBuckets = new Map<string, number[]>();
  private clearedTileCount = 0;

  // Enterable Building Interior state
  private activeInterior: InteriorSceneRef | null = null;
  private insideBuilding: EnterableBuildingData | null = null;
  private nearbyBuilding: EnterableBuildingData | null = null;
  private returnOutdoorX = -8;
  private returnOutdoorZ = 0;
  private returnOutdoorYaw = 0;
  private interiorPlayerX = 0;
  private interiorPlayerY = 0;
  private interiorPlayerZ = 0;
  private currentFloor = 1;
  private savedFog: THREE.Fog | null = null;
  private savedSky: THREE.Color | null = null;
  private homeState: HomeState = loadHomeState();
  private outfit: OutfitConfig = loadOutfit();
  private nearComputer = false;
  private computerOpen = false;
  private activeOsMode: ActiveOsMode = null;
  private nearMacLaptop = false;
  private nearWindowsPc = false;
  private nearDressingRoom = false;
  private nearBookshelf = false;
  private nearChair = false;
  private nearBed = false;
  private smartTvAudio = new SmartTvAudioEngine();
  private tvOpen = false;
  private tvPoweredOn = false;
  private tvChannelId = 1;
  private tvVolume = 65;
  private tvMuted = false;
  private tvStaticTimer = 0;
  private tvOsdTimer = 0;
  private tvCanvasAccum = 0;
  private nearRemote = false;
  private holdingRemote = false;
  private nearTv = false;
  private nearHorse = false;
  private ridingHorse = false;
  private nearGardenCar = false;
  private mansionEstate: BuiltMansionEstate | null = null;
  private mainGateOpen = true;
  private nearMainGate = false;
  private nearbyHorse: EstateHorse | null = null;
  private riddenHorse: EstateHorse | null = null;
  private activeBookshelfLabel = 'Mansion Grand Study Library';
  private tvPackId: AirtelDthPackId = 'mega_vip';
  private playerPosture: PlayerPosture = 'standing';
  private sleepTimer = 0;
  private sleepPoseIdx = 0;
  private gameDay = 1;
  private seasonSnowFactor = 1.0;
  private dictationLog: DictationEntry[] = [];
  private lastDictationKey = '';
  private onOpenDressingCallback: (() => void) | null = null;
  private onOpenLibraryCallback: ((sourceLabel: string) => void) | null = null;
  private pointerDownX = 0;
  private pointerDownY = 0;
  private pointerRaycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();

  // Smooth Door-Open & Walk-In / Board Transition (no instant teleport!)
  private transitionTimer = 0;
  private transitionDuration = 0.65;
  private transitionLabel: string | null = null;
  private transitionCallback: (() => void) | null = null;
  private transitionTarget = new THREE.Vector3();

  // 1.2s Real-World Car Door Enter & Exit Sequence (with 1.5s fail-safe)
  private vehicleDoorAnim: {
    mode: 'enter' | 'exit';
    vehicle: DrivableVehicle;
    elapsed: number;
    durationSec: number;
    timeoutSec: number;
    startX: number;
    startZ: number;
    sillX: number;
    sillZ: number;
    seatX: number;
    seatZ: number;
    isBookedPickup: boolean;
  } | null = null;

  // Religious Prayer Ambience
  private currentPrayerKind: PrayerKind = 'none';
  private currentPrayerLabel = '';

  // Bank Account State (Phone & Bank Building)
  private bankBalance = 12500;
  private bankTransactions: BankTransaction[] = [
    { id: 1, label: 'Opening Balance', amount: 12500, time: '09:00' },
  ];
  private bankTxnCounter = 2;

  // Rideable Express Train (Srinagar <-> Jammu, ~5.5 min journey!)
  private trainGroup: THREE.Group | null = null;
  private trainX = SRINAGAR_STATION_X;
  private trainDir: 1 | -1 = 1;
  private trainDwell = 6;
  private trainProgress = 0;
  private trainRiding = false;
  private trainNearby = false;

  // Rideable Amusement Park
  private activeRide: 'ferris' | 'carousel' | null = null;
  private nearbyRide: 'ferris' | 'carousel' | null = null;
  private ferrisAngle = 0;
  private carouselAngle = 0;
  private bookedCounter = 1;

  // Real Chalo & Sawari Driver-Pickup Ride State (with unstuck recovery!)
  private bookedRide: {
    vehicle: DrivableVehicle;
    kind: 'taxi' | 'motorbike' | 'scooter' | 'bus' | 'matador' | 'sawari';
    driverName: string;
    phase: 'approaching' | 'waiting' | 'driving';
    pickupX: number;
    pickupZ: number;
    destX: number;
    destZ: number;
    destName: string;
    stuckTimer: number;
    lastX: number;
    lastZ: number;
    reverseTimer: number;
    yieldTimer: number;
    escapeSign: 1 | -1;
    recoveredCount: number;
    isInterstate: boolean;
  } | null = null;

  // Fastest Interstate Transport: Aeroplane Flight State
  private activeFlight: {
    fromX: number;
    toX: number;
    fromStateName: string;
    toStateName: string;
    fromAirport: string;
    toAirport: string;
    elapsed: number;
    duration: number;
    jetGroup: THREE.Group;
  } | null = null;

  // Talkable Nearby Person & Airport State
  private nearbyPerson: NearbyPersonInfo | null = null;
  private airportNearbyName: string | null = null;

  // Interactive Gym & Showroom & Skyscraper Floor State
  private gymReps = 0;
  private gymActiveExercise: string | null = null;
  private gymNearbyExercise: string | null = null;
  private gymRepTimer = 0;
  private showroomNearbyCar: string | null = null;
  private showroomNearbyKind: 'audi' | 'mercedes' | 'bmw' | null = null;
  private skyscraperFloorBase = 1;
  private stairWrapCooldown = 0;
  private indiaStatesRefs: BuiltStatesRefs | null = null;
  private ambientTalk = createAmbientTalkController();
  private activeAmbientTalk: ActiveAmbientTalk | null = null;
  private trafficAlert: { vehicleName: string; shoutText: string; language: string } | null = null;
  private trafficAlertTimer = 0;
  private hornCooldowns = new Map<string, number>();
  private talkingActive = false;
  private phoneOpen = false;
  private currentStateId = 'jk';
  private currentStateName = 'Jammu & Kashmir';
  private currentDistrictName = 'Srinagar';
  private currentStateKind: 'state' | 'ut' = 'ut';
  private currentRegion = 'North';
  private currentStateFruits: string[] = ['Kashmiri Apple', 'Saffron', 'Walnut', 'Cherry'];
  private currentStateShops: string[] = ['Pashmina Emporium', 'Dry Fruit Bazaar', 'Kahwa Stall'];
  private currentStateFood = 'Rogan Josh & Kahwa';
  private currentStateLanguage = 'Kashmiri / Urdu / Hindi';
  private currentTempC = -2;
  private currentClimateLabel = 'Heavy Snowfall';
  private classroomNearbyGrade: number | null = null;
  private classroomNearbyLabel: string | null = null;
  private classroomSeatedGrade: number | null = null;
  private currentSongId: number | null = null;
  private isSongPlaying = false;

  // Vehicles, Player Driver & Pedestrians
  private jcbRig: PlowTruckRig;
  private vehicles: DrivableVehicle[] = [];
  private activeVehicle: DrivableVehicle | null = null;
  private playerMode: 'vehicle' | 'on_foot' = 'on_foot';
  private driverRig!: CharacterRig;
  private footX = 0;
  private footZ = 0;
  private footYaw = 0;
  private footWalkPhase = 0;
  private nearbyVehicle: DrivableVehicle | null = null;
  private pedestrians: PedestrianEntity[] = [];
  private bells: BellEntity[] = [];
  private constructionSys: BuiltConstructionSitesSystem | null = null;
  private constructionSave: ConstructionProgressSave = loadConstructionSave();

  // Module 1: Deterministic fixed-timestep physics (60 Hz) & rigid-body state
  private physicsLoop = new FixedTimestepLoop(FIXED_DT, 0.05, 2);
  private footBody: RigidBodyState = createRigidBody(
    'player_on_foot',
    0,
    0.1,
    0,
    0,
    {
      mass: 74,
      restitution: 0.08,
      surfaceFriction: 0.92,
      linearDamping: 5.5,
      angularDamping: 6.0,
      halfW: 0.34,
      halfD: 0.34,
      height: 1.75,
    },
  );
  private combinedObstacles: AABB[] = [];
  private combinedObbs: OBB[] = [];
  private obstacleGrid = new ObstacleSpatialGrid(24);
  private obbGrid = new ObstacleSpatialGrid(24);
  private doorGrid = new ObstacleSpatialGrid(24);
  private obbGridBoxes: AABB[] = [];
  private doorGridBoxes: AABB[] = [];
  private gridQueryOut: number[] = [];
  private obbQueryOut: number[] = [];
  private doorQueryOut: number[] = [];
  private gridBoxScratch: AABB[] = [];
  private nearVehiclesScratch: DrivableVehicle[] = [];
  private nearPedsScratch: PedestrianEntity[] = [];
  private nearCrowdScratch: CrowdPersonRef[] = [];
  private physicsFrameCounter = 0;
  private wantedLevel = 0;
  private wantedDecayTimer = 0;
  private wantedReason: string | null = null;
  private arrestedHoldTimer = 0;
  private pendingWitnessReport: {
    witness: PedestrianEntity;
    ix: number;
    iz: number;
    severity: number;
    reason: string;
    callRemainingSec: number;
  } | null = null;
  private policeDispatchDelaySec = 0;
  private policeDispatched = false;
  private witnessAlert: string | null = null;
  private lastIncidentMs = 0;
  private lastChunkVersion = -1;
  private lastCityLoaded = false;

  // Quality, Day/Night cycle & toggleable FPS/frame-time profiler
  private perfTracker = new PerfTracker();
  private qualityPreset: QualityPresetId = 'medium';
  private renderDistance: number = RENDER_DISTANCE_DEFAULT;
  private renderTiers: RenderDistanceTiers = computeRenderDistanceTiers(RENDER_DISTANCE_DEFAULT);
  private horizonGroundPlane: THREE.Mesh;
  private timeOfDay: number = DAY_NIGHT_CONFIG.defaultHour;
  private dayNightAuto = true;
  private showPerfOverlay = false;
  private showTexelOverlay = false;
  private lastPhysicsMs = 0.4;
  private lastWorldMs = 0.3;
  private lastNpcMs = 0.3;
  private lastRenderMs = 2.0;
  private lastUiSyncMs = 0.2;
  private lastSnapshotEmitMs = 0;
  private ambientFrameCount = 0;
  private ambientDtAccum = 0;
  private ambientSlowMode = false;
  private watchdogState: Record<string, { throttleUntilMs: number; frameCount: number; lastMs: number; wasThrottled?: boolean }> = {};
  private watchdogCulprit: string | null = null;
  private watchdogCulpritMs: number | null = null;
  private simPausedByFocus = false;
  private tabHidden = false;
  private windowBlurred = false;
  private sunOffsetX = 42;
  private sunOffsetY = 62;
  private sunOffsetZ = 36;
  private shadowUpdateAccum = 2.0;
  private lastShadowSunX = 9999;
  private lastShadowSunY = 9999;
  private lastShadowSunZ = 9999;
  private lastShadowFocusX = 99999;
  private lastShadowFocusZ = 99999;
  private pedFrameCounter = 0;
  private streetVehicleSnapshots: Array<{ x: number; y: number; z: number; yaw: number; speed: number; radius: number; active: boolean }> = [];
  private isNightTime = false;
  private activeAirDensityKgM3 = 1.05;
  private activeGear = 1;
  private activeRpm = 850;
  private currentThrottle = 0;
  private currentBraking = false;
  private mirrorRefreshAccum = 0;
  private lastSnowFactor = 1.0;
  private prevPlayerVehSpeed = 0;
  private scarfPitch = 0;
  private scarfPitchVel = 0;
  private scarfRoll = 0;
  private scarfRollVel = 0;
  private handAction: 'none' | 'pickup' | 'curls' | 'pushups' | 'jacks' | 'stretch' | 'wave' | 'clap' = 'none';
  private handActionTimer = 0;
  private heldItemName: string | null = null;
  private physicalDoors: PhysicalDoorRef[] = [];
  private walkInShops: WalkInShopRef[] = [];
  private travelTerminals: WalkableTerminalRef[] = [];
  private insideTerminal: WalkableTerminalRef | null = null;
  private lastVisibleRoofTerminal: WalkableTerminalRef | null = null;
  private tickets: TravelTicket[] = [];
  private activeTicketId: string | null = null;
  private ticketPnrCounter = 1;
  private travelSaveTimer = 0;
  private parkedCraft: BoardableTransitCraft | null = null;
  private parkedCraftTerminalId: string | null = null;
  private parkedCraftMode: TravelMode | null = null;
  private boardedTransit: {
    ticketId: string;
    mode: TravelMode;
    phase: 'walk_aisle' | 'waiting_departure' | 'door_closing' | 'departing' | 'cruising' | 'arriving' | 'arrived';
    craft: BoardableTransitCraft;
    originTerm: WalkableTerminalRef;
    destTerminalName: string;
    destStateName: string;
    destCraftX: number;
    destCraftZ: number;
    destCraftYaw: number;
    startCraftX: number;
    startCraftZ: number;
    startCraftYaw: number;
    localX: number;
    localY: number;
    localZ: number;
    localYaw: number;
    seatNumber: string;
    doorCloseTimer: number;
    journeyElapsed: number;
    journeyDuration: number;
    nearSeatId: string | null;
    nearSeatIsAssigned: boolean;
  } | null = null;
  private travelActionPrompt: HudSnapshot['travelActionPrompt'] = null;
  private nearbyDoor: PhysicalDoorRef | null = null;
  private streamedInteriors = new StreamedInteriorManager();
  private combinedEnterableSlots: EnterableBuildingSlot[] = [];
  private nearbyLift: NearbyLiftInfo | null = null;
  private nearbyItem: WorldItemInstance | null = null;
  private pendingPickupItem: WorldItemInstance | null = null;
  private seededShopIds = new Set<string>();
  private insideShop: WalkInShopRef | null = null;
  private lastVisibleRoofShop: WalkInShopRef | null = null;
  private nearCounter = false;
  private shopkeeperGreeting: string | null = null;
  private shopkeeperGreetingTimer = 0;
  private shopWarning: string | null = null;
  private shopWarningTimer = 0;
  private activeShopMenu: NonNullable<HudSnapshot['activeShopMenu']> | null = null;
  private worldItemSys: WorldItemSystem;
  private shopInteriorLight: THREE.PointLight;
  private doorReachTimer = 0;
  private doorReachTarget = new THREE.Vector3();
  private toolSwingTimer = 0;
  private lastHeroLoaded = false;

  // World features: Day/Night sky bodies, FASTag toll plazas, jungle wildlife, coastal world, flashlight & scars
  private skyCelestials: SkyCelestials;
  private tollPlazas: TollPlazaSystem;
  private jungleWildlife: JungleWildlifeSystem;
  private coastalWorld: CoastalWorldSystem;
  private rescueCrowd: { group: THREE.Group; dispose: () => void } | null = null;
  private scarMesh!: THREE.InstancedMesh;
  private scarCursor = 0;
  private flashlightLight: THREE.SpotLight;
  private flashlightTarget = new THREE.Object3D();
  private flashlightOn = false;
  private isSwimming = false;
  private isUnderwater = false;
  private swimDepthY = -0.62;
  private waterExposureSec = 0;
  private waterWarning: string | null = null;
  private rescuePhase: 'none' | 'blackout' | 'recovered' = 'none';
  private rescueElapsedSec = 0;
  private rescueAudioStage = 0;
  private rescueDialogue: { speaker: string; text: string } | null = null;
  private vehicleSinking = false;
  private vehicleDamage = new Map<string, number>();
  private vehicleLastDamageMs = new Map<string, number>();
  private sorryCooldown = 0;
  private tollMessages: Array<{ id: number; title: string; body: string; time: string }> = [];
  private gpsWaypoint: GpsWaypoint | null = null;
  private gpsBeaconGroup = new THREE.Group();
  private gpsBeaconBeam!: THREE.Mesh;
  private gpsBeaconRing!: THREE.Mesh;
  private nextTollMsgId = 1;
  private keybinds: KeybindMap = loadKeybinds();

  // Module 3: ECS micro-economy, A* shoppers, traffic signal state machines & police LOS AI
  private worldSystems = new WorldSystemsEcs();
  private signalGroup = new THREE.Group();
  private trafficSignalLamps = new Map<
    string,
    {
      red: THREE.MeshBasicMaterial;
      yellow: THREE.MeshBasicMaterial;
      green: THREE.MeshBasicMaterial;
    }
  >();
  private ecsAgentGroup = new THREE.Group();
  private ecsPoliceRigs = new Map<string, CharacterRig>();
  private ecsShopperRigs = new Map<number, CharacterRig>();

  // Particle pools
  private sprayMesh: THREE.InstancedMesh;
  private sprayParticles: Particle[] = [];
  private sprayCursor = 0;

  private smokeGroup = new THREE.Group();
  private smokeSprites: THREE.Sprite[] = [];
  private smokeMats: THREE.SpriteMaterial[] = [];
  private smokeTex!: THREE.CanvasTexture;
  private smokeParticles: Particle[] = [];
  private smokeCursor = 0;
  private smokeSpawnTimer = 0;

  private flakePoints: THREE.Points;
  private flakePositions: Float32Array;
  private flakeSpeeds: Float32Array;

  // Persistent save & game state
  private save: SaveData;
  private phase: GamePhase = 'title';
  private returnPhaseFromUpgrades: GamePhase = 'playing';

  private timeLeft = 420;
  private shiftCoins = 0;
  private score = 0;
  private comboStreak = 0;
  private comboTimer = 0;
  private comboMaxTime = 3.2;
  private maxComboThisShift = 1;
  private lastComboMult = 1;
  private bellsCollected = 0;
  private lastShiftBonus = 0;
  private lastSpeedBonus = 0;
  private spotlessBonus = false;
  private spotlessAwarded = false;
  private hasMoved = false;

  // Immersive Camera & Juice
  private cameraMode: CameraViewMode = 'chase';
  private camYawOrbit = 0;
  private camPitchOrbit = 0;
  private isDraggingCam = false;
  private lastDragX = 0;
  private lastDragY = 0;
  private camPos = new THREE.Vector3(-18, 5, 0);
  private camLook = new THREE.Vector3(-8, 1.8, 0);
  private bodyPitch = 0;
  private bodyRoll = 0;
  private bodySquash = 1;
  private boostCharge = 1;
  private isBoosting = false;
  private wasBoosting = false;
  private bucketFill = 0;

  private shakeIntensity = 0;
  private titleOrbitAngle = 0.2;
  private currentBiomeLabel = 'Kashmir Snow Valley';
  private currentSpeedKmh = 0;
  private currentAltitudeM = 0;
  private popups: ActivePopup[] = [];
  private popupIdCounter = 1;
  private popupPendingCoins = 0;
  private popupFlushTimer = 0;
  private lastPluckTiles = 0;

  // Input state
  private keys = new Set<string>();
  private touchMoveX = 0;
  private touchMoveY = 0;
  private touchBoost = false;
  private isTouchDevice = false;

  // Loop & lifecycle
  private frameId = 0;
  private lastFrameTime = 0;
  private snapshotAccum = 0;
  private elapsedClock = 0;
  private disposed = false;
  private webglError: string | null = null;
  private contextLost = false;
  private pmremGenerator: THREE.PMREMGenerator | null = null;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private postPipeline: PostPipeline | null = null;
  private cc0Assets: Cc0AssetBundle | null = null;
  private cachedBarkMaterials: THREE.MeshStandardMaterial[] = [];
  private shaderRegistry: ShaderUniformHandles = createShaderUniformRegistry();
  private lodManager: WorldLodManager = new WorldLodManager();
  private spatialChunks: SpatialChunkGrid = new SpatialChunkGrid(96, 3);
  private drsFrameCount = 0;
  private drsDtAccum = 0;
  private drsPixelRatio = 1.0;
  private chunkMergeRunId = 0;
  private lastPoolPlayerX = Number.NaN;
  private lastPoolPlayerZ = Number.NaN;
  private poolTravelDirX = 1;
  private poolTravelDirZ = 0;
  private camPosSpring: CameraSpringState = createCameraSpring(-18, 5, 0);
  private camLookSpring: CameraSpringState = createCameraSpring(-8, 1.8, 0);
  private mirrorCubeRT: THREE.WebGLCubeRenderTarget | null = null;
  private mirrorCubeCam: THREE.CubeCamera | null = null;
  private streetDetails: StreetLifeSystem | null = null;
  private heroStreet: HeroStreetSystem | null = null;
  private csm: CSM | null = null;
  private csmPatchedMats = new WeakSet<THREE.Material>();
  private debugViewLock: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
  private footStepTurnSway = 0;
  private activeStreamedFoodSlotId: string | null = null;
  private lastProxyCullX = Number.NaN;
  private lastProxyCullZ = Number.NaN;
  private proxyCullFrameCount = 0;
  private readonly _camFwdScratch = new THREE.Vector3();

  /**
   * Boots directly into pure hardware-accelerated `THREE.WebGLRenderer` (WebGL2)
   * with zero WebGPU/DX12 stall overhead.
   */
  public static async create(
    container: HTMLElement,
    onSnapshot: (snap: HudSnapshot) => void,
    onLoadProgress?: (pct: number, stageLabel: string) => void,
  ): Promise<SnowplowGameEngine> {
    setWebGpuShaderMode(false);
    onLoadProgress?.(4, 'Initializing WebGL2 Engine & Lighting...');
    const engine = new SnowplowGameEngine(container, onSnapshot, true);
    onLoadProgress?.(6, 'Preloading 3D Vehicle & Character Models...');
    await modelAssetCache.preloadCoreAssets((pct, label) => {
      onLoadProgress?.(Math.round(6 + pct * 0.66), label);
    });
    if (engine.disposed) return engine;
    onLoadProgress?.(74, 'Constructing Mansion Estate & City Sectors...');
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (engine.disposed) return engine;
    await engine.finishInitialBoot(onLoadProgress);
    return engine;
  }

  constructor(
    container: HTMLElement,
    onSnapshot: (snap: HudSnapshot) => void,
    deferBoot = false,
  ) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.isWebGpu = false;
    setWebGpuShaderMode(false);
    this.save = loadSaveData();
    const travelSave = loadTravelSave();
    this.gameDay = travelSave.gameDay;
    this.timeOfDay = travelSave.timeOfDay;
    this.tickets = travelSave.tickets;
    this.activeTicketId = travelSave.activeTicketId;
    this.ticketPnrCounter = travelSave.tickets.length + 1;
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.audio = new CozySynthAudio(this.save.muted);

    const gpuProbe = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return { software: true, integrated: true };
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param) || '');
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        const software = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
        const integrated =
          software ||
          /Intel|UHD|Iris|HD Graphics|Vega|Radeon\(TM\) Graphics|Radeon Graphics|Apple M\d|Mali|Adreno/i.test(gpu);
        return { software, integrated };
      } catch {
        return { software: true, integrated: true };
      }
    })();
    this.isSoftwareGl = gpuProbe.software;
    this.isIntegratedGpu = gpuProbe.integrated;

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.qualityPreset = this.save.qualityPreset ?? 'medium';
    const initialQuality = QUALITY_PRESETS[this.qualityPreset] ?? QUALITY_PRESETS.medium;
    this.renderDistance = clampRenderDistance(
      this.save.renderDistance ?? initialQuality.defaultRenderDistance,
    );
    this.renderTiers = computeRenderDistanceTiers(this.renderDistance);
    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance',
      stencil: false,
      depth: true,
    });
    // Eliminate 23.9s synchronous gl.getProgramInfoLog() stalls on Windows DirectX/ANGLE
    this.renderer.debug.checkShaderErrors = false;
    this.renderBackendLabel = this.isSoftwareGl ? 'WebGL2 (Software)' : 'WebGL2';
    if (!this.isWebGpu) {
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = initialQuality.toneMappingExposure;
    const initDpr = Math.min(window.devicePixelRatio || 1, initialQuality.pixelRatioCap, 1.15);
    this.drsPixelRatio = initDpr;
    this.renderer.setPixelRatio(initDpr);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialQuality.shadowsEnabled;
    if (!this.isWebGpu) {
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.shadowMap.autoUpdate = false;
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    if (!this.isWebGpu) {
      this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
      this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    }
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbdd7ee);
    this.scene.fog = new THREE.Fog(0xc8def0, this.renderTiers.fogNear, this.renderTiers.fogFar);

    // Void-free distant ground skirt snapped in 100m increments north of the ocean shoreline
    const horizonGeo = new THREE.PlaneGeometry(5600, 5600);
    horizonGeo.rotateX(-Math.PI / 2);
    const horizonMat = new THREE.MeshBasicMaterial({ color: 0xbfd2e2, depthWrite: true });
    this.horizonGroundPlane = new THREE.Mesh(horizonGeo, horizonMat);
    this.horizonGroundPlane.position.set(0, -0.52, OCEAN_START_Z - 2600);
    this.horizonGroundPlane.frustumCulled = false;
    this.scene.add(this.horizonGroundPlane);
    this.scene.add(this.spatialChunks.root);

    if (!this.isWebGpu) {
      this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
      this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
      this.scene.environment = this.envRenderTarget.texture;

      // Stream real CC0 Poly Haven 1K HDRI + PBR maps asynchronously (instant RoomEnvironment fallback)
      void loadPolyHavenCc0Assets(
        this.renderer,
        this.pmremGenerator,
        this.scene,
        undefined,
        () => this.disposed,
      )
        .then((bundle) => {
          if (this.disposed) {
            bundle.dispose();
            return;
          }
          this.cc0Assets = bundle;
          this.heroStreet?.applyCc0Maps(bundle);
          if (bundle.barkNor && this.cachedBarkMaterials.length > 0) {
            for (let i = 0; i < this.cachedBarkMaterials.length; i++) {
              const mat = this.cachedBarkMaterials[i];
              mat.normalMap = bundle.barkNor;
              mat.normalScale.set(1.35, 1.35);
              mat.needsUpdate = true;
            }
          }
        })
        .catch(() => {});

      // Live CubeCamera for cockpit rear-view & side mirror reflections
      this.mirrorCubeRT = new THREE.WebGLCubeRenderTarget(128, {
        generateMipmaps: true,
        minFilter: THREE.LinearMipmapLinearFilter,
      });
      this.mirrorCubeCam = new THREE.CubeCamera(0.45, 320, this.mirrorCubeRT);
      this.scene.add(this.mirrorCubeCam);
    }

    // Immersive natural human-eye FOV (60 deg) with tight near plane for cockpit interior clarity
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.18, this.renderTiers.cameraFar);
    this.camera.position.set(-18, 5, 0);
    this.camera.lookAt(-8, 1.8, 0);

    // Post-Processing Pipeline: ONLY allocate EffectComposer on discrete GPU High/Ultra presets.
    // Integrated GPUs & Low/Medium render directly via renderer.render(scene, camera) for locked 90–120+ FPS.
    if (!this.isSoftwareGl && !this.isIntegratedGpu && (this.qualityPreset === 'high' || this.qualityPreset === 'ultra')) {
      const aoEnabled = true;
      const isUltra = this.qualityPreset === 'ultra';
      this.postPipeline = createPostPipeline(
        this.renderer,
        this.scene,
        this.camera,
        width,
        height,
        initialQuality.bloomEnabled,
        aoEnabled,
        isUltra,
      );
    }

    // Initialize solar direction from low winter afternoon hour before building lighting
    const initSolar = computeSolarPosition(new Date(), this.timeOfDay, DAY_NIGHT_CONFIG.latitudeDeg, DAY_NIGHT_CONFIG.dayOfYear);
    this.sunOffsetX = initSolar.x;
    this.sunOffsetY = Math.max(8, initSolar.y + 6);
    this.sunOffsetZ = initSolar.z;

    // Warm/cool 3-point outdoor lighting rig balanced for crisp ACESFilmic HDR range
    this.hemiLight = new THREE.HemisphereLight(0x88b8e6, 0x5c6875, 0.64);
    this.scene.add(this.hemiLight);

    const shadowsOn = !this.isSoftwareGl && initialQuality.shadowsEnabled;
    const useCsm = shadowsOn && !this.isIntegratedGpu && !this.isWebGpu && initialQuality.id === 'ultra';
    if (useCsm) {
      this.csm = new CSM({
        maxFar: Math.min(180, initialQuality.shadowFrustumHalf * 2.1),
        cascades: 2,
        mode: 'practical',
        parent: this.scene,
        shadowMapSize: Math.min(1024, initialQuality.shadowMapSize),
        lightDirection: new THREE.Vector3(-this.sunOffsetX, -this.sunOffsetY, -this.sunOffsetZ).normalize(),
        camera: this.camera,
        lightIntensity: 1.45,
        lightNear: 0.5,
        lightFar: 240,
        shadowBias: -0.00035,
      });
      this.csm.fade = true;
      for (const l of this.csm.lights) {
        l.shadow.normalBias = 0.028;
        l.shadow.radius = 1.6;
      }
    }

    this.sunLight = new THREE.DirectionalLight(0xffe6c4, this.csm ? 0 : 1.55);
    this.sunLight.position.set(this.sunOffsetX, this.sunOffsetY, this.sunOffsetZ);
    this.sunLight.castShadow = !this.csm && shadowsOn;
    this.sunLight.shadow.mapSize.width = this.isSoftwareGl ? 512 : Math.min(1024, initialQuality.shadowMapSize);
    this.sunLight.shadow.mapSize.height = this.isSoftwareGl ? 512 : Math.min(1024, initialQuality.shadowMapSize);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    const sd = Math.min(32, initialQuality.shadowFrustumHalf);
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 2.0;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xb8d8ff, 0.32);
    this.rimLight.position.set(-55, 32, -45);
    this.scene.add(this.rimLight);

    // Live GPS Waypoint 3D Sky Beacon + Ground Pulse Ring
    this.gpsBeaconBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 1.35, 58, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.28,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.gpsBeaconBeam.position.y = 29;
    this.gpsBeaconRing = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 3.0, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.gpsBeaconRing.rotation.x = -Math.PI / 2;
    this.gpsBeaconRing.position.y = 0.25;
    this.gpsBeaconGroup.add(this.gpsBeaconBeam, this.gpsBeaconRing);
    this.gpsBeaconGroup.visible = false;
    this.scene.add(this.gpsBeaconGroup);

    // Expose deterministic camera & stats hook for tools/shot.mjs visual regression captures
    (window as unknown as Record<string, unknown>).__UNRULED_DEBUG__ = {
      startGame: () => this.startGame(),
      setView: (name: 'street' | 'car_closeup' | 'interior' | 'night' | 'far_distance') => this.applyDebugView(name),
      getStats: () => this.getDebugStats(),
      restore: () => {
        this.debugViewLock = null;
        this.dayNightAuto = true;
      },
    };

    this.textures = createGameTextures(this.renderer);
    this.roadGroup = new THREE.Group();
    this.scene.add(this.roadGroup);
    this.scene.add(this.signalGroup);
    this.scene.add(this.ecsAgentGroup);

    // Crisp road snow slab geometry (height 0.22m so it sits cleanly ABOVE road asphalt with zero z-fighting!)
    this.snowTileGeo = new THREE.BoxGeometry(TILE_STEP * 1.03, 0.22, TILE_STEP * 1.03);
    this.snowTileMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: this.textures.snowMap,
      bumpMap: this.textures.snowBump,
      bumpScale: 0.035,
      normalMap: this.textures.snowNormal,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughnessMap: this.textures.snowRoughness,
      roughness: 0.86,
      metalness: 0.0,
    });

    // Pooled snow spray chunks
    const sprayGeo = new THREE.IcosahedronGeometry(0.18, 0);
    const sprayMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85, metalness: 0.05 });
    this.sprayMesh = new THREE.InstancedMesh(sprayGeo, sprayMat, MAX_SPRAY);
    this.sprayMesh.frustumCulled = false;
    for (let i = 0; i < MAX_SPRAY; i++) {
      this.sprayParticles.push({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, gold: false });
      _dummy.position.set(0, -500, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.sprayMesh.setMatrixAt(i, _dummy.matrix);
      this.sprayMesh.setColorAt(i, _colorTmp.setHex(0xf4f9ff));
    }
    this.sprayMesh.instanceMatrix.needsUpdate = true;
    if (this.sprayMesh.instanceColor) this.sprayMesh.instanceColor.needsUpdate = true;
    this.scene.add(this.sprayMesh);

    // Pooled flat 2D THREE.Sprite smoke billboards (radial alpha gradient, zero 3D geometry balls!)
    const smokeCanvas = document.createElement('canvas');
    smokeCanvas.width = 64;
    smokeCanvas.height = 64;
    const sCtx = smokeCanvas.getContext('2d');
    if (sCtx) {
      const grad = sCtx.createRadialGradient(32, 32, 3, 32, 32, 30);
      grad.addColorStop(0.0, 'rgba(255, 255, 255, 0.90)');
      grad.addColorStop(0.38, 'rgba(220, 226, 234, 0.58)');
      grad.addColorStop(0.72, 'rgba(148, 163, 184, 0.22)');
      grad.addColorStop(1.0, 'rgba(148, 163, 184, 0.0)');
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 64, 64);
    }
    this.smokeTex = new THREE.CanvasTexture(smokeCanvas);
    this.smokeTex.colorSpace = THREE.SRGBColorSpace;
    const smokePoolCount = Math.min(MAX_SMOKE, 36);
    for (let i = 0; i < smokePoolCount; i++) {
      this.smokeParticles.push({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, gold: false, dark: false });
      const sMat = new THREE.SpriteMaterial({
        map: this.smokeTex,
        color: 0xd8dde3,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      });
      const sprite = new THREE.Sprite(sMat);
      sprite.visible = false;
      sprite.renderOrder = 6;
      this.smokeMats.push(sMat);
      this.smokeSprites.push(sprite);
      this.smokeGroup.add(sprite);
    }
    this.scene.add(this.smokeGroup);

    // Falling snowfield surrounding the player smoothly
    this.flakePositions = new Float32Array(MAX_FLAKES * 3);
    this.flakeSpeeds = new Float32Array(MAX_FLAKES);
    for (let i = 0; i < MAX_FLAKES; i++) {
      this.flakePositions[i * 3] = (Math.random() - 0.5) * 90;
      this.flakePositions[i * 3 + 1] = Math.random() * 28;
      this.flakePositions[i * 3 + 2] = (Math.random() - 0.5) * 90;
      this.flakeSpeeds[i] = 1.2 + Math.random() * 1.6;
    }
    const flakeGeo = new THREE.BufferGeometry();
    flakeGeo.setAttribute('position', new THREE.BufferAttribute(this.flakePositions, 3));
    const flakeMat = new THREE.PointsMaterial({
      map: this.textures.particleSoft,
      color: 0xffffff,
      size: 0.34,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.flakePoints = new THREE.Points(flakeGeo, flakeMat);
    this.flakePoints.frustumCulled = false;
    this.scene.add(this.flakePoints);

    // Hero Yellow JCB & On-Foot Player Character
    this.jcbRig = createPlowTruck(this.textures);
    this.jcbRig.updateUpgrades(this.save.upgrades);

    // Day/Night sky bodies (Sun ONLY in day; Moon & Stars ONLY at night)
    this.skyCelestials = buildSkyCelestials();
    this.scene.add(this.skyCelestials.group);

    // Interstate FASTag Toll Plazas, Jungle Wildlife & Coastal Islands/Fence/Pier/Helipad
    this.tollPlazas = buildTollPlazas();
    this.scene.add(this.tollPlazas.group);
    this.jungleWildlife = buildJungleWildlife();
    this.scene.add(this.jungleWildlife.group);
    this.coastalWorld = buildCoastalWorld(OCEAN_START_Z);
    this.scene.add(this.coastalWorld.group);
    // Single pooled InstancedMesh for impact scars (1 draw call total, zero runtime allocations on crash)
    const scarGeo = new THREE.CircleGeometry(0.45, 8);
    const scarMat = new THREE.MeshBasicMaterial({
      color: 0x1c1917,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
      side: THREE.FrontSide,
    });
    this.scarMesh = new THREE.InstancedMesh(scarGeo, scarMat, MAX_SCARS);
    this.scarMesh.frustumCulled = false;
    for (let i = 0; i < MAX_SCARS; i++) {
      _dummy.position.set(0, -500, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.scarMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.scarMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.scarMesh);

    // Real 3D Phone Flashlight SpotLight cone
    this.flashlightLight = new THREE.SpotLight(0xfff6dd, 0, 58, Math.PI * 0.24, 0.45, 1.3);
    this.flashlightLight.castShadow = false;
    this.scene.add(this.flashlightLight);
    this.scene.add(this.flashlightTarget);
    this.flashlightLight.target = this.flashlightTarget;

    this.worldItemSys = new WorldItemSystem(this.scene);
    this.shopInteriorLight = new THREE.PointLight(0xfff1d6, 0, 26, 1.35);
    this.scene.add(this.shopInteriorLight);

    this.layout = getCityLayout(this.save.highestStage);
    // Boot off-main-thread Rapier3D Wasm physics & crowd AI Web Worker (automatic synchronous fallback on error)
    this.physicsWorker = new PhysicsWorkerBridge(
      () => new Worker(new URL('./physics/physics.worker.ts', import.meta.url), { type: 'module' }),
      WORLD_BOUNDS,
      this.layout.lakes.map((lk) => ({
        minX: lk.cx - lk.w * 0.5,
        maxX: lk.cx + lk.w * 0.5,
        minZ: lk.cz - lk.d * 0.5,
        maxZ: lk.cz + lk.d * 0.5,
      })),
      OCEAN_START_Z,
    );

    if (!deferBoot) {
      void this.finishInitialBoot();
    }
  }

  private async finishInitialBoot(onLoadProgress?: (pct: number, stageLabel: string) => void): Promise<void> {
    if (this.disposed) return;

    this.driverRig = createPersonCharacter(0xd99b1e, 0x1c2228, this.textures, true);
    this.driverRig.root.visible = false;
    this.applyOutfit(this.outfit);
    this.scene.add(this.driverRig.root);

    this.buildExpressTrain();
    // Clear any legacy saved outdoor player spawn keys so game ALWAYS boots inside the upgraded 5x villa
    try {
      window.localStorage.removeItem('unruled_player_pos');
      window.localStorage.removeItem('player_spawn_pos');
    } catch {
      // ignore storage errors
    }

    onLoadProgress?.(82, 'Spawning Vehicles & Furnished Interiors...');
    this.loadStage(this.save.highestStage, false);
    if (this.disposed) return;

    // Spawn player directly inside Floor 1 Grand Foyer of the real open-world Mansion Estate (zero teleportation!)
    this.footX = MANSION_ESTATE.spawnX;
    this.footZ = MANSION_ESTATE.spawnZ;
    this.footYaw = MANSION_ESTATE.spawnYaw;
    this.footBody.x = this.footX;
    this.footBody.z = this.footZ;
    this.footBody.yaw = this.footYaw;
    this.footBody.y = this.sampleGroundHeight(this.footX, this.footZ);
    this.footBody.vx = 0;
    this.footBody.vy = 0;
    this.footBody.vz = 0;
    this.footBody.grounded = true;
    this.driverRig.root.position.set(this.footX, this.footBody.y, this.footZ);
    this.driverRig.root.rotation.set(0, this.footYaw, 0);
    this.camYawOrbit = 0;
    this.camPos.set(MANSION_ESTATE.spawnX + 3.2, 2.8, MANSION_ESTATE.spawnZ + 5.8);

    onLoadProgress?.(94, 'Compiling WebGL Shaders & Chunk Meshes...');
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
    if (this.disposed) return;

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    window.addEventListener('focus', this.handleFocus);
    document.addEventListener('visibilitychange', this.handleVisibilityChange);

    this.emitSnapshot();
    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
    onLoadProgress?.(100, 'Welcome to Unruled · Srinagar');
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private resetAccumulatedTimers(): void {
    this.ambientDtAccum = 0;
    this.smokeSpawnTimer = 0;
    this.shadowUpdateAccum = 0;
    this.mirrorRefreshAccum = 0;
    this.drsDtAccum = 0;
    this.drsFrameCount = 0;
  }

  private runWatched(name: string, fn: () => void, isRender = false): number {
    const now = performance.now();
    let st = this.watchdogState[name];
    if (!st) {
      st = { throttleUntilMs: 0, frameCount: 0, lastMs: 0, wasThrottled: false };
      this.watchdogState[name] = st;
    }
    if (!isRender && now < st.throttleUntilMs) {
      st.wasThrottled = true;
      st.frameCount++;
      if (st.frameCount % 15 !== 0) return 0;
    } else if (st.wasThrottled) {
      // Discard accumulated timers when exiting a 5s throttle window so recovery never spikes again
      st.wasThrottled = false;
      this.resetAccumulatedTimers();
    }
    const t0 = now;
    fn();
    const elapsed = performance.now() - t0;
    st.lastMs = elapsed;
    if (!isRender && elapsed > 40) {
      console.warn(`[SLOW_SUBSYSTEM] ${name}: ${elapsed.toFixed(1)} ms`);
      st.throttleUntilMs = performance.now() + 5000;
      st.wasThrottled = true;
      st.frameCount = 0;
      this.watchdogCulprit = name;
      this.watchdogCulpritMs = elapsed;
    }
    return elapsed;
  }

  private recordWatchdogDuration(name: string, elapsedMs: number): void {
    const now = performance.now();
    let st = this.watchdogState[name];
    if (!st) {
      st = { throttleUntilMs: 0, frameCount: 0, lastMs: 0, wasThrottled: false };
      this.watchdogState[name] = st;
    }
    if (st.wasThrottled && now >= st.throttleUntilMs) {
      st.wasThrottled = false;
      this.resetAccumulatedTimers();
    }
    st.lastMs = elapsedMs;
    if (elapsedMs > 40) {
      console.warn(`[SLOW_SUBSYSTEM] ${name}: ${elapsedMs.toFixed(1)} ms`);
      st.throttleUntilMs = now + 5000;
      st.wasThrottled = true;
      st.frameCount = 0;
      this.watchdogCulprit = name;
      this.watchdogCulpritMs = elapsedMs;
    }
  }

  private getActiveWatchdogCulprit(nowMs: number): string | null {
    if (!this.watchdogCulprit) return null;
    const st = this.watchdogState[this.watchdogCulprit];
    if (st && nowMs < st.throttleUntilMs) return this.watchdogCulprit;
    for (const key in this.watchdogState) {
      if (nowMs < this.watchdogState[key].throttleUntilMs) {
        this.watchdogCulprit = key;
        this.watchdogCulpritMs = this.watchdogState[key].lastMs;
        return key;
      }
    }
    this.watchdogCulprit = null;
    this.watchdogCulpritMs = null;
    return null;
  }

  private getActiveWatchdogCulpritMs(nowMs: number): number | null {
    const name = this.getActiveWatchdogCulprit(nowMs);
    if (!name) return null;
    return this.watchdogCulpritMs ?? this.watchdogState[name]?.lastMs ?? null;
  }

  private innerWatchedAccumMs = 0;

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    // Pause simulation automatically when tab is hidden or window is blurred
    if (this.simPausedByFocus || document.hidden) {
      this.lastFrameTime = now;
      this.scheduleNextFrame();
      return;
    }
    const rawDt = Math.max(0.0005, Math.min(0.05, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    // Staggered GLB swap queue: at most 1 model clone/attachment per 10 frames
    modelAssetCache.flushSwapQueue();

    const frameStartMs = now;
    let renderMs = 0;
    let uiSyncMs = 0;

    if (!this.contextLost) {
      const q = QUALITY_PRESETS[this.qualityPreset] ?? QUALITY_PRESETS.medium;
      // Deterministic fixed-timestep physics loop (dt = 1/60s, maxSubSteps = 2)
      // Pause world simulation (NOT the render loop!) while the in-game computer desktop UI is open
      if (!this.computerOpen) {
        this.innerWatchedAccumMs = 0;
        const physSt = this.watchdogState.physicsStep;
        const skipPhysStep = physSt && now < physSt.throttleUntilMs && (++physSt.frameCount % 15 !== 0);
        let clampedStepDt = rawDt;
        if (!skipPhysStep) {
          const physStart = performance.now();
          const stepRes = this.physicsLoop.step(rawDt, (fixedDt) => {
            this.elapsedClock += fixedDt;
            this.updateSimulation(fixedDt);
          });
          clampedStepDt = stepRes.clampedDt;
          const physSelfMs = Math.max(0, performance.now() - physStart - this.innerWatchedAccumMs);
          this.lastPhysicsMs = Math.max(0, performance.now() - physStart - this.lastNpcMs - this.lastWorldMs);
          this.recordWatchdogDuration('physicsStep', physSelfMs);
        }
        this.snapshotAccum += clampedStepDt;

        // Run ambient non-essential world loops ONCE per frame (auto-throttle every 12 frames if > 4ms)
        this.ambientFrameCount++;
        this.ambientDtAccum += clampedStepDt;
        const shouldRunAmbient = !this.ambientSlowMode || this.ambientFrameCount % 12 === 0;
        if (shouldRunAmbient) {
          const wStart = performance.now();
          const ambDt = Math.min(0.25, this.ambientDtAccum);
          this.ambientDtAccum = 0;
          this.updateAmbientWorldOncePerFrame(ambDt);
          const wElapsed = performance.now() - wStart;
          this.lastWorldMs = wElapsed;
          this.ambientSlowMode = wElapsed > 4.0;
        }

        if (q.id === 'high' || q.id === 'ultra') {
          this.updateLiveMirrorReflections(clampedStepDt);
        }
      } else {
        this.snapshotAccum += Math.min(rawDt, 0.1);
      }

      if (!this.insideBuilding) {
        const focusNow = this.getPlayerFocus();
        const snapX = Math.round(focusNow.x / 100) * 100;
        const snapZ = Math.min(OCEAN_START_Z - 2600, Math.round(focusNow.z / 100) * 100);
        if (this.horizonGroundPlane.position.x !== snapX || this.horizonGroundPlane.position.z !== snapZ) {
          this.horizonGroundPlane.position.set(snapX, -0.52, snapZ);
        }
        if (this.renderer.shadowMap.enabled) {
          this.shadowUpdateAccum += rawDt;
          const movedSq =
            (focusNow.x - this.lastShadowFocusX) * (focusNow.x - this.lastShadowFocusX) +
            (focusNow.z - this.lastShadowFocusZ) * (focusNow.z - this.lastShadowFocusZ);
          const sunShiftSq =
            (this.sunOffsetX - this.lastShadowSunX) * (this.sunOffsetX - this.lastShadowSunX) +
            (this.sunOffsetY - this.lastShadowSunY) * (this.sunOffsetY - this.lastShadowSunY) +
            (this.sunOffsetZ - this.lastShadowSunZ) * (this.sunOffsetZ - this.lastShadowSunZ);
          if (this.shadowUpdateAccum >= 2.0 || movedSq >= 256 || sunShiftSq >= 4.0) {
            this.shadowUpdateAccum = 0;
            this.lastShadowFocusX = focusNow.x;
            this.lastShadowFocusZ = focusNow.z;
            this.lastShadowSunX = this.sunOffsetX;
            this.lastShadowSunY = this.sunOffsetY;
            this.lastShadowSunZ = this.sunOffsetZ;
            if (this.csm) {
              this.csm.update();
            } else {
              this.sunLight.target.position.set(focusNow.x, 0, focusNow.z);
              this.sunLight.position.set(
                focusNow.x + this.sunOffsetX,
                this.sunOffsetY,
                focusNow.z + this.sunOffsetZ,
              );
              this.sunLight.target.updateMatrixWorld();
            }
            this.renderer.shadowMap.needsUpdate = true;
          }
        }
      }

      renderMs = this.runWatched(
        'rendererRender',
        () => {
          if (this.postPipeline && !this.isSoftwareGl && !this.isIntegratedGpu && !this.insideBuilding && (q.id === 'high' || q.id === 'ultra')) {
            const aoEnabled = q.id === 'high' || q.id === 'ultra';
            this.postPipeline.setQuality(q.bloomEnabled, aoEnabled, q.id === 'ultra');
            const speedNorm =
              this.playerMode === 'vehicle' && this.activeVehicle
                ? Math.min(1, Math.abs(this.activeVehicle.speed) / 48)
                : 0;
            this.postPipeline.setSpeedRatio(speedNorm);
            this.postPipeline.render();
          } else {
            this.renderer.render(this.scene, this.camera);
          }
        },
        true,
      );
      this.lastRenderMs = renderMs;

      // Rolling 30-frame Auto Dynamic Resolution Scaling (never exceeds 1.15 DPR)
      if (!this.isSoftwareGl && !this.computerOpen) {
        this.drsFrameCount++;
        this.drsDtAccum += rawDt;
        if (this.drsFrameCount >= 30) {
          const avgFps = this.drsFrameCount / Math.max(0.001, this.drsDtAccum);
          this.drsFrameCount = 0;
          this.drsDtAccum = 0;
          const maxDpr = Math.min(window.devicePixelRatio || 1, q.pixelRatioCap, 1.15);
          const nextRatio = avgFps < 35 ? 0.8 : avgFps > 52 ? maxDpr : Math.min(maxDpr, this.drsPixelRatio);
          if (Math.abs(nextRatio - this.drsPixelRatio) > 0.01) {
            this.drsPixelRatio = nextRatio;
            this.renderer.setPixelRatio(nextRatio);
            this.postPipeline?.setSize(
              Math.max(1, this.container.clientWidth),
              Math.max(1, this.container.clientHeight),
            );
          }
        }
      }
    } else {
      this.snapshotAccum += Math.min(rawDt, 0.1);
    }

    // Strict React HUD / telemetry throttle: max ~5.5 updates per second (every 180ms)
    if (this.snapshotAccum >= 0.18 && now - this.lastSnapshotEmitMs >= 180) {
      this.snapshotAccum = 0;
      const uiStart = performance.now();
      this.emitSnapshot(false);
      uiSyncMs = performance.now() - uiStart;
      this.lastUiSyncMs = uiSyncMs;
    }

    this.perfTracker.recordFrame(
      performance.now() - frameStartMs,
      this.lastPhysicsMs,
      this.lastWorldMs,
      this.lastNpcMs,
      this.lastRenderMs,
      this.lastUiSyncMs,
    );

    this.scheduleNextFrame();
  };

  private updateAmbientWorldOncePerFrame(dt: number): void {
    this.updateAnimals(dt);
    this.updatePetsAndBirds(dt);
    this.updateAirplanesAndSports(dt);
    this.updateAmusementPark(dt);
    this.updatePrayerAmbience();
    this.constructionSys?.update(dt);
    if (!this.insideBuilding) {
      const focus = this.getPlayerFocus();
      const actSpd = this.playerMode === 'on_foot' ? this.currentSpeedKmh / 3.6 : Math.abs(this.activeVehicle?.speed ?? 0);
      this.jungleWildlife.update(dt, this.elapsedClock, focus.x, focus.z, actSpd);
      this.coastalWorld.update(this.elapsedClock);
      this.tollPlazas.update(
        dt,
        focus.x,
        focus.z,
        this.playerMode === 'vehicle',
        actSpd,
        (plaza) => {
          const charged = Math.min(plaza.fee, Math.max(0, this.bankBalance));
          this.bankBalance = Math.max(0, this.bankBalance - plaza.fee);
          const hh = Math.floor(this.timeOfDay).toString().padStart(2, '0');
          const mm = Math.floor((this.timeOfDay % 1) * 60).toString().padStart(2, '0');
          const timeStr = `${hh}:${mm}`;
          this.bankTransactions.unshift({
            id: Date.now(),
            label: `FASTag Toll: ${plaza.name}`,
            amount: -plaza.fee,
            time: timeStr,
          });
          if (this.bankTransactions.length > 10) this.bankTransactions.pop();
          this.tollMessages.unshift({
            id: this.nextTollMsgId++,
            title: `FASTag Alert · ₹${charged} Paid`,
            body: `Deducted ₹${plaza.fee} at ${plaza.name}. Avl Bal: ₹${this.bankBalance.toLocaleString('en-IN')}. Safe journey!`,
            time: timeStr,
          });
          if (this.tollMessages.length > 8) this.tollMessages.pop();
          this.audio.playPhonePing();
          this.emitSnapshot(false);
        },
      );
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.kind === 'concrete_mixer') {
        let drum = v.root.userData.mixerDrum as THREE.Object3D | null | undefined;
        if (drum === undefined) {
          drum = v.bodyPivot.getObjectByName('mixer_drum') ?? null;
          v.root.userData.mixerDrum = drum;
        }
        if (drum) drum.rotation.x += dt * (Math.abs(v.speed) > 0.5 ? 2.4 : 0.7);
      }
    }
  }

  private getPlayerFocus(): { x: number; z: number; yaw: number } {
    if (this.boardedTransit) {
      const b = this.boardedTransit;
      b.craft.localToWorld(b.localX, b.localY, b.localZ, _vec3A);
      return { x: _vec3A.x, z: _vec3A.z, yaw: b.craft.group.rotation.y + b.localYaw };
    }
    if (this.insideBuilding) {
      return { x: this.interiorPlayerX, z: this.interiorPlayerZ, yaw: this.footYaw };
    }
    if (this.playerMode === 'on_foot') {
      return { x: this.footX, z: this.footZ, yaw: this.footYaw };
    }
    const v = this.activeVehicle;
    return v ? { x: v.x, z: v.z, yaw: v.yaw } : { x: 0, z: 0, yaw: 0 };
  }

  private updateSimulation(dt: number): void {
    this.refreshCombinedObstacles();
    stepPhysicalDoors(this.physicalDoors, dt);
    const focusNow = this.getPlayerFocus();
    this.worldItemSys.step(
      dt,
      focusNow.x,
      focusNow.z,
      (wx, wz) => this.sampleGroundHeight(wx, wz, 0.04),
      (wx, wz, r) => this.resolveCollisions(wx, wz, r),
    );
    this.updateWalkInShops(dt);
    this.updateTravelSystem(dt);
    this.updateWaterAndBoats(dt);
    this.updateExpressTrain(dt);
    this.updateSmoke(dt);
    this.updateSpray(dt);
    this.updateBells(dt);
    const crowdElapsed = this.runWatched('crowdUpdate', () => {
      this.updatePedestrians(dt);
      this.updateWorldSystems(dt);
    });
    const trafficElapsed = this.runWatched('vehicleTrafficUpdate', () => {
      this.updateTrafficVehicles(dt);
      this.updateBookedRide(dt);
    });
    this.innerWatchedAccumMs += crowdElapsed + trafficElapsed;
    this.lastNpcMs = crowdElapsed + trafficElapsed;
    if (this.physicsWorker?.isReady()) {
      const wsElapsed = this.runWatched('workerSync', () => {
        const avIdx = this.activeVehicle ? this.vehicles.indexOf(this.activeVehicle) : -1;
        const steerIn = (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) - (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0);
        this.physicsWorker?.sendStepInput(
          dt,
          this.footX,
          this.footBody.y,
          this.footZ,
          this.footBody.vx,
          this.footBody.vy,
          this.footBody.vz,
          avIdx,
          this.currentThrottle,
          steerIn,
          this.isBoosting,
          this.currentAltitudeM,
          this.lastSnowFactor > 0.3 ? 0.65 : 0.92,
          0, // never visually tilt/warp vehicles on dent
          this.activeVehicle?.x,
          this.activeVehicle?.y,
          this.activeVehicle?.z,
          this.activeVehicle?.yaw,
          this.activeVehicle?.speed,
        );
      });
      this.innerWatchedAccumMs += wsElapsed;
    }
    if (this.trafficAlertTimer > 0) {
      this.trafficAlertTimer -= dt;
      if (this.trafficAlertTimer <= 0) {
        this.trafficAlertTimer = 0;
        this.trafficAlert = null;
      }
    }
    this.hornCooldowns.forEach((val, key) => {
      const next = val - dt;
      if (next <= 0) this.hornCooldowns.delete(key);
      else this.hornCooldowns.set(key, next);
    });
    if (this.driverRig.mouth) {
      if (this.talkingActive || this.trafficAlertTimer > 2.2) {
        const openAmt = 0.65 + Math.abs(Math.sin(this.elapsedClock * 13.5)) * 1.45;
        this.driverRig.mouth.scale.set(1.0 + (openAmt - 1) * 0.14, openAmt, 1);
      } else {
        this.driverRig.mouth.scale.set(1, 1, 1);
      }
    }
    this.jcbRig.beaconGroup.rotation.y += dt * 5.4;

    if (this.activeInterior) {
      if (this.activeInterior.fireLight) {
        this.activeInterior.fireLight.intensity = 3.4 + Math.sin(this.elapsedClock * 9.5) * 0.6;
      }
      this.activeInterior.updateInteriorLive?.(this.elapsedClock);
      // Alive breathing, arm gestures & talking lip motion for humans inside buildings!
      for (let i = 0; i < this.activeInterior.npcMeshes.length; i++) {
        const npc = this.activeInterior.npcMeshes[i];
        const baseY = (npc.userData.baseScaleY as number | undefined) ?? npc.scale.y;
        if (npc.userData.baseScaleY === undefined) npc.userData.baseScaleY = baseY;
        npc.scale.y = baseY * (1 + Math.sin(this.elapsedClock * 2.2 + i * 1.1) * 0.015);
        const lArm = npc.userData.leftArm as THREE.Object3D | undefined;
        const rArm = npc.userData.rightArm as THREE.Object3D | undefined;
        const mouth = npc.userData.mouthMesh as THREE.Object3D | undefined;
        const nearPlayer = Math.hypot(npc.position.x - this.interiorPlayerX, npc.position.z - this.interiorPlayerZ) < 6.5;
        if (lArm && rArm) {
          lArm.rotation.x = nearPlayer ? -0.35 + Math.sin(this.elapsedClock * 3.8 + i) * 0.22 : Math.sin(this.elapsedClock * 1.4 + i) * 0.08;
          rArm.rotation.x = nearPlayer ? -0.45 + Math.cos(this.elapsedClock * 3.4 + i) * 0.2 : -Math.sin(this.elapsedClock * 1.4 + i) * 0.08;
        }
        if (mouth) {
          mouth.scale.y = nearPlayer || i % 3 === 0 ? 0.7 + Math.abs(Math.sin(this.elapsedClock * 11.5 + i)) * 1.8 : 1.0;
        }
      }
      // Slow turntable rotation on Luxury Car Showroom plinths!
      for (const sc of this.activeInterior.showroomCars) {
        sc.pivot.rotation.y += dt * 0.45;
      }
    }

    const focus = this.getPlayerFocus();
    this.updateFlight(dt);
    // Drive custom water, snow sparkle/melt, wet road puddle/neon, night windows, and car-paint shaders
    const weatherWetness = Math.max(
      0.15,
      Math.min(0.92, (1 - this.seasonSnowFactor) * 0.45 + (this.seasonSnowFactor > 0.1 && this.seasonSnowFactor < 0.95 ? 0.55 : 0.22)),
    );
    const nightAmt = this.isNightTime
      ? 1.0
      : this.timeOfDay >= 17.5 && this.timeOfDay < 19.2
        ? (this.timeOfDay - 17.5) / 1.7
        : this.timeOfDay >= 4.8 && this.timeOfDay < 6.5
          ? 1 - (this.timeOfDay - 4.8) / 1.7
          : 0;
    const windStrength = 0.8 + 0.55 * Math.sin(this.elapsedClock * 0.22) + (this.seasonSnowFactor > 0.4 ? 0.35 : 0);
    this.shaderRegistry.update(
      this.elapsedClock,
      weatherWetness,
      this.seasonSnowFactor,
      this.sunLight.position,
      nightAmt,
      windStrength,
    );

    // Update district-adaptive ambient audio & acoustic reverb zone (outdoor/interior/tunnel/bridge)
    const reverbZone: 'outdoor' | 'interior' | 'tunnel' | 'bridge' = this.insideBuilding
      ? 'interior'
      : this.isOnBridge(focus.x, focus.z)
        ? 'bridge'
        : Math.abs(focus.x - 1250) < 38 && Math.abs(focus.z) < 12
          ? 'tunnel'
          : 'outdoor';
    const crowdFactor =
      this.timeOfDay < 5 || this.timeOfDay >= 23
        ? 0.22
        : this.timeOfDay >= 8 && this.timeOfDay <= 20
          ? 1.0
          : 0.6;
    const audioElapsed = this.runWatched('audioUpdate', () => {
      this.audio.updateAmbientLandscape(
        dt,
        `${this.currentStateKind} ${this.currentDistrictName}`,
        this.timeOfDay,
        crowdFactor,
        reverbZone,
      );
    });
    this.innerWatchedAccumMs += audioElapsed;

    // Update street life: morning valley mist, streetlight night pools, snow footprints & cold exhaust plumes
    if (this.streetDetails && !this.insideBuilding) {
      const pSpeed = this.playerMode === 'on_foot' ? this.currentSpeedKmh / 3.6 : Math.abs(this.activeVehicle?.speed ?? 0);
      const snaps = this.streetVehicleSnapshots;
      snaps.length = this.vehicles.length;
      for (let i = 0; i < this.vehicles.length; i++) {
        const v = this.vehicles[i];
        let s = snaps[i];
        if (!s) {
          s = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, radius: 1, active: false };
          snaps[i] = s;
        }
        s.x = v.x;
        s.y = v.y;
        s.z = v.z;
        s.yaw = v.yaw;
        s.speed = v.speed;
        s.radius = v.radius;
        s.active = v === this.activeVehicle || Math.abs(v.aiSpeed ?? 0) > 0.5;
      }
      this.streetDetails.update(
        dt,
        this.elapsedClock,
        this.timeOfDay,
        nightAmt,
        this.lastSnowFactor,
        weatherWetness,
        this.currentTempC,
        focus.x,
        focus.z,
        this.playerMode === 'on_foot' ? this.footYaw : (this.activeVehicle?.yaw ?? 0),
        this.playerMode === 'on_foot' && this.isOnRealSnow(focus.x, focus.z),
        pSpeed,
        snaps,
      );
    }
    if (this.heroStreet && !this.insideBuilding) {
      this.heroStreet.update(dt, this.elapsedClock, nightAmt, this.lastSnowFactor);
    }

    if (!this.insideBuilding) {
      const chunkElapsed = this.runWatched('worldChunkStreaming', () => {
        this.spatialChunks.update(focus.x, focus.z, this.renderTiers.tier4SmallClutter);
        this.lodManager.update(this.camera, this.renderTiers, performance.now());
      });
      this.innerWatchedAccumMs += chunkElapsed;
      this.updateRescueSequence(dt);
    }
    // Phone / handheld Flashlight spotlight tracking player forward view (modulate intensity only — never toggle visible!)
    if ((this.flashlightOn || this.worldItemSys.isToolFlashlightOn()) && !this.computerOpen) {
      const fYaw = this.playerMode === 'on_foot' ? this.footYaw : (this.activeVehicle?.yaw ?? 0);
      const fx = Math.sin(fYaw);
      const fz = Math.cos(fYaw);
      const fy = this.insideBuilding ? INTERIOR_ORIGIN_Y + this.interiorPlayerY + 1.45 : (this.playerMode === 'on_foot' ? this.footBody.y + 1.45 : (this.activeVehicle?.y ?? 0) + 1.6);
      this.flashlightLight.position.set(focus.x + fx * 0.35, fy, focus.z + fz * 0.35);
      this.flashlightTarget.position.set(focus.x + fx * 22, fy - 1.2, focus.z + fz * 22);
      this.flashlightLight.intensity = this.isNightTime ? 22.0 : 8.5;
    } else {
      this.flashlightLight.intensity = 0;
    }
    if (this.sorryCooldown > 0) this.sorryCooldown = Math.max(0, this.sorryCooldown - dt);
    if (this.indiaStatesRefs) {
      const activeSpd = this.playerMode === 'on_foot' ? this.currentSpeedKmh / 3.6 : Math.abs(this.activeVehicle?.speed ?? 0);
      const qNow = QUALITY_PRESETS[this.qualityPreset];
      const npcCull = Math.min(WORLD_CONFIG.npcActiveRadius, this.renderTiers.tier3DynamicActor);
      this.camera.getWorldDirection(this._camFwdScratch);
      const camLen = Math.hypot(this._camFwdScratch.x, this._camFwdScratch.z) || 1;
      const camFwdX = this._camFwdScratch.x / camLen;
      const camFwdZ = this._camFwdScratch.z / camLen;
      this.indiaStatesRefs.updateStreaming(focus.x, focus.z, dt, this.elapsedClock, this.timeOfDay, activeSpd, npcCull, qNow.maxActivePeds, camFwdX, camFwdZ);
      if (!this.insideBuilding) {
        this.streamedInteriors.update(
          dt,
          focus.x,
          this.footBody.y,
          focus.z,
          this.playerMode === 'on_foot' ? this.footBody : undefined,
          (bName, fl) => {
            this.audio.playPhonePing();
            this.spawnPopup(`${bName} · Floor ${fl === 1 ? 'G' : fl}`, focus.x, this.footBody.y + 2.2, focus.z, '#38bdf8');
          },
        );
        this.syncStreamedFoodItems();
        this.updateEnterableProxyCulling(focus.x, focus.z);
      }
      if (this.phase !== 'playing' || Boolean(this.insideBuilding)) {
        if (this.activeAmbientTalk !== null) {
          this.ambientTalk.stop();
          this.activeAmbientTalk = null;
        }
      } else {
        this.activeAmbientTalk = this.ambientTalk.update(
          focus.x,
          focus.z,
          dt,
          this.audio.isMuted(),
          this.indiaStatesRefs.dialoguePairs,
        );
        if (this.activeAmbientTalk) {
          const dKey = `${this.activeAmbientTalk.speaker}:${this.activeAmbientTalk.text}`;
          if (dKey !== this.lastDictationKey) {
            this.lastDictationKey = dKey;
            const hh = Math.floor(this.timeOfDay).toString().padStart(2, '0');
            const mm = Math.floor((this.timeOfDay % 1) * 60).toString().padStart(2, '0');
            this.dictationLog = [
              {
                id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                speaker: this.activeAmbientTalk.speaker,
                listener: this.activeAmbientTalk.listener,
                text: this.activeAmbientTalk.text,
                english: this.activeAmbientTalk.english,
                languageLabel: this.activeAmbientTalk.languageLabel,
                topic: this.activeAmbientTalk.topic,
                distanceM: this.activeAmbientTalk.distanceM,
                timeLabel: `${hh}:${mm}`,
              },
              ...this.dictationLog,
            ].slice(0, 40);
          }
        }
      }
    }
    if (this.gpsWaypoint && this.phase === 'playing') {
      const pulse = 0.5 + 0.5 * Math.sin(this.elapsedClock * 4.2);
      this.gpsBeaconGroup.visible = !this.insideBuilding;
      this.gpsBeaconGroup.position.set(this.gpsWaypoint.x, 0, this.gpsWaypoint.z);
      const beamMat = this.gpsBeaconBeam.material as THREE.MeshBasicMaterial;
      beamMat.opacity = 0.18 + pulse * 0.2;
      const ringScale = 0.85 + pulse * 0.55;
      this.gpsBeaconRing.scale.set(ringScale, ringScale, 1);
      (this.gpsBeaconRing.material as THREE.MeshBasicMaterial).opacity = 0.45 + (1 - pulse) * 0.4;

      if (!this.insideBuilding) {
        const distToGoal = Math.hypot(this.gpsWaypoint.x - focus.x, this.gpsWaypoint.z - focus.z);
        if (distToGoal < 14) {
          const arrived = this.gpsWaypoint;
          this.gpsWaypoint = null;
          this.gpsBeaconGroup.visible = false;
          this.audio.playPhonePing();
          this.spawnPopup(
            arrived.buildingNo ? `Arrived: ${arrived.name} (${arrived.buildingNo})` : `Arrived: ${arrived.name}`,
            focus.x,
            3.0,
            focus.z,
            '#4ade80',
          );
          this.emitSnapshot();
        }
      }
    }
    if (!this.insideBuilding) {
      this.updateBiomeAtmosphere(dt, focus.x);
      this.updateFallingSnow(dt, focus.x, focus.z);
      if (this.mansionEstate) {
        this.mansionEstate.setGateOpen(this.mainGateOpen, dt);
        this.mansionEstate.updateFans(dt);
        this.mansionEstate.updateHorses(dt, this.elapsedClock, this.riddenHorse);
        const nearMansionTv =
          Math.hypot(focus.x - MANSION_ESTATE.houseCx, focus.z - MANSION_ESTATE.houseCz) < 46;
        if (this.tvPoweredOn && nearMansionTv) {
          this.tvStaticTimer = Math.max(0, this.tvStaticTimer - dt);
          this.tvOsdTimer = Math.max(0, this.tvOsdTimer - dt);
          this.tvCanvasAccum += dt;
          if (this.tvCanvasAccum >= 0.066) {
            this.tvCanvasAccum = 0;
            this.drawSmartTvNow();
          }
        }
      }
    } else {
      this.updateNearbyPersonIndoor();
    }

    if (this.phase === 'title') {
      // Orbit smoothly inside Mansion Courtyard & Grand Entrance facing the open-world villa & 5 supercars
      this.titleOrbitAngle += dt * 0.14;
      const sx = MANSION_ESTATE.spawnX;
      const sz = MANSION_ESTATE.spawnZ + 14;
      this.camera.position.set(
        sx - Math.cos(this.titleOrbitAngle) * 14.5,
        5.2 + Math.sin(this.elapsedClock * 0.3) * 0.4,
        sz + Math.sin(this.titleOrbitAngle) * 11.5,
      );
      this.camera.lookAt(MANSION_ESTATE.houseCx, 2.6, MANSION_ESTATE.houseCz);
      this.audio.updateContinuous(false, 0, 0, false);
      return;
    }

    if (this.phase !== 'playing') {
      this.audio.updateContinuous(false, 0, 0, false);
      this.updateImmersiveCamera(dt);
      this.updatePopups(dt);
      return;
    }

    // Open-world free roam: timer counts down quietly for speed bonus without interrupting exploration!
    if (!this.insideBuilding && this.timeLeft > 0) {
      this.timeLeft = Math.max(0, this.timeLeft - dt);
    }

    // Keep streak/combo permanently disabled per player preference
    this.comboStreak = 0;
    this.comboTimer = 0;
    this.lastComboMult = 1;

    // Editable heading-relative controls (supports custom keybinds + Arrow keys!)
    let throttle = 0;
    let steer = 0;
    if (this.keys.has(this.keybinds.forward) || this.keys.has('ArrowUp')) throttle += 1;
    if (this.keys.has(this.keybinds.backward) || this.keys.has('ArrowDown')) throttle -= 1;
    if (this.keys.has(this.keybinds.left) || this.keys.has('ArrowLeft')) steer += 1; // +yaw turns left
    if (this.keys.has(this.keybinds.right) || this.keys.has('ArrowRight')) steer -= 1; // -yaw turns right
    if (Math.hypot(this.touchMoveX, this.touchMoveY) > 0.12) {
      throttle = -this.touchMoveY;
      steer = -this.touchMoveX;
    }
    if (Math.abs(throttle) > 0.05 || Math.abs(steer) > 0.05) this.hasMoved = true;

    const wantsSprint =
      this.keys.has(this.keybinds.sprint) || this.keys.has('ShiftRight') || this.touchBoost;
    const wantsBoost =
      (this.keys.has(this.keybinds.jumpBoost) || wantsSprint) &&
      throttle > 0.1;

    let audioSnowContact = 0;
    let audioSpeedRatio = 0;

    // 1.2s Real-World Car Door Enter/Exit Sequence (1.5s hard timeout fail-safe)
    if (this.vehicleDoorAnim) {
      const anim = this.vehicleDoorAnim;
      anim.elapsed += dt;
      const v = anim.vehicle;
      const doorPivot = v.getDriverDoorPivot?.();
      const tNorm = Math.min(1, anim.elapsed / anim.durationSec);
      const isTwoWheeler = v.kind === 'motorbike' || v.kind === 'scooter' || v.kind === 'helicopter';

      if (anim.mode === 'enter') {
        if (tNorm < 0.28) {
          const u = tNorm / 0.28;
          this.footX = THREE.MathUtils.lerp(anim.startX, anim.sillX, u);
          this.footZ = THREE.MathUtils.lerp(anim.startZ, anim.sillZ, u);
          this.footYaw = Math.atan2(v.x - this.footX, v.z - this.footZ);
          this.driverRig.root.position.set(this.footX, this.sampleGroundHeight(this.footX, this.footZ), this.footZ);
          this.driverRig.root.rotation.set(0, this.footYaw, 0);
          this.driverRig.root.visible = this.isChaseCamera();
          this.driverRig.updateAnimation?.(dt, 2.2, false, false);
        } else if (tNorm < 0.56) {
          const u = (tNorm - 0.28) / 0.28;
          const reach = Math.sin(u * Math.PI);
          if (doorPivot && !isTwoWheeler) {
            doorPivot.rotation.y = THREE.MathUtils.lerp(0, -0.96, u);
          }
          this.footYaw = Math.atan2(v.x - anim.sillX, v.z - anim.sillZ);
          this.driverRig.root.position.set(anim.sillX, this.sampleGroundHeight(anim.sillX, anim.sillZ), anim.sillZ);
          this.driverRig.root.rotation.set(0, this.footYaw, 0);
          this.driverRig.root.visible = this.isChaseCamera();
          this.setRigPose(this.driverRig, 'rightArm', -1.22 * reach, 0, -0.1 * reach);
          this.setRigPose(this.driverRig, 'rightForearm', -0.38 * reach, 0, 0);
          this.setRigPose(this.driverRig, 'leftArm', 0, 0, 0);
          this.setRigPose(this.driverRig, 'leftLeg', 0, 0, 0);
          this.setRigPose(this.driverRig, 'rightLeg', 0, 0, 0);
          this.driverRig.updateAnimation?.(dt, 0, false, true);
        } else if (tNorm < 0.84) {
          const u = (tNorm - 0.56) / 0.28;
          if (doorPivot && !isTwoWheeler) doorPivot.rotation.y = -0.96;
          this.footX = THREE.MathUtils.lerp(anim.sillX, anim.seatX, u);
          this.footZ = THREE.MathUtils.lerp(anim.sillZ, anim.seatZ, u);
          this.driverRig.root.position.set(this.footX, v.y + 0.35, this.footZ);
          this.driverRig.root.rotation.set(0, v.yaw, 0);
          this.driverRig.root.visible = this.isChaseCamera() && (isTwoWheeler || u < 0.65);
          this.setRigPose(this.driverRig, 'leftLeg', -1.1 * u, 0, 0);
          this.setRigPose(this.driverRig, 'rightLeg', -1.1 * u, 0, 0);
          this.setRigPose(this.driverRig, 'leftArm', -0.65 * u, 0, 0);
          this.setRigPose(this.driverRig, 'rightArm', -0.65 * u, 0, 0);
          this.driverRig.updateAnimation?.(dt, 0, false, true);
        } else {
          const u = (tNorm - 0.84) / 0.16;
          if (doorPivot && !isTwoWheeler) {
            doorPivot.rotation.y = THREE.MathUtils.lerp(-0.96, 0, u);
          }
          if (!isTwoWheeler) this.driverRig.root.visible = false;
        }
        this.camLook.lerp(_vec3A.set(v.x, v.y + 1.0, v.z), Math.min(1, dt * 8));
        this.camera.lookAt(this.camLook);
        if (tNorm >= 1 || anim.elapsed >= anim.timeoutSec) {
          if (doorPivot) doorPivot.rotation.y = 0;
          this.vehicleDoorAnim = null;
          this.transitionLabel = null;
          this.finishVehicleEnter(v, anim.isBookedPickup);
        }
        this.audio.updateContinuous(false, 0, 0, false);
        this.updatePopups(dt);
        return;
      } else {
        // Exit sequence: open door -> step out to safe sill -> close door
        v.speed = 0;
        if (tNorm < 0.32) {
          const u = tNorm / 0.32;
          if (doorPivot && !isTwoWheeler) {
            doorPivot.rotation.y = THREE.MathUtils.lerp(0, -0.96, u);
          }
          this.driverRig.root.visible = false;
        } else if (tNorm < 0.72) {
          const u = (tNorm - 0.32) / 0.4;
          if (doorPivot && !isTwoWheeler) doorPivot.rotation.y = -0.96;
          this.footX = THREE.MathUtils.lerp(anim.seatX, anim.sillX, u);
          this.footZ = THREE.MathUtils.lerp(anim.seatZ, anim.sillZ, u);
          const gy = this.sampleGroundHeight(this.footX, this.footZ);
          this.driverRig.root.position.set(this.footX, gy, this.footZ);
          this.driverRig.root.rotation.set(0, v.yaw, 0);
          this.driverRig.root.visible = this.isChaseCamera();
          this.setRigPose(this.driverRig, 'leftArm', 0, 0, 0);
          this.setRigPose(this.driverRig, 'rightArm', 0, 0, 0);
          this.setRigPose(this.driverRig, 'leftLeg', 0, 0, 0);
          this.setRigPose(this.driverRig, 'rightLeg', 0, 0, 0);
          this.driverRig.updateAnimation?.(dt, 1.4, false, false);
        } else {
          const u = (tNorm - 0.72) / 0.28;
          if (doorPivot && !isTwoWheeler) {
            doorPivot.rotation.y = THREE.MathUtils.lerp(-0.96, 0, u);
          }
          this.driverRig.root.visible = this.isChaseCamera();
          this.driverRig.updateAnimation?.(dt, 0, false, false);
        }
        this.camLook.lerp(_vec3A.set(v.x, v.y + 1.0, v.z), Math.min(1, dt * 8));
        this.camera.lookAt(this.camLook);
        if (tNorm >= 1 || anim.elapsed >= anim.timeoutSec) {
          if (doorPivot) doorPivot.rotation.y = 0;
          this.vehicleDoorAnim = null;
          this.transitionLabel = null;
          this.finishVehicleExit(v, anim.sillX, anim.sillZ);
        }
        this.audio.updateContinuous(false, 0, 0, false);
        this.updatePopups(dt);
        return;
      }
    }

    // Smooth Door-Open & Walk-In / Boarding transition (no instant teleport!)
    if (this.transitionTimer > 0) {
      this.transitionTimer = Math.max(0, this.transitionTimer - dt);
      this.camLook.lerp(this.transitionTarget, Math.min(1, dt * 8));
      this.camera.lookAt(this.camLook);
      if (this.playerMode === 'on_foot' && !this.insideBuilding) {
        this.footX = THREE.MathUtils.lerp(this.footX, this.transitionTarget.x, Math.min(1, dt * 3.5));
        this.footZ = THREE.MathUtils.lerp(this.footZ, this.transitionTarget.z, Math.min(1, dt * 3.5));
        this.driverRig.root.position.set(this.footX, 0.1, this.footZ);
      }
      if (this.transitionTimer === 0 && this.transitionCallback) {
        const cb = this.transitionCallback;
        this.transitionCallback = null;
        this.transitionLabel = null;
        cb();
      }
      this.audio.updateContinuous(false, 0, 0, false);
      this.updatePopups(dt);
      return;
    }

    // Walkable Boarded Airplane / Train / Bus cabin state
    if (this.boardedTransit) {
      this.stepBoardedTransit(dt, throttle, steer, wantsBoost);
      this.audio.updateContinuous(false, 0, 0, false);
      this.updatePopups(dt);
      this.updateImmersiveCamera(dt);
      return;
    }

    // Train riding state
    if (this.trainRiding) {
      this.audio.tickTrainChug(dt, this.trainDwell <= 0);
      this.currentSpeedKmh = this.trainDwell > 0 ? 0 : 126;
      this.updateImmersiveCamera(dt);
      this.updatePopups(dt);
      return;
    }

    // Amusement park ride state
    if (this.activeRide) {
      this.currentSpeedKmh = this.activeRide === 'ferris' ? 8 : 14;
      this.updateImmersiveCamera(dt);
      this.updatePopups(dt);
      return;
    }

    if (this.insideBuilding && this.activeInterior) {
      this.stairWrapCooldown = Math.max(0, this.stairWrapCooldown - dt);

      // Detect nearby Gym workout stations, Showroom cars & Classroom Sit-to-Learn desk
      this.gymNearbyExercise = null;
      for (const st of this.activeInterior.gymStations) {
        if (Math.hypot(st.x - this.interiorPlayerX, st.z - this.interiorPlayerZ) < 3.0) {
          this.gymNearbyExercise = st.name;
          break;
        }
      }
      this.showroomNearbyCar = null;
      this.showroomNearbyKind = null;
      for (const sc of this.activeInterior.showroomCars) {
        if (Math.hypot(sc.x - this.interiorPlayerX, sc.z - this.interiorPlayerZ) < 5.2) {
          this.showroomNearbyCar = sc.name;
          this.showroomNearbyKind = sc.kind;
          break;
        }
      }
      this.classroomNearbyGrade = null;
      this.classroomNearbyLabel = null;
      if (this.activeInterior.classroomSeatZone) {
        const cz = this.activeInterior.classroomSeatZone;
        if (Math.hypot(cz.x - this.interiorPlayerX, cz.z - this.interiorPlayerZ) < 3.6) {
          this.classroomNearbyGrade = cz.grade;
          this.classroomNearbyLabel = cz.label;
        }
      }
      const activeFloor: 1 | 2 = this.interiorPlayerY > this.activeInterior.floorHeight * 0.55 ? 2 : 1;
      const onGroundFloor = activeFloor === 1;
      const macZ = this.activeInterior.macZone;
      this.nearMacLaptop = Boolean(onGroundFloor && macZ && Math.hypot(macZ.x - this.interiorPlayerX, macZ.z - this.interiorPlayerZ) <= macZ.radius);
      const winZ = this.activeInterior.windowsPcZone;
      this.nearWindowsPc = Boolean(onGroundFloor && winZ && Math.hypot(winZ.x - this.interiorPlayerX, winZ.z - this.interiorPlayerZ) <= winZ.radius);
      const dressZ = this.activeInterior.dressingZone;
      this.nearDressingRoom = Boolean(onGroundFloor && dressZ && Math.hypot(dressZ.x - this.interiorPlayerX, dressZ.z - this.interiorPlayerZ) <= dressZ.radius);
      const bookZ = this.activeInterior.bookshelfZone;
      this.nearBookshelf = Boolean(onGroundFloor && bookZ && Math.hypot(bookZ.x - this.interiorPlayerX, bookZ.z - this.interiorPlayerZ) <= bookZ.radius);
      const chairZ = activeFloor === 2 ? this.activeInterior.upperChairZone : this.activeInterior.chairZone;
      this.nearChair = Boolean(chairZ && Math.hypot(chairZ.x - this.interiorPlayerX, chairZ.z - this.interiorPlayerZ) <= chairZ.radius);
      const bedZ = activeFloor === 2 ? this.activeInterior.upperBedZone : this.activeInterior.bedZone;
      this.nearBed = Boolean(bedZ && Math.hypot(bedZ.x - this.interiorPlayerX, bedZ.z - this.interiorPlayerZ) <= bedZ.radius);

      this.nearRemote = Boolean(
        this.activeInterior.remoteZone?.some(
          (rz) => (!rz.floor || rz.floor === activeFloor) && Math.hypot(rz.x - this.interiorPlayerX, rz.z - this.interiorPlayerZ) <= rz.radius,
        ),
      );
      this.nearTv = Boolean(
        this.activeInterior.tvZones?.some(
          (tz) => (!tz.floor || tz.floor === activeFloor) && Math.hypot(tz.x - this.interiorPlayerX, tz.z - this.interiorPlayerZ) <= tz.radius,
        ),
      );
      const hPos = this.activeInterior.horsePos;
      this.nearHorse = Boolean(
        onGroundFloor &&
          hPos &&
          Math.hypot(hPos.x - this.interiorPlayerX, hPos.z - this.interiorPlayerZ) <= 3.8,
      );
      const gCar = this.activeInterior.gardenCarZone;
      this.nearGardenCar = Boolean(
        onGroundFloor &&
          gCar &&
          Math.hypot(gCar.x - this.interiorPlayerX, gCar.z - this.interiorPlayerZ) <= gCar.radius,
      );

      this.nearComputer = this.nearMacLaptop || this.nearWindowsPc;

      // Live Smart TV canvas redraw (~15 FPS ONLY when inside the house and powered ON; 0 FPS cost otherwise!)
      if (this.insideBuilding.kind === 'house' && this.tvPoweredOn && this.activeInterior.smartTvCtx && this.activeInterior.smartTvTex) {
        this.tvStaticTimer = Math.max(0, this.tvStaticTimer - dt);
        this.tvOsdTimer = Math.max(0, this.tvOsdTimer - dt);
        this.tvCanvasAccum += dt;
        if (this.tvCanvasAccum >= 0.066) {
          this.tvCanvasAccum = 0;
          this.drawSmartTvNow();
        }
      }

      // Riding the estate horse inside the 10× garden meadow
      if (this.ridingHorse && hPos) {
        this.interiorPlayerX = hPos.x;
        this.interiorPlayerZ = hPos.z;
        this.interiorPlayerY = 0;
        this.footYaw = hPos.yaw;
        this.driverRig.root.position.set(hPos.x, INTERIOR_ORIGIN_Y + 1.62, hPos.z);
        this.driverRig.root.rotation.set(0, hPos.yaw, 0);
        this.driverRig.leftLeg.rotation.x = -0.92;
        this.driverRig.rightLeg.rotation.x = -0.92;
        this.driverRig.leftArm.rotation.x = -0.55;
        this.driverRig.rightArm.rotation.x = -0.55;
        this.driverRig.root.visible = this.isChaseCamera();
        this.updateImmersiveCamera(dt);
        this.updatePopups(dt);
        return;
      }

      // Lying on bed with natural automatic sleeping posture cycling (Ground & Floor 2 Master Suite!)
      if (this.playerPosture === 'lying' && bedZ) {
        if (Math.abs(throttle) > 0.25 || Math.abs(steer) > 0.25) {
          this.standUpFromPosture();
        } else {
          this.sleepTimer += dt;
          if (this.sleepTimer >= 5.5) {
            this.sleepTimer = 0;
            this.sleepPoseIdx = (this.sleepPoseIdx + 1) % 3;
          }
          const breath = Math.sin(this.elapsedClock * 1.45) * 0.03;
          const targetRoll = this.sleepPoseIdx === 0 ? 0 : this.sleepPoseIdx === 1 ? -0.92 : 0.92;
          this.driverRig.root.position.set(bedZ.lieX, INTERIOR_ORIGIN_Y + bedZ.lieY + breath, bedZ.lieZ + 0.55);
          this.driverRig.root.rotation.set(-Math.PI * 0.48, bedZ.yaw, THREE.MathUtils.damp(this.driverRig.root.rotation.z, targetRoll, 2.6, dt));
          this.driverRig.leftLeg.rotation.x = this.sleepPoseIdx === 0 ? 0.06 : -0.35;
          this.driverRig.rightLeg.rotation.x = this.sleepPoseIdx === 0 ? 0.04 : -0.2;
          this.driverRig.leftArm.rotation.x = this.sleepPoseIdx === 1 ? -0.8 : -0.15;
          this.driverRig.rightArm.rotation.x = this.sleepPoseIdx === 2 ? -0.8 : -0.12;
          this.driverRig.head.rotation.x = 0.08;
          this.driverRig.root.visible = this.isChaseCamera();
          this.updateImmersiveCamera(dt);
          this.updatePopups(dt);
          return;
        }
      }

      // Sitting on sofa or reading chair (Ground & Floor 2 Sky Lounge facing the OLED Smart TV!)
      if (this.playerPosture === 'sitting' && chairZ) {
        if (Math.abs(throttle) > 0.25 || Math.abs(steer) > 0.25) {
          this.standUpFromPosture();
        } else {
          const seatBaseY = activeFloor === 2 ? this.activeInterior.floorHeight - 0.12 : -0.12;
          this.driverRig.leftLeg.rotation.x = -1.32;
          this.driverRig.rightLeg.rotation.x = -1.32;
          this.driverRig.leftArm.rotation.x = -0.5;
          this.driverRig.rightArm.rotation.x = this.phoneOpen || this.holdingRemote ? -1.35 : -0.45;
          this.driverRig.head.rotation.x = this.phoneOpen ? 0.34 : 0.02;
          if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen;
          this.driverRig.root.position.set(chairZ.seatX, INTERIOR_ORIGIN_Y + seatBaseY, chairZ.seatZ);
          this.driverRig.root.rotation.set(0, chairZ.yaw, 0);
          this.driverRig.root.visible = this.isChaseCamera();
          this.updateImmersiveCamera(dt);
          this.updatePopups(dt);
          return;
        }
      }

      this.driverRig.root.rotation.x = 0;
      this.driverRig.root.rotation.z = 0;

      // Seated at classroom desk learning Classes 1st–12th real syllabus!
      if (this.classroomSeatedGrade !== null) {
        this.driverRig.leftLeg.rotation.x = -1.3;
        this.driverRig.rightLeg.rotation.x = -1.3;
        this.driverRig.leftArm.rotation.x = -0.6;
        this.driverRig.rightArm.rotation.x = this.phoneOpen ? -1.42 : -0.6;
        this.driverRig.head.rotation.x = this.phoneOpen ? 0.34 : 0;
        if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen;
        this.driverRig.root.position.set(this.interiorPlayerX, INTERIOR_ORIGIN_Y - 0.36, this.interiorPlayerZ);
        this.driverRig.root.rotation.y = Math.PI;
        this.driverRig.root.visible = this.isChaseCamera();
        this.updateImmersiveCamera(dt);
        this.updatePopups(dt);
        return;
      }

      // Active Gym Exercise workout animation + rep counting!
      if (this.gymActiveExercise) {
        this.gymRepTimer += dt;
        const repCycle = Math.sin(this.elapsedClock * 4.5);
        this.driverRig.leftArm.rotation.x = -1.2 + repCycle * 0.75;
        this.driverRig.rightArm.rotation.x = -1.2 + repCycle * 0.75;
        this.driverRig.leftLeg.rotation.x = this.gymActiveExercise === 'Treadmill Run' ? repCycle * 0.65 : 0;
        this.driverRig.rightLeg.rotation.x = this.gymActiveExercise === 'Treadmill Run' ? -repCycle * 0.65 : 0;
        this.driverRig.root.position.set(this.interiorPlayerX, INTERIOR_ORIGIN_Y + Math.abs(repCycle) * 0.06, this.interiorPlayerZ);
        if (this.gymRepTimer >= 1.35) {
          this.gymRepTimer = 0;
          this.gymReps++;
          this.audio.playPhonePing();
        }
        this.driverRig.root.visible = this.isChaseCamera();
        this.updateImmersiveCamera(dt);
        this.updatePopups(dt);
        return;
      }

      // Walking inside a furnished multi-floor 3D building interior!
      const walkSpeed = wantsBoost ? 8.2 : 4.8;
      this.isBoosting = false;
      this.footYaw += steer * 2.8 * dt;
      let indoorMoveSpeed = 0;
      if (Math.abs(throttle) > 0.05) {
        const fwdX = Math.sin(this.footYaw);
        const fwdZ = Math.cos(this.footYaw);
        const dirMult = throttle > 0 ? 1 : 0.6;
        indoorMoveSpeed = walkSpeed * Math.abs(throttle) * dirMult;
        const nx = this.interiorPlayerX + fwdX * walkSpeed * throttle * dirMult * dt;
        const nz = this.interiorPlayerZ + fwdZ * walkSpeed * throttle * dirMult * dt;
        const clampedX = THREE.MathUtils.clamp(nx, -this.activeInterior.halfW, this.activeInterior.halfW);
        const clampedZ = THREE.MathUtils.clamp(nz, -this.activeInterior.halfD, this.activeInterior.halfD);
        // Floor-aware solid collision against interior walls, balcony railings & furniture!
        const curFloor: 1 | 2 = this.interiorPlayerY > this.activeInterior.floorHeight * 0.55 ? 2 : 1;
        const floorBoxes = this.activeInterior.obstacleBoxes.filter((b) => !b.floor || b.floor === curFloor);
        const intCol =
          floorBoxes.length > 0
            ? resolveCircleVsAabbs(clampedX, clampedZ, 0.42, floorBoxes)
            : { x: clampedX, z: clampedZ, hit: false };
        this.interiorPlayerX = THREE.MathUtils.clamp(intCol.x, -this.activeInterior.halfW, this.activeInterior.halfW);
        this.interiorPlayerZ = THREE.MathUtils.clamp(intCol.z, -this.activeInterior.halfD, this.activeInterior.halfD);

        this.footWalkPhase += dt * (wantsBoost ? 13 : 8.5);
        if (!this.driverRig.usesGlbRig) {
          const swing = Math.sin(this.footWalkPhase) * 0.55;
          this.driverRig.leftLeg.rotation.x = swing;
          this.driverRig.rightLeg.rotation.x = -swing;
          this.driverRig.leftArm.rotation.x = -swing * 0.75;
          this.driverRig.rightArm.rotation.x = swing * 0.75;
        }
        const onBathTile = this.insideBuilding.kind === 'house' && curFloor === 1 && this.interiorPlayerX > 18 && this.interiorPlayerZ < -14;
        this.audio.playFootstep(onBathTile ? 'tile' : 'wood', wantsBoost);
      } else if (!this.driverRig.usesGlbRig) {
        this.driverRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.leftLeg.rotation.x, 0, 12, dt);
        this.driverRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.rightLeg.rotation.x, 0, 12, dt);
        this.driverRig.leftArm.rotation.x = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.x, 0, 12, dt);
        this.driverRig.rightArm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.x, 0, 12, dt);
      }

      // Update GLB/procedural character rig walk/run/idle animations indoors (prevents T-pose sliding!)
      this.driverRig.updateAnimation?.(dt, indoorMoveSpeed, this.talkingActive);

      // True Physical Step-by-Step Staircase Elevation (strict floor check prevents F1->F2 auto-teleports!)
      let targetY = 0;
      let onRamp = false;
      for (const ramp of this.activeInterior.ramps) {
        if (
          this.interiorPlayerX >= ramp.minX &&
          this.interiorPlayerX <= ramp.maxX &&
          this.interiorPlayerZ >= ramp.minZ &&
          this.interiorPlayerZ <= ramp.maxZ
        ) {
          const t =
            ramp.axis === 'x'
              ? (this.interiorPlayerX - ramp.minX) / Math.max(0.01, ramp.maxX - ramp.minX)
              : (this.interiorPlayerZ - ramp.minZ) / Math.max(0.01, ramp.maxZ - ramp.minZ);
          const candidateY = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, THREE.MathUtils.clamp(t, 0, 1));
          if (Math.abs(this.interiorPlayerY - candidateY) <= 1.35) {
            targetY = candidateY;
            onRamp = true;
            break;
          }
        }
      }
      if (!onRamp && this.activeInterior.totalFloors >= 2 && this.interiorPlayerY >= this.activeInterior.floorHeight * 0.68) {
        if (this.activeInterior.upperFloorZones && this.activeInterior.upperFloorZones.length > 0) {
          for (const uz of this.activeInterior.upperFloorZones) {
            if (
              this.interiorPlayerX >= uz.minX &&
              this.interiorPlayerX <= uz.maxX &&
              this.interiorPlayerZ >= uz.minZ &&
              this.interiorPlayerZ <= uz.maxZ
            ) {
              targetY = this.activeInterior.floorHeight;
              break;
            }
          }
        } else if (this.interiorPlayerZ < -this.activeInterior.halfD * 0.45) {
          targetY = this.activeInterior.floorHeight;
        }
      }
      // Smooth physical climbing rate matching human step speed
      this.interiorPlayerY = THREE.MathUtils.damp(this.interiorPlayerY, targetY, 12, dt);

      // Inside 20–54 floor skyscrapers, walking past top landing climbs smoothly to the next floor!
      if (
        this.insideBuilding.kind === 'skyscraper' &&
        this.activeInterior.stairTopZone &&
        this.stairWrapCooldown <= 0 &&
        this.interiorPlayerY > this.activeInterior.floorHeight * 0.9
      ) {
        const tz = this.activeInterior.stairTopZone;
        if (
          this.interiorPlayerX >= tz.minX &&
          this.interiorPlayerX <= tz.maxX &&
          this.interiorPlayerZ <= tz.maxZ &&
          this.skyscraperFloorBase < this.activeInterior.totalFloors
        ) {
          this.stairWrapCooldown = 1.8;
          this.skyscraperFloorBase++;
          this.interiorPlayerY = 0;
          this.interiorPlayerZ = 5.2;
          this.spawnPopup(`Floor ${this.skyscraperFloorBase} / ${this.activeInterior.totalFloors}`, 0, 3, 0, '#38bdf8');
        }
      }

      if (this.activeInterior.totalFloors >= 3) {
        this.currentFloor = this.skyscraperFloorBase;
      } else {
        this.currentFloor = this.interiorPlayerY > this.activeInterior.floorHeight * 0.55 ? 2 : 1;
      }

      // Real 3D Phone-holding or Remote-holding arm & head tilt animation indoors!
      if (this.phoneOpen || this.holdingRemote) {
        this.driverRig.rightArm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.x, -1.38, 12, dt);
        this.driverRig.head.rotation.x = THREE.MathUtils.damp(this.driverRig.head.rotation.x, this.phoneOpen ? 0.34 : 0.08, 12, dt);
      } else {
        this.driverRig.head.rotation.x = THREE.MathUtils.damp(this.driverRig.head.rotation.x, 0, 12, dt);
      }
      if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen;

      this.driverRig.root.position.set(this.interiorPlayerX, INTERIOR_ORIGIN_Y + this.interiorPlayerY, this.interiorPlayerZ);
      this.driverRig.root.rotation.y = this.footYaw;
      this.driverRig.root.visible = this.isChaseCamera();
    } else if (this.playerMode === 'on_foot') {
      // Riding the Mansion Black or White Estate Horse freely across the Mansion Estate and entire city!
      if (!this.insideBuilding && this.riddenHorse && this.mansionEstate) {
        const h = this.riddenHorse;
        this.isSwimming = false;
        this.isUnderwater = false;
        h.yaw += steer * 2.4 * dt;
        const targetSpd = Math.abs(throttle) > 0.05 ? throttle * (wantsSprint ? 19.5 : 10.8) : 0;
        h.speed = THREE.MathUtils.damp(h.speed, targetSpd, 6.2, dt);
        const nx = THREE.MathUtils.clamp(h.x + Math.sin(h.yaw) * h.speed * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        const nz = THREE.MathUtils.clamp(h.z + Math.cos(h.yaw) * h.speed * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        if (!this.isInRealWater(nx, nz)) {
          const col = this.resolveCollisions(nx, nz, 0.85);
          h.x = col.x;
          h.z = col.z;
          if (col.hit) h.speed *= 0.25;
        } else {
          h.speed = 0;
        }
        h.y = this.sampleGroundHeight(h.x, h.z);
        this.footX = h.x;
        this.footZ = h.z;
        this.footYaw = h.yaw;
        this.footBody.x = h.x;
        this.footBody.z = h.z;
        this.footBody.y = h.y;
        this.footBody.vx = 0;
        this.footBody.vz = 0;
        this.footBody.vy = 0;
        this.footBody.grounded = true;
        this.currentSpeedKmh = Math.round(Math.abs(h.speed) * 3.6);
        this.nearHorse = false;
        this.ridingHorse = true;
        const saddleBob = Math.abs(h.speed) > 0.25 ? Math.abs(Math.sin(h.gaitPhase)) * 0.07 : 0;
        this.driverRig.root.position.set(h.x, h.y + 1.54 + saddleBob, h.z);
        this.driverRig.root.rotation.set(Math.abs(h.speed) > 0.4 ? 0.08 : 0, h.yaw, 0);
        this.setRigPose(this.driverRig, 'leftLeg', -0.88, 0, 0.12);
        this.setRigPose(this.driverRig, 'rightLeg', -0.88, 0, -0.12);
        this.setRigPose(this.driverRig, 'leftArm', -0.52, 0, 0);
        this.setRigPose(this.driverRig, 'rightArm', -0.52, 0, 0);
        this.setRigPose(this.driverRig, 'leftForearm', -0.35, 0, 0);
        this.setRigPose(this.driverRig, 'rightForearm', -0.35, 0, 0);
        this.driverRig.updateAnimation?.(dt, 0, false, true);
        if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = false;
        this.driverRig.root.visible = this.isChaseCamera();
        this.updateNearbyInteractables(h.x, h.z);
        this.updatePopups(dt);
        this.updateImmersiveCamera(dt);
        return;
      }

      // Open-world Mansion Sitting on Sofa or Lying on Master Suite Canopy Bed!
      if (!this.insideBuilding && this.playerPosture !== 'standing' && this.mansionEstate) {
        if (Math.abs(throttle) > 0.25 || Math.abs(steer) > 0.25) {
          this.standUpFromPosture();
        } else if (this.playerPosture === 'lying') {
          let activeBed = this.mansionEstate.bedZones[0];
          for (const bz of this.mansionEstate.bedZones) {
            if (Math.hypot(bz.x - this.footX, bz.z - this.footZ) <= bz.radius + 2.5) {
              activeBed = bz;
              break;
            }
          }
          if (activeBed) {
            this.sleepTimer += dt;
            if (this.sleepTimer >= 5.5) {
              this.sleepTimer = 0;
              this.sleepPoseIdx = (this.sleepPoseIdx + 1) % 3;
            }
            const breath = Math.sin(this.elapsedClock * 1.45) * 0.03;
            const targetRoll = this.sleepPoseIdx === 0 ? 0 : this.sleepPoseIdx === 1 ? -0.92 : 0.92;
            this.driverRig.root.position.set(activeBed.lieX, activeBed.lieY + breath, activeBed.lieZ + 0.45);
            this.driverRig.root.rotation.set(
              -Math.PI * 0.48,
              activeBed.yaw,
              THREE.MathUtils.damp(this.driverRig.root.rotation.z, targetRoll, 2.6, dt),
            );
            this.setRigPose(this.driverRig, 'leftLeg', this.sleepPoseIdx === 0 ? 0.06 : -0.35, 0, 0);
            this.setRigPose(this.driverRig, 'rightLeg', this.sleepPoseIdx === 0 ? 0.04 : -0.2, 0, 0);
            this.setRigPose(this.driverRig, 'leftArm', this.sleepPoseIdx === 1 ? -0.8 : -0.15, 0, 0);
            this.setRigPose(this.driverRig, 'rightArm', this.sleepPoseIdx === 2 ? -0.8 : -0.12, 0, 0);
            this.setRigPose(this.driverRig, 'head', 0.08, 0, 0);
            this.driverRig.updateAnimation?.(dt, 0, false, true);
            this.driverRig.root.visible = this.isChaseCamera();
            this.updatePopups(dt);
            this.updateImmersiveCamera(dt);
            return;
          }
        } else if (this.playerPosture === 'sitting') {
          let activeSeat = this.mansionEstate.chairZones[0];
          for (const sz of this.mansionEstate.chairZones) {
            if (Math.hypot(sz.x - this.footX, sz.z - this.footZ) <= sz.radius + 2.5) {
              activeSeat = sz;
              break;
            }
          }
          if (activeSeat) {
            this.setRigPose(this.driverRig, 'leftLeg', -1.32, 0, 0);
            this.setRigPose(this.driverRig, 'rightLeg', -1.32, 0, 0);
            this.setRigPose(this.driverRig, 'leftArm', -0.42, 0, 0);
            this.setRigPose(this.driverRig, 'rightArm', this.phoneOpen || this.holdingRemote ? -1.35 : -0.42, 0, 0);
            this.setRigPose(this.driverRig, 'leftForearm', -0.55, 0, 0);
            this.setRigPose(this.driverRig, 'rightForearm', this.phoneOpen ? -1.15 : -0.55, 0, 0);
            this.setRigPose(this.driverRig, 'head', this.phoneOpen ? 0.34 : 0.02, 0, 0);
            this.driverRig.updateAnimation?.(dt, 0, false, true);
            if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen;
            this.driverRig.root.position.set(activeSeat.seatX, activeSeat.seatY, activeSeat.seatZ);
            this.driverRig.root.rotation.set(0, activeSeat.yaw, 0);
            this.driverRig.root.visible = this.isChaseCamera();
            this.updatePopups(dt);
            this.updateImmersiveCamera(dt);
            return;
          }
        }
      }

      // Strictly check TRUE water bodies (NEVER roads, runways, pier, islands, or dry snow!)
      const inWater = !this.insideBuilding && this.isInRealWater(this.footX, this.footZ);
      const isOcean = inWater && this.footZ > OCEAN_START_Z + 12;
      this.isSwimming = inWater;
      const isSprinting = wantsSprint && Math.abs(throttle) > 0.1 && !inWater;

      // Track continuous water exposure for warning (22s) & blackout rescue sequence (75s)
      if (this.rescuePhase === 'none') {
        if (inWater) {
          this.waterExposureSec += dt;
          if (this.waterExposureSec >= 22 && this.waterExposureSec < 75) {
            this.waterWarning = 'Warning: You are getting exhausted in the water! Return to shore soon!';
          } else if (this.waterExposureSec >= 75) {
            this.startDrowningRescue();
          }
        } else {
          this.waterExposureSec = Math.max(0, this.waterExposureSec - dt * 4.0);
          this.waterWarning = null;
        }
      }

      const walkSpeed = inWater ? (wantsSprint ? 6.5 : 4.4) : isSprinting ? 12.2 : 6.4;
      this.isBoosting = false;
      this.currentAltitudeM = 0;
      this.boostCharge = Math.min(1, this.boostCharge + dt * 0.35);
      this.footYaw += steer * 3.0 * dt;

      const hasMoveInput = Math.abs(throttle) > 0.05;
      const fwdX = Math.sin(this.footYaw);
      const fwdZ = Math.cos(this.footYaw);
      const dirMult = throttle > 0 ? 1 : 0.65;
      const targetVx = hasMoveInput ? fwdX * walkSpeed * throttle * dirMult : 0;
      const targetVz = hasMoveInput ? fwdZ * walkSpeed * throttle * dirMult : 0;
      const targetSpd = Math.hypot(targetVx, targetVz);
      const driveGain = this.footBody.grounded || inWater ? 14.0 : 4.5;
      const dampComp =
        targetSpd > 0.05
          ? this.footBody.linearDamping +
            (this.footBody.grounded ? (this.footBody.surfaceFriction * 9.81 * 0.32) / Math.max(1, targetSpd) : 0)
          : 0;
      const driveAx = (targetVx - this.footBody.vx) * driveGain + targetVx * dampComp;
      const driveAz = (targetVz - this.footBody.vz) * driveGain + targetVz * dampComp;

      this.footBody.x = this.footX;
      this.footBody.z = this.footZ;
      this.footBody.yaw = this.footYaw;
      if (!inWater && this.keys.has(this.keybinds.jumpBoost) && this.footBody.grounded && !this.phoneOpen) {
        this.footBody.vy = 6.2;
        this.footBody.grounded = false;
        this.audio.playFootstep('asphalt', true);
      }
      const preGroundY = inWater ? this.footBody.y : this.sampleGroundHeight(this.footX, this.footZ);
      const prevSwimY = this.footBody.y;
      integrateRigidBody(this.footBody, driveAx, 0, driveAz, 0, dt, preGroundY, inWater ? 0 : 1.0);
      if (inWater) {
        this.footBody.y = prevSwimY;
        this.footBody.vy = 0;
      }

      this.footBody.x = THREE.MathUtils.clamp(this.footBody.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
      this.footBody.z = THREE.MathUtils.clamp(this.footBody.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
      const wallRes = this.resolveCollisions(this.footBody.x, this.footBody.z, HUMAN_CAPSULE_RADIUS);
      this.footBody.x = wallRes.x;
      this.footBody.z = wallRes.z;
      if (wallRes.hit) {
        const vn = this.footBody.vx * wallRes.nx + this.footBody.vz * wallRes.nz;
        if (vn < 0) {
          this.footBody.vx -= vn * wallRes.nx;
          this.footBody.vz -= vn * wallRes.nz;
        }
      }
      this.footX = this.footBody.x;
      this.footZ = this.footBody.z;
      const actualHorizSpeed = Math.hypot(this.footBody.vx, this.footBody.vz);
      this.currentSpeedKmh = actualHorizSpeed > 0.25 ? Math.round(actualHorizSpeed * 3.6) : 0;

      let hasManualLimbOverride = false;
      if (hasMoveInput) {
        if (inWater) {
          hasManualLimbOverride = true;
          this.footWalkPhase += dt * (wantsSprint ? 10.5 : 7.6);
          const stroke = this.footWalkPhase;
          this.setRigPose(this.driverRig, 'leftArm', -Math.PI * 0.52 + Math.sin(stroke) * 1.45, 0, 0.25 + Math.max(0, Math.cos(stroke)) * 0.45);
          this.setRigPose(this.driverRig, 'rightArm', -Math.PI * 0.52 + Math.sin(stroke + Math.PI) * 1.45, 0, -0.25 - Math.max(0, Math.cos(stroke + Math.PI)) * 0.45);
          this.setRigPose(this.driverRig, 'leftForearm', -0.45 - Math.max(0, Math.cos(stroke)) * 0.85, 0, 0);
          this.setRigPose(this.driverRig, 'rightForearm', -0.45 - Math.max(0, Math.cos(stroke + Math.PI)) * 0.85, 0, 0);
          const kick = Math.sin(stroke * 2.2) * 0.52;
          this.setRigPose(this.driverRig, 'leftLeg', kick, 0, 0);
          this.setRigPose(this.driverRig, 'rightLeg', -kick, 0, 0);
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, Math.PI * 0.45, 9, dt);
        } else {
          this.footWalkPhase += dt * (isSprinting ? 14.5 : 9.2);
          if (!this.driverRig.usesGlbRig) {
            const swing = Math.sin(this.footWalkPhase) * (isSprinting ? 0.78 : 0.56);
            this.driverRig.leftLeg.rotation.x = swing;
            this.driverRig.rightLeg.rotation.x = -swing;
            this.driverRig.leftArm.rotation.x = -swing * (isSprinting ? 1.0 : 0.78);
            this.driverRig.rightArm.rotation.x = swing * (isSprinting ? 1.0 : 0.78);
            this.driverRig.leftArm.rotation.z = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.z, 0, 12, dt);
            this.driverRig.rightArm.rotation.z = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.z, 0, 12, dt);
            const lBend = isSprinting ? -1.42 : -0.45 - Math.max(0, -swing) * 0.35;
            const rBend = isSprinting ? -1.42 : -0.45 - Math.max(0, swing) * 0.35;
            if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = THREE.MathUtils.damp(this.driverRig.leftForearm.rotation.x, lBend, 14, dt);
            if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightForearm.rotation.x, rBend, 14, dt);
          }
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, isSprinting ? 0.14 : 0, 10, dt);
          const stepSurf = Math.abs(this.footZ) <= 9.5 ? 'asphalt' : this.lastSnowFactor > 0.18 ? 'snow' : 'gravel';
          this.audio.playFootstep(stepSurf, isSprinting);
        }

        this.footStepTurnSway = THREE.MathUtils.damp(this.footStepTurnSway, -steer * 0.14, 9, dt);
        this.driverRig.root.rotation.z = this.footStepTurnSway;
      } else {
        if (inWater) {
          hasManualLimbOverride = true;
          const tPhase = this.elapsedClock * 3.4;
          this.setRigPose(this.driverRig, 'leftLeg', Math.sin(tPhase) * 0.32, 0, 0);
          this.setRigPose(this.driverRig, 'rightLeg', -Math.sin(tPhase) * 0.32, 0, 0);
          this.setRigPose(this.driverRig, 'leftArm', -0.55 + Math.cos(tPhase) * 0.25, 0, 0.55 + Math.sin(tPhase) * 0.22);
          this.setRigPose(this.driverRig, 'rightArm', -0.55 - Math.cos(tPhase) * 0.25, 0, -0.55 - Math.sin(tPhase) * 0.22);
          this.setRigPose(this.driverRig, 'leftForearm', -0.75, 0, 0);
          this.setRigPose(this.driverRig, 'rightForearm', -0.75, 0, 0);
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, 0.22, 8, dt);
        } else {
          if (!this.driverRig.usesGlbRig) {
            this.driverRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.leftLeg.rotation.x, 0, 12, dt);
            this.driverRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.rightLeg.rotation.x, 0, 12, dt);
            this.driverRig.leftArm.rotation.x = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.x, 0, 12, dt);
            this.driverRig.rightArm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.x, 0, 12, dt);
            this.driverRig.leftArm.rotation.z = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.z, 0, 12, dt);
            this.driverRig.rightArm.rotation.z = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.z, 0, 12, dt);
            if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = THREE.MathUtils.damp(this.driverRig.leftForearm.rotation.x, -0.28, 12, dt);
            if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightForearm.rotation.x, -0.28, 12, dt);
          }
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, 0, 10, dt);
        }
        this.footStepTurnSway = THREE.MathUtils.damp(this.footStepTurnSway, 0, 10, dt);
        this.driverRig.root.rotation.z = this.footStepTurnSway;
      }

      // Real 3D Phone-holding arm & head tilt animation outdoors
      if (this.phoneOpen && !inWater) {
        hasManualLimbOverride = true;
        this.setRigPose(this.driverRig, 'leftArm', 0, 0, 0);
        this.setRigPose(this.driverRig, 'rightArm', -0.58, 0, 0);
        this.setRigPose(this.driverRig, 'rightForearm', -1.12, 0, 0);
        this.setRigPose(this.driverRig, 'head', 0.32, 0, 0);
        if (!hasMoveInput) {
          this.setRigPose(this.driverRig, 'leftLeg', 0, 0, 0);
          this.setRigPose(this.driverRig, 'rightLeg', 0, 0, 0);
        }
      } else if (!inWater) {
        this.setRigPose(this.driverRig, 'head', 0, 0, 0);
      }
      if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen && !inWater;

      // Interactive Hand Actions: reach, pickup, exercise, wave, stretch & clap (all via setRigPose!)
      if (this.doorReachTimer > 0 && !inWater) {
        hasManualLimbOverride = true;
        this.doorReachTimer = Math.max(0, this.doorReachTimer - dt);
        const p = Math.sin((this.doorReachTimer / 0.42) * Math.PI);
        this.setRigPose(this.driverRig, 'rightArm', -1.25 * p, 0, -0.12 * p);
        this.setRigPose(this.driverRig, 'rightForearm', -0.35 * p, 0, 0);
      }
      if (this.toolSwingTimer > 0 && !inWater) {
        hasManualLimbOverride = true;
        this.toolSwingTimer = Math.max(0, this.toolSwingTimer - dt);
        const t = 1 - this.toolSwingTimer / 0.42;
        const swingAngle = t < 0.45 ? THREE.MathUtils.lerp(-0.4, -2.05, t / 0.45) : THREE.MathUtils.lerp(-2.05, -0.25, (t - 0.45) / 0.55);
        this.setRigPose(this.driverRig, 'rightArm', swingAngle, 0, 0);
        this.setRigPose(this.driverRig, 'rightForearm', -0.45, 0, 0);
      }
      if (this.handAction !== 'none' && !inWater && !this.phoneOpen) {
        hasManualLimbOverride = true;
        this.handActionTimer += dt;
        const ht = this.handActionTimer;
        if (this.handAction === 'pickup') {
          const prog = Math.min(1, ht / 0.48);
          const bend = Math.sin(prog * Math.PI);
          this.driverRig.root.rotation.x = bend * 0.42;
          this.setRigPose(this.driverRig, 'leftArm', -bend * 0.45, 0, 0);
          this.setRigPose(this.driverRig, 'rightArm', -bend * 1.35, 0, 0);
          this.setRigPose(this.driverRig, 'leftForearm', -0.25 - bend * 0.25, 0, 0);
          this.setRigPose(this.driverRig, 'rightForearm', -0.35 - bend * 0.45, 0, 0);
          if (ht >= 0.48) {
            this.finishPickupItem();
            this.handAction = 'none';
            this.handActionTimer = 0;
            this.emitSnapshot();
          }
        } else if (this.handAction === 'curls') {
          const cL = 0.5 + 0.5 * Math.sin(ht * 4.2);
          const cR = 0.5 + 0.5 * Math.sin(ht * 4.2 + Math.PI);
          this.setRigPose(this.driverRig, 'leftArm', -0.18, 0, 0);
          this.setRigPose(this.driverRig, 'rightArm', -0.18, 0, 0);
          this.setRigPose(this.driverRig, 'leftForearm', -0.3 - cL * 1.45, 0, 0);
          this.setRigPose(this.driverRig, 'rightForearm', -0.3 - cR * 1.45, 0, 0);
        } else if (this.handAction === 'pushups') {
          const enterT = Math.min(1, ht / 0.36);
          const enterBlend = enterT * enterT * (3 - 2 * enterT);
          const repClock = Math.max(0, ht - 0.32);
          const cycle = (repClock * 0.46) % 1;
          let depth = 0;
          if (cycle < 0.42) {
            const u = cycle / 0.42;
            depth = u * u * (3 - 2 * u);
          } else if (cycle < 0.54) {
            depth = 1.0;
          } else if (cycle < 0.88) {
            const u = (cycle - 0.54) / 0.34;
            depth = 1 - u * u * (3 - 2 * u);
          } else {
            depth = 0;
          }
          const plankAngle = THREE.MathUtils.lerp(1.13, 1.4, depth) * enterBlend;
          const upperBack = (0.06 + depth * 0.94) * enterBlend;
          this.driverRig.root.rotation.x = plankAngle;
          this.driverRig.root.rotation.z = 0;
          this.driverRig.root.position.y = this.footBody.y + 0.08 * enterBlend;
          this.setRigPose(this.driverRig, 'leftLeg', 0.02 * enterBlend, 0, -0.04 * enterBlend);
          this.setRigPose(this.driverRig, 'rightLeg', 0.02 * enterBlend, 0, 0.04 * enterBlend);
          this.setRigPose(this.driverRig, 'leftArm', -plankAngle + upperBack, 0, (-0.08 - depth * 0.42) * enterBlend);
          this.setRigPose(this.driverRig, 'rightArm', -plankAngle + upperBack, 0, (0.08 + depth * 0.42) * enterBlend);
          this.setRigPose(this.driverRig, 'leftForearm', -upperBack * 1.08, 0, (0.08 + depth * 0.36) * enterBlend);
          this.setRigPose(this.driverRig, 'rightForearm', -upperBack * 1.08, 0, (-0.08 - depth * 0.36) * enterBlend);
          this.setRigPose(this.driverRig, 'head', (-0.52 - (1 - depth) * 0.16) * enterBlend, 0, 0);
        } else if (this.handAction === 'jacks') {
          const jj = 0.5 + 0.5 * Math.sin(ht * 5.6);
          this.setRigPose(this.driverRig, 'leftArm', 0, 0, 0.15 + jj * 2.45);
          this.setRigPose(this.driverRig, 'rightArm', 0, 0, -0.15 - jj * 2.45);
          this.setRigPose(this.driverRig, 'leftLeg', 0, 0, -jj * 0.34);
          this.setRigPose(this.driverRig, 'rightLeg', 0, 0, jj * 0.34);
          this.driverRig.root.position.y += jj * 0.16;
        } else if (this.handAction === 'stretch') {
          this.setRigPose(this.driverRig, 'leftArm', -2.85, 0, 0);
          this.setRigPose(this.driverRig, 'rightArm', -2.85, 0, 0);
          this.driverRig.root.rotation.z = Math.sin(ht * 1.8) * 0.22;
        } else if (this.handAction === 'wave') {
          this.setRigPose(this.driverRig, 'leftArm', 0, 0, 0);
          this.setRigPose(this.driverRig, 'rightArm', -0.35, 0, -2.35 + Math.sin(ht * 8.5) * 0.35);
          this.setRigPose(this.driverRig, 'rightForearm', -0.45 + Math.sin(ht * 8.5) * 0.2, 0, 0);
        } else if (this.handAction === 'clap') {
          const cl = Math.abs(Math.sin(ht * 7.2));
          this.setRigPose(this.driverRig, 'leftArm', -1.1, 0, -0.35 + cl * 0.55);
          this.setRigPose(this.driverRig, 'rightArm', -1.1, 0, 0.35 - cl * 0.55);
          this.setRigPose(this.driverRig, 'leftForearm', -0.5, 0, 0);
          this.setRigPose(this.driverRig, 'rightForearm', -0.5, 0, 0);
        }
      } else if (!this.driverRig.usesGlbRig) {
        this.driverRig.leftLeg.rotation.z = THREE.MathUtils.damp(this.driverRig.leftLeg.rotation.z, 0, 12, dt);
        this.driverRig.rightLeg.rotation.z = THREE.MathUtils.damp(this.driverRig.rightLeg.rotation.z, 0, 12, dt);
        this.driverRig.leftArm.rotation.z = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.z, 0, 12, dt);
        this.driverRig.rightArm.rotation.z = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.z, 0, 12, dt);
        if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.z = THREE.MathUtils.damp(this.driverRig.leftForearm.rotation.z, 0, 12, dt);
        if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.z = THREE.MathUtils.damp(this.driverRig.rightForearm.rotation.z, 0, 12, dt);
      }

      if (this.driverRig.scarfTail) {
        const moveSpd = this.currentSpeedKmh / 3.6;
        const windGust = (0.28 + 0.22 * Math.sin(this.elapsedClock * 2.1 + this.footX * 0.35 + this.footZ * 0.22));
        const targetPitch = Math.min(1.15, moveSpd * 0.14 + windGust * 0.65);
        const targetRoll = -steer * 0.35 + Math.cos(this.elapsedClock * 1.7 + this.footZ * 0.4) * 0.18;
        const kSpring = 42.0;
        const kDamp = 6.8;
        this.scarfPitchVel += ((targetPitch - this.scarfPitch) * kSpring - this.scarfPitchVel * kDamp) * dt;
        this.scarfRollVel += ((targetRoll - this.scarfRoll) * kSpring - this.scarfRollVel * kDamp) * dt;
        this.scarfPitch += this.scarfPitchVel * dt;
        this.scarfRoll += this.scarfRollVel * dt;
        this.driverRig.scarfTail.rotation.x = this.scarfPitch;
        this.driverRig.scarfTail.rotation.z = this.scarfRoll;
      }

      if (!this.driverRig.usesGlbRig) {
        if (!inWater) {
          const rX = Math.cos(this.footYaw) * 0.16;
          const rZ = -Math.sin(this.footYaw) * 0.16;
          const gL = this.sampleGroundHeight(this.footX - rX, this.footZ - rZ);
          const gR = this.sampleGroundHeight(this.footX + rX, this.footZ + rZ);
          const hipDrop = Math.min(0.18, Math.abs(gL - gR) * 0.55);
          this.driverRig.leftLeg.position.y = 0.72 + (gL - Math.max(gL, gR)) * 0.5;
          this.driverRig.rightLeg.position.y = 0.72 + (gR - Math.max(gL, gR)) * 0.5;
          this.driverRig.root.position.y -= hipDrop * 0.35;
        } else {
          this.driverRig.leftLeg.position.y = 0.72;
          this.driverRig.rightLeg.position.y = 0.72;
        }
      }

      const sep = this.resolvePersonVsEntities(this.footX, this.footZ, HUMAN_CAPSULE_RADIUS);
      this.footX = sep.x;
      this.footZ = sep.z;

      this.footBody.x = this.footX;
      this.footBody.z = this.footZ;
      this.footBody.yaw = this.footYaw;
      if (inWater) {
        const minDiveY = isOcean ? -11.4 : -4.2;
        const diveDown = this.keys.has(this.keybinds.diveDescend) || this.keys.has('ControlLeft');
        const riseUp = this.keys.has(this.keybinds.jumpBoost);
        if (diveDown) {
          this.swimDepthY = Math.max(minDiveY, this.swimDepthY - 3.6 * dt);
        } else if (riseUp) {
          this.swimDepthY = Math.min(-0.62, this.swimDepthY + 4.2 * dt);
        }
        const swimBob = this.swimDepthY > -0.95 ? Math.sin(this.elapsedClock * 2.8) * 0.08 : 0;
        this.footBody.y = THREE.MathUtils.damp(this.footBody.y, this.swimDepthY + swimBob, 6, dt);
        this.footBody.vy = 0;
        this.footBody.grounded = false;
        this.isUnderwater = this.footBody.y < -1.15;
      } else {
        this.swimDepthY = -0.62;
        this.isUnderwater = false;
        const groundY = this.sampleGroundHeight(this.footX, this.footZ);
        if (this.footBody.y <= groundY) {
          this.footBody.y = groundY;
          this.footBody.vy = Math.max(0, this.footBody.vy);
          this.footBody.grounded = true;
        }
        if (!this.footBody.grounded) {
          this.setRigPose(this.driverRig, 'leftForearm', -0.9, 0, 0);
          this.setRigPose(this.driverRig, 'rightForearm', -0.9, 0, 0);
        }
      }

      this.driverRig.root.position.set(this.footX, this.footBody.y, this.footZ);
      this.driverRig.root.rotation.y = this.footYaw;
      this.driverRig.root.visible = this.isChaseCamera();
      if (this.driverRig.updateAnimation) {
        this.driverRig.updateAnimation(dt, this.currentSpeedKmh / 3.6, this.talkingActive, hasManualLimbOverride);
      }

      const proxElapsed = this.runWatched('proximityPrompts', () => {
        this.updateNearbyInteractables(this.footX, this.footZ);
      });
      this.innerWatchedAccumMs += proxElapsed;
    } else if (this.activeVehicle) {
      // If riding as a passenger in a Chalo booked ride, the NPC driver handles driving!
      if (this.bookedRide && this.bookedRide.phase === 'driving' && this.activeVehicle === this.bookedRide.vehicle) {
        this.updateImmersiveCamera(dt);
        this.updatePopups(dt);
        return;
      }

      this.nearbyVehicle = null;
      this.nearbyBuilding = null;
      const v = this.activeVehicle;
      const isJcb = v.kind === 'jcb';
      const isHeli = v.kind === 'helicopter';
      const isTwoWheeler = v.kind === 'motorbike' || v.kind === 'scooter';

      if (!isHeli && this.cityRefs) {
        let bestB: EnterableBuildingData | null = null;
        let bestBD = 8.5;
        for (const b of this.cityRefs.enterableBuildings) {
          const d = Math.hypot(b.doorX - v.x, b.doorZ - v.z);
          if (d < bestBD) {
            bestBD = d;
            bestB = b;
          }
        }
        this.nearbyBuilding = bestB;
      }

      if (isHeli) {
        // Full 3D Army Helicopter flight physics!
        this.isBoosting = false;
        const ascend = this.keys.has(this.keybinds.jumpBoost) ? 1 : this.keys.has(this.keybinds.diveDescend) || this.keys.has('ControlLeft') ? -1 : 0;
        const vertSpeed = ascend * 16.0;
        v.y = THREE.MathUtils.clamp(v.y + vertSpeed * dt, 0.125, 85.0);
        const airborne = v.y > 0.6;
        if (v.mainRotor) v.mainRotor.rotation.y += dt * (airborne ? 26.0 : 12.0);
        if (v.tailRotor) v.tailRotor.rotation.x += dt * (airborne ? 32.0 : 16.0);

        v.yaw += steer * (airborne ? 1.8 : 0.7) * dt;
        const targetSpd = airborne ? throttle * v.maxSpeedBase : 0;
        v.speed = THREE.MathUtils.damp(v.speed, targetSpd, 2.2, dt);
        const fwdX = Math.sin(v.yaw);
        const fwdZ = Math.cos(v.yaw);
        v.x = THREE.MathUtils.clamp(v.x + fwdX * v.speed * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        v.z = THREE.MathUtils.clamp(v.z + fwdZ * v.speed * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);

        this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, airborne ? throttle * 0.2 : 0, 6, dt);
        this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, airborne ? -steer * 0.26 : 0, 6, dt);
        v.root.position.set(v.x, v.y, v.z);
        v.root.rotation.y = v.yaw;
        v.bodyPivot.rotation.x = this.bodyPitch;
        v.bodyPivot.rotation.z = this.bodyRoll;
        this.currentSpeedKmh = Math.round(Math.abs(v.speed) * 3.6);
        this.currentAltitudeM = Math.max(0, Math.round(v.y - 0.125));
        audioSpeedRatio = airborne ? 0.85 : 0.35;
      } else if (v.kind === 'boat') {
        // Coastal Motorboat physics: floats smoothly on ocean waves, travels freely to offshore islands!
        this.isBoosting = wantsSprint && Math.abs(throttle) > 0.1;
        this.vehicleSinking = false;
        this.currentAltitudeM = 0;
        const boatMax = this.isBoosting ? 24.0 : 16.5;
        v.yaw += steer * (Math.abs(v.speed) > 0.4 ? 1.65 : 0.85) * dt;
        v.speed = THREE.MathUtils.damp(v.speed, throttle * boatMax, 2.1, dt);
        const nx = THREE.MathUtils.clamp(v.x + Math.sin(v.yaw) * v.speed * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        const nz = THREE.MathUtils.clamp(v.z + Math.cos(v.yaw) * v.speed * dt, OCEAN_START_Z + 10, WORLD_BOUNDS.maxZ);
        // Keep boats off dry offshore island centers (allow docking near edge!)
        let blockedByIsland = false;
        for (const isl of this.coastalWorld.islands) {
          if (Math.hypot(nx - isl.x, nz - isl.z) < isl.radius * 0.84) {
            blockedByIsland = true;
            break;
          }
        }
        if (!blockedByIsland) {
          v.x = nx;
          v.z = nz;
        } else {
          v.speed *= -0.25;
        }
        v.y = -0.18 + Math.sin(this.elapsedClock * 2.2 + v.x * 0.05) * 0.09;
        this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, -throttle * 0.06, 5, dt);
        this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, steer * Math.min(1, Math.abs(v.speed) / 14) * 0.14, 6, dt);
        v.root.position.set(v.x, v.y, v.z);
        v.root.rotation.y = v.yaw;
        v.bodyPivot.rotation.x = this.bodyPitch;
        v.bodyPivot.rotation.z = this.bodyRoll;
        this.currentSpeedKmh = Math.round(Math.abs(v.speed) * 3.6);
        audioSpeedRatio = Math.abs(v.speed) / boatMax;
      } else {
        this.currentAltitudeM = 0;
        const engineLv = this.save.upgrades.engine;
        const gripLv = this.save.upgrades.grip;
        const bladeLv = this.save.upgrades.bladeWidth;
        const lanternLv = this.save.upgrades.comboMagnet;
        this.comboMaxTime = 3.2 + (lanternLv - 1) * 0.75;

        const baseMax = v.maxSpeedBase + (isJcb ? (engineLv - 1) * 2.8 : 0);
        if (wantsBoost && (this.boostCharge > 0.1 || (this.isBoosting && this.boostCharge > 0.01))) {
          this.isBoosting = true;
          this.boostCharge = Math.max(0, this.boostCharge - dt * (0.36 - (engineLv - 1) * 0.03));
          if (!this.wasBoosting) {
            this.audio.playBoostBurst();
            this.shakeIntensity = Math.min(0.4, this.shakeIntensity + 0.14);
            this.bodySquash = 0.93;
          }
        } else {
          this.isBoosting = false;
          this.boostCharge = Math.min(1, this.boostCharge + dt * (0.3 + (engineLv - 1) * 0.04));
        }
        this.wasBoosting = this.isBoosting;

        const onHighway = v.x > 600 && Math.abs(v.z) < 12;
        const dmgPct = this.vehicleDamage.get(v.id) ?? 0;
        const dmgRatio = THREE.MathUtils.clamp(dmgPct / 100, 0, 1);
        const maxFwd = baseMax * (this.isBoosting ? 1.65 : onHighway ? 1.35 : 1.0) * (1 - dmgRatio * 0.56);
        const maxRev = baseMax * 0.45 * (1 - dmgRatio * 0.45);
        const isRoadCar = !isJcb && !isTwoWheeler && !isHeli;
        this.currentThrottle = throttle;
        this.currentBraking = (throttle < -0.05 && v.speed > 0.5) || (throttle > 0.05 && v.speed < -0.5);

        let dynPitch = 0;
        let dynRoll = 0;
        let dynHeave = 0;
        let lateralSpeed = 0;

        if (isRoadCar) {
          if (!v.dynamics) {
            v.dynamics = createVehicleDynamicsState(v.x, v.z, v.yaw, v.kind);
          }
          const dyn = v.dynamics;
          dyn.prevX = v.x;
          dyn.prevZ = v.z;
          dyn.prevYaw = v.yaw;
          // Altitude estimate (Srinagar ~1585m, Gulmarg/passes higher, southern plains near sea level)
          const estAltitudeM = Math.max(20, this.currentStateId === 'jk' || this.currentStateId === 'la' ? 1620 + Math.max(0, -v.x * 1.4) : 120);
          const surfaceGrip = this.lastSnowFactor > 0.35 && !onHighway ? 0.72 : 1.0;
          const stepOut = stepVehicleDynamics(
            dyn,
            v.kind,
            dmgPct >= 99 ? 0 : throttle,
            steer,
            this.isBoosting && dmgPct < 88,
            estAltitudeM,
            surfaceGrip,
            dt,
            dmgRatio,
          );
          const safeFwd = Number.isFinite(stepOut.forwardSpeed) ? stepOut.forwardSpeed : 0;
          const safeLat = Number.isFinite(stepOut.lateralSpeed) ? stepOut.lateralSpeed : 0;
          const safeYawDelta = Number.isFinite(stepOut.yawDelta) ? stepOut.yawDelta : 0;
          const safeSteer = Number.isFinite(stepOut.steerRad) ? stepOut.steerRad : 0;
          v.speed = THREE.MathUtils.clamp(safeFwd, -maxRev, maxFwd);
          dyn.vzLocal = v.speed;
          lateralSpeed = THREE.MathUtils.clamp(safeLat, -24, 24);
          v.yaw += safeYawDelta;
          v.steerAngle = safeSteer;
          dynPitch = Number.isFinite(dyn.pitchRad) ? dyn.pitchRad : 0;
          dynRoll = Number.isFinite(dyn.rollRad) ? dyn.rollRad : 0;
          dynHeave = Number.isFinite(dyn.heaveM) ? dyn.heaveM : 0;
          this.activeAirDensityKgM3 = Number((Number.isFinite(dyn.airDensityKgM3) ? dyn.airDensityKgM3 : 1.05).toFixed(3));
          this.activeGear = dyn.gear;
          this.activeRpm = dyn.rpm;
        } else {
          const effectiveThrottle = dmgPct >= 99 ? 0 : throttle * (1 - dmgRatio * 0.52);
          const targetSpd = effectiveThrottle > 0 ? effectiveThrottle * maxFwd : effectiveThrottle * maxRev;
          const accelRate = Math.abs(throttle) > 0.05 ? (isJcb ? 4.8 : 7.8) : 4.2;
          v.speed = THREE.MathUtils.damp(Number.isFinite(v.speed) ? v.speed : 0, targetSpd, accelRate, dt);
          const turnFactor = isJcb
            ? Math.max(0.5, Math.min(1, Math.abs(v.speed) / 4.5))
            : Math.min(1, Math.abs(v.speed) / 4.2);
          const revSign = v.speed < -0.5 ? -1 : 1;
          const turnSpeed = (isJcb ? 2.25 + (gripLv - 1) * 0.2 : 3.1) * v.gripBase * (1 - dmgRatio * 0.32);
          v.yaw += steer * turnSpeed * turnFactor * revSign * dt;
          v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steer * 0.48, 10, dt);
          this.activeAirDensityKgM3 = Number(getAirDensityAtAltitude(this.currentStateId === 'jk' ? 1585 : 100).toFixed(3));
          this.activeGear = v.speed < -0.5 ? -1 : Math.abs(v.speed) < 0.8 ? 0 : Math.min(6, 1 + Math.floor(Math.abs(v.speed) / 8));
          this.activeRpm = Math.round(900 + Math.min(1, Math.abs(v.speed) / Math.max(8, maxFwd)) * 5200);
        }

        if (!Number.isFinite(v.x)) v.x = this.footX;
        if (!Number.isFinite(v.z)) v.z = this.footZ;
        if (!Number.isFinite(v.yaw)) v.yaw = 0;
        const fwdX = Math.sin(v.yaw);
        const fwdZ = Math.cos(v.yaw);
        const rightX = Math.cos(v.yaw);
        const rightZ = -Math.sin(v.yaw);
        const nextX = THREE.MathUtils.clamp(v.x + (fwdX * v.speed + rightX * lateralSpeed) * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        const nextZ = THREE.MathUtils.clamp(v.z + (fwdZ * v.speed + rightZ * lateralSpeed) * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        const res = this.resolveVehicleVsWorldSat(v, nextX, nextZ);
        if (res.hit) {
          const impact = Math.hypot(v.speed, lateralSpeed);
          const vb = this.getOrCreateVehicleBody(v);
          // Newton's 3rd Law bounce-back impulse proportional to speed & restitution
          v.speed *= -Math.max(0.24, vb.restitution);
          if (v.dynamics) {
            v.dynamics.vzLocal = v.speed;
            v.dynamics.vxLocal *= 0.2;
          }
          if (impact >= 5.0) {
            this.applyVehicleDamage(v, impact, res.x, res.z, res.nx, res.nz, true);
            this.audio.playBump(Math.min(1, impact / 18));
            this.shakeIntensity = Math.min(0.35, this.shakeIntensity + Math.min(0.2, impact * 0.012));
          } else if (impact > 2.2) {
            this.audio.playBump(Math.min(0.35, impact / 14));
          }
        }
        v.x = res.x;
        v.z = res.z;

        // Update rigidBody before universal resolveEntityPhysics resolves OBB collisions against all pedestrians & crowd humans
        const vb = this.getOrCreateVehicleBody(v);
        vb.x = v.x;
        vb.z = v.z;
        vb.yaw = v.yaw;
        vb.vx = Math.sin(v.yaw) * v.speed;
        vb.vz = Math.cos(v.yaw) * v.speed;

        // Check Water / Ocean Sinking using TRUE water body bounds (never roads/runways/islands!)
        const inWater = this.isInRealWater(v.x, v.z);
        this.vehicleSinking = inWater;
        if (inWater) {
          v.speed *= Math.max(0.2, 1 - dt * 2.2);
          v.y = Math.max(-2.6, THREE.MathUtils.damp(v.y, -2.55, 0.85, dt));
          this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, 0.22, 3.0, dt);
          this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, Math.sin(this.elapsedClock * 2.2) * 0.08, 3.0, dt);
          this.isBoosting = false;
        } else {
          const curDmgPct = this.vehicleDamage.get(v.id) ?? 0;
          if (curDmgPct >= 55 && Math.random() < dt * (2.6 + (curDmgPct - 55) * 0.14)) {
            this.spawnSmoke(
              v.x + Math.sin(v.yaw) * 1.4,
              v.y + 1.05,
              v.z + Math.cos(v.yaw) * 1.4,
              0.75 + curDmgPct * 0.008,
              1.65 + (curDmgPct >= 82 ? 0.55 : 0),
              true,
            );
          }
          // Suspension lean (Pacejka spring-damper pitch/roll/heave for cars; banking lean for bikes!)
          if (isRoadCar) {
            this.bodyPitch = dynPitch;
            this.bodyRoll = dynRoll;
          } else {
            const leanMax = isTwoWheeler ? 0.36 : 0.08;
            this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, this.isBoosting ? -0.055 : -throttle * 0.025, 8, dt);
            this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, steer * Math.min(1, Math.abs(v.speed) / 14) * leanMax, 9, dt);
          }
          const vGround = this.sampleGroundHeight(v.x, v.z, v.y);
          v.y = vGround + 0.085 + THREE.MathUtils.clamp(dynHeave, -0.06, 0.06);
        }
        this.bodySquash = THREE.MathUtils.damp(this.bodySquash, 1.0, 10, dt);

        if (isJcb && v.id === 'jcb_hero') {
          this.jcbRig.setBucketFill(0);
          this.jcbRig.bladePivot.position.y = Math.abs(v.speed) > 0.5 ? 0.014 * Math.sin(this.elapsedClock * 18) : 0;

          this.smokeSpawnTimer += dt * (this.isBoosting ? 20 : 6 + Math.abs(v.speed) * 0.7);
          let spawned = 0;
          while (this.smokeSpawnTimer >= 1 && spawned < 3) {
            this.smokeSpawnTimer -= 1;
            spawned++;
            for (const tip of this.jcbRig.exhaustTipsLocal) {
              _vec3A.copy(tip).applyAxisAngle(_vec3C.set(0, 1, 0), v.yaw);
              this.spawnSmoke(v.x + _vec3A.x, _vec3A.y, v.z + _vec3A.z, this.isBoosting ? 0.52 : 0.3, 1.15);
            }
          }
          this.smokeSpawnTimer = Math.min(this.smokeSpawnTimer, 1);
        }

        // Keep tires on ground OR sink smoothly beneath water surface when in lake/ocean!
        // Always sanitize finite coordinates & keep active vehicle visible even when stalled at 99% damage
        if (!Number.isFinite(v.x)) v.x = this.footX;
        if (!Number.isFinite(v.z)) v.z = this.footZ;
        if (!Number.isFinite(v.y)) v.y = 0.145;
        if (!Number.isFinite(v.yaw)) v.yaw = 0;
        if (!Number.isFinite(this.bodyPitch)) this.bodyPitch = 0;
        if (!Number.isFinite(this.bodyRoll)) this.bodyRoll = 0;
        if (!Number.isFinite(this.bodySquash) || this.bodySquash <= 0.1) this.bodySquash = 1.0;
        this.bodySquash = THREE.MathUtils.clamp(this.bodySquash, 0.78, 1.22);

        v.root.visible = true;
        v.root.position.set(v.x, v.y, v.z);
        v.root.rotation.y = v.yaw;
        v.bodyPivot.rotation.x = this.bodyPitch;

        // Traffic lighting: deceleration-driven brake lights + ~1.5 Hz blinking left/right turn signals + damaged headlight flicker
        const decel = (this.prevPlayerVehSpeed - Math.abs(v.speed)) / Math.max(0.008, dt);
        this.prevPlayerVehSpeed = Math.abs(v.speed);
        const isBrakingNow = this.currentBraking || decel > 2.2 || (throttle < -0.1 && v.speed > 0.5);
        if (v.brakeLightMat) {
          v.brakeLightMat.emissiveIntensity = isBrakingNow ? 3.8 : this.isNightTime ? 1.55 : 0.45;
        }
        const blinkOn = Math.sin(this.elapsedClock * 1.5 * Math.PI * 2) > 0;
        if (v.leftSignalMat) {
          v.leftSignalMat.emissiveIntensity = steer > 0.15 && blinkOn ? 3.2 : 0.1;
        }
        if (v.rightSignalMat) {
          v.rightSignalMat.emissiveIntensity = steer < -0.15 && blinkOn ? 3.2 : 0.1;
        }
        const curHeadlightDmg = this.vehicleDamage.get(v.id) ?? 0;
        const flickerMult = curHeadlightDmg > 55 ? (Math.sin(this.elapsedClock * 23) > -0.35 ? 0.45 : 0.08) : 1.0;
        if (v.headlightMat) {
          v.headlightMat.emissiveIntensity = (this.isNightTime ? 3.0 : 0.85) * flickerMult;
        }
        const showLights = this.isNightTime && flickerMult > 0.15;
        v.headlightGlowLeft.visible = showLights;
        v.headlightGlowRight.visible = showLights && curHeadlightDmg < 72 && v.kind !== 'motorbike' && v.kind !== 'scooter';
        // Keep clean, undistorted 3D vehicle models & proportions (no dent warp or squash!)
        v.bodyPivot.rotation.z = isTwoWheeler ? -this.bodyRoll : this.bodyRoll;
        v.bodyPivot.scale.set(1, 1, 1);
        v.wheelSpin += (v.speed * dt) / (isTwoWheeler ? 0.32 : 0.46);
        for (const w of v.wheels) w.rotation.x = v.wheelSpin;
        for (const fp of v.frontWheelPivots) fp.rotation.y = v.steerAngle;

        this.currentSpeedKmh = Math.round(Math.abs(v.speed) * 3.6);
        audioSpeedRatio = Math.abs(v.speed) / Math.max(1, baseMax);

        // Live cockpit interior & steering wheel update when in cockpit view
        if (v.cockpit && this.cameraMode === 'cockpit') {
          const spec = getVehiclePhysicsSpec(v.kind);
          v.cockpit.update(
            {
              speedKmh: this.currentSpeedKmh,
              maxSpeedKmh: Math.round(maxFwd * 3.6),
              rpm: this.activeRpm,
              gear: this.activeGear,
              fuelRatio: v.dynamics?.fuelRatio ?? 0.85,
              tempC: v.dynamics?.tempC ?? 88,
              steerAngleRad: v.steerAngle,
              steeringRatio: spec.steeringRatio,
              throttle: this.currentThrottle,
              braking: this.currentBraking,
              nightMode: this.isNightTime,
              headlightsOn: this.isNightTime || Math.abs(v.speed) > 1,
              frostLevel: this.lastSnowFactor,
            },
            this.mirrorCubeRT?.texture ?? null,
          );
        }
      }

      // Sync exterior shell / cockpit / rider visibility for active camera mode
      this.syncVehicleCameraVisibility(v);

      // Keep the actual player driverRig visibly mounted on two-wheelers in Chase / Far Chase views!
      if ((v.kind === 'motorbike' || v.kind === 'scooter') && this.isChaseCamera()) {
        const lean = -this.bodyRoll * 0.65;
        this.driverRig.root.visible = true;
        this.driverRig.root.position.set(v.x, v.y + 0.56, v.z);
        this.driverRig.root.rotation.set(0.18, v.yaw, lean);
        this.setRigPose(this.driverRig, 'leftLeg', -0.95, 0, 0);
        this.setRigPose(this.driverRig, 'rightLeg', -0.95, 0, 0);
        this.setRigPose(this.driverRig, 'leftArm', -1.05, 0, 0);
        this.setRigPose(this.driverRig, 'rightArm', -1.05, 0, 0);
        this.setRigPose(this.driverRig, 'head', -0.14, 0, 0);
        this.driverRig.updateAnimation?.(dt, 0, false, true);
        if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = false;
      }
    }

    // REAL solid non-penetrating collision physics every frame across ALL vehicles & people!
    if (!this.insideBuilding) {
      this.resolveEntityPhysics(dt);
    }

    // Floating bells & district cleared-percentage victory popup removed for uninterrupted free roam

    // Virtual coin floating popups removed (keep timer cleanly reset)
    this.popupPendingCoins = 0;
    this.popupFlushTimer = 0;

    this.audio.updateContinuous(
      !this.insideBuilding && this.playerMode === 'vehicle',
      audioSpeedRatio,
      audioSnowContact,
      this.isBoosting,
    );

    this.updatePopups(dt);
    this.updateImmersiveCamera(dt);
  }

  private updateNearbyInteractables(px: number, pz: number): void {
    let bestV: DrivableVehicle | null = null;
    let bestVDSq = 25.0; // 5.0m squared
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      const dx = v.x - px;
      const dz = v.z - pz;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestVDSq) {
        bestVDSq = dSq;
        bestV = v;
      }
    }
    this.nearbyVehicle = bestV;

    // Physical hinged doors & open-world building lifts prompt STRICTLY when close (zero instant-teleport!)
    this.nearbyBuilding = null;
    this.nearbyDoor = findNearestPhysicalDoor(this.physicalDoors, px, pz, 2.2);
    this.nearbyLift = !this.insideBuilding
      ? this.streamedInteriors.findNearbyLift(px, this.footBody.y, pz)
      : null;
    this.nearbyItem = this.worldItemSys.findNearestPickupable(px, this.footBody.y, pz, 2.25);

    // Check nearby Airport (for fastest flights!)
    this.airportNearbyName = null;
    for (let i = 0; i < this.layout.airports.length; i++) {
      const ap = this.layout.airports[i];
      const dx = ap.terminalX - px;
      const dz = ap.terminalZ - pz;
      if (dx * dx + dz * dz < 1764) { // 42m squared
        this.airportNearbyName = ap.name;
        break;
      }
    }

    // Check nearby talkable NPCs using fast squared-distance comparisons
    const loc = getDistrictAtPosition(px, pz);
    let bestNpc: NearbyPersonInfo | null = null;
    let bestNpcDSq = 33.64; // 5.8m squared
    if (this.indiaStatesRefs) {
      const stateNpcs = this.indiaStatesRefs.stateNpcs;
      for (let i = 0; i < stateNpcs.length; i++) {
        const sn = stateNpcs[i];
        if (!sn.group.visible) continue;
        const dx = sn.x - px;
        const dz = sn.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestNpcDSq) {
          bestNpcDSq = dSq;
          bestNpc = {
            id: sn.id,
            name: sn.name,
            role: sn.role,
            stateName: loc.state.name,
            districtName: sn.districtName || loc.district.name,
            language: loc.state.language,
            famousFood: loc.state.famousFood,
            fruits: loc.state.fruits.join(', '),
            climateLabel: loc.state.climateLabel,
            isIndoor: false,
          };
        }
      }
      const crowdPeople = this.indiaStatesRefs.crowdPeople;
      for (let i = 0; i < crowdPeople.length; i++) {
        const cp = crowdPeople[i];
        const dx = cp.x - px;
        const dz = cp.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestNpcDSq) {
          bestNpcDSq = dSq;
          bestNpc = {
            id: cp.id,
            name: cp.name,
            role: cp.role,
            stateName: loc.state.name,
            districtName: cp.districtName || loc.district.name,
            language: loc.state.language,
            famousFood: loc.state.famousFood,
            fruits: loc.state.fruits.join(', '),
            climateLabel: loc.state.climateLabel,
            isIndoor: false,
          };
        }
      }
      const dialoguePairs = this.indiaStatesRefs.dialoguePairs;
      for (let i = 0; i < dialoguePairs.length; i++) {
        const dp = dialoguePairs[i];
        const dx = dp.x - px;
        const dz = dp.z - pz;
        const dSq = dx * dx + dz * dz;
        if (dSq < bestNpcDSq) {
          bestNpcDSq = dSq;
          bestNpc = {
            id: `pair_${dp.id}`,
            name: dp.speakerA,
            role: dp.roleA,
            stateName: dp.stateName,
            districtName: dp.districtName,
            language: loc.state.language,
            famousFood: dp.famousFood,
            fruits: loc.state.fruits.join(', '),
            climateLabel: dp.climateLabel,
            isIndoor: false,
          };
        }
      }
    }
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      const dx = p.x - px;
      const dz = p.z - pz;
      const dSq = dx * dx + dz * dz;
      if (dSq < bestNpcDSq) {
        bestNpcDSq = dSq;
        const names = loc.district.peopleNames.length > 0 ? loc.district.peopleNames : loc.state.peopleNames;
        const localName = names[i % names.length] ?? 'Local Resident';
        bestNpc = {
          id: `ped_${i}`,
          name: localName,
          role: p.isSoldier ? 'Army Officer' : loc.district.peopleStyle || 'Local Citizen',
          stateName: loc.state.name,
          districtName: loc.district.name,
          language: loc.state.language,
          famousFood: loc.state.famousFood,
          fruits: loc.state.fruits.join(', '),
          climateLabel: loc.state.climateLabel,
          isIndoor: false,
        };
      }
    }
    this.nearbyPerson = bestNpc;

    // Check nearby Express Train or Railway Station platform
    this.trainNearby =
      Math.hypot(this.trainX - px, RAIL_TRACK_Z - pz) < 38 ||
      Math.hypot(SRINAGAR_STATION_X - px, 224 - pz) < 28 ||
      Math.hypot(JAMMU_STATION_X - px, 224 - pz) < 28;

    // Check nearby Rideable Amusement Park attractions
    this.nearbyRide = null;
    if (this.cityRefs) {
      const am = this.cityRefs.amusement;
      if (Math.hypot(am.ferrisCenter.x - px, am.ferrisCenter.z - pz) < 24) {
        this.nearbyRide = 'ferris';
      } else if (Math.hypot(am.carouselCenter.x - px, am.carouselCenter.z - pz) < 15) {
        this.nearbyRide = 'carousel';
      }
    }

    // Open-World Mansion Estate interactive triggers (Gate, Horses, Windows PC, MacBook, Library, TV, Remote, Sofas, Bed)
    this.nearMainGate = false;
    this.nearbyHorse = null;
    this.nearHorse = false;
    this.nearWindowsPc = false;
    this.nearMacLaptop = false;
    this.nearComputer = false;
    this.nearBookshelf = false;
    this.nearDressingRoom = false;
    this.nearTv = false;
    this.nearRemote = false;
    this.nearChair = false;
    this.nearBed = false;
    this.nearGardenCar = false;
    if (this.mansionEstate) {
      const gz = this.mansionEstate.gateZone;
      this.nearMainGate = Math.hypot(gz.x - px, gz.z - pz) <= gz.radius;

      if (!this.riddenHorse) {
        let bestH: EstateHorse | null = null;
        let bestHD = 3.6;
        for (const h of this.mansionEstate.horses) {
          const d = Math.hypot(h.x - px, h.z - pz);
          if (d < bestHD) {
            bestHD = d;
            bestH = h;
          }
        }
        this.nearbyHorse = bestH;
        this.nearHorse = Boolean(bestH);
      }

      const hb = this.mansionEstate.houseBounds;
      if (px >= hb.minX - 4 && px <= hb.maxX + 4 && pz >= hb.minZ - 4 && pz <= hb.maxZ + 4) {
        const mFloor: 1 | 2 = this.footBody.y >= 2.6 ? 2 : 1;
        const winZ = this.mansionEstate.windowsPcZone;
        this.nearWindowsPc =
          mFloor === winZ.floor && Math.hypot(winZ.x - px, winZ.z - pz) <= winZ.radius;
        const macZ = this.mansionEstate.macZone;
        this.nearMacLaptop =
          mFloor === macZ.floor && Math.hypot(macZ.x - px, macZ.z - pz) <= macZ.radius;
        this.nearComputer = this.nearWindowsPc || this.nearMacLaptop;

        for (const bkz of this.mansionEstate.bookshelfZones) {
          if (mFloor === bkz.floor && Math.hypot(bkz.x - px, bkz.z - pz) <= bkz.radius) {
            this.nearBookshelf = true;
            this.activeBookshelfLabel = bkz.label ?? 'Mansion Grand Study Library';
            break;
          }
        }

        const drZ = this.mansionEstate.dressingZone;
        this.nearDressingRoom =
          mFloor === drZ.floor && Math.hypot(drZ.x - px, drZ.z - pz) <= drZ.radius;

        this.nearTv = this.mansionEstate.tvZones.some(
          (tz) => tz.floor === mFloor && Math.hypot(tz.x - px, tz.z - pz) <= tz.radius,
        );
        this.nearRemote = this.mansionEstate.remoteZones.some(
          (rz) => rz.floor === mFloor && Math.hypot(rz.x - px, rz.z - pz) <= rz.radius,
        );
        this.nearChair = this.mansionEstate.chairZones.some(
          (cz) => cz.floor === mFloor && Math.hypot(cz.x - px, cz.z - pz) <= cz.radius,
        );
        this.nearBed = this.mansionEstate.bedZones.some(
          (bz) => bz.floor === mFloor && Math.hypot(bz.x - px, bz.z - pz) <= bz.radius,
        );
      }
    }
  }

  private updateNearbyPersonIndoor(): void {
    if (!this.insideBuilding || !this.activeInterior || this.activeInterior.npcMeshes.length === 0) {
      this.nearbyPerson = null;
      return;
    }
    const loc = getDistrictAtPosition(this.returnOutdoorX, this.returnOutdoorZ);
    const kind = this.insideBuilding.kind;
    const roleMap: Partial<Record<string, string[]>> = {
      armory: ['Gear Clerk', 'Target Range Instructor', 'Safety Officer'],
      pub: ['Bartender', 'Lounge DJ', 'Regular Guest'],
      fruit_market: ['Orchard Vendor', 'Fresh Juice Maker', 'Market Trader'],
      hospital: ['Doctor', 'Head Nurse', 'Receptionist'],
      school: ['School Teacher', 'Student', 'Principal'],
      university: ['Professor', 'Research Scholar', 'Student'],
      bank: ['Branch Manager', 'Bank Cashier', 'Loan Officer'],
      gym: ['Fitness Coach', 'Gym Trainer', 'Athlete'],
      showroom: ['Showroom Advisor', 'Sales Lead', 'Mechanic'],
      airport: ['Check-in Officer', 'Pilot', 'Ground Crew'],
      station: ['Station Master', 'Ticket Clerk', 'Traveler'],
      temple: ['Priest', 'Devotee'],
      mosque: ['Imam', 'Worshipper'],
      church: ['Pastor', 'Choir Member'],
      gurudwara: ['Granthi', 'Sevadar'],
      restaurant: ['Head Chef', 'Waiter', 'Diner'],
    };
    const roles = roleMap[kind] ?? ['Manager', 'Staff Member', 'Visitor'];
    const names = loc.district.peopleNames.length > 0 ? loc.district.peopleNames : loc.state.peopleNames;

    let bestIdx = -1;
    let bestD = 5.2;
    for (let i = 0; i < this.activeInterior.npcMeshes.length; i++) {
      const m = this.activeInterior.npcMeshes[i];
      const d = Math.hypot(m.position.x - this.interiorPlayerX, m.position.z - this.interiorPlayerZ);
      if (d < bestD) {
        bestD = d;
        bestIdx = i;
      }
    }
    if (bestIdx >= 0) {
      this.nearbyPerson = {
        id: `indoor_${kind}_${bestIdx}`,
        name: names[bestIdx % names.length] ?? 'Local Host',
        role: roles[bestIdx % roles.length] ?? 'Host',
        stateName: loc.state.name,
        districtName: loc.district.name,
        language: loc.state.language,
        famousFood: loc.state.famousFood,
        fruits: loc.state.fruits.join(', '),
        climateLabel: loc.state.climateLabel,
        isIndoor: true,
      };
    } else {
      this.nearbyPerson = null;
    }
  }

  private updateImmersiveCamera(dt: number): void {
    if (this.debugViewLock) {
      this.camera.position.copy(this.debugViewLock.pos);
      this.camera.lookAt(this.debugViewLock.look);
      this.camera.updateMatrixWorld();
      return;
    }
    let sx = 0;
    let sy = 0;
    if (this.shakeIntensity > 0.002) {
      sx = (Math.random() - 0.5) * this.shakeIntensity;
      sy = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 1.45);
    }

    // Boarded Airplane / Train Coach / Sawari Bus camera (cabin walk-around + scenic travel!)
    if (this.boardedTransit) {
      const b = this.boardedTransit;
      const inJourney =
        b.phase === 'door_closing' ||
        b.phase === 'departing' ||
        b.phase === 'cruising' ||
        b.phase === 'arriving';
      const cPos = b.craft.group.position;
      this.sunLight.position.set(cPos.x + this.sunOffsetX, cPos.y + this.sunOffsetY, cPos.z + this.sunOffsetZ);
      this.sunLight.target.position.set(cPos.x, cPos.y, cPos.z);

      if (inJourney) {
        b.craft.exteriorRoofGroup.visible = this.cameraMode !== 'cockpit';
        if (this.cameraMode === 'cockpit') {
          b.craft.localToWorld(b.localX + 0.15, b.localY + 1.05, b.localZ, _vec3A);
          b.craft.localToWorld(b.localX + 24, b.localY + 0.85, b.localZ, _vec3B);
          this.camera.position.copy(_vec3A);
          this.camera.lookAt(_vec3B);
        } else {
          const distBack = b.mode === 'flight' ? 28 : b.mode === 'train' ? 22 : 16;
          const heightUp = b.mode === 'flight' ? 10 : b.mode === 'train' ? 8.5 : 6.2;
          const sideZ = b.mode === 'flight' ? 18 : 14;
          const yaw = b.craft.group.rotation.y;
          const dir = Math.cos(yaw) >= 0 ? 1 : -1;
          _vec3A.set(cPos.x - dir * distBack + sx, cPos.y + heightUp + sy, cPos.z + sideZ);
          _vec3B.set(cPos.x + dir * 10, cPos.y + 1.5, cPos.z);
          this.camPos.lerp(_vec3A, Math.min(1, dt * 6));
          this.camLook.lerp(_vec3B, Math.min(1, dt * 7));
          this.camera.position.copy(this.camPos);
          this.camera.lookAt(this.camLook);
        }
      } else {
        b.craft.exteriorRoofGroup.visible = false;
        b.craft.localToWorld(b.localX, b.localY, b.localZ, _vec3A);
        const worldYaw = b.craft.group.rotation.y + b.localYaw + this.camYawOrbit;
        const fx = Math.sin(worldYaw);
        const fz = Math.cos(worldYaw);
        if (this.cameraMode === 'cockpit' || this.cameraMode === 'hood') {
          this.camera.position.set(_vec3A.x, _vec3A.y + 1.45, _vec3A.z);
          this.camera.lookAt(_vec3A.x + fx * 10, _vec3A.y + 1.25 + this.camPitchOrbit * 3, _vec3A.z + fz * 10);
        } else {
          const dist = this.cameraMode === 'far_chase' ? 6.2 : 4.2;
          _vec3B.set(_vec3A.x - fx * dist + sx, _vec3A.y + 2.5 + sy, _vec3A.z - fz * dist);
          this.camPos.lerp(_vec3B, Math.min(1, dt * 10));
          this.camLook.lerp(_vec3C.set(_vec3A.x + fx * 1.8, _vec3A.y + 1.2, _vec3A.z + fz * 1.8), Math.min(1, dt * 12));
          this.camera.position.copy(this.camPos);
          this.camera.lookAt(this.camLook);
        }
      }
      return;
    }

    // Fastest interstate flight camera!
    if (this.activeFlight) {
      const f = this.activeFlight;
      const t = THREE.MathUtils.clamp(f.elapsed / f.duration, 0, 1);
      const dir = f.toX >= f.fromX ? 1 : -1;
      const jpos = f.jetGroup.position;
      _vec3A.set(jpos.x - dir * 32 + sx, jpos.y + 11 + sy, jpos.z + 28);
      _vec3B.set(jpos.x + dir * 24, jpos.y - 2 - (1 - Math.sin(t * Math.PI)) * 6, jpos.z);
      this.camPos.lerp(_vec3A, Math.min(1, dt * 7));
      this.camLook.lerp(_vec3B, Math.min(1, dt * 7));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    // Train riding scenic window / elevated chase camera
    if (this.trainRiding) {
      const dir = this.trainDir;
      _vec3A.set(this.trainX - dir * 18 + sx, 11.5 + sy, RAIL_TRACK_Z + 22);
      _vec3B.set(this.trainX + dir * 24, 3.5, RAIL_TRACK_Z);
      this.camPos.lerp(_vec3A, Math.min(1, dt * 6));
      this.camLook.lerp(_vec3B, Math.min(1, dt * 6));
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
      return;
    }

    // Amusement Park riding camera
    if (this.activeRide && this.cityRefs) {
      const am = this.cityRefs.amusement;
      if (this.activeRide === 'ferris') {
        const ang = this.ferrisAngle;
        const gx = am.ferrisCenter.x + Math.cos(ang) * am.ferrisRadius;
        const gy = am.ferrisCenter.y + Math.sin(ang) * am.ferrisRadius;
        const gz = am.ferrisCenter.z;
        this.camera.position.set(gx, gy - 0.2, gz + 3.2);
        this.camera.lookAt(am.ferrisCenter.x + Math.cos(ang + 0.5) * 30, Math.max(8, gy - 2), am.ferrisCenter.z - 40);
      } else {
        const ang = this.carouselAngle;
        const cx = am.carouselCenter.x + Math.cos(ang) * 5.6;
        const cz = am.carouselCenter.z + Math.sin(ang) * 5.6;
        this.camera.position.set(cx, 3.1, cz);
        this.camera.lookAt(cx - Math.sin(ang) * 14, 2.2, cz + Math.cos(ang) * 14);
      }
      return;
    }

    if (this.insideBuilding && this.activeInterior) {
      const yaw = this.footYaw + this.camYawOrbit;
      const fwdX = Math.sin(yaw);
      const fwdZ = Math.cos(yaw);
      const py = INTERIOR_ORIGIN_Y + this.interiorPlayerY;
      if (this.cameraMode === 'cockpit' || this.cameraMode === 'hood') {
        this.camera.position.set(this.interiorPlayerX, py + 1.68, this.interiorPlayerZ);
        this.camera.lookAt(
          this.interiorPlayerX + fwdX * 6,
          py + 1.55 + this.camPitchOrbit * 2.5,
          this.interiorPlayerZ + fwdZ * 6,
        );
      } else {
        const dist = this.cameraMode === 'far_chase' ? 6.4 : 4.6;
        const desiredX = THREE.MathUtils.clamp(
          this.interiorPlayerX - fwdX * dist,
          -this.activeInterior.halfW + 0.4,
          this.activeInterior.halfW - 0.4,
        );
        const desiredZ = THREE.MathUtils.clamp(
          this.interiorPlayerZ - fwdZ * dist,
          -this.activeInterior.halfD + 0.4,
          this.activeInterior.halfD - 0.4,
        );
        const ceilMax = this.activeInterior.ceilHeight
          ? INTERIOR_ORIGIN_Y + this.activeInterior.ceilHeight - 0.35
          : INTERIOR_ORIGIN_Y + 20;
        const desiredCamY = Math.min(py + 2.45 + sy, ceilMax);
        const alphaPos = 1 - Math.exp(-10 * dt);
        const alphaRot = 1 - Math.exp(-12 * dt);
        this.camPos.lerp(_vec3A.set(desiredX + sx, desiredCamY, desiredZ), alphaPos);
        this.camLook.lerp(_vec3B.set(this.interiorPlayerX + fwdX * 2.2, py + 1.55, this.interiorPlayerZ + fwdZ * 2.2), alphaRot);
        this.camera.position.copy(this.camPos);
        this.camera.lookAt(this.camLook);
      }
      return;
    }

    const focus = this.getPlayerFocus();
    const totalYaw = focus.yaw + this.camYawOrbit;
    const fwdX = Math.sin(totalYaw);
    const fwdZ = Math.cos(totalYaw);
    const rightX = Math.cos(totalYaw);
    const rightZ = -Math.sin(totalYaw);

    // Anchor shadow frustum tightly around the player using latitude-accurate solar arc
    this.sunLight.position.set(focus.x + this.sunOffsetX, this.sunOffsetY, focus.z + this.sunOffsetZ);
    this.sunLight.target.position.set(focus.x, 0, focus.z);

    const v = this.playerMode === 'vehicle' ? this.activeVehicle : null;
    const baseY = v ? v.y : this.footBody.y;
    const isHeli = v?.kind === 'helicopter';
    const isJcb = v?.kind === 'jcb';
    const speedRatio = THREE.MathUtils.clamp(this.currentSpeedKmh / 150, 0, 1);

    // Subtle high-speed micro-shake above 120 km/h
    if (v && !isHeli && this.currentSpeedKmh > 120) {
      const hs = ((this.currentSpeedKmh - 120) / 80) * 0.055;
      sx += (Math.random() - 0.5) * hs;
      sy += (Math.random() - 0.5) * hs * 0.7;
    }

    // Dynamic speed-scaled FOV (Close mode uses crisp 48° macro inspection FOV!)
    const targetFov =
      this.cameraMode === 'cockpit'
        ? 74 + speedRatio * 4
        : this.cameraMode === 'close'
          ? 48 + speedRatio * 4
          : this.cameraMode === 'hood'
            ? 64 + speedRatio * 12
            : this.cameraMode === 'far_chase'
              ? 64 + speedRatio * 11
              : 60 + speedRatio * 12;
    const fovAlpha = 1 - Math.exp(-6.5 * dt);
    const nextFov = THREE.MathUtils.lerp(this.camera.fov, targetFov, fovAlpha);
    if (Math.abs(nextFov - this.camera.fov) > 0.05) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }

    // 1. COCKPIT / INTERIOR CAMERA (driver eye point ~0.6m above seat, offset left of center)
    if (this.cameraMode === 'cockpit') {
      if (this.playerMode === 'on_foot') {
        this.camera.position.set(focus.x + sx, baseY + 1.72 + sy, focus.z);
        this.camera.lookAt(focus.x + fwdX * 18, baseY + 1.55 + this.camPitchOrbit * 6, focus.z + fwdZ * 18);
      } else if (v?.cockpit) {
        this.syncVehicleCameraVisibility(v);
        const eyeLocal = v.cockpit.eyeLocalPos;
        _vec3A.copy(eyeLocal);
        _vec3A.applyEuler(v.bodyPivot.rotation);
        _vec3A.applyAxisAngle(_vec3C.set(0, 1, 0), v.yaw);
        this.camera.position.set(v.x + _vec3A.x + sx, baseY + _vec3A.y + sy, v.z + _vec3A.z);
        const lookDist = 28;
        this.camera.lookAt(
          v.x + _vec3A.x + fwdX * lookDist,
          baseY + _vec3A.y - 0.55 + this.camPitchOrbit * 7,
          v.z + _vec3A.z + fwdZ * lookDist,
        );
      } else {
        const eyeH = baseY + (isHeli ? 2.15 : isJcb ? 2.72 : 1.48);
        const eyeFwd = isHeli ? 1.15 : isJcb ? 0.35 : 0.25;
        const eyeLeft = isHeli || isJcb ? 0 : -0.32;
        this.camera.position.set(focus.x + fwdX * eyeFwd + rightX * eyeLeft + sx, eyeH + sy, focus.z + fwdZ * eyeFwd + rightZ * eyeLeft);
        this.camera.lookAt(focus.x + fwdX * 26, eyeH - 0.5 + this.camPitchOrbit * 7, focus.z + fwdZ * 26);
      }
      return;
    }

    // 2. HOOD CAMERA (clean forward racing vantage right over hood/windshield cowl)
    if (this.cameraMode === 'hood') {
      if (v) this.syncVehicleCameraVisibility(v);
      const hoodH = baseY + (isHeli ? 2.2 : isJcb ? 2.9 : v?.kind === 'bus' ? 2.65 : 1.38);
      const hoodFwd = isHeli ? 1.8 : isJcb ? 1.45 : v?.kind === 'bus' ? 4.1 : 1.35;
      this.camera.position.set(focus.x + fwdX * hoodFwd + sx, hoodH + sy, focus.z + fwdZ * hoodFwd);
      this.camera.lookAt(focus.x + fwdX * 32, hoodH - 0.45 + this.camPitchOrbit * 7, focus.z + fwdZ * 32);
      return;
    }

    // 3. CHASE (default), CLOSE-UP INSPECT & 4. FAR CHASE — bounding-sphere framing
    if (v) this.syncVehicleCameraVisibility(v);
    const radius = v ? (v.boundingRadius ?? v.radius * 1.45) : 1.4;
    const isClose = this.cameraMode === 'close';
    const halfFovRad = THREE.MathUtils.degToRad((this.cameraMode === 'far_chase' ? 64 : isClose ? 48 : 60) * 0.5);
    const frameFactor = this.cameraMode === 'far_chase' ? 1.62 : isClose ? 0.78 : 1.15;
    const framedDist = (radius / Math.sin(halfFovRad)) * frameFactor;
    const dist =
      this.playerMode === 'on_foot'
        ? this.cameraMode === 'far_chase' ? 7.8 : isClose ? 2.55 : 5.4
        : isHeli
          ? Math.max(17.5, framedDist * 1.15)
          : isClose
            ? Math.max(3.6, radius * 1.2)
            : THREE.MathUtils.clamp(framedDist, 5.2, 18.5);
    const visualCenterY = v ? (v.visualCenterY ?? 1.25) : 1.25;
    const height =
      baseY +
      (this.playerMode === 'on_foot'
        ? this.cameraMode === 'far_chase' ? 3.2 : isClose ? 1.55 : 2.35
        : isHeli
          ? 7.2
          : isClose
            ? Math.max(1.55, visualCenterY + 0.55)
            : Math.max(2.35, visualCenterY + dist * (this.cameraMode === 'far_chase' ? 0.34 : 0.28)));
    const lookAhead = this.playerMode === 'on_foot' ? (isClose ? 0.8 : 3.8) : isHeli ? 10.0 : Math.min(5.0, radius * 0.65);
    const lookH = baseY + visualCenterY;

    const minCamY = this.isUnderwater ? baseY - 1.5 : baseY + 1.15;
    const pitchH = THREE.MathUtils.clamp(height + this.camPitchOrbit * 4.5, minCamY, baseY + 20.0);
    let desiredCamX = focus.x - fwdX * dist;
    let desiredCamZ = focus.z - fwdZ * dist;

    // Spring-arm raycast camera collision via slab-method raycastAabb2D so walls never obscure vehicle
    if (!isHeli && this.combinedObstacles.length > 0) {
      const rdx = desiredCamX - focus.x;
      const rdz = desiredCamZ - focus.z;
      const rayLen = Math.hypot(rdx, rdz);
      if (rayLen > 0.2) {
        const ndx = rdx / rayLen;
        const ndz = rdz / rayLen;
        let closestT = rayLen;
        for (let i = 0; i < this.combinedObstacles.length; i++) {
          const hitT = raycastAabb2D(focus.x, focus.z, ndx, ndz, closestT, this.combinedObstacles[i]);
          if (hitT !== null && hitT < closestT) {
            closestT = hitT;
          }
        }
        if (closestT < rayLen) {
          const pullDist = Math.max(1.8, closestT - 0.65);
          desiredCamX = focus.x + ndx * pullDist;
          desiredCamZ = focus.z + ndz * pullDist;
        }
      }
    }

    _vec3A.set(desiredCamX + sx, pitchH + sy, desiredCamZ);
    _vec3B.set(focus.x + fwdX * lookAhead, lookH, focus.z + fwdZ * lookAhead);

    // Second-order critically-damped spring camera smoothing (zero jitter, physical weight!)
    const posDist = Math.hypot(this.camPosSpring.x - _vec3A.x, this.camPosSpring.z - _vec3A.z);
    if (posDist > 60) {
      // Snap cleanly on teleport / respawn instead of flying across the map
      this.camPosSpring.x = _vec3A.x;
      this.camPosSpring.y = _vec3A.y;
      this.camPosSpring.z = _vec3A.z;
      this.camPosSpring.vx = 0;
      this.camPosSpring.vy = 0;
      this.camPosSpring.vz = 0;
      this.camLookSpring.x = _vec3B.x;
      this.camLookSpring.y = _vec3B.y;
      this.camLookSpring.z = _vec3B.z;
      this.camLookSpring.vx = 0;
      this.camLookSpring.vy = 0;
      this.camLookSpring.vz = 0;
    } else {
      stepCameraSpring(this.camPosSpring, _vec3A.x, _vec3A.y, _vec3A.z, 0.16, dt);
      stepCameraSpring(this.camLookSpring, _vec3B.x, _vec3B.y, _vec3B.z, 0.11, dt);
    }
    this.camPos.set(this.camPosSpring.x, this.camPosSpring.y, this.camPosSpring.z);
    this.camLook.set(this.camLookSpring.x, this.camLookSpring.y, this.camLookSpring.z);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);
  }

  private isChaseCamera(): boolean {
    return this.cameraMode === 'chase' || this.cameraMode === 'close' || this.cameraMode === 'far_chase';
  }

  private syncVehicleCameraVisibility(v: DrivableVehicle): void {
    const isTwoWheeler = v.kind === 'motorbike' || v.kind === 'scooter';
    const isActive = this.playerMode === 'vehicle' && this.activeVehicle === v;
    const inCockpit = this.cameraMode === 'cockpit' && isActive;
    if (isActive) {
      // Never hide the active vehicle (even when stalled at 99% engine damage)
      v.root.visible = true;
    }
    if (v.exteriorShell && v.cockpit) {
      v.exteriorShell.visible = !inCockpit;
      v.cockpit.group.visible = inCockpit;
    }
    if (isTwoWheeler && isActive) {
      // Show player's own dressed driverRig (never hide both!)
      if (v.riderGroup) v.riderGroup.visible = false;
      this.driverRig.root.visible = this.isChaseCamera();
    } else if (isActive) {
      // Enclosed vehicle (taxi/car/suv/bus): hide on-foot player rig and any un-seated rider mesh
      // so the player is never seen standing in a static T-pose!
      this.driverRig.root.visible = false;
      if (v.riderGroup) v.riderGroup.visible = false;
      if (v.driverGroup && v.driverGroup !== v.riderGroup && !this.bookedRide) {
        v.driverGroup.visible = false;
      }
    } else {
      if (v.riderGroup) {
        v.riderGroup.visible = Boolean(v.isTraffic && isTwoWheeler);
      }
      if (v.driverGroup && v.driverGroup !== v.riderGroup && !this.bookedRide) {
        v.driverGroup.visible = Boolean(v.isTraffic && !isTwoWheeler);
      }
    }
  }

  private updateLiveMirrorReflections(dt: number): void {
    if (this.isSoftwareGl || this.isWebGpu || !this.mirrorCubeCam || this.insideBuilding || this.cameraMode !== 'cockpit') return;
    const v = this.activeVehicle;
    if (!v?.cockpit) return;
    const hz = QUALITY_PRESETS[this.qualityPreset].mirrorRefreshHz;
    if (hz <= 0) return;
    this.mirrorRefreshAccum += dt;
    if (this.mirrorRefreshAccum < 1 / hz) return;
    this.mirrorRefreshAccum = 0;

    // Capture world around vehicle with cockpit/shell temporarily hidden so mirrors show the real road behind!
    const prevVis = v.root.visible;
    v.root.visible = false;
    try {
      this.mirrorCubeCam.position.set(v.x, v.y + 1.5, v.z);
      this.mirrorCubeCam.update(this.renderer, this.scene);
    } finally {
      v.root.visible = prevVis;
    }
  }

  private clearSnowTilesUnderJCB(jcb: DrivableVehicle, halfWidth: number): number {
    if (!this.snowTileMesh) return 0;
    const fwdX = Math.sin(jcb.yaw);
    const fwdZ = Math.cos(jcb.yaw);
    const rightX = Math.cos(jcb.yaw);
    const rightZ = -Math.sin(jcb.yaw);
    const bladeX = jcb.x + fwdX * 2.4;
    const bladeZ = jcb.z + fwdZ * 2.4;

    const searchR = halfWidth + TILE_STEP;
    const minBx = Math.floor((bladeX - searchR) / 4);
    const maxBx = Math.floor((bladeX + searchR) / 4);
    const minBz = Math.floor((bladeZ - searchR) / 4);
    const maxBz = Math.floor((bladeZ + searchR) / 4);

    let cleared = 0;
    for (let bz = minBz; bz <= maxBz; bz++) {
      for (let bx = minBx; bx <= maxBx; bx++) {
        const bucket = this.tileBuckets.get(`${bx},${bz}`);
        if (!bucket) continue;
        for (const idx of bucket) {
          const tile = this.snowTiles[idx];
          if (tile.cleared) continue;
          const dx = tile.x - bladeX;
          const dz = tile.z - bladeZ;
          const localSide = Math.abs(dx * rightX + dz * rightZ);
          const localFwd = Math.abs(dx * fwdX + dz * fwdZ);
          if (localSide <= halfWidth + 0.6 && localFwd <= 2.45) {
            tile.cleared = true;
            this.clearedTileCount++;
            cleared++;

            // Hide tile far below world & scale to 0 -> 100% spotless non-flickering asphalt!
            _dummy.position.set(tile.x, -500, tile.z);
            _dummy.scale.setScalar(0);
            _dummy.updateMatrix();
            this.snowTileMesh.setMatrixAt(idx, _dummy.matrix);

            const isGold = getComboMultiplier(this.comboStreak) >= 3;
            for (let p = 0; p < 2; p++) {
              const outDir = Math.random() > 0.3 ? 1 : -1;
              this.spawnSpray(
                tile.x,
                0.45,
                tile.z,
                rightX * outDir * (2.8 + Math.random() * 2.8) + fwdX * 1.4,
                2.5 + Math.random() * 2.4,
                rightZ * outDir * (2.8 + Math.random() * 2.8) + fwdZ * 1.4,
                isGold && Math.random() > 0.72,
              );
            }
          }
        }
      }
    }

    if (cleared > 0) {
      this.snowTileMesh.instanceMatrix.needsUpdate = true;
      this.comboStreak += cleared;
      this.comboTimer = this.comboMaxTime;
      const mult = getComboMultiplier(this.comboStreak);
      if (mult > this.lastComboMult) {
        this.lastComboMult = mult;
        this.audio.playComboTierUp(mult);
        this.spawnPopup(`COMBO ×${mult}!`, jcb.x, 3.8, jcb.z, '#ffca62');
        this.shakeIntensity = Math.min(0.28, this.shakeIntensity + 0.08);
      }
      if (mult > this.maxComboThisShift) this.maxComboThisShift = mult;

      const coinMult = 1 + (this.save.upgrades.comboMagnet - 1) * 0.16;
      const earned = Math.max(1, Math.round(cleared * 2.8 * mult * this.layout.coinMultiplier * coinMult));
      this.shiftCoins += earned;
      this.save.coins += earned;
      this.score += Math.round(cleared * 28 * mult);

      this.lastPluckTiles += cleared;
      if (this.lastPluckTiles >= 2) {
        this.lastPluckTiles = 0;
        this.audio.playSnowPluck(mult, this.comboStreak);
      }
    }

    return cleared;
  }

  private updateTrafficVehicles(dt: number): void {
    this.updatePolicePursuitState(dt);
    const cur = this.getPlayerFocus();
    const estAltitudeM = this.currentStateId === 'jk' || this.currentStateId === 'la' ? 1620 : 120;
    const maxTrafficPool = QUALITY_PRESETS[this.qualityPreset].maxActiveTraffic;
    let activeTrafficCount = 0;
    if (!Number.isNaN(this.lastPoolPlayerX)) {
      const mdx = cur.x - this.lastPoolPlayerX;
      const mdz = cur.z - this.lastPoolPlayerZ;
      const mlen = Math.hypot(mdx, mdz);
      if (mlen > 0.05) {
        this.poolTravelDirX = mdx / mlen;
        this.poolTravelDirZ = mdz / mlen;
      }
    }
    this.lastPoolPlayerX = cur.x;
    this.lastPoolPlayerZ = cur.z;

    for (const v of this.vehicles) {
      // Airborne AI Army Helicopter circling above Gulmarg Pass & Military Camp!
      if (v.isAirPatrol && v !== this.activeVehicle) {
        const cx = v.patrolCx ?? 1020;
        const cz = v.patrolCz ?? -80;
        const rad = v.patrolRadius ?? 95;
        const alt = v.patrolAlt ?? 34;
        v.patrolAngle = (v.patrolAngle ?? 0) + dt * 0.28;
        const nx = cx + Math.cos(v.patrolAngle) * rad;
        const nz = cz + Math.sin(v.patrolAngle) * rad;
        v.yaw = Math.atan2(nx - v.x, nz - v.z);
        v.x = nx;
        v.z = nz;
        v.y = alt + Math.sin(this.elapsedClock * 0.8) * 1.8;
        v.root.position.set(v.x, v.y, v.z);
        v.root.rotation.y = v.yaw;
        v.bodyPivot.rotation.z = -0.18;
        v.bodyPivot.rotation.x = 0.08;
        if (v.mainRotor) v.mainRotor.rotation.y += dt * 26;
        if (v.tailRotor) v.tailRotor.rotation.x += dt * 32;
        continue;
      }

      // Flash police patrol roof beacons whenever actively pursuing (after dispatch) or driven
      if (v.policeBeacons) {
        const activeFlash = (this.wantedLevel > 0 && this.policeDispatched) || v === this.activeVehicle;
        const phase = Math.sin(this.elapsedClock * 16) > 0;
        (v.policeBeacons.red.material as THREE.MeshBasicMaterial).color.setHex(
          activeFlash && phase ? 0xef4444 : 0x450a0a,
        );
        (v.policeBeacons.blue.material as THREE.MeshBasicMaterial).color.setHex(
          activeFlash && !phase ? 0x3b82f6 : 0x0c1a3a,
        );
      }

      const isPolicePursuit = Boolean(v.isPoliceCar && this.wantedLevel > 0 && this.policeDispatched && !this.insideBuilding);
      if ((!v.isTraffic && !isPolicePursuit) || v === this.activeVehicle) {
        continue;
      }
      if (!isPolicePursuit && (!v.routeAxis || v.routeMin === undefined || v.routeMax === undefined)) {
        continue;
      }

      if (v.accidentPauseTimer && v.accidentPauseTimer > 0) {
        v.accidentPauseTimer = Math.max(0, v.accidentPauseTimer - dt);
      }

      // Free Fire active traffic pool cap (4 on Low 4GB, 8 on Medium) + 110m ring-buffer wrap
      let dxVeh = v.x - cur.x;
      let dzVeh = v.z - cur.z;
      let distToPlayer = Math.hypot(dxVeh, dzVeh);
      const trafficCullDist = Math.min(110, WORLD_CONFIG.trafficActiveRadius, Math.max(85, this.renderTiers.tier3DynamicActor));

      if (!isPolicePursuit && distToPlayer > trafficCullDist) {
        // Wrap traffic vehicles that fell >110m behind smoothly ahead of travel direction
        const behind = dxVeh * this.poolTravelDirX + dzVeh * this.poolTravelDirZ;
        if (behind < -75 && v.routeAxis === 'x' && v.routeMin !== undefined && v.routeMax !== undefined) {
          const wrapX = cur.x + this.poolTravelDirX * 72;
          if (wrapX >= v.routeMin && wrapX <= v.routeMax) {
            v.x = wrapX;
            dxVeh = v.x - cur.x;
            distToPlayer = Math.hypot(dxVeh, dzVeh);
          }
        }
      }

      if (!isPolicePursuit && (distToPlayer > trafficCullDist || activeTrafficCount >= maxTrafficPool)) {
        if (v.root.visible) v.root.visible = false;
        continue;
      }
      if (!isPolicePursuit) activeTrafficCount++;
      if (isPolicePursuit && distToPlayer > 320) {
        // Reposition far-away pursuing patrol car onto a distant perimeter road (never beside player)
        const angle = Math.atan2(cur.z, cur.x) + (v.id === 'police_car_1' ? 0.6 : -0.6);
        v.x = THREE.MathUtils.clamp(cur.x + Math.cos(angle) * 155, WORLD_BOUNDS.minX + 10, WORLD_BOUNDS.maxX - 10);
        v.z = THREE.MathUtils.clamp(cur.z + Math.sin(angle) * 155, WORLD_BOUNDS.minZ + 10, WORLD_BOUNDS.maxZ - 10);
        v.yaw = Math.atan2(cur.x - v.x, cur.z - v.z);
        v.speed = 14;
        if (v.dynamics) v.dynamics.vzLocal = 14;
      }
      if (!v.root.visible) v.root.visible = true;

      const dir = v.routeDir ?? 1;
      const laneAxis = v.routeAxis ?? 'x';
      const fwdX = isPolicePursuit ? Math.sin(v.yaw) : laneAxis === 'x' ? dir : 0;
      const fwdZ = isPolicePursuit ? Math.cos(v.yaw) : laneAxis === 'z' ? dir : 0;

      let blocked = (v.accidentPauseTimer ?? 0) > 0;
      let steerInput = 0;

      if (isPolicePursuit) {
        // Active Police Interceptor pursuit: intercept & block the player using shared physics!
        const pdx = cur.x - v.x;
        const pdz = cur.z - v.z;
        const targetYaw = Math.atan2(pdx, pdz);
        let diff = targetYaw - v.yaw;
        diff = Number.isFinite(diff) ? Math.atan2(Math.sin(diff), Math.cos(diff)) : 0;
        steerInput = THREE.MathUtils.clamp(diff * 1.45, -1, 1);
        if (distToPlayer < v.radius + 3.8 && Math.abs(this.currentSpeedKmh) < 12) {
          blocked = true;
        }
      } else {
        // Smart road safety: player auto-dodges sideways; traffic stops at pedestrians, signals & crashes
        if (!this.insideBuilding) {
          const pdx = cur.x - v.x;
          const pdz = cur.z - v.z;
          const pAhead = pdx * fwdX + pdz * fwdZ;
          const pSignedSide = pdx * fwdZ - pdz * fwdX;
          const pSide = Math.abs(pSignedSide);

          if (this.playerMode === 'on_foot' && pAhead > 0.3 && pAhead < v.radius + 8.5 && pSide < v.radius + 2.2) {
            const dodgeSign = pSignedSide >= 0 ? 1 : -1;
            const stepX = fwdZ * dodgeSign * dt * 5.8;
            const stepZ = -fwdX * dodgeSign * dt * 5.8;
            const safe = this.resolveCollisions(
              THREE.MathUtils.clamp(this.footX + stepX, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX),
              THREE.MathUtils.clamp(this.footZ + stepZ, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ),
              0.58,
            );
            this.footX = safe.x;
            this.footZ = safe.z;
            this.driverRig.root.position.set(this.footX, 0.1, this.footZ);
          }

          if (pAhead > 0.25 && pAhead < v.radius + 6.2 && pSide < v.radius + 1.9) {
            blocked = true;
            if (this.playerMode === 'on_foot' && (this.hornCooldowns.get(v.id) ?? 0) <= 0) {
              this.hornCooldowns.set(v.id, 4.6);
              this.audio.playCarHorn();
              const lang = getPrimaryLanguageForState(this.currentStateId);
              this.trafficAlert = {
                vehicleName: v.name,
                shoutText: lang.moveAsideShout,
                language: lang.label,
              };
              this.trafficAlertTimer = 3.8;
              this.spawnPopup('Dodging!', this.footX, 2.35, this.footZ, '#fda4af');
            }
          }
        }
        if (!blocked && distToPlayer < 60) {
          for (const p of this.pedestrians) {
            if (p.state === 'airborne' || p.state === 'downed') continue;
            const dx = p.x - v.x;
            const dz = p.z - v.z;
            if (Math.abs(dx) > 12 || Math.abs(dz) > 12) continue;
            const ahead = dx * fwdX + dz * fwdZ;
            const signedSide = dx * fwdZ - dz * fwdX;
            const side = Math.abs(signedSide);
            if (ahead > 0.2 && ahead < v.radius + 5.8 && side < v.radius + 1.4) {
              blocked = true;
              const yieldSign = signedSide >= 0 ? 1 : -1;
              p.x += fwdZ * yieldSign * dt * 3.8;
              p.z += -fwdX * yieldSign * dt * 3.8;
              p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
              if ((this.hornCooldowns.get(v.id) ?? 0) <= 0) {
                this.hornCooldowns.set(v.id, 5.5);
                if (distToPlayer < 36) this.audio.playCarHorn();
              }
              break;
            }
          }
        }
        if (!blocked && (laneAxis === 'x' || laneAxis === 'z')) {
          if (this.worldSystems.shouldVehicleStopForSignal(v.x, v.z, laneAxis, dir)) {
            blocked = true;
          }
        }
        let laneShift = 0;
        if (!blocked && distToPlayer < 60) {
          for (const other of this.vehicles) {
            if (other === v || other.y > 1.5) continue;
            const dx = other.x - v.x;
            const dz = other.z - v.z;
            const ahead = dx * fwdX + dz * fwdZ;
            const signedSide = dx * fwdZ - dz * fwdX;
            const side = Math.abs(signedSide);
            if (ahead > 0.2 && ahead < v.radius + other.radius + 4.4 && side < v.radius + other.radius - 0.1) {
              if (Math.abs(other.speed) < 0.8 && ahead > v.radius + other.radius + 0.8) {
                laneShift = signedSide >= 0 ? -1 : 1;
              } else {
                blocked = true;
              }
              break;
            }
          }
        }

        // Flip direction cleanly at route bounds & steer smoothly toward desired road heading
        if (laneAxis === 'x') {
          if (v.x > (v.routeMax ?? 900)) v.routeDir = -1;
          if (v.x < (v.routeMin ?? -900)) v.routeDir = 1;
        } else {
          if (v.z > (v.routeMax ?? 900)) v.routeDir = -1;
          if (v.z < (v.routeMin ?? -900)) v.routeDir = 1;
        }
        const desiredYaw = laneAxis === 'x'
          ? ((v.routeDir ?? 1) === 1 ? Math.PI / 2 : -Math.PI / 2)
          : ((v.routeDir ?? 1) === 1 ? 0 : Math.PI);
        let yawDiff = desiredYaw - v.yaw;
        yawDiff = Number.isFinite(yawDiff) ? Math.atan2(Math.sin(yawDiff), Math.cos(yawDiff)) : 0;
        steerInput = THREE.MathUtils.clamp(yawDiff * 1.4 + laneShift * 0.28, -1, 1);
      }

      // Run BOTH AI traffic & Police interceptors through the EXACT SAME Pacejka physics controller!
      if (!v.dynamics) {
        v.dynamics = createVehicleDynamicsState(v.x, v.z, v.yaw, v.kind);
      }
      const dyn = v.dynamics;
      const aiDmgPct = this.vehicleDamage.get(v.id) ?? 0;
      const aiDmgRatio = THREE.MathUtils.clamp(aiDmgPct / 100, 0, 1);
      const cruiseTarget = isPolicePursuit ? 21.0 + this.wantedLevel * 2.4 : (v.aiSpeed ?? 10.5);
      const throttleInput = blocked
        ? (Math.abs(v.speed) > 0.6 ? -0.9 : 0)
        : v.speed < cruiseTarget
          ? Math.min(1, (cruiseTarget - v.speed) * 0.28)
          : 0.05;

      const stepOut = stepVehicleDynamics(
        dyn,
        v.kind,
        throttleInput,
        steerInput,
        isPolicePursuit && this.wantedLevel >= 2,
        estAltitudeM,
        1.0,
        dt,
        aiDmgRatio,
      );

      v.speed = THREE.MathUtils.clamp(stepOut.forwardSpeed, -6, cruiseTarget * 1.15);
      dyn.vzLocal = v.speed;
      v.yaw += stepOut.yawDelta;
      v.steerAngle = stepOut.steerRad;

      const vFwdX = Math.sin(v.yaw);
      const vFwdZ = Math.cos(v.yaw);
      const vRightX = Math.cos(v.yaw);
      const vRightZ = -Math.sin(v.yaw);

      let nextX = THREE.MathUtils.clamp(
        v.x + (vFwdX * v.speed + vRightX * stepOut.lateralSpeed) * dt,
        WORLD_BOUNDS.minX,
        WORLD_BOUNDS.maxX,
      );
      let nextZ = THREE.MathUtils.clamp(
        v.z + (vFwdZ * v.speed + vRightZ * stepOut.lateralSpeed) * dt,
        WORLD_BOUNDS.minZ,
        WORLD_BOUNDS.maxZ,
      );

      // Keep regular lane traffic gently inside road lanes unless reacting to a crash
      if (!isPolicePursuit && !blocked && Math.abs(v.speed) > 0.5) {
        const nearestRoad = this.layout.roads.reduce<typeof this.layout.roads[number] | null>((best, r) => {
          if (!best) return r;
          const db = Math.hypot(nextX - best.cx, nextZ - best.cz);
          const dr = Math.hypot(nextX - r.cx, nextZ - r.cz);
          return dr < db ? r : best;
        }, null);
        if (nearestRoad && Math.abs(nextX - nearestRoad.cx) <= nearestRoad.w * 0.5 + 4 && Math.abs(nextZ - nearestRoad.cz) <= nearestRoad.d * 0.5 + 4) {
          if (laneAxis === 'x') {
            const halfLane = Math.max(1.8, nearestRoad.d * 0.5 - v.radius - 0.8);
            nextZ = THREE.MathUtils.clamp(nextZ, nearestRoad.cz - halfLane, nearestRoad.cz + halfLane);
          } else {
            const halfLane = Math.max(1.8, nearestRoad.w * 0.5 - v.radius - 0.8);
            nextX = THREE.MathUtils.clamp(nextX, nearestRoad.cx - halfLane, nearestRoad.cx + halfLane);
          }
        }
      }

      const sat = this.resolveVehicleVsWorldSat(v, nextX, nextZ);
      if (sat.hit) {
        const imp = Math.hypot(v.speed, stepOut.lateralSpeed);
        v.speed *= -0.22;
        dyn.vzLocal = v.speed;
        if (imp > 2.5) {
          this.applyVehicleDamage(v, imp, sat.x, sat.z, sat.nx, sat.nz, false);
        }
        // Steer away from obstacle if AI gets stuck
        v.yaw += (steerInput >= 0 ? 1 : -1) * 0.35;
      }
      v.x = sat.x;
      v.z = sat.z;

      if (aiDmgPct >= 55 && Math.random() < dt * 2.5) {
        this.spawnSmoke(v.x + vFwdX * 1.2, 0.95, v.z + vFwdZ * 1.2, 0.72, 1.5, true);
      }

      const aiGround = this.sampleGroundHeight(v.x, v.z, v.y);
      v.y = aiGround + 0.085;
      v.root.position.set(v.x, v.y + THREE.MathUtils.clamp(dyn.heaveM, -0.05, 0.05), v.z);
      v.root.rotation.y = v.yaw;
      v.bodyPivot.rotation.x = dyn.pitchRad;
      v.bodyPivot.rotation.z = dyn.rollRad;
      v.bodyPivot.scale.set(1, 1, 1);
      v.wheelSpin += (v.speed * dt) / 0.36;
      for (const w of v.wheels) w.rotation.x = v.wheelSpin;
      for (const fp of v.frontWheelPivots) fp.rotation.y = v.steerAngle;

      v.headlightGlowLeft.visible = this.isNightTime || v === this.activeVehicle || isPolicePursuit;
      v.headlightGlowRight.visible = (this.isNightTime || v === this.activeVehicle || isPolicePursuit) && v.kind !== 'motorbike' && v.kind !== 'scooter';
      if (v.headlightMat) {
        v.headlightMat.emissiveIntensity = (this.isNightTime ? 2.8 : 0.75) * (aiDmgPct > 55 ? 0.35 : 1.0);
      }
      if (v.brakeLightMat) {
        v.brakeLightMat.emissiveIntensity = blocked ? 3.6 : this.isNightTime ? 1.5 : 0.55;
      }
      const aiBlinkOn = Math.sin(this.elapsedClock * 1.5 * Math.PI * 2) > 0;
      if (v.leftSignalMat && v.rightSignalMat) {
        v.leftSignalMat.emissiveIntensity = blocked && aiBlinkOn ? 2.4 : 0.1;
        v.rightSignalMat.emissiveIntensity = blocked && aiBlinkOn ? 2.4 : 0.1;
      }
    }
  }

  private resolvePersonVsEntities(px: number, pz: number, pRadius: number): { x: number; z: number } {
    let rx = px;
    let rz = pz;
    const pInvMass = 1 / HUMAN_DEFAULT_MASS;

    // 1) Push player cleanly outside ALL grounded vehicles using exact oriented bounding box (OBB) colliders
    for (const v of this.vehicles) {
      if (v.y > 1.5) continue;
      const dx = rx - v.x;
      const dz = rz - v.z;
      const maxR = v.radius + pRadius + 1.5;
      if (dx * dx + dz * dz > maxR * maxR) continue;
      const body = this.getOrCreateVehicleBody(v);
      body.x = v.x;
      body.z = v.z;
      body.yaw = v.yaw;
      const obbHit = resolveCircleVsObb(rx, rz, pRadius, bodyToObb(body));
      if (obbHit.hit) {
        rx = obbHit.x;
        rz = obbHit.z;
        const vn = this.footBody.vx * obbHit.nx + this.footBody.vz * obbHit.nz;
        if (vn < 0) {
          this.footBody.vx -= vn * obbHit.nx;
          this.footBody.vz -= vn * obbHit.nz;
        }
      }
    }

    // 2) Separate player <-> Pedestrians & Soldiers via mass-weighted capsule separation (visible attached rigs only!)
    for (const p of this.pedestrians) {
      const pedVisible = p.rig.root.visible && (p.rig.getHasVisibleMesh?.() ?? p.rig.hasVisibleMesh ?? true);
      if (!pedVisible || p.state === 'downed' || p.state === 'airborne') continue;
      const sep = resolveCapsulePair(
        rx,
        rz,
        this.footBody.vx,
        this.footBody.vz,
        pInvMass,
        pRadius,
        p.x,
        p.z,
        p.vx ?? 0,
        p.vz ?? 0,
        1 / (p.mass ?? 70),
        HUMAN_CAPSULE_RADIUS,
        0.12,
      );
      if (sep.hit) {
        rx = sep.ax;
        rz = sep.az;
        this.footBody.vx = sep.aVx;
        this.footBody.vz = sep.aVz;
        const pWall = this.resolveCollisions(sep.bx, sep.bz, HUMAN_CAPSULE_RADIUS);
        p.x = pWall.x;
        p.z = pWall.z;
        p.vx = sep.bVx;
        p.vz = sep.bVz;
        p.y = this.sampleGroundHeight(p.x, p.z);
        p.rig.root.position.set(p.x, p.y, p.z);
        if (this.sorryCooldown <= 0) {
          this.sorryCooldown = 3.2;
          this.spawnPopup('You: Sorry!', rx, 2.25, rz, '#bae6fd');
          this.spawnPopup('Sorry! No problem.', p.x, 2.45, p.z, '#fde68a');
        }
      }
    }

    // 3) Separate player <-> Streamed Crowd Humans, State NPCs & Dialogue Pairs (visible attached rigs only!)
    if (this.indiaStatesRefs) {
      for (const cp of this.indiaStatesRefs.crowdPeople) {
        if (Math.abs(cp.x - rx) > 10 || Math.abs(cp.z - rz) > 10) continue;
        if (cp.state === 'downed' || cp.state === 'airborne') continue;
        if (cp.isVisibleMesh && !cp.isVisibleMesh()) continue;
        const sep = resolveCapsulePair(
          rx,
          rz,
          this.footBody.vx,
          this.footBody.vz,
          pInvMass,
          pRadius,
          cp.x,
          cp.z,
          cp.vx,
          cp.vz,
          1 / Math.max(40, cp.mass || HUMAN_DEFAULT_MASS),
          cp.radius || HUMAN_CAPSULE_RADIUS,
          0.12,
        );
        if (sep.hit) {
          rx = sep.ax;
          rz = sep.az;
          this.footBody.vx = sep.aVx;
          this.footBody.vz = sep.aVz;
          const cpWall = this.resolveCollisions(sep.bx, sep.bz, cp.radius || HUMAN_CAPSULE_RADIUS);
          cp.x = cpWall.x;
          cp.z = cpWall.z;
          cp.vx = sep.bVx;
          cp.vz = sep.bVz;
          if (this.sorryCooldown <= 0) {
            this.sorryCooldown = 3.2;
            this.spawnPopup('You: Sorry!', rx, 2.25, rz, '#bae6fd');
            this.spawnPopup('Excuse me!', cp.x, 2.45, cp.z, '#fde68a');
          }
        }
      }

      for (const sn of this.indiaStatesRefs.stateNpcs) {
        if (!sn.group.visible) continue;
        if (Math.abs(sn.x - rx) > 8 || Math.abs(sn.z - rz) > 8) continue;
        const sep = resolveCapsulePair(
          rx,
          rz,
          this.footBody.vx,
          this.footBody.vz,
          pInvMass,
          pRadius,
          sn.x,
          sn.z,
          0,
          0,
          0,
          HUMAN_CAPSULE_RADIUS,
          0.08,
        );
        if (sep.hit) {
          rx = sep.ax;
          rz = sep.az;
          this.footBody.vx = sep.aVx;
          this.footBody.vz = sep.aVz;
        }
      }

      for (const dp of this.indiaStatesRefs.dialoguePairs) {
        if (Math.abs(dp.x - rx) > 8 || Math.abs(dp.z - rz) > 8) continue;
        const pairCoords = [
          { x: dp.x - 0.85, z: dp.z },
          { x: dp.x + 0.85, z: dp.z },
        ];
        for (const pc of pairCoords) {
          const sep = resolveCapsulePair(
            rx,
            rz,
            this.footBody.vx,
            this.footBody.vz,
            pInvMass,
            pRadius,
            pc.x,
            pc.z,
            0,
            0,
            0,
            HUMAN_CAPSULE_RADIUS,
            0.08,
          );
          if (sep.hit) {
            rx = sep.ax;
            rz = sep.az;
            this.footBody.vx = sep.aVx;
            this.footBody.vz = sep.aVz;
          }
        }
      }
    }

    // 4) Separate player <-> ECS Police Units & A* Market Shoppers
    this.worldSystems.policeUnits.forEach((unit, id) => {
      const tf = this.worldSystems.transforms.get(id);
      if (!tf) return;
      const sep = resolveCapsulePair(
        rx,
        rz,
        this.footBody.vx,
        this.footBody.vz,
        pInvMass,
        pRadius,
        tf.x,
        tf.z,
        0,
        0,
        0.5 / HUMAN_DEFAULT_MASS,
        HUMAN_CAPSULE_RADIUS,
        0.1,
      );
      if (sep.hit) {
        rx = sep.ax;
        rz = sep.az;
        this.footBody.vx = sep.aVx;
        this.footBody.vz = sep.aVz;
        const pWall = this.resolveCollisions(sep.bx, sep.bz, HUMAN_CAPSULE_RADIUS);
        tf.x = pWall.x;
        tf.z = pWall.z;
        const rig = this.ecsPoliceRigs.get(unit.id);
        if (rig) rig.root.position.set(tf.x, this.sampleGroundHeight(tf.x, tf.z), tf.z);
      }
    });
    this.worldSystems.shoppers.forEach((_s, id) => {
      const tf = this.worldSystems.transforms.get(id);
      if (!tf) return;
      const sep = resolveCapsulePair(
        rx,
        rz,
        this.footBody.vx,
        this.footBody.vz,
        pInvMass,
        pRadius,
        tf.x,
        tf.z,
        0,
        0,
        0.8 / HUMAN_DEFAULT_MASS,
        HUMAN_CAPSULE_RADIUS,
        0.1,
      );
      if (sep.hit) {
        rx = sep.ax;
        rz = sep.az;
        this.footBody.vx = sep.aVx;
        this.footBody.vz = sep.aVz;
        const sWall = this.resolveCollisions(sep.bx, sep.bz, HUMAN_CAPSULE_RADIUS);
        tf.x = sWall.x;
        tf.z = sWall.z;
        const rig = this.ecsShopperRigs.get(id);
        if (rig) rig.root.position.set(tf.x, this.sampleGroundHeight(tf.x, tf.z), tf.z);
      }
    });

    // 5) Separate cleanly from city roaming animals & jungle wild animals
    if (this.cityRefs) {
      for (const a of this.cityRefs.animals) {
        const sep = resolveCapsulePair(
          rx,
          rz,
          this.footBody.vx,
          this.footBody.vz,
          pInvMass,
          pRadius,
          a.x,
          a.z,
          a.vx,
          a.vz,
          1 / 95,
          0.62,
          0.12,
        );
        if (sep.hit) {
          rx = sep.ax;
          rz = sep.az;
          this.footBody.vx = sep.aVx;
          this.footBody.vz = sep.aVz;
          a.x = sep.bx;
          a.z = sep.bz;
        }
      }
    }
    for (const wa of this.jungleWildlife.animals) {
      const dx = rx - wa.x;
      const dz = rz - wa.z;
      const minD = pRadius + wa.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        const push = minD - d;
        rx += (dx / d) * push;
        rz += (dz / d) * push;
      }
    }

    // Final world wall re-clamp so entity separation never pushes the player inside a building or pole
    const finalWall = this.resolveCollisions(rx, rz, pRadius);
    return { x: finalWall.x, z: finalWall.z };
  }

  private resolveEntityPhysics(_dt: number): void {
    this.physicsFrameCounter++;
    const frameMod = this.physicsFrameCounter;
    const focus = this.getPlayerFocus();
    const maxDistSq = 65 * 65; // Skip all collision work beyond 65m
    const throttleDistSq = 30 * 30; // Throttle 30m-65m NPC checks to every 3rd frame

    // Collect ONLY grounded vehicles within 65m of the player (zero per-frame allocations)
    const nearVehicles = this.nearVehiclesScratch;
    nearVehicles.length = 0;
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v.y > 1.5) continue;
      if (v !== this.activeVehicle) {
        const dx = v.x - focus.x;
        const dz = v.z - focus.z;
        if (dx * dx + dz * dz > maxDistSq) continue;
      }
      nearVehicles.push(v);
    }

    // 1) Solid Vehicle <-> Vehicle 2D OBB SAT collision resolution + Newtonian impulses (<= 65m only)
    const n = nearVehicles.length;
    for (let i = 0; i < n; i++) {
      const a = nearVehicles[i];
      const bodyA = this.getOrCreateVehicleBody(a);
      bodyA.x = a.x;
      bodyA.z = a.z;
      bodyA.yaw = a.yaw;
      bodyA.vx = Math.sin(a.yaw) * a.speed;
      bodyA.vz = Math.cos(a.yaw) * a.speed;

      for (let j = i + 1; j < n; j++) {
        const b = nearVehicles[j];
        // Fast broad-phase bounding-circle reject
        const broadD = a.radius + b.radius + 1.4;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        if (dx * dx + dz * dz > broadD * broadD) continue;

        const bodyB = this.getOrCreateVehicleBody(b);
        bodyB.x = b.x;
        bodyB.z = b.z;
        bodyB.yaw = b.yaw;
        bodyB.vx = Math.sin(b.yaw) * b.speed;
        bodyB.vz = Math.cos(b.yaw) * b.speed;

        const manifold = resolveObbSatMtv(bodyToObb(bodyA), bodyToObb(bodyB));
        if (manifold.hit) {
          const impactSpeed = applyCollisionImpulse(bodyA, bodyB, manifold);
          a.x = bodyA.x;
          a.z = bodyA.z;
          b.x = bodyB.x;
          b.z = bodyB.z;

          a.speed = bodyA.vx * Math.sin(a.yaw) + bodyA.vz * Math.cos(a.yaw);
          if (a.dynamics) a.dynamics.vzLocal = a.speed;
          b.speed = bodyB.vx * Math.sin(b.yaw) + bodyB.vz * Math.cos(b.yaw);
          if (b.dynamics) b.dynamics.vzLocal = b.speed;

          if (impactSpeed > 2.6) {
            const midX = (a.x + b.x) * 0.5;
            const midZ = (a.z + b.z) * 0.5;
            const byPlayer = a === this.activeVehicle || b === this.activeVehicle;
            this.applyVehicleDamage(a, impactSpeed, midX, midZ, manifold.nx, manifold.nz, a === this.activeVehicle);
            this.applyVehicleDamage(b, impactSpeed, midX, midZ, -manifold.nx, -manifold.nz, b === this.activeVehicle);
            if (!a.isPoliceCar && a !== this.activeVehicle) a.accidentPauseTimer = 5.5;
            if (!b.isPoliceCar && b !== this.activeVehicle) b.accidentPauseTimer = 5.5;

            if (byPlayer) {
              this.audio.playBump(Math.min(1, impactSpeed / 14));
              this.shakeIntensity = Math.min(0.32, this.shakeIntensity + Math.min(0.18, impactSpeed * 0.01));
              if (impactSpeed > 6.5) {
                this.triggerCrowdIncident(midX, midZ, Math.min(1, impactSpeed / 16), true, 'Vehicle Collision');
              }
            }
          }

          a.root.position.set(a.x, a.y, a.z);
          b.root.position.set(b.x, b.y, b.z);
        }
      }
    }

    // Collect ONLY pedestrians & crowd humans within 65m (throttling 30m-65m to every 3rd frame)
    const nearPeds = this.nearPedsScratch;
    nearPeds.length = 0;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      const dx = p.x - focus.x;
      const dz = p.z - focus.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > maxDistSq) continue;
      if (dSq > throttleDistSq && (frameMod + i) % 3 !== 0) continue;
      nearPeds.push(p);
    }

    const nearCrowd = this.nearCrowdScratch;
    nearCrowd.length = 0;
    if (this.indiaStatesRefs) {
      const cpList = this.indiaStatesRefs.crowdPeople;
      for (let i = 0; i < cpList.length; i++) {
        const cp = cpList[i];
        const dx = cp.x - focus.x;
        const dz = cp.z - focus.z;
        const dSq = dx * dx + dz * dz;
        if (dSq > maxDistSq) continue;
        if (dSq > throttleDistSq && (frameMod + i) % 3 !== 0) continue;
        nearCrowd.push(cp);
      }
    }

    // 2) Solid Vehicle OBB <-> Nearby Humans (<= 65m only)
    for (let vi = 0; vi < nearVehicles.length; vi++) {
      const v = nearVehicles[vi];
      const bodyV = this.getOrCreateVehicleBody(v);
      bodyV.x = v.x;
      bodyV.z = v.z;
      bodyV.yaw = v.yaw;
      const vObb = bodyToObb(bodyV);
      const vehVx = Math.sin(v.yaw) * v.speed;
      const vehVz = Math.cos(v.yaw) * v.speed;
      const broadR = Math.hypot(vObb.halfW, vObb.halfD) + 1.2;
      const broadRSq = broadR * broadR;
      const byPlayer = v === this.activeVehicle;

      for (let pi = 0; pi < nearPeds.length; pi++) {
        const p = nearPeds[pi];
        const dx = p.x - v.x;
        const dz = p.z - v.z;
        if (dx * dx + dz * dz > broadRSq) continue;
        const hit = resolveCircleVsObb(p.x, p.z, HUMAN_CAPSULE_RADIUS, vObb);
        if (hit.hit) {
          this.handleVehicleHitPedestrian(v, p, vehVx - (p.vx ?? 0), vehVz - (p.vz ?? 0), byPlayer, hit);
        }
      }

      for (let ci = 0; ci < nearCrowd.length; ci++) {
        const cp = nearCrowd[ci];
        const dx = cp.x - v.x;
        const dz = cp.z - v.z;
        if (dx * dx + dz * dz > broadRSq) continue;
        const hit = resolveCircleVsObb(cp.x, cp.z, cp.radius || HUMAN_CAPSULE_RADIUS, vObb);
        if (hit.hit) {
          this.handleVehicleHitCrowdPerson(v, cp, vehVx - cp.vx, vehVz - cp.vz, byPlayer, hit);
        }
      }

      if (this.indiaStatesRefs) {
        const snList = this.indiaStatesRefs.stateNpcs;
        for (let si = 0; si < snList.length; si++) {
          const sn = snList[si];
          const dx = sn.x - v.x;
          const dz = sn.z - v.z;
          if (dx * dx + dz * dz > broadRSq) continue;
          const hit = resolveCircleVsObb(sn.x, sn.z, HUMAN_CAPSULE_RADIUS, vObb);
          if (hit.hit) {
            v.x -= hit.nx * (hit.depth + 0.02);
            v.z -= hit.nz * (hit.depth + 0.02);
            v.speed *= 0.25;
            if (v.dynamics) v.dynamics.vzLocal = v.speed;
            v.root.position.set(v.x, v.y, v.z);
          }
        }
      }

      this.worldSystems.policeUnits.forEach((unit, id) => {
        const tf = this.worldSystems.transforms.get(id);
        if (!tf) return;
        const fdx = tf.x - focus.x;
        const fdz = tf.z - focus.z;
        if (fdx * fdx + fdz * fdz > maxDistSq) return;
        const dx = tf.x - v.x;
        const dz = tf.z - v.z;
        if (dx * dx + dz * dz > broadRSq) return;
        const hit = resolveCircleVsObb(tf.x, tf.z, HUMAN_CAPSULE_RADIUS, vObb);
        if (hit.hit) {
          tf.x = hit.x;
          tf.z = hit.z;
          v.speed *= 0.65;
          if (v.dynamics) v.dynamics.vzLocal = v.speed;
          const rig = this.ecsPoliceRigs.get(unit.id);
          if (rig) rig.root.position.set(tf.x, this.sampleGroundHeight(tf.x, tf.z), tf.z);
          if (byPlayer && Math.abs(v.speed) > 4.5) {
            this.triggerCrowdIncident(tf.x, tf.z, 0.85, true, 'Hit Police Officer');
          }
        }
      });

      this.worldSystems.shoppers.forEach((_s, id) => {
        const tf = this.worldSystems.transforms.get(id);
        if (!tf) return;
        const fdx = tf.x - focus.x;
        const fdz = tf.z - focus.z;
        if (fdx * fdx + fdz * fdz > maxDistSq) return;
        const dx = tf.x - v.x;
        const dz = tf.z - v.z;
        if (dx * dx + dz * dz > broadRSq) return;
        const hit = resolveCircleVsObb(tf.x, tf.z, HUMAN_CAPSULE_RADIUS, vObb);
        if (hit.hit) {
          tf.x = hit.x;
          tf.z = hit.z;
          v.speed *= 0.68;
          if (v.dynamics) v.dynamics.vzLocal = v.speed;
          const rig = this.ecsShopperRigs.get(id);
          if (rig) rig.root.position.set(tf.x, this.sampleGroundHeight(tf.x, tf.z), tf.z);
          if (byPlayer && Math.abs(v.speed) > 4.0) {
            this.triggerCrowdIncident(tf.x, tf.z, 0.6, true, 'Pedestrian Hit');
          }
        }
      });
    }

    // 3) Single-pass nearby Human <-> Human Capsule Separation + 24m Spatial Grid Wall Re-Clamp
    for (let i = 0; i < nearPeds.length; i++) {
      const a = nearPeds[i];
      const aIm = a.state === 'airborne' || a.state === 'downed' ? 0 : 1 / (a.mass ?? 70);
      for (let j = i + 1; j < nearPeds.length; j++) {
        const b = nearPeds[j];
        if (Math.abs(a.x - b.x) > 1.5 || Math.abs(a.z - b.z) > 1.5) continue;
        const bIm = b.state === 'airborne' || b.state === 'downed' ? 0 : 1 / (b.mass ?? 70);
        const sep = resolveCapsulePair(
          a.x,
          a.z,
          a.vx ?? 0,
          a.vz ?? 0,
          aIm,
          HUMAN_CAPSULE_RADIUS,
          b.x,
          b.z,
          b.vx ?? 0,
          b.vz ?? 0,
          bIm,
          HUMAN_CAPSULE_RADIUS,
          0.08,
        );
        if (sep.hit) {
          a.x = sep.ax;
          a.z = sep.az;
          a.vx = sep.aVx;
          a.vz = sep.aVz;
          b.x = sep.bx;
          b.z = sep.bz;
          b.vx = sep.bVx;
          b.vz = sep.bVz;
        }
      }
    }

    for (let i = 0; i < nearCrowd.length; i++) {
      const a = nearCrowd[i];
      const aIm = a.state === 'airborne' || a.state === 'downed' ? 0 : 1 / Math.max(40, a.mass || HUMAN_DEFAULT_MASS);
      const aRad = a.radius || HUMAN_CAPSULE_RADIUS;
      for (let j = i + 1; j < nearCrowd.length; j++) {
        const b = nearCrowd[j];
        if (Math.abs(a.x - b.x) > 1.5 || Math.abs(a.z - b.z) > 1.5) continue;
        const bIm = b.state === 'airborne' || b.state === 'downed' ? 0 : 1 / Math.max(40, b.mass || HUMAN_DEFAULT_MASS);
        const sep = resolveCapsulePair(
          a.x,
          a.z,
          a.vx,
          a.vz,
          aIm,
          aRad,
          b.x,
          b.z,
          b.vx,
          b.vz,
          bIm,
          b.radius || HUMAN_CAPSULE_RADIUS,
          0.08,
        );
        if (sep.hit) {
          a.x = sep.ax;
          a.z = sep.az;
          a.vx = sep.aVx;
          a.vz = sep.aVz;
          b.x = sep.bx;
          b.z = sep.bz;
          b.vx = sep.bVx;
          b.vz = sep.bVz;
        }
      }

      for (let pi = 0; pi < nearPeds.length; pi++) {
        const p = nearPeds[pi];
        if (Math.abs(a.x - p.x) > 1.5 || Math.abs(a.z - p.z) > 1.5) continue;
        const pIm = p.state === 'airborne' || p.state === 'downed' ? 0 : 1 / (p.mass ?? 70);
        const sep = resolveCapsulePair(
          a.x,
          a.z,
          a.vx,
          a.vz,
          aIm,
          aRad,
          p.x,
          p.z,
          p.vx ?? 0,
          p.vz ?? 0,
          pIm,
          HUMAN_CAPSULE_RADIUS,
          0.08,
        );
        if (sep.hit) {
          a.x = sep.ax;
          a.z = sep.az;
          a.vx = sep.aVx;
          a.vz = sep.aVz;
          p.x = sep.bx;
          p.z = sep.bz;
          p.vx = sep.bVx;
          p.vz = sep.bVz;
        }
      }
    }

    // 3d) Clamp moved nearby pedestrians & crowd humans outside walls (24m spatial grid) and nearby vehicles
    for (let i = 0; i < nearPeds.length; i++) {
      const p = nearPeds[i];
      const wall = this.resolveCollisions(p.x, p.z, HUMAN_CAPSULE_RADIUS);
      p.x = wall.x;
      p.z = wall.z;
      for (let vi = 0; vi < nearVehicles.length; vi++) {
        const v = nearVehicles[vi];
        if (Math.abs(p.x - v.x) > v.radius + 2.5 || Math.abs(p.z - v.z) > v.radius + 2.5) continue;
        const bodyV = this.getOrCreateVehicleBody(v);
        const obbHit = resolveCircleVsObb(p.x, p.z, HUMAN_CAPSULE_RADIUS, bodyToObb(bodyV));
        if (obbHit.hit) {
          p.x = obbHit.x;
          p.z = obbHit.z;
        }
      }
      if (p.state !== 'airborne') {
        const gy = this.sampleGroundHeight(p.x, p.z);
        p.rig.root.position.set(p.x, p.state === 'downed' ? gy + 0.14 : gy, p.z);
      }
    }

    for (let i = 0; i < nearCrowd.length; i++) {
      const cp = nearCrowd[i];
      const r = cp.radius || HUMAN_CAPSULE_RADIUS;
      const wall = this.resolveCollisions(cp.x, cp.z, r);
      cp.x = wall.x;
      cp.z = wall.z;
      if (wall.hit) {
        const vn = cp.vx * wall.nx + cp.vz * wall.nz;
        if (vn < 0) {
          cp.vx -= vn * wall.nx;
          cp.vz -= vn * wall.nz;
        }
      }
      for (let vi = 0; vi < nearVehicles.length; vi++) {
        const v = nearVehicles[vi];
        if (Math.abs(cp.x - v.x) > v.radius + 2.5 || Math.abs(cp.z - v.z) > v.radius + 2.5) continue;
        const bodyV = this.getOrCreateVehicleBody(v);
        const obbHit = resolveCircleVsObb(cp.x, cp.z, r, bodyToObb(bodyV));
        if (obbHit.hit) {
          cp.x = obbHit.x;
          cp.z = obbHit.z;
        }
      }
    }

    // 4) Solid active player on foot <-> all entities check + exact OBB vehicle knock-aside if hit by traffic
    if (this.playerMode === 'on_foot') {
      for (const v of this.vehicles) {
        if (v.y > 1.5 || v === this.activeVehicle) continue;
        const dx = this.footX - v.x;
        const dz = this.footZ - v.z;
        const maxR = v.radius + HUMAN_CAPSULE_RADIUS + 1.5;
        if (dx * dx + dz * dz > maxR * maxR) continue;
        const bodyV = this.getOrCreateVehicleBody(v);
        bodyV.x = v.x;
        bodyV.z = v.z;
        bodyV.yaw = v.yaw;
        const hit = resolveCircleVsObb(this.footX, this.footZ, HUMAN_CAPSULE_RADIUS, bodyToObb(bodyV));
        if (hit.hit) {
          this.footX = THREE.MathUtils.clamp(hit.x, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
          this.footZ = THREE.MathUtils.clamp(hit.z, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
          if (Math.abs(v.speed) > 2.0) {
            this.footBody.vx += hit.nx * Math.min(8.5, Math.abs(v.speed) * 0.65);
            this.footBody.vz += hit.nz * Math.min(8.5, Math.abs(v.speed) * 0.65);
          }
        }
      }
      const sep = this.resolvePersonVsEntities(this.footX, this.footZ, HUMAN_CAPSULE_RADIUS);
      this.footX = sep.x;
      this.footZ = sep.z;
      this.footBody.x = this.footX;
      this.footBody.z = this.footZ;
      this.driverRig.root.position.set(this.footX, this.footBody.y, this.footZ);
    }
  }

  private updateBiomeAtmosphere(dt: number, x: number): void {
    const focus = this.getPlayerFocus();
    const loc = getDistrictAtPosition(x, focus.z);
    const st = loc.state;
    this.currentStateId = st.id;
    this.currentStateName = st.name;
    this.currentDistrictName = loc.district.name;
    this.currentStateKind = st.kind;
    this.currentRegion = st.region;
    this.currentStateFruits = st.fruits;
    this.currentStateShops = st.shops;
    this.currentStateFood = st.famousFood;
    this.currentStateLanguage = st.language;
    // Compute 2-month seasonal snow melt factor (full winter Days 1..45, thaw Days 46..60, melted Day 60+)
    const meltT = THREE.MathUtils.clamp(
      (this.gameDay - DAY_NIGHT_CONFIG.snowMeltStartDay) /
        Math.max(1, DAY_NIGHT_CONFIG.snowMeltEndDay - DAY_NIGHT_CONFIG.snowMeltStartDay),
      0,
      1,
    );
    this.seasonSnowFactor = 1 - meltT;
    this.currentTempC = Math.round(st.temperatureC + meltT * 18);
    this.currentClimateLabel =
      this.seasonSnowFactor <= 0.05 && st.snowFactor > 0.1
        ? 'Warm Summer Valley'
        : this.seasonSnowFactor < 0.95 && st.snowFactor > 0.1
          ? 'Spring Snow Thaw'
          : st.climateLabel;
    this.currentBiomeLabel = `${st.name} · ${loc.district.name} · ${this.currentTempC}°C · ${this.currentClimateLabel}`;

    // Day / Night cycle advancing smoothly (24 real min = 24 game hours)
    if (this.dayNightAuto && this.phase === 'playing') {
      const nextHour = this.timeOfDay + (24 / DAY_NIGHT_CONFIG.cycleDurationSec) * dt;
      if (nextHour >= 24) {
        this.gameDay += Math.floor(nextHour / 24);
        this.timeOfDay = nextHour % 24;
        this.saveTravelState();
      } else {
        this.timeOfDay = nextHour;
      }
      // Debounce periodic localStorage autosaves to >= 60s (immediate saves run on blur/hidden/exit/booking)
      this.travelSaveTimer += dt;
      if (this.travelSaveTimer >= 60) {
        this.travelSaveTimer = 0;
        this.saveTravelState();
      }
    }
    const h = this.timeOfDay;
    // Latitude-accurate Solar Position (34.08°N Srinagar, solar declination + hour angle)
    const latRad = THREE.MathUtils.degToRad(DAY_NIGHT_CONFIG.latitudeDeg);
    const declRad = THREE.MathUtils.degToRad(23.44 * Math.sin(((2 * Math.PI) / 365) * (DAY_NIGHT_CONFIG.dayOfYear - 81)));
    const hourAngleRad = THREE.MathUtils.degToRad((h - 12) * 15);
    const sinElev = Math.sin(latRad) * Math.sin(declRad) + Math.cos(latRad) * Math.cos(declRad) * Math.cos(hourAngleRad);
    const cosElev = Math.max(0.05, Math.sqrt(Math.max(0, 1 - sinElev * sinElev)));
    const sinAz = (-Math.cos(declRad) * Math.sin(hourAngleRad)) / cosElev;
    const cosAz = (Math.sin(declRad) - Math.sin(latRad) * sinElev) / (Math.max(0.05, Math.cos(latRad)) * cosElev);

    // Natural day-to-sunset curve: noon (12:00) bright -> sunset begins 16:00 -> sets ~17:30-18:00 -> black night!
    const dayFactor = THREE.MathUtils.clamp(
      h >= 6.0 && h <= 16.2
        ? 1.0
        : h > 16.2 && h < 18.2
          ? 1.0 - (h - 16.2) / 2.0
          : h >= 4.8 && h < 6.0
            ? (h - 4.8) / 1.2
            : 0.0,
      0,
      1,
    );
    const nightFactor = 1.0 - dayFactor;
    const duskFactor = THREE.MathUtils.clamp(
      (h >= 16.0 && h <= 18.4 ? Math.sin(((h - 16.0) / 2.4) * Math.PI) : 0) +
        (h >= 4.8 && h <= 6.4 ? Math.sin(((h - 4.8) / 1.6) * Math.PI) * 0.6 : 0),
      0,
      1,
    );
    this.isNightTime = h >= DAY_NIGHT_CONFIG.nightStartHour || h < DAY_NIGHT_CONFIG.nightEndHour;

    // Astronomical solar arc computed from calendar date, time of day & Srinagar latitude (~34.08°N) with smooth damping
    const solar = computeSolarPosition(new Date(), h, 34.08, 92);
    const smoothK = 2.6;
    this.sunOffsetX = THREE.MathUtils.damp(this.sunOffsetX, solar.x, smoothK, dt);
    this.sunOffsetY = THREE.MathUtils.damp(this.sunOffsetY, Math.max(8, solar.y + 6), smoothK, dt);
    this.sunOffsetZ = THREE.MathUtils.damp(this.sunOffsetZ, solar.z, smoothK, dt);

    // Exclusive Sky Bodies: Sun in Day, Moon & Stars at Night
    const camF = this.getPlayerFocus();
    this.skyCelestials.update(camF.x, camF.z, this.sunOffsetX, this.sunOffsetY, this.sunOffsetZ, dayFactor, nightFactor);

    const quality = QUALITY_PRESETS[this.qualityPreset];
    const targetSky = _colorTmp.setHex(st.skyHex);
    targetSky.lerp(_skyDusk, duskFactor * 0.72).lerp(_skyNight, nightFactor);

    if (this.scene.background instanceof THREE.Color) {
      if (this.isUnderwater || this.camera.position.y < -0.15) {
        this.scene.background.lerp(_bgUnderwater, Math.min(1, dt * 6.0));
      } else {
        this.scene.background.lerp(targetSky, Math.min(1, dt * 2.2));
      }
    }
    if (this.scene.fog instanceof THREE.Fog) {
      if (this.isUnderwater || this.camera.position.y < -0.15) {
        this.scene.fog.color.lerp(_fogUnderwater, Math.min(1, dt * 6.0));
        this.scene.fog.near = THREE.MathUtils.lerp(this.scene.fog.near, 2, Math.min(1, dt * 5.0));
        this.scene.fog.far = THREE.MathUtils.lerp(this.scene.fog.far, 38, Math.min(1, dt * 5.0));
      } else {
        // Sync GTA-style horizon fog wall directly to the active horizon sky color
        _fogTarget.copy(targetSky).lerp(_fogDusk, duskFactor * 0.25).lerp(_fogNight, nightFactor * 0.25);
        this.scene.fog.color.lerp(_fogTarget, Math.min(1, dt * 2.2));
        this.scene.fog.near = THREE.MathUtils.lerp(this.scene.fog.near, this.renderTiers.fogNear, Math.min(1, dt * 3.0));
        this.scene.fog.far = THREE.MathUtils.lerp(this.scene.fog.far, this.renderTiers.fogFar, Math.min(1, dt * 3.0));
        // Keep distant horizon skirt tinted to match the active fog so no seam appears
        const hMat = this.horizonGroundPlane.material as THREE.MeshBasicMaterial;
        hMat.color.copy(this.scene.fog.color);
      }
    }

    // Night ambient floor kept readable under moonlight & streetlamps so building facades stay legible
    this.scene.environmentIntensity = THREE.MathUtils.lerp(
      this.scene.environmentIntensity,
      0.22 + 0.56 * dayFactor,
      Math.min(1, dt * 2.4),
    );

    // Balanced low-winter sun in day vs legible cool moonlight at night
    const isSnowState = st.snowFactor * this.seasonSnowFactor > 0.3;
    const maxSun = isSnowState ? 1.48 : 1.85;
    const daySunInt = Math.min(maxSun, st.sunIntensity * 0.72);
    const moonLightInt = 0.36;
    const targetSunInt = THREE.MathUtils.lerp(moonLightInt, daySunInt, dayFactor);
    _sunTarget.copy(_sunBase)
      .lerp(_sunDusk, duskFactor * 0.85)
      .lerp(_sunNight, nightFactor);
    this.sunLight.color.lerp(_sunTarget, Math.min(1, dt * 2.0));
    if (this.csm) {
      // Avoid double-lighting when CSM cascades represent the active directional sun/moon light
      this.sunLight.intensity = 0;
      this.csm.lightDirection.set(-this.sunOffsetX, -this.sunOffsetY, -this.sunOffsetZ).normalize();
      for (const l of this.csm.lights) {
        l.color.copy(this.sunLight.color);
        l.intensity = THREE.MathUtils.lerp(
          l.intensity,
          this.insideBuilding ? 0 : targetSunInt,
          Math.min(1, dt * 2.0),
        );
      }
    } else {
      this.sunLight.intensity = THREE.MathUtils.lerp(this.sunLight.intensity, targetSunInt, Math.min(1, dt * 2.0));
    }
    const targetHemi = THREE.MathUtils.lerp(0.24, isSnowState ? 0.58 : 0.72, dayFactor);
    this.hemiLight.intensity = THREE.MathUtils.lerp(this.hemiLight.intensity, targetHemi, Math.min(1, dt * 2.0));
    this.rimLight.intensity = THREE.MathUtils.lerp(this.rimLight.intensity, 0.14 + 0.22 * dayFactor, Math.min(1, dt * 2.0));

    // Falling snow ONLY in Kashmir Valley & disappears completely after 2 in-game months (Day 60)!
    const kSnow = st.snowFactor * this.seasonSnowFactor;
    this.lastSnowFactor = kSnow;
    this.flakePoints.visible = kSnow > 0.08;
    const fm = this.flakePoints.material as THREE.PointsMaterial;
    fm.opacity = 0.72 * kSnow;
  }

  private updatePedestrians(dt: number): void {
    const camF = this.getPlayerFocus();
    this.pedFrameCounter++;
    const actorCull = Math.min(65, Math.max(48, this.renderTiers.tier3DynamicActor));
    const maxPeds = Math.min(QUALITY_PRESETS[this.qualityPreset].maxActivePeds, 8);
    let activePedCount = 0;
    for (let pi = 0; pi < this.pedestrians.length; pi++) {
      const p = this.pedestrians[pi];
      const st = p.state ?? 'walk';
      const distToPlayer = Math.hypot(p.x - camF.x, p.z - camF.z);
      if (distToPlayer > 110 || distToPlayer > actorCull || (st === 'walk' && activePedCount >= maxPeds)) {
        if (p.rig.root.visible) p.rig.root.visible = false;
        continue;
      }
      if (!p.rig.root.visible) p.rig.root.visible = true;
      activePedCount++;
      // > 75m: freeze skeleton pose & skip AI/physics updates
      if (distToPlayer > 75 && st === 'walk') {
        p.animAccum = 0;
        continue;
      }
      if (st === 'airborne') {
        const gY = this.sampleGroundHeight(p.x, p.z);
        p.vy = (p.vy ?? 0) - 9.81 * dt;
        const nx = THREE.MathUtils.clamp(p.x + (p.vx ?? 0) * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        const nz = THREE.MathUtils.clamp(p.z + (p.vz ?? 0) * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        const safe = this.resolveCollisions(nx, nz, 0.42);
        p.x = safe.x;
        p.z = safe.z;
        if (safe.hit) {
          p.vx = (p.vx ?? 0) * -0.35;
          p.vz = (p.vz ?? 0) * -0.35;
        }
        const curY = p.rig.root.position.y + p.vy * dt;
        p.fallPitch = THREE.MathUtils.damp(p.fallPitch ?? 0, Math.PI * 0.5, 6.5, dt);
        p.tumbleYaw = (p.tumbleYaw ?? 0) + dt * 5.2;

        if (curY <= gY + 0.14) {
          if (Math.abs(p.vy) > 3.2) {
            p.vy = -p.vy * 0.28;
            p.rig.root.position.set(p.x, gY + 0.14, p.z);
            this.spawnSmoke(p.x, gY + 0.2, p.z, 0.25, 0.7);
          } else {
            p.vy = 0;
            p.rig.root.position.set(p.x, gY + 0.14, p.z);
            // Slide along ground with Coulomb friction before resting downed
            p.vx = (p.vx ?? 0) * Math.max(0, 1 - dt * 5.4);
            p.vz = (p.vz ?? 0) * Math.max(0, 1 - dt * 5.4);
            if (Math.hypot(p.vx ?? 0, p.vz ?? 0) < 0.7) {
              p.state = 'downed';
              p.stateTimer = 9.0;
              p.vx = 0;
              p.vz = 0;
            }
          }
        } else {
          p.rig.root.position.set(p.x, curY, p.z);
        }
        p.rig.root.rotation.x = p.fallPitch;
        p.rig.root.rotation.z = Math.sin(p.tumbleYaw ?? 0) * 0.35;
        this.setRigPose(p.rig, 'leftArm', -1.6, 0, 0);
        this.setRigPose(p.rig, 'rightArm', -1.2, 0, 0);
        p.rig.updateAnimation?.(dt, 0, false, true);
        if (p.rig.phoneProp) p.rig.phoneProp.visible = false;
        continue;
      }

      if (st === 'downed') {
        const gY = this.sampleGroundHeight(p.x, p.z);
        p.rig.root.position.set(p.x, gY + 0.14, p.z);
        p.rig.root.rotation.x = Math.PI * 0.5;
        p.rig.root.rotation.z = 0.15;
        p.stateTimer = (p.stateTimer ?? 8) - dt;
        if (p.stateTimer <= 0) {
          p.state = 'walk';
          p.rig.root.rotation.x = 0;
          p.rig.root.rotation.z = 0;
          p.rig.root.position.y = gY;
        }
        continue;
      }

      if (st === 'stagger') {
        p.x = THREE.MathUtils.clamp(p.x + (p.vx ?? 0) * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        p.z = THREE.MathUtils.clamp(p.z + (p.vz ?? 0) * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        p.vx = (p.vx ?? 0) * Math.max(0, 1 - dt * 5.2);
        p.vz = (p.vz ?? 0) * Math.max(0, 1 - dt * 5.2);
        p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
        p.rig.root.rotation.x = Math.sin((p.stateTimer ?? 0) * 9) * 0.24;
        this.setRigPose(p.rig, 'leftArm', -0.9, 0, 0);
        this.setRigPose(p.rig, 'rightArm', -0.9, 0, 0);
        p.rig.updateAnimation?.(dt, 0, false, true);
        p.stateTimer = (p.stateTimer ?? 1) - dt;
        if (p.stateTimer <= 0) {
          p.state = 'walk';
          p.rig.root.rotation.x = 0;
        }
        continue;
      }

      if (st === 'panic') {
        const dx = p.x - (p.panicX ?? p.x);
        const dz = p.z - (p.panicZ ?? p.z);
        const d = Math.hypot(dx, dz) || 1;
        const runSpd = p.speed * 2.75;
        const nx = THREE.MathUtils.clamp(p.x + (dx / d) * runSpd * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        const nz = THREE.MathUtils.clamp(p.z + (dz / d) * runSpd * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        const safe = this.resolveCollisions(nx, nz, 0.45);
        p.x = safe.x;
        p.z = safe.z;
        p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
        p.rig.root.rotation.set(0, Math.atan2(dx, dz), 0);
        p.walkPhase += dt * runSpd * 4.5;
        const sw = Math.sin(p.walkPhase) * 0.72;
        this.setRigPose(p.rig, 'leftLeg', sw, 0, 0);
        this.setRigPose(p.rig, 'rightLeg', -sw, 0, 0);
        this.setRigPose(p.rig, 'leftArm', -2.4 + Math.sin(p.walkPhase * 1.4) * 0.35, 0, 0);
        this.setRigPose(p.rig, 'rightArm', -2.4 - Math.sin(p.walkPhase * 1.4) * 0.35, 0, 0);
        p.rig.updateAnimation?.(dt, runSpd, false, true);
        if (p.rig.phoneProp) p.rig.phoneProp.visible = false;
        p.stateTimer = (p.stateTimer ?? 8) - dt;
        if (p.stateTimer <= 0) {
          p.state = 'walk';
        }
        continue;
      }

      if (st === 'call_police') {
        p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
        p.rig.root.rotation.set(0, Math.atan2((p.panicX ?? p.x) - p.x, (p.panicZ ?? p.z) - p.z), 0);
        this.setRigPose(p.rig, 'leftLeg', 0, 0, 0);
        this.setRigPose(p.rig, 'rightLeg', 0, 0, 0);
        this.setRigPose(p.rig, 'leftArm', -0.15, 0, 0);
        this.setRigPose(p.rig, 'rightArm', -1.55, 0, 0);
        this.setRigPose(p.rig, 'rightForearm', -1.15, 0, 0);
        p.rig.updateAnimation?.(dt, 0, true, true);
        if (p.rig.phoneProp) p.rig.phoneProp.visible = true;
        p.stateTimer = (p.stateTimer ?? 5.0) - dt;
        if (this.pendingWitnessReport && this.pendingWitnessReport.witness === p) {
          this.pendingWitnessReport.callRemainingSec -= dt;
          if (this.pendingWitnessReport.callRemainingSec <= 0) {
            const rep = this.pendingWitnessReport;
            this.pendingWitnessReport = null;
            const nextWanted = Math.min(
              5,
              Math.max(this.wantedLevel + (rep.severity >= 0.75 ? 1 : this.wantedLevel === 0 ? 1 : 0), rep.severity >= 0.9 ? 2 : 1),
            );
            this.wantedLevel = nextWanted;
            this.wantedReason = rep.reason;
            this.wantedDecayTimer = 24.0;
            this.policeDispatched = false;
            this.policeDispatchDelaySec = 15 + Math.random() * 10;
            this.witnessAlert = 'Police dispatched';
            this.spawnPopup(`Reported! Police ETA ${Math.ceil(this.policeDispatchDelaySec)}s`, p.x, 2.7, p.z, '#f59e0b');
          }
        }
        if (p.stateTimer <= 0) {
          p.state = 'walk';
          if (p.rig.phoneProp) p.rig.phoneProp.visible = false;
        }
        continue;
      }

      p.rig.root.rotation.x = 0;
      p.rig.root.rotation.z = 0;
      if (p.rig.phoneProp) p.rig.phoneProp.visible = false;
      const gY = this.sampleGroundHeight(p.x, p.z);
      let curY = p.y ?? gY;
      if (curY > gY) {
        p.vy = (p.vy ?? 0) - 9.81 * dt;
        curY = Math.max(gY, curY + p.vy * dt);
        if (curY === gY) p.vy = 0;
      } else {
        curY = gY;
        p.vy = 0;
      }
      p.y = curY;

      let desVx = 0;
      let desVz = 0;
      if (p.axis === 'x') {
        if (p.x > p.max) p.dir = -1;
        if (p.x < p.min) p.dir = 1;
        desVx = p.dir * p.speed;
        p.rig.root.rotation.y = p.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        if (p.z > p.max) p.dir = -1;
        if (p.z < p.min) p.dir = 1;
        desVz = p.dir * p.speed;
        p.rig.root.rotation.y = p.dir === 1 ? 0 : Math.PI;
      }
      const accelK = Math.min(1, dt * 8.5);
      p.vx = (p.vx ?? desVx) + (desVx - (p.vx ?? desVx)) * accelK;
      p.vz = (p.vz ?? desVz) + (desVz - (p.vz ?? desVz)) * accelK;
      const nx = THREE.MathUtils.clamp(p.x + p.vx * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
      const nz = THREE.MathUtils.clamp(p.z + p.vz * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
      // Only resolve obstacle collisions for pedestrians within 60m of the player
      if (distToPlayer <= 60) {
        const safe = this.resolveCollisions(nx, nz, HUMAN_CAPSULE_RADIUS);
        p.x = safe.x;
        p.z = safe.z;
        if (safe.hit) {
          const vn = p.vx * safe.nx + p.vz * safe.nz;
          if (vn < 0) {
            p.vx -= vn * safe.nx;
            p.vz -= vn * safe.nz;
          }
          if (p.axis === 'x' && Math.abs(safe.nx) > 0.5) p.dir = safe.nx > 0 ? 1 : -1;
          if (p.axis === 'z' && Math.abs(safe.nz) > 0.5) p.dir = safe.nz > 0 ? 1 : -1;
        }
      } else {
        p.x = nx;
        p.z = nz;
      }
      p.rig.root.position.set(p.x, p.y, p.z);
      const pedSpeed = Math.hypot(p.vx, p.vz);
      if (p.rig.updateAnimation) {
        const isSpeaking = this.nearbyPerson?.name === p.rig.root.name && this.talkingActive;
        const accum = (p.animAccum ?? 0) + dt;
        // Tiered CPU skeletal AnimationMixer throttling: 0-35m every frame, 35-75m every 3rd frame
        if (distToPlayer <= 35) {
          p.rig.updateAnimation(accum, pedSpeed, isSpeaking);
          p.animAccum = 0;
        } else if (distToPlayer <= 75) {
          if ((this.pedFrameCounter + pi) % 3 === 0) {
            p.rig.updateAnimation(accum, pedSpeed, isSpeaking);
            p.animAccum = 0;
          } else {
            p.animAccum = accum;
          }
        } else {
          p.animAccum = 0;
        }
      } else {
        p.walkPhase += dt * (pedSpeed * 4.5);
        const swing = Math.sin(p.walkPhase) * 0.45;
        p.rig.leftLeg.rotation.x = swing;
        p.rig.rightLeg.rotation.x = -swing;
        p.rig.leftArm.rotation.x = -swing * 0.7;
        p.rig.rightArm.rotation.x = swing * 0.7;
      }
    }
  }

  private spawnImpactSparks(x: number, y: number, z: number, nx: number, nz: number, count: number): void {
    for (let i = 0; i < count; i++) {
      this.spawnSpray(
        x + (Math.random() - 0.5) * 0.45,
        y + Math.random() * 0.35,
        z + (Math.random() - 0.5) * 0.45,
        -nx * (2.5 + Math.random() * 4.5) + (Math.random() - 0.5) * 4.0,
        2.2 + Math.random() * 4.2,
        -nz * (2.5 + Math.random() * 4.5) + (Math.random() - 0.5) * 4.0,
        true,
      );
    }
  }

  private getVehicleDurabilityFactor(kind: VehicleKind): number {
    switch (kind) {
      case 'motorbike':
      case 'scooter':
        return 1.05;
      case 'suv':
      case 'pickup':
      case 'van':
      case 'matador':
      case 'ambulance':
      case 'army_jeep':
        return 0.82;
      case 'bus':
      case 'dump_truck':
      case 'army_truck':
      case 'concrete_mixer':
      case 'bulldozer':
      case 'road_roller':
      case 'jcb':
      case 'armored_apc':
        return 0.6;
      default:
        return 0.95;
    }
  }

  private applyVehicleDamage(
    v: DrivableVehicle,
    impactSpeedMs: number,
    hitX: number,
    hitZ: number,
    nx: number,
    nz: number,
    byPlayer: boolean,
  ): void {
    // Ignore micro-bumps / slow scrapes under ~18 km/h (5.0 m/s)
    if (impactSpeedMs < 5.0) return;
    const nowMs = performance.now();
    const lastMs = this.vehicleLastDamageMs.get(v.id) ?? 0;
    if (nowMs - lastMs < 450) return;
    this.vehicleLastDamageMs.set(v.id, nowMs);

    const prevDmg = this.vehicleDamage.get(v.id) ?? 0;
    const durability = this.getVehicleDurabilityFactor(v.kind);
    let rawDmg: number;
    if (impactSpeedMs < 10.0) {
      rawDmg = 1.0 + (impactSpeedMs - 5.0) * 0.25; // minor hit: 1–2%
    } else if (impactSpeedMs < 16.0) {
      rawDmg = 3.0 + (impactSpeedMs - 10.0) * 0.35; // medium hit: 3–5%
    } else {
      rawDmg = 5.5 + Math.min(4.5, (impactSpeedMs - 16.0) * 0.32); // hard crash: 5.5–10%
    }
    const added = Math.max(1, Math.round(rawDmg * durability));
    const nextDmg = Math.min(100, prevDmg + added);
    this.vehicleDamage.set(v.id, nextDmg);
    v.dentLevel = 0;

    if (impactSpeedMs >= 10.5) {
      this.spawnImpactSparks(hitX, 0.85, hitZ, nx, nz, Math.min(5, Math.max(2, Math.round(impactSpeedMs * 0.28))));
    }
    if (impactSpeedMs >= 8.0) {
      this.spawnSmoke(hitX, 0.95, hitZ, 0.9, 1.5, true);
    }
    if (byPlayer && impactSpeedMs >= 12.5) {
      this.triggerCrowdIncident(hitX, hitZ, Math.min(1, impactSpeedMs / 24), true, 'Reckless Crash');
    }
  }

  private applyPedImpactVehicleDamage(v: DrivableVehicle, kmh: number): void {
    if (kmh < 18) return;
    const nowMs = performance.now();
    const lastMs = this.vehicleLastDamageMs.get(v.id) ?? 0;
    if (nowMs - lastMs < 450) return;
    this.vehicleLastDamageMs.set(v.id, nowMs);
    const durability = this.getVehicleDurabilityFactor(v.kind);
    const added = kmh <= 40 ? 1 : Math.max(1, Math.round(2.5 * durability));
    const nextDmg = Math.min(100, (this.vehicleDamage.get(v.id) ?? 0) + added);
    this.vehicleDamage.set(v.id, nextDmg);
    v.dentLevel = 0;
  }

  private handleVehicleHitPedestrian(
    v: DrivableVehicle,
    p: PedestrianEntity,
    relVx: number,
    relVz: number,
    byPlayer: boolean,
    obbHit?: { x: number; z: number; nx: number; nz: number; depth: number },
  ): void {
    let nx: number;
    let nz: number;
    if (obbHit) {
      p.x = obbHit.x;
      p.z = obbHit.z;
      nx = obbHit.nx;
      nz = obbHit.nz;
    } else {
      const pdx = p.x - v.x;
      const pdz = p.z - v.z;
      const minD = v.radius + 0.65;
      const d = Math.hypot(pdx, pdz) || 0.001;
      nx = pdx / d;
      nz = pdz / d;
      const push = minD - d + 0.35;
      p.x += nx * push;
      p.z += nz * push;
    }

    // Avoid re-triggering fresh knockback impulse while already launched or downed
    if (p.state === 'airborne' || p.state === 'downed') {
      p.rig.root.position.set(p.x, Math.max(p.rig.root.position.y, this.sampleGroundHeight(p.x, p.z)), p.z);
      return;
    }

    const relSpd = Math.hypot(relVx, relVz);
    const kmh = relSpd * 3.6;
    const dirX = relSpd > 0.5 ? relVx / relSpd : nx;
    const dirZ = relSpd > 0.5 ? relVz / relSpd : nz;

    if (kmh < 15) {
      p.state = 'stagger';
      p.stateTimer = 1.15;
      p.vx = dirX * Math.max(1.8, relSpd * 0.55);
      p.vz = dirZ * Math.max(1.8, relSpd * 0.55);
      v.speed *= 0.78;
      if (byPlayer && this.sorryCooldown <= 0) {
        this.sorryCooldown = 2.6;
        this.spawnPopup('Watch out!', p.x, 2.3, p.z, '#fde047');
        this.audio.playBump(0.28);
      }
    } else if (kmh <= 40) {
      if (this.pendingWitnessReport?.witness === p) {
        this.pendingWitnessReport = null;
        this.witnessAlert = null;
      }
      p.state = 'airborne';
      p.vx = dirX * Math.max(4.5, relSpd * 0.65);
      p.vz = dirZ * Math.max(4.5, relSpd * 0.65);
      p.vy = 2.6;
      p.fallPitch = 0;
      p.tumbleYaw = 0;
      v.speed *= 0.65;
      this.applyPedImpactVehicleDamage(v, kmh);
      this.audio.playBump(0.58);
      this.triggerCrowdIncident(p.x, p.z, 0.55, byPlayer, 'Pedestrian Hit');
    } else {
      if (this.pendingWitnessReport?.witness === p) {
        this.pendingWitnessReport = null;
        this.witnessAlert = null;
      }
      p.state = 'airborne';
      p.vx = dirX * Math.min(20, relSpd * 0.72);
      p.vz = dirZ * Math.min(20, relSpd * 0.72);
      p.vy = THREE.MathUtils.clamp(relSpd * 0.34, 4.2, 8.2);
      p.fallPitch = 0;
      p.tumbleYaw = 0;
      v.speed *= 0.58;
      this.applyPedImpactVehicleDamage(v, kmh);
      this.spawnImpactSparks(p.x, 0.9, p.z, -nx, -nz, 3);
      if (byPlayer) {
        this.audio.playBump(0.92);
        this.shakeIntensity = Math.min(0.35, this.shakeIntensity + 0.16);
      }
      this.triggerCrowdIncident(p.x, p.z, 1.0, byPlayer, 'High-Speed Hit & Run');
    }
    p.rig.root.position.set(p.x, Math.max(p.rig.root.position.y, this.sampleGroundHeight(p.x, p.z)), p.z);
  }

  private handleVehicleHitCrowdPerson(
    v: DrivableVehicle,
    cp: CrowdPersonRef,
    relVx: number,
    relVz: number,
    byPlayer: boolean,
    obbHit: { x: number; z: number; nx: number; nz: number; depth: number },
  ): void {
    cp.x = obbHit.x;
    cp.z = obbHit.z;

    if (cp.state === 'airborne' || cp.state === 'downed') return;

    const relSpd = Math.hypot(relVx, relVz);
    const kmh = relSpd * 3.6;
    const dirX = relSpd > 0.5 ? relVx / relSpd : obbHit.nx;
    const dirZ = relSpd > 0.5 ? relVz / relSpd : obbHit.nz;

    if (kmh < 15) {
      cp.state = 'stagger';
      cp.stateTimer = 1.1;
      cp.vx = dirX * Math.max(1.8, relSpd * 0.55);
      cp.vz = dirZ * Math.max(1.8, relSpd * 0.55);
      v.speed *= 0.78;
      if (byPlayer && this.sorryCooldown <= 0) {
        this.sorryCooldown = 2.6;
        this.spawnPopup('Sorry! Watch out!', cp.x, 2.3, cp.z, '#fde047');
        this.audio.playBump(0.28);
      }
    } else if (kmh <= 40) {
      cp.state = 'airborne';
      cp.vx = dirX * Math.max(4.5, relSpd * 0.65);
      cp.vz = dirZ * Math.max(4.5, relSpd * 0.65);
      cp.vy = 2.6;
      cp.fallPitch = 0;
      cp.tumbleYaw = 0;
      v.speed *= 0.65;
      this.applyPedImpactVehicleDamage(v, kmh);
      this.audio.playBump(0.58);
      this.triggerCrowdIncident(cp.x, cp.z, 0.55, byPlayer, 'Pedestrian Hit');
    } else {
      cp.state = 'airborne';
      cp.vx = dirX * Math.min(20, relSpd * 0.72);
      cp.vz = dirZ * Math.min(20, relSpd * 0.72);
      cp.vy = THREE.MathUtils.clamp(relSpd * 0.34, 4.2, 8.2);
      cp.fallPitch = 0;
      cp.tumbleYaw = 0;
      v.speed *= 0.58;
      this.applyPedImpactVehicleDamage(v, kmh);
      this.spawnImpactSparks(cp.x, 0.9, cp.z, -obbHit.nx, -obbHit.nz, 3);
      if (byPlayer) {
        this.audio.playBump(0.92);
        this.shakeIntensity = Math.min(0.35, this.shakeIntensity + 0.16);
      }
      this.triggerCrowdIncident(cp.x, cp.z, 1.0, byPlayer, 'High-Speed Hit & Run');
    }
  }

  private triggerCrowdIncident(ix: number, iz: number, severity: number, byPlayer: boolean, reason: string): void {
    // Throttle incident sweeps so repeated pole/wall scrapes never stall the main thread
    const nowMs = performance.now();
    if (nowMs - this.lastIncidentMs < 750) return;
    this.lastIncidentMs = nowMs;

    this.worldSystems.reportIncident(ix, iz, severity);

    let chosenWitness: PedestrianEntity | null = null;
    let bestWitnessDistSq = 40 * 40;
    const minWitnessSq = 2.2 * 2.2;
    const panicRadSq = 42 * 42;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (p.state === 'airborne' || p.state === 'downed') continue;
      const dx = p.x - ix;
      const dz = p.z - iz;
      const distSq = dx * dx + dz * dz;
      if (distSq > panicRadSq) continue;
      if (distSq > minWitnessSq && distSq < bestWitnessDistSq) {
        bestWitnessDistSq = distSq;
        chosenWitness = p;
      }
      if (p !== chosenWitness) {
        p.state = 'panic';
        p.stateTimer = 7.0 + Math.random() * 4.0;
        p.panicX = ix;
        p.panicZ = iz;
      }
    }
    if (this.indiaStatesRefs) {
      const cpList = this.indiaStatesRefs.crowdPeople;
      const cpRadSq = 38 * 38;
      for (let i = 0; i < cpList.length; i++) {
        const cp = cpList[i];
        if (cp.state === 'airborne' || cp.state === 'downed') continue;
        const dx = cp.x - ix;
        const dz = cp.z - iz;
        if (dx * dx + dz * dz < cpRadSq) {
          cp.state = 'panic';
          cp.stateTimer = 6.5 + Math.random() * 4.0;
          cp.panicX = ix;
          cp.panicZ = iz;
        }
      }
    }

    // Pause nearby AI traffic smoothly for emergency scene
    const trafficRadSq = 28 * 28;
    for (let i = 0; i < this.vehicles.length; i++) {
      const tv = this.vehicles[i];
      if (!tv.isTraffic || tv.isPoliceCar || tv === this.activeVehicle) continue;
      const dx = tv.x - ix;
      const dz = tv.z - iz;
      if (dx * dx + dz * dz < trafficRadSq) {
        tv.accidentPauseTimer = Math.max(tv.accidentPauseTimer ?? 0, 5.0);
      }
    }

    // Realistic witness check: police are ONLY called if a nearby living bystander (<=40m) sees it
    if (byPlayer && chosenWitness) {
      if (!this.pendingWitnessReport && !this.policeDispatched) {
        const callDuration = 4.5 + Math.random() * 1.5;
        chosenWitness.state = 'call_police';
        chosenWitness.stateTimer = callDuration;
        chosenWitness.panicX = ix;
        chosenWitness.panicZ = iz;
        this.pendingWitnessReport = {
          witness: chosenWitness,
          ix,
          iz,
          severity,
          reason,
          callRemainingSec: callDuration,
        };
        this.witnessAlert = 'Witness reporting crime...';
        this.spawnPopup('Witness calling 112...', chosenWitness.x, 2.5, chosenWitness.z, '#fbbf24');
      } else if (this.wantedLevel > 0) {
        this.wantedReason = reason;
        this.wantedDecayTimer = 24.0;
      }
    }
  }

  private updatePolicePursuitState(dt: number): void {
    if (this.wantedLevel <= 0 || this.insideBuilding) return;

    const focus = this.getPlayerFocus();

    // Realistic 15–25s dispatch ETA before police units leave a distant road node
    if (!this.policeDispatched) {
      this.policeDispatchDelaySec = Math.max(0, this.policeDispatchDelaySec - dt);
      if (this.policeDispatchDelaySec <= 0) {
        this.policeDispatched = true;
        this.witnessAlert = null;
        this.audio.playPoliceSirenPulse();
        this.spawnPopup(`WANTED ★${this.wantedLevel} — Police En Route`, focus.x, 3.0, focus.z, '#ef4444');
        // Place police cars on distant perimeter roads (145–175m away), never teleported right beside player
        let pIdx = 0;
        for (const v of this.vehicles) {
          if (!v.isPoliceCar || v === this.activeVehicle) continue;
          const dist = Math.hypot(v.x - focus.x, v.z - focus.z);
          if (dist < 110 || dist > 260) {
            const angle = Math.atan2(focus.z, focus.x) + (pIdx % 2 === 0 ? 0.55 : -0.55);
            const spawnDist = 148 + pIdx * 18;
            v.x = THREE.MathUtils.clamp(focus.x + Math.cos(angle) * spawnDist, WORLD_BOUNDS.minX + 10, WORLD_BOUNDS.maxX - 10);
            v.z = THREE.MathUtils.clamp(focus.z + Math.sin(angle) * spawnDist, WORLD_BOUNDS.minZ + 10, WORLD_BOUNDS.maxZ - 10);
            v.yaw = Math.atan2(focus.x - v.x, focus.z - v.z);
            v.speed = 14;
            if (v.dynamics) v.dynamics.vzLocal = 14;
            v.root.visible = true;
          }
          pIdx++;
        }
      }
      return;
    }

    let closestPoliceDist = 9999;
    for (const v of this.vehicles) {
      if (!v.isPoliceCar) continue;
      closestPoliceDist = Math.min(closestPoliceDist, Math.hypot(v.x - focus.x, v.z - focus.z));
    }
    this.worldSystems.policeUnits.forEach((_u, id) => {
      const tf = this.worldSystems.transforms.get(id);
      if (tf) closestPoliceDist = Math.min(closestPoliceDist, Math.hypot(tf.x - focus.x, tf.z - focus.z));
    });

    if (closestPoliceDist < 55) {
      this.audio.playPoliceSirenPulse();
    }

    // Cornered & slowed down right next to police -> apprehended!
    const playerSpeedMs = this.playerMode === 'vehicle' && this.activeVehicle
      ? Math.abs(this.activeVehicle.speed)
      : Math.hypot(this.footBody.vx, this.footBody.vz);
    if (closestPoliceDist < 9.5 && playerSpeedMs < 1.8) {
      this.arrestedHoldTimer += dt;
      if (this.arrestedHoldTimer >= 2.8) {
        this.arrestedHoldTimer = 0;
        const fine = Math.min(this.save.coins, 250 * this.wantedLevel);
        this.save.coins = Math.max(0, this.save.coins - fine);
        persistSaveData(this.save);
        this.wantedLevel = 0;
        this.wantedReason = null;
        this.wantedDecayTimer = 0;
        this.pendingWitnessReport = null;
        this.policeDispatchDelaySec = 0;
        this.policeDispatched = false;
        this.witnessAlert = null;
        this.spawnPopup(`Police Fine -${fine} Coins`, focus.x, 3.0, focus.z, '#fb7185');
        return;
      }
    } else {
      this.arrestedHoldTimer = Math.max(0, this.arrestedHoldTimer - dt * 1.5);
    }

    // Escape out of police range to cool off Wanted level
    if (closestPoliceDist > 105) {
      this.wantedDecayTimer -= dt;
      if (this.wantedDecayTimer <= 0) {
        this.wantedLevel = Math.max(0, this.wantedLevel - 1);
        this.wantedDecayTimer = 14.0;
        if (this.wantedLevel === 0) {
          this.wantedReason = null;
          this.pendingWitnessReport = null;
          this.policeDispatchDelaySec = 0;
          this.policeDispatched = false;
          this.witnessAlert = null;
          this.spawnPopup('Wanted Cleared!', focus.x, 2.8, focus.z, '#4ade80');
        }
      }
    } else {
      this.wantedDecayTimer = 18.0;
    }
  }

  private updateAnimals(dt: number): void {
    if (!this.cityRefs) return;
    const focus = this.getPlayerFocus();
    const maxSq = 100 * 100;
    for (const a of this.cityRefs.animals) {
      const dSq = (a.x - focus.x) * (a.x - focus.x) + (a.z - focus.z) * (a.z - focus.z);
      if (dSq > maxSq) {
        a.group.visible = false;
        continue;
      }
      a.group.visible = true;
      a.turnTimer -= dt;
      if (a.turnTimer <= 0) {
        a.turnTimer = 2.0 + Math.random() * 3.0;
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.0 + Math.random() * 1.4;
        a.vx = Math.cos(ang) * spd;
        a.vz = Math.sin(ang) * spd;
      }
      a.x += a.vx * dt;
      a.z += a.vz * dt;
      if (Math.abs(a.x - a.cx) > a.hw) {
        a.x = a.cx + Math.sign(a.x - a.cx) * a.hw;
        a.vx *= -1;
      }
      if (Math.abs(a.z - a.cz) > a.hd) {
        a.z = a.cz + Math.sign(a.z - a.cz) * a.hd;
        a.vz *= -1;
      }
      a.bobPhase += dt * 4.5;
      a.group.position.set(a.x, Math.abs(Math.sin(a.bobPhase)) * 0.06, a.z);
      a.group.rotation.y = Math.atan2(a.vx, a.vz);
    }
  }

  private isOnBridge(x: number, z: number): boolean {
    for (const r of this.layout.roads) {
      if (!r.isBridge) continue;
      if (Math.abs(x - r.cx) <= r.w * 0.5 + 0.9 && Math.abs(z - r.cz) <= r.d * 0.5 + 0.5) return true;
    }
    return false;
  }

  private isOnOffshoreIsland(x: number, z: number): { onIsland: boolean; y: number } {
    for (const isl of this.coastalWorld.islands) {
      const d = Math.hypot(x - isl.x, z - isl.z);
      if (d <= isl.radius * 0.92) {
        const slopeT = THREE.MathUtils.clamp(1 - d / (isl.radius * 0.92), 0, 1);
        return { onIsland: true, y: 0.1 + slopeT * isl.elevation };
      }
    }
    return { onIsland: false, y: 0 };
  }

  private isOnRoadOrRunway(x: number, z: number): boolean {
    if (this.isOnBridge(x, z)) return true;
    // Wooden boat pier
    if (Math.abs(x) < 7.2 && z >= OCEAN_START_Z - 6 && z <= OCEAN_START_Z + 40) return true;
    // Coastal military helipad
    if (Math.hypot(x - this.coastalWorld.militaryHelipad.x, z - this.coastalWorld.militaryHelipad.z) <= 17.5) return true;
    // Airports (runways & aprons)
    for (const ap of this.layout.airports) {
      if (Math.abs(x - ap.cx) < ap.runwayLen * 0.58 && Math.abs(z - ap.cz) < 115) return true;
    }
    for (const r of this.layout.roads) {
      if (Math.abs(x - r.cx) <= r.w * 0.5 + 0.6 && Math.abs(z - r.cz) <= r.d * 0.5 + 0.6) return true;
    }
    return false;
  }

  private isInRealWater(x: number, z: number): boolean {
    if (
      x >= MANSION_ESTATE.minX &&
      x <= MANSION_ESTATE.maxX &&
      z >= MANSION_ESTATE.minZ &&
      z <= MANSION_ESTATE.maxZ
    ) {
      return false;
    }
    if (this.isOnRoadOrRunway(x, z)) return false;
    if (this.isOnOffshoreIsland(x, z).onIsland) return false;
    // Inside lakes with strict 1.8m shore margin so standing next to water or approaching bridges NEVER triggers swimming
    for (const lk of this.layout.lakes) {
      if (Math.abs(x - lk.cx) < lk.w * 0.5 - 1.8 && Math.abs(z - lk.cz) < lk.d * 0.5 - 1.8) return true;
    }
    // Surrounding ocean waters matching the peninsula coast (Arabian Sea West, Bay of Bengal East, Indian Ocean South)
    return isOutsidePeninsulaCoast(x, z, OCEAN_START_Z);
  }

  private sampleGroundHeight(x: number, z: number, refY?: number): number {
    const evalY = refY ?? this.footBody.y;
    // 0. Open-World Mansion Estate Drive-In Ramp, Underground Basement & 2-Story House Decks
    if (!this.insideBuilding && this.mansionEstate) {
      for (const ramp of this.mansionEstate.drivewayRamps) {
        if (x >= ramp.minX && x <= ramp.maxX && z >= ramp.minZ && z <= ramp.maxZ) {
          const t =
            ramp.axis === 'x'
              ? (x - ramp.minX) / Math.max(0.01, ramp.maxX - ramp.minX)
              : (z - ramp.minZ) / Math.max(0.01, ramp.maxZ - ramp.minZ);
          const candidateY = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, THREE.MathUtils.clamp(t, 0, 1));
          if (Math.abs(evalY - candidateY) <= 2.4) {
            return candidateY;
          }
        }
      }
      if (evalY <= -1.0) {
        for (const deck of this.mansionEstate.basementDecks) {
          if (x >= deck.minX && x <= deck.maxX && z >= deck.minZ && z <= deck.maxZ) {
            return deck.y;
          }
        }
      }
      const hb = this.mansionEstate.houseBounds;
      if (x >= hb.minX && x <= hb.maxX && z >= hb.minZ && z <= hb.maxZ && evalY >= -1.0) {
        for (const ramp of this.mansionEstate.stairRamps) {
          if (x >= ramp.minX && x <= ramp.maxX && z >= ramp.minZ && z <= ramp.maxZ) {
            const t =
              ramp.axis === 'x'
                ? (x - ramp.minX) / Math.max(0.01, ramp.maxX - ramp.minX)
                : (z - ramp.minZ) / Math.max(0.01, ramp.maxZ - ramp.minZ);
            const candidateY = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, THREE.MathUtils.clamp(t, 0, 1));
            if (Math.abs(evalY - candidateY) <= 1.35) {
              return candidateY;
            }
          }
        }
        if (evalY >= 3.2) {
          for (const deck of this.mansionEstate.floor2Decks) {
            if (x >= deck.minX && x <= deck.maxX && z >= deck.minZ && z <= deck.maxZ) {
              return deck.y;
            }
          }
        }
        return 0.04;
      }
    }
    // 0b. Streamed Open-World City Buildings (stairs, lift cab & upper floor slabs with strict elevation guard)
    if (!this.insideBuilding) {
      const streamedY = this.streamedInteriors.sampleFloorHeight(x, z, evalY);
      if (streamedY !== null) return streamedY;
    }
    // 1. Bridges (highest road deck)
    if (this.isOnBridge(x, z)) return 0.22;
    // 2. Wooden boat pier
    if (Math.abs(x) < 7.2 && z >= OCEAN_START_Z - 6 && z <= OCEAN_START_Z + 40) return 0.42;
    // 3. Offshore islands (smooth slope up from beach to grassy hill!)
    const islHit = this.isOnOffshoreIsland(x, z);
    if (islHit.onIsland) return islHit.y;
    // 4. Coastal military helipad
    if (Math.hypot(x - this.coastalWorld.militaryHelipad.x, z - this.coastalWorld.militaryHelipad.z) <= 16.5) return 0.24;
    // 5. Airport aprons/runways
    for (const ap of this.layout.airports) {
      if (Math.abs(x - ap.cx) < ap.runwayLen * 0.55 && Math.abs(z - ap.cz) < 105) return 0.12;
    }
    // 6. Raised roads & curb shoulders so feet ALWAYS step up cleanly instead of sinking!
    for (const r of this.layout.roads) {
      const dx = Math.abs(x - r.cx);
      const dz = Math.abs(z - r.cz);
      const horizontal = r.w >= r.d;
      if (dx <= r.w * 0.5 && dz <= r.d * 0.5) {
        return r.isHighway ? (horizontal ? 0.085 : 0.06) : (horizontal ? 0.145 : 0.115);
      }
      if (dx <= r.w * 0.5 + 0.9 && dz <= r.d * 0.5 + 0.9) {
        return 0.09;
      }
    }
    return 0.04;
  }

  private startDrowningRescue(): void {
    this.rescuePhase = 'blackout';
    this.rescueElapsedSec = 0;
    this.rescueAudioStage = 1;
    this.waterWarning = null;
    this.rescueDialogue = null;
    this.audio.playRescueWaterAudio(12);
    this.emitSnapshot();
  }

  private updateRescueSequence(dt: number): void {
    if (this.rescuePhase === 'none') return;
    this.rescueElapsedSec += dt;

    if (this.rescuePhase === 'blackout') {
      if (this.rescueElapsedSec >= 12 && this.rescueAudioStage === 1) {
        this.rescueAudioStage = 2;
        this.audio.playRescueCrowdAudio(12);
      }
      if (this.rescueElapsedSec >= 24) {
        // Place player safely on dry coastal beach surrounded by rescuing crowd!
        if (this.playerMode === 'vehicle' && this.activeVehicle) {
          this.activeVehicle = null;
          this.playerMode = 'on_foot';
        }
        this.footX = 0;
        this.footZ = OCEAN_START_Z - 14;
        this.swimDepthY = -0.62;
        this.isUnderwater = false;
        this.isSwimming = false;
        this.waterExposureSec = 0;
        this.footBody.x = this.footX;
        this.footBody.z = this.footZ;
        this.footBody.y = this.sampleGroundHeight(this.footX, this.footZ);
        this.footBody.vy = 0;
        this.driverRig.root.position.set(this.footX, this.footBody.y, this.footZ);
        this.driverRig.root.rotation.x = 0;

        if (this.rescueCrowd) {
          this.scene.remove(this.rescueCrowd.group);
          this.rescueCrowd.dispose();
        }
        this.rescueCrowd = buildRescueCrowdGroup();
        this.rescueCrowd.group.position.set(this.footX, this.footBody.y, this.footZ);
        this.scene.add(this.rescueCrowd.group);

        this.rescuePhase = 'recovered';
        this.rescueElapsedSec = 0;
        this.rescueDialogue = {
          speaker: 'Rescuer & Crowd',
          text: 'You went unconscious in the water! We pulled you out just in time — are you okay?',
        };
      }
    } else if (this.rescuePhase === 'recovered') {
      if (this.rescueElapsedSec >= 5.5 && this.rescueElapsedSec < 12.0) {
        this.rescueDialogue = {
          speaker: 'You',
          text: 'Thank you all so much! I owe you my life for pulling me back to shore.',
        };
      } else if (this.rescueElapsedSec >= 13.5) {
        if (this.rescueCrowd) {
          this.scene.remove(this.rescueCrowd.group);
          this.rescueCrowd.dispose();
          this.rescueCrowd = null;
        }
        this.rescuePhase = 'none';
        this.rescueElapsedSec = 0;
        this.rescueDialogue = null;
      }
    }
  }

  public setKeybind(action: KeybindAction, code: string): void {
    this.keybinds[action] = code;
    saveKeybinds(this.keybinds);
    this.emitSnapshot();
  }

  public resetKeybinds(): void {
    this.keybinds = { ...DEFAULT_KEYBINDS };
    saveKeybinds(this.keybinds);
    this.emitSnapshot();
  }

  private isInLake(x: number, z: number): boolean {
    if (this.isOnBridge(x, z)) return false;
    for (const lk of this.layout.lakes) {
      if (Math.abs(x - lk.cx) < lk.w * 0.5 - 1.2 && Math.abs(z - lk.cz) < lk.d * 0.5 - 1.2) return true;
    }
    return false;
  }

  private getOrCreateVehicleBody(v: DrivableVehicle): RigidBodyState {
    if (!v.rigidBody) {
      v.rigidBody = createRigidBody(v.id, v.x, v.y, v.z, v.yaw, getVehiclePhysicsProps(v.kind));
    }
    return v.rigidBody;
  }

  private refreshCombinedObstacles(): void {
    const chunkVer = this.indiaStatesRefs ? this.indiaStatesRefs.getChunkVersion() : 0;
    const cityLoaded = Boolean(this.cityRefs);
    const heroLoaded = Boolean(this.heroStreet);
    if (
      chunkVer === this.lastChunkVersion &&
      cityLoaded === this.lastCityLoaded &&
      heroLoaded === this.lastHeroLoaded &&
      this.combinedObstacles.length > 0
    ) {
      return;
    }
    this.lastChunkVersion = chunkVer;
    this.lastCityLoaded = cityLoaded;
    this.lastHeroLoaded = heroLoaded;
    this.combinedObstacles.length = 0;
    this.combinedObbs.length = 0;
    this.physicalDoors.length = 0;
    this.walkInShops.length = 0;
    this.travelTerminals.length = 0;

    if (this.heroStreet) {
      for (const d of this.heroStreet.physicalDoors) this.physicalDoors.push(d);
    }
    if (this.cityRefs) {
      for (const b of this.cityRefs.obstacleBoxes) this.combinedObstacles.push(b);
      for (const obb of this.cityRefs.obstacleObbs) this.combinedObbs.push(obb);
      for (const d of this.cityRefs.physicalDoors) this.physicalDoors.push(d);
      for (const s of this.cityRefs.walkInShops) this.walkInShops.push(s);
      for (const t of this.cityRefs.travelTerminals) this.travelTerminals.push(t);
    }
    if (this.indiaStatesRefs) {
      for (const b of this.indiaStatesRefs.obstacleBoxes) this.combinedObstacles.push(b);
      for (const obb of this.indiaStatesRefs.obstacleObbs) this.combinedObbs.push(obb);
      for (const d of this.indiaStatesRefs.physicalDoors) this.physicalDoors.push(d);
      for (const s of this.indiaStatesRefs.walkInShops) this.walkInShops.push(s);
      for (const t of this.indiaStatesRefs.travelTerminals) this.travelTerminals.push(t);
    }
    if (this.constructionSys) {
      for (const b of this.constructionSys.obstacleBoxes) this.combinedObstacles.push(b);
    }
    if (this.mansionEstate) {
      for (const b of this.mansionEstate.exteriorBoxes) this.combinedObstacles.push(b);
    }
    for (const b of this.tollPlazas.boxes) this.combinedObstacles.push(b);
    for (const b of this.coastalWorld.boxes) this.combinedObstacles.push(b);
    this.obstacleGrid.rebuild(this.combinedObstacles);
    // Build 24m spatial hash grids for rotated OBB walls & physical doors so collision queries stay O(1)
    this.obbGridBoxes.length = 0;
    for (let i = 0; i < this.combinedObbs.length; i++) {
      const o = this.combinedObbs[i];
      const span = Math.hypot(o.halfW, o.halfD) + 0.25;
      this.obbGridBoxes.push({ minX: o.cx - span, maxX: o.cx + span, minZ: o.cz - span, maxZ: o.cz + span });
    }
    this.obbGrid.rebuild(this.obbGridBoxes);

    this.doorGridBoxes.length = 0;
    for (let i = 0; i < this.physicalDoors.length; i++) {
      const d = this.physicalDoors[i].colliderObb;
      const span = Math.hypot(d.halfW, d.halfD) + 0.5;
      this.doorGridBoxes.push({ minX: d.cx - span, maxX: d.cx + span, minZ: d.cz - span, maxZ: d.cz + span });
    }
    this.doorGrid.rebuild(this.doorGridBoxes);
    this.physicsWorker?.setObstacles(this.combinedObstacles);

    // Sync enterable building slots across Kashmir hub + active streamed states
    this.combinedEnterableSlots.length = 0;
    if (this.cityRefs) {
      for (const slot of this.cityRefs.enterableSlots) {
        if (!slot.proxyGroup && this.heroStreet) {
          const heroProxy = this.heroStreet.buildingProxies.get(`${slot.cx.toFixed(1)}_${slot.cz.toFixed(1)}`);
          if (heroProxy) slot.proxyGroup = heroProxy;
        }
        if (slot.proxyGroup) {
          slot.proxyGroup.userData.noLodCull = true;
          slot.proxyGroup.userData.noChunk = true;
          slot.proxyGroup.userData.noMerge = true;
        }
        this.combinedEnterableSlots.push(slot);
      }
    }
    if (this.indiaStatesRefs) {
      for (const slot of this.indiaStatesRefs.enterableSlots) {
        if (slot.proxyGroup) {
          slot.proxyGroup.userData.noLodCull = true;
          slot.proxyGroup.userData.noChunk = true;
          slot.proxyGroup.userData.noMerge = true;
        }
        this.combinedEnterableSlots.push(slot);
      }
    }
    this.streamedInteriors.setSlots(this.combinedEnterableSlots);

    // Populate shelf items inside newly active walk-in shops & clean up unmounted shop shelves
    const activeShopIds = new Set(this.walkInShops.map((s) => s.id));
    this.seededShopIds.forEach((sid) => {
      if (!activeShopIds.has(sid)) {
        this.worldItemSys.clearShopItemsForShop(sid);
        this.seededShopIds.delete(sid);
      }
    });
    for (let i = 0; i < this.walkInShops.length; i++) {
      const shop = this.walkInShops[i];
      if (this.seededShopIds.has(shop.id)) continue;
      this.seededShopIds.add(shop.id);
      for (let k = 0; k < shop.stockSlots.length; k++) {
        const slot = shop.stockSlots[k];
        this.worldItemSys.spawnWorldItem(slot.templateId, slot.wx, slot.wy, slot.wz, {
          shopId: shop.id,
          paid: false,
          yaw: slot.yaw,
          shelfResting: true,
        });
      }
    }
  }

  private spawnImpactScar(_x: number, _y: number, _z: number, _yaw: number): void {
    // Disabled: floating dark brown circles on crashed vehicles caused visual artifacts
  }

  private resolveVehicleVsWorldSat(
    v: DrivableVehicle,
    x: number,
    z: number,
  ): { x: number; z: number; hit: boolean; nx: number; nz: number } {
    const body = this.getOrCreateVehicleBody(v);
    let rx = x;
    let rz = z;
    let hit = false;
    let outNx = Math.sin(v.yaw);
    let outNz = Math.cos(v.yaw);
    const broadRad = Math.hypot(body.halfW, body.halfD) + 0.5;
    const obb = { cx: rx, cz: rz, halfW: body.halfW, halfD: body.halfD, yaw: v.yaw };

    const bypassBoxes = this.streamedInteriors.getBypassedBoxes();
    const bypassObbs = this.streamedInteriors.getBypassedObbs();
    this.obstacleGrid.query(rx - broadRad, rx + broadRad, rz - broadRad, rz + broadRad, this.gridQueryOut);
    for (let k = 0; k < this.gridQueryOut.length; k++) {
      const box = this.combinedObstacles[this.gridQueryOut[k]];
      if (!box || bypassBoxes.has(box)) continue;
      if (rx + broadRad < box.minX || rx - broadRad > box.maxX || rz + broadRad < box.minZ || rz - broadRad > box.maxZ) {
        continue;
      }
      obb.cx = rx;
      obb.cz = rz;
      const manifold = resolveObbSatMtv(obb, aabbToObb(box));
      if (manifold.hit) {
        hit = true;
        outNx = manifold.nx;
        outNz = manifold.nz;
        // Normal points from A (vehicle) toward B (wall/tree), so push vehicle along -normal
        rx -= manifold.nx * (manifold.depth + 0.008);
        rz -= manifold.nz * (manifold.depth + 0.008);
      }
    }
    this.obbGrid.query(rx - broadRad, rx + broadRad, rz - broadRad, rz + broadRad, this.obbQueryOut);
    for (let k = 0; k < this.obbQueryOut.length; k++) {
      const wob = this.combinedObbs[this.obbQueryOut[k]];
      if (!wob || bypassObbs.has(wob)) continue;
      const maxSpan = broadRad + Math.hypot(wob.halfW, wob.halfD);
      if (Math.abs(rx - wob.cx) > maxSpan || Math.abs(rz - wob.cz) > maxSpan) continue;
      obb.cx = rx;
      obb.cz = rz;
      const manifold = resolveObbSatMtv(obb, wob);
      if (manifold.hit) {
        hit = true;
        outNx = manifold.nx;
        outNz = manifold.nz;
        rx -= manifold.nx * (manifold.depth + 0.008);
        rz -= manifold.nz * (manifold.depth + 0.008);
      }
    }
    this.doorGrid.query(rx - broadRad, rx + broadRad, rz - broadRad, rz + broadRad, this.doorQueryOut);
    for (let k = 0; k < this.doorQueryOut.length; k++) {
      const door = this.physicalDoors[this.doorQueryOut[k]];
      if (!door || (door.isOpen && door.currentAngle >= 1.15)) continue;
      const dob = door.colliderObb;
      const maxSpan = broadRad + dob.halfW + 0.4;
      if (Math.abs(rx - dob.cx) > maxSpan || Math.abs(rz - dob.cz) > maxSpan) continue;
      obb.cx = rx;
      obb.cz = rz;
      const manifold = resolveObbSatMtv(obb, dob);
      if (manifold.hit) {
        hit = true;
        outNx = manifold.nx;
        outNz = manifold.nz;
        rx -= manifold.nx * (manifold.depth + 0.008);
        rz -= manifold.nz * (manifold.depth + 0.008);
      }
    }
    if (!this.insideBuilding) {
      const activeStreamObbs = this.streamedInteriors.getActiveObbsForPoint(rx, rz, v.y);
      for (let k = 0; k < activeStreamObbs.length; k++) {
        const sob = activeStreamObbs[k];
        const maxSpan = broadRad + Math.hypot(sob.halfW, sob.halfD);
        if (Math.abs(rx - sob.cx) > maxSpan || Math.abs(rz - sob.cz) > maxSpan) continue;
        obb.cx = rx;
        obb.cz = rz;
        const manifold = resolveObbSatMtv(obb, sob);
        if (manifold.hit) {
          hit = true;
          outNx = manifold.nx;
          outNz = manifold.nz;
          rx -= manifold.nx * (manifold.depth + 0.008);
          rz -= manifold.nz * (manifold.depth + 0.008);
        }
      }
    }
    // Closed Mansion Main Gate, Floor 1 / Rear Garage walls (y >= -1), and Underground Basement walls (y < -1)
    if (this.mansionEstate) {
      const checkBoxes: AABB[] = v.y < -1.0
        ? this.mansionEstate.basementBoxes
        : this.mainGateOpen
          ? [...this.mansionEstate.floor1Boxes, ...this.mansionEstate.garageBoxes]
          : [this.mansionEstate.gateClosedBox, ...this.mansionEstate.floor1Boxes, ...this.mansionEstate.garageBoxes];
      for (let k = 0; k < checkBoxes.length; k++) {
        const box = checkBoxes[k];
        if (rx + broadRad < box.minX || rx - broadRad > box.maxX || rz + broadRad < box.minZ || rz - broadRad > box.maxZ) {
          continue;
        }
        obb.cx = rx;
        obb.cz = rz;
        const manifold = resolveObbSatMtv(obb, aabbToObb(box));
        if (manifold.hit) {
          hit = true;
          outNx = manifold.nx;
          outNz = manifold.nz;
          rx -= manifold.nx * (manifold.depth + 0.008);
          rz -= manifold.nz * (manifold.depth + 0.008);
        }
      }
    }
    // Vehicles CAN enter lakes & ocean so they sink realistically instead of bouncing off invisible walls!
    return { x: rx, z: rz, hit, nx: outNx, nz: outNz };
  }

  private resolveCollisions(
    x: number,
    z: number,
    radius: number,
  ): { x: number; z: number; hit: boolean; nx: number; nz: number } {
    const pad = radius + 0.5;
    const bypassBoxes = this.streamedInteriors.getBypassedBoxes();
    const bypassObbs = this.streamedInteriors.getBypassedObbs();
    this.obstacleGrid.query(x - pad, x + pad, z - pad, z + pad, this.gridQueryOut);
    this.gridBoxScratch.length = 0;
    for (let k = 0; k < this.gridQueryOut.length; k++) {
      const box = this.combinedObstacles[this.gridQueryOut[k]];
      if (box && !bypassBoxes.has(box)) this.gridBoxScratch.push(box);
    }
    const res = resolveCircleVsAabbs(x, z, radius, this.gridBoxScratch);
    let rx = res.x;
    let rz = res.z;
    let hit = res.hit;
    let nx = res.nx;
    let nz = res.nz;
    this.obbGrid.query(rx - pad, rx + pad, rz - pad, rz + pad, this.obbQueryOut);
    for (let k = 0; k < this.obbQueryOut.length; k++) {
      const wob = this.combinedObbs[this.obbQueryOut[k]];
      if (!wob || bypassObbs.has(wob)) continue;
      const maxSpan = radius + Math.hypot(wob.halfW, wob.halfD) + 0.5;
      if (Math.abs(rx - wob.cx) > maxSpan || Math.abs(rz - wob.cz) > maxSpan) continue;
      const obbHit = resolveCircleVsObb(rx, rz, radius, wob);
      if (obbHit.hit) {
        rx = obbHit.x;
        rz = obbHit.z;
        hit = true;
        nx = obbHit.nx;
        nz = obbHit.nz;
      }
    }
    this.doorGrid.query(rx - pad, rx + pad, rz - pad, rz + pad, this.doorQueryOut);
    for (let k = 0; k < this.doorQueryOut.length; k++) {
      const door = this.physicalDoors[this.doorQueryOut[k]];
      if (!door || (door.isOpen && door.currentAngle >= 1.15)) continue;
      const dob = door.colliderObb;
      const maxSpan = radius + dob.halfW + 0.4;
      if (Math.abs(rx - dob.cx) > maxSpan || Math.abs(rz - dob.cz) > maxSpan) continue;
      const obbHit = resolveCircleVsObb(rx, rz, radius, dob);
      if (obbHit.hit) {
        rx = obbHit.x;
        rz = obbHit.z;
        hit = true;
        nx = obbHit.nx;
        nz = obbHit.nz;
      }
    }
    if (!this.insideBuilding) {
      const activeHit = this.streamedInteriors.resolveActiveCollisions(rx, rz, this.footBody.y, radius);
      if (activeHit.hit) {
        rx = activeHit.x;
        rz = activeHit.z;
        hit = true;
        nx = activeHit.nx;
        nz = activeHit.nz;
      }
    }
    // Mansion Estate: closed main gate, floor-aware F1/F2, 7-Bay Garage, and Underground Basement colliders
    if (!this.insideBuilding && this.mansionEstate) {
      const mChecks: AABB[] = [];
      if (!this.mainGateOpen && this.footBody.y >= -1.0) mChecks.push(this.mansionEstate.gateClosedBox);
      if (this.footBody.y < -1.0) {
        for (let i = 0; i < this.mansionEstate.basementBoxes.length; i++) mChecks.push(this.mansionEstate.basementBoxes[i]);
      } else {
        for (let i = 0; i < this.mansionEstate.garageBoxes.length; i++) mChecks.push(this.mansionEstate.garageBoxes[i]);
        const hb = this.mansionEstate.houseBounds;
        if (rx + pad >= hb.minX && rx - pad <= hb.maxX && rz + pad >= hb.minZ && rz - pad <= hb.maxZ) {
          const floorBoxes = this.footBody.y >= 2.6 ? this.mansionEstate.floor2Boxes : this.mansionEstate.floor1Boxes;
          for (let i = 0; i < floorBoxes.length; i++) mChecks.push(floorBoxes[i]);
        }
      }
      if (mChecks.length > 0) {
        const mHit = resolveCircleVsAabbs(rx, rz, radius, mChecks);
        if (mHit.hit) {
          rx = mHit.x;
          rz = mHit.z;
          hit = true;
          nx = mHit.nx;
          nz = mHit.nz;
        }
      }
    }
    // Players CAN walk/exit into lakes & ocean to swim back to land!
    return { x: rx, z: rz, hit, nx, nz };
  }

  private syncStreamedFoodItems(): void {
    const slots = this.streamedInteriors.getActiveFoodSlots();
    const nextId = slots.length > 0 ? slots[0].buildingId : null;
    if (nextId === this.activeStreamedFoodSlotId) return;
    if (this.activeStreamedFoodSlotId) {
      this.worldItemSys.clearShopItemsForShop(`interior:${this.activeStreamedFoodSlotId}`);
    }
    this.activeStreamedFoodSlotId = nextId;
    if (nextId) {
      const shopTag = `interior:${nextId}`;
      for (let i = 0; i < slots.length; i++) {
        const f = slots[i];
        if (f.buildingId !== nextId) continue;
        this.worldItemSys.spawnWorldItem(f.templateId, f.wx, f.wy, f.wz, {
          shopId: shopTag,
          paid: true,
          yaw: f.yaw ?? 0,
          shelfResting: true,
        });
      }
    }
  }

  private updateEnterableProxyCulling(px: number, pz: number, force = false): void {
    this.proxyCullFrameCount++;
    const dx = px - this.lastProxyCullX;
    const dz = pz - this.lastProxyCullZ;
    if (!force && this.proxyCullFrameCount < 8 && dx * dx + dz * dz < 36) {
      return;
    }
    this.proxyCullFrameCount = 0;
    this.lastProxyCullX = px;
    this.lastProxyCullZ = pz;
    const maxDist = Math.min(180, this.renderTiers.tier2Building + 16);
    const maxDistSq = maxDist * maxDist;
    for (let i = 0; i < this.combinedEnterableSlots.length; i++) {
      const slot = this.combinedEnterableSlots[i];
      if (!slot.proxyGroup) continue;
      if (this.streamedInteriors.isSlotActive(slot.id)) {
        if (slot.proxyGroup.visible) slot.proxyGroup.visible = false;
        continue;
      }
      const sdx = slot.cx - px;
      const sdz = slot.cz - pz;
      const vis = sdx * sdx + sdz * sdz <= maxDistSq;
      if (slot.proxyGroup.visible !== vis) {
        slot.proxyGroup.visible = vis;
      }
    }
  }

  private rebuildWorldSystemsVisuals(): void {
    // Clear previous signal poles
    const disposedMats = new Set<THREE.Material>();
    const disposedGeos = new Set<THREE.BufferGeometry>();
    for (let i = 0; i < this.signalGroup.children.length; i++) {
      const ch = this.signalGroup.children[i];
      ch.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          if (obj.geometry && !disposedGeos.has(obj.geometry)) {
            disposedGeos.add(obj.geometry);
            obj.geometry.dispose();
          }
          if (obj.material && !Array.isArray(obj.material) && !disposedMats.has(obj.material)) {
            disposedMats.add(obj.material);
            obj.material.dispose();
          }
        }
      });
    }
    this.signalGroup.clear();
    this.trafficSignalLamps.clear();

    // Clear previous ECS police & shopper rigs
    this.ecsPoliceRigs.forEach((rig) => {
      this.ecsAgentGroup.remove(rig.root);
      rig.dispose();
    });
    this.ecsPoliceRigs.clear();
    this.ecsShopperRigs.forEach((rig) => {
      this.ecsAgentGroup.remove(rig.root);
      rig.dispose();
    });
    this.ecsShopperRigs.clear();

    // Seed ECS systems around Srinagar city hub
    this.worldSystems.seedCitySystems(0);

    // Build real 3D traffic signal lamp poles driven by TrafficSignalComponent state machines
    const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.45 });
    const housingMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.7 });
    const poleGeo = new THREE.CylinderGeometry(0.11, 0.14, 5.4, 8);
    const housingGeo = new THREE.BoxGeometry(0.46, 1.35, 0.42);
    const lampGeo = new THREE.SphereGeometry(0.13, 8, 8);

    this.worldSystems.trafficSignals.forEach((sig) => {
      const g = new THREE.Group();
      g.position.set(sig.x - 9.2, 0.05, sig.z - 8.2);
      const pole = new THREE.Mesh(poleGeo, poleMat);
      pole.position.y = 2.7;
      pole.castShadow = false;
      const box = new THREE.Mesh(housingGeo, housingMat);
      box.position.set(0, 5.1, 0);
      const rMat = new THREE.MeshBasicMaterial({ color: 0x450a0a });
      const yMat = new THREE.MeshBasicMaterial({ color: 0x422006 });
      const gMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      const redLamp = new THREE.Mesh(lampGeo, rMat);
      redLamp.position.set(0, 5.5, 0.19);
      const yellowLamp = new THREE.Mesh(lampGeo, yMat);
      yellowLamp.position.set(0, 5.1, 0.19);
      const greenLamp = new THREE.Mesh(lampGeo, gMat);
      greenLamp.position.set(0, 4.7, 0.19);
      g.add(pole, box, redLamp, yellowLamp, greenLamp);
      g.add(createContactShadowDisc(this.textures.contactShadow, 0.75, 0.75, 0.48, 0.02));
      this.signalGroup.add(g);
      this.trafficSignalLamps.set(sig.id, { red: rMat, yellow: yMat, green: gMat });
    });

    // Build visible Law Enforcement patrol units driven by PATROL -> ALERT -> CHASE state machine
    this.worldSystems.policeUnits.forEach((unit, id) => {
      const tf = this.worldSystems.transforms.get(id);
      const rig = createPersonCharacter(0x1e3a8a, 0x0f172a, this.textures, false, false);
      if (tf) {
        rig.root.position.set(tf.x, 0.04, tf.z);
        rig.root.rotation.y = tf.yaw;
      }
      this.ecsAgentGroup.add(rig.root);
      this.ecsPoliceRigs.set(unit.id, rig);
    });

    // Build visible A* pathfinding market shoppers trading with local vendors
    const shopperPalettes = [0x0f766e, 0xb45309, 0x9d174d, 0x3f6212, 0x6d28d9];
    this.worldSystems.shoppers.forEach((_s, id) => {
      const tf = this.worldSystems.transforms.get(id);
      const rig = createPersonCharacter(shopperPalettes[id % shopperPalettes.length], 0x1f2937, this.textures, false, false);
      if (tf) {
        rig.root.position.set(tf.x, 0.04, tf.z);
        rig.root.rotation.y = tf.yaw;
      }
      this.ecsAgentGroup.add(rig.root);
      this.ecsShopperRigs.set(id, rig);
    });
  }

  private updateWorldSystems(dt: number): void {
    const focus = this.getPlayerFocus();
    this.worldSystems.step(dt, focus.x, focus.z, this.combinedObstacles);

    // Sync glowing intersection signal lamps
    this.worldSystems.trafficSignals.forEach((sig) => {
      const lamp = this.trafficSignalLamps.get(sig.id);
      if (!lamp) return;
      const xActive = sig.activeAxis === 'x';
      const showGreen = xActive && sig.phase === 'GREEN';
      const showYellow = xActive && sig.phase === 'YELLOW';
      const showRed = !xActive || sig.phase === 'RED';
      lamp.red.color.setHex(showRed ? 0xef4444 : 0x3b0a0a);
      lamp.yellow.color.setHex(showYellow ? 0xfacc15 : 0x3f2e06);
      lamp.green.color.setHex(showGreen ? 0x22c55e : 0x052e16);
    });

    // Sync Police AI character rigs (PATROL / ALERT / CHASE)
    this.worldSystems.policeUnits.forEach((unit, id) => {
      const rig = this.ecsPoliceRigs.get(unit.id);
      const tf = this.worldSystems.transforms.get(id);
      if (!rig || !tf) return;
      rig.root.position.set(tf.x, 0.04, tf.z);
      rig.root.rotation.y = tf.yaw;
      const movingSpd = unit.state === 'CHASE' ? unit.speedChase : unit.state === 'ALERT' ? unit.speedPatrol * 1.6 : unit.speedPatrol;
      const swing = Math.sin(this.elapsedClock * movingSpd * 2.8 + id) * (unit.state === 'CHASE' ? 0.65 : 0.42);
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      rig.leftArm.rotation.x = -swing * 0.8;
      rig.rightArm.rotation.x = swing * 0.8;
    });

    // Sync A* pathfinding market shoppers
    this.worldSystems.shoppers.forEach((shopper, id) => {
      const rig = this.ecsShopperRigs.get(id);
      const tf = this.worldSystems.transforms.get(id);
      if (!rig || !tf) return;
      rig.root.position.set(tf.x, 0.04, tf.z);
      rig.root.rotation.y = tf.yaw;
      const isMoving = shopper.state === 'WALK_TO_VENDOR' || shopper.state === 'RETURN_HOME';
      const swing = isMoving ? Math.sin(this.elapsedClock * shopper.speed * 3.8 + id) * 0.45 : 0;
      rig.leftLeg.rotation.x = swing;
      rig.rightLeg.rotation.x = -swing;
      rig.leftArm.rotation.x = -swing * 0.7;
      rig.rightArm.rotation.x = shopper.state === 'BUYING' ? -0.5 + Math.sin(this.elapsedClock * 4.5 + id) * 0.2 : swing * 0.7;
    });
  }

  private loadStage(stageNumber: number, startPlaying: boolean): void {
    this.exitInteriorImmediate();
    this.spatialChunks.clear();
    this.scene.remove(this.streamedInteriors.rootGroup);
    this.streamedInteriors.dispose();
    this.streamedInteriors = new StreamedInteriorManager();
    this.combinedEnterableSlots.length = 0;
    this.nearbyLift = null;
    this.layout = getCityLayout(stageNumber);

    if (this.cityRefs) {
      this.scene.remove(this.cityRefs.group);
      this.cityRefs.dispose();
      this.cityRefs = null;
    }
    if (this.streetDetails) {
      this.scene.remove(this.streetDetails.group);
      this.streetDetails.dispose();
      this.streetDetails = null;
    }
    if (this.heroStreet) {
      this.scene.remove(this.heroStreet.group);
      this.heroStreet.dispose();
      this.heroStreet = null;
    }
    if (this.indiaStatesRefs) {
      this.scene.remove(this.indiaStatesRefs.group);
      this.indiaStatesRefs.dispose();
      this.indiaStatesRefs = null;
    }
    if (this.snowTileMesh) {
      this.scene.remove(this.snowTileMesh);
      this.snowTileMesh.dispose();
      this.snowTileMesh = null;
    }
    if (this.constructionSys) {
      this.scene.remove(this.constructionSys.group);
      this.constructionSys.dispose();
      this.constructionSys = null;
    }
    if (this.mansionEstate) {
      this.scene.remove(this.mansionEstate.group);
      this.mansionEstate.dispose();
      this.mansionEstate = null;
    }
    this.riddenHorse = null;
    this.nearbyHorse = null;
    this.ridingHorse = false;
    this.nearHorse = false;
    for (const v of this.vehicles) {
      this.scene.remove(v.root);
      if (v.id !== 'jcb_hero') v.dispose();
    }
    this.vehicles = [];
    this.vehicleDamage.clear();
    this.vehicleLastDamageMs.clear();
    this.wantedLevel = 0;
    this.wantedDecayTimer = 0;
    this.wantedReason = null;
    this.arrestedHoldTimer = 0;
    this.pendingWitnessReport = null;
    this.policeDispatchDelaySec = 0;
    this.policeDispatched = false;
    this.witnessAlert = null;
    for (const p of this.pedestrians) {
      this.scene.remove(p.rig.root);
      p.rig.dispose();
    }
    this.pedestrians = [];
    for (const b of this.bells) {
      this.scene.remove(b.group);
      b.dispose();
    }
    this.bells = [];
    if (this.worldItemSys.getHeldItem()) {
      this.worldItemSys.consumeHeldItem();
    }
    this.worldItemSys.clearAllNonHeld();
    this.heldItemName = null;
    this.seededShopIds.clear();
    this.physicalDoors = [];
    this.walkInShops = [];
    this.nearbyDoor = null;
    this.nearbyItem = null;
    this.pendingPickupItem = null;
    this.insideShop = null;
    this.lastVisibleRoofShop = null;
    this.nearCounter = false;
    this.shopkeeperGreeting = null;
    this.shopWarning = null;
    this.activeShopMenu = null;
    this.shopInteriorLight.intensity = 0;
    this.lastChunkVersion = -1;
    this.lastCityLoaded = false;
    this.lastHeroLoaded = false;

    const disposedMats = new Set<THREE.Material>();
    for (let i = 0; i < this.roadGroup.children.length; i++) {
      const child = this.roadGroup.children[i] as THREE.Mesh;
      if (child.geometry) child.geometry.dispose();
      if (child.material && !Array.isArray(child.material) && !disposedMats.has(child.material)) {
        disposedMats.add(child.material);
        child.material.dispose();
      }
    }
    this.roadGroup.clear();

    // Apply atmospheric mood
    const m = this.layout.mood;
    this.scene.background = new THREE.Color(m.skyColor);
    this.scene.fog = new THREE.Fog(m.fogColor, this.renderTiers.fogNear, this.renderTiers.fogFar);
    this.sunLight.color.setHex(m.sunColor);
    this.sunLight.intensity = Math.min(1.68, m.sunIntensity * 0.75);
    this.hemiLight.color.setHex(m.hemiSky);
    this.hemiLight.groundColor.setHex(m.hemiGround);
    this.hemiLight.intensity = Math.min(0.72, m.hemiIntensity * 0.7);
    this.rimLight.color.setHex(m.rimColor);
    this.rimLight.intensity = Math.min(0.4, m.rimIntensity * 0.7);
    this.renderer.toneMappingExposure = QUALITY_PRESETS[this.qualityPreset].toneMappingExposure;

    // Rock-solid strictly separated road layers with procedural fBM PBR + wet puddle shader!
    const roadMat = new THREE.MeshStandardMaterial({
      map: this.textures.asphaltMap,
      bumpMap: this.textures.asphaltBump,
      bumpScale: 0.02,
      normalMap: this.textures.asphaltNormal,
      normalScale: new THREE.Vector2(0.55, 0.55),
      roughnessMap: this.textures.asphaltRoughness,
      roughness: 0.72,
      metalness: 0.08,
    });
    applyWetRoadPbrShader(roadMat, this.shaderRegistry);
    applySnowPbrShader(this.snowTileMat, this.shaderRegistry);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x7b8691, roughness: 0.85 });
    const laneStripeMat = new THREE.MeshStandardMaterial({ color: 0xf0be48, roughness: 0.68 });
    const woodRailMat = new THREE.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.82 });
    const dashTransforms: Array<{ x: number; y: number; z: number; sx: number; sz: number }> = [];

    this.snowTiles = [];
    this.tileBuckets.clear();
    this.clearedTileCount = 0;
    const seenTile = new Set<string>();

    // Strict unique vertical Y per road category + polygonOffset to eliminate ALL highway side flickering!
    roadMat.polygonOffset = true;
    roadMat.polygonOffsetFactor = -1;
    roadMat.polygonOffsetUnits = -1;
    laneStripeMat.polygonOffset = true;
    laneStripeMat.polygonOffsetFactor = -2;
    laneStripeMat.polygonOffsetUnits = -2;

    for (const r of this.layout.roads) {
      const horizontal = r.w >= r.d;
      const roadY = r.isBridge
        ? 0.22
        : r.isHighway
          ? horizontal
            ? 0.085
            : 0.06
          : horizontal
            ? 0.145
            : 0.115;

      if (r.isBridge) {
        const deckGeo = new THREE.BoxGeometry(r.w, 0.36, r.d);
        const deck = new THREE.Mesh(deckGeo, roadMat);
        deck.position.set(r.cx, roadY - 0.18, r.cz);
        deck.receiveShadow = true;
        this.roadGroup.add(deck);

        const railGeo = new THREE.BoxGeometry(r.w, 0.9, 0.35);
        const rN = new THREE.Mesh(railGeo, woodRailMat);
        rN.position.set(r.cx, roadY + 0.45, r.cz - r.d * 0.5 - 0.18);
        const rS = new THREE.Mesh(railGeo, woodRailMat);
        rS.position.set(r.cx, roadY + 0.45, r.cz + r.d * 0.5 + 0.18);
        this.roadGroup.add(rN, rS);
      } else {
        // Asphalt plane with proportional world-space UVs so long highways NEVER stretch/flicker!
        const geo = new THREE.PlaneGeometry(r.w, r.d);
        const uvs = geo.attributes.uv;
        const uvScaleU = r.w / 14;
        const uvScaleV = r.d / 14;
        for (let ui = 0; ui < uvs.count; ui++) {
          uvs.setXY(ui, uvs.getX(ui) * uvScaleU, uvs.getY(ui) * uvScaleV);
        }
        geo.rotateX(-Math.PI / 2);
        const mesh = new THREE.Mesh(geo, roadMat);
        mesh.position.set(r.cx, roadY, r.cz);
        mesh.receiveShadow = true;
        this.roadGroup.add(mesh);

        // Curb skirt strictly LOWER than asphalt (top face y = 0.01, well below min roadY 0.06!)
        const bGeo = new THREE.BoxGeometry(r.w + 1.0, 0.22, r.d + 1.0);
        const border = new THREE.Mesh(bGeo, curbMat);
        border.position.set(r.cx, -0.1, r.cz);
        border.receiveShadow = true;
        this.roadGroup.add(border);
      }

      // Batch yellow dashed lane stripes into a single InstancedMesh (cuts hundreds of draw calls to 1!)
      const len = horizontal ? r.w : r.d;
      if (len >= 12) {
        const spacing = r.isHighway ? 16.0 : 6.4;
        const count = Math.min(200, Math.floor(len / spacing));
        const start = -((count - 1) * spacing) * 0.5;
        const dashLen = r.isHighway ? 5.2 : 2.6;
        for (let i = 0; i < count; i++) {
          const off = start + i * spacing;
          dashTransforms.push({
            x: horizontal ? r.cx + off : r.cx,
            y: roadY + 0.018,
            z: horizontal ? r.cz : r.cz + off,
            sx: horizontal ? dashLen : 0.26,
            sz: horizontal ? 0.26 : dashLen,
          });
        }
      }

      // Old plowable road-snow shift slabs removed so open-world roads stay clean for driving.
      // Winter snow remains on the terrain, drifts, roofs, and falling weather particles.
    }
    this.snowTiles = [];
    this.clearedTileCount = 0;
    this.snowTileMesh = null;

    // Single-draw-call InstancedMesh for ALL yellow dashed lane markings across the entire map!
    if (dashTransforms.length > 0) {
      const unitDashGeo = new THREE.PlaneGeometry(1, 1);
      unitDashGeo.rotateX(-Math.PI / 2);
      const dashInst = new THREE.InstancedMesh(unitDashGeo, laneStripeMat, dashTransforms.length);
      dashInst.frustumCulled = false;
      for (let i = 0; i < dashTransforms.length; i++) {
        const dtItem = dashTransforms[i];
        _dummy.position.set(dtItem.x, dtItem.y, dtItem.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(dtItem.sx, 1, dtItem.sz);
        _dummy.updateMatrix();
        dashInst.setMatrixAt(i, _dummy.matrix);
      }
      dashInst.instanceMatrix.needsUpdate = true;
      dashInst.computeBoundingSphere();
      this.roadGroup.add(dashInst);
    }

    // Merge static road asphalt planes, curbs & bridge decks by material to slash road draw calls
    mergeStaticByMaterial(this.roadGroup, {
      sectorSize: 220,
      shadowRadiusThreshold: 999,
      namePrefix: 'roads_static',
    });

    // Build real-world open-world Mansion Estate at Residency Luxury Estate (connected by paved Driveway Lane)
    this.mansionEstate = buildMansionEstate(this.textures);
    this.scene.add(this.mansionEstate.group);
    if (this.tvPoweredOn) {
      this.drawSmartTvNow();
    }

    // Build Kashmir Valley hub + streaming 28 States + 8 UTs + Ocean world!
    this.cityRefs = buildKashmirCity(this.layout, this.textures, m);
    // Upgrade lake water planes to custom Gerstner/Fresnel GLSL water shader & register LOD groups
    const cityWaterShader = createWaterShaderMaterial({ opacity: 0.92, waveScale: 0.85 });
    this.shaderRegistry.waterMaterials.push(cityWaterShader);
    let patchedWater = false;
    this.lodManager.clear();
    const upgradedMats = new WeakSet<THREE.Material>();
    this.cachedBarkMaterials.length = 0;
    this.cityRefs.group.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.isMesh && mesh.material instanceof THREE.MeshPhysicalMaterial) {
        if (mesh.material.map === this.textures.waterMap) {
          mesh.material = cityWaterShader;
          patchedWater = true;
        } else if (mesh.material.clearcoat >= 0.8 && !mesh.material.transparent) {
          applyCarPaintFlakeShader(mesh.material, this.shaderRegistry);
        }
      } else if (mesh.isMesh && mesh.material instanceof THREE.MeshStandardMaterial && !upgradedMats.has(mesh.material)) {
        upgradedMats.add(mesh.material);
        if (mesh.material.color.getHex() === 0x4b3628) {
          this.cachedBarkMaterials.push(mesh.material);
          if (this.cc0Assets?.barkNor) {
            mesh.material.normalMap = this.cc0Assets.barkNor;
            mesh.material.normalScale.set(1.35, 1.35);
            mesh.material.needsUpdate = true;
          }
        }
        if (mesh.material.emissive?.getHex() === 0xffb347) {
          applyNightWindowShader(mesh.material, this.shaderRegistry);
        } else if (mesh.material.map === this.textures.plasterMap || mesh.material.map === this.textures.timberMap) {
          applyWeatheredWallShader(mesh.material, mesh.position.x * 0.01);
        } else if (mesh.material.map === this.textures.snowMap) {
          applySnowPbrShader(mesh.material, this.shaderRegistry);
        }
      }
    });
    if (!patchedWater) {
      // Keep shader registered cleanly for ocean/future pools
      this.shaderRegistry.waterMaterials.pop();
      cityWaterShader.dispose();
    }
    this.scene.add(this.cityRefs.group);
    // Protect enterable proxy groups from LOD culling before lodManager registration so streamed interiors control visibility
    for (const slot of this.cityRefs.enterableSlots) {
      if (slot.proxyGroup) {
        slot.proxyGroup.userData.noLodCull = true;
        slot.proxyGroup.userData.noChunk = true;
        slot.proxyGroup.userData.noMerge = true;
      }
    }
    // Register discrete city buildings/landmarks with fast position/geometry-sphere checks (no recursive Box3.setFromObject!)
    const lodSize = new THREE.Vector3();
    for (const child of this.cityRefs.group.children) {
      if (child.userData.noLodCull || (child as THREE.InstancedMesh).isInstancedMesh) continue;
      let radius = 12;
      let maxSpan = 16;
      const asMesh = child as THREE.Mesh;
      if (asMesh.isMesh && asMesh.geometry) {
        if (!asMesh.geometry.boundingSphere) asMesh.geometry.computeBoundingSphere();
        if (asMesh.geometry.boundingSphere) {
          const maxScale = Math.max(Math.abs(child.scale.x), Math.abs(child.scale.y), Math.abs(child.scale.z));
          radius = Math.max(4, asMesh.geometry.boundingSphere.radius * maxScale);
          maxSpan = radius * 2;
        }
      } else if (child.userData.width || child.userData.depth) {
        lodSize.set(Number(child.userData.width ?? 16), Number(child.userData.height ?? 12), Number(child.userData.depth ?? 16));
        maxSpan = Math.max(lodSize.x, lodSize.y, lodSize.z);
        radius = Math.max(4, lodSize.length() * 0.5);
      }
      if (maxSpan > 320) continue;
      const category: LodTierCategory =
        (child.userData.lodCategory as LodTierCategory | undefined) ??
        (maxSpan >= 42 ? 'TerrainLandmark' : 'Building');
      this.lodManager.register({
        object: child,
        x: child.position.x,
        y: child.position.y,
        z: child.position.z,
        radius,
        highDist: 160,
        midDist: 260,
        cullDist: 300,
        category,
      });
    }
    // Street life details: road wear decals, balconies, wind-swaying laundry, AC units, drainpipes, cables, signs, bus stops, bikes, light pools, puddles, footprints, mist & exhaust!
    this.streetDetails = buildStreetDetailsSystem(this.layout, this.shaderRegistry);
    this.scene.add(this.streetDetails.group);
    // Register discrete tagged street clutter/shelters using fast child.position / sphere checks
    for (const child of this.streetDetails.group.children) {
      const cat = child.userData.lodCategory as LodTierCategory | undefined;
      if (!cat || (child as THREE.InstancedMesh).isInstancedMesh) continue;
      let radius = 4;
      const asMesh = child as THREE.Mesh;
      if (asMesh.isMesh && asMesh.geometry) {
        if (!asMesh.geometry.boundingSphere) asMesh.geometry.computeBoundingSphere();
        if (asMesh.geometry.boundingSphere) {
          const maxScale = Math.max(Math.abs(child.scale.x), Math.abs(child.scale.y), Math.abs(child.scale.z));
          radius = Math.max(2, asMesh.geometry.boundingSphere.radius * maxScale);
        }
      }
      this.lodManager.register({
        object: child,
        x: child.position.x,
        y: child.position.y,
        z: child.position.z,
        radius,
        highDist: 35,
        midDist: 55,
        cullDist: 66,
        category: cat,
      });
    }
    // Stage 2 showcase street: Srinagar Residency Boulevard upgraded PBR sidewalks, curbs, drains, drifts, bespoke buildings, winter trees, 3D TubeGeometry wires & gooseneck streetlights
    this.heroStreet = buildHeroStreetKit(this.layout, this.textures, this.shaderRegistry);
    this.scene.add(this.heroStreet.group);
    if (this.cc0Assets) {
      this.heroStreet.applyCc0Maps(this.cc0Assets);
    }
    this.indiaStatesRefs = buildIndiaStatesWorld(this.textures, this.shaderRegistry);
    this.scene.add(this.indiaStatesRefs.group);
    const npcCull = Math.min(WORLD_CONFIG.npcActiveRadius, this.renderTiers.tier3DynamicActor);
    this.indiaStatesRefs.updateStreaming(this.layout.spawn.x, this.layout.spawn.z, 0.016, 0, this.timeOfDay, 0, npcCull);

    // Build active construction sites across Jammu & Kashmir (bricks, sand, stones + 5-stage buildings)
    this.constructionSys = buildConstructionSitesSystem(getConstructionSites(), this.constructionSave.stages);
    this.scene.add(this.constructionSys.group);

    // BGMI / Free Fire 100m x 100m spatial chunk partitioning (protecting all interactive, animated & FX roots!)
    const skipChunkRoots = new Set<THREE.Object3D>();
    for (const b of this.cityRefs.bobbingBoats) skipChunkRoots.add(b.group);
    for (const a of this.cityRefs.animals) skipChunkRoots.add(a.group);
    for (const p of this.cityRefs.pets) skipChunkRoots.add(p.group);
    for (const b of this.cityRefs.birds) skipChunkRoots.add(b.group);
    for (const ap of this.cityRefs.airplanes) skipChunkRoots.add(ap.group);
    for (const sp of this.cityRefs.sportsPlayers) skipChunkRoots.add(sp.group);
    if (this.cityRefs.sportsBall) skipChunkRoots.add(this.cityRefs.sportsBall);
    if (this.cityRefs.amusement) {
      skipChunkRoots.add(this.cityRefs.amusement.ferrisWheel);
      skipChunkRoots.add(this.cityRefs.amusement.carousel);
      skipChunkRoots.add(this.cityRefs.amusement.dropCarriage);
    }
    for (const d of this.cityRefs.physicalDoors) skipChunkRoots.add(d.pivot);
    for (const s of this.cityRefs.walkInShops) {
      skipChunkRoots.add(s.roofGroup);
      if (s.shopkeeperRig) skipChunkRoots.add(s.shopkeeperRig.root);
    }
    for (const t of this.cityRefs.travelTerminals) {
      skipChunkRoots.add(t.roofGroup);
      if (t.officerRig) skipChunkRoots.add(t.officerRig.root);
    }
    for (const d of this.heroStreet.physicalDoors) skipChunkRoots.add(d.pivot);
    for (const d of this.indiaStatesRefs.physicalDoors) skipChunkRoots.add(d.pivot);
    for (const s of this.indiaStatesRefs.walkInShops) {
      skipChunkRoots.add(s.roofGroup);
      if (s.shopkeeperRig) skipChunkRoots.add(s.shopkeeperRig.root);
    }
    for (const t of this.indiaStatesRefs.travelTerminals) {
      skipChunkRoots.add(t.roofGroup);
      if (t.officerRig) skipChunkRoots.add(t.officerRig.root);
    }
    for (const n of this.indiaStatesRefs.stateNpcs) skipChunkRoots.add(n.group);
    for (const o of this.indiaStatesRefs.oceanEntities) skipChunkRoots.add(o.group);
    if (this.mansionEstate) {
      this.mansionEstate.skipRoots.forEach((sr) => skipChunkRoots.add(sr));
    }
    this.combinedEnterableSlots.length = 0;
    for (const slot of this.cityRefs.enterableSlots) {
      if (!slot.proxyGroup) {
        const heroProxy = this.heroStreet.buildingProxies.get(`${slot.cx.toFixed(1)}_${slot.cz.toFixed(1)}`);
        if (heroProxy) slot.proxyGroup = heroProxy;
      }
      if (slot.proxyGroup) {
        slot.proxyGroup.userData.noLodCull = true;
        slot.proxyGroup.userData.noChunk = true;
        slot.proxyGroup.userData.noMerge = true;
        skipChunkRoots.add(slot.proxyGroup);
      }
      this.combinedEnterableSlots.push(slot);
    }
    for (const slot of this.indiaStatesRefs.enterableSlots) {
      if (slot.proxyGroup) {
        slot.proxyGroup.userData.noLodCull = true;
        slot.proxyGroup.userData.noChunk = true;
        slot.proxyGroup.userData.noMerge = true;
        skipChunkRoots.add(slot.proxyGroup);
      }
      this.combinedEnterableSlots.push(slot);
    }
    this.streamedInteriors.setSlots(this.combinedEnterableSlots);
    this.scene.add(this.streamedInteriors.rootGroup);
    this.streamedInteriors.update(0.016, this.layout.spawn.x, 0.04, this.layout.spawn.z);
    this.updateEnterableProxyCulling(this.layout.spawn.x, this.layout.spawn.z, true);
    this.syncStreamedFoodItems();
    this.spatialChunks.ingestStaticTree(this.cityRefs.group, skipChunkRoots);
    this.spatialChunks.ingestStaticTree(this.streetDetails.group, skipChunkRoots, { forceSmallClutter: true });
    this.spatialChunks.ingestStaticTree(this.heroStreet.group, skipChunkRoots);
    this.spatialChunks.ingestStaticTree(this.indiaStatesRefs.group, skipChunkRoots);
    this.spatialChunks.setRenderDistance(this.renderTiers.tier2Building);
    this.spatialChunks.update(this.layout.spawn.x, this.layout.spawn.z, this.renderTiers.tier4SmallClutter, true);

    // Synchronously merge ONLY spawn-area Residency Road chunks so first frame starts < 220 draw calls
    this.spatialChunks.mergeActiveChunksSync(this.layout.spawn.x, this.layout.spawn.z, skipChunkRoots);

    // Freeze static world matrices once (buildings, roads, props) to eliminate uniformMatrix4fv overhead
    // without freezing children of dynamic/interactive subtrees (doors, NPCs, animals, vehicles)
    const freezeStaticTree = (obj: THREE.Object3D | null | undefined) => {
      if (
        !obj ||
        skipChunkRoots.has(obj) ||
        obj.userData?.dynamic ||
        obj.userData?.interactive ||
        obj.userData?.noMerge ||
        obj.userData?.noChunk ||
        obj.userData?.noLodCull ||
        obj.name.toLowerCase().includes('crowd')
      ) {
        return;
      }
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
      const children = obj.children;
      for (let i = 0; i < children.length; i++) {
        freezeStaticTree(children[i]);
      }
    };
    freezeStaticTree(this.roadGroup);
    freezeStaticTree(this.cityRefs.group);
    freezeStaticTree(this.streetDetails.group);
    freezeStaticTree(this.heroStreet.group);
    freezeStaticTree(this.indiaStatesRefs.group);
    if (this.mansionEstate) {
      freezeStaticTree(this.mansionEstate.group);
    }

    // Async time-sliced chunk meshing for remaining offscreen chunks (yields 12ms every ~15ms so Chrome UI never hangs)
    const runId = ++this.chunkMergeRunId;
    void this.spatialChunks
      .mergeChunksTimeSliced(
        skipChunkRoots,
        () => this.disposed || this.chunkMergeRunId !== runId,
      )
      .catch(() => {});

    this.lastCityLoaded = false;
    this.renderer.shadowMap.needsUpdate = true;

    // Spawn Hero Yellow JCB parked right near the open-world start!
    this.jcbRig.updateUpgrades(this.save.upgrades);
    this.jcbRig.setBucketFill(0);
    const jcbVehicle: DrivableVehicle = {
      id: 'jcb_hero',
      kind: 'jcb',
      name: 'Yellow JCB',
      root: this.jcbRig.root,
      bodyPivot: this.jcbRig.bodyPivot,
      wheels: this.jcbRig.wheels,
      frontWheelPivots: this.jcbRig.frontWheelPivots,
      headlightGlowLeft: this.jcbRig.headlightGlowLeft,
      headlightGlowRight: this.jcbRig.headlightGlowRight,
      x: this.layout.jcbSpawn.x,
      y: 0.125,
      z: this.layout.jcbSpawn.z,
      yaw: this.layout.jcbSpawn.yaw,
      speed: 0,
      radius: getVehicleCollisionRadius('jcb'),
      wheelSpin: 0,
      steerAngle: 0,
      maxSpeedBase: 16.0,
      gripBase: 1.0,
      isTraffic: false,
      dispose: () => {},
    };
    jcbVehicle.rigidBody = createRigidBody(
      jcbVehicle.id,
      jcbVehicle.x,
      jcbVehicle.y,
      jcbVehicle.z,
      jcbVehicle.yaw,
      getVehiclePhysicsProps('jcb'),
    );
    jcbVehicle.root.userData.hasContactShadow = true;
    jcbVehicle.root.position.set(jcbVehicle.x, jcbVehicle.y, jcbVehicle.z);
    jcbVehicle.root.rotation.y = jcbVehicle.yaw;
    this.scene.add(jcbVehicle.root);
    this.vehicles.push(jcbVehicle);

    // Spawn ALL parked, cruising, public buses, military, two-wheeler & helicopter vehicles!
    const speedMap: Record<Exclude<VehicleKind, 'jcb'>, number> = {
      sedan: 36.0,
      taxi: 32.0,
      suv: 34.0,
      pickup: 30.0,
      van: 28.0,
      bus: 30.0,
      matador: 33.0,
      audi: 58.0,
      mercedes: 56.0,
      bmw: 57.0,
      ambulance: 38.0,
      motorbike: 44.0,
      scooter: 26.0,
      army_truck: 32.0,
      army_jeep: 38.0,
      armored_apc: 30.0,
      helicopter: 78.0,
      boat: 22.0,
      dump_truck: 24.0,
      concrete_mixer: 22.0,
      road_roller: 15.0,
      bulldozer: 14.0,
    };
    for (let vi = 0; vi < this.layout.vehicles.length; vi++) {
      const vs = this.layout.vehicles[vi];
      const rig: GenericVehicleRig = createRoadVehicle(vs.kind, this.textures, vs.color, vi);
      const startY = vs.isAirPatrol ? (vs.patrolAlt ?? 34) : 0.125;
      const isTwoWheelerSpawn = vs.kind === 'motorbike' || vs.kind === 'scooter';
      if (rig.riderGroup) {
        rig.riderGroup.visible = Boolean(vs.isTraffic && isTwoWheelerSpawn);
        if (vs.isTraffic && isTwoWheelerSpawn && rig.riderGroup.children.length === 0) {
          const applySeated = (target: {
            leftLeg: THREE.Object3D;
            rightLeg: THREE.Object3D;
            leftArm: THREE.Object3D;
            rightArm: THREE.Object3D;
          }) => {
            target.leftLeg.rotation.x = -0.95;
            target.rightLeg.rotation.x = -0.95;
            target.leftArm.rotation.x = -1.05;
            target.rightArm.rotation.x = -1.05;
          };
          const rider = createPersonCharacter(
            vs.color ?? 0x1e3a8a,
            0x111827,
            null,
            false,
            false,
            vi % 5,
            undefined,
            applySeated,
          );
          rider.root.position.set(0, 0.1, -0.15);
          applySeated(rider);
          rig.riderGroup.add(rider.root);
        }
      }
      if (rig.driverGroup) {
        // Seated compact driver visible in enclosed moving traffic vehicles; never shown as standing T-pose
        rig.driverGroup.visible = Boolean(vs.isTraffic && !isTwoWheelerSpawn);
      }
      const veh: DrivableVehicle = {
        id: vs.id,
        kind: vs.kind,
        name: getVehicleDisplayName(vs.kind),
        root: rig.root,
        bodyPivot: rig.bodyPivot,
        exteriorShell: rig.exteriorShell,
        cockpit: rig.cockpit,
        boundingRadius: rig.boundingRadius,
        visualCenterY: rig.visualCenterY,
        wheels: rig.wheels,
        frontWheelPivots: rig.frontWheelPivots,
        getDriverDoorPivot: rig.getDriverDoorPivot,
        headlightGlowLeft: rig.headlightGlowLeft,
        headlightGlowRight: rig.headlightGlowRight,
        headlightMat: rig.headlightMat,
        brakeLightMat: rig.brakeLightMat,
        leftSignalMat: rig.leftSignalMat,
        rightSignalMat: rig.rightSignalMat,
        x: vs.x,
        y: startY,
        z: vs.z,
        yaw: vs.yaw,
        speed: 0,
        radius: getVehicleCollisionRadius(vs.kind),
        wheelSpin: 0,
        steerAngle: 0,
        maxSpeedBase: speedMap[vs.kind],
        gripBase: vs.kind === 'suv' || vs.kind === 'army_jeep' ? 1.15 : vs.kind === 'motorbike' ? 1.2 : 1.0,
        isTraffic: Boolean(vs.isTraffic),
        isAirPatrol: vs.isAirPatrol,
        patrolCx: vs.patrolCx,
        patrolCz: vs.patrolCz,
        patrolRadius: vs.patrolRadius,
        patrolAlt: vs.patrolAlt,
        patrolAngle: 0,
        mainRotor: rig.mainRotor,
        tailRotor: rig.tailRotor,
        riderGroup: rig.riderGroup,
        driverGroup: rig.driverGroup,
        routeLabel: vs.routeLabel,
        routeAxis: vs.routeAxis,
        routeMin: vs.routeMin,
        routeMax: vs.routeMax,
        routeDir: vs.routeDir,
        aiSpeed: vs.speed,
        dispose: rig.dispose,
      };
      const props = getVehiclePhysicsProps(vs.kind);
      veh.rigidBody = createRigidBody(veh.id, veh.x, veh.y, veh.z, veh.yaw, props);
      veh.root.position.set(veh.x, veh.y, veh.z);
      veh.root.rotation.y = veh.yaw;
      this.scene.add(veh.root);
      this.vehicles.push(veh);
    }

    // Spawn 2 Active Police Patrol Interceptor SUVs (patrol streets calmly & chase/block player on crime!)
    const policeSpecs: Array<{ id: string; x: number; z: number; yaw: number; axis: 'x' | 'z'; min: number; max: number }> = [
      { id: 'police_car_1', x: -75, z: 3.6, yaw: Math.PI / 2, axis: 'x', min: -160, max: 160 },
      { id: 'police_car_2', x: 118, z: -3.6, yaw: -Math.PI / 2, axis: 'x', min: -160, max: 180 },
    ];
    const barBaseGeo = new THREE.BoxGeometry(0.95, 0.14, 0.24);
    const barRedGeo = new THREE.BoxGeometry(0.38, 0.16, 0.26);
    const barBlueGeo = new THREE.BoxGeometry(0.38, 0.16, 0.26);
    const barBaseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4 });
    for (const ps of policeSpecs) {
      const rig: GenericVehicleRig = createRoadVehicle('suv', this.textures, 0x1e293b);
      if (rig.driverGroup) rig.driverGroup.visible = true;
      const barBase = new THREE.Mesh(barBaseGeo, barBaseMat);
      barBase.position.set(0, 1.92, 0.12);
      const redMesh = new THREE.Mesh(barRedGeo, new THREE.MeshBasicMaterial({ color: 0x450a0a }));
      redMesh.position.set(-0.26, 1.93, 0.12);
      const blueMesh = new THREE.Mesh(barBlueGeo, new THREE.MeshBasicMaterial({ color: 0x0c1a3a }));
      blueMesh.position.set(0.26, 1.93, 0.12);
      rig.bodyPivot.add(barBase, redMesh, blueMesh);

      const props = getVehiclePhysicsProps('suv');
      const pVeh: DrivableVehicle = {
        id: ps.id,
        kind: 'suv',
        name: 'Police Interceptor SUV',
        root: rig.root,
        bodyPivot: rig.bodyPivot,
        exteriorShell: rig.exteriorShell,
        cockpit: rig.cockpit,
        boundingRadius: rig.boundingRadius,
        visualCenterY: rig.visualCenterY,
        wheels: rig.wheels,
        frontWheelPivots: rig.frontWheelPivots,
        getDriverDoorPivot: rig.getDriverDoorPivot,
        headlightGlowLeft: rig.headlightGlowLeft,
        headlightGlowRight: rig.headlightGlowRight,
        headlightMat: rig.headlightMat,
        brakeLightMat: rig.brakeLightMat,
        leftSignalMat: rig.leftSignalMat,
        rightSignalMat: rig.rightSignalMat,
        x: ps.x,
        y: 0.125,
        z: ps.z,
        yaw: ps.yaw,
        speed: 0,
        radius: getVehicleCollisionRadius('suv'),
        wheelSpin: 0,
        steerAngle: 0,
        maxSpeedBase: 44.0,
        gripBase: 1.18,
        isTraffic: true,
        isPoliceCar: true,
        policeBeacons: { red: redMesh, blue: blueMesh },
        driverGroup: rig.driverGroup,
        routeLabel: 'Police Patrol',
        routeAxis: ps.axis,
        routeMin: ps.min,
        routeMax: ps.max,
        routeDir: ps.yaw > 0 ? 1 : -1,
        aiSpeed: 11.5,
        dispose: rig.dispose,
      };
      pVeh.rigidBody = createRigidBody(pVeh.id, pVeh.x, pVeh.y, pVeh.z, pVeh.yaw, props);
      pVeh.root.position.set(pVeh.x, pVeh.y, pVeh.z);
      pVeh.root.rotation.y = pVeh.yaw;
      this.scene.add(pVeh.root);
      this.vehicles.push(pVeh);
    }

    // Spawn 5 full-detail .glb Supercars parked on Mansion Estate Courtyard Apron
    if (this.mansionEstate) {
      for (let si = 0; si < this.mansionEstate.supercarPads.length; si++) {
        const pad = this.mansionEstate.supercarPads[si];
        const kind: Exclude<VehicleKind, 'jcb'> = pad.fileName.includes('suv')
          ? 'suv'
          : pad.fileName.includes('classic')
            ? 'mercedes'
            : pad.fileName.includes('concept')
              ? 'bmw'
              : 'audi';
        const rig: GenericVehicleRig = createRoadVehicle(kind, this.textures, pad.color, si, pad.fileName);
        if (rig.driverGroup) rig.driverGroup.visible = false;
        const veh: DrivableVehicle = {
          id: pad.id,
          kind,
          name: pad.displayName,
          root: rig.root,
          bodyPivot: rig.bodyPivot,
          exteriorShell: rig.exteriorShell,
          cockpit: rig.cockpit,
          boundingRadius: rig.boundingRadius,
          visualCenterY: rig.visualCenterY,
          wheels: rig.wheels,
          frontWheelPivots: rig.frontWheelPivots,
          getDriverDoorPivot: rig.getDriverDoorPivot,
          headlightGlowLeft: rig.headlightGlowLeft,
          headlightGlowRight: rig.headlightGlowRight,
          headlightMat: rig.headlightMat,
          brakeLightMat: rig.brakeLightMat,
          leftSignalMat: rig.leftSignalMat,
          rightSignalMat: rig.rightSignalMat,
          x: pad.x,
          y: pad.y ?? 0.125,
          z: pad.z,
          yaw: pad.yaw,
          speed: 0,
          radius: getVehicleCollisionRadius(kind),
          wheelSpin: 0,
          steerAngle: 0,
          maxSpeedBase: kind === 'suv' ? 52.0 : 64.0,
          gripBase: kind === 'suv' ? 1.2 : 1.15,
          isTraffic: false,
          driverGroup: rig.driverGroup,
          dispose: rig.dispose,
        };
        const props = getVehiclePhysicsProps(kind);
        veh.rigidBody = createRigidBody(veh.id, veh.x, veh.y, veh.z, veh.yaw, props);
        veh.root.position.set(veh.x, veh.y, veh.z);
        veh.root.rotation.y = veh.yaw;
        this.scene.add(veh.root);
        this.vehicles.push(veh);
      }
    }

    // Spawn usable heavy construction machines parked at every construction site across India!
    if (this.constructionSys) {
      for (const site of this.constructionSys.sites) {
        for (const m of site.machines) {
          if (m.kind === 'jcb') {
            const rig = createPlowTruck(this.textures);
            const veh: DrivableVehicle = {
              id: m.id,
              kind: 'jcb',
              name: 'Yellow JCB',
              root: rig.root,
              bodyPivot: rig.bodyPivot,
              wheels: rig.wheels,
              frontWheelPivots: rig.frontWheelPivots,
              headlightGlowLeft: rig.headlightGlowLeft,
              headlightGlowRight: rig.headlightGlowRight,
              x: m.x,
              y: 0.125,
              z: m.z,
              yaw: m.yaw,
              speed: 0,
              radius: getVehicleCollisionRadius('jcb'),
              wheelSpin: 0,
              steerAngle: 0,
              maxSpeedBase: 16.0,
              gripBase: 1.0,
              isTraffic: false,
              dispose: () => rig.dispose(),
            };
            veh.rigidBody = createRigidBody(veh.id, veh.x, veh.y, veh.z, veh.yaw, getVehiclePhysicsProps('jcb'));
            veh.root.position.set(veh.x, veh.y, veh.z);
            veh.root.rotation.y = veh.yaw;
            this.scene.add(veh.root);
            this.vehicles.push(veh);
          } else {
            const colorHex =
              m.kind === 'dump_truck'
                ? 0xeab308
                : m.kind === 'concrete_mixer'
                  ? 0xf8fafc
                  : m.kind === 'road_roller'
                    ? 0xf59e0b
                    : 0xd97706;
            const rig: GenericVehicleRig = createRoadVehicle(m.kind, this.textures, colorHex);
            if (rig.driverGroup) rig.driverGroup.visible = false;
            const veh: DrivableVehicle = {
              id: m.id,
              kind: m.kind,
              name: getVehicleDisplayName(m.kind),
              root: rig.root,
              bodyPivot: rig.bodyPivot,
              exteriorShell: rig.exteriorShell,
              cockpit: rig.cockpit,
              boundingRadius: rig.boundingRadius,
              visualCenterY: rig.visualCenterY,
              wheels: rig.wheels,
              frontWheelPivots: rig.frontWheelPivots,
              getDriverDoorPivot: rig.getDriverDoorPivot,
              headlightGlowLeft: rig.headlightGlowLeft,
              headlightGlowRight: rig.headlightGlowRight,
              headlightMat: rig.headlightMat,
              brakeLightMat: rig.brakeLightMat,
              leftSignalMat: rig.leftSignalMat,
              rightSignalMat: rig.rightSignalMat,
              x: m.x,
              y: 0.125,
              z: m.z,
              yaw: m.yaw,
              speed: 0,
              radius: getVehicleCollisionRadius(m.kind),
              wheelSpin: 0,
              steerAngle: 0,
              maxSpeedBase: speedMap[m.kind],
              gripBase: 1.05,
              isTraffic: false,
              dispose: rig.dispose,
            };
            const props = getVehiclePhysicsProps(m.kind);
            veh.rigidBody = createRigidBody(veh.id, veh.x, veh.y, veh.z, veh.yaw, props);
            veh.root.position.set(veh.x, veh.y, veh.z);
            veh.root.rotation.y = veh.yaw;
            this.scene.add(veh.root);
            this.vehicles.push(veh);
          }
        }
      }
    }

    // Apply metallic micro-flake & Fresnel clearcoat shader to all drivable vehicle body paint
    for (const veh of this.vehicles) {
      veh.root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (
          mesh.isMesh &&
          mesh.material instanceof THREE.MeshPhysicalMaterial &&
          !mesh.material.transparent &&
          mesh.material.clearcoat >= 0.7 &&
          !mesh.material.userData.flakePatched
        ) {
          mesh.material.userData.flakePatched = true;
          applyCarPaintFlakeShader(mesh.material, this.shaderRegistry);
        }
      });
    }

    // Spawn Pedestrians & Military Camp Army Soldiers (grounded blob shadow built into character rig)
    for (const ps of this.layout.pedestrians) {
      const rig = createPersonCharacter(ps.coatColor, ps.capColor, this.textures, false, Boolean(ps.isSoldier));
      rig.root.position.set(ps.x, 0.04, ps.z);
      this.scene.add(rig.root);
      this.pedestrians.push({
        rig,
        x: ps.x,
        z: ps.z,
        y: 0.04,
        axis: ps.axis,
        min: ps.min,
        max: ps.max,
        dir: ps.dir,
        speed: ps.speed,
        walkPhase: Math.random() * Math.PI * 2,
        isSoldier: ps.isSoldier,
        mass: ps.isSoldier ? 82 : 70,
        vx: 0,
        vy: 0,
        vz: 0,
      });
    }

    this.refreshCombinedObstacles();
    if (this.physicsWorker) {
      this.physicsWorker.syncVehicles(
        this.vehicles.map((v, idx) => ({
          index: idx,
          kind: v.kind,
          x: v.x,
          y: v.y,
          z: v.z,
          yaw: v.yaw,
          halfW: v.rigidBody?.halfW ?? 1.0,
          halfD: v.rigidBody?.halfD ?? 2.2,
          height: v.rigidBody?.height ?? 1.6,
          mass: v.rigidBody?.mass ?? 1500,
          wheelRadius: 0.36,
          isActive: v === this.activeVehicle,
        })),
      );
      this.physicsWorker.syncCrowd(
        this.pedestrians.map((p, idx) => ({
          index: idx,
          x: p.x,
          y: p.y ?? 0,
          z: p.z,
          yaw: p.rig.root.rotation.y,
          speed: p.speed,
          axis: p.axis,
          min: p.min,
          max: p.max,
          dir: p.dir,
        })),
      );
    }
    this.rebuildWorldSystemsVisuals();
    this.seedOutdoorWorldTools();

    // Old collectible golden bells & streak system removed per user request
    this.bellsCollected = 0;
    this.bells = [];

    // OPEN-WORLD START ON FOOT right in Srinagar City Center (Yellow JCB, bikes, scooters & shops right nearby!)
    this.playerMode = 'on_foot';
    this.activeVehicle = null;
    this.footX = this.layout.spawn.x;
    this.footZ = this.layout.spawn.z;
    this.footYaw = this.layout.spawn.yaw;
    this.driverRig.root.position.set(this.footX, 0.1, this.footZ);
    this.driverRig.root.rotation.y = this.footYaw;
    this.driverRig.root.visible = true;
    this.nearbyVehicle = null;
    this.nearbyBuilding = null;
    this.bucketFill = 0;
    this.boostCharge = 1;
    this.isBoosting = false;
    this.wasBoosting = false;
    this.currentSpeedKmh = 0;
    this.currentAltitudeM = 0;
    this.currentBiomeLabel = getBiomeAt(this.footX).label;
    this.camYawOrbit = 0;
    this.camPitchOrbit = 0;
    this.camPos.set(this.footX - Math.sin(this.footYaw) * 6.2, 2.8, this.footZ - Math.cos(this.footYaw) * 6.2);
    this.camLook.set(this.footX + Math.sin(this.footYaw) * 5, 1.6, this.footZ + Math.cos(this.footYaw) * 5);

    this.timeLeft = this.layout.timeTotal;
    this.shiftCoins = 0;
    this.comboStreak = 0;
    this.comboTimer = 0;
    this.lastComboMult = 1;
    this.maxComboThisShift = 1;
    this.lastShiftBonus = 0;
    this.lastSpeedBonus = 0;
    this.spotlessBonus = false;
    this.spotlessAwarded = false;
    this.popups = [];
    this.popupPendingCoins = 0;

    this.attachCsmToSceneObjects();
    // Pre-compile ALL scene & chunk shaders once during load with chunks temporarily visible
    // so WebGL never compiles new shader programs while running down the street
    if (!this.isSoftwareGl && !this.isWebGpu) {
      try {
        this.spatialChunks.prewarmWithAllVisible(() => {
          this.renderer.compile(this.scene, this.camera);
        });
      } catch {
        // Fallback lazily compiles shaders per frame on unusual drivers
      }
    }
    if (startPlaying) {
      this.phase = 'playing';
      modelAssetCache.setLiveGameplay(true);
    } else {
      modelAssetCache.setLiveGameplay(false);
      modelAssetCache.warmStartupPool();
    }
    this.emitSnapshot();
  }

  private attachCsmSafe(mat: THREE.Material): void {
    if (!this.csm) return;
    if (!(mat instanceof THREE.MeshStandardMaterial || mat instanceof THREE.MeshPhysicalMaterial)) return;
    if (this.csmPatchedMats.has(mat)) return;
    this.csmPatchedMats.add(mat);
    const prevCompile = mat.onBeforeCompile;
    const hasCustomCompile = typeof prevCompile === 'function' && prevCompile !== THREE.Material.prototype.onBeforeCompile;
    const prevKey = mat.customProgramCacheKey;
    this.csm.setupMaterial(mat);
    if (hasCustomCompile) {
      const csmCompile = mat.onBeforeCompile;
      mat.onBeforeCompile = (shader, renderer) => {
        prevCompile.call(mat, shader, renderer);
        csmCompile.call(mat, shader, renderer);
      };
      mat.customProgramCacheKey = () => `${prevKey ? prevKey.call(mat) : ''}_csm`;
    }
    mat.needsUpdate = true;
  }

  private attachCsmToSceneObjects(): void {
    if (!this.csm) return;
    const roots: Array<THREE.Object3D | null | undefined> = [
      this.roadGroup,
      this.cityRefs?.group,
      this.heroStreet?.group,
      this.streetDetails?.group,
      this.constructionSys?.group,
      this.mansionEstate?.group,
      this.driverRig?.root,
      ...this.vehicles.map((v) => v.root),
      ...this.pedestrians.map((p) => p.rig.root),
    ];
    for (const root of roots) {
      if (!root) continue;
      root.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (!mesh.isMesh || !mesh.material) return;
        if (Array.isArray(mesh.material)) {
          for (const m of mesh.material) this.attachCsmSafe(m);
        } else {
          this.attachCsmSafe(mesh.material);
        }
      });
    }
  }

  private applyDebugView(name: 'street' | 'car_closeup' | 'interior' | 'night' | 'far_distance'): void {
    if (this.phase === 'title') this.startGame();
    this.dayNightAuto = false;
    this.gameDay = 1;
    this.seasonSnowFactor = 1.0;

    if (name === 'interior') {
      this.debugViewLock = {
        pos: new THREE.Vector3(-23.0, 2.35, -14.0),
        look: new THREE.Vector3(-23.0, 1.4, -22.0),
      };
      this.updateImmersiveCamera(0.016);
      return;
    }

    if (this.insideBuilding) this.exitInteriorImmediate();
    if (name === 'night') {
      this.timeOfDay = 21.5;
      this.debugViewLock = {
        pos: new THREE.Vector3(-28, 3.3, 6.8),
        look: new THREE.Vector3(12, 2.5, -4.5),
      };
    } else if (name === 'car_closeup') {
      this.timeOfDay = DAY_NIGHT_CONFIG.defaultHour;
      const heroCar = this.vehicles.find((v) => v.id === 'park_sedan_1') ?? this.vehicles.find((v) => v.kind === 'sedan') ?? this.vehicles[0];
      if (heroCar) {
        const cx = heroCar.x;
        const cy = heroCar.y;
        const cz = heroCar.z;
        const fwdX = Math.sin(heroCar.yaw);
        const fwdZ = Math.cos(heroCar.yaw);
        const rightX = Math.cos(heroCar.yaw);
        const rightZ = -Math.sin(heroCar.yaw);
        this.debugViewLock = {
          pos: new THREE.Vector3(cx + fwdX * 3.8 + rightX * 2.8, cy + 1.45, cz + fwdZ * 3.8 + rightZ * 2.8),
          look: new THREE.Vector3(cx, cy + 0.72, cz),
        };
      }
    } else if (name === 'far_distance') {
      this.timeOfDay = DAY_NIGHT_CONFIG.defaultHour;
      this.debugViewLock = {
        pos: new THREE.Vector3(-58, 22, 34),
        look: new THREE.Vector3(32, 3.5, -8),
      };
    } else {
      this.timeOfDay = DAY_NIGHT_CONFIG.defaultHour;
      this.debugViewLock = {
        pos: new THREE.Vector3(-28, 3.3, 6.8),
        look: new THREE.Vector3(12, 2.5, -4.5),
      };
    }
    this.updateBiomeAtmosphere(10, this.debugViewLock?.pos.x ?? -10);
    this.heroStreet?.update(0.016, this.elapsedClock, name === 'night' ? 1 : 0, 1.0);
    this.updateImmersiveCamera(0.016);
    this.csm?.update();
    this.renderer.shadowMap.needsUpdate = true;
  }

  private getDebugStats(): Record<string, unknown> {
    const heroCar = this.vehicles.find((v) => v.id === 'park_sedan_1') ?? this.vehicles.find((v) => v.kind === 'sedan');
    let heroCarHex = 'unknown';
    if (heroCar) {
      heroCar.root.traverse((obj) => {
        if (heroCarHex !== 'unknown') return;
        const m = obj as THREE.Mesh;
        if (m.isMesh && m.material instanceof THREE.MeshPhysicalMaterial && m.material.clearcoat >= 0.8) {
          heroCarHex = `#${m.material.color.getHexString()}`;
        }
      });
    }
    const perfNow = performance.now();
    const perf = this.perfTracker.getMetrics(
      perfNow,
      this.renderer.info,
      this.combinedObstacles.length,
      this.spatialChunks.getStats().activeChunks,
      TOTAL_SIMULATED_POPULATION,
      this.renderBackendLabel,
      this.physicsWorker?.getBackendLabel() ?? 'Main Thread (Fallback)',
      this.getActiveWatchdogCulprit(perfNow),
      this.getActiveWatchdogCulpritMs(perfNow),
    );
    return {
      drawCalls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      geometries: this.renderer.info.memory.geometries,
      textures: this.renderer.info.memory.textures,
      shadowMode: this.csm ? 'CSM' : this.sunLight.castShadow ? 'PCF' : 'off',
      csmCascades: this.csm ? this.csm.cascades : 0,
      toneMapping: 'ACESFilmic',
      exposure: this.renderer.toneMappingExposure,
      pixelRatio: this.renderer.getPixelRatio(),
      frameMs: perf.frameMs,
      fps: perf.fps,
      heroCarName: heroCar?.name ?? 'none',
      heroCarHex,
      hasCc0Env: Boolean(this.cc0Assets?.envTarget),
      timeOfDay: this.timeOfDay,
    };
  }

  private setOutdoorWorldVisible(visible: boolean): void {
    if (this.cityRefs) this.cityRefs.group.visible = visible;
    if (this.streetDetails) this.streetDetails.group.visible = visible;
    if (this.heroStreet) this.heroStreet.group.visible = visible;
    if (this.indiaStatesRefs) this.indiaStatesRefs.group.visible = visible;
    if (this.constructionSys) this.constructionSys.group.visible = visible;
    this.roadGroup.visible = visible;
    this.spatialChunks.root.visible = visible;
    this.coastalWorld.group.visible = visible;
    this.tollPlazas.group.visible = visible;
    this.jungleWildlife.group.visible = visible;
    this.horizonGroundPlane.visible = visible;
    this.skyCelestials.group.visible = visible;
    this.smokeGroup.visible = visible;
    this.sprayMesh.visible = visible;
    this.scarMesh.visible = false;
    if (this.snowTileMesh) this.snowTileMesh.visible = visible;
  }

  private enterBuilding(b: EnterableBuildingData): void {
    this.savedFog = this.scene.fog instanceof THREE.Fog ? this.scene.fog : null;
    this.savedSky = this.scene.background instanceof THREE.Color ? this.scene.background.clone() : null;
    this.scene.fog = null;
    const isDayNow = this.timeOfDay >= 6.0 && this.timeOfDay <= 18.0;
    this.scene.background = new THREE.Color(
      b.kind === 'house' ? (isDayNow ? 0x9cc7e8 : 0x1b2842) : 0x1e1a16,
    );
    this.flakePoints.visible = false;
    // Hide outdoor city world while indoors so FPS jumps and outdoor draw calls drop to 0!
    this.setOutdoorWorldVisible(false);

    this.returnOutdoorX = this.footX;
    this.returnOutdoorZ = this.footZ;
    this.returnOutdoorYaw = this.footYaw;

    this.activeInterior = buildBuildingInterior(
      b.kind,
      b.name,
      this.textures,
      b.totalFloors,
      1,
      this.homeState.furnitureTheme,
      this.homeState.lightsOn,
    );
    this.scene.add(this.activeInterior.group);
    this.insideBuilding = b;
    this.interiorPlayerX = this.activeInterior.spawnX;
    this.interiorPlayerY = 0;
    this.interiorPlayerZ = this.activeInterior.spawnZ;
    this.currentFloor = 1;
    this.skyscraperFloorBase = 1;
    this.gymActiveExercise = null;
    this.gymNearbyExercise = null;
    this.showroomNearbyCar = null;
    this.showroomNearbyKind = null;
    this.classroomNearbyGrade = null;
    this.classroomNearbyLabel = null;
    this.classroomSeatedGrade = null;
    this.nearComputer = false;
    this.nearMacLaptop = false;
    this.nearWindowsPc = false;
    this.nearDressingRoom = false;
    this.nearBookshelf = false;
    this.nearChair = false;
    this.nearBed = false;
    this.playerPosture = 'standing';
    this.sleepTimer = 0;
    this.computerOpen = false;
    this.activeOsMode = null;
    this.footYaw = Math.PI; // face north into the room!
    this.camYawOrbit = 0;
    this.camPos.set(0, INTERIOR_ORIGIN_Y + 2.5, this.activeInterior.spawnZ + 2.2);
    this.driverRig.root.position.set(this.interiorPlayerX, INTERIOR_ORIGIN_Y, this.interiorPlayerZ);
    this.driverRig.root.rotation.set(0, this.footYaw, 0);
    this.driverRig.root.visible = this.isChaseCamera();
    this.emitSnapshot();
  }

  public setComputerOpen(open: boolean, mode: ActiveOsMode = 'windows'): void {
    this.computerOpen = open;
    this.activeOsMode = open ? mode : null;
    if (open) {
      this.keys.clear();
      this.isDraggingCam = false;
    }
    this.emitSnapshot();
  }

  private drawSmartTvNow(): void {
    const ctx = this.insideBuilding ? this.activeInterior?.smartTvCtx : this.mansionEstate?.smartTvCtx;
    const tex = this.insideBuilding ? this.activeInterior?.smartTvTex : this.mansionEstate?.smartTvTex;
    if (!ctx || !tex) return;
    const ch = getSmartTvChannelById(this.tvChannelId);
    renderSmartTvFrame(
      ctx,
      ctx.canvas.width,
      ctx.canvas.height,
      ch,
      this.elapsedClock,
      this.tvPoweredOn,
      this.tvVolume,
      this.tvMuted,
      Math.min(1, this.tvStaticTimer * 3.5),
      Math.min(1, this.tvOsdTimer * 0.6),
      this.tvPackId,
    );
    tex.needsUpdate = true;
  }

  public setAirtelPack(packId: AirtelDthPackId): void {
    this.tvPackId = packId;
    this.tvOsdTimer = 3.2;
    const curCh = getSmartTvChannelById(this.tvChannelId);
    if (!isChannelInPack(curCh, packId)) {
      const firstInPack = getSmartTvChannels().find((c) => isChannelInPack(c, packId));
      if (firstInPack) {
        this.tvChannelId = firstInPack.id;
        this.tvStaticTimer = 0.25;
        if (this.tvPoweredOn) {
          this.smartTvAudio.setVolume(this.tvVolume);
          this.smartTvAudio.setMuted(this.tvMuted);
          this.smartTvAudio.startChannel(firstInPack);
        }
      }
    }
    this.drawSmartTvNow();
    this.emitSnapshot();
  }

  public setSmartTvOpen(open: boolean): void {
    this.tvOpen = open;
    if (open) {
      this.keys.clear();
      this.isDraggingCam = false;
    }
    this.emitSnapshot();
  }

  public toggleSmartTvPower(): void {
    this.tvPoweredOn = !this.tvPoweredOn;
    this.tvOsdTimer = 3.2;
    if (this.tvPoweredOn) {
      this.tvStaticTimer = 0.25;
      const ch = getSmartTvChannelById(this.tvChannelId);
      this.smartTvAudio.setVolume(this.tvVolume);
      this.smartTvAudio.setMuted(this.tvMuted);
      this.smartTvAudio.startChannel(ch);
    } else {
      this.smartTvAudio.stop();
    }
    this.drawSmartTvNow();
    this.emitSnapshot();
  }

  public setSmartTvChannel(id: number): void {
    const clamped = Math.max(1, Math.min(TOTAL_SMART_TV_CHANNELS, Math.round(id)));
    this.tvChannelId = clamped;
    this.tvPoweredOn = true;
    this.tvStaticTimer = 0.28;
    this.tvOsdTimer = 3.6;
    const ch = getSmartTvChannelById(clamped);
    this.smartTvAudio.setVolume(this.tvVolume);
    this.smartTvAudio.setMuted(this.tvMuted);
    this.smartTvAudio.startChannel(ch);
    this.drawSmartTvNow();
    this.emitSnapshot();
  }

  public stepSmartTvChannel(delta: number): void {
    let next = this.tvChannelId + delta;
    if (next < 1) next = TOTAL_SMART_TV_CHANNELS;
    if (next > TOTAL_SMART_TV_CHANNELS) next = 1;
    this.setSmartTvChannel(next);
  }

  public setSmartTvVolume(vol: number): void {
    this.tvVolume = Math.max(0, Math.min(100, Math.round(vol)));
    this.tvMuted = this.tvVolume === 0;
    this.tvOsdTimer = 2.6;
    this.smartTvAudio.setVolume(this.tvVolume);
    this.smartTvAudio.setMuted(this.tvMuted);
    this.drawSmartTvNow();
    this.emitSnapshot();
  }

  public toggleSmartTvMute(): void {
    this.tvMuted = !this.tvMuted;
    this.tvOsdTimer = 2.6;
    this.smartTvAudio.setMuted(this.tvMuted);
    this.drawSmartTvNow();
    this.emitSnapshot();
  }

  public setModalCallbacks(cbs: {
    onOpenDressing?: () => void;
    onOpenLibrary?: (sourceLabel: string) => void;
  }): void {
    this.onOpenDressingCallback = cbs.onOpenDressing ?? null;
    this.onOpenLibraryCallback = cbs.onOpenLibrary ?? null;
  }

  public applyOutfit(outfit: OutfitConfig): void {
    this.outfit = outfit;
    if (!this.driverRig) return;
    if (this.driverRig.coatMat) this.driverRig.coatMat.color.setHex(hexStringToInt(outfit.coatHex, 0xd99b1e));
    if (this.driverRig.pantMat) this.driverRig.pantMat.color.setHex(hexStringToInt(outfit.trouserHex, 0x262c34));
    if (this.driverRig.capMat) this.driverRig.capMat.color.setHex(hexStringToInt(outfit.capHex, 0x1c2228));
    if (this.driverRig.shoeMat) this.driverRig.shoeMat.color.setHex(hexStringToInt(outfit.shoeHex, 0x1e1b18));
  }

  public standUpFromPosture(): void {
    if (this.playerPosture === 'standing') return;
    this.playerPosture = 'standing';
    this.sleepTimer = 0;
    this.driverRig.root.rotation.set(0, this.footYaw, 0);
    if (this.insideBuilding && this.activeInterior?.bedZone && this.nearBed) {
      this.interiorPlayerX = this.activeInterior.bedZone.x;
      this.interiorPlayerZ = this.activeInterior.bedZone.z;
    } else if (!this.insideBuilding && this.mansionEstate && this.nearBed) {
      for (const bz of this.mansionEstate.bedZones) {
        if (Math.hypot(bz.x - this.footX, bz.z - this.footZ) <= bz.radius + 2.5) {
          this.footX = bz.x;
          this.footZ = bz.z;
          this.footBody.x = bz.x;
          this.footBody.z = bz.z;
          this.footBody.y = bz.floor === 2 ? 4.92 : 0.04;
          break;
        }
      }
    }
    this.emitSnapshot();
  }

  public setGameDay(day: number): void {
    this.gameDay = Math.max(1, Math.floor(day));
    this.saveTravelState();
    this.emitSnapshot();
  }

  public applyHomeState(next: HomeState): void {
    this.homeState = next;
    if (this.insideBuilding?.kind === 'house' && this.activeInterior?.roomLights) {
      for (const light of this.activeInterior.roomLights) {
        light.intensity = next.lightsOn ? 1.55 : 0.08;
      }
    }
  }

  public respawnAtHome(): void {
    this.keys.clear();
    this.isDraggingCam = false;
    this.computerOpen = false;
    this.nearComputer = false;
    this.transitionTimer = 0;
    this.transitionCallback = null;
    this.transitionLabel = null;
    this.wantedLevel = 0;
    this.wantedDecayTimer = 0;
    this.wantedReason = null;
    this.arrestedHoldTimer = 0;
    this.pendingWitnessReport = null;
    this.policeDispatchDelaySec = 0;
    this.policeDispatched = false;
    this.witnessAlert = null;

    // Exit any active vehicle, train, ride, or flight cleanly
    if (this.trainRiding) {
      this.trainRiding = false;
    }
    if (this.activeRide) {
      this.activeRide = null;
    }
    if (this.activeFlight) {
      this.activeFlight = null;
    }
    if (this.playerMode === 'vehicle' && this.activeVehicle) {
      this.activeVehicle.speed = 0;
      this.syncVehicleCameraVisibility(this.activeVehicle);
      this.activeVehicle = null;
      this.playerMode = 'on_foot';
    }
    if (this.insideBuilding) {
      this.exitInteriorImmediate();
    }

    this.riddenHorse = null;
    this.ridingHorse = false;
    this.nearHorse = false;
    this.playerPosture = 'standing';
    this.footX = MANSION_ESTATE.spawnX;
    this.footZ = MANSION_ESTATE.spawnZ;
    this.footYaw = MANSION_ESTATE.spawnYaw;
    this.footBody.x = this.footX;
    this.footBody.z = this.footZ;
    this.footBody.y = 0.04;
    this.footBody.vx = 0;
    this.footBody.vy = 0;
    this.footBody.vz = 0;
    this.footBody.grounded = true;
    this.driverRig.root.position.set(this.footX, this.footBody.y, this.footZ);
    this.driverRig.root.rotation.set(0, this.footYaw, 0);
    this.driverRig.root.visible = this.isChaseCamera();
    this.camYawOrbit = 0;
    this.insideShop = null;
    this.activeShopMenu = null;
    this.phase = 'playing';

    this.homeState = {
      ...this.homeState,
      respawnCount: (this.homeState.respawnCount || 0) + 1,
    };
    saveHomeState(this.homeState);
    this.spawnPopup('Mansion Estate · Home', this.footX, 2.6, this.footZ, '#38bdf8');
    this.emitSnapshot();
  }

  public changeSkyscraperFloor(delta: number): void {
    this.jumpToBuildingFloor(this.skyscraperFloorBase + delta);
  }

  public jumpToBuildingFloor(targetFloor: number): void {
    if (!this.insideBuilding || !this.activeInterior) return;
    const next = THREE.MathUtils.clamp(targetFloor, 1, this.activeInterior.totalFloors);
    if (next === this.skyscraperFloorBase) return;
    this.skyscraperFloorBase = next;
    this.currentFloor = next;
    this.classroomSeatedGrade = null;
    // Rebuild active floor interior so Schools/Universities show Classes 1st–12th real boards & teachers!
    if (this.insideBuilding.kind === 'school' || this.insideBuilding.kind === 'university') {
      const b = this.insideBuilding;
      this.scene.remove(this.activeInterior.group);
      this.activeInterior.dispose();
      this.activeInterior = buildBuildingInterior(b.kind, b.name, this.textures, b.totalFloors, next);
      this.scene.add(this.activeInterior.group);
    }
    this.audio.playDoorOpen();
    this.spawnPopup(
      `${getFloorDescription(this.insideBuilding.kind, next, this.activeInterior.totalFloors)}`,
      this.interiorPlayerX,
      3.0,
      this.interiorPlayerZ,
      '#38bdf8',
    );
    this.emitSnapshot();
  }

  public standUpFromClassroom(): void {
    this.classroomSeatedGrade = null;
    this.emitSnapshot();
  }

  public selectLiftFloor(targetFloor: number): void {
    if (!this.nearbyLift || this.insideBuilding) return;
    if (this.streamedInteriors.selectLiftFloor(this.nearbyLift.buildingId, targetFloor)) {
      this.audio.playPhonePing();
      this.spawnPopup(
        `Lift → Floor ${targetFloor === 1 ? 'G' : targetFloor}`,
        this.footX,
        this.footBody.y + 2.2,
        this.footZ,
        '#38bdf8',
      );
      this.emitSnapshot();
    }
  }

  public setPhoneOpen(open: boolean): void {
    this.phoneOpen = open;
    if (this.driverRig.phoneProp) {
      this.driverRig.phoneProp.visible = open;
    }
    this.emitSnapshot();
  }

  public setTalking(active: boolean): void {
    this.talkingActive = active;
  }

  public playPhoneSong(song: SongSpec): void {
    this.currentSongId = song.id;
    this.isSongPlaying = true;
    this.audio.playSong(song);
    this.emitSnapshot();
  }

  public togglePhoneSongPause(): void {
    if (this.currentSongId === null) return;
    this.isSongPlaying = !this.isSongPlaying;
    this.audio.setSongPaused(!this.isSongPlaying);
    this.emitSnapshot();
  }

  public stopPhoneSong(): void {
    this.currentSongId = null;
    this.isSongPlaying = false;
    this.audio.stopSong();
    this.emitSnapshot();
  }

  private exitInteriorImmediate(): void {
    if (!this.activeInterior) return;
    this.scene.remove(this.activeInterior.group);
    this.activeInterior.dispose();
    this.activeInterior = null;
    this.insideBuilding = null;
    this.interiorPlayerY = 0;
    this.currentFloor = 1;
    this.skyscraperFloorBase = 1;
    this.gymActiveExercise = null;
    this.gymNearbyExercise = null;
    this.showroomNearbyCar = null;
    this.showroomNearbyKind = null;
    this.classroomNearbyGrade = null;
    this.classroomNearbyLabel = null;
    this.classroomSeatedGrade = null;
    this.nearComputer = false;
    this.computerOpen = false;
    this.smartTvAudio.stop();
    this.tvOpen = false;
    this.holdingRemote = false;
    this.ridingHorse = false;
    this.nearRemote = false;
    this.nearTv = false;
    this.nearHorse = false;
    this.nearGardenCar = false;
    if (this.savedFog) this.scene.fog = this.savedFog;
    if (this.savedSky) this.scene.background = this.savedSky;
    this.flakePoints.visible = true;
    this.setOutdoorWorldVisible(true);
    this.footX = this.returnOutdoorX;
    this.footZ = this.returnOutdoorZ;
    this.footYaw = this.returnOutdoorYaw + Math.PI;
    this.camYawOrbit = 0;
    this.driverRig.root.position.set(this.footX, 0.1, this.footZ);
    this.driverRig.root.visible = this.playerMode === 'on_foot' && this.isChaseCamera();
  }

  public setCameraMode(mode: CameraViewMode): void {
    this.cameraMode = mode;
    this.camYawOrbit = 0;
    this.camPitchOrbit = 0;
    if (this.insideBuilding || this.playerMode === 'on_foot') {
      this.driverRig.root.visible = this.isChaseCamera();
    }
    if (this.activeVehicle) {
      this.syncVehicleCameraVisibility(this.activeVehicle);
    }
    this.emitSnapshot();
  }

  public toggleCameraMode(): void {
    const idx = CAMERA_VIEW_ORDER.indexOf(this.cameraMode);
    const next = CAMERA_VIEW_ORDER[(idx + 1) % CAMERA_VIEW_ORDER.length];
    this.setCameraMode(next);
  }

  public teleportToLandmark(landmarkId: string): void {
    const lm = this.layout.landmarks.find((l) => l.id === landmarkId);
    if (!lm) return;
    this.trainRiding = false;
    this.activeRide = null;
    this.exitInteriorImmediate();
    if (this.playerMode === 'vehicle' && this.activeVehicle) {
      this.activeVehicle.x = lm.x;
      this.activeVehicle.z = lm.z;
      this.activeVehicle.y = this.sampleGroundHeight(lm.x, lm.z, 0.12) + 0.085;
      this.activeVehicle.speed = 0;
      this.activeVehicle.root.position.set(lm.x, this.activeVehicle.y, lm.z);
    } else {
      this.riddenHorse = null;
      this.ridingHorse = false;
      this.playerPosture = 'standing';
      this.footX = lm.x;
      this.footZ = lm.z;
      this.footBody.x = lm.x;
      this.footBody.z = lm.z;
      this.footBody.vx = 0;
      this.footBody.vy = 0;
      this.footBody.vz = 0;
      this.footBody.y = lm.id === 'home' ? 0.04 : this.sampleGroundHeight(lm.x, lm.z, 0.04);
      this.footBody.grounded = true;
      this.driverRig.root.position.set(lm.x, this.footBody.y, lm.z);
    }
    this.updateEnterableProxyCulling(lm.x, lm.z, true);
    this.camYawOrbit = 0;
    this.camPos.set(lm.x - 10, 4.8, lm.z - 10);
    this.spawnPopup(lm.name, lm.x, 3.0, lm.z, '#f2c46d');
    this.emitSnapshot();
  }

  private setRigPose(
    rig: CharacterRig,
    limb: 'head' | 'leftArm' | 'rightArm' | 'leftForearm' | 'rightForearm' | 'leftLeg' | 'rightLeg',
    rx: number,
    ry: number,
    rz: number,
  ): void {
    if (rig.setCharLimbPose) {
      rig.setCharLimbPose(limb, rx, ry, rz);
      return;
    }
    const bone = rig[limb];
    if (bone) bone.rotation.set(rx, ry, rz);
  }

  private startDoorTransition(label: string, targetX: number, targetY: number, targetZ: number, cb: () => void): void {
    this.audio.playDoorOpen();
    this.transitionLabel = label;
    this.transitionDuration = 0.62;
    this.transitionTimer = 0.62;
    this.transitionTarget.set(targetX, targetY, targetZ);
    this.transitionCallback = cb;
    this.emitSnapshot();
  }

  private finishVehicleEnter(v: DrivableVehicle, isBookedPickup: boolean): void {
    const isTwoWheeler = v.kind === 'motorbike' || v.kind === 'scooter';
    v.isTraffic = false;
    v.isAirPatrol = false;
    this.activeVehicle = v;
    this.playerMode = 'vehicle';
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.bodySquash = 0.94;
    v.root.visible = true;
    if (isTwoWheeler) {
      this.driverRig.root.visible = this.isChaseCamera();
      if (v.riderGroup) v.riderGroup.visible = false;
    } else {
      this.driverRig.root.visible = false;
      if (v.riderGroup) v.riderGroup.visible = false;
      if (v.driverGroup && !isBookedPickup) v.driverGroup.visible = false;
    }
    if (isBookedPickup && this.bookedRide) {
      this.bookedRide.phase = 'driving';
      if (v.driverGroup && !isTwoWheeler) v.driverGroup.visible = false;
      if (v.riderGroup && !isTwoWheeler) v.riderGroup.visible = false;
      this.spawnPopup(
        `${this.bookedRide.driverName} driving to ${this.bookedRide.destName}`,
        v.x,
        v.y + 3.0,
        v.z,
        '#38bdf8',
      );
    } else {
      if (v.riderGroup && !isTwoWheeler) v.riderGroup.visible = false;
      this.spawnPopup(
        v.kind === 'helicopter' ? 'Flying Helicopter · Space Rise' : `Driving ${v.name}`,
        v.x,
        v.y + 2.8,
        v.z,
        '#f2c46d',
      );
    }
    this.nearbyVehicle = null;
    this.audio.playDoorOpen();
    this.emitSnapshot();
  }

  private finishVehicleExit(v: DrivableVehicle, sillX: number, sillZ: number): void {
    v.y = 0.125;
    const resolvedExit = this.resolveCollisions(sillX, sillZ, 0.56);
    this.footX = resolvedExit.x;
    this.footZ = resolvedExit.z;
    this.footYaw = v.yaw;
    this.footBody.x = this.footX;
    this.footBody.z = this.footZ;
    this.footBody.y = this.sampleGroundHeight(this.footX, this.footZ);
    this.footBody.vx = 0;
    this.footBody.vz = 0;
    v.speed = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.bodySquash = 1;
    v.bodyPivot.rotation.set(0, 0, 0);
    v.bodyPivot.scale.set(1, 1, 1);
    v.root.position.set(v.x, 0.125, v.z);
    if (v.riderGroup) v.riderGroup.visible = false;
    if (this.bookedRide && this.bookedRide.vehicle === v) {
      if (v.driverGroup) v.driverGroup.visible = false;
      this.bookedRide = null;
    }
    this.activeVehicle = null;
    this.playerMode = 'on_foot';
    this.driverRig.root.position.set(this.footX, this.footBody.y, this.footZ);
    this.driverRig.root.rotation.set(0, this.footYaw, 0);
    this.driverRig.root.visible = this.isChaseCamera();
    this.audio.playDoorOpen();
    this.spawnPopup('On Foot', this.footX, this.footBody.y + 2.2, this.footZ, '#f4efe6');
    this.emitSnapshot();
  }

  public toggleEnterExitVehicle(): void {
    if (this.phase !== 'playing' || this.transitionTimer > 0 || this.vehicleDoorAnim) return;
    this.audio.unlock();

    // Exit Express Train
    if (this.trainRiding) {
      this.exitTrain();
      return;
    }

    // Exit Amusement Park ride
    if (this.activeRide) {
      this.exitRide();
      return;
    }

    // Classroom Sit-to-Learn, Gym Workout, Mac/Windows PC, Dressing Room, Bookshelf, Chair/Bed, Showroom Test-Drive OR Exit Building Interior!
    if (this.insideBuilding) {
      if (this.playerPosture !== 'standing') {
        this.standUpFromPosture();
        return;
      }
      if (this.nearMacLaptop && !this.computerOpen) {
        this.setComputerOpen(true, 'mac');
        return;
      }
      if (this.nearWindowsPc && !this.computerOpen) {
        this.setComputerOpen(true, 'windows');
        return;
      }
      if (this.nearDressingRoom && this.onOpenDressingCallback) {
        this.keys.clear();
        this.onOpenDressingCallback();
        return;
      }
      if (this.nearBookshelf && this.onOpenLibraryCallback) {
        this.keys.clear();
        this.onOpenLibraryCallback(this.insideBuilding.kind === 'library' ? 'Central Grand Library' : 'Home Bookshelf');
        return;
      }
      if (this.ridingHorse) {
        this.ridingHorse = false;
        this.interiorPlayerX += 1.4;
        this.spawnPopup('Dismounted Estate Horse', this.interiorPlayerX, INTERIOR_ORIGIN_Y + 2.2, this.interiorPlayerZ, '#fde68a');
        this.emitSnapshot();
        return;
      }
      if (this.nearHorse) {
        this.ridingHorse = true;
        this.audio.playPhonePing();
        this.spawnPopup('Riding Estate Horse — Press E to dismount', this.interiorPlayerX, INTERIOR_ORIGIN_Y + 2.5, this.interiorPlayerZ, '#fde68a');
        this.emitSnapshot();
        return;
      }
      if (this.nearGardenCar) {
        this.startDoorTransition('Driving Ferrari F8 onto Residency Road…', this.interiorPlayerX, INTERIOR_ORIGIN_Y + 1.5, this.activeInterior?.exitZ ?? 65.5, () => {
          this.exitInteriorImmediate();
          const car = this.spawnDrivableLuxuryCar('audi', this.footX, this.footZ + 4.5);
          this.activeVehicle = car;
          this.playerMode = 'vehicle';
          this.driverRig.root.visible = false;
          this.spawnPopup('Ferrari F8 Supercar Ready!', car.x, 3.0, car.z, '#ef4444');
          this.emitSnapshot();
        });
        return;
      }
      if (this.nearRemote || this.nearTv) {
        if (this.nearRemote && !this.holdingRemote) {
          this.holdingRemote = true;
          this.activeInterior?.remoteMeshes?.forEach((m) => {
            m.visible = false;
          });
          this.spawnPopup('Picked up TV Remote', this.interiorPlayerX, INTERIOR_ORIGIN_Y + 2.2, this.interiorPlayerZ, '#38bdf8');
        }
        if (!this.tvPoweredOn) {
          this.toggleSmartTvPower();
        }
        this.setSmartTvOpen(true);
        return;
      }
      if (this.nearBed) {
        this.playerPosture = 'lying';
        this.sleepTimer = 0;
        this.sleepPoseIdx = 0;
        this.emitSnapshot();
        return;
      }
      if (this.nearChair) {
        this.playerPosture = 'sitting';
        this.emitSnapshot();
        return;
      }
      if (this.activeInterior?.interactiveZones && this.activeInterior.toggleProp) {
        for (const iz of this.activeInterior.interactiveZones) {
          if (Math.hypot(iz.x - this.interiorPlayerX, iz.z - this.interiorPlayerZ) <= iz.radius) {
            const msg = this.activeInterior.toggleProp(iz.id);
            if (msg) {
              this.audio.playDoorOpen();
              this.spawnPopup(msg, this.interiorPlayerX, INTERIOR_ORIGIN_Y + 2.2, this.interiorPlayerZ, '#fde68a');
            }
            return;
          }
        }
      }
      if (this.classroomSeatedGrade !== null) {
        this.classroomSeatedGrade = null;
        this.emitSnapshot();
        return;
      }
      if (this.classroomNearbyGrade !== null) {
        this.classroomSeatedGrade = this.classroomNearbyGrade;
        this.audio.playPhonePing();
        this.emitSnapshot();
        return;
      }
      if (this.gymActiveExercise) {
        this.gymActiveExercise = null;
        this.emitSnapshot();
        return;
      }
      if (this.gymNearbyExercise) {
        this.gymActiveExercise = this.gymNearbyExercise;
        this.gymRepTimer = 0;
        this.audio.playPhonePing();
        this.emitSnapshot();
        return;
      }
      if (this.showroomNearbyKind && this.showroomNearbyCar) {
        const kind = this.showroomNearbyKind;
        const name = this.showroomNearbyCar;
        this.startDoorTransition(`Taking ${name} outside…`, this.interiorPlayerX, INTERIOR_ORIGIN_Y + 1.5, this.activeInterior?.exitZ ?? 6, () => {
          this.exitInteriorImmediate();
          const car = this.spawnDrivableLuxuryCar(kind, this.footX, this.footZ + 4.5);
          this.activeVehicle = car;
          this.playerMode = 'vehicle';
          this.driverRig.root.visible = false;
          this.spawnPopup(`Test Driving ${name}!`, car.x, 3.0, car.z, '#38bdf8');
          this.emitSnapshot();
        });
        return;
      }
      const name = this.insideBuilding.name;
      this.startDoorTransition(`Opening ${name} door…`, this.interiorPlayerX, INTERIOR_ORIGIN_Y + 1.5, this.activeInterior?.exitZ ?? 6, () => {
        this.exitInteriorImmediate();
        this.emitSnapshot();
      });
      return;
    }

    // Inside Boarded Airplane / Train / Bus Cabin: Sit down in assigned seat OR Stand up!
    if (this.boardedTransit) {
      const b = this.boardedTransit;
      const tkt = this.tickets.find((t) => t.id === b.ticketId);
      if (b.phase === 'waiting_departure' || b.phase === 'arrived') {
        b.phase = b.phase === 'arrived' ? 'arrived' : 'walk_aisle';
        if (b.phase === 'walk_aisle' && tkt) tkt.status = 'boarded';
        const seat = b.craft.seats.find((s) => s.seatId === b.seatNumber);
        if (seat) {
          b.localX = seat.localX;
          b.localZ = seat.localZ > 0 ? Math.max(0, seat.localZ - 0.55) : Math.min(0, seat.localZ + 0.55);
          b.localY = b.craft.floorY;
        }
        this.driverRig.leftLeg.rotation.x = 0;
        this.driverRig.rightLeg.rotation.x = 0;
        this.driverRig.leftArm.rotation.x = 0;
        this.driverRig.rightArm.rotation.x = 0;
        this.audio.playDoorOpen();
        this.spawnPopup('Standing in cabin aisle — walk out door', this.footX, b.craft.group.position.y + 2.4, this.footZ, '#fde68a');
        this.saveTravelState();
        this.emitSnapshot();
      } else if (b.phase === 'walk_aisle') {
        if (b.nearSeatId && b.nearSeatIsAssigned) {
          const seat = b.craft.seats.find((s) => s.seatId === b.nearSeatId);
          if (seat && tkt) {
            b.localX = seat.localX;
            b.localZ = seat.localZ;
            b.localY = seat.cushionY;
            b.localYaw = seat.facingLocalYaw;
            tkt.status = 'seated';
            const nowAbs = toAbsoluteGameMinutes(this.gameDay, this.timeOfDay);
            if (nowAbs >= tkt.departureAbsMin) {
              b.phase = 'door_closing';
              b.doorCloseTimer = 1.8;
              this.spawnPopup('Seated! Cabin doors closing for departure…', this.footX, b.craft.group.position.y + 2.6, this.footZ, '#4ade80');
            } else {
              b.phase = 'waiting_departure';
              this.spawnPopup(`Seated in ${seat.seatId}! Departs ${tkt.departureTimeLabel} (Press T to wait)`, this.footX, b.craft.group.position.y + 2.6, this.footZ, '#38bdf8');
            }
            this.audio.playPhonePing();
            this.saveTravelState();
            this.emitSnapshot();
          }
        } else if (b.nearSeatId && !b.nearSeatIsAssigned) {
          this.audio.playBump(0.35);
          this.spawnPopup(`Reserved Seat ${b.nearSeatId} — Walk to highlighted Seat ${b.seatNumber}`, this.footX, b.craft.group.position.y + 2.5, this.footZ, '#fb923c');
        }
      }
      return;
    }

    // Physical Hinged Door: smooth hand-reach animation + 0° <-> 90° swing (no teleport!)
    if (this.playerMode === 'on_foot' && this.nearbyDoor) {
      const door = this.nearbyDoor;
      const nextOpen = !door.isOpen;
      door.isOpen = nextOpen;
      door.targetAngle = nextOpen ? Math.PI / 2 : 0;
      // If part of a double-leaf doorway (_L / _R), toggle the paired leaf simultaneously
      const baseId = door.id.replace(/_(L|R)$/, '');
      for (const other of this.physicalDoors) {
        if (other !== door && other.id.replace(/_(L|R)$/, '') === baseId) {
          other.isOpen = nextOpen;
          other.targetAngle = door.targetAngle;
        }
      }
      this.doorReachTimer = 0.42;
      this.doorReachTarget.copy(door.handleWorldPos);
      this.audio.playDoorOpen();
      this.emitSnapshot();
      return;
    }

    // Streamed Open-World Building Lift (Call / Open Doors / Ride Floors)
    if (!this.insideBuilding && this.playerMode === 'on_foot' && this.nearbyLift) {
      if (this.streamedInteriors.interactLift(this.footX, this.footBody.y, this.footZ)) {
        this.doorReachTimer = 0.32;
        this.audio.playPhonePing();
        this.emitSnapshot();
        return;
      }
    }

    // Open-World Mansion Estate Actions (Gate, Horses, Windows PC, MacBook, Library, Dressing Room, Airtel DTH, Sofa, Bed)
    if (this.playerMode === 'on_foot' && !this.insideBuilding) {
      if (this.playerPosture !== 'standing') {
        this.standUpFromPosture();
        return;
      }
      if (this.riddenHorse) {
        const h = this.riddenHorse;
        h.speed = 0;
        this.riddenHorse = null;
        this.ridingHorse = false;
        const sideX = h.x + Math.cos(h.yaw) * 1.45;
        const sideZ = h.z - Math.sin(h.yaw) * 1.45;
        const resolved = this.resolveCollisions(sideX, sideZ, HUMAN_CAPSULE_RADIUS);
        this.footX = resolved.x;
        this.footZ = resolved.z;
        this.footBody.x = this.footX;
        this.footBody.z = this.footZ;
        this.footBody.y = this.sampleGroundHeight(this.footX, this.footZ);
        this.driverRig.root.rotation.set(0, this.footYaw, 0);
        this.spawnPopup(`Dismounted ${h.name}`, this.footX, this.footBody.y + 2.2, this.footZ, '#fde68a');
        this.emitSnapshot();
        return;
      }
      if (this.nearMainGate) {
        this.mainGateOpen = !this.mainGateOpen;
        this.audio.playDoorOpen();
        this.spawnPopup(
          this.mainGateOpen ? 'Estate Main Gate Opening' : 'Estate Main Gate Closing',
          MANSION_ESTATE.gateX,
          3.4,
          MANSION_ESTATE.gateZ,
          '#fde68a',
        );
        this.emitSnapshot();
        return;
      }
      if (this.nearHorse && this.nearbyHorse) {
        this.riddenHorse = this.nearbyHorse;
        this.ridingHorse = true;
        this.audio.playPhonePing();
        this.spawnPopup(
          `Riding ${this.nearbyHorse.name} — Press E to dismount`,
          this.nearbyHorse.x,
          this.nearbyHorse.y + 2.5,
          this.nearbyHorse.z,
          '#fde68a',
        );
        this.emitSnapshot();
        return;
      }
      if (this.nearMacLaptop && !this.computerOpen) {
        this.setComputerOpen(true, 'mac');
        return;
      }
      if (this.nearWindowsPc && !this.computerOpen) {
        this.setComputerOpen(true, 'windows');
        return;
      }
      if (this.nearBookshelf && this.onOpenLibraryCallback) {
        this.keys.clear();
        this.onOpenLibraryCallback(this.activeBookshelfLabel);
        return;
      }
      if (this.nearDressingRoom && this.onOpenDressingCallback) {
        this.keys.clear();
        this.onOpenDressingCallback();
        return;
      }
      if (this.nearRemote || this.nearTv) {
        if (this.nearRemote && !this.holdingRemote) {
          this.holdingRemote = true;
          this.mansionEstate?.remoteMeshes.forEach((m) => {
            m.visible = false;
          });
          this.spawnPopup('Picked up Airtel DTH Remote', this.footX, this.footBody.y + 2.2, this.footZ, '#38bdf8');
        }
        if (!this.tvPoweredOn) {
          this.toggleSmartTvPower();
        }
        this.setSmartTvOpen(true);
        return;
      }
      if (this.nearBed) {
        this.playerPosture = 'lying';
        this.sleepTimer = 0;
        this.sleepPoseIdx = 0;
        this.emitSnapshot();
        return;
      }
      if (this.nearChair) {
        this.playerPosture = 'sitting';
        this.emitSnapshot();
        return;
      }
    }

    // Terminal Check-In Counter Verification OR Physical Onboarding onto Parked Craft
    if (this.playerMode === 'on_foot' && this.travelActionPrompt) {
      const prompt = this.travelActionPrompt;
      if (prompt.kind === 'checkin') {
        const tkt = this.tickets.find((t) => t.id === prompt.ticketId && t.status === 'booked');
        if (tkt) {
          tkt.status = 'checked_in';
          this.activeTicketId = tkt.id;
          this.audio.playUpgradeBuy();
          this.spawnPopup(
            `Verified ${tkt.pnr}! Proceed out rear ${tkt.gateOrPlatform} to board Seat ${tkt.seatNumber}`,
            this.footX,
            2.6,
            this.footZ,
            '#4ade80',
          );
          this.saveTravelState();
          this.emitSnapshot();
          return;
        }
      } else if (prompt.kind === 'board' && prompt.ticketId) {
        this.boardDockedCraft(prompt.ticketId);
        return;
      } else if (prompt.kind === 'wait_lounge') {
        this.waitUntilDeparture();
        return;
      }
    }

    // Shopkeeper Counter: pay carried unpaid item OR open "What do you want?" buy menu
    if (this.playerMode === 'on_foot' && this.insideShop && this.nearCounter) {
      const held = this.worldItemSys.getHeldItem();
      if (held && !held.paid) {
        this.payCounterItem();
      } else {
        this.openShopMenu();
      }
      return;
    }

    // Bare-hand world/shelf item pickup when right next to an item and not boarding a vehicle/train/ride
    if (
      this.playerMode === 'on_foot' &&
      this.nearbyItem &&
      !this.nearbyVehicle &&
      !this.trainNearby &&
      !this.nearbyRide
    ) {
      this.setHandAction('pickup');
      return;
    }

    // Board Express Train near train or station platform!
    if (this.playerMode === 'on_foot' && this.trainNearby) {
      this.startDoorTransition('Opening Express Train door…', this.trainX, 2.0, RAIL_TRACK_Z, () => {
        this.trainRiding = true;
        this.driverRig.root.visible = false;
        this.audio.playTrainHorn();
        this.spawnPopup('Kashmir–Jammu Express (~5.5 min)', this.trainX, 5.2, RAIL_TRACK_Z, '#facc15');
        this.emitSnapshot();
      });
      return;
    }

    // Ride Amusement Park Ferris Wheel or Carousel!
    if (this.playerMode === 'on_foot' && this.nearbyRide && this.cityRefs) {
      const ride = this.nearbyRide;
      const target = ride === 'ferris' ? this.cityRefs.amusement.ferrisCenter : this.cityRefs.amusement.carouselCenter;
      this.startDoorTransition(
        ride === 'ferris' ? 'Boarding Ferris Wheel…' : 'Boarding Carousel…',
        target.x,
        2.0,
        target.z,
        () => {
          this.activeRide = ride;
          this.driverRig.root.visible = false;
          this.emitSnapshot();
        },
      );
      return;
    }

    // Construction site material pickup / build interaction on foot
    if (this.playerMode === 'on_foot') {
      const cState = this.getNearbyConstructionState();
      if (cState?.nearPile) {
        this.performConstructionAction('pickup', cState.nearPile);
        return;
      }
      if (
        cState?.nearBuildPad &&
        cState.nearSiteStage < cState.nearSiteMaxStage &&
        cState.bricks >= STAGE_COST.bricks &&
        cState.sand >= STAGE_COST.sand &&
        cState.stones >= STAGE_COST.stones
      ) {
        this.performConstructionAction('build');
        return;
      }
    }

    // Exit Vehicle with 1.2s real-world door open -> step out -> door close animation!
    if (this.playerMode === 'vehicle' && this.activeVehicle) {
      const v = this.activeVehicle;
      if (v.kind === 'helicopter' && v.y > 2.2) {
        this.spawnPopup('Land first (C) to exit!', v.x, v.y + 3.0, v.z, '#fb923c');
        return;
      }
      const isTwoWheeler = v.kind === 'motorbike' || v.kind === 'scooter' || v.kind === 'helicopter';
      const rightX = Math.cos(v.yaw);
      const rightZ = -Math.sin(v.yaw);
      const sideOff = isTwoWheeler ? 1.05 : Math.max(1.45, (v.boundingRadius ?? v.radius) * 0.68 + 0.55);
      // Driver side is vehicle local +X (`+rightX, +rightZ`)
      let sillX = v.x + rightX * sideOff;
      let sillZ = v.z + rightZ * sideOff;
      if (this.isInRealWater(sillX, sillZ)) {
        sillX = v.x - rightX * sideOff;
        sillZ = v.z - rightZ * sideOff;
      }
      const safeSill = this.resolveCollisions(sillX, sillZ, 0.52);
      this.audio.playDoorOpen();
      this.transitionLabel = isTwoWheeler ? `Dismounting ${v.name}…` : `Exiting ${v.name}…`;
      this.vehicleDoorAnim = {
        mode: 'exit',
        vehicle: v,
        elapsed: 0,
        durationSec: isTwoWheeler ? 0.6 : 1.2,
        timeoutSec: 1.5,
        startX: v.x,
        startZ: v.z,
        sillX: safeSill.x,
        sillZ: safeSill.z,
        seatX: v.x,
        seatZ: v.z,
        isBookedPickup: false,
      };
      this.emitSnapshot();
    } else if (this.playerMode === 'on_foot' && this.nearbyVehicle) {
      const v = this.nearbyVehicle;
      const isTwoWheeler = v.kind === 'motorbike' || v.kind === 'scooter' || v.kind === 'helicopter';
      const isBookedPickup = Boolean(this.bookedRide && this.bookedRide.vehicle === v);
      const rightX = Math.cos(v.yaw);
      const rightZ = -Math.sin(v.yaw);
      const sideOff = isTwoWheeler ? 0.95 : Math.max(1.35, (v.boundingRadius ?? v.radius) * 0.64 + 0.45);
      const sillX = v.x + rightX * sideOff;
      const sillZ = v.z + rightZ * sideOff;
      this.audio.playDoorOpen();
      this.transitionLabel = isBookedPickup
        ? `Boarding ${this.bookedRide!.driverName}'s ${v.name}…`
        : isTwoWheeler
          ? `Mounting ${v.name}…`
          : `Opening ${v.name} door…`;
      this.vehicleDoorAnim = {
        mode: 'enter',
        vehicle: v,
        elapsed: 0,
        durationSec: isTwoWheeler ? 0.65 : 1.2,
        timeoutSec: 1.5,
        startX: this.footX,
        startZ: this.footZ,
        sillX,
        sillZ,
        seatX: v.x,
        seatZ: v.z,
        isBookedPickup,
      };
      this.emitSnapshot();
    }
  }

  public exitTrain(): void {
    if (!this.trainRiding) return;
    this.trainRiding = false;
    this.playerMode = 'on_foot';
    this.footX = this.trainX;
    this.footZ = RAIL_TRACK_Z - 6.5;
    this.footYaw = Math.PI;
    this.driverRig.root.position.set(this.footX, 0.1, this.footZ);
    this.driverRig.root.visible = this.isChaseCamera();
    this.audio.playDoorOpen();
    this.emitSnapshot();
  }

  public exitRide(): void {
    if (!this.activeRide) return;
    this.activeRide = null;
    this.driverRig.root.visible = this.isChaseCamera();
    this.audio.playDoorOpen();
    this.emitSnapshot();
  }

  private spawnDrivableLuxuryCar(kind: 'audi' | 'mercedes' | 'bmw', x: number, z: number): DrivableVehicle {
    const rig = createRoadVehicle(kind, this.textures);
    const speedMap = { audi: 58, mercedes: 56, bmw: 57 };
    const veh: DrivableVehicle = {
      id: `showroom_${this.bookedCounter++}`,
      kind,
      name: getVehicleDisplayName(kind),
      root: rig.root,
      bodyPivot: rig.bodyPivot,
      exteriorShell: rig.exteriorShell,
      cockpit: rig.cockpit,
      boundingRadius: rig.boundingRadius,
      visualCenterY: rig.visualCenterY,
      wheels: rig.wheels,
      frontWheelPivots: rig.frontWheelPivots,
      getDriverDoorPivot: rig.getDriverDoorPivot,
      headlightGlowLeft: rig.headlightGlowLeft,
      headlightGlowRight: rig.headlightGlowRight,
      x,
      y: 0.125,
      z,
      yaw: Math.PI / 2,
      speed: 0,
      radius: getVehicleCollisionRadius(kind),
      wheelSpin: 0,
      steerAngle: 0,
      maxSpeedBase: speedMap[kind],
      gripBase: 1.15,
      isTraffic: false,
      driverGroup: rig.driverGroup,
      dispose: rig.dispose,
    };
    veh.root.position.set(x, 0.125, z);
    veh.root.rotation.y = Math.PI / 2;
    this.scene.add(veh.root);
    this.vehicles.push(veh);
    return veh;
  }

  // Real Chalo App Booking: NPC driver spawns ~75m down the road, DRIVES to player, waits for E, then DRIVES player to destination!
  public bookVehicleViaPhone(
    kind: 'taxi' | 'motorbike' | 'scooter' | 'bus' | 'matador',
    destinationName?: string,
  ): void {
    this.audio.unlock();
    this.audio.playPhonePing();
    const fx = this.insideBuilding ? this.returnOutdoorX : this.playerMode === 'vehicle' && this.activeVehicle ? this.activeVehicle.x : this.footX;
    const fz = this.insideBuilding ? this.returnOutdoorZ : this.playerMode === 'vehicle' && this.activeVehicle ? this.activeVehicle.z : this.footZ;

    // Spawn 72m away down the road so the driver visibly drives to pick you up!
    const spawnAngle = this.footYaw + Math.PI * 0.25;
    const spawnX = fx + Math.cos(spawnAngle) * 72;
    const spawnZ = fz + Math.sin(spawnAngle) * 72;

    const rig = createRoadVehicle(kind, this.textures);
    const isBookedTwoWheeler = kind === 'motorbike' || kind === 'scooter';
    if (rig.riderGroup) rig.riderGroup.visible = isBookedTwoWheeler;
    if (rig.driverGroup) rig.driverGroup.visible = false;

    const speedMap: Record<'taxi' | 'motorbike' | 'scooter' | 'bus' | 'matador', number> = {
      taxi: 34,
      motorbike: 44,
      scooter: 26,
      bus: 30,
      matador: 33,
    };
    const veh: DrivableVehicle = {
      id: `booked_${this.bookedCounter++}`,
      kind,
      name: getVehicleDisplayName(kind),
      root: rig.root,
      bodyPivot: rig.bodyPivot,
      exteriorShell: rig.exteriorShell,
      cockpit: rig.cockpit,
      boundingRadius: rig.boundingRadius,
      visualCenterY: rig.visualCenterY,
      wheels: rig.wheels,
      frontWheelPivots: rig.frontWheelPivots,
      getDriverDoorPivot: rig.getDriverDoorPivot,
      headlightGlowLeft: rig.headlightGlowLeft,
      headlightGlowRight: rig.headlightGlowRight,
      x: spawnX,
      y: 0.125,
      z: spawnZ,
      yaw: Math.atan2(fx - spawnX, fz - spawnZ),
      speed: 0,
      radius: getVehicleCollisionRadius(kind),
      wheelSpin: 0,
      steerAngle: 0,
      maxSpeedBase: speedMap[kind],
      gripBase: kind === 'motorbike' ? 1.2 : 1.0,
      isTraffic: false,
      riderGroup: rig.riderGroup,
      driverGroup: rig.driverGroup,
      dispose: rig.dispose,
    };
    veh.root.position.set(spawnX, 0.125, spawnZ);
    veh.root.rotation.y = veh.yaw;
    this.scene.add(veh.root);
    this.vehicles.push(veh);

    const driverNames = ['Bilal', 'Tariq', 'Farooq', 'Rashid', 'Salman', 'Imran'];
    const driverName = driverNames[this.bookedCounter % driverNames.length];
    const destLm = destinationName
      ? this.layout.landmarks.find((l) => l.name === destinationName) ?? this.layout.landmarks[0]
      : this.layout.landmarks.find((l) => Math.hypot(l.x - fx, l.z - fz) > 120) ?? this.layout.landmarks[0];

    this.bookedRide = {
      vehicle: veh,
      kind,
      driverName,
      phase: 'approaching',
      pickupX: fx + 4.5,
      pickupZ: fz + 2.5,
      destX: destLm.x,
      destZ: destLm.z,
      destName: destLm.name,
      stuckTimer: 0,
      lastX: spawnX,
      lastZ: spawnZ,
      reverseTimer: 0,
      yieldTimer: 0,
      escapeSign: 1,
      recoveredCount: 0,
      isInterstate: false,
    };

    const fare = kind === 'bus' ? 20 : kind === 'matador' ? 30 : kind === 'taxi' ? 120 : 60;
    this.recordBankTxn(`Chalo ${veh.name} (${driverName})`, -fare);
    this.spawnPopup(`${driverName} is driving ${veh.name} to you!`, fx, 3.0, fz, '#38bdf8');
    this.emitSnapshot();
  }

  // Save calendar date, clock & digital tickets to localStorage
  private saveTravelState(): void {
    persistTravelSave({
      gameDay: this.gameDay,
      timeOfDay: this.timeOfDay,
      tickets: this.tickets,
      activeTicketId: this.activeTicketId,
    });
  }

  // Phone Travel App: Book a Real Flight, Train or Bus Ticket (ZERO teleporting!)
  public bookTravelTicket(opts: {
    mode: TravelMode;
    originStateId: StateId;
    destStateId: StateId;
    departureDay: number;
    departureHour: number;
    seatNumber?: string;
  }): TravelTicket | null {
    this.audio.unlock();
    const focus = this.getPlayerFocus();
    const originHub = getTerminalForState(opts.originStateId, opts.mode, focus.x);
    const destNearX = opts.destStateId === 'jk' && opts.originStateId === 'jk'
      ? (originHub.x < 1000 ? 3500 : 0)
      : (opts.destStateId === 'jk' ? (Math.abs(focus.x) < 1000 ? 3500 : 0) : 0);
    const destHub = getTerminalForState(opts.destStateId, opts.mode, destNearX);

    if (originHub.id === destHub.id) {
      this.spawnPopup('Choose a different destination!', focus.x, 2.5, focus.z, '#fb923c');
      return null;
    }

    const quote = computeTicketQuote(opts.originStateId, opts.destStateId, opts.mode, focus.x);
    if (this.bankBalance < quote.fareRs) {
      this.audio.playBump(0.4);
      this.spawnPopup(`Need ₹${quote.fareRs.toLocaleString('en-IN')} in Bank!`, focus.x, 2.6, focus.z, '#fb7185');
      this.emitSnapshot();
      return null;
    }

    const seats = getSeatsForMode(opts.mode);
    const seatNumber = opts.seatNumber && seats.includes(opts.seatNumber) ? opts.seatNumber : seats[0];
    const safeDay = Math.max(this.gameDay, Math.floor(opts.departureDay));
    const safeHour = ((opts.departureHour % 24) + 24) % 24;
    const departureAbsMin = toAbsoluteGameMinutes(safeDay, safeHour);

    this.recordBankTxn(
      `${opts.mode.toUpperCase()} Ticket ${originHub.stateName} → ${destHub.stateName}`,
      -quote.fareRs,
    );

    const ticket: TravelTicket = {
      id: `tkt_${Date.now()}_${this.ticketPnrCounter}`,
      pnr: generatePnr(opts.mode, this.ticketPnrCounter++),
      mode: opts.mode,
      originStateId: opts.originStateId,
      originStateName: originHub.stateName,
      originTerminalId: originHub.id,
      originTerminalName: originHub.name,
      destStateId: opts.destStateId,
      destStateName: destHub.stateName,
      destTerminalId: destHub.id,
      destTerminalName: destHub.name,
      departureDay: safeDay,
      departureHour: safeHour,
      departureAbsMin,
      departureDateLabel: formatCalendarDate(safeDay),
      departureTimeLabel: formatClock12h(safeHour),
      gateOrPlatform: quote.gateOrPlatform,
      seatNumber,
      fareRs: quote.fareRs,
      vehicleLabel: quote.vehicleLabel,
      status: 'booked',
      createdAtDay: this.gameDay,
      createdAtHour: this.timeOfDay,
    };

    this.tickets = [ticket, ...this.tickets].slice(0, 12);
    this.activeTicketId = ticket.id;
    this.saveTravelState();
    this.audio.playPhonePing();
    this.spawnPopup(
      `Ticket ${ticket.pnr} Issued! Go to ${ticket.originTerminalName}`,
      focus.x,
      2.8,
      focus.z,
      '#4ade80',
    );
    this.emitSnapshot();
    return ticket;
  }

  public selectActiveTicket(ticketId: string): void {
    if (this.tickets.some((t) => t.id === ticketId)) {
      this.activeTicketId = ticketId;
      this.saveTravelState();
      this.emitSnapshot();
    }
  }

  public cancelTicket(ticketId: string): void {
    if (this.boardedTransit?.ticketId === ticketId) return;
    const tkt = this.tickets.find((t) => t.id === ticketId);
    if (!tkt) return;
    if (tkt.status === 'booked' || tkt.status === 'checked_in') {
      const refund = Math.round(tkt.fareRs * 0.8);
      this.recordBankTxn(`Refund ${tkt.pnr}`, refund);
    }
    this.tickets = this.tickets.filter((t) => t.id !== ticketId);
    if (this.activeTicketId === ticketId) {
      this.activeTicketId = this.tickets.find((t) => t.status !== 'completed')?.id ?? null;
    }
    this.saveTravelState();
    this.emitSnapshot();
  }

  // Wait physically in terminal lounge OR onboard seated craft to advance clock to scheduled departure
  public waitUntilDeparture(): void {
    const activeTicket =
      this.tickets.find((t) => t.id === this.activeTicketId && t.status !== 'completed') ??
      this.tickets.find((t) => t.status !== 'completed');
    if (!activeTicket) return;

    const canWait =
      Boolean(this.boardedTransit && this.boardedTransit.phase === 'waiting_departure') ||
      Boolean(this.travelActionPrompt?.canWaitClock) ||
      Boolean(this.insideTerminal && this.insideTerminal.id === activeTicket.originTerminalId);
    if (!canWait) return;

    const targetAbs = this.boardedTransit ? activeTicket.departureAbsMin : Math.max(0, activeTicket.departureAbsMin - 1);
    const nextClock = fromAbsoluteGameMinutes(targetAbs);
    this.gameDay = nextClock.gameDay;
    this.timeOfDay = nextClock.timeOfDay;
    this.saveTravelState();
    const focus = this.getPlayerFocus();
    this.audio.playPhonePing();
    this.spawnPopup(
      `Time: ${formatCalendarDate(this.gameDay)} · ${formatClock12h(this.timeOfDay)}`,
      focus.x,
      2.6,
      focus.z,
      '#38bdf8',
    );
    this.emitSnapshot();
  }

  // Legacy quick-booking wrappers converted to zero-teleport ticket issuance
  public bookSawariBus(targetStateId: StateId): void {
    const originState = getStateAtX(this.getPlayerFocus().x);
    this.bookTravelTicket({
      mode: 'bus',
      originStateId: originState.id,
      destStateId: targetStateId,
      departureDay: this.gameDay + (this.timeOfDay > 23.75 ? 1 : 0),
      departureHour: (this.timeOfDay + 0.15) % 24,
      seatNumber: '1A',
    });
  }

  public bookFlightToState(targetStateId: StateId): void {
    const originState = getStateAtX(this.getPlayerFocus().x);
    this.bookTravelTicket({
      mode: 'flight',
      originStateId: originState.id,
      destStateId: targetStateId,
      departureDay: this.gameDay + (this.timeOfDay > 23.75 ? 1 : 0),
      departureHour: (this.timeOfDay + 0.15) % 24,
      seatNumber: '1A',
    });
  }

  private boardDockedCraft(ticketId: string): void {
    if (this.boardedTransit || this.playerMode !== 'on_foot') return;
    const tkt = this.tickets.find((t) => t.id === ticketId && t.status === 'checked_in');
    const craft = this.parkedCraft;
    if (!tkt || !craft || craft.mode !== tkt.mode) return;
    const originTerm = this.travelTerminals.find((t) => t.id === tkt.originTerminalId);
    if (!originTerm) return;

    const destHub = getTerminalForState(
      tkt.destStateId,
      tkt.mode,
      tkt.destStateId === 'jk' ? (originTerm.cx < 1000 ? 3500 : 0) : 0,
    );
    const isDestAirportZeroYaw = destHub.kind === 'airport' && Math.abs(destHub.yaw) < 0.2;
    const destHalfD = destHub.kind === 'airport' ? 9 : destHub.kind === 'station' ? 8 : 6.2;
    const destDockX = destHub.x;
    const destDockZ =
      destHub.kind === 'station'
        ? RAIL_TRACK_Z
        : destHub.kind === 'airport'
          ? (isDestAirportZeroYaw ? destHub.z - destHalfD - 22 : destHub.z + destHalfD + 22)
          : destHub.z + destHalfD + 9.5;
    const destDockYaw = isDestAirportZeroYaw ? Math.PI : 0;

    const dist = Math.abs(destDockX - originTerm.craftDockX);
    const duration =
      tkt.mode === 'flight'
        ? THREE.MathUtils.clamp(9 + dist / 350000, 9, 16)
        : tkt.mode === 'train'
          ? THREE.MathUtils.clamp(11 + dist / 240000, 11, 20)
          : THREE.MathUtils.clamp(10 + dist / 180000, 10, 18);

    tkt.status = 'boarded';
    craft.setDoorOpenFraction(1);
    craft.setHighlightedSeat(tkt.seatNumber);
    craft.exteriorRoofGroup.visible = false;

    const startLx = craft.rampExitLocalX;
    const startLz = craft.boardingDoorLocalZ + 0.65;
    this.boardedTransit = {
      ticketId: tkt.id,
      mode: tkt.mode,
      phase: 'walk_aisle',
      craft,
      originTerm,
      destTerminalName: destHub.name,
      destStateName: destHub.stateName,
      destCraftX: destDockX,
      destCraftZ: destDockZ,
      destCraftYaw: destDockYaw,
      startCraftX: originTerm.craftDockX,
      startCraftZ: originTerm.craftDockZ,
      startCraftYaw: originTerm.craftDockYaw,
      localX: startLx,
      localY: craft.floorY,
      localZ: startLz,
      localYaw: 0,
      seatNumber: tkt.seatNumber,
      doorCloseTimer: 0,
      journeyElapsed: 0,
      journeyDuration: duration,
      nearSeatId: null,
      nearSeatIsAssigned: false,
    };
    this.travelActionPrompt = null;
    this.insideTerminal = null;
    if (this.lastVisibleRoofTerminal) {
      this.lastVisibleRoofTerminal.roofGroup.visible = true;
      this.lastVisibleRoofTerminal = null;
    }
    this.driverRig.root.visible = this.isChaseCamera();
    this.audio.playDoorOpen();
    this.spawnPopup(`Walk to Seat ${tkt.seatNumber} & Press E to Sit`, this.footX, 2.8, this.footZ, '#38bdf8');
    this.saveTravelState();
    this.emitSnapshot();
  }

  private stepBoardedTransit(dt: number, throttle: number, steer: number, wantsBoost: boolean): void {
    const b = this.boardedTransit;
    if (!b) return;
    const tkt = this.tickets.find((t) => t.id === b.ticketId);
    if (!tkt) {
      this.boardedTransit = null;
      return;
    }

    b.craft.updateVisuals(dt, b.phase === 'departing' || b.phase === 'cruising' || b.phase === 'arriving' ? 35 : 0, this.elapsedClock);

    if (b.phase === 'walk_aisle' || b.phase === 'arrived') {
      b.localYaw += steer * 2.7 * dt;
      const walkSpd = wantsBoost ? 5.2 : 3.4;
      const candLx = b.localX + Math.sin(b.localYaw) * throttle * walkSpd * dt;
      const candLz = b.localZ + Math.cos(b.localYaw) * throttle * walkSpd * dt;
      const wc = b.craft.clampLocalWalk(candLx, candLz, true);
      if (wc.exitedExterior) {
        b.craft.localToWorld(b.craft.rampExitLocalX, 0, b.craft.rampExitLocalZ - 0.8, _vec3A);
        this.footX = _vec3A.x;
        this.footZ = _vec3A.z;
        this.footBody.x = this.footX;
        this.footBody.z = this.footZ;
        this.footBody.y = 0.08;
        this.footBody.vx = 0;
        this.footBody.vz = 0;
        this.footYaw = b.craft.group.rotation.y + b.localYaw;
        this.driverRig.root.position.set(this.footX, 0.08, this.footZ);
        this.driverRig.root.rotation.set(0, this.footYaw, 0);
        this.driverRig.leftLeg.rotation.x = 0;
        this.driverRig.rightLeg.rotation.x = 0;
        this.driverRig.leftArm.rotation.x = 0;
        this.driverRig.rightArm.rotation.x = 0;
        b.craft.exteriorRoofGroup.visible = true;
        if (b.phase === 'arrived') {
          tkt.status = 'completed';
          b.craft.setHighlightedSeat(null);
          this.spawnPopup(`Welcome to ${b.destStateName}!`, this.footX, 2.8, this.footZ, '#4ade80');
        } else {
          tkt.status = 'checked_in';
          this.spawnPopup('Stepped outside onto boarding bay', this.footX, 2.4, this.footZ, '#fde68a');
        }
        this.boardedTransit = null;
        this.travelActionPrompt = null;
        this.currentSpeedKmh = 0;
        this.currentAltitudeM = 0;
        this.saveTravelState();
        this.emitSnapshot();
        return;
      }

      b.localX = wc.lx;
      b.localY = wc.ly;
      b.localZ = wc.lz;
      const isMoving = Math.abs(throttle) > 0.05;
      this.currentSpeedKmh = isMoving ? Math.round(walkSpd * 3.6) : 0;
      if (isMoving) {
        this.footWalkPhase += dt * 9.5;
        const sw = Math.sin(this.footWalkPhase) * 0.55;
        this.setRigPose(this.driverRig, 'leftLeg', sw, 0, 0);
        this.setRigPose(this.driverRig, 'rightLeg', -sw, 0, 0);
        this.setRigPose(this.driverRig, 'leftArm', -sw * 0.72, 0, 0);
        this.setRigPose(this.driverRig, 'rightArm', sw * 0.72, 0, 0);
      } else {
        this.setRigPose(this.driverRig, 'leftLeg', 0, 0, 0);
        this.setRigPose(this.driverRig, 'rightLeg', 0, 0, 0);
        this.setRigPose(this.driverRig, 'leftArm', 0, 0, 0);
        this.setRigPose(this.driverRig, 'rightArm', 0, 0, 0);
      }
      this.driverRig.updateAnimation?.(dt, isMoving ? 3.2 : 0, false, true);

      b.craft.localToWorld(b.localX, b.localY, b.localZ, _vec3A);
      this.footX = _vec3A.x;
      this.footZ = _vec3A.z;
      this.driverRig.root.position.copy(_vec3A);
      this.driverRig.root.rotation.set(0, b.craft.group.rotation.y + b.localYaw, 0);
      this.driverRig.root.visible = this.isChaseCamera();

      // Detect nearest seat for sit prompt
      let bestSeat: string | null = null;
      let bestDist = 1.35;
      for (const s of b.craft.seats) {
        const d = Math.hypot(s.localX - b.localX, s.localZ - b.localZ);
        if (d < bestDist) {
          bestDist = d;
          bestSeat = s.seatId;
        }
      }
      b.nearSeatId = bestSeat;
      b.nearSeatIsAssigned = bestSeat === b.seatNumber;
      if (b.phase === 'arrived') {
        this.travelActionPrompt = {
          kind: 'disembark',
          label: `Walk Out ${b.mode === 'flight' ? 'Jetway Door' : 'Coach Door'}`,
          detail: `Arrived at ${b.destTerminalName}`,
          ticketId: tkt.id,
          canWaitClock: false,
        };
      } else if (bestSeat && b.nearSeatIsAssigned) {
        this.travelActionPrompt = {
          kind: 'sit_seat',
          label: `Sit in Seat ${bestSeat} [E]`,
          detail: `${tkt.pnr} · Departure ${tkt.departureTimeLabel}`,
          ticketId: tkt.id,
          canWaitClock: false,
        };
      } else if (bestSeat) {
        this.travelActionPrompt = {
          kind: 'wrong_seat',
          label: `Seat ${bestSeat} Reserved`,
          detail: `Walk to highlighted Seat ${b.seatNumber}`,
          ticketId: tkt.id,
          canWaitClock: false,
        };
      } else {
        this.travelActionPrompt = {
          kind: 'sit_seat',
          label: `Walk to Seat ${b.seatNumber}`,
          detail: `Highlighted blue ring on aisle`,
          ticketId: tkt.id,
          canWaitClock: false,
        };
      }
      return;
    }

    // Pose seated inside craft
    this.setRigPose(this.driverRig, 'leftLeg', -1.32, 0, 0);
    this.setRigPose(this.driverRig, 'rightLeg', -1.32, 0, 0);
    this.setRigPose(this.driverRig, 'leftArm', -0.45, 0, 0);
    this.setRigPose(this.driverRig, 'rightArm', this.phoneOpen ? -1.35 : -0.45, 0, 0);
    this.driverRig.updateAnimation?.(dt, 0, false, true);
    if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen;
    b.craft.localToWorld(b.localX, b.localY, b.localZ, _vec3A);
    this.footX = _vec3A.x;
    this.footZ = _vec3A.z;
    this.driverRig.root.position.copy(_vec3A);
    this.driverRig.root.rotation.set(b.craft.group.rotation.x, b.craft.group.rotation.y + b.localYaw, b.craft.group.rotation.z);

    if (b.phase === 'waiting_departure') {
      this.currentSpeedKmh = 0;
      const nowAbs = toAbsoluteGameMinutes(this.gameDay, this.timeOfDay);
      if (nowAbs >= tkt.departureAbsMin) {
        b.phase = 'door_closing';
        b.doorCloseTimer = 1.8;
        this.audio.playDoorOpen();
        this.spawnPopup('Departure Time! Closing doors…', _vec3A.x, 2.8, _vec3A.z, '#4ade80');
      } else {
        this.travelActionPrompt = {
          kind: 'wait_seated',
          label: `Seated in ${b.seatNumber} · Departs ${tkt.departureTimeLabel}`,
          detail: `Press T or Wait button · E to stand`,
          ticketId: tkt.id,
          canWaitClock: true,
        };
      }
      return;
    }

    if (b.phase === 'door_closing') {
      b.doorCloseTimer = Math.max(0, b.doorCloseTimer - dt);
      b.craft.setDoorOpenFraction(b.doorCloseTimer / 1.8);
      this.travelActionPrompt = {
        kind: 'in_transit',
        label: 'Cabin Doors Closing…',
        detail: `${tkt.vehicleLabel} → ${b.destStateName}`,
        ticketId: tkt.id,
        canWaitClock: false,
      };
      if (b.doorCloseTimer <= 0) {
        b.craft.setDoorOpenFraction(0);
        b.phase = 'departing';
        tkt.status = 'in_transit';
        if (b.mode === 'train') this.audio.playTrainHorn();
        else this.audio.playPhonePing();
        this.saveTravelState();
      }
      return;
    }

    // Active Departure -> Cruise -> Arrival along real geography!
    b.journeyElapsed += dt;
    const u = THREE.MathUtils.clamp(b.journeyElapsed / b.journeyDuration, 0, 1);
    const ease = u * u * (3 - 2 * u);
    const dir = b.destCraftX >= b.startCraftX ? 1 : -1;

    let wx = THREE.MathUtils.lerp(b.startCraftX, b.destCraftX, ease);
    let wy = 0;
    let wz = THREE.MathUtils.lerp(b.startCraftZ, b.destCraftZ, ease);
    let yaw = dir === 1 ? 0 : Math.PI;
    let pitch = 0;

    if (b.mode === 'flight') {
      b.phase = u < 0.18 ? 'departing' : u > 0.82 ? 'arriving' : 'cruising';
      const airSin = Math.sin(u * Math.PI);
      wy = u < 0.08 ? 0 : Math.pow(airSin, 1.3) * 145;
      wz = THREE.MathUtils.lerp(b.startCraftZ, b.destCraftZ, ease) + airSin * 18;
      pitch = u < 0.06 ? 0 : dir * Math.cos(u * Math.PI) * 0.16;
      yaw = u < 0.06 ? b.startCraftYaw : u > 0.94 ? b.destCraftYaw : (dir === 1 ? 0 : Math.PI);
      this.currentSpeedKmh = Math.round(140 + airSin * 710);
      this.currentAltitudeM = Math.round(wy * 32);
    } else if (b.mode === 'train') {
      b.phase = u < 0.15 ? 'departing' : u > 0.85 ? 'arriving' : 'cruising';
      wz = RAIL_TRACK_Z;
      yaw = dir === 1 ? 0 : Math.PI;
      this.currentSpeedKmh = Math.round(Math.sin(u * Math.PI) * 165);
      this.audio.tickTrainChug(dt, u > 0.04 && u < 0.96);
    } else {
      b.phase = u < 0.15 ? 'departing' : u > 0.85 ? 'arriving' : 'cruising';
      const hwySin = Math.sin(u * Math.PI);
      wz = THREE.MathUtils.lerp(b.startCraftZ, 18, Math.min(1, hwySin * 2.2));
      if (u > 0.78) {
        const pullT = (u - 0.78) / 0.22;
        wz = THREE.MathUtils.lerp(18, b.destCraftZ, pullT);
      }
      yaw = dir === 1 ? 0 : Math.PI;
      this.currentSpeedKmh = Math.round(Math.sin(u * Math.PI) * 98);
    }

    b.craft.group.position.set(wx, wy, wz);
    b.craft.group.rotation.set(0, yaw, pitch);
    this.footX = wx;
    this.footZ = wz;

    // Stream destination chunks proactively along path!
    const npcCull = Math.min(WORLD_CONFIG.npcActiveRadius, this.renderTiers.tier3DynamicActor);
    this.indiaStatesRefs?.updateStreaming(wx, wz, dt, this.elapsedClock, this.timeOfDay, this.currentSpeedKmh / 3.6, npcCull);
    this.refreshCombinedObstacles();

    this.travelActionPrompt = {
      kind: 'in_transit',
      label: `${b.phase === 'departing' ? 'Departing' : b.phase === 'arriving' ? 'Approaching' : 'En Route'} → ${b.destStateName}`,
      detail: `${Math.round(u * 100)}% · ${b.destTerminalName}`,
      ticketId: tkt.id,
      canWaitClock: false,
    };

    if (u >= 1) {
      b.phase = 'arrived';
      b.craft.group.position.set(b.destCraftX, 0, b.destCraftZ);
      b.craft.group.rotation.set(0, b.destCraftYaw, 0);
      b.craft.setDoorOpenFraction(1);
      b.craft.exteriorRoofGroup.visible = false;
      tkt.status = 'arrived';
      this.parkedCraftTerminalId = tkt.destTerminalId;
      this.parkedCraftMode = b.mode;
      this.currentSpeedKmh = 0;
      this.currentAltitudeM = 0;
      this.audio.playDoorOpen();
      this.audio.playPhonePing();
      this.spawnPopup(`Arrived at ${b.destTerminalName}! Press E to stand & walk out`, b.destCraftX, 3.2, b.destCraftZ, '#4ade80');
      this.saveTravelState();
      this.emitSnapshot();
    }
  }

  private updateTravelSystem(dt: number): void {
    if (this.boardedTransit) {
      if (this.lastVisibleRoofTerminal) {
        this.lastVisibleRoofTerminal.roofGroup.visible = true;
        this.lastVisibleRoofTerminal = null;
      }
      return;
    }

    const focus = this.getPlayerFocus();
    let curTerm: WalkableTerminalRef | null = null;
    let nearestTerm: WalkableTerminalRef | null = null;
    let nearestDist = 145;

    for (let i = 0; i < this.travelTerminals.length; i++) {
      const t = this.travelTerminals[i];
      const dist = Math.hypot(t.cx - focus.x, t.cz - focus.z);
      if (dist < nearestDist) {
        nearestDist = dist;
        nearestTerm = t;
      }
      if (this.playerMode === 'on_foot' && !this.insideBuilding) {
        const dx = this.footX - t.cx;
        const dz = this.footZ - t.cz;
        const c = Math.cos(t.yaw);
        const s = Math.sin(t.yaw);
        const lx = dx * c - dz * s;
        const lz = dx * s + dz * c;
        if (Math.abs(lx) <= t.halfW - 0.1 && Math.abs(lz) <= t.halfD - 0.1) {
          curTerm = t;
        }
      }

      // Animate staff officer behind Check-In desk
      if (t.officerRig && dist < 32) {
        const lookYaw = Math.atan2(focus.x - t.officerWorldX, focus.z - t.officerWorldZ) - t.yaw;
        t.officerRig.root.rotation.y = lookYaw;
        t.officerRig.rightArm.rotation.x = Math.sin(this.elapsedClock * 2.2 + i) * 0.14 - 0.25;
      }
    }

    this.insideTerminal = curTerm;
    if (this.lastVisibleRoofTerminal && this.lastVisibleRoofTerminal !== curTerm) {
      this.lastVisibleRoofTerminal.roofGroup.visible = true;
      this.lastVisibleRoofTerminal = null;
    }
    if (curTerm) {
      curTerm.roofGroup.visible = !this.isChaseCamera();
      this.lastVisibleRoofTerminal = curTerm;
      if (!this.insideShop) {
        this.shopInteriorLight.position.copy(curTerm.interiorLightPos);
        this.shopInteriorLight.intensity = 3.2;
      }
    }

    const activeTicket =
      this.tickets.find((t) => t.id === this.activeTicketId && t.status !== 'completed') ??
      this.tickets.find((t) => t.status !== 'completed') ??
      null;

    // Manage single pooled parked craft at nearest terminal (zero excess GPU/RAM footprint!)
    if (nearestTerm && !this.insideBuilding) {
      const craftMode: TravelMode =
        nearestTerm.kind === 'airport' ? 'flight' : nearestTerm.kind === 'station' ? 'train' : 'bus';
      if (this.parkedCraftTerminalId !== nearestTerm.id || this.parkedCraftMode !== craftMode) {
        if (this.parkedCraft) {
          this.scene.remove(this.parkedCraft.group);
          this.parkedCraft.dispose();
          this.parkedCraft = null;
        }
        const accent = craftMode === 'flight' ? 0x0284c7 : craftMode === 'train' ? 0x0f766e : 0xb45309;
        const craft = createBoardableTransitCraft(craftMode, accent);
        craft.group.position.set(nearestTerm.craftDockX, 0, nearestTerm.craftDockZ);
        craft.group.rotation.set(0, nearestTerm.craftDockYaw, 0);
        this.scene.add(craft.group);
        this.parkedCraft = craft;
        this.parkedCraftTerminalId = nearestTerm.id;
        this.parkedCraftMode = craftMode;
      }
      if (this.parkedCraft) {
        const isCheckedInHere = Boolean(
          activeTicket &&
            activeTicket.originTerminalId === nearestTerm.id &&
            activeTicket.status === 'checked_in',
        );
        this.parkedCraft.setDoorOpenFraction(isCheckedInHere ? 1 : 0.22);
        this.parkedCraft.setHighlightedSeat(isCheckedInHere && activeTicket ? activeTicket.seatNumber : null);
        this.parkedCraft.exteriorRoofGroup.visible = true;
        this.parkedCraft.updateVisuals(dt, 0, this.elapsedClock);
      }
    } else if (this.parkedCraft) {
      this.scene.remove(this.parkedCraft.group);
      this.parkedCraft.dispose();
      this.parkedCraft = null;
      this.parkedCraftTerminalId = null;
      this.parkedCraftMode = null;
    }

    // Compute interactive prompts inside terminal & at boarding ramp
    this.travelActionPrompt = null;
    if (this.playerMode !== 'on_foot' || this.insideBuilding) return;

    if (curTerm) {
      const distCheckIn = Math.hypot(this.footX - curTerm.checkInWorldX, this.footZ - curTerm.checkInWorldZ);
      const distLounge = Math.hypot(this.footX - curTerm.loungeWorldX, this.footZ - curTerm.loungeWorldZ);
      const matchingBooked = this.tickets.find(
        (t) => t.originTerminalId === curTerm.id && t.status === 'booked',
      );
      const matchingCheckedIn = this.tickets.find(
        (t) => t.originTerminalId === curTerm.id && t.status === 'checked_in',
      );

      if (distCheckIn < 3.4) {
        if (matchingBooked) {
          this.travelActionPrompt = {
            kind: 'checkin',
            label: `Verify Ticket & Check In [E]`,
            detail: `${matchingBooked.pnr} · ${matchingBooked.gateOrPlatform} · Seat ${matchingBooked.seatNumber}`,
            terminalId: curTerm.id,
            ticketId: matchingBooked.id,
            canWaitClock: false,
          };
          return;
        }
        if (matchingCheckedIn) {
          this.travelActionPrompt = {
            kind: 'checkin',
            label: `Checked In · Go to ${matchingCheckedIn.gateOrPlatform}`,
            detail: `Walk out rear boarding door to Seat ${matchingCheckedIn.seatNumber}`,
            terminalId: curTerm.id,
            ticketId: matchingCheckedIn.id,
            canWaitClock: false,
          };
          return;
        }
      }

      if (distLounge < 3.4 && activeTicket && activeTicket.originTerminalId === curTerm.id) {
        const nowAbs = toAbsoluteGameMinutes(this.gameDay, this.timeOfDay);
        if (activeTicket.departureAbsMin > nowAbs + 1) {
          this.travelActionPrompt = {
            kind: 'wait_lounge',
            label: `Lounge Bench · Departs ${activeTicket.departureTimeLabel}`,
            detail: `${activeTicket.departureDateLabel} · Press T or Wait`,
            terminalId: curTerm.id,
            ticketId: activeTicket.id,
            canWaitClock: true,
          };
          return;
        }
      }
    }

    // Check ramp / door boarding onto docked craft
    if (
      this.parkedCraft &&
      nearestTerm &&
      activeTicket &&
      activeTicket.originTerminalId === nearestTerm.id &&
      activeTicket.status === 'checked_in'
    ) {
      this.parkedCraft.localToWorld(
        this.parkedCraft.rampExitLocalX,
        0,
        this.parkedCraft.rampExitLocalZ + 0.5,
        _vec3A,
      );
      const distRamp = Math.hypot(this.footX - _vec3A.x, this.footZ - _vec3A.z);
      if (distRamp < 1.35) {
        this.boardDockedCraft(activeTicket.id);
        return;
      }
      if (distRamp < 3.4) {
        const noun =
          activeTicket.mode === 'flight' ? 'Airplane' : activeTicket.mode === 'train' ? 'Express Coach' : 'AC Bus';
        this.travelActionPrompt = {
          kind: 'board',
          label: `Board ${noun} [E]`,
          detail: `Seat ${activeTicket.seatNumber} · ${activeTicket.pnr}`,
          terminalId: nearestTerm.id,
          ticketId: activeTicket.id,
          canWaitClock: false,
        };
      }
    }
  }

  private updateFlight(_dt: number): void {
    // Superseded by physical boardableTransit travel loop
  }

  // REAL-WORLD PHYSICS + UNSTUCK RECOVERY: Never penetrates buildings/people, and ALWAYS recovers if blocked!
  private updateBookedRide(dt: number): void {
    const ride = this.bookedRide;
    if (!ride) return;
    const v = ride.vehicle;
    const isApproaching = ride.phase === 'approaching';
    const isDriving = ride.phase === 'driving';
    if (!isApproaching && !isDriving) return;

    const targetX = isDriving ? ride.destX : ride.pickupX;
    const targetZ = isDriving ? ride.destZ : ride.pickupZ;
    const arriveDist = isDriving ? 11.5 : 5.2;
    const dx = targetX - v.x;
    const dz = targetZ - v.z;
    const dist = Math.hypot(dx, dz);

    if (dist < arriveDist) {
      v.speed = 0;
      ride.stuckTimer = 0;
      ride.reverseTimer = 0;
      if (isApproaching) {
        ride.phase = 'waiting';
        this.audio.playPhonePing();
        this.spawnPopup(`${ride.driverName} arrived! Press E to sit`, v.x, 3.0, v.z, '#4ade80');
      } else {
        this.currentSpeedKmh = 0;
        this.spawnPopup(`Arrived at ${ride.destName}! Press E to exit`, v.x, 3.2, v.z, '#4ade80');
      }
      return;
    }

    // Track real movement to detect if stuck against a wall, car, or pedestrian!
    const moved = Math.hypot(v.x - ride.lastX, v.z - ride.lastZ);
    if (moved < Math.max(0.28, 1.4 * dt)) {
      ride.stuckTimer += dt;
    } else {
      ride.stuckTimer = Math.max(0, ride.stuckTimer - dt * 1.8);
    }
    ride.lastX = v.x;
    ride.lastZ = v.z;

    // Trigger reverse-and-turn unstuck recovery if stopped for > 1.25s!
    if (ride.stuckTimer > 1.25 && ride.reverseTimer <= 0) {
      ride.reverseTimer = 1.05;
      ride.stuckTimer = 0;
      ride.escapeSign = ride.escapeSign === 1 ? -1 : 1;
      ride.recoveredCount += 1;
      ride.yieldTimer = 0;
      // After repeated stuck events (e.g. tight alley), gently hop onto open road lane toward destination!
      if (ride.recoveredCount >= 3) {
        const laneAngle = Math.atan2(dx, dz);
        const hop = Math.min(dist * 0.45, 16);
        const hx = v.x + Math.sin(laneAngle) * hop;
        const hz = v.z + Math.cos(laneAngle) * hop + (ride.escapeSign * 4);
        const safe = this.resolveCollisions(hx, hz, v.radius);
        v.x = safe.x;
        v.z = safe.z;
        this.spawnPopup(`${ride.driverName} rerouted around traffic!`, v.x, 3.0, v.z, '#f59e0b');
      }
    }

    const baseAngle = Math.atan2(dx, dz);
    let steerAngle = baseAngle;

    if (ride.reverseTimer > 0) {
      ride.reverseTimer = Math.max(0, ride.reverseTimer - dt);
      steerAngle = baseAngle + ride.escapeSign * Math.PI * 0.62;
      const revSpd = 12.5;
      const fwdX = Math.sin(steerAngle);
      const fwdZ = Math.cos(steerAngle);
      const res = this.resolveCollisions(v.x + fwdX * revSpd * dt, v.z + fwdZ * revSpd * dt, v.radius);
      v.x = res.x;
      v.z = res.z;
      v.speed = revSpd;
      const deltaYaw = Math.atan2(Math.sin(steerAngle - v.yaw), Math.cos(steerAngle - v.yaw));
      v.yaw += deltaYaw * Math.min(1, dt * 8.0);
      v.wheelSpin += (v.speed * dt) / 0.36;
      for (const w of v.wheels) w.rotation.x = v.wheelSpin;
      v.root.position.set(v.x, 0.125, v.z);
      v.root.rotation.y = v.yaw;
      if (isDriving) this.currentSpeedKmh = Math.round(v.speed * 3.6);
      return;
    }

    const lookDist = v.radius + 8.5;
    const isBlockedByBuilding = (ang: number): boolean => {
      const px = v.x + Math.sin(ang) * lookDist;
      const pz = v.z + Math.cos(ang) * lookDist;
      const testList = (boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>) => {
        for (const b of boxes) {
          const cx = THREE.MathUtils.clamp(px, b.minX, b.maxX);
          const cz = THREE.MathUtils.clamp(pz, b.minZ, b.maxZ);
          const dSq = (px - cx) * (px - cx) + (pz - cz) * (pz - cz);
          if (dSq < (v.radius + 1.0) * (v.radius + 1.0)) return true;
        }
        return false;
      };
      if (this.cityRefs && testList(this.cityRefs.obstacleBoxes)) return true;
      if (this.indiaStatesRefs && testList(this.indiaStatesRefs.obstacleBoxes)) return true;
      return false;
    };

    if (isBlockedByBuilding(baseAngle)) {
      const candidates = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35, Math.PI * 0.55, -Math.PI * 0.55, Math.PI * 0.85, -Math.PI * 0.85];
      for (const off of candidates) {
        if (!isBlockedByBuilding(baseAngle + off * ride.escapeSign)) {
          steerAngle = baseAngle + off * ride.escapeSign;
          break;
        }
      }
    }

    const fwdX = Math.sin(steerAngle);
    const fwdZ = Math.cos(steerAngle);

    // Yield for pedestrians & vehicles ahead, BUT after 1.6s smoothly steer around them instead of stopping forever!
    let yieldStop = false;
    for (const p of this.pedestrians) {
      const pdx = p.x - v.x;
      const pdz = p.z - v.z;
      const ahead = pdx * fwdX + pdz * fwdZ;
      const side = Math.abs(pdx * fwdZ - pdz * fwdX);
      if (ahead > 0.2 && ahead < v.radius + 5.5 && side < v.radius + 1.35) {
        yieldStop = true;
        break;
      }
    }
    if (!yieldStop) {
      for (const other of this.vehicles) {
        if (other === v || other.y > 1.5) continue;
        const odx = other.x - v.x;
        const odz = other.z - v.z;
        const ahead = odx * fwdX + odz * fwdZ;
        const side = Math.abs(odx * fwdZ - odz * fwdX);
        if (ahead > 0.4 && ahead < v.radius + other.radius + 3.0 && side < v.radius + other.radius + 0.7) {
          yieldStop = true;
          break;
        }
      }
    }

    if (yieldStop) {
      ride.yieldTimer += dt;
      if (ride.yieldTimer > 1.55) {
        // Bypass smoothly to the side!
        yieldStop = false;
        steerAngle = baseAngle + ride.escapeSign * 0.78;
      }
    } else {
      ride.yieldTimer = 0;
    }

    const bFwdX = Math.sin(steerAngle);
    const bFwdZ = Math.cos(steerAngle);
    const maxCruise = ride.isInterstate && dist > 350 ? 220 : ride.kind === 'sawari' ? 68 : isDriving ? 26 : 20;
    const targetSpd = yieldStop ? 0 : Math.min(maxCruise, Math.max(7.0, dist * 0.6));
    v.speed = THREE.MathUtils.damp(v.speed, targetSpd, 7.5, dt);

    const candX = v.x + bFwdX * v.speed * dt;
    const candZ = v.z + bFwdZ * v.speed * dt;

    // On interstate express highway stretches, smoothly follow Z corridor toward destination state
    const resolved = ride.isInterstate && dist > 420
      ? { x: candX, z: THREE.MathUtils.damp(v.z, 18, 2.2, dt), hit: false }
      : this.resolveCollisions(candX, candZ, v.radius);
    v.x = resolved.x;
    v.z = resolved.z;

    // Gently push pedestrians clear (zero penetration!)
    for (const p of this.pedestrians) {
      const pdx = p.x - v.x;
      const pdz = p.z - v.z;
      const minD = v.radius + 0.7;
      const dSq = pdx * pdx + pdz * pdz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        p.x = v.x + (pdx / d) * minD;
        p.z = v.z + (pdz / d) * minD;
        p.rig.root.position.set(p.x, 0.04, p.z);
        v.speed *= 0.45;
      }
    }

    const deltaYaw = Math.atan2(Math.sin(steerAngle - v.yaw), Math.cos(steerAngle - v.yaw));
    v.yaw += deltaYaw * Math.min(1, dt * 6.5);
    v.wheelSpin += (v.speed * dt) / 0.36;
    for (const w of v.wheels) w.rotation.x = v.wheelSpin;
    v.root.position.set(v.x, 0.125, v.z);
    v.root.rotation.y = v.yaw;
    if (isDriving) {
      this.currentSpeedKmh = Math.round(v.speed * 3.6);
    }
  }

  private updateAirplanesAndSports(dt: number): void {
    if (!this.cityRefs) return;
    // Cruising commercial jets circling Srinagar & Jammu Airports!
    for (const jet of this.cityRefs.airplanes) {
      jet.angle += jet.speed * dt;
      const nx = jet.cx + Math.cos(jet.angle) * jet.radius;
      const nz = jet.cz + Math.sin(jet.angle) * jet.radius;
      const dx = nx - jet.group.position.x;
      const dz = nz - jet.group.position.z;
      jet.group.position.set(nx, jet.alt + Math.sin(this.elapsedClock * 0.5) * 3.5, nz);
      jet.group.rotation.y = Math.atan2(-dz, dx);
      jet.group.rotation.x = -0.14;
    }
    // Live athletes playing Football, Basketball & Tennis in Sports Club!
    for (const sp of this.cityRefs.sportsPlayers) {
      const offset = Math.sin(this.elapsedClock * sp.speed + sp.phase) * sp.amp;
      if (sp.moveAxis === 'x') {
        sp.group.position.x = sp.baseX + offset;
      } else {
        sp.group.position.z = sp.baseZ + offset;
      }
      sp.group.position.y = Math.abs(Math.sin(this.elapsedClock * sp.speed * 2.2 + sp.phase)) * 0.25;
    }
    if (this.cityRefs.sportsBall) {
      this.cityRefs.sportsBall.position.x = (this.layout.sportsClub.cx - 26) + Math.sin(this.elapsedClock * 1.4) * 18;
      this.cityRefs.sportsBall.position.z = (this.layout.sportsClub.cz + 10) + Math.cos(this.elapsedClock * 2.1) * 10;
      this.cityRefs.sportsBall.position.y = 0.4 + Math.abs(Math.sin(this.elapsedClock * 4.5)) * 1.2;
    }
  }

  // Phone App: Real live PNG screenshot capture from the WebGL canvas!
  public captureScreenshot(): string | null {
    try {
      this.audio.unlock();
      this.audio.playCameraShutter();
      this.renderer.render(this.scene, this.camera);
      return this.renderer.domElement.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  // Phone / Bank App: Deposit & Withdraw ₹
  private recordBankTxn(label: string, amount: number): void {
    this.bankBalance = Math.max(0, this.bankBalance + amount);
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    this.bankTransactions.unshift({
      id: this.bankTxnCounter++,
      label,
      amount,
      time: `${hh}:${mm}`,
    });
    if (this.bankTransactions.length > 10) this.bankTransactions.pop();
  }

  public bankDeposit(amount: number): void {
    this.audio.playPhonePing();
    this.recordBankTxn('Cash Deposit', Math.abs(Math.round(amount)));
    this.emitSnapshot();
  }

  public bankWithdraw(amount: number, label = 'Cash Withdrawal'): void {
    const amt = Math.min(this.bankBalance, Math.abs(Math.round(amount)));
    if (amt <= 0) return;
    this.audio.playPhonePing();
    this.recordBankTxn(label, -amt);
    this.emitSnapshot();
  }

  // =========================================================================
  // 3D KASHMIR–JAMMU EXPRESS TRAIN (Multi-carriage, 5.5 min journey!)
  // =========================================================================
  private buildExpressTrain(): void {
    const tg = new THREE.Group();
    // Real 3D Indian Railways / Vande Bharat Train models
    const trainModelFiles = [
      'pf_beijing-subway-train-car-dfc958.glb',
      'pf_berlin-s-bahn-train-4a453a.glb',
      'pf_berlin-s-bahn-train-4a453a.glb',
      'pf_berlin-s-bahn-train-4a453a.glb',
      'pf_brake-coach-f83456.glb',
    ];
    const carLen = 18.8;
    const gap = 0.6;
    for (let i = 0; i < trainModelFiles.length; i++) {
      const fileName = trainModelFiles[i];
      const coachRig = modelAssetCache.cloneVehicleRigByFileName(fileName);
      const ox = (2 - i) * (carLen + gap);
      coachRig.root.position.set(ox, 0, 0);
      tg.add(coachRig.root);
    }
    tg.position.set(this.trainX, 0.2, RAIL_TRACK_Z);
    this.trainGroup = tg;
    this.scene.add(tg);
  }

  private updateExpressTrain(dt: number): void {
    if (!this.trainGroup) return;
    const totalDist = NATIONAL_RAIL_END_X - NATIONAL_RAIL_START_X;
    const speed = 280; // High-speed national corridor express across all 28 States & 8 UTs!
    if (this.trainDwell > 0) {
      this.trainDwell = Math.max(0, this.trainDwell - dt);
      if (this.trainDwell === 0 && this.trainRiding) {
        this.audio.playTrainHorn();
      }
    } else {
      this.trainX += this.trainDir * speed * dt;
      if (this.trainX >= NATIONAL_RAIL_END_X) {
        this.trainX = NATIONAL_RAIL_END_X;
        this.trainDir = -1;
        this.trainDwell = TRAIN_DWELL_SECONDS;
        if (this.trainRiding) this.audio.playTrainHorn();
      } else if (this.trainX <= NATIONAL_RAIL_START_X) {
        this.trainX = NATIONAL_RAIL_START_X;
        this.trainDir = 1;
        this.trainDwell = TRAIN_DWELL_SECONDS;
        if (this.trainRiding) this.audio.playTrainHorn();
      }
    }
    this.trainProgress = THREE.MathUtils.clamp((this.trainX - NATIONAL_RAIL_START_X) / totalDist, 0, 1);
    this.trainGroup.position.set(this.trainX, 0.2, RAIL_TRACK_Z);
    this.trainGroup.rotation.y = this.trainDir === 1 ? 0 : Math.PI;
  }

  private updateAmusementPark(dt: number): void {
    if (!this.cityRefs) return;
    const am = this.cityRefs.amusement;
    this.ferrisAngle += dt * 0.28;
    am.ferrisWheel.rotation.z = this.ferrisAngle;
    for (const g of am.ferrisGondolas) {
      g.rotation.z = -this.ferrisAngle; // keep gondolas upright!
    }
    this.carouselAngle += dt * 0.72;
    am.carousel.rotation.y = this.carouselAngle;
    const dropH = 18 + Math.sin(this.elapsedClock * 0.65) * 14;
    am.dropCarriage.position.y = dropH;
  }

  private updatePetsAndBirds(dt: number): void {
    if (!this.cityRefs) return;
    const focus = this.getPlayerFocus();
    const maxPetSq = 100 * 100;
    const maxBirdSq = 170 * 170;
    for (const p of this.cityRefs.pets) {
      const dSq = (p.x - focus.x) * (p.x - focus.x) + (p.z - focus.z) * (p.z - focus.z);
      if (dSq > maxPetSq) {
        p.group.visible = false;
        continue;
      }
      p.group.visible = true;
      p.turnTimer -= dt;
      if (p.turnTimer <= 0) {
        p.turnTimer = 1.6 + Math.random() * 2.4;
        const ang = Math.random() * Math.PI * 2;
        const spd = 1.2 + Math.random() * 1.6;
        p.vx = Math.cos(ang) * spd;
        p.vz = Math.sin(ang) * spd;
      }
      p.x += p.vx * dt;
      p.z += p.vz * dt;
      const dist = Math.hypot(p.x - p.cx, p.z - p.cz);
      if (dist > p.radius) {
        p.vx *= -1;
        p.vz *= -1;
      }
      p.phase += dt * 7;
      p.group.position.set(p.x, Math.abs(Math.sin(p.phase)) * 0.08, p.z);
      p.group.rotation.y = Math.atan2(p.vx, p.vz);
    }
    for (const b of this.cityRefs.birds) {
      const dSq = (b.cx - focus.x) * (b.cx - focus.x) + (b.cz - focus.z) * (b.cz - focus.z);
      if (dSq > maxBirdSq) {
        b.group.visible = false;
        continue;
      }
      b.group.visible = true;
      b.angle += b.speed * dt;
      b.flapPhase += dt * 11;
      const nx = b.cx + Math.cos(b.angle) * b.radius;
      const nz = b.cz + Math.sin(b.angle) * b.radius;
      const flap = Math.sin(b.flapPhase) * 0.55;
      b.wingL.rotation.z = flap;
      b.wingR.rotation.z = -flap;
      b.group.rotation.y = Math.atan2(nx - b.group.position.x, nz - b.group.position.z);
      b.group.position.set(nx, b.alt + Math.sin(b.flapPhase * 0.25) * 1.4, nz);
    }
  }

  private updatePrayerAmbience(): void {
    if (this.phase !== 'playing') {
      if (this.currentPrayerKind !== 'none') {
        this.currentPrayerKind = 'none';
        this.currentPrayerLabel = '';
        this.audio.setPrayerAmbient('none');
      }
      return;
    }
    let nextKind: PrayerKind = 'none';
    let nextLabel = '';
    if (this.insideBuilding) {
      const k = this.insideBuilding.kind;
      if (k === 'temple') {
        nextKind = 'bhajan';
        nextLabel = 'Temple Bhajan';
      } else if (k === 'mosque') {
        nextKind = 'azan';
        nextLabel = 'Mosque Prayer';
      } else if (k === 'church') {
        nextKind = 'hymn';
        nextLabel = 'Church Hymn';
      } else if (k === 'gurudwara') {
        nextKind = 'kirtan';
        nextLabel = 'Gurudwara Kirtan';
      }
    } else if (!this.trainRiding) {
      const focus = this.getPlayerFocus();
      for (const site of this.layout.religiousSites) {
        if (Math.hypot(site.x - focus.x, site.z - focus.z) < 28) {
          nextKind = site.prayerKind;
          nextLabel = site.prayerLabel;
          break;
        }
      }
    }
    if (nextKind !== this.currentPrayerKind) {
      this.currentPrayerKind = nextKind;
      this.currentPrayerLabel = nextLabel;
      this.audio.setPrayerAmbient(nextKind);
    }
  }

  private updateWaterAndBoats(dt: number): void {
    this.textures.waterMap.offset.x = (this.textures.waterMap.offset.x + dt * 0.022) % 1;
    this.textures.waterMap.offset.y = (this.textures.waterMap.offset.y + dt * 0.01) % 1;
    if (!this.cityRefs) return;
    for (const boat of this.cityRefs.bobbingBoats) {
      boat.phase += dt * 1.35;
      boat.group.position.y = boat.baseY + Math.sin(boat.phase) * 0.08;
      boat.group.rotation.z = Math.sin(boat.phase * 0.7) * 0.03;
    }
  }

  private updateFallingSnow(dt: number, cx: number, cz: number): void {
    const pos = this.flakePositions;
    for (let i = 0; i < MAX_FLAKES; i++) {
      const idx = i * 3;
      pos[idx] += Math.sin(this.elapsedClock * 0.7 + i) * 0.55 * dt;
      pos[idx + 1] -= this.flakeSpeeds[i] * dt;
      pos[idx + 2] += 0.35 * dt;
      if (pos[idx + 1] < 0) {
        pos[idx + 1] = 28;
        pos[idx] = cx + (Math.random() - 0.5) * 85;
        pos[idx + 2] = cz + (Math.random() - 0.5) * 85;
      }
    }
    (this.flakePoints.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
  }

  private spawnSpray(x: number, y: number, z: number, vx: number, vy: number, vz: number, gold: boolean): void {
    const p = this.sprayParticles[this.sprayCursor];
    this.sprayCursor = (this.sprayCursor + 1) % MAX_SPRAY;
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = vx; p.vy = vy; p.vz = vz;
    p.maxLife = gold ? 0.85 : 0.48 + Math.random() * 0.25;
    p.life = p.maxLife;
    p.size = gold ? 1.2 : 0.78 + Math.random() * 0.82;
    p.gold = gold;
  }

  private updateSpray(dt: number): void {
    let dirty = false;
    let colorDirty = false;
    for (let i = 0; i < MAX_SPRAY; i++) {
      const p = this.sprayParticles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -500, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.sprayMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      p.vy -= 14.5 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < 0.14) {
        p.y = 0.14;
        p.vy *= -0.2;
      }
      const s = p.size * (p.life / p.maxLife);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.rotation.set(p.life * 5, p.life * 3, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      this.sprayMesh.setMatrixAt(i, _dummy.matrix);
      _colorTmp.setHex(p.gold ? 0xffcf59 : 0xf4f9ff);
      this.sprayMesh.setColorAt(i, _colorTmp);
      colorDirty = true;
    }
    if (dirty) this.sprayMesh.instanceMatrix.needsUpdate = true;
    if (colorDirty && this.sprayMesh.instanceColor) this.sprayMesh.instanceColor.needsUpdate = true;
  }

  private spawnSmoke(x: number, y: number, z: number, size: number, life: number, dark = false): void {
    const poolLen = this.smokeParticles.length;
    if (poolLen === 0) return;
    const idx = this.smokeCursor % poolLen;
    const p = this.smokeParticles[idx];
    this.smokeCursor = (idx + 1) % poolLen;
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = (Math.random() - 0.5) * 0.45 + 0.18;
    p.vy = dark ? 1.55 + Math.random() * 0.65 : 1.15 + Math.random() * 0.55;
    p.vz = (Math.random() - 0.5) * 0.45;
    p.maxLife = life;
    p.life = life;
    p.size = size;
    p.dark = dark;
    const sMat = this.smokeMats[idx];
    if (dark) {
      sMat.color.setRGB(0.42, 0.45, 0.49);
    } else {
      sMat.color.setRGB(0.88, 0.90, 0.93);
    }
    const sp = this.smokeSprites[idx];
    sp.position.set(x, y, z);
    sp.scale.setScalar(Math.max(0.05, size * 0.55));
    sMat.opacity = dark ? 0.52 : 0.36;
    sp.visible = true;
  }

  private updateSmoke(dt: number): void {
    if (this.cityRefs && this.cityRefs.chimneyTips.length > 0 && Math.random() < dt * 4) {
      const tip = this.cityRefs.chimneyTips[Math.floor(Math.random() * this.cityRefs.chimneyTips.length)];
      this.spawnSmoke(tip.x, tip.y, tip.z, 1.05, 2.8 + Math.random() * 0.9, false);
    }
    const poolLen = this.smokeParticles.length;
    for (let i = 0; i < poolLen; i++) {
      const p = this.smokeParticles[i];
      if (!p.active) continue;
      const sp = this.smokeSprites[i];
      const sMat = this.smokeMats[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        sp.visible = false;
        sMat.opacity = 0;
        continue;
      }
      const prog = 1 - p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const grow = 0.55 + prog * 1.65;
      const baseOp = p.dark ? 0.52 : 0.36;
      sp.position.set(p.x, p.y, p.z);
      sp.scale.setScalar(Math.max(0.05, p.size * grow));
      sMat.opacity = baseOp * (1 - prog);
    }
  }

  private updateBells(dt: number): void {
    for (const b of this.bells) {
      if (b.collected) continue;
      b.phase += dt * 2.4;
      b.group.position.y = b.baseY + Math.sin(b.phase) * 0.22;
      b.group.rotation.y += dt * 1.7;
    }
  }

  private completeShift(fromTimer: boolean): void {
    this.phase = 'victory';
    this.audio.updateContinuous(false, 0, 0, false);
    this.audio.playVictoryFanfare();

    const pct = this.getClearedPct();
    this.spotlessBonus = pct >= 95;
    this.spotlessAwarded = true;
    const speedBonus = fromTimer ? 0 : Math.round(this.timeLeft * 2.0);
    const shiftBonus = this.layout.shiftBonusBase + (this.spotlessBonus ? 120 : 0);
    this.lastShiftBonus = shiftBonus;
    this.lastSpeedBonus = speedBonus;
    this.save.coins += shiftBonus + speedBonus;
    this.shiftCoins += shiftBonus + speedBonus;
    this.score += (shiftBonus + speedBonus) * 10;

    if (this.score > this.save.bestScore) this.save.bestScore = this.score;
    if (this.layout.stage + 1 > this.save.highestStage) this.save.highestStage = this.layout.stage + 1;
    persistSaveData(this.save);
    this.emitSnapshot();
  }

  private spawnPopup(text: string, wx: number, wy: number, wz: number, color: string): void {
    this.popups.push({ id: this.popupIdCounter++, text, wx, wy, wz, color, age: 0, duration: 1.1 });
    if (this.popups.length > 8) this.popups.shift();
  }

  private updatePopups(dt: number): void {
    for (let i = this.popups.length - 1; i >= 0; i--) {
      this.popups[i].age += dt;
      this.popups[i].wy += dt * 1.4;
      if (this.popups[i].age >= this.popups[i].duration) this.popups.splice(i, 1);
    }
  }

  private projectPopups(): ScorePopup[] {
    if (this.insideBuilding) return [];
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    return this.popups
      .map((p) => {
        _vec3B.set(p.wx, p.wy, p.wz).project(this.camera);
        if (_vec3B.z > 1) return null;
        return {
          id: p.id,
          text: p.text,
          x: (_vec3B.x * 0.5 + 0.5) * w,
          y: (-_vec3B.y * 0.5 + 0.5) * h,
          color: p.color,
          life: Math.max(0, 1 - p.age / p.duration),
        };
      })
      .filter((x): x is ScorePopup => x !== null);
  }

  private getClearedPct(): number {
    if (this.snowTiles.length === 0) return 0;
    return Math.min(100, Math.round((this.clearedTileCount / this.snowTiles.length) * 100));
  }

  // Public UI controls
  public startGame(): void {
    this.audio.unlock();
    this.score = 0;
    // Avoid synchronous double-rebuild freeze when clicking Play if the world is already built
    if (!this.cityRefs || this.layout.stage !== this.save.highestStage) {
      this.loadStage(this.save.highestStage, true);
    } else {
      this.timeLeft = this.layout.timeTotal;
      this.shiftCoins = 0;
      this.comboStreak = 0;
      this.comboTimer = 0;
      this.lastComboMult = 1;
      this.maxComboThisShift = 1;
      this.popups = [];
      this.phase = 'playing';
    }
    modelAssetCache.setLiveGameplay(true);
    // Start inside the player's own fully furnished home!
    this.respawnAtHome();
  }

  public startNextStage(): void {
    this.audio.unlock();
    this.loadStage(this.layout.stage + 1, true);
  }

  public restartStage(): void {
    this.audio.unlock();
    this.loadStage(this.layout.stage, true);
  }

  private isOnRealSnow(x: number, z: number): boolean {
    if (this.insideBuilding) return false;
    if (this.lastSnowFactor <= 0.28) return false;
    // Only snowy northern regions actually carry snow ground cover (not southern grass/sand)
    if (this.currentStateId !== 'jk' && this.currentStateId !== 'la' && this.lastSnowFactor < 0.65) return false;
    if (Math.abs(z) <= 10.2) return false; // Asphalt road & curbs
    if (this.isOnRoadOrRunway(x, z)) return false;
    if (this.isOnOffshoreIsland(x, z).onIsland) return false;
    if (this.isInRealWater(x, z)) return false;
    if (Math.abs(x - 220) < 18 && Math.abs(z - (WORLD_CONFIG.oceanStartZ - 42)) < 18) return false;
    return true;
  }

  public setHandAction(action: 'none' | 'pickup' | 'curls' | 'pushups' | 'jacks' | 'stretch' | 'wave' | 'clap'): void {
    if (this.playerMode !== 'on_foot') return;
    if (action === 'pickup') {
      if (this.nearRemote) {
        this.holdingRemote = true;
        if (this.insideBuilding) {
          this.activeInterior?.remoteMeshes?.forEach((m) => {
            m.visible = false;
          });
        } else {
          this.mansionEstate?.remoteMeshes.forEach((m) => {
            m.visible = false;
          });
        }
        this.audio.playPhonePing();
        this.spawnPopup(
          'Picked up Airtel DTH Remote',
          this.insideBuilding ? this.interiorPlayerX : this.footX,
          (this.insideBuilding ? INTERIOR_ORIGIN_Y + this.interiorPlayerY : this.footBody.y) + 2.2,
          this.insideBuilding ? this.interiorPlayerZ : this.footZ,
          '#38bdf8',
        );
        if (!this.tvPoweredOn) this.toggleSmartTvPower();
        this.setSmartTvOpen(true);
        return;
      }
      const target = this.nearbyItem ?? this.worldItemSys.findNearestPickupable(this.footX, this.footBody.y, this.footZ, 2.35);
      if (!target) {
        this.spawnPopup('Walk close to an item or shelf to pick up', this.footX, 2.1, this.footZ, '#cbd5e1');
        return;
      }
      this.pendingPickupItem = target;
      const dx = target.x - this.footX;
      const dz = target.z - this.footZ;
      if (Math.hypot(dx, dz) > 0.15) {
        this.footYaw = Math.atan2(dx, dz);
      }
    }
    this.handAction = this.handAction === action && action !== 'pickup' ? 'none' : action;
    this.handActionTimer = 0;
    this.emitSnapshot();
  }

  public dropHeldItem(): void {
    const held = this.worldItemSys.getHeldItem();
    if (!held) {
      this.heldItemName = null;
      this.emitSnapshot();
      return;
    }
    const wp = new THREE.Vector3(
      this.footX + Math.sin(this.footYaw) * 0.48,
      this.footBody.y + 1.15,
      this.footZ + Math.cos(this.footYaw) * 0.48,
    );
    const socket = this.driverRig.rightHandSocket;
    if (socket) {
      socket.getWorldPosition(wp);
    }
    this.worldItemSys.dropHeldItem(
      wp.x,
      wp.y,
      wp.z,
      this.footBody.vx + Math.sin(this.footYaw) * 2.1,
      1.6,
      this.footBody.vz + Math.cos(this.footYaw) * 2.1,
    );
    this.heldItemName = null;
    this.spawnPopup(`Dropped ${held.name}`, wp.x, wp.y + 0.6, wp.z, '#cbd5e1');
    this.emitSnapshot();
  }

  public useHeldItem(): void {
    const held = this.worldItemSys.getHeldItem();
    if (!held || this.playerMode !== 'on_foot') return;
    this.audio.unlock();

    if (held.templateId === 'flashlight') {
      this.worldItemSys.toggleToolFlashlight();
      const on = this.worldItemSys.isToolFlashlightOn();
      this.audio.playPhonePing();
      this.spawnPopup(`Flashlight ${on ? 'ON' : 'OFF'}`, this.footX, 2.2, this.footZ, '#fef08a');
      this.emitSnapshot();
      return;
    }

    if (held.templateId === 'wrench' || held.templateId === 'toolkit') {
      this.toolSwingTimer = 0.42;
      let nearestVeh: DrivableVehicle | null = this.nearbyVehicle;
      let bestD = nearestVeh ? Math.hypot(nearestVeh.x - this.footX, nearestVeh.z - this.footZ) : 4.8;
      for (const v of this.vehicles) {
        const d = Math.hypot(v.x - this.footX, v.z - this.footZ);
        if (d < bestD) {
          bestD = d;
          nearestVeh = v;
        }
      }
      if (nearestVeh) {
        const curDmg = this.vehicleDamage.get(nearestVeh.id) ?? 0;
        const heal = held.templateId === 'toolkit' ? 65 : 35;
        const nextDmg = Math.max(0, curDmg - heal);
        this.vehicleDamage.set(nearestVeh.id, nextDmg);
        nearestVeh.dentLevel = 0;
        this.audio.playUpgradeBuy();
        this.spawnPopup(`Repaired ${nearestVeh.name} (${Math.round(nextDmg)}% dmg)`, nearestVeh.x, 2.6, nearestVeh.z, '#4ade80');
      } else {
        this.spawnPopup('Stand next to a vehicle to repair', this.footX, 2.2, this.footZ, '#fbbf24');
      }
      this.emitSnapshot();
      return;
    }

    if (
      held.templateId === 'hammer' ||
      held.templateId === 'crowbar' ||
      held.templateId === 'shovel' ||
      held.templateId === 'cricket_bat'
    ) {
      this.toolSwingTimer = 0.42;
      const fx = this.footX + Math.sin(this.footYaw) * 1.1;
      const fz = this.footZ + Math.cos(this.footYaw) * 1.1;
      for (let s = 0; s < 5; s++) {
        this.spawnSpray(
          fx,
          0.25,
          fz,
          (Math.random() - 0.5) * 3.5,
          2.2 + Math.random() * 1.5,
          (Math.random() - 0.5) * 3.5,
          false,
        );
      }
      this.audio.playBump(0.45);
      this.spawnPopup(held.templateId === 'shovel' ? 'Dug snow patch!' : `${held.useLabel}!`, fx, 2.0, fz, '#fde68a');
      this.emitSnapshot();
      return;
    }

    // Food / drink / medicine / retail items
    this.boostCharge = 1;
    this.waterExposureSec = Math.max(0, this.waterExposureSec - 15);
    this.audio.playPhonePing();
    const consumable =
      held.templateId === 'bread' ||
      held.templateId === 'milk' ||
      held.templateId === 'apple' ||
      held.templateId === 'tomato_crate' ||
      held.templateId === 'water' ||
      held.templateId === 'chai' ||
      held.templateId === 'medicine';
    this.spawnPopup(
      consumable ? `Ate ${held.name} · Full Stamina Restored!` : `Used ${held.name}!`,
      this.footX,
      this.footBody.y + 2.1,
      this.footZ,
      '#86efac',
    );
    if (consumable) {
      this.worldItemSys.consumeHeldItem();
      this.heldItemName = null;
    }
    this.emitSnapshot();
  }

  public openShopMenu(): void {
    if (!this.insideShop) return;
    const shop = this.insideShop;
    this.keys.clear();
    this.isDraggingCam = false;
    this.activeShopMenu = {
      shopId: shop.id,
      shopName: shop.name,
      shopKind: shop.shopKind,
      shopkeeperName: shop.shopkeeperName,
      greeting: shop.greetingText,
      items: getCatalogItemsForShopKind(shop.shopKind).map((tid) => {
        const tpl = WORLD_ITEM_TEMPLATES[tid];
        return {
          templateId: tpl.id,
          name: tpl.name,
          price: tpl.price,
          isTool: tpl.isTool,
          description: tpl.description,
        };
      }),
    };
    this.emitSnapshot();
  }

  public closeShopMenu(): void {
    if (!this.activeShopMenu) return;
    this.activeShopMenu = null;
    this.emitSnapshot();
  }

  private deductShopPayment(price: number, label: string): boolean {
    if (this.save.coins >= price) {
      this.save.coins -= price;
      persistSaveData(this.save);
      return true;
    }
    if (this.bankBalance >= price) {
      this.bankBalance -= price;
      const hh = Math.floor(this.timeOfDay).toString().padStart(2, '0');
      const mm = Math.floor((this.timeOfDay % 1) * 60).toString().padStart(2, '0');
      this.bankTransactions.unshift({
        id: this.bankTxnCounter++,
        label,
        amount: -price,
        time: `${hh}:${mm}`,
      });
      if (this.bankTransactions.length > 10) this.bankTransactions.pop();
      return true;
    }
    return false;
  }

  public payCounterItem(): void {
    const held = this.worldItemSys.getHeldItem();
    if (!held || held.paid) return;
    if (!this.deductShopPayment(held.price, `Shop Purchase: ${held.name}`)) {
      this.spawnPopup(`Need ₹${held.price} to pay!`, this.footX, 2.3, this.footZ, '#fb7185');
      this.emitSnapshot();
      return;
    }
    this.worldItemSys.markHeldItemPaid();
    this.shopWarning = null;
    this.shopWarningTimer = 0;
    this.audio.playUpgradeBuy();
    this.spawnPopup(`Paid ₹${held.price} · Thank you!`, this.footX, 2.4, this.footZ, '#4ade80');
    this.emitSnapshot();
  }

  public buyShopItem(templateId: WorldItemTemplateId): void {
    const tpl = WORLD_ITEM_TEMPLATES[templateId];
    if (!tpl) return;
    if (!this.deductShopPayment(tpl.price, `Bought ${tpl.name}`)) {
      this.spawnPopup(`Need ₹${tpl.price}!`, this.footX, 2.3, this.footZ, '#fb7185');
      this.emitSnapshot();
      return;
    }
    const inst = this.worldItemSys.spawnWorldItem(templateId, this.footX, this.footBody.y + 1.0, this.footZ, {
      shopId: null,
      paid: true,
      yaw: this.footYaw,
      shelfResting: false,
    });
    const socket = this.driverRig.rightHandSocket ?? this.driverRig.rightForearm ?? this.driverRig.rightArm;
    this.worldItemSys.attachToRightHand(inst, socket);
    this.heldItemName = inst.name;
    this.shopWarning = null;
    this.activeShopMenu = null;
    this.audio.playUpgradeBuy();
    this.spawnPopup(`Bought ${tpl.name} (₹${tpl.price})`, this.footX, 2.4, this.footZ, '#4ade80');
    this.emitSnapshot();
  }

  private updateWalkInShops(dt: number): void {
    if (this.shopkeeperGreetingTimer > 0) {
      this.shopkeeperGreetingTimer = Math.max(0, this.shopkeeperGreetingTimer - dt);
      if (this.shopkeeperGreetingTimer === 0) this.shopkeeperGreeting = null;
    }
    if (this.shopWarningTimer > 0) {
      this.shopWarningTimer = Math.max(0, this.shopWarningTimer - dt);
      if (this.shopWarningTimer === 0) this.shopWarning = null;
    }

    const prevShop = this.insideShop;
    let currentShop: WalkInShopRef | null = null;
    let nearCounter = false;

    if (this.playerMode === 'on_foot' && !this.insideBuilding) {
      for (let i = 0; i < this.walkInShops.length; i++) {
        const s = this.walkInShops[i];
        const dx = this.footX - s.cx;
        const dz = this.footZ - s.cz;
        if (Math.abs(dx) > s.halfW + 4 || Math.abs(dz) > s.halfD + 4) continue;
        const c = Math.cos(s.yaw);
        const si = Math.sin(s.yaw);
        const lx = dx * c - dz * si;
        const lz = dx * si + dz * c;
        if (Math.abs(lx) <= s.halfW - 0.15 && Math.abs(lz) <= s.halfD - 0.15) {
          currentShop = s;
          nearCounter = Math.hypot(this.footX - s.counterWorldX, this.footZ - s.counterWorldZ) <= 2.9;
          break;
        }
      }
    }

    this.insideShop = currentShop;
    this.nearCounter = nearCounter;

    if (currentShop && currentShop !== prevShop) {
      if (!currentShop.greetedThisVisit) {
        currentShop.greetedThisVisit = true;
        this.shopkeeperGreeting = `${currentShop.shopkeeperName}: "${currentShop.greetingText}"`;
        this.shopkeeperGreetingTimer = 5.5;
        this.audio.playPhonePing();
      }
    }
    if (prevShop && currentShop !== prevShop) {
      prevShop.greetedThisVisit = false;
      this.activeShopMenu = null;
    }

    // Check unpaid shop shelf item carried outside
    const held = this.worldItemSys.getHeldItem();
    if (held && !held.paid && held.shopId) {
      if (currentShop?.id !== held.shopId) {
        const originShop = this.walkInShops.find((s) => s.id === held.shopId);
        this.shopWarning = `Pay ₹${held.price} at counter for ${held.name}!`;
        this.shopWarningTimer = 4.0;
        if (originShop) {
          const distOutside = Math.hypot(this.footX - originShop.cx, this.footZ - originShop.cz);
          if (distOutside > Math.max(originShop.halfW, originShop.halfD) + 5.5 && this.wantedLevel < 1) {
            this.wantedLevel = 1;
            this.wantedDecayTimer = 28;
            this.wantedReason = 'Unpaid Shop Item';
            this.policeDispatched = false;
            this.policeDispatchDelaySec = 15 + Math.random() * 10;
            this.witnessAlert = 'Shopkeeper called police';
          }
        }
      }
    }

    // Hide roof when standing inside in chase camera so the interior is clearly visible
    if (this.lastVisibleRoofShop && this.lastVisibleRoofShop !== currentShop) {
      this.lastVisibleRoofShop.roofGroup.visible = true;
      this.lastVisibleRoofShop = null;
    }
    if (currentShop) {
      const showRoof = !this.isChaseCamera();
      currentShop.roofGroup.visible = showRoof;
      this.lastVisibleRoofShop = currentShop;
      this.shopInteriorLight.position.copy(currentShop.interiorLightPos);
      this.shopInteriorLight.intensity = 3.2;
    } else {
      this.shopInteriorLight.intensity = 0;
    }

    // Animate nearby shopkeepers behind counters
    for (let i = 0; i < this.walkInShops.length; i++) {
      const s = this.walkInShops[i];
      const rig = s.shopkeeperRig;
      if (!rig) continue;
      if (Math.hypot(s.cx - this.footX, s.cz - this.footZ) > 38) continue;
      const isActive = currentShop === s;
      if (isActive) {
        const lookYaw = Math.atan2(this.footX - s.counterWorldX, this.footZ - s.counterWorldZ);
        rig.root.rotation.y = lookYaw;
        if (this.shopkeeperGreetingTimer > 2.5) {
          rig.rightArm.rotation.x = -0.35;
          rig.rightArm.rotation.z = -1.75 + Math.sin(this.elapsedClock * 7.5) * 0.35;
        } else {
          rig.rightArm.rotation.x = THREE.MathUtils.damp(rig.rightArm.rotation.x, -0.25, 8, dt);
          rig.rightArm.rotation.z = THREE.MathUtils.damp(rig.rightArm.rotation.z, 0, 8, dt);
        }
      } else {
        rig.rightArm.rotation.x = Math.sin(this.elapsedClock * 1.4 + i) * 0.06;
        rig.rightArm.rotation.z = 0;
      }
    }
  }

  private seedOutdoorWorldTools(): void {
    const spawns: Array<{ tid: WorldItemTemplateId; x: number; z: number; yaw?: number }> = [
      // Srinagar spawn & Residency Boulevard tools & supplies
      { tid: 'flashlight', x: -13.5, z: 7.2, yaw: 0.4 },
      { tid: 'wrench', x: -19.2, z: 6.4, yaw: 1.1 },
      { tid: 'shovel', x: -11.4, z: 8.6, yaw: -0.5 },
      { tid: 'hammer', x: -24.5, z: 7.0, yaw: 0.8 },
      { tid: 'cricket_bat', x: 11.5, z: 7.4, yaw: 0.2 },
      { tid: 'water', x: -15.8, z: 8.2, yaw: 0 },
      { tid: 'apple', x: 4.5, z: 7.5, yaw: 0.3 },
      { tid: 'toolkit', x: -28.0, z: -4.2, yaw: 0.6 },
      { tid: 'crowbar', x: 20.5, z: -11.0, yaw: -0.4 },
      { tid: 'chai', x: -3.2, z: -11.2, yaw: 0 },
      // Construction site & highway tools
      { tid: 'hammer', x: -128.0, z: 122.0, yaw: 0.9 },
      { tid: 'shovel', x: -132.0, z: 126.0, yaw: -0.3 },
      { tid: 'toolkit', x: -125.0, z: 124.0, yaw: 0.2 },
      { tid: 'crowbar', x: 42.0, z: 6.2, yaw: 1.2 },
      // Jammu district tools
      { tid: 'wrench', x: JAMMU_CITY_X - 8, z: 7.0, yaw: 0.5 },
      { tid: 'flashlight', x: JAMMU_CITY_X + 6, z: 7.4, yaw: -0.6 },
      { tid: 'bread', x: JAMMU_CITY_X - 18, z: -10.5, yaw: 0.1 },
    ];
    for (let i = 0; i < spawns.length; i++) {
      const s = spawns[i];
      const gy = this.sampleGroundHeight(s.x, s.z) + WORLD_ITEM_TEMPLATES[s.tid].restY;
      this.worldItemSys.spawnWorldItem(s.tid, s.x, gy, s.z, {
        shopId: null,
        paid: true,
        yaw: s.yaw ?? 0,
        shelfResting: false,
      });
    }
    if (this.mansionEstate?.foodSpawns) {
      for (let i = 0; i < this.mansionEstate.foodSpawns.length; i++) {
        const f = this.mansionEstate.foodSpawns[i];
        this.worldItemSys.spawnWorldItem(f.templateId, f.x, f.y, f.z, {
          shopId: 'mansion_pantry',
          paid: true,
          yaw: f.yaw ?? 0,
          shelfResting: true,
        });
      }
    }
  }

  private finishPickupItem(): void {
    const target =
      this.pendingPickupItem && !this.pendingPickupItem.held
        ? this.pendingPickupItem
        : this.worldItemSys.findNearestPickupable(this.footX, this.footBody.y, this.footZ, 2.5);
    this.pendingPickupItem = null;
    if (!target) {
      this.spawnPopup('Nothing in reach', this.footX, 2.0, this.footZ, '#cbd5e1');
      return;
    }
    const socket = this.driverRig.rightHandSocket ?? this.driverRig.rightForearm ?? this.driverRig.rightArm;
    this.worldItemSys.attachToRightHand(target, socket);
    this.heldItemName = target.name;
    this.audio.playPhonePing();
    const note = !target.paid && target.shopId ? ` (₹${target.price} — Pay at counter)` : '';
    this.spawnPopup(`Picked up ${target.name}${note}`, this.footX, 2.25, this.footZ, '#fde68a');
  }

  public togglePause(): void {
    // Pause modal overlay removed per user request so exploration is never interrupted
    if (this.phase === 'paused') {
      this.phase = 'playing';
      this.lastFrameTime = performance.now();
      this.emitSnapshot();
    }
  }

  public openUpgrades(): void {
    // Upgrades menu removed per user request
  }

  public closeUpgrades(): void {
    if (this.phase === 'upgrades') {
      this.phase = this.returnPhaseFromUpgrades;
      this.lastFrameTime = performance.now();
      this.emitSnapshot();
    }
  }

  public buyUpgrade(id: UpgradeId): void {
    this.audio.unlock();
    const def = UPGRADE_DEFS.find((u) => u.id === id);
    if (!def) return;
    const lv = this.save.upgrades[id];
    if (lv >= def.maxLevel) return;
    const cost = def.costs[lv];
    if (this.save.coins < cost) return;
    this.save.coins -= cost;
    this.save.upgrades[id] = lv + 1;
    this.jcbRig.updateUpgrades(this.save.upgrades);
    this.bodySquash = 0.88;
    this.audio.playUpgradeBuy();
    persistSaveData(this.save);
    this.emitSnapshot();
  }

  public toggleMute(): void {
    this.audio.unlock();
    const next = !this.audio.isMuted();
    this.audio.setMuted(next);
    if (next) this.ambientTalk.stop();
    this.save.muted = next;
    persistSaveData(this.save);
    this.emitSnapshot();
  }

  public setRenderDistance(distance: number): void {
    this.applyRenderDistance(distance, true);
  }

  private applyRenderDistance(distance: number, persist = true): void {
    const next = clampRenderDistance(distance);
    this.renderDistance = next;
    this.renderTiers = computeRenderDistanceTiers(next);
    if (persist) {
      this.save.renderDistance = next;
      persistSaveData(this.save);
    }
    this.camera.far = this.renderTiers.cameraFar;
    this.camera.updateProjectionMatrix();
    if (this.scene.fog instanceof THREE.Fog && !this.insideBuilding && !this.isUnderwater) {
      this.scene.fog.near = this.renderTiers.fogNear;
      this.scene.fog.far = this.renderTiers.fogFar;
    }
    const focusNow = this.getPlayerFocus();
    // Direct cached chunk array visibility update (zero scene.traverse stalls!)
    this.spatialChunks.setRenderDistance(this.renderTiers.tier2Building);
    this.spatialChunks.update(focusNow.x, focusNow.z, this.renderTiers.tier4SmallClutter, true);
    this.csm?.updateFrustums();
    this.lodManager.update(this.camera, this.renderTiers, performance.now(), true);
    if (this.renderer.shadowMap.enabled) {
      this.renderer.shadowMap.needsUpdate = true;
    }
    this.emitSnapshot();
  }

  public setQualityPreset(presetId: QualityPresetId): void {
    this.qualityPreset = presetId;
    this.save.qualityPreset = presetId;
    const q = QUALITY_PRESETS[presetId] ?? QUALITY_PRESETS.medium;
    const shadowsOn = !this.isSoftwareGl && q.shadowsEnabled;
    const targetDpr = Math.min(window.devicePixelRatio || 1, q.pixelRatioCap, 1.15);
    this.drsPixelRatio = targetDpr;
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.toneMappingExposure = q.toneMappingExposure;
    this.renderer.shadowMap.enabled = shadowsOn;
    const sd = Math.min(32, q.shadowFrustumHalf);
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.camera.updateProjectionMatrix();
    const mapSize = Math.min(1024, q.shadowMapSize);
    if (this.csm) {
      this.sunLight.castShadow = false;
      this.sunLight.intensity = 0;
      this.csm.maxFar = Math.min(180, q.shadowFrustumHalf * 2.1);
      for (const l of this.csm.lights) {
        l.castShadow = shadowsOn;
        if (l.shadow.mapSize.width !== mapSize) {
          l.shadow.mapSize.set(mapSize, mapSize);
          if (l.shadow.map) {
            l.shadow.map.dispose();
            l.shadow.map = null;
          }
        }
      }
      this.csm.updateFrustums();
    } else {
      this.sunLight.castShadow = shadowsOn;
      if (!this.isSoftwareGl) {
        this.sunLight.shadow.mapSize.width = mapSize;
        this.sunLight.shadow.mapSize.height = mapSize;
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
    }
    if (!this.isSoftwareGl && !this.isIntegratedGpu) {
      if (q.id === 'high' || q.id === 'ultra') {
        if (!this.postPipeline) {
          this.postPipeline = createPostPipeline(
            this.renderer,
            this.scene,
            this.camera,
            Math.max(1, this.container.clientWidth),
            Math.max(1, this.container.clientHeight),
            q.bloomEnabled,
            true,
            q.id === 'ultra',
          );
        } else {
          this.postPipeline.setQuality(q.bloomEnabled, true, q.id === 'ultra');
        }
      } else if (this.postPipeline) {
        this.postPipeline.dispose();
        this.postPipeline = null;
      }
    } else if (this.postPipeline) {
      this.postPipeline.dispose();
      this.postPipeline = null;
    }
    this.textures.setAnisotropy(q.anisotropy);
    this.applyRenderDistance(q.defaultRenderDistance, true);
  }

  public setTimeOfDay(hour: number): void {
    this.timeOfDay = ((hour % 24) + 24) % 24;
    this.renderer.shadowMap.needsUpdate = true;
    this.saveTravelState();
    this.emitSnapshot();
  }

  public setDayNightAuto(auto: boolean): void {
    this.dayNightAuto = auto;
    this.emitSnapshot();
  }

  public togglePerfOverlay(): void {
    this.showPerfOverlay = !this.showPerfOverlay;
    this.emitSnapshot();
  }

  public toggleTexelOverlay(): void {
    this.showTexelOverlay = !this.showTexelOverlay;
    this.emitSnapshot();
  }

  public toggleFlashlight(): void {
    this.flashlightOn = !this.flashlightOn;
    this.audio.playPhonePing();
    this.emitSnapshot();
  }

  public setTouchControls(moveX: number, moveY: number, boost: boolean): void {
    this.touchMoveX = moveX;
    this.touchMoveY = moveY;
    this.touchBoost = boost;
  }

  private getNearbyConstructionState(): HudSnapshot['construction'] {
    if (!this.constructionSys || this.insideBuilding) return null;
    const focus = this.getPlayerFocus();
    const totalSites = this.constructionSys.sites.length;
    let completedSites = 0;
    let nearestSite = this.constructionSys.sites[0] ?? null;
    let nearestDist = Infinity;
    for (const s of this.constructionSys.sites) {
      const st = Math.max(0, Math.min(4, this.constructionSave.stages[s.id] ?? 0));
      if (st >= 4) completedSites++;
      const d = Math.hypot(s.cx - focus.x, s.cz - focus.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestSite = s;
      }
    }
    const carryingAny =
      this.constructionSave.bricks > 0 ||
      this.constructionSave.sand > 0 ||
      this.constructionSave.stones > 0;
    if (!nearestSite || (nearestDist > 34 && !carryingAny)) return null;

    const showSite = nearestDist <= 34;
    let nearPile: MaterialKind | null = null;
    let nearBuildPad = false;
    let nearSiteStage = 0;
    if (showSite) {
      nearSiteStage = Math.max(0, Math.min(4, this.constructionSave.stages[nearestSite.id] ?? 0));
      for (const kind of ['bricks', 'sand', 'stones'] as MaterialKind[]) {
        const p = nearestSite.piles[kind];
        if (Math.hypot(p.x - focus.x, p.z - focus.z) <= 5.5) {
          nearPile = kind;
          break;
        }
      }
      const bp = nearestSite.buildPad;
      if (Math.hypot(bp.x - focus.x, bp.z - focus.z) <= bp.radius + 2.5) {
        nearBuildPad = true;
      }
    }
    return {
      bricks: this.constructionSave.bricks,
      sand: this.constructionSave.sand,
      stones: this.constructionSave.stones,
      nearSiteName: showSite ? nearestSite.name : null,
      nearSiteState: showSite ? nearestSite.stateName : null,
      nearSiteStage,
      nearSiteMaxStage: 4,
      nearPile,
      nearBuildPad,
      stageCost: { ...STAGE_COST },
      nextStageLabel: nearSiteStage < 4 ? STAGE_LABELS[nearSiteStage + 1] : STAGE_LABELS[4],
      totalSites,
      completedSites,
    };
  }

  public performConstructionAction(action: 'pickup' | 'build', explicitPile?: MaterialKind): void {
    if (!this.constructionSys || this.insideBuilding) return;
    const focus = this.getPlayerFocus();
    let nearestSite = this.constructionSys.sites[0] ?? null;
    let nearestDist = Infinity;
    for (const s of this.constructionSys.sites) {
      const d = Math.hypot(s.cx - focus.x, s.cz - focus.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearestSite = s;
      }
    }
    if (!nearestSite || nearestDist > 34) return;

    if (action === 'pickup') {
      const kind: MaterialKind | null =
        explicitPile ??
        (['bricks', 'sand', 'stones'] as MaterialKind[]).find(
          (k) => Math.hypot(nearestSite!.piles[k].x - focus.x, nearestSite!.piles[k].z - focus.z) <= 6.0,
        ) ??
        null;
      if (!kind) return;
      const inMachine =
        this.playerMode === 'vehicle' &&
        this.activeVehicle &&
        (this.activeVehicle.kind === 'jcb' ||
          this.activeVehicle.kind === 'dump_truck' ||
          this.activeVehicle.kind === 'concrete_mixer' ||
          this.activeVehicle.kind === 'road_roller' ||
          this.activeVehicle.kind === 'bulldozer');
      const amount = inMachine ? 12 : 4;
      this.constructionSave[kind] += amount;
      saveConstructionSave(this.constructionSave);
      const label = kind === 'bricks' ? 'Bricks' : kind === 'sand' ? 'Sand' : 'Stones';
      const color = kind === 'bricks' ? '#f97316' : kind === 'sand' ? '#fde047' : '#cbd5e1';
      this.spawnPopup(`+${amount} ${label}`, focus.x, 2.8, focus.z, color);
      this.audio.playUpgradeBuy();
      this.emitSnapshot();
      return;
    }

    const curStage = Math.max(0, Math.min(4, this.constructionSave.stages[nearestSite.id] ?? 0));
    if (curStage >= 4) return;
    if (
      this.constructionSave.bricks < STAGE_COST.bricks ||
      this.constructionSave.sand < STAGE_COST.sand ||
      this.constructionSave.stones < STAGE_COST.stones
    ) {
      this.spawnPopup(`Need ${STAGE_COST.bricks} Bricks, ${STAGE_COST.sand} Sand, ${STAGE_COST.stones} Stones`, focus.x, 2.8, focus.z, '#fb7185');
      this.emitSnapshot();
      return;
    }

    this.constructionSave.bricks -= STAGE_COST.bricks;
    this.constructionSave.sand -= STAGE_COST.sand;
    this.constructionSave.stones -= STAGE_COST.stones;
    const nextStage = curStage + 1;
    this.constructionSave.stages[nearestSite.id] = nextStage;
    saveConstructionSave(this.constructionSave);
    this.constructionSys.setSiteStage(nearestSite.id, nextStage);

    const reward = nextStage >= 4 ? 1000 : 250;
    this.save.coins += reward;
    persistSaveData(this.save);
    this.spawnPopup(
      nextStage >= 4 ? `Completed! +${reward} coins` : `${STAGE_LABELS[nextStage]}! +${reward}`,
      nearestSite.buildPad.x,
      4.5,
      nearestSite.buildPad.z,
      nextStage >= 4 ? '#4ade80' : '#fbbf24',
    );
    this.audio.playUpgradeBuy();
    this.emitSnapshot();
  }

  public setGpsWaypoint(wp: GpsWaypoint): void {
    this.gpsWaypoint = { ...wp };
    this.gpsBeaconGroup.position.set(wp.x, 0, wp.z);
    this.gpsBeaconGroup.visible = !this.insideBuilding;
    const focus = this.insideBuilding
      ? { x: this.returnOutdoorX, z: this.returnOutdoorZ, yaw: this.footYaw }
      : this.getPlayerFocus();
    const distM = Math.round(Math.hypot(wp.x - focus.x, wp.z - focus.z));
    this.audio.playPhonePing();
    this.spawnPopup(`GPS Route · ${wp.name} (${formatDistanceMeters(distM)})`, focus.x, 3.0, focus.z, '#38bdf8');
    this.emitSnapshot();
  }

  public clearGpsWaypoint(): void {
    if (!this.gpsWaypoint) return;
    this.gpsWaypoint = null;
    this.gpsBeaconGroup.visible = false;
    this.emitSnapshot();
  }

  private emitSnapshot(force = true): void {
    const emitNow = performance.now();
    if (!force && emitNow - this.lastSnapshotEmitMs < 180) {
      return;
    }
    this.lastSnapshotEmitMs = emitNow;
    const focus = this.insideBuilding
      ? { x: this.returnOutdoorX, z: this.returnOutdoorZ, yaw: this.footYaw }
      : this.getPlayerFocus();
    const addrInfo = getNearestAddressAtPosition(focus.x, focus.z);
    let gpsDistanceM = 0;
    let gpsBearingDeg = 0;
    if (this.gpsWaypoint) {
      const dx = this.gpsWaypoint.x - focus.x;
      const dz = this.gpsWaypoint.z - focus.z;
      gpsDistanceM = Math.round(Math.hypot(dx, dz));
      const fwd = dx * Math.sin(focus.yaw) + dz * Math.cos(focus.yaw);
      const right = -dx * Math.cos(focus.yaw) + dz * Math.sin(focus.yaw);
      gpsBearingDeg = (Math.atan2(right, fwd) * 180 / Math.PI + 360) % 360;
    }
    const { current, next } = getNextComboThreshold(this.comboStreak);
    const nextComboProgress = next === null ? 1 : Math.max(0, Math.min(1, (this.comboStreak - current) / (next - current)));
    const istDayOfWeek = new Date(Date.now() + 5.5 * 3600_000).getUTCDay();
    const buildCivicMeta = (b: EnterableBuildingData | null) => {
      if (!b?.civicId) return null;
      const spec = getCivicSpecById(b.civicId);
      if (!spec) return null;
      const status = getCivicOpenStatus(spec, this.timeOfDay, istDayOfWeek);
      return {
        categoryLabel: CIVIC_CATEGORY_LABELS[spec.category],
        osmTag: spec.osmTag,
        openingHours: spec.openingHours,
        busyTimes: spec.busyTimes,
        entrance: spec.entrance,
        statusLabel: status.statusLabel,
        isOpen: status.isOpen,
        isBusy: status.isBusy,
      };
    };
    const nearbyBuildingMeta = buildCivicMeta(this.nearbyBuilding);
    const insideBuildingMeta = buildCivicMeta(this.insideBuilding);

    this.onSnapshot({
      currentColonyName: addrInfo.colony.name,
      nearestAddressLabel: addrInfo.nearest
        ? `${addrInfo.nearest.buildingNo}, ${addrInfo.nearest.colony} (${formatDistanceMeters(addrInfo.distanceM)})`
        : addrInfo.colony.name,
      gpsWaypoint: this.gpsWaypoint,
      gpsDistanceM,
      gpsBearingDeg,
      phase: this.phase,
      stage: this.layout.stage,
      stageName: this.layout.name,
      clearedPct: this.getClearedPct(),
      targetPct: this.layout.targetPct,
      timeLeft: this.timeLeft,
      timeTotal: this.layout.timeTotal,
      coins: this.save.coins,
      shiftCoins: this.shiftCoins,
      score: this.score,
      bestScore: this.save.bestScore,
      comboStreak: 0,
      comboMult: 1,
      comboRatio: 0,
      nextComboProgress,
      boostCharge: this.boostCharge,
      isBoosting: this.isBoosting,
      bellsCollected: this.bellsCollected,
      bellsTotal: this.bells.length,
      upgrades: { ...this.save.upgrades },
      muted: this.audio.isMuted(),
      lastShiftBonus: this.lastShiftBonus,
      lastSpeedBonus: this.lastSpeedBonus,
      spotlessBonus: this.spotlessBonus,
      maxComboThisShift: this.maxComboThisShift,
      popups: this.projectPopups(),
      hasMoved: this.hasMoved,
      isTouchDevice: this.isTouchDevice,
      webglError: this.webglError,
      playerMode: this.playerMode,
      cameraMode: this.cameraMode,
      activeVehicleName: this.insideBuilding
        ? this.insideBuilding.name
        : this.playerMode === 'on_foot'
          ? 'On Foot'
          : this.activeVehicle?.name ?? 'Yellow JCB',
      activeVehicleKind: this.insideBuilding || this.playerMode === 'on_foot' ? null : this.activeVehicle?.kind ?? 'jcb',
      nearbyVehicleName: this.nearbyVehicle?.name ?? null,
      insideBuildingName: this.insideBuilding?.name ?? null,
      insideBuildingKind: this.insideBuilding?.kind ?? null,
      nearbyBuildingName: this.nearbyBuilding?.name ?? null,
      nearbyBuildingKind: this.nearbyBuilding?.kind ?? null,
      nearbyBuildingMeta,
      insideBuildingMeta,
      districtLabel: this.insideBuilding
        ? `Inside ${this.insideBuilding.name}`
        : getDistrictNameAt(focus.x, focus.z),
      biomeLabel: this.currentBiomeLabel,
      speedKmh: this.currentSpeedKmh,
      altitudeM: this.currentAltitudeM,
      distanceToJammuKm: Math.max(0, Number(((JAMMU_CITY_X - focus.x) / 1000).toFixed(1))),
      prayerKind: this.currentPrayerKind,
      prayerLabel: this.currentPrayerLabel,
      bankBalance: this.bankBalance,
      bankTransactions: [...this.bankTransactions],
      activeRideName: this.activeRide === 'ferris' ? 'Giant Ferris Wheel' : this.activeRide === 'carousel' ? 'Royal Carousel' : null,
      nearbyRideName: this.nearbyRide === 'ferris' ? 'Giant Ferris Wheel' : this.nearbyRide === 'carousel' ? 'Royal Carousel' : null,
      trainRiding: this.trainRiding,
      trainNearby: this.trainNearby,
      trainEtaSec: Math.round(
        this.trainDir === 1
          ? Math.max(0, NATIONAL_RAIL_END_X - this.trainX) / 280
          : Math.max(0, this.trainX - NATIONAL_RAIL_START_X) / 280,
      ),
      trainProgress: this.trainProgress,
      trainFromName: this.trainDir === 1 ? 'Srinagar (J&K)' : 'Port Blair (Andaman)',
      trainToName: this.trainDir === 1 ? 'Port Blair (Andaman)' : 'Srinagar (J&K)',
      transitionLabel: this.transitionLabel,
      currentFloor: this.currentFloor,
      totalFloors: this.activeInterior?.totalFloors ?? 1,
      nearbyNpcCount: this.activeInterior?.npcCount ?? 0,
      chaloBuses: this.vehicles
        .filter((v): v is DrivableVehicle & { kind: 'bus' | 'matador' } => v.kind === 'bus' || v.kind === 'matador')
        .map((v): ChaloBusInfo => {
          const dist = Math.hypot(v.x - focus.x, v.z - focus.z);
          const spd = Math.max(8, v.aiSpeed ?? 10);
          return {
            id: v.id,
            name: v.name,
            kind: v.kind,
            routeLabel: v.routeLabel ?? (v.kind === 'matador' ? 'Local Matador Line' : 'Public Bus Line'),
            district: getDistrictNameAt(v.x, v.z),
            distanceM: Math.round(dist),
            etaSec: Math.round(dist / spd),
            speedKmh: Math.round((v.isTraffic ? spd : Math.abs(v.speed)) * 3.6),
          };
        })
        .sort((a, b) => a.distanceM - b.distanceM)
        .slice(0, 8),
      bookedRide: this.bookedRide
        ? ((): BookedRideStatus => {
            const targetX = this.bookedRide!.phase === 'driving' ? this.bookedRide!.destX : this.bookedRide!.pickupX;
            const targetZ = this.bookedRide!.phase === 'driving' ? this.bookedRide!.destZ : this.bookedRide!.pickupZ;
            const dist = Math.hypot(targetX - this.bookedRide!.vehicle.x, targetZ - this.bookedRide!.vehicle.z);
            return {
              kind: this.bookedRide!.kind,
              vehicleName: this.bookedRide!.vehicle.name,
              driverName: this.bookedRide!.driverName,
              phase: this.bookedRide!.phase,
              distanceM: Math.round(dist),
              etaSec: Math.max(1, Math.round(dist / (this.bookedRide!.isInterstate ? 120 : 16))),
              destinationName: this.bookedRide!.destName,
              recoveredCount: this.bookedRide!.recoveredCount,
            };
          })()
        : null,
      gymReps: this.gymReps,
      gymActiveExercise: this.gymActiveExercise,
      gymNearbyExercise: this.gymNearbyExercise,
      showroomNearbyCar: this.showroomNearbyCar,
      stateId: this.currentStateId,
      stateName: this.currentStateName,
      currentDistrictName: this.currentDistrictName,
      currentStateKind: this.currentStateKind,
      currentRegion: this.currentRegion,
      currentStateFruits: this.currentStateFruits,
      currentStateShops: this.currentStateShops,
      currentStateFood: this.currentStateFood,
      currentStateLanguage: this.currentStateLanguage,
      temperatureC: this.currentTempC,
      climateLabel: this.currentClimateLabel,
      nearbyPerson: this.nearbyPerson,
      flightStatus: this.activeFlight
        ? ((): FlightStatus => {
            const f = this.activeFlight!;
            const t = THREE.MathUtils.clamp(f.elapsed / f.duration, 0, 1);
            return {
              fromStateName: f.fromStateName,
              toStateName: f.toStateName,
              fromAirport: f.fromAirport,
              toAirport: f.toAirport,
              progress: t,
              etaSec: Math.max(0, Math.ceil(f.duration - f.elapsed)),
              altitudeM: this.currentAltitudeM,
              speedKmh: this.currentSpeedKmh,
            };
          })()
        : null,
      oceanNearby: focus.z > OCEAN_START_Z - 70,
      airportNearbyName: this.airportNearbyName,
      activeAmbientTalk: this.activeAmbientTalk,
      trafficAlert: this.trafficAlert,
      worldPopulationLabel: WORLD_INDIA_POPULATION_LABEL,
      qualityPreset: this.qualityPreset,
      renderDistance: this.renderDistance,
      timeOfDay: this.timeOfDay,
      dayNightAuto: this.dayNightAuto,
      showPerfOverlay: this.showPerfOverlay,
      showTexelOverlay: this.showTexelOverlay,
      nearComputer: this.nearComputer,
      computerOpen: this.computerOpen,
      activeOsMode: this.activeOsMode,
      nearMacLaptop: this.nearMacLaptop,
      nearWindowsPc: this.nearWindowsPc,
      nearDressingRoom: this.nearDressingRoom,
      nearBookshelf: this.nearBookshelf,
      nearChair: this.nearChair,
      nearBed: this.nearBed,
      nearRemote: this.nearRemote,
      holdingRemote: this.holdingRemote,
      nearTv: this.nearTv,
      nearHorse: this.nearHorse,
      ridingHorse: this.ridingHorse,
      ridingHorseLabel: this.riddenHorse?.name,
      nearGardenCar: this.nearGardenCar,
      nearMainGate: this.nearMainGate,
      mainGateOpen: this.mainGateOpen,
      smartTv: {
        open: this.tvOpen,
        poweredOn: this.tvPoweredOn,
        channelId: this.tvChannelId,
        volume: this.tvVolume,
        muted: this.tvMuted,
        activePackId: this.tvPackId,
      },
      playerPosture: this.playerPosture,
      sleepPoseLabel:
        this.playerPosture === 'lying'
          ? ['On Back', 'Left Side', 'Right Side'][this.sleepPoseIdx] ?? 'Resting'
          : '',
      gameDay: this.gameDay,
      calendarDateLabel: formatCalendarDate(this.gameDay),
      clockTimeLabel: `${formatClock12h(this.timeOfDay)} (${formatClock24h(this.timeOfDay)})`,
      tickets: [...this.tickets],
      activeTicketId: this.activeTicketId,
      insideTerminalName: this.insideTerminal ? this.insideTerminal.name : null,
      boardedTransit: this.boardedTransit
        ? {
            mode: this.boardedTransit.mode,
            phase: this.boardedTransit.phase,
            seatNumber: this.boardedTransit.seatNumber,
            nearSeatId: this.boardedTransit.nearSeatId,
            nearSeatIsAssigned: this.boardedTransit.nearSeatIsAssigned,
            destStateName: this.boardedTransit.destStateName,
            destTerminalName: this.boardedTransit.destTerminalName,
            progress: THREE.MathUtils.clamp(
              this.boardedTransit.journeyElapsed / Math.max(1, this.boardedTransit.journeyDuration),
              0,
              1,
            ),
            etaSec: Math.max(0, Math.ceil(this.boardedTransit.journeyDuration - this.boardedTransit.journeyElapsed)),
          }
        : null,
      travelActionPrompt: this.travelActionPrompt,
      seasonLabel:
        this.seasonSnowFactor <= 0.05
          ? 'Summer'
          : this.seasonSnowFactor < 0.95
            ? 'Spring Thaw'
            : 'Winter',
      snowMeltPct: Math.round((1 - this.seasonSnowFactor) * 100),
      dictationLog: this.dictationLog,
      flashlightOn: this.flashlightOn,
      isSwimming: this.isSwimming,
      isUnderwater: this.isUnderwater,
      waterDepthM: this.isSwimming ? Math.max(0, Number((-this.footBody.y - 0.55).toFixed(1))) : 0,
      waterExposureSec: Math.round(this.waterExposureSec),
      waterWarning: this.waterWarning,
      rescuePhase: this.rescuePhase,
      rescueElapsedSec: Math.round(this.rescueElapsedSec),
      rescueDialogue: this.rescueDialogue,
      vehicleSinking: this.vehicleSinking,
      vehicleDamagePct: this.activeVehicle ? (this.vehicleDamage.get(this.activeVehicle.id) ?? 0) : 0,
      wantedLevel: this.wantedLevel,
      wantedReason: this.wantedReason,
      witnessAlert: this.witnessAlert,
      policeEtaSec: !this.policeDispatched && this.policeDispatchDelaySec > 0 ? Math.ceil(this.policeDispatchDelaySec) : 0,
      tollMessages: [...this.tollMessages],
      keybinds: { ...this.keybinds },
      handAction: this.handAction,
      heldItemName: this.heldItemName,
      heldItemInfo: (() => {
        const held = this.worldItemSys.getHeldItem();
        if (!held) return null;
        return {
          id: held.id,
          name: held.name,
          isTool: held.isTool,
          price: held.price,
          paid: held.paid,
          shopId: held.shopId,
          useLabel: held.useLabel,
        };
      })(),
      nearbyDoorPrompt:
        this.playerMode === 'on_foot' && this.nearbyDoor
          ? {
              id: this.nearbyDoor.id,
              label: this.nearbyDoor.label,
              isOpen: this.nearbyDoor.isOpen,
            }
          : null,
      nearbyLiftPrompt:
        !this.insideBuilding && this.playerMode === 'on_foot' && this.nearbyLift
          ? this.nearbyLift
          : null,
      nearbyItemPrompt:
        this.playerMode === 'on_foot' && this.nearbyItem
          ? {
              id: this.nearbyItem.id,
              name: this.nearbyItem.name,
              price: this.nearbyItem.price,
              isTool: this.nearbyItem.isTool,
              fromShelf: Boolean(this.nearbyItem.shopId && !this.nearbyItem.paid),
            }
          : null,
      insideShop: this.insideShop
        ? {
            id: this.insideShop.id,
            name: this.insideShop.name,
            shopKind: this.insideShop.shopKind,
            shopkeeperName: this.insideShop.shopkeeperName,
            nearCounter: this.nearCounter,
          }
        : null,
      shopkeeperGreeting: this.shopkeeperGreeting,
      shopWarning: this.shopWarning,
      activeShopMenu: this.activeShopMenu,
      activeAirDensityKgM3: this.activeAirDensityKgM3,
      activeGear: this.activeGear,
      activeRpm: this.activeRpm,
      construction: this.getNearbyConstructionState(),
      texelStats: this.textures.getTexelStats(
        QUALITY_PRESETS[this.qualityPreset].anisotropy,
        this.isWebGpu ? 8 : Math.min(16, this.renderer.capabilities.getMaxAnisotropy()),
        QUALITY_PRESETS[this.qualityPreset].vramBudgetMb,
        QUALITY_PRESETS[this.qualityPreset].shadowMapSize,
      ),
      perfStats: (() => {
        const perfNow = performance.now();
        return this.perfTracker.getMetrics(
          perfNow,
          this.renderer.info,
          this.combinedObstacles.length,
          this.spatialChunks.getStats().activeChunks,
          TOTAL_SIMULATED_POPULATION,
          this.renderBackendLabel,
          this.physicsWorker?.getBackendLabel() ?? 'Main Thread (Fallback)',
          this.getActiveWatchdogCulprit(perfNow),
          this.getActiveWatchdogCulpritMs(perfNow),
        );
      })(),
      insideFloorLabel:
        this.insideBuilding && this.activeInterior
          ? getFloorDescription(this.insideBuilding.kind, this.currentFloor, this.activeInterior.totalFloors)
          : this.mansionEstate &&
              focus.x >= this.mansionEstate.houseBounds.minX &&
              focus.x <= this.mansionEstate.houseBounds.maxX &&
              focus.z >= this.mansionEstate.houseBounds.minZ &&
              focus.z <= this.mansionEstate.houseBounds.maxZ
            ? this.footBody.y >= 2.6
              ? 'Floor 2 · Airtel Cinema & Master Suite'
              : 'Floor 1 · Grand Foyer, Study & Library'
            : (() => {
                const actB = this.streamedInteriors.findActiveBuildingAt(focus.x, focus.z);
                if (!actB) return '';
                const fl = Math.max(1, Math.min(actB.totalFloors, Math.floor((this.footBody.y + 1.2) / 3.6) + 1));
                return `${actB.name} · Floor ${fl === 1 ? 'G' : fl}/${actB.totalFloors}`;
              })(),
      classroomNearbyGrade: this.classroomNearbyGrade,
      classroomNearbyLabel: this.classroomNearbyLabel,
      classroomSeatedGrade: this.classroomSeatedGrade,
      nearbyMapEntities: (() => {
        const list: HudSnapshot['nearbyMapEntities'] = [];
        for (const v of this.vehicles) {
          if (Math.hypot(v.x - focus.x, v.z - focus.z) < 420) {
            list.push({
              x: v.x,
              z: v.z,
              kind: v.kind === 'bus' ? 'bus' : v.kind === 'matador' ? 'matador' : 'car',
              label: v.name,
            });
          }
        }
        let pedCount = 0;
        for (const p of this.pedestrians) {
          if (pedCount >= 40) break;
          if (Math.hypot(p.x - focus.x, p.z - focus.z) < 180) {
            list.push({ x: p.x, z: p.z, kind: 'ped' });
            pedCount++;
          }
        }
        for (const st of getNationalStationPositions()) {
          list.push({ x: st.x, z: st.z, kind: 'station', label: st.state.stationName });
        }
        for (const ap of this.layout.airports) {
          list.push({ x: ap.terminalX, z: ap.terminalZ, kind: 'airport', label: ap.name });
        }
        for (const r of this.layout.religiousSites) {
          if (Math.hypot(r.x - focus.x, r.z - focus.z) < 480) {
            list.push({ x: r.x, z: r.z, kind: 'shrine', label: r.name });
          }
        }
        return list;
      })(),
      currentSongId: this.currentSongId,
      isSongPlaying: this.isSongPlaying,
      minimap: {
        worldSpan: CITY_WORLD_SPAN,
        playerX: this.trainRiding ? this.trainX : focus.x,
        playerZ: this.trainRiding ? RAIL_TRACK_Z : focus.z,
        playerYaw: focus.yaw,
        onFoot: this.playerMode === 'on_foot',
        insideBuilding: Boolean(this.insideBuilding),
        trainX: this.trainX,
        trainZ: RAIL_TRACK_Z,
        landmarks: this.layout.landmarks,
        vehicles: this.vehicles.map((v) => ({
          x: v.x,
          z: v.z,
          kind: v.kind,
          isActive: v === this.activeVehicle,
        })),
      },
    });
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing' || this.computerOpen) return;
    this.isDraggingCam = true;
    this.pointerDownX = e.clientX;
    this.pointerDownY = e.clientY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.isDraggingCam) return;
    const dx = e.clientX - this.lastDragX;
    const dy = e.clientY - this.lastDragY;
    this.lastDragX = e.clientX;
    this.lastDragY = e.clientY;
    this.camYawOrbit -= dx * 0.006;
    this.camPitchOrbit = THREE.MathUtils.clamp(this.camPitchOrbit + dy * 0.005, -0.45, 0.85);
  };

  private handlePointerUp = (e: PointerEvent): void => {
    const moved = Math.hypot(e.clientX - this.pointerDownX, e.clientY - this.pointerDownY);
    this.isDraggingCam = false;
    const canRayIndoor = this.insideBuilding?.kind === 'house' && this.activeInterior;
    const canRayMansion =
      !this.insideBuilding &&
      this.mansionEstate &&
      Math.hypot(this.footX - MANSION_ESTATE.houseCx, this.footZ - MANSION_ESTATE.houseCz) < 42;
    if (moved < 6 && this.phase === 'playing' && !this.computerOpen && (canRayIndoor || canRayMansion)) {
      const targetChildren = canRayIndoor
        ? this.activeInterior!.group.children
        : this.mansionEstate!.group.children;
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerRaycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.pointerRaycaster.intersectObjects(targetChildren, true);
      if (hits.some((h) => h.object.userData.isMacScreen)) {
        this.setComputerOpen(true, 'mac');
      } else if (hits.some((h) => h.object.userData.isWindowsPc || h.object.userData.isComputerScreen)) {
        this.setComputerOpen(true, 'windows');
      } else if (hits.some((h) => h.object.userData.isBookshelf) && this.onOpenLibraryCallback) {
        this.keys.clear();
        this.onOpenLibraryCallback('Mansion Grand Study Library');
      } else if (hits.some((h) => h.object.userData.isTvRemote || h.object.userData.isSmartTv)) {
        if (!this.holdingRemote && hits.some((h) => h.object.userData.isTvRemote)) {
          this.holdingRemote = true;
          if (canRayIndoor) {
            this.activeInterior!.remoteMeshes?.forEach((m) => {
              m.visible = false;
            });
          } else {
            this.mansionEstate!.remoteMeshes.forEach((m) => {
              m.visible = false;
            });
          }
          this.spawnPopup('Picked up Airtel DTH Remote', this.footX, this.footBody.y + 2.2, this.footZ, '#38bdf8');
        }
        if (!this.tvPoweredOn) this.toggleSmartTvPower();
        this.setSmartTvOpen(true);
      }
    }
  };

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const qCur = QUALITY_PRESETS[this.qualityPreset] ?? QUALITY_PRESETS.medium;
    const resizeDpr = Math.min(window.devicePixelRatio || 1, qCur.pixelRatioCap, 1.15);
    this.drsPixelRatio = resizeDpr;
    this.renderer.setPixelRatio(resizeDpr);
    this.renderer.setSize(w, h);
    this.postPipeline?.setSize(w, h);
    this.csm?.updateFrustums();
    this.renderer.shadowMap.needsUpdate = true;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.computerOpen) return;
    if (this.tvOpen) {
      if (e.code === 'Escape') {
        this.setSmartTvOpen(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    }
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    this.audio.unlock();
    if (e.repeat) return;

    if (this.phase === 'title') {
      if (code === 'Enter' || code === 'Space') this.startGame();
      return;
    }
    if (code === this.keybinds.interact && this.phase === 'playing') {
      this.toggleEnterExitVehicle();
      return;
    }
    if (code === 'KeyT' && this.phase === 'playing' && (this.travelActionPrompt?.canWaitClock || this.boardedTransit?.phase === 'waiting_departure')) {
      this.waitUntilDeparture();
      return;
    }
    if (code === this.keybinds.respawnHome && this.phase === 'playing') {
      this.respawnAtHome();
      return;
    }
    if (code === this.keybinds.camera && this.phase === 'playing') {
      this.toggleCameraMode();
      return;
    }
    if (code === this.keybinds.flashlight && this.phase === 'playing') {
      this.toggleFlashlight();
      return;
    }
    if (this.phase === 'playing') {
      if (code === this.keybinds.handPickup) { this.setHandAction('pickup'); return; }
      if (code === this.keybinds.handDrop) { this.dropHeldItem(); return; }
      if (code === 'KeyU') { this.useHeldItem(); return; }
      if (code === this.keybinds.handCurls) { this.setHandAction('curls'); return; }
      if (code === this.keybinds.handPushups) { this.setHandAction('pushups'); return; }
      if (code === this.keybinds.handJacks) { this.setHandAction('jacks'); return; }
      if (code === this.keybinds.handStretch) { this.setHandAction('stretch'); return; }
      if (code === this.keybinds.handWave) { this.setHandAction('wave'); return; }
      if (code === this.keybinds.handClap) { this.setHandAction('clap'); return; }
      if (code === this.keybinds.handStop) { this.setHandAction('none'); return; }
    }
    if (code === this.keybinds.mute) {
      this.toggleMute();
      return;
    }
    if (code === 'F3') {
      e.preventDefault();
      this.togglePerfOverlay();
      return;
    }
    if (code === 'F4') {
      e.preventDefault();
      this.toggleTexelOverlay();
      return;
    }
    if (code === this.keybinds.pause || code === 'Escape') {
      // Do not pop up the Pause modal on Esc/P — close only active overlays
      return;
    }
    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleBlur = (): void => {
    this.keys.clear();
    this.isDraggingCam = false;
    this.windowBlurred = true;
    this.simPausedByFocus = true;
    this.saveTravelState();
  };

  private handleFocus = (): void => {
    this.windowBlurred = false;
    this.simPausedByFocus = this.tabHidden;
    if (!this.simPausedByFocus) {
      this.lastFrameTime = performance.now();
      this.resetAccumulatedTimers();
    }
  };

  private handleVisibilityChange = (): void => {
    this.tabHidden = document.hidden;
    this.simPausedByFocus = this.tabHidden || this.windowBlurred;
    if (!this.simPausedByFocus) {
      this.lastFrameTime = performance.now();
      this.resetAccumulatedTimers();
    } else {
      this.keys.clear();
      this.isDraggingCam = false;
      this.saveTravelState();
    }
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    console.warn('[WebGL] Context lost — pausing render loop until restored.');
    this.contextLost = true;
    this.keys.clear();
    this.isDraggingCam = false;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.webglError = 'Graphics context paused — restoring scene.';
    this.emitSnapshot();
  };

  private handleContextRestored = (): void => {
    console.info('[WebGL] Context restored — recompiling shaders and resuming.');
    this.contextLost = false;
    this.webglError = null;
    this.lastFrameTime = performance.now();
    this.renderer.shadowMap.needsUpdate = true;
    if (!this.isSoftwareGl && !this.isWebGpu) {
      try {
        this.renderer.compile(this.scene, this.camera);
      } catch {
        // ignore driver quirks
      }
    }
    this.emitSnapshot();
    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('focus', this.handleFocus);
    document.removeEventListener('visibilitychange', this.handleVisibilityChange);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.exitInteriorImmediate();
    this.smartTvAudio.dispose();
    this.ambientTalk.stop();
    this.audio.dispose();
    this.jcbRig.dispose();
    this.driverRig?.dispose();
    for (const v of this.vehicles) if (v.id !== 'jcb_hero') v.dispose();
    for (const p of this.pedestrians) p.rig.dispose();
    for (const b of this.bells) b.dispose();
    this.ecsPoliceRigs.forEach((rig) => rig.dispose());
    this.ecsShopperRigs.forEach((rig) => rig.dispose());
    this.trafficSignalLamps.forEach((l) => {
      l.red.dispose();
      l.yellow.dispose();
      l.green.dispose();
    });
    this.trafficSignalLamps.clear();
    this.cityRefs?.dispose();
    this.mansionEstate?.dispose();
    this.mansionEstate = null;
    this.streetDetails?.dispose();
    this.streetDetails = null;
    this.heroStreet?.dispose();
    this.heroStreet = null;
    this.csm?.dispose();
    this.csm = null;
    delete (window as unknown as Record<string, unknown>).__UNRULED_DEBUG__;
    this.indiaStatesRefs?.dispose();
    this.indiaStatesRefs = null;
    this.constructionSys?.dispose();
    this.constructionSys = null;
    this.snowTileMesh?.dispose();
    this.snowTileGeo.dispose();
    this.snowTileMat.dispose();
    this.textures.dispose();
    this.sprayMesh.geometry.dispose();
    (this.sprayMesh.material as THREE.Material).dispose();
    for (const sMat of this.smokeMats) {
      sMat.dispose();
    }
    this.smokeMats.length = 0;
    this.smokeSprites.length = 0;
    this.smokeGroup.clear();
    this.smokeTex.dispose();
    this.scarMesh.geometry.dispose();
    (this.scarMesh.material as THREE.Material).dispose();
    this.flakePoints.geometry.dispose();
    (this.flakePoints.material as THREE.Material).dispose();
    this.envRenderTarget?.dispose();
    this.cc0Assets?.dispose();
    this.mirrorCubeRT?.dispose();
    this.postPipeline?.dispose();
    this.physicsWorker?.dispose();
    this.physicsWorker = null;
    this.spatialChunks.clear();
    this.lodManager.clear();
    this.scene.remove(this.streamedInteriors.rootGroup);
    this.streamedInteriors.dispose();
    this.worldItemSys.dispose();
    if (this.parkedCraft) {
      this.scene.remove(this.parkedCraft.group);
      this.parkedCraft.dispose();
      this.parkedCraft = null;
    }
    this.boardedTransit = null;
    this.saveTravelState();
    this.scene.remove(this.shopInteriorLight);
    this.gpsBeaconBeam.geometry.dispose();
    (this.gpsBeaconBeam.material as THREE.Material).dispose();
    this.gpsBeaconRing.geometry.dispose();
    (this.gpsBeaconRing.material as THREE.Material).dispose();
    this.scene.remove(this.gpsBeaconGroup);
    this.pmremGenerator?.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
