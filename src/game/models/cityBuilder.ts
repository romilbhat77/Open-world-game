import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { CityLayout, EnterableBuildingData, JAMMU_STATION_X, LightingMood, RAIL_TRACK_Z, SRINAGAR_STATION_X } from '../cityLayout';
import { OCEAN_START_Z } from '../indiaStates';
import { OBB } from '../physics/deterministicPhysics';
import type { EnterableBuildingSlot } from '../types';
import { GameTextures } from '../textures';
import { buildHingedDoorway, PhysicalDoorRef } from './hingedDoors';
import { isHeroStreetBuilding } from './heroStreetKit';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';
import {
  buildWalkInShop,
  createWalkInShopPool,
  WalkInShopRef,
} from './walkInShopBuilder';
import { JAMMU_CITY_X } from '../cityLayout';
import {
  getAddressForBuildingKey,
  getColonyAtPosition,
  getColonyZonesForState,
} from '../worldAddresses';
import {
  buildBuildingAddressPlaque,
  buildColonyEntranceSign,
} from './addressSignboards';
import { getJkTerminalsForSubregion } from '../travelTypes';
import {
  buildWalkableTravelTerminal,
  createTravelTerminalPool,
  WalkableTerminalRef,
} from './travelTerminals';

export interface AnimatedAnimal {
  group: THREE.Group;
  cx: number;
  cz: number;
  hw: number;
  hd: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  turnTimer: number;
  bobPhase: number;
}

export interface AnimatedPet {
  group: THREE.Group;
  cx: number;
  cz: number;
  radius: number;
  x: number;
  z: number;
  vx: number;
  vz: number;
  turnTimer: number;
  phase: number;
}

export interface AnimatedBird {
  group: THREE.Group;
  wingL: THREE.Mesh;
  wingR: THREE.Mesh;
  cx: number;
  cz: number;
  radius: number;
  alt: number;
  angle: number;
  speed: number;
  flapPhase: number;
}

export interface AmusementRefs {
  ferrisWheel: THREE.Group;
  ferrisGondolas: THREE.Group[];
  ferrisCenter: THREE.Vector3;
  ferrisRadius: number;
  carousel: THREE.Group;
  carouselCenter: THREE.Vector3;
  carouselRadius: number;
  dropCarriage: THREE.Group;
  dropCenter: THREE.Vector3;
}

export interface AnimatedAirplane {
  group: THREE.Group;
  cx: number;
  cz: number;
  radius: number;
  alt: number;
  angle: number;
  speed: number;
}

export interface AnimatedSportsPlayer {
  group: THREE.Group;
  baseX: number;
  baseZ: number;
  moveAxis: 'x' | 'z';
  amp: number;
  phase: number;
  speed: number;
}

export interface BuiltCityRefs {
  group: THREE.Group;
  chimneyTips: THREE.Vector3[];
  bobbingBoats: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  obstacleObbs: OBB[];
  enterableBuildings: EnterableBuildingData[];
  enterableSlots: EnterableBuildingSlot[];
  physicalDoors: PhysicalDoorRef[];
  walkInShops: WalkInShopRef[];
  travelTerminals: WalkableTerminalRef[];
  animals: AnimatedAnimal[];
  pets: AnimatedPet[];
  birds: AnimatedBird[];
  airplanes: AnimatedAirplane[];
  sportsPlayers: AnimatedSportsPlayer[];
  sportsBall: THREE.Mesh | null;
  amusement: AmusementRefs;
  dispose: () => void;
}

