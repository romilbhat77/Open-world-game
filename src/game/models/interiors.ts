import * as THREE from 'three';
import { FURNITURE_THEME_PALETTES, HomeFurnitureTheme } from '../homeState';
import { getFloorDescription, SCHOOL_SYLLABUS } from '../indiaStates';
import { colorOf, makeStandardMat } from '../materialHelper';
import { getIndiaClockParts } from '../rendering/sunCalc';
import { GameTextures } from '../textures';
import { BuildingKind } from '../types';
import { CIVIC_INTERIOR_DIMS, populateCivicInterior } from './civicInteriors';
import { COMMERCE_INTERIOR_DIMS, populateCommerceInterior } from './commerceInteriors';
import { createRoadVehicle } from './vehicles';

export const INTERIOR_ORIGIN_Y = -280;

export interface InteriorRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number;
  yEnd: number;
  axis: 'x' | 'z';
}

export interface GymStationRef {
  name: string;
  x: number;
  z: number;
}

export interface ShowroomCarRef {
  name: string;
  kind: 'audi' | 'mercedes' | 'bmw';
  x: number;
  z: number;
  pivot: THREE.Group;
}

export interface InteriorSceneRef {
  group: THREE.Group;
  halfW: number;
  halfD: number;
  spawnX: number;
  spawnZ: number;
  exitX: number;
  exitZ: number;
  totalFloors: number;
  floorHeight: number;
  ramps: InteriorRamp[];
  obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  stairTopZone?: { minX: number; maxX: number; minZ: number; maxZ: number };
  npcCount: number;
  npcMeshes: THREE.Group[];
  gymStations: GymStationRef[];
  showroomCars: ShowroomCarRef[];
  classroomSeatZone?: { x: number; z: number; grade: number; label: string };
  computerZone?: { x: number; z: number; radius: number };
  macZone?: { x: number; z: number; radius: number };
  windowsPcZone?: { x: number; z: number; radius: number };
  dressingZone?: { x: number; z: number; radius: number };
  bookshelfZone?: { x: number; z: number; radius: number };
  chairZone?: { x: number; z: number; radius: number; seatX: number; seatZ: number; yaw: number };
  bedZone?: { x: number; z: number; radius: number; lieX: number; lieY: number; lieZ: number; yaw: number };
  roomLights?: THREE.PointLight[];
  fireLight?: THREE.PointLight;
  interactiveZones?: Array<{ id: 'drawer' | 'fridge' | 'tap' | 'lights' | 'kettle'; label: string; x: number; z: number; radius: number }>;
  toggleProp?: (id: 'drawer' | 'fridge' | 'tap' | 'lights' | 'kettle') => string | null;
  updateInteriorLive?: (elapsed: number) => void;
  dispose: () => void;
}

const NPC_COATS = [0x8b2e35, 0x2563eb, 0x0f766e, 0xd97706, 0x7c3aed, 0x334155, 0xb45309, 0x15803d, 0xf1f5f9];
const NPC_CAPS = [0x1e293b, 0x991b1b, 0xeab308, 0xf8fafc, 0x0f766e, 0x78350f];

function createInteriorNpc(
  coatHex: number,
  capHex: number,
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
  pose: 'standing' | 'sitting' = 'standing',
): THREE.Group {
  const g = new THREE.Group();
  const seed = Math.abs(coatHex * 31 + capHex * 17) >>> 0;
  const skinTones = [0xc68642, 0xd9a17a, 0xa86b3f, 0xe0b289, 0x8d5524, 0xf1c27d];
  const hairTones = [0x111827, 0x1f2937, 0x3b2314, 0x292524];

  const coatMat = track(new THREE.MeshStandardMaterial({ color: coatHex, roughness: 0.78 }));
  const pantMat = track(new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.88 }));
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: skinTones[seed % skinTones.length], roughness: 0.62 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: hairTones[(seed >> 3) % hairTones.length], roughness: 0.86 }));
  const lipMat = track(new THREE.MeshStandardMaterial({ color: 0x8b3a3a, roughness: 0.45 }));
  const scleraMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  const irisMat = track(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  const isWoman = seed % 2 === 1;

  const legH = pose === 'sitting' ? 0.34 : 0.68;
  const torsoY = pose === 'sitting' ? 0.76 : 1.08;
  const headY = pose === 'sitting' ? 1.38 : 1.72;

  for (const sx of [-0.12, 0.12]) {
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.082, 0.072, legH, 8)), pantMat);
    leg.position.set(sx, legH * 0.5, pose === 'sitting' ? 0.12 : 0);
    if (pose === 'sitting') leg.rotation.x = -0.35;
    g.add(leg);
    const shoe = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.07, 0.2)), shoeMat);
    shoe.position.set(sx, 0.035, pose === 'sitting' ? 0.22 : 0.04);
    g.add(shoe);
  }

  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.21, 0.76, 12)), coatMat);
  torso.scale.set(1.06, 1, 0.72);
  torso.position.y = torsoY;
  g.add(torso);

  // Arms with skin hands (animated via userData references)
  const arms: THREE.Mesh[] = [];
  for (const sx of [-0.295, 0.295]) {
    const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.064, 0.056, 0.54, 8)), coatMat);
    arm.position.set(sx, torsoY + 0.04, pose === 'sitting' ? 0.1 : 0);
    arm.rotation.z = sx < 0 ? 0.1 : -0.1;
    if (pose === 'sitting') arm.rotation.x = -0.58;
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 6, 6)), skinMat);
    hand.position.set(0, -0.28, 0);
    arm.add(hand);
    g.add(arm);
    arms.push(arm);
  }
  g.userData.leftArm = arms[0];
  g.userData.rightArm = arms[1];

  // Head + ears + hair + 3D eyes + eyebrows + nose + animated lips!
  const headGrp = new THREE.Group();
  headGrp.position.y = headY;
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.205, 14, 12)), skinMat);
  headGrp.add(head);

  const hair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.216, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    hairMat,
  );
  hair.position.set(0, 0.02, -0.01);
  headGrp.add(hair);

  if (isWoman) {
    const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.105, 8, 8)), hairMat);
    bun.position.set(0, 0.06, -0.2);
    headGrp.add(bun);
  }

  for (const ex of [-0.2, 0.2]) {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.042, 6, 6)), skinMat);
    ear.scale.set(0.55, 1.0, 0.7);
    ear.position.set(ex, 0.0, 0.01);
    headGrp.add(ear);
  }

  for (const ex of [-0.07, 0.07]) {
    const sclera = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 6, 6)), scleraMat);
    sclera.position.set(ex, 0.035, 0.174);
    const pupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 6, 6)), irisMat);
    pupil.position.set(ex, 0.035, 0.198);
    const brow = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.014, 0.02)), hairMat);
    brow.position.set(ex, 0.082, 0.18);
    headGrp.add(sclera, pupil, brow);
  }

  const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.025, 0.072, 6)), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.008, 0.205);
  headGrp.add(nose);

  const mouth = new THREE.Mesh(track(new THREE.BoxGeometry(0.082, 0.024, 0.024)), lipMat);
  mouth.position.set(0, -0.08, 0.19);
  headGrp.add(mouth);
  g.userData.mouthMesh = mouth;

  g.add(headGrp);
  g.scale.set(1, 0.92 + ((seed >> 5) % 10) * 0.02, 1);
  return g;
}

