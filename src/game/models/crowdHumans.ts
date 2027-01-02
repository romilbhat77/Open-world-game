import * as THREE from 'three';
import { IndianStateDef } from '../indiaStates';
import { WORLD_CONFIG } from '../worldConfig';
import { modelAssetCache, ClonedHumanResult } from '../rendering/modelAssetCache';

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
  y: number;
  vx: number;
  vz: number;
  vy: number;
  mass: number;
  radius: number;
  state: 'normal' | 'stagger' | 'airborne' | 'downed' | 'panic';
  stateTimer: number;
  fallPitch: number;
  tumbleYaw: number;
  panicX: number;
  panicZ: number;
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
  isTalking: boolean;
  headYaw: number;
  waveWeight: number;
  reactCooldown: number;
  activeReaction: 'none' | 'look' | 'step' | 'wave';
  animAccum: number;
  frameSlot: number;
  model: ClonedHumanResult;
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
    actorCullDistance?: number,
  ) => void;
  dispose: () => void;
}

const SKIN_TONES = [0xc68642, 0xd9a17a, 0xa86b3f, 0xe0b289, 0x8d5524, 0xf1c27d];
const HAIR_TONES = [0x111827, 0x1f2937, 0x3b2314, 0x292524, 0x4b5563];
const PANT_TONES = [0x1e293b, 0x334155, 0x3f3f46, 0x44403c, 0x1e3a5f, 0xf1f5f9];

const ACTIVITY_ROLES: Record<CrowdActivity, string[]> = {
  walk: ['Commuter', 'Local Citizen', 'Morning Walker', 'Traveler'],
  shopkeeper: ['Shopkeeper', 'Bazaar Vendor', 'Chai Stall Owner', 'Vegetable Seller'],
  office: ['Office Worker', 'Bank Clerk', 'Engineer', 'Civil Servant'],
  school: ['Student', 'School Teacher', 'College Scholar', 'Coach'],
  talk: ['Neighbor', 'Market Friend', 'Elder', 'Local Resident'],
};

/**
 * Real 3D Human Crowd System (Zero Dummy Boxes).
 * Every person is a real GLB character model cloned via SkeletonUtils.clone
 * with 100+ diversity across 5 BMI builds, heights, ages, and Indian outfit colors.
 */
