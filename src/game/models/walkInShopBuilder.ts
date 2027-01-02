import * as THREE from 'three';
import type { OBB } from '../physics/deterministicPhysics';
import type { GameTextures } from '../textures';
import type { WorldItemTemplateId } from '../worldItems';
import { getAddressForBuildingKey, getColonyAtPosition } from '../worldAddresses';
import {
  AddressSignPool,
  buildBuildingAddressPlaque,
  createAddressSignPool,
} from './addressSignboards';
import {
  buildHingedDoorway,
  HingedDoorAssets,
  PhysicalDoorRef,
} from './hingedDoors';
import { CharacterRig, createPersonCharacter } from './vehicles';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';

export interface WalkInShopRef {
  id: string;
  name: string;
  shopKind: string;
  cx: number;
  cz: number;
  yaw: number;
  halfW: number;
  halfD: number;
  wallHeight: number;
  counterWorldX: number;
  counterWorldZ: number;
  counterYaw: number;
  shopkeeperName: string;
  shopkeeperCoatColor: number;
  shopkeeperRig?: CharacterRig;
  greetingText: string;
  greetedThisVisit: boolean;
  catalogTemplateIds: WorldItemTemplateId[];
  roofGroup: THREE.Group;
  interiorLightPos: THREE.Vector3;
  stockSlots: Array<{ templateId: WorldItemTemplateId; wx: number; wy: number; wz: number; yaw: number }>;
}

export interface WalkInShopPool {
  doorAssets: HingedDoorAssets;
  addressSignPool: AddressSignPool;
  unitBoxGeo: THREE.BoxGeometry;
  cylGeo: THREE.CylinderGeometry;
  glassMat: THREE.MeshPhysicalMaterial;
  tileFloorLightMat: THREE.MeshStandardMaterial;
  tileFloorWarmMat: THREE.MeshStandardMaterial;
  tileFloorGarageMat: THREE.MeshStandardMaterial;
  shelfWoodMat: THREE.MeshStandardMaterial;
  shelfMetalMat: THREE.MeshStandardMaterial;
  counterMat: THREE.MeshStandardMaterial;
  counterTopMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  snowMat: THREE.MeshStandardMaterial;
  ceilingLightMat: THREE.MeshStandardMaterial;
  wallMats: Map<number, THREE.MeshStandardMaterial>;
  roofMats: Map<number, THREE.MeshStandardMaterial>;
  awningMats: Map<number, THREE.MeshStandardMaterial>;
  signMats: Map<string, THREE.MeshStandardMaterial>;
  signTextures: THREE.CanvasTexture[];
  tileTextures: THREE.CanvasTexture[];
  dispose: () => void;
}

