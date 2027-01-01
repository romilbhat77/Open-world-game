import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSM } from 'three/addons/csm/CSM.js';
import { Cc0AssetBundle, loadPolyHavenCc0Assets } from './rendering/cc0Assets';
import { WorldLodManager } from './rendering/lodManager';
import { createPostPipeline, PostPipeline } from './rendering/postPipeline';
import {
  applyCarPaintFlakeShader,
  applyNightWindowShader,
  applySnowPbrShader,
  applyWeatheredWallShader,
  applyWetRoadPbrShader,
  createShaderUniformRegistry,
  createWaterShaderMaterial,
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
import { buildIndiaStatesWorld, BuiltStatesRefs } from './models/indiaStatesBuilder';
import { buildBuildingInterior, INTERIOR_ORIGIN_Y, InteriorSceneRef } from './models/interiors';
import { createPlowTruck, PlowTruckRig } from './models/plowTruck';
import { buildStreetDetailsSystem, StreetLifeSystem } from './models/streetDetails';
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
import { CockpitInteriorRig } from './models/vehicleInterior';
import {
  CharacterRig,
  createPersonCharacter,
  createRoadVehicle,
  GenericVehicleRig,
  getVehicleCollisionRadius,
  getVehicleDisplayName,
} from './models/vehicles';
import { createGameTextures, GameTextures } from './textures';
import {
  AABB,
  aabbToObb,
  applyCollisionImpulse,
  bodyToObb,
  createRigidBody,
  FIXED_DT,
  FixedTimestepLoop,
  getVehiclePhysicsProps,
  integrateRigidBody,
  raycastAabb2D,
  resolveCircleVsAabbs,
  resolveObbSatMtv,
  RigidBodyState,
} from './physics/deterministicPhysics';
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
  DAY_NIGHT_CONFIG,
  QUALITY_PRESETS,
  QualityPresetId,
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
  FlightStatus,
  GamePhase,
  getComboMultiplier,
  getNextComboThreshold,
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

const TRAIN_TRIP_SECONDS = 330; // ~5.5 minutes real travel time Srinagar <-> Jammu!
const TRAIN_DWELL_SECONDS = 12;

const TILE_STEP = 2.4;
const MAX_SPRAY = 240;
const MAX_SMOKE = 95;
const MAX_FLAKES = 420;

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _colorTmp = new THREE.Color();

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
  rigidBody?: RigidBodyState;
  dynamics?: VehicleDynamicsState;
  dispose: () => void;
}

interface PedestrianEntity {
  rig: CharacterRig;
  x: number;
  z: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: 1 | -1;
  speed: number;
  walkPhase: number;
  isSoldier?: boolean;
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
  private isSoftwareGl: boolean;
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
  private savedFog: THREE.FogExp2 | null = null;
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
  private driverRig: CharacterRig;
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
  private physicsLoop = new FixedTimestepLoop(FIXED_DT);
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
  private lastChunkVersion = -1;
  private lastCityLoaded = false;

  // Quality, Day/Night cycle & toggleable FPS/frame-time profiler
  private perfTracker = new PerfTracker();
  private qualityPreset: QualityPresetId = 'medium';
  private timeOfDay: number = DAY_NIGHT_CONFIG.defaultHour;
  private dayNightAuto = true;
  private showPerfOverlay = false;
  private showTexelOverlay = false;
  private lastPhysicsMs = 0.4;
  private sunOffsetX = 42;
  private sunOffsetY = 62;
  private sunOffsetZ = 36;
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
  private heldItemMesh: THREE.Group | null = null;
  private heldItemIdx = 0;

  // World features: Day/Night sky bodies, FASTag toll plazas, jungle wildlife, coastal world, flashlight & scars
  private skyCelestials: SkyCelestials;
  private tollPlazas: TollPlazaSystem;
  private jungleWildlife: JungleWildlifeSystem;
  private coastalWorld: CoastalWorldSystem;
  private rescueCrowd: { group: THREE.Group; dispose: () => void } | null = null;
  private scarGroup = new THREE.Group();
  private impactScars: THREE.Mesh[] = [];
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
  private sorryCooldown = 0;
  private tollMessages: Array<{ id: number; title: string; body: string; time: string }> = [];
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

  private smokeMesh: THREE.InstancedMesh;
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
  private pmremGenerator: THREE.PMREMGenerator;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private postPipeline: PostPipeline | null = null;
  private cc0Assets: Cc0AssetBundle | null = null;
  private shaderRegistry: ShaderUniformHandles = createShaderUniformRegistry();
  private lodManager: WorldLodManager = new WorldLodManager();
  private camPosSpring: CameraSpringState = createCameraSpring(-18, 5, 0);
  private camLookSpring: CameraSpringState = createCameraSpring(-8, 1.8, 0);
  private mirrorCubeRT: THREE.WebGLCubeRenderTarget;
  private mirrorCubeCam: THREE.CubeCamera;
  private streetDetails: StreetLifeSystem | null = null;
  private heroStreet: HeroStreetSystem | null = null;
  private csm: CSM | null = null;
  private csmPatchedMats = new WeakSet<THREE.Material>();
  private debugViewLock: { pos: THREE.Vector3; look: THREE.Vector3 } | null = null;
  private footStepTurnSway = 0;

