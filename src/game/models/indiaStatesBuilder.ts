import * as THREE from 'three';
import { EnterableBuildingData, GULMARG_PASS_X, JAMMU_CITY_X, RAIL_TRACK_Z } from '../cityLayout';
import {
  INDIAN_STATES,
  IndianStateDef,
  NATIONAL_RAIL_END_X,
  OCEAN_START_Z,
  STATE_SPACING,
} from '../indiaStates';
import { AmbientDialoguePair } from '../ambientTalk';
import { getMonumentsForState } from '../monumentsData';
import { GameTextures } from '../textures';
import { getCrowdCountForState, WORLD_CONFIG } from '../worldConfig';
import { buildRealHumanCrowd, BuiltCrowdSystem, CrowdPersonRef } from './crowdHumans';
import { buildDistrictPlaceLayer, buildEverydayWorldLayer, MovingMicroUnit } from './ecosystemPack';
import { buildMacroWorldLayer } from './macroWorldPack';
import { ShaderUniformHandles } from '../rendering/shaders';
import type { OBB } from '../physics/deterministicPhysics';
import type { EnterableBuildingSlot } from '../types';
import {
  getAddressForBuildingKey,
  getColonyAtPosition,
  getColonyZonesForState,
} from '../worldAddresses';
import {
  buildBuildingAddressPlaque,
  buildColonyEntranceSign,
  createAddressSignPool,
} from './addressSignboards';
import { buildCivicBuildingsForState } from './civicBuildingMesh';
import { buildCommerceBuildingsForState } from './commerceBuildingMesh';
import { buildHingedDoorway, createHingedDoorAssets, PhysicalDoorRef } from './hingedDoors';
import {
  buildWalkInShop,
  createWalkInShopPool,
  WalkInShopRef,
} from './walkInShopBuilder';
import { getTerminalForState } from '../travelTypes';
import {
  buildWalkableTravelTerminal,
  createTravelTerminalPool,
  WalkableTerminalRef,
} from './travelTerminals';
import {
  animateCharacterLips,
  getBuildingRoofStyle,
  makeCulturalPersonMesh,
  makeMonumentMesh,
  makeRegionalHouseMesh,
  makeStateWelcomeArch,
} from './monumentsAndCulture';

const _oceanDayColor = new THREE.Color(0x0284c7);
const _wantedSet = new Set<string>();

export interface StateNpcRef {
  id: string;
  name: string;
  role: string;
  x: number;
  z: number;
  stateId: string;
  districtName: string;
  group: THREE.Group;
  phase: number;
}

export interface OceanEntityRef {
  group: THREE.Group;
  kind: 'ship' | 'submarine' | 'dolphin' | 'whale' | 'turtle' | 'fish' | 'shark' | 'manta';
  baseX: number;
  baseZ: number;
  baseY: number;
  radius: number;
  speed: number;
  phase: number;
}

export interface BuiltStatesRefs {
  group: THREE.Group;
  obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  obstacleObbs: OBB[];
  enterableBuildings: EnterableBuildingData[];
  enterableSlots: EnterableBuildingSlot[];
  physicalDoors: PhysicalDoorRef[];
  walkInShops: WalkInShopRef[];
  travelTerminals: WalkableTerminalRef[];
  stateNpcs: StateNpcRef[];
  crowdPeople: CrowdPersonRef[];
  dialoguePairs: AmbientDialoguePair[];
  oceanEntities: OceanEntityRef[];
  updateStreaming: (playerX: number, playerZ: number, dt: number, elapsed: number, timeOfDay?: number, playerSpeed?: number, actorCullDistance?: number, maxActivePeds?: number, camFwdX?: number, camFwdZ?: number) => void;
  getChunkVersion: () => number;
  getActiveChunkCount: () => number;
  dispose: () => void;
}

function addBoxCollider(
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  cx: number,
  cz: number,
  hw: number,
  hd: number,
): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const b = { minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd };
  boxes.push(b);
  return b;
}

interface StateChunk {
  state: IndianStateDef;
  group: THREE.Group;
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  obbs: OBB[];
  buildings: EnterableBuildingData[];
  enterableSlots: EnterableBuildingSlot[];
  doors: PhysicalDoorRef[];
  shops: WalkInShopRef[];
  terminals: WalkableTerminalRef[];
  npcs: StateNpcRef[];
  crowd: BuiltCrowdSystem;
  dialoguePairs: AmbientDialoguePair[];
  movingUnits: MovingMicroUnit[];
  disposables: Array<{ dispose: () => void }>;
}

function makeShipMesh(track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T, isCruise: boolean): THREE.Group {
  const g = new THREE.Group();
  const hullMat = track(new THREE.MeshStandardMaterial({ color: isCruise ? 0xf8fafc : 0x7f1d1d, roughness: 0.48, metalness: 0.25 }));
  const deckMat = track(new THREE.MeshStandardMaterial({ color: isCruise ? 0xe2e8f0 : 0x334155, roughness: 0.55 }));
  const hull = new THREE.Mesh(track(new THREE.BoxGeometry(isCruise ? 38 : 42, 6, 11)), hullMat);
  hull.position.y = 2.0;
  const bow = new THREE.Mesh(track(new THREE.ConeGeometry(7.8, 12, 4)), hullMat);
  bow.rotation.z = -Math.PI / 2;
  bow.rotation.x = Math.PI / 4;
  bow.scale.set(0.55, 1, 1);
  bow.position.set(isCruise ? 24 : 26, 2.2, 0);
  g.add(hull, bow);

  if (isCruise) {
    const cabin1 = new THREE.Mesh(track(new THREE.BoxGeometry(28, 5, 9)), deckMat);
    cabin1.position.set(-2, 7.2, 0);
    const cabin2 = new THREE.Mesh(track(new THREE.BoxGeometry(18, 4.2, 7.2)), track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 })));
    cabin2.position.set(-1, 11.4, 0);
    const funnel = new THREE.Mesh(track(new THREE.CylinderGeometry(1.4, 1.8, 5.5, 12)), track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 })));
    funnel.position.set(-10, 14.5, 0);
    g.add(cabin1, cabin2, funnel);
  } else {
    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(7, 10, 8.5)), track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })));
    bridge.position.set(-14, 9.5, 0);
    const cols = [0xef4444, 0x0284c7, 0x10b981, 0xf59e0b];
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 3.6, 8.0)), track(new THREE.MeshStandardMaterial({ color: cols[i], roughness: 0.65 })));
      box.position.set(-4 + i * 6.5, 6.6, 0);
      g.add(box);
    }
    g.add(bridge);
  }
  return g;
}

function makeSubmarineMesh(track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T): THREE.Group {
  const g = new THREE.Group();
  const hullMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.72 }));
  const accentMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
  const hull = new THREE.Mesh(track(new THREE.CapsuleGeometry(2.6, 22, 8, 16)), hullMat);
  hull.rotation.z = Math.PI / 2;
  const sail = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 4.2, 2.2)), hullMat);
  sail.position.set(2, 3.4, 0);
  const periscope = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.18, 3.4, 8)), accentMat);
  periscope.position.set(3.2, 6.2, 0);
  const stripe = new THREE.Mesh(track(new THREE.CylinderGeometry(2.68, 2.68, 0.9, 16)), accentMat);
  stripe.rotation.z = Math.PI / 2;
  stripe.position.set(7.5, 0, 0);
  const finL = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.3, 6.2)), hullMat);
  finL.position.set(-10, 0, 0);
  g.add(hull, sail, periscope, stripe, finL);
  return g;
}

