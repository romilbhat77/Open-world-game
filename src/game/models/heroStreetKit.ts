import * as THREE from 'three';
import { BuildingPlacement, CityLayout } from '../cityLayout';
import { Cc0AssetBundle } from '../rendering/cc0Assets';
import { applyNightWindowShader, applySnowPbrShader, applyWeatheredWallShader, ShaderUniformHandles } from '../rendering/shaders';
import { GameTextures } from '../textures';
import { buildHingedDoorway, createHingedDoorAssets, PhysicalDoorRef } from './hingedDoors';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';

export interface HeroStreetSystem {
  group: THREE.Group;
  chimneySmokeTips: THREE.Vector3[];
  physicalDoors: PhysicalDoorRef[];
  update: (dt: number, elapsed: number, nightFactor: number, snowFactor: number) => void;
  applyCc0Maps: (bundle: Cc0AssetBundle) => void;
  dispose: () => void;
}

/** True for the showcase Residency Boulevard buildings upgraded in Stage 2. */
export function isHeroStreetBuilding(b: BuildingPlacement): boolean {
  if (b.noSnow) return false;
  return b.x >= -56 && b.x <= 42 && Math.abs(b.z) <= 18;
}

/**
 * Deterministic PRNG so every window, balcony, drainpipe, tree branch and snow drift
 * stays identical across Stage 0 / Stage 2 screenshot captures.
 */
function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Sculpted organic snow drift bank geometry with uneven wind-swept ridges (not a box/sphere). */
function buildSnowDriftGeo(length: number, width: number, height: number, seed: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(length, width, Math.max(8, Math.round(length * 1.4)), 6);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const nx = x / (length * 0.5);
    const nz = z / (width * 0.5);
    const edge = Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(nz)), 1.7)) *
                 Math.max(0, 1 - Math.pow(Math.min(1, Math.abs(nx)), 3.2));
    const ripple =
      0.55 +
      0.28 * Math.sin(x * 0.85 + seed) +
      0.17 * Math.cos(x * 1.9 + z * 1.6 + seed * 1.7);
    pos.setY(i, Math.max(-0.02, edge * height * ripple - 0.01));
  }
  geo.computeVertexNormals();
  return geo;
}

/** Builds a pitched ribbed corrugated tin roof with overhanging eaves & ridge cap. */
function buildPitchedTinRoof(
  w: number,
  d: number,
  ridgeH: number,
  tinMat: THREE.Material,
  trimMat: THREE.Material,
  snowMat: THREE.Material,
  hasSnow: boolean,
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const overhangX = 0.55;
  const overhangZ = 0.55;
  const rw = w + overhangX * 2;
  const rd = d + overhangZ * 2;
  const halfD = rd * 0.5;
  const slopeLen = Math.hypot(halfD, ridgeH);
  const slopeAng = Math.atan2(ridgeH, halfD);

  // Two pitched roof planes with standing-seam corrugated ribs
  const panelGeo = track(new THREE.BoxGeometry(rw, 0.09, slopeLen));
  const ribGeo = track(new THREE.BoxGeometry(0.055, 0.065, slopeLen + 0.02));
  const ribCount = Math.max(4, Math.floor(rw / 0.52));

  for (const side of [-1, 1]) {
    const slope = new THREE.Group();
    slope.position.set(0, ridgeH * 0.5, side * halfD * 0.5);
    slope.rotation.x = side * slopeAng;
    const panel = new THREE.Mesh(panelGeo, tinMat);
    panel.castShadow = true;
    panel.receiveShadow = true;
    slope.add(panel);

    for (let r = 0; r < ribCount; r++) {
      const rx = -rw * 0.48 + (r / Math.max(1, ribCount - 1)) * (rw * 0.96);
      const rib = new THREE.Mesh(ribGeo, tinMat);
      rib.position.set(rx, 0.06, 0);
      slope.add(rib);
    }

    if (hasSnow) {
      const snowPadGeo = track(buildSnowDriftGeo(rw * 0.96, slopeLen * 0.9, 0.24, side * 3.1 + rw));
      const snowPad = new THREE.Mesh(snowPadGeo, snowMat);
      snowPad.position.set(0, 0.065, 0);
      snowPad.receiveShadow = true;
      slope.add(snowPad);
    }

    g.add(slope);
  }

  // Timber gable end triangles filling both left/right ends cleanly
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-d * 0.5, 0);
  gableShape.lineTo(d * 0.5, 0);
  gableShape.lineTo(0, ridgeH - 0.04);
  gableShape.closePath();
  const gableGeo = track(new THREE.ExtrudeGeometry(gableShape, { depth: w, bevelEnabled: false }));
  gableGeo.translate(0, 0, -w * 0.5);
  gableGeo.rotateY(Math.PI / 2);
  const gableMesh = new THREE.Mesh(gableGeo, trimMat);
  gableMesh.castShadow = true;
  gableMesh.receiveShadow = true;
  g.add(gableMesh);

  // Ridge cap beam & fascia eaves trim
  const ridgeCap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, rw + 0.12, 8)), tinMat);
  ridgeCap.rotation.z = Math.PI / 2;
  ridgeCap.position.y = ridgeH + 0.05;
  g.add(ridgeCap);

  const fasciaGeo = track(new THREE.BoxGeometry(rw + 0.08, 0.18, 0.08));
  for (const side of [-1, 1]) {
    const fascia = new THREE.Mesh(fasciaGeo, trimMat);
    fascia.position.set(0, -0.02, side * halfD);
    g.add(fascia);
  }

  return g;
}

