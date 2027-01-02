import { VehicleKind } from '../types';

export const FIXED_DT = 1 / 60;
export const GRAVITY_Y = -9.81;
export const MAX_FRAME_DT = 0.05;
export const MAX_SUB_STEPS = 5;
export const HUMAN_CAPSULE_RADIUS = 0.44;
export const HUMAN_DEFAULT_MASS = 72;

export interface Vec2 {
  x: number;
  z: number;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface OBB {
  cx: number;
  cz: number;
  halfW: number;
  halfD: number;
  yaw: number;
}

export interface CollisionManifold {
  hit: boolean;
  /** Unit normal pointing from A toward B */
  nx: number;
  nz: number;
  /** Penetration depth along normal (>= 0) */
  depth: number;
}

export interface RigidBodyState {
  id: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  yaw: number;
  angularVelY: number;
  mass: number;
  invMass: number;
  restitution: number;
  surfaceFriction: number;
  linearDamping: number;
  angularDamping: number;
  halfW: number;
  halfD: number;
  height: number;
  grounded: boolean;
  isStatic: boolean;
}

export interface RigidBodyProps {
  mass: number;
  restitution: number;
  surfaceFriction: number;
  linearDamping: number;
  angularDamping: number;
  halfW: number;
  halfD: number;
  height: number;
}

export interface FixedStepResult {
  steps: number;
  alpha: number;
  clampedDt: number;
}

/**
 * Decouples deterministic physics simulation from variable display refresh rates.
 * Accumulates elapsed frame time and executes fixed 60 Hz steps with a safety cap
 * against spiral-of-death stalls and tunneling.
 */
export class FixedTimestepLoop {
  private accumulator = 0;
  public readonly fixedDt: number;
  public readonly maxFrameDt: number;
  public readonly maxSubSteps: number;
  public totalSteps = 0;
  public simulatedTime = 0;

  constructor(
    fixedDt = FIXED_DT,
    maxFrameDt = MAX_FRAME_DT,
    maxSubSteps = MAX_SUB_STEPS,
  ) {
    this.fixedDt = fixedDt;
    this.maxFrameDt = maxFrameDt;
    this.maxSubSteps = maxSubSteps;
  }

  public reset(): void {
    this.accumulator = 0;
    this.totalSteps = 0;
    this.simulatedTime = 0;
  }

