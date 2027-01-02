import * as THREE from 'three';
import type { OBB } from '../physics/deterministicPhysics';
import type { TerminalHubSpec, TerminalKind } from '../travelTypes';
import { getAddressForBuildingKey, getColonyAtPosition } from '../worldAddresses';
import {
  AddressSignPool,
  buildBuildingAddressPlaque,
  createAddressSignPool,
} from './addressSignboards';
import {
  buildHingedDoorway,
  createHingedDoorAssets,
  HingedDoorAssets,
  PhysicalDoorRef,
} from './hingedDoors';
import { CharacterRig, createPersonCharacter } from './vehicles';

export interface WalkableTerminalRef {
  id: string;
  kind: TerminalKind;
  stateId: string;
  stateName: string;
  name: string;
  cx: number;
  cz: number;
  yaw: number;
  halfW: number;
  halfD: number;
  wallHeight: number;
  checkInWorldX: number;
  checkInWorldZ: number;
  loungeWorldX: number;
  loungeWorldZ: number;
  gateWorldX: number;
  gateWorldZ: number;
  craftDockX: number;
  craftDockZ: number;
  craftDockYaw: number;
  officerWorldX: number;
  officerWorldZ: number;
  officerRig?: CharacterRig;
  roofGroup: THREE.Group;
  interiorLightPos: THREE.Vector3;
}

export interface TravelTerminalPool {
  doorAssets: HingedDoorAssets;
  addressSignPool: AddressSignPool;
  unitBoxGeo: THREE.BoxGeometry;
  cylGeo: THREE.CylinderGeometry;
  airportWallMat: THREE.MeshStandardMaterial;
  stationWallMat: THREE.MeshStandardMaterial;
  busWallMat: THREE.MeshStandardMaterial;
  glassWallMat: THREE.MeshPhysicalMaterial;
  floorLightMat: THREE.MeshStandardMaterial;
  floorStationMat: THREE.MeshStandardMaterial;
  floorBusMat: THREE.MeshStandardMaterial;
  counterMat: THREE.MeshStandardMaterial;
  counterTopMat: THREE.MeshStandardMaterial;
  benchWoodMat: THREE.MeshStandardMaterial;
  benchFrameMat: THREE.MeshStandardMaterial;
  roofAirportMat: THREE.MeshStandardMaterial;
  roofStationMat: THREE.MeshStandardMaterial;
  roofBusMat: THREE.MeshStandardMaterial;
  trimGoldMat: THREE.MeshStandardMaterial;
  ceilingLightMat: THREE.MeshStandardMaterial;
  tarmacMat: THREE.MeshStandardMaterial;
  markWhiteMat: THREE.MeshStandardMaterial;
  markYellowMat: THREE.MeshStandardMaterial;
  signMats: Map<string, THREE.MeshStandardMaterial>;
  textures: THREE.CanvasTexture[];
  dispose: () => void;
}

function makeTiledTexture(bg: string, alt: string, line: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 256);
  const s = 64;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      if ((r + col) % 2 === 1) {
        ctx.fillStyle = alt;
        ctx.fillRect(col * s, r * s, s, s);
      }
      ctx.strokeStyle = line;
      ctx.lineWidth = 2;
      ctx.strokeRect(col * s, r * s, s, s);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 4);
  return tex;
}

