import * as THREE from 'three';
import { GRAVITY_Y, HUMAN_CAPSULE_RADIUS } from './physics/deterministicPhysics';

export type WorldItemTemplateId =
  | 'hammer'
  | 'wrench'
  | 'crowbar'
  | 'shovel'
  | 'flashlight'
  | 'cricket_bat'
  | 'bread'
  | 'milk'
  | 'apple'
  | 'tomato_crate'
  | 'water'
  | 'chai'
  | 'medicine'
  | 'shirt'
  | 'headphones'
  | 'laptop_box'
  | 'paint_can'
  | 'toolkit';

export interface WorldItemTemplate {
  id: WorldItemTemplateId;
  name: string;
  price: number;
  isTool: boolean;
  useLabel: string;
  description: string;
  radius: number;
  restY: number;
}

export const WORLD_ITEM_TEMPLATES: Record<WorldItemTemplateId, WorldItemTemplate> = {
  hammer: {
    id: 'hammer',
    name: 'Claw Hammer',
    price: 180,
    isTool: true,
    useLabel: 'Swing Hammer',
    description: 'Heavy forged steel hammer for workshop & construction.',
    radius: 0.18,
    restY: 0.06,
  },
  wrench: {
    id: 'wrench',
    name: 'Mechanic Wrench',
    price: 240,
    isTool: true,
    useLabel: 'Repair Vehicle',
    description: 'Use near any damaged vehicle to repair body & engine.',
    radius: 0.18,
    restY: 0.05,
  },
  crowbar: {
    id: 'crowbar',
    name: 'Steel Crowbar',
    price: 260,
    isTool: true,
    useLabel: 'Swing Crowbar',
    description: 'Prying bar for crates and heavy hardware tasks.',
    radius: 0.2,
    restY: 0.05,
  },
  shovel: {
    id: 'shovel',
    name: 'Snow & Dirt Shovel',
    price: 290,
    isTool: true,
    useLabel: 'Dig / Clear Snow',
    description: 'Scoop and clear patches of roadside snow on foot.',
    radius: 0.22,
    restY: 0.06,
  },
  flashlight: {
    id: 'flashlight',
    name: 'Work Flashlight',
    price: 220,
    isTool: true,
    useLabel: 'Toggle Beam',
    description: 'Bright handheld LED beam for dark interiors & nights.',
    radius: 0.14,
    restY: 0.05,
  },
  cricket_bat: {
    id: 'cricket_bat',
    name: 'Kashmir Willow Bat',
    price: 450,
    isTool: true,
    useLabel: 'Swing Bat',
    description: 'Hand-crafted Kashmir willow bat.',
    radius: 0.2,
    restY: 0.06,
  },
  bread: {
    id: 'bread',
    name: 'Fresh Bakery Loaf',
    price: 45,
    isTool: false,
    useLabel: 'Eat Bread',
    description: 'Warm baked loaf — restores stamina.',
    radius: 0.16,
    restY: 0.07,
  },
  milk: {
    id: 'milk',
    name: 'Fresh Milk Carton',
    price: 65,
    isTool: false,
    useLabel: 'Drink Milk',
    description: 'Chilled local dairy milk pack.',
    radius: 0.12,
    restY: 0.1,
  },
  apple: {
    id: 'apple',
    name: 'Kashmiri Apple',
    price: 30,
    isTool: false,
    useLabel: 'Eat Apple',
    description: 'Crisp red orchard apple — refreshes energy.',
    radius: 0.1,
    restY: 0.08,
  },
  tomato_crate: {
    id: 'tomato_crate',
    name: 'Fresh Produce Basket',
    price: 80,
    isTool: false,
    useLabel: 'Eat Fresh Fruit',
    description: 'Freshly picked tomatoes & greens basket.',
    radius: 0.18,
    restY: 0.1,
  },
  water: {
    id: 'water',
    name: 'Mineral Water Bottle',
    price: 20,
    isTool: false,
    useLabel: 'Drink Water',
    description: 'Pure Himalayan spring water.',
    radius: 0.1,
    restY: 0.12,
  },
  chai: {
    id: 'chai',
    name: 'Hot Saffron Kahwa',
    price: 35,
    isTool: false,
    useLabel: 'Sip Hot Kahwa',
    description: 'Warm spiced Kashmiri tea.',
    radius: 0.1,
    restY: 0.07,
  },
  medicine: {
    id: 'medicine',
    name: 'First-Aid Medicine',
    price: 120,
    isTool: false,
    useLabel: 'Take Medicine',
    description: 'Restores full stamina & clears fatigue.',
    radius: 0.14,
    restY: 0.07,
  },
  shirt: {
    id: 'shirt',
    name: 'Woolen Kurta Pack',
    price: 490,
    isTool: false,
    useLabel: 'Inspect Garment',
    description: 'Warm folded winter garment.',
    radius: 0.18,
    restY: 0.05,
  },
  headphones: {
    id: 'headphones',
    name: 'Studio Headphones',
    price: 1490,
    isTool: false,
    useLabel: 'Test Audio',
    description: 'Wireless acoustic showroom headphones.',
    radius: 0.16,
    restY: 0.09,
  },
  laptop_box: {
    id: 'laptop_box',
    name: 'Ultrabook Retail Box',
    price: 14500,
    isTool: false,
    useLabel: 'Inspect Box',
    description: 'Sealed showroom electronics laptop package.',
    radius: 0.22,
    restY: 0.06,
  },
  paint_can: {
    id: 'paint_can',
    name: 'Hardware Paint Tin',
    price: 380,
    isTool: false,
    useLabel: 'Inspect Tin',
    description: 'Weatherproof exterior emulsion paint can.',
    radius: 0.16,
    restY: 0.13,
  },
  toolkit: {
    id: 'toolkit',
    name: 'Pro Repair Toolkit',
    price: 650,
    isTool: true,
    useLabel: 'Repair Vehicle',
    description: 'Full steel toolbox — repairs vehicles faster.',
    radius: 0.22,
    restY: 0.1,
  },
};

