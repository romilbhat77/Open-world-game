import RAPIER from '@dimforge/rapier3d-compat';
import {
  createVehicleDynamicsState,
  stepVehicleDynamics,
  VehicleDynamicsState,
} from './vehiclePhysics';
import type { VehicleKind } from '../types';

// Compact transferable Float32Array layout (zero JSON overhead)
export const HEADER_FLOATS = 8;
export const VEHICLE_STRIDE = 10; // x, y, z, qx, qy, qz, qw, wheelSpin, speed, yaw
export const CROWD_STRIDE = 4; // x, y, z, yaw

interface WorkerObstacleBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

interface WorkerVehicleInit {
  index: number;
  kind: VehicleKind;
  x: number;
  y: number;
  z: number;
  yaw: number;
  halfW: number;
  halfD: number;
  height: number;
  mass: number;
  wheelRadius: number;
  isActive: boolean;
}

interface WorkerVehicleState {
  index: number;
  kind: VehicleKind;
  body: RAPIER.RigidBody;
  collider: RAPIER.Collider;
  dynamics: VehicleDynamicsState;
  x: number;
  y: number;
  z: number;
  yaw: number;
  wheelSpin: number;
  wheelRadius: number;
  halfH: number;
  throttle: number;
  steer: number;
  boosting: boolean;
  altitudeM: number;
  surfaceGrip: number;
  damageRatio: number;
  isActive: boolean;
}

interface WorkerCrowdInit {
  index: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: number;
}

interface WorkerCrowdState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: number;
}

type InboundMessage =
  | { type: 'init'; bounds: { minX: number; maxX: number; minZ: number; maxZ: number }; lakes: WorkerObstacleBox[]; oceanStartZ: number }
  | { type: 'setObstacles'; boxes: WorkerObstacleBox[] }
  | { type: 'syncVehicles'; vehicles: WorkerVehicleInit[] }
  | { type: 'syncCrowd'; npcs: WorkerCrowdInit[] }
  | {
      type: 'stepInput';
      dt: number;
      playerX: number;
      playerY: number;
      playerZ: number;
      playerVx: number;
      playerVy: number;
      playerVz: number;
      activeVehicleIndex: number;
      throttle: number;
      steer: number;
      boosting: boolean;
      altitudeM: number;
      surfaceGrip: number;
      damageRatio: number;
      vehicleSyncX?: number;
      vehicleSyncY?: number;
      vehicleSyncZ?: number;
      vehicleSyncYaw?: number;
      vehicleSyncSpeed?: number;
    }
  | { type: 'returnBuffer'; buffer: ArrayBuffer }
  | { type: 'dispose' };

const FIXED_DT = 1 / 60;
let world: RAPIER.World | null = null;
let ready = false;
let stepCount = 0;
let simTime = 0;

let playerBody: RAPIER.RigidBody | null = null;
let playerCollider: RAPIER.Collider | null = null;
let obstacleColliders: RAPIER.Collider[] = [];
let obstacleBoxes: WorkerObstacleBox[] = [];
let vehicles: WorkerVehicleState[] = [];
let crowd: WorkerCrowdState[] = [];

// Pre-allocated ping-pong buffers to minimize GC pressure
let spareBuffer: Float32Array | null = null;
let worldBounds = { minX: -1200, maxX: 55000, minZ: -1180, maxZ: 1400 };
let activeVehicleIdx = -1;
let playerGrounded = true;

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

function safeQuat(qx: number, qy: number, qz: number, qw: number): { x: number; y: number; z: number; w: number } {
  const x = finiteOr(qx, 0);
  const y = finiteOr(qy, 0);
  const z = finiteOr(qz, 0);
  const w = finiteOr(qw, 1);
  const len = Math.hypot(x, y, z, w);
  if (!Number.isFinite(len) || len < 1e-5) {
    return { x: 0, y: 0, z: 0, w: 1 };
  }
  const inv = 1 / len;
  return { x: x * inv, y: y * inv, z: z * inv, w: w * inv };
}

