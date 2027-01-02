import { AABB, hasLineOfSight, Vec2 } from './physics/deterministicPhysics';

export type EntityId = number;

export interface TransformComponent {
  x: number;
  z: number;
  yaw: number;
}

export interface VendorComponent {
  id: string;
  name: string;
  item: string;
  x: number;
  z: number;
  inventory: number;
  maxInventory: number;
  basePrice: number;
  currentPrice: number;
  perishRatePerSec: number;
  demandFactor: number;
  restockTimer: number;
  restockInterval: number;
  totalSales: number;
}

export type ShopperState = 'IDLE' | 'WALK_TO_VENDOR' | 'BUYING' | 'RETURN_HOME';

export interface ShopperComponent {
  homeX: number;
  homeZ: number;
  targetVendorId: EntityId | null;
  state: ShopperState;
  stateTimer: number;
  speed: number;
  path: Vec2[];
  pathIndex: number;
  budget: number;
}

export type SignalPhase = 'GREEN' | 'YELLOW' | 'RED';

export interface TrafficSignalComponent {
  id: string;
  x: number;
  z: number;
  /** Which road axis currently receives GREEN/YELLOW */
  activeAxis: 'x' | 'z';
  phase: SignalPhase;
  timer: number;
  greenDuration: number;
  yellowDuration: number;
  /** Stop-line half-distance before intersection center */
  stopLineOffset: number;
  /** Approach detection half-width perpendicular to travel */
  laneHalfWidth: number;
}

export type PoliceAiState = 'PATROL' | 'ALERT' | 'CHASE';

export interface PoliceUnitComponent {
  id: string;
  state: PoliceAiState;
  patrolPoints: Vec2[];
  patrolIndex: number;
  speedPatrol: number;
  speedChase: number;
  detectionRange: number;
  losRange: number;
  hasLos: boolean;
  lastSeenX: number;
  lastSeenZ: number;
  alertTimer: number;
  targetX: number;
  targetZ: number;
}

export interface CivicIncident {
  x: number;
  z: number;
  severity: number;
  timestamp: number;
}

export interface NavGridConfig {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cellSize: number;
}

interface AStarNode {
  gx: number;
  gz: number;
  g: number;
  f: number;
  key: number;
}

/**
 * Deterministic 2D A* pathfinder operating over static building AABB obstacles.
 * Uses 8-directional neighbor expansion with diagonal corner-cutting prevention.
 */