export interface WorldItemInstance {
  id: string;
  templateId: WorldItemTemplateId;
  name: string;
  price: number;
  isTool: boolean;
  useLabel: string;
  shopId: string | null;
  paid: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  pitch: number;
  roll: number;
  grounded: boolean;
  held: boolean;
  shelfResting: boolean;
  mesh: THREE.Group;
}

interface PooledItemAssets {
  geos: Map<string, THREE.BufferGeometry>;
  mats: Map<string, THREE.MeshStandardMaterial>;
  dispose: () => void;
}

function createPooledItemAssets(): PooledItemAssets {
  const geos = new Map<string, THREE.BufferGeometry>();
  const mats = new Map<string, THREE.MeshStandardMaterial>();

  const g = (key: string, factory: () => THREE.BufferGeometry) => {
    let found = geos.get(key);
    if (!found) {
      found = factory();
      geos.set(key, found);
    }
    return found;
  };
  const m = (key: string, color: number, roughness = 0.55, metalness = 0.1, emissive = 0) => {
    let found = mats.get(key);
    if (!found) {
      found = new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        emissive,
        emissiveIntensity: emissive ? 0.55 : 0,
      });
      mats.set(key, found);
    }
    return found;
  };

  // Pre-seed common primitives
  g('unitBox', () => new THREE.BoxGeometry(1, 1, 1));
  g('cyl10', () => new THREE.CylinderGeometry(0.5, 0.5, 1, 10));
  g('sphere10', () => new THREE.SphereGeometry(0.5, 10, 8));
  g('torus', () => new THREE.TorusGeometry(0.08, 0.018, 6, 12, Math.PI));

  m('wood', 0x7c4a26, 0.78, 0.05);
  m('steel', 0x94a3b8, 0.28, 0.85);
  m('darkSteel', 0x334155, 0.35, 0.8);
  m('red', 0xdc2626, 0.45, 0.15);
  m('amber', 0xd97706, 0.5, 0.1);
  m('yellow', 0xfacc15, 0.38, 0.2);
  m('cyan', 0x38bdf8, 0.22, 0.1);
  m('white', 0xf8fafc, 0.5, 0.05);
  m('blue', 0x2563eb, 0.48, 0.1);
  m('green', 0x16a34a, 0.55, 0.05);
  m('bread', 0xc68642, 0.82, 0.0);
  m('glowLens', 0xfef08a, 0.18, 0.1, 0xfef08a);
  m('black', 0x111827, 0.45, 0.35);

  return {
    geos,
    mats,
    dispose: () => {
      geos.forEach((geo) => geo.dispose());
      mats.forEach((mat) => mat.dispose());
      geos.clear();
      mats.clear();
    },
  };
}

