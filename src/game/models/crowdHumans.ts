import * as THREE from 'three';
import { IndianStateDef } from '../indiaStates';
import { WORLD_CONFIG } from '../worldConfig';

export type TrackFn = <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T;

export type CrowdActivity = 'walk' | 'shopkeeper' | 'office' | 'school' | 'talk';

export interface CrowdPersonRef {
  id: string;
  name: string;
  role: string;
  activity: CrowdActivity;
  stateId: string;
  districtName: string;
  x: number;
  z: number;
}

interface CrowdAgent extends CrowdPersonRef {
  axis: 'x' | 'z';
  min: number;
  max: number;
  dir: number;
  speed: number;
  yaw: number;
  hScale: number;
  wScale: number;
  phase: number;
  hasBag: boolean;
  isTalking: boolean;
  hasPhone: boolean;
  hasScarf: boolean;
  sideOffset: number;
  headYaw: number;
  waveWeight: number;
  reactCooldown: number;
  activeReaction: 'none' | 'look' | 'step' | 'wave';
}

export interface BuiltCrowdSystem {
  group: THREE.Group;
  people: CrowdPersonRef[];
  update: (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    timeOfDay?: number,
    playerSpeed?: number,
    getGroundY?: (x: number, z: number) => number,
  ) => void;
  dispose: () => void;
}

const SKIN_TONES = [0xc68642, 0xd9a17a, 0xa86b3f, 0xe0b289, 0x8d5524, 0xf1c27d];
const HAIR_TONES = [0x111827, 0x1f2937, 0x3b2314, 0x292524, 0x4b5563];
const PANT_TONES = [0x1e293b, 0x334155, 0x3f3f46, 0x44403c, 0x1e3a5f, 0xf1f5f9];
const BAG_TONES = [0x92400e, 0x1d4ed8, 0xb91c1c, 0x0f766e, 0xd97706];

const ACTIVITY_ROLES: Record<CrowdActivity, string[]> = {
  walk: ['Commuter', 'Local Citizen', 'Morning Walker', 'Traveler'],
  shopkeeper: ['Shopkeeper', 'Bazaar Vendor', 'Chai Stall Owner', 'Vegetable Seller'],
  office: ['Office Worker', 'Bank Clerk', 'Engineer', 'Civil Servant'],
  school: ['Student', 'School Teacher', 'College Scholar', 'Coach'],
  talk: ['Neighbor', 'Market Friend', 'Elder', 'Local Resident'],
};

/**
 * High-performance GPU-instanced REAL human crowd!
 * Every single person has torso, swinging legs, shoes, swinging/gesturing arms, hands,
 * head, hair, eyes, nose, moving mouth/lips, and optional bag/satchel.
 */