function eulerYToQuat(yaw: number, pitch = 0, roll = 0): [number, number, number, number] {
  const cy = Math.cos(finiteOr(yaw, 0) * 0.5);
  const sy = Math.sin(finiteOr(yaw, 0) * 0.5);
  const cp = Math.cos(finiteOr(pitch, 0) * 0.5);
  const sp = Math.sin(finiteOr(pitch, 0) * 0.5);
  const cr = Math.cos(finiteOr(roll, 0) * 0.5);
  const sr = Math.sin(finiteOr(roll, 0) * 0.5);
  const q = safeQuat(
    sr * cp * cy - cr * sp * sy,
    cr * sp * cy + sr * cp * sy,
    cr * cp * sy - sr * sp * cy,
    cr * cp * cy + sr * sp * sy,
  );
  return [q.x, q.y, q.z, q.w];
}

function getRequiredFloatCount(): number {
  return HEADER_FLOATS + vehicles.length * VEHICLE_STRIDE + crowd.length * CROWD_STRIDE;
}

function acquireOutBuffer(): Float32Array {
  const needed = getRequiredFloatCount();
  if (spareBuffer && spareBuffer.length >= needed) {
    const buf = spareBuffer;
    spareBuffer = null;
    return buf;
  }
  return new Float32Array(needed);
}

function createStaticWorldGeometry(
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number },
  lakes: WorkerObstacleBox[],
  oceanStartZ: number,
): void {
  if (!world) return;
  worldBounds = bounds;

  // Massive continuous ground plane cuboid covering all Indian states
  const spanX = Math.max(8000, bounds.maxX - bounds.minX + 4000);
  const spanZ = Math.max(4000, bounds.maxZ - bounds.minZ + 4000);
  const cx = (bounds.minX + bounds.maxX) * 0.5;
  const cz = (bounds.minZ + bounds.maxZ) * 0.5;
  const groundBody = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(cx, -0.5, cz));
  world.createCollider(RAPIER.ColliderDesc.cuboid(spanX * 0.5, 0.5, spanZ * 0.5).setFriction(0.9), groundBody);

  // World perimeter boundary walls
  const wallH = 12;
  const wallT = 4;
  const addWall = (x: number, z: number, hx: number, hz: number) => {
    const b = world!.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(x, wallH * 0.5, z));
    world!.createCollider(RAPIER.ColliderDesc.cuboid(hx, wallH * 0.5, hz), b);
  };
  addWall(cx, bounds.minZ - wallT, spanX * 0.5, wallT);
  addWall(cx, bounds.maxZ + wallT, spanX * 0.5, wallT);
  addWall(bounds.minX - wallT, cz, wallT, spanZ * 0.5);
  addWall(bounds.maxX + wallT, cz, wallT, spanZ * 0.5);

  // Dal Lake / coastal water surface sensors (non-blocking)
  for (const lk of lakes) {
    const hx = Math.max(1, (lk.maxX - lk.minX) * 0.5);
    const hz = Math.max(1, (lk.maxZ - lk.minZ) * 0.5);
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation((lk.minX + lk.maxX) * 0.5, -0.14, (lk.minZ + lk.maxZ) * 0.5),
    );
    world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 0.12, hz).setSensor(true), body);
  }

  // Ocean water surface sensor south of the shoreline
  const oceanBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.fixed().setTranslation(cx, -0.18, oceanStartZ + 1400),
  );
  world.createCollider(RAPIER.ColliderDesc.cuboid(spanX * 0.5, 0.2, 1400).setSensor(true), oceanBody);

  // Player dynamic capsule (locked tilt so character stays upright)
  playerBody = world.createRigidBody(
    RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(-18, 0.9, 4.5),
  );
  playerCollider = world.createCollider(
    RAPIER.ColliderDesc.capsule(0.52, 0.34).setFriction(0.85),
    playerBody,
  );
}

function rebuildObstacles(boxes: WorkerObstacleBox[]): void {
  if (!world) return;
  for (let i = 0; i < obstacleColliders.length; i++) {
    const c = obstacleColliders[i];
    const parent = c.parent();
    world.removeCollider(c, true);
    if (parent) world.removeRigidBody(parent);
  }
  obstacleColliders = [];
  obstacleBoxes = boxes.slice(0, 1200);

  for (let i = 0; i < obstacleBoxes.length; i++) {
    const b = obstacleBoxes[i];
    const hx = (b.maxX - b.minX) * 0.5;
    const hz = (b.maxZ - b.minZ) * 0.5;
    if (hx < 0.2 || hz < 0.2 || hx > 180 || hz > 180) continue;
    const cx = (b.minX + b.maxX) * 0.5;
    const cz = (b.minZ + b.maxZ) * 0.5;
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(cx, 5.0, cz));
    const col = world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 5.0, hz).setFriction(0.6), body);
    obstacleColliders.push(col);
  }
}

