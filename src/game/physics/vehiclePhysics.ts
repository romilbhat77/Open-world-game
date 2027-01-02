import type { VehicleKind } from '../types';

export interface VehiclePhysicsSpec {
  massKg: number;
  wheelbaseM: number;
  trackWidthM: number;
  cgHeightM: number;
  frontalAreaM2: number;
  dragCoeff: number;
  downforceCoeff: number;
  engineForceN: number;
  brakeForceN: number;
  maxSpeedMs: number;
  maxSteerRad: number;
  steeringRatio: number;
  // Per-wheel spring-damper suspension (F = k*x + c*v)
  suspensionRestLenM: number;
  springK: number;
  damperC: number;
  // Pacejka Magic Formula lateral tire coefficients (Fy = D * sin(C * atan(B*a - E*(B*a - atan(B*a)))))
  pacejkaB: number;
  pacejkaC: number;
  pacejkaE: number;
  muPeak: number;
  // Longitudinal grip multiplier
  longGripScale: number;
}

export interface VehicleDynamicsState {
  vxLocal: number; // lateral velocity (+right)
  vzLocal: number; // forward velocity (+forward)
  yawRate: number;
  accelLong: number;
  accelLat: number;
  weightFrontN: number;
  weightRearN: number;
  weightFLN: number;
  weightFRN: number;
  weightRLN: number;
  weightRRN: number;
  antiRollFrontRatio: number;
  combinedSlipUtil: number; // 0..1 fraction of total Pacejka friction ellipse used
  wheelCompression: [number, number, number, number]; // FL, FR, RL, RR
  wheelCompressionVel: [number, number, number, number];
  pitchRad: number;
  rollRad: number;
  heaveM: number;
  slipAngleRad: number;
  rpm: number;
  gear: number; // -1 = R, 0 = N, 1..6
  fuelRatio: number; // 0..1
  tempC: number; // coolant temp C
  dragForceN: number;
  airDensityKgM3: number;
  // Interpolation history for silky rendering between fixed 1/60s steps
  prevX: number;
  prevZ: number;
  prevYaw: number;
}

const GRAVITY = 9.81;

function finiteOr(v: number, fallback: number): number {
  return Number.isFinite(v) ? v : fallback;
}

/**
 * International Standard Atmosphere approximation for barometric air density ρ(altitude).
 * Sea level = 1.225 kg/m³; Srinagar (~1,585 m) ≈ 1.049 kg/m³; Gulmarg (~2,650 m) ≈ 0.94 kg/m³.
 */
export function getAirDensityAtAltitude(altitudeM: number): number {
  const h = Math.max(0, Math.min(11000, finiteOr(altitudeM, 0)));
  const tempK = 288.15 - 0.0065 * h;
  return 1.225 * Math.pow(tempK / 288.15, 4.256);
}

/**
 * Pacejka Magic Formula for tire lateral force Fy given slip angle alpha (rad) and normal load Fz (N).
 */
export function pacejkaLateralForce(
  slipAngleRad: number,
  normalLoadN: number,
  spec: VehiclePhysicsSpec,
  surfaceGrip = 1.0,
): number {
  const safeSlip = finiteOr(slipAngleRad, 0);
  const safeLoad = Math.max(0, finiteOr(normalLoadN, 0));
  const safeGrip = Math.max(0.05, Math.min(2.0, finiteOr(surfaceGrip, 1.0)));
  const D = safeLoad * spec.muPeak * safeGrip;
  const ba = spec.pacejkaB * safeSlip;
  const inner = ba - spec.pacejkaE * (ba - Math.atan(ba));
  const fy = D * Math.sin(spec.pacejkaC * Math.atan(inner));
  return finiteOr(fy, 0);
}

const DEFAULT_SPEC: VehiclePhysicsSpec = {
  massKg: 1380,
  wheelbaseM: 2.65,
  trackWidthM: 1.56,
  cgHeightM: 0.56,
  frontalAreaM2: 2.25,
  dragCoeff: 0.31,
  downforceCoeff: 0.12,
  engineForceN: 6800,
  brakeForceN: 11200,
  maxSpeedMs: 42,
  maxSteerRad: 0.48,
  steeringRatio: 12.5,
  suspensionRestLenM: 0.34,
  springK: 28000,
  damperC: 3600,
  pacejkaB: 8.6,
  pacejkaC: 1.65,
  pacejkaE: 0.42,
  muPeak: 0.96,
  longGripScale: 1.0,
};

