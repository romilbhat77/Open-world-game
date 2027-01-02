import * as THREE from 'three';
import type { OBB } from '../physics/deterministicPhysics';

export interface PhysicalDoorRef {
  id: string;
  label: string;
  pivot: THREE.Group;
  hingeX: number;
  hingeZ: number;
  closedYaw: number;
  /** Direction hinge swings (+1 = outward right-hand / inward depending on hinge side, -1 = opposite) */
  openSign: 1 | -1;
  doorWidth: number;
  doorThickness: number;
  handleLocalX: number;
  handleLocalY: number;
  handleWorldPos: THREE.Vector3;
  centerWorldPos: THREE.Vector3;
  currentAngle: number;
  targetAngle: number;
  isOpen: boolean;
  shopId?: string;
  colliderObb: OBB;
}

export interface HingedDoorAssets {
  frameMat: THREE.MeshStandardMaterial;
  woodLeafMat: THREE.MeshStandardMaterial;
  metalLeafMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  brassHandleMat: THREE.MeshStandardMaterial;
  unitBoxGeo: THREE.BoxGeometry;
  handlePlateGeo: THREE.CylinderGeometry;
  handleNeckGeo: THREE.CylinderGeometry;
  handleLeverGeo: THREE.BoxGeometry;
  dispose: () => void;
}

export function createHingedDoorAssets(): HingedDoorAssets {
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.78 });
  const woodLeafMat = new THREE.MeshStandardMaterial({ color: 0x6b4228, roughness: 0.62 });
  const metalLeafMat = new THREE.MeshStandardMaterial({ color: 0x2a3542, roughness: 0.42, metalness: 0.48 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xbfe4ff,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.44,
  });
  const brassHandleMat = new THREE.MeshStandardMaterial({
    color: 0xf4c556,
    roughness: 0.25,
    metalness: 0.88,
  });
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const handlePlateGeo = new THREE.CylinderGeometry(0.038, 0.042, 0.018, 10);
  handlePlateGeo.rotateX(Math.PI / 2);
  const handleNeckGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.055, 8);
  handleNeckGeo.rotateX(Math.PI / 2);
  const handleLeverGeo = new THREE.BoxGeometry(0.13, 0.024, 0.026);

  return {
    frameMat,
    woodLeafMat,
    metalLeafMat,
    glassMat,
    brassHandleMat,
    unitBoxGeo,
    handlePlateGeo,
    handleNeckGeo,
    handleLeverGeo,
    dispose: () => {
      frameMat.dispose();
      woodLeafMat.dispose();
      metalLeafMat.dispose();
      glassMat.dispose();
      brassHandleMat.dispose();
      unitBoxGeo.dispose();
      handlePlateGeo.dispose();
      handleNeckGeo.dispose();
      handleLeverGeo.dispose();
    },
  };
}

export interface HingedDoorBuildOpts {
  id: string;
  label: string;
  /** World center of the doorway opening */
  worldDoorX: number;
  worldDoorZ: number;
  /** Building world rotation Y (front +Z normal points in sin(yaw), cos(yaw)) */
  buildingYaw: number;
  /** Floor base height (default 0.06) */
  baseY?: number;
  openingWidth?: number;
  openingHeight?: number;
  /** 'glass_shop' for retail glass-framed door, 'wood' for heritage wood door */
  style?: 'glass_shop' | 'wood';
  doubleLeaf?: boolean;
  shopId?: string;
}

/**
 * Updates a door's world OBB collider & world handle coordinates from its current hinge angle.
 * Local leaf runs along +X from hinge (0 .. doorWidth) when currentAngle = 0 and rotated by closedYaw.
 */
export function syncPhysicalDoorPhysics(door: PhysicalDoorRef): void {
  const totalYaw = door.closedYaw + door.openSign * door.currentAngle;
  // In Three.js rotation.y = totalYaw rotates local +X to (cos(totalYaw), 0, -sin(totalYaw))
  const dirX = Math.cos(totalYaw);
  const dirZ = -Math.sin(totalYaw);

  const halfW = door.doorWidth * 0.5;
  const cx = door.hingeX + dirX * halfW;
  const cz = door.hingeZ + dirZ * halfW;

  door.colliderObb.cx = cx;
  door.colliderObb.cz = cz;
  door.colliderObb.halfW = halfW;
  door.colliderObb.halfD = Math.max(0.14, door.doorThickness * 0.9);
  door.colliderObb.yaw = totalYaw;

  door.centerWorldPos.set(cx, door.handleLocalY, cz);
  door.handleWorldPos.set(
    door.hingeX + dirX * door.handleLocalX,
    door.handleLocalY,
    door.hingeZ + dirZ * door.handleLocalX,
  );
}

