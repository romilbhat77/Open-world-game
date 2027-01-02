import * as THREE from 'three';
import { MANSION_ESTATE } from '../cityLayout';
import { AABB } from '../physics/deterministicPhysics';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';
import { GameTextures } from '../textures';

export interface EstateWallBox extends AABB {
  floor?: 1 | 2;
}

export interface EstateRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  axis: 'x' | 'z';
  yStart: number;
  yEnd: number;
}

export interface EstateDeck {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

export interface EstateInteractiveZone {
  id: string;
  x: number;
  z: number;
  radius: number;
  floor: 1 | 2;
  label?: string;
}

export interface EstateSeatZone {
  x: number;
  z: number;
  seatX: number;
  seatZ: number;
  seatY: number;
  yaw: number;
  radius: number;
  floor: 1 | 2;
}

export interface EstateBedZone {
  x: number;
  z: number;
  lieX: number;
  lieY: number;
  lieZ: number;
  yaw: number;
  radius: number;
  floor: 1 | 2;
}

export interface EstateHorse {
  id: 'horse_black' | 'horse_white';
  name: string;
  coatColor: 'black' | 'white';
  group: THREE.Group;
  neckPivot: THREE.Group;
  tailPivot: THREE.Group;
  legs: {
    fl: THREE.Group;
    fr: THREE.Group;
    bl: THREE.Group;
    br: THREE.Group;
  };
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  gaitPhase: number;
  homeX: number;
  homeZ: number;
  homeYaw: number;
}

export interface EstateSupercarPad {
  id: string;
  fileName: string;
  displayName: string;
  color: number;
  x: number;
  z: number;
  yaw: number;
}

export interface BuiltMansionEstate {
  group: THREE.Group;
  exteriorBoxes: AABB[];
  gateClosedBox: AABB;
  floor1Boxes: AABB[];
  floor2Boxes: AABB[];
  stairRamps: EstateRamp[];
  floor2Decks: EstateDeck[];
  houseBounds: AABB;
  gateZone: { x: number; z: number; radius: number };
  gateLeftPivot: THREE.Group;
  gateRightPivot: THREE.Group;
  gateAngle: number;
  windowsPcZone: EstateInteractiveZone;
  macZone: EstateInteractiveZone;
  bookshelfZones: EstateInteractiveZone[];
  dressingZone: EstateInteractiveZone;
  tvZones: EstateInteractiveZone[];
  remoteZones: EstateInteractiveZone[];
  chairZones: EstateSeatZone[];
  bedZones: EstateBedZone[];
  remoteMeshes: THREE.Object3D[];
  smartTvCtx: CanvasRenderingContext2D;
  smartTvTex: THREE.CanvasTexture;
  horses: EstateHorse[];
  supercarPads: EstateSupercarPad[];
  skipRoots: Set<THREE.Object3D>;
  setGateOpen: (open: boolean, dt: number) => void;
  updateHorses: (dt: number, elapsed: number, riddenHorse: EstateHorse | null) => void;
  dispose: () => void;
}

function buildEstateHorseMesh(
  id: 'horse_black' | 'horse_white',
  name: string,
  coatColor: 'black' | 'white',
  homeX: number,
  homeZ: number,
  homeYaw: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
): EstateHorse {
  const g = new THREE.Group();
  g.userData.noMerge = true;
  g.userData.dynamic = true;
  g.userData.horseId = id;

  const isBlack = coatColor === 'black';
  const coatMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isBlack ? 0x18181b : 0xf8fafc,
      roughness: isBlack ? 0.42 : 0.48,
      metalness: isBlack ? 0.08 : 0.04,
    }),
  );
  const maneMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isBlack ? 0x09090b : 0xe2e8f0,
      roughness: 0.72,
    }),
  );
  const hoofMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isBlack ? 0x0f172a : 0x475569,
      roughness: 0.6,
    }),
  );
  const saddleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: isBlack ? 0x7c2d12 : 0xb45309,
      roughness: 0.52,
    }),
  );
  const metalMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.25,
      metalness: 0.85,
    }),
  );

  // Sculpted Horse Barrel + Chest + Croup
  const barrel = new THREE.Mesh(trackGeo(new THREE.CapsuleGeometry(0.42, 1.15, 6, 14)), coatMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 1.36, 0);
  barrel.castShadow = true;
  g.add(barrel);

  const chest = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.44, 12, 10)), coatMat);
  chest.scale.set(0.95, 1.05, 1.0);
  chest.position.set(0, 1.38, 0.52);
  g.add(chest);

  const croup = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.43, 12, 10)), coatMat);
  croup.position.set(0, 1.37, -0.56);
  g.add(croup);

  // Leather Saddle + Gold Stirrups + Blanket
  const blanket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.88, 0.14, 0.86)), saddleMat);
  blanket.position.set(0, 1.72, 0.02);
  const saddle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.68, 0.18, 0.62)), saddleMat);
  saddle.position.set(0, 1.82, 0.02);
  const pommel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.18, 0.16)), saddleMat);
  pommel.position.set(0, 1.9, 0.26);
  g.add(blanket, saddle, pommel);

  for (const sx of [-0.42, 0.42]) {
    const strap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.55, 0.08)), saddleMat);
    strap.position.set(sx, 1.48, 0.08);
    const stirrup = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.09, 0.022, 6, 10)), metalMat);
    stirrup.position.set(sx, 1.18, 0.08);
    g.add(strap, stirrup);
  }

  // Articulated Neck & Head
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 1.48, 0.62);
  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.28, 0.88, 12)), coatMat);
  neck.rotation.x = 0.56;
  neck.position.set(0, 0.32, 0.22);
  neckPivot.add(neck);

  const mane = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.78, 0.14)), maneMat);
  mane.rotation.x = 0.56;
  mane.position.set(0, 0.38, 0.1);
  neckPivot.add(mane);

  const head = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.3, 0.62)), coatMat);
  head.rotation.x = 0.45;
  head.position.set(0, 0.68, 0.54);
  neckPivot.add(head);

  const snout = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.21, 0.21, 0.3)), coatMat);
  snout.rotation.x = 0.48;
  snout.position.set(0, 0.56, 0.74);
  neckPivot.add(snout);

  for (const ex of [-0.1, 0.1]) {
    const ear = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.055, 0.18, 6)), coatMat);
    ear.position.set(ex, 0.9, 0.42);
    const eye = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.036, 8, 6)), hoofMat);
    eye.position.set(ex * 1.35, 0.75, 0.58);
    neckPivot.add(ear, eye);
  }

  const bridle = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.3, 0.05, 0.08)), metalMat);
  bridle.position.set(0, 0.6, 0.7);
  neckPivot.add(bridle);
  g.add(neckPivot);

  // Articulated Flowing Tail
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 1.48, -0.84);
  const tail = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.14, 0.92, 8)), maneMat);
  tail.rotation.x = 0.36;
  tail.position.set(0, -0.38, -0.14);
  tailPivot.add(tail);
  g.add(tailPivot);

  // 4 Articulated Legs
  const makeLeg = (lx: number, lz: number): THREE.Group => {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, 1.15, lz);
    const upper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.08, 0.58, 8)), coatMat);
    upper.position.y = -0.26;
    const lower = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.065, 0.52, 8)), coatMat);
    lower.position.y = -0.78;
    const hoof = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.075, 0.09, 0.14, 8)), hoofMat);
    hoof.position.y = -1.08;
    legPivot.add(upper, lower, hoof);
    g.add(legPivot);
    return legPivot;
  };

  const legs = {
    fl: makeLeg(-0.22, 0.54),
    fr: makeLeg(0.22, 0.54),
    bl: makeLeg(-0.22, -0.58),
    br: makeLeg(0.22, -0.58),
  };

  g.position.set(homeX, 0.02, homeZ);
  g.rotation.y = homeYaw;

  return {
    id,
    name,
    coatColor,
    group: g,
    neckPivot,
    tailPivot,
    legs,
    x: homeX,
    y: 0.02,
    z: homeZ,
    yaw: homeYaw,
    speed: 0,
    gaitPhase: isBlack ? 0 : 1.7,
    homeX,
    homeZ,
    homeYaw,
  };
}