/** Builds a recessed framed Kashmiri window with dark surround, sill + snow lip, muntins & glowing glass. */
function buildRecessedWindow(
  winW: number,
  winH: number,
  frameMat: THREE.Material,
  sillMat: THREE.Material,
  glassMat: THREE.Material,
  snowMat: THREE.Material,
  hasSnow: boolean,
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
): THREE.Group {
  const wg = new THREE.Group();
  const recess = new THREE.Mesh(track(new THREE.BoxGeometry(winW, winH, 0.12)), glassMat);
  recess.position.z = -0.04;
  wg.add(recess);

  const t = 0.09;
  const topBar = new THREE.Mesh(track(new THREE.BoxGeometry(winW + t * 2, t, 0.22)), frameMat);
  topBar.position.set(0, winH * 0.5 + t * 0.45, 0.02);
  const botBar = new THREE.Mesh(track(new THREE.BoxGeometry(winW + t * 2, t, 0.22)), frameMat);
  botBar.position.set(0, -winH * 0.5 - t * 0.45, 0.02);
  const leftBar = new THREE.Mesh(track(new THREE.BoxGeometry(t, winH + t, 0.22)), frameMat);
  leftBar.position.set(-winW * 0.5 - t * 0.45, 0, 0.02);
  const rightBar = new THREE.Mesh(track(new THREE.BoxGeometry(t, winH + t, 0.22)), frameMat);
  rightBar.position.set(winW * 0.5 + t * 0.45, 0, 0.02);

  // Inner cross muntin bars
  const mV = new THREE.Mesh(track(new THREE.BoxGeometry(0.042, winH, 0.06)), frameMat);
  mV.position.z = 0.015;
  const mH = new THREE.Mesh(track(new THREE.BoxGeometry(winW, 0.042, 0.06)), frameMat);
  mH.position.set(0, 0.04, 0.015);

  // Projecting stone sill + lintel
  const sill = new THREE.Mesh(track(new THREE.BoxGeometry(winW + 0.34, 0.095, 0.34)), sillMat);
  sill.position.set(0, -winH * 0.5 - t - 0.03, 0.09);
  const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(winW + 0.28, 0.11, 0.26)), sillMat);
  lintel.position.set(0, winH * 0.5 + t + 0.05, 0.04);

  wg.add(topBar, botBar, leftBar, rightBar, mV, mH, sill, lintel);
  if (hasSnow) {
    const lip = new THREE.Mesh(track(new THREE.BoxGeometry(winW + 0.24, 0.055, 0.22)), snowMat);
    lip.position.set(0, -winH * 0.5 - t + 0.04, 0.11);
    wg.add(lip);
  }
  return wg;
}

/** Builds a carved Kashmiri wooden balcony with bracket corbels, lattice balustrade & handrail. */
function buildCarvedBalcony(
  width: number,
  depth: number,
  woodMat: THREE.Material,
  darkWoodMat: THREE.Material,
  snowMat: THREE.Material,
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
): THREE.Group {
  const bg = new THREE.Group();
  const deck = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.13, depth)), darkWoodMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bg.add(deck);

  // Bracket corbels underneath
  for (const bx of [-width * 0.38, 0, width * 0.38]) {
    const corbel = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.34, depth * 0.8)), darkWoodMat);
    corbel.position.set(bx, -0.22, -depth * 0.06);
    corbel.rotation.x = 0.28;
    bg.add(corbel);
  }

  // Handrail + corner newel posts
  const railH = 0.86;
  const frontRail = new THREE.Mesh(track(new THREE.BoxGeometry(width + 0.08, 0.09, 0.1)), woodMat);
  frontRail.position.set(0, railH, depth * 0.45);
  bg.add(frontRail);
  for (const sx of [-width * 0.48, width * 0.48]) {
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.11, railH + 0.12, 0.11)), darkWoodMat);
    post.position.set(sx, railH * 0.5, depth * 0.45);
    const sideRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.08, depth)), woodMat);
    sideRail.position.set(sx, railH, 0);
    bg.add(post, sideRail);
  }

  // Vertical carved balusters
  const bCount = Math.max(5, Math.floor(width / 0.28));
  const balGeo = track(new THREE.BoxGeometry(0.048, railH - 0.1, 0.048));
  for (let i = 1; i < bCount; i++) {
    const x = -width * 0.46 + (i / bCount) * (width * 0.92);
    const bal = new THREE.Mesh(balGeo, woodMat);
    bal.position.set(x, railH * 0.48, depth * 0.45);
    bg.add(bal);
  }

  // Subtle snow rim on handrail
  const snowStrip = new THREE.Mesh(track(new THREE.BoxGeometry(width * 0.92, 0.045, 0.09)), snowMat);
  snowStrip.position.set(0, railH + 0.055, depth * 0.45);
  bg.add(snowStrip);

  return bg;
}