  constructor(container: HTMLElement, onSnapshot: (snap: HudSnapshot) => void) {
    this.container = container;
    this.onSnapshot = onSnapshot;
    this.save = loadSaveData();
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.audio = new CozySynthAudio(this.save.muted);

    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.qualityPreset = this.save.qualityPreset ?? 'medium';
    const initialQuality = QUALITY_PRESETS[this.qualityPreset];
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl && this.qualityPreset !== 'low',
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = initialQuality.toneMappingExposure;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, initialQuality.pixelRatioCap),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl && initialQuality.shadowsEnabled;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xbdd7ee);
    this.scene.fog = new THREE.FogExp2(0xc8def0, 0.00125);

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;

    // Stream real CC0 Poly Haven 1K HDRI + PBR maps asynchronously (instant RoomEnvironment fallback)
    void loadPolyHavenCc0Assets(this.renderer, this.pmremGenerator, this.scene).then((bundle) => {
      if (this.disposed) {
        bundle.dispose();
        return;
      }
      this.cc0Assets = bundle;
      this.heroStreet?.applyCc0Maps(bundle);
      if (bundle.barkNor && this.cityRefs) {
        this.cityRefs.group.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh && mesh.material instanceof THREE.MeshStandardMaterial && mesh.material.color.getHex() === 0x4b3628) {
            mesh.material.normalMap = bundle.barkNor;
            mesh.material.normalScale.set(1.35, 1.35);
            mesh.material.needsUpdate = true;
          }
        });
      }
    });

    // Live CubeCamera for cockpit rear-view & side mirror reflections
    this.mirrorCubeRT = new THREE.WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
    });
    this.mirrorCubeCam = new THREE.CubeCamera(0.45, 320, this.mirrorCubeRT);
    this.scene.add(this.mirrorCubeCam);

    // Immersive natural human-eye FOV (60 deg) with tight near plane for cockpit interior clarity
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.18, 2600);
    this.camera.position.set(-18, 5, 0);
    this.camera.lookAt(-8, 1.8, 0);

    // Post-Processing Pipeline: RenderPass -> multi-ring crevice/contact AO -> Bloom -> Cinematic Grade -> SMAA -> OutputPass
    if (!this.isSoftwareGl) {
      const aoEnabled = this.qualityPreset === 'high' || this.qualityPreset === 'ultra';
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

    // Initialize solar direction from low winter afternoon hour before building CSM cascades
    const initSolar = computeSolarPosition(new Date(), this.timeOfDay, DAY_NIGHT_CONFIG.latitudeDeg, DAY_NIGHT_CONFIG.dayOfYear);
    this.sunOffsetX = initSolar.x;
    this.sunOffsetY = Math.max(8, initSolar.y + 6);
    this.sunOffsetZ = initSolar.z;

    // Warm/cool 3-point outdoor lighting rig balanced for crisp ACESFilmic HDR range
    this.hemiLight = new THREE.HemisphereLight(0x88b8e6, 0x5c6875, 0.64);
    this.scene.add(this.hemiLight);

    const shadowsOn = !this.isSoftwareGl && initialQuality.shadowsEnabled;
    if (shadowsOn) {
      this.csm = new CSM({
        maxFar: 165,
        cascades: 3,
        mode: 'practical',
        parent: this.scene,
        shadowMapSize: Math.min(2048, initialQuality.shadowMapSize),
        lightDirection: new THREE.Vector3(-this.sunOffsetX, -this.sunOffsetY, -this.sunOffsetZ).normalize(),
        camera: this.camera,
        lightIntensity: 1.45,
        lightNear: 0.5,
        lightFar: 320,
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
    this.sunLight.shadow.mapSize.width = this.isSoftwareGl ? 512 : initialQuality.shadowMapSize;
    this.sunLight.shadow.mapSize.height = this.isSoftwareGl ? 512 : initialQuality.shadowMapSize;
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const sd = 52;
    this.sunLight.shadow.camera.left = -sd;
    this.sunLight.shadow.camera.right = sd;
    this.sunLight.shadow.camera.top = sd;
    this.sunLight.shadow.camera.bottom = -sd;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 2.2;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0xb8d8ff, 0.32);
    this.rimLight.position.set(-55, 32, -45);
    this.scene.add(this.rimLight);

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

    // Pooled soft smoke puffs
    const smokeGeo = new THREE.IcosahedronGeometry(0.28, 1);
    const smokeMat = new THREE.MeshStandardMaterial({
      color: 0xeaf0f6,
      roughness: 1.0,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.smokeMesh = new THREE.InstancedMesh(smokeGeo, smokeMat, MAX_SMOKE);
    this.smokeMesh.frustumCulled = false;
    for (let i = 0; i < MAX_SMOKE; i++) {
      this.smokeParticles.push({ active: false, x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, size: 1, gold: false });
      _dummy.position.set(0, -500, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, _dummy.matrix);
    }
    this.smokeMesh.instanceMatrix.needsUpdate = true;
    this.scene.add(this.smokeMesh);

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
    this.driverRig = createPersonCharacter(0xd99b1e, 0x1c2228, this.textures, true);
    this.driverRig.root.add(createContactShadowDisc(this.textures.contactShadow, 0.62, 0.56, 0.62, 0.025));
    this.driverRig.root.visible = false;
    this.applyOutfit(this.outfit);
    this.scene.add(this.driverRig.root);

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
    this.scene.add(this.scarGroup);

    // Real 3D Phone Flashlight SpotLight cone
    this.flashlightLight = new THREE.SpotLight(0xfff6dd, 0, 58, Math.PI * 0.24, 0.45, 1.3);
    this.flashlightLight.castShadow = false;
    this.scene.add(this.flashlightLight);
    this.scene.add(this.flashlightTarget);
    this.flashlightLight.target = this.flashlightTarget;

    this.layout = getCityLayout(this.save.highestStage);
    this.buildExpressTrain();
    this.loadStage(this.save.highestStage, false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    this.emitSnapshot();
    this.lastFrameTime = performance.now();
    this.scheduleNextFrame();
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

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = Math.max(0.0005, (now - this.lastFrameTime) / 1000);
    this.lastFrameTime = now;

    const frameStartMs = now;
    if (!this.contextLost) {
      // Deterministic fixed-timestep physics loop (dt = 1/60s) with accumulator
      // Pause world simulation (NOT the render loop!) while the in-game computer desktop UI is open
      if (!this.computerOpen) {
        const physStart = performance.now();
        const stepRes = this.physicsLoop.step(rawDt, (fixedDt) => {
          this.elapsedClock += fixedDt;
          this.updateSimulation(fixedDt);
        });
        this.lastPhysicsMs = performance.now() - physStart;
        this.snapshotAccum += stepRes.clampedDt;
        this.updateLiveMirrorReflections(stepRes.clampedDt);
      } else {
        this.snapshotAccum += Math.min(rawDt, 0.1);
      }
      const q = QUALITY_PRESETS[this.qualityPreset];
      if (this.csm && !this.insideBuilding) {
        this.csm.update();
      }
      if (this.postPipeline && !this.isSoftwareGl && !this.insideBuilding) {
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
    } else {
      this.snapshotAccum += Math.min(rawDt, 0.1);
    }
    this.perfTracker.recordFrame(performance.now() - frameStartMs, this.lastPhysicsMs);

    if (this.snapshotAccum >= 0.08 || this.popups.length > 0) {
      this.snapshotAccum = 0;
      this.emitSnapshot();
    }

    this.scheduleNextFrame();
  };

  private getPlayerFocus(): { x: number; z: number; yaw: number } {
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
    this.updateWaterAndBoats(dt);
    this.updateAnimals(dt);
    this.updatePetsAndBirds(dt);
    this.updateAirplanesAndSports(dt);
    this.updateAmusementPark(dt);
    this.updateExpressTrain(dt);
    this.updateSmoke(dt);
    this.updateSpray(dt);
    this.updateBells(dt);
    this.updatePedestrians(dt);
    this.updateWorldSystems(dt);
    this.updateTrafficVehicles(dt);
    this.updateBookedRide(dt);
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
    this.constructionSys?.update(dt);
    for (const v of this.vehicles) {
      if (v.kind === 'concrete_mixer') {
        const drum = v.bodyPivot.getObjectByName('mixer_drum');
        if (drum) drum.rotation.x += dt * (Math.abs(v.speed) > 0.5 ? 2.4 : 0.7);
      }
    }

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

    // Update prayer audio based on current location (inside or near shrine)
    this.updatePrayerAmbience();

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
    this.audio.updateAmbientLandscape(
      dt,
      `${this.currentStateKind} ${this.currentDistrictName}`,
      this.timeOfDay,
      crowdFactor,
      reverbZone,
    );

    // Update street life: morning valley mist, streetlight night pools, snow footprints & cold exhaust plumes
    if (this.streetDetails && !this.insideBuilding) {
      const pSpeed = this.playerMode === 'on_foot' ? this.currentSpeedKmh / 3.6 : Math.abs(this.activeVehicle?.speed ?? 0);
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
        this.vehicles.map((v) => ({
          x: v.x,
          y: v.y,
          z: v.z,
          yaw: v.yaw,
          speed: v.speed,
          radius: v.radius,
          active: v === this.activeVehicle || Math.abs(v.aiSpeed ?? 0) > 0.5,
        })),
      );
    }
    if (this.heroStreet && !this.insideBuilding) {
      this.heroStreet.update(dt, this.elapsedClock, nightAmt, this.lastSnowFactor);
    }

    if (!this.insideBuilding) {
      const qCull = QUALITY_PRESETS[this.qualityPreset];
      this.lodManager.update(this.camera, qCull.farCullDistance / 640);
      const actSpd = this.playerMode === 'on_foot' ? this.currentSpeedKmh / 3.6 : Math.abs(this.activeVehicle?.speed ?? 0);
      this.jungleWildlife.update(dt, this.elapsedClock, focus.x, focus.z, actSpd);
      this.coastalWorld.update(this.elapsedClock);
      this.updateRescueSequence(dt);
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
          this.emitSnapshot();
        },
      );
    }
    // Phone Flashlight spotlight tracking player forward view
    if (this.flashlightOn && !this.computerOpen) {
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
      this.indiaStatesRefs.updateStreaming(focus.x, focus.z, dt, this.elapsedClock, this.timeOfDay, activeSpd);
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
    if (!this.insideBuilding) {
      this.updateBiomeAtmosphere(dt, focus.x);
      this.updateFallingSnow(dt, focus.x, focus.z);
    } else {
      this.updateNearbyPersonIndoor();
    }

    if (this.phase === 'title') {
      // Sweeping low street-level cinematic shot showcasing Srinagar Boulevard, shops, bikes & Yellow JCB!
      this.titleOrbitAngle += dt * 0.14;
      const sx = this.layout.spawn.x;
      const sz = this.layout.spawn.z;
      this.camera.position.set(
        sx - Math.cos(this.titleOrbitAngle) * 14.5,
        4.8 + Math.sin(this.elapsedClock * 0.3) * 0.4,
        sz + Math.sin(this.titleOrbitAngle) * 10.5,
      );
      this.camera.lookAt(sx + 8, 2.2, sz);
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
      const macZ = this.activeInterior.macZone;
      this.nearMacLaptop = Boolean(macZ && Math.hypot(macZ.x - this.interiorPlayerX, macZ.z - this.interiorPlayerZ) <= macZ.radius);
      const winZ = this.activeInterior.windowsPcZone;
      this.nearWindowsPc = Boolean(winZ && Math.hypot(winZ.x - this.interiorPlayerX, winZ.z - this.interiorPlayerZ) <= winZ.radius);
      const dressZ = this.activeInterior.dressingZone;
      this.nearDressingRoom = Boolean(dressZ && Math.hypot(dressZ.x - this.interiorPlayerX, dressZ.z - this.interiorPlayerZ) <= dressZ.radius);
      const bookZ = this.activeInterior.bookshelfZone;
      this.nearBookshelf = Boolean(bookZ && Math.hypot(bookZ.x - this.interiorPlayerX, bookZ.z - this.interiorPlayerZ) <= bookZ.radius);
      const chairZ = this.activeInterior.chairZone;
      this.nearChair = Boolean(chairZ && Math.hypot(chairZ.x - this.interiorPlayerX, chairZ.z - this.interiorPlayerZ) <= chairZ.radius);
      const bedZ = this.activeInterior.bedZone;
      this.nearBed = Boolean(bedZ && Math.hypot(bedZ.x - this.interiorPlayerX, bedZ.z - this.interiorPlayerZ) <= bedZ.radius);

      this.nearComputer = this.nearMacLaptop || this.nearWindowsPc;

      // Lying on bed with natural automatic sleeping posture cycling (Back -> Left Side -> Right Side)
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

      // Sitting on sofa or library reading chair
      if (this.playerPosture === 'sitting' && chairZ) {
        if (Math.abs(throttle) > 0.25 || Math.abs(steer) > 0.25) {
          this.standUpFromPosture();
        } else {
          this.driverRig.leftLeg.rotation.x = -1.32;
          this.driverRig.rightLeg.rotation.x = -1.32;
          this.driverRig.leftArm.rotation.x = -0.5;
          this.driverRig.rightArm.rotation.x = this.phoneOpen ? -1.4 : -0.45;
          this.driverRig.head.rotation.x = this.phoneOpen ? 0.34 : 0.02;
          if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen;
          this.driverRig.root.position.set(chairZ.seatX, INTERIOR_ORIGIN_Y - 0.12, chairZ.seatZ);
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
      if (Math.abs(throttle) > 0.05) {
        const fwdX = Math.sin(this.footYaw);
        const fwdZ = Math.cos(this.footYaw);
        const dirMult = throttle > 0 ? 1 : 0.6;
        const nx = this.interiorPlayerX + fwdX * walkSpeed * throttle * dirMult * dt;
        const nz = this.interiorPlayerZ + fwdZ * walkSpeed * throttle * dirMult * dt;
        const clampedX = THREE.MathUtils.clamp(nx, -this.activeInterior.halfW, this.activeInterior.halfW);
        const clampedZ = THREE.MathUtils.clamp(nz, -this.activeInterior.halfD, this.activeInterior.halfD);
        // Solid collision against interior partition walls, counters & furniture!
        const intCol =
          this.activeInterior.obstacleBoxes.length > 0
            ? resolveCircleVsAabbs(clampedX, clampedZ, 0.42, this.activeInterior.obstacleBoxes)
            : { x: clampedX, z: clampedZ, hit: false };
        this.interiorPlayerX = THREE.MathUtils.clamp(intCol.x, -this.activeInterior.halfW, this.activeInterior.halfW);
        this.interiorPlayerZ = THREE.MathUtils.clamp(intCol.z, -this.activeInterior.halfD, this.activeInterior.halfD);

        this.footWalkPhase += dt * (wantsBoost ? 13 : 8.5);
        const swing = Math.sin(this.footWalkPhase) * 0.55;
        this.driverRig.leftLeg.rotation.x = swing;
        this.driverRig.rightLeg.rotation.x = -swing;
        this.driverRig.leftArm.rotation.x = -swing * 0.75;
        this.driverRig.rightArm.rotation.x = swing * 0.75;
        const onBathTile = this.insideBuilding.kind === 'house' && this.interiorPlayerX > 7.4 && this.interiorPlayerZ < -5.2;
        this.audio.playFootstep(onBathTile ? 'tile' : 'wood', wantsBoost);
      } else {
        this.driverRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.leftLeg.rotation.x, 0, 12, dt);
        this.driverRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.rightLeg.rotation.x, 0, 12, dt);
        this.driverRig.leftArm.rotation.x = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.x, 0, 12, dt);
        this.driverRig.rightArm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.x, 0, 12, dt);
      }

      // True Physical Step-by-Step Staircase Elevation (NO teleport jump on first step!)
      let targetY = 0;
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
          targetY = THREE.MathUtils.lerp(ramp.yStart, ramp.yEnd, THREE.MathUtils.clamp(t, 0, 1));
          break;
        }
      }
      if (targetY === 0 && this.activeInterior.totalFloors >= 2 && this.interiorPlayerZ < -this.activeInterior.halfD * 0.45 && this.interiorPlayerY > this.activeInterior.floorHeight * 0.5) {
        targetY = this.activeInterior.floorHeight;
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
        this.currentFloor = this.interiorPlayerY > this.activeInterior.floorHeight * 0.5 ? 2 : 1;
      }

      // Real 3D Phone-holding arm & head tilt animation indoors!
      if (this.phoneOpen) {
        this.driverRig.rightArm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.x, -1.38, 12, dt);
        this.driverRig.head.rotation.x = THREE.MathUtils.damp(this.driverRig.head.rotation.x, 0.34, 12, dt);
      } else {
        this.driverRig.head.rotation.x = THREE.MathUtils.damp(this.driverRig.head.rotation.x, 0, 12, dt);
      }
      if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen;

      this.driverRig.root.position.set(this.interiorPlayerX, INTERIOR_ORIGIN_Y + this.interiorPlayerY, this.interiorPlayerZ);
      this.driverRig.root.rotation.y = this.footYaw;
      this.driverRig.root.visible = this.isChaseCamera();
    } else if (this.playerMode === 'on_foot') {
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
      this.currentSpeedKmh = Math.abs(throttle) > 0.05 ? Math.round(walkSpeed * Math.abs(throttle) * 3.6) : 0;
      this.currentAltitudeM = 0;
      this.boostCharge = Math.min(1, this.boostCharge + dt * 0.35);
      this.footYaw += steer * 3.0 * dt;

      if (Math.abs(throttle) > 0.05) {
        const fwdX = Math.sin(this.footYaw);
        const fwdZ = Math.cos(this.footYaw);
        const dirMult = throttle > 0 ? 1 : 0.65;
        const nx = THREE.MathUtils.clamp(this.footX + fwdX * walkSpeed * throttle * dirMult * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        const nz = THREE.MathUtils.clamp(this.footZ + fwdZ * walkSpeed * throttle * dirMult * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        const res = this.resolveCollisions(nx, nz, 0.58);
        this.footX = res.x;
        this.footZ = res.z;

        if (inWater) {
          // Real prone horizontal freestyle swimming: rotating arms pulling with bent elbows + flutter-kick feet!
          this.footWalkPhase += dt * (wantsSprint ? 10.5 : 7.6);
          const stroke = this.footWalkPhase;
          // Alternating overhead freestyle arm crawl
          this.driverRig.leftArm.rotation.x = -Math.PI * 0.52 + Math.sin(stroke) * 1.45;
          this.driverRig.rightArm.rotation.x = -Math.PI * 0.52 + Math.sin(stroke + Math.PI) * 1.45;
          this.driverRig.leftArm.rotation.z = 0.25 + Math.max(0, Math.cos(stroke)) * 0.45;
          this.driverRig.rightArm.rotation.z = -0.25 - Math.max(0, Math.cos(stroke + Math.PI)) * 0.45;
          // Real elbow bend on pull-through phase
          if (this.driverRig.leftForearm) {
            this.driverRig.leftForearm.rotation.x = -0.45 - Math.max(0, Math.cos(stroke)) * 0.85;
          }
          if (this.driverRig.rightForearm) {
            this.driverRig.rightForearm.rotation.x = -0.45 - Math.max(0, Math.cos(stroke + Math.PI)) * 0.85;
          }
          // Continuous rapid flutter kick with both feet/legs!
          const kick = Math.sin(stroke * 2.2) * 0.52;
          this.driverRig.leftLeg.rotation.x = kick;
          this.driverRig.rightLeg.rotation.x = -kick;
          // Prone horizontal swimmer body angle!
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, Math.PI * 0.45, 9, dt);
        } else {
          this.footWalkPhase += dt * (isSprinting ? 14.5 : 9.2);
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
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, isSprinting ? 0.14 : 0, 10, dt);
          const stepSurf = Math.abs(this.footZ) <= 9.5 ? 'asphalt' : this.lastSnowFactor > 0.18 ? 'snow' : 'gravel';
          this.audio.playFootstep(stepSurf, isSprinting);
        }

        this.footStepTurnSway = THREE.MathUtils.damp(this.footStepTurnSway, -steer * 0.14, 9, dt);
        this.driverRig.root.rotation.z = this.footStepTurnSway;
      } else {
        if (inWater) {
          // Gentle real treading water motion (both arms sculling + gentle kicking legs)
          const tPhase = this.elapsedClock * 3.4;
          this.driverRig.leftLeg.rotation.x = Math.sin(tPhase) * 0.32;
          this.driverRig.rightLeg.rotation.x = -Math.sin(tPhase) * 0.32;
          this.driverRig.leftArm.rotation.x = -0.55 + Math.cos(tPhase) * 0.25;
          this.driverRig.rightArm.rotation.x = -0.55 - Math.cos(tPhase) * 0.25;
          this.driverRig.leftArm.rotation.z = 0.55 + Math.sin(tPhase) * 0.22;
          this.driverRig.rightArm.rotation.z = -0.55 - Math.sin(tPhase) * 0.22;
          if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = -0.75;
          if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = -0.75;
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, 0.22, 8, dt);
        } else {
          this.driverRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.leftLeg.rotation.x, 0, 12, dt);
          this.driverRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.driverRig.rightLeg.rotation.x, 0, 12, dt);
          this.driverRig.leftArm.rotation.x = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.x, 0, 12, dt);
          this.driverRig.rightArm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.x, 0, 12, dt);
          this.driverRig.leftArm.rotation.z = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.z, 0, 12, dt);
          this.driverRig.rightArm.rotation.z = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.z, 0, 12, dt);
          if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = THREE.MathUtils.damp(this.driverRig.leftForearm.rotation.x, -0.28, 12, dt);
          if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightForearm.rotation.x, -0.28, 12, dt);
          this.driverRig.root.rotation.x = THREE.MathUtils.damp(this.driverRig.root.rotation.x, 0, 10, dt);
        }
        this.footStepTurnSway = THREE.MathUtils.damp(this.footStepTurnSway, 0, 10, dt);
        this.driverRig.root.rotation.z = this.footStepTurnSway;
      }

      // Real 3D Phone-holding arm & head tilt animation outdoors!
      if (this.phoneOpen && !inWater) {
        this.driverRig.rightArm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.x, -0.55, 12, dt);
        if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = THREE.MathUtils.damp(this.driverRig.rightForearm.rotation.x, -1.18, 12, dt);
        this.driverRig.head.rotation.x = THREE.MathUtils.damp(this.driverRig.head.rotation.x, 0.34, 12, dt);
      } else {
        this.driverRig.head.rotation.x = THREE.MathUtils.damp(this.driverRig.head.rotation.x, 0, 12, dt);
      }
      if (this.driverRig.phoneProp) this.driverRig.phoneProp.visible = this.phoneOpen && !inWater;

      // Interactive Hand Actions: exercise, pickup, wave, stretch & clap (animated across arms, elbows, torso & legs!)
      if (this.handAction !== 'none' && !inWater && !this.phoneOpen) {
        this.handActionTimer += dt;
        const ht = this.handActionTimer;
        if (this.handAction === 'pickup') {
          const prog = Math.min(1, ht / 1.1);
          const bend = Math.sin(prog * Math.PI);
          this.driverRig.root.rotation.x = bend * 0.55;
          this.driverRig.leftArm.rotation.x = -bend * 1.15;
          this.driverRig.rightArm.rotation.x = -bend * 1.25;
          if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = -0.35 - bend * 0.45;
          if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = -0.35 - bend * 0.45;
          if (ht >= 1.1) {
            this.finishPickupItem();
            this.handAction = 'none';
            this.handActionTimer = 0;
            this.emitSnapshot();
          }
        } else if (this.handAction === 'curls') {
          const cL = 0.5 + 0.5 * Math.sin(ht * 4.2);
          const cR = 0.5 + 0.5 * Math.sin(ht * 4.2 + Math.PI);
          this.driverRig.leftArm.rotation.x = -0.18;
          this.driverRig.rightArm.rotation.x = -0.18;
          if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = -0.3 - cL * 1.45;
          if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = -0.3 - cR * 1.45;
        } else if (this.handAction === 'pushups') {
          // Realistic athletic push-up: smooth drop into plank, straight body pivoted at toes,
          // vertical forearms over planted hands, elbows flaring ~40° outward on descent,
          // controlled asymmetric tempo (slow lower -> brief bottom hold -> crisp drive up).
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
          const plankAngle = THREE.MathUtils.lerp(1.13, 1.40, depth) * enterBlend;
          const upperBack = (0.06 + depth * 0.94) * enterBlend;
          this.driverRig.root.rotation.x = plankAngle;
          this.driverRig.root.rotation.z = 0;
          // Anchor toes flush on ground surface with zero floor clipping
          this.driverRig.root.position.y = this.footBody.y + 0.08 * enterBlend;
          // Rigid straight plank legs & core
          this.driverRig.leftLeg.rotation.set(0.02 * enterBlend, 0, -0.04 * enterBlend);
          this.driverRig.rightLeg.rotation.set(0.02 * enterBlend, 0, 0.04 * enterBlend);
          // Upper arms swing back along ribs as chest lowers; controlled ~40° elbow flare
          this.driverRig.leftArm.rotation.set(-plankAngle + upperBack, 0, (-0.08 - depth * 0.42) * enterBlend);
          this.driverRig.rightArm.rotation.set(-plankAngle + upperBack, 0, (0.08 + depth * 0.42) * enterBlend);
          // Forearms counter-rotate so hands stay planted straight under shoulders
          if (this.driverRig.leftForearm) {
            this.driverRig.leftForearm.rotation.set(-upperBack * 1.08, 0, (0.08 + depth * 0.36) * enterBlend);
          }
          if (this.driverRig.rightForearm) {
            this.driverRig.rightForearm.rotation.set(-upperBack * 1.08, 0, (-0.08 - depth * 0.36) * enterBlend);
          }
          // Neutral neck looking slightly forward at the floor
          this.driverRig.head.rotation.x = (-0.52 - (1 - depth) * 0.16) * enterBlend;
        } else if (this.handAction === 'jacks') {
          const jj = 0.5 + 0.5 * Math.sin(ht * 5.6);
          this.driverRig.leftArm.rotation.z = 0.15 + jj * 2.45;
          this.driverRig.rightArm.rotation.z = -0.15 - jj * 2.45;
          this.driverRig.leftLeg.rotation.z = -jj * 0.34;
          this.driverRig.rightLeg.rotation.z = jj * 0.34;
          this.driverRig.root.position.y += jj * 0.16;
        } else if (this.handAction === 'stretch') {
          this.driverRig.leftArm.rotation.x = -2.85;
          this.driverRig.rightArm.rotation.x = -2.85;
          this.driverRig.root.rotation.z = Math.sin(ht * 1.8) * 0.22;
        } else if (this.handAction === 'wave') {
          this.driverRig.rightArm.rotation.x = -0.35;
          this.driverRig.rightArm.rotation.z = -2.35 + Math.sin(ht * 8.5) * 0.35;
          if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = -0.45 + Math.sin(ht * 8.5) * 0.2;
        } else if (this.handAction === 'clap') {
          const cl = Math.abs(Math.sin(ht * 7.2));
          this.driverRig.leftArm.rotation.x = -1.1;
          this.driverRig.rightArm.rotation.x = -1.1;
          this.driverRig.leftArm.rotation.z = -0.35 + cl * 0.55;
          this.driverRig.rightArm.rotation.z = 0.35 - cl * 0.55;
          if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = -0.5;
          if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = -0.5;
        }
      } else {
        this.driverRig.leftLeg.rotation.z = THREE.MathUtils.damp(this.driverRig.leftLeg.rotation.z, 0, 12, dt);
        this.driverRig.rightLeg.rotation.z = THREE.MathUtils.damp(this.driverRig.rightLeg.rotation.z, 0, 12, dt);
        this.driverRig.leftArm.rotation.z = THREE.MathUtils.damp(this.driverRig.leftArm.rotation.z, 0, 12, dt);
        this.driverRig.rightArm.rotation.z = THREE.MathUtils.damp(this.driverRig.rightArm.rotation.z, 0, 12, dt);
        if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.z = THREE.MathUtils.damp(this.driverRig.leftForearm.rotation.z, 0, 12, dt);
        if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.z = THREE.MathUtils.damp(this.driverRig.rightForearm.rotation.z, 0, 12, dt);
      }

      // Second-order spring-damper scarf cloth physics lagging behind walking/turning + shared wind field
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

      // Two-foot ground-height IK check on slopes/curbs (drops hips subtly so downhill leg never stretches)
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

      // Solid separation: Player on foot never penetrates parked/moving cars, pedestrians, or jungle wildlife!
      const sep = this.resolvePersonVsEntities(this.footX, this.footZ, 0.56);
      this.footX = sep.x;
      this.footZ = sep.z;

      // Newtonian vertical kinematics: slope/curb foot climbing on land, surface + deep diving in water!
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
        if (this.keys.has(this.keybinds.jumpBoost) && this.footBody.grounded && !this.phoneOpen) {
          this.footBody.vy = 6.2;
          this.footBody.grounded = false;
          this.audio.playFootstep('asphalt', true);
        }
        integrateRigidBody(this.footBody, 0, 0, 0, 0, dt, groundY, 1.0);
        // Smooth step-up climbing over curbs, roads, ramps & high-slope land!
        if (this.footBody.y < groundY) {
          this.footBody.y = groundY;
          this.footBody.vy = Math.max(0, this.footBody.vy);
          this.footBody.grounded = true;
        }
        if (!this.footBody.grounded) {
          if (this.driverRig.leftForearm) this.driverRig.leftForearm.rotation.x = -1.1;
          if (this.driverRig.rightForearm) this.driverRig.rightForearm.rotation.x = -1.1;
        }
      }

      this.driverRig.root.position.set(this.footX, this.footBody.y, this.footZ);
      this.driverRig.root.rotation.y = this.footYaw;
      this.driverRig.root.visible = this.isChaseCamera();

      this.updateNearbyInteractables(this.footX, this.footZ);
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
        const maxFwd = baseMax * (this.isBoosting ? 1.65 : onHighway ? 1.35 : 1.0);
        const maxRev = baseMax * 0.45;
        const isRoadCar = !isJcb && !isTwoWheeler && !isHeli;
        this.currentThrottle = throttle;
        this.currentBraking = (throttle < -0.05 && v.speed > 0.5) || (throttle > 0.05 && v.speed < -0.5);

        let dynPitch = 0;
        let dynRoll = 0;
        let dynHeave = 0;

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
            throttle,
            steer,
            this.isBoosting,
            estAltitudeM,
            surfaceGrip,
            dt,
          );
          v.speed = THREE.MathUtils.clamp(stepOut.forwardSpeed, -maxRev, maxFwd);
          dyn.vzLocal = v.speed;
          v.yaw += stepOut.yawDelta;
          v.steerAngle = stepOut.steerRad;
          dynPitch = dyn.pitchRad;
          dynRoll = dyn.rollRad;
          dynHeave = dyn.heaveM;
          this.activeAirDensityKgM3 = Number(dyn.airDensityKgM3.toFixed(3));
          this.activeGear = dyn.gear;
          this.activeRpm = dyn.rpm;
        } else {
          const targetSpd = throttle > 0 ? throttle * maxFwd : throttle * maxRev;
          const accelRate = Math.abs(throttle) > 0.05 ? (isJcb ? 4.8 : 7.8) : 4.2;
          v.speed = THREE.MathUtils.damp(v.speed, targetSpd, accelRate, dt);
          const turnFactor = isJcb
            ? Math.max(0.5, Math.min(1, Math.abs(v.speed) / 4.5))
            : Math.min(1, Math.abs(v.speed) / 4.2);
          const revSign = v.speed < -0.5 ? -1 : 1;
          const turnSpeed = (isJcb ? 2.25 + (gripLv - 1) * 0.2 : 3.1) * v.gripBase;
          v.yaw += steer * turnSpeed * turnFactor * revSign * dt;
          v.steerAngle = THREE.MathUtils.damp(v.steerAngle, steer * 0.48, 10, dt);
          this.activeAirDensityKgM3 = Number(getAirDensityAtAltitude(this.currentStateId === 'jk' ? 1585 : 100).toFixed(3));
          this.activeGear = v.speed < -0.5 ? -1 : Math.abs(v.speed) < 0.8 ? 0 : Math.min(6, 1 + Math.floor(Math.abs(v.speed) / 8));
          this.activeRpm = Math.round(900 + Math.min(1, Math.abs(v.speed) / Math.max(8, maxFwd)) * 5200);
        }

        const fwdX = Math.sin(v.yaw);
        const fwdZ = Math.cos(v.yaw);
        const nextX = THREE.MathUtils.clamp(v.x + fwdX * v.speed * dt, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
        const nextZ = THREE.MathUtils.clamp(v.z + fwdZ * v.speed * dt, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        const res = this.resolveVehicleVsWorldSat(v, nextX, nextZ);
        if (res.hit) {
          const impact = Math.abs(v.speed);
          const vb = this.getOrCreateVehicleBody(v);
          // Newton's 3rd Law bounce-back impulse proportional to speed & restitution
          v.speed *= -Math.max(0.24, vb.restitution);
          if (v.dynamics) {
            v.dynamics.vzLocal = v.speed;
            v.dynamics.vxLocal *= 0.25;
          }
          if (impact > 2.8) {
            const prevDmg = this.vehicleDamage.get(v.id) ?? 0;
            const nextDmg = Math.min(100, prevDmg + Math.round(impact * 1.45));
            this.vehicleDamage.set(v.id, nextDmg);
            // Spawn visible impact scar decal on building/tree/wall right at collision point
            this.spawnImpactScar(res.x + Math.sin(v.yaw) * (v.radius * 0.85), 1.05, res.z + Math.cos(v.yaw) * (v.radius * 0.85), v.yaw);
            // Subtle physical dent/crumple feedback on car nose + smoke when damaged!
            this.bodySquash = Math.max(0.86, 1.0 - Math.min(0.14, impact * 0.01));
            this.spawnSmoke(res.x + Math.sin(v.yaw) * 1.2, 0.85, res.z + Math.cos(v.yaw) * 1.2, 0.55, 1.15);
            this.audio.playBump(Math.min(1, impact / 18));
            this.shakeIntensity = Math.min(0.32, this.shakeIntensity + 0.11);
            if (impact > 9.5) {
              this.worldSystems.reportIncident(res.x, res.z, Math.min(1, impact / 22));
            }
          }
        }
        v.x = res.x;
        v.z = res.z;

        // Solid Vehicle <-> Pedestrian collision (Newtonian knock-aside + zero pass-through!)
        for (const p of this.pedestrians) {
          const pdx = p.x - v.x;
          const pdz = p.z - v.z;
          const minD = v.radius + 0.65;
          const dSq = pdx * pdx + pdz * pdz;
          if (dSq < minD * minD) {
            const d = Math.sqrt(dSq) || 0.001;
            const nx = pdx / d;
            const nz = pdz / d;
            const push = minD - d + 0.4;
            p.x += nx * push;
            p.z += nz * push;
            p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
            v.speed *= 0.68;
            if (this.sorryCooldown <= 0) {
              this.sorryCooldown = 2.6;
              this.spawnPopup('Watch out! Sorry!', p.x, 2.3, p.z, '#fde047');
              this.audio.playBump(0.3);
            }
          }
        }
        // Solid Vehicle <-> Streamed Crowd collision (prevents pedestrians clipping into cars!)
        if (this.indiaStatesRefs) {
          const minCrowdD = v.radius + 0.65;
          const minCrowdDSq = minCrowdD * minCrowdD;
          for (const cp of this.indiaStatesRefs.crowdPeople) {
            const cdx = cp.x - v.x;
            const cdz = cp.z - v.z;
            const cdSq = cdx * cdx + cdz * cdz;
            if (cdSq < minCrowdDSq) {
              const cd = Math.sqrt(cdSq) || 0.001;
              const nx = cdx / cd;
              const nz = cdz / cd;
              const push = minCrowdD - cd + 0.35;
              cp.x += nx * push;
              cp.z += nz * push;
              v.speed *= 0.78;
              if (this.sorryCooldown <= 0) {
                this.sorryCooldown = 2.6;
                this.spawnPopup('Sorry! Watch out!', cp.x, 2.3, cp.z, '#fde047');
                this.audio.playBump(0.28);
              }
            }
          }
        }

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
          const dmgPct = this.vehicleDamage.get(v.id) ?? 0;
          if (dmgPct > 45 && Math.random() < dt * 4.5) {
            this.spawnSmoke(v.x + Math.sin(v.yaw) * 1.4, v.y + 1.0, v.z + Math.cos(v.yaw) * 1.4, 0.36, 1.3);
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
          v.y = 0.145 + THREE.MathUtils.clamp(dynHeave, -0.06, 0.06);
        }
        this.bodySquash = THREE.MathUtils.damp(this.bodySquash, 1.0, 10, dt);

        if (isJcb && v.id === 'jcb_hero') {
          this.jcbRig.setBucketFill(0);
          this.jcbRig.bladePivot.position.y = Math.abs(v.speed) > 0.5 ? 0.014 * Math.sin(this.elapsedClock * 18) : 0;

          this.smokeSpawnTimer += dt * (this.isBoosting ? 20 : 6 + Math.abs(v.speed) * 0.7);
          while (this.smokeSpawnTimer >= 1) {
            this.smokeSpawnTimer -= 1;
            for (const tip of this.jcbRig.exhaustTipsLocal) {
              _vec3A.copy(tip).applyAxisAngle(_vec3C.set(0, 1, 0), v.yaw);
              this.spawnSmoke(v.x + _vec3A.x, _vec3A.y, v.z + _vec3A.z, this.isBoosting ? 0.52 : 0.3, 1.15);
            }
          }
        }

        // Keep tires on ground OR sink smoothly beneath water surface when in lake/ocean!
        v.root.position.set(v.x, v.y, v.z);
        v.root.rotation.y = v.yaw;
        v.bodyPivot.rotation.x = this.bodyPitch;

        // Traffic lighting: deceleration-driven brake lights + ~1.5 Hz blinking left/right turn signals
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
        if (v.headlightMat) {
          v.headlightMat.emissiveIntensity = this.isNightTime ? 3.0 : 0.85;
        }
        v.headlightGlowLeft.visible = this.isNightTime;
        v.headlightGlowRight.visible = this.isNightTime && v.kind !== 'motorbike' && v.kind !== 'scooter';
        v.bodyPivot.rotation.z = isTwoWheeler ? -this.bodyRoll : this.bodyRoll;
        v.bodyPivot.scale.set(1 / Math.sqrt(this.bodySquash), this.bodySquash, 1 / Math.sqrt(this.bodySquash));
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
            this.mirrorCubeRT.texture,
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
        this.driverRig.leftLeg.rotation.x = -0.95;
        this.driverRig.rightLeg.rotation.x = -0.95;
        this.driverRig.leftArm.rotation.x = -1.05;
        this.driverRig.rightArm.rotation.x = -1.05;
        this.driverRig.head.rotation.x = -0.14;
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
    let bestVD = 5.0;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - px, v.z - pz);
      if (d < bestVD) {
        bestVD = d;
        bestV = v;
      }
    }
    this.nearbyVehicle = bestV;

    let bestB: EnterableBuildingData | null = null;
    let bestBD = 6.2;
    if (this.cityRefs) {
      for (const b of this.cityRefs.enterableBuildings) {
        const d = Math.hypot(b.doorX - px, b.doorZ - pz);
        if (d < bestBD) {
          bestBD = d;
          bestB = b;
        }
      }
    }
    if (this.indiaStatesRefs) {
      for (const b of this.indiaStatesRefs.enterableBuildings) {
        const d = Math.hypot(b.doorX - px, b.doorZ - pz);
        if (d < bestBD) {
          bestBD = d;
          bestB = b;
        }
      }
    }
    this.nearbyBuilding = bestB;

    // Check nearby Airport (for fastest flights!)
    this.airportNearbyName = null;
    if (bestB && bestB.kind === 'airport') {
      this.airportNearbyName = bestB.name;
    } else {
      for (const ap of this.layout.airports) {
        if (Math.hypot(ap.terminalX - px, ap.terminalZ - pz) < 42) {
          this.airportNearbyName = ap.name;
          break;
        }
      }
    }

    // Check nearby talkable NPCs (state citizens, massive walking/working crowd, street talking pairs & pedestrians!)
    const loc = getDistrictAtPosition(px, pz);
    let bestNpc: NearbyPersonInfo | null = null;
    let bestNpcD = 5.8;
    if (this.indiaStatesRefs) {
      for (const sn of this.indiaStatesRefs.stateNpcs) {
        const d = Math.hypot(sn.x - px, sn.z - pz);
        if (d < bestNpcD) {
          bestNpcD = d;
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
      for (const cp of this.indiaStatesRefs.crowdPeople) {
        const d = Math.hypot(cp.x - px, cp.z - pz);
        if (d < bestNpcD) {
          bestNpcD = d;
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
      for (const dp of this.indiaStatesRefs.dialoguePairs) {
        const d = Math.hypot(dp.x - px, dp.z - pz);
        if (d < bestNpcD) {
          bestNpcD = d;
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
      const d = Math.hypot(p.x - px, p.z - pz);
      if (d < bestNpcD) {
        bestNpcD = d;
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
        const alphaPos = 1 - Math.exp(-10 * dt);
        const alphaRot = 1 - Math.exp(-12 * dt);
        this.camPos.lerp(_vec3A.set(desiredX + sx, py + 2.45 + sy, desiredZ), alphaPos);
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
        this.camera.position.set(focus.x + sx, 1.72 + sy, focus.z);
        this.camera.lookAt(focus.x + fwdX * 18, 1.55 + this.camPitchOrbit * 6, focus.z + fwdZ * 18);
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
    const inCockpit = this.cameraMode === 'cockpit' && this.playerMode === 'vehicle' && this.activeVehicle === v;
    if (v.exteriorShell && v.cockpit) {
      v.exteriorShell.visible = !inCockpit;
      v.cockpit.group.visible = inCockpit;
    }
    if (isTwoWheeler && this.activeVehicle === v) {
      // Show player's own dressed driverRig (never hide both!)
      if (v.riderGroup) v.riderGroup.visible = false;
      this.driverRig.root.visible = this.isChaseCamera();
    } else {
      if (v.riderGroup) {
        v.riderGroup.visible = v.isTraffic || (this.activeVehicle === v && this.isChaseCamera());
      }
      if (v.driverGroup && v.driverGroup !== v.riderGroup && this.activeVehicle === v && !this.bookedRide) {
        v.driverGroup.visible = false;
      }
    }
  }

  private updateLiveMirrorReflections(dt: number): void {
    if (this.isSoftwareGl || this.insideBuilding || this.cameraMode !== 'cockpit') return;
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
    this.mirrorCubeCam.position.set(v.x, v.y + 1.5, v.z);
    this.mirrorCubeCam.update(this.renderer, this.scene);
    v.root.visible = prevVis;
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
    const cur = this.getPlayerFocus();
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

      if (!v.isTraffic || v === this.activeVehicle || !v.routeAxis || v.routeMin === undefined || v.routeMax === undefined) {
        continue;
      }
      // Performance culling: freeze distant off-screen traffic physics far from player
      const distToPlayer = Math.hypot(v.x - cur.x, v.z - cur.z);
      if (distToPlayer > WORLD_CONFIG.trafficActiveRadius) {
        v.root.visible = distToPlayer < QUALITY_PRESETS[this.qualityPreset].farCullDistance;
        continue;
      }
      v.root.visible = true;
      const spd = v.aiSpeed ?? 10.5;
      const dir = v.routeDir ?? 1;
      const fwdX = v.routeAxis === 'x' ? dir : 0;
      const fwdZ = v.routeAxis === 'z' ? dir : 0;

      // Smart road safety: player auto-dodges sideways; if still in lane, car stops, honks & shouts!
      let blocked = false;
      if (!this.insideBuilding) {
        const pdx = cur.x - v.x;
        const pdz = cur.z - v.z;
        const pAhead = pdx * fwdX + pdz * fwdZ;
        const pSignedSide = pdx * fwdZ - pdz * fwdX;
        const pSide = Math.abs(pSignedSide);

        // Auto-dodge reflex when standing on foot in front of an approaching vehicle
        if (this.playerMode === 'on_foot' && pAhead > 0.3 && pAhead < v.radius + 8.5 && pSide < v.radius + 2.2) {
          const dodgeSign = pSignedSide >= 0 ? 1 : -1;
          // Perpendicular to vehicle forward direction (fwdZ, -fwdX)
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
            if (!this.audio.isMuted() && typeof window !== 'undefined' && 'speechSynthesis' in window) {
              try {
                window.speechSynthesis.cancel();
                const utter = new SpeechSynthesisUtterance(lang.moveAsideShout);
                utter.lang = lang.speechLang || 'hi-IN';
                utter.rate = 1.05;
                window.speechSynthesis.speak(utter);
              } catch {
                // Ignore synthesis errors
              }
            }
          }
        }
      }
      if (!blocked) {
        for (const p of this.pedestrians) {
          const dx = p.x - v.x;
          const dz = p.z - v.z;
          const ahead = dx * fwdX + dz * fwdZ;
          const signedSide = dx * fwdZ - dz * fwdX;
          const side = Math.abs(signedSide);
          if (ahead > 0.2 && ahead < v.radius + 5.8 && side < v.radius + 1.4) {
            blocked = true;
            // Living thing yields sideways toward the sidewalk as the car honks!
            const yieldSign = signedSide >= 0 ? 1 : -1;
            p.x += fwdZ * yieldSign * dt * 3.8;
            p.z += -fwdX * yieldSign * dt * 3.8;
            p.rig.root.position.set(p.x, 0.04, p.z);
            if ((this.hornCooldowns.get(v.id) ?? 0) <= 0) {
              this.hornCooldowns.set(v.id, 5.5);
              if (distToPlayer < 36) this.audio.playCarHorn();
            }
            break;
          }
        }
      }
      if (!blocked && (v.routeAxis === 'x' || v.routeAxis === 'z')) {
        // Rule-based civic logic: vehicles obey GREEN/YELLOW/RED intersection traffic signals!
        if (this.worldSystems.shouldVehicleStopForSignal(v.x, v.z, v.routeAxis, dir)) {
          blocked = true;
        }
      }
      let laneShift = 0;
      if (!blocked) {
        for (const other of this.vehicles) {
          if (other === v || other.y > 1.5) continue;
          const dx = other.x - v.x;
          const dz = other.z - v.z;
          const ahead = dx * fwdX + dz * fwdZ;
          const signedSide = dx * fwdZ - dz * fwdX;
          const side = Math.abs(signedSide);
          if (ahead > 0.2 && ahead < v.radius + other.radius + 4.4 && side < v.radius + other.radius - 0.1) {
            if (Math.abs(other.aiSpeed ?? 0) < 0.8 && ahead > v.radius + other.radius + 0.8) {
              // Smoothly steer laterally within road lane to go around stopped non-living obstacle/car
              laneShift = signedSide >= 0 ? -1 : 1;
            } else {
              blocked = true;
            }
            break;
          }
        }
      }

      const effectiveSpd = blocked ? 0 : spd;
      if (v.routeAxis === 'x') {
        v.x += dir * effectiveSpd * dt;
        if (laneShift !== 0) {
          v.z += laneShift * dt * 2.1;
        }
        if (v.x > v.routeMax) v.routeDir = -1;
        if (v.x < v.routeMin) v.routeDir = 1;
        v.yaw = v.routeDir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        v.z += dir * effectiveSpd * dt;
        if (laneShift !== 0) {
          v.x += laneShift * dt * 2.1;
        }
        if (v.z > v.routeMax) v.routeDir = -1;
        if (v.z < v.routeMin) v.routeDir = 1;
        v.yaw = v.routeDir === 1 ? 0 : Math.PI;
      }

      // Clamp AI vehicles strictly inside road lanes (never drifting onto sidewalks)
      const nearestRoad = this.layout.roads.reduce<typeof this.layout.roads[number] | null>((best, r) => {
        if (!best) return r;
        const db = Math.hypot(v.x - best.cx, v.z - best.cz);
        const dr = Math.hypot(v.x - r.cx, v.z - r.cz);
        return dr < db ? r : best;
      }, null);
      if (nearestRoad && Math.abs(v.x - nearestRoad.cx) <= nearestRoad.w * 0.5 + 4 && Math.abs(v.z - nearestRoad.cz) <= nearestRoad.d * 0.5 + 4) {
        if (v.routeAxis === 'x') {
          const halfLane = Math.max(1.8, nearestRoad.d * 0.5 - v.radius - 0.8);
          v.z = THREE.MathUtils.clamp(v.z, nearestRoad.cz - halfLane, nearestRoad.cz + halfLane);
        } else {
          const halfLane = Math.max(1.8, nearestRoad.w * 0.5 - v.radius - 0.8);
          v.x = THREE.MathUtils.clamp(v.x, nearestRoad.cx - halfLane, nearestRoad.cx + halfLane);
        }
      }

      v.root.position.set(v.x, 0.125, v.z);
      v.root.rotation.y = v.yaw;
      v.wheelSpin += (effectiveSpd * dt) / 0.36;
      for (const w of v.wheels) w.rotation.x = v.wheelSpin;
      // Dynamic night headlights & crisp brake light glow when stopped at signals/pedestrians
      v.headlightGlowLeft.visible = this.isNightTime || v === this.activeVehicle;
      v.headlightGlowRight.visible = (this.isNightTime || v === this.activeVehicle) && v.kind !== 'motorbike' && v.kind !== 'scooter';
      if (v.headlightMat) {
        v.headlightMat.emissiveIntensity = this.isNightTime ? 2.8 : 0.75;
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
    // Push player cleanly outside all grounded vehicles
    for (const v of this.vehicles) {
      if (v.y > 1.5) continue;
      const dx = rx - v.x;
      const dz = rz - v.z;
      const minD = v.radius + pRadius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        const push = minD - d;
        rx += (dx / d) * push;
        rz += (dz / d) * push;
      }
    }
    // Push player & pedestrians apart via Newton's 3rd Law + polite "Sorry!" exchange on frontal collision!
    for (const p of this.pedestrians) {
      const dx = rx - p.x;
      const dz = rz - p.z;
      const minD = pRadius + 0.52;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD) {
        const d = Math.sqrt(dSq) || 0.001;
        const nx = dx / d;
        const nz = dz / d;
        const push = minD - d + 0.08;
        // Equal-and-opposite reaction between player and NPC
        rx += nx * push * 0.54;
        rz += nz * push * 0.54;
        p.x -= nx * push * 0.52;
        p.z -= nz * push * 0.52;
        p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
        if (this.sorryCooldown <= 0) {
          this.sorryCooldown = 3.2;
          this.spawnPopup('You: Sorry!', rx, 2.25, rz, '#bae6fd');
          this.spawnPopup('Sorry! No problem.', p.x, 2.45, p.z, '#fde68a');
        }
      }
    }
    // Also separate cleanly from roaming jungle wild animals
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
    return { x: rx, z: rz };
  }

  private resolveEntityPhysics(_dt: number): void {
    // 1) Solid Vehicle <-> Vehicle 2D OBB SAT collision resolution + Newtonian impulses (mass/restitution/friction)
    const n = this.vehicles.length;
    for (let i = 0; i < n; i++) {
      const a = this.vehicles[i];
      if (a.y > 1.5) continue;
      const bodyA = this.getOrCreateVehicleBody(a);
      bodyA.x = a.x;
      bodyA.z = a.z;
      bodyA.yaw = a.yaw;
      const spdA = a === this.activeVehicle ? a.speed : (a.isTraffic ? (a.aiSpeed ?? 0) * (a.routeDir ?? 1) : 0);
      bodyA.vx = Math.sin(a.yaw) * spdA;
      bodyA.vz = Math.cos(a.yaw) * spdA;

      for (let j = i + 1; j < n; j++) {
        const b = this.vehicles[j];
        if (b.y > 1.5) continue;
        // Fast broad-phase bounding-circle reject
        const broadD = a.radius + b.radius + 1.4;
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        if (dx * dx + dz * dz > broadD * broadD) continue;

        const bodyB = this.getOrCreateVehicleBody(b);
        bodyB.x = b.x;
        bodyB.z = b.z;
        bodyB.yaw = b.yaw;
        const spdB = b === this.activeVehicle ? b.speed : (b.isTraffic ? (b.aiSpeed ?? 0) * (b.routeDir ?? 1) : 0);
        bodyB.vx = Math.sin(b.yaw) * spdB;
        bodyB.vz = Math.cos(b.yaw) * spdB;

        const manifold = resolveObbSatMtv(bodyToObb(bodyA), bodyToObb(bodyB));
        if (manifold.hit) {
          const impactSpeed = applyCollisionImpulse(bodyA, bodyB, manifold);
          a.x = bodyA.x;
          a.z = bodyA.z;
          b.x = bodyB.x;
          b.z = bodyB.z;

          if (a === this.activeVehicle) {
            a.speed = bodyA.vx * Math.sin(a.yaw) + bodyA.vz * Math.cos(a.yaw);
            if (impactSpeed > 3.0) {
              this.audio.playBump(Math.min(1, impactSpeed / 14));
              this.shakeIntensity = Math.min(0.28, this.shakeIntensity + 0.08);
              if (impactSpeed > 7.5) {
                this.worldSystems.reportIncident(a.x, a.z, Math.min(1, impactSpeed / 18));
              }
            }
          }
          if (b === this.activeVehicle) {
            b.speed = bodyB.vx * Math.sin(b.yaw) + bodyB.vz * Math.cos(b.yaw);
            if (impactSpeed > 3.0) {
              this.audio.playBump(Math.min(1, impactSpeed / 14));
              this.shakeIntensity = Math.min(0.28, this.shakeIntensity + 0.08);
              if (impactSpeed > 7.5) {
                this.worldSystems.reportIncident(b.x, b.z, Math.min(1, impactSpeed / 18));
              }
            }
          }

          a.root.position.set(a.x, a.y, a.z);
          b.root.position.set(b.x, b.y, b.z);
        }
      }
    }

    // 2) Solid Vehicle ↔ Pedestrian/Soldier deflection (no car ever penetrates a person!)
    for (const v of this.vehicles) {
      if (v.y > 1.5) continue;
      // Check against player vehicle or moving AI vehicles
      if (v !== this.activeVehicle && !v.isTraffic) continue;
      for (const p of this.pedestrians) {
        const dx = p.x - v.x;
        const dz = p.z - v.z;
        const minD = v.radius + 0.62;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD) {
          const d = Math.sqrt(dSq) || 0.001;
          const nx = dx / d;
          const nz = dz / d;
          const push = minD - d + 0.08;
          p.x += nx * push;
          p.z += nz * push;
          p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
          if (v === this.activeVehicle && Math.abs(v.speed) > 2.5) {
            v.speed *= 0.45;
            this.audio.playBump(0.45);
          }
        }
      }
    }

    // 3) Solid active player on foot ↔ all entities check (jump safely sideways if touched by a car!)
    if (this.playerMode === 'on_foot') {
      for (const v of this.vehicles) {
        if (v.y > 1.5 || v === this.activeVehicle) continue;
        const dx = this.footX - v.x;
        const dz = this.footZ - v.z;
        const minD = v.radius + 0.72;
        if (dx * dx + dz * dz < minD * minD) {
          const latX = Math.cos(v.yaw);
          const latZ = -Math.sin(v.yaw);
          const sideSign = dx * latX + dz * latZ >= 0 ? 1 : -1;
          this.footX = THREE.MathUtils.clamp(this.footX + latX * sideSign * 2.1, WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX);
          this.footZ = THREE.MathUtils.clamp(this.footZ + latZ * sideSign * 2.1, WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ);
        }
      }
      const sep = this.resolvePersonVsEntities(this.footX, this.footZ, 0.56);
      this.footX = sep.x;
      this.footZ = sep.z;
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
      }
      this.timeOfDay = nextHour % 24;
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
    const nightSky = new THREE.Color(0x03060c); // True dark black-blue night sky!
    const duskSky = new THREE.Color(0xd96e3b);
    targetSky.lerp(duskSky, duskFactor * 0.72).lerp(nightSky, nightFactor);

    if (this.scene.background instanceof THREE.Color) {
      if (this.isUnderwater || this.camera.position.y < -0.15) {
        this.scene.background.lerp(new THREE.Color(0x063b52), Math.min(1, dt * 6.0));
      } else {
        this.scene.background.lerp(targetSky, Math.min(1, dt * 2.2));
      }
    }
    if (this.scene.fog instanceof THREE.FogExp2) {
      if (this.isUnderwater || this.camera.position.y < -0.15) {
        this.scene.fog.color.lerp(new THREE.Color(0x08465e), Math.min(1, dt * 6.0));
        this.scene.fog.density = THREE.MathUtils.lerp(this.scene.fog.density, 0.026, Math.min(1, dt * 5.0));
      } else {
        const targetFog = new THREE.Color(st.fogHex)
          .lerp(new THREE.Color(0xc96a3f), duskFactor * 0.55)
          .lerp(new THREE.Color(0x050912), nightFactor);
        this.scene.fog.color.lerp(targetFog, Math.min(1, dt * 2.2));
        this.scene.fog.density = THREE.MathUtils.lerp(
          this.scene.fog.density,
          st.fogDensity * quality.fogScale * (1 + nightFactor * 0.25),
          Math.min(1, dt * 1.8),
        );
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
    const sunColor = new THREE.Color(0xffecd0)
      .lerp(new THREE.Color(0xff8e47), duskFactor * 0.85)
      .lerp(new THREE.Color(0x8bb0e8), nightFactor);
    this.sunLight.color.lerp(sunColor, Math.min(1, dt * 2.0));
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
    for (const p of this.pedestrians) {
      if (p.axis === 'x') {
        p.x += p.dir * p.speed * dt;
        if (p.x > p.max) p.dir = -1;
        if (p.x < p.min) p.dir = 1;
        p.rig.root.rotation.y = p.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
      } else {
        p.z += p.dir * p.speed * dt;
        if (p.z > p.max) p.dir = -1;
        if (p.z < p.min) p.dir = 1;
        p.rig.root.rotation.y = p.dir === 1 ? 0 : Math.PI;
      }
      p.rig.root.position.set(p.x, this.sampleGroundHeight(p.x, p.z), p.z);
      p.walkPhase += dt * (p.speed * 4.5);
      const swing = Math.sin(p.walkPhase) * 0.45;
      p.rig.leftLeg.rotation.x = swing;
      p.rig.rightLeg.rotation.x = -swing;
      p.rig.leftArm.rotation.x = -swing * 0.7;
      p.rig.rightArm.rotation.x = swing * 0.7;
    }
  }

  private updateAnimals(dt: number): void {
    if (!this.cityRefs) return;
    for (const a of this.cityRefs.animals) {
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
    if (this.isOnRoadOrRunway(x, z)) return false;
    if (this.isOnOffshoreIsland(x, z).onIsland) return false;
    // Inside lakes with strict 1.8m shore margin so standing next to water or approaching bridges NEVER triggers swimming
    for (const lk of this.layout.lakes) {
      if (Math.abs(x - lk.cx) < lk.w * 0.5 - 1.8 && Math.abs(z - lk.cz) < lk.d * 0.5 - 1.8) return true;
    }
    // Deep ocean south of shoreline beach & safety fence
    return z > OCEAN_START_Z + 12;
  }

  private sampleGroundHeight(x: number, z: number): number {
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
    if (chunkVer === this.lastChunkVersion && cityLoaded === this.lastCityLoaded && this.combinedObstacles.length > 0) {
      return;
    }
    this.lastChunkVersion = chunkVer;
    this.lastCityLoaded = cityLoaded;
    this.combinedObstacles.length = 0;
    if (this.cityRefs) {
      for (const b of this.cityRefs.obstacleBoxes) this.combinedObstacles.push(b);
    }
    if (this.indiaStatesRefs) {
      for (const b of this.indiaStatesRefs.obstacleBoxes) this.combinedObstacles.push(b);
    }
    if (this.constructionSys) {
      for (const b of this.constructionSys.obstacleBoxes) this.combinedObstacles.push(b);
    }
    for (const b of this.tollPlazas.boxes) this.combinedObstacles.push(b);
    for (const b of this.coastalWorld.boxes) this.combinedObstacles.push(b);
  }

  private spawnImpactScar(x: number, y: number, z: number, yaw: number): void {
    const scarGeo = new THREE.CircleGeometry(0.45 + Math.random() * 0.25, 8);
    const scarMat = new THREE.MeshBasicMaterial({
      color: 0x1c1917,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const scar = new THREE.Mesh(scarGeo, scarMat);
    scar.position.set(x, y, z);
    scar.rotation.y = yaw;
    this.scarGroup.add(scar);
    this.impactScars.push(scar);
    if (this.impactScars.length > 48) {
      const oldest = this.impactScars.shift();
      if (oldest) {
        this.scarGroup.remove(oldest);
        oldest.geometry.dispose();
        (oldest.material as THREE.Material).dispose();
      }
    }
  }

  private resolveVehicleVsWorldSat(
    v: DrivableVehicle,
    x: number,
    z: number,
  ): { x: number; z: number; hit: boolean } {
    const body = this.getOrCreateVehicleBody(v);
    let rx = x;
    let rz = z;
    let hit = false;
    const broadRad = Math.hypot(body.halfW, body.halfD) + 0.5;
    const obb = { cx: rx, cz: rz, halfW: body.halfW, halfD: body.halfD, yaw: v.yaw };

    for (let i = 0; i < this.combinedObstacles.length; i++) {
      const box = this.combinedObstacles[i];
      if (rx + broadRad < box.minX || rx - broadRad > box.maxX || rz + broadRad < box.minZ || rz - broadRad > box.maxZ) {
        continue;
      }
      obb.cx = rx;
      obb.cz = rz;
      const manifold = resolveObbSatMtv(obb, aabbToObb(box));
      if (manifold.hit) {
        hit = true;
        // Normal points from A (vehicle) toward B (wall/tree), so push vehicle along -normal
        rx -= manifold.nx * (manifold.depth + 0.008);
        rz -= manifold.nz * (manifold.depth + 0.008);
      }
    }
    // Vehicles CAN enter lakes & ocean so they sink realistically instead of bouncing off invisible walls!
    return { x: rx, z: rz, hit };
  }

  private resolveCollisions(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    const res = resolveCircleVsAabbs(x, z, radius, this.combinedObstacles);
    // Players CAN walk/exit into lakes & ocean to swim back to land!
    return { x: res.x, z: res.z, hit: res.hit };
  }

  private rebuildWorldSystemsVisuals(): void {
    // Clear previous signal poles
    const disposedMats = new Set<THREE.Material>();
    const disposedGeos = new Set<THREE.BufferGeometry>();
    while (this.signalGroup.children.length > 0) {
      const ch = this.signalGroup.children[0];
      this.signalGroup.remove(ch);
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
      pole.castShadow = true;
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
      rig.root.add(createContactShadowDisc(this.textures.contactShadow, 0.62, 0.56, 0.58, -0.02));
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
      rig.root.add(createContactShadowDisc(this.textures.contactShadow, 0.58, 0.52, 0.54, -0.02));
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
    for (const v of this.vehicles) {
      this.scene.remove(v.root);
      if (v.id !== 'jcb_hero') v.dispose();
    }
    this.vehicles = [];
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

    const disposedMats = new Set<THREE.Material>();
    while (this.roadGroup.children.length > 0) {
      const child = this.roadGroup.children[0] as THREE.Mesh;
      this.roadGroup.remove(child);
      if (child.geometry) child.geometry.dispose();
      if (child.material && !Array.isArray(child.material) && !disposedMats.has(child.material)) {
        disposedMats.add(child.material);
        child.material.dispose();
      }
    }

    // Apply atmospheric mood
    const m = this.layout.mood;
    this.scene.background = new THREE.Color(m.skyColor);
    this.scene.fog = new THREE.FogExp2(m.fogColor, m.fogDensity);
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

    // Build Kashmir Valley hub + streaming 28 States + 8 UTs + Ocean world!
    this.cityRefs = buildKashmirCity(this.layout, this.textures, m);
    // Upgrade lake water planes to custom Gerstner/Fresnel GLSL water shader & register LOD groups
    const cityWaterShader = createWaterShaderMaterial({ opacity: 0.92, waveScale: 0.85 });
    this.shaderRegistry.waterMaterials.push(cityWaterShader);
    let patchedWater = false;
    this.lodManager.clear();
    const upgradedMats = new WeakSet<THREE.Material>();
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
        if (mesh.material.emissive?.getHex() === 0xffb347) {
          applyNightWindowShader(mesh.material, this.shaderRegistry);
        } else if (mesh.material.map === this.textures.plasterMap || mesh.material.map === this.textures.timberMap) {
          applyWeatheredWallShader(mesh.material, mesh.position.x * 0.01);
        } else if (mesh.material.map === this.textures.snowMap) {
          applySnowPbrShader(mesh.material, this.shaderRegistry);
        }
      }
      if (obj.parent === this.cityRefs?.group && obj.position.lengthSq() > 400) {
        this.lodManager.register({
          object: obj,
          x: obj.position.x,
          y: obj.position.y,
          z: obj.position.z,
          radius: 42,
          highDist: 220,
          midDist: 420,
          cullDist: 980,
        });
      }
    });
    if (!patchedWater) {
      // Keep shader registered cleanly for ocean/future pools
      this.shaderRegistry.waterMaterials.pop();
      cityWaterShader.dispose();
    }
    this.scene.add(this.cityRefs.group);
    // Street life details: road wear decals, balconies, wind-swaying laundry, AC units, drainpipes, cables, signs, bus stops, bikes, light pools, puddles, footprints, mist & exhaust!
    this.streetDetails = buildStreetDetailsSystem(this.layout, this.shaderRegistry);
    this.scene.add(this.streetDetails.group);
    // Stage 2 showcase street: Srinagar Residency Boulevard upgraded PBR sidewalks, curbs, drains, drifts, bespoke buildings, winter trees, 3D TubeGeometry wires & gooseneck streetlights
    this.heroStreet = buildHeroStreetKit(this.layout, this.textures, this.shaderRegistry);
    this.scene.add(this.heroStreet.group);
    if (this.cc0Assets) {
      this.heroStreet.applyCc0Maps(this.cc0Assets);
    }
    this.indiaStatesRefs = buildIndiaStatesWorld(this.textures, this.shaderRegistry);
    this.scene.add(this.indiaStatesRefs.group);
    this.indiaStatesRefs.updateStreaming(this.layout.spawn.x, this.layout.spawn.z, 0.016, 0, this.timeOfDay, 0);

    // Build 10 active construction sites across Indian states (bricks, sand, stones + 5-stage buildings)
    this.constructionSys = buildConstructionSitesSystem(getConstructionSites(), this.constructionSave.stages);
    this.scene.add(this.constructionSys.group);
    this.lastCityLoaded = false;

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
    if (!jcbVehicle.root.userData.hasContactShadow) {
      jcbVehicle.root.add(createContactShadowDisc(this.textures.contactShadow, 2.35, 3.65, 0.64, -0.095));
      jcbVehicle.root.userData.hasContactShadow = true;
    }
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
    for (const vs of this.layout.vehicles) {
      const rig: GenericVehicleRig = createRoadVehicle(vs.kind, this.textures, vs.color);
      const startY = vs.isAirPatrol ? (vs.patrolAlt ?? 34) : 0.125;
      if (rig.riderGroup) {
        rig.riderGroup.visible = Boolean(vs.isTraffic);
      }
      if (rig.driverGroup) {
        rig.driverGroup.visible = Boolean(vs.isTraffic);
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
      if (!vs.isAirPatrol) {
        veh.root.add(
          createContactShadowDisc(
            this.textures.contactShadow,
            props.halfW * 1.42,
            props.halfD * 1.24,
            0.58,
            -0.095,
          ),
        );
      }
      veh.root.position.set(veh.x, veh.y, veh.z);
      veh.root.rotation.y = veh.yaw;
      this.scene.add(veh.root);
      this.vehicles.push(veh);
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
            veh.root.add(createContactShadowDisc(this.textures.contactShadow, 2.35, 3.65, 0.64, -0.095));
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
            veh.root.add(
              createContactShadowDisc(
                this.textures.contactShadow,
                props.halfW * 1.42,
                props.halfD * 1.24,
                0.62,
                -0.095,
              ),
            );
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

    // Spawn Pedestrians & Military Camp Army Soldiers (with grounded AO contact shadows!)
    for (const ps of this.layout.pedestrians) {
      const rig = createPersonCharacter(ps.coatColor, ps.capColor, this.textures, false, Boolean(ps.isSoldier));
      rig.root.add(createContactShadowDisc(this.textures.contactShadow, 0.58, 0.52, 0.55, -0.02));
      rig.root.position.set(ps.x, 0.04, ps.z);
      this.scene.add(rig.root);
      this.pedestrians.push({
        rig,
        x: ps.x,
        z: ps.z,
        axis: ps.axis,
        min: ps.min,
        max: ps.max,
        dir: ps.dir,
        speed: ps.speed,
        walkPhase: Math.random() * Math.PI * 2,
        isSoldier: ps.isSoldier,
      });
    }

    this.refreshCombinedObstacles();
    this.rebuildWorldSystemsVisuals();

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
    if (startPlaying) this.phase = 'playing';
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
      this.debugViewLock = null;
      if (!this.insideBuilding) {
        const target = this.cityRefs?.enterableBuildings.find((b) => b.kind === 'house') ?? this.cityRefs?.enterableBuildings[0];
        if (target) this.enterBuilding(target);
      }
      if (this.activeInterior) {
        const py = INTERIOR_ORIGIN_Y + 2.25;
        this.debugViewLock = {
          pos: new THREE.Vector3(0.8, py, this.activeInterior.spawnZ + 1.8),
          look: new THREE.Vector3(-0.4, INTERIOR_ORIGIN_Y + 1.35, this.activeInterior.spawnZ - 5.2),
        };
      }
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
    const perf = this.perfTracker.getMetrics(
      performance.now(),
      this.renderer.info,
      this.combinedObstacles.length,
      this.indiaStatesRefs ? this.indiaStatesRefs.getActiveChunkCount() : 0,
      TOTAL_SIMULATED_POPULATION,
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

  private enterBuilding(b: EnterableBuildingData): void {
    this.savedFog = this.scene.fog as THREE.FogExp2 | null;
    this.savedSky = this.scene.background instanceof THREE.Color ? this.scene.background.clone() : null;
    this.scene.fog = null;
    this.scene.background = new THREE.Color(0x1e1a16);
    this.flakePoints.visible = false;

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

  public setModalCallbacks(cbs: {
    onOpenDressing?: () => void;
    onOpenLibrary?: (sourceLabel: string) => void;
  }): void {
    this.onOpenDressingCallback = cbs.onOpenDressing ?? null;
    this.onOpenLibraryCallback = cbs.onOpenLibrary ?? null;
  }

  public applyOutfit(outfit: OutfitConfig): void {
    this.outfit = outfit;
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
    if (this.activeInterior?.bedZone && this.nearBed) {
      this.interiorPlayerX = this.activeInterior.bedZone.x;
      this.interiorPlayerZ = this.activeInterior.bedZone.z;
    }
    this.emitSnapshot();
  }

  public setGameDay(day: number): void {
    this.gameDay = Math.max(1, Math.floor(day));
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

    const foundHome = this.cityRefs?.enterableBuildings.find((b) => b.kind === 'house');
    const homeBuilding: EnterableBuildingData = foundHome ?? {
      id: 'player_home',
      name: 'My Home',
      kind: 'house',
      doorX: -18,
      doorZ: 10,
      doorYaw: Math.PI,
    };

    this.footX = homeBuilding.doorX;
    this.footZ = homeBuilding.doorZ;
    this.footYaw = homeBuilding.doorYaw;
    this.phase = 'playing';

    this.homeState = {
      ...this.homeState,
      respawnCount: (this.homeState.respawnCount || 0) + 1,
    };
    saveHomeState(this.homeState);

    this.enterBuilding(homeBuilding);
    this.spawnPopup('Respawned at Home', this.interiorPlayerX, 2.6, this.interiorPlayerZ, '#38bdf8');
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
    if (this.savedFog) this.scene.fog = this.savedFog;
    if (this.savedSky) this.scene.background = this.savedSky;
    this.flakePoints.visible = true;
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
      this.activeVehicle.speed = 0;
      this.activeVehicle.root.position.set(lm.x, this.activeVehicle.y, lm.z);
    } else {
      this.footX = lm.x;
      this.footZ = lm.z;
      this.driverRig.root.position.set(lm.x, 0.1, lm.z);
    }
    this.camYawOrbit = 0;
    this.camPos.set(lm.x - 10, 4.8, lm.z - 10);
    this.spawnPopup(lm.name, lm.x, 3.0, lm.z, '#f2c46d');
    this.emitSnapshot();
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

  public toggleEnterExitVehicle(): void {
    if (this.phase !== 'playing' || this.transitionTimer > 0) return;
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

    // Enter Building with realistic door-open & walk-in animation!
    if (this.playerMode === 'on_foot' && this.nearbyBuilding) {
      const targetB = this.nearbyBuilding;
      this.startDoorTransition(`Opening ${targetB.name} door…`, targetB.doorX, 1.5, targetB.doorZ, () => {
        this.enterBuilding(targetB);
      });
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

    // Exit Vehicle with door-open animation!
    if (this.playerMode === 'vehicle' && this.activeVehicle) {
      const v = this.activeVehicle;
      if (v.kind === 'helicopter' && v.y > 2.2) {
        this.spawnPopup('Land first (C) to exit!', v.x, v.y + 3.0, v.z, '#fb923c');
        return;
      }
      this.startDoorTransition(`Opening ${v.name} door…`, v.x, 1.2, v.z, () => {
        v.y = 0.125;
        const sideX = Math.cos(v.yaw);
        const sideZ = -Math.sin(v.yaw);
        let ex = v.x - sideX * (v.radius + 1.2);
        let ez = v.z - sideZ * (v.radius + 1.2);
        if (this.isInLake(ex, ez)) {
          ex = v.x + sideX * (v.radius + 1.2);
          ez = v.z + sideZ * (v.radius + 1.2);
        }
        const resolvedExit = this.resolveCollisions(ex, ez, 0.56);
        this.footX = resolvedExit.x;
        this.footZ = resolvedExit.z;
        this.footYaw = v.yaw;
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
        this.driverRig.root.position.set(this.footX, 0.1, this.footZ);
        this.driverRig.root.rotation.y = this.footYaw;
        this.driverRig.root.visible = this.isChaseCamera();
        this.spawnPopup('On Foot', this.footX, 2.3, this.footZ, '#f4efe6');
        this.emitSnapshot();
      });
    } else if (this.playerMode === 'on_foot' && this.nearbyVehicle) {
      const v = this.nearbyVehicle;
      const isTwoWheeler = v.kind === 'motorbike' || v.kind === 'scooter';
      const isBookedPickup = this.bookedRide && this.bookedRide.vehicle === v;
      this.startDoorTransition(
        isBookedPickup
          ? `Boarding ${this.bookedRide!.driverName}'s ${v.name}…`
          : isTwoWheeler
            ? `Mounting ${v.name}…`
            : `Opening ${v.name} door…`,
        v.x,
        1.2,
        v.z,
        () => {
          v.isTraffic = false;
          v.isAirPatrol = false;
          this.activeVehicle = v;
          this.playerMode = 'vehicle';
          this.bodyPitch = 0;
          this.bodyRoll = 0;
          this.bodySquash = 0.94;
          if (isTwoWheeler) {
            this.driverRig.root.visible = this.isChaseCamera();
            if (v.riderGroup) v.riderGroup.visible = false;
          } else {
            this.driverRig.root.visible = false;
          }
          if (isBookedPickup && this.bookedRide) {
            this.bookedRide.phase = 'driving';
            if (v.driverGroup && !isTwoWheeler) v.driverGroup.visible = true;
            if (v.riderGroup && !isTwoWheeler) v.riderGroup.visible = true;
            this.spawnPopup(
              `${this.bookedRide.driverName} driving to ${this.bookedRide.destName}`,
              v.x,
              v.y + 3.0,
              v.z,
              '#38bdf8',
            );
          } else {
            if (v.riderGroup && !isTwoWheeler) v.riderGroup.visible = this.isChaseCamera();
            this.spawnPopup(
              v.kind === 'helicopter' ? 'Flying Helicopter · Space Rise' : `Driving ${v.name}`,
              v.x,
              v.y + 2.8,
              v.z,
              '#f2c46d',
            );
          }
          this.nearbyVehicle = null;
          this.emitSnapshot();
        },
      );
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
    if (rig.riderGroup) rig.riderGroup.visible = true;
    if (rig.driverGroup) rig.driverGroup.visible = true;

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

  // Sawari App: Big AC Interstate Coach Bus driven by a real driver to drop you in ANY Indian State/UT!
  public bookSawariBus(targetStateId: StateId): void {
    this.audio.unlock();
    this.audio.playPhonePing();
    const targetState = INDIAN_STATES.find((s) => s.id === targetStateId) ?? INDIAN_STATES[0];
    if (this.insideBuilding) this.exitInteriorImmediate();
    if (this.activeFlight) return;

    const fx = this.playerMode === 'vehicle' && this.activeVehicle ? this.activeVehicle.x : this.footX;
    const fz = this.playerMode === 'vehicle' && this.activeVehicle ? this.activeVehicle.z : this.footZ;

    // Clear previous booked ride if waiting/approaching so the bus replaces cleanly
    const spawnX = fx + 64;
    const spawnZ = fz + 8;

    const rig = createRoadVehicle('bus', this.textures);
    if (rig.riderGroup) rig.riderGroup.visible = true;
    if (rig.driverGroup) rig.driverGroup.visible = true;
    const veh: DrivableVehicle = {
      id: `sawari_${this.bookedCounter++}`,
      kind: 'bus',
      name: `Sawari AC Coach (${targetState.capital})`,
      root: rig.root,
      bodyPivot: rig.bodyPivot,
      exteriorShell: rig.exteriorShell,
      cockpit: rig.cockpit,
      boundingRadius: rig.boundingRadius,
      visualCenterY: rig.visualCenterY,
      wheels: rig.wheels,
      frontWheelPivots: rig.frontWheelPivots,
      headlightGlowLeft: rig.headlightGlowLeft,
      headlightGlowRight: rig.headlightGlowRight,
      x: spawnX,
      y: 0.125,
      z: spawnZ,
      yaw: Math.atan2(fx - spawnX, fz - spawnZ),
      speed: 0,
      radius: getVehicleCollisionRadius('bus'),
      wheelSpin: 0,
      steerAngle: 0,
      maxSpeedBase: 72,
      gripBase: 1.0,
      isTraffic: false,
      riderGroup: rig.riderGroup,
      driverGroup: rig.driverGroup,
      dispose: rig.dispose,
    };
    veh.root.position.set(spawnX, 0.125, spawnZ);
    veh.root.rotation.y = veh.yaw;
    this.scene.add(veh.root);
    this.vehicles.push(veh);

    const driverNames = ['Harpreet', 'Suresh', 'Mahesh', 'Iqbal', 'Ramesh', 'Deepak'];
    const driverName = driverNames[this.bookedCounter % driverNames.length];
    const distKm = Math.max(2, Math.round(Math.abs(targetState.centerX - fx) / 1000));
    const fare = Math.min(2500, Math.max(150, Math.round(150 + distKm * 0.9)));

    this.bookedRide = {
      vehicle: veh,
      kind: 'sawari',
      driverName,
      phase: 'approaching',
      pickupX: fx + 5.2,
      pickupZ: fz + 2.8,
      destX: targetState.centerX,
      destZ: 18,
      destName: `${targetState.capital}, ${targetState.name}`,
      stuckTimer: 0,
      lastX: spawnX,
      lastZ: spawnZ,
      reverseTimer: 0,
      yieldTimer: 0,
      escapeSign: 1,
      recoveredCount: 0,
      isInterstate: Math.abs(targetState.centerX - fx) > WORLD_CONFIG.stateSpacing,
    };

    this.recordBankTxn(`Sawari Bus → ${targetState.name}`, -fare);
    this.spawnPopup(`Sawari Coach (${driverName}) arriving!`, fx, 3.2, fz, '#f59e0b');
    this.emitSnapshot();
  }

  // Fastest Transport Mode: Commercial Aeroplane Flight between ANY two Indian States/UTs!
  public bookFlightToState(targetStateId: StateId): void {
    this.audio.unlock();
    this.audio.playPhonePing();
    const targetState = INDIAN_STATES.find((s) => s.id === targetStateId) ?? INDIAN_STATES[0];
    if (this.insideBuilding) this.exitInteriorImmediate();
    if (this.trainRiding) this.exitTrain();
    if (this.activeRide) this.activeRide = null;
    if (this.activeFlight) {
      this.scene.remove(this.activeFlight.jetGroup);
    }

    const fromX = this.playerMode === 'vehicle' && this.activeVehicle ? this.activeVehicle.x : this.footX;
    const fromState = getStateAtX(fromX);
    const dist = Math.abs(targetState.centerX - fromX);
    const duration = THREE.MathUtils.clamp(5.5 + dist / 450000, 5.5, 11.5);
    const fare = Math.min(8500, Math.max(950, Math.round(950 + (dist / 1000) * 3.1)));

    // Build sleek commercial airliner for the scenic sky flight
    const jet = new THREE.Group();
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.35 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.25 });
    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.0, 14, 14), bodyMat);
    fuselage.rotation.z = Math.PI / 2;
    const nose = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 14), bodyMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(8.7, 0, 0);
    const wings = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.28, 17), stripeMat);
    wings.position.set(0.4, -0.25, 0);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.4, 0.3), stripeMat);
    tail.position.set(-6.0, 1.8, 0);
    const stab = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.22, 6.2), bodyMat);
    stab.position.set(-6.2, 0.2, 0);
    jet.add(fuselage, nose, wings, tail, stab);
    jet.rotation.y = targetState.centerX >= fromX ? 0 : Math.PI;
    jet.position.set(fromX, 16, -24);
    this.scene.add(jet);

    this.activeFlight = {
      fromX,
      toX: targetState.centerX,
      fromStateName: fromState.name,
      toStateName: targetState.name,
      fromAirport: fromState.airportName,
      toAirport: targetState.airportName,
      elapsed: 0,
      duration,
      jetGroup: jet,
    };
    this.playerMode = 'on_foot';
    this.driverRig.root.visible = false;
    this.bookedRide = null;
    this.recordBankTxn(`Flight → ${targetState.airportName}`, -fare);
    this.spawnPopup(`Takeoff! Flying to ${targetState.name}`, fromX, 18, -24, '#38bdf8');
    this.emitSnapshot();
  }

  private updateFlight(dt: number): void {
    const f = this.activeFlight;
    if (!f) return;
    f.elapsed += dt;
    const t = THREE.MathUtils.clamp(f.elapsed / f.duration, 0, 1);
    const ease = t * t * (3 - 2 * t);
    const x = THREE.MathUtils.lerp(f.fromX, f.toX, ease);
    const alt = 14 + Math.sin(t * Math.PI) * 145;
    const z = -24 + Math.sin(t * Math.PI) * 18;
    f.jetGroup.position.set(x, alt, z);
    const pitch = Math.cos(t * Math.PI) * 0.16;
    f.jetGroup.rotation.z = pitch;
    this.footX = x;
    this.footZ = 18;
    this.currentAltitudeM = Math.round(alt * 32);
    this.currentSpeedKmh = Math.round(520 + Math.sin(t * Math.PI) * 340);

    if (t >= 1) {
      this.scene.remove(f.jetGroup);
      f.jetGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.footX = f.toX;
      this.footZ = 22;
      this.driverRig.root.position.set(this.footX, 0.1, this.footZ);
      this.driverRig.root.visible = this.isChaseCamera();
      this.currentSpeedKmh = 0;
      const landedState = f.toStateName;
      const landedAirport = f.toAirport;
      this.activeFlight = null;
      this.indiaStatesRefs?.updateStreaming(this.footX, this.footZ, dt, this.elapsedClock);
      this.audio.playPhonePing();
      this.spawnPopup(`Landed at ${landedAirport} (${landedState})!`, this.footX, 3.2, this.footZ, '#4ade80');
      this.emitSnapshot();
    }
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
    const locoMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.4, metalness: 0.45 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
    const coachMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.48 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 0.6 });

    // Locomotive + 4 passenger coaches
    const carLen = 14.5;
    const gap = 1.2;
    for (let i = 0; i < 5; i++) {
      const car = new THREE.Group();
      const ox = (2 - i) * (carLen + gap);
      const isLoco = i === 0;
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(carLen, isLoco ? 4.2 : 3.8, 3.3),
        isLoco ? locoMat : coachMat,
      );
      body.position.y = 2.4;
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(carLen + 0.08, 0.55, 3.38), stripeMat);
      stripe.position.y = 2.1;
      const roof = new THREE.Mesh(new THREE.BoxGeometry(carLen - 0.2, 0.45, 3.0), roofMat);
      roof.position.y = isLoco ? 4.6 : 4.4;
      car.add(body, stripe, roof);
      for (let w = -5; w <= 5; w += 2.5) {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 3.42), winMat);
        win.position.set(w, 2.95, 0);
        car.add(win);
      }
      car.position.x = ox;
      tg.add(car);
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
    for (const p of this.cityRefs.pets) {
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

  private spawnSmoke(x: number, y: number, z: number, size: number, life: number): void {
    const p = this.smokeParticles[this.smokeCursor];
    this.smokeCursor = (this.smokeCursor + 1) % MAX_SMOKE;
    p.active = true;
    p.x = x; p.y = y; p.z = z;
    p.vx = 0.4 + Math.random() * 0.3;
    p.vy = 1.2 + Math.random() * 0.6;
    p.vz = (Math.random() - 0.5) * 0.3;
    p.maxLife = life;
    p.life = life;
    p.size = size;
  }

  private updateSmoke(dt: number): void {
    if (this.cityRefs && this.cityRefs.chimneyTips.length > 0 && Math.random() < dt * 7) {
      const tip = this.cityRefs.chimneyTips[Math.floor(Math.random() * this.cityRefs.chimneyTips.length)];
      this.spawnSmoke(tip.x, tip.y, tip.z, 0.9, 2.8 + Math.random() * 0.9);
    }
    let dirty = false;
    for (let i = 0; i < MAX_SMOKE; i++) {
      const p = this.smokeParticles[i];
      if (!p.active) continue;
      dirty = true;
      p.life -= dt;
      if (p.life <= 0) {
        p.active = false;
        _dummy.position.set(0, -500, 0);
        _dummy.scale.setScalar(0);
        _dummy.updateMatrix();
        this.smokeMesh.setMatrixAt(i, _dummy.matrix);
        continue;
      }
      const prog = 1 - p.life / p.maxLife;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      const scale = p.size * (0.65 + prog * 1.4) * (1 - prog * 0.65);
      _dummy.position.set(p.x, p.y, p.z);
      _dummy.scale.setScalar(Math.max(0.01, scale));
      _dummy.updateMatrix();
      this.smokeMesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) this.smokeMesh.instanceMatrix.needsUpdate = true;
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
    this.loadStage(this.save.highestStage, true);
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
    this.handAction = this.handAction === action && action !== 'pickup' ? 'none' : action;
    this.handActionTimer = 0;
    this.emitSnapshot();
  }

  public dropHeldItem(): void {
    if (this.heldItemMesh) {
      this.heldItemMesh.parent?.remove(this.heldItemMesh);
      this.heldItemMesh = null;
    }
    this.heldItemName = null;
    this.emitSnapshot();
  }

  private finishPickupItem(): void {
    const items: Array<{ name: string; color: number; kind: 'bottle' | 'apple' | 'box' | 'cup' }> = [
      { name: 'Water Bottle', color: 0x38bdf8, kind: 'bottle' },
      { name: 'Kashmiri Apple', color: 0xdc2626, kind: 'apple' },
      { name: 'Chai Cup', color: 0xf59e0b, kind: 'cup' },
      { name: 'Supply Box', color: 0xb45309, kind: 'box' },
    ];
    const picked = items[this.heldItemIdx % items.length];
    this.heldItemIdx += 1;
    if (this.heldItemMesh) {
      this.heldItemMesh.parent?.remove(this.heldItemMesh);
      this.heldItemMesh = null;
    }
    const g = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: picked.color, roughness: 0.45, metalness: 0.1 });
    if (picked.kind === 'bottle') {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.24, 10), mat));
    } else if (picked.kind === 'apple') {
      g.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), mat));
    } else if (picked.kind === 'cup') {
      g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.04, 0.12, 10), mat));
    } else {
      g.add(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.18, 0.22), mat));
    }
    g.position.set(0, -0.32, 0.12);
    const parent = this.driverRig.rightForearm ?? this.driverRig.rightArm;
    parent.add(g);
    this.heldItemMesh = g;
    this.heldItemName = picked.name;
    this.spawnPopup(`Picked up ${picked.name}`, this.footX, 2.2, this.footZ, '#fde68a');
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

  public setQualityPreset(presetId: QualityPresetId): void {
    if (this.qualityPreset === presetId) return;
    this.qualityPreset = presetId;
    this.save.qualityPreset = presetId;
    persistSaveData(this.save);
    const q = QUALITY_PRESETS[presetId];
    const shadowsOn = !this.isSoftwareGl && q.shadowsEnabled;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, q.pixelRatioCap));
    this.renderer.toneMappingExposure = q.toneMappingExposure;
    this.renderer.shadowMap.enabled = shadowsOn;
    if (this.csm) {
      this.sunLight.castShadow = false;
      this.sunLight.intensity = 0;
      const targetSize = Math.min(2048, q.shadowMapSize);
      for (const l of this.csm.lights) {
        l.castShadow = shadowsOn;
        if (l.shadow.mapSize.width !== targetSize) {
          l.shadow.mapSize.set(targetSize, targetSize);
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
        this.sunLight.shadow.mapSize.width = q.shadowMapSize;
        this.sunLight.shadow.mapSize.height = q.shadowMapSize;
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
    }
    if (!this.isSoftwareGl && this.postPipeline) {
      this.postPipeline.setQuality(
        q.bloomEnabled,
        q.id === 'high' || q.id === 'ultra',
        q.id === 'ultra',
      );
    }
    this.textures.setAnisotropy(q.anisotropy);
    this.camera.far = Math.max(1200, q.farCullDistance + 900);
    this.camera.updateProjectionMatrix();
    this.csm?.updateFrustums();
    this.emitSnapshot();
  }

  public setTimeOfDay(hour: number): void {
    this.timeOfDay = ((hour % 24) + 24) % 24;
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

  private emitSnapshot(): void {
    const focus = this.insideBuilding
      ? { x: this.returnOutdoorX, z: this.returnOutdoorZ, yaw: this.footYaw }
      : this.getPlayerFocus();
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
      playerPosture: this.playerPosture,
      sleepPoseLabel:
        this.playerPosture === 'lying'
          ? ['On Back', 'Left Side', 'Right Side'][this.sleepPoseIdx] ?? 'Resting'
          : '',
      gameDay: this.gameDay,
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
      tollMessages: [...this.tollMessages],
      keybinds: { ...this.keybinds },
      handAction: this.handAction,
      heldItemName: this.heldItemName,
      activeAirDensityKgM3: this.activeAirDensityKgM3,
      activeGear: this.activeGear,
      activeRpm: this.activeRpm,
      construction: this.getNearbyConstructionState(),
      texelStats: this.textures.getTexelStats(
        QUALITY_PRESETS[this.qualityPreset].anisotropy,
        Math.min(16, this.renderer.capabilities.getMaxAnisotropy()),
        QUALITY_PRESETS[this.qualityPreset].vramBudgetMb,
        QUALITY_PRESETS[this.qualityPreset].shadowMapSize,
      ),
      perfStats: this.perfTracker.getMetrics(
        performance.now(),
        this.renderer.info,
        this.combinedObstacles.length,
        this.indiaStatesRefs ? this.indiaStatesRefs.getActiveChunkCount() : 0,
        TOTAL_SIMULATED_POPULATION,
      ),
      insideFloorLabel: this.insideBuilding && this.activeInterior
        ? getFloorDescription(this.insideBuilding.kind, this.currentFloor, this.activeInterior.totalFloors)
        : '',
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
    if (
      moved < 6 &&
      this.phase === 'playing' &&
      !this.computerOpen &&
      this.insideBuilding?.kind === 'house' &&
      this.activeInterior
    ) {
      const rect = this.renderer.domElement.getBoundingClientRect();
      this.pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerRaycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.pointerRaycaster.intersectObjects(this.activeInterior.group.children, true);
      if (hits.some((h) => h.object.userData.isMacScreen)) {
        this.setComputerOpen(true, 'mac');
      } else if (hits.some((h) => h.object.userData.isWindowsPc || h.object.userData.isComputerScreen)) {
        this.setComputerOpen(true, 'windows');
      }
    }
  };

  private handleResize = (): void => {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const q = QUALITY_PRESETS[this.qualityPreset];
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, q.pixelRatioCap));
    this.renderer.setSize(w, h);
    this.postPipeline?.setSize(w, h);
    this.csm?.updateFrustums();
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.computerOpen) return;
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
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    this.webglError = 'Graphics context paused — restoring scene.';
    this.emitSnapshot();
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.webglError = null;
    this.emitSnapshot();
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.exitInteriorImmediate();
    this.ambientTalk.stop();
    this.audio.dispose();
    this.jcbRig.dispose();
    this.driverRig.dispose();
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
    this.smokeMesh.geometry.dispose();
    (this.smokeMesh.material as THREE.Material).dispose();
    this.flakePoints.geometry.dispose();
    (this.flakePoints.material as THREE.Material).dispose();
    this.envRenderTarget.dispose();
    this.cc0Assets?.dispose();
    this.mirrorCubeRT.dispose();
    this.postPipeline?.dispose();
    this.lodManager.clear();
    this.pmremGenerator.dispose();
    this.renderer.dispose();

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