export function buildRealHumanCrowd(
  centerX: number,
  state: IndianStateDef,
  _track: TrackFn,
  count: number,
  scopeId: string,
): BuiltCrowdSystem {
  const group = new THREE.Group();
  group.name = `real_crowd_${scopeId}`;
  const agents: CrowdAgent[] = [];

  let seed = Math.abs(Math.round(centerX * 7 + state.coatPalette[0] + count)) >>> 0;
  const nextRand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const names = state.peopleNames.length > 0 ? state.peopleNames : ['Ramesh', 'Sunita', 'Vikram', 'Ananya', 'Rajesh', 'Pooja', 'Deepak'];

  // Soft contact shadow texture for grounded depth under each human's feet
  const sCanvas = document.createElement('canvas');
  sCanvas.width = 64;
  sCanvas.height = 64;
  const sCtx = sCanvas.getContext('2d')!;
  const sGrad = sCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
  sGrad.addColorStop(0, 'rgba(12, 18, 28, 0.52)');
  sGrad.addColorStop(0.55, 'rgba(12, 18, 28, 0.22)');
  sGrad.addColorStop(1, 'rgba(12, 18, 28, 0)');
  sCtx.fillStyle = sGrad;
  sCtx.fillRect(0, 0, 64, 64);
  const shadowTex = new THREE.CanvasTexture(sCanvas);
  shadowTex.needsUpdate = true;
  const shadowGeo = new THREE.PlaneGeometry(0.92, 0.92);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
  });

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
      // Sidewalks & bazaar lanes along the main boulevard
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

    // 5 BMI Builds (Slim, Athletic, Average, Stocky, Heavy)
    const bmiIndex = i % 5;
    // Age Groups (Child/Teen, Young Adult, Middle-Aged, Senior)
    const ageRoll = nextRand();
    let ageGroup: 'teen' | 'young' | 'middle' | 'senior' = 'young';
    let baseSpeed = 1.25 + nextRand() * 0.9;
    let heightScale = 0.92 + nextRand() * 0.18;

    if (ageRoll < 0.12) {
      ageGroup = 'teen';
      heightScale = 0.76 + nextRand() * 0.08;
      baseSpeed *= 1.25; // Teen fast walk
    } else if (ageRoll > 0.82) {
      ageGroup = 'senior';
      heightScale = 0.94;
      baseSpeed *= 0.72; // Senior gentle pace
    }

    const speed = isMoving ? baseSpeed : 0;
    const clothHex = state.coatPalette[i % state.coatPalette.length];
    const pantHex = PANT_TONES[(i * 3) % PANT_TONES.length];

    // Clone real 3D human model from asset cache (sharing BufferGeometry)
    const clonedHuman = modelAssetCache.cloneHumanCharacter({
      seedIndex: i,
      coatColor: clothHex,
      pantColor: pantHex,
      bmiIndex,
      ageGroup,
      heightScale,
    });

    // Add shadow disc to feet
    const sh = new THREE.Mesh(shadowGeo, shadowMat);
    sh.position.y = 0.02;
    clonedHuman.root.add(sh);

    // Keep root scale strictly at 1 so the normalized 1.72m clone is never double-scaled
    clonedHuman.root.scale.setScalar(1);
    clonedHuman.root.position.set(px, 0.04, pz);
    const initialYaw = axis === 'x' ? (dir === 1 ? Math.PI / 2 : -Math.PI / 2) : dir === 1 ? 0 : Math.PI;
    clonedHuman.root.rotation.y = initialYaw;
    group.add(clonedHuman.root);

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
      y: 0.04,
      vx: 0,
      vz: 0,
      vy: 0,
      mass: 58 + bmiIndex * 8,
      radius: 0.44,
      state: 'normal',
      stateTimer: 0,
      fallPitch: 0,
      tumbleYaw: 0,
      panicX: px,
      panicZ: pz,
      axis,
      min,
      max,
      dir,
      speed,
      yaw: initialYaw,
      hScale: heightScale,
      wScale: 1.0,
      phase: nextRand() * Math.PI * 2,
      isTalking: activity === 'talk' || activity === 'shopkeeper',
      headYaw: 0,
      waveWeight: 0,
      reactCooldown: 0,
      activeReaction: 'none',
      animAccum: 0,
      frameSlot: i % 3,
      model: clonedHuman,
    });
  }

  let crowdFrame = 0;

  const update = (
    dt: number,
    _elapsed: number,
    playerX: number,
    playerZ: number,
    _timeOfDay = 12,
    playerSpeed = 0,
    getGroundY?: (x: number, z: number) => number,
    actorCullDistance?: number,
  ) => {
    const npcCull = Math.min(100, WORLD_CONFIG.npcActiveRadius, actorCullDistance ?? 100);
    // Strict BGMI / Free Fire 100m cutoff: hide & skip all physics, AI & AnimationMixer updates
    const cullDist = npcCull + 100;
    const dxCenter = Math.abs(playerX - centerX);
    if (dxCenter > cullDist) {
      group.visible = false;
      return;
    }
    group.visible = true;

    crowdFrame++;

    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      const distToPlayer = Math.hypot(playerX - a.x, playerZ - a.z);

      // Distance culling & mixer pause beyond Tier 3 actor distance
      if (distToPlayer > npcCull) {
        a.model.root.visible = false;
        continue;
      }
      a.model.root.visible = true;

      const groundY = getGroundY ? getGroundY(a.x, a.z) : 0.04;

      // Handle speed-scaled impact knockback states (speed-scaled vehicle physics integration)
      if (a.state === 'airborne') {
        a.vy -= 9.81 * dt;
        const drag = Math.exp(-0.35 * dt);
        a.vx *= drag;
        a.vz *= drag;
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        a.y += a.vy * dt;
        a.fallPitch += (Math.PI * 0.5 - a.fallPitch) * Math.min(1, dt * 6.5);
        a.tumbleYaw += dt * 5.2;
        if (a.y <= groundY + 0.14) {
          a.y = groundY + 0.14;
          if (Math.abs(a.vy) > 3.1) {
            a.vy = -a.vy * 0.28;
          } else {
            a.vy = 0;
            const fric = Math.max(0, 1 - dt * 5.4);
            a.vx *= fric;
            a.vz *= fric;
            if (Math.hypot(a.vx, a.vz) < 0.75) {
              a.state = 'downed';
              a.stateTimer = 8.5;
              a.vx = 0;
              a.vz = 0;
            }
          }
        }
        a.model.root.position.set(a.x, a.y, a.z);
        a.model.root.rotation.set(a.fallPitch, a.tumbleYaw, 0);
        continue;
      }

      if (a.state === 'downed') {
        a.y = groundY + 0.14;
        a.fallPitch = Math.PI * 0.5;
        a.vx = 0;
        a.vz = 0;
        a.stateTimer -= dt;
        if (a.stateTimer <= 0) {
          a.state = 'normal';
          a.fallPitch = 0;
          a.y = groundY;
        }
        a.model.root.position.set(a.x, a.y, a.z);
        a.model.root.rotation.set(a.fallPitch, a.yaw, 0);
        continue;
      }

      if (a.state === 'stagger') {
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        const dec = Math.max(0, 1 - dt * 5.5);
        a.vx *= dec;
        a.vz *= dec;
        a.y = groundY;
        a.stateTimer -= dt;
        if (a.stateTimer <= 0) {
          a.state = 'normal';
        }
        a.model.root.position.set(a.x, a.y, a.z);
        a.model.root.rotation.set(0, a.yaw, 0);
        a.model.update(dt, 0.4, false);
        continue;
      }

      if (a.state === 'panic') {
        const pdx = a.x - a.panicX;
        const pdz = a.z - a.panicZ;
        const pd = Math.hypot(pdx, pdz) || 1;
        const runSpd = Math.max(3.8, a.speed * 2.4);
        const tvx = (pdx / pd) * runSpd;
        const tvz = (pdz / pd) * runSpd;
        const k = Math.min(1, dt * 8);
        a.vx += (tvx - a.vx) * k;
        a.vz += (tvz - a.vz) * k;
        a.x += a.vx * dt;
        a.z += a.vz * dt;
        a.y = groundY;
        a.yaw = Math.atan2(a.vx, a.vz);
        a.stateTimer -= dt;
        if (a.stateTimer <= 0) {
          a.state = 'normal';
        }
        a.model.root.position.set(a.x, a.y, a.z);
        a.model.root.rotation.set(0, a.yaw, 0);
        a.model.update(dt, runSpd, false);
        continue;
      }

      // Normal walking movement & grounding
      if (a.y > groundY) {
        a.vy -= 9.81 * dt;
        a.y = Math.max(groundY, a.y + a.vy * dt);
      } else {
        a.y = groundY;
        a.vy = 0;
      }

      let desVx = 0;
      let desVz = 0;
      if (a.speed > 0.05) {
        if (a.axis === 'x') {
          if (a.x > a.max) a.dir = -1;
          else if (a.x < a.min) a.dir = 1;
          desVx = a.dir * a.speed;
          a.yaw = a.dir === 1 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          if (a.z > a.max) a.dir = -1;
          else if (a.z < a.min) a.dir = 1;
          desVz = a.dir * a.speed;
          a.yaw = a.dir === 1 ? 0 : Math.PI;
        }
      }

      const accelK = Math.min(1, dt * 9.0);
      a.vx += (desVx - a.vx) * accelK;
      a.vz += (desVz - a.vz) * accelK;
      a.x += a.vx * dt;
      a.z += a.vz * dt;

      // Smart NPC perception: head-look tracking toward nearby player
      const dx = playerX - a.x;
      const dz = playerZ - a.z;
      let targetHeadYaw = 0;
      if (distToPlayer < 9.5) {
        const angToPlayer = Math.atan2(dx, dz);
        let rel = angToPlayer - a.yaw;
        if (Number.isFinite(rel)) {
          let guard = 0;
          while (rel > Math.PI && guard++ < 200) rel -= Math.PI * 2;
          while (rel < -Math.PI && guard++ < 200) rel += Math.PI * 2;
        } else {
          rel = 0;
        }
        if (Math.abs(rel) < Math.PI * 0.65 || distToPlayer < 3.5) {
          targetHeadYaw = THREE.MathUtils.clamp(rel, -0.85, 0.85);
        }
      }
      a.headYaw = THREE.MathUtils.lerp(a.headYaw, targetHeadYaw, Math.min(1, dt * 6.0));

      // Apply positions & rotations to real 3D model
      a.model.root.position.set(a.x, a.y, a.z);
      a.model.root.rotation.set(0, a.yaw, 0);

      // Head-look tracking on the skeleton
      if (a.model.head && Math.abs(a.headYaw) > 0.01) {
        a.model.head.rotation.y = a.headYaw;
      }

      // Throttle AnimationMixer updates proportionally to active Tier 3 distance
      const curSpeed = Math.hypot(a.vx, a.vz);
      a.animAccum += dt;
      const fullAnimDist = Math.min(45, npcCull * 0.35);
      const midAnimDist = Math.min(110, npcCull * 0.92);
      if (distToPlayer <= fullAnimDist) {
        a.model.update(a.animAccum, curSpeed, a.isTalking);
        a.animAccum = 0;
      } else if (distToPlayer <= midAnimDist) {
        const stride = distToPlayer <= (fullAnimDist + midAnimDist) * 0.5 ? 2 : 3;
        if ((crowdFrame + a.frameSlot) % stride === 0) {
          a.model.update(a.animAccum, curSpeed, a.isTalking);
          a.animAccum = 0;
        }
      } else {
        a.animAccum = 0;
      }
    }
  };

  const dispose = () => {
    shadowTex.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
    for (const a of agents) {
      a.model.mixer.stopAllAction();
    }
  };

  return { group, people: agents, update, dispose };
}
