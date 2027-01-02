import * as THREE from 'three';
import {
  AABB,
  OBB,
  resolveCircleVsAabbs,
  resolveCircleVsObb,
} from '../physics/deterministicPhysics';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';
import type { EnterableBuildingSlot } from '../types';

const LOAD_DIST = 20;
const UNLOAD_DIST = 30;
const MAX_ACTIVE_INTERIORS = 1;
const FLOOR_HEIGHT = 3.6;
const ELEVATOR_SPEED = 2.65; // ~1.36s per 3.6m floor

interface StairRamp {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  yStart: number; // at z = minZ (back / landing) or maxZ depending on zDir
  yEnd: number;
  zFrom: number;
  zTo: number;
}

interface FloorSlabBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  y: number;
}

interface LiftSystemState {
  hasLift: boolean;
  liftX: number;
  liftZ: number;
  cabW: number;
  cabD: number;
  cabFloor: number;
  targetFloor: number;
  cabY: number;
  state: 'idle' | 'calling' | 'doors_open' | 'moving';
  doorOpen: number; // 0..1
  doorTimer: number;
  cabGroup: THREE.Group;
  cabDoorL: THREE.Mesh;
  cabDoorR: THREE.Mesh;
  shaftDoors: Array<{ floor: number; doorL: THREE.Mesh; doorR: THREE.Mesh; closedObb: OBB }>;
}

export interface StreamedFoodSlot {
  buildingId: string;
  templateId: 'bread' | 'apple' | 'chai' | 'milk' | 'water';
  wx: number;
  wy: number;
  wz: number;
  yaw: number;
}

interface ActiveStreamedBuilding {
  slot: EnterableBuildingSlot;
  group: THREE.Group;
  walkableFloors: number;
  floorObbs: Map<number, OBB[]>;
  floorSlabs: Map<number, FloorSlabBounds[]>;
  stairRamps: StairRamp[];
  lift: LiftSystemState | null;
  ceilingFans: THREE.Group[];
  foodSpawns: StreamedFoodSlot[];
  disposables: Array<{ dispose: () => void }>;
}

export interface NearbyLiftInfo {
  buildingId: string;
  buildingName: string;
  currentFloor: number;
  cabFloor: number;
  totalFloors: number;
  state: 'idle' | 'calling' | 'doors_open' | 'moving';
  targetFloor: number;
  insideCab: boolean;
}

function hashSeed(str: string, baseSeed: number, salt = 0): number {
  let h = (baseSeed ^ salt) | 0;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  }
  return h >>> 0;
}