function buildItemMesh(templateId: WorldItemTemplateId, pool: PooledItemAssets): THREE.Group {
  const grp = new THREE.Group();
  const unitBox = pool.geos.get('unitBox')!;
  const cyl = pool.geos.get('cyl10')!;
  const sph = pool.geos.get('sphere10')!;

  const wood = pool.mats.get('wood')!;
  const steel = pool.mats.get('steel')!;
  const darkSteel = pool.mats.get('darkSteel')!;
  const red = pool.mats.get('red')!;
  const amber = pool.mats.get('amber')!;
  const yellow = pool.mats.get('yellow')!;
  const cyan = pool.mats.get('cyan')!;
  const white = pool.mats.get('white')!;
  const blue = pool.mats.get('blue')!;
  const green = pool.mats.get('green')!;
  const breadMat = pool.mats.get('bread')!;
  const lensMat = pool.mats.get('glowLens')!;
  const black = pool.mats.get('black')!;

  const addPart = (geo: THREE.BufferGeometry, mat: THREE.MeshStandardMaterial, sx: number, sy: number, sz: number, px = 0, py = 0, pz = 0, rx = 0, ry = 0, rz = 0) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.scale.set(sx, sy, sz);
    mesh.position.set(px, py, pz);
    mesh.rotation.set(rx, ry, rz);
    grp.add(mesh);
    return mesh;
  };

  switch (templateId) {
    case 'hammer':
      addPart(cyl, wood, 0.036, 0.36, 0.036, 0, 0, 0.14, Math.PI / 2, 0, 0);
      addPart(unitBox, steel, 0.055, 0.055, 0.16, 0, 0.03, 0.3);
      break;
    case 'wrench':
      addPart(unitBox, steel, 0.038, 0.018, 0.36, 0, 0, 0.16);
      addPart(unitBox, steel, 0.09, 0.022, 0.06, 0, 0, 0.33);
      break;
    case 'crowbar':
      addPart(unitBox, red, 0.032, 0.032, 0.56, 0, 0, 0.22);
      addPart(unitBox, darkSteel, 0.04, 0.024, 0.1, 0, 0.035, 0.48, -0.5, 0, 0);
      break;
    case 'shovel':
      addPart(cyl, wood, 0.034, 0.88, 0.034, 0, 0, 0.32, Math.PI / 2, 0, 0);
      addPart(unitBox, darkSteel, 0.22, 0.02, 0.26, 0, 0, 0.82);
      break;
    case 'flashlight':
      addPart(cyl, darkSteel, 0.05, 0.24, 0.05, 0, 0, 0.08, Math.PI / 2, 0, 0);
      addPart(cyl, yellow, 0.072, 0.06, 0.072, 0, 0, 0.2, Math.PI / 2, 0, 0);
      addPart(cyl, lensMat, 0.058, 0.015, 0.058, 0, 0, 0.23, Math.PI / 2, 0, 0);
      break;
    case 'cricket_bat':
      addPart(cyl, black, 0.036, 0.24, 0.036, 0, 0, 0.08, Math.PI / 2, 0, 0);
      addPart(unitBox, wood, 0.11, 0.038, 0.56, 0, 0, 0.45);
      break;
    case 'bread':
      addPart(unitBox, breadMat, 0.24, 0.13, 0.14, 0, 0.04, 0.04);
      break;
    case 'milk':
      addPart(unitBox, white, 0.1, 0.2, 0.1, 0, 0.08, 0.04);
      addPart(unitBox, blue, 0.104, 0.06, 0.104, 0, 0.08, 0.04);
      break;
    case 'apple':
      addPart(sph, red, 0.13, 0.12, 0.13, 0, 0.04, 0.04);
      addPart(cyl, green, 0.015, 0.04, 0.015, 0, 0.11, 0.04);
      break;
    case 'tomato_crate':
      addPart(unitBox, wood, 0.3, 0.12, 0.24, 0, 0.04, 0.06);
      addPart(sph, red, 0.1, 0.09, 0.1, -0.06, 0.11, 0.06);
      addPart(sph, red, 0.1, 0.09, 0.1, 0.06, 0.11, 0.06);
      break;
    case 'water':
      addPart(cyl, cyan, 0.085, 0.24, 0.085, 0, 0.08, 0.04);
      addPart(cyl, blue, 0.042, 0.035, 0.042, 0, 0.21, 0.04);
      break;
    case 'chai':
      addPart(cyl, amber, 0.09, 0.13, 0.09, 0, 0.04, 0.04);
      break;
    case 'medicine':
      addPart(unitBox, white, 0.22, 0.13, 0.16, 0, 0.04, 0.04);
      addPart(unitBox, red, 0.08, 0.025, 0.025, 0, 0.11, 0.04);
      addPart(unitBox, red, 0.025, 0.025, 0.08, 0, 0.11, 0.04);
      break;
    case 'shirt':
      addPart(unitBox, blue, 0.26, 0.08, 0.3, 0, 0.03, 0.06);
      break;
    case 'headphones':
      addPart(pool.geos.get('torus')!, black, 1.1, 1.1, 1.1, 0, 0.08, 0.04);
      addPart(cyl, darkSteel, 0.08, 0.04, 0.08, -0.09, 0.03, 0.04, 0, 0, Math.PI / 2);
      addPart(cyl, darkSteel, 0.08, 0.04, 0.08, 0.09, 0.03, 0.04, 0, 0, Math.PI / 2);
      break;
    case 'laptop_box':
      addPart(unitBox, white, 0.36, 0.09, 0.26, 0, 0.03, 0.06);
      addPart(unitBox, cyan, 0.24, 0.015, 0.16, 0, 0.08, 0.06);
      break;
    case 'paint_can':
      addPart(cyl, steel, 0.22, 0.25, 0.22, 0, 0.09, 0.05);
      addPart(cyl, yellow, 0.226, 0.08, 0.226, 0, 0.1, 0.05);
      break;
    case 'toolkit':
      addPart(unitBox, red, 0.34, 0.18, 0.2, 0, 0.06, 0.06);
      addPart(unitBox, black, 0.14, 0.035, 0.035, 0, 0.17, 0.06);
      break;
  }

  return grp;
}