export function getVehiclePhysicsSpec(kind: VehicleKind): VehiclePhysicsSpec {
  switch (kind) {
    case 'audi':
    case 'bmw':
    case 'mercedes':
      return {
        ...DEFAULT_SPEC,
        massKg: 1480,
        wheelbaseM: 2.72,
        cgHeightM: 0.44,
        frontalAreaM2: 1.98,
        dragCoeff: 0.27,
        downforceCoeff: 0.48,
        engineForceN: 11200,
        brakeForceN: 15800,
        maxSpeedMs: 56,
        maxSteerRad: 0.44,
        steeringRatio: 11.2,
        springK: 42000,
        damperC: 5200,
        pacejkaB: 10.2,
        muPeak: 1.15,
      };
    case 'suv':
    case 'army_jeep':
      return {
        ...DEFAULT_SPEC,
        massKg: 2150,
        wheelbaseM: 2.86,
        cgHeightM: 0.78,
        frontalAreaM2: 3.1,
        dragCoeff: 0.42,
        downforceCoeff: 0.06,
        engineForceN: 9200,
        brakeForceN: 13800,
        maxSpeedMs: 39,
        maxSteerRad: 0.5,
        steeringRatio: 14.0,
        suspensionRestLenM: 0.44,
        springK: 34000,
        damperC: 4400,
        pacejkaB: 7.4,
        muPeak: 0.92,
      };
    case 'bus':
    case 'army_truck':
    case 'armored_apc':
      return {
        ...DEFAULT_SPEC,
        massKg: 8200,
        wheelbaseM: 4.8,
        cgHeightM: 1.35,
        frontalAreaM2: 6.4,
        dragCoeff: 0.68,
        downforceCoeff: 0.04,
        engineForceN: 24000,
        brakeForceN: 36000,
        maxSpeedMs: 28,
        maxSteerRad: 0.52,
        steeringRatio: 16.5,
        suspensionRestLenM: 0.48,
        springK: 96000,
        damperC: 11500,
        pacejkaB: 6.2,
        muPeak: 0.82,
      };
    case 'jcb':
      return {
        ...DEFAULT_SPEC,
        massKg: 7600,
        wheelbaseM: 2.9,
        cgHeightM: 1.18,
        frontalAreaM2: 4.2,
        dragCoeff: 0.85,
        downforceCoeff: 0.02,
        engineForceN: 26000,
        brakeForceN: 34000,
        maxSpeedMs: 18,
        maxSteerRad: 0.56,
        steeringRatio: 15.0,
        suspensionRestLenM: 0.36,
        springK: 112000,
        damperC: 14000,
        pacejkaB: 6.8,
        muPeak: 0.98,
      };
    case 'dump_truck':
    case 'concrete_mixer':
      return {
        ...DEFAULT_SPEC,
        massKg: 12800,
        wheelbaseM: 4.2,
        trackWidthM: 2.15,
        cgHeightM: 1.32,
        frontalAreaM2: 5.8,
        dragCoeff: 0.78,
        downforceCoeff: 0.02,
        engineForceN: 34000,
        brakeForceN: 46000,
        maxSpeedMs: 24,
        maxSteerRad: 0.48,
        steeringRatio: 16.5,
        suspensionRestLenM: 0.42,
        springK: 128000,
        damperC: 16000,
        pacejkaB: 6.2,
        muPeak: 0.86,
      };
    case 'road_roller':
    case 'bulldozer':
      return {
        ...DEFAULT_SPEC,
        massKg: 11800,
        wheelbaseM: 2.75,
        trackWidthM: 2.1,
        cgHeightM: 1.12,
        frontalAreaM2: 4.8,
        dragCoeff: 0.92,
        downforceCoeff: 0.01,
        engineForceN: 32000,
        brakeForceN: 44000,
        maxSpeedMs: 15,
        maxSteerRad: 0.52,
        steeringRatio: 15.5,
        suspensionRestLenM: 0.32,
        springK: 135000,
        damperC: 17500,
        pacejkaB: 6.5,
        muPeak: 1.05,
      };
    case 'van':
    case 'matador':
    case 'ambulance':
    case 'pickup':
      return {
        ...DEFAULT_SPEC,
        massKg: 2600,
        wheelbaseM: 3.1,
        cgHeightM: 0.86,
        frontalAreaM2: 3.65,
        dragCoeff: 0.49,
        downforceCoeff: 0.05,
        engineForceN: 10200,
        brakeForceN: 16000,
        maxSpeedMs: 34,
        springK: 40000,
        damperC: 5100,
        pacejkaB: 7.2,
        muPeak: 0.88,
      };
    case 'motorbike':
    case 'scooter':
      return {
        ...DEFAULT_SPEC,
        massKg: 245,
        wheelbaseM: 1.42,
        cgHeightM: 0.58,
        frontalAreaM2: 0.78,
        dragCoeff: 0.58,
        downforceCoeff: 0.03,
        engineForceN: 2100,
        brakeForceN: 2900,
        maxSpeedMs: 38,
        maxSteerRad: 0.52,
        steeringRatio: 1.2,
        suspensionRestLenM: 0.24,
        springK: 11000,
        damperC: 1400,
        pacejkaB: 10.6,
        muPeak: 1.04,
      };
    default:
      return DEFAULT_SPEC;
  }
}