export function buildMansionEstate(textures: GameTextures): BuiltMansionEstate {
  const group = new THREE.Group();
  group.name = 'LuxuryMansionEstate';
  const staticGroup = new THREE.Group();
  staticGroup.name = 'MansionStaticShell';
  group.add(staticGroup);

  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const extraTex: THREE.Texture[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    mats.push(m);
    return m;
  };

  const skipRoots = new Set<THREE.Object3D>();
  const exteriorBoxes: AABB[] = [];
  const floor1Boxes: AABB[] = [];
  const floor2Boxes: AABB[] = [];
  const stairRamps: EstateRamp[] = [];
  const floor2Decks: EstateDeck[] = [];
  const remoteMeshes: THREE.Object3D[] = [];

  const pushBox = (arr: AABB[], cx: number, cz: number, hw: number, hd: number) => {
    arr.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd });
  };
  const pushRect = (arr: AABB[], minX: number, maxX: number, minZ: number, maxZ: number) => {
    arr.push({ minX, maxX, minZ, maxZ });
  };

  // Estate bounds
  const E_MIN_X = MANSION_ESTATE.minX; // -158
  const E_MAX_X = MANSION_ESTATE.maxX; // -46
  const E_MIN_Z = MANSION_ESTATE.minZ; // -288
  const E_MAX_Z = MANSION_ESTATE.maxZ; // -188 (gate along -190)

  // Mansion interior footprint: x in [-120, -84] (width 36m), z in [-262, -224] (depth 38m)
  const H_MIN_X = -120;
  const H_MAX_X = -84;
  const H_MIN_Z = -262;
  const H_MAX_Z = -224;
  const F2_Y = 4.92;
  const ROOF_Y = 9.85;
  const houseBounds: AABB = { minX: H_MIN_X, maxX: H_MAX_X, minZ: H_MIN_Z - 1, maxZ: H_MAX_Z + 5.5 };

  // Shared materials pool
  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const getMat = (
    color: number,
    roughness = 0.72,
    metalness = 0.06,
    map?: THREE.Texture,
    emissive = 0,
    emissiveIntensity = 0,
  ): THREE.MeshStandardMaterial => {
    const key = `${color}_${Math.round(roughness * 100)}_${Math.round(metalness * 100)}_${map?.uuid ?? ''}_${emissive}_${Math.round(emissiveIntensity * 100)}`;
    let m = matCache.get(key);
    if (!m) {
      m = trackMat(
        new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          ...(map ? { map } : {}),
          ...(emissive ? { emissive, emissiveIntensity } : {}),
        }),
      );
      matCache.set(key, m);
    }
    return m;
  };

  const lawnMat = getMat(0x2e8b3c, 0.94);
  const patioStoneMat = getMat(0xd6cfc2, 0.8, 0.04, textures.interiorTileMap);
  const courtyardAsphaltMat = getMat(0x3a404a, 0.84, 0.06, textures.asphaltMap);
  const perimWallMat = getMat(0xede5d7, 0.78, 0.04, textures.plasterMap);
  const goldMat = getMat(0xfacc15, 0.25, 0.82);
  const ironMat = getMat(0x1e293b, 0.35, 0.85);
  const ivoryWallMat = getMat(0xf7f2e7, 0.72, 0.03, textures.plasterMap);
  const marbleFloorMat = getMat(0xfaf7f0, 0.22, 0.08);
  const warmWoodMat = getMat(0x7c4a26, 0.52, 0.06, textures.timberMap);
  const darkWalnutMat = getMat(0x3e2718, 0.48, 0.08, textures.timberMap);
  const f2SlateFloorMat = getMat(0x334155, 0.32, 0.14);
  const f2AccentWallMat = getMat(0x1e293b, 0.46, 0.12);
  const f2WarmSandMat = getMat(0xe7dfd0, 0.68, 0.04, textures.plasterMap);
  const sofaCreamMat = getMat(0xf1ebe0, 0.82);
  const sofaVelvetMat = getMat(0x0f766e, 0.78);
  const oakBarkMat = getMat(0x5c3a21, 0.92);
  const greenLeafMatA = getMat(0x15803d, 0.84);
  const greenLeafMatB = getMat(0x16a34a, 0.82);
  const greenLeafMatC = getMat(0x22c55e, 0.86);
  const hayMat = getMat(0xeab308, 0.92);
  const redBarnMat = getMat(0x991b1b, 0.72);
  const waterMat = getMat(0x0ea5e9, 0.14, 0.38);
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xbae6fd,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.36,
      transmission: 0.4,
    }),
  );

  // Helper to add a static box mesh
  const addBoxMesh = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    parent: THREE.Object3D = staticGroup,
  ): THREE.Mesh => {
    const m = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };

  // -------------------------------------------------------------------------
  // 1. ESTATE GROUNDS, PAVED COURTYARD & CONNECTED DRIVEWAY APRON
  // -------------------------------------------------------------------------
  // Lush Estate Lawn (entire property inside boundary walls, flush y=0.025)
  addBoxMesh(E_MAX_X - E_MIN_X, 0.05, E_MAX_Z - E_MIN_Z, (E_MIN_X + E_MAX_X) * 0.5, 0.025, (E_MIN_Z + E_MAX_Z) * 0.5, lawnMat);

  // Paved Supercar Forecourt & Driveway Motor Court (x in [-132, -84], z in [-224, -190])
  addBoxMesh(48, 0.06, 34, -108, 0.045, -207, courtyardAsphaltMat);
  // Decorative stone border strip around motor court
  addBoxMesh(49.2, 0.05, 1.2, -108, 0.04, -223.8, patioStoneMat);
  // Grand Entry Walkway from South Foyer Door (-102, -224) out to Forecourt
  addBoxMesh(6.5, 0.08, 7.5, -102, 0.055, -221.5, patioStoneMat);
  // North Rear Garden Stone Patio
  addBoxMesh(22, 0.06, 8, -102, 0.045, -266, patioStoneMat);

  // -------------------------------------------------------------------------
  // 2. ESTATE PERIMETER STONE WALL + OPEN GATE GAP AT (-112, -190)
  // -------------------------------------------------------------------------
  // West wall (-157.5)
  addBoxMesh(0.9, 2.5, E_MAX_Z - E_MIN_Z, E_MIN_X + 0.45, 1.25, (E_MIN_Z + E_MAX_Z) * 0.5, perimWallMat);
  pushRect(exteriorBoxes, E_MIN_X - 0.5, E_MIN_X + 1.1, E_MIN_Z, E_MAX_Z);

  // East wall (-46.5)
  addBoxMesh(0.9, 2.5, E_MAX_Z - E_MIN_Z, E_MAX_X - 0.45, 1.25, (E_MIN_Z + E_MAX_Z) * 0.5, perimWallMat);
  pushRect(exteriorBoxes, E_MAX_X - 1.1, E_MAX_X + 0.5, E_MIN_Z, E_MAX_Z);

  // North wall (-287.5)
  addBoxMesh(E_MAX_X - E_MIN_X, 2.5, 0.9, (E_MIN_X + E_MAX_X) * 0.5, 1.25, E_MIN_Z + 0.45, perimWallMat);
  pushRect(exteriorBoxes, E_MIN_X, E_MAX_X, E_MIN_Z - 0.5, E_MIN_Z + 1.1);

  // South Left wall: x in [-158, -118] at z = -190
  addBoxMesh(40, 2.5, 0.9, -138, 1.25, -190, perimWallMat);
  pushRect(exteriorBoxes, -158.2, -117.5, -190.6, -189.4);

  // South Right wall: x in [-106, -46] at z = -190
  addBoxMesh(60, 2.5, 0.9, -76, 1.25, -190, perimWallMat);
  pushRect(exteriorBoxes, -106.5, -45.8, -190.6, -189.4);

  // Twin Grand Stone Gate Pillars flanking Main Gate (-118 and -106, z = -190)
  for (const px of [-118, -106]) {
    addBoxMesh(1.4, 3.8, 1.4, px, 1.9, -190, perimWallMat);
    addBoxMesh(1.65, 0.25, 1.65, px, 3.9, -190, patioStoneMat);
    const orb = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.32, 10, 8)), goldMat);
    orb.position.set(px, 4.3, -190);
    staticGroup.add(orb);
  }

  // Motorized Two-Wing Wrought-Iron & Gold Gate (NEVER merged!)
  const makeGateWing = (dir: 1 | -1): THREE.Group => {
    const wing = new THREE.Group();
    wing.userData.noMerge = true;
    wing.userData.dynamic = true;
    const w = 5.3;
    const frameBot = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.14, 0.12)), ironMat);
    frameBot.position.set(dir * (w * 0.5), 0.3, 0);
    const frameTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, 0.14, 0.12)), ironMat);
    frameTop.position.set(dir * (w * 0.5), 2.35, 0);
    const frameOuter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 2.3, 0.14)), ironMat);
    frameOuter.position.set(dir * w, 1.25, 0);
    wing.add(frameBot, frameTop, frameOuter);
    for (let i = 1; i <= 9; i++) {
      const bar = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.035, 0.035, 2.1, 6)), ironMat);
      bar.position.set(dir * (i * 0.52), 1.32, 0);
      const tip = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.06, 0.18, 6)), goldMat);
      tip.position.set(dir * (i * 0.52), 2.46, 0);
      wing.add(bar, tip);
    }
    const crest = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.42, 0.05, 6, 16)), goldMat);
    crest.position.set(dir * (w * 0.5), 1.45, 0);
    wing.add(crest);
    return wing;
  };

  const gateLeftPivot = makeGateWing(1);
  gateLeftPivot.position.set(-117.35, 0, -190);
  const gateRightPivot = makeGateWing(-1);
  gateRightPivot.position.set(-106.65, 0, -190);
  group.add(gateLeftPivot, gateRightPivot);
  skipRoots.add(gateLeftPivot);
  skipRoots.add(gateRightPivot);

  const gateClosedBox: AABB = { minX: -117.6, maxX: -106.4, minZ: -190.6, maxZ: -189.4 };
  const gateZone = { x: MANSION_ESTATE.gateX, z: MANSION_ESTATE.gateZ, radius: 5.8 };

  // -------------------------------------------------------------------------
  // 3. 12 LUSH GREEN LEAFY TREES (ZERO bare winter trees!)
  // -------------------------------------------------------------------------
  const leafMats = [greenLeafMatA, greenLeafMatB, greenLeafMatC];
  const treeCoords: Array<[number, number, number]> = [
    [-150, -200, 1.15],
    [-150, -222, 1.25],
    [-148, -248, 1.1],
    [-146, -274, 1.3],
    [-130, -278, 1.2],
    [-106, -279, 1.28],
    [-82, -278, 1.18],
    [-55, -272, 1.25],
    [-54, -248, 1.15],
    [-54, -200, 1.2],
    [-86, -198, 1.05],
    [-136, -198, 1.1],
  ];
  treeCoords.forEach(([tx, tz, sc], idx) => {
    const tGroup = new THREE.Group();
    const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24 * sc, 0.36 * sc, 3.2 * sc, 8)), oakBarkMat);
    trunk.position.set(tx, 1.6 * sc, tz);
    tGroup.add(trunk);
    const lMat = leafMats[idx % leafMats.length];
    const mainCanopy = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(2.3 * sc, 1)), lMat);
    mainCanopy.position.set(tx, 4.1 * sc, tz);
    const subA = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.55 * sc, 1)), leafMats[(idx + 1) % 3]);
    subA.position.set(tx - 1.1 * sc, 3.5 * sc, tz + 0.7 * sc);
    const subB = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(1.5 * sc, 1)), leafMats[(idx + 2) % 3]);
    subB.position.set(tx + 1.15 * sc, 3.6 * sc, tz - 0.65 * sc);
    tGroup.add(mainCanopy, subA, subB);
    staticGroup.add(tGroup);
    pushBox(exteriorBoxes, tx, tz, 0.45 * sc, 0.45 * sc);
  });

  // -------------------------------------------------------------------------
  // 4. MINI HORSE FARM & PADDOCK (1 BLACK HORSE + 1 WHITE HORSE)
  // -------------------------------------------------------------------------
  // Paddock x in [-81, -53], z in [-232, -198], with OPEN 4.8m West entry at z in [-214.4, -209.6]
  const addFenceRun = (x1: number, z1: number, x2: number, z2: number) => {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cx = (x1 + x2) * 0.5;
    const cz = (z1 + z2) * 0.5;
    const horiz = Math.abs(x2 - x1) >= Math.abs(z2 - z1);
    for (const ry of [0.55, 1.05]) {
      addBoxMesh(horiz ? len : 0.14, 0.12, horiz ? 0.14 : len, cx, ry, cz, warmWoodMat);
    }
    const posts = Math.max(2, Math.round(len / 3.5));
    for (let i = 0; i <= posts; i++) {
      const t = i / posts;
      addBoxMesh(0.22, 1.35, 0.22, THREE.MathUtils.lerp(x1, x2, t), 0.68, THREE.MathUtils.lerp(z1, z2, t), darkWalnutMat);
    }
    pushBox(exteriorBoxes, cx, cz, horiz ? len * 0.5 : 0.25, horiz ? 0.25 : len * 0.5);
  };

  addFenceRun(-81, -232, -53, -232); // North paddock rail
  addFenceRun(-53, -232, -53, -198); // East paddock rail
  addFenceRun(-81, -198, -53, -198); // South paddock rail
  addFenceRun(-81, -232, -81, -214.5); // West upper section
  addFenceRun(-81, -209.5, -81, -198); // West lower section (4.5m open entry in between!)

  // Wooden Shelter Barn inside Paddock (NE corner x in [-63, -54], z in [-230, -221])
  addBoxMesh(9.0, 0.12, 8.2, -58.5, 0.06, -225.5, patioStoneMat);
  addBoxMesh(9.2, 0.28, 8.6, -58.5, 3.65, -225.5, redBarnMat);
  addBoxMesh(9.0, 3.5, 0.45, -58.5, 1.75, -229.6, warmWoodMat); // North stable wall
  addBoxMesh(0.45, 3.5, 8.2, -54.1, 1.75, -225.5, warmWoodMat); // East stable wall
  pushRect(exteriorBoxes, -63, -54, -230, -221);
  for (const sx of [-62.8, -54.2]) {
    addBoxMesh(0.28, 3.55, 0.28, sx, 1.78, -221.6, darkWalnutMat);
  }
  // Golden Hay Bales & Water Trough
  for (let i = 0; i < 3; i++) {
    addBoxMesh(1.3, 0.72, 0.9, -68.5 + i * 1.45, 0.36, -229.5, hayMat);
  }
  addBoxMesh(2.4, 0.65, 1.0, -76, 0.32, -229.5, darkWalnutMat);
  addBoxMesh(2.1, 0.52, 0.76, -76, 0.44, -229.5, waterMat);

  // Two Rideable Articulated Horses (Black & White)
  const blackHorse = buildEstateHorseMesh(
    'horse_black',
    'Sultan (Black Stallion)',
    'black',
    -72.5,
    -216.5,
    Math.PI * 0.85,
    trackGeo,
    trackMat,
  );
  const whiteHorse = buildEstateHorseMesh(
    'horse_white',
    'Blizzard (White Arabian)',
    'white',
    -64.5,
    -210.5,
    -Math.PI * 0.65,
    trackGeo,
    trackMat,
  );
  const horses = [blackHorse, whiteHorse];
  for (const h of horses) {
    group.add(h.group);
    skipRoots.add(h.group);
  }

  // -------------------------------------------------------------------------
  // 5. 5 FULL-DETAIL .GLB SUPERCARS PARKING PADS ON COURTYARD
  // -------------------------------------------------------------------------
  const supercarPads: EstateSupercarPad[] = [
    {
      id: 'mansion_ferrari',
      fileName: 'car_ferrari_supercar.glb',
      displayName: 'Ferrari F8 Supercar',
      color: 0xdc2626,
      x: -127.0,
      z: -206,
      yaw: 0.28,
    },
    {
      id: 'mansion_mercedes',
      fileName: 'car_luxury_concept.glb',
      displayName: 'Mercedes Vision Concept',
      color: 0xe2e8f0,
      x: -119.5,
      z: -211,
      yaw: 0.14,
    },
    {
      id: 'mansion_bmw',
      fileName: 'car_classic_coupe.glb',
      displayName: 'BMW M8 Gran Coupe',
      color: 0x1d4ed8,
      x: -104.5,
      z: -211,
      yaw: -0.14,
    },
    {
      id: 'mansion_scorpio',
      fileName: 'suv_luxury_patrol.glb',
      displayName: 'Mahindra Scorpio SUV',
      color: 0x0f172a,
      x: -97.0,
      z: -206,
      yaw: -0.28,
    },
    {
      id: 'mansion_wedge',
      fileName: 'pf_wedge-coupe-80s-9f8b5e.glb',
      displayName: 'Sports Wedge Coupe',
      color: 0xfacc15,
      x: -90.5,
      z: -199,
      yaw: -0.46,
    },
  ];

  // Subtle painted parking bay borders under the 5 supercars
  const bayMarkMat = getMat(0xf8fafc, 0.7);
  for (const pad of supercarPads) {
    const line = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.02, 5.2)), getMat(0x1f242c, 0.85));
    line.position.set(pad.x, 0.08, pad.z);
    line.rotation.y = pad.yaw;
    staticGroup.add(line);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.03, 0.12)), bayMarkMat);
    bar.position.set(pad.x, 0.095, pad.z);
    bar.rotation.y = pad.yaw;
    staticGroup.add(bar);
  }

  // -------------------------------------------------------------------------
  // 6. 2-STORY LUXURY MANSION ARCHITECTURE (GROUND FLOOR + FLOOR 2)
  // -------------------------------------------------------------------------
  // Ground Floor Slab
  addBoxMesh(36.8, 0.08, 38.8, -102, 0.04, -243, marbleFloorMat);
  // South Front Portico Columns flanking Open 5m Entrance (x in [-104.5, -99.5])
  for (const cx of [-105.5, -98.5]) {
    const col = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.42, 0.48, 4.9, 12)), ivoryWallMat);
    col.position.set(cx, 2.45, -221.2);
    staticGroup.add(col);
    pushBox(exteriorBoxes, cx, -221.2, 0.55, 0.55);
  }

  // Helper to add a wall segment with synced Floor 1 or Floor 2 collider
  const addF1Wall = (w: number, d: number, x: number, z: number, mat: THREE.Material = ivoryWallMat) => {
    addBoxMesh(w, 4.88, d, x, 2.44, z, mat);
    pushBox(floor1Boxes, x, z, w * 0.5, d * 0.5);
  };
  const addF2Wall = (w: number, d: number, x: number, z: number, h = 4.6, mat: THREE.Material = f2WarmSandMat) => {
    addBoxMesh(w, h, d, x, F2_Y + h * 0.5, z, mat);
    pushBox(floor2Boxes, x, z, w * 0.5, d * 0.5);
  };

  // --- FLOOR 1 EXTERIOR PERIMETER WALLS (with Open South & North Doors!) ---
  // South Wall (-224): Left x in [-120, -104.5] (w=15.5), Right x in [-99.5, -84] (w=15.5) -> Open 5m Foyer Door!
  addF1Wall(15.5, 0.5, -112.25, -224);
  addF1Wall(15.5, 0.5, -91.75, -224);
  // Transom beam over South Main Door
  addBoxMesh(5.2, 1.35, 0.55, -102, 4.2, -224, ivoryWallMat);

  // North Wall (-262): Left x in [-120, -104.5], Right x in [-99.5, -84] -> Open 5m Garden Door!
  addF1Wall(15.5, 0.5, -112.25, -262);
  addF1Wall(15.5, 0.5, -91.75, -262);
  addBoxMesh(5.2, 1.35, 0.55, -102, 4.2, -262, ivoryWallMat);

  // West Wall (-120) & East Wall (-84)
  addF1Wall(0.5, 38.0, -120, -243);
  addF1Wall(0.5, 38.0, -84, -243);

  // --- FLOOR 1 INTERIOR PARTITIONS (with generous 4m+ open archways!) ---
  // Foyer <-> Study/Library (x = -108): Wall z in [-244, -238] & [-231, -224] -> Open 7m archway z in [-238, -231]
  addF1Wall(0.35, 6.0, -108, -241);
  addF1Wall(0.35, 7.0, -108, -227.5);
  // Study <-> Mandir (z = -244): Wall x in [-120, -113.5] -> Open archway x in [-113.5, -108]
  addF1Wall(6.5, 0.35, -116.75, -244);

  // Foyer <-> Living/TV Lounge (x = -96): Wall z in [-244, -238] & [-231, -224] -> Open 7m archway
  addF1Wall(0.35, 6.0, -96, -241);
  addF1Wall(0.35, 7.0, -96, -227.5);
  // Living <-> Kitchen/Bath (z = -244): Wall x in [-90.5, -84] -> Open archway x in [-96, -90.5]
  addF1Wall(6.5, 0.35, -87.25, -244);

  // Grand Chandelier & Welcome Runner in Foyer
  addBoxMesh(3.4, 0.03, 14.0, -102, 0.09, -233, getMat(0x991b1b, 0.85));
  const f1Chandelier = new THREE.Mesh(trackGeo(new THREE.OctahedronGeometry(0.65, 1)), goldMat);
  f1Chandelier.position.set(-102, 4.1, -232);
  staticGroup.add(f1Chandelier);

  // -------------------------------------------------------------------------
  // 7. FLOOR 1 DUAL-OS WORKSTATIONS (WINDOWS 11 + MACBOOK) & GRAND LIBRARY
  // -------------------------------------------------------------------------
  // Windows 11 PC Desk at (-116.2, -229.5) facing East
  addBoxMesh(1.2, 0.78, 2.8, -116.5, 0.4, -229.5, darkWalnutMat);
  pushBox(floor1Boxes, -116.5, -229.5, 0.65, 1.45);
  const winTower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.52, 0.48)), getMat(0x0f172a, 0.3, 0.6));
  winTower.position.set(-116.6, 1.05, -230.45);
  staticGroup.add(winTower);
  const winMonitor = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.08, 0.62, 1.1)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.72 })),
  );
  winMonitor.position.set(-116.4, 1.18, -229.4);
  winMonitor.userData.isWindowsPc = true;
  winMonitor.userData.isComputerScreen = true;
  winMonitor.userData.noMerge = true;
  group.add(winMonitor);
  skipRoots.add(winMonitor);

  // Apple MacBook Pro Desk at (-116.2, -238.5)
  addBoxMesh(1.2, 0.78, 2.6, -116.5, 0.4, -238.5, warmWoodMat);
  pushBox(floor1Boxes, -116.5, -238.5, 0.65, 1.35);
  const macBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.42, 0.03, 0.56)), getMat(0xcbd5e1, 0.25, 0.85));
  macBase.position.set(-116.25, 0.81, -238.5);
  const macScreen = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(0.03, 0.38, 0.54)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, emissive: 0x7c3aed, emissiveIntensity: 0.75 })),
  );
  macScreen.position.set(-116.45, 0.99, -238.5);
  macScreen.rotation.z = -0.18;
  macScreen.userData.isMacScreen = true;
  macScreen.userData.noMerge = true;
  group.add(macBase, macScreen);
  skipRoots.add(macScreen);

  const windowsPcZone: EstateInteractiveZone = { id: 'win_pc', x: -114.4, z: -229.5, radius: 2.8, floor: 1 };
  const macZone: EstateInteractiveZone = { id: 'mac_pc', x: -114.4, z: -238.5, radius: 2.8, floor: 1 };

  // 3 Interactive Floor-to-Ceiling Bookcases (Crores of Books Library!)
  const bookPalette = [0xdc2626, 0x2563eb, 0x16a34a, 0xeab308, 0x7c3aed, 0xf97316];
  const makeBookcase = (bx: number, bz: number, rotY: number) => {
    const bg = new THREE.Group();
    bg.userData.isBookshelf = true;
    bg.userData.noMerge = true;
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rotY;
    const frame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 3.2, 0.65)), darkWalnutMat);
    frame.position.y = 1.6;
    frame.userData.isBookshelf = true;
    bg.add(frame);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 10; col++) {
        const bk = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(0.24, 0.44, 0.46)),
          getMat(bookPalette[(row * 5 + col) % bookPalette.length], 0.65),
        );
        bk.position.set(-1.35 + col * 0.3, 0.55 + row * 0.68, 0.14);
        bk.userData.isBookshelf = true;
        bg.add(bk);
      }
    }
    group.add(bg);
    skipRoots.add(bg);
  };
  makeBookcase(-119.3, -234, Math.PI / 2);
  pushBox(floor1Boxes, -119.3, -234, 0.45, 1.8);
  makeBookcase(-113.5, -243.4, 0);
  pushBox(floor1Boxes, -113.5, -243.4, 1.8, 0.45);
  makeBookcase(-111.0, -224.6, Math.PI);
  pushBox(floor1Boxes, -111.0, -224.6, 1.8, 0.45);

  const bookshelfZones: EstateInteractiveZone[] = [
    { id: 'book_west', x: -117.5, z: -234, radius: 2.9, floor: 1, label: 'Mansion Grand Study Library' },
    { id: 'book_north', x: -113.5, z: -241.6, radius: 2.9, floor: 1, label: 'Mansion Archive Shelves' },
    { id: 'book_south', x: -111.0, z: -226.4, radius: 2.9, floor: 1, label: 'Mansion World Encyclopedia' },
  ];

  // Floor 1 Sacred Mandir Room (NW)
  addBoxMesh(3.8, 0.35, 2.2, -114, 0.18, -260.2, patioStoneMat);
  addBoxMesh(2.6, 2.4, 1.1, -114, 1.5, -260.4, goldMat);
  pushBox(floor1Boxes, -114, -260.2, 2.0, 1.2);
  addBoxMesh(1.4, 0.85, 0.9, -114, 0.45, -256.5, getMat(0xf97316, 0.65));

  // Floor 1 Kitchen & Dining Room (NE)
  addBoxMesh(4.4, 0.95, 1.4, -89.5, 0.48, -256.5, patioStoneMat); // Kitchen island
  pushBox(floor1Boxes, -89.5, -256.5, 2.25, 0.75);
  addBoxMesh(1.1, 2.3, 1.0, -85.2, 1.15, -260.2, getMat(0xe2e8f0, 0.28, 0.6)); // Fridge
  addBoxMesh(3.0, 0.82, 1.7, -90, 0.42, -250.0, warmWoodMat); // Dining table
  pushBox(floor1Boxes, -90, -250.0, 1.55, 0.9);

  // -------------------------------------------------------------------------
  // 8. SHARED LIVE SMART TV CANVAS (AIRTEL DIGITAL TV DTH) + FLOOR 1 & FLOOR 2 TVS + TABLE REMOTES
  // -------------------------------------------------------------------------
  const smartTvCanvas = document.createElement('canvas');
  smartTvCanvas.width = 512;
  smartTvCanvas.height = 288;
  const smartTvCtx = smartTvCanvas.getContext('2d')!;
  smartTvCtx.fillStyle = '#070a0f';
  smartTvCtx.fillRect(0, 0, 512, 288);
  const smartTvTex = new THREE.CanvasTexture(smartTvCanvas);
  smartTvTex.colorSpace = THREE.SRGBColorSpace;
  extraTex.push(smartTvTex);

  const tvScreenMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: smartTvTex,
    }),
  );

  // Physical Table Remote helper (never merged!)
  const buildTableRemote = (rx: number, ry: number, rz: number, rotY: number) => {
    const rGroup = new THREE.Group();
    rGroup.userData.isTvRemote = true;
    rGroup.userData.noMerge = true;
    rGroup.position.set(rx, ry, rz);
    rGroup.rotation.y = rotY;
    const body = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.11, 0.03, 0.34)),
      getMat(0x0f172a, 0.32, 0.35),
    );
    body.userData.isTvRemote = true;
    const pwrBtn = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.018, 8)),
      getMat(0xef4444, 0.35, 0.2, undefined, 0xdc2626, 0.55),
    );
    pwrBtn.position.set(-0.025, 0.018, -0.12);
    pwrBtn.userData.isTvRemote = true;
    const dpad = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.03, 0.03, 0.016, 12)),
      getMat(0x38bdf8, 0.35, 0.4, undefined, 0x0284c7, 0.35),
    );
    dpad.position.set(0, 0.018, -0.02);
    dpad.userData.isTvRemote = true;
    rGroup.add(body, pwrBtn, dpad);
    group.add(rGroup);
    skipRoots.add(rGroup);
    remoteMeshes.push(rGroup);
  };

  // Floor 1 Living Lounge Sofa + Table + Smart TV + Remote
  addBoxMesh(1.4, 0.85, 4.4, -92.5, 0.44, -234, sofaCreamMat); // F1 Sofa facing East
  pushBox(floor1Boxes, -92.5, -234, 0.75, 2.25);
  addBoxMesh(1.1, 0.46, 2.2, -89.6, 0.23, -234, darkWalnutMat); // F1 Coffee Table
  pushBox(floor1Boxes, -89.6, -234, 0.6, 1.15);
  buildTableRemote(-89.6, 0.48, -234, 0.2);

  // Floor 1 Smart TV on East Wall
  addBoxMesh(0.2, 1.9, 3.3, -84.4, 2.1, -234, ironMat);
  const f1TvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(3.05, 1.72)), tvScreenMat);
  f1TvScreen.position.set(-84.53, 2.1, -234);
  f1TvScreen.rotation.y = -Math.PI / 2;
  f1TvScreen.userData.isSmartTv = true;
  f1TvScreen.userData.noMerge = true;
  group.add(f1TvScreen);
  skipRoots.add(f1TvScreen);

  // -------------------------------------------------------------------------
  // 9. PHYSICAL STEP-BY-STEP GRAND STAIRCASE (y = 0.04 -> 4.92) + FLOOR 2 SLABS WITH OPEN STAIRWELL
  // -------------------------------------------------------------------------
  // Staircase at x in [-105.2, -100.8], z descending south->north from -243 (y=0.04) up to -255 (y=4.92)
  const stepCount = 16;
  const stairMinZ = -255;
  const stairMaxZ = -243;
  const stepD = (stairMaxZ - stairMinZ) / stepCount;
  for (let i = 0; i < stepCount; i++) {
    const sy = ((i + 0.5) / stepCount) * F2_Y;
    const sz = THREE.MathUtils.lerp(stairMaxZ, stairMinZ, (i + 0.5) / stepCount);
    addBoxMesh(4.4, 0.34, stepD + 0.08, -103.0, sy, sz, warmWoodMat);
  }
  // Staircase glass balustrades
  addBoxMesh(0.14, 1.0, 12.2, -105.1, 3.2, -249, glassMat);
  addBoxMesh(0.14, 1.0, 12.2, -100.9, 3.2, -249, glassMat);

  stairRamps.push({
    minX: -105.4,
    maxX: -100.6,
    minZ: stairMinZ - 0.6,
    maxZ: stairMaxZ + 0.6,
    axis: 'z',
    yStart: F2_Y,
    yEnd: 0.04,
  });

  // Floor 2 Slab Segments (leaving open stairwell at x in [-106, -100], z in [-256, -242])
  const addF2Slab = (minX: number, maxX: number, minZ: number, maxZ: number) => {
    const w = maxX - minX;
    const d = maxZ - minZ;
    addBoxMesh(w, 0.34, d, (minX + maxX) * 0.5, F2_Y - 0.17, (minZ + maxZ) * 0.5, f2SlateFloorMat);
    floor2Decks.push({ minX, maxX, minZ, maxZ, y: F2_Y });
  };
  addF2Slab(-120, -84, -262, -255); // North upper hall & rear deck
  addF2Slab(-120, -105.6, -255, -224); // West Floor 2 wing
  addF2Slab(-100.4, -84, -255, -224); // East Floor 2 Cinema wing
  addF2Slab(-105.8, -100.2, -243.2, -224); // Center South gallery overlooking foyer
  addF2Slab(-120, -84, -224, -219); // Panoramic South Balcony Terrace!

  // Roof Canopy over Mansion Floor 2 (distinct modern overhang silhouette!)
  addBoxMesh(38.4, 0.45, 44.5, -102, ROOF_Y, -241.5, f2AccentWallMat);
  addBoxMesh(39.0, 0.22, 45.1, -102, ROOF_Y + 0.3, -241.5, patioStoneMat);

  // -------------------------------------------------------------------------
  // 10. FLOOR 2 MODERN INTERIOR: AIRTEL DIGITAL TV CINEMA LOUNGE, MASTER BEDROOM, GAMING ROOM & GLASS BALCONY
  // -------------------------------------------------------------------------
  // Floor 2 Exterior Walls:
  addF2Wall(36.0, 0.5, -102, -262); // North
  addF2Wall(0.5, 38.0, -120, -243); // West
  addF2Wall(0.5, 38.0, -84, -243); // East
  // South Wall (-224) with open 5m Glass Balcony Door at x in [-104.5, -99.5]
  addF2Wall(15.5, 0.5, -112.25, -224);
  addF2Wall(15.5, 0.5, -91.75, -224);

  // Panoramic Glass Balcony Railings (z = -219.2 and wings)
  addBoxMesh(36.0, 1.15, 0.14, -102, F2_Y + 0.58, -219.2, glassMat);
  pushRect(floor2Boxes, -120, -84, -219.5, -218.8);
  addBoxMesh(0.14, 1.15, 5.0, -119.8, F2_Y + 0.58, -221.5, glassMat);
  pushRect(floor2Boxes, -120.2, -119.5, -224, -219);
  addBoxMesh(0.14, 1.15, 5.0, -84.2, F2_Y + 0.58, -221.5, glassMat);
  pushRect(floor2Boxes, -84.5, -83.8, -224, -219);

  // Floor 2 Partitions (open archways)
  addF2Wall(6.5, 0.35, -116.75, -243, 4.6, f2AccentWallMat); // NW Bedroom / SW Gaming divider

  // --- FLOOR 2 EAST: AIRTEL DIGITAL TV CINEMA LOUNGE ---
  // Giant Curved 110" OLED Smart TV on East Wall (-84.6, F2_Y + 2.3, -236)
  addBoxMesh(0.24, 2.75, 4.9, -84.45, F2_Y + 2.3, -236, f2AccentWallMat);
  addBoxMesh(0.75, 0.58, 5.4, -84.8, F2_Y + 0.3, -236, darkWalnutMat);
  const f2TvScreen = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(4.6, 2.55)), tvScreenMat);
  f2TvScreen.position.set(-84.6, F2_Y + 2.3, -236);
  f2TvScreen.rotation.y = -Math.PI / 2;
  f2TvScreen.userData.isSmartTv = true;
  f2TvScreen.userData.noMerge = true;
  group.add(f2TvScreen);
  skipRoots.add(f2TvScreen);

  // Set-Top Box Airtel Digital TV Unit with Red LED indicator
  addBoxMesh(0.42, 0.14, 0.72, -84.8, F2_Y + 0.66, -236, ironMat);
  const dthLed = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.045, 8, 6)),
    getMat(0xef4444, 0.3, 0.1, undefined, 0xef4444, 1.0),
  );
  dthLed.position.set(-85.02, F2_Y + 0.68, -236);
  staticGroup.add(dthLed);

  // Plush U-Shaped Velvet Cinema Sofa facing East TV (-93.5, -236)
  addBoxMesh(1.5, 0.88, 5.6, -93.8, F2_Y + 0.44, -236, sofaVelvetMat);
  addBoxMesh(2.4, 0.78, 1.35, -92.1, F2_Y + 0.39, -232.8, sofaVelvetMat);
  addBoxMesh(2.4, 0.78, 1.35, -92.1, F2_Y + 0.39, -239.2, sofaVelvetMat);
  pushBox(floor2Boxes, -93.8, -236, 0.8, 2.85);
  pushBox(floor2Boxes, -92.1, -232.8, 1.25, 0.7);
  pushBox(floor2Boxes, -92.1, -239.2, 1.25, 0.7);

  // Onyx & Glass Center Coffee Table + Floor 2 Physical Table Remote Control!
  addBoxMesh(1.4, 0.48, 2.6, -90.4, F2_Y + 0.24, -236, f2AccentWallMat);
  addBoxMesh(1.5, 0.05, 2.7, -90.4, F2_Y + 0.5, -236, glassMat);
  pushBox(floor2Boxes, -90.4, -236, 0.78, 1.38);
  buildTableRemote(-90.4, F2_Y + 0.54, -236, -0.35);

  // --- FLOOR 2 NORTH-WEST: PRESIDENTIAL CANOPY MASTER BEDROOM ---
  addBoxMesh(3.4, 0.62, 4.2, -114.8, F2_Y + 0.31, -252.5, darkWalnutMat);
  addBoxMesh(3.1, 0.35, 3.8, -114.8, F2_Y + 0.74, -252.5, sofaCreamMat);
  addBoxMesh(3.1, 0.38, 1.0, -114.8, F2_Y + 0.94, -254.0, getMat(0xe2e8f0, 0.85)); // Pillows
  pushBox(floor2Boxes, -114.8, -252.5, 1.75, 2.15);

  // Wardrobe / Dressing Mirror Cabinet in Master Bedroom (-118.8, -246.5)
  addBoxMesh(0.9, 3.2, 3.6, -119.1, F2_Y + 1.6, -246.5, darkWalnutMat);
  pushBox(floor2Boxes, -119.1, -246.5, 0.5, 1.85);

  // --- FLOOR 2 SOUTH-WEST: GAMING & MUSIC STUDIO ---
  addBoxMesh(1.2, 0.8, 3.4, -117.5, F2_Y + 0.4, -232, f2AccentWallMat);
  addBoxMesh(0.1, 0.85, 2.2, -117.8, F2_Y + 1.25, -232, getMat(0x6366f1, 0.25, 0.4, undefined, 0x4f46e5, 0.7));
  pushBox(floor2Boxes, -117.5, -232, 0.65, 1.75);

  // -------------------------------------------------------------------------
  // 11. INTERACTIVE ZONES (LAPTOPS, BOOKS, AIRTEL DTH TV/REMOTES, SOFAS, BED)
  // -------------------------------------------------------------------------
  const tvZones: EstateInteractiveZone[] = [
    { id: 'f1_tv', x: -87.0, z: -234, radius: 4.5, floor: 1 },
    { id: 'f2_tv', x: -88.0, z: -236, radius: 5.5, floor: 2 },
  ];
  const remoteZones: EstateInteractiveZone[] = [
    { id: 'f1_remote', x: -89.6, z: -234, radius: 2.6, floor: 1 },
    { id: 'f2_remote', x: -90.4, z: -236, radius: 2.8, floor: 2 },
  ];
  const chairZones: EstateSeatZone[] = [
    {
      x: -91.5,
      z: -234,
      seatX: -92.2,
      seatZ: -234,
      seatY: 0.46,
      yaw: Math.PI / 2,
      radius: 2.4,
      floor: 1,
    },
    {
      x: -92.5,
      z: -236,
      seatX: -93.4,
      seatZ: -236,
      seatY: F2_Y + 0.46,
      yaw: Math.PI / 2,
      radius: 2.8,
      floor: 2,
    },
  ];
  const bedZones: EstateBedZone[] = [
    {
      x: -112.5,
      z: -252.5,
      lieX: -114.8,
      lieY: F2_Y + 0.96,
      lieZ: -252.5,
      yaw: 0,
      radius: 2.8,
      floor: 2,
    },
  ];
  const dressingZone: EstateInteractiveZone = {
    id: 'mansion_wardrobe',
    x: -117.5,
    z: -246.5,
    radius: 2.6,
    floor: 2,
  };

  // Merge all non-interactive static estate geometry by material into a few clean sector draw calls!
  const mergedGeos = mergeStaticByMaterial(staticGroup, {
    sectorSize: 120,
    skipRoots,
    shadowRadiusThreshold: 999,
    namePrefix: 'mansion_static',
  });
  for (const mg of mergedGeos) geos.push(mg);

  let currentGateOpen = true;
  let gateAngle = Math.PI * 0.46;
  gateLeftPivot.rotation.y = gateAngle;
  gateRightPivot.rotation.y = -gateAngle;

  const setGateOpen = (open: boolean, dt: number) => {
    currentGateOpen = open;
    const target = currentGateOpen ? Math.PI * 0.46 : 0;
    gateAngle = THREE.MathUtils.damp(gateAngle, target, 5.5, dt);
    gateLeftPivot.rotation.y = gateAngle;
    gateRightPivot.rotation.y = -gateAngle;
  };

  const updateHorses = (dt: number, elapsed: number, riddenHorse: EstateHorse | null) => {
    for (const h of horses) {
      const isRidden = riddenHorse === h;
      if (isRidden) {
        if (Math.abs(h.speed) > 0.25) {
          h.gaitPhase += dt * Math.max(5.5, Math.abs(h.speed) * 0.92);
          const stride = Math.sin(h.gaitPhase) * Math.min(0.68, 0.3 + Math.abs(h.speed) * 0.032);
          h.legs.fl.rotation.x = stride;
          h.legs.br.rotation.x = stride * 0.95;
          h.legs.fr.rotation.x = -stride;
          h.legs.bl.rotation.x = -stride * 0.95;
          h.neckPivot.rotation.x = Math.sin(h.gaitPhase * 2) * 0.08 + 0.05;
          h.tailPivot.rotation.x = 0.28 + Math.sin(h.gaitPhase * 1.5) * 0.14;
          h.group.position.set(h.x, h.y + Math.abs(Math.sin(h.gaitPhase)) * 0.08, h.z);
        } else {
          h.legs.fl.rotation.x = THREE.MathUtils.damp(h.legs.fl.rotation.x, 0, 8, dt);
          h.legs.fr.rotation.x = THREE.MathUtils.damp(h.legs.fr.rotation.x, 0, 8, dt);
          h.legs.bl.rotation.x = THREE.MathUtils.damp(h.legs.bl.rotation.x, 0, 8, dt);
          h.legs.br.rotation.x = THREE.MathUtils.damp(h.legs.br.rotation.x, 0, 8, dt);
          h.neckPivot.rotation.x = Math.sin(elapsed * 1.4 + h.gaitPhase) * 0.06;
          h.tailPivot.rotation.x = Math.sin(elapsed * 2.2) * 0.08;
          h.group.position.set(h.x, h.y, h.z);
        }
        h.group.rotation.y = h.yaw;
      } else {
        // Gentle standing graze / breathing / tail swish in paddock or wherever parked!
        h.legs.fl.rotation.x = THREE.MathUtils.damp(h.legs.fl.rotation.x, 0, 6, dt);
        h.legs.fr.rotation.x = THREE.MathUtils.damp(h.legs.fr.rotation.x, 0, 6, dt);
        h.legs.bl.rotation.x = THREE.MathUtils.damp(h.legs.bl.rotation.x, 0, 6, dt);
        h.legs.br.rotation.x = THREE.MathUtils.damp(h.legs.br.rotation.x, 0, 6, dt);
        h.neckPivot.rotation.x = 0.12 + Math.sin(elapsed * 1.1 + h.gaitPhase) * 0.14;
        h.tailPivot.rotation.z = Math.sin(elapsed * 2.6 + h.gaitPhase) * 0.16;
        h.group.position.set(h.x, h.y, h.z);
        h.group.rotation.y = h.yaw;
      }
    }
  };

  return {
    group,
    exteriorBoxes,
    gateClosedBox,
    floor1Boxes,
    floor2Boxes,
    stairRamps,
    floor2Decks,
    houseBounds,
    gateZone,
    gateLeftPivot,
    gateRightPivot,
    gateAngle,
    windowsPcZone,
    macZone,
    bookshelfZones,
    dressingZone,
    tvZones,
    remoteZones,
    chairZones,
    bedZones,
    remoteMeshes,
    smartTvCtx,
    smartTvTex,
    horses,
    supercarPads,
    skipRoots,
    setGateOpen,
    updateHorses,
    dispose: () => {
      for (const g of geos) g.dispose();
      for (const m of mats) m.dispose();
      for (const t of extraTex) t.dispose();
    },
  };
}