  public step(rawDt: number, onFixedStep: (dt: number) => void): FixedStepResult {
    const safeRaw = Number.isFinite(rawDt) && rawDt > 0 ? rawDt : this.fixedDt;
    const clampedDt = Math.min(safeRaw, this.maxFrameDt);
    this.accumulator += clampedDt;

    let steps = 0;
    while (this.accumulator >= this.fixedDt && steps < this.maxSubSteps) {
      onFixedStep(this.fixedDt);
      this.accumulator -= this.fixedDt;
      this.simulatedTime += this.fixedDt;
      this.totalSteps += 1;
      steps += 1;
    }

    if (steps === this.maxSubSteps && this.accumulator > this.fixedDt) {
      this.accumulator = this.fixedDt * 0.5;
    }

    return {
      steps,
      alpha: this.accumulator / this.fixedDt,
      clampedDt,
    };
  }
}

export function getVehiclePhysicsProps(kind: VehicleKind): RigidBodyProps {
  switch (kind) {
    case 'jcb':
      return { mass: 7800, restitution: 0.14, surfaceFriction: 0.9, linearDamping: 0.65, angularDamping: 2.8, halfW: 1.55, halfD: 3.1, height: 3.1 };
    case 'dump_truck':
      return { mass: 12500, restitution: 0.1, surfaceFriction: 0.88, linearDamping: 0.56, angularDamping: 2.5, halfW: 1.45, halfD: 3.85, height: 3.25 };
    case 'concrete_mixer':
      return { mass: 13200, restitution: 0.1, surfaceFriction: 0.86, linearDamping: 0.58, angularDamping: 2.6, halfW: 1.42, halfD: 3.95, height: 3.45 };
    case 'road_roller':
      return { mass: 9600, restitution: 0.08, surfaceFriction: 0.98, linearDamping: 0.72, angularDamping: 3.2, halfW: 1.32, halfD: 2.4, height: 2.75 };
    case 'bulldozer':
      return { mass: 14800, restitution: 0.08, surfaceFriction: 0.99, linearDamping: 0.75, angularDamping: 3.4, halfW: 1.62, halfD: 2.8, height: 2.9 };
    case 'bus':
      return { mass: 11200, restitution: 0.12, surfaceFriction: 0.85, linearDamping: 0.45, angularDamping: 2.2, halfW: 1.4, halfD: 4.5, height: 3.2 };
    case 'army_truck':
      return { mass: 8900, restitution: 0.14, surfaceFriction: 0.88, linearDamping: 0.5, angularDamping: 2.3, halfW: 1.35, halfD: 3.7, height: 3.0 };
    case 'armored_apc':
      return { mass: 13500, restitution: 0.1, surfaceFriction: 0.92, linearDamping: 0.55, angularDamping: 2.6, halfW: 1.45, halfD: 3.3, height: 2.6 };
    case 'ambulance':
    case 'van':
    case 'matador':
      return { mass: 3100, restitution: 0.18, surfaceFriction: 0.82, linearDamping: 0.48, angularDamping: 2.4, halfW: 1.15, halfD: 2.55, height: 2.4 };
    case 'suv':
    case 'pickup':
    case 'army_jeep':
      return { mass: 2350, restitution: 0.2, surfaceFriction: 0.86, linearDamping: 0.45, angularDamping: 2.5, halfW: 1.05, halfD: 2.35, height: 1.95 };
    case 'audi':
    case 'mercedes':
    case 'bmw':
      return { mass: 1850, restitution: 0.22, surfaceFriction: 0.94, linearDamping: 0.36, angularDamping: 2.6, halfW: 1.0, halfD: 2.35, height: 1.45 };
    case 'motorbike':
      return { mass: 215, restitution: 0.26, surfaceFriction: 0.95, linearDamping: 0.4, angularDamping: 3.2, halfW: 0.46, halfD: 1.08, height: 1.35 };
    case 'scooter':
      return { mass: 125, restitution: 0.24, surfaceFriction: 0.92, linearDamping: 0.45, angularDamping: 3.3, halfW: 0.42, halfD: 0.92, height: 1.25 };
    case 'helicopter':
      return { mass: 4600, restitution: 0.12, surfaceFriction: 0.72, linearDamping: 0.25, angularDamping: 1.8, halfW: 1.9, halfD: 4.8, height: 3.4 };
    case 'boat':
      return { mass: 2200, restitution: 0.22, surfaceFriction: 0.55, linearDamping: 0.65, angularDamping: 2.2, halfW: 1.25, halfD: 2.8, height: 1.6 };
    case 'taxi':
    case 'sedan':
    default:
      return { mass: 1550, restitution: 0.21, surfaceFriction: 0.86, linearDamping: 0.42, angularDamping: 2.5, halfW: 0.96, halfD: 2.15, height: 1.5 };
  }
}

export function createRigidBody(
  id: string,
  x: number,
  y: number,
  z: number,
  yaw: number,
  props: RigidBodyProps,
  isStatic = false,
): RigidBodyState {
  const safeMass = isStatic ? 0 : Math.max(0.01, props.mass);
  return {
    id,
    x,
    y,
    z,
    vx: 0,
    vy: 0,
    vz: 0,
    yaw,
    angularVelY: 0,
    mass: safeMass,
    invMass: isStatic ? 0 : 1 / safeMass,
    restitution: Math.max(0, Math.min(1, props.restitution)),
    surfaceFriction: Math.max(0, Math.min(2, props.surfaceFriction)),
    linearDamping: Math.max(0, props.linearDamping),
    angularDamping: Math.max(0, props.angularDamping),
    halfW: props.halfW,
    halfD: props.halfD,
    height: props.height,
    grounded: y <= 0.15,
    isStatic,
  };
}

/**
 * Semi-implicit Euler Newtonian integrator:
 *   v += a * dt   (including explicit gravity g = -9.81 m/s²)
 *   p += v * dt
 * Applies exponential linear/angular drag and Coulomb surface friction when grounded.
 */
export function integrateRigidBody(
  body: RigidBodyState,
  ax: number,
  ay: number,
  az: number,
  torqueY: number,
  dt: number,
  groundY: number,
  gravityScale = 1,
): { landedImpactSpeed: number } {
  if (body.isStatic) return { landedImpactSpeed: 0 };

  const totalAy = ay + GRAVITY_Y * gravityScale;
  body.vx += ax * dt;
  body.vy += totalAy * dt;
  body.vz += az * dt;

  // Angular acceleration approximation using vertical cylinder inertia
  const inertia = Math.max(0.5, body.mass * (body.halfW * body.halfW + body.halfD * body.halfD) * 0.35);
  body.angularVelY += (torqueY / inertia) * dt;

  // Exponential linear & angular damping
  const linDrag = Math.exp(-body.linearDamping * dt);
  const angDrag = Math.exp(-body.angularDamping * dt);
  body.vx *= linDrag;
  body.vz *= linDrag;
  body.angularVelY *= angDrag;

  // Coulomb surface friction deceleration when grounded and no strong drive input
  if (body.grounded && body.surfaceFriction > 0) {
    const horizSpd = Math.hypot(body.vx, body.vz);
    if (horizSpd > 0.001) {
      const frictionDecel = body.surfaceFriction * Math.abs(GRAVITY_Y) * 0.32 * dt;
      const nextSpd = Math.max(0, horizSpd - frictionDecel);
      const scale = nextSpd / horizSpd;
      body.vx *= scale;
      body.vz *= scale;
    }
  }

  // Integrate positions & heading
  body.x += body.vx * dt;
  body.y += body.vy * dt;
  body.z += body.vz * dt;
  body.yaw += body.angularVelY * dt;

  // Ground plane contact & restitution bounce
  let landedImpactSpeed = 0;
  if (body.y <= groundY) {
    body.y = groundY;
    if (body.vy < -0.6) {
      landedImpactSpeed = -body.vy;
      body.vy = -body.vy * body.restitution;
      body.grounded = Math.abs(body.vy) < 0.45;
      if (body.grounded) body.vy = 0;
    } else {
      body.vy = 0;
      body.grounded = true;
    }
  } else {
    body.grounded = false;
  }

  return { landedImpactSpeed };
}

/**
 * Exact AABB-vs-AABB overlap detection returning the Minimum Translation Vector (MTV).
 */
export function resolveAabbMtv(a: AABB, b: AABB): CollisionManifold {
  const overlapX = Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX);
  if (overlapX <= 0) return { hit: false, nx: 0, nz: 0, depth: 0 };