export function findPathAStar(
  startX: number,
  startZ: number,
  goalX: number,
  goalZ: number,
  obstacles: AABB[],
  cfg: NavGridConfig,
  maxIterations = 240,
): Vec2[] {
  const cols = Math.max(1, Math.floor((cfg.maxX - cfg.minX) / cfg.cellSize));
  const rows = Math.max(1, Math.floor((cfg.maxZ - cfg.minZ) / cfg.cellSize));

  const toGx = (x: number) => Math.max(0, Math.min(cols - 1, Math.floor((x - cfg.minX) / cfg.cellSize)));
  const toGz = (z: number) => Math.max(0, Math.min(rows - 1, Math.floor((z - cfg.minZ) / cfg.cellSize)));
  const toWx = (gx: number) => cfg.minX + (gx + 0.5) * cfg.cellSize;
  const toWz = (gz: number) => cfg.minZ + (gz + 0.5) * cfg.cellSize;
  const encode = (gx: number, gz: number) => gz * cols + gx;

  const sGx = toGx(startX);
  const sGz = toGz(startZ);
  const gGx = toGx(goalX);
  const gGz = toGz(goalZ);
  const startKey = encode(sGx, sGz);
  const goalKey = encode(gGx, gGz);

  if (startKey === goalKey) return [{ x: goalX, z: goalZ }];

  const blockedCache = new Map<number, boolean>();
  const isBlocked = (gx: number, gz: number): boolean => {
    if (gx === sGx && gz === sGz) return false;
    if (gx === gGx && gz === gGz) return false;
    const key = encode(gx, gz);
    const cached = blockedCache.get(key);
    if (cached !== undefined) return cached;
    const wx = toWx(gx);
    const wz = toWz(gz);
    const pad = cfg.cellSize * 0.42;
    let blocked = false;
    for (let i = 0; i < obstacles.length; i++) {
      const b = obstacles[i];
      if (wx + pad > b.minX && wx - pad < b.maxX && wz + pad > b.minZ && wz - pad < b.maxZ) {
        blocked = true;
        break;
      }
    }
    blockedCache.set(key, blocked);
    return blocked;
  };

  const heuristic = (gx: number, gz: number) => Math.hypot(gGx - gx, gGz - gz);

  const open: AStarNode[] = [{ gx: sGx, gz: sGz, g: 0, f: heuristic(sGx, sGz), key: startKey }];
  const gScore = new Map<number, number>([[startKey, 0]]);
  const cameFrom = new Map<number, number>();
  const closed = new Set<number>();

  let bestNode = open[0];
  let bestH = heuristic(sGx, sGz);

  const dirs: ReadonlyArray<[number, number, number]> = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.4142],
    [-1, 1, 1.4142],
    [1, -1, 1.4142],
    [-1, -1, 1.4142],
  ];

  let iter = 0;
  while (open.length > 0 && iter < maxIterations) {
    iter++;
    let bestIdx = 0;
    for (let i = 1; i < open.length; i++) {
      if (open[i].f < open[bestIdx].f) bestIdx = i;
    }
    const current = open.splice(bestIdx, 1)[0];

    if (current.key === goalKey) {
      bestNode = current;
      break;
    }

    if (closed.has(current.key)) continue;
    closed.add(current.key);

    const hCurr = heuristic(current.gx, current.gz);
    if (hCurr < bestH) {
      bestH = hCurr;
      bestNode = current;
    }

    for (let d = 0; d < dirs.length; d++) {
      const [dx, dz, cost] = dirs[d];
      const ngx = current.gx + dx;
      const ngz = current.gz + dz;
      if (ngx < 0 || ngx >= cols || ngz < 0 || ngz >= rows) continue;
      if (isBlocked(ngx, ngz)) continue;
      // Prevent diagonal corner clipping
      if (dx !== 0 && dz !== 0 && (isBlocked(current.gx + dx, current.gz) || isBlocked(current.gx, current.gz + dz))) {
        continue;
      }

      const nKey = encode(ngx, ngz);
      if (closed.has(nKey)) continue;

      const tentativeG = current.g + cost;
      const prevG = gScore.get(nKey);
      if (prevG === undefined || tentativeG < prevG) {
        cameFrom.set(nKey, current.key);
        gScore.set(nKey, tentativeG);
        open.push({
          gx: ngx,
          gz: ngz,
          g: tentativeG,
          f: tentativeG + heuristic(ngx, ngz),
          key: nKey,
        });
      }
    }
  }

  const path: Vec2[] = [];
  let cursor: number | undefined = bestNode.key;
  let pathSteps = 0;
  const visited = new Set<number>();
  while (cursor !== undefined && cursor !== startKey && pathSteps++ < 512 && !visited.has(cursor)) {
    visited.add(cursor);
    const gz = Math.floor(cursor / cols);
    const gx = cursor % cols;
    path.push({ x: toWx(gx), z: toWz(gz) });
    cursor = cameFrom.get(cursor);
  }
  path.reverse();
  if (path.length === 0) {
    path.push({ x: goalX, z: goalZ });
  }
  return path;
}

/**
 * Clean Entity-Component-System (ECS) coordinator for:
 *  1) Supply-and-demand micro-economy (inventory, perishable decay, dynamic pricing)
 *  2) A* pathfinding NPC shopper agents
 *  3) Rule-based traffic signal state machines (GREEN -> YELLOW -> RED)
 *  4) Law enforcement AI state machine (PATROL -> ALERT -> CHASE) with LOS raycasting
 */
export class WorldSystemsEcs {
  private nextEntityId: EntityId = 1;
  private simTime = 0;

