import * as THREE from 'three';
import type { TravelMode } from '../travelTypes';
import { FLIGHT_SEATS, TRAIN_SEATS, BUS_SEATS } from '../travelTypes';
import { createPersonCharacter } from './vehicles';

export interface TransitSeatSpec {
  seatId: string;
  localX: number;
  localY: number;
  localZ: number;
  cushionY: number;
  facingLocalYaw: number;
  highlightMesh: THREE.Mesh;
}

export interface WalkClampResult {
  lx: number;
  ly: number;
  lz: number;
  onRamp: boolean;
  exitedExterior: boolean;
}

export interface BoardableTransitCraft {
  mode: TravelMode;
  group: THREE.Group;
  exteriorRoofGroup: THREE.Group;
  seats: TransitSeatSpec[];
  floorY: number;
  boardingDoorLocalX: number;
  boardingDoorLocalZ: number;
  rampExitLocalX: number;
  rampExitLocalZ: number;
  cabinRadiusM: number;
  setDoorOpenFraction: (f: number) => void;
  getDoorOpenFraction: () => number;
  setHighlightedSeat: (seatId: string | null) => void;
  clampLocalWalk: (lx: number, lz: number, doorOpen: boolean) => WalkClampResult;
  localToWorld: (lx: number, ly: number, lz: number, out: THREE.Vector3) => THREE.Vector3;
  worldToLocal: (wx: number, wz: number) => { lx: number; lz: number };
  updateVisuals: (dt: number, speedMps: number, elapsed: number) => void;
  dispose: () => void;
}