  const overlapZ = Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ);
  if (overlapZ <= 0) return { hit: false, nx: 0, nz: 0, depth: 0 };

  const aCx = (a.minX + a.maxX) * 0.5;
  const aCz = (a.minZ + a.maxZ) * 0.5;
  const bCx = (b.minX + b.maxX) * 0.5;
  const bCz = (b.minZ + b.maxZ) * 0.5;

  if (overlapX < overlapZ) {
    return {
      hit: true,
      nx: bCx >= aCx ? 1 : -1,
      nz: 0,
      depth: overlapX,
    };
  }
  return {
    hit: true,
    nx: 0,
    nz: bCz >= aCz ? 1 : -1,
    depth: overlapZ,
  };
}

export function aabbToObb(box: AABB): OBB {
  return {
    cx: (box.minX + box.maxX) * 0.5,
    cz: (box.minZ + box.maxZ) * 0.5,
    halfW: (box.maxX - box.minX) * 0.5,
    halfD: (box.maxZ - box.minZ) * 0.5,
    yaw: 0,
  };
}

export function bodyToObb(body: RigidBodyState): OBB {
  return {
    cx: body.x,
    cz: body.z,
    halfW: body.halfW,
    halfD: body.halfD,
    yaw: body.yaw,
  };
}

function getObbAxesAndCorners(obb: OBB): {
  rightX: number;
  rightZ: number;
  fwdX: number;
  fwdZ: number;
  corners: [Vec2, Vec2, Vec2, Vec2];
} {
  const sinY = Math.sin(obb.yaw);
  const cosY = Math.cos(obb.yaw);
  // Forward matches Three.js +Z rotated by yaw: (sinY, cosY); Right: (cosY, -sinY)
  const fwdX = sinY;
  const fwdZ = cosY;
  const rightX = cosY;
  const rightZ = -sinY;

  const wx = rightX * obb.halfW;
  const wz = rightZ * obb.halfW;
  const dx = fwdX * obb.halfD;
  const dz = fwdZ * obb.halfD;

  return {
    rightX,
    rightZ,
    fwdX,
    fwdZ,
    corners: [
      { x: obb.cx + wx + dx, z: obb.cz + wz + dz },
      { x: obb.cx - wx + dx, z: obb.cz - wz + dz },
      { x: obb.cx - wx - dx, z: obb.cz - wz - dz },
      { x: obb.cx + wx - dx, z: obb.cz + wz - dz },
    ],
  };
}

