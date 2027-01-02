import * as THREE from 'three';
import { IndianStateDef } from '../indiaStates';
import { getStateCultureFabric, WORLD_INDIA_POPULATION_LABEL } from '../indiaSystemsData';
import { GameTextures } from '../textures';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';
import { makeTextPlaque, TrackFn } from './monumentsAndCulture';

export interface BuiltMacroWorldLayer {
  group: THREE.Group;
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
}

type MacroMatPool = Map<string, THREE.MeshStandardMaterial>;

function getMacroMat(
  pool: MacroMatPool,
  track: TrackFn,
  color: number,
  roughness = 0.7,
  metalness = 0.05,
  map?: THREE.Texture,
  emissive = 0,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  const key = `${color}_${Math.round(roughness * 100)}_${Math.round(metalness * 100)}_${map ? map.uuid : ''}_${emissive}_${Math.round(emissiveIntensity * 100)}`;
  let mat = pool.get(key);
  if (!mat) {
    mat = track(
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        metalness,
        ...(map ? { map } : {}),
        ...(emissive ? { emissive, emissiveIntensity } : {}),
      }),
    );
    pool.set(key, mat);
  }
  return mat;
}

function addBox(
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  cx: number,
  cz: number,
  hw: number,
  hd: number,
): void {
  boxes.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd });
}

function makeCivicFlagPole(
  hexColors: [number, number, number],
  hasChakra: boolean,
  track: TrackFn,
  pool: MacroMatPool,
): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.12, 0.16, 12.5, 8)),
    getMacroMat(pool, track, 0xe2e8f0, 0.25, 0.85),
  );
  pole.position.y = 6.25;
  const finial = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.28, 8, 8)),
    getMacroMat(pool, track, 0xfacc15, 0.25, 0.85),
  );
  finial.position.y = 12.65;
  g.add(pole, finial);

  const stripes: Array<[number, number]> = [
    [hexColors[0], 11.7],
    [hexColors[1], 10.9],
    [hexColors[2], 10.1],
  ];
  for (const [col, sy] of stripes) {
    const band = new THREE.Mesh(
      track(new THREE.BoxGeometry(3.8, 0.78, 0.08)),
      getMacroMat(pool, track, col, 0.65),
    );
    band.position.set(2.0, sy, 0);
    g.add(band);
  }
  if (hasChakra) {
    const wheel = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.26, 0.05, 6, 16)),
      getMacroMat(pool, track, 0x1d4ed8, 0.4),
    );
    wheel.position.set(2.0, 10.9, 0.06);
    g.add(wheel);
  }
  return g;
}

