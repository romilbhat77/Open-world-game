import * as THREE from 'three';
import {
  AmbientDialoguePair,
  DialogueTopic,
  makeDialoguePairForState,
} from '../ambientTalk';
import { IndianStateDef } from '../indiaStates';
import { colorOf, makeStandardMat } from '../materialHelper';
import { GameTextures } from '../textures';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';
import { makeCulturalPersonMesh, makeTextPlaque, TrackFn } from './monumentsAndCulture';

export interface MovingMicroUnit {
  group: THREE.Group;
  kind: 'garbage_van' | 'sweeper';
  baseX: number;
  baseZ: number;
  span: number;
  axis: 'x' | 'z';
  speed: number;
  phase: number;
}

export interface BuiltEcosystemLayer {
  group: THREE.Group;
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  dialoguePairs: AmbientDialoguePair[];
  movingUnits: MovingMicroUnit[];
}

type EcoMatPool = Map<string, THREE.MeshStandardMaterial>;

function getEcoMat(
  pool: EcoMatPool,
  track: TrackFn,
  color: THREE.ColorRepresentation,
  roughness = 0.72,
  metalness = 0.05,
  map?: THREE.Texture,
  emissive = 0,
  emissiveIntensity = 0,
): THREE.MeshStandardMaterial {
  const key = `${String(color)}_${Math.round(roughness * 100)}_${Math.round(metalness * 100)}_${map ? map.uuid : ''}_${emissive}_${Math.round(emissiveIntensity * 100)}`;
  let mat = pool.get(key);
  if (!mat) {
    mat = track(
      makeStandardMat({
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

function addCollider(
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>,
  cx: number,
  cz: number,
  hw: number,
  hd: number,
): void {
  boxes.push({ minX: cx - hw, maxX: cx + hw, minZ: cz - hd, maxZ: cz + hd });
}

function makeMicroStall(
  label: string,
  subtitle: string,
  bodyHex: number,
  awningHex: number,
  w: number,
  d: number,
  h: number,
  kind: 'cart' | 'kiosk' | 'shop',
  track: TrackFn,
  textures: GameTextures,
  pool: EcoMatPool,
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = getEcoMat(
    pool,
    track,
    colorOf(bodyHex, 0xd6d3d1),
    0.72,
    0.04,
    kind === 'shop' ? textures.plasterMap : undefined,
  );
  const awnMat = getEcoMat(pool, track, colorOf(awningHex, 0xa83b32), 0.48);
  const woodMat = getEcoMat(pool, track, 0x78350f, 0.88);
  const darkMat = getEcoMat(pool, track, 0x1e293b, 0.6);

  if (kind === 'cart') {
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.9, d)), woodMat);
    base.position.y = 1.05;
    g.add(base);
    // 4 cart wheels
    for (const wx of [-w * 0.36, w * 0.36]) {
      for (const wz of [-d * 0.42, d * 0.42]) {
        const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.45, 0.14, 12)), darkMat);
        wheel.rotation.x = Math.PI / 2;
        wheel.position.set(wx, 0.45, wz);
        g.add(wheel);
      }
    }
    // Colorful produce piles / chai pots
    const colors = [0xef4444, 0xf59e0b, 0x22c55e, 0xf97316];
    for (let i = 0; i < 4; i++) {
      const pile = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.32, 8, 6)),
        getEcoMat(pool, track, colors[i], 0.65),
      );
      pile.scale.set(1.2, 0.7, 1.1);
      pile.position.set(-w * 0.33 + i * (w * 0.22), 1.62, 0);
      g.add(pile);
    }
    // Canopy poles & striped awning
    for (const px of [-w * 0.44, w * 0.44]) {
      for (const pz of [-d * 0.42, d * 0.42]) {
        const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 6)), darkMat);
        pole.position.set(px, 2.25, pz);
        g.add(pole);
      }
    }
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.5, 0.16, d + 0.5)), awnMat);
    roof.position.y = 3.05;
    g.add(roof);
  } else {
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), bodyMat);
    body.position.y = h * 0.5;
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.4, 0.35, d + 0.4)), darkMat);
    roof.position.y = h + 0.18;
    const awning = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.3, 0.22, 1.35)), awnMat);
    awning.rotation.x = 0.2;
    awning.position.set(0, h * 0.68, d * 0.5 + 0.55);
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.72, 1.1, 0.5)), woodMat);
    counter.position.set(0, 0.55, d * 0.5 + 0.2);
    const open = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.7, h * 0.48, 0.16)), getEcoMat(pool, track, 0xfef3c7, 0.6, 0.05, undefined, awningHex, 0.22));
    open.position.set(0, h * 0.44, d * 0.5 + 0.06);
    g.add(body, roof, awning, counter, open);
  }

  const sign = makeTextPlaque(label, subtitle, '#0f172a', '#f8fafc', '#facc15', Math.max(2.8, w * 0.96), 0.95, track);
  sign.position.set(0, kind === 'cart' ? 3.45 : h + 0.85, d * 0.5 + 0.15);
  g.add(sign);
  return g;
}