function projectCorners(corners: [Vec2, Vec2, Vec2, Vec2], ax: number, az: number): [number, number] {
  let min = corners[0].x * ax + corners[0].z * az;
  let max = min;
  for (let i = 1; i < 4; i++) {
    const p = corners[i].x * ax + corners[i].z * az;
    if (p < min) min = p;
    if (p > max) max = p;
  }
  return [min, max];
}

/**
 * Exact 2D Oriented Bounding Box Separating Axis Theorem (SAT) collision test.
 * Tests all 4 unique face normals and computes the Minimum Translation Vector (MTV)
 * pointing from A toward B.
 */
export function resolveObbSatMtv(a: OBB, b: OBB): CollisionManifold {
  const dataA = getObbAxesAndCorners(a);
  const dataB = getObbAxesAndCorners(b);

  const axes: Array<[number, number]> = [
    [dataA.rightX, dataA.rightZ],
    [dataA.fwdX, dataA.fwdZ],
    [dataB.rightX, dataB.rightZ],
    [dataB.fwdX, dataB.fwdZ],
  ];

  let minOverlap = Infinity;
  let bestNx = 0;
  let bestNz = 0;

  for (let i = 0; i < 4; i++) {
    const [ax, az] = axes[i];
    const [minA, maxA] = projectCorners(dataA.corners, ax, az);
    const [minB, maxB] = projectCorners(dataB.corners, ax, az);
    const overlap = Math.min(maxA, maxB) - Math.max(minA, minB);
    if (overlap <= 0) {
      return { hit: false, nx: 0, nz: 0, depth: 0 };
    }
    if (overlap < minOverlap) {
      minOverlap = overlap;
      bestNx = ax;
      bestNz = az;
    }
  }

  // Ensure normal points from A toward B
  const dirX = b.cx - a.cx;
  const dirZ = b.cz - a.cz;
  if (dirX * bestNx + dirZ * bestNz < 0) {
    bestNx = -bestNx;
    bestNz = -bestNz;
  }

  return {
    hit: true,
    nx: bestNx,
    nz: bestNz,
    depth: minOverlap,
  };
}

/**
 * Applies MTV positional correction plus normal restitution & tangential Coulomb
 * friction impulses between two dynamic rigid bodies (or dynamic vs static).
 */