  public readonly transforms = new Map<EntityId, TransformComponent>();
  public readonly vendors = new Map<EntityId, VendorComponent>();
  public readonly shoppers = new Map<EntityId, ShopperComponent>();
  public readonly trafficSignals = new Map<EntityId, TrafficSignalComponent>();
  public readonly policeUnits = new Map<EntityId, PoliceUnitComponent>();
  private recentIncidents: CivicIncident[] = [];
  private navCfg: NavGridConfig = { minX: -260, maxX: 260, minZ: -200, maxZ: 200, cellSize: 4 };

  public createEntity(): EntityId {
    return this.nextEntityId++;
  }

  public clear(): void {
    this.nextEntityId = 1;
    this.simTime = 0;
    this.transforms.clear();
    this.vendors.clear();
    this.shoppers.clear();
    this.trafficSignals.clear();
    this.policeUnits.clear();
    this.recentIncidents = [];
  }

  /**
   * Seeds local market vendors, A* shoppers, avenue traffic signals,
   * and patrolling law enforcement units around the active city hub.
   */
  public seedCitySystems(centerX = 0): void {
    this.clear();
    this.navCfg = { minX: centerX - 280, maxX: centerX + 280, minZ: -220, maxZ: 220, cellSize: 4 };

    const vendorSpecs: Array<Omit<VendorComponent, 'currentPrice' | 'restockTimer' | 'totalSales'>> = [
      { id: 'veg_stall_1', name: 'Lal Chowk Sabzi Mandi', item: 'Fresh Vegetables', x: centerX - 38, z: 18, inventory: 48, maxInventory: 60, basePrice: 40, perishRatePerSec: 0.08, demandFactor: 1.05, restockInterval: 34 },
      { id: 'fruit_stall_1', name: 'Kashmiri Apple Cart', item: 'Red Apples', x: centerX + 28, z: 19, inventory: 42, maxInventory: 55, basePrice: 120, perishRatePerSec: 0.05, demandFactor: 1.12, restockInterval: 38 },
      { id: 'chai_tapri_1', name: 'Boulevard Chai Tapri', item: 'Masala Chai', x: centerX + 62, z: -17, inventory: 75, maxInventory: 90, basePrice: 15, perishRatePerSec: 0.14, demandFactor: 1.25, restockInterval: 26 },
      { id: 'kirana_1', name: 'Neighborhood Kirana', item: 'Daily Groceries', x: centerX - 78, z: -19, inventory: 80, maxInventory: 100, basePrice: 65, perishRatePerSec: 0.02, demandFactor: 0.96, restockInterval: 45 },
      { id: 'bakery_1', name: 'Dal Bakery & Bread', item: 'Fresh Kulcha', x: centerX + 98, z: 18, inventory: 38, maxInventory: 50, basePrice: 25, perishRatePerSec: 0.11, demandFactor: 1.08, restockInterval: 30 },
    ];

    const vendorIds: EntityId[] = [];
    for (const vs of vendorSpecs) {
      const id = this.createEntity();
      vendorIds.push(id);
      this.transforms.set(id, { x: vs.x, z: vs.z, yaw: 0 });
      this.vendors.set(id, {
        ...vs,
        currentPrice: vs.basePrice,
        restockTimer: vs.restockInterval,
        totalSales: 0,
      });
    }

    // Seed NPC shoppers routed via A* around building obstacles
    for (let i = 0; i < 10; i++) {
      const id = this.createEntity();
      const homeX = centerX + (i % 2 === 0 ? -1 : 1) * (35 + i * 11);
      const homeZ = i % 3 === 0 ? -24 : 24;
      this.transforms.set(id, { x: homeX, z: homeZ, yaw: 0 });
      this.shoppers.set(id, {
        homeX,
        homeZ,
        targetVendorId: vendorIds[i % vendorIds.length],
        state: 'IDLE',
        stateTimer: 1.0 + i * 0.7,
        speed: 2.2 + (i % 3) * 0.35,
        path: [],
        pathIndex: 0,
        budget: 400 + (i % 4) * 150,
      });
    }

    // Seed intersection traffic signals along the main boulevard
    const signalCoords: Array<{ id: string; x: number; z: number; phaseOffset: number }> = [
      { id: 'sig_lal_chowk', x: centerX, z: 0, phaseOffset: 0 },
      { id: 'sig_east_gate', x: centerX + 120, z: 0, phaseOffset: 6 },
      { id: 'sig_west_market', x: centerX - 120, z: 0, phaseOffset: 10 },
      { id: 'sig_residency', x: centerX + 240, z: 0, phaseOffset: 4 },
    ];
    for (const sc of signalCoords) {
      const id = this.createEntity();
      this.transforms.set(id, { x: sc.x, z: sc.z, yaw: 0 });
      this.trafficSignals.set(id, {
        id: sc.id,
        x: sc.x,
        z: sc.z,
        activeAxis: 'x',
        phase: 'GREEN',
        timer: 10.0 - (sc.phaseOffset % 9),
        greenDuration: 11.0,
        yellowDuration: 2.5,
        stopLineOffset: 9.5,
        laneHalfWidth: 8.5,
      });
    }

    // Seed patrolling law enforcement units (state machine: PATROL -> ALERT -> CHASE)
    const policeSpecs = [
      {
        id: 'police_unit_1',
        patrolPoints: [
          { x: centerX - 90, z: -14 },
          { x: centerX + 90, z: -14 },
          { x: centerX + 90, z: 14 },
          { x: centerX - 90, z: 14 },
        ],
      },
      {
        id: 'police_unit_2',
        patrolPoints: [
          { x: centerX + 160, z: 15 },
          { x: centerX + 260, z: 15 },
          { x: centerX + 260, z: -15 },
          { x: centerX + 160, z: -15 },
        ],
      },
    ];
    for (const ps of policeSpecs) {
      const id = this.createEntity();
      const start = ps.patrolPoints[0];
      this.transforms.set(id, { x: start.x, z: start.z, yaw: Math.PI / 2 });
      this.policeUnits.set(id, {
        id: ps.id,
        state: 'PATROL',
        patrolPoints: ps.patrolPoints,
        patrolIndex: 1,
        speedPatrol: 2.4,
        speedChase: 6.2,
        detectionRange: 52,
        losRange: 64,
        hasLos: false,
        lastSeenX: start.x,
        lastSeenZ: start.z,
        alertTimer: 0,
        targetX: ps.patrolPoints[1].x,
        targetZ: ps.patrolPoints[1].z,
      });
    }
  }