function makeLabeledInstitution(
  label: string,
  subtitle: string,
  w: number,
  d: number,
  h: number,
  wallHex: number,
  accentHex: number,
  roofHex: number,
  extras: 'generic' | 'fire' | 'police' | 'hospital' | 'court' | 'school' | 'petrol' | 'ev' | 'water_tank' | 'water_plant' | 'substation' | 'tower' | 'stadium' | 'cinema' | 'mall' | 'farm' | 'orchard' | 'dairy' | 'poultry' | 'fishery' | 'mine' | 'quarry' | 'logging' | 'kiln' | 'factory' | 'warehouse' | 'stock_exchange' | 'park' | 'playground' | 'shrine' | 'bus_depot' | 'auto_stand' | 'metro',
  track: TrackFn,
  textures: GameTextures,
  pool: EcoMatPool,
): THREE.Group {
  const g = new THREE.Group();
  const wallMat = getEcoMat(pool, track, wallHex, 0.78, 0.04, textures.plasterMap);
  const accMat = getEcoMat(pool, track, accentHex, 0.36, 0.28);
  const roofMat = getEcoMat(pool, track, roofHex, 0.65);
  const darkMat = getEcoMat(pool, track, 0x1e293b, 0.55);
  const whiteMat = getEcoMat(pool, track, 0xf8fafc, 0.45);
  const waterMat = getEcoMat(pool, track, 0x0284c7, 0.16, 0.42);
  const metalMat = getEcoMat(pool, track, 0x94a3b8, 0.28, 0.78);
  const grassMat = getEcoMat(pool, track, 0x22c55e, 0.92);

  let signY = h + 1.4;

  if (extras === 'water_tank') {
    for (const px of [-2.4, 2.4]) {
      for (const pz of [-2.4, 2.4]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.55, 13, 8)), whiteMat);
        leg.position.set(px, 6.5, pz);
        g.add(leg);
      }
    }
    const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(4.4, 3.8, 5.2, 16)), accMat);
    tank.position.y = 15.2;
    const cap = new THREE.Mesh(track(new THREE.ConeGeometry(4.6, 1.8, 16)), roofMat);
    cap.position.y = 18.7;
    g.add(tank, cap);
    signY = 9.5;
  } else if (extras === 'tower') {
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 1.2, 4.2)), darkMat);
    base.position.y = 0.6;
    g.add(base);
    for (let i = 0; i < 6; i++) {
      const seg = new THREE.Mesh(
        track(new THREE.CylinderGeometry(1.7 - i * 0.22, 1.95 - i * 0.22, 4.2, 4)),
        i % 2 === 0 ? whiteMat : track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 })),
      );
      seg.position.y = 3.2 + i * 4.0;
      g.add(seg);
    }
    const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.55, 8, 8)), track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.0 })));
    beacon.position.y = 26.8;
    g.add(beacon);
    signY = 4.6;
  } else if (extras === 'water_plant') {
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.5, d)), darkMat);
    pad.position.y = 0.25;
    g.add(pad);
    for (const sx of [-w * 0.24, w * 0.24]) {
      const wall = new THREE.Mesh(track(new THREE.CylinderGeometry(3.8, 3.8, 2.2, 18)), whiteMat);
      wall.position.set(sx, 1.35, 0);
      const pool = new THREE.Mesh(track(new THREE.CylinderGeometry(3.3, 3.3, 0.4, 18)), waterMat);
      pool.position.set(sx, 2.45, 0);
      g.add(wall, pool);
    }
    const house = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 4.2, 4.2)), wallMat);
    house.position.set(0, 2.1, -d * 0.28);
    g.add(house);
    signY = 5.4;
  } else if (extras === 'substation') {
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.4, d)), track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9 })));
    pad.position.y = 0.2;
    g.add(pad);
    for (const sx of [-w * 0.26, 0, w * 0.26]) {
      const tr = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 3.2, 2.2)), metalMat);
      tr.position.set(sx, 1.8, 0);
      const ins = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.24, 1.8, 8)), accMat);
      ins.position.set(sx, 4.2, 0);
      g.add(tr, ins);
    }
    const gateL = new THREE.Mesh(track(new THREE.BoxGeometry(0.35, 6.2, 0.35)), metalMat);
    gateL.position.set(-w * 0.42, 3.1, -d * 0.3);
    const gateR = gateL.clone();
    gateR.position.x = w * 0.42;
    const beam = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.88, 0.35, 0.35)), metalMat);
    beam.position.set(0, 5.9, -d * 0.3);
    g.add(gateL, gateR, beam);
    signY = 7.4;
  } else if (extras === 'petrol' || extras === 'ev') {
    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.9, d)), accMat);
    canopy.position.y = 5.4;
    const fascia = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.3, 0.45, d + 0.3)), whiteMat);
    fascia.position.y = 5.9;
    g.add(canopy, fascia);
    for (const sx of [-w * 0.36, w * 0.36]) {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.35, 0.38, 5.2, 10)), whiteMat);
      col.position.set(sx, 2.6, 0);
      g.add(col);
    }
    for (const px of [-2.8, 0, 2.8]) {
      const pump = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.1, 0.8)), extras === 'ev' ? track(new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x15803d, emissiveIntensity: 0.35 })) : track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })));
      pump.position.set(px, 1.05, 0);
      g.add(pump);
    }
    signY = 7.2;
  } else if (extras === 'auto_stand' || extras === 'bus_depot') {
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.45, d * 0.72)), accMat);
    roof.position.set(0, 4.2, -d * 0.1);
    g.add(roof);
    for (const sx of [-w * 0.42, w * 0.42]) {
      const p = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.22, 4.2, 8)), darkMat);
      p.position.set(sx, 2.1, -d * 0.1);
      g.add(p);
    }
    if (extras === 'auto_stand') {
      // 3 iconic yellow-green Indian auto-rickshaws parked neatly!
      for (let i = 0; i < 3; i++) {
        const auto = new THREE.Group();
        const aBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 1.1, 2.3)), track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.45 })));
        aBody.position.y = 0.85;
        const aTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.36, 0.7, 2.0)), track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })));
        aTop.position.y = 1.65;
        auto.add(aBody, aTop);
        auto.position.set(-3.2 + i * 3.2, 0, 1.5);
        g.add(auto);
      }
    } else {
      // Parked depot bus
      const bus = new THREE.Mesh(track(new THREE.BoxGeometry(9.2, 3.0, 2.7)), track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.45 })));
      bus.position.set(0, 1.75, 1.4);
      const busWin = new THREE.Mesh(track(new THREE.BoxGeometry(8.4, 1.1, 2.8)), track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 })));
      busWin.position.set(0, 2.25, 1.4);
      g.add(bus, busWin);
    }
    signY = 5.4;
  } else if (extras === 'stadium') {
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(w * 0.52, w * 0.44, 6.2, 20, 1, true)), wallMat);
    bowl.position.y = 3.1;
    const turf = new THREE.Mesh(track(new THREE.CylinderGeometry(w * 0.42, w * 0.42, 0.5, 20)), grassMat);
    turf.position.y = 0.25;
    const rim = new THREE.Mesh(track(new THREE.TorusGeometry(w * 0.52, 0.65, 8, 24)), accMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 6.2;
    g.add(bowl, turf, rim);
    for (const sx of [-w * 0.44, w * 0.44]) {
      for (const sz of [-w * 0.44, w * 0.44]) {
        const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.3, 13.5, 8)), metalMat);
        mast.position.set(sx, 6.75, sz);
        const lamp = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 0.8, 0.6)), track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.9 })));
        lamp.position.set(sx, 13.6, sz);
        g.add(mast, lamp);
      }
    }
    signY = 8.4;
  } else if (extras === 'park' || extras === 'playground') {
    const lawn = new THREE.Mesh(track(new THREE.BoxGeometry(w, 0.25, d)), grassMat);
    lawn.position.y = 0.12;
    g.add(lawn);
    for (const tx of [-w * 0.36, w * 0.36]) {
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.26, 0.35, 3.0, 8)), track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })));
      trunk.position.set(tx, 1.5, -d * 0.26);
      const crown = new THREE.Mesh(track(new THREE.SphereGeometry(1.9, 10, 8)), track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 })));
      crown.position.set(tx, 3.9, -d * 0.26);
      g.add(trunk, crown);
    }
    if (extras === 'playground') {
      const slide = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 2.8, 1.2)), accMat);
      slide.position.set(-1.5, 1.4, 0.8);
      const chute = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.2, 3.6)), track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })));
      chute.rotation.x = 0.55;
      chute.position.set(-1.5, 1.5, 2.6);
      const barL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6)), metalMat);
      barL.position.set(1.6, 1.4, 1.0);
      const barR = barL.clone();
      barR.position.x = 3.8;
      const top = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.4, 6)), metalMat);
      top.rotation.z = Math.PI / 2;
      top.position.set(2.7, 2.75, 1.0);
      g.add(slide, chute, barL, barR, top);
    } else {
      const fount = new THREE.Mesh(track(new THREE.CylinderGeometry(1.8, 2.0, 0.8, 14)), whiteMat);
      fount.position.y = 0.5;
      const water = new THREE.Mesh(track(new THREE.CylinderGeometry(1.4, 1.4, 0.9, 14)), waterMat);
      water.position.y = 0.55;
      g.add(fount, water);
    }
    signY = 3.8;
  } else if (extras === 'farm' || extras === 'orchard' || extras === 'fishery' || extras === 'quarry' || extras === 'logging') {
    const pad = new THREE.Mesh(
      track(new THREE.BoxGeometry(w, 0.35, d)),
      track(new THREE.MeshStandardMaterial({ color: extras === 'quarry' ? 0x78716c : extras === 'fishery' ? 0x0ea5e9 : 0x65a30d, roughness: extras === 'fishery' ? 0.16 : 0.94 })),
    );
    pad.position.y = 0.18;
    g.add(pad);
    if (extras === 'farm') {
      for (let i = 0; i < 4; i++) {
        const row = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.82, 0.7, 1.1)), track(new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xeab308 : 0x16a34a, roughness: 0.9 })));
        row.position.set(0, 0.65, -d * 0.3 + i * 2.1);
        g.add(row);
      }
    } else if (extras === 'orchard') {
      for (const sx of [-3.5, 0, 3.5]) {
        const tr = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.28, 2.4, 6)), track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })));
        tr.position.set(sx, 1.2, 0);
        const leaf = new THREE.Mesh(track(new THREE.SphereGeometry(1.55, 8, 8)), track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 })));
        leaf.position.set(sx, 3.2, 0);
        const fruit = new THREE.Mesh(track(new THREE.SphereGeometry(0.28, 6, 6)), track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })));
        fruit.position.set(sx + 0.9, 3.0, 0.9);
        g.add(tr, leaf, fruit);
      }
    } else if (extras === 'fishery') {
      const pier = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.4, d * 0.65)), track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })));
      pier.position.set(0, 0.55, 1.6);
      const boat = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.7, 4.4)), whiteMat);
      boat.position.set(-3.2, 0.55, 0);
      g.add(pier, boat);
    } else if (extras === 'quarry') {
      for (let i = 0; i < 3; i++) {
        const tier = new THREE.Mesh(track(new THREE.BoxGeometry(w - i * 3.0, 1.4, d - i * 2.4)), track(new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0xa8a29e : 0x57534e, roughness: 0.96 })));
        tier.position.set(0, 0.7 + i * 1.4, -i * 0.4);
        g.add(tier);
      }
    } else {
      // logging timber stacks
      for (let r = 0; r < 3; r++) {
        for (let c = 0; c < 4 - r; c++) {
          const log = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.55, 6.2, 8)), track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 })));
          log.rotation.z = Math.PI / 2;
          log.position.set(0, 0.6 + r * 0.95, -2.0 + c * 1.2 + r * 0.6);
          g.add(log);
        }
      }
    }
    signY = 5.4;
  } else if (extras === 'kiln' || extras === 'factory' || extras === 'mine') {
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.y = h * 0.5;
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.5, 0.6, d + 0.5)), roofMat);
    roof.position.y = h + 0.3;
    g.add(body, roof);
    const stackH = extras === 'kiln' ? 16 : extras === 'mine' ? 12 : 14;
    const stack = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 1.75, stackH, 10)), accMat);
    stack.position.set(w * 0.28, stackH * 0.5 + 1.5, -d * 0.18);
    g.add(stack);
    if (extras === 'factory') {
      const silo = new THREE.Mesh(track(new THREE.CylinderGeometry(1.9, 1.9, 9.5, 12)), metalMat);
      silo.position.set(-w * 0.3, 4.75, -d * 0.12);
      g.add(silo);
    }
    signY = h + 2.2;
  } else {
    // Rich standard architectural building with plinth, windows, door, roof trim + optional signature accents
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.8, 0.55, d + 0.8)), darkMat);
    plinth.position.y = 0.28;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), wallMat);
    body.position.y = h * 0.5;
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.6, 0.7, d + 0.6)), roofMat);
    roof.position.y = h + 0.35;
    const winBand = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.84, Math.min(1.6, h * 0.24), d + 0.18)), track(new THREE.MeshStandardMaterial({ color: 0x0f2b48, roughness: 0.16, metalness: 0.72 })));
    winBand.position.y = h * 0.62;
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(Math.min(3.4, w * 0.32), Math.min(3.0, h * 0.55), 0.22)), track(new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: accentHex, emissiveIntensity: 0.28 })));
    door.position.set(0, Math.min(1.5, h * 0.28), d * 0.5 + 0.08);
    g.add(plinth, body, roof, winBand, door);

    if (extras === 'court' || extras === 'stock_exchange') {
      for (const px of [-w * 0.32, -w * 0.12, w * 0.12, w * 0.32]) {
        const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.38, h * 0.9, 10)), whiteMat);
        col.position.set(px, h * 0.45, d * 0.5 + 0.55);
        g.add(col);
      }
      const ped = new THREE.Mesh(track(new THREE.ConeGeometry(w * 0.56, 2.8, 4)), accMat);
      ped.rotation.y = Math.PI / 4;
      ped.position.y = h + 2.0;
      g.add(ped);
      signY = h + 4.0;
    } else if (extras === 'fire') {
      const truck = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.2, 5.2)), track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })));
      truck.position.set(0, 1.1, d * 0.5 + 3.2);
      g.add(truck);
    } else if (extras === 'police') {
      const barBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.25, 0.65)), darkMat);
      barBase.position.set(0, h + 0.85, d * 0.22);
      const redLight = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.36, 0.5)), track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 0.95 })));
      redLight.position.set(-0.7, h + 1.05, d * 0.22);
      const blueLight = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.36, 0.5)), track(new THREE.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.95 })));
      blueLight.position.set(0.7, h + 1.05, d * 0.22);
      g.add(barBase, redLight, blueLight);
    } else if (extras === 'shrine') {
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(w * 0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)), accMat);
      dome.position.y = h + 1.0;
      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.28, 2.2, 8)), track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.8 })));
      spire.position.y = h + 3.6;
      g.add(dome, spire);
      signY = h + 2.6;
    } else if (extras === 'dairy') {
      const cow = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 1.1, 2.2)), whiteMat);
      cow.position.set(0, 0.85, d * 0.5 + 2.2);
      g.add(cow);
    } else if (extras === 'metro') {
      const arch = new THREE.Mesh(track(new THREE.TorusGeometry(w * 0.34, 0.45, 8, 16, Math.PI)), accMat);
      arch.position.set(0, h, d * 0.45);
      g.add(arch);
    } else if (extras === 'mall' || extras === 'cinema') {
      const glow = new THREE.Mesh(track(new THREE.BoxGeometry(w * 0.72, 1.1, 0.35)), track(new THREE.MeshStandardMaterial({ color: accentHex, emissive: accentHex, emissiveIntensity: 0.75 })));
      glow.position.set(0, h * 0.82, d * 0.5 + 0.25);
      g.add(glow);
    }
  }

  const signW = Math.max(4.6, Math.min(12.5, w * 0.92));
  const sign = makeTextPlaque(label, subtitle, '#0f172a', '#f8fafc', '#facc15', signW, 1.75, track);
  sign.position.set(0, signY, d * 0.5 + 0.22);
  g.add(sign);
  return g;
}