export function applyCollisionImpulse(
  a: RigidBodyState,
  b: RigidBodyState,
  manifold: CollisionManifold,
): number {
  if (!manifold.hit) return 0;
  const invMassSum = a.invMass + b.invMass;
  if (invMassSum <= 0) return 0;

  // Positional correction with slight slop to eliminate jitter
  const slop = 0.005;
  const percent = 0.92;
  const corrMag = (Math.max(manifold.depth - slop, 0) / invMassSum) * percent;
  a.x -= manifold.nx * corrMag * a.invMass;
  a.z -= manifold.nz * corrMag * a.invMass;
  b.x += manifold.nx * corrMag * b.invMass;
  b.z += manifold.nz * corrMag * b.invMass;

  // Relative velocity along normal (B - A)
  const rvx = b.vx - a.vx;
  const rvz = b.vz - a.vz;
  const velAlongNormal = rvx * manifold.nx + rvz * manifold.nz;
  if (velAlongNormal > 0) return 0;

  const e = Math.min(a.restitution, b.restitution);
  const j = (-(1 + e) * velAlongNormal) / invMassSum;
  const impX = j * manifold.nx;
  const impZ = j * manifold.nz;

  a.vx -= impX * a.invMass;
  a.vz -= impZ * a.invMass;
  b.vx += impX * b.invMass;
  b.vz += impZ * b.invMass;

  // Tangential Coulomb friction impulse
  const txRaw = rvx - velAlongNormal * manifold.nx;
  const tzRaw = rvz - velAlongNormal * manifold.nz;
  const tLen = Math.hypot(txRaw, tzRaw);
  if (tLen > 0.0001) {
    const tx = txRaw / tLen;
    const tz = tzRaw / tLen;
    const jtRaw = -(rvx * tx + rvz * tz) / invMassSum;
    const mu = Math.sqrt(a.surfaceFriction * b.surfaceFriction);
    const jt = Math.max(-j * mu, Math.min(j * mu, jtRaw));
    a.vx -= jt * tx * a.invMass;
    a.vz -= jt * tz * a.invMass;
    b.vx += jt * tx * b.invMass;
    b.vz += jt * tz * b.invMass;
  }

  return Math.abs(velAlongNormal);
}

/**
 * Resolves a dynamic circle (character/pedestrian) against static obstacle AABBs
 * using closest-point penetration & MTV pushback.
 */
export function resolveCircleVsAabbs(
  x: number,
  z: number,
  radius: number,
  boxes: AABB[],
): { x: number; z: number; hit: boolean; nx: number; nz: number } {
  let rx = x;
  let rz = z;
  let hit = false;
  let outNx = 0;
  let outNz = 0;

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (rx + radius < b.minX || rx - radius > b.maxX || rz + radius < b.minZ || rz - radius > b.maxZ) {
      continue;
    }
    const closestX = Math.max(b.minX, Math.min(rx, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(rz, b.maxZ));
    const dx = rx - closestX;
    const dz = rz - closestZ;
    const distSq = dx * dx + dz * dz;
    if (distSq < radius * radius) {
      hit = true;
      if (distSq > 0.000001) {
        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const nz = dz / dist;
        const push = radius - dist;
        rx += nx * push;
        rz += nz * push;
        outNx = nx;
        outNz = nz;
      } else {
        // Center lies inside box — push along shortest escape axis
        const dLeft = Math.abs(rx - b.minX);
        const dRight = Math.abs(b.maxX - rx);
        const dTop = Math.abs(rz - b.minZ);
        const dBottom = Math.abs(b.maxZ - rz);
        const m = Math.min(dLeft, dRight, dTop, dBottom);
        if (m === dLeft) {
          rx = b.minX - radius;
          outNx = -1;
          outNz = 0;
        } else if (m === dRight) {
          rx = b.maxX + radius;
          outNx = 1;
          outNz = 0;
        } else if (m === dTop) {
          rz = b.minZ - radius;
          outNx = 0;
          outNz = -1;
        } else {
          rz = b.maxZ + radius;
          outNx = 0;
          outNz = 1;
        }
      }
    }
  }

  return { x: rx, z: rz, hit, nx: outNx, nz: outNz };
}

/**
 * Exact 2D Circle/Capsule vs Oriented Bounding Box (OBB) resolution.
 * Transforms circle into the OBB local frame for exact non-clipping along walls/cars.
 * Normal (nx, nz) points outward from the OBB toward the circle.
 */