function syncVehiclesList(list: WorkerVehicleInit[]): void {
  if (!world) return;
  for (let i = 0; i < vehicles.length; i++) {
    world.removeCollider(vehicles[i].collider, true);
    world.removeRigidBody(vehicles[i].body);
  }
  vehicles = [];

  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    const vx = finiteOr(v.x, 0);
    const vy = Math.max(-50, Math.min(500, finiteOr(v.y, 0)));
    const vz = finiteOr(v.z, 0);
    const vyaw = finiteOr(v.yaw, 0);
    const halfH = Math.max(0.5, finiteOr(v.height, 1.6) * 0.5);
    const halfW = Math.max(0.35, finiteOr(v.halfW, 1.0));
    const halfD = Math.max(0.6, finiteOr(v.halfD, 2.2));
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicVelocityBased().setTranslation(vx, vy + halfH, vz),
    );
    const col = world.createCollider(
      RAPIER.ColliderDesc.cuboid(halfW, halfH, halfD)
        .setFriction(0.85)
        .setRestitution(0.15),
      body,
    );
    vehicles.push({
      index: v.index,
      kind: v.kind,
      body,
      collider: col,
      dynamics: createVehicleDynamicsState(vx, vz, vyaw, v.kind),
      x: vx,
      y: vy,
      z: vz,
      yaw: vyaw,
      wheelSpin: 0,
      wheelRadius: Math.max(0.22, finiteOr(v.wheelRadius, 0.36)),
      halfH,
      throttle: 0,
      steer: 0,
      boosting: false,
      altitudeM: 1585,
      surfaceGrip: 0.92,
      damageRatio: 0,
      isActive: v.isActive,
    });
  }
}

function avoidObstacle2D(nx: number, nz: number, radius: number): { x: number; z: number; hit: boolean } {
  let x = nx;
  let z = nz;
  let hit = false;
  for (let i = 0; i < obstacleBoxes.length; i++) {
    const b = obstacleBoxes[i];
    const cx = Math.max(b.minX, Math.min(x, b.maxX));
    const cz = Math.max(b.minZ, Math.min(z, b.maxZ));
    const dx = x - cx;
    const dz = z - cz;
    const dSq = dx * dx + dz * dz;
    if (dSq < radius * radius) {
      hit = true;
      const d = Math.sqrt(dSq);
      if (d > 0.0001) {
        const push = radius - d;
        x += (dx / d) * push;
        z += (dz / d) * push;
      } else {
        x = b.minX - radius;
      }
    }
  }
  return { x, z, hit };
}