/**
 * Builds a complete doorway frame + 1 or 2 hinged door leaves with visible 3D handles on both sides.
 * Local group coordinates place the doorway centered at (0, baseY, 0) facing +Z.
 */
export function buildHingedDoorway(
  opts: HingedDoorBuildOpts,
  assets: HingedDoorAssets,
): { group: THREE.Group; doors: PhysicalDoorRef[] } {
  const group = new THREE.Group();
  const baseY = opts.baseY ?? 0.06;
  const openingW = opts.openingWidth ?? 1.65;
  const openingH = opts.openingHeight ?? 2.48;
  const style = opts.style ?? 'glass_shop';
  const isDouble = Boolean(opts.doubleLeaf);
  const doorThick = 0.1;

  // Door jambs + header frame
  const jambW = 0.11;
  const jambDepth = 0.24;
  for (const side of [-1, 1]) {
    const jamb = new THREE.Mesh(assets.unitBoxGeo, assets.frameMat);
    jamb.scale.set(jambW, openingH + 0.08, jambDepth);
    jamb.position.set(side * (openingW * 0.5 + jambW * 0.5), baseY + (openingH + 0.08) * 0.5, 0);
    group.add(jamb);
  }
  const lintel = new THREE.Mesh(assets.unitBoxGeo, assets.frameMat);
  lintel.scale.set(openingW + jambW * 2 + 0.06, 0.14, jambDepth + 0.04);
  lintel.position.set(0, baseY + openingH + 0.07, 0);
  group.add(lintel);

  const doors: PhysicalDoorRef[] = [];

  const createLeaf = (
    leafId: string,
    hingeLocalX: number,
    closedYawOffset: number,
    openSign: 1 | -1,
    leafW: number,
  ) => {
    const pivot = new THREE.Group();
    pivot.position.set(hingeLocalX, baseY, 0);
    pivot.rotation.y = closedYawOffset;
    group.add(pivot);

    if (style === 'glass_shop') {
      // Aluminum/dark stile frame + clear glass center + kickplate
      const stileW = 0.11;
      const leafMat = assets.metalLeafMat;

      const kick = new THREE.Mesh(assets.unitBoxGeo, leafMat);
      kick.scale.set(leafW, 0.36, doorThick);
      kick.position.set(leafW * 0.5, 0.18, 0);
      kick.castShadow = true;

      const topRail = new THREE.Mesh(assets.unitBoxGeo, leafMat);
      topRail.scale.set(leafW, 0.14, doorThick);
      topRail.position.set(leafW * 0.5, openingH - 0.07, 0);

      const hingeStile = new THREE.Mesh(assets.unitBoxGeo, leafMat);
      hingeStile.scale.set(stileW, openingH, doorThick);
      hingeStile.position.set(stileW * 0.5, openingH * 0.5, 0);

      const latchStile = new THREE.Mesh(assets.unitBoxGeo, leafMat);
      latchStile.scale.set(stileW, openingH, doorThick);
      latchStile.position.set(leafW - stileW * 0.5, openingH * 0.5, 0);

      const glassH = Math.max(0.5, openingH - 0.52);
      const glassW = Math.max(0.25, leafW - stileW * 2);
      const glass = new THREE.Mesh(assets.unitBoxGeo, assets.glassMat);
      glass.scale.set(glassW, glassH, 0.025);
      glass.position.set(leafW * 0.5, 0.36 + glassH * 0.5, 0);

      pivot.add(kick, topRail, hingeStile, latchStile, glass);
    } else {
      // Solid carved timber door panel with recessed trim + upper glass window
      const panel = new THREE.Mesh(assets.unitBoxGeo, assets.woodLeafMat);
      panel.scale.set(leafW, openingH - 0.02, doorThick);
      panel.position.set(leafW * 0.5, openingH * 0.5, 0);
      panel.castShadow = true;
      pivot.add(panel);

      const upperGlass = new THREE.Mesh(assets.unitBoxGeo, assets.glassMat);
      upperGlass.scale.set(leafW * 0.52, openingH * 0.28, doorThick + 0.012);
      upperGlass.position.set(leafW * 0.5, openingH * 0.74, 0);
      pivot.add(upperGlass);
    }

    // Visible 3D Brass/Chrome Door Handles on BOTH exterior (+Z) & interior (-Z) sides
    const handleLocalX = Math.max(0.25, leafW - 0.14);
    const handleLocalY = 1.04;
    for (const faceZ of [-1, 1]) {
      const zSurf = faceZ * (doorThick * 0.5 + 0.008);
      const plate = new THREE.Mesh(assets.handlePlateGeo, assets.brassHandleMat);
      plate.position.set(handleLocalX, handleLocalY, zSurf);

      const neck = new THREE.Mesh(assets.handleNeckGeo, assets.brassHandleMat);
      neck.position.set(handleLocalX, handleLocalY, zSurf + faceZ * 0.03);

      const lever = new THREE.Mesh(assets.handleLeverGeo, assets.brassHandleMat);
      lever.position.set(handleLocalX - 0.045, handleLocalY, zSurf + faceZ * 0.058);

      pivot.add(plate, neck, lever);
    }

    // Compute world hinge position from doorway center + buildingYaw
    const cosB = Math.cos(opts.buildingYaw);
    const sinB = Math.sin(opts.buildingYaw);
    // Local (hingeLocalX, 0, 0) rotated by buildingYaw: world dx = hingeLocalX * cosB, dz = -hingeLocalX * sinB
    const hingeX = opts.worldDoorX + hingeLocalX * cosB;
    const hingeZ = opts.worldDoorZ - hingeLocalX * sinB;
    const closedYaw = opts.buildingYaw + closedYawOffset;

    const ref: PhysicalDoorRef = {
      id: leafId,
      label: opts.label,
      pivot,
      hingeX,
      hingeZ,
      closedYaw,
      openSign,
      doorWidth: leafW,
      doorThickness: doorThick,
      handleLocalX,
      handleLocalY: baseY + handleLocalY,
      handleWorldPos: new THREE.Vector3(),
      centerWorldPos: new THREE.Vector3(),
      currentAngle: 0,
      targetAngle: 0,
      isOpen: false,
      shopId: opts.shopId,
      colliderObb: {
        cx: opts.worldDoorX,
        cz: opts.worldDoorZ,
        halfW: leafW * 0.5,
        halfD: 0.14,
        yaw: closedYaw,
      },
    };
    syncPhysicalDoorPhysics(ref);
    doors.push(ref);
  };

  if (isDouble) {
    const leafW = openingW * 0.5 - 0.015;
    // Left leaf hinges at -openingW/2 and swings inward/outward cleanly
    createLeaf(`${opts.id}_L`, -openingW * 0.5, 0, 1, leafW);
    // Right leaf hinges at +openingW/2 pointing -X (closedYawOffset = Math.PI)
    createLeaf(`${opts.id}_R`, openingW * 0.5, Math.PI, -1, leafW);
  } else {
    const leafW = openingW - 0.02;
    // Hinges on left edge, swings inward (-1) or outward (+1). Opening inward (-Math.PI/2) keeps sidewalk clear!
    createLeaf(opts.id, -openingW * 0.5, 0, -1, leafW);
  }

  return { group, doors };
}

