import * as THREE from 'three';
import { GameTextures } from '../textures';
import { VehicleKind } from '../types';
import { buildCockpitInterior, CockpitInteriorRig } from './vehicleInterior';
import { modelAssetCache, HumanLimbName } from '../rendering/modelAssetCache';
import { createBlobShadowMesh } from '../rendering/materialCache';

export interface GenericVehicleRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  exteriorShell?: THREE.Group;
  cockpit?: CockpitInteriorRig;
  boundingRadius: number;
  visualCenterY: number;
  wheelbase: number;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  getDriverDoorPivot?: () => THREE.Group | undefined;
  headlightGlowLeft: THREE.Mesh;
  headlightGlowRight: THREE.Mesh;
  headlightMat?: THREE.MeshStandardMaterial;
  brakeLightMat?: THREE.MeshStandardMaterial;
  leftSignalMat?: THREE.MeshStandardMaterial;
  rightSignalMat?: THREE.MeshStandardMaterial;
  mainRotor?: THREE.Group;
  tailRotor?: THREE.Group;
  riderGroup?: THREE.Group;
  driverGroup?: THREE.Group;
  modelClass?: 'cycle' | 'scooter' | 'motorcycle' | 'car' | 'heavy' | 'aircraft';
  dispose: () => void;
}

export interface CharacterRig {
  root: THREE.Group;
  head: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftForearm?: THREE.Object3D;
  rightForearm?: THREE.Object3D;
  rightHandSocket?: THREE.Group;
  leftHandSocket?: THREE.Group;
  mouth?: THREE.Object3D;
  phoneProp?: THREE.Group;
  coatMat?: THREE.MeshStandardMaterial;
  pantMat?: THREE.MeshStandardMaterial;
  capMat?: THREE.MeshStandardMaterial;
  shoeMat?: THREE.MeshStandardMaterial;
  scarfTail?: THREE.Group;
  mixer?: THREE.AnimationMixer;
  actions?: Map<string, THREE.AnimationAction>;
  usesGlbRig?: boolean;
  hasVisibleMesh?: boolean;
  getHasVisibleMesh?: () => boolean;
  setCharLimbPose?: (limb: HumanLimbName, rx: number, ry: number, rz: number) => void;
  playClip?: (name: string, fadeSec?: number) => void;
  updateAnimation?: (dt: number, speed?: number, isTalking?: boolean, skipLimbProcedural?: boolean) => void;
  dispose: () => void;
}

const faceTextureCache = new Map<string, THREE.CanvasTexture>();
const plateTextureCache = new Map<string, THREE.CanvasTexture>();

let sharedDriverTorsoGeo: THREE.BoxGeometry | null = null;
let sharedDriverHeadGeo: THREE.SphereGeometry | null = null;
let sharedDriverShirtMats: THREE.MeshStandardMaterial[] | null = null;
let sharedDriverSkinMat: THREE.MeshStandardMaterial | null = null;
let sharedDriverHairMat: THREE.MeshStandardMaterial | null = null;

function populateCompactSeatedDriver(driverGroup: THREE.Group, variantIndex: number): void {
  if (!sharedDriverTorsoGeo) sharedDriverTorsoGeo = new THREE.BoxGeometry(0.32, 0.36, 0.2);
  if (!sharedDriverHeadGeo) sharedDriverHeadGeo = new THREE.SphereGeometry(0.115, 8, 8);
  if (!sharedDriverShirtMats) {
    sharedDriverShirtMats = [
      new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.78 }),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 }),
    ];
  }
  if (!sharedDriverSkinMat) sharedDriverSkinMat = new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.78 });
  if (!sharedDriverHairMat) sharedDriverHairMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });

  const shirtMat = sharedDriverShirtMats[Math.abs(variantIndex) % sharedDriverShirtMats.length];
  const torso = new THREE.Mesh(sharedDriverTorsoGeo, shirtMat);
  torso.position.set(0, 0.18, 0);
  const head = new THREE.Mesh(sharedDriverHeadGeo, sharedDriverSkinMat);
  head.position.set(0, 0.48, 0.02);
  const hair = new THREE.Mesh(sharedDriverHeadGeo, sharedDriverHairMat);
  hair.scale.set(1.04, 0.72, 1.04);
  hair.position.set(0, 0.52, 0.0);
  driverGroup.add(torso, head, hair);
}