export function resolveCircleVsObb(
  cx: number,
  cz: number,
  radius: number,
  obb: OBB,
): { x: number; z: number; hit: boolean; nx: number; nz: number; depth: number } {
  const cos = Math.cos(obb.yaw);
  const sin = Math.sin(obb.yaw);
  const relX = cx - obb.cx;
  const relZ = cz - obb.cz;
  // Local coordinates: right = (cos, -sin), fwd = (sin, cos)
  const localX = relX * cos - relZ * sin;
  const localZ = relX * sin + relZ * cos;

  const clampedX = Math.max(-obb.halfW, Math.min(obb.halfW, localX));
  const clampedZ = Math.max(-obb.halfD, Math.min(obb.halfD, localZ));
  const dx = localX - clampedX;
  const dz = localZ - clampedZ;
  const distSq = dx * dx + dz * dz;

  if (distSq >= radius * radius) {
    return { x: cx, z: cz, hit: false, nx: 0, nz: 0, depth: 0 };
  }

  let lnx = 0;
  let lnz = 0;
  let depth = 0;
  if (distSq > 0.000001) {
    const dist = Math.sqrt(distSq);
    lnx = dx / dist;
    lnz = dz / dist;
    depth = radius - dist;
  } else {
    const dRight = obb.halfW - Math.abs(localX);
    const dFront = obb.halfD - Math.abs(localZ);
    if (dRight < dFront) {
      lnx = localX >= 0 ? 1 : -1;
      depth = dRight + radius;
    } else {
      lnz = localZ >= 0 ? 1 : -1;
      depth = dFront + radius;
    }
  }

  // Transform outward normal back to world coordinates
  const nx = lnx * cos + lnz * sin;
  const nz = -lnx * sin + lnz * cos;
  return {
    x: cx + nx * depth,
    z: cz + nz * depth,
    hit: true,
    nx,
    nz,
    depth,
  };
}

/**
 * Resolves two solid human/animal capsule colliders with mass-weighted
 * separation plus Newtonian restitution impulse exchange.
 */
export function resolveCapsulePair(
  ax: number,
  az: number,
  aVx: number,
  aVz: number,
  aInvMass: number,
  aRad: number,
  bx: number,
  bz: number,
  bVx: number,
  bVz: number,
  bInvMass: number,
  bRad: number,
  restitution = 0.08,
): {
  hit: boolean;
  ax: number;
  az: number;
  aVx: number;
  aVz: number;
  bx: number;
  bz: number;
  bVx: number;
  bVz: number;
  nx: number;
  nz: number;
  impactSpeed: number;
} {
  const dx = bx - ax;
  const dz = bz - az;
  const minD = aRad + bRad;
  const dSq = dx * dx + dz * dz;
  if (dSq >= minD * minD) {
    return { hit: false, ax, az, aVx, aVz, bx, bz, bVx, bVz, nx: 0, nz: 0, impactSpeed: 0 };
  }
  const invSum = aInvMass + bInvMass;
  if (invSum <= 0) {
    return { hit: false, ax, az, aVx, aVz, bx, bz, bVx, bVz, nx: 0, nz: 0, impactSpeed: 0 };
  }
  const d = Math.sqrt(dSq);
  const nx = d > 0.0001 ? dx / d : 1;
  const nz = d > 0.0001 ? dz / d : 0;
  const overlap = minD - d + 0.004;

  const nextAx = ax - nx * overlap * (aInvMass / invSum);
  const nextAz = az - nz * overlap * (aInvMass / invSum);
  const nextBx = bx + nx * overlap * (bInvMass / invSum);
  const nextBz = bz + nz * overlap * (bInvMass / invSum);

  const rvx = bVx - aVx;
  const rvz = bVz - aVz;
  const velAlongNormal = rvx * nx + rvz * nz;
  if (velAlongNormal >= 0) {
    return {
      hit: true,
      ax: nextAx,
      az: nextAz,
      aVx,
      aVz,
      bx: nextBx,
      bz: nextBz,
      bVx,
      bVz,
      nx,
      nz,
      impactSpeed: 0,
    };
  }

  const j = (-(1 + restitution) * velAlongNormal) / invSum;
  return {
    hit: true,
    ax: nextAx,
    az: nextAz,
    aVx: aVx - j * nx * aInvMass,
    aVz: aVz - j * nz * aInvMass,
    bx: nextBx,
    bz: nextBz,
    bVx: bVx + j * nx * bInvMass,
    bVz: bVz + j * nz * bInvMass,
    nx,
    nz,
    impactSpeed: Math.abs(velAlongNormal),
  };
}

/**
 * Slab-method 2D ray vs AABB intersection test.
 * Returns normalized distance t in [0, maxDist], or null if no hit.
 */
