import * as THREE from 'three';
import { GameTextures } from '../textures';
import { VehicleKind } from '../types';
import { buildCockpitInterior, CockpitInteriorRig } from './vehicleInterior';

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
  dispose: () => void;
}

export interface CharacterRig {
  root: THREE.Group;
  head: THREE.Mesh;
  leftLeg: THREE.Mesh;
  rightLeg: THREE.Mesh;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftForearm?: THREE.Object3D;
  rightForearm?: THREE.Object3D;
  mouth?: THREE.Mesh;
  phoneProp?: THREE.Group;
  coatMat?: THREE.MeshStandardMaterial;
  pantMat?: THREE.MeshStandardMaterial;
  capMat?: THREE.MeshStandardMaterial;
  shoeMat?: THREE.MeshStandardMaterial;
  scarfTail?: THREE.Group;
  dispose: () => void;
}

const faceTextureCache = new Map<string, THREE.CanvasTexture>();
const plateTextureCache = new Map<string, THREE.CanvasTexture>();

function getLicensePlateTexture(isCommercial: boolean, code: string): THREE.CanvasTexture {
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

  // Warm natural skin base across the full sphere wrap
  const skinGrad = ctx.createLinearGradient(0, 0, 0, 128);
  skinGrad.addColorStop(0, '#ecc5a4');
  skinGrad.addColorStop(0.55, '#e2b28b');
  skinGrad.addColorStop(1, '#d39f77');
  ctx.fillStyle = skinGrad;
  ctx.fillRect(0, 0, 256, 128);

  // Face features centered at u = 0.5 (x = 128, which maps to +Z when sphere is rotated -Math.PI/2 around Y)
  const cx = 128;

  // Soft rosy cheeks
  ctx.fillStyle = 'rgba(222, 118, 108, 0.34)';
  ctx.beginPath();
  ctx.ellipse(cx - 22, 74, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + 22, 74, 9, 5.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Expressive eyebrows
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

  // Whites of eyes
  for (const ex of [cx - 14, cx + 14]) {
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.ellipse(ex, 60, 7.2, 5.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Dark brown iris & pupil
    ctx.fillStyle = '#2b1e16';
    ctx.beginPath();
    ctx.arc(ex, 60.5, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex, 60.5, 2.0, 0, Math.PI * 2);
    ctx.fill();

    // Eye catchlight sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 1.2, 58.6, 1.3, 0, Math.PI * 2);
    ctx.fill();

    // Upper eyelid line
    ctx.strokeStyle = '#1f1611';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.arc(ex, 60, 7.2, Math.PI * 1.1, Math.PI * 1.9);
    ctx.stroke();
  }

  // Subtle sculpted nose
  ctx.strokeStyle = '#b9825a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(cx, 62);
  ctx.lineTo(cx - 2, 74);
  ctx.quadraticCurveTo(cx, 76.5, cx + 3.5, 74);
  ctx.stroke();

  // Mouth expression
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

type RoadSpecKey = Exclude<VehicleKind, 'jcb' | 'motorbike' | 'scooter' | 'helicopter' | 'boat'>;

const VEHICLE_SPECS: Record<
  RoadSpecKey,
  {
    name: string;
    bodyColor: number;
    accentColor: number;
    length: number;
    width: number;
    height: number;
    cabinLen: number;
    cabinHeight: number;
    cabinZ: number;
    wheelR: number;
    wheelW: number;
    isTaxi?: boolean;
    isVan?: boolean;
    isPickup?: boolean;
    isSuv?: boolean;
    isAmbulance?: boolean;
    isArmyTruck?: boolean;
    isArmyJeep?: boolean;
    isApc?: boolean;
    isBus?: boolean;
    isMatador?: boolean;
    isDumpTruck?: boolean;
    isConcreteMixer?: boolean;
    isRoadRoller?: boolean;
    isBulldozer?: boolean;
    luxuryBrand?: 'audi' | 'mercedes' | 'bmw';
  }
> = {
  sedan: {
    name: 'Red Sedan',
    bodyColor: 0xb83330,
    accentColor: 0x262b31,
    length: 4.35,
    width: 1.82,
    height: 0.62,
    cabinLen: 2.15,
    cabinHeight: 0.58,
    cabinZ: -0.15,
    wheelR: 0.34,
    wheelW: 0.24,
  },
  taxi: {
    name: 'City Taxi',
    bodyColor: 0xeaf0f6,
    accentColor: 0xf59e0b,
    length: 4.15,
    width: 1.78,
    height: 0.62,
    cabinLen: 2.2,
    cabinHeight: 0.62,
    cabinZ: -0.12,
    wheelR: 0.33,
    wheelW: 0.23,
    isTaxi: true,
  },
  suv: {
    name: 'Green 4×4 SUV',
    bodyColor: 0x245646,
    accentColor: 0x1e2428,
    length: 4.55,
    width: 1.98,
    height: 0.78,
    cabinLen: 2.85,
    cabinHeight: 0.72,
    cabinZ: -0.35,
    wheelR: 0.42,
    wheelW: 0.3,
    isSuv: true,
  },
  van: {
    name: 'Valley Van',
    bodyColor: 0xeae5dc,
    accentColor: 0x3b6380,
    length: 4.85,
    width: 1.94,
    height: 0.9,
    cabinLen: 4.2,
    cabinHeight: 0.92,
    cabinZ: -0.08,
    wheelR: 0.38,
    wheelW: 0.26,
    isVan: true,
  },
  pickup: {
    name: 'Amber Pickup',
    bodyColor: 0xc96d29,
    accentColor: 0x4f3828,
    length: 4.6,
    width: 1.9,
    height: 0.68,
    cabinLen: 1.65,
    cabinHeight: 0.68,
    cabinZ: 0.45,
    wheelR: 0.4,
    wheelW: 0.28,
    isPickup: true,
  },
  ambulance: {
    name: 'Hospital Ambulance',
    bodyColor: 0xf4f7fb,
    accentColor: 0xd62828,
    length: 5.1,
    width: 2.04,
    height: 1.0,
    cabinLen: 4.4,
    cabinHeight: 1.05,
    cabinZ: -0.1,
    wheelR: 0.4,
    wheelW: 0.28,
    isAmbulance: true,
  },
  bus: {
    name: 'Public City Bus',
    bodyColor: 0xf4b942,
    accentColor: 0x0f766e,
    length: 9.8,
    width: 2.55,
    height: 1.45,
    cabinLen: 9.4,
    cabinHeight: 1.38,
    cabinZ: 0.0,
    wheelR: 0.52,
    wheelW: 0.34,
    isBus: true,
  },
  matador: {
    name: 'J&K Matador',
    bodyColor: 0xf8fafc,
    accentColor: 0x0284c7,
    length: 5.65,
    width: 2.06,
    height: 1.05,
    cabinLen: 4.95,
    cabinHeight: 1.02,
    cabinZ: -0.04,
    wheelR: 0.39,
    wheelW: 0.26,
    isMatador: true,
  },
  audi: {
    name: 'Audi R8 V10',
    bodyColor: 0xdc2626,
    accentColor: 0x111827,
    length: 4.55,
    width: 1.98,
    height: 0.52,
    cabinLen: 2.05,
    cabinHeight: 0.48,
    cabinZ: -0.15,
    wheelR: 0.35,
    wheelW: 0.28,
    luxuryBrand: 'audi',
  },
  mercedes: {
    name: 'Mercedes-AMG GT',
    bodyColor: 0xe2e8f0,
    accentColor: 0x0f172a,
    length: 4.65,
    width: 1.96,
    height: 0.54,
    cabinLen: 1.95,
    cabinHeight: 0.5,
    cabinZ: -0.35,
    wheelR: 0.35,
    wheelW: 0.27,
    luxuryBrand: 'mercedes',
  },
  bmw: {
    name: 'BMW M4 Coupé',
    bodyColor: 0x1d4ed8,
    accentColor: 0x0f172a,
    length: 4.62,
    width: 1.94,
    height: 0.55,
    cabinLen: 2.08,
    cabinHeight: 0.5,
    cabinZ: -0.22,
    wheelR: 0.35,
    wheelW: 0.27,
    luxuryBrand: 'bmw',
  },
  army_truck: {
    name: 'Army Troop Truck',
    bodyColor: 0x4b583d,
    accentColor: 0x2f3626,
    length: 6.4,
    width: 2.35,
    height: 1.05,
    cabinLen: 1.8,
    cabinHeight: 1.1,
    cabinZ: 2.0,
    wheelR: 0.52,
    wheelW: 0.36,
    isArmyTruck: true,
  },
  army_jeep: {
    name: 'Army Armored Jeep',
    bodyColor: 0x526143,
    accentColor: 0x2c3324,
    length: 4.15,
    width: 1.9,
    height: 0.78,
    cabinLen: 2.2,
    cabinHeight: 0.74,
    cabinZ: -0.25,
    wheelR: 0.44,
    wheelW: 0.3,
    isArmyJeep: true,
  },
  armored_apc: {
    name: 'Armored Patrol APC',
    bodyColor: 0x3e4a34,
    accentColor: 0x252c20,
    length: 5.8,
    width: 2.45,
    height: 1.25,
    cabinLen: 3.4,
    cabinHeight: 0.58,
    cabinZ: -0.1,
    wheelR: 0.56,
    wheelW: 0.4,
    isApc: true,
  },
  dump_truck: {
    name: 'Heavy Dump Truck',
    bodyColor: 0xe69f17,
    accentColor: 0x262b31,
    length: 7.4,
    width: 2.6,
    height: 1.05,
    cabinLen: 2.1,
    cabinHeight: 1.25,
    cabinZ: 2.45,
    wheelR: 0.58,
    wheelW: 0.42,
    isDumpTruck: true,
  },
  concrete_mixer: {
    name: 'Concrete Mixer Truck',
    bodyColor: 0xe8ecf0,
    accentColor: 0xd97706,
    length: 7.6,
    width: 2.58,
    height: 1.0,
    cabinLen: 2.0,
    cabinHeight: 1.22,
    cabinZ: 2.55,
    wheelR: 0.56,
    wheelW: 0.4,
    isConcreteMixer: true,
  },
  road_roller: {
    name: 'Road Roller Compactor',
    bodyColor: 0xf4b41a,
    accentColor: 0x1f2937,
    length: 4.5,
    width: 2.28,
    height: 0.92,
    cabinLen: 1.65,
    cabinHeight: 1.25,
    cabinZ: -0.6,
    wheelR: 0.62,
    wheelW: 0.48,
    isRoadRoller: true,
  },
  bulldozer: {
    name: 'Crawler Bulldozer',
    bodyColor: 0xefb11d,
    accentColor: 0x22272e,
    length: 5.2,
    width: 2.6,
    height: 1.02,
    cabinLen: 1.85,
    cabinHeight: 1.22,
    cabinZ: -0.45,
    wheelR: 0.5,
    wheelW: 0.58,
    isBulldozer: true,
  },
};

export function getVehicleDisplayName(kind: VehicleKind): string {
  if (kind === 'jcb') return 'Yellow JCB';
  if (kind === 'motorbike') return 'Street Bike';
  if (kind === 'scooter') return 'City Scooter';
  if (kind === 'helicopter') return 'Army Helicopter';
  if (kind === 'boat') return 'Coastal Boat';
  return VEHICLE_SPECS[kind].name;
}

export function getVehicleCollisionRadius(kind: VehicleKind): number {
  switch (kind) {
    case 'motorbike':
    case 'scooter':
      return 0.85;
    case 'bus':
      return 3.1;
    case 'matador':
      return 2.25;
    case 'army_truck':
    case 'armored_apc':
    case 'dump_truck':
    case 'concrete_mixer':
      return 2.45;
    case 'bulldozer':
    case 'road_roller':
      return 2.15;
    case 'jcb':
    case 'ambulance':
    case 'van':
      return 1.95;
    case 'helicopter':
      return 2.6;
    case 'boat':
      return 2.2;
    default:
      return 1.65;
  }
}

/**
 * Builds a sleek, curved, beveled automotive silhouette extruded sideways so
 * cars look like sculpted real-world vehicles instead of plain boxes.
 */
function buildCurvedCarBodyGeo(
  length: number,
  width: number,
  baseY: number,
  beltH: number,
  roofH: number,
  profile: 'sport' | 'sedan' | 'suv' | 'matador' | 'bus',
): THREE.BufferGeometry {
  const halfL = length * 0.5;
  const shape = new THREE.Shape();

  if (profile === 'sport') {
    shape.moveTo(-halfL, baseY + 0.08);
    shape.quadraticCurveTo(-halfL - 0.08, baseY + beltH * 0.55, -halfL + 0.14, baseY + beltH + 0.04);
    shape.lineTo(-halfL + 0.85, baseY + beltH + 0.08);
    shape.quadraticCurveTo(-halfL * 0.25, baseY + roofH + 0.06, halfL * 0.1, baseY + roofH);
    shape.quadraticCurveTo(halfL * 0.48, baseY + beltH + 0.12, halfL * 0.65, baseY + beltH - 0.02);
    shape.quadraticCurveTo(halfL - 0.18, baseY + beltH * 0.65, halfL + 0.08, baseY + 0.28);
    shape.quadraticCurveTo(halfL + 0.12, baseY + 0.06, halfL - 0.15, baseY);
    shape.lineTo(-halfL + 0.18, baseY);
    shape.closePath();
  } else if (profile === 'sedan') {
    shape.moveTo(-halfL, baseY + 0.1);
    shape.quadraticCurveTo(-halfL - 0.08, baseY + beltH * 0.72, -halfL + 0.16, baseY + beltH);
    shape.lineTo(-halfL + 0.88, baseY + beltH + 0.04);
    shape.quadraticCurveTo(-halfL * 0.35, baseY + roofH + 0.08, halfL * 0.12, baseY + roofH);
    shape.quadraticCurveTo(halfL * 0.42, baseY + beltH + 0.08, halfL * 0.56, baseY + beltH - 0.04);
    shape.lineTo(halfL - 0.25, baseY + beltH - 0.1);
    shape.quadraticCurveTo(halfL + 0.08, baseY + beltH * 0.55, halfL + 0.04, baseY + 0.08);
    shape.lineTo(-halfL + 0.12, baseY);
    shape.closePath();
  } else if (profile === 'suv') {
    shape.moveTo(-halfL, baseY + 0.12);
    shape.quadraticCurveTo(-halfL - 0.05, baseY + roofH * 0.75, -halfL + 0.24, baseY + roofH);
    shape.lineTo(halfL * 0.25, baseY + roofH);
    shape.quadraticCurveTo(halfL * 0.48, baseY + roofH - 0.04, halfL * 0.55, baseY + beltH + 0.04);
    shape.lineTo(halfL - 0.22, baseY + beltH - 0.06);
    shape.quadraticCurveTo(halfL + 0.06, baseY + beltH * 0.5, halfL, baseY + 0.08);
    shape.lineTo(-halfL + 0.12, baseY);
    shape.closePath();
  } else if (profile === 'matador') {
    // Classic rounded-nose J&K Matador / Tempo Traveller minibus!
    shape.moveTo(-halfL, baseY + 0.14);
    shape.lineTo(-halfL, baseY + roofH - 0.22);
    shape.quadraticCurveTo(-halfL, baseY + roofH + 0.06, -halfL + 0.42, baseY + roofH + 0.06);
    shape.lineTo(halfL - 0.9, baseY + roofH + 0.06);
    shape.quadraticCurveTo(halfL - 0.42, baseY + roofH, halfL - 0.18, baseY + beltH + 0.14);
    shape.quadraticCurveTo(halfL + 0.12, baseY + beltH * 0.6, halfL + 0.04, baseY + 0.12);
    shape.lineTo(-halfL + 0.12, baseY);
    shape.closePath();
  } else {
    // Aerodynamic rounded public city bus
    shape.moveTo(-halfL, baseY + 0.14);
    shape.lineTo(-halfL, baseY + roofH - 0.25);
    shape.quadraticCurveTo(-halfL, baseY + roofH + 0.08, -halfL + 0.38, baseY + roofH + 0.08);
    shape.lineTo(halfL - 0.48, baseY + roofH + 0.08);
    shape.quadraticCurveTo(halfL + 0.06, baseY + roofH, halfL + 0.08, baseY + roofH - 0.65);
    shape.quadraticCurveTo(halfL + 0.12, baseY + 0.55, halfL + 0.04, baseY + 0.12);
    shape.lineTo(-halfL + 0.1, baseY);
    shape.closePath();
  }

  const extrudeW = width - 0.18;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: extrudeW,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.07,
    bevelSegments: 3,
    curveSegments: 8,
  });
  // Rotate so shape's +X axis maps to vehicle forward (+Z), extrusion along X centered at 0!
  geo.translate(0, 0, -extrudeW * 0.5);
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function createSeatedDriver(track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T): THREE.Group {
  const g = new THREE.Group();
  const coatMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.78 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xc68642, roughness: 0.62 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 }));
  const lipMat = track(new THREE.MeshStandardMaterial({ color: 0x8b3a3a, roughness: 0.45 }));
  const eyeMat = track(new THREE.MeshBasicMaterial({ color: 0x0f172a }));

  const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.52, 0.28)), coatMat);
  torso.position.y = 0.26;
  g.add(torso);

  // Arms reaching forward to steering wheel + hands
  for (const ax of [-0.25, 0.25]) {
    const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.056, 0.048, 0.44, 8)), coatMat);
    arm.position.set(ax, 0.36, 0.16);
    arm.rotation.x = -1.1;
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 6, 6)), skinMat);
    hand.position.set(0, -0.22, 0);
    arm.add(hand);
    g.add(arm);
  }

  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.175, 12, 10)), skinMat);
  head.position.y = 0.68;
  const hair = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.186, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)),
    hairMat,
  );
  hair.position.set(0, 0.7, -0.01);
  g.add(head, hair);

  for (const ex of [-0.06, 0.06]) {
    const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.02, 5, 5)), eyeMat);
    eye.position.set(ex, 0.71, 0.162);
    g.add(eye);
  }
  const nose = new THREE.Mesh(track(new THREE.BoxGeometry(0.03, 0.05, 0.04)), skinMat);
  nose.position.set(0, 0.67, 0.175);
  const mouth = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.02, 0.02)), lipMat);
  mouth.position.set(0, 0.615, 0.162);
  g.add(nose, mouth);
  return g;
}