function makeSeatBadgeTexture(seatId: string, bgHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 64, 64);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 56, 56);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(seatId, 32, 33);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeLiverySignTexture(title: string, sub: string, bg: string, fg: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, 96);
  ctx.fillStyle = fg;
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 36);
  ctx.font = 'bold 20px sans-serif';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(sub, 256, 72);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBoardableTransitCraft(mode: TravelMode, accentHex = 0x0284c7): BoardableTransitCraft {
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const group = new THREE.Group();
  group.rotation.order = 'YXZ';
  const exteriorRoofGroup = new THREE.Group();
  group.add(exteriorRoofGroup);

  const seats: TransitSeatSpec[] = [];
  const spinTargets: THREE.Object3D[] = [];
  const wheelRollTargets: THREE.Object3D[] = [];

  const unitBox = track(new THREE.BoxGeometry(1, 1, 1));
  const unitCyl = track(new THREE.CylinderGeometry(1, 1, 1, 14));
  const ringGeo = track(new THREE.RingGeometry(0.42, 0.58, 22));

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx = 1,
    sy = 1,
    sz = 1,
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    parent.add(m);
    return m;
  };

  let floorY = 1.65;
  let minAisleX = -6.2;
  let maxAisleX = 6.2;
  let maxCabinHalfW = 1.65;
  let doorLocalX = 6.1;
  let doorLocalZ = -2.0; // -Z side faces terminal/platform/bay when craft yaw = 0!
  let rampExitLocalX = 6.1;
  let rampExitLocalZ = -5.6;
  let cabinRadiusM = 2.6;

  let doorPivotA: THREE.Object3D | null = null;
  let doorPivotB: THREE.Object3D | null = null;
  let rampGroup: THREE.Group | null = null;
  let highlightedSeatId: string | null = null;
  let doorOpenFraction = 1;

  const whiteHullMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.18 }));
  const stripeMat = track(new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.35, metalness: 0.25 }));
  const darkMetalMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.65 }));
  const carpetMat = track(
    new THREE.MeshStandardMaterial({
      color: mode === 'flight' ? 0x1e3a5f : mode === 'train' ? 0x334155 : 0x27272a,
      roughness: 0.85,
    }),
  );
  const aisleMat = track(
    new THREE.MeshStandardMaterial({
      color: mode === 'flight' ? 0x0ea5e9 : mode === 'train' ? 0x94a3b8 : 0x52525b,
      roughness: 0.72,
    }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.1,
      metalness: 0.1,
      transparent: true,
      opacity: 0.5,
    }),
  );
  const seatCushionMat = track(
    new THREE.MeshStandardMaterial({
      color: mode === 'flight' ? 0x0369a1 : mode === 'train' ? 0x0f766e : 0xb45309,
      roughness: 0.65,
    }),
  );
  const seatBackMat = track(
    new THREE.MeshStandardMaterial({
      color: mode === 'flight' ? 0x0c4a6e : mode === 'train' ? 0x115e59 : 0x92400e,
      roughness: 0.62,
    }),
  );
  const interiorLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfef08a,
      emissiveIntensity: 1.1,
    }),
  );
  const rampMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.55, metalness: 0.4 }));
  const rampRailMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4, metalness: 0.3 }));

  const createSeatUnit = (seatId: string, lx: number, lz: number, seatW: number, badgeBg: string) => {
    const sg = new THREE.Group();
    sg.position.set(lx, floorY, lz);
    // Pedestal base
    addMesh(sg, unitBox, darkMetalMat, 0, 0.2, 0, seatW * 0.68, 0.34, 0.44);
    // Cushion
    addMesh(sg, unitBox, seatCushionMat, 0.04, 0.44, 0, 0.56, 0.16, seatW);
    // Reclined backrest (behind -X so character faces +X!)
    addMesh(sg, unitBox, seatBackMat, -0.22, 0.88, 0, 0.16, 0.82, seatW);
    // Headrest + printed Seat ID badge facing aisle
    addMesh(sg, unitBox, whiteHullMat, -0.24, 1.24, 0, 0.18, 0.22, seatW * 0.72);
    const badgeTex = track(makeSeatBadgeTexture(seatId, badgeBg));
    const badgeMat = track(new THREE.MeshBasicMaterial({ map: badgeTex }));
    addMesh(sg, unitBox, badgeMat, 0.14, 1.24, 0, 0.04, 0.26, 0.26);

    // Glowing highlight ring at floor beside seat when assigned to player
    const hlMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.88,
      }),
    );
    const highlightMesh = new THREE.Mesh(ringGeo, hlMat);
    highlightMesh.rotation.x = -Math.PI / 2;
    highlightMesh.position.set(0.06, 0.05, lz > 0 ? -0.58 : 0.58);
    highlightMesh.visible = false;
    sg.add(highlightMesh);
    group.add(sg);

    seats.push({
      seatId,
      localX: lx + 0.05,
      localY: floorY,
      localZ: lz,
      cushionY: floorY - 0.12,
      facingLocalYaw: Math.PI / 2,
      highlightMesh,
    });
  };

  if (mode === 'flight') {
    // Commercial India Air A320 Jet aligned along +X (nose at +11.5, tail at -11.5)
    floorY = 1.65;
    minAisleX = -6.0;
    maxAisleX = 6.6;
    maxCabinHalfW = 1.78;
    doorLocalX = 6.0;
    doorLocalZ = -2.0;
    rampExitLocalX = 6.0;
    rampExitLocalZ = -5.6;
    cabinRadiusM = 2.6;

    // Cabin Floor Deck
    addMesh(group, unitBox, carpetMat, 0, floorY - 0.14, 0, 14.8, 0.24, 3.8);
    addMesh(group, unitBox, aisleMat, 0.2, floorY - 0.01, 0, 14.0, 0.03, 0.92);

    // Lower Fuselage Belly & Stripe
    addMesh(group, unitBox, whiteHullMat, 0, 0.92, 0, 15.6, 1.15, 3.6);
    addMesh(group, unitBox, stripeMat, 0, 1.48, 0, 15.7, 0.24, 3.92);

    // Side Cabin Walls with Window Slits + Boarding Doorway Gap on -Z at x in [5.0, 7.0]
    addMesh(group, unitBox, whiteHullMat, 0, 2.55, 1.92, 14.8, 1.85, 0.16);
    addMesh(group, unitBox, glassMat, 0, 2.72, 1.95, 12.2, 0.56, 0.22);
    // -Z wall split around door [5.0..7.0]
    addMesh(group, unitBox, whiteHullMat, -1.2, 2.55, -1.92, 12.4, 1.85, 0.16);
    addMesh(group, unitBox, glassMat, -1.2, 2.72, -1.95, 10.6, 0.56, 0.22);
    addMesh(group, unitBox, whiteHullMat, 7.25, 2.55, -1.92, 0.5, 1.85, 0.16);

    // Nose Cone & Cockpit (+X)
    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(1.72, 4.6, 14)), whiteHullMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(9.8, 1.95, 0);
    group.add(nose);
    addMesh(group, unitBox, glassMat, 8.2, 2.55, 0, 1.7, 0.72, 2.6);
    // Cockpit partition & Captain
    addMesh(group, unitBox, darkMetalMat, 7.1, 2.55, 0, 0.18, 1.8, 3.2);
    const pilot = createPersonCharacter(0x0f172a, 0x38bdf8, null, false, false);
    pilot.root.scale.setScalar(0.92);
    pilot.root.position.set(7.9, floorY - 0.1, -0.55);
    pilot.root.rotation.y = Math.PI / 2;
    pilot.leftLeg.rotation.x = -1.3;
    pilot.rightLeg.rotation.x = -1.3;
    group.add(pilot.root);

    // Tail Cone & Vertical Stabilizer (-X)
    const tailCone = new THREE.Mesh(track(new THREE.ConeGeometry(1.75, 4.8, 14)), whiteHullMat);
    tailCone.rotation.z = Math.PI / 2;
    tailCone.position.set(-9.9, 2.1, 0);
    group.add(tailCone);
    addMesh(group, unitBox, stripeMat, -10.3, 4.4, 0, 2.8, 3.8, 0.26);
    addMesh(group, unitBox, whiteHullMat, -10.4, 2.45, 0, 2.2, 0.2, 6.8);

    // Swept Wings & Twin Turbofan Engines
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(unitBox, whiteHullMat);
      wing.scale.set(4.6, 0.24, 9.6);
      wing.position.set(-0.6, 1.38, side * 6.5);
      wing.rotation.y = side * -0.22;
      group.add(wing);

      const nacelle = new THREE.Mesh(unitCyl, darkMetalMat);
      nacelle.rotation.z = Math.PI / 2;
      nacelle.scale.set(0.68, 2.1, 0.68);
      nacelle.position.set(0.7, 0.92, side * 4.5);
      group.add(nacelle);

      const spinner = new THREE.Mesh(unitBox, stripeMat);
      spinner.scale.set(0.18, 0.95, 0.16);
      spinner.position.set(1.8, 0.92, side * 4.5);
      group.add(spinner);
      spinTargets.push(spinner);
    }

    // Tricycle Landing Gear
    for (const [gx, gz] of [
      [7.4, 0],
      [-1.4, -2.0],
      [-1.4, 2.0],
    ] as const) {
      addMesh(group, unitBox, darkMetalMat, gx, 0.5, gz, 0.2, 0.78, 0.2);
      const wheel = new THREE.Mesh(unitCyl, darkMetalMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.scale.set(0.36, 0.24, 0.36);
      wheel.position.set(gx, 0.36, gz);
      group.add(wheel);
      wheelRollTargets.push(wheel);
    }

    // Livery Sign Banner
    const livTex = track(makeLiverySignTexture('INDIA AIR', 'AIRBUS A320 · EXPRESS', '#0c4a6e', '#38bdf8'));
    const livMat = track(new THREE.MeshBasicMaterial({ map: livTex }));
    addMesh(group, unitBox, livMat, -0.8, 2.08, -2.02, 5.2, 0.56, 0.04);
    addMesh(group, unitBox, livMat, -0.8, 2.08, 2.02, 5.2, 0.56, 0.04);

    // Removable Fuselage Roof Canopy (auto-hidden when camera/player inside!)
    addMesh(exteriorRoofGroup, unitBox, whiteHullMat, 0, 3.68, 0, 14.8, 0.42, 3.76);
    addMesh(exteriorRoofGroup, unitBox, interiorLightMat, 0, 3.42, 0, 12.6, 0.08, 0.55);

    // Hinged Boarding Door at (5.05..6.95, -1.92)
    doorPivotA = new THREE.Group();
    doorPivotA.position.set(5.1, floorY, -1.92);
    addMesh(doorPivotA, unitBox, stripeMat, 0.9, 0.92, 0, 1.82, 1.84, 0.14);
    addMesh(doorPivotA, unitBox, glassMat, 0.9, 1.24, 0, 0.52, 0.52, 0.18);
    group.add(doorPivotA);

    // Deployable Airstair Ramp descending from (6.0, floorY=1.65, -2.0) to ground (6.0, 0.05, -5.5)
    rampGroup = new THREE.Group();
    rampGroup.position.set(doorLocalX, 0, doorLocalZ);
    const stepCount = 7;
    for (let s = 0; s < stepCount; s++) {
      const f = (s + 0.5) / stepCount;
      const sy = floorY * (1 - f) + 0.06;
      const sz = -f * 3.4;
      addMesh(rampGroup, unitBox, rampMat, 0, sy, sz, 1.75, 0.12, 0.54);
    }
    addMesh(rampGroup, unitBox, rampRailMat, -0.84, floorY * 0.5 + 0.42, -1.75, 0.08, 0.7, 3.5);
    addMesh(rampGroup, unitBox, rampRailMat, 0.84, floorY * 0.5 + 0.42, -1.75, 0.08, 0.7, 3.5);
    group.add(rampGroup);

    // 16 Seats (Rows 1..4: A, B left -Z; C, D right +Z)
    const rowXs = [3.8, 1.6, -0.6, -2.8];
    const zCols = [-1.42, -0.84, 0.84, 1.42];
    let si = 0;
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        createSeatUnit(FLIGHT_SEATS[si++], rowXs[r], zCols[c], 0.5, '#0284c7');
      }
    }
  } else if (mode === 'train') {
    // Vande Bharat / Express AC Chair Car Coach along +X
    floorY = 0.85;
    minAisleX = -6.8;
    maxAisleX = 6.8;
    maxCabinHalfW = 1.6;
    doorLocalX = 6.2;
    doorLocalZ = -1.72;
    rampExitLocalX = 6.2;
    rampExitLocalZ = -3.8;
    cabinRadiusM = 2.4;

    addMesh(group, unitBox, darkMetalMat, 0, 0.42, 0, 16.4, 0.42, 3.2);
    addMesh(group, unitBox, carpetMat, 0, floorY - 0.06, 0, 16.2, 0.14, 3.35);
    addMesh(group, unitBox, aisleMat, 0, floorY + 0.01, 0, 15.0, 0.02, 0.88);

    // Wheels/Bogies
    for (const wx of [-6.0, -4.4, 4.4, 6.0]) {
      for (const wz of [-1.4, 1.4]) {
        const w = new THREE.Mesh(unitCyl, darkMetalMat);
        w.rotation.x = Math.PI / 2;
        w.scale.set(0.36, 0.16, 0.36);
        w.position.set(wx, 0.36, wz);
        group.add(w);
        wheelRollTargets.push(w);
      }
    }

    // Walls with door gap on -Z at x in [5.2..7.2]
    addMesh(group, unitBox, whiteHullMat, 0, 2.05, 1.68, 16.2, 2.4, 0.14);
    addMesh(group, unitBox, stripeMat, 0, 1.35, 1.72, 16.2, 0.42, 0.16);
    addMesh(group, unitBox, glassMat, 0, 2.35, 1.72, 13.6, 0.9, 0.18);

    addMesh(group, unitBox, whiteHullMat, -1.4, 2.05, -1.68, 13.2, 2.4, 0.14);
    addMesh(group, unitBox, stripeMat, -1.4, 1.35, -1.72, 13.2, 0.42, 0.16);
    addMesh(group, unitBox, glassMat, -1.4, 2.35, -1.72, 11.4, 0.9, 0.18);
    addMesh(group, unitBox, whiteHullMat, 7.6, 2.05, -1.68, 0.9, 2.4, 0.14);

    // Aerodynamic Nose (+X) & Tail Bulkhead (-X)
    const locoNose = new THREE.Mesh(track(new THREE.ConeGeometry(1.72, 3.2, 6)), whiteHullMat);
    locoNose.rotation.z = -Math.PI / 2;
    locoNose.position.set(9.6, 1.85, 0);
    group.add(locoNose);
    addMesh(group, unitBox, glassMat, 8.2, 2.35, 0, 1.2, 0.85, 2.5);
    addMesh(group, unitBox, whiteHullMat, -8.1, 2.05, 0, 0.2, 2.4, 3.35);

    const trainDriver = createPersonCharacter(0x1e3a8a, 0xfacc15, null, false, false);
    trainDriver.root.scale.setScalar(0.92);
    trainDriver.root.position.set(8.0, floorY - 0.1, 0);
    trainDriver.root.rotation.y = Math.PI / 2;
    trainDriver.leftLeg.rotation.x = -1.3;
    trainDriver.rightLeg.rotation.x = -1.3;
    group.add(trainDriver.root);

    const trainTex = track(makeLiverySignTexture('VANDE BHARAT EXPRESS', 'AC CHAIR CAR · NATIONAL RAIL', '#0f766e', '#fef08a'));
    const trainMat = track(new THREE.MeshBasicMaterial({ map: trainTex }));
    addMesh(group, unitBox, trainMat, -1.4, 1.75, -1.8, 5.4, 0.56, 0.04);
    addMesh(group, unitBox, trainMat, -1.4, 1.75, 1.8, 5.4, 0.56, 0.04);

    addMesh(exteriorRoofGroup, unitBox, whiteHullMat, 0, 3.35, 0, 16.4, 0.34, 3.45);
    addMesh(exteriorRoofGroup, unitBox, interiorLightMat, 0, 3.12, 0, 14.2, 0.08, 0.55);

    // Double Sliding Coach Door at x=[5.2..7.2], z=-1.68
    doorPivotA = new THREE.Group();
    doorPivotA.position.set(5.7, floorY, -1.68);
    addMesh(doorPivotA, unitBox, stripeMat, 0, 1.0, 0, 0.95, 2.0, 0.12);
    addMesh(doorPivotA, unitBox, glassMat, 0, 1.25, 0, 0.55, 0.85, 0.16);
    group.add(doorPivotA);

    doorPivotB = new THREE.Group();
    doorPivotB.position.set(6.7, floorY, -1.68);
    addMesh(doorPivotB, unitBox, stripeMat, 0, 1.0, 0, 0.95, 2.0, 0.12);
    addMesh(doorPivotB, unitBox, glassMat, 0, 1.25, 0, 0.55, 0.85, 0.16);
    group.add(doorPivotB);

    // Platform Entry Footboard Ramp
    rampGroup = new THREE.Group();
    rampGroup.position.set(doorLocalX, 0, doorLocalZ);
    for (let s = 0; s < 4; s++) {
      const f = (s + 0.5) / 4;
      addMesh(rampGroup, unitBox, rampMat, 0, floorY * (1 - f) + 0.08, -f * 2.0, 1.9, 0.1, 0.52);
    }
    group.add(rampGroup);

    // 12 Seats (C1..C12 along 6 rows left/right)
    const rowXs = [4.2, 2.2, 0.2, -1.8, -3.8, -5.8];
    let si = 0;
    for (let r = 0; r < 6; r++) {
      createSeatUnit(TRAIN_SEATS[si++], rowXs[r], -1.06, 0.62, '#0f766e');
      createSeatUnit(TRAIN_SEATS[si++], rowXs[r], 1.06, 0.62, '#0f766e');
    }
  } else {
    // Sawari Volvo Interstate AC Bus along +X
    floorY = 0.68;
    minAisleX = -4.9;
    maxAisleX = 4.6;
    maxCabinHalfW = 1.42;
    doorLocalX = 4.2;
    doorLocalZ = -1.48;
    rampExitLocalX = 4.2;
    rampExitLocalZ = -3.4;
    cabinRadiusM = 2.1;

    addMesh(group, unitBox, darkMetalMat, 0, 0.36, 0, 11.4, 0.32, 2.7);
    addMesh(group, unitBox, carpetMat, 0, floorY - 0.06, 0, 11.2, 0.12, 2.84);
    addMesh(group, unitBox, aisleMat, -0.2, floorY + 0.01, 0, 10.2, 0.02, 0.78);

    // Tires
    for (const wx of [-3.6, 3.6]) {
      for (const wz of [-1.25, 1.25]) {
        const w = new THREE.Mesh(unitCyl, darkMetalMat);
        w.rotation.x = Math.PI / 2;
        w.scale.set(0.46, 0.24, 0.46);
        w.position.set(wx, 0.46, wz);
        group.add(w);
        wheelRollTargets.push(w);
      }
    }

    // Walls with door gap on -Z at x in [3.4..5.0]
    addMesh(group, unitBox, whiteHullMat, 0, 1.82, 1.42, 11.2, 2.2, 0.14);
    addMesh(group, unitBox, stripeMat, 0, 1.15, 1.45, 11.2, 0.38, 0.16);
    addMesh(group, unitBox, glassMat, 0, 2.12, 1.45, 9.6, 0.88, 0.18);

    addMesh(group, unitBox, whiteHullMat, -1.1, 1.82, -1.42, 9.0, 2.2, 0.14);
    addMesh(group, unitBox, stripeMat, -1.1, 1.15, -1.45, 9.0, 0.38, 0.16);
    addMesh(group, unitBox, glassMat, -1.1, 2.12, -1.45, 7.8, 0.88, 0.18);
    addMesh(group, unitBox, whiteHullMat, 5.25, 1.82, -1.42, 0.7, 2.2, 0.14);

    // Front Windshield (+X) & Rear Bulkhead (-X)
    addMesh(group, unitBox, whiteHullMat, 5.6, 1.12, 0, 0.22, 0.88, 2.84);
    addMesh(group, unitBox, glassMat, 5.58, 2.15, 0, 0.18, 1.35, 2.74);
    addMesh(group, unitBox, whiteHullMat, -5.6, 1.82, 0, 0.2, 2.2, 2.84);

    // Coach Driver & Steering wheel
    const busDriver = createPersonCharacter(0x92400e, 0x0f172a, null, false, false);
    busDriver.root.scale.setScalar(0.92);
    busDriver.root.position.set(4.85, floorY - 0.1, 0.75);
    busDriver.root.rotation.y = Math.PI / 2;
    busDriver.leftLeg.rotation.x = -1.3;
    busDriver.rightLeg.rotation.x = -1.3;
    group.add(busDriver.root);
    const sw = new THREE.Mesh(unitCyl, darkMetalMat);
    sw.rotation.z = 0.55;
    sw.scale.set(0.24, 0.05, 0.24);
    sw.position.set(5.2, floorY + 0.68, 0.75);
    group.add(sw);

    const busTex = track(makeLiverySignTexture('SAWARI VOLVO AC', 'INTERSTATE SLEEPER · COACH', '#9a3412', '#fde68a'));
    const busMat = track(new THREE.MeshBasicMaterial({ map: busTex }));
    addMesh(group, unitBox, busMat, -1.2, 1.5, -1.52, 4.4, 0.52, 0.04);
    addMesh(group, unitBox, busMat, -1.2, 1.5, 1.52, 4.4, 0.52, 0.04);

    addMesh(exteriorRoofGroup, unitBox, whiteHullMat, 0, 2.98, 0, 11.4, 0.3, 2.96);
    addMesh(exteriorRoofGroup, unitBox, interiorLightMat, 0, 2.78, 0, 9.6, 0.08, 0.45);

    doorPivotA = new THREE.Group();
    doorPivotA.position.set(3.45, floorY, -1.42);
    addMesh(doorPivotA, unitBox, stripeMat, 0.75, 0.95, 0, 1.5, 1.9, 0.12);
    addMesh(doorPivotA, unitBox, glassMat, 0.75, 1.25, 0, 0.7, 0.85, 0.16);
    group.add(doorPivotA);

    rampGroup = new THREE.Group();
    rampGroup.position.set(doorLocalX, 0, doorLocalZ);
    for (let s = 0; s < 3; s++) {
      const f = (s + 0.5) / 3;
      addMesh(rampGroup, unitBox, rampMat, 0, floorY * (1 - f) + 0.06, -f * 1.85, 1.45, 0.1, 0.62);
    }
    group.add(rampGroup);

    // 12 Seats (1A..6B)
    const rowXs = [2.8, 1.3, -0.2, -1.7, -3.2, -4.5];
    let si = 0;
    for (let r = 0; r < 6; r++) {
      createSeatUnit(BUS_SEATS[si++], rowXs[r], -0.92, 0.54, '#b45309');
      createSeatUnit(BUS_SEATS[si++], rowXs[r], 0.92, 0.54, '#b45309');
    }
  }

  const setDoorOpenFraction = (f: number) => {
    doorOpenFraction = THREE.MathUtils.clamp(f, 0, 1);
    if (mode === 'train') {
      if (doorPivotA) doorPivotA.position.x = 5.7 - doorOpenFraction * 0.88;
      if (doorPivotB) doorPivotB.position.x = 6.7 + doorOpenFraction * 0.88;
    } else if (doorPivotA) {
      doorPivotA.rotation.y = -doorOpenFraction * 1.45;
    }
    if (rampGroup) {
      rampGroup.visible = doorOpenFraction > 0.25;
      rampGroup.scale.y = Math.max(0.05, doorOpenFraction);
    }
  };
  setDoorOpenFraction(1);

  const setHighlightedSeat = (seatId: string | null) => {
    highlightedSeatId = seatId;
    for (const s of seats) {
      s.highlightMesh.visible = Boolean(seatId && s.seatId === seatId);
    }
  };

  const clampLocalWalk = (rawLx: number, rawLz: number, doorOpen: boolean): WalkClampResult => {
    let lx = THREE.MathUtils.clamp(rawLx, minAisleX, maxAisleX);
    let lz = rawLz;
    const nearDoorX = Math.abs(lx - doorLocalX) <= 0.85;

    // On ramp / outside doorway (-Z direction)
    if (doorOpen && nearDoorX && lz < -maxCabinHalfW + 0.15) {
      const outerMinZ = rampExitLocalZ - 0.35;
      if (lz <= outerMinZ) {
        return {
          lx: rampExitLocalX,
          ly: 0.04,
          lz: rampExitLocalZ,
          onRamp: true,
          exitedExterior: true,
        };
      }
      lx = THREE.MathUtils.clamp(lx, doorLocalX - 0.65, doorLocalX + 0.65);
      const t = THREE.MathUtils.clamp((-maxCabinHalfW + 0.15 - lz) / Math.max(0.5, -maxCabinHalfW + 0.15 - rampExitLocalZ), 0, 1);
      return {
        lx,
        ly: floorY * (1 - t) + 0.04 * t,
        lz,
        onRamp: true,
        exitedExterior: false,
      };
    }

    // Clamp inside cabin floor & seat access corridor
    const maxSeatReachZ = maxCabinHalfW - 0.55;
    lz = THREE.MathUtils.clamp(lz, -maxSeatReachZ, maxSeatReachZ);
    return {
      lx,
      ly: floorY,
      lz,
      onRamp: false,
      exitedExterior: false,
    };
  };

  const localToWorld = (lx: number, ly: number, lz: number, out: THREE.Vector3): THREE.Vector3 => {
    out.set(lx, ly, lz);
    out.applyEuler(group.rotation);
    out.add(group.position);
    return out;
  };

  const worldToLocal = (wx: number, wz: number): { lx: number; lz: number } => {
    const dx = wx - group.position.x;
    const dz = wz - group.position.z;
    const yaw = group.rotation.y;
    const c = Math.cos(-yaw);
    const s = Math.sin(-yaw);
    return {
      lx: dx * c + dz * s,
      lz: -dx * s + dz * c,
    };
  };

  const updateVisuals = (dt: number, speedMps: number, elapsed: number) => {
    for (const sp of spinTargets) {
      sp.rotation.x += (12 + speedMps * 0.4) * dt;
    }
    for (const wh of wheelRollTargets) {
      wh.rotation.y += speedMps * dt * 0.9;
    }
    if (highlightedSeatId) {
      const pulse = 1 + Math.sin(elapsed * 5.2) * 0.14;
      for (const s of seats) {
        if (s.seatId === highlightedSeatId) {
          s.highlightMesh.scale.set(pulse, pulse, 1);
        }
      }
    }
  };

  return {
    mode,
    group,
    exteriorRoofGroup,
    seats,
    floorY,
    boardingDoorLocalX: doorLocalX,
    boardingDoorLocalZ: doorLocalZ,
    rampExitLocalX,
    rampExitLocalZ,
    cabinRadiusM,
    setDoorOpenFraction,
    getDoorOpenFraction: () => doorOpenFraction,
    setHighlightedSeat,
    clampLocalWalk,
    localToWorld,
    worldToLocal,
    updateVisuals,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