function fixedStep(): void {
  if (!ready || !world) return;

  // 1) Step vehicles using vehiclePhysics.ts Pacejka/suspension/ISA forces + Rapier ground raycast
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    if (v.index === activeVehicleIdx) {
      const out = stepVehicleDynamics(
        v.dynamics,
        v.kind,
        finiteOr(v.throttle, 0),
        finiteOr(v.steer, 0),
        v.boosting,
        finiteOr(v.altitudeM, 1585),
        finiteOr(v.surfaceGrip, 0.92),
        FIXED_DT,
        finiteOr(v.damageRatio, 0),
      );
      const fwdSpd = finiteOr(out.forwardSpeed, 0);
      const latSpd = finiteOr(out.lateralSpeed, 0);
      const yawDelta = finiteOr(out.yawDelta, 0);
      v.yaw = finiteOr(v.yaw + yawDelta, 0);
      const sinY = Math.sin(v.yaw);
      const cosY = Math.cos(v.yaw);
      const vx = finiteOr(sinY * fwdSpd + cosY * latSpd, 0);
      const vz = finiteOr(cosY * fwdSpd - sinY * latSpd, 0);
      const nx = Math.max(worldBounds.minX + 4, Math.min(worldBounds.maxX - 4, finiteOr(v.x + vx * FIXED_DT, v.x)));
      const nz = Math.max(worldBounds.minZ + 4, Math.min(worldBounds.maxZ - 4, finiteOr(v.z + vz * FIXED_DT, v.z)));
      const resolved = avoidObstacle2D(nx, nz, 1.35);
      if (resolved.hit) {
        v.dynamics.vzLocal = finiteOr(v.dynamics.vzLocal * 0.45, 0);
      }
      v.x = finiteOr(resolved.x, 0);
      v.z = finiteOr(resolved.z, 0);
      v.y = finiteOr(v.y, 0);

      // Ground height raycast via Rapier3D (strictly finite inputs)
      const rayY = finiteOr(v.y + v.halfH + 1.5, 2.0);
      const ray = new RAPIER.Ray({ x: v.x, y: rayY, z: v.z }, { x: 0, y: -1, z: 0 });
      const hit = world.castRay(ray, 6.0, true, undefined, undefined, v.collider);
      if (hit && Number.isFinite(hit.timeOfImpact)) {
        const groundY = rayY - hit.timeOfImpact;
        v.y = Math.max(-20, Math.min(500, finiteOr(v.y + (groundY - v.y) * 0.4, 0)));
      } else {
        v.y = Math.max(0, finiteOr(v.y - 9.81 * FIXED_DT * FIXED_DT, 0));
      }

      v.wheelSpin = finiteOr(v.wheelSpin + (fwdSpd / Math.max(0.22, v.wheelRadius)) * FIXED_DT, 0);
      const [qx, qy, qz, qw] = eulerYToQuat(v.yaw, v.dynamics.pitchRad, v.dynamics.rollRad);
      const bodyY = finiteOr(v.y + v.halfH, v.halfH);
      v.body.setNextKinematicTranslation({ x: v.x, y: bodyY, z: v.z });
      v.body.setNextKinematicRotation(safeQuat(qx, qy, qz, qw));
    }
  }

  // 2) Step crowd NPC sidewalk steering & obstacle avoidance in worker
  for (let i = 0; i < crowd.length; i++) {
    const npc = crowd[i];
    let nx = npc.x;
    let nz = npc.z;
    if (npc.axis === 'x') {
      if (nx > npc.max) npc.dir = -1;
      if (nx < npc.min) npc.dir = 1;
      nx += npc.dir * npc.speed * FIXED_DT;
      npc.yaw = npc.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
    } else {
      if (nz > npc.max) npc.dir = -1;
      if (nz < npc.min) npc.dir = 1;
      nz += npc.dir * npc.speed * FIXED_DT;
      npc.yaw = npc.dir > 0 ? 0 : Math.PI;
    }
    const safe = avoidObstacle2D(nx, nz, 0.45);
    if (safe.hit) {
      npc.dir *= -1;
    }
    npc.x = safe.x;
    npc.z = safe.z;
  }

  // 3) Advance Rapier Wasm rigid-body world
  world.step();

  // Ground probe for player capsule (strictly finite inputs)
  if (playerBody && playerCollider) {
    const pPos = playerBody.translation();
    if (Number.isFinite(pPos.x) && Number.isFinite(pPos.y) && Number.isFinite(pPos.z)) {
      const ray = new RAPIER.Ray({ x: pPos.x, y: pPos.y + 0.5, z: pPos.z }, { x: 0, y: -1, z: 0 });
      const hit = world.castRay(ray, 2.2, true, undefined, undefined, playerCollider);
      playerGrounded = hit !== null && Number.isFinite(hit.timeOfImpact) && hit.timeOfImpact <= 1.55;
    } else {
      playerBody.setNextKinematicTranslation({ x: -18, y: 0.9, z: 4.5 });
      playerGrounded = true;
    }
  }

  stepCount++;
  simTime += FIXED_DT;

  // 4) Pack & transfer compact Float32Array (zero JSON serialization)
  const out = acquireOutBuffer();
  const pPos = playerBody ? playerBody.translation() : { x: 0, y: 0.9, z: 0 };
  out[0] = 1; // step snapshot
  out[1] = stepCount;
  out[2] = simTime;
  out[3] = pPos.x;
  out[4] = Math.max(0, pPos.y - 0.86);
  out[5] = pPos.z;
  out[6] = playerGrounded ? 1 : 0;
  out[7] = vehicles.length;

  let offset = HEADER_FLOATS;
  for (let i = 0; i < vehicles.length; i++) {
    const v = vehicles[i];
    const rot = v.body.rotation();
    out[offset] = v.x;
    out[offset + 1] = v.y;
    out[offset + 2] = v.z;
    out[offset + 3] = rot.x;
    out[offset + 4] = rot.y;
    out[offset + 5] = rot.z;
    out[offset + 6] = rot.w;
    out[offset + 7] = v.wheelSpin;
    out[offset + 8] = v.dynamics.vzLocal;
    out[offset + 9] = v.yaw;
    offset += VEHICLE_STRIDE;
  }

  for (let i = 0; i < crowd.length; i++) {
    const npc = crowd[i];
    out[offset] = npc.x;
    out[offset + 1] = npc.y;
    out[offset + 2] = npc.z;
    out[offset + 3] = npc.yaw;
    offset += CROWD_STRIDE;
  }

  (self as unknown as Worker).postMessage(out, [out.buffer]);
}