export function createTravelTerminalPool(): TravelTerminalPool {
  const doorAssets = createHingedDoorAssets();
  const addressSignPool = createAddressSignPool();
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(1, 1, 1, 10);

  const airportTileTex = makeTiledTexture('#e2e8f0', '#cbd5e1', '#94a3b8');
  const stationTileTex = makeTiledTexture('#ede9fe', '#ddd6fe', '#a78bfa');
  const busTileTex = makeTiledTexture('#fef3c7', '#fde68a', '#d97706');

  const airportWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.45 });
  const stationWallMat = new THREE.MeshStandardMaterial({ color: 0xefe5d5, roughness: 0.65 });
  const busWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 });
  const glassWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.12,
    metalness: 0.15,
    transparent: true,
    opacity: 0.48,
  });

  const floorLightMat = new THREE.MeshStandardMaterial({ map: airportTileTex, roughness: 0.42 });
  const floorStationMat = new THREE.MeshStandardMaterial({ map: stationTileTex, roughness: 0.62 });
  const floorBusMat = new THREE.MeshStandardMaterial({ map: busTileTex, roughness: 0.68 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25 });
  const benchWoodMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.45 });
  const benchFrameMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.4, metalness: 0.7 });
  const roofAirportMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.42, metalness: 0.55 });
  const roofStationMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.5 });
  const roofBusMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55 });
  const trimGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.45 });
  const ceilingLightMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfef08a,
    emissiveIntensity: 1.5,
  });
  const tarmacMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.88 });
  const markWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  const markYellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55 });

  const signMats = new Map<string, THREE.MeshStandardMaterial>();
  const textures = [airportTileTex, stationTileTex, busTileTex];

  return {
    doorAssets,
    addressSignPool,
    unitBoxGeo,
    cylGeo,
    airportWallMat,
    stationWallMat,
    busWallMat,
    glassWallMat,
    floorLightMat,
    floorStationMat,
    floorBusMat,
    counterMat,
    counterTopMat,
    benchWoodMat,
    benchFrameMat,
    roofAirportMat,
    roofStationMat,
    roofBusMat,
    trimGoldMat,
    ceilingLightMat,
    tarmacMat,
    markWhiteMat,
    markYellowMat,
    signMats,
    textures,
    dispose: () => {
      doorAssets.dispose();
      addressSignPool.dispose();
      unitBoxGeo.dispose();
      cylGeo.dispose();
      airportWallMat.dispose();
      stationWallMat.dispose();
      busWallMat.dispose();
      glassWallMat.dispose();
      floorLightMat.dispose();
      floorStationMat.dispose();
      floorBusMat.dispose();
      counterMat.dispose();
      counterTopMat.dispose();
      benchWoodMat.dispose();
      benchFrameMat.dispose();
      roofAirportMat.dispose();
      roofStationMat.dispose();
      roofBusMat.dispose();
      trimGoldMat.dispose();
      ceilingLightMat.dispose();
      tarmacMat.dispose();
      markWhiteMat.dispose();
      markYellowMat.dispose();
      signMats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
    },
  };
}

function getSignMaterial(
  pool: TravelTerminalPool,
  title: string,
  subtitle: string,
  bgHex: string,
  borderHex: string,
  subColor = '#fde68a',
): THREE.MeshStandardMaterial {
  const key = `${title}|${subtitle}|${bgHex}|${borderHex}`;
  const existing = pool.signMats.get(key);
  if (existing) return existing;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 32px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.toUpperCase().slice(0, 26), 256, 52);
  ctx.font = 'bold 21px sans-serif';
  ctx.fillStyle = subColor;
  ctx.fillText(subtitle.slice(0, 36), 256, 102);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  pool.textures.push(tex);
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36 });
  pool.signMats.set(key, mat);
  return mat;
}

export function localToWorldTerminal(
  cx: number,
  cz: number,
  yaw: number,
  lx: number,
  lz: number,
): { x: number; z: number } {
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  return {
    x: cx + lx * c + lz * s,
    z: cz - lx * s + lz * c,
  };
}

function pushLocalCollider(
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  obbs: OBB[] | undefined,
  cx: number,
  cz: number,
  yaw: number,
  lx: number,
  lz: number,
  w: number,
  d: number,
): void {
  const world = localToWorldTerminal(cx, cz, yaw, lx, lz);
  const sinY = Math.abs(Math.sin(yaw));
  const cosY = Math.abs(Math.cos(yaw));
  if (sinY > 0.04 && cosY > 0.04 && obbs) {
    obbs.push({ cx: world.x, cz: world.z, halfW: w * 0.5, halfD: d * 0.5, yaw });
  } else {
    const hw = (w * cosY + d * sinY) * 0.5;
    const hd = (w * sinY + d * cosY) * 0.5;
    boxes.push({
      minX: world.x - hw,
      maxX: world.x + hw,
      minZ: world.z - hd,
      maxZ: world.z + hd,
    });
  }
}