function makeFloorTileTexture(baseHex: string, groutHex: string, checkHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  const cell = 64;
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 4; col++) {
      if ((r + col) % 2 === 1) {
        ctx.fillStyle = checkHex;
        ctx.fillRect(col * cell, r * cell, cell, cell);
      }
      ctx.strokeStyle = groutHex;
      ctx.lineWidth = 3;
      ctx.strokeRect(col * cell, r * cell, cell, cell);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

export function createWalkInShopPool(textures: GameTextures): WalkInShopPool {
  const doorAssets = (() => {
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.78 });
    const woodLeafMat = new THREE.MeshStandardMaterial({ color: 0x6b4228, roughness: 0.62 });
    const metalLeafMat = new THREE.MeshStandardMaterial({ color: 0x2a3542, roughness: 0.42, metalness: 0.48 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xbfe4ff,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.44,
    });
    const brassHandleMat = new THREE.MeshStandardMaterial({
      color: 0xf4c556,
      roughness: 0.25,
      metalness: 0.88,
    });
    const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
    const handlePlateGeo = new THREE.CylinderGeometry(0.038, 0.042, 0.018, 10);
    handlePlateGeo.rotateX(Math.PI / 2);
    const handleNeckGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.055, 8);
    handleNeckGeo.rotateX(Math.PI / 2);
    const handleLeverGeo = new THREE.BoxGeometry(0.13, 0.024, 0.026);
    return {
      frameMat,
      woodLeafMat,
      metalLeafMat,
      glassMat,
      brassHandleMat,
      unitBoxGeo,
      handlePlateGeo,
      handleNeckGeo,
      handleLeverGeo,
      dispose: () => {
        frameMat.dispose();
        woodLeafMat.dispose();
        metalLeafMat.dispose();
        glassMat.dispose();
        brassHandleMat.dispose();
        unitBoxGeo.dispose();
        handlePlateGeo.dispose();
        handleNeckGeo.dispose();
        handleLeverGeo.dispose();
      },
    };
  })();

  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const cylGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 10);
  const lightTileTex = makeFloorTileTexture('#f1f5f9', '#cbd5e1', '#e2e8f0');
  const warmTileTex = makeFloorTileTexture('#efe2cf', '#c4a882', '#e4d2b8');
  const garageTileTex = makeFloorTileTexture('#475569', '#1e293b', '#3b4859');

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbae6fd,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.34,
  });
  const tileFloorLightMat = new THREE.MeshStandardMaterial({ map: lightTileTex, roughness: 0.52 });
  const tileFloorWarmMat = new THREE.MeshStandardMaterial({ map: warmTileTex, roughness: 0.62 });
  const tileFloorGarageMat = new THREE.MeshStandardMaterial({ map: garageTileTex, roughness: 0.78 });
  const shelfWoodMat = new THREE.MeshStandardMaterial({ color: 0x7a5134, roughness: 0.76 });
  const shelfMetalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.42, metalness: 0.55 });
  const counterMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.62 });
  const snowMat = new THREE.MeshStandardMaterial({ color: 0xe6eff7, map: textures.snowMap, roughness: 0.9 });
  const ceilingLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfff3d6,
    emissiveIntensity: 0.95,
    roughness: 0.25,
  });

  const wallMats = new Map<number, THREE.MeshStandardMaterial>();
  const roofMats = new Map<number, THREE.MeshStandardMaterial>();
  const awningMats = new Map<number, THREE.MeshStandardMaterial>();
  const signMats = new Map<string, THREE.MeshStandardMaterial>();
  const signTextures: THREE.CanvasTexture[] = [];
  const tileTextures = [lightTileTex, warmTileTex, garageTileTex];

  const addressSignPool = createAddressSignPool();
  return {
    doorAssets,
    addressSignPool,
    unitBoxGeo,
    cylGeo,
    glassMat,
    tileFloorLightMat,
    tileFloorWarmMat,
    tileFloorGarageMat,
    shelfWoodMat,
    shelfMetalMat,
    counterMat,
    counterTopMat,
    trimMat,
    snowMat,
    ceilingLightMat,
    wallMats,
    roofMats,
    awningMats,
    signMats,
    signTextures,
    tileTextures,
    dispose: () => {
      doorAssets.dispose();
      addressSignPool.dispose();
      unitBoxGeo.dispose();
      cylGeo.dispose();
      glassMat.dispose();
      tileFloorLightMat.dispose();
      tileFloorWarmMat.dispose();
      tileFloorGarageMat.dispose();
      shelfWoodMat.dispose();
      shelfMetalMat.dispose();
      counterMat.dispose();
      counterTopMat.dispose();
      trimMat.dispose();
      snowMat.dispose();
      ceilingLightMat.dispose();
      wallMats.forEach((m) => m.dispose());
      roofMats.forEach((m) => m.dispose());
      awningMats.forEach((m) => m.dispose());
      signMats.forEach((m) => m.dispose());
      signTextures.forEach((t) => t.dispose());
      tileTextures.forEach((t) => t.dispose());
    },
  };
}