export function createRoadVehicle(
  kind: Exclude<VehicleKind, 'jcb'>,
  textures: GameTextures,
  colorOverride?: number,
): GenericVehicleRig {
  if (kind === 'motorbike' || kind === 'scooter') {
    return createTwoWheeler(kind, textures, colorOverride);
  }
  if (kind === 'helicopter') {
    return createArmyHelicopter(textures);
  }
  if (kind === 'boat') {
    return createCoastalBoat(textures, colorOverride);
  }

  const spec = VEHICLE_SPECS[kind];
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const exteriorShell = new THREE.Group();
  exteriorShell.name = `exterior_${kind}`;
  bodyPivot.add(exteriorShell);

  const isMilitary = Boolean(spec.isArmyTruck || spec.isArmyJeep || spec.isApc);
  const isLuxury = Boolean(spec.luxuryBrand);
  const paintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: colorOverride ?? spec.bodyColor,
      roughness: isMilitary ? 0.72 : isLuxury ? 0.14 : 0.22,
      metalness: isMilitary ? 0.22 : isLuxury ? 0.72 : 0.38,
      clearcoat: isMilitary ? 0.12 : 1.0,
      clearcoatRoughness: isMilitary ? 0.55 : isLuxury ? 0.05 : 0.11,
      ior: 1.5,
      reflectivity: 0.9,
      envMapIntensity: isMilitary ? 0.7 : 1.35,
    }),
  );
  const trimMat = track(new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.52, metalness: 0.42 }));
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.12, metalness: 1.0, envMapIntensity: 1.4 }));
  const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x16191d, roughness: 0.92, metalness: 0.0 }));
  const rimMat = track(
    new THREE.MeshStandardMaterial({
      color: isMilitary ? 0x3b4730 : isLuxury ? 0xf8fafc : 0xdbe3ec,
      roughness: isMilitary ? 0.55 : 0.18,
      metalness: isMilitary ? 0.45 : 1.0,
      envMapIntensity: 1.3,
    }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: spec.isApc ? 0x263238 : 0x7ab4da,
      roughness: 0.05,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      ior: 1.5,
      reflectivity: 0.92,
      transparent: true,
      opacity: spec.isApc ? 0.85 : 0.54,
      envMapIntensity: 1.45,
    }),
  );
  const headMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfffbeb, emissive: isLuxury ? 0xbae6fd : 0xffd27a, emissiveIntensity: 2.2, roughness: 0.12 }),
  );
  const tailMat = track(
    new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xd9261c, emissiveIntensity: 1.6, roughness: 0.24 }),
  );

  // Soft contact shadow
  const sh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(spec.width * 1.62, spec.length * 1.3)),
    track(new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.58 })),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.04;
  root.add(sh);

  const baseY = spec.wheelR * 0.72;
  const beltH = spec.height;
  const roofH = spec.height + spec.cabinHeight;
  const isConstruction = Boolean(spec.isDumpTruck || spec.isConcreteMixer || spec.isRoadRoller || spec.isBulldozer);
  const useCurvedBody = !isMilitary && !isConstruction && !spec.isPickup && !spec.isAmbulance && !spec.isVan;

  const bodyY = spec.wheelR + spec.height * 0.5 - 0.05;
  const cabTopY = bodyY + spec.height * 0.5 + spec.cabinHeight * 0.5;

  if (useCurvedBody) {
    const profile: 'sport' | 'sedan' | 'suv' | 'matador' | 'bus' = spec.luxuryBrand
      ? 'sport'
      : spec.isBus
        ? 'bus'
        : spec.isMatador
          ? 'matador'
          : spec.isSuv
            ? 'suv'
            : 'sedan';
    const curvedGeo = track(buildCurvedCarBodyGeo(spec.length, spec.width, baseY, beltH, roofH, profile));
    const curvedBody = new THREE.Mesh(curvedGeo, paintMat);
    curvedBody.castShadow = true;
    curvedBody.receiveShadow = true;
    exteriorShell.add(curvedBody);

    // Flush recessed side glass & dark A/B/C pillar frames (no raw sticking-out slab)
    const winFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.45, metalness: 0.55 }));
    const mirrorGlassMat = track(new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.04, metalness: 1.0, clearcoat: 1.0, envMapIntensity: 1.6 }));
    const gLen =
      profile === 'bus'
        ? spec.length * 0.9
        : profile === 'matador'
          ? spec.length * 0.84
          : profile === 'suv'
            ? spec.length * 0.62
            : spec.length * 0.44;
    const gH = profile === 'bus' ? 1.02 : profile === 'matador' ? 0.76 : spec.cabinHeight * 0.64;
    const gY = baseY + beltH + gH * 0.42 + (profile === 'bus' || profile === 'matador' ? -0.14 : 0.02);
    const gZ = profile === 'bus' ? 0.05 : profile === 'matador' ? 0.14 : spec.cabinZ;

    // Dark recessed cabin glass box slightly inset so paint frames it naturally
    const glassWrap = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.width * 0.88, gH, gLen)),
      glassMat,
    );
    glassWrap.position.set(0, gY, gZ);
    exteriorShell.add(glassWrap);

    // Side B-pillar vertical divider + lower window beltline weatherstrip
    const beltTrimGeo = track(new THREE.BoxGeometry(spec.width * 0.9, 0.04, gLen + 0.04));
    const beltTrim = new THREE.Mesh(beltTrimGeo, winFrameMat);
    beltTrim.position.set(0, gY - gH * 0.5, gZ);
    exteriorShell.add(beltTrim);
    if (profile === 'sedan' || profile === 'suv' || profile === 'sport') {
      const bPillarGeo = track(new THREE.BoxGeometry(spec.width * 0.91, gH + 0.03, 0.09));
      const bPillar = new THREE.Mesh(bPillarGeo, winFrameMat);
      bPillar.position.set(0, gY, gZ - 0.04);
      exteriorShell.add(bPillar);
    }

    // Visible interior silhouette through tinted cabin glass (dashboard cowl, steering wheel, seats, headrests)
    if (profile === 'sedan' || profile === 'sport' || profile === 'suv') {
      const intMat = track(new THREE.MeshStandardMaterial({ color: 0x1e2229, roughness: 0.88, metalness: 0.08 }));
      const dash = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.78, 0.24, 0.42)), intMat);
      dash.position.set(0, baseY + beltH + 0.04, gZ + gLen * 0.34);
      const steerRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.145, 0.022, 6, 14)), trimMat);
      steerRing.position.set(-0.34, baseY + beltH + 0.14, gZ + gLen * 0.22);
      steerRing.rotation.x = -0.35;
      exteriorShell.add(dash, steerRing);

      const seatGeo = track(new THREE.BoxGeometry(0.44, 0.44, 0.16));
      const headGeo = track(new THREE.BoxGeometry(0.24, 0.16, 0.12));
      for (const sx of [-0.34, 0.34]) {
        const seatBack = new THREE.Mesh(seatGeo, intMat);
        seatBack.position.set(sx, baseY + beltH + 0.18, gZ + 0.06);
        seatBack.rotation.x = -0.18;
        const hRest = new THREE.Mesh(headGeo, intMat);
        hRest.position.set(sx, baseY + beltH + 0.46, gZ + 0.0);
        exteriorShell.add(seatBack, hRest);
      }
      if (profile !== 'sport') {
        const rearBench = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.7, 0.42, 0.16)), intMat);
        rearBench.position.set(0, baseY + beltH + 0.16, gZ - gLen * 0.28);
        rearBench.rotation.x = -0.14;
        exteriorShell.add(rearBench);
      }
    }

    // Sloped front windshield + rear backlight with subtle frame trim & wiper blades
    if (profile === 'sport' || profile === 'sedan' || profile === 'suv') {
      const wsAngle = profile === 'sport' ? -1.04 : -0.78;
      const ws = new THREE.Mesh(
        track(new THREE.PlaneGeometry(spec.width * 0.76, gH * 1.18)),
        glassMat,
      );
      ws.position.set(0, gY + 0.01, gZ + gLen * 0.53);
      ws.rotation.x = wsAngle;
      const rw = new THREE.Mesh(
        track(new THREE.PlaneGeometry(spec.width * 0.74, gH * 1.06)),
        glassMat,
      );
      rw.position.set(0, gY + 0.02, gZ - gLen * 0.52);
      rw.rotation.x = profile === 'suv' ? Math.PI - 0.18 : Math.PI + 0.72;
      exteriorShell.add(ws, rw);

      // Windshield wiper blades
      const wiperGeo = track(new THREE.BoxGeometry(0.42, 0.022, 0.022));
      for (const wx of [-0.26, 0.24]) {
        const wiper = new THREE.Mesh(wiperGeo, winFrameMat);
        wiper.position.set(wx, baseY + beltH + 0.055, gZ + gLen * 0.58);
        wiper.rotation.y = 0.08;
        wiper.rotation.z = -0.06;
        exteriorShell.add(wiper);
      }

      // Shark-fin roof antenna
      const fin = new THREE.Mesh(track(new THREE.ConeGeometry(0.06, 0.15, 4)), winFrameMat);
      fin.scale.set(0.45, 1, 1.8);
      fin.position.set(0, baseY + roofH + 0.06, gZ - gLen * 0.3);
      exteriorShell.add(fin);
    }

    // SUV anodized roof rails & crossbars
    if (profile === 'suv') {
      const railGeo = track(new THREE.BoxGeometry(0.065, 0.065, gLen * 0.78));
      for (const s of [-1, 1]) {
        const rail = new THREE.Mesh(railGeo, chromeMat);
        rail.position.set(s * (spec.width * 0.35), baseY + roofH + 0.06, gZ - 0.08);
        exteriorShell.add(rail);
      }
      const xBarGeo = track(new THREE.BoxGeometry(spec.width * 0.72, 0.04, 0.09));
      for (const cz of [gZ + gLen * 0.18, gZ - gLen * 0.28]) {
        const xBar = new THREE.Mesh(xBarGeo, winFrameMat);
        xBar.position.set(0, baseY + roofH + 0.075, cz);
        exteriorShell.add(xBar);
      }
    }

    // Sculpted side mirrors: stalk + painted aerodynamic cap + reflective mirror face
    const stalkGeo = track(new THREE.BoxGeometry(0.14, 0.055, 0.065));
    const capGeo = track(new THREE.BoxGeometry(0.22, 0.115, 0.14));
    const mirFaceGeo = track(new THREE.PlaneGeometry(0.18, 0.088));
    for (const s of [-1, 1]) {
      const stalk = new THREE.Mesh(stalkGeo, winFrameMat);
      stalk.position.set(s * (spec.width * 0.46), baseY + beltH + 0.05, gZ + gLen * 0.4);
      const mirCap = new THREE.Mesh(capGeo, paintMat);
      mirCap.position.set(s * (spec.width * 0.55), baseY + beltH + 0.075, gZ + gLen * 0.38);
      const mirGlass = new THREE.Mesh(mirFaceGeo, mirrorGlassMat);
      mirGlass.rotation.y = Math.PI;
      mirGlass.position.set(s * (spec.width * 0.55), baseY + beltH + 0.075, gZ + gLen * 0.38 - 0.072);
      exteriorShell.add(stalk, mirCap, mirGlass);
    }

    // Lower rocker side skirts, front splitter, rear diffuser, chrome exhaust tips & door handles
    if (profile === 'sedan' || profile === 'sport' || profile === 'suv') {
      const skirtGeo = track(new THREE.BoxGeometry(spec.width * 0.99, 0.09, spec.length * 0.6));
      const skirt = new THREE.Mesh(skirtGeo, trimMat);
      skirt.position.set(0, baseY + 0.06, 0);
      const splitter = new THREE.Mesh(
        track(new THREE.BoxGeometry(spec.width * 0.96, 0.055, 0.24)),
        winFrameMat,
      );
      splitter.position.set(0, baseY + 0.02, spec.length * 0.5 + 0.02);
      const diffuser = new THREE.Mesh(
        track(new THREE.BoxGeometry(spec.width * 0.86, 0.14, 0.16)),
        winFrameMat,
      );
      diffuser.position.set(0, baseY + 0.09, -spec.length * 0.5 - 0.01);
      // Diffuser vertical fins
      const finGeo = track(new THREE.BoxGeometry(0.03, 0.12, 0.14));
      for (const fx of [-0.36, -0.12, 0.12, 0.36]) {
        const dFin = new THREE.Mesh(finGeo, winFrameMat);
        dFin.position.set(fx, baseY + 0.085, -spec.length * 0.5 - 0.04);
        exteriorShell.add(dFin);
      }
      // Twin or Quad chrome exhaust tips
      const exGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.18, 10));
      exGeo.rotateX(Math.PI / 2);
      const boreGeo = track(new THREE.CylinderGeometry(0.038, 0.038, 0.19, 8));
      boreGeo.rotateX(Math.PI / 2);
      const exOffsets = spec.luxuryBrand ? [-0.58, -0.44, 0.44, 0.58] : [-0.46, 0.46];
      for (const exX of exOffsets) {
        const tip = new THREE.Mesh(exGeo, chromeMat);
        tip.position.set(exX, baseY + 0.075, -spec.length * 0.5 - 0.06);
        const bore = new THREE.Mesh(boreGeo, winFrameMat);
        bore.position.set(exX, baseY + 0.075, -spec.length * 0.5 - 0.065);
        exteriorShell.add(tip, bore);
      }

      const handleGeo = track(new THREE.BoxGeometry(0.05, 0.035, 0.18));
      exteriorShell.add(skirt, splitter, diffuser);
      for (const s of [-1, 1]) {
        const h1 = new THREE.Mesh(handleGeo, chromeMat);
        h1.position.set(s * (spec.width * 0.49), baseY + beltH - 0.12, gZ + 0.18);
        exteriorShell.add(h1);
        if (profile !== 'sport') {
          const h2 = new THREE.Mesh(handleGeo, chromeMat);
          h2.position.set(s * (spec.width * 0.49), baseY + beltH - 0.12, gZ - 0.52);
          exteriorShell.add(h2);
        }
      }
    } else {
      // Single diesel tailpipe for bus / matador
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.065, 0.28, 10)), trimMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(-spec.width * 0.34, baseY + 0.06, -spec.length * 0.5 - 0.06);
      exteriorShell.add(pipe);
    }

    // Front radiator grille + chrome frame + subtle hood crease on sedans/SUVs
    if (!spec.luxuryBrand && (profile === 'sedan' || profile === 'suv')) {
      const gW = profile === 'suv' ? 1.18 : 1.02;
      const grille = new THREE.Mesh(track(new THREE.BoxGeometry(gW, 0.24, 0.07)), winFrameMat);
      grille.position.set(0, baseY + 0.28, spec.length * 0.495);
      const slatGeo = track(new THREE.BoxGeometry(gW - 0.08, 0.025, 0.085));
      for (const sy of [-0.06, 0.0, 0.06]) {
        const slat = new THREE.Mesh(slatGeo, chromeMat);
        slat.position.set(0, baseY + 0.28 + sy, spec.length * 0.496);
        exteriorShell.add(slat);
      }
      exteriorShell.add(grille);
    }

    // Luxury brand distinct grilles, badges & rear spoilers!
    if (spec.luxuryBrand) {
      // Rear aerodynamic wing spoiler
      const wing = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.86, 0.07, 0.34)), trimMat);
      wing.position.set(0, baseY + beltH + 0.24, -spec.length * 0.44);
      exteriorShell.add(wing);
      for (const sx of [-0.52, 0.52]) {
        const strut = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.22, 0.2)), trimMat);
        strut.position.set(sx, baseY + beltH + 0.12, -spec.length * 0.44);
        exteriorShell.add(strut);
      }

      if (spec.luxuryBrand === 'audi') {
        // Audi Singleframe honeycomb grille + 4 silver interlocking rings!
        const grille = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.32, 0.08)), trimMat);
        grille.position.set(0, baseY + 0.26, spec.length * 0.5 + 0.04);
        exteriorShell.add(grille);
        const rGeo = track(new THREE.TorusGeometry(0.065, 0.015, 6, 14));
        for (let i = 0; i < 4; i++) {
          const ring = new THREE.Mesh(rGeo, chromeMat);
          ring.position.set(-0.15 + i * 0.1, baseY + 0.26, spec.length * 0.5 + 0.09);
          exteriorShell.add(ring);
        }
      } else if (spec.luxuryBrand === 'mercedes') {
        // Mercedes chrome grille bar + 3-pointed star emblem!
        const grille = new THREE.Mesh(track(new THREE.BoxGeometry(1.18, 0.26, 0.08)), trimMat);
        grille.position.set(0, baseY + 0.28, spec.length * 0.5 + 0.04);
        const bar = new THREE.Mesh(track(new THREE.BoxGeometry(1.16, 0.04, 0.1)), chromeMat);
        bar.position.set(0, baseY + 0.28, spec.length * 0.5 + 0.06);
        const starRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.11, 0.02, 6, 16)), chromeMat);
        starRing.position.set(0, baseY + 0.28, spec.length * 0.5 + 0.1);
        exteriorShell.add(grille, bar, starRing);
      } else if (spec.luxuryBrand === 'bmw') {
        // BMW twin iconic kidney grilles!
        for (const sx of [-0.24, 0.24]) {
          const kidney = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.3, 0.08)), chromeMat);
          kidney.position.set(sx, baseY + 0.28, spec.length * 0.5 + 0.04);
          const inner = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 0.22, 0.1)), trimMat);
          inner.position.set(sx, baseY + 0.28, spec.length * 0.5 + 0.06);
          exteriorShell.add(kidney, inner);
        }
      }
    }
  } else {
    // Sculpted heavy-duty profile for Pickup, Van, Ambulance, Army Truck, Army Jeep & APC
    const winFrameMat = track(new THREE.MeshStandardMaterial({ color: 0x161b22, roughness: 0.45, metalness: 0.55 }));
    const mirrorGlassMat = track(new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.05, metalness: 1.0, clearcoat: 1.0 }));

    // Beveled lower body shell
    const bodyShape = new THREE.Shape();
    const hL = spec.length * 0.5;
    bodyShape.moveTo(-hL, baseY);
    bodyShape.lineTo(hL, baseY);
    bodyShape.lineTo(hL, baseY + beltH * 0.72);
    bodyShape.quadraticCurveTo(hL, baseY + beltH, hL - 0.22, baseY + beltH);
    bodyShape.lineTo(-hL + 0.18, baseY + beltH);
    bodyShape.quadraticCurveTo(-hL, baseY + beltH, -hL, baseY + beltH * 0.8);
    bodyShape.closePath();
    const bodyExtrude = track(
      new THREE.ExtrudeGeometry(bodyShape, {
        depth: spec.width - 0.1,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.05,
        bevelSegments: 2,
      }),
    );
    bodyExtrude.rotateY(-Math.PI / 2);
    bodyExtrude.translate((spec.width - 0.1) * 0.5, 0, 0);
    const chassis = new THREE.Mesh(bodyExtrude, paintMat);
    chassis.castShadow = true;
    chassis.receiveShadow = true;
    exteriorShell.add(chassis);

    // Sculpted cab with sloped windshield nose
    const cabShape = new THREE.Shape();
    const cHalf = spec.cabinLen * 0.5;
    const cBot = baseY + beltH - 0.04;
    const cTop = baseY + roofH;
    cabShape.moveTo(-cHalf, cBot);
    cabShape.lineTo(cHalf, cBot);
    cabShape.lineTo(cHalf - (spec.isApc ? 0.42 : 0.28), cTop - 0.06);
    cabShape.quadraticCurveTo(cHalf - (spec.isApc ? 0.48 : 0.34), cTop, cHalf - 0.55, cTop);
    cabShape.lineTo(-cHalf + 0.14, cTop);
    cabShape.quadraticCurveTo(-cHalf, cTop, -cHalf, cTop - 0.14);
    cabShape.closePath();
    const cabW = spec.width * 0.88 - 0.08;
    const cabExtrude = track(
      new THREE.ExtrudeGeometry(cabShape, {
        depth: cabW,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.04,
        bevelSegments: 2,
      }),
    );
    cabExtrude.rotateY(-Math.PI / 2);
    cabExtrude.translate(cabW * 0.5, 0, spec.cabinZ);
    const cabMesh = new THREE.Mesh(cabExtrude, paintMat);
    cabMesh.castShadow = true;
    cabMesh.receiveShadow = true;
    exteriorShell.add(cabMesh);

    // Recessed dark window band + pillar divider + sloped windshield + wipers
    const wH = spec.cabinHeight * 0.62;
    const wY = cBot + spec.cabinHeight * 0.52;
    const winBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.width * 0.895, wH, spec.cabinLen * 0.8)),
      glassMat,
    );
    winBand.position.set(0, wY, spec.cabinZ - 0.06);
    const beltStrip = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.width * 0.905, 0.045, spec.cabinLen * 0.84)),
      winFrameMat,
    );
    beltStrip.position.set(0, wY - wH * 0.5, spec.cabinZ - 0.06);
    const wsFront = new THREE.Mesh(
      track(new THREE.PlaneGeometry(spec.width * 0.78, wH * 1.12)),
      glassMat,
    );
    wsFront.position.set(0, wY + 0.01, spec.cabinZ + cHalf - (spec.isApc ? 0.18 : 0.1));
    wsFront.rotation.x = spec.isApc ? -0.5 : -0.3;
    exteriorShell.add(winBand, beltStrip, wsFront);

    // Twin wipers
    const wiperGeo = track(new THREE.BoxGeometry(0.46, 0.025, 0.025));
    for (const wx of [-0.28, 0.28]) {
      const wp = new THREE.Mesh(wiperGeo, winFrameMat);
      wp.position.set(wx, cBot + 0.14, spec.cabinZ + cHalf - 0.04);
      wp.rotation.z = -0.05;
      exteriorShell.add(wp);
    }

    // Rugged side mirrors on steel stalks
    const stalkGeo = track(new THREE.BoxGeometry(0.18, 0.045, 0.055));
    const mirHousingGeo = track(new THREE.BoxGeometry(0.14, 0.26, 0.09));
    const mirFaceGeo = track(new THREE.PlaneGeometry(0.11, 0.21));
    for (const s of [-1, 1]) {
      const st = new THREE.Mesh(stalkGeo, winFrameMat);
      st.position.set(s * (spec.width * 0.49), wY, spec.cabinZ + cHalf * 0.42);
      const mh = new THREE.Mesh(mirHousingGeo, winFrameMat);
      mh.position.set(s * (spec.width * 0.59), wY, spec.cabinZ + cHalf * 0.4);
      const mf = new THREE.Mesh(mirFaceGeo, mirrorGlassMat);
      mf.rotation.y = Math.PI;
      mf.position.set(s * (spec.width * 0.59), wY, spec.cabinZ + cHalf * 0.4 - 0.048);
      exteriorShell.add(st, mh, mf);
    }

    // Front slatted radiator grille + heavy bullbar / skid plate
    const gW = spec.width * 0.58;
    const grilleBox = new THREE.Mesh(track(new THREE.BoxGeometry(gW, 0.38, 0.08)), winFrameMat);
    grilleBox.position.set(0, baseY + beltH * 0.48, spec.length * 0.5 + 0.02);
    exteriorShell.add(grilleBox);
    const barMat = isMilitary ? winFrameMat : chromeMat;
    const slatGeo = track(new THREE.BoxGeometry(gW - 0.08, 0.032, 0.095));
    for (const sy of [-0.11, -0.04, 0.04, 0.11]) {
      const slat = new THREE.Mesh(slatGeo, barMat);
      slat.position.set(0, baseY + beltH * 0.48 + sy, spec.length * 0.5 + 0.025);
      exteriorShell.add(slat);
    }
    const bullH = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.72, 0.055, 0.065)), barMat);
    bullH.position.set(0, baseY + 0.36, spec.length * 0.5 + 0.16);
    exteriorShell.add(bullH);
    for (const bx of [-spec.width * 0.28, spec.width * 0.28]) {
      const bullV = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.38, 0.065)), barMat);
      bullV.position.set(bx, baseY + 0.2, spec.length * 0.5 + 0.15);
      exteriorShell.add(bullV);
    }

    // Side running boards / step rails + rear wheel mudflaps
    const stepGeo = track(new THREE.BoxGeometry(0.14, 0.06, spec.length * 0.48));
    for (const s of [-1, 1]) {
      const step = new THREE.Mesh(stepGeo, winFrameMat);
      step.position.set(s * (spec.width * 0.52), baseY + 0.04, spec.cabinZ * 0.4);
      const flap = new THREE.Mesh(track(new THREE.BoxGeometry(spec.wheelW + 0.06, 0.24, 0.035)), winFrameMat);
      flap.position.set(s * (spec.width * 0.44), baseY - 0.04, -spec.length * 0.32 - spec.wheelR - 0.04);
      exteriorShell.add(step, flap);
    }

    // Vertical diesel exhaust stack on army truck / roof rack on van
    if (spec.isArmyTruck) {
      const stack = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.06, 1.9, 8)), winFrameMat);
      stack.position.set(spec.width * 0.49, baseY + beltH + 0.65, spec.cabinZ - cHalf - 0.12);
      exteriorShell.add(stack);
    } else if (spec.isVan) {
      const rack = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.78, 0.08, spec.cabinLen * 0.68)), winFrameMat);
      rack.position.set(0, cTop + 0.08, spec.cabinZ - 0.15);
      exteriorShell.add(rack);
    } else if (spec.isPickup) {
      const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 0.26, 8)), chromeMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(spec.width * 0.34, baseY + 0.05, -spec.length * 0.5 - 0.05);
      exteriorShell.add(pipe);
    }
  }

  // Front & rear trim bumpers
  const bumperGeo = track(new THREE.BoxGeometry(spec.width + 0.06, 0.18, 0.22));
  const fBump = new THREE.Mesh(bumperGeo, trimMat);
  fBump.position.set(0, baseY + 0.1, spec.length * 0.49);
  const rBump = new THREE.Mesh(bumperGeo, trimMat);
  rBump.position.set(0, baseY + 0.1, -spec.length * 0.49);
  exteriorShell.add(fBump, rBump);

  if (spec.isTaxi) {
    const sign = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.68, 0.2, 0.26)),
      track(new THREE.MeshStandardMaterial({ color: 0xffd15c, emissive: 0xe8a825, emissiveIntensity: 1.4 })),
    );
    sign.position.set(0, baseY + roofH + 0.15, spec.cabinZ);
    exteriorShell.add(sign);
  }

  if (spec.isMatador) {
    // Iconic blue-and-yellow J&K Matador stripe + roof luggage rack + glowing route board!
    const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width + 0.06, 0.26, spec.length * 0.96)), trimMat);
    stripe.position.set(0, baseY + 0.56, 0);
    const goldBand = new THREE.Mesh(
      track(new THREE.BoxGeometry(spec.width + 0.07, 0.09, spec.length * 0.96)),
      track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })),
    );
    goldBand.position.set(0, baseY + 0.72, 0);
    const destBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.38, 0.26, 0.12)),
      track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 1.4 })),
    );
    destBoard.position.set(0, baseY + roofH - 0.16, spec.length * 0.48);
    const rack = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.55, 0.12, 3.2)),
      track(new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.6, roughness: 0.45 })),
    );
    rack.position.set(0, baseY + roofH + 0.14, -0.35);
    exteriorShell.add(stripe, goldBand, destBoard, rack);
  }

  if (spec.isBus) {
    const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width + 0.05, 0.36, spec.length * 0.96)), trimMat);
    stripe.position.set(0, bodyY + 0.2, 0);
    const destBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.7, 0.34, 0.12)),
      track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0xf59e0b, emissiveIntensity: 1.3 })),
    );
    destBoard.position.set(0, baseY + roofH - 0.2, spec.length * 0.5);
    const roofAc = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.5, 0.28, 3.2)),
      track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })),
    );
    roofAc.position.set(0, baseY + roofH + 0.22, -0.6);
    exteriorShell.add(stripe, destBoard, roofAc);
  }

  if (spec.isAmbulance) {
    const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width + 0.04, 0.18, spec.length * 0.94)), trimMat);
    stripe.position.set(0, bodyY + 0.05, 0);
    exteriorShell.add(stripe);
    const barL = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.6, 0.18, 0.28)),
      track(new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xff2a2a, emissiveIntensity: 2.1 })),
    );
    barL.position.set(-0.42, cabTopY + spec.cabinHeight * 0.5 + 0.12, spec.cabinZ + 1.45);
    const barR = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.6, 0.18, 0.28)),
      track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 2.1 })),
    );
    barR.position.set(0.42, cabTopY + spec.cabinHeight * 0.5 + 0.12, spec.cabinZ + 1.45);
    exteriorShell.add(barL, barR);
    const crossMat = track(new THREE.MeshStandardMaterial({ map: textures.redCrossMap, roughness: 0.4 }));
    for (const side of [-1, 1]) {
      const cross = new THREE.Mesh(track(new THREE.PlaneGeometry(0.75, 0.75)), crossMat);
      cross.rotation.y = side === 1 ? Math.PI / 2 : -Math.PI / 2;
      cross.position.set(side * (spec.width * 0.5 + 0.02), cabTopY + 0.05, -0.5);
      exteriorShell.add(cross);
    }
  }

  if (spec.isArmyTruck) {
    const canvasMat = track(new THREE.MeshStandardMaterial({ color: 0x5c6848, roughness: 0.92 }));
    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.94, 1.55, 4.15)), canvasMat);
    canopy.position.set(0, bodyY + spec.height * 0.5 + 0.78, -1.05);
    canopy.castShadow = true;
    const roofArc = new THREE.Mesh(track(new THREE.CylinderGeometry(spec.width * 0.46, spec.width * 0.46, 4.15, 10, 1, false, 0, Math.PI)), canvasMat);
    roofArc.rotation.z = Math.PI / 2;
    roofArc.rotation.x = Math.PI / 2;
    roofArc.scale.set(0.32, 1, 1);
    roofArc.position.set(0, bodyY + spec.height * 0.5 + 1.52, -1.05);
    exteriorShell.add(canopy, roofArc);
  }
  if (spec.isArmyJeep) {
    const spare = new THREE.Mesh(track(new THREE.CylinderGeometry(0.38, 0.38, 0.24, 12)), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, bodyY + 0.26, -spec.length * 0.5 - 0.12);
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.6, 0.14)), trimMat);
    bar.position.set(0.55, cabTopY + 0.4, -0.45);
    exteriorShell.add(spare, bar);
  }
  if (spec.isApc) {
    const turret = new THREE.Mesh(track(new THREE.CylinderGeometry(0.88, 1.02, 0.62, 8)), trimMat);
    turret.position.set(0, cabTopY + spec.cabinHeight * 0.5 + 0.3, -0.2);
    const barrel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.13, 2.35, 8)), trimMat);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, cabTopY + spec.cabinHeight * 0.5 + 0.35, 1.35);
    const hatch = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 8)), paintMat);
    hatch.position.set(0, cabTopY + spec.cabinHeight * 0.5 + 0.64, -0.2);
    exteriorShell.add(turret, barrel, hatch);
  }
  if (spec.isSuv) {
    const spare = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36, 0.36, 0.22, 12)), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, bodyY + 0.25, -spec.length * 0.5 - 0.1);
    exteriorShell.add(spare);
  }
  if (spec.isPickup) {
    for (const dir of [-1, 1]) {
      const bedSide = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.36, 1.65)), trimMat);
      bedSide.position.set(dir * (spec.width * 0.44), bodyY + spec.height * 0.5 + 0.18, -1.25);
      exteriorShell.add(bedSide);
    }
  }

  // Bespoke heavy construction machine silhouettes!
  if (spec.isDumpTruck) {
    const bedMat = track(new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.65, metalness: 0.55 }));
    const sandMat = track(new THREE.MeshStandardMaterial({ color: 0xd4aa63, roughness: 0.96 }));
    const bedFloor = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.96, 0.24, 4.4)), bedMat);
    bedFloor.position.set(0, baseY + beltH + 0.08, -1.25);
    const tailGate = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.96, 1.18, 0.18)), bedMat);
    tailGate.position.set(0, baseY + beltH + 0.7, -3.38);
    const headBoard = new THREE.Mesh(track(new THREE.BoxGeometry(spec.width * 0.96, 1.48, 0.2)), bedMat);
    headBoard.position.set(0, baseY + beltH + 0.85, 0.95);
    for (const dir of [-1, 1]) {
      const side = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 1.2, 4.4)), bedMat);
      side.position.set(dir * (spec.width * 0.44), baseY + beltH + 0.72, -1.25);
      exteriorShell.add(side);
      // Structural steel ribs
      for (const rz of [-2.7, -1.75, -0.8, 0.15]) {
        const rib = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 1.22, 0.12)), trimMat);
        rib.position.set(dir * (spec.width * 0.45), baseY + beltH + 0.72, rz);
        exteriorShell.add(rib);
      }
    }
    // Heaped sand cargo mound inside tipper bed
    const mound = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 1.15, 3.6, 10)), sandMat);
    mound.rotation.x = Math.PI / 2;
    mound.scale.set(1.0, 1.0, 0.48);
    mound.position.set(0, baseY + beltH + 1.08, -1.25);
    // Amber rotating roof beacon
    const beacon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xffa500, emissive: 0xff8c00, emissiveIntensity: 2.2 })),
    );
    beacon.position.set(0, baseY + roofH + 0.12, spec.cabinZ);
    exteriorShell.add(bedFloor, tailGate, headBoard, mound, beacon);
  }

  if (spec.isConcreteMixer) {
    const drumWhite = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.25 }));
    const drumOrange = track(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.42, metalness: 0.2 }));
    const drumGroup = new THREE.Group();
    drumGroup.name = 'mixer_drum';
    drumGroup.position.set(0, baseY + beltH + 1.05, -1.15);
    drumGroup.rotation.x = -0.22;
    const body = new THREE.Mesh(track(new THREE.CylinderGeometry(1.02, 1.02, 2.35, 18)), drumWhite);
    body.rotation.x = Math.PI / 2;
    const noseCone = new THREE.Mesh(track(new THREE.ConeGeometry(1.02, 1.25, 18)), drumOrange);
    noseCone.rotation.x = Math.PI / 2;
    noseCone.position.z = 1.8;
    const rearCone = new THREE.Mesh(track(new THREE.ConeGeometry(1.02, 1.35, 18)), drumWhite);
    rearCone.rotation.x = -Math.PI / 2;
    rearCone.position.z = -1.85;
    const stripe = new THREE.Mesh(track(new THREE.TorusGeometry(1.03, 0.085, 6, 20)), drumOrange);
    stripe.position.z = -0.35;
    const stripe2 = new THREE.Mesh(track(new THREE.TorusGeometry(1.03, 0.085, 6, 20)), drumOrange);
    stripe2.position.z = 0.55;
    drumGroup.add(body, noseCone, rearCone, stripe, stripe2);
    // Steel cradle frame & rear pour chute
    const cradle = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.5, 3.6)), trimMat);
    cradle.position.set(0, baseY + beltH + 0.25, -1.2);
    const chute = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.16, 1.35)), drumOrange);
    chute.position.set(0, baseY + beltH + 0.65, -3.55);
    chute.rotation.x = 0.35;
    const beacon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.14, 0.2, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xffa500, emissive: 0xff8c00, emissiveIntensity: 2.2 })),
    );
    beacon.position.set(0, baseY + roofH + 0.12, spec.cabinZ);
    exteriorShell.add(drumGroup, cradle, chute, beacon);
  }

  if (spec.isRoadRoller) {
    const steelDrumMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.32, metalness: 0.88 }));
    // Massive wide front steel compactor drum + yoke frame
    const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(0.76, 0.76, 2.28, 22)), steelDrumMat);
    drum.rotation.z = Math.PI / 2;
    drum.position.set(0, 0.76, 1.65);
    drum.castShadow = true;
    const yoke = new THREE.Mesh(track(new THREE.BoxGeometry(2.44, 0.22, 0.92)), paintMat);
    yoke.position.set(0, 1.36, 1.55);
    const beacon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xffa500, emissive: 0xff8c00, emissiveIntensity: 2.4 })),
    );
    beacon.position.set(0, baseY + roofH + 0.12, spec.cabinZ);
    const exhaust = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 0.95, 8)), trimMat);
    exhaust.position.set(0.62, baseY + beltH + 0.55, 0.55);
    exteriorShell.add(drum, yoke, beacon, exhaust);
  }

  if (spec.isBulldozer) {
    const trackMat = track(new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.9, metalness: 0.35 }));
    const bladeSteel = track(new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.38, metalness: 0.85 }));
    // Twin armored crawler track pods
    for (const s of [-1, 1]) {
      const pod = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.84, 3.6)), trackMat);
      pod.position.set(s * 1.18, 0.44, -0.15);
      pod.castShadow = true;
      const roller = new THREE.Mesh(track(new THREE.CylinderGeometry(0.42, 0.42, 0.58, 12)), trackMat);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(s * 1.18, 0.44, 1.62);
      const rollerR = roller.clone();
      rollerR.position.z = -1.92;
      // Hydraulic push arm connecting tracks to front blade
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.24, 1.55)), paintMat);
      arm.position.set(s * 1.05, 0.52, 1.95);
      exteriorShell.add(pod, roller, rollerR, arm);
    }
    // Wide curved steel front dozer blade + cutting lip
    const blade = new THREE.Mesh(track(new THREE.BoxGeometry(3.45, 1.28, 0.28)), paintMat);
    blade.position.set(0, 0.72, 2.75);
    blade.rotation.x = -0.16;
    blade.castShadow = true;
    const edge = new THREE.Mesh(track(new THREE.BoxGeometry(3.48, 0.22, 0.34)), bladeSteel);
    edge.position.set(0, 0.14, 2.86);
    const exhaust = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.065, 1.05, 8)), trackMat);
    exhaust.position.set(0.58, baseY + beltH + 0.58, 0.82);
    const beacon = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 10)),
      track(new THREE.MeshStandardMaterial({ color: 0xffa500, emissive: 0xff8c00, emissiveIntensity: 2.4 })),
    );
    beacon.position.set(0, baseY + roofH + 0.12, spec.cabinZ);
    exteriorShell.add(blade, edge, exhaust, beacon);
  }

  // Visible seated driver inside cab (shown whenever AI traffic or booked Chalo driver drives!)
  const driverGroup = createSeatedDriver(track);
  driverGroup.position.set(
    spec.isBus || spec.isMatador ? -spec.width * 0.24 : -0.34,
    baseY + beltH * 0.55 + (spec.isBus ? 0.2 : 0.04),
    spec.isBus ? spec.length * 0.36 : spec.isMatador ? spec.length * 0.28 : 0.22,
  );
  driverGroup.visible = false;
  exteriorShell.add(driverGroup);

  // Detailed 3D cockpit interior (hidden in exterior chase views, revealed when cameraMode === 'cockpit')
  const cockpit = buildCockpitInterior(kind);
  cockpit.group.visible = false;
  bodyPivot.add(cockpit.group);

  // Recessed Headlight Housings, LED DRL strips, Turn Indicators & Full-width Brake Light accents
  const lampHousingMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.3, metalness: 0.6 }));
  const housingGeo = track(new THREE.BoxGeometry(isLuxury ? 0.48 : 0.36, 0.17, 0.07));
  const lampGeo = track(new THREE.BoxGeometry(isLuxury ? 0.38 : 0.28, 0.11, 0.08));
  const drlGeo = track(new THREE.BoxGeometry(isLuxury ? 0.42 : 0.3, 0.026, 0.085));
  const amberGeo = track(new THREE.BoxGeometry(0.13, 0.09, 0.08));
  const leftSignalMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xffa500, emissiveIntensity: 0.14, roughness: 0.28 }),
  );
  const rightSignalMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xffa500, emissiveIntensity: 0.14, roughness: 0.28 }),
  );
  for (const dir of [-1, 1]) {
    const hlBox = new THREE.Mesh(housingGeo, lampHousingMat);
    hlBox.position.set(dir * (spec.width * 0.33), baseY + beltH * 0.52, spec.length * 0.5 + 0.02);
    const hl = new THREE.Mesh(lampGeo, headMat);
    hl.position.set(dir * (spec.width * 0.33), baseY + beltH * 0.52, spec.length * 0.5 + 0.042);
    const drl = new THREE.Mesh(drlGeo, headMat);
    drl.position.set(dir * (spec.width * 0.33), baseY + beltH * 0.52 - 0.07, spec.length * 0.5 + 0.045);

    const tlBox = new THREE.Mesh(housingGeo, lampHousingMat);
    tlBox.position.set(dir * (spec.width * 0.33), baseY + beltH * 0.56, -spec.length * 0.5 - 0.02);
    const tl = new THREE.Mesh(lampGeo, tailMat);
    tl.position.set(dir * (spec.width * 0.33), baseY + beltH * 0.56, -spec.length * 0.5 - 0.042);

    const sigMat = dir === -1 ? leftSignalMat : rightSignalMat;
    const indF = new THREE.Mesh(amberGeo, sigMat);
    indF.position.set(dir * (spec.width * 0.44), baseY + beltH * 0.46, spec.length * 0.5 + 0.03);
    const indR = new THREE.Mesh(amberGeo, sigMat);
    indR.position.set(dir * (spec.width * 0.44), baseY + beltH * 0.48, -spec.length * 0.5 - 0.03);
    exteriorShell.add(hlBox, hl, drl, tlBox, tl, indF, indR);
  }
  // Rear center high-mounted brake strip
  const chmsl = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.04, 0.06)), tailMat);
  chmsl.position.set(0, baseY + beltH + 0.06, -spec.length * 0.47);
  exteriorShell.add(chmsl);

  // Indian-style front & rear license plates (yellow for taxis/buses/matadors, white for private)
  const isCommercial = kind === 'taxi' || kind === 'bus' || kind === 'matador' || kind === 'van';
  const plateCode =
    kind === 'taxi' ? 'JK01 T 2048'
      : kind === 'bus' ? 'JK01 B 0912'
        : kind === 'matador' ? 'JK02 M 4410'
          : kind === 'audi' ? 'MH01 R 0008'
            : kind === 'bmw' ? 'DL01 M 0004'
              : kind === 'mercedes' ? 'KA01 G 0063'
                : 'JK01 AB 4721';
  const plateMat = track(
    new THREE.MeshStandardMaterial({
      map: getLicensePlateTexture(isCommercial, plateCode),
      roughness: 0.4,
      metalness: 0.2,
    }),
  );
  const plateGeo = track(new THREE.BoxGeometry(0.62, 0.16, 0.03));
  const fPlate = new THREE.Mesh(plateGeo, plateMat);
  fPlate.position.set(0, baseY + 0.24, spec.length * 0.5 + 0.055);
  const rPlate = new THREE.Mesh(plateGeo, plateMat);
  rPlate.position.set(0, baseY + 0.34, -spec.length * 0.5 - 0.055);
  rPlate.rotation.y = Math.PI;
  exteriorShell.add(fPlate, rPlate);

  const glowGeo = track(new THREE.PlaneGeometry(1.4, 3.2));
  glowGeo.rotateX(-Math.PI / 2);
  const glowMat = track(
    new THREE.MeshBasicMaterial({ map: textures.haloGlow, transparent: true, depthWrite: false, opacity: 0.22, blending: THREE.AdditiveBlending }),
  );
  const headlightGlowLeft = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowLeft.position.set(-spec.width * 0.3, 0.06, spec.length * 0.5 + 1.9);
  const headlightGlowRight = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowRight.position.set(spec.width * 0.3, 0.06, spec.length * 0.5 + 1.9);
  root.add(headlightGlowLeft, headlightGlowRight);

  // Multi-spoke alloy wheels with dark recessed wheel wells, fender flare lips, tread ribs, lug nuts & non-spinning brake calipers
  const wellMat = track(new THREE.MeshStandardMaterial({ color: 0x0b0e12, roughness: 0.96, metalness: 0.0 }));
  const rotorMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.88 }));
  const caliperMat = track(new THREE.MeshStandardMaterial({ color: isLuxury || kind === 'sedan' ? 0xdc2626 : 0x475569, roughness: 0.4, metalness: 0.35 }));
  const wGeo = track(new THREE.CylinderGeometry(spec.wheelR, spec.wheelR, spec.wheelW, 24));
  wGeo.rotateZ(Math.PI / 2);
  const wellGeo = track(new THREE.CylinderGeometry(spec.wheelR + 0.075, spec.wheelR + 0.075, spec.wheelW + 0.1, 16, 1, false, 0, Math.PI));
  wellGeo.rotateZ(Math.PI / 2);
  const archLipGeo = track(new THREE.TorusGeometry(spec.wheelR + 0.075, 0.032, 6, 16, Math.PI));
  archLipGeo.rotateY(Math.PI / 2);
  const treadRibGeo = track(new THREE.TorusGeometry(spec.wheelR + 0.004, 0.012, 5, 24));
  treadRibGeo.rotateY(Math.PI / 2);
  const sidewallGeo = track(new THREE.TorusGeometry(spec.wheelR * 0.78, spec.wheelR * 0.16, 8, 20));
  sidewallGeo.rotateY(Math.PI / 2);
  const rGeo = track(new THREE.CylinderGeometry(spec.wheelR * 0.62, spec.wheelR * 0.62, spec.wheelW + 0.02, 18));
  rGeo.rotateZ(Math.PI / 2);
  const rotorGeo = track(new THREE.CylinderGeometry(spec.wheelR * 0.48, spec.wheelR * 0.48, 0.05, 16));
  rotorGeo.rotateZ(Math.PI / 2);
  const caliperGeo = track(new THREE.BoxGeometry(0.08, spec.wheelR * 0.32, spec.wheelR * 0.24));
  const hubGeo = track(new THREE.CylinderGeometry(spec.wheelR * 0.18, spec.wheelR * 0.18, spec.wheelW + 0.055, 10));
  hubGeo.rotateZ(Math.PI / 2);
  const lugGeo = track(new THREE.CylinderGeometry(0.018, 0.018, spec.wheelW + 0.05, 6));
  lugGeo.rotateZ(Math.PI / 2);

  const wheels: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  const zOffsets =
    spec.isBulldozer
      ? []
      : spec.isRoadRoller
        ? [-spec.length * 0.28]
        : spec.isArmyTruck || spec.isApc || spec.isBus || spec.isDumpTruck || spec.isConcreteMixer
          ? [spec.length * 0.34, -0.35, -spec.length * 0.34]
          : [spec.length * 0.32, -spec.length * 0.32];
  const xOff = spec.width * 0.46;

  const spokeGeo = track(new THREE.BoxGeometry(spec.wheelW + 0.04, spec.wheelR * 1.18, 0.048));
  for (let zi = 0; zi < zOffsets.length; zi++) {
    const wz = zOffsets[zi];
    const isFront = zi === 0;
    for (const wx of [-xOff, xOff]) {
      const sideSign = wx < 0 ? -1 : 1;
      const well = new THREE.Mesh(wellGeo, wellMat);
      well.position.set(wx * 0.94, spec.wheelR + 0.02, wz);
      const archLip = new THREE.Mesh(archLipGeo, trimMat);
      archLip.position.set(sideSign * (spec.width * 0.5 + 0.008), spec.wheelR + 0.02, wz);
      exteriorShell.add(well, archLip);

      const pivot = new THREE.Group();
      pivot.position.set(wx, spec.wheelR, wz);
      // Brake caliper mounted to steering pivot so it stays stationary while the wheel spins!
      const cal = new THREE.Mesh(caliperGeo, caliperMat);
      cal.position.set(sideSign * 0.04, spec.wheelR * 0.14, spec.wheelR * 0.34);
      pivot.add(cal);

      const tire = new THREE.Mesh(wGeo, tireMat);
      tire.castShadow = true;
      tire.receiveShadow = true;
      const sw = new THREE.Mesh(sidewallGeo, tireMat);
      sw.position.x = sideSign * (spec.wheelW * 0.36);
      const ribL = new THREE.Mesh(treadRibGeo, tireMat);
      ribL.position.x = -spec.wheelW * 0.24;
      const ribR = new THREE.Mesh(treadRibGeo, tireMat);
      ribR.position.x = spec.wheelW * 0.24;
      const rotor = new THREE.Mesh(rotorGeo, rotorMat);
      rotor.position.x = sideSign * 0.02;
      tire.add(sw, ribL, ribR, rotor);
      tire.add(new THREE.Mesh(rGeo, rimMat));
      tire.add(new THREE.Mesh(hubGeo, trimMat));
      // Crisp 5-spoke alloy rim + 5 chrome lug nuts
      for (let sp = 0; sp < 5; sp++) {
        const spoke = new THREE.Mesh(spokeGeo, rimMat);
        spoke.scale.y = 0.56;
        const ang = (sp / 5) * Math.PI * 2;
        spoke.position.set(sideSign * 0.015, Math.sin(ang) * spec.wheelR * 0.29, Math.cos(ang) * spec.wheelR * 0.29);
        spoke.rotation.x = Math.PI * 0.5 - ang;
        tire.add(spoke);

        const lug = new THREE.Mesh(lugGeo, chromeMat);
        const lugR = spec.wheelR * 0.26;
        lug.position.set(sideSign * 0.012, Math.sin(ang + 0.3) * lugR, Math.cos(ang + 0.3) * lugR);
        tire.add(lug);
      }
      pivot.add(tire);
      root.add(pivot);
      wheels.push(tire);
      if (isFront) frontWheelPivots.push(pivot);
    }
  }

  // Exact bounding sphere radius & visual center height for accurate chase-camera framing
  const boundingRadius = Math.hypot(spec.length * 0.5, spec.width * 0.5, (baseY + roofH) * 0.5);
  const visualCenterY = (baseY + roofH) * 0.52;
  const wheelbase = spec.length * 0.64;

  return {
    root,
    bodyPivot,
    exteriorShell,
    cockpit,
    boundingRadius,
    visualCenterY,
    wheelbase,
    wheels,
    frontWheelPivots,
    headlightGlowLeft,
    headlightGlowRight,
    headlightMat: headMat as THREE.MeshStandardMaterial,
    brakeLightMat: tailMat as THREE.MeshStandardMaterial,
    leftSignalMat: leftSignalMat as THREE.MeshStandardMaterial,
    rightSignalMat: rightSignalMat as THREE.MeshStandardMaterial,
    driverGroup,
    dispose: () => {
      cockpit.dispose();
      for (const d of disposables) d.dispose();
    },
  };
}