export function createVehicleDynamicsState(x: number, z: number, yaw: number, kind: VehicleKind): VehicleDynamicsState {
  const spec = getVehiclePhysicsSpec(kind);
  const halfW = spec.massKg * GRAVITY * 0.5;
  return {
    vxLocal: 0,
    vzLocal: 0,
    yawRate: 0,
    accelLong: 0,
    accelLat: 0,
    weightFrontN: halfW,
    weightRearN: halfW,
    weightFLN: halfW * 0.5,
    weightFRN: halfW * 0.5,
    weightRLN: halfW * 0.5,
    weightRRN: halfW * 0.5,
    antiRollFrontRatio: 0.55,
    combinedSlipUtil: 0,
    wheelCompression: [0, 0, 0, 0],
    wheelCompressionVel: [0, 0, 0, 0],
    pitchRad: 0,
    rollRad: 0,
    heaveM: 0,
    slipAngleRad: 0,
    rpm: 850,
    gear: 1,
    fuelRatio: 0.86,
    tempC: 88,
    dragForceN: 0,
    airDensityKgM3: 1.225,
    prevX: x,
    prevZ: z,
    prevYaw: yaw,
  };
}

/**
 * Deterministic fixed-timestep vehicle dynamics update:
 * - Spring-damper suspension F = k*x + c*v
 * - Pacejka Magic Formula lateral tire forces with slip angle
 * - Dynamic axle weight transfer ΔN = (m*a*h) / wheelbase
 * - Altitude-adjusted aerodynamic drag F = 0.5 * ρ(alt) * Cd * A * v²
 */