export function buildWalkableTravelTerminal(
  spec: TerminalHubSpec,
  pool: TravelTerminalPool,
  obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  obstacleObbs: OBB[] | undefined,
  physicalDoors: PhysicalDoorRef[],
  spawnOfficer = true,
): { group: THREE.Group; terminal: WalkableTerminalRef } {
  const root = new THREE.Group();
  root.position.set(spec.x, 0, spec.z);
  root.rotation.y = spec.yaw;

  const isAirport = spec.kind === 'airport';
  const isStation = spec.kind === 'station';
  const halfW = isAirport ? 14 : isStation ? 13 : 9.5;
  const halfD = isAirport ? 9 : isStation ? 8 : 6.2;
  const wallH = isAirport ? 6.2 : isStation ? 5.6 : 4.6;
  const wallT = 0.42;
  const doorW = 3.2;
  const doorH = 2.95;

  const addBox = (
    parent: THREE.Object3D,
    lx: number,
    ly: number,
    lz: number,
    sx: number,
    sy: number,
    sz: number,
    mat: THREE.Material,
  ) => {
    const m = new THREE.Mesh(pool.unitBoxGeo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(lx, ly, lz);
    parent.add(m);
    return m;
  };

  // Floor & exterior apron/platform pavement
  const floorMat = isAirport ? pool.floorLightMat : isStation ? pool.floorStationMat : pool.floorBusMat;
  addBox(root, 0, 0.04, 0, halfW * 2 + 0.4, 0.08, halfD * 2 + 0.4, floorMat);
  // Front welcome stoop (+Z local)
  addBox(root, 0, 0.025, halfD + 1.8, halfW * 2 + 1.2, 0.05, 3.6, pool.tarmacMat);

  // Rear Boarding Concourse / Platform / Bus Bay (-Z local)
  if (isStation) {
    // Extended railway platform alongside tracks (-Z local -> trackside)
    addBox(root, 0, 0.05, -halfD - 5.2, 64, 0.1, 10.4, pool.tarmacMat);
    addBox(root, 0, 0.11, -halfD - 10.0, 64, 0.02, 0.5, pool.markYellowMat);
  } else if (isAirport) {
    // Jetway corridor walkway to parked airliner apron
    addBox(root, 0, 0.03, -halfD - 6.5, halfW * 2 + 12, 0.06, 13, pool.tarmacMat);
    addBox(root, 0, 0.065, -halfD - 6.5, 2.8, 0.01, 12, pool.markYellowMat);
  } else {
    // Bus bay apron
    addBox(root, 0, 0.03, -halfD - 5.8, halfW * 2 + 14, 0.06, 11.6, pool.tarmacMat);
    for (const bx of [-6, 0, 6]) {
      addBox(root, bx, 0.065, -halfD - 5.8, 0.25, 0.01, 10, pool.markWhiteMat);
    }
  }

  // Structural walls + colliders
  const wallMat = isAirport ? pool.glassWallMat : isStation ? pool.stationWallMat : pool.busWallMat;
  const pillarMat = isAirport ? pool.roofAirportMat : isStation ? pool.roofStationMat : pool.roofBusMat;

  // Left & Right side walls
  addBox(root, -halfW + wallT * 0.5, wallH * 0.5, 0, wallT, wallH, halfD * 2, wallMat);
  addBox(root, halfW - wallT * 0.5, wallH * 0.5, 0, wallT, wallH, halfD * 2, wallMat);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, -halfW + wallT * 0.5, 0, wallT, halfD * 2);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, halfW - wallT * 0.5, 0, wallT, halfD * 2);

  // Front wall (+halfD) with center entrance opening
  const sideSpan = (halfW * 2 - doorW) * 0.5;
  const sideMidX = doorW * 0.5 + sideSpan * 0.5;
  addBox(root, -sideMidX, wallH * 0.5, halfD - wallT * 0.5, sideSpan, wallH, wallT, wallMat);
  addBox(root, sideMidX, wallH * 0.5, halfD - wallT * 0.5, sideSpan, wallH, wallT, wallMat);
  addBox(root, 0, doorH + (wallH - doorH) * 0.5, halfD - wallT * 0.5, doorW, wallH - doorH, wallT, wallMat);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, -sideMidX, halfD - wallT * 0.5, sideSpan, wallT);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, sideMidX, halfD - wallT * 0.5, sideSpan, wallT);

  // Rear Gate/Platform/Bay wall (-halfD) with center boarding doorway opening
  addBox(root, -sideMidX, wallH * 0.5, -halfD + wallT * 0.5, sideSpan, wallH, wallT, wallMat);
  addBox(root, sideMidX, wallH * 0.5, -halfD + wallT * 0.5, sideSpan, wallH, wallT, wallMat);
  addBox(root, 0, doorH + (wallH - doorH) * 0.5, -halfD + wallT * 0.5, doorW, wallH - doorH, wallT, wallMat);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, -sideMidX, -halfD + wallT * 0.5, sideSpan, wallT);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, sideMidX, -halfD + wallT * 0.5, sideSpan, wallT);

  // Corner pilasters
  for (const cx of [-halfW + 0.3, halfW - 0.3]) {
    for (const cz of [-halfD + 0.3, halfD - 0.3]) {
      addBox(root, cx, wallH * 0.5, cz, 0.55, wallH, 0.55, pillarMat);
    }
  }

  // Front Entrance Hinged Glass Double Door (street facing)
  const frontDoorWorld = localToWorldTerminal(spec.x, spec.z, spec.yaw, 0, halfD - wallT * 0.5);
  const frontDoors = buildHingedDoorway(
    {
      id: `${spec.id}_front_door`,
      label: `${spec.name} Entrance`,
      worldDoorX: frontDoorWorld.x,
      worldDoorZ: frontDoorWorld.z,
      buildingYaw: spec.yaw,
      baseY: 0.08,
      openingWidth: doorW,
      openingHeight: doorH,
      style: 'glass_shop',
      doubleLeaf: true,
    },
    pool.doorAssets,
  );
  root.parent?.add(frontDoors.group); // attached below via scene/parent group
  const doorHolder = new THREE.Group();
  // Because root has position+rotation, we put doorHolder on parent world coordinates
  // Wait: return doors inside a world-positioned child? No — hingedDoors puts `doorOut.group` in WORLD coordinates!
  // Let's wrap terminal root in an outer world-zero holder group OR attach `doorOut` to `worldGroup`.
  void doorHolder;

  // Interior Check-In / Ticket Counter (left side of hall)
  const counterLx = -halfW * 0.44;
  const counterLz = halfD * 0.2;
  addBox(root, counterLx, 0.55, counterLz, 4.4, 1.05, 1.15, pool.counterMat);
  addBox(root, counterLx, 1.1, counterLz, 4.6, 0.1, 1.32, pool.counterTopMat);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, counterLx, counterLz, 4.6, 1.32);

  // Check-In overhead desk sign
  const checkInTitle = isAirport ? 'CHECK-IN & BOARDING PASS' : isStation ? 'TICKET CHECK & PLATFORM' : 'SAWARI TICKET COUNTER';
  const checkInSignMat = getSignMaterial(pool, checkInTitle, 'Verify Phone Ticket Here [E]', '#0c4a6e', '#38bdf8');
  addBox(root, counterLx, 3.0, counterLz, 4.0, 0.85, 0.18, checkInSignMat);

  // Staff officer NPC behind Check-In desk
  let officerRig: CharacterRig | undefined;
  const officerLx = counterLx;
  const officerLz = counterLz - 1.1;
  if (spawnOfficer) {
    officerRig = createPersonCharacter(
      isAirport ? 0x0f172a : isStation ? 0x1e3a8a : 0xb45309,
      isAirport ? 0x0284c7 : isStation ? 0xfacc15 : 0x0f172a,
      null,
      false,
      false,
    );
    officerRig.root.scale.setScalar(0.98);
    officerRig.root.position.set(officerLx, 0.08, officerLz);
    officerRig.root.rotation.y = 0; // faces +Z front entrance / player queue
    root.add(officerRig.root);
  }

  // Departure Lounge Waiting Bench (right side of hall)
  const loungeLx = halfW * 0.44;
  const loungeLz = halfD * 0.22;
  addBox(root, loungeLx, 0.44, loungeLz, 4.2, 0.14, 0.88, pool.benchWoodMat);
  addBox(root, loungeLx, 0.78, loungeLz - 0.36, 4.2, 0.56, 0.12, pool.benchWoodMat);
  addBox(root, loungeLx - 1.7, 0.22, loungeLz, 0.18, 0.44, 0.72, pool.benchFrameMat);
  addBox(root, loungeLx + 1.7, 0.22, loungeLz, 0.18, 0.44, 0.72, pool.benchFrameMat);
  pushLocalCollider(obstacleBoxes, obstacleObbs, spec.x, spec.z, spec.yaw, loungeLx, loungeLz, 4.2, 0.9);

  // Gate / Platform / Bay Desk & Neon Arch Sign near rear boarding door
  const gateBannerTitle = isAirport ? 'BOARDING GATES G1 - G4' : isStation ? 'PLATFORM 1 & 2 ENTRY' : 'BUS BAYS B1 - B3';
  const gateSignMat = getSignMaterial(pool, gateBannerTitle, 'Checked-In Passengers Proceed', '#064e3b', '#4ade80');
  addBox(root, 0, doorH + 0.75, -halfD + 0.55, 5.4, 1.0, 0.22, gateSignMat);

  // Exterior Fascia Signboard facing Street Entrance (+Z local)
  const addrEntry = getAddressForBuildingKey(spec.id);
  const colonyZone = getColonyAtPosition(spec.x, spec.z);
  const fasciaBg = isAirport ? '#0c4a6e' : isStation ? '#854d0e' : '#9a3412';
  const fasciaBorder = isAirport ? '#38bdf8' : isStation ? '#facc15' : '#fb923c';
  const baseSub = isAirport ? 'INTL & DOMESTIC DEPARTURES' : isStation ? 'NATIONAL RAIL TERMINAL' : 'INTERSTATE AC COACH HUB';
  const fasciaSub = addrEntry ? `${addrEntry.buildingNo} · ${colonyZone.shortName}` : baseSub;
  const fasciaMat = getSignMaterial(pool, spec.name, fasciaSub, fasciaBg, fasciaBorder);
  addBox(root, 0, wallH - 0.65, halfD + 0.28, Math.min(18, halfW * 1.45), 2.1, 0.28, fasciaMat);

  const plaque = buildBuildingAddressPlaque(
    pool.addressSignPool,
    addrEntry?.buildingNo ?? spec.kind.toUpperCase(),
    addrEntry?.colony ?? colonyZone.name,
    fasciaBorder,
    1.25,
  );
  plaque.position.set(Math.min(halfW - 1.2, doorW * 0.5 + 1.05), 2.25, halfD + 0.08);
  root.add(plaque);

  // Roof assembly (auto-hidden in chase cam when inside!)
  const roofGroup = new THREE.Group();
  const roofMat = isAirport ? pool.roofAirportMat : isStation ? pool.roofStationMat : pool.roofBusMat;
  addBox(roofGroup, 0, wallH + 0.35, 0, halfW * 2 + 1.4, 0.7, halfD * 2 + 1.4, roofMat);
  addBox(roofGroup, 0, wallH + 0.75, 0, halfW * 2 + 1.5, 0.14, halfD * 2 + 1.5, pool.trimGoldMat);
  // Warm interior ceiling strip lights
  for (const lz of [-halfD * 0.45, halfD * 0.45]) {
    addBox(roofGroup, 0, wallH - 0.08, lz, halfW * 1.3, 0.12, 0.45, pool.ceilingLightMat);
  }
  root.add(roofGroup);

  // Rear Boarding Hinged Double Door (gate/platform/bay exit)
  const rearDoorWorld = localToWorldTerminal(spec.x, spec.z, spec.yaw, 0, -halfD + wallT * 0.5);
  const rearDoors = buildHingedDoorway(
    {
      id: `${spec.id}_gate_door`,
      label: `${spec.name} Boarding Gate`,
      worldDoorX: rearDoorWorld.x,
      worldDoorZ: rearDoorWorld.z,
      buildingYaw: spec.yaw + Math.PI,
      baseY: 0.08,
      openingWidth: doorW,
      openingHeight: doorH,
      style: 'glass_shop',
      doubleLeaf: true,
    },
    pool.doorAssets,
  );
  physicalDoors.push(...frontDoors.doors, ...rearDoors.doors);

  // Wrap building + world-space doors into container group at (0,0,0)
  const wrapper = new THREE.Group();
  wrapper.add(root, frontDoors.group, rearDoors.group);

  // Compute world coordinates for gameplay stations
  const checkInQueueWorld = localToWorldTerminal(spec.x, spec.z, spec.yaw, counterLx, counterLz + 1.85);
  const officerWorld = localToWorldTerminal(spec.x, spec.z, spec.yaw, officerLx, officerLz);
  const loungeQueueWorld = localToWorldTerminal(spec.x, spec.z, spec.yaw, loungeLx, loungeLz + 1.55);
  const gateWorld = localToWorldTerminal(spec.x, spec.z, spec.yaw, 0, -halfD - 3.5);
  let craftDockX = spec.x;
  let craftDockZ = spec.z;
  if (isStation) {
    craftDockX = spec.x;
    craftDockZ = 240; // WORLD_CONFIG.railTrackZ
  } else if (isAirport) {
    const apDock = localToWorldTerminal(spec.x, spec.z, spec.yaw, 0, -halfD - 22);
    craftDockX = apDock.x;
    craftDockZ = apDock.z;
  } else {
    const busDock = localToWorldTerminal(spec.x, spec.z, spec.yaw, 0, -halfD - 9.5);
    craftDockX = busDock.x;
    craftDockZ = busDock.z;
  }

  return {
    group: wrapper,
    terminal: {
      id: spec.id,
      kind: spec.kind,
      stateId: spec.stateId,
      stateName: spec.stateName,
      name: spec.name,
      cx: spec.x,
      cz: spec.z,
      yaw: spec.yaw,
      halfW,
      halfD,
      wallHeight: wallH,
      checkInWorldX: checkInQueueWorld.x,
      checkInWorldZ: checkInQueueWorld.z,
      loungeWorldX: loungeQueueWorld.x,
      loungeWorldZ: loungeQueueWorld.z,
      gateWorldX: gateWorld.x,
      gateWorldZ: gateWorld.z,
      craftDockX,
      craftDockZ,
      craftDockYaw: isAirport && Math.abs(spec.yaw) < 0.2 ? Math.PI : 0, // boarding ramp always faces terminal gate!
      officerWorldX: officerWorld.x,
      officerWorldZ: officerWorld.z,
      officerRig,
      roofGroup,
      interiorLightPos: new THREE.Vector3(spec.x, wallH - 0.6, spec.z),
    },
  };
}