/** Builds a snow-laden Himalayan Deodar / Pine using tiered angled needle fronds (zero plain cones). */
function buildHeroDeodarTree(
  scale: number,
  seed: number,
  barkMat: THREE.Material,
  needleMat: THREE.Material,
  snowMat: THREE.Material,
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const rand = seeded(seed);

  // Tapered slightly curved bark trunk
  const trunkH = 6.2 * scale;
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09 * scale, 0.28 * scale, trunkH, 9)), barkMat);
  trunk.position.y = trunkH * 0.5 - 0.1;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Exposed root flares grounding trunk into snow
  for (let r = 0; r < 4; r++) {
    const ang = (r / 4) * Math.PI * 2 + rand() * 0.4;
    const root = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06 * scale, 0.14 * scale, 0.9 * scale, 6)), barkMat);
    root.position.set(Math.cos(ang) * 0.26 * scale, 0.16 * scale, Math.sin(ang) * 0.26 * scale);
    root.rotation.z = -Math.cos(ang) * 0.72;
    root.rotation.x = Math.sin(ang) * 0.72;
    g.add(root);
  }

  // 6 tiered whorls of individual angled radiating boughs + sculpted snow pads
  const frondGeo = track(new THREE.BoxGeometry(0.55 * scale, 0.11 * scale, 1.0));
  const snowPadGeo = track(new THREE.BoxGeometry(0.46 * scale, 0.08 * scale, 0.88));
  const tiers = 6;
  for (let ti = 0; ti < tiers; ti++) {
    const f = ti / (tiers - 1);
    const y = (1.55 + f * 4.35) * scale;
    const boughLen = (2.15 * (1 - f * 0.72) + 0.32) * scale;
    const boughs = Math.max(4, Math.round(8 - f * 4));
    for (let bi = 0; bi < boughs; bi++) {
      const ang = (bi / boughs) * Math.PI * 2 + ti * 0.55 + (rand() - 0.5) * 0.25;
      const bGroup = new THREE.Group();
      bGroup.position.set(0, y, 0);
      bGroup.rotation.y = ang;
      bGroup.rotation.x = 0.24 + (1 - f) * 0.18;

      const frond = new THREE.Mesh(frondGeo, needleMat);
      frond.scale.set(1.0 - f * 0.32, 1.0, boughLen);
      frond.position.set(0, 0, boughLen * 0.48);
      frond.castShadow = true;
      frond.receiveShadow = true;
      bGroup.add(frond);

      const sPad = new THREE.Mesh(snowPadGeo, snowMat);
      sPad.scale.set(0.95 - f * 0.32, 1.0, boughLen * 0.86);
      sPad.position.set(0, 0.085 * scale, boughLen * 0.5);
      sPad.receiveShadow = true;
      bGroup.add(sPad);

      g.add(bGroup);
    }
  }
  return g;
}

/** Builds a bare winter Kashmiri Chinar, Poplar, or Willow using branching multi-level limbs. */
function buildBareWinterTree(
  species: 'chinar' | 'poplar' | 'willow',
  scale: number,
  seed: number,
  barkMat: THREE.Material,
  snowMat: THREE.Material,
  track: <T extends THREE.BufferGeometry | THREE.Material>(x: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const rand = seeded(seed);

  const trunkH = (species === 'poplar' ? 8.4 : species === 'chinar' ? 4.8 : 4.2) * scale;
  const rTop = (species === 'poplar' ? 0.08 : 0.2) * scale;
  const rBot = (species === 'poplar' ? 0.22 : 0.36) * scale;
  const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(rTop, rBot, trunkH, 9)), barkMat);
  trunk.position.y = trunkH * 0.5 - 0.12;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  const addLimb = (
    origin: THREE.Vector3,
    dir: THREE.Vector3,
    len: number,
    radB: number,
    radT: number,
    depth: number,
  ) => {
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    const limb = new THREE.Mesh(track(new THREE.CylinderGeometry(radT, radB, len, depth === 0 ? 6 : 5)), barkMat);
    const mid = origin.clone().addScaledVector(dir.clone().normalize(), len * 0.5);
    limb.position.copy(mid);
    limb.quaternion.copy(quat);
    limb.castShadow = depth === 0;
    g.add(limb);

    if (depth === 0) {
      const tipSnow = new THREE.Mesh(track(new THREE.BoxGeometry(radB * 1.4, 0.055 * scale, len * 0.45)), snowMat);
      tipSnow.position.copy(mid).add(new THREE.Vector3(0, radB * 0.9, 0));
      tipSnow.quaternion.copy(quat);
      g.add(tipSnow);
    }

    if (depth < 2) {
      const tip = origin.clone().addScaledVector(dir.clone().normalize(), len * 0.92);
      const children = depth === 0 ? 2 : 2;
      for (let c = 0; c < children; c++) {
        const yaw = Math.atan2(dir.x, dir.z) + (c === 0 ? 0.65 : -0.65) + (rand() - 0.5) * 0.5;
        const spread = species === 'poplar' ? 0.24 : species === 'willow' ? 0.72 : 0.58;
        const ny = species === 'willow' && depth === 1 ? -0.35 - rand() * 0.25 : 0.55 + rand() * 0.45;
        const nextDir = new THREE.Vector3(Math.sin(yaw) * spread, ny, Math.cos(yaw) * spread).normalize();
        addLimb(tip, nextDir, len * (0.62 + rand() * 0.14), radT, radT * 0.52, depth + 1);
      }
    }
  };

  const primaryCount = species === 'poplar' ? 6 : 5;
  for (let i = 0; i < primaryCount; i++) {
    const hFrac = species === 'poplar' ? 0.36 + (i / primaryCount) * 0.55 : 0.72 + (i % 2) * 0.18;
    const origin = new THREE.Vector3(0, trunkH * hFrac, 0);
    const ang = (i / primaryCount) * Math.PI * 2 + rand() * 0.5;
    const tilt = species === 'poplar' ? 0.28 : species === 'willow' ? 0.76 : 0.66;
    const dir = new THREE.Vector3(Math.sin(ang) * tilt, species === 'poplar' ? 0.92 : 0.68, Math.cos(ang) * tilt).normalize();
    const len = (species === 'poplar' ? 2.1 : species === 'chinar' ? 2.85 : 2.5) * scale;
    addLimb(origin, dir, len, rTop * 0.78, rTop * 0.34, 0);
  }

  return g;
}