export function stepVehicleDynamics(
  state: VehicleDynamicsState,
  kind: VehicleKind,
  throttle: number,
  steerInput: number,
  boosting: boolean,
  altitudeM: number,
  surfaceGrip: number,
  dt: number,
  damageRatio = 0,
): { forwardSpeed: number; lateralSpeed: number; yawDelta: number; steerRad: number } {
  const safeDt = Math.max(0.0001, Math.min(0.05, finiteOr(dt, 1 / 60)));
  const safeThrottle = Math.max(-1, Math.min(1, finiteOr(throttle, 0)));
  const safeSteer = Math.max(-1, Math.min(1, finiteOr(steerInput, 0)));
  const safeGrip = Math.max(0.1, Math.min(2.0, finiteOr(surfaceGrip, 1.0)));
  const spec = getVehiclePhysicsSpec(kind);
  const rho = getAirDensityAtAltitude(altitudeM);
  state.airDensityKgM3 = rho;
  const dmg = Math.max(0, Math.min(1, finiteOr(damageRatio, 0)));
  const torqueHealth = dmg >= 0.99 ? 0 : 1 - dmg * 0.62;
  const topSpeedHealth = 1 - dmg * 0.58;
  const steerHealth = 1 - dmg * 0.32;

  if (!Number.isFinite(state.vzLocal)) state.vzLocal = 0;
  if (!Number.isFinite(state.vxLocal)) state.vxLocal = 0;
  if (!Number.isFinite(state.yawRate)) state.yawRate = 0;
  const v = state.vzLocal;
  const absV = Math.abs(v);
  const speedSq = v * v;

  // Aerodynamic drag & downforce
  const dragMag = 0.5 * rho * spec.dragCoeff * spec.frontalAreaM2 * speedSq;
  const dragForce = v >= 0 ? -dragMag : dragMag;
  const downforceN = 0.5 * rho * spec.downforceCoeff * spec.frontalAreaM2 * speedSq;
  state.dragForceN = dragMag;

  // Longitudinal engine / brake force (scaled by mechanical health)
  const boostMult = boosting && dmg < 0.85 ? 1.55 : 1.0;
  let driveForce = 0;
  const braking = (throttle < -0.05 && v > 0.6) || (throttle > 0.05 && v < -0.6);
  if (Math.abs(throttle) > 0.02) {
    if (braking) {
      driveForce = Math.sign(throttle) * spec.brakeForceN * surfaceGrip;
    } else {
      driveForce = throttle * spec.engineForceN * boostMult * torqueHealth;
    }
  } else {
    // Rolling resistance + gentle engine braking
    driveForce = -v * spec.massKg * 0.65;
  }

  // Clamp top speed gracefully with high-end taper + damage limit
  const maxSpd = spec.maxSpeedMs * (boosting && dmg < 0.85 ? 1.48 : 1.0) * topSpeedHealth;
  if (v > maxSpd && driveForce > 0) driveForce *= Math.max(0, 1 - (v - maxSpd) / 4);
  if (v < -maxSpd * 0.42 && driveForce < 0) driveForce *= Math.max(0, 1 - (-v - maxSpd * 0.42) / 3);

  const netLongForce = driveForce + dragForce;
  const accelLong = netLongForce / spec.massKg;
  state.accelLong = accelLong;

  // Dynamic axle weight transfer ΔN = (m * a * h) / wheelbase
  const weightTransferN = (spec.massKg * accelLong * spec.cgHeightM) / Math.max(0.8, spec.wheelbaseM);
  const totalLoad = spec.massKg * GRAVITY + downforceN;
  const weightFront = Math.max(totalLoad * 0.18, Math.min(totalLoad * 0.82, totalLoad * 0.5 - weightTransferN));
  const weightRear = Math.max(totalLoad * 0.18, totalLoad - weightFront);
  state.weightFrontN = weightFront;
  state.weightRearN = weightRear;

  // Steering angle with gentle high-speed sensitivity reduction + damage stiffness
  const speedSteerScale = Math.max(0.42, 1.0 - absV / (spec.maxSpeedMs * 1.85));
  const steerRad = steerInput * spec.maxSteerRad * speedSteerScale * steerHealth;

  // Centrifugal cornering slip + Pacejka Magic Formula lateral tire response (real high-speed drift!)
  const centrifugalSlide = absV > 8 ? state.yawRate * state.vzLocal * 0.24 : 0;
  state.vxLocal = Math.max(-14, Math.min(14, state.vxLocal + centrifugalSlide * dt));

  const slipAngle = absV > 0.6 ? Math.atan2(state.vxLocal, Math.max(1.2, absV)) - steerRad * 0.72 : 0;
  state.slipAngleRad = slipAngle;
  const fyFront = pacejkaLateralForce(-slipAngle, weightFront, spec, surfaceGrip);
  const fyRear = pacejkaLateralForce(-state.vxLocal / Math.max(2.0, absV), weightRear, spec, surfaceGrip);

  // Combined-slip Pacejka friction ellipse: braking/throttle shares grip circle with cornering
  const muMaxLoad = Math.max(1, totalLoad * spec.muPeak * surfaceGrip);
  const longRatio = Math.min(0.95, Math.abs(driveForce) / muMaxLoad);
  const latGripScale = Math.sqrt(Math.max(0.08, 1 - longRatio * longRatio));
  const rawLatForce = (fyFront + fyRear) * latGripScale;
  const latAccel = Math.max(-14, Math.min(14, rawLatForce / spec.massKg));
  state.accelLat = latAccel;
  state.combinedSlipUtil = Math.min(1, Math.hypot(driveForce, rawLatForce) / muMaxLoad);

  // Full 4-corner lateral weight transfer with front/rear anti-roll bar split
  const latTransferTotal = (spec.massKg * latAccel * spec.cgHeightM) / Math.max(0.9, spec.trackWidthM);
  const latFront = latTransferTotal * state.antiRollFrontRatio;
  const latRear = latTransferTotal * (1 - state.antiRollFrontRatio);
  const minCornerLoad = totalLoad * 0.06;
  state.weightFLN = Math.max(minCornerLoad, weightFront * 0.5 + latFront);
  state.weightFRN = Math.max(minCornerLoad, weightFront * 0.5 - latFront);
  state.weightRLN = Math.max(minCornerLoad, weightRear * 0.5 + latRear);
  state.weightRRN = Math.max(minCornerLoad, weightRear * 0.5 - latRear);

  // Integrate forward speed
  state.vzLocal += accelLong * dt;
  if (Math.abs(throttle) < 0.02 && Math.abs(state.vzLocal) < 0.14) state.vzLocal = 0;

  // Bicycle-model yaw rate blended with Pacejka lateral force damping
  const gripYawCap = 0.65 + 0.35 * surfaceGrip * latGripScale;
  const targetYawRate =
    absV > 0.25
      ? ((Math.tan(steerRad) * state.vzLocal) / Math.max(1.0, spec.wheelbaseM)) * gripYawCap
      : 0;
  const dampRate = Math.min(1, dt * 9.5);
  state.yawRate += (targetYawRate - state.yawRate) * dampRate;

  // Decay residual lateral skid via Pacejka tire grip (skids linger longer at high speed / wet / snow)
  const skidDecayRate = Math.max(2.6, 7.2 * surfaceGrip * (1 - Math.min(0.45, absV / 65)));
  const latGripAlpha = 1 - Math.exp(-skidDecayRate * dt);
  state.vxLocal += (0 - state.vxLocal) * latGripAlpha;

  // Per-wheel spring-damper suspension simulation (FL, FR, RL, RR)
  // F = k*x + c*v drives visible squat, dive, and roll!
  const targetPitch = -accelLong * 0.0085 * (spec.cgHeightM / 0.56);
  const targetRoll = -state.yawRate * absV * 0.0065 * (spec.cgHeightM / 0.56);
  const targets: [number, number, number, number] = [
    Math.max(-0.14, Math.min(0.14, targetPitch * 0.8 + targetRoll * 0.8)),
    Math.max(-0.14, Math.min(0.14, targetPitch * 0.8 - targetRoll * 0.8)),
    Math.max(-0.14, Math.min(0.14, -targetPitch * 0.8 + targetRoll * 0.8)),
    Math.max(-0.14, Math.min(0.14, -targetPitch * 0.8 - targetRoll * 0.8)),
  ];
  const cornerMass = spec.massKg * 0.25;
  for (let i = 0; i < 4; i++) {
    const x = state.wheelCompression[i] - targets[i];
    const vComp = state.wheelCompressionVel[i];
    const fSpring = -(spec.springK * x + spec.damperC * vComp);
    const aComp = fSpring / cornerMass;
    state.wheelCompressionVel[i] = Math.max(-2.5, Math.min(2.5, vComp + aComp * dt));
    state.wheelCompression[i] = Math.max(-0.18, Math.min(0.18, state.wheelCompression[i] + state.wheelCompressionVel[i] * dt));
  }

  const frontAvg = (state.wheelCompression[0] + state.wheelCompression[1]) * 0.5;
  const rearAvg = (state.wheelCompression[2] + state.wheelCompression[3]) * 0.5;
  const leftAvg = (state.wheelCompression[0] + state.wheelCompression[2]) * 0.5;
  const rightAvg = (state.wheelCompression[1] + state.wheelCompression[3]) * 0.5;
  state.pitchRad = (frontAvg - rearAvg) * 0.45;
  state.rollRad = (leftAvg - rightAvg) * 0.42;
  state.heaveM = (frontAvg + rearAvg) * 0.25;

  // Realistic 6-speed gearbox & RPM mapping for cockpit tachometer
  const kmh = Math.abs(state.vzLocal) * 3.6;
  if (state.vzLocal < -0.5) {
    state.gear = -1;
    state.rpm = Math.min(7200, 1100 + kmh * 110);
  } else if (kmh < 2) {
    state.gear = 0;
    state.rpm = 820 + Math.abs(throttle) * 2600;
  } else {
    const gearMax = [0, 32, 62, 96, 134, 174, 240];
    let g = 1;
    while (g < 6 && kmh > gearMax[g]) g++;
    state.gear = g;
    const prevTop = gearMax[g - 1];
    const ratio = (kmh - prevTop) / Math.max(10, gearMax[g] - prevTop);
    state.rpm = Math.round(1450 + ratio * 5250 + (boosting ? 650 : 0));
  }

  // Slow realistic fuel burn & operating temperature
  state.fuelRatio = Math.max(0.08, state.fuelRatio - Math.abs(throttle) * dt * 0.00018);
  const targetTemp = 88 + Math.min(18, (kmh / 180) * 14 + (boosting ? 5 : 0)) + dmg * 22;
  state.tempC += (targetTemp - state.tempC) * Math.min(1, dt * 0.15);

  // Replace local variables with sanitized versions for the rest of the step
  dt = safeDt;
  throttle = safeThrottle;
  steerInput = safeSteer;
  surfaceGrip = safeGrip;
  if (!Number.isFinite(state.vzLocal)) state.vzLocal = 0;
  if (!Number.isFinite(state.vxLocal)) state.vxLocal = 0;
  if (!Number.isFinite(state.yawRate)) state.yawRate = 0;
  if (!Number.isFinite(state.pitchRad)) state.pitchRad = 0;
  if (!Number.isFinite(state.rollRad)) state.rollRad = 0;
  if (!Number.isFinite(state.heaveM)) state.heaveM = 0;
  for (let i = 0; i < 4; i++) {
    if (!Number.isFinite(state.wheelCompression[i])) state.wheelCompression[i] = 0;
    if (!Number.isFinite(state.wheelCompressionVel[i])) state.wheelCompressionVel[i] = 0;
  }

  return {
    forwardSpeed: finiteOr(state.vzLocal, 0),
    lateralSpeed: finiteOr(state.vxLocal, 0),
    yawDelta: finiteOr(state.yawRate * dt, 0),
    steerRad: finiteOr(steerRad, 0),
  };
}