function makeMacroBuilding(
  title: string,
  subtitle: string,
  w: number,
  d: number,
  h: number,
  wallHex: number,
  accentHex: number,
  roofHex: number,
  archetype:
    | 'parliament'
    | 'supreme_court'
    | 'residence'
    | 'office'
    | 'refinery'
    | 'space_center'
    | 'nuclear'
    | 'seaport'
    | 'power_grid'
    | 'defense'
    | 'airbase'
    | 'zoo'
    | 'botanical'
    | 'sanctuary',
  track: TrackFn,
  textures: GameTextures,
  pool: MacroMatPool,
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = getMacroMat(pool, track, wallHex, 0.7, 0.05, textures.plasterMap);
  const accMat = getMacroMat(pool, track, accentHex, 0.34, 0.32);
  const roofMat = getMacroMat(pool, track, roofHex, 0.58);
  const marbleMat = getMacroMat(pool, track, 0xf8fafc, 0.36);
  const darkMat = getMacroMat(pool, track, 0x1e293b, 0.58);
  const metalMat = getMacroMat(pool, track, 0x94a3b8, 0.25, 0.8);
  const goldMat = getMacroMat(pool, track, 0xfacc15, 0.25, 0.82);
  const greenMat = getMacroMat(pool, track, 0x16a34a, 0.9);

  let signY = h + 2.2;

  if (archetype === 'parliament') {
    // Circular pillared Sansad / Vidhan Sabha rotunda
    const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(w * 0.58, w * 0.62, 1.4, 24)), accMat);
    plinth.position.y = 0.7;
    const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(w * 0.5, w * 0.5, h, 24)), wallMat);
    drum.position.y = h * 0.5 + 1.2;
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(w * 0.34, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.58)), roofMat);
    dome.position.y = h + 1.2;
    const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 4.2, 8)), goldMat);
    spire.position.y = h + w * 0.34 + 2.4;
    g.add(plinth, drum, dome, spire);
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.36, h * 0.92, 8)), marbleMat);
      col.position.set(Math.cos(a) * (w * 0.54), h * 0.5 + 1.2, Math.sin(a) * (w * 0.54));
      g.add(col);
    }
    signY = h + 4.8;
  } else if (archetype === 'supreme_court' || archetype === 'residence') {
    // Grand colonnaded court / Rashtrapati Bhavan / Raj Bhavan with copper dome & forecourt
    const wing = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), wallMat);
    wing.position.y = h * 0.5;
    const center = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.5, h + 3.2, d + 1.8)), marbleMat);
    center.position.y = (h + 3.2) * 0.5;
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(w * 0.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.62)), roofMat);
    dome.position.y = h + 3.2;
    const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 3.0, 8)), goldMat);
    spire.position.y = h + 3.2 + w * 0.2 + 1.4;
    g.add(wing, center, dome, spire);
    for (let i = -3; i <= 3; i++) {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35, 0.4, h + 1.0, 8)), marbleMat);
      col.position.set(i * (w * 0.12), (h + 1.0) * 0.5, d * 0.5 + 1.2);
      g.add(col);
    }
    signY = h + 5.0;
  } else if (archetype === 'refinery') {
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.5, d)), darkMat);
    pad.position.y = 0.25;
    g.add(pad);
    for (let i = -1; i <= 1; i++) {
      const tower = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.4, 15 + (i === 0 ? 5 : 0), 12)), metalMat);
      tower.position.set(i * 4.5, 7.5 + (i === 0 ? 2.5 : 0), -1.5);
      g.add(tower);
    }
    const tank = new THREE.Mesh(track(new THREE.SphereGeometry(3.2, 14, 12)), marbleMat);
    tank.position.set(-w * 0.28, 3.4, d * 0.18);
    const flare = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.65, 2.2, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 1.0 })),
    );
    flare.position.set(w * 0.34, 16.5, -1.5);
    const pipe = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 15.5, 8)), darkMat);
    pipe.position.set(w * 0.34, 7.8, -1.5);
    g.add(tank, pipe, flare);
    signY = 10.5;
  } else if (archetype === 'space_center') {
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.6, d)), darkMat);
    pad.position.y = 0.3;
    const gantry = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 19, 2.6)), track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })));
    gantry.position.set(-3.2, 9.5, 0);
    // PSLV / GSLV style rocket!
    const core = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.3, 17, 14)), marbleMat);
    core.position.set(1.2, 9.2, 0);
    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(1.12, 4.2, 14)), accMat);
    nose.position.set(1.2, 19.8, 0);
    const bL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.5, 7.2, 10)), track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })));
    bL.position.set(-0.35, 4.2, 0);
    const bR = bL.clone();
    bR.position.x = 2.75;
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(3.0, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)), marbleMat);
    dome.position.set(-w * 0.32, 0.6, 2.6);
    g.add(pad, gantry, core, nose, bL, bR, dome);
    signY = 11.2;
  } else if (archetype === 'nuclear') {
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.5, d)), darkMat);
    pad.position.y = 0.25;
    const domeBase = new THREE.Mesh(track(new THREE.CylinderGeometry(4.2, 4.5, 8.5, 18)), marbleMat);
    domeBase.position.set(-3.4, 4.5, 0);
    const domeCap = new THREE.Mesh(track(new THREE.SphereGeometry(4.2, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55)), accMat);
    domeCap.position.set(-3.4, 8.75, 0);
    const cool = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 3.8, 14.5, 16)), wallMat);
    cool.position.set(4.6, 7.5, -1.0);
    g.add(pad, domeBase, domeCap, cool);
    signY = 11.5;
  } else if (archetype === 'seaport') {
    const dock = new THREE.Mesh(track(new THREE.BoxGeometry(w, 1.2, d)), track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })));
    dock.position.y = 0.6;
    const water = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.5, 6.2)), track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.14, metalness: 0.45 })));
    water.position.set(0, 0.25, d * 0.5 + 3.0);
    const craneL = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 13, 1.1)), track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })));
    craneL.position.set(-5.0, 6.8, 0.5);
    const craneBoom = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 0.9, 13.5)), track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.4 })));
    craneBoom.position.set(-5.0, 12.6, 4.2);
    const cargoColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xfacc15];
    for (let i = 0; i < 4; i++) {
      const box = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.2, 4.2)), track(new THREE.MeshStandardMaterial({ color: cargoColors[i], roughness: 0.7 })));
      box.position.set(0.5 + i * 2.8, 2.3, -1.6);
      g.add(box);
    }
    g.add(dock, water, craneL, craneBoom);
    signY = 9.0;
  } else if (archetype === 'power_grid') {
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.4, d)), track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 })));
    pad.position.y = 0.2;
    g.add(pad);
    for (const px of [-5.2, 0, 5.2]) {
      const pylon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.4, 1.8, 16, 4)), metalMat);
      pylon.position.set(px, 8.2, -1.0);
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(5.2, 0.35, 0.35)), metalMat);
      arm.position.set(px, 13.2, -1.0);
      g.add(pylon, arm);
    }
    const line = new THREE.Mesh(track(new THREE.BoxGeometry(14.5, 0.14, 0.14)), accMat);
    line.position.set(0, 13.2, -1.0);
    g.add(line);
    signY = 7.4;
  } else if (archetype === 'airbase') {
    const hangar = new THREE.Mesh(track(new THREE.CylinderGeometry(w * 0.42, w * 0.42, d * 0.85, 16, 1, false, 0, Math.PI)), metalMat);
    hangar.rotation.x = Math.PI / 2;
    hangar.position.y = 0.2;
    const jetBody = new THREE.Mesh(track(new THREE.ConeGeometry(0.95, 7.6, 8)), track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.65 })));
    jetBody.rotation.x = Math.PI / 2;
    jetBody.position.set(0, 1.6, d * 0.55 + 2.8);
    const wings = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.2, 2.2)), track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4 })));
    wings.position.set(0, 1.6, d * 0.55 + 2.6);
    g.add(hangar, jetBody, wings);
    signY = w * 0.42 + 2.0;
  } else if (archetype === 'zoo' || archetype === 'botanical' || archetype === 'sanctuary') {
    const lawn = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.35, d)), greenMat);
    lawn.position.y = 0.18;
    const archL = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 6.2, 1.1)), accMat);
    archL.position.set(-4.2, 3.1, d * 0.45);
    const archR = archL.clone();
    archR.position.x = 4.2;
    const archTop = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 1.2, 1.3)), accMat);
    archTop.position.set(0, 6.4, d * 0.45);
    g.add(lawn, archL, archR, archTop);
    for (let i = -2; i <= 2; i++) {
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.3, 2.8, 6)), track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })));
      trunk.position.set(i * 3.0, 1.4, -1.6);
      const leaf = new THREE.Mesh(track(new THREE.SphereGeometry(1.65, 8, 8)), track(new THREE.MeshStandardMaterial({ color: archetype === 'botanical' ? 0x10b981 : 0x15803d, roughness: 0.88 })));
      leaf.position.set(i * 3.0, 3.6, -1.6);
      g.add(trunk, leaf);
    }
    if (archetype === 'botanical') {
      const glassHouse = new THREE.Mesh(
        track(new THREE.SphereGeometry(3.4, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55)),
        track(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, metalness: 0.3, transparent: true, opacity: 0.72 })),
      );
      glassHouse.position.set(0, 0.35, 0.5);
      g.add(glassHouse);
    }
    signY = 8.2;
  } else {
    // defense / office
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.y = h * 0.5;
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.6, 0.9, d + 0.6)), accMat);
    trim.position.y = h + 0.45;
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 3.2, 0.3)), darkMat);
    door.position.set(0, 1.6, d * 0.5 + 0.08);
    g.add(body, trim, door);
    if (archetype === 'defense') {
      const tower = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, h + 4.0, 2.6)), roofMat);
      tower.position.set(w * 0.36, (h + 4.0) * 0.5, d * 0.25);
      g.add(tower);
    }
  }

  const signW = Math.max(6.2, Math.min(13.5, w * 0.9));
  const sign = makeTextPlaque(title, subtitle, '#0f172a', '#f8fafc', '#facc15', signW, 1.9, track);
  sign.position.set(0, signY, d * 0.5 + 0.4);
  g.add(sign);
  return g;
}