function makePrng(seed: number): () => number {
  let s = seed || 123456789;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function localToWorldXZ(slot: EnterableBuildingSlot, lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(slot.yaw);
  const s = Math.sin(slot.yaw);
  return {
    x: slot.cx + lx * c + lz * s,
    z: slot.cz - lx * s + lz * c,
  };
}

function worldToLocalXZ(slot: EnterableBuildingSlot, wx: number, wz: number): { lx: number; lz: number } {
  const dx = wx - slot.cx;
  const dz = wz - slot.cz;
  const c = Math.cos(slot.yaw);
  const s = Math.sin(slot.yaw);
  return {
    lx: dx * c - dz * s,
    lz: dx * s + dz * c,
  };
}

const FLOOR_PALETTES = [
  { floorHex: 0xd8c3a5, wallHex: 0xf4efe6, accentHex: 0x334155, clothHex: 0x2563eb },
  { floorHex: 0xcbd5e1, wallHex: 0xf8fafc, accentHex: 0x0f766e, clothHex: 0xb45309 },
  { floorHex: 0xc29b6f, wallHex: 0xfffbeb, accentHex: 0x7c2d12, clothHex: 0x991b1b },
  { floorHex: 0x94a3b8, wallHex: 0xeef2ff, accentHex: 0x3730a3, clothHex: 0x047857 },
  { floorHex: 0xd6d3d1, wallHex: 0xf5f5f4, accentHex: 0x44403c, clothHex: 0x9d174d },
  { floorHex: 0xb5895a, wallHex: 0xfdf4ff, accentHex: 0x6b21a8, clothHex: 0x0369a1 },
];

export class StreamedInteriorManager {
  public readonly rootGroup = new THREE.Group();
  private slots: EnterableBuildingSlot[] = [];
  private active = new Map<string, ActiveStreamedBuilding>();
  private bypassedBoxes = new Set<AABB>();
  private bypassedObbs = new Set<OBB>();
  private unitBox = new THREE.BoxGeometry(1, 1, 1);

  constructor() {
    this.rootGroup.name = 'streamed_interiors_root';
  }

  public setSlots(slots: EnterableBuildingSlot[]): void {
    // Keep track of slot IDs to dispose stale slots if state chunks unmounted
    const nextIds = new Set<string>();
    for (let i = 0; i < slots.length; i++) nextIds.add(slots[i].id);
    for (const id of this.active.keys()) {
      if (!nextIds.has(id)) {
        this.unloadBuilding(id);
      }
    }
    this.slots = slots;
  }

  public getBypassedBoxes(): Set<AABB> {
    return this.bypassedBoxes;
  }

  public getBypassedObbs(): Set<OBB> {
    return this.bypassedObbs;
  }

  public getActiveCount(): number {
    return this.active.size;
  }

  public isSlotActive(id: string): boolean {
    return this.active.has(id);
  }

  public getActiveFoodSlots(): StreamedFoodSlot[] {
    const out: StreamedFoodSlot[] = [];
    for (const act of this.active.values()) {
      for (let i = 0; i < act.foodSpawns.length; i++) {
        out.push(act.foodSpawns[i]);
      }
    }
    return out;
  }

  public update(
    dt: number,
    px: number,
    py: number,
    pz: number,
    playerBody?: { y: number; vy: number },
    onLiftArrive?: (buildingName: string, floor: number) => void,
  ): void {
    // 1. Unload buildings beyond UNLOAD_DIST
    for (const [id, act] of this.active) {
      const dist = Math.hypot(px - act.slot.cx, pz - act.slot.cz);
      const maxSpan = Math.max(act.slot.width, act.slot.depth) * 0.5;
      if (dist - maxSpan > UNLOAD_DIST) {
        this.unloadBuilding(id);
      }
    }

    // 2. Find closest candidate slots within LOAD_DIST (bounded max 2 active)
    const candidates: Array<{ slot: EnterableBuildingSlot; edgeDist: number }> = [];
    for (let i = 0; i < this.slots.length; i++) {
      const s = this.slots[i];
      if (Math.abs(px - s.cx) > 65 || Math.abs(pz - s.cz) > 65) continue;
      const halfSpan = Math.max(s.width, s.depth) * 0.5;
      const edgeDist = Math.max(0, Math.hypot(px - s.cx, pz - s.cz) - halfSpan);
      if (edgeDist <= LOAD_DIST) {
        candidates.push({ slot: s, edgeDist });
      }
    }
    if (candidates.length > 1) {
      candidates.sort((a, b) => a.edgeDist - b.edgeDist);
    }

    const desiredIds = new Set<string>();
    for (let i = 0; i < Math.min(MAX_ACTIVE_INTERIORS, candidates.length); i++) {
      desiredIds.add(candidates[i].slot.id);
    }

    // If adding a new active building exceeds MAX_ACTIVE_INTERIORS, unload farthest active one first
    for (let i = 0; i < Math.min(MAX_ACTIVE_INTERIORS, candidates.length); i++) {
      const c = candidates[i];
      if (this.active.has(c.slot.id)) continue;
      if (this.active.size >= MAX_ACTIVE_INTERIORS) {
        let farthestId: string | null = null;
        let farthestDist = -1;
        for (const [aid, act] of this.active) {
          if (desiredIds.has(aid)) continue;
          const d = Math.hypot(px - act.slot.cx, pz - act.slot.cz);
          if (d > farthestDist) {
            farthestDist = d;
            farthestId = aid;
          }
        }
        if (farthestId) {
          this.unloadBuilding(farthestId);
        } else {
          break;
        }
      }
      if (this.active.size < MAX_ACTIVE_INTERIORS) {
        this.loadBuilding(c.slot);
      }
    }

    // 3. Step animated lifts & rotating ceiling fans across active interiors
    for (const act of this.active.values()) {
      for (let fi = 0; fi < act.ceilingFans.length; fi++) {
        act.ceilingFans[fi].rotation.y += dt * 5.2;
      }
      if (!act.lift) continue;
      this.stepLift(act, dt, px, py, pz, playerBody, onLiftArrive);
    }
  }

  private loadBuilding(slot: EnterableBuildingSlot): void {
    if (this.active.has(slot.id)) return;
    const built = this.buildStreamedBuilding(slot);
    this.active.set(slot.id, built);
    this.rootGroup.add(built.group);
    if (slot.proxyGroup) slot.proxyGroup.visible = false;
    if (slot.outerColliderBox) this.bypassedBoxes.add(slot.outerColliderBox);
    if (slot.outerColliderObb) this.bypassedObbs.add(slot.outerColliderObb);
  }

  private unloadBuilding(id: string): void {
    const act = this.active.get(id);
    if (!act) return;
    this.rootGroup.remove(act.group);
    for (let i = 0; i < act.disposables.length; i++) {
      act.disposables[i].dispose();
    }
    if (act.slot.proxyGroup) act.slot.proxyGroup.visible = true;
    if (act.slot.outerColliderBox) this.bypassedBoxes.delete(act.slot.outerColliderBox);
    if (act.slot.outerColliderObb) this.bypassedObbs.delete(act.slot.outerColliderObb);
    this.active.delete(id);
  }

  private stepLift(
    act: ActiveStreamedBuilding,
    dt: number,
    px: number,
    py: number,
    pz: number,
    playerBody?: { y: number; vy: number },
    onLiftArrive?: (buildingName: string, floor: number) => void,
  ): void {
    const lift = act.lift;
    if (!lift) return;
    const { lx, lz } = worldToLocalXZ(act.slot, px, pz);
    const inCab =
      Math.abs(lx - lift.liftX) <= lift.cabW * 0.48 &&
      Math.abs(lz - lift.liftZ) <= lift.cabD * 0.48 &&
      Math.abs(py - lift.cabY) <= 1.4;
    const nearDoorway =
      Math.abs(lx - lift.liftX) <= lift.cabW * 0.65 &&
      Math.abs(lz - (lift.liftZ + lift.cabD * 0.5)) <= 0.7;

    if (lift.state === 'calling' || lift.state === 'moving') {
      if (lift.doorOpen > 0.01) {
        lift.doorOpen = Math.max(0, lift.doorOpen - dt * 2.4);
      } else {
        lift.doorOpen = 0;
        const targetY = (lift.targetFloor - 1) * FLOOR_HEIGHT + 0.08;
        const dy = targetY - lift.cabY;
        const step = ELEVATOR_SPEED * dt;
        if (Math.abs(dy) <= step) {
          lift.cabY = targetY;
          lift.cabFloor = lift.targetFloor;
          lift.state = 'doors_open';
          lift.doorTimer = 5.0;
          onLiftArrive?.(act.slot.name, lift.cabFloor);
        } else {
          lift.cabY += Math.sign(dy) * step;
        }
      }
      if (inCab && playerBody) {
        playerBody.y = lift.cabY;
        playerBody.vy = 0;
      }
    } else if (lift.state === 'doors_open') {
      lift.doorOpen = Math.min(1, lift.doorOpen + dt * 2.4);
      if (!nearDoorway && !inCab) {
        lift.doorTimer -= dt;
      } else {
        lift.doorTimer = Math.max(lift.doorTimer, 2.5);
      }
      if (lift.doorTimer <= 0) {
        lift.state = 'idle';
      }
    } else {
      lift.doorOpen = Math.max(0, lift.doorOpen - dt * 2.4);
    }

    // Update 3D transforms for cab and sliding doors
    lift.cabGroup.position.y = lift.cabY;
    const slideOffset = lift.doorOpen * (lift.cabW * 0.27);
    const closedDoorW = lift.cabW * 0.44;
    lift.cabDoorL.position.x = -closedDoorW * 0.52 - slideOffset;
    lift.cabDoorR.position.x = closedDoorW * 0.52 + slideOffset;
    for (let i = 0; i < lift.shaftDoors.length; i++) {
      const sd = lift.shaftDoors[i];
      const openThisFloor = sd.floor === lift.cabFloor ? lift.doorOpen : 0;
      const so = openThisFloor * (lift.cabW * 0.27);
      sd.doorL.position.x = lift.liftX - closedDoorW * 0.52 - so;
      sd.doorR.position.x = lift.liftX + closedDoorW * 0.52 + so;
    }
  }

  public sampleFloorHeight(wx: number, wz: number, curY: number): number | null {
    for (const act of this.active.values()) {
      const s = act.slot;
      const { lx, lz } = worldToLocalXZ(s, wx, wz);
      const hw = s.width * 0.5 + 0.15;
      const hd = s.depth * 0.5 + 0.15;
      if (lx < -hw || lx > hw || lz < -hd || lz > hd) continue;

      // 1. Check stair ramps with strict elevation guard (<= 1.35m delta!)
      for (let i = 0; i < act.stairRamps.length; i++) {
        const r = act.stairRamps[i];
        if (lx >= r.minX && lx <= r.maxX && lz >= r.minZ && lz <= r.maxZ) {
          const t = (lz - r.zFrom) / (r.zTo - r.zFrom || 1);
          const candidateY = THREE.MathUtils.lerp(r.yStart, r.yEnd, THREE.MathUtils.clamp(t, 0, 1));
          if (Math.abs(curY - candidateY) <= 1.35) {
            return candidateY;
          }
        }
      }

      // 2. Check lift cab floor when cab is nearby vertically
      if (act.lift) {
        const l = act.lift;
        if (
          Math.abs(lx - l.liftX) <= l.cabW * 0.52 &&
          Math.abs(lz - l.liftZ) <= l.cabD * 0.52 &&
          Math.abs(curY - l.cabY) <= 1.35
        ) {
          return l.cabY;
        }
      }

      // 3. Check floor slabs (top-down) with strict elevation guard
      for (let f = act.walkableFloors; f >= 1; f--) {
        const slabs = act.floorSlabs.get(f);
        if (!slabs) continue;
        for (let i = 0; i < slabs.length; i++) {
          const sl = slabs[i];
          if (lx >= sl.minX && lx <= sl.maxX && lz >= sl.minZ && lz <= sl.maxZ) {
            if (Math.abs(curY - sl.y) <= 1.35) {
              return sl.y;
            }
          }
        }
      }
    }
    return null;
  }

  public resolveActiveCollisions(
    wx: number,
    wz: number,
    wy: number,
    radius: number,
  ): { x: number; z: number; hit: boolean; nx: number; nz: number } {
    let rx = wx;
    let rz = wz;
    let hit = false;
    let nx = 0;
    let nz = 0;

    for (const act of this.active.values()) {
      const s = act.slot;
      const span = Math.hypot(s.width, s.depth) * 0.5 + radius + 1.0;
      if (Math.abs(rx - s.cx) > span || Math.abs(rz - s.cz) > span) continue;

      const floor = Math.max(1, Math.min(act.walkableFloors, Math.floor((wy + 1.2) / FLOOR_HEIGHT) + 1));
      const obbs = act.floorObbs.get(floor);
      if (obbs) {
        for (let i = 0; i < obbs.length; i++) {
          const obb = obbs[i];
          const res = resolveCircleVsObb(rx, rz, radius, obb);
          if (res.hit) {
            rx = res.x;
            rz = res.z;
            hit = true;
            nx = res.nx;
            nz = res.nz;
          }
        }
      }

      // Closed lift shaft doorway colliders on floors where cab isn't open (prevents falling down shaft!)
      if (act.lift) {
        const l = act.lift;
        for (let i = 0; i < l.shaftDoors.length; i++) {
          const sd = l.shaftDoors[i];
          if (sd.floor !== floor) continue;
          const isCabHereAndOpen = l.cabFloor === floor && l.state !== 'moving' && l.doorOpen >= 0.6;
          if (!isCabHereAndOpen) {
            const res = resolveCircleVsObb(rx, rz, radius, sd.closedObb);
            if (res.hit) {
              rx = res.x;
              rz = res.z;
              hit = true;
              nx = res.nx;
              nz = res.nz;
            }
          }
        }
        // Closed lift cab front door while moving
        if (l.state === 'moving' || l.doorOpen < 0.6) {
          const { lx, lz } = worldToLocalXZ(s, rx, rz);
          const inCab =
            Math.abs(lx - l.liftX) <= l.cabW * 0.5 &&
            Math.abs(lz - l.liftZ) <= l.cabD * 0.5 &&
            Math.abs(wy - l.cabY) <= 1.4;
          if (inCab) {
            const localDoorZ = l.liftZ + l.cabD * 0.5 - 0.12;
            const dWorld = localToWorldXZ(s, l.liftX, localDoorZ);
            const cabFrontObb: OBB = {
              cx: dWorld.x,
              cz: dWorld.z,
              halfW: l.cabW * 0.48,
              halfD: 0.12,
              yaw: s.yaw,
            };
            const res = resolveCircleVsObb(rx, rz, radius, cabFrontObb);
            if (res.hit) {
              rx = res.x;
              rz = res.z;
              hit = true;
              nx = res.nx;
              nz = res.nz;
            }
          }
        }
      }
    }

    return { x: rx, z: rz, hit, nx, nz };
  }

  public getActiveObbsForPoint(wx: number, wz: number, wy: number): OBB[] {
    const out: OBB[] = [];
    for (const act of this.active.values()) {
      const s = act.slot;
      const span = Math.hypot(s.width, s.depth) * 0.5 + 4;
      if (Math.abs(wx - s.cx) > span || Math.abs(wz - s.cz) > span) continue;
      const floor = Math.max(1, Math.min(act.walkableFloors, Math.floor((wy + 1.2) / FLOOR_HEIGHT) + 1));
      const obbs = act.floorObbs.get(floor);
      if (obbs) {
        for (let i = 0; i < obbs.length; i++) out.push(obbs[i]);
      }
    }
    return out;
  }

  public findActiveBuildingAt(wx: number, wz: number): { id: string; name: string; kind: string; totalFloors: number } | null {
    for (const act of this.active.values()) {
      const s = act.slot;
      const { lx, lz } = worldToLocalXZ(s, wx, wz);
      if (Math.abs(lx) <= s.width * 0.48 && Math.abs(lz) <= s.depth * 0.48) {
        return {
          id: s.id,
          name: s.name,
          kind: s.kind,
          totalFloors: act.walkableFloors,
        };
      }
    }
    return null;
  }

  public findNearbyLift(wx: number, wy: number, wz: number): NearbyLiftInfo | null {
    for (const act of this.active.values()) {
      const l = act.lift;
      if (!l) continue;
      const { lx, lz } = worldToLocalXZ(act.slot, wx, wz);
      const currentFloor = Math.max(1, Math.min(act.walkableFloors, Math.floor((wy + 1.2) / FLOOR_HEIGHT) + 1));
      const insideCab =
        Math.abs(lx - l.liftX) <= l.cabW * 0.54 &&
        Math.abs(lz - l.liftZ) <= l.cabD * 0.54 &&
        Math.abs(wy - l.cabY) <= 1.6;
      const nearCallButton =
        Math.hypot(lx - l.liftX, lz - (l.liftZ + l.cabD * 0.5 + 0.55)) <= 2.4 &&
        Math.abs(lx) <= act.slot.width * 0.52;
      if (insideCab || nearCallButton) {
        return {
          buildingId: act.slot.id,
          buildingName: act.slot.name,
          currentFloor,
          cabFloor: l.cabFloor,
          totalFloors: act.walkableFloors,
          state: l.state,
          targetFloor: l.targetFloor,
          insideCab,
        };
      }
    }
    return null;
  }

  public interactLift(wx: number, wy: number, wz: number): boolean {
    const info = this.findNearbyLift(wx, wy, wz);
    if (!info) return false;
    const act = this.active.get(info.buildingId);
    if (!act?.lift) return false;
    const l = act.lift;
    if (info.insideCab) {
      // Inside cab pressing E cycles to next floor (or toggles doors open if idle)
      if (l.state === 'moving') return true;
      const nextFloor = info.cabFloor < act.walkableFloors ? info.cabFloor + 1 : 1;
      l.targetFloor = nextFloor;
      l.state = 'moving';
      return true;
    }
    // Exterior Call Lift button
    if (l.cabFloor === info.currentFloor && l.state !== 'moving') {
      l.state = l.state === 'doors_open' ? 'idle' : 'doors_open';
      l.doorTimer = 5.0;
    } else {
      l.targetFloor = info.currentFloor;
      l.state = 'calling';
    }
    return true;
  }

  public selectLiftFloor(buildingId: string, targetFloor: number): boolean {
    const act = this.active.get(buildingId);
    if (!act?.lift) return false;
    const clamped = Math.max(1, Math.min(act.walkableFloors, Math.round(targetFloor)));
    const l = act.lift;
    if (clamped === l.cabFloor && l.state !== 'moving') {
      l.state = 'doors_open';
      l.doorTimer = 5.0;
      return true;
    }
    l.targetFloor = clamped;
    l.state = 'moving';
    return true;
  }

  public dispose(): void {
    for (const id of Array.from(this.active.keys())) {
      this.unloadBuilding(id);
    }
    this.unitBox.dispose();
  }

  private buildStreamedBuilding(slot: EnterableBuildingSlot): ActiveStreamedBuilding {
    const disposables: Array<{ dispose: () => void }> = [];
    const track = <T extends { dispose: () => void }>(x: T): T => {
      disposables.push(x);
      return x;
    };

    const buildingGroup = new THREE.Group();
    buildingGroup.position.set(slot.cx, 0, slot.cz);
    buildingGroup.rotation.y = slot.yaw;

    const staticGroup = new THREE.Group();
    buildingGroup.add(staticGroup);

    const w = Math.max(4.6, slot.width);
    const d = Math.max(4.2, slot.depth);
    const walkableFloors = Math.max(1, Math.min(6, slot.totalFloors || 1));
    const wallThick = 0.34;
    const halfW = w * 0.5;
    const halfD = d * 0.5;
    const openW = Math.min(w * 0.58, Math.max(1.25, slot.doorOpenWidth ?? (w >= 18 ? 2.6 : 1.45)));
    const openH = Math.min(FLOOR_HEIGHT - 0.35, Math.max(2.05, slot.doorOpenHeight ?? 2.45));

    const floorObbs = new Map<number, OBB[]>();
    const floorSlabs = new Map<number, FloorSlabBounds[]>();
    const stairRamps: StairRamp[] = [];
    const ceilingFans: THREE.Group[] = [];
    const foodSpawns: StreamedFoodSlot[] = [];
    for (let f = 1; f <= walkableFloors; f++) {
      floorObbs.set(f, []);
      floorSlabs.set(f, []);
    }

    const pushWorldObb = (floor: number, lx: number, lz: number, hw: number, hd: number) => {
      const world = localToWorldXZ(slot, lx, lz);
      floorObbs.get(floor)?.push({
        cx: world.x,
        cz: world.z,
        halfW: hw,
        halfD: hd,
        yaw: slot.yaw,
      });
    };

    const seedBase = hashSeed(slot.id, slot.seed);
    const matCache = new Map<string, THREE.MeshStandardMaterial>();
    const getMat = (key: string, hex: number, rough = 0.72, metal = 0.08, emissive = 0, emInt = 0) => {
      const cached = matCache.get(key);
      if (cached) return cached;
      const m = track(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness: rough,
          metalness: metal,
          ...(emissive ? { emissive, emissiveIntensity: emInt } : {}),
        }),
      );
      matCache.set(key, m);
      return m;
    };

    const extWallMat = getMat('ext_wall', slot.wallHex, 0.76, 0.05);
    const trimMat = getMat('ext_trim', slot.accentHex, 0.48, 0.18);
    const roofMat = getMat('ext_roof', slot.roofHex, 0.68, 0.1);
    const glassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        roughness: 0.15,
        metalness: 0.25,
        transparent: true,
        opacity: 0.42,
      }),
    );
    const stairMat = getMat('stair_step', 0x64748b, 0.62, 0.15);
    const woodMat = getMat('furn_wood', 0x6b4423, 0.72, 0.05);
    const steelMat = getMat('furn_steel', 0x334155, 0.35, 0.65);
    const glowMat = getMat('light_panel', 0xfef9c3, 0.3, 0.0, 0xfef08a, 0.85);
    const whiteMat = getMat('furn_white', 0xf8fafc, 0.55, 0.05);
    const tvScreenMat = getMat('tv_screen', 0x0f172a, 0.22, 0.2, 0x38bdf8, 0.38);
    const potMat = getMat('plant_pot', 0x9a3412, 0.82, 0.04);
    const leafMat = getMat('plant_leaf', 0x15803d, 0.78, 0.02);
    const bookRedMat = getMat('book_red', 0xb91c1c, 0.7, 0.04);
    const bookBlueMat = getMat('book_blue', 0x1d4ed8, 0.7, 0.04);
    const fanMat = getMat('fan_body', 0xe2e8f0, 0.38, 0.45);

    const addStaticBox = (
      sx: number,
      sy: number,
      sz: number,
      lx: number,
      ly: number,
      lz: number,
      mat: THREE.Material,
    ) => {
      if (sx <= 0.02 || sy <= 0.02 || sz <= 0.02) return;
      const mesh = new THREE.Mesh(this.unitBox, mat);
      mesh.scale.set(sx, sy, sz);
      mesh.position.set(lx, ly, lz);
      staticGroup.add(mesh);
    };

    // Stairwell & Lift placement inside Back corners when multi-floor or lift-equipped
    const hasStairs = walkableFloors >= 2 && w >= 4.4 && d >= 4.0;
    const hasLift = (slot.hasLift || walkableFloors >= 2) && w >= 7.0 && d >= 6.4;

    const stairW = hasStairs ? Math.min(2.1, Math.max(1.25, w * 0.2)) : 0;
    const stairD = hasStairs ? Math.min(4.2, Math.max(2.3, d * 0.36)) : 0;
    const stairMinX = -halfW + wallThick + 0.15;
    const stairMaxX = stairMinX + stairW;
    const stairMinZ = -halfD + wallThick + 0.25;
    const stairMaxZ = stairMinZ + stairD;

    const cabW = hasLift ? Math.min(2.1, Math.max(1.55, w * 0.16)) : 0;
    const cabD = hasLift ? Math.min(2.1, Math.max(1.55, d * 0.18)) : 0;
    const liftMaxX = halfW - wallThick - 0.25;
    const liftMinX = liftMaxX - cabW;
    const liftMinZ = -halfD + wallThick + 0.25;
    const liftMaxZ = liftMinZ + cabD;
    const liftCenterX = (liftMinX + liftMaxX) * 0.5;
    const liftCenterZ = (liftMinZ + liftMaxZ) * 0.5;

    let liftState: LiftSystemState | null = null;
    if (hasLift) {
      const cabGroup = new THREE.Group();
      cabGroup.position.set(liftCenterX, 0.08, liftCenterZ);
      const cabFrameMat = steelMat;
      const cabFloorMesh = new THREE.Mesh(this.unitBox, getMat('cab_floor', 0xcbd5e1, 0.5, 0.2));
      cabFloorMesh.scale.set(cabW - 0.08, 0.1, cabD - 0.08);
      cabFloorMesh.position.set(0, -0.04, 0);
      const cabCeil = new THREE.Mesh(this.unitBox, glowMat);
      cabCeil.scale.set(cabW - 0.08, 0.08, cabD - 0.08);
      cabCeil.position.set(0, 2.55, 0);
      const cabBack = new THREE.Mesh(this.unitBox, trimMat);
      cabBack.scale.set(cabW - 0.08, 2.5, 0.08);
      cabBack.position.set(0, 1.25, -cabD * 0.48);
      const cabSideL = new THREE.Mesh(this.unitBox, cabFrameMat);
      cabSideL.scale.set(0.08, 2.5, cabD - 0.08);
      cabSideL.position.set(-cabW * 0.48, 1.25, 0);
      const cabSideR = new THREE.Mesh(this.unitBox, cabFrameMat);
      cabSideR.scale.set(0.08, 2.5, cabD - 0.08);
      cabSideR.position.set(cabW * 0.48, 1.25, 0);
      const closedDoorW = cabW * 0.44;
      const cabDoorL = new THREE.Mesh(this.unitBox, cabFrameMat);
      cabDoorL.scale.set(closedDoorW, 2.32, 0.06);
      cabDoorL.position.set(-closedDoorW * 0.52, 1.18, cabD * 0.48);
      const cabDoorR = new THREE.Mesh(this.unitBox, cabFrameMat);
      cabDoorR.scale.set(closedDoorW, 2.32, 0.06);
      cabDoorR.position.set(closedDoorW * 0.52, 1.18, cabD * 0.48);
      cabGroup.add(cabFloorMesh, cabCeil, cabBack, cabSideL, cabSideR, cabDoorL, cabDoorR);
      buildingGroup.add(cabGroup);

      liftState = {
        hasLift: true,
        liftX: liftCenterX,
        liftZ: liftCenterZ,
        cabW,
        cabD,
        cabFloor: 1,
        targetFloor: 1,
        cabY: 0.08,
        state: 'idle',
        doorOpen: 0,
        doorTimer: 0,
        cabGroup,
        cabDoorL,
        cabDoorR,
        shaftDoors: [],
      };
    }

    // Build each floor cleanly: slabs + exterior walls + interior partitions + seeded rooms + stairs + lift shaft doors
    for (let f = 1; f <= walkableFloors; f++) {
      const fBaseY = (f - 1) * FLOOR_HEIGHT + 0.08;
      const fTopY = f * FLOOR_HEIGHT + 0.08;
      const fSeed = hashSeed(`${slot.id}_f${f}`, seedBase, f * 2654435761);
      const rng = makePrng(fSeed);
      const pal = FLOOR_PALETTES[(fSeed + f) % FLOOR_PALETTES.length];
      const floorTileMat = getMat(`floor_${f}`, pal.floorHex, 0.65, 0.08);
      const innerWallMat = getMat(`iwall_${f}`, pal.wallHex, 0.78, 0.03);
      const clothMat = getMat(`cloth_${f}`, pal.clothHex, 0.85, 0.02);

      // 1) Floor slab (leave clean stairwell & lift cutouts on upper floors f >= 2!)
      const slabList = floorSlabs.get(f)!;
      if (f === 1 || (!hasStairs && !hasLift)) {
        addStaticBox(w - 0.16, 0.1, d - 0.16, 0, fBaseY - 0.05, 0, floorTileMat);
        slabList.push({ minX: -halfW + 0.1, maxX: halfW - 0.1, minZ: -halfD + 0.1, maxZ: halfD - 0.1, y: fBaseY });
      } else {
        const cutMaxZ = Math.max(hasStairs ? stairMaxZ : -halfD, hasLift ? liftMaxZ : -halfD);
        // Front full-width slab section
        if (halfD - 0.15 > cutMaxZ + 0.05) {
          const zLen = halfD - 0.1 - cutMaxZ;
          const zMid = (halfD - 0.1 + cutMaxZ) * 0.5;
          addStaticBox(w - 0.2, 0.12, zLen, 0, fBaseY - 0.06, zMid, floorTileMat);
          slabList.push({ minX: -halfW + 0.1, maxX: halfW - 0.1, minZ: cutMaxZ, maxZ: halfD - 0.1, y: fBaseY });
        }
        // Middle slab between stairwell & lift shaft
        const midLeft = hasStairs ? stairMaxX : -halfW + 0.1;
        const midRight = hasLift ? liftMinX : halfW - 0.1;
        if (midRight - midLeft > 0.3 && cutMaxZ > -halfD + 0.2) {
          const mxLen = midRight - midLeft;
          const mxMid = (midLeft + midRight) * 0.5;
          const mzLen = cutMaxZ - (-halfD + 0.1);
          const mzMid = (-halfD + 0.1 + cutMaxZ) * 0.5;
          addStaticBox(mxLen, 0.12, mzLen, mxMid, fBaseY - 0.06, mzMid, floorTileMat);
          slabList.push({ minX: midLeft, maxX: midRight, minZ: -halfD + 0.1, maxZ: cutMaxZ, y: fBaseY });
        }
        // Back stub in case stairwell doesn't reach liftMaxZ
        if (hasLift && !hasStairs) {
          // covered by midLeft = -halfW+0.1
        } else if (hasStairs && stairMaxZ < cutMaxZ - 0.2) {
          const szLen = cutMaxZ - stairMaxZ;
          const szMid = (stairMaxZ + cutMaxZ) * 0.5;
          addStaticBox(stairW + 0.2, 0.12, szLen, (stairMinX + stairMaxX) * 0.5, fBaseY - 0.06, szMid, floorTileMat);
          slabList.push({ minX: stairMinX, maxX: stairMaxX, minZ: stairMaxZ, maxZ: cutMaxZ, y: fBaseY });
        }
      }

      // 2) Exterior Shell Walls for this floor
      const wallMidY = fBaseY + FLOOR_HEIGHT * 0.5;
      // Back wall
      addStaticBox(w, FLOOR_HEIGHT, wallThick, 0, wallMidY, -halfD + wallThick * 0.5, extWallMat);
      pushWorldObb(f, 0, -halfD + wallThick * 0.5, halfW, wallThick * 0.5);
      // Side walls (split vertically around horizontal window glass band on f >= 1)
      for (const side of [-1, 1]) {
        const wx = side * (halfW - wallThick * 0.5);
        addStaticBox(wallThick, 1.0, d, wx, fBaseY + 0.5, 0, extWallMat);
        addStaticBox(wallThick, 1.15, d, wx, fBaseY + FLOOR_HEIGHT - 0.575, 0, extWallMat);
        addStaticBox(wallThick * 0.35, FLOOR_HEIGHT - 2.15, d * 0.86, wx, fBaseY + 1.0 + (FLOOR_HEIGHT - 2.15) * 0.5, 0, glassMat);
        addStaticBox(wallThick, FLOOR_HEIGHT - 2.15, d * 0.07, wx, wallMidY, -halfD + d * 0.035, extWallMat);
        addStaticBox(wallThick, FLOOR_HEIGHT - 2.15, d * 0.07, wx, wallMidY, halfD - d * 0.035, extWallMat);
        pushWorldObb(f, wx, 0, wallThick * 0.5, halfD);
      }

      // Front wall (+Z): Ground floor leaves genuine walk-in doorway opening!
      const fz = halfD - wallThick * 0.5;
      if (f === 1) {
        const wingW = (w - openW) * 0.5;
        if (wingW > 0.1) {
          const lxLeft = -halfW + wingW * 0.5;
          const lxRight = halfW - wingW * 0.5;
          addStaticBox(wingW, FLOOR_HEIGHT, wallThick, lxLeft, wallMidY, fz, extWallMat);
          addStaticBox(wingW, FLOOR_HEIGHT, wallThick, lxRight, wallMidY, fz, extWallMat);
          pushWorldObb(f, lxLeft, fz, wingW * 0.5, wallThick * 0.5);
          pushWorldObb(f, lxRight, fz, wingW * 0.5, wallThick * 0.5);
        }
        // Header lintel above doorway
        const lintelH = FLOOR_HEIGHT - openH;
        if (lintelH > 0.05) {
          addStaticBox(openW + 0.1, lintelH, wallThick, 0, fBaseY + openH + lintelH * 0.5, fz, trimMat);
        }
      } else {
        // Upper floor front wall with glass window strip
        addStaticBox(w, 1.0, wallThick, 0, fBaseY + 0.5, fz, extWallMat);
        addStaticBox(w, 1.15, wallThick, 0, fBaseY + FLOOR_HEIGHT - 0.575, fz, extWallMat);
        addStaticBox(w * 0.84, FLOOR_HEIGHT - 2.15, wallThick * 0.35, 0, fBaseY + 1.0 + (FLOOR_HEIGHT - 2.15) * 0.5, fz, glassMat);
        addStaticBox(w * 0.08, FLOOR_HEIGHT - 2.15, wallThick, -halfW + w * 0.04, wallMidY, fz, extWallMat);
        addStaticBox(w * 0.08, FLOOR_HEIGHT - 2.15, wallThick, halfW - w * 0.04, wallMidY, fz, extWallMat);
        pushWorldObb(f, 0, fz, halfW, wallThick * 0.5);
      }

      // Warm ceiling light strip
      addStaticBox(Math.min(2.6, w * 0.32), 0.08, Math.min(0.6, d * 0.12), 0, fTopY - 0.12, 0.3, glowMat);

      // 3) Staircase flight from floor f to floor f + 1 (walking toward -Z climbs up cleanly!)
      if (hasStairs && f < walkableFloors) {
        const steps = 14;
        const stepH = FLOOR_HEIGHT / steps;
        const stepD = stairD / steps;
        for (let sIdx = 0; sIdx < steps; sIdx++) {
          const sy = fBaseY + (sIdx + 0.5) * stepH;
          const sz = stairMaxZ - (sIdx + 0.5) * stepD;
          addStaticBox(stairW - 0.1, stepH, stepD + 0.04, (stairMinX + stairMaxX) * 0.5, sy, sz, stairMat);
        }
        // Inner handrail beside stairwell
        addStaticBox(0.08, 0.9, stairD, stairMaxX + 0.05, fBaseY + FLOOR_HEIGHT * 0.5, (stairMinZ + stairMaxZ) * 0.5, steelMat);
        pushWorldObb(f, stairMaxX + 0.05, (stairMinZ + stairMaxZ) * 0.5, 0.08, stairD * 0.5);

        stairRamps.push({
          minX: stairMinX - 0.12,
          maxX: stairMaxX + 0.12,
          minZ: stairMinZ - 0.25,
          maxZ: stairMaxZ + 0.25,
          yStart: fBaseY,
          yEnd: fTopY,
          zFrom: stairMaxZ,
          zTo: stairMinZ,
        });
      }

      // 4) Lift Shaft surround & exterior sliding doors on this floor
      if (liftState) {
        // Side wall of shaft facing left (with solid OBB)
        addStaticBox(0.16, FLOOR_HEIGHT, cabD, liftMinX - 0.08, wallMidY, liftCenterZ, trimMat);
        pushWorldObb(f, liftMinX - 0.08, liftCenterZ, 0.1, cabD * 0.5);
        // Header lintel above lift door
        addStaticBox(cabW + 0.16, FLOOR_HEIGHT - 2.38, 0.18, liftCenterX, fBaseY + 2.38 + (FLOOR_HEIGHT - 2.38) * 0.5, liftMaxZ, trimMat);
        // Glowing Lift Call Panel beside shaft door
        addStaticBox(0.24, 0.38, 0.08, liftMinX - 0.26, fBaseY + 1.32, liftMaxZ + 0.12, glowMat);

        const closedDoorW = cabW * 0.44;
        const doorL = track(new THREE.Mesh(this.unitBox, steelMat));
        doorL.scale.set(closedDoorW, 2.36, 0.08);
        doorL.position.set(liftCenterX - closedDoorW * 0.52, fBaseY + 1.18, liftMaxZ);
        const doorR = track(new THREE.Mesh(this.unitBox, steelMat));
        doorR.scale.set(closedDoorW, 2.36, 0.08);
        doorR.position.set(liftCenterX + closedDoorW * 0.52, fBaseY + 1.18, liftMaxZ);
        buildingGroup.add(doorL, doorR);

        const worldDoor = localToWorldXZ(slot, liftCenterX, liftMaxZ);
        liftState.shaftDoors.push({
          floor: f,
          doorL,
          doorR,
          closedObb: {
            cx: worldDoor.x,
            cz: worldDoor.z,
            halfW: cabW * 0.5,
            halfD: 0.16,
            yaw: slot.yaw,
          },
        });
      }

      // 5) Seeded Unique Interior Partition Walls & Furniture (never overlapping entry/stairs/lift!)
      const safeMinX = hasStairs ? Math.max(-halfW + wallThick + 0.6, stairMaxX + 0.6) : -halfW + wallThick + 0.5;
      const safeMaxX = hasLift ? Math.min(halfW - wallThick - 0.6, liftMinX - 0.6) : halfW - wallThick - 0.5;
      const safeSpanX = safeMaxX - safeMinX;

      if (w >= 9.5 && d >= 7.5 && safeSpanX >= 3.8 && slot.kind !== 'religious') {
        // Optional seeded room partition wall running Z-axis or X-axis with clear open doorway!
        const splitMode = Math.floor(rng() * 3);
        if (splitMode === 0 && safeSpanX >= 5.2) {
          const px = (safeMinX + safeMaxX) * 0.5 + (rng() - 0.5) * 1.4;
          const partD = d * 0.44;
          const pz = -halfD + wallThick + partD * 0.5;
          addStaticBox(0.22, FLOOR_HEIGHT - 0.15, partD, px, wallMidY, pz, innerWallMat);
          pushWorldObb(f, px, pz, 0.12, partD * 0.5);
        } else if (splitMode === 1 && d >= 9.5) {
          const pz = (rng() - 0.5) * 1.6;
          const partW = Math.min(safeSpanX * 0.62, w * 0.34);
          const sideSign = rng() > 0.5 ? 1 : -1;
          const px = sideSign > 0 ? safeMaxX - partW * 0.5 : safeMinX + partW * 0.5;
          addStaticBox(partW, FLOOR_HEIGHT - 0.15, 0.22, px, wallMidY, pz, innerWallMat);
          pushWorldObb(f, px, pz, partW * 0.5, 0.12);
        }
      }

      // Furnish rooms based on building kind & floor index
      const cxRoom = (safeMinX + safeMaxX) * 0.5;
      const roomZ = rng() > 0.5 ? -0.4 : 0.6;
      const addFurnitureBlock = (fw: number, fh: number, fd: number, lx: number, lz: number, mat: THREE.Material) => {
        if (lx - fw * 0.5 < -halfW + wallThick + 0.2 || lx + fw * 0.5 > halfW - wallThick - 0.2) return;
        if (lz - fd * 0.5 < -halfD + wallThick + 0.2 || lz + fd * 0.5 > halfD - wallThick - 0.2) return;
        // Keep central doorway corridor & stair/lift clearances unobstructed
        if (Math.abs(lx) < openW * 0.7 && lz > halfD - 2.6) return;
        if (hasStairs && lx < stairMaxX + 0.9 && lz < stairMaxZ + 1.0) return;
        if (hasLift && lx > liftMinX - 0.9 && lz < liftMaxZ + 1.0) return;

        addStaticBox(fw, fh, fd, lx, fBaseY + fh * 0.5, lz, mat);
        pushWorldObb(f, lx, lz, fw * 0.5, fd * 0.5);
      };

      const FOOD_CYCLE: Array<'apple' | 'bread' | 'chai' | 'milk' | 'water'> = ['apple', 'bread', 'chai', 'milk', 'water'];
      const addFloorFood = (lx: number, surfaceH: number, lz: number, seedShift: number) => {
        const wp = localToWorldXZ(slot, lx, lz);
        foodSpawns.push({
          buildingId: slot.id,
          templateId: FOOD_CYCLE[(fSeed + seedShift) % FOOD_CYCLE.length],
          wx: wp.x,
          wy: fBaseY + surfaceH + 0.04,
          wz: wp.z,
          yaw: slot.yaw,
        });
      };

      const addPottedPlant = (lx: number, lz: number) => {
        if (Math.abs(lx) > halfW - wallThick - 0.35 || Math.abs(lz) > halfD - wallThick - 0.35) return;
        if (Math.abs(lx) < openW * 0.75 && lz > halfD - 2.4) return;
        addStaticBox(0.38, 0.42, 0.38, lx, fBaseY + 0.21, lz, potMat);
        addStaticBox(0.54, 0.55, 0.54, lx, fBaseY + 0.68, lz, leafMat);
      };

      const themeRoll = (fSeed + f * 7) % 4;
      if (slot.kind === 'religious') {
        // Grand Prayer Hall: carpet runner + raised altar platform + wall fans & planters
        addStaticBox(Math.min(w * 0.4, 4.2), 0.04, d * 0.7, 0, fBaseY + 0.02, 0, clothMat);
        addFurnitureBlock(Math.min(w * 0.45, 5.2), 0.75, 2.2, 0, -halfD + 2.2, trimMat);
        addFloorFood(0, 0.76, -halfD + 2.2, f);
      } else if (slot.kind === 'hospital') {
        if (f === 1) {
          addFurnitureBlock(Math.min(3.4, safeSpanX * 0.5), 1.05, 1.0, cxRoom, -0.5, trimMat);
          addFurnitureBlock(2.2, 0.5, 0.75, cxRoom - Math.min(2.8, w * 0.22), 1.8, clothMat);
          addFloorFood(cxRoom, 1.06, -0.5, f + 1);
        } else {
          // Ward beds + bedside nutrition tables + wall TV
          const bxL = Math.max(safeMinX + 1.0, -w * 0.22);
          const bxR = Math.min(safeMaxX - 1.0, w * 0.22);
          addFurnitureBlock(1.4, 0.65, 2.2, bxL, -0.8, whiteMat);
          addFurnitureBlock(1.4, 0.65, 2.2, bxR, -0.8, whiteMat);
          addFurnitureBlock(0.55, 0.62, 0.55, cxRoom, -1.2, woodMat);
          addFloorFood(cxRoom, 0.64, -1.2, f + 2);
        }
      } else if (slot.kind === 'school' || slot.kind === 'library') {
        if (slot.kind === 'library' || themeRoll === 1) {
          // Tall bookshelves + study table + stacked colorful books + dustbin
          addFurnitureBlock(2.2, 2.1, 0.6, cxRoom, -halfD + 1.8, woodMat);
          addStaticBox(0.7, 0.24, 0.35, cxRoom - 0.5, fBaseY + 1.25, -halfD + 1.8, bookRedMat);
          addStaticBox(0.7, 0.24, 0.35, cxRoom + 0.5, fBaseY + 1.25, -halfD + 1.8, bookBlueMat);
          addFurnitureBlock(2.4, 0.78, 1.1, cxRoom, 0.4, woodMat);
          addStaticBox(0.32, 0.42, 0.32, cxRoom + 1.5, fBaseY + 0.21, 0.4, steelMat);
          addFloorFood(cxRoom - 0.4, 0.8, 0.4, f + 3);
        } else {
          // Classroom podium + student desks + wall blackboard/TV + books
          addFurnitureBlock(1.8, 1.05, 0.8, cxRoom, -halfD + 2.0, woodMat);
          addFurnitureBlock(1.6, 0.74, 0.7, cxRoom - Math.min(2.0, w * 0.16), 0.3, woodMat);
          addFurnitureBlock(1.6, 0.74, 0.7, cxRoom + Math.min(2.0, w * 0.16), 0.3, woodMat);
          addFloorFood(cxRoom, 1.06, -halfD + 2.0, f + 4);
        }
      } else if (slot.kind === 'house') {
        if (f === 1 && themeRoll % 2 === 0) {
          // Living room sofa + coffee table + dining/kitchen counter + TV
          addFurnitureBlock(Math.min(2.4, w * 0.42), 0.78, 0.95, cxRoom, roomZ - 0.6, clothMat);
          addFurnitureBlock(1.2, 0.45, 0.75, cxRoom, roomZ + 0.65, woodMat);
          addFloorFood(cxRoom, 0.46, roomZ + 0.65, f + 1);
          addFloorFood(cxRoom + 0.35, 0.46, roomZ + 0.65, f + 3);
        } else {
          // Bedroom or study with desk, books, lamp & snacks
          const deskX = Math.max(safeMinX + 0.9, cxRoom - 1.1);
          addFurnitureBlock(Math.min(2.1, w * 0.38), 0.65, 2.0, Math.min(safeMaxX - 1.2, cxRoom + 0.6), -0.5, clothMat);
          addFurnitureBlock(1.3, 0.76, 0.7, deskX, 0.8, woodMat);
          addStaticBox(0.18, 0.34, 0.18, deskX + 0.42, fBaseY + 0.94, 0.8, glowMat);
          addFloorFood(deskX - 0.25, 0.78, 0.8, f + 2);
        }
      } else {
        // Office / Civic / Commercial / Sports: Desk, Sofa, Bookshelf, Dustbin, Pantry snack counter
        if (themeRoll === 0) {
          addFurnitureBlock(Math.min(3.2, safeSpanX * 0.55), 0.82, 1.25, cxRoom, 0.2, woodMat);
          addStaticBox(0.5, 0.22, 0.32, cxRoom - 0.7, fBaseY + 0.93, 0.2, bookBlueMat);
          addStaticBox(0.32, 0.42, 0.32, cxRoom + 1.85, fBaseY + 0.21, 0.2, steelMat);
          addFloorFood(cxRoom + 0.5, 0.84, 0.2, f + 1);
        } else if (themeRoll === 1) {
          addFurnitureBlock(2.4, 0.75, 0.9, cxRoom - 1.0, 0.4, clothMat);
          addFurnitureBlock(1.1, 0.45, 0.8, cxRoom + 1.2, 0.4, glassMat);
          addFloorFood(cxRoom + 1.2, 0.47, 0.4, f + 2);
        } else if (themeRoll === 2) {
          addFurnitureBlock(Math.min(3.6, safeSpanX * 0.6), 0.95, 0.9, cxRoom, -0.8, trimMat);
          addFloorFood(cxRoom - 0.6, 0.97, -0.8, f + 3);
        } else {
          addFurnitureBlock(2.2, 1.8, 0.55, cxRoom, -halfD + 1.8, steelMat);
          addFurnitureBlock(1.8, 0.76, 0.95, cxRoom, 0.6, woodMat);
          addFloorFood(cxRoom, 0.78, 0.6, f + 4);
        }
      }

      // Universal Rich Floor Details: Ceiling Fan (animated), Split AC, Wall Clock, Curtains, Wall TV, Potted Plants
      const fanPivot = new THREE.Group();
      fanPivot.position.set(cxRoom, fTopY - 0.26, 0.25);
      const fanRod = track(new THREE.Mesh(this.unitBox, steelMat));
      fanRod.scale.set(0.08, 0.26, 0.08);
      fanRod.position.set(0, 0.12, 0);
      const fanHub = track(new THREE.Mesh(this.unitBox, fanMat));
      fanHub.scale.set(0.28, 0.1, 0.28);
      fanPivot.add(fanRod, fanHub);
      for (let bi = 0; bi < 3; bi++) {
        const blade = track(new THREE.Mesh(this.unitBox, fanMat));
        blade.scale.set(0.18, 0.03, 1.05);
        const ang = (bi * Math.PI * 2) / 3;
        blade.position.set(Math.sin(ang) * 0.56, 0, Math.cos(ang) * 0.56);
        blade.rotation.y = ang;
        fanPivot.add(blade);
      }
      buildingGroup.add(fanPivot);
      ceilingFans.push(fanPivot);

      // Wall AC Unit + Wall Clock + Wall-mounted Flat TV on interior back wall clear of lift/stairs
      const acX = Math.max(safeMinX + 0.8, Math.min(safeMaxX - 0.8, cxRoom));
      const backWallZ = -halfD + wallThick + 0.18;
      addStaticBox(1.35, 0.34, 0.26, acX, fBaseY + 2.72, backWallZ, whiteMat);
      addStaticBox(0.46, 0.46, 0.08, acX + (acX > 0 ? -1.4 : 1.4), fBaseY + 2.32, backWallZ, whiteMat);
      if (safeSpanX >= 4.2) {
        addStaticBox(1.65, 0.95, 0.08, acX, fBaseY + 1.72, backWallZ, tvScreenMat);
      }
      // Curtains flanking side window strips + indoor potted plant in front corner
      addStaticBox(0.14, 1.55, 0.55, -halfW + wallThick + 0.12, fBaseY + 1.75, -0.8, clothMat);
      addStaticBox(0.14, 1.55, 0.55, halfW - wallThick - 0.12, fBaseY + 1.75, 0.8, clothMat);
      addPottedPlant(halfW - wallThick - 0.55, halfD - wallThick - 0.65);
      addPottedPlant(-halfW + wallThick + 0.55, halfD - wallThick - 0.65);
    }

    // 6) Roof cap slab sealing top floor cleanly
    const roofY = walkableFloors * FLOOR_HEIGHT + 0.08;
    addStaticBox(w + 0.6, 0.45, d + 0.6, 0, roofY + 0.22, 0, roofMat);

    // Batch all static interior geometry into ~8-24 draw calls cleanly!
    const mergedGeos = mergeStaticByMaterial(staticGroup, {
      sectorSize: 128,
      shadowRadiusThreshold: 2.0,
      namePrefix: `int_${slot.id}`,
    });
    for (let i = 0; i < mergedGeos.length; i++) {
      disposables.push(mergedGeos[i]);
    }

    return {
      slot,
      group: buildingGroup,
      walkableFloors,
      floorObbs,
      floorSlabs,
      stairRamps,
      lift: liftState,
      ceilingFans,
      foodSpawns,
      disposables,
    };
  }
}

export function resolveWithBypass(
  x: number,
  z: number,
  radius: number,
  boxes: AABB[],
  bypassed: Set<AABB>,
  scratch: AABB[],
): { x: number; z: number; hit: boolean; nx: number; nz: number } {
  scratch.length = 0;
  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b && !bypassed.has(b)) scratch.push(b);
  }
  return resolveCircleVsAabbs(x, z, radius, scratch);
}