export function buildBuildingInterior(
  kind: BuildingKind,
  title: string,
  textures: GameTextures,
  customFloors?: number,
  activeFloor = 1,
  homeTheme: HomeFurnitureTheme = 'walnut',
  homeLightsOn = true,
): InteriorSceneRef {
  const group = new THREE.Group();
  group.position.set(0, INTERIOR_ORIGIN_Y, 0);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Much larger real-world multi-floor, multi-room, multi-corridor dimensions for major public buildings!
  const dims: Record<
    BuildingKind,
    { hw: number; hd: number; h: number; wall: number; floorTile?: boolean; floors?: number }
  > = {
    house: { hw: 12.5, hd: 9.5, h: 5.0, wall: 0xede2d0 },
    shop: { hw: 8.5, hd: 7.0, h: 4.8, wall: 0xe6d3bc },
    hardware_store: { hw: 11.0, hd: 9.0, h: 5.0, wall: 0xd9cdb8, floorTile: true },
    vegetable_shop: { hw: 8.5, hd: 7.0, h: 4.8, wall: 0xe6f0e4 },
    mechanic_shop: { hw: 11.0, hd: 8.5, h: 5.4, wall: 0xccd2d8, floorTile: true },
    restaurant: { hw: 11.0, hd: 9.0, h: 5.0, wall: 0xf2dfd0 },
    fruit_market: { hw: 12.0, hd: 9.0, h: 5.2, wall: 0xfef3c7, floorTile: true },
    armory: { hw: 14.0, hd: 10.5, h: 5.6, wall: 0x263238, floorTile: true, floors: 2 },
    pub: { hw: 15.0, hd: 11.5, h: 6.2, wall: 0x1e1b4b, floorTile: true, floors: 2 },
    hotel: { hw: 16.0, hd: 12.5, h: 10.6, wall: 0xf0e6d5, floorTile: true, floors: 20 },
    resort: { hw: 16.0, hd: 12.5, h: 10.6, wall: 0xe2eaf0, floorTile: true, floors: 16 },
    school: { hw: 19.0, hd: 14.0, h: 10.6, wall: 0xebe6d6, floors: 16 },
    hospital: { hw: 21.0, hd: 15.5, h: 11.2, wall: 0xeaf4f6, floorTile: true, floors: 18 },
    university: { hw: 22.0, hd: 16.5, h: 12.0, wall: 0xe3d6c4, floorTile: true, floors: 20 },
    zoo_lodge: { hw: 13.0, hd: 10.5, h: 5.8, wall: 0xdbc5a8 },
    barracks: { hw: 13.5, hd: 9.5, h: 5.2, wall: 0xd0d4c3 },
    bank: { hw: 16.0, hd: 12.0, h: 10.4, wall: 0xe8e4dc, floorTile: true, floors: 15 },
    station: { hw: 24.0, hd: 14.0, h: 10.8, wall: 0xe6e0d4, floorTile: true, floors: 15 },
    airport: { hw: 26.0, hd: 15.0, h: 11.4, wall: 0xdcebf7, floorTile: true, floors: 16 },
    skyscraper: { hw: 18.0, hd: 14.0, h: 10.8, wall: 0xe2e8f0, floorTile: true, floors: customFloors ?? 50 },
    showroom: { hw: 19.0, hd: 12.5, h: 7.4, wall: 0x0f172a, floorTile: true },
    sports_club: { hw: 17.0, hd: 12.0, h: 6.4, wall: 0xe8f5e9, floorTile: true },
    gym: { hw: 14.5, hd: 10.5, h: 5.8, wall: 0x1e293b, floorTile: true },
    temple: { hw: 16.0, hd: 14.0, h: 11.0, wall: 0xf4dcc0, floorTile: true },
    mosque: { hw: 18.0, hd: 15.0, h: 11.2, wall: 0xebf2ec, floorTile: true },
    church: { hw: 16.0, hd: 17.0, h: 12.0, wall: 0xede6dc, floorTile: true },
    gurudwara: { hw: 18.0, hd: 15.0, h: 11.4, wall: 0xf6efe0, floorTile: true },
    library: { hw: 20.0, hd: 14.5, h: 8.8, wall: 0xede0cc, floorTile: false, floors: 2 },
    ...(CIVIC_INTERIOR_DIMS as Record<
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
      | 'cultural_center',
      { hw: number; hd: number; h: number; wall: number; floorTile?: boolean; floors?: number }
    >),
    ...(COMMERCE_INTERIOR_DIMS as Record<
      | 'marketplace'
      | 'supermarket'
      | 'mall'
      | 'cafe'
      | 'bakery'
      | 'grocery_store'
      | 'clothing_store'
      | 'electronics_shop'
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
      | 'social_care_home',
      { hw: number; hd: number; h: number; wall: number; floorTile?: boolean; floors?: number }
    >),
  };
  const cfg = dims[kind];
  const hw = cfg.hw;
  const hd = cfg.hd;
  const roomH = cfg.h;
  const totalFloors = customFloors ?? cfg.floors ?? 1;
  const floorHeight = 4.9;
  const ramps: InteriorRamp[] = [];
  const npcMeshes: THREE.Group[] = [];
  const gymStations: GymStationRef[] = [];
  const showroomCars: ShowroomCarRef[] = [];
  let classroomSeatZone: { x: number; z: number; grade: number; label: string } | undefined;
  let stairTopZone: { minX: number; maxX: number; minZ: number; maxZ: number } | undefined;

  const obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const addSolid = (cx: number, cz: number, hwBox: number, hdBox: number) => {
    obstacleBoxes.push({
      minX: cx - hwBox,
      maxX: cx + hwBox,
      minZ: cz - hdBox,
      maxZ: cz + hdBox,
    });
  };

  const spawnNpc = (
    x: number,
    y: number,
    z: number,
    yaw: number,
    coatHex?: number,
    capHex?: number,
    pose: 'standing' | 'sitting' = 'standing',
  ) => {
    const idx = npcMeshes.length;
    const npc = createInteriorNpc(
      coatHex ?? NPC_COATS[idx % NPC_COATS.length],
      capHex ?? NPC_CAPS[idx % NPC_CAPS.length],
      track,
      pose,
    );
    npc.position.set(x, y, z);
    npc.rotation.y = yaw;
    group.add(npc);
    npcMeshes.push(npc);
  };

  // Floor (marble tile or warm Kashmiri wood)
  const floorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: cfg.floorTile ? textures.interiorTileMap : textures.interiorWoodMap,
      roughness: cfg.floorTile ? 0.28 : 0.62,
      metalness: cfg.floorTile ? 0.08 : 0.02,
    }),
  );
  const floorGeo = track(new THREE.PlaneGeometry(hw * 2, hd * 2));
  floorGeo.rotateX(-Math.PI / 2);
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = track(new THREE.MeshStandardMaterial({ color: cfg.wall, roughness: 0.85 }));
  const ceilMat = track(new THREE.MeshStandardMaterial({ color: 0xf5f2eb, roughness: 0.9 }));
  const woodDark = track(new THREE.MeshStandardMaterial({ color: 0x4b3324, roughness: 0.72 }));
  const woodWarm = track(new THREE.MeshStandardMaterial({ color: 0x7c5334, roughness: 0.7 }));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.25, metalness: 0.88 }));
  const glassGlow = track(
    new THREE.MeshStandardMaterial({
      color: 0xd6ecff,
      emissive: 0x99ccff,
      emissiveIntensity: 0.55,
      roughness: 0.15,
    }),
  );
  const rugMat = track(new THREE.MeshStandardMaterial({ map: textures.rugMap, roughness: 0.88 }));

  // 4 Enclosed Outer Walls + Ceiling
  const northW = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2, roomH, 0.4)), wallMat);
  northW.position.set(0, roomH * 0.5, -hd);
  const southW = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2, roomH, 0.4)), wallMat);
  southW.position.set(0, roomH * 0.5, hd);
  const westW = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, roomH, hd * 2)), wallMat);
  westW.position.set(-hw, roomH * 0.5, 0);
  const eastW = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, roomH, hd * 2)), wallMat);
  eastW.position.set(hw, roomH * 0.5, 0);
  const ceil = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 + 0.8, 0.4, hd * 2 + 0.8)), ceilMat);
  ceil.position.set(0, roomH + 0.2, 0);
  group.add(northW, southW, westW, eastW, ceil);

  // Exit Door on South Wall (+Z)
  const exitX = 0;
  const exitZ = hd - 1.3;
  const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 3.4, 0.26)), woodDark);
  doorFrame.position.set(0, 1.7, hd - 0.24);
  const doorPanel = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.5, 3.0, 0.14)),
    track(new THREE.MeshStandardMaterial({ color: 0x6f4228, emissive: 0x3b2010, emissiveIntensity: 0.25, roughness: 0.65 })),
  );
  doorPanel.position.set(0, 1.5, hd - 0.28);
  const exitSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.7, 0.45, 0.14)),
    track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.5 })),
  );
  exitSign.position.set(0, 3.65, hd - 0.3);
  const doorMat = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.8, 0.06, 1.4)),
    track(new THREE.MeshStandardMaterial({ color: 0x8f2d2b, roughness: 0.9 })),
  );
  doorMat.position.set(0, 0.04, hd - 1.2);
  group.add(doorFrame, doorPanel, exitSign, doorMat);

  // Windows lining sides
  const winGeo = track(new THREE.BoxGeometry(0.14, 2.2, 3.0));
  for (const wz of [-hd * 0.5, 0, hd * 0.42]) {
    const wl = new THREE.Mesh(winGeo, glassGlow);
    wl.position.set(-hw + 0.22, Math.min(3.0, roomH * 0.45), wz);
    const wr = new THREE.Mesh(winGeo, glassGlow);
    wr.position.set(hw - 0.22, Math.min(3.0, roomH * 0.45), wz);
    group.add(wl, wr);
  }

  // Warm Interior Lighting Rig
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x8c7b6a, 1.35);
  group.add(hemi);
  const mainLamp = new THREE.PointLight(0xffe7be, 6.2, hw * 4.2, 1.0);
  mainLamp.position.set(0, roomH - 1.0, 0);
  group.add(mainLamp);
  const sideLamp = new THREE.PointLight(0xffe0b2, 3.4, hw * 3.0, 1.1);
  sideLamp.position.set(0, 4.2, -hd * 0.45);
  group.add(sideLamp);

  // Helper to build a real walkable Floor-2 Mezzanine Balcony + Staircase Ramp!
  const addSecondFloorGallery = () => {
    const deckY = floorHeight;
    const deckMat = track(new THREE.MeshStandardMaterial({ color: 0xd9cfc0, roughness: 0.55 }));
    const railMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3324, roughness: 0.6 }));

    // North balcony wing + West & East side corridors overlooking central atrium!
    const nDeck = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 - 0.6, 0.35, 6.8)), deckMat);
    nDeck.position.set(0, deckY - 0.17, -hd + 3.6);
    const wDeck = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.35, hd * 1.4)), deckMat);
    wDeck.position.set(-hw + 2.8, deckY - 0.17, 1.0);
    const eDeck = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.35, hd * 1.4)), deckMat);
    eDeck.position.set(hw - 2.8, deckY - 0.17, 1.0);
    group.add(nDeck, wDeck, eDeck);

    // Balustrade railings
    const rN = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 2 - 11.2, 1.05, 0.16)), railMat);
    rN.position.set(0, deckY + 0.52, -hd + 6.95);
    const rW = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.05, hd * 1.15)), railMat);
    rW.position.set(-hw + 5.35, deckY + 0.52, 2.0);
    const rE = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 1.05, hd * 1.15)), railMat);
    rE.position.set(hw - 5.35, deckY + 0.52, 2.0);
    group.add(rN, rW, rE);

    // Physical step-by-step climbable staircase with solid risers & side handrails (NO teleport!)
    const stairX = hw - 6.8;
    const stairW = 2.8;
    const zBot = 4.6;
    const zTop = -hd + 7.1;
    const run = zBot - zTop;
    const steps = 18;
    const stepDepth = run / steps;
    const stepRise = deckY / steps;
    for (let i = 0; i < steps; i++) {
      const topY = (i + 1) * stepRise;
      const centerZ = zBot - (i + 0.5) * stepDepth;
      const tread = new THREE.Mesh(
        track(new THREE.BoxGeometry(stairW, stepRise + 0.08, stepDepth + 0.06)),
        i % 2 === 0 ? woodWarm : deckMat,
      );
      tread.position.set(stairX, topY - stepRise * 0.5, centerZ);
      group.add(tread);
      // Individual step ramp slice so player climbs step-by-step with zero teleport jump!
      ramps.push({
        minX: stairX - stairW * 0.54,
        maxX: stairX + stairW * 0.54,
        minZ: centerZ - stepDepth * 0.52,
        maxZ: centerZ + stepDepth * 0.52,
        yStart: i * stepRise,
        yEnd: topY,
        axis: 'z',
      });
    }
    // Side handrails matching exact staircase slope
    const slopeLen = Math.hypot(run, deckY);
    const slopeAngle = Math.atan2(deckY, run);
    for (const sx of [-1, 1]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.12, slopeLen)), railMat);
      rail.position.set(stairX + sx * (stairW * 0.52), deckY * 0.5 + 0.92, (zBot + zTop) * 0.5);
      rail.rotation.x = slopeAngle;
      group.add(rail);
    }
    stairTopZone = {
      minX: stairX - stairW * 0.6,
      maxX: stairX + stairW * 0.6,
      minZ: -hd,
      maxZ: zTop + 0.8,
    };
    // Flat walkable Floor 2 gallery decks
    ramps.push({ minX: -hw, maxX: hw, minZ: -hd, maxZ: -hd + 7.1, yStart: deckY, yEnd: deckY, axis: 'z' });
    ramps.push({ minX: -hw, maxX: -hw + 5.4, minZ: -hd, maxZ: hd - 3.5, yStart: deckY, yEnd: deckY, axis: 'z' });
    ramps.push({ minX: hw - 5.4, maxX: hw, minZ: -hd, maxZ: hd - 3.5, yStart: deckY, yEnd: deckY, axis: 'z' });

    const upLight = new THREE.PointLight(0xfff0d6, 4.2, hw * 3.0, 1.1);
    upLight.position.set(0, deckY + 3.2, -hd + 3.8);
    group.add(upLight);
  };

  let fireLight: THREE.PointLight | undefined;

  if (totalFloors >= 2) {
    addSecondFloorGallery();
  }

  // Unique multi-room furniture + populated humans inside EVERY building!
  if (kind === 'hospital') {
    const tealMat = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 }));
    const partMat = track(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.85 }));
    // Room partition walls forming Reception, Emergency Ward, Pharmacy & ICU Corridor!
    for (const px of [-8.0, 8.0]) {
      const part = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 4.2, 11.5)), partMat);
      part.position.set(px, 2.1, -3.5);
      group.add(part);
    }
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 1.2, 1.4)), tealMat);
    desk.position.set(0, 0.6, -hd + 3.4);
    const crossBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.6, 2.6, 0.14)),
      track(new THREE.MeshStandardMaterial({ map: textures.redCrossMap, roughness: 0.3 })),
    );
    crossBoard.position.set(0, 3.2, -hd + 0.3);
    group.add(desk, crossBoard);

    // 6 Beds across Wards + waiting chairs
    const sheetMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));
    const blanketMat = track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.85 }));
    for (const [bx, bz] of [[-14.5, -5], [-11.0, -5], [-14.5, 1], [-11.0, 1], [11.5, -5], [15.0, -5]]) {
      const bed = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.65, 3.0)), sheetMat);
      bed.position.set(bx, 0.34, bz);
      const blk = new THREE.Mesh(track(new THREE.BoxGeometry(1.72, 0.28, 1.8)), blanketMat);
      blk.position.set(bx, 0.68, bz + 0.45);
      group.add(bed, blk);
    }
    // Doctors (white coats), nurses (teal), patients & Floor 2 staff!
    spawnNpc(0, 0, -hd + 2.2, 0, 0xf8fafc, 0x0f766e); // Receptionist
    spawnNpc(-12.5, 0, -3.2, Math.PI / 2, 0xf8fafc, 0x0ea5e9); // Doctor Ward A
    spawnNpc(-12.5, 0, 3.0, -Math.PI / 2, 0x0f766e, 0xf8fafc); // Nurse
    spawnNpc(13.2, 0, -3.2, Math.PI, 0xf8fafc, 0x0284c7); // Doctor ICU
    spawnNpc(-3.4, 0, 5.2, 0, 0x64748b, 0x1e293b, 'sitting'); // Visitor
    spawnNpc(3.2, 0, 5.2, 0, 0x8b2e35, 0xf1f5f9, 'sitting'); // Visitor
    spawnNpc(-6.0, floorHeight, -hd + 3.2, 0, 0xf8fafc, 0x0f766e); // Floor 2 Specialist
    spawnNpc(5.5, floorHeight, -hd + 3.2, Math.PI, 0x2563eb, 0xf8fafc); // Floor 2 Nurse
  } else if (kind === 'school') {
    const classIdx = Math.min(11, Math.max(0, activeFloor - 1));
    const curr = SCHOOL_SYLLABUS[classIdx];
    const partMat = track(new THREE.MeshStandardMaterial({ color: 0xddd4c2, roughness: 0.85 }));
    for (const px of [-6.8, 6.8]) {
      const part = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 4.2, 10.5)), partMat);
      part.position.set(px, 2.1, -2.5);
      group.add(part);
    }
    // Dynamic real-world syllabus chalkboard for Classes 1st–12th!
    const boardTex = createClassroomBoardTexture(
      `${curr.gradeLabel} — ${curr.subject}`,
      curr.topic,
      curr.formulaOrFact,
      `Teacher: ${curr.teacherName}`,
    );
    track(boardTex);
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(8.6, 3.2, 0.2)),
      track(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.55 })),
    );
    board.position.set(0, 2.75, -hd + 0.35);
    const tDesk = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.95, 1.15)), woodDark);
    tDesk.position.set(0, 0.48, -hd + 2.6);
    group.add(board, tDesk);

    for (const rowZ of [-2.0, 1.0, 3.8]) {
      for (const dx of [-3.6, 0, 3.6, -12.0, 12.0]) {
        const desk = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.82, 0.9)), woodWarm);
        desk.position.set(dx, 0.41, rowZ);
        group.add(desk);
      }
    }
    // Glowing open player desk ring to sit & learn real concepts!
    const seatRing = new THREE.Mesh(
      track(new THREE.RingGeometry(0.95, 1.28, 28)),
      track(new THREE.MeshBasicMaterial({ color: 0x4ade80, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })),
    );
    seatRing.rotation.x = -Math.PI / 2;
    seatRing.position.set(0, 0.05, 4.7);
    group.add(seatRing);
    classroomSeatZone = {
      x: 0,
      z: 4.7,
      grade: curr.grade,
      label: `Sit in ${curr.gradeLabel} (${curr.subject})`,
    };

    // Teachers + students across Ground & Floor 2!
    spawnNpc(0, 0, -hd + 1.8, 0, 0x334155, 0x1e293b); // Teacher
    spawnNpc(-3.6, 0, -1.0, Math.PI, 0x2563eb, 0xf8fafc, 'sitting');
    spawnNpc(0, 0, -1.0, Math.PI, 0x8b2e35, 0xeab308, 'sitting');
    spawnNpc(3.6, 0, 1.9, Math.PI, 0x0f766e, 0x1e293b, 'sitting');
    spawnNpc(-12.0, 0, -1.0, Math.PI, 0xd97706, 0xf8fafc, 'sitting');
    spawnNpc(12.0, 0, 1.9, Math.PI, 0x7c3aed, 0x1e293b, 'sitting');
    spawnNpc(-5.0, floorHeight, -hd + 3.2, 0, 0x2563eb, 0xf8fafc); // Floor 2 student
    spawnNpc(4.2, floorHeight, -hd + 3.2, -Math.PI / 2, 0x15803d, 0x78350f); // Floor 2 lab teacher
  } else if (kind === 'university') {
    const classIdx = Math.min(SCHOOL_SYLLABUS.length - 1, Math.max(0, activeFloor - 1));
    const curr = SCHOOL_SYLLABUS[classIdx];
    const seatRing = new THREE.Mesh(
      track(new THREE.RingGeometry(0.95, 1.28, 28)),
      track(new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })),
    );
    seatRing.rotation.x = -Math.PI / 2;
    seatRing.position.set(0, 0.05, 4.6);
    group.add(seatRing);
    classroomSeatZone = {
      x: 0,
      z: 4.6,
      grade: curr.grade,
      label: `Sit in ${curr.gradeLabel} (${curr.subject})`,
    };
    const boardTex = createClassroomBoardTexture(
      getFloorDescription(kind, activeFloor, totalFloors),
      curr.topic,
      curr.formulaOrFact,
      `Faculty: ${curr.teacherName}`,
    );
    track(boardTex);
    const lectureBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.2, 3.2, 0.2)),
      track(new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.5 })),
    );
    lectureBoard.position.set(0, 2.9, -hd + 0.45);
    group.add(lectureBoard);
    const runner = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, hd * 1.8)), rugMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.y = 0.03;
    group.add(runner);

    const podium = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 1.5, 1.0)), woodDark);
    podium.position.set(0, 0.75, -hd + 2.8);
    const banner = new THREE.Mesh(
      track(new THREE.BoxGeometry(10.0, 2.2, 0.2)),
      track(new THREE.MeshStandardMaterial({ map: textures.universitySignMap, roughness: 0.45 })),
    );
    banner.position.set(0, 4.0, -hd + 0.35);
    group.add(podium, banner);

    const bookColors = [0x8b2e35, 0x26547c, 0x3b6e4c, 0xd4a342, 0x5c3d66];
    for (const side of [-1, 1]) {
      for (const bz of [-8, -3, 2, 7]) {
        const shelf = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 4.2, 3.2)), woodDark);
        shelf.position.set(side * (hw - 1.4), 2.1, bz);
        group.add(shelf);
        for (let r = 0; r < 3; r++) {
          const books = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.65, 0.55, 2.8)),
            track(new THREE.MeshStandardMaterial({ color: bookColors[(r + Math.abs(Math.round(bz))) % bookColors.length], roughness: 0.85 })),
          );
          books.position.set(side * (hw - 1.85), 0.9 + r * 1.05, bz);
          group.add(books);
        }
      }
    }
    for (const sx of [-7.5, 7.5]) {
      const table = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.92, 5.4)), woodWarm);
      table.position.set(sx, 0.46, 0);
      group.add(table);
    }
    // Professors, librarians & bustling students!
    spawnNpc(0, 0, -hd + 1.8, 0, 0x334155, 0x1e293b); // Professor
    spawnNpc(-5.5, 0, 0, Math.PI / 2, 0x2563eb, 0xf8fafc);
    spawnNpc(-9.5, 0, -1.2, -Math.PI / 2, 0x8b2e35, 0x1e293b);
    spawnNpc(5.5, 0, 1.2, Math.PI / 2, 0x0f766e, 0xeab308);
    spawnNpc(9.5, 0, -1.0, -Math.PI / 2, 0xd97706, 0x1e293b);
    spawnNpc(-4.5, floorHeight, -hd + 3.2, 0, 0x7c3aed, 0xf8fafc);
    spawnNpc(3.8, floorHeight, -hd + 3.2, Math.PI, 0x15803d, 0x78350f);
    spawnNpc(0, floorHeight, -hd + 2.5, 0, 0xb45309, 0xf8fafc);
  } else if (kind === 'bank') {
    const marbleMat = track(new THREE.MeshStandardMaterial({ color: 0xe5e0d5, roughness: 0.25 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.25, metalness: 0.9 }));
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(16.0, 1.25, 1.5)), marbleMat);
    counter.position.set(0, 0.62, -hd + 4.4);
    addSolid(0, -hd + 4.4, 8.05, 0.8);
    const screen = new THREE.Mesh(track(new THREE.BoxGeometry(15.6, 1.4, 0.14)), glassGlow);
    screen.position.set(0, 1.9, -hd + 4.4);
    // Steel Vault Door on East side!
    const vault = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.2, 2.2, 0.45, 20)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.85 })),
    );
    vault.rotation.z = Math.PI / 2;
    vault.position.set(hw - 0.5, 2.4, -3.0);
    const vaultWheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.9, 0.1, 8, 16)), goldMat);
    vaultWheel.rotation.y = Math.PI / 2;
    vaultWheel.position.set(hw - 0.85, 2.4, -3.0);
    group.add(counter, screen, vault, vaultWheel);
    // Tellers, customers & security guard!
    for (const tx of [-5.2, -1.6, 2.0, 5.6]) {
      spawnNpc(tx, 0, -hd + 2.8, 0, 0x1e3a8a, 0x1e293b); // Bank Teller
    }
    spawnNpc(-4.5, 0, 2.2, Math.PI, 0x8b2e35, 0xf8fafc); // Customer
    spawnNpc(1.5, 0, 3.8, Math.PI, 0x0f766e, 0x1e293b); // Customer
    spawnNpc(6.0, 0, 1.2, Math.PI, 0x1f2937, 0x111827); // Security Guard
    spawnNpc(-3.0, floorHeight, -hd + 3.2, 0, 0x334155, 0x1e293b); // Manager upstairs
  } else if (kind === 'station') {
    // Grand Railway Station Concourse with Ticket Windows, Departure Board & Waiting Benches!
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(10.0, 2.4, 0.25)),
      track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xf59e0b, emissiveIntensity: 0.65 })),
    );
    board.position.set(0, 4.2, -hd + 0.4);
    const ticketDesk = new THREE.Mesh(track(new THREE.BoxGeometry(14.0, 1.2, 1.5)), woodDark);
    ticketDesk.position.set(-7.5, 0.6, -hd + 3.6);
    group.add(board, ticketDesk);
    for (const bx of [-6, 0, 6]) {
      for (const bz of [1.5, 5.5]) {
        const bench = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.55, 0.9)), woodWarm);
        bench.position.set(bx, 0.28, bz);
        group.add(bench);
      }
    }
    // Busy station crowd!
    for (let i = 0; i < 10; i++) {
      spawnNpc(-15 + i * 3.3, 0, (i % 2 === 0 ? 1 : -1) * 3.2, (i * 1.1) % (Math.PI * 2));
    }
    spawnNpc(-9.0, 0, -hd + 2.2, 0, 0x1e3a8a, 0xf8fafc); // Ticket Clerk
    spawnNpc(-4.5, 0, -hd + 2.2, 0, 0x1e3a8a, 0xf8fafc); // Ticket Clerk
    spawnNpc(0, floorHeight, -hd + 3.0, 0, 0x8b2e35, 0xeab308);
    spawnNpc(6, floorHeight, -hd + 3.0, Math.PI, 0x0f766e, 0xf8fafc);
  } else if (kind === 'temple') {
    // Sacred Hindu Temple Interior with Sanctum Garbhagriha, Golden Kalash, Bells & Devotees singing Bhajan!
    const saffronMat = track(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.7 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.22, metalness: 0.9 }));
    const runner = new THREE.Mesh(track(new THREE.PlaneGeometry(4.2, hd * 1.75)), saffronMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.y = 0.03;
    const sanctum = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 6.2, 5.2)), saffronMat);
    sanctum.position.set(0, 3.1, -hd + 3.0);
    const deity = new THREE.Mesh(track(new THREE.ConeGeometry(1.1, 2.8, 8)), goldMat);
    deity.position.set(0, 2.2, -hd + 5.8);
    const diya = new THREE.PointLight(0xff9f2e, 5.5, 22, 1.2);
    diya.position.set(0, 2.5, -hd + 6.5);
    group.add(runner, sanctum, deity, diya);
    // Hanging brass temple bells
    for (const bx of [-3.2, 0, 3.2]) {
      const bell = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 0.85, 10)), goldMat);
      bell.position.set(bx, 6.2, 2.0);
      group.add(bell);
    }
    fireLight = diya;
    // Priest + Devotees gathered singing Bhajan!
    spawnNpc(0, 0, -hd + 7.2, 0, 0xea580c, 0xfef3c7);
    for (const [dx, dz] of [[-4.2, -1], [4.2, -1], [-3.4, 2.6], [3.4, 2.6], [-5.8, 4.8], [5.8, 4.8], [0, 4.2]]) {
      spawnNpc(dx, 0, dz, Math.PI, dx > 0 ? 0xf59e0b : 0xdc2626, 0xfef3c7, 'sitting');
    }
  } else if (kind === 'mosque') {
    // Serene Mosque Interior with Emerald Carpet, Carved Mihrab Arch, Hanging Brass Lanterns & Worshippers!
    const emeraldMat = track(new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.9 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.25, metalness: 0.88 }));
    const carpet = new THREE.Mesh(track(new THREE.PlaneGeometry(hw * 1.78, hd * 1.6)), emeraldMat);
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.y = 0.03;
    const mihrab = new THREE.Mesh(track(new THREE.CylinderGeometry(2.8, 2.8, 6.2, 16, 1, false, 0, Math.PI)), goldMat);
    mihrab.position.set(0, 3.1, -hd + 1.2);
    const lantern = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.95, 1)), track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.8 })));
    lantern.position.set(0, roomH - 2.2, 0);
    group.add(carpet, mihrab, lantern);
    // Imam + worshippers in prayer rows!
    spawnNpc(0, 0, -hd + 3.8, Math.PI, 0xf8fafc, 0xf8fafc);
    for (const rz of [-4.0, 0.5, 4.8]) {
      for (const rx of [-6.0, -2.0, 2.0, 6.0]) {
        spawnNpc(rx, 0, rz, Math.PI, rx % 4 === 0 ? 0xe2e8f0 : 0x0f766e, 0xf8fafc, 'sitting');
      }
    }
  } else if (kind === 'church') {
    // Classic Church Interior with Wooden Pews, Stained Glass, Altar & Brass Cross!
    const altar = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 1.3, 2.0)), woodDark);
    altar.position.set(0, 0.65, -hd + 3.5);
    const crossV = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 3.8, 0.25)), brassMat);
    crossV.position.set(0, 3.8, -hd + 0.5);
    const crossH = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.32, 0.25)), brassMat);
    crossH.position.set(0, 4.4, -hd + 0.5);
    const runner = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, hd * 1.75)), rugMat);
    runner.rotation.x = -Math.PI / 2;
    runner.position.y = 0.03;
    group.add(altar, crossV, crossH, runner);
    for (const pz of [-5.0, -1.5, 2.0, 5.5]) {
      for (const side of [-1, 1]) {
        const pew = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 0.9, 0.9)), woodWarm);
        pew.position.set(side * 5.8, 0.45, pz);
        group.add(pew);
      }
    }
    // Pastor + Congregation!
    spawnNpc(0, 0, -hd + 2.2, 0, 0x1e293b, 0x1e293b);
    for (const [cx, cz] of [[-4.8, -5.0], [4.8, -5.0], [-6.2, -1.5], [5.8, -1.5], [-4.5, 2.0], [6.2, 2.0], [-5.2, 5.5]]) {
      spawnNpc(cx, 0, cz, Math.PI, undefined, undefined, 'sitting');
    }
  } else if (kind === 'gurudwara') {
    // Warm Golden Gurudwara Interior with Palki Sahib Canopy, Saffron Runner & Sangat singing Kirtan!
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.22, metalness: 0.9 }));
    const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 }));
    const carpet = new THREE.Mesh(track(new THREE.PlaneGeometry(hw * 1.7, hd * 1.65)), track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.9 })));
    carpet.rotation.x = -Math.PI / 2;
    carpet.position.y = 0.03;
    const palki = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 3.8, 4.2)), goldMat);
    palki.position.set(0, 1.9, -hd + 3.8);
    const canopy = new THREE.Mesh(track(new THREE.ConeGeometry(4.4, 2.6, 8)), goldMat);
    canopy.position.set(0, 5.2, -hd + 3.8);
    const sheet = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.3, 3.2)), whiteMat);
    sheet.position.set(0, 1.2, -hd + 4.0);
    group.add(carpet, palki, canopy, sheet);
    // Granthi + Kirtan musicians + Sangat!
    spawnNpc(0, 0, -hd + 6.4, 0, 0xf8fafc, 0xf59e0b, 'sitting');
    spawnNpc(-4.0, 0, -hd + 6.4, 0.3, 0xf8fafc, 0x1e3a8a, 'sitting');
    spawnNpc(4.0, 0, -hd + 6.4, -0.3, 0xf8fafc, 0xea580c, 'sitting');
    for (const [sx, sz] of [[-6, -1], [-2.5, 1.5], [2.5, 1.5], [6, -1], [-5, 4.8], [0, 4.8], [5, 4.8]]) {
      spawnNpc(sx, 0, sz, Math.PI, sx > 0 ? 0xf59e0b : 0x3b82f6, 0xf59e0b, 'sitting');
    }
  } else if (kind === 'zoo_lodge') {
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(7.2, 1.6, 0.2)),
      track(new THREE.MeshStandardMaterial({ map: textures.zooSignMap, roughness: 0.5 })),
    );
    sign.position.set(0, 3.5, -hd + 0.3);
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 1.15, 1.4)), woodWarm);
    counter.position.set(0, 0.58, -hd + 3.0);
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(8.5, 6.0)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.03;
    group.add(sign, counter, rug);
    spawnNpc(0, 0, -hd + 1.9, 0, 0x2f5c3e, 0x1e293b); // Zoo Guide
    spawnNpc(-4.2, 0, 1.2, Math.PI / 2);
    spawnNpc(4.2, 0, 2.0, -Math.PI / 2);
    spawnNpc(1.0, 0, 3.8, Math.PI);
  } else if (kind === 'hotel' || kind === 'resort') {
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(11.0, 7.6)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.03, 0.8);
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 1.25, 1.5)), woodDark);
    desk.position.set(0, 0.62, -hd + 3.4);
    const chandelier = new THREE.Mesh(track(new THREE.TorusGeometry(2.2, 0.16, 10, 24)), brassMat);
    chandelier.rotation.x = Math.PI / 2;
    chandelier.position.set(0, roomH - 1.6, 0.5);
    group.add(rug, desk, chandelier);
    fireLight = addFireplace(group, 0, -hd + 0.65, track);
    spawnNpc(0, 0, -hd + 2.2, 0, 0x7f1d1d, 0x1e293b); // Concierge
    spawnNpc(-5.5, 0, 1.2, Math.PI / 2);
    spawnNpc(5.5, 0, 1.2, -Math.PI / 2);
    spawnNpc(-3.2, 0, 4.5, 0);
    spawnNpc(4.0, floorHeight, -hd + 3.2, 0);
  } else if (kind === 'shop') {
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(6.8, 5.2)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.03, 0.5);
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 1.1, 1.25)), woodWarm);
    counter.position.set(0, 0.55, -2.2);
    addSolid(0, -2.2, 3.15, 0.68);
    group.add(rug, counter);
    spawnNpc(0, 0, -3.5, 0, 0x9c3d30, 0xf8fafc); // Shopkeeper
    spawnNpc(-2.8, 0, 1.2, Math.PI);
    spawnNpc(2.6, 0, 2.2, -Math.PI / 2);
  } else if (kind === 'vegetable_shop') {
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.2, 1.4, 0.16)),
      track(new THREE.MeshStandardMaterial({ map: textures.vegShopSignMap, roughness: 0.5 })),
    );
    sign.position.set(0, 3.1, -hd + 0.3);
    group.add(sign);
    const produceColors = [0xd62828, 0x2a9d8f, 0xf77f00, 0x6a994e, 0xf4a261, 0x9b5de5];
    for (let row = 0; row < 2; row++) {
      for (let i = 0; i < 6; i++) {
        const bx = -4.6 + i * 1.84;
        const bz = -2.4 + row * 2.4;
        const crate = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.65, 1.15)), woodWarm);
        crate.position.set(bx, 0.33, bz);
        const goods = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.28, 0.25, 0.95)),
          track(new THREE.MeshStandardMaterial({ color: produceColors[(i + row * 2) % produceColors.length], roughness: 0.8 })),
        );
        goods.position.set(bx, 0.72, bz);
        group.add(crate, goods);
        addSolid(bx, bz, 0.78, 0.62);
      }
    }
    spawnNpc(0, 0, -4.4, 0, 0x2d7a46, 0xf8fafc); // Vendor
    spawnNpc(-3.2, 0, 2.4, Math.PI);
    spawnNpc(2.8, 0, 1.8, Math.PI);
  } else if (kind === 'mechanic_shop') {
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 1.5, 0.16)),
      track(new THREE.MeshStandardMaterial({ map: textures.mechanicSignMap, roughness: 0.5 })),
    );
    sign.position.set(0, 3.4, -hd + 0.3);
    const lift = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.2, 0.22, 5.6)),
      track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.6 })),
    );
    lift.position.set(0, 0.11, -1.0);
    group.add(sign, lift);
    spawnNpc(-3.2, 0, -2.0, Math.PI / 2, 0x1e3a8a, 0x1e293b); // Mechanic
    spawnNpc(3.8, 0, 0.5, -Math.PI / 2, 0x334155, 0xf59e0b); // Helper
    spawnNpc(-1.2, 0, 3.8, Math.PI); // Customer
  } else if (kind === 'restaurant') {
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(12.0, 8.0)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.03, 0.6);
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 1.1, 1.3)), woodDark);
    counter.position.set(0, 0.55, -hd + 2.6);
    addSolid(0, -hd + 2.6, 3.65, 0.7);
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.6, 1.4, 0.18)),
      track(new THREE.MeshStandardMaterial({ map: textures.restaurantSignMap, roughness: 0.45 })),
    );
    sign.position.set(0, 3.2, -hd + 0.3);
    group.add(rug, counter, sign);
    for (const tx of [-5.2, 0, 5.2]) {
      for (const tz of [-0.8, 3.2]) {
        const table = new THREE.Mesh(track(new THREE.CylinderGeometry(1.0, 1.0, 0.85, 12)), woodWarm);
        table.position.set(tx, 0.43, tz);
        group.add(table);
        addSolid(tx, tz, 1.0, 1.0);
      }
    }
    spawnNpc(0, 0, -hd + 1.6, 0, 0xf8fafc, 0xf8fafc); // Chef / Cashier
    spawnNpc(-4.2, 0, -0.8, Math.PI / 2, undefined, undefined, 'sitting');
    spawnNpc(1.1, 0, -0.8, -Math.PI / 2, undefined, undefined, 'sitting');
    spawnNpc(4.2, 0, 3.2, Math.PI / 2, undefined, undefined, 'sitting');
    spawnNpc(-1.6, 0, 2.0, 0, 0xb43b2f, 0xf8fafc); // Waiter
  } else if (kind === 'barracks') {
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 1.5, 0.18)),
      track(new THREE.MeshStandardMaterial({ map: textures.armyCampSignMap, roughness: 0.5 })),
    );
    sign.position.set(0, 3.1, -hd + 0.3);
    group.add(sign);
    const olive = track(new THREE.MeshStandardMaterial({ color: 0x4b583d, roughness: 0.88 }));
    for (const bx of [-7.2, -3.6, 3.6, 7.2]) {
      const bunk = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.65, 3.2)), olive);
      bunk.position.set(bx, 0.35, -2.5);
      group.add(bunk);
    }
    for (const sx of [-5.0, 0, 5.0]) {
      spawnNpc(sx, 0, 2.0, Math.PI, 0x4b583d, 0x35402b); // Soldiers inside barracks!
    }
  } else if (kind !== 'airport' && kind !== 'skyscraper' && kind !== 'showroom' && kind !== 'sports_club' && kind !== 'gym' && kind !== 'armory' && kind !== 'pub' && kind !== 'fruit_market' && kind !== 'house' && kind !== 'library') {
    // Fallback cozy interior only for any unrecognized building kind
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(7.2, 5.6)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.03, 0.3);
    const sofa = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, 0.65, 1.4)), track(new THREE.MeshStandardMaterial({ color: 0x3b6052, roughness: 0.88 })));
    sofa.position.set(-3.0, 0.34, -0.4);
    const teaTable = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.46, 1.2)), woodWarm);
    teaTable.position.set(-3.0, 0.23, 1.4);
    group.add(rug, sofa, teaTable);
    addSolid(-3.0, -0.4, 2.05, 0.75);
    addSolid(-3.0, 1.4, 1.05, 0.65);
    spawnNpc(2.2, 0, 1.6, -Math.PI * 0.7, 0x2563eb, 0xeab308);
  }

  // Additional specialized Turn 7 interiors!
  if (kind === 'airport') {
    const depBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(12.0, 2.8, 0.25)),
      track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.7 })),
    );
    depBoard.position.set(0, 4.8, -hd + 0.4);
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(18.0, 1.2, 1.6)), track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35 })));
    desk.position.set(-4.0, 0.6, -hd + 4.4);
    group.add(depBoard, desk);
    for (const bx of [-10, -2, 6, 14]) {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.55, 1.0)), track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 })));
      bench.position.set(bx, 0.28, 3.0);
      group.add(bench);
    }
    for (let i = 0; i < 10; i++) {
      spawnNpc(-14 + i * 3.0, 0, i % 2 === 0 ? 1.5 : 4.6, i % 2 === 0 ? 0 : Math.PI);
    }
    spawnNpc(-8, 0, -hd + 3.0, 0, 0x0c4a6e, 0xf8fafc); // Airline Agent
    spawnNpc(0, 0, -hd + 3.0, 0, 0x0c4a6e, 0xf8fafc);
    spawnNpc(6, 0, -hd + 2.5, 0, 0x1e293b, 0x1e293b); // Pilot
    spawnNpc(-3, floorHeight, -hd + 3.2, 0, 0x0369a1, 0xf8fafc);
  } else if (kind === 'skyscraper') {
    // Executive Corporate Office Floor (supports all 20..54 floors!)
    const deskMat = track(new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.45 }));
    const monMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.6 }));
    // Elevator bank on West wall
    const elevMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.85, roughness: 0.22 }));
    for (const ez of [-4.0, 0.0]) {
      const door = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 3.2, 2.2)), elevMat);
      door.position.set(-hw + 0.35, 1.6, ez);
      group.add(door);
    }
    // Rows of cubicles & dual-monitor workstations
    for (const rx of [-7.5, -1.5, 4.5]) {
      for (const rz of [-4.5, 1.5]) {
        const d = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.82, 1.4)), deskMat);
        d.position.set(rx, 0.41, rz);
        const mon = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.62, 0.08)), monMat);
        mon.position.set(rx, 1.16, rz - 0.32);
        group.add(d, mon);
        spawnNpc(rx, 0, rz + 0.85, Math.PI, undefined, undefined, 'sitting');
      }
    }
    // Glass Conference Table on North balcony
    const conf = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.85, 2.8)), deskMat);
    conf.position.set(0, floorHeight + 0.42, -hd + 3.6);
    group.add(conf);
    spawnNpc(-3.2, floorHeight, -hd + 3.6, Math.PI / 2, 0x1e293b, 0x0f172a, 'sitting');
    spawnNpc(3.2, floorHeight, -hd + 3.6, -Math.PI / 2, 0x334155, 0xf8fafc, 'sitting');
    spawnNpc(0, floorHeight, -hd + 1.8, 0, 0x0f766e, 0xf8fafc); // Presenting executive
    spawnNpc(-11.0, 0, 4.0, Math.PI / 2, 0x1e3a8a, 0x0f172a); // Receptionist
  } else if (kind === 'showroom') {
    // Glossy Luxury Car Showroom with 3 Rotating Curved Sports Cars (Audi, Mercedes, BMW!)
    const plinthMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.75, roughness: 0.22 }));
    const ringMat = track(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0xe11d48, emissiveIntensity: 1.1 }));
    const showcase: Array<{ kind: 'audi' | 'mercedes' | 'bmw'; name: string; x: number; z: number; color: number }> = [
      { kind: 'audi', name: 'Audi R8 V10', x: -10.5, z: -2.0, color: 0xdc2626 },
      { kind: 'mercedes', name: 'Mercedes-AMG GT', x: 0, z: -2.0, color: 0xe2e8f0 },
      { kind: 'bmw', name: 'BMW M4 Coupé', x: 10.5, z: -2.0, color: 0x1d4ed8 },
    ];
    for (const sc of showcase) {
      const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(4.0, 4.2, 0.28, 28)), plinthMat);
      plinth.position.set(sc.x, 0.14, sc.z);
      const glowRing = new THREE.Mesh(track(new THREE.TorusGeometry(4.05, 0.08, 8, 32)), ringMat);
      glowRing.rotation.x = Math.PI / 2;
      glowRing.position.set(sc.x, 0.26, sc.z);
      const pivot = new THREE.Group();
      pivot.position.set(sc.x, 0.28, sc.z);
      const carRig = createRoadVehicle(sc.kind, textures, sc.color);
      pivot.add(carRig.root);
      disposables.push(carRig);
      group.add(plinth, glowRing, pivot);
      showroomCars.push({ name: sc.name, kind: sc.kind, x: sc.x, z: sc.z, pivot });
    }
    const spot = new THREE.PointLight(0xffffff, 8.5, 42, 0.9);
    spot.position.set(0, 6.2, 0);
    group.add(spot);
    spawnNpc(-5.2, 0, 5.2, 0.2, 0x0f172a, 0x1e293b); // Sales Exec
    spawnNpc(5.2, 0, 5.2, -0.2, 0x1e293b, 0x0f172a); // Sales Exec
    spawnNpc(-10.5, 0, 4.2, Math.PI, 0x2563eb, 0xf8fafc); // Buyer admiring Audi
  } else if (kind === 'sports_club') {
    const courtMat = track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 }));
    const court = new THREE.Mesh(track(new THREE.PlaneGeometry(18, 12)), courtMat);
    court.rotation.x = -Math.PI / 2;
    court.position.set(-4, 0.03, -1);
    const net = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 1.4, 12)), track(new THREE.MeshStandardMaterial({ color: 0xf8fafc })));
    net.position.set(-4, 0.7, -1);
    const trophyCase = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 2.8, 0.8)), woodDark);
    trophyCase.position.set(11, 1.4, -hd + 1.2);
    group.add(court, net, trophyCase);
    spawnNpc(-9, 0, -1, Math.PI / 2, 0xef4444, 0xf8fafc);
    spawnNpc(1, 0, -1, -Math.PI / 2, 0x3b82f6, 0xf8fafc);
    spawnNpc(11, 0, 2, 0, 0xf59e0b, 0x1e293b);
    spawnNpc(9, 0, -5, Math.PI, 0x10b981, 0xf8fafc);
  } else if (kind === 'gym') {
    // Interactive Fitness Gym with Treadmills, Bench Press, Squat Rack & Dumbbell Rack!
    const metalMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.78, roughness: 0.35 }));
    const padMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
    const orangeMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 }));
    const mirrorMat = track(new THREE.MeshStandardMaterial({ color: 0xbae6fd, metalness: 0.92, roughness: 0.08 }));
    const mirror = new THREE.Mesh(track(new THREE.BoxGeometry(hw * 1.6, 3.2, 0.14)), mirrorMat);
    mirror.position.set(0, 2.2, -hd + 0.35);
    group.add(mirror);

    // 3 Treadmills
    for (const tx of [-9.5, -6.5, -3.5]) {
      const belt = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.25, 2.4)), padMat);
      belt.position.set(tx, 0.12, -4.5);
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.3, 0.22)), orangeMat);
      rail.position.set(tx, 0.75, -5.6);
      group.add(belt, rail);
    }
    gymStations.push({ name: 'Treadmill Run', x: -6.5, z: -3.2 });

    // Bench Press
    const bench = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.55, 2.2)), padMat);
    bench.position.set(2.5, 0.28, -3.5);
    const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8)), metalMat);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(2.5, 1.25, -4.2);
    for (const px of [-1.05, 1.05]) {
      const plate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.36, 0.14, 14)), orangeMat);
      plate.rotation.z = Math.PI / 2;
      plate.position.set(2.5 + px, 1.25, -4.2);
      group.add(plate);
    }
    group.add(bench, bar);
    gymStations.push({ name: 'Bench Press', x: 2.5, z: -2.0 });

    // Dumbbell Rack & Squat Rack
    const dRack = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 1.0, 0.9)), metalMat);
    dRack.position.set(8.8, 0.5, -5.0);
    group.add(dRack);
    gymStations.push({ name: 'Dumbbell Curls', x: 8.8, z: -3.4 });

    const sRack = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 2.6, 1.2)), orangeMat);
    sRack.position.set(7.5, 1.3, 3.0);
    group.add(sRack);
    gymStations.push({ name: 'Squat Rack', x: 7.5, z: 4.5 });

    spawnNpc(-9.5, 0, -4.5, Math.PI, 0xf97316, 0x111827); // Exercising on treadmill
    spawnNpc(8.0, 0, -3.6, Math.PI, 0x3b82f6, 0x111827); // Lifting dumbbells
    spawnNpc(-2.0, 0, 3.2, 0, 0x10b981, 0x111827); // Trainer
  } else if (kind === 'armory') {
    // Stylized Sports Armory & Tactical Gear Store (glass display counters, target range lane, clerk)
    const counterMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.3 }));
    const glassMat = track(new THREE.MeshStandardMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.35, roughness: 0.1 }));
    const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 }));
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 1.1, 1.6)), counterMat);
    counter.position.set(-2.5, 0.55, -2.5);
    const glassTop = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 0.8, 1.4)), glassMat);
    glassTop.position.set(-2.5, 1.45, -2.5);
    group.add(counter, glassTop);
    for (let i = 0; i < 4; i++) {
      const rack = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.18, 0.22)), steelMat);
      rack.position.set(-6.2 + i * 2.5, 1.45, -2.5);
      group.add(rack);
    }
    // Back wall gear rack & sports safety target boards
    const targetMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.7 }));
    const bullMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 }));
    for (const tx of [6.5, 9.8]) {
      const board = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.95, 0.12, 20)), targetMat);
      board.rotation.x = Math.PI / 2;
      board.position.set(tx, 2.3, -hd + 0.5);
      const bull = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.16, 16)), bullMat);
      bull.rotation.x = Math.PI / 2;
      bull.position.set(tx, 2.3, -hd + 0.54);
      group.add(board, bull);
    }
    spawnNpc(-2.5, 0, -4.4, 0, 0x475569, 0xf59e0b); // Armory Clerk
    spawnNpc(6.5, 0, 1.5, Math.PI, 0x1f2937, 0x15803d); // Range Instructor
  } else if (kind === 'pub') {
    // Vibrant Neon Pub & Lounge (bar counter, DJ stage, lounge booths, glowing ambient lights!)
    const neonPink = track(new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0xd946ef, emissiveIntensity: 1.6 }));
    const neonCyan = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.4 }));
    const barMat = track(new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.35, metalness: 0.3 }));
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 1.25, 1.8)), barMat);
    bar.position.set(0, 0.62, -hd + 3.6);
    const barStrip = new THREE.Mesh(track(new THREE.BoxGeometry(11.6, 0.16, 0.2)), neonPink);
    barStrip.position.set(0, 1.22, -hd + 4.55);
    const djStage = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.65, 3.6)), barMat);
    djStage.position.set(-hw + 4.8, 0.32, 0);
    const djStrip = new THREE.Mesh(track(new THREE.BoxGeometry(6.9, 0.18, 0.2)), neonCyan);
    djStrip.position.set(-hw + 4.8, 0.65, 1.85);
    const moodLight = new THREE.PointLight(0xd946ef, 3.5, 22, 1.4);
    moodLight.position.set(0, 4.4, 0);
    group.add(bar, barStrip, djStage, djStrip, moodLight);
    addSolid(0, -hd + 3.6, 5.8, 0.95);
    addSolid(-hw + 4.8, 0, 3.45, 1.85);
    for (const bx of [5.5, 9.5]) {
      const table = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 0.95, 0.85, 14)), woodDark);
      table.position.set(bx, 0.42, 3.2);
      group.add(table);
      addSolid(bx, 3.2, 0.95, 0.95);
    }
    spawnNpc(0, 0, -hd + 2.0, 0, 0x1e293b, 0xf472b6); // Bartender
    spawnNpc(-hw + 4.8, 0.65, -0.5, Math.PI / 2, 0x7c3aed, 0x38bdf8); // DJ
    spawnNpc(5.5, 0, 1.8, 0, 0xf59e0b, 0x111827); // Lounge Guest
    spawnNpc(9.5, 0, 1.8, -0.4, 0x06b6d4, 0xf8fafc); // Lounge Guest
  } else if (kind === 'fruit_market') {
    // Colorful regional Fruit Market stalls piled with fresh produce!
    const crateColors = [0xef4444, 0xf97316, 0xeab308, 0x22c55e, 0xa855f7, 0xec4899];
    for (let i = 0; i < 6; i++) {
      const sx = -8.5 + i * 3.4;
      const stall = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 1.0, 1.8)), woodWarm);
      stall.position.set(sx, 0.5, -2.5);
      const fruits = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.2, 0.55, 1.4)),
        track(new THREE.MeshStandardMaterial({ color: crateColors[i], roughness: 0.55 })),
      );
      fruits.position.set(sx, 1.25, -2.5);
      group.add(stall, fruits);
      addSolid(sx, -2.5, 1.28, 0.95);
    }
    spawnNpc(-3.4, 0, -4.4, 0, 0x15803d, 0xfacc15); // Fruit Vendor
    spawnNpc(3.4, 0, -4.4, 0, 0xd97706, 0xf8fafc); // Juice Maker
  }

  let computerZone: { x: number; z: number; radius: number } | undefined;
  let macZone: { x: number; z: number; radius: number } | undefined;
  let windowsPcZone: { x: number; z: number; radius: number } | undefined;
  let dressingZone: { x: number; z: number; radius: number } | undefined;
  let bookshelfZone: { x: number; z: number; radius: number } | undefined;
  let chairZone: { x: number; z: number; radius: number; seatX: number; seatZ: number; yaw: number } | undefined;
  let bedZone: { x: number; z: number; radius: number; lieX: number; lieY: number; lieZ: number; yaw: number } | undefined;
  const roomLights: THREE.PointLight[] = [];

  if (kind === 'university') {
    bookshelfZone = { x: -hw + 2.6, z: -2.0, radius: 3.4 };
  }

  if (kind === 'library') {
    // Grand Public Library stocked with 1,200+ readable books across tall shelves, reading tables & warm lamps!
    const bookColors = [0x8b2e35, 0x26547c, 0x3b6e4c, 0xd4a342, 0x5c3d66, 0x0f766e, 0xb45309, 0x1e3a8a];
    const bannerTex = track(
      createClassroomBoardTexture(
        'CENTRAL GRAND LIBRARY',
        '1,200+ Volumes · Open Reading Hall',
        'Press E near shelves to read',
        'Literature · Science · Heritage · History',
      ),
    );
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.6, 2.4, 0.2)),
      track(makeStandardMat({ map: bannerTex, roughness: 0.45 })),
    );
    sign.position.set(0, 4.2, -hd + 0.35);
    group.add(sign);

    // Tall floor-to-gallery wooden bookshelves forming real library aisles
    for (const rowX of [-14.0, -9.5, 9.5, 14.0]) {
      for (const rz of [-7.5, -2.5, 2.5, 7.0]) {
        const rack = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 4.4, 3.6)), woodDark);
        rack.position.set(rowX, 2.2, rz);
        group.add(rack);
        addSolid(rowX, rz, 0.62, 1.82);
        for (let r = 0; r < 5; r++) {
          const rowCol = bookColors[(r * 3 + Math.abs(Math.round(rowX + rz))) % bookColors.length];
          const books = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.95, 0.56, 3.2)),
            track(makeStandardMat({ color: rowCol, roughness: 0.84 })),
          );
          books.position.set(rowX, 0.55 + r * 0.8, rz);
          group.add(books);
        }
      }
    }

    // Central reading hall tables, chairs & glowing green banker lamps
    const lampMat = track(makeStandardMat({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.25 }));
    for (const tz of [-3.5, 1.8, 6.2]) {
      const table = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.14, 1.6)), woodWarm);
      table.position.set(0, 0.82, tz);
      const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.8, 1.2)), woodDark);
      legL.position.set(-2.6, 0.4, tz);
      const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.8, 1.2)), woodDark);
      legR.position.set(2.6, 0.4, tz);
      const lamp = new THREE.Mesh(track(new THREE.ConeGeometry(0.26, 0.24, 10)), lampMat);
      lamp.position.set(0, 1.22, tz);
      group.add(table, legL, legR, lamp);
      addSolid(0, tz, 3.45, 0.85);
    }

    // Librarian desk & glowing shelf browse ring
    const desk = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 1.05, 1.3)), woodDark);
    desk.position.set(0, 0.52, -hd + 3.2);
    group.add(desk);
    addSolid(0, -hd + 3.2, 2.45, 0.68);
    bookshelfZone = { x: 0, z: 0.0, radius: 13.5 };
    chairZone = { x: 0, z: 3.1, radius: 2.2, seatX: 0, seatZ: 3.0, yaw: Math.PI };

    spawnNpc(0, 0, -hd + 1.9, 0, 0x334155, 0x1e293b); // Head Librarian
    spawnNpc(-2.0, 0, -2.2, Math.PI, 0x8b2e35, 0x1e293b, 'sitting');
    spawnNpc(2.0, 0, 3.1, 0, 0x2563eb, 0xf8fafc, 'sitting');
    spawnNpc(-7.2, 0, -4.5, Math.PI / 2, 0x0f766e, 0xeab308);
    spawnNpc(7.2, 0, 1.0, -Math.PI / 2, 0xd97706, 0xf8fafc);
    spawnNpc(-4.0, floorHeight, -hd + 3.2, 0, 0x7c3aed, 0xf8fafc);
  }

  populateCivicInterior(kind, group, hw, hd, roomH, track, addSolid, spawnNpc);
  populateCommerceInterior(kind, group, hw, hd, roomH, track, addSolid, spawnNpc);

  if (kind === 'house') {
    // Fully furnished Unruled Player Home:
    // Living Room (Sofa/Chair + TV), Kitchen, Washroom/Bathroom, Sacred Mandir (with sculpted idols),
    // Dressing Room (clothes rack + mirror), Bookshelf (1,200 books),
    // Room 1 (Bedroom + Double Bed + Apple Mac Laptop desk), Room 2 (Study Room + Windows PC desk)!
    const palette = FURNITURE_THEME_PALETTES[homeTheme] ?? FURNITURE_THEME_PALETTES.walnut;
    const hWoodDark = track(makeStandardMat({ color: colorOf(palette.woodDark, 0x3b2618), roughness: 0.72 }));
    const hWoodWarm = track(makeStandardMat({ color: colorOf(palette.woodWarm, 0x7c4d2c), roughness: 0.68 }));
    const sofaMat = track(makeStandardMat({ color: colorOf(palette.sofa, 0x1e40af), roughness: 0.86 }));
    const bedSheetMat = track(makeStandardMat({ color: colorOf(palette.sheet, 0xb91c1c), roughness: 0.86 }));
    const pillowMat = track(makeStandardMat({ color: 0xf8fafc, roughness: 0.92 }));
    const counterMat = track(makeStandardMat({ color: 0x334155, roughness: 0.45 }));
    const steelMat = track(makeStandardMat({ color: 0xdbe3ec, roughness: 0.22, metalness: 0.9 }));
    const goldMat = track(makeStandardMat({ color: 0xf4b942, roughness: 0.22, metalness: 0.9 }));
    const saffronMat = track(makeStandardMat({ color: 0xea580c, roughness: 0.7 }));
    const crimsonMat = track(makeStandardMat({ color: 0x991b1b, roughness: 0.78 }));
    const porcelainMat = track(makeStandardMat({ color: 0xf8fafc, roughness: 0.18, metalness: 0.05 }));
    const tileFloorMat = track(makeStandardMat({ color: 0xe2e8f0, map: textures.interiorTileMap, roughness: 0.38 }));
    const showerGlassMat = track(makeStandardMat({ color: 0x93c5fd, roughness: 0.08, transparent: true, opacity: 0.36 }));
    const screenMat = track(makeStandardMat({ color: 0x0f172a, emissive: 0x1e3a5f, emissiveIntensity: 0.65, roughness: 0.14 }));
    const partMat = track(makeStandardMat({ color: 0xe7dfd1, roughness: 0.88 }));
    const lampShadeMat = track(makeStandardMat({ color: 0xfef3c7, emissive: 0xfbbf24, emissiveIntensity: homeLightsOn ? 1.4 : 0.1, roughness: 0.5 }));
    const curtainMat = track(makeStandardMat({ color: 0x475569, roughness: 0.92 }));
    const marbleMat = track(makeStandardMat({ color: 0xf5f0e6, roughness: 0.25 }));

    // Woven living room rug
    const rug = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 4.0)), rugMat);
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(-2.2, 0.02, 2.4);
    group.add(rug);

    // LIVING ROOM: Sofa (sit spot!), Armchair, Coffee Table & TV
    const sofaX = -4.2;
    const sofaZ = 2.4;
    const sofaBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.05, 0.48, 3.2)), sofaMat);
    sofaBase.position.set(sofaX, 0.24, sofaZ);
    const sofaBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.92, 3.2)), sofaMat);
    sofaBack.position.set(sofaX - 0.38, 0.62, sofaZ);
    group.add(sofaBase, sofaBack);
    addSolid(sofaX - 0.12, sofaZ, 0.45, 1.55);
    chairZone = { x: sofaX + 0.8, z: sofaZ, radius: 2.3, seatX: sofaX + 0.25, seatZ: sofaZ, yaw: Math.PI / 2 };

    const coffeeTable = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.44, 1.7)), hWoodWarm);
    coffeeTable.position.set(sofaX + 1.75, 0.22, sofaZ);
    group.add(coffeeTable);
    addSolid(sofaX + 1.75, sofaZ, 0.52, 0.88);

    const tvUnit = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.68, 2.5)), hWoodDark);
    tvUnit.position.set(sofaX + 3.45, 0.34, sofaZ);
    const tvScreen = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.15, 2.0)), screenMat);
    tvScreen.position.set(sofaX + 3.45, 1.32, sofaZ);
    group.add(tvUnit, tvScreen);
    addSolid(sofaX + 3.45, sofaZ, 0.38, 1.28);

    // ------------------------------------------------------------------
    // ROOM 1 (NW Quadrant): Bedroom + Double Bed + APPLE MAC LAPTOP Desk
    // ------------------------------------------------------------------
    const partZ = -2.2;
    const partW1 = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, roomH * 0.92, 0.24)), partMat);
    partW1.position.set(-hw + 3.6, roomH * 0.46, partZ);
    group.add(partW1);
    addSolid(-hw + 3.6, partZ, 3.6, 0.18);

    const bedX = -hw + 2.4;
    const bedZ = -hd + 2.2;
    const bedFrame = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.48, 2.7)), hWoodDark);
    bedFrame.position.set(bedX, 0.24, bedZ);
    const mattress = new THREE.Mesh(track(new THREE.BoxGeometry(2.12, 0.28, 2.52)), bedSheetMat);
    mattress.position.set(bedX, 0.58, bedZ);
    const headboard = new THREE.Mesh(track(new THREE.BoxGeometry(2.34, 1.12, 0.16)), hWoodDark);
    headboard.position.set(bedX, 0.56, bedZ - 1.3);
    for (const px of [-0.48, 0.48]) {
      const pil = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.18, 0.44)), pillowMat);
      pil.position.set(bedX + px, 0.78, bedZ - 0.86);
      group.add(pil);
    }
    const nightstand = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.58, 0.62)), hWoodWarm);
    nightstand.position.set(bedX + 1.55, 0.29, bedZ - 0.85);
    const lampShade = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.22, 0.28, 12)), lampShadeMat);
    lampShade.position.set(bedX + 1.55, 0.82, bedZ - 0.85);
    group.add(bedFrame, mattress, headboard, nightstand, lampShade);
    addSolid(bedX, bedZ, 1.12, 1.3);
    bedZone = { x: bedX + 1.55, z: bedZ + 0.5, radius: 2.6, lieX: bedX, lieY: 0.78, lieZ: bedZ, yaw: 0 };

    // APPLE MACBOOK LAPTOP TABLE inside Room 1!
    const macX = -hw + 5.8;
    const macZ = -hd + 2.0;
    const macDesk = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.08, 0.92)), hWoodWarm);
    macDesk.position.set(macX, 0.82, macZ);
    for (const lx of [-0.82, 0.82]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.8, 0.8)), steelMat);
      leg.position.set(macX + lx, 0.4, macZ);
      group.add(leg);
    }
    const macTex = track(createComputerScreenTexture('macOS · Room 1', '#7c3aed'));
    const macBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.03, 0.42)), steelMat);
    macBase.position.set(macX, 0.875, macZ + 0.08);
    const macLid = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.38, 0.03)), steelMat);
    macLid.position.set(macX, 1.07, macZ - 0.14);
    macLid.rotation.x = -0.18;
    macLid.userData.isMacScreen = true;
    const macScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.53, 0.33)),
      track(makeStandardMat({ map: macTex, emissive: 0xa78bfa, emissiveMap: macTex, emissiveIntensity: 0.72, roughness: 0.12 })),
    );
    macScreen.position.set(macX, 1.07, macZ - 0.122);
    macScreen.rotation.x = -0.18;
    macScreen.userData.isMacScreen = true;
    const macChair = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.46, 0.58)), sofaMat);
    macChair.position.set(macX, 0.23, macZ + 0.85);
    group.add(macDesk, macBase, macLid, macScreen, macChair);
    addSolid(macX, macZ, 0.95, 0.5);
    macZone = { x: macX, z: macZ + 1.05, radius: 2.3 };

    // ------------------------------------------------------------------
    // SACRED MANDIR (Center North Wall): Carved Arch, Brass Idols & Diyas!
    // ------------------------------------------------------------------
    const manX = -1.6;
    const manZ = -hd + 1.15;
    const mandirBase = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.92, 1.45)), marbleMat);
    mandirBase.position.set(manX, 0.46, manZ);
    const mandirBack = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 2.3, 0.18)), crimsonMat);
    mandirBack.position.set(manX, 2.05, manZ - 0.58);
    for (const sx of [-1.4, 1.4]) {
      const pillar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.13, 2.35, 10)), goldMat);
      pillar.position.set(manX + sx, 2.08, manZ + 0.45);
      group.add(pillar);
    }
    const shikhara = new THREE.Mesh(track(new THREE.ConeGeometry(1.85, 1.15, 8)), goldMat);
    shikhara.position.set(manX, 3.65, manZ - 0.05);
    const kalash = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 10, 10)), goldMat);
    kalash.position.set(manX, 4.28, manZ - 0.05);
    const backdropCloth = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.06, 1.25)), saffronMat);
    backdropCloth.position.set(manX, 0.95, manZ);
    group.add(mandirBase, mandirBack, shikhara, kalash, backdropCloth);

    // 3 Sculpted Golden/Brass Idols (Murti) with pedestals, torsos, heads, crowns & halos!
    for (const [idx, ox] of [[-0.85, 0], [0, 1], [0.85, 2]] as Array<[number, number]>) {
      const ix = manX + ox;
      const iz = manZ - 0.15;
      const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 0.18, 12)), marbleMat);
      ped.position.set(ix, 1.04, iz);
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.2, 0.48, 12)), goldMat);
      body.position.set(ix, 1.36, iz);
      const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 12, 10)), goldMat);
      head.position.set(ix, 1.72, iz);
      const crown = new THREE.Mesh(track(new THREE.ConeGeometry(0.1, 0.22, 8)), goldMat);
      crown.position.set(ix, 1.92, iz);
      const halo = new THREE.Mesh(track(new THREE.TorusGeometry(0.22, 0.02, 8, 18)), goldMat);
      halo.position.set(ix, 1.72, iz - 0.1);
      group.add(ped, body, head, crown, halo);
      void idx;
    }
    // Glowing Diya oil lamps
    const diyaFlameMat = track(makeStandardMat({ color: 0xfef08a, emissive: 0xff8c00, emissiveIntensity: 3.0 }));
    for (const dx of [-0.52, 0, 0.52]) {
      const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.05, 0.06, 10)), goldMat);
      bowl.position.set(manX + dx, 0.99, manZ + 0.46);
      const flame = new THREE.Mesh(track(new THREE.ConeGeometry(0.035, 0.11, 6)), diyaFlameMat);
      flame.position.set(manX + dx, 1.08, manZ + 0.46);
      group.add(bowl, flame);
    }
    const diyaLight = new THREE.PointLight(0xff9f2e, 2.8, 11, 1.4);
    diyaLight.position.set(manX, 1.85, manZ + 0.85);
    group.add(diyaLight);
    addSolid(manX, manZ, 1.65, 0.78);

    // ------------------------------------------------------------------
    // ROOM 2 (SW Corner): Separate Study Room with WINDOWS PC!
    // ------------------------------------------------------------------
    const pcX = -hw + 2.2;
    const pcZ = 4.8;
    const partRoom2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, roomH * 0.9, 5.2)), partMat);
    partRoom2.position.set(-hw + 4.8, roomH * 0.45, 5.6);
    group.add(partRoom2);
    addSolid(-hw + 4.8, 5.6, 0.18, 2.6);

    const deskTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.08, 0.95)), hWoodWarm);
    deskTop.position.set(pcX, 0.82, pcZ);
    for (const lx of [-0.88, 0.88]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.8, 0.8)), hWoodDark);
      leg.position.set(pcX + lx, 0.4, pcZ);
      group.add(leg);
    }
    const pcTex = track(createComputerScreenTexture('Windows PC · Room 2', '#0284c7'));
    const pcScreenMat = track(makeStandardMat({ map: pcTex, emissive: 0x38bdf8, emissiveMap: pcTex, emissiveIntensity: 0.72, roughness: 0.15 }));
    const monitor = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.65, 0.06)), hWoodDark);
    monitor.position.set(pcX, 1.25, pcZ - 0.18);
    monitor.userData.isWindowsPc = true;
    monitor.userData.isComputerScreen = true;
    const monitorFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.04, 0.56)), pcScreenMat);
    monitorFace.position.set(pcX, 1.25, pcZ - 0.145);
    monitorFace.userData.isWindowsPc = true;
    monitorFace.userData.isComputerScreen = true;
    const stand = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.18, 0.12)), steelMat);
    stand.position.set(pcX, 0.92, pcZ - 0.2);
    const keyboard = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.03, 0.2)), counterMat);
    keyboard.position.set(pcX, 0.875, pcZ + 0.12);
    const mouse = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.03, 0.13)), counterMat);
    mouse.position.set(pcX + 0.42, 0.875, pcZ + 0.12);
    const pcTower = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.58, 0.54)), counterMat);
    pcTower.position.set(pcX + 0.78, 1.15, pcZ - 0.06);
    const chairSeat = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.12, 0.62)), sofaMat);
    chairSeat.position.set(pcX, 0.48, pcZ + 0.82);
    const chairBack = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.72, 0.1)), sofaMat);
    chairBack.position.set(pcX, 0.86, pcZ + 1.08);
    group.add(deskTop, monitor, monitorFace, stand, keyboard, mouse, pcTower, chairSeat, chairBack);
    addSolid(pcX, pcZ, 1.02, 0.52);
    windowsPcZone = { x: pcX, z: pcZ + 1.0, radius: 2.4 };
    computerZone = windowsPcZone;

    // ------------------------------------------------------------------
    // DRESSING ROOM (SE Corner): Hanging Clothes Rack, Mirror & Wardrobe!
    // ------------------------------------------------------------------
    const dressX = hw - 3.6;
    const dressZ = 6.2;
    const wardrobe = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.5, 0.85)), hWoodWarm);
    wardrobe.position.set(dressX + 1.4, 1.25, dressZ + 2.2);
    const mirrorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 2.1, 0.1)), hWoodDark);
    mirrorFrame.position.set(dressX + 2.75, 1.15, dressZ - 0.4);
    mirrorFrame.rotation.y = -Math.PI / 2;
    const mirrorGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(0.95, 1.85)), steelMat);
    mirrorGlass.position.set(dressX + 2.68, 1.15, dressZ - 0.4);
    mirrorGlass.rotation.y = -Math.PI / 2;
    // Hanging clothes rack
    const rackRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.03, 2.2, 8)), steelMat);
    rackRod.rotation.z = Math.PI / 2;
    rackRod.position.set(dressX - 0.8, 1.85, dressZ + 1.8);
    const shirtCols = [0xd99b1e, 0x1e3a8a, 0xea580c, 0x15803d, 0x9f1239, 0x0d9488];
    for (let i = 0; i < shirtCols.length; i++) {
      const shirt = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.24, 0.86, 0.48)),
        track(makeStandardMat({ color: shirtCols[i], roughness: 0.85 })),
      );
      shirt.position.set(dressX - 1.6 + i * 0.32, 1.38, dressZ + 1.8);
      group.add(shirt);
    }
    group.add(wardrobe, mirrorFrame, mirrorGlass, rackRod);
    addSolid(dressX + 1.4, dressZ + 2.2, 1.32, 0.45);
    dressingZone = { x: dressX + 0.6, z: dressZ, radius: 2.8 };

    // HOME BOOKSHELF (1,200 readable books accessible right at home!)
    const shelfX = 2.6;
    const shelfZ = -hd + 0.85;
    const homeShelf = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 2.6, 0.65)), hWoodDark);
    homeShelf.position.set(shelfX, 1.3, shelfZ);
    group.add(homeShelf);
    const hBookCols = [0x9f1239, 0x1d4ed8, 0x15803d, 0xd97706, 0x6d28d9, 0x0f766e];
    for (let r = 0; r < 4; r++) {
      const bRow = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.4, 0.42, 0.46)),
        track(makeStandardMat({ color: hBookCols[r % hBookCols.length], roughness: 0.82 })),
      );
      bRow.position.set(shelfX, 0.48 + r * 0.56, shelfZ + 0.14);
      group.add(bRow);
    }
    addSolid(shelfX, shelfZ, 1.45, 0.4);
    bookshelfZone = { x: shelfX, z: shelfZ + 1.25, radius: 2.4 };

    // Mountain-View Window on the North Wall
    const winTex = track(createMountainWindowTexture());
    const winGlass = new THREE.Mesh(
      track(new THREE.PlaneGeometry(4.0, 2.2)),
      track(makeStandardMat({ map: winTex, emissive: 0xbfdbfe, emissiveMap: winTex, emissiveIntensity: 0.68, roughness: 0.1 })),
    );
    winGlass.position.set(-hw + 3.4, 2.5, -hd + 0.18);
    const winFrame = new THREE.Mesh(track(new THREE.BoxGeometry(4.25, 2.42, 0.12)), hWoodDark);
    winFrame.position.set(-hw + 3.4, 2.5, -hd + 0.12);
    for (const side of [-1, 1]) {
      const curtain = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 2.65, 0.14)), curtainMat);
      curtain.position.set(-hw + 3.4 + side * 2.18, 2.48, -hd + 0.24);
      group.add(curtain);
    }
    group.add(winFrame, winGlass);

    // Kitchen counter, stove, sink, upper cabinets & fridge on the East wall
    const kitX = hw - 1.3;
    const kitCounter = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.95, 4.4)), counterMat);
    kitCounter.position.set(kitX, 0.475, -0.2);
    const stoveTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.8, 0.08, 1.15)), steelMat);
    stoveTop.position.set(kitX, 0.98, -1.0);
    const sinkBasin = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.06, 0.78)), steelMat);
    sinkBasin.position.set(kitX, 0.97, 0.85);
    const upperCab = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.95, 4.0)), hWoodWarm);
    upperCab.position.set(kitX + 0.22, 2.55, -0.2);
    const fridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 2.15, 0.95)), steelMat);
    fridge.position.set(kitX, 1.075, 2.75);
    group.add(kitCounter, stoveTop, sinkBasin, upperCab, fridge);
    addSolid(kitX, -0.2, 0.65, 2.25);
    addSolid(kitX, 2.75, 0.55, 0.55);

    // Dining table
    const diningX = hw - 4.4;
    const diningZ = 1.6;
    const dTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.08, 1.2)), hWoodWarm);
    dTop.position.set(diningX, 0.78, diningZ);
    const dLeg = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.76, 0.62)), hWoodDark);
    dLeg.position.set(diningX, 0.38, diningZ);
    group.add(dTop, dLeg);
    addSolid(diningX, diningZ, 0.92, 0.62);

    // WASHROOM / BATHROOM (NE quadrant): tiled floor, partition wall, toilet, sink vanity, mirror, shower stall!
    const bathX = hw - 2.4;
    const bathZ = -hd + 2.2;
    const bathFloor = new THREE.Mesh(track(new THREE.PlaneGeometry(4.4, 4.2)), tileFloorMat);
    bathFloor.rotation.x = -Math.PI / 2;
    bathFloor.position.set(bathX, 0.025, bathZ);
    const bathPartW = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, roomH * 0.92, 4.2)), partMat);
    bathPartW.position.set(bathX - 2.2, roomH * 0.46, bathZ);
    const toiletBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.48, 0.68)), porcelainMat);
    toiletBase.position.set(bathX - 1.0, 0.24, bathZ - 1.2);
    const toiletTank = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.62, 0.26)), porcelainMat);
    toiletTank.position.set(bathX - 1.0, 0.62, bathZ - 1.48);
    const vanity = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.86, 0.64)), hWoodWarm);
    vanity.position.set(bathX + 0.15, 0.43, bathZ - 1.35);
    const sinkBowl = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.12, 0.44)), porcelainMat);
    sinkBowl.position.set(bathX + 0.15, 0.9, bathZ - 1.35);
    const bathMirror = new THREE.Mesh(track(new THREE.PlaneGeometry(0.92, 0.88)), steelMat);
    bathMirror.position.set(bathX + 0.15, 1.56, bathZ - 1.66);
    const showerGlass = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 2.2, 0.08)), showerGlassMat);
    showerGlass.position.set(bathX + 1.2, 1.1, bathZ - 0.15);
    const showerHead = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 0.06, 10)), steelMat);
    showerHead.position.set(bathX + 1.55, 2.35, bathZ - 1.15);
    group.add(bathFloor, bathPartW, toiletBase, toiletTank, vanity, sinkBowl, bathMirror, showerGlass, showerHead);
    addSolid(bathX - 2.2, bathZ, 0.18, 2.1);
    addSolid(bathX + 0.15, bathZ - 1.35, 0.6, 0.36);

    // Ceiling light fixtures + warm toggleable PointLights
    for (const [lx, lz] of [[-4.2, 1.8], [3.2, 1.8], [-4.8, -hd + 2.8], [5.0, -hd + 2.8]]) {
      const fixture = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.36, 0.12, 12)), lampShadeMat);
      fixture.position.set(lx, roomH - 0.12, lz);
      group.add(fixture);
      const pt = new THREE.PointLight(0xfff1d6, homeLightsOn ? 1.55 : 0.08, 22, 1.35);
      pt.position.set(lx, roomH - 0.4, lz);
      group.add(pt);
      roomLights.push(pt);
    }

    // Cozy fireplace accent
    fireLight = addFireplace(group, 4.9, -hd + 0.65, track);

    // ------------------------------------------------------------------
    // EVERYDAY CLUTTER: dishes, books, shoes at door, clothes on chair,
    // food inside openable fridge, sliding drawer, running tap & kettle!
    // ------------------------------------------------------------------
    const dishMat = track(makeStandardMat({ color: 0xf8fafc, roughness: 0.22 }));
    for (let d = 0; d < 4; d++) {
      const plate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18 - d * 0.01, 0.16, 0.03, 14)), dishMat);
      plate.position.set(kitX - 0.12, 0.97 + d * 0.032, 0.18);
      group.add(plate);
    }
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.08, 0.11, 12)), track(makeStandardMat({ color: 0xe07a5f, roughness: 0.4 })));
    bowl.position.set(diningX + 0.35, 0.87, diningZ - 0.18);
    const pot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.19, 0.17, 0.22, 12)), steelMat);
    pot.position.set(kitX, 1.11, -1.18);
    const kettle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 0.22, 10)), track(makeStandardMat({ color: 0xb91c1c, roughness: 0.28, metalness: 0.45 })));
    kettle.position.set(kitX - 0.05, 1.11, -0.78);
    const kettleSteamMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.45, depthWrite: false }));
    const kettleSteam = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 8, 8)), kettleSteamMat);
    kettleSteam.position.set(kitX - 0.05, 1.38, -0.78);
    kettleSteam.visible = false;
    group.add(bowl, pot, kettle, kettleSteam);

    // Scattered books & coffee mug on coffee table
    const bookCols = [0x1d4ed8, 0xb91c1c, 0x15803d, 0x7c3aed];
    for (let bi = 0; bi < 3; bi++) {
      const bk = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.05, 0.24)), track(makeStandardMat({ color: bookCols[bi], roughness: 0.78 })));
      bk.position.set(sofaX + 1.62 + (bi % 2) * 0.04, 0.47 + bi * 0.052, sofaZ - 0.32);
      bk.rotation.y = (bi - 1) * 0.22;
      group.add(bk);
    }
    const mug = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.055, 0.12, 10)), dishMat);
    mug.position.set(sofaX + 1.85, 0.5, sofaZ + 0.34);
    group.add(mug);

    // Shoes neatly lined up at the front entrance door
    const shoePairs = [
      { x: -1.4, z: hd - 1.15, c: 0x3b2314 },
      { x: -0.92, z: hd - 1.2, c: 0x1e293b },
      { x: 1.05, z: hd - 1.18, c: 0x7f1d1d },
    ];
    for (const sp of shoePairs) {
      const sMat = track(makeStandardMat({ color: sp.c, roughness: 0.78 }));
      for (const sx of [-0.09, 0.09]) {
        const sMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.08, 0.26)), sMat);
        sMesh.position.set(sp.x + sx, 0.045, sp.z);
        sMesh.rotation.y = (sx > 0 ? -0.08 : 0.06);
        group.add(sMesh);
      }
    }

    // Folded clothes draped over the Mac room chair
    const drapedCloth = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.42, 0.22, 0.38)),
      track(makeStandardMat({ color: 0x0284c7, roughness: 0.9 })),
    );
    drapedCloth.position.set(macX + 0.06, 0.56, macZ + 0.85);
    drapedCloth.rotation.set(0.15, 0.28, -0.1);
    group.add(drapedCloth);

    // Interactive dining chair / nightstand sliding drawer
    const drawerMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 0.18, 0.52)), hWoodDark);
    drawerMesh.position.set(bedX + 1.55, 0.36, bedZ - 0.82);
    const drawerKnob = new THREE.Mesh(track(new THREE.SphereGeometry(0.035, 6, 6)), goldMat);
    drawerKnob.position.set(0, 0, 0.27);
    drawerMesh.add(drawerKnob);
    group.add(drawerMesh);

    // Openable Fridge Door + Stocked Interior Food!
    const fridgeFoodGrp = new THREE.Group();
    fridgeFoodGrp.position.set(kitX, 1.075, 2.75);
    const milk = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.34, 0.14)), dishMat);
    milk.position.set(-0.08, 0.25, -0.2);
    const juice = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.3, 0.14)), track(makeStandardMat({ color: 0xf97316, roughness: 0.5 })));
    juice.position.set(-0.08, 0.23, 0.02);
    const cheese = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.1, 0.18)), track(makeStandardMat({ color: 0xfacc15, roughness: 0.72 })));
    cheese.position.set(-0.04, -0.18, -0.1);
    for (const az of [0.12, 0.24]) {
      const apple = new THREE.Mesh(track(new THREE.SphereGeometry(0.07, 8, 8)), track(makeStandardMat({ color: 0xdc2626, roughness: 0.42 })));
      apple.position.set(-0.08, -0.2, az);
      fridgeFoodGrp.add(apple);
    }
    const fridgeLight = new THREE.PointLight(0xe0f2fe, 0, 4.5, 1.6);
    fridgeLight.position.set(-0.35, 0.35, 0);
    fridgeFoodGrp.add(milk, juice, cheese, fridgeLight);
    const fridgeDoorPivot = new THREE.Group();
    fridgeDoorPivot.position.set(kitX - 0.49, 1.075, 2.28);
    const fridgeDoorMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.1, 0.94)), steelMat);
    fridgeDoorMesh.position.set(0, 0, 0.47);
    const fHandle = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.52, 0.05)), track(makeStandardMat({ color: 0x334155, metalness: 0.8, roughness: 0.3 })));
    fHandle.position.set(-0.06, 0.1, 0.84);
    fridgeDoorMesh.add(fHandle);
    fridgeDoorPivot.add(fridgeDoorMesh);
    group.add(fridgeFoodGrp, fridgeDoorPivot);

    // Interactive Kitchen Tap & Animated Water Stream
    const faucet = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.032, 0.34, 8)), steelMat);
    faucet.position.set(kitX + 0.28, 1.18, 0.85);
    const waterStream = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.022, 0.035, 0.32, 8)),
      track(new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.72 })),
    );
    waterStream.position.set(kitX + 0.15, 1.08, 0.85);
    waterStream.visible = false;
    group.add(faucet, waterStream);

    // Real-time Analog Wall Clock synced to live system Date()
    const clockCanvas = document.createElement('canvas');
    clockCanvas.width = 256;
    clockCanvas.height = 256;
    const clockCtx = clockCanvas.getContext('2d')!;
    const clockTex = track(new THREE.CanvasTexture(clockCanvas));
    clockTex.colorSpace = THREE.SRGBColorSpace;
    const drawLiveClock = () => {
      const ist = getIndiaClockParts(new Date());
      clockCtx.clearRect(0, 0, 256, 256);
      clockCtx.fillStyle = '#fefce8';
      clockCtx.beginPath();
      clockCtx.arc(128, 128, 118, 0, Math.PI * 2);
      clockCtx.fill();
      clockCtx.lineWidth = 10;
      clockCtx.strokeStyle = '#3b2618';
      clockCtx.stroke();
      for (let h = 0; h < 12; h++) {
        const ang = (h / 12) * Math.PI * 2 - Math.PI / 2;
        clockCtx.strokeStyle = '#1e293b';
        clockCtx.lineWidth = h % 3 === 0 ? 6 : 3;
        clockCtx.beginPath();
        clockCtx.moveTo(128 + Math.cos(ang) * 90, 128 + Math.sin(ang) * 90);
        clockCtx.lineTo(128 + Math.cos(ang) * 106, 128 + Math.sin(ang) * 106);
        clockCtx.stroke();
      }
      clockCtx.fillStyle = '#64748b';
      clockCtx.font = 'bold 16px system-ui, sans-serif';
      clockCtx.textAlign = 'center';
      clockCtx.fillText('IST', 128, 178);
      const sec = ist.seconds;
      const min = ist.minutes + sec / 60;
      const hr = (ist.hours % 12) + min / 60;
      const drawHand = (ang: number, len: number, width: number, color: string) => {
        clockCtx.strokeStyle = color;
        clockCtx.lineWidth = width;
        clockCtx.lineCap = 'round';
        clockCtx.beginPath();
        clockCtx.moveTo(128, 128);
        clockCtx.lineTo(128 + Math.cos(ang) * len, 128 + Math.sin(ang) * len);
        clockCtx.stroke();
      };
      drawHand((hr / 12) * Math.PI * 2 - Math.PI / 2, 58, 7, '#0f172a');
      drawHand((min / 60) * Math.PI * 2 - Math.PI / 2, 82, 5, '#1e293b');
      drawHand((sec / 60) * Math.PI * 2 - Math.PI / 2, 92, 2.5, '#dc2626');
      clockCtx.fillStyle = '#0f172a';
      clockCtx.beginPath();
      clockCtx.arc(128, 128, 6, 0, Math.PI * 2);
      clockCtx.fill();
      clockTex.needsUpdate = true;
    };
    drawLiveClock();
    const wallClock = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.55, 24)),
      track(makeStandardMat({ map: clockTex, roughness: 0.35 })),
    );
    wallClock.position.set(1.2, 2.95, -hd + 0.24);
    group.add(wallClock);

    // Real-Date Wall Calendar synced to IST (UTC+5:30)
    const calCanvas = document.createElement('canvas');
    calCanvas.width = 256;
    calCanvas.height = 320;
    const cctx = calCanvas.getContext('2d')!;
    const istDate = getIndiaClockParts(new Date());
    cctx.fillStyle = '#f8fafc';
    cctx.fillRect(0, 0, 256, 320);
    cctx.fillStyle = '#b91c1c';
    cctx.fillRect(0, 0, 256, 86);
    cctx.fillStyle = '#fef2f2';
    cctx.font = 'bold 30px system-ui, sans-serif';
    cctx.textAlign = 'center';
    cctx.fillText(istDate.monthLong.toUpperCase(), 128, 54);
    cctx.fillStyle = '#0f172a';
    cctx.font = 'bold 112px system-ui, sans-serif';
    cctx.fillText(String(istDate.day), 128, 206);
    cctx.fillStyle = '#475569';
    cctx.font = 'bold 24px system-ui, sans-serif';
    cctx.fillText(`${istDate.weekdayShort} · ${istDate.year} IST`, 128, 258);
    cctx.strokeStyle = '#cbd5e1';
    cctx.lineWidth = 8;
    cctx.strokeRect(4, 4, 248, 312);
    const calTex = track(new THREE.CanvasTexture(calCanvas));
    calTex.colorSpace = THREE.SRGBColorSpace;
    const wallCal = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.76, 0.95)),
      track(makeStandardMat({ map: calTex, roughness: 0.65 })),
    );
    wallCal.position.set(2.8, 2.55, -hd + 0.24);
    group.add(wallCal);

    // Light switch plate near entrance
    const switchPlate = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.22, 0.3, 0.04)),
      track(makeStandardMat({ color: 0xf1f5f9, roughness: 0.3 })),
    );
    switchPlate.position.set(2.4, 1.35, hd - 0.24);
    group.add(switchPlate);

    // Interactive states
    const propState = {
      drawerOpen: false,
      fridgeOpen: false,
      tapOn: false,
      lightsOn: homeLightsOn,
      kettleOn: false,
      lastClockSec: -1,
    };

    const interactiveZones: InteriorSceneRef['interactiveZones'] = [
      { id: 'drawer', label: 'Open/Close Drawer', x: bedX + 1.55, z: bedZ - 0.1, radius: 1.9 },
      { id: 'fridge', label: 'Open/Close Fridge', x: kitX - 1.35, z: 2.75, radius: 2.2 },
      { id: 'tap', label: 'Turn Tap On/Off', x: kitX - 1.25, z: 0.85, radius: 2.0 },
      { id: 'kettle', label: 'Switch Kettle On/Off', x: kitX - 1.25, z: -0.9, radius: 2.0 },
      { id: 'lights', label: 'Flip Light Switch', x: 2.4, z: hd - 1.2, radius: 2.1 },
    ];

    const toggleProp: NonNullable<InteriorSceneRef['toggleProp']> = (id) => {
      if (id === 'drawer') {
        propState.drawerOpen = !propState.drawerOpen;
        return propState.drawerOpen ? 'Drawer opened' : 'Drawer closed';
      }
      if (id === 'fridge') {
        propState.fridgeOpen = !propState.fridgeOpen;
        fridgeLight.intensity = propState.fridgeOpen ? 1.8 : 0;
        return propState.fridgeOpen ? 'Fridge opened — fresh food inside' : 'Fridge closed';
      }
      if (id === 'tap') {
        propState.tapOn = !propState.tapOn;
        waterStream.visible = propState.tapOn;
        return propState.tapOn ? 'Water tap running' : 'Water tap turned off';
      }
      if (id === 'kettle') {
        propState.kettleOn = !propState.kettleOn;
        kettleSteam.visible = propState.kettleOn;
        return propState.kettleOn ? 'Kettle boiling — kahwa ready soon!' : 'Kettle switched off';
      }
      if (id === 'lights') {
        propState.lightsOn = !propState.lightsOn;
        for (const pt of roomLights) pt.intensity = propState.lightsOn ? 1.55 : 0.08;
        lampShadeMat.emissiveIntensity = propState.lightsOn ? 1.4 : 0.08;
        return propState.lightsOn ? 'Home lights ON' : 'Home lights OFF';
      }
      return null;
    };

    const updateInteriorLive: NonNullable<InteriorSceneRef['updateInteriorLive']> = (elapsed) => {
      const targetDrawerZ = propState.drawerOpen ? bedZ - 0.5 : bedZ - 0.82;
      drawerMesh.position.z = THREE.MathUtils.lerp(drawerMesh.position.z, targetDrawerZ, 0.14);
      const targetFridgeYaw = propState.fridgeOpen ? -1.45 : 0;
      fridgeDoorPivot.rotation.y = THREE.MathUtils.lerp(fridgeDoorPivot.rotation.y, targetFridgeYaw, 0.12);
      if (propState.tapOn) {
        waterStream.scale.set(1 + Math.sin(elapsed * 22) * 0.15, 1, 1 + Math.cos(elapsed * 19) * 0.15);
      }
      if (propState.kettleOn) {
        kettleSteam.position.y = 1.32 + ((elapsed * 0.45) % 0.55);
        kettleSteam.scale.setScalar(0.8 + ((elapsed * 0.45) % 0.55) * 1.4);
      }
      const sec = new Date().getSeconds();
      if (sec !== propState.lastClockSec) {
        propState.lastClockSec = sec;
        drawLiveClock();
      }
    };

    void title;

    return {
      group,
      halfW: hw - 0.9,
      halfD: hd - 0.9,
      spawnX: 0,
      spawnZ: hd - 2.4,
      exitX,
      exitZ,
      totalFloors,
      floorHeight,
      ramps,
      obstacleBoxes,
      stairTopZone,
      npcCount: npcMeshes.length,
      npcMeshes,
      gymStations,
      showroomCars,
      classroomSeatZone,
      computerZone,
      macZone,
      windowsPcZone,
      dressingZone,
      bookshelfZone,
      chairZone,
      bedZone,
      roomLights,
      fireLight,
      interactiveZones,
      toggleProp,
      updateInteriorLive,
      dispose: () => {
        for (const d of disposables) d.dispose();
      },
    };
  }

  void title;

  return {
    group,
    halfW: hw - 0.9,
    halfD: hd - 0.9,
    spawnX: 0,
    spawnZ: hd - 2.4,
    exitX,
    exitZ,
    totalFloors,
    floorHeight,
    ramps,
    obstacleBoxes,
    stairTopZone,
    npcCount: npcMeshes.length,
    npcMeshes,
    gymStations,
    showroomCars,
    classroomSeatZone,
    computerZone,
    macZone,
    windowsPcZone,
    dressingZone,
    bookshelfZone,
    chairZone,
    bedZone,
    roomLights,
    fireLight,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function createMountainWindowTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const sky = ctx.createLinearGradient(0, 0, 0, 256);
  sky.addColorStop(0, '#1e3a5f');
  sky.addColorStop(0.45, '#5b9bd5');
  sky.addColorStop(0.75, '#f6d5b0');
  sky.addColorStop(1, '#dbeafe');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 512, 256);
  // Sun disc
  ctx.fillStyle = '#fffbeb';
  ctx.beginPath();
  ctx.arc(370, 92, 28, 0, Math.PI * 2);
  ctx.fill();
  // Distant peaks
  ctx.fillStyle = '#64748b';
  ctx.beginPath();
  ctx.moveTo(0, 200);
  ctx.lineTo(95, 96);
  ctx.lineTo(188, 168);
  ctx.lineTo(285, 76);
  ctx.lineTo(390, 152);
  ctx.lineTo(465, 108);
  ctx.lineTo(512, 165);
  ctx.lineTo(512, 256);
  ctx.lineTo(0, 256);
  ctx.closePath();
  ctx.fill();
  // Snow caps
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.moveTo(285, 76);
  ctx.lineTo(246, 118);
  ctx.lineTo(278, 108);
  ctx.lineTo(318, 122);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(95, 96);
  ctx.lineTo(66, 132);
  ctx.lineTo(96, 120);
  ctx.lineTo(126, 136);
  ctx.closePath();
  ctx.fill();
  // Pine silhouettes foreground
  ctx.fillStyle = '#0f2d27';
  for (let x = 14; x < 512; x += 36) {
    const h = 38 + ((x * 17) % 28);
    ctx.beginPath();
    ctx.moveTo(x, 256 - h);
    ctx.lineTo(x - 16, 256);
    ctx.lineTo(x + 16, 256);
    ctx.closePath();
    ctx.fill();
  }
  // Window mullions
  ctx.strokeStyle = '#3b2618';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 256);
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createComputerScreenTexture(label = 'UNRULED OS', accent = '#38bdf8'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 256, 144);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(0.5, accent);
  bg.addColorStop(1, '#312e81');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 144);
  const cols = ['#ef4444', '#ec4899', '#38bdf8', '#f97316', '#a855f7'];
  cols.forEach((col, i) => {
    ctx.fillStyle = col;
    ctx.fillRect(16 + i * 28, 20, 20, 20);
  });
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(label, 16, 86);
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 124, 256, 20);
  ctx.fillStyle = accent;
  ctx.fillRect(8, 128, 18, 12);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createClassroomBoardTexture(
  heading: string,
  topic: string,
  formula: string,
  footer: string,
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#143326';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 10;
  ctx.strokeRect(5, 5, 502, 246);
  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 26px sans-serif';
  ctx.fillText(heading.slice(0, 32), 26, 56);
  ctx.fillStyle = '#f8fafc';
  ctx.font = '20px sans-serif';
  ctx.fillText(topic.slice(0, 38), 26, 106);
  ctx.fillStyle = '#7dd3fc';
  ctx.font = 'bold 22px monospace';
  ctx.fillText(formula.slice(0, 34), 26, 162);
  ctx.fillStyle = '#bbf7d0';
  ctx.font = '18px sans-serif';
  ctx.fillText(footer, 26, 214);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function addFireplace(
  group: THREE.Group,
  x: number,
  z: number,
  track: <T extends THREE.BufferGeometry | THREE.Material>(m: T) => T,
): THREE.PointLight {
  const stone = track(new THREE.MeshStandardMaterial({ color: 0x5d646b, roughness: 0.92 }));
  const mantle = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 2.5, 0.9)), stone);
  mantle.position.set(x, 1.25, z);
  const fire = new THREE.Mesh(
    track(new THREE.ConeGeometry(0.58, 0.95, 7)),
    track(new THREE.MeshStandardMaterial({ color: 0xffa030, emissive: 0xff6b1a, emissiveIntensity: 2.6 })),
  );
  fire.position.set(x, 0.62, z + 0.48);
  const fLight = new THREE.PointLight(0xff8c3a, 3.8, 12, 1.5);
  fLight.position.set(x, 1.2, z + 1.0);
  group.add(mantle, fire, fLight);
  return fLight;
}