/**
 * Builds Layers 5, 6 & 7 around a state hub:
 * - Layer 5: Landforms (mountain, valley, plateau, plain, desert/dunes, cave), Water Bodies (glacier/river/canal/dam/reservoir/lake/wetland/aquifer), Protected Areas (National Park, Wildlife Sanctuary, Reserve Forest, Botanical Garden, Zoo)
 * - Layer 6: State & National Institutions (Vidhan Sabha, Parliament, Secretariat, Ministries, Raj/Rashtrapati Bhavan, High Court, Supreme Court, Election/Human Rights/PSC Commissions, Seaport, Oil Refinery, Power Grid, ISRO Space Center, Nuclear Center, Police HQ, Paramilitary, Military Cantt, Border Outpost, Naval Base, Air Force Station)
 * - Layer 7: Civic Heritage & Invisible Systems Plaza (Tiranga + State Flag poles, Ashoka Emblem pillar, INR/IST/Metric Standards, Digital India/Aadhaar/UPI/GST/Land Records/Laws board, Cultural Fabric board)
 */
export function buildMacroWorldLayer(
  centerX: number,
  state: IndianStateDef,
  track: TrackFn,
  textures: GameTextures,
  isNationalCapital: boolean,
  isJammuKashmirHub: boolean,
): BuiltMacroWorldLayer {
  const group = new THREE.Group();
  const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const fabric = getStateCultureFabric(state.id);
  const matPool: MacroMatPool = new Map();

  // =========================================================================
  // LAYER 5: NATURAL & GEOGRAPHICAL FEATURES (Placed far north-west / scenic belt)
  // =========================================================================
  const geoBaseX = centerX + (isJammuKashmirHub ? -520 : -260);
  const geoZ = -345;

  // Dramatic Landform: Mountain Peaks + Cave Arch + Plateau/Dunes
  const mtnColor = state.snowFactor > 0.35 ? 0xf1f5f9 : 0x57534e;
  const peakMat = getMacroMat(matPool, track, mtnColor, 0.92);
  const rockMat = getMacroMat(matPool, track, 0x64748b, 0.95);
  const waterMat = getMacroMat(matPool, track, 0x0284c7, 0.14, 0.42);

  for (let i = 0; i < 4; i++) {
    const h = 24 + (i % 2) * 14;
    const peak = new THREE.Mesh(track(new THREE.ConeGeometry(16 - i * 1.4, h, 7)), i % 2 === 0 ? peakMat : rockMat);
    peak.position.set(geoBaseX - 58 + i * 24, h * 0.5, geoZ - 34);
    group.add(peak);
  }
  const geoSign = makeTextPlaque(
    fabric.landform.slice(0, 28),
    `${state.name} · Landforms`,
    '#14532d',
    '#f8fafc',
    '#fde047',
    11,
    2.2,
    track,
  );
  geoSign.position.set(geoBaseX - 24, 5.2, geoZ - 14);
  group.add(geoSign);

  // Rock Cave + Desert Dune / Plateau Terrace
  const caveOuter = new THREE.Mesh(track(new THREE.TorusGeometry(6.8, 2.4, 8, 16, Math.PI)), rockMat);
  caveOuter.position.set(geoBaseX + 38, 0.4, geoZ - 26);
  const plateau = new THREE.Mesh(track(new THREE.CylinderGeometry(11, 14, 7.5, 8)), rockMat);
  plateau.position.set(geoBaseX + 68, 3.75, geoZ - 26);
  group.add(caveOuter, plateau);
  const caveSign = makeTextPlaque('Natural Cave & Plateau', 'Valley · Plains · Dunes', '#334155', '#f8fafc', '#facc15', 8.5, 1.8, track);
  caveSign.position.set(geoBaseX + 52, 4.2, geoZ - 12);
  group.add(caveSign);

  // Water Bodies Belt: Glacier / River / Canal / Concrete Hydro Dam / Reservoir / Lake / Wetland / Aquifer Node
  const river = new THREE.Mesh(track(new THREE.BoxGeometry(118, 0.45, 10.5)), waterMat);
  river.position.set(geoBaseX + 18, 0.16, geoZ + 12);
  const dam = new THREE.Mesh(track(new THREE.BoxGeometry(6.5, 12.5, 18.0)), track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.78 })));
  dam.position.set(geoBaseX + 20, 6.2, geoZ + 12);
  const damSpill = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 10.8, 12.0)), track(new THREE.MeshStandardMaterial({ color: 0x7dd3fc, roughness: 0.12, emissive: 0x0ea5e9, emissiveIntensity: 0.25 })));
  damSpill.position.set(geoBaseX + 23.6, 5.2, geoZ + 12);
  const glacier = new THREE.Mesh(track(new THREE.ConeGeometry(9.5, 11.5, 6)), track(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.28, metalness: 0.12 })));
  glacier.position.set(geoBaseX - 38, 5.6, geoZ + 12);
  const damSign = makeTextPlaque('Hydro Dam & Reservoir', fabric.waterBody.slice(0, 32), '#0c4a6e', '#f8fafc', '#7dd3fc', 10.5, 2.0, track);
  damSign.position.set(geoBaseX + 20, 14.2, geoZ + 21);
  const aqSign = makeTextPlaque('Aquifer & Wetland', 'River · Stream · Canal · Lake', '#0f766e', '#f8fafc', '#fde047', 9.2, 1.8, track);
  aqSign.position.set(geoBaseX - 10, 4.0, geoZ + 22);
  group.add(river, dam, damSpill, glacier, damSign, aqSign);
  addBox(boxes, geoBaseX + 20, geoZ + 12, 3.6, 8.8);

  // Protected Areas & Ecology: National Park, Wildlife Sanctuary, Reserve Forest, Botanical Garden, Zoo
  const ecoParks: Array<{ name: string; sub: string; arch: 'sanctuary' | 'botanical' | 'zoo'; acc: number }> = [
    { name: fabric.protectedArea.slice(0, 26), sub: fabric.wildlife.slice(0, 30), arch: 'sanctuary', acc: 0x15803d },
    { name: 'Botanical Garden', sub: 'Flora Conservatory & Orchids', arch: 'botanical', acc: 0x10b981 },
    { name: `${state.capital} City Zoo`, sub: 'Wildlife & Safari Enclosures', arch: 'zoo', acc: 0xd97706 },
  ];
  ecoParks.forEach((p, idx) => {
    const px = geoBaseX + 98 + idx * 24;
    const mesh = makeMacroBuilding(p.name, p.sub, 16, 12, 6, 0x22c55e, p.acc, 0x14532d, p.arch, track, textures, matPool);
    mesh.position.set(px, 0, geoZ + 8);
    group.add(mesh);
    addBox(boxes, px, geoZ + 8, 7.6, 5.6);
  });

  // =========================================================================
  // LAYER 6: STATE & NATIONAL INSTITUTIONS (THE MACRO LEVEL)
  // =========================================================================
  const instBaseX = centerX + (isJammuKashmirHub ? -520 : -210);
  const govZ = -275;

  const govBuildings: Array<{
    title: string;
    sub: string;
    arch: Parameters<typeof makeMacroBuilding>[8];
    wall: number;
    acc: number;
    roof: number;
    w: number;
    h: number;
  }> = [
    {
      title: isNationalCapital ? 'Parliament of India' : fabric.assemblyName,
      sub: isNationalCapital ? 'Sansad Bhavan · Lok & Rajya Sabha' : 'State Legislature · MLA Hall',
      arch: 'parliament', wall: 0xfef3c7, acc: 0xb45309, roof: 0x991b1b, w: 22, h: 9.5,
    },
    {
      title: isNationalCapital ? 'Rashtrapati Bhavan' : 'Raj Bhavan & Secretariat',
      sub: 'Executive Ministries & Governor',
      arch: 'residence', wall: 0xfde68a, acc: 0xd97706, roof: 0x0f766e, w: 20, h: 9.0,
    },
    {
      title: isNationalCapital ? 'Supreme Court of India' : fabric.highCourt,
      sub: 'Apex Judiciary · Constitutional Law',
      arch: 'supreme_court', wall: 0xf8fafc, acc: 0x475569, roof: 0x1e293b, w: 20, h: 9.5,
    },
    {
      title: 'Election & Rights Comm.',
      sub: 'ECI · Human Rights · PSC',
      arch: 'office', wall: 0xe2e8f0, acc: 0x2563eb, roof: 0x1e3a8a, w: 15, h: 8.5,
    },
  ];
  govBuildings.forEach((b, idx) => {
    const bx = instBaseX + idx * 28;
    const mesh = makeMacroBuilding(b.title, b.sub, b.w, 14, b.h, b.wall, b.acc, b.roof, b.arch, track, textures, matPool);
    mesh.position.set(bx, 0, govZ);
    group.add(mesh);
    addBox(boxes, bx, govZ, b.w * 0.45, 6.8);
  });

  // National Infrastructure + Security & Defense Corridor
  const macroInfraZ = -225;
  const infraDef: Array<{
    title: string;
    sub: string;
    arch: Parameters<typeof makeMacroBuilding>[8];
    wall: number;
    acc: number;
    roof: number;
  }> = [
    { title: 'Oil Refinery', sub: 'Petrochem & Fuels', arch: 'refinery', wall: 0xcbd5e1, acc: 0xf97316, roof: 0x334155 },
    { title: 'National Power Grid', sub: '765kV Transmission', arch: 'power_grid', wall: 0x94a3b8, acc: 0xfacc15, roof: 0x334155 },
    { title: 'Space Research (ISRO)', sub: 'Launchpad & Satellites', arch: 'space_center', wall: 0xf8fafc, acc: 0xf97316, roof: 0x1e293b },
    { title: 'Nuclear Energy Center', sub: 'Clean Baseload Reactor', arch: 'nuclear', wall: 0xe2e8f0, acc: 0x0284c7, roof: 0x1e3a8a },
    { title: 'Major Seaport Terminal', sub: 'Shipping & Customs', arch: 'seaport', wall: 0x64748b, acc: 0x0284c7, roof: 0x0f172a },
    { title: 'Police HQ & Paramilitary', sub: 'Law & Order · CRPF/BSF', arch: 'defense', wall: 0xede9fe, acc: 0x1d4ed8, roof: 0x4338ca },
    { title: 'Military Cantonment', sub: 'Army · Border Outpost', arch: 'defense', wall: 0xd6d3d1, acc: 0x3f6212, roof: 0x365314 },
    { title: 'Air Force & Naval Base', sub: 'Defense Command', arch: 'airbase', wall: 0xcbd5e1, acc: 0x0284c7, roof: 0x1e293b },
  ];
  infraDef.forEach((b, idx) => {
    const bx = instBaseX + idx * 24;
    const mesh = makeMacroBuilding(b.title, b.sub, 16, 12, 8.5, b.wall, b.acc, b.roof, b.arch, track, textures, matPool);
    mesh.position.set(bx, 0, macroInfraZ);
    group.add(mesh);
    addBox(boxes, bx, macroInfraZ, 7.6, 5.8);
  });

  // =========================================================================
  // LAYER 7: INVISIBLE & INTANGIBLE SYSTEMS PLAZA (Flags, Emblem, Digital India, Culture, Standards)
  // =========================================================================
  const plazaX = centerX + (isJammuKashmirHub ? -86 : -26);
  const plazaZ = isJammuKashmirHub ? 28 : 30;
  const plinth = new THREE.Mesh(
    track(new THREE.BoxGeometry(18, 0.45, 7.5)),
    getMacroMat(matPool, track, 0x1e293b, 0.55),
  );
  plinth.position.set(plinth.position.x + plazaX, 0.22, plazaZ);
  group.add(plinth);

  const tiranga = makeCivicFlagPole([0xf97316, 0xf8fafc, 0x16a34a], true, track, matPool);
  tiranga.position.set(plazaX - 6.8, 0.45, plazaZ);
  const stateFlag = makeCivicFlagPole([state.accentHex, 0xfef3c7, state.roofHex], false, track, matPool);
  stateFlag.position.set(plazaX + 6.8, 0.45, plazaZ);
  group.add(tiranga, stateFlag);

  const sysBoard = makeTextPlaque(
    `${state.name} · Civic & Digital`,
    `UPI · Aadhaar · GST · ${WORLD_INDIA_POPULATION_LABEL.slice(0, 14)}`,
    '#0f172a',
    '#f8fafc',
    '#facc15',
    9.2,
    2.4,
    track,
  );
  sysBoard.position.set(plazaX, 3.2, plazaZ - 1.2);
  const postL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 6)), getMacroMat(matPool, track, 0x94a3b8, 0.3, 0.7));
  postL.position.set(plazaX - 3.6, 1.7, plazaZ - 1.2);
  const postR = postL.clone();
  postR.position.x = plazaX + 3.6;
  group.add(sysBoard, postL, postR);

  const mergedMacroGeos = mergeStaticByMaterial(group, {
    sectorSize: 180,
    shadowRadiusThreshold: 999,
    namePrefix: `macro_${state.id}`,
  });
  for (const geo of mergedMacroGeos) track(geo);

  return { group, boxes };
}