export class WorldItemSystem {
  public readonly items: WorldItemInstance[] = [];
  private readonly pool: PooledItemAssets;
  private readonly scene: THREE.Scene;
  private nextId = 1;
  private heldItem: WorldItemInstance | null = null;
  private flashlightBeam: THREE.SpotLight | null = null;
  private flashlightBeamOn = false;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.pool = createPooledItemAssets();
  }

  public getHeldItem(): WorldItemInstance | null {
    return this.heldItem;
  }

  public isToolFlashlightOn(): boolean {
    return this.flashlightBeamOn && this.heldItem?.templateId === 'flashlight';
  }

  public toggleToolFlashlight(): boolean {
    if (this.heldItem?.templateId !== 'flashlight') return false;
    this.flashlightBeamOn = !this.flashlightBeamOn;
    if (this.flashlightBeam) {
      this.flashlightBeam.intensity = this.flashlightBeamOn ? 8.0 : 0;
    }
    return true;
  }

  public spawnWorldItem(
    templateId: WorldItemTemplateId,
    x: number,
    y: number,
    z: number,
    opts?: { shopId?: string | null; paid?: boolean; yaw?: number; shelfResting?: boolean },
  ): WorldItemInstance {
    const tpl = WORLD_ITEM_TEMPLATES[templateId];
    const mesh = buildItemMesh(templateId, this.pool);
    const yaw = opts?.yaw ?? 0;
    mesh.position.set(x, y, z);
    mesh.rotation.y = yaw;
    this.scene.add(mesh);

    const inst: WorldItemInstance = {
      id: `witem_${this.nextId++}`,
      templateId,
      name: tpl.name,
      price: tpl.price,
      isTool: tpl.isTool,
      useLabel: tpl.useLabel,
      shopId: opts?.shopId ?? null,
      paid: opts?.paid ?? (opts?.shopId ? false : true),
      x,
      y,
      z,
      vx: 0,
      vy: 0,
      vz: 0,
      yaw,
      pitch: 0,
      roll: 0,
      grounded: true,
      held: false,
      shelfResting: Boolean(opts?.shelfResting),
      mesh,
    };
    this.items.push(inst);
    return inst;
  }

  public clearShopItemsForShop(shopId: string): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!it.held && it.shopId === shopId) {
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }
  }

  public clearAllNonHeld(): void {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!it.held) {
        this.scene.remove(it.mesh);
        this.items.splice(i, 1);
      }
    }
  }

  public findNearestPickupable(px: number, py: number, pz: number, maxDist = 2.25): WorldItemInstance | null {
    let best: WorldItemInstance | null = null;
    let bestD = maxDist;
    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.held) continue;
      if (Math.abs(it.y - (py + 0.85)) > 1.85) continue;
      const d = Math.hypot(it.x - px, it.z - pz);
      if (d <= bestD) {
        bestD = d;
        best = it;
      }
    }
    return best;
  }

  /**
   * Attaches the picked-up or purchased item directly to the character's rightHandSocket!
   */
  public attachToRightHand(item: WorldItemInstance, rightHandSocket: THREE.Object3D): void {
    if (this.heldItem && this.heldItem !== item) {
      // Drop current item right beside player before gripping new item
      const wp = new THREE.Vector3();
      this.heldItem.mesh.getWorldPosition(wp);
      this.dropHeldItem(wp.x, wp.y, wp.z, 0.3, 0, 0.3);
    }
    this.scene.remove(item.mesh);
    item.mesh.parent?.remove(item.mesh);
    item.held = true;
    item.shelfResting = false;
    item.grounded = false;
    item.vx = 0;
    item.vy = 0;
    item.vz = 0;
    item.pitch = 0;
    item.roll = 0;
    item.mesh.position.set(0, 0, 0);
    item.mesh.rotation.set(0, 0, 0);
    item.mesh.visible = true;
    rightHandSocket.add(item.mesh);
    this.heldItem = item;

    if (item.templateId === 'flashlight') {
      if (!this.flashlightBeam) {
        this.flashlightBeam = new THREE.SpotLight(0xfff4d2, 0, 32, Math.PI * 0.22, 0.45, 1.3);
        const target = new THREE.Object3D();
        target.position.set(0, 0, 5);
        this.flashlightBeam.target = target;
        item.mesh.add(this.flashlightBeam, target);
      } else {
        item.mesh.add(this.flashlightBeam, this.flashlightBeam.target);
      }
      this.flashlightBeam.position.set(0, 0, 0.23);
      this.flashlightBeam.target.position.set(0, 0, 5);
      this.flashlightBeamOn = true;
      this.flashlightBeam.intensity = 8.0;
    }
  }

  /**
   * Detaches held item from rightHandSocket and releases it into the world with real -9.81 m/s² gravity!
   */
  public dropHeldItem(
    startX: number,
    startY: number,
    startZ: number,
    velX: number,
    velY: number,
    velZ: number,
  ): WorldItemInstance | null {
    const item = this.heldItem;
    if (!item) return null;

    if (item.templateId === 'flashlight' && this.flashlightBeam) {
      this.flashlightBeamOn = false;
      this.flashlightBeam.intensity = 0;
      this.flashlightBeam.parent?.remove(this.flashlightBeam);
      this.flashlightBeam.target.parent?.remove(this.flashlightBeam.target);
    }

    item.mesh.parent?.remove(item.mesh);
    item.held = false;
    item.shelfResting = false;
    item.grounded = false;
    item.x = startX;
    item.y = Math.max(0.25, startY);
    item.z = startZ;
    item.vx = velX;
    item.vy = velY;
    item.vz = velZ;
    item.mesh.position.set(item.x, item.y, item.z);
    item.mesh.rotation.set(0, item.yaw, 0);
    this.scene.add(item.mesh);
    this.heldItem = null;
    return item;
  }

  public consumeHeldItem(): void {
    const item = this.heldItem;
    if (!item) return;
    item.mesh.parent?.remove(item.mesh);
    const idx = this.items.indexOf(item);
    if (idx >= 0) this.items.splice(idx, 1);
    this.heldItem = null;
  }

  public markHeldItemPaid(): void {
    if (!this.heldItem) return;
    this.heldItem.paid = true;
    this.heldItem.shopId = null;
  }

  public step(
    dt: number,
    playerX: number,
    playerZ: number,
    sampleGroundY: (x: number, z: number) => number,
    resolveWallCollision: (x: number, z: number, r: number) => { x: number; z: number; hit: boolean; nx: number; nz: number },
  ): void {
    const cullRadiusSq = 115 * 115;

    for (let i = 0; i < this.items.length; i++) {
      const it = this.items[i];
      if (it.held) continue;

      // Distance cull for GPU/RAM savings
      const dx = it.x - playerX;
      const dz = it.z - playerZ;
      const distSq = dx * dx + dz * dz;
      const visible = distSq <= cullRadiusSq;
      if (it.mesh.visible !== visible) {
        it.mesh.visible = visible;
      }

      if (it.shelfResting || it.grounded) continue;

      // Real Newtonian gravity drop (-9.81 m/s²), bounce & friction!
      const tpl = WORLD_ITEM_TEMPLATES[it.templateId];
      it.vy += GRAVITY_Y * dt;
      it.x += it.vx * dt;
      it.y += it.vy * dt;
      it.z += it.vz * dt;

      const hit = resolveWallCollision(it.x, it.z, Math.max(0.18, tpl.radius));
      if (hit.hit) {
        it.x = hit.x;
        it.z = hit.z;
        const vn = it.vx * hit.nx + it.vz * hit.nz;
        if (vn < 0) {
          it.vx -= 1.35 * vn * hit.nx;
          it.vz -= 1.35 * vn * hit.nz;
        }
      }

      const groundY = sampleGroundY(it.x, it.z) + tpl.restY;
      if (it.y <= groundY) {
        it.y = groundY;
        if (Math.abs(it.vy) > 1.25) {
          it.vy = -it.vy * 0.28;
          it.vx *= 0.65;
          it.vz *= 0.65;
        } else {
          it.vy = 0;
          it.vx *= Math.exp(-8.5 * dt);
          it.vz *= Math.exp(-8.5 * dt);
          if (Math.hypot(it.vx, it.vz) < 0.06) {
            it.vx = 0;
            it.vz = 0;
            it.grounded = true;
            it.pitch = 0;
            it.roll = 0;
          }
        }
      } else {
        // Gentle air tumble while falling
        it.pitch += dt * 2.4;
        it.yaw += dt * 1.6;
      }

      it.mesh.position.set(it.x, it.y, it.z);
      it.mesh.rotation.set(it.pitch, it.yaw, it.roll);
    }
  }

  public dispose(): void {
    this.clearAllNonHeld();
    if (this.heldItem) {
      this.heldItem.mesh.parent?.remove(this.heldItem.mesh);
      this.heldItem = null;
    }
    this.pool.dispose();
  }
}

export { HUMAN_CAPSULE_RADIUS };