/** Smoothly swings all active hinged doors toward their targetAngle and updates their OBB colliders. */
export function stepPhysicalDoors(doors: PhysicalDoorRef[], dt: number): void {
  const stepRate = 6.8;
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    const diff = d.targetAngle - d.currentAngle;
    if (Math.abs(diff) > 0.002) {
      d.currentAngle += diff * Math.min(1, dt * stepRate);
      d.pivot.rotation.y = d.openSign * d.currentAngle;
      syncPhysicalDoorPhysics(d);
    } else if (d.currentAngle !== d.targetAngle) {
      d.currentAngle = d.targetAngle;
      d.pivot.rotation.y = d.openSign * d.currentAngle;
      syncPhysicalDoorPhysics(d);
    }
  }
}

/**
 * Finds the closest physical door STRICTLY within maxDist (default 2.2m) of the handle or door center.
 */
export function findNearestPhysicalDoor(
  doors: PhysicalDoorRef[],
  px: number,
  pz: number,
  maxDist = 2.2,
): PhysicalDoorRef | null {
  let best: PhysicalDoorRef | null = null;
  let bestD = maxDist;
  for (let i = 0; i < doors.length; i++) {
    const d = doors[i];
    const dh = Math.hypot(d.handleWorldPos.x - px, d.handleWorldPos.z - pz);
    const dc = Math.hypot(d.centerWorldPos.x - px, d.centerWorldPos.z - pz);
    const dist = Math.min(dh, dc);
    if (dist <= bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best;
}