  public reportIncident(x: number, z: number, severity: number): void {
    this.recentIncidents.push({ x, z, severity, timestamp: this.simTime });
    if (this.recentIncidents.length > 24) {
      this.recentIncidents.shift();
    }
    // Immediately alert any nearby law enforcement units
    this.policeUnits.forEach((unit, id) => {
      const tf = this.transforms.get(id);
      if (!tf) return;
      const dist = Math.hypot(x - tf.x, z - tf.z);
      if (dist <= unit.detectionRange * 1.4 && severity >= 0.4) {
        unit.state = 'ALERT';
        unit.lastSeenX = x;
        unit.lastSeenZ = z;
        unit.targetX = x;
        unit.targetZ = z;
        unit.alertTimer = Math.max(unit.alertTimer, 10.0 + severity * 8.0);
      }
    });
  }

  public getActiveSignalAt(x: number, z: number, axis: 'x' | 'z', dir: 1 | -1): SignalPhase | null {
    let result: SignalPhase | null = null;
    this.trafficSignals.forEach((sig) => {
      if (axis === 'x') {
        if (Math.abs(z - sig.z) > sig.laneHalfWidth) return;
        const distToStop = (sig.x - dir * sig.stopLineOffset - x) * dir;
        if (distToStop >= 0 && distToStop <= 10.5) {
          result = sig.activeAxis === 'x' ? sig.phase : 'RED';
        }
      } else {
        if (Math.abs(x - sig.x) > sig.laneHalfWidth) return;
        const distToStop = (sig.z - dir * sig.stopLineOffset - z) * dir;
        if (distToStop >= 0 && distToStop <= 10.5) {
          result = sig.activeAxis === 'z' ? sig.phase : 'RED';
        }
      }
    });
    return result;
  }