export interface CameraSpringState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

export function createCameraSpring(x: number, y: number, z: number): CameraSpringState {
  return { x, y, z, vx: 0, vy: 0, vz: 0 };
}

/**
 * Critically-damped second-order spring smoother for zero-jitter, physically weighted camera motion.
 * Frame-rate independent across fixed or variable dt.
 */
export function stepCameraSpring(
  spring: CameraSpringState,
  targetX: number,
  targetY: number,
  targetZ: number,
  smoothTimeSec: number,
  dt: number,
): void {
  const safeDt = Math.min(0.05, Math.max(0.0001, dt));
  const omega = 2 / Math.max(0.02, smoothTimeSec);
  const x = omega * safeDt;
  const exp = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);

  const dx = spring.x - targetX;
  const dy = spring.y - targetY;
  const dz = spring.z - targetZ;

  const tx = (spring.vx + omega * dx) * safeDt;
  const ty = (spring.vy + omega * dy) * safeDt;
  const tz = (spring.vz + omega * dz) * safeDt;

  spring.vx = (spring.vx - omega * tx) * exp;
  spring.vy = (spring.vy - omega * ty) * exp;
  spring.vz = (spring.vz - omega * tz) * exp;

  spring.x = targetX + (dx + tx) * exp;
  spring.y = targetY + (dy + ty) * exp;
  spring.z = targetZ + (dz + tz) * exp;
}