function createTwoWheeler(
  kind: 'motorbike' | 'scooter',
  textures: GameTextures,
  colorOverride?: number,
): GenericVehicleRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const isScooter = kind === 'scooter';
  const wheelR = isScooter ? 0.25 : 0.34;
  const wheelW = isScooter ? 0.14 : 0.15;
  const defaultColor = isScooter ? 0x2a9d8f : 0xd62828;

  const paintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: colorOverride ?? defaultColor,
      roughness: 0.22,
      metalness: 0.45,
      clearcoat: 0.9,
    }),
  );
  const metalMat = track(new THREE.MeshStandardMaterial({ color: 0x333b44, roughness: 0.4, metalness: 0.78 }));
  const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x1a1d20, roughness: 0.92 }));
  const seatMat = track(new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.88 }));
  const headMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xffd27a, emissiveIntensity: 2.2 }),
  );

  const sh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.1, 2.5)),
    track(new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.48 })),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.04;
  root.add(sh);

  if (isScooter) {
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.18, 1.35)), paintMat);
    deck.position.set(0, 0.34, 0);
    const shield = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.72, 0.26)), paintMat);
    shield.position.set(0, 0.68, 0.54);
    shield.rotation.x = -0.18;
    const rear = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.28, 0.76, 12)), paintMat);
    rear.rotation.x = Math.PI / 2;
    rear.position.set(0, 0.58, -0.38);
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.4, 0.16, 0.68)), seatMat);
    seat.position.set(0, 0.84, -0.3);
    bodyPivot.add(deck, shield, rear, seat);
  } else {
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.44, 1.35)), metalMat);
    frame.position.set(0, 0.56, 0);
    const tank = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 12, 10)), paintMat);
    tank.scale.set(0.85, 0.75, 1.45);
    tank.position.set(0, 0.88, 0.2);
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.3, 0.14, 0.68)), seatMat);
    seat.position.set(0, 0.78, -0.36);
    const exhaust = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.065, 1.0, 8)), metalMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(0.24, 0.42, -0.42);
    bodyPivot.add(frame, tank, seat, exhaust);
  }

  const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.14, metalness: 0.96 }));
  const tailMat = track(new THREE.MeshStandardMaterial({ color: 0xff3b30, emissive: 0xd9261c, emissiveIntensity: 1.5, roughness: 0.24 }));
  const amberMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.4, roughness: 0.28 }));
  const windscreenMat = track(new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.48, roughness: 0.06, clearcoat: 1.0 }));

  const stem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.05, 0.72, 8)), metalMat);
  stem.position.set(0, 0.82, isScooter ? 0.58 : 0.62);
  const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.78, 8)), metalMat);
  bar.rotation.z = Math.PI / 2;
  bar.position.set(0, 1.12, isScooter ? 0.52 : 0.58);
  const hl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 10)), headMat);
  hl.rotation.x = Math.PI / 2;
  hl.position.set(0, 0.96, isScooter ? 0.72 : 0.78);
  // Tinted mini windscreen fairing
  const screen = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.28, 0.03)), windscreenMat);
  screen.position.set(0, 1.16, isScooter ? 0.66 : 0.72);
  screen.rotation.x = -0.45;
  // Side mirrors on stalks
  for (const s of [-1, 1]) {
    const mStalk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6)), metalMat);
    mStalk.position.set(s * 0.34, 1.21, isScooter ? 0.52 : 0.58);
    mStalk.rotation.z = s * -0.4;
    const mHead = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.075, 0.04)), metalMat);
    mHead.position.set(s * 0.41, 1.29, isScooter ? 0.52 : 0.58);
    bodyPivot.add(mStalk, mHead);
  }
  // Curved front & rear mudguards
  const fGuard = new THREE.Mesh(
    track(new THREE.TorusGeometry(wheelR + 0.04, 0.055, 6, 12, Math.PI * 0.85)),
    paintMat,
  );
  fGuard.rotation.y = Math.PI / 2;
  fGuard.rotation.z = 0.25;
  fGuard.position.set(0, wheelR, isScooter ? 0.68 : 0.76);
  const rGuard = new THREE.Mesh(
    track(new THREE.TorusGeometry(wheelR + 0.04, 0.055, 6, 12, Math.PI * 0.75)),
    metalMat,
  );
  rGuard.rotation.y = Math.PI / 2;
  rGuard.rotation.z = 0.6;
  rGuard.position.set(0, wheelR, isScooter ? -0.64 : -0.74);
  // Twin rear shock springs
  for (const s of [-1, 1]) {
    const shock = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.028, 0.38, 8)), chromeMat);
    shock.position.set(s * 0.16, 0.54, isScooter ? -0.56 : -0.62);
    shock.rotation.x = 0.32;
    bodyPivot.add(shock);
  }
  // Rear brake lamp, amber turn signals & folded kickstand
  const tailLamp = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.075, 0.05)), tailMat);
  tailLamp.position.set(0, isScooter ? 0.78 : 0.74, isScooter ? -0.82 : -0.88);
  for (const s of [-1, 1]) {
    const sig = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.045, 0.045)), amberMat);
    sig.position.set(s * 0.15, isScooter ? 0.76 : 0.72, isScooter ? -0.82 : -0.88);
    bodyPivot.add(sig);
  }
  const kickstand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6)), metalMat);
  kickstand.position.set(-0.2, 0.22, -0.18);
  kickstand.rotation.x = -0.85;
  kickstand.rotation.z = 0.3;
  // Rear license plate
  const plateMat = track(
    new THREE.MeshStandardMaterial({ map: getLicensePlateTexture(false, isScooter ? 'JK01 S 3391' : 'JK01 M 7742'), roughness: 0.4 }),
  );
  const plate = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.1, 0.02)), plateMat);
  plate.position.set(0, isScooter ? 0.62 : 0.58, isScooter ? -0.84 : -0.9);
  bodyPivot.add(stem, bar, hl, screen, fGuard, rGuard, tailLamp, kickstand, plate);

  const wGeo = track(new THREE.CylinderGeometry(wheelR, wheelR, wheelW, 18));
  wGeo.rotateZ(Math.PI / 2);
  const rimGeo = track(new THREE.CylinderGeometry(wheelR * 0.62, wheelR * 0.62, wheelW + 0.015, 14));
  rimGeo.rotateZ(Math.PI / 2);
  const discGeo = track(new THREE.CylinderGeometry(wheelR * 0.44, wheelR * 0.44, 0.025, 14));
  discGeo.rotateZ(Math.PI / 2);
  const spokeGeo = track(new THREE.BoxGeometry(wheelW + 0.025, wheelR * 1.15, 0.028));
  const wheels: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];
  for (const [wz, isFront] of [[isScooter ? 0.68 : 0.76, true], [isScooter ? -0.64 : -0.74, false]] as const) {
    const p = new THREE.Group();
    p.position.set(0, wheelR, wz);
    const tire = new THREE.Mesh(wGeo, tireMat);
    tire.castShadow = true;
    tire.add(new THREE.Mesh(rimGeo, metalMat));
    for (let sp = 0; sp < 4; sp++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = (sp / 4) * Math.PI;
      tire.add(spoke);
    }
    if (isFront) {
      const rotor = new THREE.Mesh(discGeo, chromeMat);
      rotor.position.x = wheelW * 0.52;
      tire.add(rotor);
    }
    p.add(tire);
    root.add(p);
    wheels.push(tire);
    if (isFront) frontWheelPivots.push(p);
  }

  const glowGeo = track(new THREE.PlaneGeometry(0.9, 2.5));
  glowGeo.rotateX(-Math.PI / 2);
  const glowMat = track(
    new THREE.MeshBasicMaterial({ map: textures.haloGlow, transparent: true, depthWrite: false, opacity: 0.2, blending: THREE.AdditiveBlending }),
  );
  const headlightGlowLeft = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowLeft.position.set(0, 0.06, 2.0);
  const headlightGlowRight = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowRight.visible = false;
  root.add(headlightGlowLeft, headlightGlowRight);

  const riderGroup = new THREE.Group();
  const rJacket = track(new THREE.MeshStandardMaterial({ color: 0xd99b1e, roughness: 0.78 }));
  const rPants = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 }));
  const rSkin = track(new THREE.MeshStandardMaterial({ map: getExpressiveFaceTexture('focus'), roughness: 0.65 }));
  const rHelmet = track(new THREE.MeshStandardMaterial({ color: isScooter ? 0x2563eb : 0x1f2937, roughness: 0.35, metalness: 0.3 }));
  const rVisor = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.8 }));

  const rTorso = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.62, 0.28)), rJacket);
  rTorso.position.set(0, isScooter ? 1.2 : 1.18, isScooter ? -0.22 : -0.18);
  rTorso.rotation.x = isScooter ? 0.08 : 0.32;
  const rHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.19, 12, 10)), rSkin);
  rHead.rotation.y = -Math.PI / 2;
  rHead.position.set(0, isScooter ? 1.62 : 1.56, isScooter ? -0.16 : -0.04);
  const helmet = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.22, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58)),
    rHelmet,
  );
  helmet.position.set(0, isScooter ? 1.66 : 1.6, isScooter ? -0.18 : -0.06);
  const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.1, 0.12)), rVisor);
  visor.position.set(0, isScooter ? 1.64 : 1.58, isScooter ? 0.02 : 0.13);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.56, 0.16)), rPants);
    leg.position.set(side * 0.22, isScooter ? 0.72 : 0.64, isScooter ? 0.16 : -0.08);
    leg.rotation.x = isScooter ? -0.55 : 0.45;
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.56, 0.12)), rJacket);
    arm.position.set(side * 0.27, 1.22, isScooter ? 0.18 : 0.22);
    arm.rotation.x = Math.PI * 0.42;
    riderGroup.add(leg, arm);
  }
  riderGroup.add(rTorso, rHead, helmet, visor);
  riderGroup.visible = false;
  bodyPivot.add(riderGroup);

  return {
    root,
    bodyPivot,
    boundingRadius: isScooter ? 1.25 : 1.38,
    visualCenterY: 0.92,
    wheelbase: isScooter ? 1.32 : 1.5,
    wheels,
    frontWheelPivots,
    headlightGlowLeft,
    headlightGlowRight,
    riderGroup,
    driverGroup: riderGroup,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function createArmyHelicopter(textures: GameTextures): GenericVehicleRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const oliveMat = track(new THREE.MeshStandardMaterial({ color: 0x455337, roughness: 0.56, metalness: 0.34 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x1c221b, roughness: 0.48, metalness: 0.68 }));
  const exhaustMat = track(new THREE.MeshStandardMaterial({ color: 0x2d302f, roughness: 0.38, metalness: 0.85 }));
  const tipYellowMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 }));
  const strobeRed = track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 2.2 }));
  const strobeGreen = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 2.2 }));
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({ color: 0x7ab4da, roughness: 0.06, clearcoat: 1.0, transparent: true, opacity: 0.58 }),
  );

  // Sculpted fuselage + tapered nose cone + rear cowling
  const cabin = new THREE.Mesh(track(new THREE.CylinderGeometry(1.12, 1.02, 4.4, 16)), oliveMat);
  cabin.rotation.x = Math.PI / 2;
  cabin.scale.set(1.02, 1.0, 0.86);
  cabin.position.set(0, 1.55, 0.4);
  cabin.castShadow = true;

  // Lower belly fairing
  const belly = new THREE.Mesh(track(new THREE.BoxGeometry(1.85, 0.42, 4.2)), darkMat);
  belly.position.set(0, 0.92, 0.35);

  // Framed cockpit canopy + center divider & side ribs
  const nose = new THREE.Mesh(track(new THREE.SphereGeometry(1.06, 16, 12)), glassMat);
  nose.scale.set(1.02, 0.8, 1.32);
  nose.position.set(0, 1.52, 2.45);
  const centerRib = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 1.25, 1.4)), darkMat);
  centerRib.position.set(0, 1.62, 2.75);
  centerRib.rotation.x = 0.55;
  const canopyBrow = new THREE.Mesh(track(new THREE.TorusGeometry(0.95, 0.055, 6, 16, Math.PI)), darkMat);
  canopyBrow.position.set(0, 1.55, 2.22);

  // Visible pilot silhouette inside glass canopy
  const pilotMat = track(new THREE.MeshStandardMaterial({ color: 0x2f3b28, roughness: 0.82 }));
  const pilotTorso = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.55, 0.32)), pilotMat);
  pilotTorso.position.set(0.35, 1.35, 2.15);
  const pilotHelm = new THREE.Mesh(track(new THREE.SphereGeometry(0.19, 10, 8)), darkMat);
  pilotHelm.position.set(0.35, 1.76, 2.15);

  // Twin turbine engine nacelles with front intakes & rear exhaust nozzles
  for (const sx of [-0.54, 0.54]) {
    const nacelle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.3, 0.34, 2.4, 12)), oliveMat);
    nacelle.rotation.x = Math.PI / 2;
    nacelle.position.set(sx, 2.46, -0.1);
    const intake = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.24, 0.24, 10)), darkMat);
    intake.rotation.x = Math.PI / 2;
    intake.position.set(sx, 2.46, 1.08);
    const exhaust = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.24, 0.52, 10)), exhaustMat);
    exhaust.rotation.x = Math.PI / 2;
    exhaust.position.set(sx, 2.48, -1.42);
    bodyPivot.add(nacelle, intake, exhaust);
  }

  // Side sliding door outlines & boarding step rails
  for (const sx of [-1.14, 1.14]) {
    const doorSeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 1.1, 1.55)), darkMat);
    doorSeam.position.set(sx, 1.48, -0.2);
    const doorWin = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 0.52, 1.12)), glassMat);
    doorWin.position.set(sx, 1.65, -0.2);
    const stepRail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 2.1, 6)), darkMat);
    stepRail.rotation.x = Math.PI / 2;
    stepRail.position.set(sx * 1.02, 0.72, 0.0);
    bodyPivot.add(doorSeam, doorWin, stepRail);
  }

  // Tapered tail boom, horizontal stabilizers, swept vertical fin & nav strobes
  const tailBoom = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.48, 5.6, 12)), oliveMat);
  tailBoom.rotation.x = Math.PI / 2;
  tailBoom.position.set(0, 1.85, -4.1);
  const hStab = new THREE.Mesh(track(new THREE.BoxGeometry(2.65, 0.09, 0.58)), oliveMat);
  hStab.position.set(0, 1.88, -5.6);
  const tailFin = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 2.05, 1.05)), oliveMat);
  tailFin.position.set(0, 2.65, -6.5);
  tailFin.rotation.x = 0.24;
  const navL = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 8, 6)), strobeRed);
  navL.position.set(-1.35, 1.88, -5.6);
  const navR = new THREE.Mesh(track(new THREE.SphereGeometry(0.08, 8, 6)), strobeGreen);
  navR.position.set(1.35, 1.88, -5.6);
  const tailBeacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.09, 8, 6)), strobeRed);
  tailBeacon.position.set(0, 3.68, -6.72);
  bodyPivot.add(cabin, belly, nose, centerRib, canopyBrow, pilotTorso, pilotHelm, tailBoom, hStab, tailFin, navL, navR, tailBeacon);

  // Curved tubular landing skids with angled crosstubes
  for (const sx of [-1.12, 1.12]) {
    const skid = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.085, 4.9, 10)), darkMat);
    skid.rotation.x = Math.PI / 2;
    skid.position.set(sx, 0.14, 0.45);
    const tipUp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.085, 0.72, 8)), darkMat);
    tipUp.position.set(sx, 0.28, 3.16);
    tipUp.rotation.x = 1.12;
    const strutF = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8)), darkMat);
    strutF.position.set(sx * 0.88, 0.54, 1.4);
    strutF.rotation.z = sx > 0 ? 0.35 : -0.35;
    const strutR = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 1.05, 8)), darkMat);
    strutR.position.set(sx * 0.88, 0.54, -0.65);
    strutR.rotation.z = sx > 0 ? 0.35 : -0.35;
    bodyPivot.add(skid, tipUp, strutF, strutR);
  }

  const mainRotor = new THREE.Group();
  mainRotor.position.set(0, 2.86, 0.3);
  const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.2, 0.52, 10)), darkMat);
  const hubCap = new THREE.Mesh(track(new THREE.ConeGeometry(0.38, 0.28, 12)), darkMat);
  hubCap.position.y = 0.34;
  const bladeGeo = track(new THREE.BoxGeometry(4.85, 0.048, 0.36));
  const tipGeo = track(new THREE.BoxGeometry(0.36, 0.052, 0.365));
  for (let i = 0; i < 4; i++) {
    const arm = new THREE.Group();
    arm.rotation.y = (i / 4) * Math.PI * 2;
    const blade = new THREE.Mesh(bladeGeo, darkMat);
    blade.position.set(2.65, 0.2, 0);
    const tip = new THREE.Mesh(tipGeo, tipYellowMat);
    tip.position.set(4.92, 0.2, 0);
    arm.add(blade, tip);
    mainRotor.add(arm);
  }
  mainRotor.add(mast, hubCap);
  bodyPivot.add(mainRotor);

  const tailRotor = new THREE.Group();
  tailRotor.position.set(0.28, 2.85, -6.65);
  const tHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, 0.16, 8)), darkMat);
  tHub.rotation.z = Math.PI / 2;
  const tb1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 1.85, 0.16)), darkMat);
  const tb2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.16, 1.85)), darkMat);
  tailRotor.add(tHub, tb1, tb2);
  bodyPivot.add(tailRotor);

  const glowGeo = track(new THREE.PlaneGeometry(1.5, 1.5));
  glowGeo.rotateX(-Math.PI / 2);
  const glowMat = track(
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.45 }),
  );
  const headlightGlowLeft = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowLeft.visible = false;
  const headlightGlowRight = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowRight.visible = false;
  root.add(headlightGlowLeft, headlightGlowRight);

  return {
    root,
    bodyPivot,
    boundingRadius: 6.2,
    visualCenterY: 1.85,
    wheelbase: 4.8,
    wheels: [],
    frontWheelPivots: [],
    headlightGlowLeft,
    headlightGlowRight,
    mainRotor,
    tailRotor,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

function createCoastalBoat(textures: GameTextures, colorOverride?: number): GenericVehicleRig {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const hullMat = track(new THREE.MeshPhysicalMaterial({
    color: colorOverride ?? 0xf8fafc,
    roughness: 0.2,
    metalness: 0.14,
    clearcoat: 0.95,
    clearcoatRoughness: 0.08,
  }));
  const stripeMat = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.32 }));
  const teakMat = track(new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.68 }));
  const cushionMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 }));
  const chromeMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.12, metalness: 1.0 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 }));
  const glassMat = track(new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.58, roughness: 0.06, clearcoat: 1.0 }));
  const portRed = track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 }));
  const stbdGreen = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.8 }));

  // Sculpted V-Hull extruded top-down with flared pointed bow!
  const hullShape = new THREE.Shape();
  hullShape.moveTo(-1.12, -2.75);
  hullShape.lineTo(1.12, -2.75);
  hullShape.quadraticCurveTo(1.24, 0.2, 1.08, 1.85);
  hullShape.quadraticCurveTo(0.75, 3.05, 0, 4.1);
  hullShape.quadraticCurveTo(-0.75, 3.05, -1.08, 1.85);
  hullShape.quadraticCurveTo(-1.24, 0.2, -1.12, -2.75);
  hullShape.closePath();

  const hullGeo = track(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.78,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 2,
    }),
  );
  hullGeo.rotateX(-Math.PI / 2);
  hullGeo.rotateY(Math.PI);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.02;
  hull.castShadow = true;
  hull.receiveShadow = true;
  bodyPivot.add(hull);

  // Lower blue waterline stripe & dark rubber gunwale rub-rail
  const stripeGeo = track(
    new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.03,
      bevelSegments: 1,
    }),
  );
  stripeGeo.rotateX(-Math.PI / 2);
  stripeGeo.rotateY(Math.PI);
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.position.y = 0.56;
  const rubRail = new THREE.Mesh(stripeGeo, darkMat);
  rubRail.scale.set(1.02, 0.65, 1.015);
  rubRail.position.y = 0.8;
  bodyPivot.add(stripe, rubRail);

  // Teak planked interior deck
  const deckGeo = track(
    new THREE.ExtrudeGeometry(hullShape, { depth: 0.08, bevelEnabled: false }),
  );
  deckGeo.rotateX(-Math.PI / 2);
  deckGeo.rotateY(Math.PI);
  const deck = new THREE.Mesh(deckGeo, teakMat);
  deck.scale.set(0.84, 1, 0.86);
  deck.position.set(0, 0.84, -0.06);
  bodyPivot.add(deck);

  // Stainless steel chrome bow rail
  for (const s of [-1, 1]) {
    const rail = new THREE.Mesh(track(new THREE.CylinderGeometry(0.026, 0.026, 2.35, 8)), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.rotation.z = s * 0.34;
    rail.position.set(s * 0.44, 1.18, 2.55);
    const stanch = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 6)), chromeMat);
    stanch.position.set(s * 0.72, 1.01, 1.85);
    bodyPivot.add(rail, stanch);
  }
  const bowNavL = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 8, 6)), portRed);
  bowNavL.position.set(-0.56, 0.96, 2.55);
  const bowNavR = new THREE.Mesh(track(new THREE.SphereGeometry(0.065, 8, 6)), stbdGreen);
  bowNavR.position.set(0.56, 0.96, 2.55);
  bodyPivot.add(bowNavL, bowNavR);

  // Helm console + steering wheel + throttle + framed wrap-around windshield
  const consoleBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, 0.86, 0.72)), darkMat);
  consoleBox.position.set(0, 1.26, 0.92);
  const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(0.2, 0.028, 6, 14)), chromeMat);
  wheel.position.set(-0.14, 1.48, 0.52);
  wheel.rotation.x = 0.55;
  const throttle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 6)), chromeMat);
  throttle.position.set(0.32, 1.68, 0.75);
  throttle.rotation.x = -0.3;
  const wsFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.88, 0.08, 0.14)), darkMat);
  wsFrame.position.set(0, 1.94, 1.15);
  const windshield = new THREE.Mesh(track(new THREE.BoxGeometry(1.82, 0.68, 0.08)), glassMat);
  windshield.position.set(0, 1.6, 1.26);
  windshield.rotation.x = -0.35;
  bodyPivot.add(consoleBox, wheel, throttle, wsFrame, windshield);

  // Cushioned marine seating with bolsters
  for (const bz of [-0.32, -1.72]) {
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(1.68, 0.34, 0.62)), teakMat);
    base.position.set(0, 1.04, bz);
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(1.62, 0.11, 0.56)), cushionMat);
    pad.position.set(0, 1.24, bz);
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(1.62, 0.36, 0.12)), cushionMat);
    back.position.set(0, 1.44, bz - 0.24);
    bodyPivot.add(base, pad, back);
  }

  // Sculpted outboard motor cowling, lower unit leg, cavitation plate & 3-blade prop
  const cowl = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.58, 0.62)), darkMat);
  cowl.position.set(0, 1.12, -3.02);
  const cowlStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 0.08, 0.54)), stripeMat);
  cowlStripe.position.set(0, 1.22, -3.02);
  const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.85, 0.34)), darkMat);
  leg.position.set(0, 0.45, -2.98);
  const cavPlate = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.04, 0.46)), darkMat);
  cavPlate.position.set(0, 0.22, -3.05);
  const propHub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.06, 0.22, 8)), chromeMat);
  propHub.rotation.x = Math.PI / 2;
  propHub.position.set(0, 0.14, -3.22);
  for (let b = 0; b < 3; b++) {
    const blade = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.26, 0.025)), chromeMat);
    const ang = (b / 3) * Math.PI * 2;
    blade.position.set(Math.sin(ang) * 0.14, 0.14 + Math.cos(ang) * 0.14, -3.26);
    blade.rotation.z = -ang;
    bodyPivot.add(blade);
  }
  bodyPivot.add(cowl, cowlStripe, leg, cavPlate, propHub);

  // Tubular bimini shade canopy with angled stainless frame
  const canopyMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.72 }));
  const canopyTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.05, 0.09, 2.38)), canopyMat);
  canopyTop.position.set(0, 2.28, -0.5);
  bodyPivot.add(canopyTop);
  for (const [px, pz, tilt] of [
    [-0.92, 0.56, -0.14],
    [0.92, 0.56, -0.14],
    [-0.92, -1.56, 0.14],
    [0.92, -1.56, 0.14],
  ]) {
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.028, 1.48, 8)), chromeMat);
    pole.position.set(px, 1.54, pz);
    pole.rotation.x = tilt;
    bodyPivot.add(pole);
  }

  const glowGeo = track(new THREE.PlaneGeometry(1.0, 1.0));
  glowGeo.rotateX(-Math.PI / 2);
  const glowMat = track(
    new THREE.MeshBasicMaterial({ map: textures.contactShadow, transparent: true, depthWrite: false, opacity: 0.35 }),
  );
  const headlightGlowLeft = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowLeft.visible = false;
  const headlightGlowRight = new THREE.Mesh(glowGeo, glowMat);
  headlightGlowRight.visible = false;
  root.add(headlightGlowLeft, headlightGlowRight);

  return {
    root,
    bodyPivot,
    boundingRadius: 3.4,
    visualCenterY: 1.05,
    wheelbase: 3.2,
    wheels: [],
    frontWheelPivots: [],
    headlightGlowLeft,
    headlightGlowRight,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function createPersonCharacter(
  coatColor: number,
  capColor: number,
  textures: GameTextures,
  isPlayer = false,
  isSoldier = false,
): CharacterRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const coatMat = track(new THREE.MeshStandardMaterial({ color: isSoldier ? 0x4b583d : coatColor, roughness: 0.8 }));
  const faceVariant: 'smile' | 'focus' | 'cheer' = isSoldier
    ? 'focus'
    : isPlayer
      ? 'smile'
      : coatColor % 3 === 0
        ? 'cheer'
        : 'smile';
  const skinMat = track(
    new THREE.MeshStandardMaterial({
      map: getExpressiveFaceTexture(faceVariant),
      roughness: 0.65,
    }),
  );
  const capMat = track(new THREE.MeshStandardMaterial({ color: isSoldier ? 0x35402b : capColor, roughness: 0.84 }));
  const pantMat = track(new THREE.MeshStandardMaterial({ color: isSoldier ? 0x3c4731 : 0x262c34, roughness: 0.88 }));
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.78 }));

  const sh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.1, 1.1)),
    track(
      new THREE.MeshBasicMaterial({
        map: textures.contactShadow,
        transparent: true,
        depthWrite: false,
        opacity: isPlayer ? 0.6 : 0.42,
      }),
    ),
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.04;
  root.add(sh);

  // Rounded capsule-style legs + shoes
  const legGeo = track(new THREE.CylinderGeometry(0.088, 0.075, 0.62, 10));
  legGeo.translate(0, -0.31, 0);
  const leftLeg = new THREE.Mesh(legGeo, pantMat);
  leftLeg.position.set(-0.14, 0.64, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantMat);
  rightLeg.position.set(0.14, 0.64, 0);
  rightLeg.castShadow = true;
  const shoeGeo = track(new THREE.BoxGeometry(0.16, 0.1, 0.25));
  const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
  shoeL.position.set(0, -0.58, 0.04);
  const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
  shoeR.position.set(0, -0.58, 0.04);
  leftLeg.add(shoeL);
  rightLeg.add(shoeR);
  root.add(leftLeg, rightLeg);

  // Rounded shoulders/torso + traditional Kashmiri winter pheran/overcoat hem
  const torso = new THREE.Mesh(track(new THREE.CylinderGeometry(0.27, 0.24, 0.84, 14)), coatMat);
  torso.scale.set(1.08, 1.0, 0.72);
  torso.position.y = 1.02;
  torso.castShadow = true;
  root.add(torso);

  let scarfTail: THREE.Group | undefined;
  if (isSoldier) {
    const vest = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.56, 0.5, 0.36)),
      track(new THREE.MeshStandardMaterial({ color: 0x2d3426, roughness: 0.9 })),
    );
    vest.position.y = 1.12;
    const rifle = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.08, 0.95, 0.12)),
      track(new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: 0.55, metalness: 0.6 })),
    );
    rifle.position.set(0.32, 1.05, 0.16);
    rifle.rotation.z = 0.18;
    root.add(vest, rifle);
  } else {
    // Traditional flared winter pheran/coat lower hem + draped woolen shawl wrap
    const pheranHem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.255, 0.33, 0.42, 14)), coatMat);
    pheranHem.scale.set(1.06, 1.0, 0.76);
    pheranHem.position.y = 0.62;
    pheranHem.castShadow = true;
    root.add(pheranHem);

    const shawlColor = isPlayer ? capColor : [0x7c2d12, 0x3f2e21, 0x1e3a5f, 0x5c3442, 0x4b5563][Math.abs(coatColor * 5 + capColor) % 5];
    const shawlMat = track(new THREE.MeshStandardMaterial({ color: shawlColor, roughness: 0.92 }));
    const scarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.23, 0.068, 8, 16)), shawlMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.42;
    root.add(scarf);
    // Draped shoulder shawl fold on pedestrians
    if (!isPlayer) {
      const drape = new THREE.Mesh(track(new THREE.CylinderGeometry(0.29, 0.31, 0.18, 14, 1, true)), shawlMat);
      drape.scale.set(1.12, 1.0, 0.78);
      drape.position.y = 1.32;
      root.add(drape);
    }
    // Trailing cloth scarf tail driven by spring-damper physics + shared wind noise
    if (isPlayer) {
      scarfTail = new THREE.Group();
      scarfTail.position.set(0.08, 1.42, -0.2);
      const segGeo = track(new THREE.BoxGeometry(0.11, 0.44, 0.028));
      segGeo.translate(0, -0.22, 0);
      const tailMesh = new THREE.Mesh(segGeo, capMat);
      scarfTail.add(tailMesh);
      root.add(scarfTail);
    }
  }

  // Articulated Upper Arm -> Elbow Joint -> Forearm -> Sculpted Hand (palm + thumb + 4 fingers)
  const upperArmGeo = track(new THREE.CylinderGeometry(0.072, 0.064, 0.30, 10));
  upperArmGeo.translate(0, -0.15, 0);
  const elbowGeo = track(new THREE.SphereGeometry(0.066, 8, 8));
  const forearmGeo = track(new THREE.CylinderGeometry(0.062, 0.052, 0.28, 10));
  forearmGeo.translate(0, -0.14, 0);
  const palmGeo = track(new THREE.BoxGeometry(0.076, 0.078, 0.036));
  const fingerGeo = track(new THREE.BoxGeometry(0.015, 0.064, 0.016));
  const thumbGeo = track(new THREE.BoxGeometry(0.018, 0.048, 0.018));

  const buildHandGroup = (isLeft: boolean, handMat: THREE.Material) => {
    const hand = new THREE.Group();
    hand.position.set(0, -0.30, 0);
    const palm = new THREE.Mesh(palmGeo, handMat);
    palm.position.set(0, -0.02, 0);
    hand.add(palm);
    // 4 articulated fingers (index, middle, ring, pinky)
    const fingerXs = [-0.028, -0.01, 0.01, 0.028];
    const fingerLens = [0.95, 1.12, 1.0, 0.78];
    for (let fi = 0; fi < 4; fi++) {
      const f = new THREE.Mesh(fingerGeo, handMat);
      f.scale.y = fingerLens[fi];
      f.position.set(fingerXs[fi], -0.082 - (fingerLens[fi] - 1) * 0.03, 0.004);
      f.rotation.x = 0.12;
      hand.add(f);
    }
    // Opposable thumb on inner edge
    const thumb = new THREE.Mesh(thumbGeo, handMat);
    thumb.position.set(isLeft ? 0.046 : -0.046, -0.024, 0.014);
    thumb.rotation.z = isLeft ? -0.58 : 0.58;
    thumb.rotation.x = 0.18;
    hand.add(thumb);
    return hand;
  };

  const handSkinMat = track(new THREE.MeshStandardMaterial({ color: isPlayer ? 0xe0b289 : [0xc68642, 0xd9a17a, 0xa86b3f, 0xe0b289][Math.abs(coatColor * 7) % 4], roughness: 0.62 }));

  const buildArticulatedArm = (sideX: number) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideX, 1.36, 0);
    const upper = new THREE.Mesh(upperArmGeo, coatMat);
    upper.castShadow = true;
    const elbow = new THREE.Mesh(elbowGeo, coatMat);
    elbow.position.set(0, -0.30, 0);
    const forearm = new THREE.Group();
    forearm.position.set(0, -0.30, 0);
    const foreMesh = new THREE.Mesh(forearmGeo, coatMat);
    foreMesh.castShadow = true;
    const hand = buildHandGroup(sideX < 0, handSkinMat);
    forearm.add(foreMesh, hand);
    forearm.rotation.x = -0.28; // natural slight human elbow bend at rest!
    shoulder.add(upper, elbow, forearm);
    return { shoulder, forearm };
  };

  const leftArmRig = buildArticulatedArm(-0.34);
  const rightArmRig = buildArticulatedArm(0.34);
  const leftArm = leftArmRig.shoulder;
  const rightArm = rightArmRig.shoulder;
  const leftForearm = leftArmRig.forearm;
  const rightForearm = rightArmRig.forearm;
  root.add(leftArm, rightArm);

  // Expressive sculpted head facing +Z with 3D ears, eyes, eyebrows, nose, animated lips & beards/hair!
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.225, 16, 12)), skinMat);
  head.position.y = 1.68;
  head.rotation.y = -Math.PI / 2; // Align texture center (u=0.5) to face forward (+Z)!
  head.castShadow = true;
  root.add(head);

  // Local forward (+Z) facial features parented to root at head center
  const faceGeoSeed = Math.abs(coatColor * 17 + capColor * 31) >>> 0;
  const facialSkinMat = track(new THREE.MeshStandardMaterial({ color: isPlayer ? 0xd9a17a : [0xc68642, 0xd9a17a, 0xa86b3f, 0xe0b289][faceGeoSeed % 4], roughness: 0.6 }));
  const hairMat = track(new THREE.MeshStandardMaterial({ color: [0x111827, 0x1f2937, 0x3b2314, 0x292524][faceGeoSeed % 4], roughness: 0.85 }));
  const lipMat = track(new THREE.MeshStandardMaterial({ color: 0x8b3a3a, roughness: 0.45 }));

  // 3D Left & Right Ears
  for (const ex of [-0.22, 0.22]) {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.048, 8, 8)), facialSkinMat);
    ear.scale.set(0.55, 1.08, 0.72);
    ear.position.set(ex, 1.68, 0.01);
    root.add(ear);
  }
  // 3D Nose
  const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.03, 0.082, 6)), facialSkinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, 1.665, 0.228);
  root.add(nose);
  // 3D Eyes + Brows
  const scleraMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  const irisMat = track(new THREE.MeshBasicMaterial({ color: 0x0f172a }));
  for (const ex of [-0.075, 0.075]) {
    const sc = new THREE.Mesh(track(new THREE.SphereGeometry(0.03, 6, 6)), scleraMat);
    sc.position.set(ex, 1.715, 0.194);
    const pu = new THREE.Mesh(track(new THREE.SphereGeometry(0.016, 6, 6)), irisMat);
    pu.position.set(ex, 1.715, 0.218);
    const br = new THREE.Mesh(track(new THREE.BoxGeometry(0.062, 0.016, 0.02)), hairMat);
    br.position.set(ex, 1.76, 0.202);
    root.add(sc, pu, br);
  }
  // Animated 3D Mouth / Lips (scales vertically while speaking!)
  const mouth = new THREE.Mesh(track(new THREE.BoxGeometry(0.095, 0.026, 0.028)), lipMat);
  mouth.position.set(0, 1.59, 0.206);
  root.add(mouth);

  // Varied beard / moustache for men & pedestrians (clean / moustache / trim / full beard)
  if (!isPlayer && !isSoldier) {
    const bStyle = faceGeoSeed % 5;
    if (bStyle === 1 || bStyle === 2) {
      const stache = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, 0.022, 0.032)), hairMat);
      stache.position.set(0, 1.622, 0.215);
      root.add(stache);
    }
    if (bStyle === 2) {
      const beard = new THREE.Mesh(track(new THREE.SphereGeometry(0.195, 10, 8, 0, Math.PI * 2, Math.PI * 0.58, Math.PI * 0.36)), hairMat);
      beard.position.set(0, 1.655, 0.05);
      root.add(beard);
    }
  } else if (isPlayer) {
    // Neat athletic moustache & jawline styling on player hero
    const stache = new THREE.Mesh(track(new THREE.BoxGeometry(0.105, 0.02, 0.028)), hairMat);
    stache.position.set(0, 1.624, 0.214);
    root.add(stache);
  }

  const cap = new THREE.Mesh(
    track(new THREE.SphereGeometry(isSoldier ? 0.25 : 0.238, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.54)),
    capMat,
  );
  cap.position.y = 1.72;
  const capCuff = new THREE.Mesh(
    track(new THREE.TorusGeometry(isSoldier ? 0.235 : 0.226, 0.032, 6, 18)),
    capMat,
  );
  capCuff.rotation.x = Math.PI / 2;
  capCuff.position.y = 1.71;
  root.add(cap, capCuff);

  // Body build & height variation for NPCs (player keeps balanced athletic scale)
  if (!isPlayer && !isSoldier) {
    const hVar = 0.88 + ((faceGeoSeed % 7) / 6) * 0.28;
    const wVar = [0.82, 0.96, 1.08, 1.28][(faceGeoSeed >> 2) % 4];
    torso.scale.set(1.08 * wVar, 1.0, 0.72 * wVar);
    root.scale.set(1, hVar, 1);
  }

  // Glowing 3D Smartphone prop held in the player's right hand when phone app opens!
  let phoneProp: THREE.Group | undefined;
  if (isPlayer) {
    phoneProp = new THREE.Group();
    const phoneBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.14, 0.25, 0.025)),
      track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.8 })),
    );
    const phoneScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.115, 0.21)),
      track(new THREE.MeshBasicMaterial({ color: 0x38bdf8 })),
    );
    phoneScreen.position.z = 0.015;
    phoneProp.add(phoneBody, phoneScreen);
    phoneProp.position.set(0, -0.26, 0.11);
    phoneProp.rotation.x = -0.35;
    phoneProp.visible = false;
    rightForearm.add(phoneProp);
  }

  return {
    root,
    head,
    leftLeg,
    rightLeg,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    mouth,
    phoneProp,
    coatMat,
    pantMat,
    capMat,
    shoeMat,
    scarfTail,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