export function buildKashmirCity(
  layout: CityLayout,
  textures: GameTextures,
  mood: LightingMood,
): BuiltCityRefs {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const chimneyTips: THREE.Vector3[] = [];
  const bobbingBoats: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];
  const obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const obstacleObbs: OBB[] = [];
  const enterableBuildings: EnterableBuildingData[] = [];
  const enterableSlots: EnterableBuildingSlot[] = [];
  const physicalDoors: PhysicalDoorRef[] = [];
  const walkInShops: WalkInShopRef[] = [];
  const travelTerminals: WalkableTerminalRef[] = [];
  const shopPool = createWalkInShopPool(textures);
  disposables.push(shopPool);
  const terminalPool = createTravelTerminalPool();
  disposables.push(terminalPool);
  const animals: AnimatedAnimal[] = [];
  const pets: AnimatedPet[] = [];
  const birds: AnimatedBird[] = [];
  const airplanes: AnimatedAirplane[] = [];
  const sportsPlayers: AnimatedSportsPlayer[] = [];
  let sportsBall: THREE.Mesh | null = null;

  // Shared PBR Materials
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.9, metalness: 0.05 }));
  const snowCapMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2eaf2, roughness: 0.9, map: textures.snowMap }),
  );
  const woodDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3628, roughness: 0.84 }));
  const woodCarvedMat = track(new THREE.MeshStandardMaterial({ color: 0x6e4f3a, roughness: 0.78 }));
  const brickMat = track(new THREE.MeshStandardMaterial({ color: 0x82473b, roughness: 0.9 }));
  const windowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xebd0a2,
      emissive: 0xd99238,
      emissiveIntensity: Math.min(0.45, mood.windowGlow),
      roughness: 0.3,
    }),
  );
  const lanternGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfce7bc,
      emissive: 0xffb347,
      emissiveIntensity: 0.85 + mood.lanternIntensity * 0.35,
      roughness: 0.22,
    }),
  );
  const plazaStoneMat = track(
    new THREE.MeshStandardMaterial({ color: 0x7b8187, map: textures.plasterMap, roughness: 0.86 }),
  );

  // Helper to attach threshold doorstep mat below a building facade doorway
  const addEntranceDoor = (
    parent: THREE.Group,
    doorLocalZ: number,
    doorW: number,
    _doorH: number,
    _plinthY = 0.45,
  ) => {
    const mat = new THREE.Mesh(
      track(new THREE.BoxGeometry(doorW + 0.5, 0.08, 0.95)),
      brickMat,
    );
    mat.position.set(0, 0.04, doorLocalZ + 0.52);
    parent.add(mat);
  };

  const mountPlaqueLocal = (
    parent: THREE.Object3D,
    buildingKey: string,
    fallbackNo: string,
    lx: number,
    ly: number,
    lz: number,
    worldX: number,
    worldZ: number,
    accentHex = '#fbbf24',
    width = 1.05,
    yaw = 0,
  ) => {
    const addr = getAddressForBuildingKey(buildingKey);
    const col = getColonyAtPosition(worldX, worldZ);
    const p = buildBuildingAddressPlaque(
      shopPool.addressSignPool,
      addr?.buildingNo ?? fallbackNo,
      addr?.colony ?? col.name,
      accentHex,
      width,
    );
    p.position.set(lx, ly, lz);
    p.rotation.y = yaw;
    parent.add(p);
  };

  // Mount a real 3D physical hinged door with brass handle at a building facade (no teleport triggers!)
  const registerDoor = (
    id: string,
    name: string,
    kind: EnterableBuildingData['kind'],
    bx: number,
    bz: number,
    rot: number,
    localDoorZ: number,
    doorW = 1.6,
    doorH = 2.45,
    baseY = 0.08,
    style: 'glass_shop' | 'wood' = 'glass_shop',
  ) => {
    const sinR = Math.sin(rot);
    const cosR = Math.cos(rot);
    const facadeZ = localDoorZ;
    const doorOut = buildHingedDoorway({
      id: `city_${id}`,
      label: `${name} Door`,
      worldDoorX: bx + sinR * facadeZ,
      worldDoorZ: bz + cosR * facadeZ,
      buildingYaw: rot,
      baseY,
      openingWidth: doorW,
      openingHeight: doorH,
      style: style === 'wood' || kind === 'house' || kind === 'temple' || kind === 'mosque' || kind === 'church' || kind === 'gurudwara' || kind === 'school' || kind === 'university' || kind === 'library' || kind === 'zoo_lodge' || kind === 'barracks' ? 'wood' : 'glass_shop',
      doubleLeaf: doorW >= 2.0,
    }, shopPool.doorAssets);
    group.add(doorOut.group);
    physicalDoors.push(...doorOut.doors);
  };

  // 1) Kashmir Snow Valley (-2600..5000 × -2600..2600) split cleanly around Mansion Underground Basement & Ramp hole (x: -146..-82, z: -312..-210)
  const valleyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6eff7,
      roughness: 0.92,
      map: textures.snowMap,
      bumpMap: textures.snowBump,
      bumpScale: 0.08,
    }),
  );
  const addValleyQuad = (xMin: number, xMax: number, zMin: number, zMax: number, segX: number, segZ: number) => {
    const w = xMax - xMin;
    const d = zMax - zMin;
    const cx = (xMin + xMax) * 0.5;
    const cz = (zMin + zMax) * 0.5;
    const geo = track(new THREE.PlaneGeometry(w, d, segX, segZ));
    geo.rotateX(-Math.PI / 2);
    const vp = geo.attributes.position;
    for (let i = 0; i < vp.count; i++) {
      const wx = vp.getX(i) + cx;
      const wz = vp.getZ(i) + cz;
      // Keep West Pinewood Forest & Pahalgam Town (x in -1950..-900, z <= 540) and East Highway flat!
      const distX = wx < 0 ? Math.abs(wx) * 0.72 : wx > 1550 ? Math.max(0, wx - 3200) : Math.abs(wx);
      const dist = Math.max(distX, Math.abs(wz));
      let h = -0.35;
      const inEastPass = wx > 400 && Math.abs(wz) < 220;
      if (wz > 548) {
        h = -13.2;
      } else if (wx < 1550 || wx > 4450 || Math.abs(wz) > 1480) {
        if (!inEastPass && dist > 1480) {
          const t = (dist - 1480) / 420;
          h += Math.pow(Math.min(2.2, t), 1.5) * 145.0 + Math.sin(wx * 0.004) * Math.cos(wz * 0.0042) * 38.0;
        }
        if (!inEastPass && dist > 1860) {
          const t2 = (dist - 1860) / 400;
          h += t2 * t2 * 220.0 + Math.abs(Math.sin(wx * 0.003 + wz * 0.0028)) * 90.0;
        }
      }
      vp.setY(i, h);
    }
    geo.computeVertexNormals();
    const mesh = new THREE.Mesh(geo, valleyMat);
    mesh.position.set(cx, 0, cz);
    mesh.receiveShadow = true;
    mesh.userData.noLodCull = true;
    group.add(mesh);
  };
  addValleyQuad(-2600, -146, -2600, 2600, 24, 48);
  addValleyQuad(-82, 5000, -2600, 2600, 48, 48);
  addValleyQuad(-146, -82, -2600, -312, 2, 22);
  addValleyQuad(-146, -82, -210, 2600, 2, 26);

  // 2) Foothills Transition Terrain (x: 900..1550) — stops cleanly at shoreline (z <= 545), never overlaps ocean!
  const foothillsGeo = track(new THREE.PlaneGeometry(650, 2150));
  foothillsGeo.rotateX(-Math.PI / 2);
  const foothillsMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x9ab082,
      roughness: 0.94,
      map: textures.jammuTerrainMap,
    }),
  );
  const foothills = new THREE.Mesh(foothillsGeo, foothillsMat);
  foothills.position.set(1225, -0.28, -530);
  foothills.receiveShadow = true;
  foothills.userData.noLodCull = true;
  group.add(foothills);

  // 3) Sunny Snow-Free Jammu & Eastern Plains (x: 1550..5000) — stops cleanly at shoreline (z <= 545)!
  const jammuGeo = track(new THREE.PlaneGeometry(3450, 2150));
  jammuGeo.rotateX(-Math.PI / 2);
  const jammuMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6d2ac,
      roughness: 0.94,
      map: textures.jammuTerrainMap,
    }),
  );
  const jammuGround = new THREE.Mesh(jammuGeo, jammuMat);
  jammuGround.position.set(3275, -0.22, -530);
  jammuGround.receiveShadow = true;
  jammuGround.userData.noLodCull = true;
  group.add(jammuGround);

  // Grounded green hill ridges framing the compact Gulmarg-Jammu corridor (base tucked deep below ground!)
  const hillGeo = track(new THREE.ConeGeometry(130, 120, 7));
  const hillMatKashmir = track(new THREE.MeshStandardMaterial({ color: 0xcfe0ec, roughness: 0.92 }));
  const hillMatFoothill = track(new THREE.MeshStandardMaterial({ color: 0x5c7c48, roughness: 0.9 }));
  const hillMatJammu = track(new THREE.MeshStandardMaterial({ color: 0xb99d70, roughness: 0.92 }));
  for (let hx = 820; hx <= 2550; hx += 340) {
    for (const side of [-1, 1]) {
      const hMat = hx < 1100 ? hillMatKashmir : hx < 1580 ? hillMatFoothill : hillMatJammu;
      const hill = new THREE.Mesh(hillGeo, hMat);
      const sy = 0.72 + ((hx % 3) * 0.2);
      hill.position.set(hx + (side === 1 ? 65 : -45), 60 * sy - 10, side * (260 + ((hx * 7) % 120)));
      hill.scale.set(1.1 + ((hx % 5) * 0.14), sy, 1.0);
      hill.userData.lodCategory = 'TerrainLandmark';
      group.add(hill);
    }
  }

  // Shimmering Lakes (Dal, Nigeen, Wular, Manasbal) — strictly at y = -0.14
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.waterMap,
      roughness: 0.14,
      metalness: 0.14,
      clearcoat: 0.92,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.95,
    }),
  );
  for (const lk of layout.lakes) {
    const wGeo = track(new THREE.PlaneGeometry(lk.w, lk.d));
    wGeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(wGeo, waterMat);
    water.position.set(lk.cx, -0.14, lk.cz);
    water.receiveShadow = true;
    group.add(water);

    const wallH = 0.42;
    const thick = 0.9;
    const nWall = new THREE.Mesh(track(new THREE.BoxGeometry(lk.w + thick * 2, wallH, thick)), stoneMat);
    nWall.position.set(lk.cx, -0.02, lk.cz - lk.d * 0.5);
    const sWall = new THREE.Mesh(track(new THREE.BoxGeometry(lk.w + thick * 2, wallH, thick)), stoneMat);
    sWall.position.set(lk.cx, -0.02, lk.cz + lk.d * 0.5);
    const wWall = new THREE.Mesh(track(new THREE.BoxGeometry(thick, wallH, lk.d)), stoneMat);
    wWall.position.set(lk.cx - lk.w * 0.5, -0.02, lk.cz);
    const eWall = new THREE.Mesh(track(new THREE.BoxGeometry(thick, wallH, lk.d)), stoneMat);
    eWall.position.set(lk.cx + lk.w * 0.5, -0.02, lk.cz);
    group.add(nWall, sWall, wWall, eWall);
  }

  // Char Chinar Island inside Dal Lake
  {
    const island = new THREE.Group();
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(8.5, 9.8, 0.95, 12)), stoneMat);
    base.position.y = 0.15;
    const turf = new THREE.Mesh(track(new THREE.CylinderGeometry(8.0, 8.2, 0.25, 12)), snowCapMat);
    turf.position.y = 0.65;
    const pavilion = new THREE.Mesh(track(new THREE.CylinderGeometry(2.8, 3.0, 2.2, 8)), woodDarkMat);
    pavilion.position.y = 1.85;
    const pRoof = new THREE.Mesh(track(new THREE.ConeGeometry(3.8, 2.0, 8)), track(new THREE.MeshStandardMaterial({ color: 0x923830, roughness: 0.72 })));
    pRoof.position.y = 3.85;
    island.add(base, turf, pavilion, pRoof);
    island.position.set(76, 0, 0);
    group.add(island);
  }

  // Big Mughal Gardens / Chinar Parks — strictly at y = -0.05 (well below roads!)
  const parkMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: textures.parkGrassMap, roughness: 0.92 }),
  );
  for (const pk of layout.parks) {
    const pg = new THREE.Group();
    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(pk.w, pk.d)), parkMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.05;
    ground.receiveShadow = true;
    pg.add(ground);

    const pathNS = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, pk.d)), plazaStoneMat);
    pathNS.rotation.x = -Math.PI / 2;
    pathNS.position.y = -0.03;
    const pathEW = new THREE.Mesh(track(new THREE.PlaneGeometry(pk.w, 3.2)), plazaStoneMat);
    pathEW.rotation.x = -Math.PI / 2;
    pathEW.position.y = -0.02;
    pg.add(pathNS, pathEW);

    const fRim = new THREE.Mesh(track(new THREE.CylinderGeometry(3.6, 3.9, 0.55, 16)), stoneMat);
    fRim.position.y = 0.25;
    const fWater = new THREE.Mesh(track(new THREE.CircleGeometry(3.25, 16)), waterMat);
    fWater.rotation.x = -Math.PI / 2;
    fWater.position.y = 0.54;
    const fSpout = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.72, 1.5, 10)), stoneMat);
    fSpout.position.y = 1.02;
    pg.add(fRim, fWater, fSpout);

    const benchGeo = track(new THREE.BoxGeometry(2.2, 0.45, 0.65));
    for (const [bx, bz] of [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]]) {
      const bench = new THREE.Mesh(benchGeo, woodDarkMat);
      bench.position.set(bx, 0.22, bz);
      pg.add(bench);
    }
    pg.position.set(pk.cx, 0, pk.cz);
    group.add(pg);
  }

  // Grand Hotels & Resorts (ALL Enterable!)
  const hotelSignMat = track(new THREE.MeshStandardMaterial({ map: textures.hotelSignMap, roughness: 0.42 }));
  const resortSignMat = track(new THREE.MeshStandardMaterial({ map: textures.resortSignMap, roughness: 0.42 }));
  layout.hotels.forEach((h, idx) => {
    const hg = new THREE.Group();
    const w = 13.5;
    const d = 8.4;
    const bodyH = h.stories * 2.5;

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.8, 0.7, d + 0.8)), stoneMat);
    plinth.position.y = 0.35;
    hg.add(plinth);
    const wallMat = track(new THREE.MeshStandardMaterial({ color: h.color, map: textures.plasterMap, roughness: 0.76 }));
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, bodyH, d)), wallMat);
    body.position.y = 0.7 + bodyH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    hg.add(body);

    const roof = new THREE.Mesh(
      track(new THREE.ConeGeometry(w * 0.68, 3.8, 4)),
      track(new THREE.MeshStandardMaterial({ color: 0x2f434e, roughness: 0.7 })),
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.0, 1.0, d / w);
    roof.position.y = 0.7 + bodyH + 1.85;
    hg.add(roof);

    const portico = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.5, 2.8)), woodDarkMat);
    portico.position.set(0, 3.1, d * 0.5 + 1.3);
    hg.add(portico);
    for (const dir of [-2.4, 2.4]) {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.26, 3.0, 8)), stoneMat);
      col.position.set(dir, 1.5, d * 0.5 + 2.3);
      hg.add(col);
    }
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 1.45, 0.2)),
      h.signKey === 'hotel' ? hotelSignMat : resortSignMat,
    );
    sign.position.set(0, 0.7 + bodyH - 1.2, d * 0.5 + 0.16);
    hg.add(sign);

    const winGeo = track(new THREE.BoxGeometry(1.15, 1.05, 0.12));
    for (let fl = 0; fl < h.stories; fl++) {
      const wy = 2.2 + fl * 2.4;
      for (const wx of [-4.6, -2.3, 0, 2.3, 4.6]) {
        if (fl === 0 && wx === 0) continue; // leave door clear
        const wf = new THREE.Mesh(winGeo, windowMat);
        wf.position.set(wx, wy, d * 0.5 + 0.04);
        hg.add(wf);
      }
    }

    addEntranceDoor(hg, d * 0.5 + 0.06, 2.1, 2.6, 0.05);
    mountPlaqueLocal(hg, `hotel_${idx}`, `Bldg #H${idx + 1}`, 2.15, 2.15, d * 0.5 + 0.06, h.x, h.z, '#fbbf24', 1.15);
    hg.position.set(h.x, 0, h.z);
    hg.rotation.y = h.rot;
    hg.userData.noMerge = true;
    const hMerged = mergeStaticByMaterial(hg, { sectorSize: 64, shadowRadiusThreshold: 1.3, namePrefix: `hotel_proxy_${idx}` });
    for (const mg of hMerged) disposables.push(mg);
    group.add(hg);

    const isRot90 = Math.abs(Math.sin(h.rot)) > 0.5;
    const hx = isRot90 ? d * 0.55 : w * 0.52;
    const hz = isRot90 ? w * 0.52 : d * 0.55;
    const hBox = { minX: h.x - hx, maxX: h.x + hx, minZ: h.z - hz, maxZ: h.z + hz };
    obstacleBoxes.push(hBox);
    registerDoor(`hotel_${idx}`, h.name, h.signKey, h.x, h.z, h.rot, d * 0.5 + 0.14, 2.2, 2.65, 0.08, 'glass_shop');
    enterableSlots.push({
      id: `city_hotel_${idx}`,
      name: h.name,
      kind: 'commercial',
      cx: h.x,
      cz: h.z,
      yaw: h.rot,
      width: w,
      depth: d,
      height: bodyH,
      totalFloors: Math.max(2, h.stories),
      seed: 100 + idx * 17,
      hasLift: h.stories >= 2,
      wallHex: h.color,
      roofHex: 0x2f434e,
      accentHex: 0xd97706,
      proxyGroup: hg,
      outerColliderBox: hBox,
      doorOpenWidth: 2.2,
      doorOpenHeight: 2.65,
    });
  });

  // Grand Vintage Heritage Mansion inside Pinewood Royal Forest (-1180, -360, Enterable 3 Floors!)
  {
    const hmx = -1180;
    const hmz = -360;
    const hm = new THREE.Group();
    const ivoryMat = track(new THREE.MeshStandardMaterial({ color: 0xf4ead5, roughness: 0.72 }));
    const trimMat = track(new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.78 }));
    const slateRoofMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a3a, roughness: 0.65 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.35, metalness: 0.65 }));

    const apron = new THREE.Mesh(track(new THREE.PlaneGeometry(40, 36)), plazaStoneMat);
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.02;
    apron.receiveShadow = true;
    hm.add(apron);

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(30.4, 0.7, 22.4)), stoneMat);
    plinth.position.y = 0.35;
    const mainHall = new THREE.Mesh(track(new THREE.BoxGeometry(28.0, 11.2, 20.0)), ivoryMat);
    mainHall.position.y = 6.3;
    mainHall.castShadow = true;
    mainHall.receiveShadow = true;
    const belt1 = new THREE.Mesh(track(new THREE.BoxGeometry(28.5, 0.45, 20.5)), trimMat);
    belt1.position.y = 4.4;
    const belt2 = new THREE.Mesh(track(new THREE.BoxGeometry(28.5, 0.45, 20.5)), trimMat);
    belt2.position.y = 8.2;
    const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(29.2, 0.6, 21.2)), stoneMat);
    cornice.position.y = 11.95;

    const hipRoof = new THREE.Mesh(track(new THREE.ConeGeometry(18.5, 3.8, 4)), slateRoofMat);
    hipRoof.rotation.y = Math.PI / 4;
    hipRoof.scale.set(1.18, 1.0, 0.85);
    hipRoof.position.y = 14.1;
    const cupolaBase = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.8, 2.2, 12)), ivoryMat);
    cupolaBase.position.y = 16.0;
    const cupolaDome = new THREE.Mesh(track(new THREE.SphereGeometry(2.7, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.52)), goldMat);
    cupolaDome.position.y = 17.05;

    const porticoRoof = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 0.65, 4.4)), ivoryMat);
    porticoRoof.position.set(0, 7.8, 11.8);
    const pediment = new THREE.Mesh(track(new THREE.ConeGeometry(5.2, 2.2, 3)), trimMat);
    pediment.rotation.y = Math.PI / 2;
    pediment.scale.set(0.55, 1.0, 1.45);
    pediment.position.set(0, 9.1, 12.1);
    hm.add(plinth, mainHall, belt1, belt2, cornice, hipRoof, cupolaBase, cupolaDome, porticoRoof, pediment);

    const colGeo = track(new THREE.CylinderGeometry(0.36, 0.44, 7.2, 12));
    for (const cxCol of [-4.0, -1.8, 1.8, 4.0]) {
      const col = new THREE.Mesh(colGeo, ivoryMat);
      col.position.set(cxCol, 4.1, 13.3);
      hm.add(col);
    }

    const winGeo = track(new THREE.BoxGeometry(1.55, 1.85, 0.14));
    for (const wy of [2.5, 6.2, 9.9]) {
      for (const wx of [-10.8, -7.2, -3.6, 3.6, 7.2, 10.8]) {
        const wf = new THREE.Mesh(winGeo, windowMat);
        wf.position.set(wx, wy, 10.05);
        const wb = new THREE.Mesh(winGeo, windowMat);
        wb.position.set(wx, wy, -10.05);
        hm.add(wf, wb);
      }
      if (wy > 3.5) {
        const wCenter = new THREE.Mesh(winGeo, windowMat);
        wCenter.position.set(0, wy, 10.05);
        hm.add(wCenter);
      }
    }

    addEntranceDoor(hm, 10.08, 2.5, 2.9, 0.05);
    mountPlaqueLocal(hm, 'heritage_mansion', 'Heritage Manor #1', 2.8, 2.35, 10.12, hmx, hmz, '#fbbf24', 1.25);
    hm.position.set(hmx, 0, hmz);
    hm.userData.noMerge = true;
    const hmMerged = mergeStaticByMaterial(hm, { sectorSize: 64, shadowRadiusThreshold: 1.5, namePrefix: 'heritage_manor_proxy' });
    for (const mg of hmMerged) disposables.push(mg);
    group.add(hm);

    const hmBox = { minX: hmx - 14.3, maxX: hmx + 14.3, minZ: hmz - 10.4, maxZ: hmz + 10.8 };
    obstacleBoxes.push(hmBox);
    registerDoor('heritage_mansion', 'Grand Vintage Heritage Mansion', 'house', hmx, hmz, 0, 10.16, 2.5, 2.9, 0.08, 'wood');
    enterableSlots.push({
      id: 'city_heritage_mansion',
      name: 'Grand Vintage Heritage Mansion',
      kind: 'house',
      cx: hmx,
      cz: hmz,
      yaw: 0,
      width: 28,
      depth: 20,
      height: 11.2,
      totalFloors: 3,
      seed: 777,
      hasLift: true,
      wallHex: 0xf4ead5,
      roofHex: 0x1e3a3a,
      accentHex: 0x7c2d12,
      proxyGroup: hm,
      outerColliderBox: hmBox,
      doorOpenWidth: 2.5,
      doorOpenHeight: 2.9,
    });
  }

  // Kashmir Public School (Enterable!)
  {
    const s = layout.school;
    const sch = new THREE.Group();
    const yard = new THREE.Mesh(track(new THREE.PlaneGeometry(34, 34)), plazaStoneMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.y = -0.04;
    yard.receiveShadow = true;
    sch.add(yard);

    const creamMat = track(new THREE.MeshStandardMaterial({ color: 0xdccbb2, roughness: 0.78 }));
    const brickAccent = track(new THREE.MeshStandardMaterial({ color: 0x8f4338, roughness: 0.85 }));
    const roofMat = track(new THREE.MeshStandardMaterial({ color: 0x2d4b44, roughness: 0.72 }));

    const base = new THREE.Mesh(track(new THREE.BoxGeometry(16.5, 0.6, 8.6)), stoneMat);
    base.position.y = 0.3;
    const main = new THREE.Mesh(track(new THREE.BoxGeometry(15.2, 6.2, 7.6)), creamMat);
    main.position.y = 3.7;
    main.castShadow = true;
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(15.4, 1.8, 7.8)), brickAccent);
    band.position.y = 1.5;
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(10.8, 3.6, 4)), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.05, 1.0, 0.62);
    roof.position.y = 8.5;
    const portico = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 7.0, 1.8)), brickAccent);
    portico.position.set(0, 4.1, 4.2);
    const clockFace = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.75, 0.75, 0.14, 18)),
      track(new THREE.MeshStandardMaterial({ color: 0xf7f2e8, emissive: 0xffe0a8, emissiveIntensity: 0.45 })),
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 6.6, 5.12);
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 1.55, 0.18)),
      track(new THREE.MeshStandardMaterial({ map: textures.schoolSignMap, roughness: 0.45 })),
    );
    signBoard.position.set(0, 4.6, 5.16);
    sch.add(base, main, band, roof, portico, clockFace, signBoard);

    const winGeo = track(new THREE.BoxGeometry(1.3, 1.25, 0.12));
    for (const wx of [-5.8, -3.5, 3.5, 5.8]) {
      for (const wy of [2.5, 5.1]) {
        const w = new THREE.Mesh(winGeo, windowMat);
        w.position.set(wx, wy, 3.84);
        sch.add(w);
      }
    }
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.12, 8.8, 8)), track(new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.28, metalness: 0.8 })));
    pole.position.set(8.5, 4.4, 7.6);
    const flag = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 1.1, 0.06)), track(new THREE.MeshStandardMaterial({ color: 0xd94b3b, roughness: 0.72 })));
    flag.position.set(9.5, 8.1, 7.6);
    sch.add(pole, flag);

    addEntranceDoor(sch, 5.15, 2.3, 2.8, 0.05);
    mountPlaqueLocal(sch, 'school_main', 'Bldg #S1', 2.4, 2.2, 5.16, s.x, s.z, '#f97316', 1.18);
    sch.position.set(s.x, 0, s.z);
    sch.rotation.y = s.rot;
    sch.userData.noMerge = true;
    const sMerged = mergeStaticByMaterial(sch, { sectorSize: 64, shadowRadiusThreshold: 1.3, namePrefix: 'school_proxy' });
    for (const mg of sMerged) disposables.push(mg);
    group.add(sch);
    const sBox = { minX: s.x - 8.2, maxX: s.x + 8.2, minZ: s.z - 4.4, maxZ: s.z + 5.2 };
    obstacleBoxes.push(sBox);
    registerDoor('school_main', s.name, 'school', s.x, s.z, s.rot, 5.22, 2.3, 2.75, 0.08, 'wood');
    enterableSlots.push({
      id: 'city_school_main',
      name: s.name,
      kind: 'school',
      cx: s.x,
      cz: s.z,
      yaw: s.rot,
      width: 15.2,
      depth: 8.6,
      height: 7.2,
      totalFloors: 3,
      seed: 401,
      hasLift: true,
      wallHex: 0xdccbb2,
      roofHex: 0x2d4b44,
      accentHex: 0x8f4338,
      proxyGroup: sch,
      outerColliderBox: sBox,
      doorOpenWidth: 2.3,
      doorOpenHeight: 2.75,
    });
  }

  // BIG KASHMIR CENTRAL HOSPITAL (Multi-wing, Helipad, Red Cross Emblem, Enterable!)
  {
    const hp = layout.hospital;
    const hg = new THREE.Group();
    const plaza = new THREE.Mesh(track(new THREE.PlaneGeometry(76, 62)), plazaStoneMat);
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = -0.04;
    plaza.receiveShadow = true;
    hg.add(plaza);

    const hospWhite = track(new THREE.MeshStandardMaterial({ color: 0xf4f8fb, roughness: 0.55 }));
    const tealAccent = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 }));
    const redMat = track(new THREE.MeshStandardMaterial({ color: 0xd62828, emissive: 0x991b1b, emissiveIntensity: 0.35 }));
    const glassBlue = track(new THREE.MeshStandardMaterial({ color: 0x99d6f0, emissive: 0x3b82f6, emissiveIntensity: 0.35, roughness: 0.2 }));

    // Central 5-story block + Left/Right clinical wings
    const mainBlock = new THREE.Mesh(track(new THREE.BoxGeometry(28, 17, 16)), hospWhite);
    mainBlock.position.set(0, 8.5, 0);
    mainBlock.castShadow = true;
    const leftWing = new THREE.Mesh(track(new THREE.BoxGeometry(16, 12, 14)), hospWhite);
    leftWing.position.set(-20, 6.0, 1);
    leftWing.castShadow = true;
    const rightWing = new THREE.Mesh(track(new THREE.BoxGeometry(16, 12, 14)), hospWhite);
    rightWing.position.set(20, 6.0, 1);
    rightWing.castShadow = true;
    const bandTop = new THREE.Mesh(track(new THREE.BoxGeometry(28.6, 1.4, 16.6)), tealAccent);
    bandTop.position.set(0, 16.6, 0);
    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(12, 0.7, 6.5)), tealAccent);
    canopy.position.set(0, 4.2, 11.2);
    for (const cx of [-5.2, 5.2]) {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.36, 4.2, 8)), stoneMat);
      col.position.set(cx, 2.1, 13.8);
      hg.add(col);
    }

    // Giant Glowing Red Cross Sign on facade & roof!
    const crossMat = track(new THREE.MeshStandardMaterial({ map: textures.redCrossMap, roughness: 0.35 }));
    const roofCross = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.25, 8.5)), crossMat);
    roofCross.position.set(0, 17.45, 0);
    const frontCross = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 4.4, 0.24)), crossMat);
    frontCross.position.set(0, 12.2, 8.15);
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(11.0, 2.4, 0.25)),
      track(new THREE.MeshStandardMaterial({ map: textures.hospitalSignMap, roughness: 0.42 })),
    );
    sign.position.set(0, 6.4, 8.2);
    const redStripe = new THREE.Mesh(track(new THREE.BoxGeometry(60, 0.55, 16.4)), redMat);
    redStripe.position.set(0, 1.2, 0);
    hg.add(mainBlock, leftWing, rightWing, bandTop, canopy, roofCross, frontCross, sign, redStripe);

    // Rows of glowing hospital windows
    const winGeo = track(new THREE.BoxGeometry(2.4, 1.55, 0.14));
    for (let fl = 0; fl < 4; fl++) {
      for (const wx of [-9.5, -5.0, 5.0, 9.5]) {
        const w = new THREE.Mesh(winGeo, glassBlue);
        w.position.set(wx, 4.5 + fl * 3.1, 8.05);
        hg.add(w);
      }
    }

    // Ambulance bay helipad circle out front-east
    const pad = new THREE.Mesh(track(new THREE.CylinderGeometry(5.5, 5.8, 0.16, 20)), stoneMat);
    pad.position.set(22, 0.08, 18);
    hg.add(pad);

    addEntranceDoor(hg, 8.1, 3.6, 3.2, 0.05);
    mountPlaqueLocal(hg, 'hospital_main', 'Med Block 1', 3.4, 2.2, 8.15, hp.x, hp.z, '#ef4444', 1.25);
    hg.position.set(hp.x, 0, hp.z);
    hg.userData.noMerge = true;
    const hMerged = mergeStaticByMaterial(hg, { sectorSize: 96, shadowRadiusThreshold: 1.3, namePrefix: 'hospital_proxy' });
    for (const mg of hMerged) disposables.push(mg);
    group.add(hg);
    const hpBox = { minX: hp.x - 28, maxX: hp.x + 28, minZ: hp.z - 8.5, maxZ: hp.z + 8.5 };
    obstacleBoxes.push(hpBox);
    registerDoor('hospital_main', hp.name, 'hospital', hp.x, hp.z, 0, 8.18, 3.0, 2.9, 0.08, 'glass_shop');
    enterableSlots.push({
      id: 'city_hospital_main',
      name: hp.name,
      kind: 'hospital',
      cx: hp.x,
      cz: hp.z,
      yaw: 0,
      width: 28,
      depth: 16,
      height: 17,
      totalFloors: 5,
      seed: 505,
      hasLift: true,
      wallHex: 0xf4f8fb,
      roofHex: 0x0f766e,
      accentHex: 0xd62828,
      proxyGroup: hg,
      outerColliderBox: hpBox,
      doorOpenWidth: 3.0,
      doorOpenHeight: 2.9,
    });
  }

  // BIG MULTI-ACRE KASHMIR GRAND UNIVERSITY (Domed Rotunda, Clock Tower, 4 Wings, Sports Field, Quad, Enterable!)
  {
    const un = layout.university;
    const ug = new THREE.Group();
    const quad = new THREE.Mesh(track(new THREE.PlaneGeometry(185, 138)), parkMat);
    quad.rotation.x = -Math.PI / 2;
    quad.position.y = -0.05;
    ug.add(quad);
    const walkway = new THREE.Mesh(track(new THREE.PlaneGeometry(16, 138)), plazaStoneMat);
    walkway.rotation.x = -Math.PI / 2;
    walkway.position.y = -0.03;
    ug.add(walkway);
    const crossWalk = new THREE.Mesh(track(new THREE.PlaneGeometry(150, 10)), plazaStoneMat);
    crossWalk.rotation.x = -Math.PI / 2;
    crossWalk.position.set(0, -0.025, 22);
    ug.add(crossWalk);

    const sandstone = track(new THREE.MeshStandardMaterial({ color: 0xd9c2a3, map: textures.plasterMap, roughness: 0.72 }));
    const domeSlate = track(new THREE.MeshStandardMaterial({ color: 0x34495e, roughness: 0.45, metalness: 0.35 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xe6b44c, roughness: 0.28, metalness: 0.88 }));
    const fieldMat = track(new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.92 }));
    const whiteLine = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 }));

    // Central Academic Hall + Iconic Dome
    const centerHall = new THREE.Mesh(track(new THREE.BoxGeometry(44, 16, 22)), sandstone);
    centerHall.position.set(0, 8.0, -14);
    centerHall.castShadow = true;
    const domeDrum = new THREE.Mesh(track(new THREE.CylinderGeometry(8.5, 9.0, 5.8, 20)), sandstone);
    domeDrum.position.set(0, 18.8, -14);
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(8.5, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)), domeSlate);
    dome.position.set(0, 21.5, -14);
    const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.7, 5.5, 8)), goldMat);
    spire.position.set(0, 31.8, -14);

    // 4 Spacious Lecture & Research Wings across multi-acre campus!
    const wingL = new THREE.Mesh(track(new THREE.BoxGeometry(28, 12.5, 16)), sandstone);
    wingL.position.set(-40, 6.25, -8);
    const wingR = new THREE.Mesh(track(new THREE.BoxGeometry(28, 12.5, 16)), sandstone);
    wingR.position.set(40, 6.25, -8);
    const libWing = new THREE.Mesh(track(new THREE.BoxGeometry(22, 11, 36)), sandstone);
    libWing.position.set(-64, 5.5, 18);
    const sciWing = new THREE.Mesh(track(new THREE.BoxGeometry(22, 11, 36)), sandstone);
    sciWing.position.set(64, 5.5, 18);

    // Campus Clock Tower
    const ctBase = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 26, 7.2)), sandstone);
    ctBase.position.set(0, 13, -44);
    const ctRoof = new THREE.Mesh(track(new THREE.ConeGeometry(5.6, 7, 4)), domeSlate);
    ctRoof.rotation.y = Math.PI / 4;
    ctRoof.position.set(0, 29.5, -44);
    const ctClock = new THREE.Mesh(
      track(new THREE.CylinderGeometry(1.9, 1.9, 0.25, 16)),
      track(new THREE.MeshStandardMaterial({ color: 0xfff8e1, emissive: 0xffd580, emissiveIntensity: 0.55 })),
    );
    ctClock.rotation.x = Math.PI / 2;
    ctClock.position.set(0, 21.5, -40.3);

    // University Sports Ground (East Quad)
    const field = new THREE.Mesh(track(new THREE.PlaneGeometry(42, 28)), fieldMat);
    field.rotation.x = -Math.PI / 2;
    field.position.set(34, -0.02, 42);
    const fieldLine = new THREE.Mesh(track(new THREE.RingGeometry(4.2, 4.7, 24)), whiteLine);
    fieldLine.rotation.x = -Math.PI / 2;
    fieldLine.position.set(34, -0.01, 42);

    // Grand entrance portico columns + University Signboard
    for (const cx of [-8, -4, 4, 8]) {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.72, 10.2, 10)), sandstone);
      col.position.set(cx, 5.1, -1.2);
      ug.add(col);
    }
    const pediment = new THREE.Mesh(track(new THREE.BoxGeometry(20, 2.0, 5.0)), sandstone);
    pediment.position.set(0, 10.6, -1.6);
    const uSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(15.0, 3.0, 0.25)),
      track(new THREE.MeshStandardMaterial({ map: textures.universitySignMap, roughness: 0.42 })),
    );
    uSign.position.set(0, 12.6, 0.2);

    // Campus quad fountain
    const qRim = new THREE.Mesh(track(new THREE.CylinderGeometry(5.0, 5.5, 0.7, 18)), stoneMat);
    qRim.position.set(0, 0.32, 22);
    const qWater = new THREE.Mesh(track(new THREE.CircleGeometry(4.6, 18)), waterMat);
    qWater.rotation.x = -Math.PI / 2;
    qWater.position.set(0, 0.7, 22);

    ug.add(centerHall, domeDrum, dome, spire, wingL, wingR, libWing, sciWing, ctBase, ctRoof, ctClock, field, fieldLine, pediment, uSign, qRim, qWater);

    // Warm classroom windows
    const uWinGeo = track(new THREE.BoxGeometry(2.0, 2.6, 0.14));
    for (const wx of [-15, -10.5, 10.5, 15, -48, -40, -32, 32, 40, 48]) {
      const wy = Math.abs(wx) > 20 ? 6.2 : 7.0;
      const wz = Math.abs(wx) > 20 ? 0.1 : -2.9;
      const w = new THREE.Mesh(uWinGeo, windowMat);
      w.position.set(wx, wy, wz);
      ug.add(w);
    }

    addEntranceDoor(ug, -2.95, 4.2, 3.8, 0.05);
    mountPlaqueLocal(ug, 'university_main', 'Bldg #U1', 3.2, 2.3, -2.85, un.x, un.z, '#818cf8', 1.25);
    ug.position.set(un.x, 0, un.z);
    group.add(ug);
    obstacleBoxes.push({ minX: un.x - 54, maxX: un.x + 54, minZ: un.z - 25, maxZ: un.z - 2.6 });
    obstacleBoxes.push({ minX: un.x - 75, maxX: un.x - 53, minZ: un.z, maxZ: un.z + 36 });
    obstacleBoxes.push({ minX: un.x + 53, maxX: un.x + 75, minZ: un.z, maxZ: un.z + 36 });
    registerDoor('university_main', un.name, 'university', un.x, un.z, 0, -2.85, 3.0, 2.95, 0.08, 'wood');
    registerDoor('central_library', 'Central Grand Library', 'library', un.x - 64, un.z + 18, Math.PI / 2, 11.15, 2.4, 2.75, 0.08, 'wood');
  }

  // KASHMIR ALPINE WILDLIFE ZOO (Gate, Visitor Lodge, Fenced Habitats & Animated 3D Animals!)
  {
    const zoo = layout.zoo;
    const zg = new THREE.Group();
    const zTurf = new THREE.Mesh(track(new THREE.PlaneGeometry(zoo.w, zoo.d)), parkMat);
    zTurf.rotation.x = -Math.PI / 2;
    zTurf.position.set(zoo.cx, -0.05, zoo.cz);
    zg.add(zTurf);

    // Stone outer loop walkways
    const zWalk = new THREE.Mesh(track(new THREE.PlaneGeometry(10, zoo.d - 8)), plazaStoneMat);
    zWalk.rotation.x = -Math.PI / 2;
    zWalk.position.set(zoo.cx, -0.03, zoo.cz);
    zg.add(zWalk);

    // Grand Arched Entrance Gate facing North (-Z) toward Alpine Zoo Parkway
    const gateZ = zoo.cz - zoo.d * 0.5;
    for (const px of [-6.5, 6.5]) {
      const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 7.6, 1.4)), woodDarkMat);
      pillar.position.set(zoo.cx + px, 3.8, gateZ);
      zg.add(pillar);
    }
    const gateSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(12.2, 2.8, 0.35)),
      track(new THREE.MeshStandardMaterial({ map: textures.zooSignMap, roughness: 0.45 })),
    );
    gateSign.position.set(zoo.cx, 6.8, gateZ);
    zg.add(gateSign);

    // Enterable Visitor Center Lodge right inside the gate!
    const lodge = new THREE.Group();
    const lBody = new THREE.Mesh(track(new THREE.BoxGeometry(12, 4.6, 7.2)), woodCarvedMat);
    lBody.position.y = 2.5;
    const lRoof = new THREE.Mesh(track(new THREE.ConeGeometry(9.2, 3.2, 4)), track(new THREE.MeshStandardMaterial({ color: 0x354d3e, roughness: 0.78 })));
    lRoof.rotation.y = Math.PI / 4;
    lRoof.scale.set(1.0, 1.0, 0.65);
    lRoof.position.y = 6.2;
    lodge.add(lBody, lRoof);
    addEntranceDoor(lodge, 3.65, 2.4, 2.6, 0.05);
    mountPlaqueLocal(lodge, 'zoo_lodge', 'Zoo Gate 1', 2.4, 2.1, 3.66, zoo.lodgeX, zoo.lodgeZ, '#4ade80', 1.15);
    lodge.position.set(zoo.lodgeX, 0, zoo.lodgeZ);
    lodge.userData.noMerge = true;
    zg.add(lodge);
    const lodgeBox = { minX: zoo.lodgeX - 6.2, maxX: zoo.lodgeX + 6.2, minZ: zoo.lodgeZ - 3.8, maxZ: zoo.lodgeZ + 3.8 };
    obstacleBoxes.push(lodgeBox);
    registerDoor('zoo_lodge', 'Zoo Visitor Center', 'zoo_lodge', zoo.lodgeX, zoo.lodgeZ, 0, 3.72, 2.2, 2.5, 0.08, 'wood');
    enterableSlots.push({
      id: 'city_zoo_lodge',
      name: 'Zoo Visitor Center',
      kind: 'civic',
      cx: zoo.lodgeX,
      cz: zoo.lodgeZ,
      yaw: 0,
      width: 12,
      depth: 7.2,
      height: 4.6,
      totalFloors: 1,
      seed: 612,
      hasLift: false,
      wallHex: 0x6e4f3a,
      roofHex: 0x354d3e,
      accentHex: 0x4ade80,
      proxyGroup: lodge,
      outerColliderBox: lodgeBox,
      doorOpenWidth: 2.2,
      doorOpenHeight: 2.5,
    });

    // Build fenced enclosures & spawn animated 3D animals!
    const fenceMat = track(new THREE.MeshStandardMaterial({ color: 0x5c4230, roughness: 0.85 }));
    for (const hab of zoo.habitats) {
      const fN = new THREE.Mesh(track(new THREE.BoxGeometry(hab.w, 1.4, 0.3)), fenceMat);
      fN.position.set(hab.cx, 0.7, hab.cz - hab.d * 0.5);
      const fS = new THREE.Mesh(track(new THREE.BoxGeometry(hab.w, 1.4, 0.3)), fenceMat);
      fS.position.set(hab.cx, 0.7, hab.cz + hab.d * 0.5);
      const fW = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 1.4, hab.d)), fenceMat);
      fW.position.set(hab.cx - hab.w * 0.5, 0.7, hab.cz);
      const fE = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 1.4, hab.d)), fenceMat);
      fE.position.set(hab.cx + hab.w * 0.5, 0.7, hab.cz);
      zg.add(fN, fS, fW, fE);

      const count = hab.species === 'peacock' ? 4 : 3;
      for (let i = 0; i < count; i++) {
        const animalMesh = createZooAnimal(hab.species, track);
        const ax = hab.cx + (Math.random() - 0.5) * (hab.w - 6);
        const az = hab.cz + (Math.random() - 0.5) * (hab.d - 6);
        animalMesh.position.set(ax, 0, az);
        zg.add(animalMesh);
        animals.push({
          group: animalMesh,
          cx: hab.cx,
          cz: hab.cz,
          hw: hab.w * 0.5 - 2.5,
          hd: hab.d * 0.5 - 2.5,
          x: ax,
          z: az,
          vx: (Math.random() - 0.5) * 2.2,
          vz: (Math.random() - 0.5) * 2.2,
          turnTimer: 1.5 + Math.random() * 2.5,
          bobPhase: Math.random() * Math.PI * 2,
        });
      }
    }
    group.add(zg);
  }

  // GULMARG PASS MILITARY CAMP (Fortified Walls, Watchtowers, Gate Sign, Helipad & Enterable Barracks!)
  {
    const mc = layout.militaryCamp;
    const mg = new THREE.Group();
    const gravelMat = track(new THREE.MeshStandardMaterial({ color: 0x6c7268, roughness: 0.92 }));
    const oliveMat = track(new THREE.MeshStandardMaterial({ color: 0x4b583d, roughness: 0.85 }));
    const oliveDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x353f2c, roughness: 0.88 }));
    const sandbagMat = track(new THREE.MeshStandardMaterial({ color: 0x8f8266, roughness: 0.95 }));
    const yellowLineMat = track(new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.6 }));

    // Camp dirt/gravel yard at y = -0.05
    const yard = new THREE.Mesh(track(new THREE.PlaneGeometry(mc.w, mc.d)), gravelMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(mc.cx, -0.05, mc.cz);
    yard.receiveShadow = true;
    mg.add(yard);

    // Concrete Fortified Perimeter Walls (leaving wide open South Gate at x = mc.cx, z = mc.cz + mc.d/2!)
    const wallH = 4.2;
    const wallT = 1.4;
    const northW = mc.w;
    const northWall = new THREE.Mesh(track(new THREE.BoxGeometry(northW, wallH, wallT)), stoneMat);
    northWall.position.set(mc.cx, wallH * 0.5, mc.cz - mc.d * 0.5);
    mg.add(northWall);
    obstacleBoxes.push({ minX: mc.cx - mc.w * 0.5, maxX: mc.cx + mc.w * 0.5, minZ: mc.cz - mc.d * 0.5 - 1, maxZ: mc.cz - mc.d * 0.5 + 1 });

    const westWall = new THREE.Mesh(track(new THREE.BoxGeometry(wallT, wallH, mc.d)), stoneMat);
    westWall.position.set(mc.cx - mc.w * 0.5, wallH * 0.5, mc.cz);
    const eastWall = new THREE.Mesh(track(new THREE.BoxGeometry(wallT, wallH, mc.d)), stoneMat);
    eastWall.position.set(mc.cx + mc.w * 0.5, wallH * 0.5, mc.cz);
    mg.add(westWall, eastWall);
    obstacleBoxes.push({ minX: mc.cx - mc.w * 0.5 - 1, maxX: mc.cx - mc.w * 0.5 + 1, minZ: mc.cz - mc.d * 0.5, maxZ: mc.cz + mc.d * 0.5 });
    obstacleBoxes.push({ minX: mc.cx + mc.w * 0.5 - 1, maxX: mc.cx + mc.w * 0.5 + 1, minZ: mc.cz - mc.d * 0.5, maxZ: mc.cz + mc.d * 0.5 });

    // South Gate split walls
    const halfGateGap = 9.5;
    const segW = mc.w * 0.5 - halfGateGap;
    const southL = new THREE.Mesh(track(new THREE.BoxGeometry(segW, wallH, wallT)), stoneMat);
    southL.position.set(mc.cx - halfGateGap - segW * 0.5, wallH * 0.5, mc.cz + mc.d * 0.5);
    const southR = new THREE.Mesh(track(new THREE.BoxGeometry(segW, wallH, wallT)), stoneMat);
    southR.position.set(mc.cx + halfGateGap + segW * 0.5, wallH * 0.5, mc.cz + mc.d * 0.5);
    mg.add(southL, southR);
    obstacleBoxes.push({ minX: mc.cx - mc.w * 0.5, maxX: mc.cx - halfGateGap, minZ: mc.cz + mc.d * 0.5 - 1, maxZ: mc.cz + mc.d * 0.5 + 1 });
    obstacleBoxes.push({ minX: mc.cx + halfGateGap, maxX: mc.cx + mc.w * 0.5, minZ: mc.cz + mc.d * 0.5 - 1, maxZ: mc.cz + mc.d * 0.5 + 1 });

    // Gatehouse Pillars + Crisp Army Camp Signboard!
    for (const gx of [-halfGateGap, halfGateGap]) {
      const gp = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 8.8, 2.2)), oliveDarkMat);
      gp.position.set(mc.cx + gx, 4.4, mc.cz + mc.d * 0.5);
      const sb = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 1.4, 2.0)), sandbagMat);
      sb.position.set(mc.cx + gx * 0.72, 0.7, mc.cz + mc.d * 0.5 + 2.4);
      mg.add(gp, sb);
    }
    const campSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(17.5, 3.6, 0.4)),
      track(new THREE.MeshStandardMaterial({ map: textures.armyCampSignMap, roughness: 0.45 })),
    );
    campSign.position.set(mc.cx, 8.6, mc.cz + mc.d * 0.5);
    mg.add(campSign);

    // 4 Corner Guard Watchtowers
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const tx = mc.cx + sx * (mc.w * 0.5 - 2);
        const tz = mc.cz + sz * (mc.d * 0.5 - 2);
        const base = new THREE.Mesh(track(new THREE.BoxGeometry(4.5, 7.8, 4.5)), stoneMat);
        base.position.set(tx, 3.9, tz);
        const cab = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 3.2, 5.6)), oliveMat);
        cab.position.set(tx, 9.2, tz);
        const roof = new THREE.Mesh(track(new THREE.ConeGeometry(4.6, 2.4, 4)), oliveDarkMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.set(tx, 12.0, tz);
        mg.add(base, cab, roof);
      }
    }

    // Concrete Army Helipad with painted yellow 'H'
    const hPad = new THREE.Mesh(track(new THREE.CylinderGeometry(12.5, 13.0, 0.2, 24)), stoneMat);
    hPad.position.set(mc.helipadX, 0.04, mc.helipadZ);
    const hRing = new THREE.Mesh(track(new THREE.RingGeometry(9.6, 10.6, 24)), yellowLineMat);
    hRing.rotation.x = -Math.PI / 2;
    hRing.position.set(mc.helipadX, 0.16, mc.helipadZ);
    const hBarL = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.06, 7.6)), yellowLineMat);
    hBarL.position.set(mc.helipadX - 2.6, 0.16, mc.helipadZ);
    const hBarR = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.06, 7.6)), yellowLineMat);
    hBarR.position.set(mc.helipadX + 2.6, 0.16, mc.helipadZ);
    const hBarM = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.06, 1.1)), yellowLineMat);
    hBarM.position.set(mc.helipadX, 0.16, mc.helipadZ);
    mg.add(hPad, hRing, hBarL, hBarR, hBarM);

    // Flagpole inside camp
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 15, 8)), stoneMat);
    pole.position.set(mc.cx + 22, 7.5, mc.cz + 30);
    const flag = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 2.0, 0.08)), oliveMat);
    flag.position.set(mc.cx + 24, 14.0, mc.cz + 30);
    mg.add(pole, flag);

    // 2 Enterable Army Command Barracks
    for (const bk of mc.barracks) {
      const bg = new THREE.Group();
      const bBody = new THREE.Mesh(track(new THREE.BoxGeometry(22, 5.2, 10)), oliveMat);
      bBody.position.y = 2.6;
      bBody.castShadow = true;
      const bRoof = new THREE.Mesh(track(new THREE.ConeGeometry(16, 3.2, 4)), oliveDarkMat);
      bRoof.rotation.y = Math.PI / 4;
      bRoof.scale.set(1.05, 1.0, 0.48);
      bRoof.position.y = 6.8;
      bg.add(bBody, bRoof);
      addEntranceDoor(bg, 5.05, 2.4, 2.6, 0.05);
      mountPlaqueLocal(bg, bk.id, 'Camp Block', 2.6, 2.1, 5.08, bk.x, bk.z, '#84cc16', 1.1);
      bg.position.set(bk.x, 0, bk.z);
      bg.rotation.y = bk.rot;
      bg.userData.noMerge = true;
      mg.add(bg);
      const bkBox = { minX: bk.x - 11.5, maxX: bk.x + 11.5, minZ: bk.z - 5.2, maxZ: bk.z + 5.2 };
      obstacleBoxes.push(bkBox);
      registerDoor(bk.id, bk.name, 'barracks', bk.x, bk.z, bk.rot, 5.14, 2.2, 2.55, 0.08, 'wood');
      enterableSlots.push({
        id: `city_${bk.id}`,
        name: bk.name,
        kind: 'civic',
        cx: bk.x,
        cz: bk.z,
        yaw: bk.rot,
        width: 22,
        depth: 10,
        height: 5.2,
        totalFloors: 2,
        seed: 700 + bk.id.length * 19,
        hasLift: false,
        wallHex: 0x4b583d,
        roofHex: 0x353f2c,
        accentHex: 0x84cc16,
        proxyGroup: bg,
        outerColliderBox: bkBox,
        doorOpenWidth: 2.2,
        doorOpenHeight: 2.55,
      });
    }

    group.add(mg);
  }

  // SUNNY JAMMU CITY WELCOME ARCH & GOLDEN RAGHUNATH TEMPLE LANDMARK!
  {
    const jm = layout.jammuCity;
    const jg = new THREE.Group();
    const sandstoneMat = track(new THREE.MeshStandardMaterial({ color: 0xe8c79c, roughness: 0.78 }));
    const goldSpireMat = track(new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.25, metalness: 0.85 }));
    const saffronMat = track(new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.7 }));

    // Welcome Arch over the highway into Jammu City
    for (const pz of [-9.5, 9.5]) {
      const p = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 9.6, 2.2)), sandstoneMat);
      p.position.set(jm.gateX, 4.8, pz);
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(2.0, 2.4, 8)), goldSpireMat);
      cap.position.set(jm.gateX, 10.8, pz);
      jg.add(p, cap);
    }
    const gSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.45, 3.6, 17.5)),
      track(new THREE.MeshStandardMaterial({ map: textures.jammuGateSignMap, roughness: 0.42 })),
    );
    gSign.position.set(jm.gateX, 9.4, 0);
    jg.add(gSign);
    group.add(jg);
  }

  // =========================================================================
  // 26 MODERN GLASS & STEEL SKYSCRAPERS (Srinagar Financial & Jammu Towers!)
  // =========================================================================
  {
    const winCanvas = document.createElement('canvas');
    winCanvas.width = 256;
    winCanvas.height = 512;
    const ctx = winCanvas.getContext('2d')!;
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 256, 512);
    for (let r = 0; r < 24; r++) {
      for (let c = 0; c < 8; c++) {
        const lit = (r * 7 + c * 13) % 5 !== 0;
        ctx.fillStyle = lit ? ((r + c) % 3 === 0 ? '#fde68a' : '#bae6fd') : '#334155';
        ctx.fillRect(c * 30 + 10, r * 20 + 6, 18, 12);
      }
    }
    const winTex = new THREE.CanvasTexture(winCanvas);
    winTex.colorSpace = THREE.SRGBColorSpace;
    winTex.wrapS = THREE.RepeatWrapping;
    winTex.wrapT = THREE.RepeatWrapping;
    disposables.push(winTex);

    const spireMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 }));
    for (const tw of layout.skyscrapers) {
      const mat = track(
        new THREE.MeshStandardMaterial({
          color: tw.color,
          map: winTex,
          emissive: 0x1e3a5f,
          emissiveIntensity: 0.28,
          metalness: 0.55,
          roughness: 0.25,
        }),
      );
      const accentMat = track(
        new THREE.MeshStandardMaterial({
          color: tw.accent,
          emissive: tw.accent,
          emissiveIntensity: 0.45,
          roughness: 0.3,
        }),
      );
      const tg = new THREE.Group();
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(tw.w, tw.h, tw.d)), mat);
      body.position.y = tw.h * 0.5;
      tg.add(body);

      const crown = new THREE.Mesh(track(new THREE.BoxGeometry(tw.w + 0.8, 1.8, tw.d + 0.8)), accentMat);
      crown.position.y = tw.h + 0.5;
      tg.add(crown);

      if (tw.hasSpire) {
        const tier = new THREE.Mesh(track(new THREE.BoxGeometry(tw.w * 0.55, 8, tw.d * 0.55)), mat);
        tier.position.y = tw.h + 4;
        const spire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.5, 16, 6)), spireMat);
        spire.position.y = tw.h + 15;
        tg.add(tier, spire);
      }

      // Grand illuminated glass lobby entrance door on every skyscraper!
      addEntranceDoor(tg, tw.d * 0.5 + 0.06, 3.6, 3.8, 0.05);
      const canopy = new THREE.Mesh(
        track(new THREE.BoxGeometry(7.2, 0.35, 3.2)),
        accentMat,
      );
      canopy.position.set(0, 4.1, tw.d * 0.5 + 1.5);
      tg.add(canopy);

      // Floor badge signboard above lobby
      const bCanvas = document.createElement('canvas');
      bCanvas.width = 512;
      bCanvas.height = 128;
      const bc = bCanvas.getContext('2d')!;
      bc.fillStyle = '#0f172a';
      bc.fillRect(0, 0, 512, 128);
      bc.strokeStyle = '#38bdf8';
      bc.lineWidth = 8;
      bc.strokeRect(8, 8, 496, 112);
      bc.fillStyle = '#ffffff';
      bc.font = 'bold 34px sans-serif';
      bc.textAlign = 'center';
      bc.textBaseline = 'middle';
      bc.fillText(tw.name.toUpperCase(), 256, 46);
      bc.font = 'bold 26px sans-serif';
      bc.fillStyle = '#fde047';
      bc.fillText(`${tw.floors} FLOORS · PRESS E TO ENTER`, 256, 92);
      const bTex = new THREE.CanvasTexture(bCanvas);
      bTex.colorSpace = THREE.SRGBColorSpace;
      disposables.push(bTex);
      const bBoard = new THREE.Mesh(
        track(new THREE.BoxGeometry(9.2, 2.0, 0.2)),
        track(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.35 })),
      );
      bBoard.position.set(0, 5.6, tw.d * 0.5 + 0.16);
      tg.add(bBoard);

      const skyKey = `sky_${tw.name.toLowerCase().replace(/\s+/g, '_')}`;
      mountPlaqueLocal(tg, skyKey, `${tw.floors}F Tower`, Math.min(tw.w * 0.36, 3.2), 2.35, tw.d * 0.5 + 0.08, tw.x, tw.z, '#38bdf8', 1.2);
      tg.position.set(tw.x, 0, tw.z);
      tg.userData.noMerge = true;
      const tMerged = mergeStaticByMaterial(tg, { sectorSize: 64, shadowRadiusThreshold: 1.5, namePrefix: `${skyKey}_proxy` });
      for (const mg of tMerged) disposables.push(mg);
      group.add(tg);
      const tBox = {
        minX: tw.x - tw.w * 0.52,
        maxX: tw.x + tw.w * 0.52,
        minZ: tw.z - tw.d * 0.52,
        maxZ: tw.z + tw.d * 0.52,
      };
      obstacleBoxes.push(tBox);
      registerDoor(
        skyKey,
        `${tw.name} (${tw.floors}F)`,
        'skyscraper',
        tw.x,
        tw.z,
        0,
        tw.d * 0.5 + 0.14,
        3.0,
        3.0,
        0.08,
        'glass_shop',
      );
      enterableSlots.push({
        id: `city_${skyKey}_${Math.round(tw.x)}`,
        name: tw.name,
        kind: 'office',
        cx: tw.x,
        cz: tw.z,
        yaw: 0,
        width: tw.w,
        depth: tw.d,
        height: tw.h,
        totalFloors: Math.max(3, tw.floors),
        seed: 800 + Math.abs(Math.round(tw.x + tw.z)),
        hasLift: true,
        wallHex: tw.color,
        roofHex: 0x0f172a,
        accentHex: tw.accent,
        proxyGroup: tg,
        outerColliderBox: tBox,
        doorOpenWidth: 3.0,
        doorOpenHeight: 3.0,
      });
    }
  }

  // =========================================================================
  // SACRED RELIGIOUS BUILDINGS (Temple, Mosque, Church, Gurudwara — ALL ENTERABLE!)
  // =========================================================================
  {
    const sandstoneMat = track(new THREE.MeshStandardMaterial({ color: 0xebd0a7, roughness: 0.72 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xf4b942, roughness: 0.22, metalness: 0.88 }));
    const saffronMat = track(new THREE.MeshStandardMaterial({ color: 0xd96b27, roughness: 0.65 }));
    const marbleMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    const mosqueGreen = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 }));
    const churchRed = track(new THREE.MeshStandardMaterial({ color: 0x9f3b32, roughness: 0.75 }));
    const slateRoof = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65 }));

    for (const site of layout.religiousSites) {
      const sg = new THREE.Group();
      const yard = new THREE.Mesh(track(new THREE.PlaneGeometry(34, 30)), plazaStoneMat);
      yard.rotation.x = -Math.PI / 2;
      yard.position.y = -0.03;
      sg.add(yard);

      if (site.kind === 'temple') {
        const base = new THREE.Mesh(track(new THREE.BoxGeometry(22, 7.5, 18)), sandstoneMat);
        base.position.y = 3.75;
        const shikhara = new THREE.Mesh(track(new THREE.ConeGeometry(6.8, 17, 8)), saffronMat);
        shikhara.position.y = 15.8;
        const kalash = new THREE.Mesh(track(new THREE.SphereGeometry(1.4, 12, 10)), goldMat);
        kalash.position.y = 24.8;
        sg.add(base, shikhara, kalash);
        for (const ox of [-8, 8]) {
          const sh = new THREE.Mesh(track(new THREE.ConeGeometry(3.6, 10.5, 8)), sandstoneMat);
          sh.position.set(ox, 12.2, 0);
          const kl = new THREE.Mesh(track(new THREE.SphereGeometry(0.85, 8, 8)), goldMat);
          kl.position.set(ox, 17.8, 0);
          sg.add(sh, kl);
        }
        addEntranceDoor(sg, 9.05, 3.0, 3.2, 0.05);
        obstacleBoxes.push({ minX: site.x - 11.5, maxX: site.x + 11.5, minZ: site.z - 9.5, maxZ: site.z + 9.5 });
        registerDoor(site.id, site.name, 'temple', site.x, site.z, site.rot, 9.12, 2.6, 2.8, 0.08, 'wood');
      } else if (site.kind === 'mosque') {
        const base = new THREE.Mesh(track(new THREE.BoxGeometry(24, 8.2, 19)), marbleMat);
        base.position.y = 4.1;
        const dome = new THREE.Mesh(track(new THREE.SphereGeometry(6.5, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), mosqueGreen);
        dome.position.y = 8.2;
        const finial = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.3, 3.2, 8)), goldMat);
        finial.position.y = 15.6;
        sg.add(base, dome, finial);
        for (const mx of [-11.5, 11.5]) {
          for (const mz of [-8.8, 8.8]) {
            const min = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.35, 22, 10)), marbleMat);
            min.position.set(mx, 11, mz);
            const cap = new THREE.Mesh(track(new THREE.ConeGeometry(1.4, 3.6, 10)), mosqueGreen);
            cap.position.set(mx, 23.6, mz);
            sg.add(min, cap);
          }
        }
        addEntranceDoor(sg, 9.55, 3.2, 3.4, 0.05);
        obstacleBoxes.push({ minX: site.x - 12.5, maxX: site.x + 12.5, minZ: site.z - 10, maxZ: site.z + 10 });
        registerDoor(site.id, site.name, 'mosque', site.x, site.z, site.rot, 9.62, 2.6, 2.9, 0.08, 'wood');
      } else if (site.kind === 'church') {
        const nave = new THREE.Mesh(track(new THREE.BoxGeometry(16, 9.2, 22)), marbleMat);
        nave.position.y = 4.6;
        const roof = new THREE.Mesh(track(new THREE.ConeGeometry(13.5, 5.2, 4)), slateRoof);
        roof.rotation.y = Math.PI / 4;
        roof.scale.set(0.9, 1, 1.2);
        roof.position.y = 11.8;
        const tower = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 19, 5.6)), churchRed);
        tower.position.set(0, 9.5, 8.2);
        const steeple = new THREE.Mesh(track(new THREE.ConeGeometry(3.8, 9.5, 4)), slateRoof);
        steeple.rotation.y = Math.PI / 4;
        steeple.position.set(0, 23.6, 8.2);
        const crossV = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 3.8, 0.45)), goldMat);
        crossV.position.set(0, 29.5, 8.2);
        const crossH = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.45, 0.45)), goldMat);
        crossH.position.set(0, 30.2, 8.2);
        sg.add(nave, roof, tower, steeple, crossV, crossH);
        addEntranceDoor(sg, 11.05, 2.8, 3.4, 0.05);
        const isRot90 = Math.abs(Math.sin(site.rot)) > 0.5;
        obstacleBoxes.push({
          minX: site.x - (isRot90 ? 11.5 : 8.5),
          maxX: site.x + (isRot90 ? 11.5 : 8.5),
          minZ: site.z - (isRot90 ? 8.5 : 11.5),
          maxZ: site.z + (isRot90 ? 8.5 : 11.5),
        });
        registerDoor(site.id, site.name, 'church', site.x, site.z, site.rot, 11.12, 2.5, 2.9, 0.08, 'wood');
      } else if (site.kind === 'gurudwara') {
        const base = new THREE.Mesh(track(new THREE.BoxGeometry(22, 8.5, 20)), marbleMat);
        base.position.y = 4.25;
        const gDome = new THREE.Mesh(track(new THREE.SphereGeometry(6.2, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58)), goldMat);
        gDome.position.y = 8.6;
        const spire = new THREE.Mesh(track(new THREE.ConeGeometry(1.1, 4.2, 8)), goldMat);
        spire.position.y = 16.0;
        const nishanPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.34, 24, 8)), saffronMat);
        nishanPole.position.set(-13.5, 12, 9);
        const nishanFlag = new THREE.Mesh(track(new THREE.ConeGeometry(1.6, 5.2, 3)), saffronMat);
        nishanFlag.rotation.z = -Math.PI / 2;
        nishanFlag.position.set(-11, 22, 9);
        sg.add(base, gDome, spire, nishanPole, nishanFlag);
        addEntranceDoor(sg, 10.05, 3.2, 3.4, 0.05);
        const isRot90 = Math.abs(Math.sin(site.rot)) > 0.5;
        obstacleBoxes.push({
          minX: site.x - (isRot90 ? 10.5 : 11.5),
          maxX: site.x + (isRot90 ? 10.5 : 11.5),
          minZ: site.z - (isRot90 ? 11.5 : 10.5),
          maxZ: site.z + (isRot90 ? 11.5 : 10.5),
        });
        registerDoor(site.id, site.name, 'gurudwara', site.x, site.z, site.rot, 10.12, 2.6, 2.9, 0.08, 'wood');
      }

      // Signboard above shrine yard edge
      const signCanvas = document.createElement('canvas');
      signCanvas.width = 512;
      signCanvas.height = 128;
      const sc = signCanvas.getContext('2d')!;
      sc.fillStyle = site.kind === 'temple' ? '#b45309' : site.kind === 'mosque' ? '#0f766e' : site.kind === 'church' ? '#7f1d1d' : '#ca8a04';
      sc.fillRect(0, 0, 512, 128);
      sc.strokeStyle = '#fef3c7';
      sc.lineWidth = 8;
      sc.strokeRect(8, 8, 496, 112);
      sc.fillStyle = '#ffffff';
      sc.font = 'bold 34px sans-serif';
      sc.textAlign = 'center';
      sc.textBaseline = 'middle';
      sc.fillText(site.name, 256, 48);
      sc.font = 'bold 24px sans-serif';
      sc.fillStyle = '#fde68a';
      sc.fillText(site.prayerLabel.toUpperCase(), 256, 92);
      const sTex = new THREE.CanvasTexture(signCanvas);
      sTex.colorSpace = THREE.SRGBColorSpace;
      disposables.push(sTex);
      const sBoard = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 2.2, 0.25)), track(new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.45 })));
      sBoard.position.set(0, 6.2, site.kind === 'church' ? 11.2 : 9.8);
      sg.add(sBoard);

      const frontDoorZ = site.kind === 'temple' ? 9.1 : site.kind === 'mosque' ? 9.6 : site.kind === 'church' ? 11.1 : 10.1;
      mountPlaqueLocal(sg, site.id, 'Heritage Site', 3.0, 2.25, frontDoorZ, site.x, site.z, '#fbbf24', 1.15);
      sg.position.set(site.x, 0, site.z);
      sg.rotation.y = site.rot;
      sg.userData.noMerge = true;
      const rMerged = mergeStaticByMaterial(sg, { sectorSize: 64, shadowRadiusThreshold: 1.4, namePrefix: `relig_${site.id}_proxy` });
      for (const mg of rMerged) disposables.push(mg);
      group.add(sg);
      const rW = site.kind === 'temple' ? 22 : site.kind === 'mosque' ? 24 : site.kind === 'church' ? 16 : 22;
      const rD = site.kind === 'temple' ? 18 : site.kind === 'mosque' ? 19 : site.kind === 'church' ? 22 : 20;
      const rLastBox = obstacleBoxes[obstacleBoxes.length - 1];
      enterableSlots.push({
        id: `city_${site.id}`,
        name: site.name,
        kind: 'religious',
        cx: site.x,
        cz: site.z,
        yaw: site.rot,
        width: rW,
        depth: rD,
        height: 8.5,
        totalFloors: 1,
        seed: 910 + site.id.length * 13,
        hasLift: false,
        wallHex: site.kind === 'temple' ? 0xebd0a7 : 0xf8fafc,
        roofHex: site.kind === 'mosque' ? 0x0f766e : 0x334155,
        accentHex: 0xf4b942,
        proxyGroup: sg,
        outerColliderBox: rLastBox,
        doorOpenWidth: 2.6,
        doorOpenHeight: 2.8,
      });
    }
  }

  // =========================================================================
  // GRAND ENTERABLE BANKS (Srinagar & Jammu)
  // =========================================================================
  {
    const bankWall = track(new THREE.MeshStandardMaterial({ color: 0xe8e4dc, roughness: 0.55 }));
    const bankTeal = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 }));
    const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.85, roughness: 0.25 }));

    for (const bk of layout.banks) {
      const bg = new THREE.Group();
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(22, 9.8, 14)), bankWall);
      body.position.y = 4.9;
      const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(24, 1.4, 15.6)), bankTeal);
      cornice.position.y = 10.2;
      bg.add(body, cornice);
      for (const cx of [-8, -4, 4, 8]) {
        const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.6, 0.7, 9.2, 10)), bankWall);
        col.position.set(cx, 4.6, 7.6);
        bg.add(col);
      }
      const bCanvas = document.createElement('canvas');
      bCanvas.width = 512;
      bCanvas.height = 128;
      const bc = bCanvas.getContext('2d')!;
      bc.fillStyle = '#0f766e';
      bc.fillRect(0, 0, 512, 128);
      bc.strokeStyle = '#fbbf24';
      bc.lineWidth = 8;
      bc.strokeRect(8, 8, 496, 112);
      bc.fillStyle = '#fef3c7';
      bc.font = 'bold 34px sans-serif';
      bc.textAlign = 'center';
      bc.textBaseline = 'middle';
      bc.fillText(bk.name, 256, 64);
      const bTex = new THREE.CanvasTexture(bCanvas);
      bTex.colorSpace = THREE.SRGBColorSpace;
      disposables.push(bTex);
      const sign = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 2.3, 0.24)), track(new THREE.MeshStandardMaterial({ map: bTex, roughness: 0.4 })));
      sign.position.set(0, 7.8, 7.9);
      const coin = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.1, 0.25, 16)), goldMat);
      coin.rotation.x = Math.PI / 2;
      coin.position.set(0, 12.2, 7.2);
      bg.add(sign, coin);

      addEntranceDoor(bg, 7.05, 3.2, 3.2, 0.05);
      mountPlaqueLocal(bg, bk.id, 'Bank Branch', 3.1, 2.25, 7.08, bk.x, bk.z, '#14b8a6', 1.18);
      bg.position.set(bk.x, 0, bk.z);
      bg.rotation.y = bk.rot;
      bg.userData.noMerge = true;
      const bkMerged = mergeStaticByMaterial(bg, { sectorSize: 64, shadowRadiusThreshold: 1.4, namePrefix: `bank_${bk.id}_proxy` });
      for (const mg of bkMerged) disposables.push(mg);
      group.add(bg);
      const bkBox = { minX: bk.x - 11.5, maxX: bk.x + 11.5, minZ: bk.z - 7.5, maxZ: bk.z + 7.5 };
      obstacleBoxes.push(bkBox);
      registerDoor(bk.id, bk.name, 'bank', bk.x, bk.z, bk.rot, 7.14, 2.8, 2.9, 0.08, 'glass_shop');
      enterableSlots.push({
        id: `city_${bk.id}`,
        name: bk.name,
        kind: 'office',
        cx: bk.x,
        cz: bk.z,
        yaw: bk.rot,
        width: 22,
        depth: 14,
        height: 9.8,
        totalFloors: 2,
        seed: 950 + bk.id.length * 7,
        hasLift: true,
        wallHex: 0xe8e4dc,
        roofHex: 0x0f766e,
        accentHex: 0xeab308,
        proxyGroup: bg,
        outerColliderBox: bkBox,
        doorOpenWidth: 2.8,
        doorOpenHeight: 2.9,
      });
    }
  }

  // =========================================================================
  // BIG RAILWAY STATIONS (Srinagar & Jammu) + 12 KM STEEL TRACKS!
  // =========================================================================
  {
    const railLen = JAMMU_STATION_X - SRINAGAR_STATION_X + 260;
    const railMidX = (SRINAGAR_STATION_X + JAMMU_STATION_X) * 0.5;
    const ballastMat = track(new THREE.MeshStandardMaterial({ color: 0x5b5d61, roughness: 0.96 }));
    const railSteel = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.28 }));
    const sleeperMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3628, roughness: 0.92 }));

    const ballast = new THREE.Mesh(track(new THREE.BoxGeometry(railLen, 0.22, 6.2)), ballastMat);
    ballast.position.set(railMidX, 0.05, RAIL_TRACK_Z);
    group.add(ballast);

    for (const rz of [-1.25, 1.25]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(railLen, 0.22, 0.2)), railSteel);
      rail.position.set(railMidX, 0.22, RAIL_TRACK_Z + rz);
      group.add(rail);
    }

    // Instanced wooden sleepers every 4m across the full 12km corridor
    const step = 4.5;
    const count = Math.floor(railLen / step);
    const sleeperGeo = track(new THREE.BoxGeometry(0.45, 0.12, 3.8));
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, count);
    const sDummy = new THREE.Object3D();
    const startX = railMidX - railLen * 0.5;
    for (let i = 0; i < count; i++) {
      sDummy.position.set(startX + i * step, 0.16, RAIL_TRACK_Z);
      sDummy.updateMatrix();
      sleepers.setMatrixAt(i, sDummy.matrix);
    }
    sleepers.computeBoundingSphere();
    group.add(sleepers);

    for (const st of layout.railwayStations) {
      const subX = st.id.includes('jammu') ? layout.jammuCity.cx : 0;
      const hubSpec = getJkTerminalsForSubregion(subX).station;
      const built = buildWalkableTravelTerminal(
        hubSpec,
        terminalPool,
        obstacleBoxes,
        obstacleObbs,
        physicalDoors,
        true,
      );
      group.add(built.group);
      travelTerminals.push(built.terminal);
    }
  }

  // =========================================================================
  // SRINAGAR & JAMMU ISBT INTERSTATE BUS STANDS (Walkable Hinged Terminals!)
  // =========================================================================
  {
    for (const subX of [0, layout.jammuCity.cx]) {
      const busSpec = getJkTerminalsForSubregion(subX).bus_stand;
      const builtBus = buildWalkableTravelTerminal(
        busSpec,
        terminalPool,
        obstacleBoxes,
        obstacleObbs,
        physicalDoors,
        true,
      );
      group.add(builtBus.group);
      travelTerminals.push(builtBus.terminal);
    }
  }

  // =========================================================================
  // SRINAGAR & JAMMU AIRPORTS (Runways, Terminals, ATC Towers & Commercial Jets!)
  // =========================================================================
  {
    const asphaltMat = track(new THREE.MeshStandardMaterial({ color: 0x262b31, roughness: 0.9 }));
    const markWhite = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));
    const termGlass = track(new THREE.MeshPhysicalMaterial({ color: 0x7dd3fc, roughness: 0.1, metalness: 0.25, clearcoat: 1.0, transparent: true, opacity: 0.72 }));
    const termRoofMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.35 }));
    const jetWhite = track(new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.2, clearcoat: 0.9 }));
    const jetAccent = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3 }));
    const jetDark = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.7 }));

    const makeJet = () => {
      const jet = new THREE.Group();
      const fuselage = new THREE.Mesh(track(new THREE.CylinderGeometry(1.75, 1.55, 22, 12)), jetWhite);
      fuselage.rotation.z = Math.PI / 2;
      fuselage.position.y = 3.2;
      const nose = new THREE.Mesh(track(new THREE.ConeGeometry(1.75, 4.4, 12)), jetWhite);
      nose.rotation.z = -Math.PI / 2;
      nose.position.set(13.2, 3.2, 0);
      const wing = new THREE.Mesh(track(new THREE.BoxGeometry(5.8, 0.32, 24)), jetWhite);
      wing.position.set(0.5, 2.7, 0);
      const tailFin = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 5.2, 0.36)), jetAccent);
      tailFin.position.set(-9.5, 6.2, 0);
      const hStab = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.26, 8.6)), jetAccent);
      hStab.position.set(-9.8, 3.6, 0);
      for (const ez of [-5.2, 5.2]) {
        const eng = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.75, 3.4, 10)), jetDark);
        eng.rotation.z = Math.PI / 2;
        eng.position.set(1.6, 2.0, ez);
        jet.add(eng);
      }
      jet.add(fuselage, nose, wing, tailFin, hStab);
      return jet;
    };

    for (const ap of layout.airports) {
      const ag = new THREE.Group();
      // Wide tarmac apron + 360m runway!
      const apron = new THREE.Mesh(track(new THREE.PlaneGeometry(ap.runwayLen + 40, 120)), asphaltMat);
      apron.rotation.x = -Math.PI / 2;
      apron.position.set(ap.cx, 0.02, ap.cz - 24);
      ag.add(apron);

      const runway = new THREE.Mesh(track(new THREE.PlaneGeometry(ap.runwayLen, 28)), asphaltMat);
      runway.rotation.x = -Math.PI / 2;
      runway.position.set(ap.cx, 0.04, ap.cz);
      ag.add(runway);

      // Runway dashed white centerline + threshold stripes
      for (let rx = -ap.runwayLen * 0.44; rx <= ap.runwayLen * 0.44; rx += 22) {
        const dash = new THREE.Mesh(track(new THREE.PlaneGeometry(10, 0.9)), markWhite);
        dash.rotation.x = -Math.PI / 2;
        dash.position.set(ap.cx + rx, 0.06, ap.cz);
        ag.add(dash);
      }
      for (const end of [-1, 1]) {
        for (let rz = -10; rz <= 10; rz += 4) {
          const bar = new THREE.Mesh(track(new THREE.PlaneGeometry(12, 1.5)), markWhite);
          bar.rotation.x = -Math.PI / 2;
          bar.position.set(ap.cx + end * (ap.runwayLen * 0.47), 0.06, ap.cz + rz);
          ag.add(bar);
        }
      }

      // Walkable Glass Airport Terminal Building (Check-In Counter, Lounge Bench, Hinged Doors!)
      const subX = ap.noSnow ? layout.jammuCity.cx : 0;
      const apSpec = getJkTerminalsForSubregion(subX).airport;
      const builtAp = buildWalkableTravelTerminal(
        apSpec,
        terminalPool,
        obstacleBoxes,
        obstacleObbs,
        physicalDoors,
        true,
      );
      ag.add(builtAp.group);
      travelTerminals.push(builtAp.terminal);

      // Tall ATC Control Tower
      const atcBase = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 4.4, 34, 12)), track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 })));
      atcBase.position.set(ap.terminalX + 54, 17, ap.terminalZ + 4);
      const atcCab = new THREE.Mesh(track(new THREE.CylinderGeometry(5.6, 3.8, 5.2, 12)), termGlass);
      atcCab.position.set(ap.terminalX + 54, 36.2, ap.terminalZ + 4);
      const atcCap = new THREE.Mesh(track(new THREE.CylinderGeometry(6.2, 6.2, 1.2, 12)), termRoofMat);
      atcCap.position.set(ap.terminalX + 54, 39.2, ap.terminalZ + 4);
      ag.add(atcBase, atcCab, atcCap);

      // Static commercial airliners parked on outer wing apron (clear of boarding bay)
      const parked1 = makeJet();
      parked1.position.set(ap.cx - 88, 0, ap.cz - 34);
      parked1.rotation.y = Math.PI * 0.12;
      const parked2 = makeJet();
      parked2.position.set(ap.cx + 88, 0, ap.cz - 36);
      parked2.rotation.y = -Math.PI * 0.08;
      ag.add(parked1, parked2);

      // 1 Live cruising commercial jet circling overhead!
      const flyingJet = makeJet();
      flyingJet.position.set(ap.cx, 62, ap.cz);
      ag.add(flyingJet);
      airplanes.push({
        group: flyingJet,
        cx: ap.cx,
        cz: ap.cz,
        radius: 220,
        alt: 58,
        angle: ap.noSnow ? Math.PI : 0,
        speed: 0.24,
      });

      group.add(ag);
    }
  }

  // =========================================================================
  // LUXURY CAR SHOWROOM (Audi, Mercedes, BMW — Enterable Glass Pavilion!)
  // =========================================================================
  {
    const sr = layout.showroom;
    const sg = new THREE.Group();
    const sGlass = track(new THREE.MeshPhysicalMaterial({ color: 0xbfe6ff, roughness: 0.08, clearcoat: 1.0, transparent: true, opacity: 0.55 }));
    const sDark = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.6 }));
    const sTrim = track(new THREE.MeshStandardMaterial({ color: 0xe11d48, emissive: 0x9f1239, emissiveIntensity: 0.55 }));
    const lot = new THREE.Mesh(track(new THREE.PlaneGeometry(46, 36)), plazaStoneMat);
    lot.rotation.x = -Math.PI / 2;
    lot.position.y = -0.02;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(34, 8.2, 20)), sGlass);
    body.position.y = 4.1;
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(36, 1.2, 22)), sDark);
    roof.position.y = 8.5;
    const neon = new THREE.Mesh(track(new THREE.BoxGeometry(36.2, 0.35, 22.2)), sTrim);
    neon.position.y = 8.0;

    const sCanvas = document.createElement('canvas');
    sCanvas.width = 512;
    sCanvas.height = 128;
    const sc = sCanvas.getContext('2d')!;
    sc.fillStyle = '#09090b';
    sc.fillRect(0, 0, 512, 128);
    sc.strokeStyle = '#e11d48';
    sc.lineWidth = 8;
    sc.strokeRect(8, 8, 496, 112);
    sc.fillStyle = '#ffffff';
    sc.font = 'bold 34px sans-serif';
    sc.textAlign = 'center';
    sc.textBaseline = 'middle';
    sc.fillText('LUXURY CAR SHOWROOM', 256, 46);
    sc.font = 'bold 26px sans-serif';
    sc.fillStyle = '#fde047';
    sc.fillText('AUDI  ·  MERCEDES  ·  BMW', 256, 94);
    const sTex = new THREE.CanvasTexture(sCanvas);
    sTex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(sTex);
    const sBoard = new THREE.Mesh(track(new THREE.BoxGeometry(16, 3.2, 0.25)), track(new THREE.MeshStandardMaterial({ map: sTex, roughness: 0.3 })));
    sBoard.position.set(0, 7.2, 10.3);

    sg.add(lot, body, roof, neon, sBoard);
    addEntranceDoor(sg, 10.05, 3.8, 3.4, 0.05);
    mountPlaqueLocal(sg, sr.id, 'Showroom #1', 3.6, 2.3, 10.08, sr.x, sr.z, '#e11d48', 1.2);
    sg.position.set(sr.x, 0, sr.z);
    sg.rotation.y = sr.rot;
    sg.userData.noMerge = true;
    const srMerged = mergeStaticByMaterial(sg, { sectorSize: 64, shadowRadiusThreshold: 1.4, namePrefix: 'showroom_proxy' });
    for (const mg of srMerged) disposables.push(mg);
    group.add(sg);
    const srBox = { minX: sr.x - 17.5, maxX: sr.x + 17.5, minZ: sr.z - 10.5, maxZ: sr.z + 10.5 };
    obstacleBoxes.push(srBox);
    registerDoor(sr.id, sr.name, 'showroom', sr.x, sr.z, sr.rot, 10.14, 3.2, 3.0, 0.08, 'glass_shop');
    enterableSlots.push({
      id: `city_${sr.id}`,
      name: sr.name,
      kind: 'commercial',
      cx: sr.x,
      cz: sr.z,
      yaw: sr.rot,
      width: 34,
      depth: 20,
      height: 8.2,
      totalFloors: 2,
      seed: 1024,
      hasLift: true,
      wallHex: 0x1e293b,
      roofHex: 0x0f172a,
      accentHex: 0xe11d48,
      proxyGroup: sg,
      outerColliderBox: srBox,
      doorOpenWidth: 3.2,
      doorOpenHeight: 3.0,
    });
  }

  // =========================================================================
  // VALLEY SPORTS CLUB (Football Pitch, Basketball, Tennis + Active Athletes!)
  // =========================================================================
  {
    const scData = layout.sportsClub;
    const cg = new THREE.Group();
    const turfMat = track(new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.9 }));
    const bballMat = track(new THREE.MeshStandardMaterial({ color: 0xc26c38, roughness: 0.78 }));
    const tennisMat = track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78 }));
    const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7 }));

    const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(scData.w, scData.d)), plazaStoneMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(scData.cx, -0.04, scData.cz);
    cg.add(ground);

    // Football Pitch (West side)
    const fbX = scData.cx - 26;
    const fbZ = scData.cz + 10;
    const pitch = new THREE.Mesh(track(new THREE.PlaneGeometry(54, 34)), turfMat);
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(fbX, -0.01, fbZ);
    const midLine = new THREE.Mesh(track(new THREE.PlaneGeometry(0.45, 34)), whiteMat);
    midLine.rotation.x = -Math.PI / 2;
    midLine.position.set(fbX, 0.01, fbZ);
    const centerRing = new THREE.Mesh(track(new THREE.RingGeometry(4.2, 4.6, 20)), whiteMat);
    centerRing.rotation.x = -Math.PI / 2;
    centerRing.position.set(fbX, 0.01, fbZ);
    cg.add(pitch, midLine, centerRing);
    for (const side of [-1, 1]) {
      const goal = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 2.6, 7.6)), whiteMat);
      goal.position.set(fbX + side * 26.5, 1.3, fbZ);
      cg.add(goal);
    }

    // Basketball Court (East-North)
    const bbX = scData.cx + 28;
    const bbZ = scData.cz + 10;
    const bCourt = new THREE.Mesh(track(new THREE.PlaneGeometry(28, 17)), bballMat);
    bCourt.rotation.x = -Math.PI / 2;
    bCourt.position.set(bbX, 0.0, bbZ);
    cg.add(bCourt);
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 3.6, 6)), whiteMat);
      pole.position.set(bbX + side * 13.5, 1.8, bbZ);
      const board = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 1.3, 2.0)), whiteMat);
      board.position.set(bbX + side * 13.1, 3.4, bbZ);
      cg.add(pole, board);
    }

    // Tennis Court (East-South)
    const tnX = scData.cx + 28;
    const tnZ = scData.cz + 30;
    const tCourt = new THREE.Mesh(track(new THREE.PlaneGeometry(26, 13)), tennisMat);
    tCourt.rotation.x = -Math.PI / 2;
    tCourt.position.set(tnX, 0.0, tnZ);
    const net = new THREE.Mesh(track(new THREE.BoxGeometry(0.15, 1.1, 13)), whiteMat);
    net.position.set(tnX, 0.55, tnZ);
    cg.add(tCourt, net);

    // Animated Sports Ball on football pitch!
    sportsBall = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.38, 10, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })),
    );
    sportsBall.position.set(fbX, 0.4, fbZ);
    cg.add(sportsBall);

    // Animated Athletes playing Football, Basketball & Tennis!
    const makeAthlete = (hex: number) => {
      const ag = new THREE.Group();
      const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.25, 0.22, 0.9, 8)), track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.7 })));
      body.position.y = 1.0;
      const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 8, 6)), track(new THREE.MeshStandardMaterial({ color: 0xe2b28b, roughness: 0.65 })));
      head.position.y = 1.65;
      const legs = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.6, 0.22)), track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 })));
      legs.position.y = 0.3;
      ag.add(body, head, legs);
      return ag;
    };

    const athleteSpecs: Array<{ x: number; z: number; col: number; axis: 'x' | 'z'; amp: number; spd: number }> = [
      { x: fbX - 10, z: fbZ - 5, col: 0xef4444, axis: 'x', amp: 6, spd: 2.2 },
      { x: fbX + 10, z: fbZ + 5, col: 0x3b82f6, axis: 'x', amp: 6, spd: 2.5 },
      { x: fbX - 4, z: fbZ + 2, col: 0xef4444, axis: 'z', amp: 7, spd: 2.8 },
      { x: fbX + 4, z: fbZ - 2, col: 0x3b82f6, axis: 'z', amp: 7, spd: 2.4 },
      { x: fbX - 18, z: fbZ, col: 0xef4444, axis: 'z', amp: 3, spd: 1.9 },
      { x: fbX + 18, z: fbZ, col: 0x3b82f6, axis: 'z', amp: 3, spd: 2.0 },
      { x: bbX - 5, z: bbZ - 2, col: 0xf97316, axis: 'x', amp: 4.5, spd: 2.7 },
      { x: bbX + 5, z: bbZ + 2, col: 0x10b981, axis: 'x', amp: 4.5, spd: 2.6 },
      { x: tnX - 8, z: tnZ, col: 0xfacc15, axis: 'z', amp: 4, spd: 3.1 },
      { x: tnX + 8, z: tnZ, col: 0xec4899, axis: 'z', amp: 4, spd: 3.0 },
    ];
    athleteSpecs.forEach((sp, i) => {
      const ath = makeAthlete(sp.col);
      ath.position.set(sp.x, 0, sp.z);
      cg.add(ath);
      sportsPlayers.push({
        group: ath,
        baseX: sp.x,
        baseZ: sp.z,
        moveAxis: sp.axis,
        amp: sp.amp,
        phase: i * 1.1,
        speed: sp.spd,
      });
    });

    // Enterable Sports Clubhouse
    const club = new THREE.Group();
    const cBody = new THREE.Mesh(track(new THREE.BoxGeometry(24, 6.2, 12)), track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 })));
    cBody.position.y = 3.1;
    const cRoof = new THREE.Mesh(track(new THREE.BoxGeometry(26, 0.9, 14)), track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.5 })));
    cRoof.position.y = 6.5;
    club.add(cBody, cRoof);
    addEntranceDoor(club, -6.05, 3.0, 2.8, 0.05);
    mountPlaqueLocal(club, scData.id, 'Clubhouse #1', -2.8, 2.15, -6.06, scData.clubhouseX, scData.clubhouseZ, '#22c55e', 1.15, Math.PI);
    club.position.set(scData.clubhouseX, 0, scData.clubhouseZ);
    club.userData.noMerge = true;
    cg.add(club);
    const clubBox = { minX: scData.clubhouseX - 12.5, maxX: scData.clubhouseX + 12.5, minZ: scData.clubhouseZ - 6.5, maxZ: scData.clubhouseZ + 6.5 };
    obstacleBoxes.push(clubBox);
    registerDoor(scData.id, scData.name, 'sports_club', scData.clubhouseX, scData.clubhouseZ, Math.PI, 6.14, 2.6, 2.7, 0.08, 'glass_shop');
    enterableSlots.push({
      id: `city_${scData.id}`,
      name: scData.name,
      kind: 'sports',
      cx: scData.clubhouseX,
      cz: scData.clubhouseZ,
      yaw: Math.PI,
      width: 24,
      depth: 12,
      height: 6.2,
      totalFloors: 2,
      seed: 1088,
      hasLift: false,
      wallHex: 0xf1f5f9,
      roofHex: 0x15803d,
      accentHex: 0x22c55e,
      proxyGroup: club,
      outerColliderBox: clubBox,
      doorOpenWidth: 2.6,
      doorOpenHeight: 2.7,
    });
    group.add(cg);
  }

  // =========================================================================
  // APEX IRON FITNESS GYM (Interactive Workouts Inside!)
  // =========================================================================
  {
    const gm = layout.gym;
    const gg = new THREE.Group();
    const gWall = track(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.55 }));
    const gOrange = track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xc2410c, emissiveIntensity: 0.4 }));
    const gGlass = track(new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.1, transparent: true, opacity: 0.5 }));
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(20, 7.6, 13)), gWall);
    body.position.y = 3.8;
    const glassFront = new THREE.Mesh(track(new THREE.BoxGeometry(17.5, 4.8, 0.25)), gGlass);
    glassFront.position.set(0, 2.8, 6.55);
    const band = new THREE.Mesh(track(new THREE.BoxGeometry(21, 0.9, 14)), gOrange);
    band.position.y = 7.4;

    const gCanvas = document.createElement('canvas');
    gCanvas.width = 512;
    gCanvas.height = 128;
    const gc = gCanvas.getContext('2d')!;
    gc.fillStyle = '#111827';
    gc.fillRect(0, 0, 512, 128);
    gc.strokeStyle = '#f97316';
    gc.lineWidth = 8;
    gc.strokeRect(8, 8, 496, 112);
    gc.fillStyle = '#ffffff';
    gc.font = 'bold 38px sans-serif';
    gc.textAlign = 'center';
    gc.textBaseline = 'middle';
    gc.fillText('APEX IRON GYM', 256, 48);
    gc.font = 'bold 24px sans-serif';
    gc.fillStyle = '#fb923c';
    gc.fillText('WORKOUT · PRESS E TO ENTER', 256, 94);
    const gTex = new THREE.CanvasTexture(gCanvas);
    gTex.colorSpace = THREE.SRGBColorSpace;
    disposables.push(gTex);
    const gSign = new THREE.Mesh(track(new THREE.BoxGeometry(12.5, 2.6, 0.25)), track(new THREE.MeshStandardMaterial({ map: gTex, roughness: 0.35 })));
    gSign.position.set(0, 6.2, 6.7);

    gg.add(body, glassFront, band, gSign);
    addEntranceDoor(gg, 6.55, 2.8, 2.8, 0.05);
    mountPlaqueLocal(gg, gm.id, 'Fitness Gym', 2.8, 2.2, 6.58, gm.x, gm.z, '#f97316', 1.15);
    gg.position.set(gm.x, 0, gm.z);
    gg.rotation.y = gm.rot;
    gg.userData.noMerge = true;
    const gmMerged = mergeStaticByMaterial(gg, { sectorSize: 64, shadowRadiusThreshold: 1.4, namePrefix: 'gym_proxy' });
    for (const mg of gmMerged) disposables.push(mg);
    group.add(gg);
    const gmBox = { minX: gm.x - 10.5, maxX: gm.x + 10.5, minZ: gm.z - 7.0, maxZ: gm.z + 7.0 };
    obstacleBoxes.push(gmBox);
    registerDoor(gm.id, gm.name, 'gym', gm.x, gm.z, gm.rot, 6.64, 2.6, 2.75, 0.08, 'glass_shop');
    enterableSlots.push({
      id: `city_${gm.id}`,
      name: gm.name,
      kind: 'sports',
      cx: gm.x,
      cz: gm.z,
      yaw: gm.rot,
      width: 20,
      depth: 13,
      height: 7.6,
      totalFloors: 2,
      seed: 1122,
      hasLift: false,
      wallHex: 0x1f2937,
      roofHex: 0x111827,
      accentHex: 0xf97316,
      proxyGroup: gg,
      outerColliderBox: gmBox,
      doorOpenWidth: 2.6,
      doorOpenHeight: 2.75,
    });
  }

  // =========================================================================
  // AMUSEMENT PARK (Rideable Giant Ferris Wheel, Carousel & Drop Tower!)
  // =========================================================================
  let amusementRefs: AmusementRefs;
  {
    const ap = layout.amusementPark;
    const ag = new THREE.Group();
    const apGround = new THREE.Mesh(track(new THREE.PlaneGeometry(ap.w, ap.d)), plazaStoneMat);
    apGround.rotation.x = -Math.PI / 2;
    apGround.position.set(ap.cx, -0.04, ap.cz);
    ag.add(apGround);

    // Colorful entrance arch
    const archMat = track(new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.4 }));
    for (const ax of [-8, 8]) {
      const p = new THREE.Mesh(track(new THREE.CylinderGeometry(0.6, 0.7, 9, 8)), archMat);
      p.position.set(ap.cx + ax, 4.5, ap.cz - ap.d * 0.5 + 2);
      ag.add(p);
    }
    const apBanner = new THREE.Mesh(track(new THREE.BoxGeometry(17.5, 2.6, 0.4)), archMat);
    apBanner.position.set(ap.cx, 9.2, ap.cz - ap.d * 0.5 + 2);
    ag.add(apBanner);

    // 1) GIANT SPINNING FERRIS WHEEL (radius 18m, center height 22m!)
    const ferrisRadius = 18;
    const ferrisCenterY = 22;
    const ferrisSteel = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.65, roughness: 0.3 }));
    const ferrisRimMat = track(new THREE.MeshStandardMaterial({ color: 0xec4899, emissive: 0xbe185d, emissiveIntensity: 0.45, roughness: 0.35 }));
    for (const s of [-1, 1]) {
      const legL = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 25, 0.9)), ferrisSteel);
      legL.position.set(ap.ferrisX + s * 4.5, 11.2, ap.ferrisZ - 6);
      legL.rotation.x = 0.25;
      const legR = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 25, 0.9)), ferrisSteel);
      legR.position.set(ap.ferrisX + s * 4.5, 11.2, ap.ferrisZ + 6);
      legR.rotation.x = -0.25;
      ag.add(legL, legR);
    }
    const ferrisWheel = new THREE.Group();
    ferrisWheel.position.set(ap.ferrisX, ferrisCenterY, ap.ferrisZ);
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(ferrisRadius, 0.55, 10, 32)), ferrisRimMat);
    ferrisWheel.add(rim);
    const ferrisGondolas: THREE.Group[] = [];
    const gondolaCols = [0x38bdf8, 0xfbbf24, 0x4ade80, 0xfb7185, 0xa78bfa, 0xf97316];
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      const spoke = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, ferrisRadius * 2, 0.28)), ferrisSteel);
      spoke.rotation.z = ang;
      if (i < 6) ferrisWheel.add(spoke);
      const gon = new THREE.Group();
      gon.position.set(Math.cos(ang) * ferrisRadius, Math.sin(ang) * ferrisRadius, 0);
      const cab = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.6, 2.2, 2.6)),
        track(new THREE.MeshStandardMaterial({ color: gondolaCols[i % gondolaCols.length], roughness: 0.4 })),
      );
      cab.position.y = -1.2;
      gon.add(cab);
      ferrisWheel.add(gon);
      ferrisGondolas.push(gon);
    }
    ag.add(ferrisWheel);

    // 2) MERRY-GO-ROUND CAROUSEL (radius 7.5m!)
    const carousel = new THREE.Group();
    carousel.position.set(ap.carouselX, 0, ap.carouselZ);
    const cBase = new THREE.Mesh(track(new THREE.CylinderGeometry(7.8, 8.2, 0.8, 20)), track(new THREE.MeshStandardMaterial({ color: 0xfde047, roughness: 0.5 })));
    cBase.position.y = 0.4;
    const cRoof = new THREE.Mesh(track(new THREE.ConeGeometry(8.6, 3.8, 16)), track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })));
    cRoof.position.y = 6.8;
    const cPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.8, 1.0, 5.2, 12)), track(new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.3 })));
    cPole.position.y = 3.2;
    carousel.add(cBase, cRoof, cPole);
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const hx = Math.cos(ang) * 5.6;
      const hz = Math.sin(ang) * 5.6;
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 5.0, 6)), ferrisSteel);
      pole.position.set(hx, 3.0, hz);
      const horse = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.75, 0.9, 1.8)),
        track(new THREE.MeshStandardMaterial({ color: gondolaCols[i % gondolaCols.length], roughness: 0.5 })),
      );
      horse.position.set(hx, 2.1 + (i % 2) * 0.45, hz);
      horse.rotation.y = -ang;
      carousel.add(pole, horse);
    }
    ag.add(carousel);

    // 3) DROP TOWER
    const dTower = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 38, 2.6)), track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.45 })));
    dTower.position.set(ap.dropTowerX, 19, ap.dropTowerZ);
    const dropCarriage = new THREE.Group();
    dropCarriage.position.set(ap.dropTowerX, 6, ap.dropTowerZ);
    const dRing = new THREE.Mesh(track(new THREE.TorusGeometry(3.2, 0.85, 8, 16)), track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })));
    dRing.rotation.x = Math.PI / 2;
    dropCarriage.add(dRing);
    ag.add(dTower, dropCarriage);

    group.add(ag);
    amusementRefs = {
      ferrisWheel,
      ferrisGondolas,
      ferrisCenter: new THREE.Vector3(ap.ferrisX, ferrisCenterY, ap.ferrisZ),
      ferrisRadius,
      carousel,
      carouselCenter: new THREE.Vector3(ap.carouselX, 0, ap.carouselZ),
      carouselRadius: 7.5,
      dropCarriage,
      dropCenter: new THREE.Vector3(ap.dropTowerX, 0, ap.dropTowerZ),
    };
  }

  // =========================================================================
  // WATER POOL COMPLEXES (Dal Splash Pool & Jammu Oasis Pool!)
  // =========================================================================
  {
    const deckMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 }));
    const poolWaterMat = track(new THREE.MeshPhysicalMaterial({ color: 0x06b6d4, emissive: 0x0284c7, emissiveIntensity: 0.25, roughness: 0.1, clearcoat: 1.0 }));
    const umbCols = [0xf43f5e, 0xfbbf24, 0x3b82f6, 0x10b981];
    for (const wp of layout.waterPools) {
      const pg = new THREE.Group();
      const deck = new THREE.Mesh(track(new THREE.PlaneGeometry(wp.w, wp.d)), deckMat);
      deck.rotation.x = -Math.PI / 2;
      deck.position.y = -0.02;
      const basin = new THREE.Mesh(track(new THREE.PlaneGeometry(wp.w - 14, wp.d - 12)), poolWaterMat);
      basin.rotation.x = -Math.PI / 2;
      basin.position.y = 0.04;
      const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.25, 4.8)), track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })));
      board.position.set(0, 1.8, -wp.d * 0.5 + 6.5);
      const bStand = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 1.8, 1.0)), stoneMat);
      bStand.position.set(0, 0.9, -wp.d * 0.5 + 4.8);
      pg.add(deck, basin, board, bStand);
      for (let i = 0; i < 4; i++) {
        const ux = -wp.w * 0.5 + 3.5;
        const uz = -wp.d * 0.35 + i * 7.5;
        const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 6)), stoneMat);
        pole.position.set(ux, 1.3, uz);
        const umb = new THREE.Mesh(track(new THREE.ConeGeometry(1.8, 0.75, 8)), track(new THREE.MeshStandardMaterial({ color: umbCols[i % umbCols.length], roughness: 0.7 })));
        umb.position.set(ux, 2.6, uz);
        pg.add(pole, umb);
      }
      pg.position.set(wp.cx, 0, wp.cz);
      group.add(pg);
    }
  }

  // =========================================================================
  // ROAMING DOGS & CATS + FLOCKS OF FLAPPING BIRDS!
  // =========================================================================
  {
    for (const p of layout.pets) {
      const petGroup = new THREE.Group();
      const mat = track(new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.85 }));
      const isDog = p.species === 'dog';
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(isDog ? 0.38 : 0.24, isDog ? 0.34 : 0.22, isDog ? 0.78 : 0.52)), mat);
      body.position.y = isDog ? 0.42 : 0.28;
      const head = new THREE.Mesh(track(new THREE.SphereGeometry(isDog ? 0.2 : 0.14, 8, 6)), mat);
      head.position.set(0, isDog ? 0.58 : 0.38, isDog ? 0.42 : 0.28);
      const tail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, isDog ? 0.32 : 0.36)), mat);
      tail.position.set(0, isDog ? 0.5 : 0.36, isDog ? -0.46 : -0.34);
      tail.rotation.x = 0.5;
      petGroup.add(body, head, tail);
      for (const lx of [-0.12, 0.12]) {
        for (const lz of [-0.22, 0.22]) {
          const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, isDog ? 0.28 : 0.18, 0.08)), mat);
          leg.position.set(lx, isDog ? 0.14 : 0.09, lz);
          petGroup.add(leg);
        }
      }
      petGroup.position.set(p.x, 0, p.z);
      group.add(petGroup);
      pets.push({
        group: petGroup,
        cx: p.cx,
        cz: p.cz,
        radius: p.radius,
        x: p.x,
        z: p.z,
        vx: (Math.random() - 0.5) * 2.4,
        vz: (Math.random() - 0.5) * 2.4,
        turnTimer: 1 + Math.random() * 2,
        phase: Math.random() * Math.PI * 2,
      });
    }

    const birdMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7, side: THREE.DoubleSide }));
    const wingGeo = track(new THREE.PlaneGeometry(0.95, 0.32));
    for (let i = 0; i < layout.birdCount; i++) {
      const bg = new THREE.Group();
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.14, 0.55)), birdMat);
      const wingL = new THREE.Mesh(wingGeo, birdMat);
      wingL.position.set(-0.5, 0, 0);
      const wingR = new THREE.Mesh(wingGeo, birdMat);
      wingR.position.set(0.5, 0, 0);
      bg.add(body, wingL, wingR);
      const cx = i % 3 === 0 ? 76 : i % 3 === 1 ? -40 : 2000;
      const cz = (i % 5 - 2) * 35;
      const radius = 38 + (i % 7) * 14;
      const alt = 22 + (i % 8) * 5;
      const angle = (i / layout.birdCount) * Math.PI * 2;
      bg.position.set(cx + Math.cos(angle) * radius, alt, cz + Math.sin(angle) * radius);
      group.add(bg);
      birds.push({
        group: bg,
        wingL,
        wingR,
        cx,
        cz,
        radius,
        alt,
        angle,
        speed: 0.32 + (i % 5) * 0.08,
        flapPhase: i * 0.8,
      });
    }
  }

  // KM Milestone Signs along the 12km Gulmarg–Jammu Expressway!
  {
    const postMat = track(new THREE.MeshStandardMaterial({ color: 0x3b4856, roughness: 0.6 }));
    for (const km of layout.kmSigns) {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 192;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = km.kmToJammu === 0 ? '#b45309' : '#0f5c3a';
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = '#f8f5ec';
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 492, 172);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = 'bold 54px sans-serif';
      ctx.fillText(km.label, 256, 76);
      ctx.font = 'bold 30px sans-serif';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(km.kmToJammu === 0 ? 'NO SNOW · WARM PLAINS' : 'NH-44 JAMMU EXPRESSWAY', 256, 138);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      disposables.push(tex);
      const signMat = track(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.45 }));
      const sg = new THREE.Group();
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 4.8, 6)), postMat);
      post.position.y = 2.4;
      const board = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 2.1, 0.24)), signMat);
      board.position.y = 4.6;
      sg.add(post, board);
      sg.position.set(km.x, 0, km.z);
      sg.rotation.y = Math.PI / 2;
      group.add(sg);
    }
  }

  // Lal Chowk Bazaar Archway Signpost
  {
    const bz = layout.bazaarSignPos;
    const arch = new THREE.Group();
    const pillarGeo = track(new THREE.BoxGeometry(0.65, 5.8, 0.65));
    const leftP = new THREE.Mesh(pillarGeo, brickMat);
    leftP.position.set(-4.8, 2.9, 0);
    const rightP = new THREE.Mesh(pillarGeo, brickMat);
    rightP.position.set(4.8, 2.9, 0);
    const board = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.2, 1.85, 0.3)),
      track(new THREE.MeshStandardMaterial({ map: textures.bazaarSignMap, roughness: 0.45 })),
    );
    board.position.set(0, 5.6, 0);
    arch.add(leftP, rightP, board);
    arch.position.set(bz.x, 0, bz.z);
    arch.rotation.y = bz.rot;
    group.add(arch);
  }

  // 100+ Kashmiri Heritage Houses & Colorful Bazaar Shops — ALL ENTERABLE!
  const unitBoxGeo = track(new THREE.BoxGeometry(1, 1, 1));
  const gableRoofGeo = track(new THREE.ConeGeometry(0.76, 1.0, 4));
  gableRoofGeo.rotateY(Math.PI / 4);
  const winBoxGeo = track(new THREE.BoxGeometry(0.76, 0.72, 0.08));
  const wallMatCache = new Map<number, THREE.MeshStandardMaterial>();
  const roofMatCache = new Map<number, THREE.MeshStandardMaterial>();

  const getWallMat = (hex: number) => {
    let m = wallMatCache.get(hex);
    if (!m) {
      m = track(new THREE.MeshStandardMaterial({ color: hex, map: textures.timberMap, roughness: 0.8 }));
      wallMatCache.set(hex, m);
    }
    return m;
  };
  const getRoofMat = (hex: number) => {
    let m = roofMatCache.get(hex);
    if (!m) {
      m = track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.74 }));
      roofMatCache.set(hex, m);
    }
    return m;
  };

  const getCityShopDims = (shopKind: string, isStreetFront: boolean): { w: number; d: number; h: number; accentHex: number } => {
    const depthAdj = isStreetFront ? -1.0 : 0;
    switch (shopKind) {
      case 'mechanic_shop':
        return { w: 14.5, d: 11.4 + depthAdj, h: 5.2, accentHex: 0xea580c };
      case 'restaurant':
        return { w: 14.5, d: 11.4 + depthAdj, h: 5.0, accentHex: 0xd97706 };
      case 'vegetable_shop':
        return { w: 13.5, d: 11.0 + depthAdj, h: 4.8, accentHex: 0x16a34a };
      case 'bakery':
        return { w: 13.0, d: 10.8 + depthAdj, h: 4.8, accentHex: 0xd97706 };
      case 'pharmacy':
        return { w: 13.5, d: 11.0 + depthAdj, h: 4.8, accentHex: 0x10b981 };
      case 'hardware_store':
        return { w: 14.0, d: 11.2 + depthAdj, h: 5.0, accentHex: 0xea580c };
      case 'clothing_store':
        return { w: 14.0, d: 11.2 + depthAdj, h: 5.0, accentHex: 0xdb2777 };
      case 'grocery_store':
      default:
        return { w: 13.5, d: 10.8 + depthAdj, h: 4.8, accentHex: 0x15803d };
    }
  };

  layout.buildings.forEach((b, idx) => {
    // All retail shops across Srinagar, Jammu & highways become 2x–3x larger full walk-in interiors with shopkeepers & shelves!
    if (b.isShop) {
      const sKind = b.shopKind ?? 'grocery_store';
      const isStreetFront = Math.abs(b.z) < 20;
      const dims = getCityShopDims(sKind, isStreetFront);
      const built = buildWalkInShop(
        {
          id: `city_shop_${idx}`,
          name: b.name,
          shopKind: sKind,
          x: b.x,
          z: b.z,
          yaw: b.rot,
          width: dims.w,
          depth: dims.d,
          height: dims.h,
          wallHex: b.color,
          roofHex: b.roofColor,
          accentHex: dims.accentHex,
          hasSnow: !b.noSnow,
          spawnShopkeeper: true,
          seedIndex: idx,
        },
        shopPool,
        textures,
        obstacleBoxes,
        obstacleObbs,
      );
      group.add(built.group);
      walkInShops.push(built.shopRef);
      physicalDoors.push(...built.doors);
      return;
    }

    const s = b.scale;
    const w = 4.5 * s;
    const d = 3.8 * s;
    const h = (b.stories === 3 ? 5.2 : b.stories === 2 ? 3.8 : 2.6) * s;

    if (!isHeroStreetBuilding(b)) {
      const bg = new THREE.Group();

      const plinth = new THREE.Mesh(unitBoxGeo, stoneMat);
      plinth.scale.set(w + 0.25, 0.45, d + 0.25);
      plinth.position.y = 0.22;
      bg.add(plinth);

      const body = new THREE.Mesh(unitBoxGeo, getWallMat(b.color));
      body.scale.set(w, h, d);
      body.position.y = 0.45 + h * 0.5;
      body.castShadow = true;
      body.receiveShadow = true;
      bg.add(body);

      const roof = new THREE.Mesh(gableRoofGeo, getRoofMat(b.roofColor));
      roof.scale.set(w * 1.12, 2.2 * s, d * 1.12);
      roof.position.y = 0.45 + h + 1.05 * s;
      roof.castShadow = true;
      bg.add(roof);

      if (!b.noSnow) {
        const sCap = new THREE.Mesh(gableRoofGeo, snowCapMat);
        sCap.scale.set(w * 1.04, 1.35 * s, d * 1.04);
        sCap.position.y = 0.45 + h + 1.52 * s;
        bg.add(sCap);
      }

      for (let fl = 0; fl < b.stories; fl++) {
        const fy = 1.6 + fl * (h / b.stories);
        for (const fx of [-w * 0.28, w * 0.28]) {
          const wf = new THREE.Mesh(winBoxGeo, windowMat);
          wf.position.set(fx, fy, d * 0.5 + 0.04);
          bg.add(wf);
          const wb = new THREE.Mesh(winBoxGeo, windowMat);
          wb.position.set(fx, fy, -d * 0.5 - 0.04);
          bg.add(wb);
        }
      }

      addEntranceDoor(bg, d * 0.5 + 0.05, 1.18, 1.85, 0.05);

      // Realistic rooftop details: black water tank / parapet AC vent on every 3rd building
      if (b.noSnow && idx % 3 === 0) {
        const tank = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.42, 0.42, 0.85, 10)),
          track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 })),
        );
        tank.position.set(w * 0.24, 0.45 + h + 0.85, -d * 0.22);
        bg.add(tank);
      } else if (idx % 4 === 0) {
        const acBox = new THREE.Mesh(
          unitBoxGeo,
          track(new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.55, metalness: 0.35 })),
        );
        acBox.scale.set(0.7, 0.5, 0.35);
        acBox.position.set(-w * 0.32, 0.45 + h * 0.55, d * 0.5 + 0.16);
        bg.add(acBox);
      }

      if (!b.noSnow && idx % 6 === 0) chimneyTips.push(new THREE.Vector3(b.x, 0.45 + h + 2.4 * s, b.z));

      bg.position.set(b.x, 0, b.z);
      bg.rotation.y = b.rot;
      bg.userData.noMerge = true;
      const bMerged = mergeStaticByMaterial(bg, { sectorSize: 64, shadowRadiusThreshold: 1.2, namePrefix: `house_${idx}_proxy` });
      for (const mg of bMerged) disposables.push(mg);
      group.add(bg);
      var houseProxy: THREE.Group | undefined = bg;
    }

    const sinR = Math.abs(Math.sin(b.rot));
    const cosR = Math.abs(Math.cos(b.rot));
    let houseObb: OBB | undefined;
    let houseBox: { minX: number; maxX: number; minZ: number; maxZ: number } | undefined;
    if (sinR > 0.03 && cosR > 0.03) {
      houseObb = { cx: b.x, cz: b.z, halfW: w * 0.52, halfD: d * 0.52, yaw: b.rot };
      obstacleObbs.push(houseObb);
    } else {
      const hx = (w * cosR + d * sinR) * 0.52;
      const hz = (w * sinR + d * cosR) * 0.52;
      houseBox = {
        minX: b.x - hx,
        maxX: b.x + hx,
        minZ: b.z - hz,
        maxZ: b.z + hz,
      };
      obstacleBoxes.push(houseBox);
    }
    registerDoor(
      `bld_${idx}`,
      b.name,
      'house',
      b.x,
      b.z,
      b.rot,
      d * 0.5 + 0.12,
      1.15,
      2.05,
      0.08,
      'wood',
    );
    enterableSlots.push({
      id: `city_house_${idx}`,
      name: b.name,
      kind: 'house',
      cx: b.x,
      cz: b.z,
      yaw: b.rot,
      width: w,
      depth: d,
      height: h,
      totalFloors: Math.max(1, b.stories),
      seed: 2000 + idx * 31,
      hasLift: b.stories >= 3,
      wallHex: b.color,
      roofHex: b.roofColor,
      accentHex: 0x3b281c,
      noSnow: b.noSnow,
      proxyGroup: houseProxy,
      outerColliderBox: houseBox,
      outerColliderObb: houseObb,
      doorOpenWidth: 1.25,
      doorOpenHeight: 2.05,
    });
    {
      const plx = Math.min(w * 0.34, 1.35);
      const plz = d * 0.5 + 0.1;
      const wx = b.x + plx * cosR + plz * sinR;
      const wz = b.z - plx * sinR + plz * cosR;
      mountPlaqueLocal(group, `city_house_${idx}`, `House No. ${idx + 1}`, wx, 2.05, wz, b.x, b.z, '#38bdf8', 0.96, b.rot);
    }
  });

  // Roadside Green Colony & Sector Entrance Signboards across J&K
  {
    const colonySignSpots: Array<{ colonyId: string; x: number; z: number; yaw: number }> = [
      { colonyId: 'jk_main_bazaar', x: -16, z: -56, yaw: 0 },
      { colonyId: 'jk_sector_1', x: -42, z: -13, yaw: Math.PI * 0.5 },
      { colonyId: 'jk_rajbagh_colony', x: -78, z: -14, yaw: Math.PI * 0.5 },
      { colonyId: 'jk_dal_sector', x: 64, z: -14, yaw: -Math.PI * 0.5 },
      { colonyId: 'jk_karan_nagar', x: -148, z: -72, yaw: 0 },
      { colonyId: 'jk_hazratbal_campus', x: 215, z: -90, yaw: 0 },
      { colonyId: 'jk_bemina_transit', x: -145, z: 138, yaw: 0 },
      { colonyId: 'jk_nowgam_rail', x: 110, z: 158, yaw: 0 },
      { colonyId: 'jk_gulmarg_colony', x: 840, z: -14, yaw: -Math.PI * 0.5 },
      { colonyId: 'jk_chinar_forest', x: -945, z: -20, yaw: Math.PI * 0.5 },
      { colonyId: 'jk_heritage_manor', x: -1165, z: -280, yaw: 0 },
      { colonyId: 'jk_pahalgam_town', x: -1430, z: 22, yaw: Math.PI * 0.5 },
      { colonyId: 'jk_raghunath_bazaar', x: JAMMU_CITY_X - 74, z: -14, yaw: Math.PI * 0.5 },
      { colonyId: 'jk_gandhi_nagar_jammu', x: JAMMU_CITY_X + 68, z: 16, yaw: 0 },
    ];
    const jkZones = getColonyZonesForState('jk');
    for (const spot of colonySignSpots) {
      const col = jkZones.find((zDef) => zDef.id === spot.colonyId);
      if (!col) continue;
      const sign = buildColonyEntranceSign(
        shopPool.addressSignPool,
        col.name,
        `${col.subCity} · ${col.shortName}`,
        col.accentColor,
      );
      sign.position.set(spot.x, 0, spot.z);
      sign.rotation.y = spot.yaw;
      sign.userData.lodCategory = 'SmallClutter';
      group.add(sign);
    }
  }

  // Moored Kashmiri Houseboats on Dal Lake
  layout.houseboats.forEach((hb, idx) => {
    const boat = new THREE.Group();
    const s = hb.scale ?? 1.0;
    const hull = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.65, 7.6)), woodDarkMat);
    hull.position.y = 0.2;
    const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 1.55, 5.8)), woodCarvedMat);
    cabin.position.set(0, 1.25, -0.2);
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(1.9, 1.0, 4)), getRoofMat(0x3a4852));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.0, 1.0, 2.75);
    roof.position.y = 2.45;
    const snowRoof = new THREE.Mesh(track(new THREE.ConeGeometry(1.7, 0.55, 4)), snowCapMat);
    snowRoof.rotation.y = Math.PI / 4;
    snowRoof.scale.set(1.0, 1.0, 2.55);
    snowRoof.position.y = 2.76;
    boat.add(hull, cabin, roof, snowRoof);
    for (const side of [-1, 1]) {
      for (const wz of [-1.6, 0, 1.6]) {
        const w = new THREE.Mesh(winBoxGeo, windowMat);
        w.rotation.y = Math.PI / 2;
        w.position.set(side * 1.12, 1.32, wz);
        boat.add(w);
      }
    }
    boat.position.set(hb.x, 0.02, hb.z);
    boat.rotation.y = hb.rot ?? 0;
    boat.scale.setScalar(s);
    boat.userData.lodCategory = 'Building';
    group.add(boat);
    bobbingBoats.push({ group: boat, baseY: 0.02, phase: idx * 1.3 });
  });

  // Shikara Boats
  const canopyMat = track(new THREE.MeshStandardMaterial({ color: 0x9c3730, roughness: 0.78 }));
  layout.shikaras.forEach((sh, idx) => {
    const sk = new THREE.Group();
    const hull = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.28, 3.8)), woodDarkMat);
    hull.position.y = 0.1;
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 0.14, 1.6)), canopyMat);
    roof.position.y = 0.85;
    sk.add(hull, roof);
    sk.position.set(sh.x, 0.0, sh.z);
    sk.rotation.y = sh.rot ?? 0;
    sk.scale.setScalar(sh.scale ?? 1);
    sk.userData.lodCategory = 'SmallClutter';
    group.add(sk);
    bobbingBoats.push({ group: sk, baseY: 0.0, phase: idx * 1.9 + 0.4 });
  });

  // City Streetlamps (Instanced)
  const poleGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 3.8, 6));
  poleGeo.translate(0, 1.9, 0);
  const bulbGeo = track(new THREE.OctahedronGeometry(0.28, 0));
  bulbGeo.translate(0, 3.9, 0);
  const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x262e35, roughness: 0.45, metalness: 0.72 }));
  const lampCount = layout.lamps.length;
  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCount);
  const bulbs = new THREE.InstancedMesh(bulbGeo, lanternGlassMat, lampCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < lampCount; i++) {
    dummy.position.set(layout.lamps[i].x, 0, layout.lamps[i].z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    bulbs.setMatrixAt(i, dummy.matrix);
    obstacleBoxes.push({
      minX: layout.lamps[i].x - 0.25,
      maxX: layout.lamps[i].x + 0.25,
      minZ: layout.lamps[i].z - 0.25,
      maxZ: layout.lamps[i].z + 0.25,
    });
  }
  poles.computeBoundingSphere();
  bulbs.computeBoundingSphere();
  group.add(poles, bulbs);

  // Snowmen
  const carrotMat = track(new THREE.MeshStandardMaterial({ color: 0xe37627, roughness: 0.7 }));
  const scarfMat = track(new THREE.MeshStandardMaterial({ color: 0xc03b32, roughness: 0.85 }));
  for (const sm of layout.snowmen) {
    const man = new THREE.Group();
    const b1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.52, 10, 8)), snowCapMat); b1.position.y = 0.48;
    const b2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.38, 10, 8)), snowCapMat); b2.position.y = 1.08;
    const b3 = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 10, 8)), snowCapMat); b3.position.y = 1.56;
    const scarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.25, 0.06, 6, 12)), scarfMat);
    scarf.rotation.x = Math.PI / 2; scarf.position.y = 1.38;
    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.05, 0.26, 6)), carrotMat);
    nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.56, 0.3);
    man.add(b1, b2, b3, scarf, nose);
    man.position.set(sm.x, 0, sm.z);
    man.scale.setScalar(sm.scale ?? 1);
    group.add(man);
    const smRad = 0.54 * (sm.scale ?? 1);
    obstacleBoxes.push({
      minX: sm.x - smRad,
      maxX: sm.x + smRad,
      minZ: sm.z - smRad,
      maxZ: sm.z + smRad,
    });
  }

  // Dense Instanced Trees (Snow-capped in Kashmir, ZERO snow caps along Jammu Hwy & Jammu City!)
  // Skip plain cone trees inside the upgraded Stage 2 Residency Boulevard hero street so bespoke deodars & bare winter trees stand cleanly.
  const treeCoords = generateCityTrees(layout).filter(
    (t) => t.noSnow || !(t.x > -72 && t.x < 58 && Math.abs(t.z) < 26),
  );
  const buildFlutedTier = (
    radius: number,
    height: number,
    yBase: number,
    radialSegs: number,
    lobes: number,
    phase: number,
    droop: number,
  ): THREE.BufferGeometry => {
    const geo = new THREE.ConeGeometry(radius, height, radialSegs, 3);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const r = Math.hypot(x, z);
      if (r > 0.01) {
        const ang = Math.atan2(z, x);
        const hNorm = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1);
        const scallop = 1 + (1 - hNorm) * (0.2 * Math.sin(ang * lobes + phase) + 0.08 * Math.cos(ang * (lobes + 3) - phase * 0.7));
        const skirtFlare = 1 + Math.pow(1 - hNorm, 2.2) * 0.12;
        const nx = x * scallop * skirtFlare;
        const nz = z * scallop * skirtFlare;
        const ny = y - (1 - hNorm) * droop * (0.55 + 0.45 * Math.sin(ang * lobes + phase));
        pos.setXYZ(i, nx, ny, nz);
      }
    }
    geo.translate(0, yBase + height * 0.5, 0);
    geo.computeVertexNormals();
    return geo;
  };

  const trunkGeo = track(new THREE.CylinderGeometry(0.14, 0.34, 2.35, 8, 2));
  trunkGeo.translate(0, 1.12, 0);

  const lowerA = buildFlutedTier(2.15, 2.3, 1.25, 16, 7, 0.2, 0.26);
  const lowerB = buildFlutedTier(1.75, 2.15, 2.35, 15, 7, 1.1, 0.22);
  const crownGeo1 = track(mergeGeometries([lowerA, lowerB], false) ?? lowerA);
  if (crownGeo1 !== lowerA) {
    lowerA.dispose();
    lowerB.dispose();
  }

  const upperA = buildFlutedTier(1.4, 1.95, 3.35, 14, 6, 0.7, 0.18);
  const upperB = buildFlutedTier(0.95, 1.75, 4.45, 12, 5, 1.9, 0.12);
  const crownGeo2 = track(mergeGeometries([upperA, upperB], false) ?? upperA);
  if (crownGeo2 !== upperA) {
    upperA.dispose();
    upperB.dispose();
  }

  const snowMid = buildFlutedTier(1.36, 0.72, 4.42, 13, 6, 0.7, 0.14);
  const snowTop = buildFlutedTier(0.9, 0.92, 5.28, 11, 5, 1.9, 0.1);
  const capGeo = track(mergeGeometries([snowMid, snowTop], false) ?? snowTop);
  if (capGeo !== snowTop) {
    snowMid.dispose();
    snowTop.dispose();
  }

  const barkMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3628, roughness: 0.94 }));
  const leafMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));

  const tn = treeCoords.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, tn);
  const c1 = new THREE.InstancedMesh(crownGeo1, leafMat, tn);
  const c2 = new THREE.InstancedMesh(crownGeo2, leafMat, tn);
  const caps = new THREE.InstancedMesh(capGeo, snowCapMat, tn);
  const col = new THREE.Color();
  const palette = [0x2a5041, 0x315948, 0x244439, 0x8f4e28, 0xa8642d, 0x4f803d, 0x3e6b35];

  for (let i = 0; i < tn; i++) {
    const t = treeCoords[i];
    dummy.position.set(t.x, -0.25, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.scale, t.scale * (0.92 + (i % 3) * 0.1), t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    c1.setMatrixAt(i, dummy.matrix);
    c2.setMatrixAt(i, dummy.matrix);
    if (t.noSnow) {
      dummy.position.set(0, -500, 0);
      dummy.scale.setScalar(0);
      dummy.updateMatrix();
    }
    caps.setMatrixAt(i, dummy.matrix);
    col.setHex(t.noSnow ? palette[5 + (i % 2)] : t.chinar ? palette[3 + (i % 2)] : palette[i % 3]);
    c1.setColorAt(i, col);
    c2.setColorAt(i, col);

    // Register solid tree trunk AABB collider for playable area trees so vehicles never pass through!
    if (Math.abs(t.x) < 2700 && Math.abs(t.z) < 750) {
      const rad = Math.max(0.45, 0.36 * t.scale);
      obstacleBoxes.push({
        minX: t.x - rad,
        maxX: t.x + rad,
        minZ: t.z - rad,
        maxZ: t.z + rad,
      });
    }
  }
  trunks.computeBoundingSphere();
  c1.computeBoundingSphere();
  c2.computeBoundingSphere();
  caps.computeBoundingSphere();
  trunks.castShadow = false;
  c1.castShadow = false;
  c2.castShadow = false;
  caps.castShadow = false;
  poles.castShadow = false;
  bulbs.castShadow = false;
  group.add(trunks, c1, c2, caps);

  // Freeze matrices on static city buildings/props (skip animated boats, animals, birds, planes, amusement, doors)
  const dynamicRoots = new Set<THREE.Object3D>();
  for (const b of bobbingBoats) dynamicRoots.add(b.group);
  for (const a of animals) dynamicRoots.add(a.group);
  for (const p of pets) dynamicRoots.add(p.group);
  for (const bd of birds) dynamicRoots.add(bd.group);
  for (const pl of airplanes) dynamicRoots.add(pl.group);
  for (const sp of sportsPlayers) dynamicRoots.add(sp.group);
  if (sportsBall) dynamicRoots.add(sportsBall);
  dynamicRoots.add(amusementRefs.ferrisWheel);
  for (const g of amusementRefs.ferrisGondolas) dynamicRoots.add(g);
  dynamicRoots.add(amusementRefs.carousel);
  dynamicRoots.add(amusementRefs.dropCarriage);
  for (const d of physicalDoors) dynamicRoots.add(d.pivot);

  // Merge purely decorative static city meshes by shared material per 160m sector
  // (interactive doors, vehicles, boats, animals, birds, planes, rides & sports stay untouched!)
  const mergedCityGeos = mergeStaticByMaterial(group, {
    sectorSize: 160,
    skipRoots: dynamicRoots,
    shadowRadiusThreshold: 1.35,
    namePrefix: 'city_static',
  });
  for (const mg of mergedCityGeos) disposables.push(mg);

  const freezeStaticSubtree = (obj: THREE.Object3D, insideDynamic: boolean) => {
    const isDyn = insideDynamic || dynamicRoots.has(obj);
    obj.frustumCulled = true;
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (m.geometry && !m.geometry.boundingSphere) {
        m.geometry.computeBoundingSphere();
      }
      const r = m.geometry?.boundingSphere?.radius ?? 0;
      if (r > 0 && r < 1.15) {
        m.castShadow = false;
      }
    }
    if (!isDyn) {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      freezeStaticSubtree(children[i], isDyn);
    }
  };
  freezeStaticSubtree(group, false);

  return {
    group,
    chimneyTips,
    bobbingBoats,
    obstacleBoxes,
    obstacleObbs,
    enterableBuildings,
    enterableSlots,
    physicalDoors,
    walkInShops,
    travelTerminals,
    animals,
    pets,
    birds,
    airplanes,
    sportsPlayers,
    sportsBall,
    amusement: amusementRefs,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function createZooAnimal(
  species: 'bear' | 'snow_leopard' | 'deer' | 'goat' | 'peacock',
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const specMap = {
    bear: { body: 0x543622, sx: 1.0, sy: 0.9, sz: 1.7, legH: 0.55, headR: 0.42 },
    snow_leopard: { body: 0xdce4ea, sx: 0.65, sy: 0.55, sz: 1.55, legH: 0.52, headR: 0.3 },
    deer: { body: 0x9c6b42, sx: 0.62, sy: 0.68, sz: 1.5, legH: 0.9, headR: 0.28 },
    goat: { body: 0xe6e0d5, sx: 0.55, sy: 0.55, sz: 1.25, legH: 0.65, headR: 0.25 },
    peacock: { body: 0x0e7490, sx: 0.4, sy: 0.36, sz: 0.65, legH: 0.35, headR: 0.16 },
  };
  const sp = specMap[species];
  const mat = track(new THREE.MeshStandardMaterial({ color: sp.body, roughness: 0.82 }));
  const body = new THREE.Mesh(track(new THREE.BoxGeometry(sp.sx, sp.sy, sp.sz)), mat);
  body.position.y = sp.legH + sp.sy * 0.5;
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(sp.headR, 10, 8)), mat);
  head.position.set(0, sp.legH + sp.sy * 0.8 + (species === 'deer' ? 0.35 : 0.1), sp.sz * 0.58);
  g.add(body, head);

  if (species === 'peacock') {
    const tail = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.65, 10, 0, Math.PI)),
      track(new THREE.MeshStandardMaterial({ color: 0x10b981, side: THREE.DoubleSide, roughness: 0.6 })),
    );
    tail.position.set(0, 0.82, -0.38);
    g.add(tail);
  } else {
    const legGeo = track(new THREE.BoxGeometry(0.16, sp.legH, 0.16));
    for (const lx of [-sp.sx * 0.35, sp.sx * 0.35]) {
      for (const lz of [-sp.sz * 0.32, sp.sz * 0.32]) {
        const leg = new THREE.Mesh(legGeo, mat);
        leg.position.set(lx, sp.legH * 0.5, lz);
        g.add(leg);
      }
    }
    if (species === 'deer' || species === 'goat') {
      const hornMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.9 }));
      for (const hx of [-0.14, 0.14]) {
        const h = new THREE.Mesh(track(new THREE.ConeGeometry(0.05, 0.5, 5)), hornMat);
        h.position.set(hx, head.position.y + 0.35, head.position.z - 0.04);
        g.add(h);
      }
    }
  }
  return g;
}