function getPooledColorMat(
  map: Map<number, THREE.MeshStandardMaterial>,
  hex: number,
  roughness: number,
): THREE.MeshStandardMaterial {
  let m = map.get(hex);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ color: hex, roughness });
    map.set(hex, m);
  }
  return m;
}

function getPooledSignMat(
  pool: WalkInShopPool,
  title: string,
  subtitle: string,
  bgHex: number,
  accentHex: number,
): THREE.MeshStandardMaterial {
  const key = `${title}|${subtitle}|${bgHex}|${accentHex}`;
  let m = pool.signMats.get(key);
  if (m) return m;

  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = `#${bgHex.toString(16).padStart(6, '0')}`;
  ctx.fillRect(0, 0, 512, 144);
  ctx.strokeStyle = `#${accentHex.toString(16).padStart(6, '0')}`;
  ctx.lineWidth = 8;
  ctx.strokeRect(8, 8, 496, 128);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title.slice(0, 26), 256, 52);
  ctx.font = 'bold 22px sans-serif';
  ctx.fillStyle = '#fde68a';
  ctx.fillText(subtitle.slice(0, 34), 256, 102);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  pool.signTextures.push(tex);
  m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.36 });
  pool.signMats.set(key, m);
  return m;
}

function localToWorld(cx: number, cz: number, yaw: number, lx: number, lz: number): { x: number; z: number } {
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
  const world = localToWorld(cx, cz, yaw, lx, lz);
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

export function getCatalogItemsForShopKind(shopKind: string): WorldItemTemplateId[] {
  switch (shopKind) {
    case 'bakery':
      return ['bread', 'milk', 'chai', 'water'];
    case 'pharmacy':
      return ['medicine', 'water', 'milk'];
    case 'hardware_store':
      return ['hammer', 'wrench', 'crowbar', 'shovel', 'flashlight', 'paint_can', 'toolkit'];
    case 'mechanic_shop':
      return ['wrench', 'toolkit', 'hammer', 'crowbar', 'flashlight'];
    case 'clothing_store':
      return ['shirt', 'cricket_bat'];
    case 'electronics_shop':
      return ['headphones', 'laptop_box', 'flashlight'];
    case 'supermarket':
      return ['bread', 'milk', 'apple', 'tomato_crate', 'water', 'chai', 'medicine', 'flashlight', 'shirt', 'headphones'];
    case 'vegetable_shop':
      return ['apple', 'tomato_crate', 'water'];
    case 'restaurant':
    case 'cafe':
      return ['chai', 'bread', 'water', 'apple'];
    case 'barber':
    case 'tailor':
    case 'laundry':
      return ['shirt', 'water', 'chai'];
    case 'grocery_store':
    case 'shop':
    default:
      return ['milk', 'bread', 'apple', 'water', 'chai', 'flashlight'];
  }
}

const SHOPKEEPER_NAMES = [
  'Fayaz Ahmad',
  'Tariq Lone',
  'Shabir Dar',
  'Imran Bhat',
  'Javed Mir',
  'Ramesh Sharma',
  'Arjun Gupta',
  'Mushtaq Sheikh',
  'Aadil Khan',
  'Suresh Raina',
];

export interface BuildWalkInShopParams {
  id: string;
  name: string;
  shopKind: string;
  x: number;
  z: number;
  yaw: number;
  width: number;
  depth: number;
  height: number;
  wallHex: number;
  roofHex: number;
  accentHex: number;
  hasSnow: boolean;
  spawnShopkeeper: boolean;
  seedIndex: number;
}

export interface BuildWalkInShopOutput {
  group: THREE.Group;
  shopRef: WalkInShopRef;
  doors: PhysicalDoorRef[];
}

export function buildWalkInShop(
  params: BuildWalkInShopParams,
  pool: WalkInShopPool,
  textures: GameTextures,
  obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  obstacleObbs?: OBB[],
): BuildWalkInShopOutput {
  const {
    id,
    name,
    shopKind,
    x,
    z,
    yaw,
    width: w,
    depth: d,
    height: h,
    wallHex,
    roofHex,
    accentHex,
    hasSnow,
    spawnShopkeeper,
    seedIndex,
  } = params;

  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = yaw;

  const halfW = w * 0.5;
  const halfD = d * 0.5;
  const wallT = 0.28;
  const isMega = shopKind === 'supermarket' || shopKind === 'electronics_shop' || w >= 28;
  const doorW = isMega ? 2.8 : 1.65;
  const doorH = isMega ? 2.65 : 2.45;
  const doorCenterX = 0;

  const wallMat = getPooledColorMat(pool.wallMats, wallHex, 0.78);
  const roofMat = getPooledColorMat(pool.roofMats, roofHex, 0.68);
  const awningMat = getPooledColorMat(pool.awningMats, accentHex, 0.72);
  const floorMat =
    shopKind === 'mechanic_shop'
      ? pool.tileFloorGarageMat
      : isMega || shopKind === 'pharmacy' || shopKind === 'electronics_shop'
        ? pool.tileFloorLightMat
        : pool.tileFloorWarmMat;

  // 1) Tiled walkable floor slab + subtle exterior doorstep apron
  const floor = new THREE.Mesh(pool.unitBoxGeo, floorMat);
  floor.scale.set(w - 0.08, 0.08, d - 0.08);
  floor.position.set(0, 0.04, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const apron = new THREE.Mesh(pool.unitBoxGeo, pool.trimMat);
  apron.scale.set(doorW + 1.4, 0.06, 1.3);
  apron.position.set(0, 0.03, halfD + 0.62);
  apron.receiveShadow = true;
  group.add(apron);

  // 2) Exterior 4-wall shell with clear front doorway & storefront glass windows
  // Back wall (-Z)
  const backWall = new THREE.Mesh(pool.unitBoxGeo, wallMat);
  backWall.scale.set(w, h, wallT);
  backWall.position.set(0, h * 0.5, -halfD + wallT * 0.5);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  group.add(backWall);
  pushLocalCollider(obstacleBoxes, obstacleObbs, x, z, yaw, 0, -halfD + wallT * 0.5, w, wallT);

  // Left & Right side walls (-X, +X)
  for (const side of [-1, 1]) {
    const sw = new THREE.Mesh(pool.unitBoxGeo, wallMat);
    sw.scale.set(wallT, h, d - wallT * 2);
    sw.position.set(side * (halfW - wallT * 0.5), h * 0.5, 0);
    sw.castShadow = true;
    sw.receiveShadow = true;
    group.add(sw);
    pushLocalCollider(obstacleBoxes, obstacleObbs, x, z, yaw, side * (halfW - wallT * 0.5), 0, wallT, d);
  }

  // Front wall (+Z): split into Left Wing + Right Wing + Header Lintel above doorway!
  const sideSpan = Math.max(0.8, (w - doorW) * 0.5);
  for (const side of [-1, 1]) {
    const wingCx = side * (doorW * 0.5 + sideSpan * 0.5);
    const frontZ = halfD - wallT * 0.5;

    if (sideSpan > 2.2) {
      // Lower wainscot wall + Glass display window + Upper fascia
      const lower = new THREE.Mesh(pool.unitBoxGeo, wallMat);
      lower.scale.set(sideSpan, 0.92, wallT);
      lower.position.set(wingCx, 0.46, frontZ);
      lower.castShadow = true;
      lower.receiveShadow = true;

      const upperH = Math.max(0.5, h - 2.42);
      const upper = new THREE.Mesh(pool.unitBoxGeo, wallMat);
      upper.scale.set(sideSpan, upperH, wallT);
      upper.position.set(wingCx, 2.42 + upperH * 0.5, frontZ);
      upper.castShadow = true;

      const winW = Math.max(0.8, sideSpan - 0.9);
      const glass = new THREE.Mesh(pool.unitBoxGeo, pool.glassMat);
      glass.scale.set(winW, 1.5, 0.06);
      glass.position.set(wingCx, 1.67, frontZ);

      // Corner & doorway mullions
      const outerPillar = new THREE.Mesh(pool.unitBoxGeo, wallMat);
      outerPillar.scale.set(0.45, 1.5, wallT);
      outerPillar.position.set(side * (halfW - 0.225), 1.67, frontZ);
      const innerPillar = new THREE.Mesh(pool.unitBoxGeo, wallMat);
      innerPillar.scale.set(0.42, 1.5, wallT);
      innerPillar.position.set(side * (doorW * 0.5 + 0.21), 1.67, frontZ);

      group.add(lower, upper, glass, outerPillar, innerPillar);
    } else {
      const solidWing = new THREE.Mesh(pool.unitBoxGeo, wallMat);
      solidWing.scale.set(sideSpan, h, wallT);
      solidWing.position.set(wingCx, h * 0.5, frontZ);
      solidWing.castShadow = true;
      group.add(solidWing);
    }
    pushLocalCollider(obstacleBoxes, obstacleObbs, x, z, yaw, wingCx, frontZ, sideSpan, wallT);
  }

  // Front lintel over doorway
  const lintelH = Math.max(0.35, h - doorH - 0.06);
  const frontLintel = new THREE.Mesh(pool.unitBoxGeo, wallMat);
  frontLintel.scale.set(doorW + 0.24, lintelH, wallT);
  frontLintel.position.set(doorCenterX, 0.06 + doorH + lintelH * 0.5, halfD - wallT * 0.5);
  group.add(frontLintel);

  // 3) Physical Hinged Doorway at front opening (+Z)
  const worldDoor = localToWorld(x, z, yaw, doorCenterX, halfD - wallT * 0.5);
  const doorway = buildHingedDoorway(
    {
      id: `door_${id}`,
      label: name,
      worldDoorX: worldDoor.x,
      worldDoorZ: worldDoor.z,
      buildingYaw: yaw,
      baseY: 0.06,
      openingWidth: doorW,
      openingHeight: doorH,
      style: shopKind === 'bakery' || shopKind === 'restaurant' ? 'wood' : 'glass_shop',
      doubleLeaf: isMega,
      shopId: id,
    },
    pool.doorAssets,
  );
  doorway.group.userData.noMerge = true;
  doorway.group.position.set(doorCenterX, 0, halfD - wallT * 0.5);
  group.add(doorway.group);

  // 4) Roof + Snow Cap + Signboard + Storefront Awning inside `roofGroup`
  // (Engine hides roofGroup only while the player is physically inside in chase view!)
  const roofGroup = new THREE.Group();
  roofGroup.userData.noMerge = true;
  const roofSlab = new THREE.Mesh(pool.unitBoxGeo, roofMat);
  roofSlab.scale.set(w + 0.8, 0.36, d + 0.8);
  roofSlab.position.set(0, h + 0.18, 0);
  roofSlab.castShadow = true;
  roofSlab.receiveShadow = true;
  roofGroup.add(roofSlab);

  const parapet = new THREE.Mesh(pool.unitBoxGeo, pool.trimMat);
  parapet.scale.set(w + 0.9, 0.28, d + 0.9);
  parapet.position.set(0, h + 0.44, 0);
  roofGroup.add(parapet);

  if (hasSnow) {
    const snowPad = new THREE.Mesh(pool.unitBoxGeo, pool.snowMat);
    snowPad.scale.set(w + 0.2, 0.22, d + 0.2);
    snowPad.position.set(0, h + 0.45, 0);
    roofGroup.add(snowPad);
  }
  group.add(roofGroup);

  // Front fascia signboard & awning stay permanently visible outside!
  const addrEntry = getAddressForBuildingKey(id);
  const colonyZone = getColonyAtPosition(x, z);
  const defaultSignSub = isMega
    ? 'SUPERMARKET · WALK IN & SHOP'
    : shopKind === 'electronics_shop'
      ? 'ELECTRONICS SHOWROOM'
      : shopKind === 'hardware_store'
        ? 'TOOLS & HARDWARE'
        : shopKind === 'pharmacy'
          ? 'PHARMACY · MEDICINE'
          : shopKind === 'bakery'
            ? 'FRESH BAKERY & BREAD'
            : shopKind === 'clothing_store'
              ? 'APPAREL & GARMENTS'
              : shopKind === 'mechanic_shop'
                ? 'REPAIR & TOOLS BAY'
                : shopKind === 'restaurant' || shopKind === 'cafe'
                  ? 'FRESH FOOD & CHAI'
                  : 'OPEN · WALK INSIDE';
  const signSub = addrEntry
    ? `${addrEntry.buildingNo} · ${colonyZone.shortName}`
    : defaultSignSub;
  const signMat = getPooledSignMat(pool, name, signSub, roofHex, accentHex);
  const signW = Math.min(w * 0.78, isMega ? 14.5 : 8.4);
  const signH = isMega ? 2.1 : 1.45;
  const signBoard = new THREE.Mesh(pool.unitBoxGeo, signMat);
  signBoard.scale.set(signW, signH, 0.18);
  signBoard.position.set(0, Math.min(h - 0.35, doorH + 1.35), halfD + 0.14);
  group.add(signBoard);

  // Numbered storefront plaque mounted beside/above the entrance doorway
  const plaqueNo = addrEntry?.buildingNo ?? `Shop #${Math.abs(seedIndex) + 1}`;
  const plaqueColony = addrEntry?.colony ?? colonyZone.name;
  const plaque = buildBuildingAddressPlaque(
    pool.addressSignPool,
    plaqueNo,
    plaqueColony,
    `#${accentHex.toString(16).padStart(6, '0')}`,
    1.08,
  );
  plaque.position.set(Math.min(halfW - 0.65, doorW * 0.5 + 0.74), 2.55, halfD + 0.05);
  group.add(plaque);

  // Storefront awning over front windows/door
  const awningW = Math.min(w * 0.88, isMega ? 18 : w - 1.2);
  const awning = new THREE.Mesh(pool.unitBoxGeo, awningMat);
  awning.scale.set(awningW, 0.14, 1.65);
  awning.position.set(0, doorH + 0.36, halfD + 0.75);
  awning.rotation.x = 0.22;
  group.add(awning);

  // Ceiling LED light strips inside shop (stay clean inside high ceiling)
  const stripCols = isMega ? [-w * 0.26, 0, w * 0.26] : [-w * 0.22, w * 0.22];
  for (const lx of stripCols) {
    const strip = new THREE.Mesh(pool.unitBoxGeo, pool.ceilingLightMat);
    strip.scale.set(0.32, 0.08, Math.max(2.5, d - 4.2));
    strip.position.set(lx, h - 0.08, 0);
    roofGroup.add(strip);
  }

  // 5) Interior Layout: Checkout Counter + Shelves + Product Stock Slots!
  const counterLocalX = -Math.min(w * 0.26, isMega ? 7.5 : 3.2);
  const counterLocalZ = -halfD + Math.min(3.4, d * 0.24);
  const counterW = isMega ? 6.2 : 3.6;
  const counterD = 1.05;

  const counterBody = new THREE.Mesh(pool.unitBoxGeo, pool.counterMat);
  counterBody.scale.set(counterW, 1.04, counterD);
  counterBody.position.set(counterLocalX, 0.56, counterLocalZ);
  counterBody.castShadow = true;
  counterBody.receiveShadow = true;
  const counterTop = new THREE.Mesh(pool.unitBoxGeo, pool.counterTopMat);
  counterTop.scale.set(counterW + 0.16, 0.08, counterD + 0.16);
  counterTop.position.set(counterLocalX, 1.1, counterLocalZ);
  // Billing register monitor on counter
  const regScreen = new THREE.Mesh(pool.unitBoxGeo, pool.trimMat);
  regScreen.scale.set(0.46, 0.34, 0.08);
  regScreen.position.set(counterLocalX + counterW * 0.26, 1.32, counterLocalZ);
  group.add(counterBody, counterTop, regScreen);
  pushLocalCollider(obstacleBoxes, obstacleObbs, x, z, yaw, counterLocalX, counterLocalZ, counterW, counterD);

  // Shopkeeper NPC standing behind the counter facing +Z (toward entering player)
  const shopkeeperName = SHOPKEEPER_NAMES[Math.abs(seedIndex) % SHOPKEEPER_NAMES.length];
  const shopkeeperCoatColor = [0x1e3a5f, 0x0f766e, 0x92400e, 0x4c1d95, 0x374151][Math.abs(seedIndex) % 5];
  let shopkeeperRig: CharacterRig | undefined;
  if (spawnShopkeeper) {
    shopkeeperRig = createPersonCharacter(shopkeeperCoatColor, accentHex, textures, false, false);
    shopkeeperRig.root.userData.noMerge = true;
    shopkeeperRig.root.position.set(counterLocalX, 0.08, counterLocalZ - 0.95);
    shopkeeperRig.root.rotation.y = 0; // faces +Z toward doorway
    group.add(shopkeeperRig.root);
  }

  const catalogIds = getCatalogItemsForShopKind(shopKind);
  const stockSlots: WalkInShopRef['stockSlots'] = [];
  let itemCursor = 0;
  const nextTpl = (): WorldItemTemplateId => catalogIds[itemCursor++ % catalogIds.length];

  // Build Shelving Gondolas / Display Racks with >= 2.4m walkways around them
  const addShelfUnit = (lx: number, lz: number, sw: number, sd: number, sh = 1.65, metal = false) => {
    const mat = metal ? pool.shelfMetalMat : pool.shelfWoodMat;
    const base = new THREE.Mesh(pool.unitBoxGeo, mat);
    base.scale.set(sw, 0.14, sd);
    base.position.set(lx, 0.15, lz);
    const midDeck = new THREE.Mesh(pool.unitBoxGeo, mat);
    midDeck.scale.set(sw, 0.08, sd);
    midDeck.position.set(lx, 0.88, lz);
    const topDeck = new THREE.Mesh(pool.unitBoxGeo, mat);
    topDeck.scale.set(sw, 0.08, sd);
    topDeck.position.set(lx, sh - 0.18, lz);
    const spine = new THREE.Mesh(pool.unitBoxGeo, pool.trimMat);
    spine.scale.set(sw, sh, 0.1);
    spine.position.set(lx, sh * 0.5 + 0.08, lz);
    group.add(base, midDeck, topDeck, spine);
    pushLocalCollider(obstacleBoxes, obstacleObbs, x, z, yaw, lx, lz, sw, sd);

    // Populate shelf slots with real 3D pickable items along the longer shelf edge (y = 0.96)!
    const alongX = sw >= sd;
    const span = alongX ? sw : sd;
    const slotCount = Math.max(2, Math.min(5, Math.floor(span / 1.15)));
    for (let si = 0; si < slotCount; si++) {
      const t = slotCount > 1 ? -span * 0.36 + (si / (slotCount - 1)) * (span * 0.72) : 0;
      const ox = alongX ? lx + t : lx + (lx > 0 ? -sw * 0.18 : sw * 0.18);
      const oz = alongX ? lz + sd * 0.22 : lz + t;
      const wp = localToWorld(x, z, yaw, ox, oz);
      stockSlots.push({
        templateId: nextTpl(),
        wx: wp.x,
        wy: 0.96,
        wz: wp.z,
        yaw,
      });
    }
  };

  if (isMega) {
    // 4x-5x Supermarket / Electronics Showroom: spacious multi-aisle floorplan!
    const aisleCols = [-w * 0.32, -w * 0.12, w * 0.12, w * 0.32];
    const rowZs = [-d * 0.08, d * 0.18];
    const shelfW = Math.min(6.2, w * 0.14);
    for (const ax of aisleCols) {
      for (const rz of rowZs) {
        addShelfUnit(ax, rz, shelfW, 1.1, shopKind === 'electronics_shop' ? 1.15 : 1.78, true);
      }
    }
    // Side wall display racks
    addShelfUnit(w * 0.34, -d * 0.32, 6.0, 0.95, 1.85, true);
  } else if (shopKind === 'restaurant' || shopKind === 'cafe') {
    // Dining tables with chairs + front serving shelf
    const tableXs = [-w * 0.26, w * 0.26];
    const tableZs = [0.2, d * 0.22];
    for (const tx of tableXs) {
      for (const tz of tableZs) {
        if (Math.hypot(tx - counterLocalX, tz - counterLocalZ) < 3.4) continue;
        const tblTop = new THREE.Mesh(pool.unitBoxGeo, pool.shelfWoodMat);
        tblTop.scale.set(1.5, 0.1, 1.2);
        tblTop.position.set(tx, 0.78, tz);
        const leg = new THREE.Mesh(pool.cylGeo, pool.trimMat);
        leg.scale.set(0.16, 0.72, 0.16);
        leg.position.set(tx, 0.39, tz);
        group.add(tblTop, leg);
        pushLocalCollider(obstacleBoxes, obstacleObbs, x, z, yaw, tx, tz, 1.5, 1.2);
        const wp = localToWorld(x, z, yaw, tx, tz);
        stockSlots.push({ templateId: nextTpl(), wx: wp.x, wy: 0.86, wz: wp.z, yaw });
      }
    }
    addShelfUnit(w * 0.28, -halfD + 2.1, Math.min(4.2, w * 0.32), 0.9, 1.5, false);
  } else {
    // Standard 2x-3x Local Walk-In Shop: Right wall rack + Center display island + Left wall rack
    const shelfLen = Math.max(2.4, Math.min(5.2, d * 0.36));
    addShelfUnit(halfW - 1.35, 0.2, 1.0, shelfLen, 1.75, shopKind === 'hardware_store' || shopKind === 'pharmacy');
    addShelfUnit(-halfW + 1.35, 1.2, 1.0, shelfLen * 0.82, 1.65, shopKind === 'hardware_store' || shopKind === 'mechanic_shop');
    if (w >= 14) {
      addShelfUnit(w * 0.18, -halfD + 2.2, Math.min(3.8, w * 0.26), 0.95, 1.55, shopKind === 'pharmacy');
    }
  }

  const counterWorld = localToWorld(x, z, yaw, counterLocalX, counterLocalZ);
  const greetingText = `Welcome to ${name}! What do you want?`;

  const shopRef: WalkInShopRef = {
    id,
    name,
    shopKind,
    cx: x,
    cz: z,
    yaw,
    halfW,
    halfD,
    wallHeight: h,
    counterWorldX: counterWorld.x,
    counterWorldZ: counterWorld.z,
    counterYaw: yaw,
    shopkeeperName,
    shopkeeperCoatColor,
    shopkeeperRig,
    greetingText,
    greetedThisVisit: false,
    catalogTemplateIds: catalogIds,
    roofGroup,
    interiorLightPos: new THREE.Vector3(x, Math.min(h - 0.5, 3.6), z),
    stockSlots,
  };

  // Merge static shop walls/shelves/counters & roof slabs by material to keep draw calls minimal
  mergeStaticByMaterial(group, {
    sectorSize: 128,
    shadowRadiusThreshold: 2.0,
    namePrefix: `shop_${id}`,
  });
  mergeStaticByMaterial(roofGroup, {
    sectorSize: 128,
    shadowRadiusThreshold: 2.0,
    namePrefix: `shoproof_${id}`,
  });

  return { group, shopRef, doors: doorway.doors };
}