function makeGarbageVanMesh(track: TrackFn): THREE.Group {
  const g = new THREE.Group();
  const greenMat = track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.45 }));
  const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
  const wheelMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 }));
  const cab = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.0, 2.2)), whiteMat);
  cab.position.set(2.0, 1.4, 0);
  const bin = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 2.2, 2.4)), greenMat);
  bin.position.set(-1.1, 1.5, 0);
  const beacon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.35, 8)), track(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.9 })));
  beacon.position.set(2.0, 2.55, 0);
  for (const wx of [-2.0, 0.2, 2.2]) {
    for (const wz of [-1.15, 1.15]) {
      const w = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.45, 0.25, 10)), wheelMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.45, wz);
      g.add(w);
    }
  }
  const sign = makeTextPlaque('SWACHH VAN', 'Waste Collection', '#14532d', '#f8fafc', '#facc15', 2.8, 0.75, track);
  sign.position.set(-1.1, 1.65, 1.24);
  g.add(cab, bin, beacon, sign);
  return g;
}

/**
 * Builds ALL 4 requested real-world Indian ecosystem layers around centerX:
 * 1) Micro-level street vendors, furniture, signage, sanitation & neighborhood hubs
 * 2) Local services & community institutions (admin, public services, local commerce)
 * 3) Town & district infrastructure (transport, utilities, district institutions)
 * 4) Commercial, industrial & economic ecosystem (primary, secondary & tertiary sectors)
 * + Talking NPC pairs with floating speech indicators for audible eavesdropping!
 */