export function buildHeroStreetKit(
  layout: CityLayout,
  textures: GameTextures,
  shaderRegistry: ShaderUniformHandles,
): HeroStreetSystem {
  const group = new THREE.Group();
  group.name = 'hero_residency_boulevard';
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const rand = seeded(20261231);
  const chimneySmokeTips: THREE.Vector3[] = [];
  const physicalDoors: PhysicalDoorRef[] = [];
  const heroSkipRoots = new Set<THREE.Object3D>();
  const doorAssets = createHingedDoorAssets();
  disposables.push(doorAssets);

  // Shared Hero PBR Materials (upgraded dynamically once Poly Haven CC0 textures load!)
  const brickMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: textures.brickMap,
      normalMap: textures.brickNormal,
      roughnessMap: textures.brickRoughness,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  applyWeatheredWallShader(brickMat, 1.3);

  const plasterWarmMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6d8c3,
      map: textures.plasterMap,
      normalMap: textures.plasterNormal,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  applyWeatheredWallShader(plasterWarmMat, 2.7);

  const plasterCoolMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc9d2db,
      map: textures.plasterMap,
      normalMap: textures.plasterNormal,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );
  applyWeatheredWallShader(plasterCoolMat, 4.1);

  const timberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7c563a,
      map: textures.timberMap,
      normalMap: textures.timberNormal,
      roughness: 0.82,
    }),
  );
  const darkWoodMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b281c,
      map: textures.timberMap,
      normalMap: textures.timberNormal,
      roughness: 0.86,
    }),
  );
  const stoneCurbMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x828991,
      map: textures.dirtMap,
      normalMap: textures.dirtNormal,
      roughness: 0.92,
    }),
  );
  const ironMat = track(new THREE.MeshStandardMaterial({ color: 0x20262e, roughness: 0.45, metalness: 0.78 }));
  const tinGreenMat = track(new THREE.MeshStandardMaterial({ color: 0x2f5446, roughness: 0.56, metalness: 0.42 }));
  const tinRustMat = track(new THREE.MeshStandardMaterial({ color: 0x6b3a2e, roughness: 0.64, metalness: 0.36 }));
  const tinSlateMat = track(new THREE.MeshStandardMaterial({ color: 0x384654, roughness: 0.52, metalness: 0.48 }));
  const snowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdfe9f2,
      map: textures.snowMap,
      normalMap: textures.snowNormal,
      bumpMap: textures.snowBump,
      bumpScale: 0.04,
      roughnessMap: textures.snowRoughness,
      roughness: 0.9,
      metalness: 0.0,
    }),
  );
  applySnowPbrShader(snowMat, shaderRegistry);

  const winGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x5c7c94,
      emissive: 0xffb347,
      emissiveIntensity: 0.38,
      roughness: 0.16,
      metalness: 0.15,
      envMapIntensity: 0.9,
    }),
  );
  applyNightWindowShader(winGlassMat, shaderRegistry);

  const doorWoodMat = track(new THREE.MeshStandardMaterial({ color: 0x593420, roughness: 0.72 }));
  const lampGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3cf,
      emissive: 0xffb654,
      emissiveIntensity: 1.2,
      roughness: 0.18,
    }),
  );
  const markingWhiteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const markingYellowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xeab308,
      roughness: 0.82,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    }),
  );
  const barkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x473528,
      map: textures.timberMap,
      normalMap: textures.timberNormal,
      roughness: 0.95,
    }),
  );
  const needleMat = track(new THREE.MeshStandardMaterial({ color: 0x203f32, roughness: 0.92 }));

  // =========================================================================
  // 1) GROUND: Raised Beveled Sidewalks, Curbs, Storm Drains, Edge Lines,
  //    Zebra Crosswalk, Tire Tracks & Sculpted Snow Drifts (x: -68..+54)
  // =========================================================================
  const streetStart = -68;
  const streetEnd = 54;
  const streetLen = streetEnd - streetStart;
  const streetMid = (streetStart + streetEnd) * 0.5;

  const sidewalkGeo = track(new THREE.BoxGeometry(streetLen, 0.24, 3.6));
  const curbGeo = track(new THREE.BoxGeometry(3.8, 0.28, 0.34));
  const drainGeo = track(new THREE.BoxGeometry(1.1, 0.08, 0.62));
  const drainSlitGeo = track(new THREE.BoxGeometry(0.1, 0.09, 0.52));

  const drainSlitMat = track(new THREE.MeshBasicMaterial({ color: 0x050709 }));
  for (const side of [-1, 1]) {
    // Raised paved sidewalk
    const sw = new THREE.Mesh(sidewalkGeo, stoneCurbMat);
    sw.position.set(streetMid, 0.14, side * 11.4);
    sw.receiveShadow = true;
    sw.castShadow = true;
    group.add(sw);

    // Individual beveled-feeling curb blocks along gutter edge
    for (let cx = streetStart + 1.9; cx < streetEnd; cx += 4.0) {
      const curb = new THREE.Mesh(curbGeo, stoneCurbMat);
      curb.position.set(cx, 0.15, side * 9.52);
      curb.receiveShadow = true;
      curb.castShadow = false;
      group.add(curb);
    }

    // Iron storm drains recessed into road gutter every 18m
    for (let dx = -54; dx <= 42; dx += 18) {
      const grate = new THREE.Mesh(drainGeo, ironMat);
      grate.position.set(dx, 0.115, side * 9.02);
      group.add(grate);
      for (let s = -2; s <= 2; s++) {
        const slit = new THREE.Mesh(drainSlitGeo, drainSlitMat);
        slit.position.set(dx + s * 0.18, 0.118, side * 9.02);
        group.add(slit);
      }
    }

    // Crisp solid white road edge line
    const edgeLine = new THREE.Mesh(track(new THREE.PlaneGeometry(streetLen, 0.18)), markingWhiteMat);
    edgeLine.rotation.x = -Math.PI / 2;
    edgeLine.position.set(streetMid, 0.156, side * 8.45);
    edgeLine.receiveShadow = true;
    group.add(edgeLine);

    // Keep Residency Boulevard curbs & sidewalks 100% clean (no snow drift meshes clipping pavement)

    // Double yellow center line flanking z=0 (leaving crosswalk gap at x=-6)
    const centerLine = new THREE.Mesh(track(new THREE.PlaneGeometry(streetLen, 0.13)), markingYellowMat);
    centerLine.rotation.x = -Math.PI / 2;
    centerLine.position.set(streetMid, 0.157, side * 0.16);
    group.add(centerLine);

    // Subtle darkened plowed rubber tire track bands in each lane
    const trackMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x1e2126,
        roughness: 0.42,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      }),
    );
    for (const tz of [side * 2.9, side * 4.5]) {
      const tBand = new THREE.Mesh(track(new THREE.PlaneGeometry(streetLen, 0.46)), trackMat);
      tBand.rotation.x = -Math.PI / 2;
      tBand.position.set(streetMid, 0.154, tz);
      group.add(tBand);
    }
  }

  // Zebra crosswalk at x = -6 connecting hero shops across Residency Boulevard
  for (let cz = -7.6; cz <= 7.6; cz += 1.35) {
    const bar = new THREE.Mesh(track(new THREE.PlaneGeometry(3.2, 0.62)), markingWhiteMat);
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(-6, 0.159, cz);
    bar.receiveShadow = true;
    group.add(bar);
  }

  // =========================================================================
  // 2) HERO BUILDINGS on Residency Boulevard (replaces raw boxes & cones!)
  // =========================================================================
  const tinPalette = [tinGreenMat, tinRustMat, tinSlateMat];
  const heroBuildings = layout.buildings.filter(isHeroStreetBuilding);
  heroBuildings.forEach((b, idx) => {
    if (b.isShop) return;
    const bg = new THREE.Group();
    const s = b.scale;
    const w = 4.5 * s;
    const d = 3.8 * s;
    const h = (b.stories === 3 ? 5.2 : b.stories === 2 ? 3.8 : 2.6) * s;
    const bRand = seeded(idx * 409 + 77);
    const wallMat = idx % 3 === 0 ? brickMat : idx % 3 === 1 ? plasterWarmMat : plasterCoolMat;
    const roofTin = tinPalette[idx % tinPalette.length];

    // Stepped stone foundation plinth grounded firmly into sidewalk
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.48, 0.56, d + 0.48)), stoneCurbMat);
    plinth.position.y = 0.28;
    plinth.receiveShadow = true;
    plinth.castShadow = true;
    bg.add(plinth);

    // Core facade body with corner brick quoin pilasters & cornice band
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.y = 0.5 + h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    bg.add(body);

    const pilasterGeo = track(new THREE.BoxGeometry(0.32, h + 0.08, 0.32));
    for (const px of [-w * 0.5, w * 0.5]) {
      for (const pz of [-d * 0.5, d * 0.5]) {
        const pil = new THREE.Mesh(pilasterGeo, brickMat);
        pil.position.set(px, 0.5 + h * 0.5, pz);
        pil.castShadow = true;
        pil.receiveShadow = true;
        bg.add(pil);
      }
    }

    // Horizontal timber stringcourse belts & eaves cornice
    const beltGeo = track(new THREE.BoxGeometry(w + 0.28, 0.18, d + 0.28));
    for (let fl = 1; fl <= b.stories; fl++) {
      const by = 0.5 + fl * (h / b.stories);
      const belt = new THREE.Mesh(beltGeo, fl === b.stories ? darkWoodMat : stoneCurbMat);
      belt.position.y = by;
      belt.castShadow = true;
      bg.add(belt);
    }

    // Pitched corrugated standing-seam tin roof with uneven snow drift cap
    const roofH = 1.9 * s;
    const roof = buildPitchedTinRoof(w, d, roofH, roofTin, timberMat, snowMat, true, track);
    roof.position.y = 0.5 + h + 0.05;
    bg.add(roof);

    // Brick chimney with corbelled cap + smoke emission tip
    const chX = (bRand() < 0.5 ? -1 : 1) * (w * 0.28);
    const chZ = -d * 0.18;
    const chH = roofH + 1.05;
    const chBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, chH, 0.68)), brickMat);
    chBody.position.set(chX, 0.5 + h + chH * 0.5, chZ);
    chBody.castShadow = true;
    const chCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.16, 0.88)), stoneCurbMat);
    chCap.position.set(chX, 0.5 + h + chH + 0.05, chZ);
    const chFlue = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 0.26, 8)), ironMat);
    chFlue.position.set(chX, 0.5 + h + chH + 0.24, chZ);
    bg.add(chBody, chCap, chFlue);

    const worldTip = new THREE.Vector3(chX, 0.5 + h + chH + 0.42, chZ);
    worldTip.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.rot);
    worldTip.x += b.x;
    worldTip.z += b.z;
    chimneySmokeTips.push(worldTip);

    // Vertical rainwater drainpipe with wall brackets on front corner
    const pipeX = (idx % 2 === 0 ? 1 : -1) * (w * 0.46);
    const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.065, h + 0.25, 8)), ironMat);
    pipe.position.set(pipeX, 0.5 + h * 0.5, d * 0.5 + 0.14);
    bg.add(pipe);
    for (let br = 0.8; br < h; br += 1.6) {
      const clamp = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.07, 0.14)), ironMat);
      clamp.position.set(pipeX, 0.5 + br, d * 0.5 + 0.1);
      bg.add(clamp);
    }

    // Recessed framed windows with sills, muntins & glowing warm glass (front & back)
    const floorH = h / b.stories;
    for (let fl = 0; fl < b.stories; fl++) {
      const wy = 0.5 + (fl + 0.54) * floorH;
      for (const wx of [-w * 0.28, w * 0.28]) {
        if (fl === 0 && Math.abs(wx) < 0.7) continue;
        const wf = buildRecessedWindow(0.88 * Math.min(1.2, s), 0.94, darkWoodMat, stoneCurbMat, winGlassMat, snowMat, true, track);
        wf.position.set(wx, wy, d * 0.5 + 0.03);
        bg.add(wf);
        const wb = buildRecessedWindow(0.84 * Math.min(1.2, s), 0.88, darkWoodMat, stoneCurbMat, winGlassMat, snowMat, true, track);
        wb.rotation.y = Math.PI;
        wb.position.set(wx, wy, -d * 0.5 - 0.03);
        bg.add(wb);
      }
      // Carved Kashmiri wooden balcony on upper floors
      if (fl >= 1 && bRand() > 0.25) {
        const bal = buildCarvedBalcony(w * 0.56, 0.95, timberMat, darkWoodMat, snowMat, track);
        bal.position.set(0, 0.5 + fl * floorH + 0.06, d * 0.5 + 0.46);
        bg.add(bal);
      }
    }

    // Hinged wooden door frame & steps (real hinged door mounted in world space below)
    const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 2.28, 0.24)), darkWoodMat);
    doorFrame.position.set(0, 1.38, d * 0.5 + 0.04);
    const transom = new THREE.Mesh(track(new THREE.BoxGeometry(1.12, 0.3, 0.12)), winGlassMat);
    transom.position.set(0, 2.34, d * 0.5 + 0.09);
    const step1 = new THREE.Mesh(track(new THREE.BoxGeometry(1.88, 0.22, 0.72)), stoneCurbMat);
    step1.position.set(0, 0.22, d * 0.5 + 0.36);
    const step2 = new THREE.Mesh(track(new THREE.BoxGeometry(2.08, 0.14, 0.98)), stoneCurbMat);
    step2.position.set(0, 0.08, d * 0.5 + 0.52);
    bg.add(doorFrame, transom, step1, step2);

    const doorOffsetZ = d * 0.5 + 0.14;
    const doorOut = buildHingedDoorway({
      id: `hero_bld_${idx}`,
      label: `${b.name} Door`,
      worldDoorX: b.x + Math.sin(b.rot) * doorOffsetZ,
      worldDoorZ: b.z + Math.cos(b.rot) * doorOffsetZ,
      buildingYaw: b.rot,
      baseY: 0.26,
      openingWidth: 1.24,
      openingHeight: 2.05,
      style: 'wood',
    }, doorAssets);
    heroSkipRoots.add(doorOut.group);
    group.add(doorOut.group);
    physicalDoors.push(...doorOut.doors);

    // Shop signboard & pitched corrugated awning
    if (b.isShop) {
      const signTex =
        b.shopKind === 'vegetable_shop'
          ? textures.vegShopSignMap
          : b.shopKind === 'mechanic_shop'
            ? textures.mechanicSignMap
            : b.shopKind === 'restaurant'
              ? textures.restaurantSignMap
              : textures.bazaarSignMap;
      const signFrame = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.84, 0.94, 0.14)), darkWoodMat);
      signFrame.position.set(0, 2.86, d * 0.5 + 0.16);
      const signFace = new THREE.Mesh(
        track(new THREE.PlaneGeometry(w * 0.78, 0.82)),
        track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.42 })),
      );
      signFace.position.set(0, 2.86, d * 0.5 + 0.24);

      const awningMat = track(
        new THREE.MeshStandardMaterial({
          color: b.shopKind === 'vegetable_shop' ? 0x246b40 : b.shopKind === 'mechanic_shop' ? 0x2e455c : 0x9b3129,
          roughness: 0.72,
        }),
      );
      const awning = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.94, 0.09, 1.4)), awningMat);
      awning.position.set(0, 2.38, d * 0.5 + 0.68);
      awning.rotation.x = 0.26;
      const awSnow = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.88, 0.05, 1.15)), snowMat);
      awSnow.position.set(0, 2.45, d * 0.5 + 0.64);
      awSnow.rotation.x = 0.26;
      bg.add(signFrame, signFace, awning, awSnow);
    }

    bg.position.set(b.x, 0, b.z);
    bg.rotation.y = b.rot;
    group.add(bg);
  });

  // =========================================================================
  // 3) HERO WINTER TREES (Snow-laden Deodar/Pine + Bare Chinar/Poplar/Willow)
  // =========================================================================
  const heroTreePlacements: Array<{ x: number; z: number; kind: 'deodar' | 'chinar' | 'poplar' | 'willow'; s: number }> = [
    { x: -58, z: -16.8, kind: 'deodar', s: 1.05 },
    { x: -42, z: 16.5, kind: 'chinar', s: 1.0 },
    { x: -26, z: 16.8, kind: 'poplar', s: 1.1 },
    { x: -6, z: -17.5, kind: 'willow', s: 0.95 },
    { x: 18, z: -17.2, kind: 'deodar', s: 1.12 },
    { x: 34, z: -16.6, kind: 'poplar', s: 1.02 },
    { x: 4, z: 16.6, kind: 'chinar', s: 1.06 },
    { x: 46, z: 16.8, kind: 'deodar', s: 1.0 },
    { x: -62, z: 17.0, kind: 'willow', s: 0.98 },
    { x: 48, z: -17.5, kind: 'chinar', s: 1.08 },
  ];
  heroTreePlacements.forEach((tp, idx) => {
    const tree =
      tp.kind === 'deodar'
        ? buildHeroDeodarTree(tp.s, 701 + idx * 19, barkMat, needleMat, snowMat, track)
        : buildBareWinterTree(tp.kind, tp.s, 911 + idx * 23, barkMat, snowMat, track);
    tree.position.set(tp.x, 0.08, tp.z);
    tree.rotation.y = rand() * Math.PI * 2;
    group.add(tree);
  });

  // =========================================================================
  // 4) HERO STREETLIGHTS, 3D OVERHEAD WIRES (TubeGeometry), BENCHES, BINS & FENCES
  // =========================================================================
  const poleXs = [-60, -38, -16, 6, 28, 50];
  const wireMat = track(new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.65, metalness: 0.5 }));
  const insulatorMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.2 }));
  const lightBulbMats: THREE.MeshStandardMaterial[] = [lampGlassMat];

  for (const side of [-1, 1]) {
    const pz = side * 9.85;
    for (let i = 0; i < poleXs.length; i++) {
      const px = poleXs[i];
      const lamp = new THREE.Group();
      lamp.position.set(px, 0.26, pz);

      const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.26, 0.85, 8)), ironMat);
      base.position.y = 0.42;
      const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085, 0.13, 6.2, 8)), ironMat);
      shaft.position.y = 3.55;
      shaft.castShadow = false;

      // Crossarm with ceramic insulators for overhead wires
      const xArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.12, 1.35)), ironMat);
      xArm.position.set(0, 6.25, 0);
      lamp.add(base, shaft, xArm);
      for (const iz of [-0.55, 0, 0.55]) {
        const ins = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.06, 0.16, 8)), insulatorMat);
        ins.position.set(0, 6.38, iz);
        lamp.add(ins);
      }

      // Gooseneck curved streetlamp bracket reaching toward road
      const armCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 5.25, 0),
        new THREE.Vector3(0, 5.75, -side * 0.72),
        new THREE.Vector3(0, 5.55, -side * 1.55),
      ]);
      const arm = new THREE.Mesh(track(new THREE.TubeGeometry(armCurve, 10, 0.05, 6, false)), ironMat);
      const hood = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 0.18, 8)), ironMat);
      hood.position.set(0, 5.55, -side * 1.55);
      const bulb = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.12, 0.18, 8)), lampGlassMat);
      bulb.position.set(0, 5.4, -side * 1.55);
      lamp.add(arm, hood, bulb);
      group.add(lamp);

      // True 3D sagging catenary overhead power wires between poles
      if (i < poleXs.length - 1) {
        const nx = poleXs[i + 1];
        for (const wz of [-0.55, 0, 0.55]) {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(px, 6.66, pz + wz),
            new THREE.Vector3((px + nx) * 0.5, 5.78 - (wz === 0 ? 0.14 : 0), pz + wz),
            new THREE.Vector3(nx, 6.66, pz + wz),
          );
          const wire = new THREE.Mesh(track(new THREE.TubeGeometry(curve, 12, 0.022, 5, false)), wireMat);
          group.add(wire);
        }
      }
    }
  }

  // Detailed slatted wooden benches with cast-iron legs, hooded bins & stone/iron fence segments
  for (const bx of [-48, -24, 14, 34]) {
    const side = bx % 24 === 0 ? -1 : 1;
    const bz = side * 10.65;
    const bench = new THREE.Group();
    bench.position.set(bx, 0.26, bz);
    for (const lx of [-0.72, 0.72]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.48, 0.52)), ironMat);
      leg.position.set(lx, 0.24, 0);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.06, 0.56)), ironMat);
      arm.position.set(lx, 0.62, 0);
      bench.add(leg, arm);
    }
    for (let s = 0; s < 3; s++) {
      const slat = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.055, 0.13)), timberMat);
      slat.position.set(0, 0.46, -0.17 + s * 0.17);
      const back = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.12, 0.05)), timberMat);
      back.position.set(0, 0.64 + s * 0.15, side * 0.25);
      bench.add(slat, back);
    }
    group.add(bench);

    // Hooded steel waste bin beside bench
    const bin = new THREE.Group();
    bin.position.set(bx + 1.4, 0.26, bz);
    const body = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.22, 0.72, 12)), ironMat);
    body.position.y = 0.36;
    const hood = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 12)), tinGreenMat);
    hood.position.y = 0.78;
    bin.add(body, hood);
    group.add(bin);
  }

  // Low wrought-iron & stone-post boundary fence sections along sidewalk edge gaps
  const fenceRuns: Array<{ x1: number; x2: number; z: number }> = [
    { x1: -56, x2: -40, z: 12.95 },
    { x1: -12, x2: 12, z: 12.95 },
    { x1: 18, x2: 38, z: -12.95 },
  ];
  for (const run of fenceRuns) {
    const len = run.x2 - run.x1;
    const mid = (run.x1 + run.x2) * 0.5;
    const railTop = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.06, 0.06)), ironMat);
    railTop.position.set(mid, 1.04, run.z);
    const railBot = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.06, 0.06)), ironMat);
    railBot.position.set(mid, 0.44, run.z);
    group.add(railTop, railBot);
    for (let fx = run.x1; fx <= run.x2; fx += 0.42) {
      const isPost = Math.abs((fx - run.x1) % 4.2) < 0.25;
      if (isPost) {
        const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 1.15, 0.26)), stoneCurbMat);
        post.position.set(fx, 0.58, run.z);
        post.castShadow = false;
        group.add(post);
      } else {
        const picket = new THREE.Mesh(track(new THREE.BoxGeometry(0.036, 0.76, 0.036)), ironMat);
        picket.position.set(fx, 0.72, run.z);
        group.add(picket);
      }
    }
  }

  // Animated chimney smoke wisps rising from Residency Boulevard chimneys (flat 2D THREE.Sprite ONLY)
  const MAX_SMOKE = Math.min(18, Math.max(6, chimneySmokeTips.length * 3));
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 64;
  smokeCanvas.height = 64;
  const sCtx = smokeCanvas.getContext('2d');
  if (sCtx) {
    const grad = sCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0.0, 'rgba(235, 240, 246, 0.72)');
    grad.addColorStop(0.42, 'rgba(203, 213, 225, 0.42)');
    grad.addColorStop(0.75, 'rgba(148, 163, 184, 0.16)');
    grad.addColorStop(1.0, 'rgba(148, 163, 184, 0.0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 64, 64);
  }
  const smokeTex = track(new THREE.CanvasTexture(smokeCanvas));
  smokeTex.colorSpace = THREE.SRGBColorSpace;
  const smokeGroup = new THREE.Group();
  const smokeSprites: THREE.Sprite[] = [];
  const smokeState = Array.from({ length: MAX_SMOKE }, (_, i) => {
    const mat = track(
      new THREE.SpriteMaterial({
        map: smokeTex,
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.0,
        depthWrite: false,
      }),
    );
    const sp = new THREE.Sprite(mat);
    sp.visible = false;
    smokeSprites.push(sp);
    smokeGroup.add(sp);
    return {
      tip: chimneySmokeTips[i % Math.max(1, chimneySmokeTips.length)] ?? new THREE.Vector3(0, 10, 0),
      age: (i / MAX_SMOKE) * 4.5,
      life: 4.0 + (i % 3) * 0.65,
      drift: (rand() - 0.5) * 0.45,
      mat,
    };
  });
  heroSkipRoots.add(smokeGroup);
  for (const d of physicalDoors) heroSkipRoots.add(d.pivot);
  group.add(smokeGroup);

  // Merge purely decorative static Residency Boulevard meshes by shared material per 80m sector
  const mergedHeroGeos = mergeStaticByMaterial(group, {
    sectorSize: 80,
    skipRoots: heroSkipRoots,
    shadowRadiusThreshold: 1.25,
    namePrefix: 'hero_static',
  });
  for (const mg of mergedHeroGeos) disposables.push(mg);

  const update: HeroStreetSystem['update'] = (dt, elapsed, nightFactor, _snowFactor) => {
    lampGlassMat.emissiveIntensity = 0.25 + nightFactor * 2.8;
    if (chimneySmokeTips.length > 0) {
      for (let i = 0; i < MAX_SMOKE; i++) {
        const st = smokeState[i];
        const sp = smokeSprites[i];
        st.age += dt;
        if (st.age >= st.life) st.age = 0;
        const t = st.age / st.life;
        sp.visible = true;
        sp.position.set(
          st.tip.x + t * (1.8 + st.drift * 2.2) + Math.sin(elapsed * 0.8 + i) * 0.28,
          st.tip.y + t * 4.4,
          st.tip.z + Math.cos(elapsed * 0.6 + i) * 0.22,
        );
        const sc = (0.55 + t * 2.15) * (1 - Math.max(0, t - 0.72) * 2.2);
        sp.scale.setScalar(Math.max(0.05, sc));
        st.mat.opacity = 0.36 * (1 - t);
      }
    }
  };

  const applyCc0Maps: HeroStreetSystem['applyCc0Maps'] = (bundle) => {
    if (bundle.brickDiff) {
      brickMat.map = bundle.brickDiff;
      brickMat.needsUpdate = true;
    }
    if (bundle.brickNor) {
      brickMat.normalMap = bundle.brickNor;
      brickMat.needsUpdate = true;
    }
    if (bundle.brickRough) {
      brickMat.roughnessMap = bundle.brickRough;
      brickMat.needsUpdate = true;
    }
    if (bundle.pavingDiff) {
      stoneCurbMat.color.setHex(0xffffff);
      stoneCurbMat.map = bundle.pavingDiff;
      stoneCurbMat.needsUpdate = true;
    } else if (bundle.dirtDiff) {
      stoneCurbMat.map = bundle.dirtDiff;
      stoneCurbMat.needsUpdate = true;
    }
    if (bundle.pavingNor) {
      stoneCurbMat.normalMap = bundle.pavingNor;
      stoneCurbMat.normalScale.set(1.35, 1.35);
      stoneCurbMat.needsUpdate = true;
    } else if (bundle.dirtNor) {
      stoneCurbMat.normalMap = bundle.dirtNor;
      stoneCurbMat.needsUpdate = true;
    }
    if (bundle.pavingRough) {
      stoneCurbMat.roughnessMap = bundle.pavingRough;
      stoneCurbMat.roughness = 0.95;
      stoneCurbMat.needsUpdate = true;
    }
    if (bundle.barkNor) {
      barkMat.normalMap = bundle.barkNor;
      barkMat.normalScale.set(1.4, 1.4);
      barkMat.needsUpdate = true;
    }
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return { group, chimneySmokeTips, physicalDoors, update, applyCc0Maps, dispose };
}