async function boot(msg: Extract<InboundMessage, { type: 'init' }>): Promise<void> {
  try {
    await RAPIER.init();
    world = new RAPIER.World({ x: 0.0, y: -9.81, z: 0.0 });
    createStaticWorldGeometry(msg.bounds, msg.lakes, msg.oceanStartZ);
    ready = true;
    (self as unknown as Worker).postMessage({ type: 'ready', version: RAPIER.version() });
  } catch (err) {
    (self as unknown as Worker).postMessage({
      type: 'error',
      message: err instanceof Error ? err.message : String(err),
    });
  }
}

self.onmessage = (ev: MessageEvent<InboundMessage>) => {
  const msg = ev.data;
  if (!msg) return;

  switch (msg.type) {
    case 'init':
      void boot(msg);
      break;
    case 'setObstacles':
      if (ready) rebuildObstacles(msg.boxes);
      break;
    case 'syncVehicles':
      if (ready) syncVehiclesList(msg.vehicles);
      break;
    case 'syncCrowd':
      crowd = msg.npcs.map((n) => ({
        x: n.x,
        y: n.y,
        z: n.z,
        yaw: n.yaw,
        speed: n.speed,
        axis: n.axis,
        min: n.min,
        max: n.max,
        dir: n.dir,
      }));
      break;
    case 'stepInput':
      if (playerBody) {
        const px = finiteOr(msg.playerX, -18);
        const py = Math.max(-20, Math.min(500, finiteOr(msg.playerY, 0)));
        const pz = finiteOr(msg.playerZ, 4.5);
        playerBody.setNextKinematicTranslation({ x: px, y: py + 0.86, z: pz });
      }
      activeVehicleIdx = msg.activeVehicleIndex;
      if (activeVehicleIdx >= 0 && activeVehicleIdx < vehicles.length) {
        const v = vehicles[activeVehicleIdx];
        v.throttle = finiteOr(msg.throttle, 0);
        v.steer = finiteOr(msg.steer, 0);
        v.boosting = Boolean(msg.boosting);
        v.altitudeM = finiteOr(msg.altitudeM, 1585);
        v.surfaceGrip = Math.max(0.1, Math.min(2.0, finiteOr(msg.surfaceGrip, 0.92)));
        v.damageRatio = Math.max(0, Math.min(1, finiteOr(msg.damageRatio, 0)));
        if (
          msg.vehicleSyncX !== undefined &&
          msg.vehicleSyncZ !== undefined &&
          Number.isFinite(msg.vehicleSyncX) &&
          Number.isFinite(msg.vehicleSyncZ)
        ) {
          // Keep worker drift-corrected against authoritative gameplay events (teleports, ramps, collisions)
          if (Math.hypot(msg.vehicleSyncX - v.x, msg.vehicleSyncZ - v.z) > 3.5) {
            v.x = msg.vehicleSyncX;
            v.y = finiteOr(msg.vehicleSyncY ?? v.y, v.y);
            v.z = msg.vehicleSyncZ;
            v.yaw = finiteOr(msg.vehicleSyncYaw ?? v.yaw, v.yaw);
            v.dynamics.vzLocal = finiteOr(msg.vehicleSyncSpeed ?? v.dynamics.vzLocal, 0);
          }
        }
      }
      if (ready) fixedStep();
      break;
    case 'returnBuffer':
      if (msg.buffer instanceof ArrayBuffer) {
        spareBuffer = new Float32Array(msg.buffer);
      }
      break;
    case 'dispose':
      ready = false;
      if (world) {
        world.free();
        world = null;
      }
      break;
  }
};