export function getLicensePlateTexture(isCommercial: boolean, code: string): THREE.CanvasTexture {
  const key = `${isCommercial ? 'C' : 'P'}_${code}`;
  const cached = plateTextureCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = isCommercial ? '#facc15' : '#f8fafc';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 250, 58);
  // Blue IND strip
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(6, 6, 26, 52);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('IND', 19, 44);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(code, 144, 34);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  plateTextureCache.set(key, tex);
  return tex;
}

export function getExpressiveFaceTexture(variant: 'smile' | 'focus' | 'cheer' = 'smile'): THREE.CanvasTexture {
  const cached = faceTextureCache.get(variant);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const skinGrad = ctx.createLinearGradient(0, 0, 0, 128);
  skinGrad.addColorStop(0, '#ecc5a4');
  skinGrad.addColorStop(0.55, '#e2b28b');
  skinGrad.addColorStop(1, '#d39f77');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 256, 128);

  const cx = 128;

  ctx.fillStyle = 'rgba(222, 118, 108, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx - 22, 74, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 22, 74, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#2d2019';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  const browTilt = variant === 'focus' ? 2.5 : -1.5;
  ctx.beginPath();
  ctx.moveTo(cx - 22, 48 + browTilt);
  ctx.quadraticCurveTo(cx - 14, 43, cx - 7, 48 - browTilt * 0.4);
  ctx.moveTo(cx + 7, 48 - browTilt * 0.4);
  ctx.quadraticCurveTo(cx + 14, 43, cx + 22, 48 + browTilt);
  ctx.stroke();

  for (const ex of [cx - 14, cx + 14]) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, 60, 7.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#2b1e16';
    ctx.beginPath();
    ctx.arc(ex, 60.5, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 60.5, 2.0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.2, 58.6, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#1f1611';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(ex, 60, 7.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }

  ctx.strokeStyle = '#b9825a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, 62);
  ctx.lineTo(cx - 2, 74);
  ctx.quadraticCurveTo(cx, 76.5, cx + 3.5, 74);
  ctx.stroke();

  if (variant === 'cheer') {
    ctx.fillStyle = '#7f2424';
    ctx.beginPath();
    ctx.arc(cx, 84, 10, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(cx - 7.5, 84, 15, 3.2);
  } else if (variant === 'focus') {
    ctx.strokeStyle = '#7c3a2d';
    ctx.lineWidth = 3.0;
    ctx.beginPath();
    ctx.moveTo(cx - 8, 86);
    ctx.quadraticCurveTo(cx, 88.5, cx + 8, 86);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#8a352d';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(cx - 10, 84);
    ctx.quadraticCurveTo(cx, 93, cx + 10, 84);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  faceTextureCache.set(variant, tex);
  return tex;
}

export function getVehicleDisplayName(kind: VehicleKind): string {
  if (kind === 'jcb') return 'Yellow JCB';
  const spec = modelAssetCache.getVehicleSpecForKind(kind, 0);
  return spec.displayName;
}

export function getVehicleCollisionRadius(kind: VehicleKind): number {
  switch (kind) {
    case 'motorbike':
    case 'scooter':
      return 0.95;
    case 'bus':
      return 4.8;
    case 'matador':
    case 'ambulance':
    case 'van':
      return 2.45;
    case 'army_truck':
    case 'armored_apc':
    case 'dump_truck':
    case 'concrete_mixer':
      return 2.85;
    case 'bulldozer':
    case 'road_roller':
      return 2.35;
    case 'jcb':
      return 2.15;
    case 'helicopter':
      return 3.6;
    case 'boat':
      return 2.4;
    default:
      return 2.1;
  }
}

/**
 * Creates a real 3D vehicle instance loaded from /assets/vehicles/ (.glb)
 * with zero primitive box fallbacks.
 */
export function createRoadVehicle(
  kind: Exclude<VehicleKind, 'jcb'>,
  textures: GameTextures,
  colorOverride?: number,
  varietyIndex = 0,
  glbFileName?: string,
): GenericVehicleRig {
  const cloned = glbFileName
    ? modelAssetCache.cloneVehicleRigByFileName(glbFileName, colorOverride)
    : modelAssetCache.cloneVehicleRig(kind, colorOverride, varietyIndex);

  // GTA III / Vice City style shared contact blob shadow decal flat at y + 0.03
  const contactRadius = cloned.boundingRadius * 1.12;
  const shadowMesh = createBlobShadowMesh(contactRadius * 0.72, contactRadius * 1.05, 0.03, 0.56);
  cloned.root.add(shadowMesh);

  // Headlight glows at front of vehicle
  const headlightGeo = new THREE.PlaneGeometry(0.55, 0.55);
  const headlightGlowMat = new THREE.MeshBasicMaterial({
    map: textures.particleSoft,
    color: 0xfff6dd,
    transparent: true,
    opacity: 0.82,
    depthWrite: false,
  });
  const headlightGlowLeft = new THREE.Mesh(headlightGeo, headlightGlowMat);
  const headlightGlowRight = new THREE.Mesh(headlightGeo, headlightGlowMat);
  headlightGlowLeft.position.set(-0.7, 0.65, cloned.boundingRadius * 0.85);
  headlightGlowRight.position.set(0.7, 0.65, cloned.boundingRadius * 0.85);
  cloned.bodyPivot.add(headlightGlowLeft, headlightGlowRight);

  // Dedicated rider & driver seats
  const riderGroup = new THREE.Group();
  riderGroup.position.set(0, 0.55, 0);
  cloned.bodyPivot.add(riderGroup);

  const isTwoWheeler = cloned.spec.physicsClass === 'cycle' || cloned.spec.physicsClass === 'scooter' || cloned.spec.physicsClass === 'motorcycle';

  const driverGroup = new THREE.Group();
  const driverSeatY = cloned.spec.physicsClass === 'heavy' ? 1.15 : 0.48;
  const driverSeatZ = cloned.spec.physicsClass === 'heavy' ? cloned.spec.targetLength * 0.28 : 0.06;
  driverGroup.position.set(-0.34, driverSeatY, driverSeatZ);
  if (!isTwoWheeler && cloned.spec.physicsClass !== 'aircraft') {
    populateCompactSeatedDriver(driverGroup, varietyIndex);
  }
  driverGroup.visible = false;
  cloned.bodyPivot.add(driverGroup);
  let cockpit: CockpitInteriorRig | undefined;
  if (!isTwoWheeler && cloned.spec.physicsClass !== 'aircraft') {
    cockpit = buildCockpitInterior(kind);
    cockpit.group.position.set(0, 0.45, -0.1);
    cockpit.group.visible = false;
    cloned.bodyPivot.add(cockpit.group);
  }

  return {
    root: cloned.root,
    bodyPivot: cloned.bodyPivot,
    exteriorShell: cloned.bodyPivot,
    cockpit,
    boundingRadius: cloned.boundingRadius,
    visualCenterY: 0.6,
    wheelbase: cloned.spec.targetLength * 0.58,
    wheels: cloned.wheels,
    frontWheelPivots: cloned.frontWheelPivots,
    getDriverDoorPivot: () => cloned.driverDoorPivot,
    headlightGlowLeft,
    headlightGlowRight,
    headlightMat: cloned.headlightMat,
    brakeLightMat: cloned.brakeLightMat,
    mainRotor: cloned.mainRotor,
    tailRotor: cloned.tailRotor,
    riderGroup,
    driverGroup,
    modelClass: cloned.spec.physicsClass,
    dispose: () => {
      // shadowMesh uses shared cached blob geometry & material — do not dispose it per vehicle
      headlightGeo.dispose();
      headlightGlowMat.dispose();
      cloned.headlightMat?.dispose();
      cloned.brakeLightMat?.dispose();
    },
  };
}

export function createTwoWheeler(
  kind: 'motorbike' | 'scooter',
  textures: GameTextures,
  colorOverride?: number,
): GenericVehicleRig {
  return createRoadVehicle(kind, textures, colorOverride);
}

export function createArmyHelicopter(textures: GameTextures): GenericVehicleRig {
  return createRoadVehicle('helicopter', textures, 0x3d4734);
}

export function createCoastalBoat(textures: GameTextures, colorOverride?: number): GenericVehicleRig {
  return createRoadVehicle('sedan', textures, colorOverride ?? 0x1d4ed8);
}

/**
 * Creates a real 3D human character instance loaded from /assets/characters/ (.glb)
 * with zero primitive box fallbacks.
 */
export function createPersonCharacter(
  coatColor: number,
  capColor: number,
  textures?: Pick<GameTextures, 'contactShadow'> | null,
  isPlayer = false,
  isSoldier = false,
  bmiIndex?: number,
  heightScale?: number,
  onAttach?: (rig: {
    leftLeg: THREE.Object3D;
    rightLeg: THREE.Object3D;
    leftArm: THREE.Object3D;
    rightArm: THREE.Object3D;
  }) => void,
): CharacterRig {
  let rigRef: CharacterRig | null = null;
  const cloned = modelAssetCache.cloneHumanCharacter({
    isPlayer,
    isSoldier,
    coatColor,
    capColor,
    bmiIndex,
    heightScale,
    onAttach: (res) => {
      if (rigRef) {
        rigRef.head = res.head;
        rigRef.leftLeg = res.leftLeg;
        rigRef.rightLeg = res.rightLeg;
        rigRef.leftArm = res.leftArm;
        rigRef.rightArm = res.rightArm;
        rigRef.leftForearm = res.leftForearm;
        rigRef.rightForearm = res.rightForearm;
        rigRef.mouth = res.mouth;
        rigRef.coatMat = res.coatMat;
        rigRef.pantMat = res.pantMat;
        rigRef.usesGlbRig = Boolean(res.usesGlbRig);
        rigRef.hasVisibleMesh = Boolean(res.hasVisibleMesh);
      }
      onAttach?.(res);
    },
  });

  // GTA III / Vice City shared contact blob shadow decal beneath character feet
  const sh = createBlobShadowMesh(0.52, 0.52, 0.03, isPlayer ? 0.6 : 0.48);
  cloned.root.add(sh);

  // Real 3D phone prop in hand
  const phoneProp = new THREE.Group();
  phoneProp.name = 'phone_prop';
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.075, 0.14, 0.009),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.8 }),
  );
  const phoneScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.068, 0.13),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 1.6 }),
  );
  phoneScreen.position.z = 0.006;
  phoneProp.add(phoneBody, phoneScreen);
  phoneProp.position.set(0, 0.05, 0.06);
  phoneProp.rotation.set(-0.35, 0, 0);
  phoneProp.visible = false;
  if (cloned.rightHandSocket) {
    cloned.rightHandSocket.add(phoneProp);
  } else {
    cloned.root.add(phoneProp);
  }

  // Clean avatar silhouette (no boxy black chest/back scarf mesh)
  const scarfTail: THREE.Group | undefined = undefined;

  rigRef = {
    root: cloned.root,
    head: cloned.head,
    leftLeg: cloned.leftLeg,
    rightLeg: cloned.rightLeg,
    leftArm: cloned.leftArm,
    rightArm: cloned.rightArm,
    leftForearm: cloned.leftForearm,
    rightForearm: cloned.rightForearm,
    rightHandSocket: cloned.rightHandSocket,
    leftHandSocket: new THREE.Group(),
    mouth: cloned.mouth,
    phoneProp,
    coatMat: cloned.coatMat,
    pantMat: cloned.pantMat,
    capMat: undefined,
    shoeMat: undefined,
    scarfTail,
    mixer: cloned.mixer,
    actions: cloned.actions,
    usesGlbRig: cloned.usesGlbRig,
    hasVisibleMesh: cloned.hasVisibleMesh,
    getHasVisibleMesh: () => cloned.hasVisibleMesh,
    setCharLimbPose: cloned.setCharLimbPose,
    playClip: cloned.playClip,
    updateAnimation: cloned.update,
    dispose: () => {
      cloned.mixer.stopAllAction();
      phoneBody.geometry.dispose();
      (phoneBody.material as THREE.Material).dispose();
      phoneScreen.geometry.dispose();
      (phoneScreen.material as THREE.Material).dispose();
    },
  };
  return rigRef;
}