export function buildEverydayWorldLayer(
  centerX: number,
  state: IndianStateDef,
  track: TrackFn,
  textures: GameTextures,
  isJammuKashmirHub: boolean,
  scopeId = `${state.id}_cap`,
  hubLabel?: string,
  ecoBaseOffsetX?: number,
): BuiltEcosystemLayer {
  const group = new THREE.Group();
  const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const dialoguePairs: AmbientDialoguePair[] = [];
  const movingUnits: MovingMicroUnit[] = [];
  const activeHubName = hubLabel || state.capital;
  const matPool: EcoMatPool = new Map();

  const addTalkPair = (x: number, z: number, topic: DialogueTopic, seed: number) => {
    const pA = makeCulturalPersonMesh(state, seed, track);
    const pB = makeCulturalPersonMesh(state, seed + 1, track);
    pA.position.set(x - 0.85, 0.04, z);
    pA.rotation.y = Math.PI * 0.45;
    pB.position.set(x + 0.85, 0.04, z);
    pB.rotation.y = -Math.PI * 0.45;
    // Crisp tiny floating chat indicator above the talking pair!
    const bubble = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.24, 10, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75 })),
    );
    bubble.position.set(x, 2.38, z);
    group.add(pA, pB, bubble);
    dialoguePairs.push(
      makeDialoguePairForState(
        `${state.id}_${scopeId}_talk_${topic}_${seed}`,
        x,
        z,
        topic,
        state,
        seed,
        activeHubName,
        activeHubName,
      ),
    );
  };

  // =========================================================================
  // LAYER 1: MICRO-LEVEL STREET VENDORS, FURNITURE, SANITATION & HUBS
  // =========================================================================
  const microBaseZ = isJammuKashmirHub ? 14 : 16;
  const microStartX = centerX - 66;
  const microSpecs: Array<{
    name: string;
    sub: string;
    body: number;
    awn: number;
    w: number;
    d: number;
    h: number;
    kind: 'cart' | 'kiosk' | 'shop';
    talk?: DialogueTopic;
  }> = [
    { name: 'Sabzi Mandi Cart', sub: 'Fresh Vegetables', body: 0x78350f, awn: 0x16a34a, w: 3.4, d: 2.0, h: 2.8, kind: 'cart', talk: 'mandi' },
    { name: 'Chai Tapri', sub: 'Tea & Snacks', body: 0xd97706, awn: 0xf59e0b, w: 3.6, d: 2.4, h: 2.9, kind: 'kiosk', talk: 'chai' },
    { name: 'Cobbler Booth', sub: 'Shoe Repair', body: 0x92400e, awn: 0x0284c7, w: 2.8, d: 2.2, h: 2.6, kind: 'kiosk' },
    { name: 'Barber Shop', sub: 'Men Salon', body: 0xe2e8f0, awn: 0x2563eb, w: 3.8, d: 3.2, h: 3.4, kind: 'shop' },
    { name: 'Tailor Shop', sub: 'Custom Stitching', body: 0xfde68a, awn: 0xc026d3, w: 3.8, d: 3.2, h: 3.4, kind: 'shop' },
    { name: 'Mobile Repair', sub: 'Phones & SIM', body: 0xcbd5e1, awn: 0x0ea5e9, w: 3.2, d: 2.6, h: 3.0, kind: 'kiosk' },
    { name: 'Kirana Store', sub: 'Daily Grocery', body: 0xfef3c7, awn: 0xea580c, w: 4.4, d: 3.4, h: 3.6, kind: 'shop' },
    { name: 'Water ATM', sub: 'RO Cool Water ₹2', body: 0xe0f2fe, awn: 0x0284c7, w: 2.6, d: 2.2, h: 2.8, kind: 'kiosk' },
    { name: 'Public Toilet', sub: 'Sulabh Complex', body: 0xf1f5f9, awn: 0x0f766e, w: 4.4, d: 3.0, h: 3.1, kind: 'shop' },
    { name: 'Community Hall', sub: 'Samaj Bhavan', body: 0xfed7aa, awn: 0xb45309, w: 7.4, d: 5.2, h: 4.5, kind: 'shop' },
  ];

  microSpecs.forEach((sp, i) => {
    const sx = microStartX + i * 14.5;
    // Skip exact center avenue crossing in streamed states
    const finalX = !isJammuKashmirHub && Math.abs(sx - centerX) < 10 ? sx + 12 : sx;
    const stall = makeMicroStall(sp.name, sp.sub, sp.body, sp.awn, sp.w, sp.d, sp.h, sp.kind, track, textures, matPool);
    stall.position.set(finalX, 0, microBaseZ);
    stall.rotation.y = Math.PI;
    group.add(stall);
    addCollider(boxes, finalX, microBaseZ, sp.w * 0.5, sp.d * 0.5);
    if (sp.talk) {
      addTalkPair(finalX, microBaseZ - 3.6, sp.talk, i * 2 + 1);
    }
  });

  // Street Furniture & Signage: streetlights, traffic signals, speed breakers, zebra crossings, km milestones, street boards, bus stop shelters, benches, dustbins, drains & manholes!
  const darkMat = getEcoMat(matPool, track, 0x1e293b, 0.5);
  const whiteMat = getEcoMat(matPool, track, 0xf8fafc, 0.6);
  const yellowMat = getEcoMat(matPool, track, 0xfacc15, 0.5);
  const greenBinMat = getEcoMat(matPool, track, 0x16a34a, 0.55);
  const blueBinMat = getEcoMat(matPool, track, 0x0284c7, 0.55);
  const lampMat = getEcoMat(matPool, track, 0xfef08a, 0.5, 0.05, undefined, 0xfde047, 0.85);
  const woodBenchMat = getEcoMat(matPool, track, 0x78350f, 0.85);
  const drainMat = getEcoMat(matPool, track, 0x475569, 0.9);

  for (let i = -3; i <= 3; i++) {
    const fx = centerX + i * 22;

    // Tall Streetlight
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 7.2, 6)), darkMat);
    pole.position.set(fx, 3.6, -10.5);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.14, 1.8)), darkMat);
    arm.position.set(fx, 7.1, -9.7);
    const lamp = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.18, 0.35)), lampMat);
    lamp.position.set(fx, 7.0, -8.9);
    group.add(pole, arm, lamp);

    // Wet (green) & Dry (blue) Public Dustbins
    const gBin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.28, 0.88, 10)), greenBinMat);
    gBin.position.set(fx + 2.4, 0.44, 10.6);
    const bBin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.28, 0.88, 10)), blueBinMat);
    bBin.position.set(fx + 3.2, 0.44, 10.6);
    group.add(gBin, bBin);

    // Public Bench
    if (i % 2 === 0) {
      const seat = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.16, 0.65)), woodBenchMat);
      seat.position.set(fx - 2.2, 0.55, 10.8);
      const back = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.55, 0.14)), woodBenchMat);
      back.position.set(fx - 2.2, 0.9, 11.1);
      group.add(seat, back);
    }

    // Covered Drain Grate & Round Iron Manhole
    const drain = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.08, 0.6)), drainMat);
    drain.position.set(fx + 6.5, 0.06, 9.2);
    const manhole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 12)), darkMat);
    manhole.position.set(fx + 9.2, 0.11, 3.2);
    group.add(drain, manhole);
  }

  // Traffic Signals (Red/Yellow/Green) + Zebra Crossings + Speed Breakers + Milestone Marker + Street Name Board + Bus Stop Shelter
  const sigRedMat = getEcoMat(matPool, track, 0xef4444, 0.5, 0.05, undefined, 0xef4444, 0.9);
  const sigYelMat = getEcoMat(matPool, track, 0xfacc15, 0.5, 0.05, undefined, 0xfacc15, 0.8);
  const sigGrnMat = getEcoMat(matPool, track, 0x22c55e, 0.5, 0.05, undefined, 0x22c55e, 0.9);
  for (const sx of [centerX - 18, centerX + 18]) {
    const tPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 6.2, 8)), darkMat);
    tPole.position.set(sx, 3.1, 9.8);
    const box = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 1.8, 0.5)), darkMat);
    box.position.set(sx, 5.8, 9.8);
    const red = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 8)), sigRedMat);
    red.position.set(sx, 6.3, 9.52);
    const yel = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 8)), sigYelMat);
    yel.position.set(sx, 5.8, 9.52);
    const grn = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 8)), sigGrnMat);
    grn.position.set(sx, 5.3, 9.52);
    group.add(tPole, box, red, yel, grn);

    // Zebra Crossing stripes on highway
    for (let z = -6; z <= 6; z += 1.8) {
      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.05, 0.85)), whiteMat);
      stripe.position.set(sx, 0.12, z);
      group.add(stripe);
    }

    // Yellow-black Speed Breaker hump
    const hump = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.14, 15.2)), yellowMat);
    hump.position.set(sx + 6.5, 0.13, 0);
    group.add(hump);
  }

  // Milestone marker (Indian yellow/white km stone!)
  const mileBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.9, 0.45)), whiteMat);
  mileBase.position.set(centerX - 38, 0.45, -10.2);
  const mileTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 0.45, 0.46)), yellowMat);
  mileTop.position.set(centerX - 38, 1.12, -10.2);
  const mileSign = makeTextPlaque(activeHubName.slice(0, 12).toUpperCase(), '0 KM · NH-44', '#facc15', '#0f172a', '#0f172a', 1.5, 0.72, track);
  mileSign.position.set(centerX - 38, 1.8, -10.0);
  group.add(mileBase, mileTop, mileSign);

  // Street Name Board
  const stPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 3.2, 6)), darkMat);
  stPole.position.set(centerX + 34, 1.6, -10.2);
  const stBoard = makeTextPlaque(`${activeHubName} Main Rd`, `${state.name} · Ward 1`, '#15803d', '#f8fafc', '#f8fafc', 3.4, 1.05, track);
  stBoard.position.set(centerX + 34, 3.2, -10.1);
  group.add(stPole, stBoard);

  // Bus Stop Shelter
  const shelterRoof = new THREE.Mesh(track(new THREE.BoxGeometry(6.6, 0.25, 2.8)), track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })));
  shelterRoof.position.set(centerX - 28, 3.2, -11.4);
  const shelterBack = new THREE.Mesh(track(new THREE.BoxGeometry(6.4, 2.6, 0.16)), track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.2, metalness: 0.4, transparent: true, opacity: 0.6 })));
  shelterBack.position.set(centerX - 28, 1.8, -12.6);
  const shelterSign = makeTextPlaque('BUS STOP', 'City & Sawari', '#0284c7', '#f8fafc', '#facc15', 3.2, 0.9, track);
  shelterSign.position.set(centerX - 28, 3.85, -10.1);
  group.add(shelterRoof, shelterBack, shelterSign);

  // Animated Garbage Collection Van & Street Sweeper!
  const garbageVan = makeGarbageVanMesh(track);
  garbageVan.position.set(centerX - 42, 0.06, 5.2);
  group.add(garbageVan);
  movingUnits.push({
    group: garbageVan,
    kind: 'garbage_van',
    baseX: centerX,
    baseZ: 5.2,
    span: 78,
    axis: 'x',
    speed: 0.16,
    phase: 0.2,
  });

  const sweeper = makeCulturalPersonMesh(state, 4, track);
  const broom = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.12, 1.5, 6)), track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })));
  broom.position.set(0.32, 0.65, 0.35);
  broom.rotation.x = 0.5;
  sweeper.add(broom);
  sweeper.position.set(centerX + 8, 0.04, 10.6);
  group.add(sweeper);
  movingUnits.push({
    group: sweeper,
    kind: 'sweeper',
    baseX: centerX + 8,
    baseZ: 10.6,
    span: 14,
    axis: 'x',
    speed: 0.35,
    phase: 1.0,
  });
  addTalkPair(centerX - 10, 10.4, 'sanitation', 9);

  // Dedicated Neighborhood Hubs (Park, Playground & Local Places of Worship!)
  const hubOffsetX = isJammuKashmirHub ? 175 : 152;
  const parkHubs: Array<{ name: string; sub: string; x: number; z: number; w: number; d: number; h: number; wall: number; acc: number; roof: number; extra: Parameters<typeof makeLabeledInstitution>[8]; talk?: DialogueTopic }> = [
    { name: 'Neighborhood Park', sub: 'Lawn & Fountain', x: centerX + hubOffsetX, z: 22, w: 12, d: 10, h: 3, wall: 0x22c55e, acc: 0x0ea5e9, roof: 0x15803d, extra: 'park' },
    { name: 'Kids Playground', sub: 'Slide & Swings', x: centerX + hubOffsetX + 16, z: 22, w: 12, d: 10, h: 3, wall: 0x22c55e, acc: 0xf97316, roof: 0xfacc15, extra: 'playground' },
    { name: 'Local Temple', sub: 'Mandir · Worship', x: centerX + hubOffsetX + 32, z: 22, w: 9, d: 8, h: 5.5, wall: 0xfef3c7, acc: 0xf97316, roof: 0xc2410c, extra: 'shrine', talk: 'worship' },
    { name: 'Local Mosque', sub: 'Masjid · Worship', x: centerX + hubOffsetX + 46, z: 22, w: 9, d: 8, h: 5.5, wall: 0xf8fafc, acc: 0x16a34a, roof: 0x0f766e, extra: 'shrine' },
    { name: 'Local Church', sub: 'Chapel · Worship', x: centerX + hubOffsetX + 60, z: 22, w: 9, d: 8, h: 6.2, wall: 0xf8fafc, acc: 0x2563eb, roof: 0x7f1d1d, extra: 'shrine' },
    { name: 'Local Gurudwara', sub: 'Sahib · Langar', x: centerX + hubOffsetX + 74, z: 22, w: 9, d: 8, h: 5.5, wall: 0xf8fafc, acc: 0xfacc15, roof: 0xd97706, extra: 'shrine' },
  ];
  parkHubs.forEach((b, i) => {
    const m = makeLabeledInstitution(b.name, b.sub, b.w, b.d, b.h, b.wall, b.acc, b.roof, b.extra, track, textures, matPool);
    m.position.set(b.x, 0, b.z);
    group.add(m);
    addCollider(boxes, b.x, b.z, b.w * 0.5, b.d * 0.5);
    if (b.talk) addTalkPair(b.x, b.z + 6.5, b.talk, 20 + i);
  });

  // =========================================================================
  // LAYER 2: LOCAL SERVICES & COMMUNITY INSTITUTIONS
  // (Admin, Primary Public Services, Local Commerce)
  // =========================================================================
  const localStartX = centerX + (isJammuKashmirHub ? 175 : 148);
  const localZ = 48;
  const localItems: Array<{ name: string; sub: string; wall: number; acc: number; roof: number; w: number; h: number; extra: Parameters<typeof makeLabeledInstitution>[8]; talk?: DialogueTopic }> = [
    { name: 'Ward Office', sub: 'Local Admin', wall: 0xe2e8f0, acc: 0x0284c7, roof: 0x334155, w: 9.5, h: 5.5, extra: 'generic', talk: 'admin' },
    { name: 'Panchayat Bhavan', sub: 'Village Council', wall: 0xfef3c7, acc: 0xd97706, roof: 0x92400e, w: 9.5, h: 5.5, extra: 'generic' },
    { name: 'Tax Collection Booth', sub: 'Municipal Counter', wall: 0xcbd5e1, acc: 0x0f766e, roof: 0x334155, w: 7.5, h: 4.5, extra: 'generic' },
    { name: 'Ration Shop (PDS)', sub: 'Fair Price Grain', wall: 0xfde68a, acc: 0x16a34a, roof: 0x78350f, w: 8.5, h: 4.5, extra: 'generic' },
    { name: 'Post Office', sub: 'India Post · Letterbox', wall: 0xfee2e2, acc: 0xdc2626, roof: 0x7f1d1d, w: 9.0, h: 5.5, extra: 'generic' },
    { name: 'Police Chowki', sub: 'Local Outpost 112', wall: 0xede9fe, acc: 0x1d4ed8, roof: 0x991b1b, w: 8.5, h: 5.0, extra: 'police' },
    { name: 'Fire Station', sub: 'Emergency 101', wall: 0xfecaca, acc: 0xdc2626, roof: 0x991b1b, w: 10.5, h: 6.2, extra: 'fire' },
    { name: 'Dispensary', sub: 'Primary Clinic', wall: 0xe0f2fe, acc: 0xef4444, roof: 0x0f766e, w: 9.0, h: 5.2, extra: 'generic', talk: 'health' },
    { name: 'Anganwadi Center', sub: 'Child & Mother Care', wall: 0xfce7f3, acc: 0xec4899, roof: 0x9d174d, w: 8.5, h: 4.6, extra: 'generic' },
    { name: 'Primary School', sub: 'Grades 1–5', wall: 0xfef08a, acc: 0x2563eb, roof: 0x78350f, w: 10.5, h: 5.8, extra: 'generic', talk: 'school' },
  ];
  localItems.forEach((it, idx) => {
    const x = localStartX + idx * 14.5;
    const m = makeLabeledInstitution(it.name, it.sub, it.w, 8.0, it.h, it.wall, it.acc, it.roof, it.extra, track, textures, matPool);
    m.position.set(x, 0, localZ);
    group.add(m);
    addCollider(boxes, x, localZ, it.w * 0.5, 4.0);
    if (idx === 4) {
      // Iconic red cylindrical India Post letterbox!
      const lbox = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.34, 1.35, 10)), track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })));
      lbox.position.set(x + 5.2, 0.68, localZ + 4.4);
      const lcap = new THREE.Mesh(track(new THREE.SphereGeometry(0.34, 10, 8)), track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })));
      lcap.position.set(x + 5.2, 1.36, localZ + 4.4);
      group.add(lbox, lcap);
    }
    if (it.talk) addTalkPair(x, localZ + 6.5, it.talk, 30 + idx);
  });

  // Local Commerce Row
  const commZ = 72;
  const commerceItems: Array<{ name: string; sub: string; wall: number; acc: number }> = [
    { name: 'Pharmacy', sub: 'Chemist 24x7', wall: 0xecfdf5, acc: 0x16a34a },
    { name: 'Fresh Bakery', sub: 'Bread & Cakes', wall: 0xfef3c7, acc: 0xb45309 },
    { name: 'Hardware Store', sub: 'Tools & Paint', wall: 0xe2e8f0, acc: 0xf97316 },
    { name: 'Stationery Shop', sub: 'Books & Pens', wall: 0xe0f2fe, acc: 0x0284c7 },
    { name: 'Beauty Parlor', sub: 'Hair & Salon', wall: 0xfce7f3, acc: 0xdb2777 },
    { name: 'Neighborhood Gym', sub: 'Fitness Studio', wall: 0x334155, acc: 0xef4444 },
    { name: 'Coaching Center', sub: 'JEE · NEET · Boards', wall: 0xede9fe, acc: 0x6366f1 },
    { name: 'Bank Branch & ATM', sub: 'Deposits & Cash', wall: 0xdbeafe, acc: 0x0f766e },
  ];
  commerceItems.forEach((it, idx) => {
    const x = localStartX + idx * 14.5;
    const m = makeLabeledInstitution(it.name, it.sub, 9.5, 7.6, 5.8, it.wall, it.acc, 0x334155, 'generic', track, textures, matPool);
    m.position.set(x, 0, commZ);
    group.add(m);
    addCollider(boxes, x, commZ, 4.8, 3.8);
  });

  // =========================================================================
  // LAYER 3: TOWN & DISTRICT INFRASTRUCTURE
  // (Transport Networks, Utilities & Supply Chains, District Institutions)
  // =========================================================================
  const infraZ = 104;
  const infraItems: Array<{ name: string; sub: string; w: number; d: number; h: number; wall: number; acc: number; roof: number; extra: Parameters<typeof makeLabeledInstitution>[8]; talk?: DialogueTopic; metroOnly?: boolean }> = [
    { name: 'Local Bus Depot', sub: 'City Fleet Yard', w: 13, d: 9, h: 5.5, wall: 0xe2e8f0, acc: 0xdc2626, roof: 0x334155, extra: 'bus_depot' },
    { name: 'Auto & Taxi Stand', sub: 'Prepaid Rides', w: 11, d: 8, h: 4.5, wall: 0xfef3c7, acc: 0x15803d, roof: 0xfacc15, extra: 'auto_stand', talk: 'transport' },
    { name: 'Metro Station', sub: 'City Rapid Rail', w: 12, d: 8, h: 5.5, wall: 0xf1f5f9, acc: 0x2563eb, roof: 0x1e293b, extra: 'metro', metroOnly: true },
    { name: 'Petrol Pump', sub: 'Fuel Station', w: 12, d: 8.5, h: 5.5, wall: 0xf8fafc, acc: 0xf97316, roof: 0x1e293b, extra: 'petrol' },
    { name: 'EV Charging Hub', sub: 'Fast DC Chargers', w: 11, d: 8, h: 5.5, wall: 0xecfdf5, acc: 0x16a34a, roof: 0x065f46, extra: 'ev' },
    { name: 'Water Treatment Plant', sub: 'Clean City Supply', w: 13, d: 9.5, h: 4.5, wall: 0xe2e8f0, acc: 0x0284c7, roof: 0x334155, extra: 'water_plant', talk: 'utility' },
    { name: 'Overhead Water Tank', sub: 'Municipal Reservoir', w: 9.5, d: 9.5, h: 16, wall: 0xf8fafc, acc: 0x0284c7, roof: 0x1e3a8a, extra: 'water_tank' },
    { name: 'Electrical Substation', sub: 'Transformers 132kV', w: 12, d: 9, h: 5.5, wall: 0x94a3b8, acc: 0xfacc15, roof: 0x475569, extra: 'substation' },
    { name: 'Cellular Tower', sub: '5G Telecom Mast', w: 6, d: 6, h: 24, wall: 0xf8fafc, acc: 0xdc2626, roof: 0xef4444, extra: 'tower' },
    { name: 'Wholesale Mandi', sub: 'Grain & Veg Yard', w: 14, d: 9.5, h: 6.0, wall: 0xfef3c7, acc: 0x16a34a, roof: 0x78350f, extra: 'generic' },
  ];
  infraItems
    .filter((it) => !it.metroOnly || state.hasMetro)
    .forEach((it, idx) => {
      const x = localStartX + idx * 16.5;
      const m = makeLabeledInstitution(it.name, it.sub, it.w, it.d, it.h, it.wall, it.acc, it.roof, it.extra, track, textures, matPool);
      m.position.set(x, 0, infraZ);
      group.add(m);
      addCollider(boxes, x, infraZ, it.w * 0.45, it.d * 0.45);
      if (it.talk) addTalkPair(x, infraZ + 7.2, it.talk, 45 + idx);
    });

  // District-Level Institutions
  const distZ = 140;
  const distItems: Array<{ name: string; sub: string; w: number; d: number; h: number; wall: number; acc: number; roof: number; extra: Parameters<typeof makeLabeledInstitution>[8]; talk?: DialogueTopic }> = [
    { name: 'Collector / DM Office', sub: 'District HQ', w: 14, d: 10, h: 8.5, wall: 0xfef3c7, acc: 0xd97706, roof: 0x78350f, extra: 'court', talk: 'court' },
    { name: 'District Court', sub: 'Judicial Complex', w: 14, d: 10, h: 9.0, wall: 0xf8fafc, acc: 0x475569, roof: 0x1e293b, extra: 'court' },
    { name: 'General Hospital', sub: 'Emergency & ICU', w: 14, d: 10, h: 10.5, wall: 0xecfeff, acc: 0xef4444, roof: 0x0f766e, extra: 'generic' },
    { name: 'District College', sub: 'Arts & Science', w: 14, d: 10, h: 8.5, wall: 0xede9fe, acc: 0x6366f1, roof: 0x312e81, extra: 'generic' },
    { name: 'Sports Stadium', sub: 'District Arena', w: 18, d: 18, h: 6.5, wall: 0xe2e8f0, acc: 0x0284c7, roof: 0x15803d, extra: 'stadium' },
    { name: 'Cinema Hall', sub: 'Multiplex Screens', w: 13, d: 10, h: 8.2, wall: 0x1e1b4b, acc: 0xec4899, roof: 0x0f172a, extra: 'cinema' },
    { name: 'Shopping Mall', sub: 'Grand Atrium Plaza', w: 15, d: 11, h: 11.5, wall: 0xf8fafc, acc: 0xf59e0b, roof: 0x0284c7, extra: 'mall', talk: 'mall' },
  ];
  distItems.forEach((it, idx) => {
    const x = localStartX + idx * 20;
    const m = makeLabeledInstitution(it.name, it.sub, it.w, it.d, it.h, it.wall, it.acc, it.roof, it.extra, track, textures, matPool);
    m.position.set(x, 0, distZ);
    group.add(m);
    addCollider(boxes, x, distZ, it.w * 0.45, it.d * 0.45);
    if (it.talk) addTalkPair(x, distZ + 8.5, it.talk, 60 + idx);
  });

  // =========================================================================
  // LAYER 4: COMMERCIAL, INDUSTRIAL & ECONOMIC ECOSYSTEM
  // (Primary Sector, Secondary Sector & Tertiary Sector)
  // =========================================================================
  const ecoBaseX = centerX + (ecoBaseOffsetX !== undefined ? ecoBaseOffsetX : isJammuKashmirHub ? -310 : 148);
  const primaryZ = 212;
  const primaryItems: Array<{ name: string; sub: string; extra: Parameters<typeof makeLabeledInstitution>[8]; wall: number; acc: number }> = [
    { name: 'Crop Farm', sub: 'Wheat & Rice Fields', extra: 'farm', wall: 0x65a30d, acc: 0xeab308 },
    { name: 'Fruit Orchard', sub: state.fruits[0] || 'Seasonal Trees', extra: 'orchard', wall: 0x16a34a, acc: 0xef4444 },
    { name: 'Dairy Farm', sub: 'Fresh Milk Shed', extra: 'dairy', wall: 0xf8fafc, acc: 0x0284c7 },
    { name: 'Poultry Farm', sub: 'Eggs & Coop Unit', extra: 'poultry', wall: 0xfef3c7, acc: 0xd97706 },
    { name: 'Fishery Pond', sub: 'Aquaculture Pier', extra: 'fishery', wall: 0x0ea5e9, acc: 0x0284c7 },
    { name: 'Mineral Mine', sub: 'Extraction Shaft', extra: 'mine', wall: 0x57534e, acc: 0xf59e0b },
    { name: 'Stone Quarry', sub: 'Terraced Rock Pit', extra: 'quarry', wall: 0x78716c, acc: 0x475569 },
    { name: 'Logging Site', sub: 'Timber Yard', extra: 'logging', wall: 0x78350f, acc: 0x15803d },
  ];
  primaryItems.forEach((it, idx) => {
    const x = ecoBaseX + idx * 17.5;
    const m = makeLabeledInstitution(it.name, it.sub, 12.5, 9.5, 5.2, it.wall, it.acc, 0x334155, it.extra, track, textures, matPool);
    m.position.set(x, 0, primaryZ);
    group.add(m);
    addCollider(boxes, x, primaryZ, 5.8, 4.4);
  });
  addTalkPair(ecoBaseX + 26, primaryZ + 7.5, 'farm', 75);

  const secondaryZ = 244;
  const secondaryItems: Array<{ name: string; sub: string; extra: Parameters<typeof makeLabeledInstitution>[8]; wall: number; acc: number }> = [
    { name: 'Small Workshop', sub: 'Fabrication & Lathe', extra: 'generic', wall: 0xcbd5e1, acc: 0xf97316 },
    { name: 'Textile Mill', sub: 'Looms & Garments', extra: 'factory', wall: 0xf1f5f9, acc: 0x0ea5e9 },
    { name: 'Food Processing Unit', sub: 'Packaging Plant', extra: 'factory', wall: 0xfef3c7, acc: 0x16a34a },
    { name: 'Brick Kiln', sub: 'Clay Firing Chimney', extra: 'kiln', wall: 0xb45309, acc: 0x991b1b },
    { name: 'Pharma Plant', sub: 'Medicine Mfg', extra: 'factory', wall: 0xe0f2fe, acc: 0x0284c7 },
    { name: 'Heavy Factory', sub: 'Machinery & Steel', extra: 'factory', wall: 0x64748b, acc: 0xfacc15 },
  ];
  secondaryItems.forEach((it, idx) => {
    const x = ecoBaseX + idx * 20;
    const m = makeLabeledInstitution(it.name, it.sub, 14, 10, 7.2, it.wall, it.acc, 0x1e293b, it.extra, track, textures, matPool);
    m.position.set(x, 0, secondaryZ);
    group.add(m);
    addCollider(boxes, x, secondaryZ, 6.8, 4.8);
  });
  addTalkPair(ecoBaseX + 38, secondaryZ + 8.0, 'factory', 88);

  const tertiaryZ = 278;
  const tertiaryItems: Array<{ name: string; sub: string; extra: Parameters<typeof makeLabeledInstitution>[8]; wall: number; acc: number; h: number }> = [
    { name: 'Corporate Office', sub: 'Business Tower', extra: 'generic', wall: 0xdbeafe, acc: 0x1d4ed8, h: 14 },
    { name: 'IT Park Campus', sub: 'Tech & Software', extra: 'mall', wall: 0xe0f2fe, acc: 0x06b6d4, h: 15 },
    { name: 'Grand Hotel', sub: 'Hospitality Suites', extra: 'mall', wall: 0xfef3c7, acc: 0xd97706, h: 12 },
    { name: 'Logistics Warehouse', sub: 'Cargo & Dispatch', extra: 'generic', wall: 0xcbd5e1, acc: 0xf59e0b, h: 7 },
    { name: 'Cold Storage', sub: 'Chilled Supply Chain', extra: 'generic', wall: 0xf1f5f9, acc: 0x0284c7, h: 7.5 },
    { name: 'Insurance Agency', sub: 'Policy & Claims', extra: 'generic', wall: 0xf1f5f9, acc: 0x0f766e, h: 8.5 },
    { name: 'Stock Exchange', sub: 'Sensex & Nifty Hub', extra: 'stock_exchange', wall: 0xf8fafc, acc: 0xfacc15, h: 10.5 },
  ];
  tertiaryItems.forEach((it, idx) => {
    const x = ecoBaseX + idx * 19;
    const m = makeLabeledInstitution(it.name, it.sub, 13.5, 10, it.h, it.wall, it.acc, 0x0f172a, it.extra, track, textures, matPool);
    m.position.set(x, 0, tertiaryZ);
    group.add(m);
    addCollider(boxes, x, tertiaryZ, 6.6, 4.8);
  });
  addTalkPair(ecoBaseX + 52, tertiaryZ + 8.2, 'office', 102);

  const skipEveryday = new Set<THREE.Object3D>();
  for (const u of movingUnits) {
    u.group.userData.noMerge = true;
    skipEveryday.add(u.group);
  }
  const mergedGeos = mergeStaticByMaterial(group, {
    sectorSize: 160,
    skipRoots: skipEveryday,
    shadowRadiusThreshold: 999,
    namePrefix: `eco_${scopeId}`,
  });
  for (const geo of mergedGeos) track(geo);

  return { group, boxes, dialoguePairs, movingUnits };
}