export function buildRealHumanCrowd(
  centerX: number,
  state: IndianStateDef,
  track: TrackFn,
  count: number,
  scopeId: string,
): BuiltCrowdSystem {
  const group = new THREE.Group();
  const agents: CrowdAgent[] = [];

  // Shared unit geometries translated around their natural anatomical pivots!
  const torsoGeo = track(new THREE.BoxGeometry(0.38, 0.56, 0.24));
  const hipGeo = track(new THREE.BoxGeometry(0.36, 0.16, 0.23));
  const legGeo = track(new THREE.BoxGeometry(0.125, 0.62, 0.135));
  legGeo.translate(0, -0.31, 0); // pivot at hip!
  const shoeGeo = track(new THREE.BoxGeometry(0.13, 0.08, 0.21));
  shoeGeo.translate(0, -0.64, 0.04); // anchored at bottom of leg pivot!
  const armGeo = track(new THREE.BoxGeometry(0.102, 0.27, 0.102));
  armGeo.translate(0, -0.135, 0); // upper arm pivot at shoulder!
  const elbowGeo = track(new THREE.SphereGeometry(0.056, 6, 6));
  const forearmGeo = track(new THREE.BoxGeometry(0.094, 0.25, 0.094));
  forearmGeo.translate(0, -0.125, 0); // forearm pivot at elbow!
  const handGeo = track(new THREE.BoxGeometry(0.072, 0.11, 0.036));
  handGeo.translate(0, -0.275, 0); // sculpted flat palm + fingers relative to elbow!
  const bagGeo = track(new THREE.BoxGeometry(0.14, 0.24, 0.22));
  bagGeo.translate(0, -0.58, 0);
  const headGeo = track(new THREE.SphereGeometry(0.185, 10, 8));
  const hairGeo = track(new THREE.SphereGeometry(0.198, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.58));
  const eyeGeo = track(new THREE.SphereGeometry(0.022, 5, 5));
  const noseGeo = track(new THREE.BoxGeometry(0.032, 0.06, 0.048));
  const mouthGeo = track(new THREE.BoxGeometry(0.085, 0.024, 0.024));
  const phoneGeo = track(new THREE.BoxGeometry(0.07, 0.125, 0.014));
  const scarfGeo = track(new THREE.BoxGeometry(0.13, 0.34, 0.035));
  scarfGeo.translate(0, -0.17, 0); // pivot at neck so wind waves tip!
  const shadowGeo = track(new THREE.PlaneGeometry(0.95, 0.95));
  shadowGeo.rotateX(-Math.PI / 2);

  // Soft radial ambient occlusion contact shadow texture for grounded human depth
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 64;
  sCanvas.height = 64;
  const sCtx = sCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  sGrad.addColorStop(0, 'rgba(12, 18, 28, 0.56)');
  sGrad.addColorStop(0.55, 'rgba(12, 18, 28, 0.24)');
  sGrad.addColorStop(1, 'rgba(12, 18, 28, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(sCanvas);
  shadowTex.needsUpdate = true;

  const whiteStd = () => track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.72 }));
  const torsoMesh = new THREE.InstancedMesh(torsoGeo, whiteStd(), count);
  const hipMesh = new THREE.InstancedMesh(hipGeo, whiteStd(), count);
  const leftLegMesh = new THREE.InstancedMesh(legGeo, whiteStd(), count);
  const rightLegMesh = new THREE.InstancedMesh(legGeo, whiteStd(), count);
  const leftShoeMesh = new THREE.InstancedMesh(shoeGeo, track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 })), count);
  const rightShoeMesh = new THREE.InstancedMesh(shoeGeo, track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 })), count);
  const leftArmMesh = new THREE.InstancedMesh(armGeo, whiteStd(), count);
  const rightArmMesh = new THREE.InstancedMesh(armGeo, whiteStd(), count);
  const leftElbowMesh = new THREE.InstancedMesh(elbowGeo, whiteStd(), count);
  const rightElbowMesh = new THREE.InstancedMesh(elbowGeo, whiteStd(), count);
  const leftForearmMesh = new THREE.InstancedMesh(forearmGeo, whiteStd(), count);
  const rightForearmMesh = new THREE.InstancedMesh(forearmGeo, whiteStd(), count);
  const leftHandMesh = new THREE.InstancedMesh(handGeo, whiteStd(), count);
  const rightHandMesh = new THREE.InstancedMesh(handGeo, whiteStd(), count);
  const bagMesh = new THREE.InstancedMesh(bagGeo, whiteStd(), count);
  const phoneMesh = new THREE.InstancedMesh(
    phoneGeo,
    track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x60a5fa, emissiveIntensity: 1.35, roughness: 0.2 })),
    count,
  );
  const scarfMesh = new THREE.InstancedMesh(scarfGeo, whiteStd(), count);
  const headMesh = new THREE.InstancedMesh(headGeo, whiteStd(), count);
  const hairMesh = new THREE.InstancedMesh(hairGeo, whiteStd(), count);
  const leftEyeMesh = new THREE.InstancedMesh(eyeGeo, track(new THREE.MeshBasicMaterial({ color: 0x0f172a })), count);
  const rightEyeMesh = new THREE.InstancedMesh(eyeGeo, track(new THREE.MeshBasicMaterial({ color: 0x0f172a })), count);
  const noseMesh = new THREE.InstancedMesh(noseGeo, whiteStd(), count);
  const mouthMesh = new THREE.InstancedMesh(mouthGeo, track(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.5 })), count);
  const shadowMesh = new THREE.InstancedMesh(
    shadowGeo,
    track(
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
      }),
    ),
    count,
  );
  shadowMesh.renderOrder = 1;

  const allMeshes = [
    torsoMesh, hipMesh, leftLegMesh, rightLegMesh, leftShoeMesh, rightShoeMesh,
    leftArmMesh, rightArmMesh, leftElbowMesh, rightElbowMesh, leftForearmMesh, rightForearmMesh,
    leftHandMesh, rightHandMesh, bagMesh, phoneMesh, scarfMesh,
    headMesh, hairMesh, leftEyeMesh, rightEyeMesh, noseMesh, mouthMesh, shadowMesh,
  ];
  for (const m of allMeshes) {
    m.frustumCulled = false;
    group.add(m);
  }

  let seed = Math.abs(Math.round(centerX * 7 + state.coatPalette[0] + count)) >>> 0;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const col = new THREE.Color();
  const names = state.peopleNames.length > 0 ? state.peopleNames : ['Ramesh', 'Sunita', 'Vikram', 'Ananya'];

  for (let i = 0; i < count; i++) {
    const roll = nextRand();
    let activity: CrowdActivity = 'walk';
    if (roll < 0.58) activity = 'walk';
    else if (roll < 0.72) activity = 'shopkeeper';
    else if (roll < 0.84) activity = 'office';
    else if (roll < 0.92) activity = 'school';
    else activity = 'talk';

    const ring = nextRand();
    let px = centerX;
    let pz = 16;
    let axis: 'x' | 'z' = 'x';
    let min = centerX - 180;
    let max = centerX + 180;

    if (ring < 0.52) {
      // Sidewalks & bazaar lanes along the main boulevard (always clear of highway |z| < 11!)
      px = centerX + (nextRand() - 0.5) * 380;
      pz = (nextRand() < 0.5 ? -1 : 1) * (12.2 + nextRand() * 14);
      axis = 'x';
      min = Math.max(centerX - 210, px - (18 + nextRand() * 44));
      max = Math.min(centerX + 210, px + (18 + nextRand() * 44));
    } else if (ring < 0.82) {
      // Market plazas, schools & office forecourts
      px = centerX + (nextRand() - 0.5) * 280;
      pz = 34 + nextRand() * 92;
      axis = nextRand() < 0.5 ? 'x' : 'z';
      if (axis === 'x') {
        min = px - (14 + nextRand() * 28);
        max = px + (14 + nextRand() * 28);
      } else {
        min = Math.max(14, pz - (12 + nextRand() * 24));
        max = Math.min(140, pz + (12 + nextRand() * 24));
      }
    } else {
      // Parks, neighborhoods & institutional avenues
      px = centerX + (nextRand() - 0.5) * 300;
      pz = -40 - nextRand() * 130;
      axis = nextRand() < 0.65 ? 'x' : 'z';
      if (axis === 'x') {
        min = px - (16 + nextRand() * 34);
        max = px + (16 + nextRand() * 34);
      } else {
        min = pz - (12 + nextRand() * 22);
        max = Math.min(-14, pz + (12 + nextRand() * 22));
      }
    }

    const dir = nextRand() < 0.5 ? 1 : -1;
    const isMoving = activity === 'walk' || activity === 'office' || activity === 'school';
    const speed = isMoving ? 1.15 + nextRand() * 1.1 : 0;
    const hScale = 0.86 + nextRand() * 0.28;
    const wScale = 0.82 + nextRand() * 0.44;
    const district = state.districts[i % state.districts.length]?.name || state.capital;
    const rolePool = ACTIVITY_ROLES[activity];

    agents.push({
      id: `crowd_${scopeId}_${i}`,
      name: names[i % names.length],
      role: rolePool[i % rolePool.length],
      activity,
      stateId: state.id,
      districtName: district,
      x: px,
      z: pz,
      axis,
      min,
      max,
      dir,
      speed,
      yaw: axis === 'x' ? (dir === 1 ? Math.PI / 2 : -Math.PI / 2) : dir === 1 ? 0 : Math.PI,
      hScale,
      wScale,
      phase: nextRand() * Math.PI * 2,
      hasBag: activity === 'office' || activity === 'school' || nextRand() < 0.22,
      isTalking: activity === 'talk' || activity === 'shopkeeper',
      hasPhone: activity === 'walk' && nextRand() < 0.24,
      hasScarf: nextRand() < 0.42,
      sideOffset: 0,
      headYaw: 0,
      waveWeight: 0,
      reactCooldown: 0,
      activeReaction: 'none',
    });

    const clothHex = state.coatPalette[i % state.coatPalette.length];
    const skinHex = SKIN_TONES[i % SKIN_TONES.length];
    const hairHex = HAIR_TONES[(i * 3) % HAIR_TONES.length];
    const pantHex = PANT_TONES[(i * 5) % PANT_TONES.length];
    const bagHex = BAG_TONES[i % BAG_TONES.length];
    const scarfHex = BAG_TONES[(i * 2 + 1) % BAG_TONES.length];

    col.setHex(clothHex);
    torsoMesh.setColorAt(i, col);
    leftArmMesh.setColorAt(i, col);
    rightArmMesh.setColorAt(i, col);
    leftElbowMesh.setColorAt(i, col);
    rightElbowMesh.setColorAt(i, col);
    leftForearmMesh.setColorAt(i, col);
    rightForearmMesh.setColorAt(i, col);

    col.setHex(pantHex);
    hipMesh.setColorAt(i, col);
    leftLegMesh.setColorAt(i, col);
    rightLegMesh.setColorAt(i, col);

    col.setHex(skinHex);
    headMesh.setColorAt(i, col);
    noseMesh.setColorAt(i, col);
    leftHandMesh.setColorAt(i, col);
    rightHandMesh.setColorAt(i, col);

    col.setHex(hairHex);
    hairMesh.setColorAt(i, col);

    col.setHex(bagHex);
    bagMesh.setColorAt(i, col);
    col.setHex(scarfHex);
    scarfMesh.setColorAt(i, col);
  }

  for (const m of allMeshes) {
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }

  const rootMat = new THREE.Matrix4();
  const partMat = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler(0, 0, 0, 'YXZ');
  const scl = new THREE.Vector3();

  const setPart = (
    mesh: THREE.InstancedMesh,
    i: number,
    lx: number,
    ly: number,
    lz: number,
    rx = 0,
    ry = 0,
    rz = 0,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    pos.set(lx, ly, lz);
    euler.set(rx, ry, rz);
    quat.setFromEuler(euler);
    scl.set(sx, sy, sz);
    partMat.compose(pos, quat, scl);
    partMat.premultiply(rootMat);
    mesh.setMatrixAt(i, partMat);
  };

  let initialized = false;
  const writeTransforms = (elapsed: number, activeRatio = 1.0) => {
    const activeCount = Math.max(4, Math.min(count, Math.round(count * activeRatio)));
    for (let i = 0; i < count; i++) {
      if (i >= activeCount) {
        // Crowd thins naturally during quiet late-night hours
        for (const m of allMeshes) {
          pos.set(0, -40, 0);
          scl.set(0.0001, 0.0001, 0.0001);
          partMat.compose(pos, quat.identity(), scl);
          m.setMatrixAt(i, partMat);
        }
        continue;
      }
      const a = agents[i];
      const moving = a.speed > 0.05;
      const walkWave = moving ? Math.sin(a.phase) : 0;
      const legSwing = moving ? walkWave * 0.58 : 0;
      const armSwing = moving ? -walkWave * 0.54 : 0;
      // Foot-placement IK clearance so shoes kiss ground cleanly without sinking
      const footLift = moving ? Math.max(0, Math.abs(Math.cos(a.phase)) * 0.036) : 0;
      const gesture = a.isTalking ? Math.sin(elapsed * 4.2 + i) * 0.35 - 0.55 : 0;
      const bob = moving ? footLift : Math.sin(elapsed * 2.0 + i) * 0.008;
      const sxOff = a.axis === 'x' ? 0 : a.sideOffset;
      const szOff = a.axis === 'x' ? a.sideOffset : 0;

      pos.set(a.x + sxOff, 0.02 + bob, a.z + szOff);
      euler.set(moving ? 0.045 : 0, a.yaw, 0);
      quat.setFromEuler(euler);
      scl.set(a.wScale, a.hScale, a.wScale);
      rootMat.compose(pos, quat, scl);

      // Grounded AO contact shadow disc (stays flat at road/sidewalk level)
      pos.set(a.x + sxOff, 0.045, a.z + szOff);
      euler.set(0, 0, 0);
      quat.setFromEuler(euler);
      scl.set(a.wScale * 0.96, 1, a.wScale * 0.85);
      partMat.compose(pos, quat, scl);
      shadowMesh.setMatrixAt(i, partMat);

      // Core body
      setPart(hipMesh, i, 0, 0.72, 0);
      setPart(torsoMesh, i, 0, 1.07, 0);

      // Cloth/scarf wind physics swaying behind neck
      if (a.hasScarf) {
        const windFlutter = Math.sin(elapsed * 3.8 + i * 0.9) * 0.14 + (moving ? 0.38 : 0.14);
        const sideSway = Math.cos(elapsed * 2.7 + i) * 0.12;
        setPart(scarfMesh, i, 0, 1.36, -0.13, windFlutter, 0, sideSway);
      } else {
        setPart(scarfMesh, i, 0, -10, 0, 0, 0, 0, 0.001, 0.001, 0.001);
      }

      // Legs + shoes (pivoting from hip!)
      setPart(leftLegMesh, i, -0.11, 0.68, 0, legSwing, 0, 0);
      setPart(leftShoeMesh, i, -0.11, 0.68, 0, legSwing, 0, 0);
      setPart(rightLegMesh, i, 0.11, 0.68, 0, -legSwing, 0, 0);
      setPart(rightShoeMesh, i, 0.11, 0.68, 0, -legSwing, 0, 0);

      // Articulated Arms (Shoulder -> Elbow Joint -> Forearm -> Hand) with natural bend!
      const isWaving = a.waveWeight > 0.25;
      const lArmRx = isWaving
        ? -2.35
        : a.hasPhone
          ? -0.45
          : a.isTalking
            ? gesture * 0.7
            : armSwing * 0.85;
      const lArmRz = isWaving ? Math.sin(elapsed * 10 + i) * 0.28 + 0.35 : 0.08;
      const lElbowBend = isWaving ? -0.55 : a.hasPhone ? -1.25 : a.isTalking ? -0.95 : moving ? -0.42 - Math.max(0, -armSwing) * 0.45 : -0.24;

      const rArmRx = a.hasBag ? -0.14 : a.isTalking ? -gesture * 0.55 - 0.2 : -armSwing * 0.85;
      const rElbowBend = a.hasBag ? -0.35 : a.isTalking ? -0.82 : moving ? -0.42 - Math.max(0, armSwing) * 0.45 : -0.24;

      // Upper arms at shoulder pivot
      setPart(leftArmMesh, i, -0.255, 1.31, 0, lArmRx, 0, lArmRz);
      setPart(rightArmMesh, i, 0.255, 1.31, 0, rArmRx, 0, -0.08);

      // Compute elbow world position in torso local space
      const lEx = -0.255 - Math.sin(lArmRz) * 0.27;
      const lEy = 1.31 - Math.cos(lArmRx) * Math.cos(lArmRz) * 0.27;
      const lEz = -Math.sin(lArmRx) * 0.27;
      const rEx = 0.255 + Math.sin(0.08) * 0.27;
      const rEy = 1.31 - Math.cos(rArmRx) * 0.27;
      const rEz = -Math.sin(rArmRx) * 0.27;

      setPart(leftElbowMesh, i, lEx, lEy, lEz);
      setPart(rightElbowMesh, i, rEx, rEy, rEz);
      setPart(leftForearmMesh, i, lEx, lEy, lEz, lArmRx + lElbowBend, 0, lArmRz * 0.5);
      setPart(leftHandMesh, i, lEx, lEy, lEz, lArmRx + lElbowBend, 0, lArmRz * 0.5);
      setPart(rightForearmMesh, i, rEx, rEy, rEz, rArmRx + rElbowBend, 0, -0.04);
      setPart(rightHandMesh, i, rEx, rEy, rEz, rArmRx + rElbowBend, 0, -0.04);

      // Optional smartphone held in left hand
      if (a.hasPhone && !isWaving) {
        setPart(phoneMesh, i, -0.23, 1.07, 0.34, -0.55, 0, 0);
      } else {
        setPart(phoneMesh, i, 0, -10, 0, 0, 0, 0, 0.001, 0.001, 0.001);
      }

      // Optional school/office/market bag
      if (a.hasBag) {
        setPart(bagMesh, i, 0.29, 1.29, 0.04, rArmRx, 0, -0.04);
      } else {
        setPart(bagMesh, i, 0, -10, 0, 0, 0, 0, 0.001, 0.001, 0.001);
      }

      // Head, hair & face looking down at phone OR turning toward nearby player/car!
      const headY = 1.56;
      const headPitch = a.hasPhone && !isWaving ? 0.34 : 0;
      const hy = a.headYaw;
      setPart(headMesh, i, 0, headY, 0, headPitch, hy, 0);
      setPart(hairMesh, i, 0, headY + 0.02, -0.01, headPitch, hy, 0);
      const eyeZ = 0.168;
      const cosH = Math.cos(hy);
      const sinH = Math.sin(hy);
      setPart(leftEyeMesh, i, -0.068 * cosH + eyeZ * sinH, headY + 0.032 - headPitch * 0.04, 0.068 * sinH + eyeZ * cosH);
      setPart(rightEyeMesh, i, 0.068 * cosH + eyeZ * sinH, headY + 0.032 - headPitch * 0.04, -0.068 * sinH + eyeZ * cosH);
      setPart(noseMesh, i, 0.188 * sinH, headY - 0.008 - headPitch * 0.04, 0.188 * cosH);
      const talkOpen = a.isTalking ? 0.7 + Math.abs(Math.sin(elapsed * 12.5 + i)) * 1.9 : 1.0;
      setPart(mouthMesh, i, 0.174 * sinH, headY - 0.072 - headPitch * 0.03, 0.174 * cosH, 0, hy, 0, 1.0, talkOpen, 1.0);
    }
    for (const m of allMeshes) {
      m.instanceMatrix.needsUpdate = true;
    }
  };

  writeTransforms(0, 1.0);
  initialized = true;

  const update = (
    dt: number,
    elapsed: number,
    playerX: number,
    playerZ: number,
    timeOfDay = 12,
    playerSpeed = 0,
    _getGroundY?: (x: number, z: number) => number,
  ) => {
    // Only animate hubs close to the player for smooth 60fps performance
    const cullDist = WORLD_CONFIG.crowdCullDistance;
    if (initialized && (Math.abs(playerX - centerX) > cullDist || Math.abs(playerZ) > 360)) {
      group.visible = Math.abs(playerX - centerX) <= cullDist * 2.2;
      return;
    }
    group.visible = true;

    // Realistic time-of-day crowd density curve (quiet 00:00-05:00, busy 08:00-11:00 & 17:00-21:00)
    let densityRatio = 0.75;
    if (timeOfDay < 5.0 || timeOfDay >= 23.0) densityRatio = 0.22;
    else if (timeOfDay < 7.5) densityRatio = 0.22 + ((timeOfDay - 5.0) / 2.5) * 0.65;
    else if (timeOfDay < 11.5) densityRatio = 0.96;
    else if (timeOfDay < 16.5) densityRatio = 0.78;
    else if (timeOfDay < 21.0) densityRatio = 1.0;
    else densityRatio = 0.55;

    for (let i = 0; i < count; i++) {
      const a = agents[i];
      if (a.speed > 0.05) {
        a.phase += dt * (4.4 + a.speed * 1.4);
        if (a.axis === 'x') {
          a.x += a.dir * a.speed * dt;
          if (a.x > a.max) {
            a.x = a.max;
            a.dir = -1;
          } else if (a.x < a.min) {
            a.x = a.min;
            a.dir = 1;
          }
          a.yaw = a.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          a.z += a.dir * a.speed * dt;
          if (a.z > a.max) {
            a.z = a.max;
            a.dir = -1;
          } else if (a.z < a.min) {
            a.z = a.min;
            a.dir = 1;
          }
          a.yaw = a.dir === 1 ? 0 : Math.PI;
        }
      }

      // Smart NPC perception (distance + forward view cone) with cooldowns to prevent jitter
      if (a.reactCooldown > 0) a.reactCooldown -= dt;
      const dx = playerX - a.x;
      const dz = playerZ - a.z;
      const dist = Math.hypot(dx, dz);
      let targetSide = 0;
      let targetHeadYaw = 0;
      let targetWave = 0;
      if (dist < 8.5) {
        const angToPlayer = Math.atan2(dx, dz);
        let rel = angToPlayer - a.yaw;
        while (rel > Math.PI) rel -= Math.PI * 2;
        while (rel < -Math.PI) rel += Math.PI * 2;
        const inViewCone = Math.abs(rel) < Math.PI * 0.65 || dist < 3.4;
        if (inViewCone) {
          if (a.reactCooldown <= 0 && a.activeReaction === 'none') {
            a.activeReaction =
              dist < 3.8
                ? 'step'
                : dist < 5.4 && playerSpeed < 3.6 && i % 3 === 0
                  ? 'wave'
                  : 'look';
            a.reactCooldown = 3.2 + (i % 5) * 0.6;
          }
          if (a.activeReaction === 'look' || a.activeReaction === 'wave' || a.activeReaction === 'step') {
            targetHeadYaw = THREE.MathUtils.clamp(rel, -0.85, 0.85);
          }
          if (a.activeReaction === 'step' && dist < 4.8) {
            targetSide = (dx * (a.axis === 'x' ? 0 : 1) + dz * (a.axis === 'x' ? 1 : 0)) >= 0 ? -0.9 : 0.9;
          }
          if (a.activeReaction === 'wave' && dist < 5.8 && playerSpeed < 3.8) {
            targetWave = 1.0;
          }
        } else {
          a.activeReaction = 'none';
        }
      } else {
        a.activeReaction = 'none';
      }
      a.sideOffset = THREE.MathUtils.lerp(a.sideOffset, targetSide, Math.min(1, dt * 4.5));
      a.headYaw = THREE.MathUtils.lerp(a.headYaw, targetHeadYaw, Math.min(1, dt * 6.0));
      a.waveWeight = THREE.MathUtils.lerp(a.waveWeight, targetWave, Math.min(1, dt * 6.0));
    }
    writeTransforms(elapsed, densityRatio);
  };

  const dispose = () => {
    shadowTex.dispose();
  };

  return { group, people: agents, update, dispose };
}