  public shouldVehicleStopForSignal(x: number, z: number, axis: 'x' | 'z', dir: 1 | -1): boolean {
    const phase = this.getActiveSignalAt(x, z, axis, dir);
    return phase === 'RED' || phase === 'YELLOW';
  }

  public step(dt: number, playerX: number, playerZ: number, obstacles: AABB[]): void {
    this.simTime += dt;
    this.updateEconomy(dt);
    this.updateShoppers(dt, obstacles);
    this.updateTrafficSignals(dt);
    this.updatePoliceAi(dt, playerX, playerZ, obstacles);
  }

  private updateEconomy(dt: number): void {
    this.vendors.forEach((v) => {
      // Perishable decay over time
      if (v.inventory > 0) {
        v.inventory = Math.max(0, v.inventory - v.perishRatePerSec * dt);
      }

      // Periodic supply delivery restocks
      v.restockTimer -= dt;
      if (v.restockTimer <= 0) {
        v.restockTimer = v.restockInterval;
        const deficit = v.maxInventory - v.inventory;
        if (deficit > 1) {
          v.inventory = Math.min(v.maxInventory, v.inventory + deficit * 0.72);
          v.demandFactor = Math.max(0.82, v.demandFactor * 0.94);
        }
      }

      // Demand gently relaxes toward equilibrium (1.0)
      v.demandFactor += (1.0 - v.demandFactor) * Math.min(1, dt * 0.04);

      // Supply-and-demand dynamic pricing formula
      const supplyRatio = Math.max(0.16, v.inventory / Math.max(1, v.maxInventory));
      const multiplier = Math.max(0.7, Math.min(2.25, v.demandFactor / supplyRatio));
      v.currentPrice = Math.round(v.basePrice * multiplier * 100) / 100;
    });
  }