export function raycastAabb2D(
  ox: number,
  oz: number,
  dx: number,
  dz: number,
  maxDist: number,
  box: AABB,
): number | null {
  let tMin = 0;
  let tMax = maxDist;

  if (Math.abs(dx) < 1e-8) {
    if (ox < box.minX || ox > box.maxX) return null;
  } else {
    const invD = 1 / dx;
    let t1 = (box.minX - ox) * invD;
    let t2 = (box.maxX - ox) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  if (Math.abs(dz) < 1e-8) {
    if (oz < box.minZ || oz > box.maxZ) return null;
  } else {
    const invD = 1 / dz;
    let t1 = (box.minZ - oz) * invD;
    let t2 = (box.maxZ - oz) * invD;
    if (t1 > t2) {
      const tmp = t1;
      t1 = t2;
      t2 = tmp;
    }
    tMin = Math.max(tMin, t1);
    tMax = Math.min(tMax, t2);
    if (tMin > tMax) return null;
  }

  return tMin >= 0 && tMin <= maxDist ? tMin : null;
}

/**
 * Returns true if the segment from (ax, az) to (bx, bz) has unobstructed
 * line-of-sight across the provided static AABB obstacle list.
 */
export function hasLineOfSight(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  boxes: AABB[],
): boolean {
  const vx = bx - ax;
  const vz = bz - az;
  const dist = Math.hypot(vx, vz);
  if (dist < 0.05) return true;
  const dx = vx / dist;
  const dz = vz / dist;

  const segMinX = Math.min(ax, bx);
  const segMaxX = Math.max(ax, bx);
  const segMinZ = Math.min(az, bz);
  const segMaxZ = Math.max(az, bz);

  for (let i = 0; i < boxes.length; i++) {
    const b = boxes[i];
    if (b.maxX < segMinX || b.minX > segMaxX || b.maxZ < segMinZ || b.minZ > segMaxZ) {
      continue;
    }
    const hitT = raycastAabb2D(ax, az, dx, dz, dist, b);
    if (hitT !== null && hitT > 0.2 && hitT < dist - 0.2) {
      return false;
    }
  }
  return true;
}

/**
 * Lightweight 2D spatial hash grid for O(1) obstacle AABB broadphase lookups.
 */
export class ObstacleSpatialGrid {
  private readonly cellSize: number;
  private readonly cells = new Map<number, number[]>();
  private seenStamp = 1;
  private stamps = new Int32Array(256);

  constructor(cellSize = 24) {
    this.cellSize = cellSize;
  }

  private hashCell(cx: number, cz: number): number {
    // Pack signed 16-bit grid coords cleanly into a single integer key (no string allocation)
    return ((cx + 32768) << 16) | ((cz + 32768) & 0xffff);
  }

  public rebuild(boxes: AABB[]): void {
    this.cells.clear();
    if (this.stamps.length < boxes.length) {
      this.stamps = new Int32Array(Math.max(boxes.length, this.stamps.length * 2));
    }
    const inv = 1 / this.cellSize;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const x0 = Math.floor(b.minX * inv);
      const x1 = Math.floor(b.maxX * inv);
      const z0 = Math.floor(b.minZ * inv);
      const z1 = Math.floor(b.maxZ * inv);
      for (let cx = x0; cx <= x1; cx++) {
        for (let cz = z0; cz <= z1; cz++) {
          const k = this.hashCell(cx, cz);
          let arr = this.cells.get(k);
          if (!arr) {
            arr = [];
            this.cells.set(k, arr);
          }
          arr.push(i);
        }
      }
    }
  }

  public query(minX: number, maxX: number, minZ: number, maxZ: number, out: number[]): void {
    out.length = 0;
    this.seenStamp++;
    if (this.seenStamp > 0x3fffffff) {
      this.stamps.fill(0);
      this.seenStamp = 1;
    }
    const stamp = this.seenStamp;
    const inv = 1 / this.cellSize;
    const x0 = Math.floor(minX * inv);
    const x1 = Math.floor(maxX * inv);
    const z0 = Math.floor(minZ * inv);
    const z1 = Math.floor(maxZ * inv);
    for (let cx = x0; cx <= x1; cx++) {
      for (let cz = z0; cz <= z1; cz++) {
        const arr = this.cells.get(this.hashCell(cx, cz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const idx = arr[i];
          if (this.stamps[idx] !== stamp) {
            this.stamps[idx] = stamp;
            out.push(idx);
          }
        }
      }
    }
  }
}