function makeAquaticAnimalMesh(
  kind: 'dolphin' | 'whale' | 'turtle' | 'fish' | 'shark' | 'manta',
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'whale') {
    const mat = track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.42 }));
    const body = new THREE.Mesh(track(new THREE.CapsuleGeometry(3.2, 13, 8, 14)), mat);
    body.rotation.z = Math.PI / 2;
    const tail = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.5, 7.2)), mat);
    tail.position.set(-9.2, 0.2, 0);
    g.add(body, tail);
  } else if (kind === 'dolphin') {
    const mat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32 }));
    const body = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.75, 3.8, 6, 12)), mat);
    body.rotation.z = Math.PI / 2;
    const dorsal = new THREE.Mesh(track(new THREE.ConeGeometry(0.55, 1.3, 5)), mat);
    dorsal.position.set(-0.2, 1.0, 0);
    const tail = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.16, 1.8)), mat);
    tail.position.set(-2.6, 0, 0);
    g.add(body, dorsal, tail);
  } else if (kind === 'shark') {
    const mat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.38 }));
    const body = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.85, 5.2, 6, 12)), mat);
    body.rotation.z = Math.PI / 2;
    const dorsal = new THREE.Mesh(track(new THREE.ConeGeometry(0.65, 1.75, 5)), mat);
    dorsal.position.set(-0.4, 1.2, 0);
    const tail = new THREE.Mesh(track(new THREE.ConeGeometry(0.9, 1.8, 4)), mat);
    tail.rotation.z = -Math.PI / 2;
    tail.position.set(-3.4, 0, 0);
    g.add(body, dorsal, tail);
  } else if (kind === 'manta') {
    const mat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45 }));
    const wing = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.25, 5.8)), mat);
    const tail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.12, 3.4, 5)), mat);
    tail.rotation.z = Math.PI / 2;
    tail.position.set(-3.2, 0, 0);
    g.add(wing, tail);
  } else if (kind === 'turtle') {
    const shell = new THREE.Mesh(track(new THREE.SphereGeometry(1.4, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 })));
    shell.scale.set(1.2, 0.7, 1.0);
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 8, 8)), track(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 })));
    head.position.set(1.7, 0.2, 0);
    g.add(shell, head);
  } else {
    const mat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.25, roughness: 0.35 }));
    const body = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 1.4, 6)), mat);
    body.rotation.z = Math.PI / 2;
    const tail = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 0.6, 4)), mat);
    tail.rotation.z = -Math.PI / 2;
    tail.position.set(-0.9, 0, 0);
    g.add(body, tail);
  }
  return g;
}

// Replaced legacy cup-and-ball scarecrow crowd with full articulated real human crowd in ./crowdHumans.ts