  private updateShoppers(dt: number, obstacles: AABB[]): void {
    const vendorIds = Array.from(this.vendors.keys());
    if (vendorIds.length === 0) return;

    this.shoppers.forEach((s, id) => {
      const tf = this.transforms.get(id);
      if (!tf) return;

      if (s.state === 'IDLE') {
        s.stateTimer -= dt;
        if (s.stateTimer <= 0) {
          const targetId = s.targetVendorId ?? vendorIds[id % vendorIds.length];
          const vendor = this.vendors.get(targetId);
          if (vendor) {
            s.targetVendorId = targetId;
            s.path = findPathAStar(tf.x, tf.z, vendor.x, vendor.z, obstacles, this.navCfg, 220);
            s.pathIndex = 0;
            s.state = 'WALK_TO_VENDOR';
          } else {
            s.stateTimer = 3.0;
          }
        }
        return;
      }

      if (s.state === 'BUYING') {
        s.stateTimer -= dt;
        if (s.stateTimer <= 0) {
          const vendor = s.targetVendorId !== null ? this.vendors.get(s.targetVendorId) : undefined;
          if (vendor && vendor.inventory >= 1 && s.budget >= vendor.currentPrice) {
            vendor.inventory -= 1;
            vendor.totalSales += 1;
            vendor.demandFactor = Math.min(1.9, vendor.demandFactor + 0.06);
            s.budget -= vendor.currentPrice;
          } else if (vendor) {
            // Unmet demand pushes price slightly higher
            vendor.demandFactor = Math.min(2.0, vendor.demandFactor + 0.03);
          }
          // Pick next vendor after returning home
          s.targetVendorId = vendorIds[(id + Math.floor(this.simTime * 0.13)) % vendorIds.length];
          s.path = findPathAStar(tf.x, tf.z, s.homeX, s.homeZ, obstacles, this.navCfg, 220);
          s.pathIndex = 0;
          s.state = 'RETURN_HOME';
        }
        return;
      }

      // Follow A* waypoints smoothly
      if (s.pathIndex >= s.path.length) {
        if (s.state === 'WALK_TO_VENDOR') {
          s.state = 'BUYING';
          s.stateTimer = 1.8;
        } else {
          s.state = 'IDLE';
          s.stateTimer = 2.6;
          // Replenish shopper pocket budget periodically
          if (s.budget < 80) s.budget = 450;
        }
        return;
      }

      const wp = s.path[s.pathIndex];
      const dx = wp.x - tf.x;
      const dz = wp.z - tf.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.75) {
        s.pathIndex += 1;
      } else {
        const step = Math.min(dist, s.speed * dt);
        tf.x += (dx / dist) * step;
        tf.z += (dz / dist) * step;
        tf.yaw = Math.atan2(dx, dz);
      }
    });
  }

  private updateTrafficSignals(dt: number): void {
    this.trafficSignals.forEach((sig) => {
      sig.timer -= dt;
      if (sig.timer > 0) return;

      if (sig.phase === 'GREEN') {
        sig.phase = 'YELLOW';
        sig.timer = sig.yellowDuration;
      } else if (sig.phase === 'YELLOW') {
        sig.phase = 'RED';
        sig.timer = 1.2; // short all-red clearance phase
      } else {
        sig.activeAxis = sig.activeAxis === 'x' ? 'z' : 'x';
        sig.phase = 'GREEN';
        sig.timer = sig.greenDuration;
      }
    });
  }

  private updatePoliceAi(dt: number, playerX: number, playerZ: number, obstacles: AABB[]): void {
    // Expire old civic incidents
    this.recentIncidents = this.recentIncidents.filter((inc) => this.simTime - inc.timestamp < 24);

    this.policeUnits.forEach((unit, id) => {
      const tf = this.transforms.get(id);
      if (!tf) return;

      const distToPlayer = Math.hypot(playerX - tf.x, playerZ - tf.z);
      unit.hasLos =
        distToPlayer <= unit.losRange &&
        hasLineOfSight(tf.x, tf.z, playerX, playerZ, obstacles);

      if (unit.state === 'ALERT') {
        unit.alertTimer -= dt;
        if (unit.hasLos && distToPlayer <= unit.detectionRange) {
          unit.state = 'CHASE';
          unit.lastSeenX = playerX;
          unit.lastSeenZ = playerZ;
          unit.alertTimer = 11.0;
        } else if (unit.alertTimer <= 0) {
          unit.state = 'PATROL';
        }
      } else if (unit.state === 'CHASE') {
        if (unit.hasLos) {
          unit.lastSeenX = playerX;
          unit.lastSeenZ = playerZ;
          unit.alertTimer = 11.0;
        } else {
          unit.alertTimer -= dt;
          if (unit.alertTimer <= 0) {
            unit.state = 'PATROL';
          } else if (unit.alertTimer < 5.0) {
            unit.state = 'ALERT';
          }
        }
      }

      let moveSpd = unit.speedPatrol;
      if (unit.state === 'PATROL') {
        const pt = unit.patrolPoints[unit.patrolIndex];
        unit.targetX = pt.x;
        unit.targetZ = pt.z;
        if (Math.hypot(pt.x - tf.x, pt.z - tf.z) < 2.0) {
          unit.patrolIndex = (unit.patrolIndex + 1) % unit.patrolPoints.length;
        }
      } else if (unit.state === 'ALERT') {
        unit.targetX = unit.lastSeenX;
        unit.targetZ = unit.lastSeenZ;
        moveSpd = unit.speedPatrol * 1.65;
      } else {
        unit.targetX = unit.lastSeenX;
        unit.targetZ = unit.lastSeenZ;
        moveSpd = unit.speedChase;
      }

      const dx = unit.targetX - tf.x;
      const dz = unit.targetZ - tf.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 2.4) {
        const step = Math.min(dist, moveSpd * dt);
        tf.x += (dx / dist) * step;
        tf.z += (dz / dist) * step;
        tf.yaw = Math.atan2(dx, dz);
      }
    });
  }
}