function generateCityTrees(
  layout: CityLayout,
): Array<{ x: number; z: number; scale: number; rot: number; chinar: boolean; noSnow?: boolean }> {
  const trees: Array<{ x: number; z: number; scale: number; rot: number; chinar: boolean; noSnow?: boolean }> = [];
  let s = 90913;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const isBlockedForTree = (x: number, z: number): boolean => {
    if (z >= OCEAN_START_Z - 24) return true;
    for (const ap of layout.airports) {
      if (Math.abs(x - ap.cx) < ap.runwayLen * 0.62 && Math.abs(z - ap.cz) < 125) return true;
    }
    for (const r of layout.roads) {
      if (Math.abs(x - r.cx) < r.w * 0.5 + 4 && Math.abs(z - r.cz) < r.d * 0.5 + 4) return true;
    }
    if (
      Math.abs(x - layout.amusementPark.cx) < layout.amusementPark.w * 0.55 &&
      Math.abs(z - layout.amusementPark.cz) < layout.amusementPark.d * 0.55
    ) {
      return true;
    }
    for (const st of layout.railwayStations) {
      if (Math.hypot(x - st.x, z - st.z) < 42) return true;
    }
    // Exclude Luxury Mansion Estate, Rear Garage/Basement & Heritage Manor
    if (x >= -166 && x <= -36 && z >= -322 && z <= -135) return true;
    if (Math.abs(x + 1180) < 26 && Math.abs(z + 360) < 24) return true;
    // Exclude Srinagar & Jammu construction yards & Bus Stands
    if (Math.abs(x - 16) < 24 && Math.abs(z - 82) < 22) return true;
    if (Math.abs(x - (layout.jammuCity.cx + 205)) < 28 && Math.abs(z - 146) < 25) return true;
    if (Math.hypot(x - 24, z - 152) < 26) return true;
    if (Math.hypot(x - (layout.jammuCity.cx - 118), z - 152) < 26) return true;
    return false;
  };

  // Parks
  for (const pk of layout.parks) {
    const cnt = Math.min(35, Math.round((pk.w * pk.d) / 80));
    for (let i = 0; i < cnt; i++) {
      const tx = pk.cx + (rand() - 0.5) * (pk.w - 8);
      const tz = pk.cz + (rand() - 0.5) * (pk.d - 8);
      if (Math.abs(tx - pk.cx) < 5.2 || Math.abs(tz - pk.cz) < 5.2) continue;
      if (isBlockedForTree(tx, tz)) continue;
      trees.push({ x: tx, z: tz, scale: 0.95 + rand() * 0.65, rot: rand() * Math.PI * 2, chinar: i % 2 === 0, noSnow: pk.isJammu });
    }
  }

  // University Campus trees
  for (let i = 0; i < 24; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = layout.university.x + side * (16 + rand() * 26);
    const tz = layout.university.z + 10 + rand() * 22;
    if (isBlockedForTree(tx, tz)) continue;
    trees.push({
      x: tx,
      z: tz,
      scale: 1.1 + rand() * 0.6,
      rot: rand() * Math.PI * 2,
      chinar: i % 3 === 0,
    });
  }

  // Roadside trees lining the Srinagar–Jammu Expressway inside J&K bounds
  for (let tx = 1300; tx <= 2700; tx += 210) {
    for (const side of [-1, 1]) {
      const fx = tx + (rand() - 0.5) * 40;
      const fz = side * (18 + rand() * 24);
      if (isBlockedForTree(fx, fz)) continue;
      trees.push({
        x: fx,
        z: fz,
        scale: 1.45 + rand() * 1.1,
        rot: rand() * Math.PI * 2,
        chinar: tx < 2800 && rand() > 0.7,
        noSnow: tx >= 2800,
      });
    }
  }

  // Lush subtropical green trees around Sunny Jammu City (ZERO snow!)
  for (let i = 0; i < 65; i++) {
    const tx = layout.jammuCity.cx + (rand() - 0.5) * 420;
    const tz = (rand() - 0.5) * 340;
    if (Math.abs(tz) < 16 || Math.abs(Math.abs(tx - layout.jammuCity.cx) - 80) < 14 || Math.abs(tx - layout.jammuCity.cx) < 16) continue;
    if (Math.hypot(tx - layout.jammuCity.templeX, tz - layout.jammuCity.templeZ) < 28) continue;
    if (isBlockedForTree(tx, tz)) continue;
    trees.push({ x: tx, z: tz, scale: 1.2 + rand() * 1.2, rot: rand() * Math.PI * 2, chinar: false, noSnow: true });
  }

  // Vast outer valley pine forest scattered across the 4,096m Kashmir world!
  for (let i = 0; i < 600; i++) {
    const angle = rand() * Math.PI * 2;
    const rad = 180 + rand() * 1250;
    const x = Math.cos(angle) * rad;
    const z = Math.sin(angle) * rad;
    if (Math.abs(x + 8) < 22 || Math.abs(z) < 22) continue;
    if (Math.abs(Math.abs(x) - 680) < 20 || Math.abs(Math.abs(z) - 680) < 20) continue;
    if (Math.hypot(x - layout.hospital.x, z - layout.hospital.z) < 62) continue;
    if (Math.hypot(x - layout.university.x, z - layout.university.z) < 76) continue;
    if (Math.hypot(x - layout.zoo.cx, z - layout.zoo.cz) < 78) continue;
    if (Math.abs(x - layout.militaryCamp.cx) < layout.militaryCamp.w * 0.6 && Math.abs(z - layout.militaryCamp.cz) < layout.militaryCamp.d * 0.65) continue;
    if (isBlockedForTree(x, z)) continue;
    let inWater = false;
    for (const lk of layout.lakes) {
      if (Math.abs(x - lk.cx) < lk.w * 0.5 + 14 && Math.abs(z - lk.cz) < lk.d * 0.5 + 14) {
        inWater = true;
        break;
      }
    }
    if (inWater) continue;
    trees.push({ x, z, scale: 1.6 + rand() * 2.2, rot: rand() * Math.PI * 2, chinar: i % 7 === 0 });
  }

  // Dense Pinewood Royal Forest (x: -1880..-920, z: -960..-140) — all batched into the single InstancedMesh!
  for (let i = 0; i < 320; i++) {
    const x = -1880 + rand() * 960;
    const z = -960 + rand() * 820;
    if (Math.hypot(x + 1180, z + 360) < 42) continue;
    if (Math.abs(x + 1180) < 18 && z > -360 && z < 20) continue;
    if (isBlockedForTree(x, z)) continue;
    trees.push({
      x,
      z,
      scale: 1.55 + rand() * 1.95,
      rot: rand() * Math.PI * 2,
      chinar: i % 6 === 0,
    });
  }

  // Lush alpine & chinar trees lining Pahalgam New Town (x: -1860..-1440, z: 40..440)
  for (let i = 0; i < 45; i++) {
    const x = -1860 + rand() * 420;
    const z = 40 + rand() * 400;
    if (isBlockedForTree(x, z)) continue;
    trees.push({
      x,
      z,
      scale: 1.15 + rand() * 1.05,
      rot: rand() * Math.PI * 2,
      chinar: i % 3 === 0,
    });
  }
  return trees;
}