/**
 * Compact, high-detail Indian neighborhood ecosystem mounted inside EVERY district & named place across all 36 States/UTs
 * (plus J&K's towns: Gulmarg Pass, Tangmarg, Pahalgam, Ramban, Udhampur, Tawi Riverfront & Katra).
 */
export function buildDistrictPlaceLayer(
  centerX: number,
  baseZ: number,
  state: IndianStateDef,
  districtName: string,
  placeName: string,
  scopeId: string,
  track: TrackFn,
  textures: GameTextures,
  seed: number,
  compact = false,
): BuiltEcosystemLayer {
  const group = new THREE.Group();
  const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const dialoguePairs: AmbientDialoguePair[] = [];
  const movingUnits: MovingMicroUnit[] = [];
  const matPool: EcoMatPool = new Map();

  const darkMat = getEcoMat(matPool, track, 0x1e293b, 0.52);
  const whiteMat = getEcoMat(matPool, track, 0xf8fafc, 0.6);
  const yellowMat = getEcoMat(matPool, track, 0xfacc15, 0.5);
  const greenBinMat = getEcoMat(matPool, track, 0x16a34a, 0.55);
  const blueBinMat = getEcoMat(matPool, track, 0x0284c7, 0.55);
  const woodMat = getEcoMat(matPool, track, 0x78350f, 0.85);

  const addTalkPair = (x: number, z: number, topic: DialogueTopic, pairSeed: number) => {
    const pA = makeCulturalPersonMesh(state, pairSeed, track);
    const pB = makeCulturalPersonMesh(state, pairSeed + 1, track);
    pA.position.set(x - 0.8, 0.04, z);
    pA.rotation.y = Math.PI * 0.45;
    pB.position.set(x + 0.8, 0.04, z);
    pB.rotation.y = -Math.PI * 0.45;
    const bubble = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.22, 8, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75 })),
    );
    bubble.position.set(x, 2.34, z);
    group.add(pA, pB, bubble);
    dialoguePairs.push(
      makeDialoguePairForState(
        `${state.id}_${scopeId}_talk_${topic}_${pairSeed}`,
        x,
        z,
        topic,
        state,
        pairSeed,
        districtName,
        placeName,
      ),
    );
  };

  // Street Name Board + Milestone Marker
  const stPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 6)), darkMat);
  stPole.position.set(centerX - 10, 1.5, baseZ - 4.8);
  const stBoard = makeTextPlaque(
    placeName.slice(0, 22),
    `${districtName} · ${state.name.slice(0, 14)}`,
    '#15803d',
    '#f8fafc',
    '#facc15',
    3.4,
    1.0,
    track,
  );
  stBoard.position.set(centerX - 10, 3.05, baseZ - 4.7);
  group.add(stPole, stBoard);

  if (!compact) {
    const mileBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.8, 0.4)), whiteMat);
    mileBase.position.set(centerX + 12, 0.4, baseZ - 4.8);
    const mileTop = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 0.4, 0.42)), yellowMat);
    mileTop.position.set(centerX + 12, 1.0, baseZ - 4.8);
    const mileSign = makeTextPlaque(districtName.slice(0, 12).toUpperCase(), 'LOCAL KM', '#facc15', '#0f172a', '#0f172a', 1.4, 0.65, track);
    mileSign.position.set(centerX + 12, 1.65, baseZ - 4.6);
    group.add(mileBase, mileTop, mileSign);
  }

  // Streetlight + Wet/Dry Dustbins + Bench + Drain Grate + Manhole
  const lampCount = compact ? 1 : 2;
  for (let i = 0; i < lampCount; i++) {
    const lx = centerX + (compact ? 0 : i === 0 ? -15 : 15);
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.12, 6.4, 6)), darkMat);
    pole.position.set(lx, 3.2, baseZ - 5.2);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.12, 1.5)), darkMat);
    arm.position.set(lx, 6.3, baseZ - 4.5);
    const lamp = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.55, 0.16, 0.3)),
      track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfde047, emissiveIntensity: 0.82 })),
    );
    lamp.position.set(lx, 6.2, baseZ - 3.8);
    group.add(pole, arm, lamp);
  }

  const gBin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.24, 0.82, 8)), greenBinMat);
  gBin.position.set(centerX - 3.2, 0.41, baseZ - 4.2);
  const bBin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.24, 0.82, 8)), blueBinMat);
  bBin.position.set(centerX - 2.4, 0.41, baseZ - 4.2);
  const benchSeat = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.15, 0.6)), woodMat);
  benchSeat.position.set(centerX + 3.2, 0.52, baseZ - 4.2);
  const benchBack = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.5, 0.12)), woodMat);
  benchBack.position.set(centerX + 3.2, 0.85, baseZ - 4.45);
  const drain = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.08, 0.5)), track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })));
  drain.position.set(centerX + 6.5, 0.06, baseZ - 3.5);
  const manhole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.5, 0.5, 0.08, 10)), darkMat);
  manhole.position.set(centerX - 6.5, 0.08, baseZ - 2.6);
  group.add(gBin, bBin, benchSeat, benchBack, drain, manhole);

  // Micro-Businesses: Sabzi Mandi Cart, Chai Tapri, Kirana Store + Water ATM
  const microList: Array<{
    name: string;
    sub: string;
    dx: number;
    dz: number;
    body: number;
    awn: number;
    w: number;
    d: number;
    h: number;
    kind: 'cart' | 'kiosk' | 'shop';
  }> = compact
    ? [
        { name: 'Sabzi Cart', sub: state.fruits[0] || 'Fresh Veg', dx: -6.5, dz: 0, body: 0x78350f, awn: 0x16a34a, w: 3.1, d: 1.9, h: 2.6, kind: 'cart' },
        { name: 'Chai Tapri', sub: 'Tea & Snacks', dx: 0, dz: 0, body: 0xd97706, awn: 0xf59e0b, w: 3.3, d: 2.2, h: 2.8, kind: 'kiosk' },
        { name: 'Kirana & ATM', sub: 'Daily Grocery', dx: 6.8, dz: 0, body: 0xfef3c7, awn: 0xea580c, w: 3.9, d: 2.8, h: 3.2, kind: 'shop' },
      ]
    : [
        { name: 'Sabzi Mandi Cart', sub: state.fruits[0] || 'Fresh Veg', dx: -17, dz: 0, body: 0x78350f, awn: 0x16a34a, w: 3.2, d: 1.9, h: 2.6, kind: 'cart' },
        { name: 'Chai Tapri', sub: 'Tea & Snacks', dx: -10.5, dz: 0, body: 0xd97706, awn: 0xf59e0b, w: 3.3, d: 2.2, h: 2.8, kind: 'kiosk' },
        { name: 'Tailor & Barber', sub: 'Local Services', dx: -3.5, dz: 0, body: 0xe2e8f0, awn: 0x2563eb, w: 3.6, d: 2.6, h: 3.2, kind: 'shop' },
        { name: 'Mobile & Cobbler', sub: 'Repair Booth', dx: 3.5, dz: 0, body: 0xcbd5e1, awn: 0x0ea5e9, w: 3.2, d: 2.3, h: 2.8, kind: 'kiosk' },
        { name: 'Kirana Store', sub: 'Grocery & Milk', dx: 10.5, dz: 0, body: 0xfef3c7, awn: 0xea580c, w: 4.0, d: 2.9, h: 3.3, kind: 'shop' },
        { name: 'Water ATM', sub: 'RO Cool Water', dx: 17.2, dz: 0, body: 0xe0f2fe, awn: 0x0284c7, w: 2.6, d: 2.1, h: 2.8, kind: 'kiosk' },
      ];

  microList.forEach((sp) => {
    const stall = makeMicroStall(sp.name, sp.sub, sp.body, sp.awn, sp.w, sp.d, sp.h, sp.kind, track, textures, matPool);
    stall.position.set(centerX + sp.dx, 0, baseZ + sp.dz);
    stall.rotation.y = Math.PI;
    group.add(stall);
    addCollider(boxes, centerX + sp.dx, baseZ + sp.dz, sp.w * 0.5, sp.d * 0.5);
  });

  // Rotating Local Worship Shrine (Temple / Mosque / Church / Gurudwara)
  const shrineTypes: Array<{ name: string; sub: string; wall: number; acc: number; roof: number }> = [
    { name: 'Local Temple', sub: 'Mandir · Worship', wall: 0xfef3c7, acc: 0xf97316, roof: 0xc2410c },
    { name: 'Local Mosque', sub: 'Masjid · Worship', wall: 0xf8fafc, acc: 0x16a34a, roof: 0x0f766e },
    { name: 'Local Church', sub: 'Chapel · Worship', wall: 0xf8fafc, acc: 0x2563eb, roof: 0x7f1d1d },
    { name: 'Local Gurudwara', sub: 'Sahib · Langar', wall: 0xf8fafc, acc: 0xfacc15, roof: 0xd97706 },
  ];
  const shrineSpec = shrineTypes[seed % shrineTypes.length];

  // Rotating Local Services & Economic Nodes
  const servicePool: Array<{
    name: string;
    sub: string;
    wall: number;
    acc: number;
    roof: number;
    extra: Parameters<typeof makeLabeledInstitution>[8];
  }> = [
    { name: 'Panchayat Bhavan', sub: 'Ward / Ration Office', wall: 0xfef3c7, acc: 0xd97706, roof: 0x92400e, extra: 'generic' },
    { name: 'Post Office', sub: 'India Post · Letterbox', wall: 0xfee2e2, acc: 0xdc2626, roof: 0x7f1d1d, extra: 'generic' },
    { name: 'Police Chowki', sub: 'Outpost 112', wall: 0xede9fe, acc: 0x1d4ed8, roof: 0x991b1b, extra: 'police' },
    { name: 'Dispensary', sub: 'Clinic & Anganwadi', wall: 0xe0f2fe, acc: 0xef4444, roof: 0x0f766e, extra: 'generic' },
    { name: 'Primary School', sub: 'Grades 1–5', wall: 0xfef08a, acc: 0x2563eb, roof: 0x78350f, extra: 'generic' },
    { name: 'Bank & Pharmacy', sub: 'ATM · Chemist', wall: 0xdbeafe, acc: 0x0f766e, roof: 0x334155, extra: 'generic' },
  ];

  const ecoPool: Array<{
    name: string;
    sub: string;
    wall: number;
    acc: number;
    extra: Parameters<typeof makeLabeledInstitution>[8];
  }> = [
    { name: 'Local Farm', sub: 'Crops & Produce', wall: 0x65a30d, acc: 0xeab308, extra: 'farm' },
    { name: 'Fruit Orchard', sub: state.fruits[0] || 'Seasonal', wall: 0x16a34a, acc: 0xef4444, extra: 'orchard' },
    { name: 'Dairy Unit', sub: 'Fresh Milk', wall: 0xf8fafc, acc: 0x0284c7, extra: 'dairy' },
    { name: 'Small Workshop', sub: 'Repair & Craft', wall: 0xcbd5e1, acc: 0xf97316, extra: 'generic' },
    { name: 'Textile Mill', sub: 'Weaving & Loom', wall: 0xf1f5f9, acc: 0x0ea5e9, extra: 'factory' },
    { name: 'Auto & EV Point', sub: 'Local Rides', wall: 0xfef3c7, acc: 0x15803d, extra: 'auto_stand' },
  ];

  if (compact) {
    // 1 Shrine + 1 Local Service + 1 Economic Node neatly behind the stalls
    const svc = servicePool[seed % servicePool.length];
    const svcMesh = makeLabeledInstitution(svc.name, svc.sub, 7.6, 5.8, 4.4, svc.wall, svc.acc, svc.roof, svc.extra, track, textures, matPool);
    svcMesh.position.set(centerX - 8.5, 0, baseZ + 9.2);
    svcMesh.rotation.y = Math.PI;
    group.add(svcMesh);
    addCollider(boxes, centerX - 8.5, baseZ + 9.2, 3.8, 2.9);

    if (svc.name === 'Post Office') {
      const lbox = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.3, 1.25, 8)), getEcoMat(matPool, track, 0xdc2626, 0.35));
      lbox.position.set(centerX - 4.0, 0.63, baseZ + 6.0);
      group.add(lbox);
    }

    const shrMesh = makeLabeledInstitution(shrineSpec.name, shrineSpec.sub, 7.2, 6.0, 4.8, shrineSpec.wall, shrineSpec.acc, shrineSpec.roof, 'shrine', track, textures, matPool);
    shrMesh.position.set(centerX + 0.5, 0, baseZ + 9.2);
    shrMesh.rotation.y = Math.PI;
    group.add(shrMesh);
    addCollider(boxes, centerX + 0.5, baseZ + 9.2, 3.6, 3.0);

    const eco = ecoPool[(seed + 1) % ecoPool.length];
    const ecoMesh = makeLabeledInstitution(eco.name, eco.sub, 8.2, 6.0, 4.2, eco.wall, eco.acc, 0x334155, eco.extra, track, textures, matPool);
    ecoMesh.position.set(centerX + 9.8, 0, baseZ + 9.2);
    ecoMesh.rotation.y = Math.PI;
    group.add(ecoMesh);
    addCollider(boxes, centerX + 9.8, baseZ + 9.2, 4.1, 3.0);

    // 1 animated Street Sweeper + 1 live audible NPC-to-NPC talking pair!
    const sweeper = makeCulturalPersonMesh(state, seed + 2, track);
    const broom = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.11, 1.4, 6)), woodMat);
    broom.position.set(0.3, 0.62, 0.32);
    broom.rotation.x = 0.5;
    sweeper.add(broom);
    sweeper.position.set(centerX, 0.04, baseZ - 3.0);
    group.add(sweeper);
    movingUnits.push({
      group: sweeper,
      kind: 'sweeper',
      baseX: centerX,
      baseZ: baseZ - 3.0,
      span: 6.5,
      axis: 'x',
      speed: 0.42,
      phase: seed * 0.7,
    });

    const topics: DialogueTopic[] = ['chai', 'mandi', 'worship', 'sanitation', 'admin', 'farm'];
    addTalkPair(centerX + 0.5, baseZ - 2.6, topics[seed % topics.length], seed + 3);
  } else {
    // Full district hub row: Bus Stop Shelter + Services (Panchayat, Post Office, Police Chowki, Dispensary, Primary School, Bank) + Utility Tower/Tank + Shrine + Economic Node + Garbage Van & Sweeper!
    const shelterRoof = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.22, 2.4)), track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 })));
    shelterRoof.position.set(centerX - 18, 2.9, baseZ - 5.2);
    const shelterSign = makeTextPlaque('BUS STOP', districtName.slice(0, 14), '#0284c7', '#f8fafc', '#facc15', 2.8, 0.8, track);
    shelterSign.position.set(centerX - 18, 3.55, baseZ - 4.0);
    group.add(shelterRoof, shelterSign);

    const rowZ = baseZ + 11.5;
    const rowItems = [
      servicePool[0],
      servicePool[1],
      servicePool[2],
      servicePool[3],
      servicePool[4],
      { name: shrineSpec.name, sub: shrineSpec.sub, wall: shrineSpec.wall, acc: shrineSpec.acc, roof: shrineSpec.roof, extra: 'shrine' as const },
    ];
    rowItems.forEach((it, idx) => {
      const rx = centerX - 25 + idx * 10;
      const m = makeLabeledInstitution(it.name, it.sub, 8.2, 6.4, 4.8, it.wall, it.acc, it.roof, it.extra, track, textures, matPool);
      m.position.set(rx, 0, rowZ);
      m.rotation.y = Math.PI;
      group.add(m);
      addCollider(boxes, rx, rowZ, 4.1, 3.2);
      if (it.name === 'Post Office') {
        const lbox = new THREE.Mesh(track(new THREE.CylinderGeometry(0.3, 0.32, 1.3, 8)), getEcoMat(matPool, track, 0xdc2626, 0.35));
        lbox.position.set(rx + 4.4, 0.65, rowZ - 3.4);
        group.add(lbox);
      }
    });

    // Utility & Economic node on outer flanks
    const eco = ecoPool[seed % ecoPool.length];
    const ecoMesh = makeLabeledInstitution(eco.name, eco.sub, 9.6, 7.2, 4.8, eco.wall, eco.acc, 0x334155, eco.extra, track, textures, matPool);
    ecoMesh.position.set(centerX + 24, 0, baseZ + 0.5);
    ecoMesh.rotation.y = Math.PI;
    group.add(ecoMesh);
    addCollider(boxes, centerX + 24, baseZ + 0.5, 4.6, 3.5);

    const utilTank = makeLabeledInstitution(
      seed % 2 === 0 ? 'Water Tank' : '5G Telecom Tower',
      districtName.slice(0, 14),
      6.4,
      6.4,
      14,
      0xf8fafc,
      seed % 2 === 0 ? 0x0284c7 : 0xdc2626,
      0x1e3a8a,
      seed % 2 === 0 ? 'water_tank' : 'tower',
      track,
      textures,
      matPool,
    );
    utilTank.position.set(centerX - 24, 0, baseZ + 0.5);
    group.add(utilTank);
    addCollider(boxes, centerX - 24, baseZ + 0.5, 3.0, 3.0);

    // Animated Swachh Garbage Van + Street Sweeper!
    const garbageVan = makeGarbageVanMesh(track);
    garbageVan.position.set(centerX, 0.06, baseZ - 6.8);
    group.add(garbageVan);
    movingUnits.push({
      group: garbageVan,
      kind: 'garbage_van',
      baseX: centerX,
      baseZ: baseZ - 6.8,
      span: 18,
      axis: 'x',
      speed: 0.28,
      phase: seed * 0.5,
    });

    const sweeper = makeCulturalPersonMesh(state, seed + 4, track);
    const broom = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.11, 1.4, 6)), woodMat);
    broom.position.set(0.3, 0.62, 0.32);
    broom.rotation.x = 0.5;
    sweeper.add(broom);
    sweeper.position.set(centerX + 5, 0.04, baseZ - 3.2);
    group.add(sweeper);
    movingUnits.push({
      group: sweeper,
      kind: 'sweeper',
      baseX: centerX + 5,
      baseZ: baseZ - 3.2,
      span: 10,
      axis: 'x',
      speed: 0.38,
      phase: seed * 0.9,
    });

    // 2 live audible NPC-to-NPC talking pairs per district hub!
    const topicPool: DialogueTopic[] = ['chai', 'mandi', 'sanitation', 'admin', 'health', 'school', 'transport', 'utility', 'farm', 'factory', 'worship'];
    addTalkPair(centerX - 10.5, baseZ - 2.6, topicPool[seed % topicPool.length], seed + 1);
    addTalkPair(centerX + 10.5, baseZ - 2.6, topicPool[(seed + 4) % topicPool.length], seed + 5);
  }

  const skipDist = new Set<THREE.Object3D>();
  for (const u of movingUnits) {
    u.group.userData.noMerge = true;
    skipDist.add(u.group);
  }
  const mergedDistGeos = mergeStaticByMaterial(group, {
    sectorSize: 160,
    skipRoots: skipDist,
    shadowRadiusThreshold: 999,
    namePrefix: `dist_${scopeId}`,
  });
  for (const geo of mergedDistGeos) track(geo);

  return { group, boxes, dialoguePairs, movingUnits };
}