export function buildIndiaStatesWorld(
  textures: GameTextures,
  shaderRegistry?: ShaderUniformHandles,
): BuiltStatesRefs {
  const group = new THREE.Group();
  const globalDisposables: Array<{ dispose: () => void }> = [];
  const trackGlobal = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    globalDisposables.push(x);
    return x;
  };

  // Continuous local hub roads + railway bed (rendered dynamically following active chunks!)
  const chunks = new Map<string, StateChunk>();
  const baseObstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const baseObstacleObbs: OBB[] = [];
  const baseEnterableBuildings: EnterableBuildingData[] = [];
  const baseEnterableSlots: EnterableBuildingSlot[] = [];
  const basePhysicalDoors: PhysicalDoorRef[] = [];
  const baseWalkInShops: WalkInShopRef[] = [];
  const globalShopPool = createWalkInShopPool(textures);
  globalDisposables.push(globalShopPool);

  // Dynamic obstacle/building/dialogue/unit arrays mutated cleanly when chunks stream in/out
  const obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [...baseObstacleBoxes];
  const obstacleObbs: OBB[] = [...baseObstacleObbs];
  const enterableBuildings: EnterableBuildingData[] = [...baseEnterableBuildings];
  const enterableSlots: EnterableBuildingSlot[] = [...baseEnterableSlots];
  const physicalDoors: PhysicalDoorRef[] = [...basePhysicalDoors];
  const walkInShops: WalkInShopRef[] = [...baseWalkInShops];
  const travelTerminals: WalkableTerminalRef[] = [];
  const stateNpcs: StateNpcRef[] = [];
  const crowdPeople: CrowdPersonRef[] = [];
  const activeCrowds: BuiltCrowdSystem[] = [];
  const dialoguePairs: AmbientDialoguePair[] = [];
  const activeMovingUnits: MovingMicroUnit[] = [];
  let chunkVersion = 1;

  // Mount full Micro-Level, Local Services, District Infrastructure & Primary/Secondary/Tertiary Ecosystem in Srinagar (J&K)!
  const jkEco = buildEverydayWorldLayer(0, INDIAN_STATES[0], trackGlobal, textures, true, 'jk_srinagar', 'Srinagar');
  group.add(jkEco.group);
  baseObstacleBoxes.push(...jkEco.boxes);
  const baseDialoguePairs: AmbientDialoguePair[] = [...jkEco.dialoguePairs];
  const baseMovingUnits: MovingMicroUnit[] = [...jkEco.movingUnits];

  // Distributed 36 civic buildings across J&K outer valleys (clear of Dal Lake & airports)
  const jkCivic = buildCivicBuildingsForState(0, INDIAN_STATES[0], textures, shaderRegistry);
  group.add(jkCivic.group);
  baseObstacleBoxes.push(...jkCivic.boxes);
  baseObstacleObbs.push(...jkCivic.obstacleObbs);
  baseEnterableSlots.push(...jkCivic.enterableSlots);
  basePhysicalDoors.push(...jkCivic.physicalDoors);
  baseWalkInShops.push(...jkCivic.walkInShops);
  globalDisposables.push(...jkCivic.disposables);

  // Distributed food, shops, hotels, houseboat (on Dal Lake!), transport, utilities & instanced street structures in J&K
  const jkCommerce = buildCommerceBuildingsForState(0, INDIAN_STATES[0], textures, shaderRegistry);
  group.add(jkCommerce.group);
  baseObstacleBoxes.push(...jkCommerce.boxes);
  baseObstacleObbs.push(...jkCommerce.obstacleObbs);
  baseEnterableSlots.push(...jkCommerce.enterableSlots);
  basePhysicalDoors.push(...jkCommerce.physicalDoors);
  baseWalkInShops.push(...jkCommerce.walkInShops);
  globalDisposables.push(...jkCommerce.disposables);

  // Mount full ecosystem in Jammu City (J&K) as well (offset industrial belt east to stay clear of Airport & Jammu Tawi Station)!
  const jkJammuEco = buildEverydayWorldLayer(
    JAMMU_CITY_X,
    INDIAN_STATES[0],
    trackGlobal,
    textures,
    true,
    'jk_jammu',
    'Jammu City',
    185,
  );
  group.add(jkJammuEco.group);
  baseObstacleBoxes.push(...jkJammuEco.boxes);
  baseDialoguePairs.push(...jkJammuEco.dialoguePairs);
  baseMovingUnits.push(...jkJammuEco.movingUnits);

  // Mount district/place micro-ecosystems across J&K highway towns & districts!
  const jkTownSpecs: Array<{ x: number; z: number; district: string; place: string; scope: string; seed: number; compact: boolean }> = [
    { x: 580, z: -26, district: 'Baramulla', place: 'Tangmarg', scope: 'jk_tangmarg', seed: 3, compact: true },
    { x: GULMARG_PASS_X, z: 26, district: 'Baramulla', place: 'Gulmarg Pass', scope: 'jk_gulmarg', seed: 11, compact: false },
    { x: 1160, z: 26, district: 'Anantnag', place: 'Pahalgam', scope: 'jk_pahalgam', seed: 17, compact: false },
    { x: 1380, z: 26, district: 'Ramban', place: 'Banihal Pass', scope: 'jk_banihal', seed: 23, compact: true },
    { x: 1560, z: 26, district: 'Udhampur', place: 'Patnitop Rd', scope: 'jk_udhampur', seed: 29, compact: false },
    { x: 1740, z: -28, district: 'Reasi', place: 'Katra', scope: 'jk_katra', seed: 35, compact: true },
    { x: 2260, z: 26, district: 'Jammu', place: 'Tawi Riverfront', scope: 'jk_tawi', seed: 41, compact: true },
  ];
  for (const town of jkTownSpecs) {
    const tEco = buildDistrictPlaceLayer(
      town.x,
      town.z,
      INDIAN_STATES[0],
      town.district,
      town.place,
      town.scope,
      trackGlobal,
      textures,
      town.seed,
      town.compact,
    );
    group.add(tEco.group);
    baseObstacleBoxes.push(...tEco.boxes);
    baseDialoguePairs.push(...tEco.dialoguePairs);
    baseMovingUnits.push(...tEco.movingUnits);
  }

  // Layers 5, 6 & 7 (Landforms, Water Bodies, Protected Ecology, State/National Institutions & Civic Systems Plaza) in Srinagar & Jammu City!
  const jkMacroSrinagar = buildMacroWorldLayer(0, INDIAN_STATES[0], trackGlobal, textures, false, true);
  group.add(jkMacroSrinagar.group);
  baseObstacleBoxes.push(...jkMacroSrinagar.boxes);

  const jkMacroJammu = buildMacroWorldLayer(JAMMU_CITY_X, INDIAN_STATES[0], trackGlobal, textures, false, true);
  group.add(jkMacroJammu.group);
  baseObstacleBoxes.push(...jkMacroJammu.boxes);

  // Full articulated moving human crowds scaled from centralized 0.44B population config!
  const jkCrowdSrinagar = buildRealHumanCrowd(0, INDIAN_STATES[0], trackGlobal, getCrowdCountForState('jk', 110), 'jk_srinagar');
  const jkCrowdJammu = buildRealHumanCrowd(JAMMU_CITY_X, INDIAN_STATES[0], trackGlobal, getCrowdCountForState('jk', 95), 'jk_jammu');
  const baseCrowds: BuiltCrowdSystem[] = [jkCrowdSrinagar, jkCrowdJammu];
  group.add(jkCrowdSrinagar.group, jkCrowdJammu.group);

  // Build Srinagar Armory, Pub & Walk-In Fruit Market with real physical hinged doors (clear of shops & Dal Lake!)
  const addStarterStorefront = (id: string, label: string, x: number, z: number, color: number, accent: number) => {
    const fg = new THREE.Group();
    fg.position.set(x, 0, z);
    const body = new THREE.Mesh(
      trackGlobal(new THREE.BoxGeometry(10.5, 6.2, 8.2)),
      trackGlobal(new THREE.MeshStandardMaterial({ color, map: textures.plasterMap, roughness: 0.72 })),
    );
    body.position.y = 3.1;
    const awning = new THREE.Mesh(
      trackGlobal(new THREE.BoxGeometry(11.0, 0.45, 2.4)),
      trackGlobal(new THREE.MeshStandardMaterial({ color: accent, roughness: 0.4, emissive: accent, emissiveIntensity: 0.25 })),
    );
    awning.position.set(0, 3.6, 4.9);
    fg.add(body, awning);
    group.add(fg);
    addBoxCollider(baseObstacleBoxes, x, z, 5.4, 4.2);
    const doorOut = buildHingedDoorway({
      id,
      label,
      worldDoorX: x,
      worldDoorZ: z + 4.18,
      buildingYaw: 0,
      baseY: 0.08,
      openingWidth: 2.4,
      openingHeight: 2.6,
      style: 'glass_shop',
      doubleLeaf: true,
    }, globalShopPool.doorAssets);
    group.add(doorOut.group);
    basePhysicalDoors.push(...doorOut.doors);
  };
  addStarterStorefront('starter_armory_jk', 'Kashmir Sports Armory Door', -58, -18, 0x334155, 0xf59e0b);
  addStarterStorefront('starter_pub_jk', 'Dal Lounge & Pub Door', 34, -29, 0x1e1b4b, 0xd946ef);
  const fruitWalkIn = buildWalkInShop(
    {
      id: 'jk_fruit_market_walkin',
      name: 'Kashmir Apple & Saffron Fruit Market',
      shopKind: 'vegetable_shop',
      x: -7,
      z: -31,
      yaw: 0,
      width: 14.0,
      depth: 11.0,
      height: 4.8,
      wallHex: 0xfef3c7,
      roofHex: 0x166534,
      accentHex: 0x16a34a,
      hasSnow: true,
      spawnShopkeeper: true,
      seedIndex: 77,
    },
    globalShopPool,
    textures,
    baseObstacleBoxes,
    baseObstacleObbs,
  );
  group.add(fruitWalkIn.group);
  baseWalkInShops.push(fruitWalkIn.shopRef);
  basePhysicalDoors.push(...fruitWalkIn.doors);

  // Moving Ocean anchored below player X so coastal states, Arabian Sea & Bay of Bengal ALWAYS teem with life!
  const oceanGroup = new THREE.Group();
  oceanGroup.userData.noChunk = true;
  oceanGroup.userData.noLodCull = true;
  oceanGroup.userData.dynamic = true;
  const oceanMat = trackGlobal(
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      roughness: 0.16,
      metalness: 0.38,
      transparent: true,
      opacity: 0.88,
    }),
  );
  const oceanPlane = new THREE.Mesh(trackGlobal(new THREE.PlaneGeometry(18000, 2800)), oceanMat);
  oceanPlane.rotation.x = -Math.PI / 2;
  oceanPlane.position.set(0, -0.22, OCEAN_START_Z + 1400);
  oceanPlane.matrixAutoUpdate = false;
  oceanPlane.updateMatrix();
  oceanGroup.add(oceanPlane);

  // Static far-coast Arabian Sea (West) and Bay of Bengal (East) strictly FAR OUTSIDE playable borders
  // (world bounds: x = -1200..+2800, valley ends at x = ±2400) and strictly BELOW terrain (y = -1.2).
  // Uses opaque MeshBasicMaterial so zero transparency fillrate cost or inland clipping!
  const outerOceanGeo = trackGlobal(new THREE.PlaneGeometry(4200, 6200));
  const outerOceanMat = trackGlobal(new THREE.MeshBasicMaterial({ color: 0x0b4f78 }));
  const arabianSeaPlane = new THREE.Mesh(outerOceanGeo, outerOceanMat);
  arabianSeaPlane.rotation.x = -Math.PI / 2;
  arabianSeaPlane.position.set(-2800 - 2100, -1.2, -900);
  arabianSeaPlane.userData.noChunk = true;
  arabianSeaPlane.userData.noLodCull = true;
  arabianSeaPlane.matrixAutoUpdate = false;
  arabianSeaPlane.updateMatrix();
  group.add(arabianSeaPlane);

  const bayOfBengalPlane = new THREE.Mesh(outerOceanGeo, outerOceanMat);
  bayOfBengalPlane.rotation.x = -Math.PI / 2;
  bayOfBengalPlane.position.set(3200 + 2100, -1.2, -900);
  bayOfBengalPlane.userData.noChunk = true;
  bayOfBengalPlane.userData.noLodCull = true;
  bayOfBengalPlane.matrixAutoUpdate = false;
  bayOfBengalPlane.updateMatrix();
  group.add(bayOfBengalPlane);

  // Sandy Coastal Shoreline Strip
  const beachMat = trackGlobal(new THREE.MeshStandardMaterial({ color: 0xe9cfa0, roughness: 0.94 }));
  const beach = new THREE.Mesh(trackGlobal(new THREE.PlaneGeometry(18000, 62)), beachMat);
  beach.rotation.x = -Math.PI / 2;
  beach.position.set(0, -0.25, OCEAN_START_Z - 14);
  beach.matrixAutoUpdate = false;
  beach.updateMatrix();
  oceanGroup.add(beach);

  // Deep Ocean Seabed Floor (visible when diving underwater!)
  const seabedMat = trackGlobal(new THREE.MeshStandardMaterial({ color: 0x0f2e3d, roughness: 0.98 }));
  const seabed = new THREE.Mesh(trackGlobal(new THREE.PlaneGeometry(18000, 2800)), seabedMat);
  seabed.rotation.x = -Math.PI / 2;
  seabed.position.set(0, -13.0, OCEAN_START_Z + 1400);
  seabed.matrixAutoUpdate = false;
  seabed.updateMatrix();
  oceanGroup.add(seabed);

  // Underwater Coral Reefs & Swaying Kelp instanced into 2 draw calls total (down from 72!)
  const coralColors = [0xf43f5e, 0xf97316, 0xa855f7, 0x14b8a6, 0xfacc15];
  const coralGeo = trackGlobal(new THREE.DodecahedronGeometry(1.6, 0));
  const coralInstMat = trackGlobal(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const coralInst = new THREE.InstancedMesh(coralGeo, coralInstMat, 36);
  const kelpGeo = trackGlobal(new THREE.BoxGeometry(0.35, 5.2, 0.14));
  const kelpMat = trackGlobal(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 }));
  const kelpInst = new THREE.InstancedMesh(kelpGeo, kelpMat, 36);
  const reefDummy = new THREE.Object3D();
  const reefCol = new THREE.Color();
  for (let ci = 0; ci < 36; ci++) {
    const cx = -380 + (ci % 9) * 95 + (Math.sin(ci * 3.1) * 18);
    const cz = OCEAN_START_Z + 48 + Math.floor(ci / 9) * 58;
    reefDummy.position.set(cx, -12.3, cz);
    reefDummy.rotation.set(0, 0, 0);
    reefDummy.scale.set(1.2 + (ci % 3) * 0.4, 0.7 + (ci % 2) * 0.5, 1.0);
    reefDummy.updateMatrix();
    coralInst.setMatrixAt(ci, reefDummy.matrix);
    reefCol.setHex(coralColors[ci % coralColors.length]);
    coralInst.setColorAt(ci, reefCol);

    reefDummy.position.set(cx + 2.4, -10.4, cz + 1.5);
    reefDummy.scale.set(1, 1, 1);
    reefDummy.updateMatrix();
    kelpInst.setMatrixAt(ci, reefDummy.matrix);
  }
  coralInst.instanceMatrix.needsUpdate = true;
  if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;
  kelpInst.instanceMatrix.needsUpdate = true;
  oceanGroup.add(coralInst, kelpInst);

  // Ocean Entities: Ships, Deep Submarines, Dolphins, Whales, Sharks, Manta Rays, Turtles & Fish!
  const oceanEntities: OceanEntityRef[] = [];
  const spawnOceanEntity = (
    kind: OceanEntityRef['kind'],
    baseX: number,
    baseZ: number,
    baseY: number,
    radius: number,
    speed: number,
    phase: number,
  ) => {
    const mesh =
      kind === 'ship'
        ? makeShipMesh(trackGlobal, phase > 1.5)
        : kind === 'submarine'
          ? makeSubmarineMesh(trackGlobal)
          : makeAquaticAnimalMesh(kind, trackGlobal);
    mesh.position.set(baseX, baseY, baseZ);
    oceanGroup.add(mesh);
    oceanEntities.push({ group: mesh, kind, baseX, baseZ, baseY, radius, speed, phase });
  };

  // Ships (cargo & cruise liners cruising on the surface)
  spawnOceanEntity('ship', -120, OCEAN_START_Z + 170, -0.2, 160, 0.08, 0.2);
  spawnOceanEntity('ship', 140, OCEAN_START_Z + 330, -0.2, 220, -0.06, 2.4);
  // Submarines strictly DEEP UNDERWATER (y = -7.2m to -9.5m, never floating on surface!)
  spawnOceanEntity('submarine', -20, OCEAN_START_Z + 185, -7.2, 130, 0.12, 0.8);
  spawnOceanEntity('submarine', 190, OCEAN_START_Z + 320, -9.5, 175, -0.1, 3.1);
  // Rich deep-water & surface aquatic species!
  for (let i = 0; i < 6; i++) {
    spawnOceanEntity('dolphin', -140 + i * 55, OCEAN_START_Z + 95 + (i % 3) * 35, -0.1, 42, 0.45 + (i % 2) * 0.15, i * 1.1);
  }
  spawnOceanEntity('whale', 40, OCEAN_START_Z + 280, -4.5, 95, 0.14, 1.5);
  spawnOceanEntity('whale', -180, OCEAN_START_Z + 360, -6.2, 120, -0.12, 4.2);
  for (let i = 0; i < 4; i++) {
    spawnOceanEntity('shark', -110 + i * 72, OCEAN_START_Z + 140 + (i % 2) * 65, -4.2 - (i % 2) * 2.5, 58, 0.34, i * 1.7);
  }
  for (let i = 0; i < 5; i++) {
    spawnOceanEntity('manta', -95 + i * 58, OCEAN_START_Z + 115 + (i % 3) * 42, -6.8 - (i % 2) * 1.8, 36, 0.28, i * 1.3);
  }
  for (let i = 0; i < 7; i++) {
    spawnOceanEntity('turtle', -100 + i * 42, OCEAN_START_Z + 68 + (i % 3) * 32, -4.4 - (i % 3) * 1.8, 22, 0.25, i * 1.4);
  }
  for (let i = 0; i < 20; i++) {
    spawnOceanEntity('fish', -130 + i * 15, OCEAN_START_Z + 52 + (i % 5) * 22, -3.6 - (i % 4) * 2.0, 18, 0.65, i * 0.7);
  }

  group.add(oceanGroup);

  const rebuildActiveArrays = () => {
    obstacleBoxes.length = 0;
    obstacleBoxes.push(...baseObstacleBoxes);
    obstacleObbs.length = 0;
    obstacleObbs.push(...baseObstacleObbs);
    enterableBuildings.length = 0;
    enterableBuildings.push(...baseEnterableBuildings);
    enterableSlots.length = 0;
    enterableSlots.push(...baseEnterableSlots);
    physicalDoors.length = 0;
    physicalDoors.push(...basePhysicalDoors);
    walkInShops.length = 0;
    walkInShops.push(...baseWalkInShops);
    travelTerminals.length = 0;
    stateNpcs.length = 0;
    crowdPeople.length = 0;
    activeCrowds.length = 0;
    activeCrowds.push(...baseCrowds);
    for (const bc of baseCrowds) crowdPeople.push(...bc.people);
    dialoguePairs.length = 0;
    dialoguePairs.push(...baseDialoguePairs);
    activeMovingUnits.length = 0;
    activeMovingUnits.push(...baseMovingUnits);
    for (const chunk of chunks.values()) {
      obstacleBoxes.push(...chunk.boxes);
      obstacleObbs.push(...chunk.obbs);
      enterableBuildings.push(...chunk.buildings);
      enterableSlots.push(...chunk.enterableSlots);
      physicalDoors.push(...chunk.doors);
      walkInShops.push(...chunk.shops);
      travelTerminals.push(...chunk.terminals);
      stateNpcs.push(...chunk.npcs);
      activeCrowds.push(chunk.crowd);
      crowdPeople.push(...chunk.crowd.people);
      dialoguePairs.push(...chunk.dialoguePairs);
      activeMovingUnits.push(...chunk.movingUnits);
    }
  };

  const sharedTerminalPool = createTravelTerminalPool();
  globalDisposables.push(sharedTerminalPool);

  const buildStateChunk = (st: IndianStateDef): StateChunk => {
    const cg = new THREE.Group();
    const disposables: Array<{ dispose: () => void }> = [];
    const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
    const obbs: OBB[] = [];
    const buildings: EnterableBuildingData[] = [];
    const chunkSlots: EnterableBuildingSlot[] = [];
    const doors: PhysicalDoorRef[] = [];
    const shops: WalkInShopRef[] = [];
    const terminals: WalkableTerminalRef[] = [];
    const npcs: StateNpcRef[] = [];
    const doorAssets = createHingedDoorAssets();
    const addrPool = createAddressSignPool();
    disposables.push(doorAssets, addrPool);
    const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
      disposables.push(x);
      return x;
    };

    const cx = st.centerX;

    // Compact state terrain plate (fits cleanly beside neighboring states with zero empty gap!)
    const terrain = new THREE.Mesh(
      track(new THREE.PlaneGeometry(STATE_SPACING, 1740)),
      track(new THREE.MeshStandardMaterial({ color: st.groundHex, map: textures.jammuTerrainMap, roughness: 0.94 })),
    );
    terrain.rotation.x = -Math.PI / 2;
    terrain.position.set(cx, -0.36, -330);
    cg.add(terrain);

    // State National Highway & Twin Steel Railway Line segment
    const hwyMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4149, map: textures.asphaltMap, roughness: 0.88 }));
    const hwy = new THREE.Mesh(track(new THREE.BoxGeometry(STATE_SPACING, 0.14, 18)), hwyMat);
    hwy.position.set(cx, 0.04, 0);
    cg.add(hwy);

    const railBed = new THREE.Mesh(
      track(new THREE.BoxGeometry(STATE_SPACING, 0.2, 8.6)),
      track(new THREE.MeshStandardMaterial({ color: 0x5d574f, roughness: 0.96 })),
    );
    railBed.position.set(cx, 0.05, RAIL_TRACK_Z);
    cg.add(railBed);
    const steelMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.9 }));
    for (const dz of [-1.45, 1.45]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(STATE_SPACING, 0.24, 0.24)), steelMat);
      rail.position.set(cx, 0.22, RAIL_TRACK_Z + dz);
      cg.add(rail);
    }

    // Cross Avenue connecting Far North Belt -> Urban Hub -> Railway -> South Blvd -> Ocean Beach!
    const ave = new THREE.Mesh(track(new THREE.BoxGeometry(14, 0.14, 1420)), hwyMat);
    ave.position.set(cx, 0.045, -230);
    cg.add(ave);

    const addBuilding = (
      x: number,
      z: number,
      w: number,
      d: number,
      h: number,
      wallHex: number,
      trimHex: number,
      roofHex: number,
      floors: number,
      name: string,
      kind?: EnterableBuildingData['kind'],
    ) => {
      const bg = new THREE.Group();
      bg.position.set(x, 0, z);
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 1.2, 0.7, d + 1.2)), track(new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.48 })));
      plinth.position.y = 0.35;
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), track(new THREE.MeshStandardMaterial({ color: wallHex, map: textures.plasterMap, roughness: 0.72 })));
      body.position.y = h * 0.5;
      const roof = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.8, 0.9, d + 0.8)), track(new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.6 })));
      roof.position.y = h + 0.45;
      const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.35, 2.8)), track(new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.45 })));
      canopy.position.set(0, 3.8, d * 0.5 + 1.1);
      bg.add(plinth, body, roof, canopy);

      const roofStyle = getBuildingRoofStyle(st);
      if (roofStyle === 'chhatri_dome') {
        const dome = new THREE.Mesh(
          track(new THREE.SphereGeometry(Math.min(w, d) * 0.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)),
          track(new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.35, metalness: 0.25 })),
        );
        dome.position.y = h + 1.0;
        bg.add(dome);
        if (w >= 20) {
          for (const sx of [-w * 0.36, w * 0.36]) {
            const chhatri = new THREE.Mesh(
              track(new THREE.SphereGeometry(1.5, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)),
              track(new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.48 })),
            );
            chhatri.position.set(sx, h + 1.0, d * 0.28);
            bg.add(chhatri);
          }
        }
      } else if (roofStyle === 'sloped_tile') {
        const sloped = new THREE.Mesh(
          track(new THREE.ConeGeometry(Math.max(w, d) * 0.64, Math.min(5.2, 2.6 + h * 0.06), 4)),
          track(new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.82 })),
        );
        sloped.rotation.y = Math.PI * 0.25;
        sloped.scale.set(w / Math.max(w, d), 1, d / Math.max(w, d));
        sloped.position.y = h + Math.min(5.2, 2.6 + h * 0.06) * 0.5 + 0.5;
        bg.add(sloped);
      } else if (roofStyle === 'pagoda_ridge') {
        const eave1 = new THREE.Mesh(
          track(new THREE.ConeGeometry(Math.max(w, d) * 0.66, 2.8, 4)),
          track(new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.72 })),
        );
        eave1.rotation.y = Math.PI * 0.25;
        eave1.position.y = h + 2.0;
        const eave2 = new THREE.Mesh(
          track(new THREE.ConeGeometry(Math.max(w, d) * 0.4, 2.6, 4)),
          track(new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.42 })),
        );
        eave2.rotation.y = Math.PI * 0.25;
        eave2.position.y = h + 4.3;
        bg.add(eave1, eave2);
      } else if (h >= 34) {
        const crown = new THREE.Mesh(
          track(new THREE.BoxGeometry(w * 0.76, 4.4, d * 0.76)),
          track(new THREE.MeshStandardMaterial({ color: trimHex, roughness: 0.16, metalness: 0.78 })),
        );
        crown.position.y = h + 2.8;
        const spire = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.18, 0.5, 9.0, 8)),
          track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.85 })),
        );
        spire.position.y = h + 9.2;
        bg.add(crown, spire);
      }

      const bandCount = Math.min(9, Math.max(2, Math.floor(h / 5.5)));
      const winMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.14, metalness: 0.75 }));
      for (let i = 1; i <= bandCount; i++) {
        const by = (h / (bandCount + 0.5)) * i;
        const win = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.86, 1.3, d + 0.18)), winMat);
        win.position.y = by - 0.8;
        bg.add(win);
      }
      cg.add(bg);
      const bBox = addBoxCollider(boxes, x, z, w * 0.5 + 0.4, d * 0.5 + 0.4);
      if (kind) {
        const bKey = `${st.id}_${kind}_${Math.round(x)}_${Math.round(z)}`;
        const addrEntry = getAddressForBuildingKey(bKey);
        const colZone = getColonyAtPosition(x, z);
        const plaque = buildBuildingAddressPlaque(
          addrPool,
          addrEntry?.buildingNo ?? `${kind.toUpperCase()} #1`,
          addrEntry?.colony ?? colZone.name,
          `#${trimHex.toString(16).padStart(6, '0')}`,
          1.15,
        );
        plaque.position.set(Math.min(w * 0.36, 3.1), 2.15, d * 0.5 + 0.08);
        bg.add(plaque);

        const doorOut = buildHingedDoorway({
          id: bKey,
          label: `${name} Door`,
          worldDoorX: x,
          worldDoorZ: z + d * 0.5 + 0.14,
          buildingYaw: 0,
          baseY: 0.08,
          openingWidth: w >= 18 ? 2.8 : 1.75,
          openingHeight: 2.75,
          style: 'glass_shop',
          doubleLeaf: w >= 18,
        }, doorAssets);
        cg.add(doorOut.group);
        doors.push(...doorOut.doors);

        const slotKind: EnterableBuildingSlot['kind'] =
          kind === 'school' || kind === 'university'
            ? 'school'
            : kind === 'hospital'
              ? 'hospital'
              : kind === 'bank' || kind === 'skyscraper'
                ? 'office'
                : 'commercial';
        chunkSlots.push({
          id: bKey,
          name,
          kind: slotKind,
          cx: x,
          cz: z,
          yaw: 0,
          width: w,
          depth: d,
          height: h,
          totalFloors: Math.max(1, Math.min(6, floors)),
          seed: Math.abs(Math.round(x * 7 + z * 13)) + st.id.charCodeAt(0) * 41,
          hasLift: floors >= 2,
          wallHex,
          roofHex,
          accentHex: trimHex,
          noSnow: st.snowFactor <= 0.05,
          proxyGroup: bg,
          outerColliderBox: bBox,
          doorOpenWidth: w >= 18 ? 2.8 : 1.75,
          doorOpenHeight: 2.75,
        });
      }
    };

    // State Urban Hub: Walkable Airport + Walkable Railway Station + Walkable Bus Stand + Civic Hubs!
    for (const mode of ['train', 'flight', 'bus'] as const) {
      const termSpec = getTerminalForState(st.id, mode, cx);
      const builtTerm = buildWalkableTravelTerminal(
        termSpec,
        sharedTerminalPool,
        boxes,
        obbs,
        doors,
        true,
      );
      cg.add(builtTerm.group);
      terminals.push(builtTerm.terminal);
    }
    // Airport Runway & Outer-Apron Static Jet
    const runway = new THREE.Mesh(track(new THREE.BoxGeometry(240, 0.2, 22)), hwyMat);
    runway.position.set(cx - 190, 0.08, 132);
    cg.add(runway);
    const jet = new THREE.Group();
    const jMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.4 }));
    const fuse = new THREE.Mesh(track(new THREE.CapsuleGeometry(1.8, 18, 6, 12)), jMat);
    fuse.rotation.z = Math.PI / 2;
    const wings = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 0.35, 22)), track(new THREE.MeshStandardMaterial({ color: st.accentHex, roughness: 0.3 })));
    const tail = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 4.2, 0.4)), track(new THREE.MeshStandardMaterial({ color: st.accentHex, roughness: 0.3 })));
    tail.position.set(-8.5, 2.2, 0);
    jet.add(fuse, wings, tail);
    jet.position.set(cx - 275, 2.4, 132);
    cg.add(jet);

    addBuilding(cx - 58, -76, 26, 20, 34, st.wallHex, st.accentHex, st.roofHex, 16, `${st.name} Public School`, 'school');
    addBuilding(cx + 58, -76, 28, 22, 38, 0xeaf6f8, 0xef4444, 0x0f766e, 18, `${st.name} Central Hospital`, 'hospital');
    addBuilding(cx - 112, -76, 30, 22, 42, st.wallHex, 0x6366f1, st.roofHex, 20, `${st.name} University`, 'university');
    addBuilding(cx + 112, -76, 26, 22, 46, 0xfef3c7, 0xd97706, 0x78350f, 20, `${st.name} Royal Hotel`, 'hotel');
    addBuilding(cx - 54, 76, 22, 18, 26, 0xe2e8f0, 0x0f766e, 0x0f172a, 15, `${st.name} National Bank`, 'bank');
    addBuilding(cx + 56, 76, 24, 24, 70, 0xdbeafe, st.accentHex, 0x0f172a, 34, `${st.name} Skyline Tower`, 'skyscraper');

    // Every State & UT has an Armory / Gun Store, Pub & Lounge, and Local Fruit Market!
    addBuilding(cx - 102, 76, 18, 15, 10, 0x334155, 0xf59e0b, 0x1e293b, 2, `${st.capital} Armory & Gun Store`, 'armory');
    addBuilding(cx + 104, 76, 18, 15, 10, 0x1e1b4b, 0xd946ef, 0x312e81, 2, `${st.capital} Neon Pub & Lounge`, 'pub');
    addBuilding(cx, -44, 22, 14, 7, 0xfef3c7, 0x16a34a, st.roofHex, 1, `${st.capital} ${st.fruits[0]} Market`, 'fruit_market');

    // Grand State Welcome Arch framing the main avenue right after landing!
    const welcomeArch = makeStateWelcomeArch(st, track);
    welcomeArch.position.set(cx, 0, 42);
    cg.add(welcomeArch);

    // Roadside Colony / Market Entrance Signboards for Main Bazaar, Gandhi Market & Sector 1
    {
      const zones = getColonyZonesForState(st.id);
      const urbanSpots: Array<{ idx: number; x: number; z: number; yaw: number }> = [
        { idx: 0, x: cx + 10, z: -26, yaw: -Math.PI * 0.5 },
        { idx: 1, x: cx + 10, z: 54, yaw: -Math.PI * 0.5 },
        { idx: 2, x: cx - 32, z: -56, yaw: 0 },
      ];
      for (const sp of urbanSpots) {
        const col = zones[sp.idx];
        if (!col) continue;
        const cSign = buildColonyEntranceSign(addrPool, col.name, `${st.name} · ${col.shortName}`, col.accentColor);
        cSign.position.set(sp.x, 0, sp.z);
        cSign.rotation.y = sp.yaw;
        cg.add(cSign);
      }
    }

    // ALL 35 Real-World-Inspired Named Monuments per State & UT (1,260+ nationwide!)
    const stateMonuments = getMonumentsForState(st.id);
    for (const mon of stateMonuments) {
      const { group: monGroup, halfW, halfD } = makeMonumentMesh(mon, track);
      // Offset district-level monuments slightly outward so village clusters remain spacious & unobstructed
      const mx = cx + mon.offsetX + (mon.isSignature ? 0 : mon.offsetX >= 0 ? 55 : -55);
      const mz = mon.offsetZ;
      monGroup.position.set(mx, 0, mz);
      cg.add(monGroup);
      addBoxCollider(boxes, mx, mz, halfW * 0.72, halfD * 0.72);
    }

    const chunkDialoguePairs: AmbientDialoguePair[] = [];
    const chunkMovingUnits: MovingMicroUnit[] = [];

    // State-Specific Districts with 6 distinct regional houses, culturally dressed citizens, AND full micro-life/services/sanitation/talking pairs in EVERY district & place!
    st.districts.forEach((dist, dIdx) => {
      const dx = cx + (dIdx % 2 === 0 ? -125 : 125);
      const dz = -155 - Math.floor(dIdx / 2) * 76;
      for (let h = 0; h < 6; h++) {
        const col = h % 3;
        const row = Math.floor(h / 3);
        const hx = dx + (col - 1) * 16;
        const hz = dz + (row === 0 ? -12 : 12);
        const houseGroup = makeRegionalHouseMesh(st, dIdx * 7 + h, track, textures);
        houseGroup.position.set(hx, 0, hz);
        houseGroup.rotation.y = row === 0 ? 0 : Math.PI;
        cg.add(houseGroup);
        const hBox = addBoxCollider(boxes, hx, hz, 5.2, 4.4);
        // Attach real physical hinged door with 3D handle to every regional district house!
        const doorSide = row === 0 ? 1 : -1;
        const houseKey = `${st.id}_d${dIdx}_h${h}`;
        const houseAddr = getAddressForBuildingKey(houseKey);
        const hPlaque = buildBuildingAddressPlaque(
          addrPool,
          houseAddr?.buildingNo ?? `House No. ${dIdx * 6 + h + 1}`,
          houseAddr?.colony ?? `${dist.name} Colony`,
          '#38bdf8',
          0.95,
        );
        hPlaque.position.set(hx + (row === 0 ? 1.35 : -1.35), 1.95, hz + doorSide * 4.02);
        hPlaque.rotation.y = row === 0 ? 0 : Math.PI;
        cg.add(hPlaque);

        const hDoorOut = buildHingedDoorway({
          id: houseKey,
          label: `${dist.name} Home #${h + 1} Door`,
          worldDoorX: hx,
          worldDoorZ: hz + doorSide * 4.1,
          buildingYaw: row === 0 ? 0 : Math.PI,
          baseY: 0.08,
          openingWidth: 1.25,
          openingHeight: 2.15,
          style: 'wood',
        }, doorAssets);
        cg.add(hDoorOut.group);
        doors.push(...hDoorOut.doors);

        chunkSlots.push({
          id: houseKey,
          name: `${dist.name} Home #${h + 1}`,
          kind: 'house',
          cx: hx,
          cz: hz,
          yaw: row === 0 ? 0 : Math.PI,
          width: 10.0,
          depth: 8.2,
          height: 5.8,
          totalFloors: (h + dIdx) % 2 === 0 ? 2 : 1,
          seed: 3100 + dIdx * 37 + h * 13 + st.id.charCodeAt(0),
          hasLift: false,
          wallHex: st.wallHex,
          roofHex: st.roofHex,
          accentHex: st.accentHex,
          noSnow: st.snowFactor <= 0.05,
          proxyGroup: houseGroup,
          outerColliderBox: hBox,
          doorOpenWidth: 1.25,
          doorOpenHeight: 2.15,
        });
      }

      // Mount Colony entrance signboard beside every District residential enclave
      const distColSign = buildColonyEntranceSign(
        addrPool,
        `${dist.name} Colony`,
        `${st.name} · Sector ${dIdx + 1}`,
        st.mapColor,
      );
      distColSign.position.set(dx + (dIdx % 2 === 0 ? 22 : -22), 0, dz + 20);
      distColSign.rotation.y = dIdx % 2 === 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      cg.add(distColSign);

      // Mount full neighborhood ecosystem inside this district hub (primary place)
      const primaryPlace = dist.places[0] ?? dist.name;
      const distEco = buildDistrictPlaceLayer(
        dx,
        dz + 34,
        st,
        dist.name,
        primaryPlace,
        `${st.id}_d${dIdx}`,
        track,
        textures,
        dIdx * 10 + 1,
        false,
      );
      cg.add(distEco.group);
      boxes.push(...distEco.boxes);
      chunkDialoguePairs.push(...distEco.dialoguePairs);
      chunkMovingUnits.push(...distEco.movingUnits);

      // Mount compact neighborhood micro-ecosystem for EVERY additional named place in this district!
      dist.places.slice(1).forEach((placeName, extraIdx) => {
        const pIdx = extraIdx + 1;
        const px = dx + (extraIdx % 2 === 0 ? -52 : 52);
        const pz = dz + 38 + Math.floor(extraIdx / 2) * 28;
        const placeEco = buildDistrictPlaceLayer(
          px,
          pz,
          st,
          dist.name,
          placeName,
          `${st.id}_d${dIdx}_p${pIdx}`,
          track,
          textures,
          dIdx * 10 + pIdx * 3 + 2,
          true,
        );
        cg.add(placeEco.group);
        boxes.push(...placeEco.boxes);
        chunkDialoguePairs.push(...placeEco.dialoguePairs);
        chunkMovingUnits.push(...placeEco.movingUnits);
      });

      // Spawn 2 culturally dressed talkable citizens in every district!
      const roles = ['Fruit Vendor', 'Shopkeeper', 'Local Guide', 'Teacher', 'Artisan'];
      for (let k = 0; k < 2; k++) {
        const pName = st.peopleNames[(dIdx + k) % st.peopleNames.length];
        const npcRole = roles[(dIdx + k) % roles.length];
        const npcGroup = makeCulturalPersonMesh(st, dIdx * 3 + k, track);
        const nx = dx + (k === 0 ? -6 : 6);
        const nz = dz + 24;
        npcGroup.position.set(nx, 0.04, nz);
        cg.add(npcGroup);
        npcs.push({
          id: `${st.id}_npc_${dIdx}_${k}`,
          name: pName,
          role: npcRole,
          x: nx,
          z: nz,
          stateId: st.id,
          districtName: dist.name,
          group: npcGroup,
          phase: dIdx * 1.4 + k * 0.8,
        });
      }
    });

    // Also place 6 culturally dressed talkable citizens right along the state main avenue!
    const hubRoles = ['Bus Conductor', 'Fruit Seller', 'Pub Host', 'Armory Clerk', 'Tour Guide', 'Local Tailor'];
    for (let i = 0; i < 6; i++) {
      const pName = st.peopleNames[(i + 1) % st.peopleNames.length];
      const role = hubRoles[i % hubRoles.length];
      const nx = cx - 32 + i * 13;
      const nz = i < 3 ? -18 : 22;
      const npcGroup = makeCulturalPersonMesh(st, i + 1, track);
      npcGroup.position.set(nx, 0.04, nz);
      cg.add(npcGroup);
      npcs.push({
        id: `${st.id}_hub_npc_${i}`,
        name: pName,
        role,
        x: nx,
        z: nz,
        stateId: st.id,
        districtName: st.districts[0].name,
        group: npcGroup,
        phase: i * 0.9,
      });
    }

    // Full Micro-Level, Local Services, Town Infrastructure & Primary/Secondary/Tertiary Economic Ecosystem in every state capital!
    const eco = buildEverydayWorldLayer(cx, st, track, textures, false, `${st.id}_cap`, st.capital);
    cg.add(eco.group);
    boxes.push(...eco.boxes);
    chunkDialoguePairs.push(...eco.dialoguePairs);
    chunkMovingUnits.push(...eco.movingUnits);

    // Layers 5, 6 & 7: Natural/Geographical Features, State/National Institutions & Civic/Digital/Cultural Systems Plaza!
    const macro = buildMacroWorldLayer(cx, st, track, textures, false, false);
    cg.add(macro.group);
    boxes.push(...macro.boxes);

    // Distributed 36 civic buildings across every sector of the state (37 in Ladakh with Buddhist Monastery!)
    const stateCivic = buildCivicBuildingsForState(cx, st, textures, shaderRegistry);
    cg.add(stateCivic.group);
    boxes.push(...stateCivic.boxes);
    obbs.push(...stateCivic.obstacleObbs);
    chunkSlots.push(...stateCivic.enterableSlots);
    doors.push(...stateCivic.physicalDoors);
    shops.push(...stateCivic.walkInShops);
    disposables.push(...stateCivic.disposables);

    // Distributed food, shops, hotels, water-only houseboat, metro (if hasMetro), utilities & instanced street props
    const stateCommerce = buildCommerceBuildingsForState(cx, st, textures, shaderRegistry);
    cg.add(stateCommerce.group);
    boxes.push(...stateCommerce.boxes);
    obbs.push(...stateCommerce.obstacleObbs);
    chunkSlots.push(...stateCommerce.enterableSlots);
    doors.push(...stateCommerce.physicalDoors);
    shops.push(...stateCommerce.walkInShops);
    disposables.push(...stateCommerce.disposables);

    // Full articulated moving human crowd scaled to state's share of 0.44B population!
    const crowd = buildRealHumanCrowd(cx, st, track, getCrowdCountForState(st.id, 95), st.id);
    cg.add(crowd.group);

    return {
      state: st,
      group: cg,
      boxes,
      obbs,
      buildings,
      enterableSlots: chunkSlots,
      doors,
      shops,
      terminals,
      npcs,
      crowd,
      dialoguePairs: chunkDialoguePairs,
      movingUnits: chunkMovingUnits,
      disposables,
    };
  };

  // Stream ONLY current + immediate adjacent states (skips J&K index 0 city which cityBuilder owns!)
  const updateStreaming = (playerX: number, _playerZ: number, dt: number, elapsed: number, timeOfDay = 12, playerSpeed = 0, actorCullDistance?: number, maxActivePeds = 14, camFwdX?: number, camFwdZ?: number) => {
    // Keep ocean smoothly centered below the player X across the entire continent!
    oceanGroup.position.x = playerX;

    // Match ocean color cleanly to day vs night sky (dark indigo-black at night!)
    const hNorm = ((timeOfDay % 24) + 24) % 24;
    const oceanDay = THREE.MathUtils.clamp(
      hNorm >= 6.0 && hNorm <= 16.2 ? 1 : hNorm > 16.2 && hNorm < 18.2 ? 1 - (hNorm - 16.2) / 2.0 : hNorm >= 4.8 && hNorm < 6.0 ? (hNorm - 4.8) / 1.2 : 0,
      0,
      1,
    );
    oceanMat.color.setHex(0x030c18).lerp(_oceanDayColor, oceanDay);
    oceanMat.metalness = 0.14 + 0.18 * oceanDay;

    // Animate Ships, Submarines, Dolphins, Whales, Turtles & Schooling Fish only within horizon!
    for (const ent of oceanEntities) {
      const distSq = (ent.baseX - playerX) * (ent.baseX - playerX) + (ent.baseZ - _playerZ) * (ent.baseZ - _playerZ);
      if (distSq > 220 * 220) {
        ent.group.visible = false;
        continue;
      }
      ent.group.visible = true;
      ent.phase += ent.speed * dt;
      const ox = ent.baseX + Math.sin(ent.phase) * ent.radius;
      const oz = ent.baseZ + Math.cos(ent.phase * 0.7) * (ent.radius * 0.35);
      ent.group.position.x = ox;
      ent.group.position.z = oz;
      if (ent.kind === 'submarine') {
        // Keep submarines strictly submerged deep underwater (-5.8m to -10.8m)
        ent.group.position.y = Math.min(-5.8, ent.baseY + Math.sin(elapsed * 0.35 + ent.baseX) * 1.2);
      } else if (ent.kind === 'dolphin') {
        ent.group.position.y = Math.max(-0.5, Math.sin(elapsed * 3.0 + ent.baseX) * 1.8);
        ent.group.rotation.z = Math.cos(elapsed * 3.0 + ent.baseX) * 0.35;
      } else if (ent.kind === 'ship') {
        ent.group.position.y = ent.baseY + Math.sin(elapsed * 1.1 + ent.baseX) * 0.25;
      } else if (ent.kind === 'shark' || ent.kind === 'manta') {
        ent.group.position.y = ent.baseY + Math.sin(elapsed * 1.2 + ent.baseX) * 0.6;
      } else if (ent.kind === 'fish') {
        ent.group.position.y = ent.baseY + Math.sin(elapsed * 4 + ent.baseX) * 0.22;
      }
      ent.group.rotation.y = Math.cos(ent.phase) >= 0 ? 0 : Math.PI;
    }

    // Stream current + immediate adjacent states using compact WORLD_CONFIG.streamRadius
    _wantedSet.clear();
    for (const st of INDIAN_STATES) {
      if (st.id === 'jk') continue;
      if (Math.abs(st.centerX - playerX) <= WORLD_CONFIG.streamRadius) {
        _wantedSet.add(st.id);
      }
    }
    const wanted = _wantedSet;

    let dirty = false;
    for (const [id, chunk] of chunks.entries()) {
      if (!wanted.has(id)) {
        group.remove(chunk.group);
        chunk.crowd.dispose();
        for (const d of chunk.disposables) d.dispose();
        chunks.delete(id);
        dirty = true;
      }
    }
    for (const id of wanted) {
      if (!chunks.has(id)) {
        const st = INDIAN_STATES.find((s) => s.id === id);
        if (st) {
          const ch = buildStateChunk(st);
          chunks.set(id, ch);
          group.add(ch.group);
          dirty = true;
        }
      }
    }
    if (dirty) {
      rebuildActiveArrays();
      chunkVersion++;
    }

    const strictNpcCull = Math.min(110, actorCullDistance ?? 110);
    const strictNpcCullSq = strictNpcCull * strictNpcCull;

    // Subtle idle bob + live animated lip movement only on nearby (<100m) citizens!
    for (const npc of stateNpcs) {
      const distSq = (npc.x - playerX) * (npc.x - playerX) + (npc.z - _playerZ) * (npc.z - _playerZ);
      if (distSq > strictNpcCullSq) {
        npc.group.visible = false;
        continue;
      }
      npc.group.visible = true;
      npc.group.scale.y = (npc.group.userData.baseHeightY as number | undefined) ?? npc.group.scale.y;
      if (npc.group.userData.baseHeightY === undefined) {
        npc.group.userData.baseHeightY = npc.group.scale.y;
      }
      animateCharacterLips(npc.group, distSq < 24 * 24, elapsed, npc.phase);
    }

    // Animate full articulated walking/shopping/commuting/talking human crowds near the player!
    for (const cr of activeCrowds) {
      cr.update(dt, elapsed, playerX, _playerZ, timeOfDay, playerSpeed, undefined, strictNpcCull, maxActivePeds, camFwdX, camFwdZ);
    }

    // Animate moving garbage collection vans & street sweepers only within 100m!
    for (const u of activeMovingUnits) {
      const distSq = (u.baseX - playerX) * (u.baseX - playerX) + (u.baseZ - _playerZ) * (u.baseZ - _playerZ);
      if (distSq > strictNpcCullSq) {
        u.group.visible = false;
        continue;
      }
      u.group.visible = true;
      u.phase += u.speed * dt;
      const offset = Math.sin(u.phase) * u.span;
      if (u.axis === 'x') {
        u.group.position.x = u.baseX + offset;
        u.group.rotation.y = Math.cos(u.phase) >= 0 ? 0 : Math.PI;
      } else {
        u.group.position.z = u.baseZ + offset;
        u.group.rotation.y = Math.cos(u.phase) >= 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      if (u.kind === 'sweeper') {
        u.group.rotation.z = Math.sin(elapsed * 5.2 + u.phase) * 0.06;
      }
    }
  };

  // Pre-warm nearby chunk around Punjab/Jammu corridor + initial arrays
  void NATIONAL_RAIL_END_X;
  rebuildActiveArrays();
  updateStreaming(0, 0, 0.016, 0);

  return {
    group,
    obstacleBoxes,
    obstacleObbs,
    enterableBuildings,
    enterableSlots,
    physicalDoors,
    walkInShops,
    travelTerminals,
    stateNpcs,
    crowdPeople,
    dialoguePairs,
    oceanEntities,
    updateStreaming,
    getChunkVersion: () => chunkVersion,
    getActiveChunkCount: () => chunks.size,
    dispose: () => {
      for (const bc of baseCrowds) bc.dispose();
      for (const ch of chunks.values()) {
        ch.crowd.dispose();
        for (const d of ch.disposables) d.dispose();
      }
      chunks.clear();
      for (const d of globalDisposables) d.dispose();
    },
  };
}
