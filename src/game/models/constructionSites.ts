import * as THREE from 'three';
import { JAMMU_CITY_X } from '../cityLayout';
import { INDIAN_STATES } from '../indiaStates';
import { VehicleKind } from '../types';

export type MaterialKind = 'bricks' | 'sand' | 'stones';

export interface ConstructionMachineSpawn {
  id: string;
  kind: VehicleKind;
  x: number;
  z: number;
  yaw: number;
}

export interface ConstructionSiteDef {
  id: string;
  name: string;
  stateName: string;
  cityName: string;
  cx: number;
  cz: number;
  w: number;
  d: number;
  piles: Record<MaterialKind, { x: number; z: number }>;
  buildPad: { x: number; z: number; radius: number };
  machines: ConstructionMachineSpawn[];
}

export interface ConstructionProgressSave {
  bricks: number;
  sand: number;
  stones: number;
  stages: Record<string, number>;
}

const CONSTRUCTION_STORAGE_KEY = 'unruled_construction_v1';

export const STAGE_LABELS = [
  'Excavation & Rebar',
  'Stone & Sand Foundation',
  'Brick Walls & Framing',
  'Concrete Floor Slab',
  'Completed Building',
] as const;

export const STAGE_COST = { bricks: 4, sand: 4, stones: 4 } as const;

export function loadConstructionSave(): ConstructionProgressSave {
  try {
    const raw = window.localStorage.getItem(CONSTRUCTION_STORAGE_KEY);
    if (!raw) return { bricks: 0, sand: 0, stones: 0, stages: {} };
    const p = JSON.parse(raw) as Partial<ConstructionProgressSave>;
    return {
      bricks: typeof p.bricks === 'number' && Number.isFinite(p.bricks) ? Math.max(0, Math.floor(p.bricks)) : 0,
      sand: typeof p.sand === 'number' && Number.isFinite(p.sand) ? Math.max(0, Math.floor(p.sand)) : 0,
      stones: typeof p.stones === 'number' && Number.isFinite(p.stones) ? Math.max(0, Math.floor(p.stones)) : 0,
      stages: p.stages && typeof p.stages === 'object' ? { ...p.stages } : {},
    };
  } catch {
    return { bricks: 0, sand: 0, stones: 0, stages: {} };
  }
}

export function saveConstructionSave(data: ConstructionProgressSave): void {
  try {
    window.localStorage.setItem(CONSTRUCTION_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // ignore storage errors
  }
}

function getStateCenterX(stateId: string): number {
  const found = INDIAN_STATES.find((s) => s.id === stateId);
  return found ? found.centerX : 3440;
}

export function getConstructionSites(): ConstructionSiteDef[] {
  const raw: Array<{
    id: string;
    name: string;
    stateName: string;
    cityName: string;
    cx: number;
    cz: number;
    w: number;
    d: number;
    machines: Array<{ kind: VehicleKind; dx: number; dz: number; yaw: number }>;
  }> = [
    {
      id: 'jk_srinagar',
      name: 'Srinagar Civic Tower Site',
      stateName: 'Jammu & Kashmir',
      cityName: 'Srinagar',
      cx: 16,
      cz: 82,
      w: 36,
      d: 34,
      machines: [
        { kind: 'dump_truck', dx: -11, dz: -10, yaw: Math.PI / 2 },
        { kind: 'concrete_mixer', dx: 11, dz: -10, yaw: -Math.PI / 2 },
        { kind: 'road_roller', dx: -11, dz: 10, yaw: Math.PI / 2 },
        { kind: 'bulldozer', dx: 11, dz: 10, yaw: -Math.PI / 2 },
      ],
    },
    {
      id: 'jk_jammu',
      name: 'Jammu Ring Plaza Site',
      stateName: 'Jammu & Kashmir',
      cityName: 'Jammu',
      cx: JAMMU_CITY_X + 205,
      cz: 146,
      w: 44,
      d: 38,
      machines: [
        { kind: 'jcb', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'dump_truck', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'road_roller', dx: -14, dz: 11, yaw: Math.PI / 2 },
      ],
    },
    {
      id: 'ladakh_leh',
      name: 'Leh Solar Hub Site',
      stateName: 'Ladakh',
      cityName: 'Leh',
      cx: getStateCenterX('ladakh') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'jcb', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'bulldozer', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'dump_truck', dx: 14, dz: 11, yaw: -Math.PI / 2 },
      ],
    },
    {
      id: 'hp_shimla',
      name: 'Shimla Ridge Residences',
      stateName: 'Himachal Pradesh',
      cityName: 'Shimla',
      cx: getStateCenterX('hp') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'jcb', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'concrete_mixer', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'road_roller', dx: -14, dz: 11, yaw: Math.PI / 2 },
      ],
    },
    {
      id: 'punjab_amritsar',
      name: 'Amritsar Heritage Arcade',
      stateName: 'Punjab',
      cityName: 'Amritsar',
      cx: getStateCenterX('punjab') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'dump_truck', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'concrete_mixer', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'bulldozer', dx: 14, dz: 11, yaw: -Math.PI / 2 },
      ],
    },
    {
      id: 'delhi_new',
      name: 'New Delhi Metro Annex',
      stateName: 'Delhi NCR',
      cityName: 'New Delhi',
      cx: getStateCenterX('delhi') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'jcb', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'concrete_mixer', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'dump_truck', dx: -14, dz: 11, yaw: Math.PI / 2 },
        { kind: 'road_roller', dx: 14, dz: 11, yaw: -Math.PI / 2 },
      ],
    },
    {
      id: 'raj_jaipur',
      name: 'Jaipur Sandstone Villas',
      stateName: 'Rajasthan',
      cityName: 'Jaipur',
      cx: getStateCenterX('rajasthan') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'dump_truck', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'bulldozer', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'jcb', dx: -14, dz: 11, yaw: Math.PI / 2 },
      ],
    },
    {
      id: 'up_agra',
      name: 'Agra Yamuna Complex',
      stateName: 'Uttar Pradesh',
      cityName: 'Agra',
      cx: getStateCenterX('up') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'concrete_mixer', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'dump_truck', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'road_roller', dx: 14, dz: 11, yaw: -Math.PI / 2 },
      ],
    },
    {
      id: 'mh_mumbai',
      name: 'Mumbai Seaface Tower',
      stateName: 'Maharashtra',
      cityName: 'Mumbai',
      cx: getStateCenterX('maharashtra') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'jcb', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'concrete_mixer', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'bulldozer', dx: -14, dz: 11, yaw: Math.PI / 2 },
        { kind: 'dump_truck', dx: 14, dz: 11, yaw: -Math.PI / 2 },
      ],
    },
    {
      id: 'ka_blr',
      name: 'Bengaluru Tech Block',
      stateName: 'Karnataka',
      cityName: 'Bengaluru',
      cx: getStateCenterX('karnataka') + 215,
      cz: -96,
      w: 44,
      d: 38,
      machines: [
        { kind: 'jcb', dx: -14, dz: -11, yaw: Math.PI / 2 },
        { kind: 'road_roller', dx: 14, dz: -11, yaw: -Math.PI / 2 },
        { kind: 'concrete_mixer', dx: -14, dz: 11, yaw: Math.PI / 2 },
      ],
    },
  ];

  return raw.map((r) => ({
    id: r.id,
    name: r.name,
    stateName: r.stateName,
    cityName: r.cityName,
    cx: r.cx,
    cz: r.cz,
    w: r.w,
    d: r.d,
    piles: {
      bricks: { x: r.cx - 8.5, z: r.cz + r.d * 0.34 },
      sand: { x: r.cx, z: r.cz + r.d * 0.34 },
      stones: { x: r.cx + 8.5, z: r.cz + r.d * 0.34 },
    },
    buildPad: { x: r.cx, z: r.cz - 2.0, radius: 7.2 },
    machines: r.machines.map((m, i) => ({
      id: `constr_${r.id}_${m.kind}_${i}`,
      kind: m.kind,
      x: r.cx + m.dx,
      z: r.cz + m.dz,
      yaw: m.yaw,
    })),
  }));
}

export interface BuiltConstructionSitesSystem {
  group: THREE.Group;
  sites: ConstructionSiteDef[];
  obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  setSiteStage: (siteId: string, stage: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

function makeHazardStripeTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 32;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = '#18181b';
  for (let i = -32; i < 160; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 32);
    ctx.lineTo(i + 16, 32);
    ctx.lineTo(i + 32, 0);
    ctx.lineTo(i + 16, 0);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSiteSignTexture(title: string, stateName: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = '#111827';
  ctx.fillRect(10, 10, 492, 172);
  ctx.fillStyle = '#f59e0b';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('CONSTRUCTION SITE', 256, 56);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px sans-serif';
  ctx.fillText(title.slice(0, 26), 256, 108);
  ctx.fillStyle = '#93c5fd';
  ctx.font = '22px sans-serif';
  ctx.fillText(`${stateName} · Bricks · Sand · Stones`, 256, 152);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildConstructionSitesSystem(
  sites: ConstructionSiteDef[],
  initialStages: Record<string, number>,
): BuiltConstructionSitesSystem {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const obstacleBoxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const hazardTex = track(makeHazardStripeTexture());
  const gravelMat = track(new THREE.MeshStandardMaterial({ color: 0x7c7265, roughness: 0.96, metalness: 0.02 }));
  const concreteMat = track(new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.88 }));
  const darkConcreteMat = track(new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.92 }));
  const brickMat = track(new THREE.MeshStandardMaterial({ color: 0xb4432c, roughness: 0.86 }));
  const sandMat = track(new THREE.MeshStandardMaterial({ color: 0xd9b36c, roughness: 0.96 }));
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x707780, roughness: 0.92 }));
  const rebarMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3b34, roughness: 0.65, metalness: 0.72 }));
  const craneMat = track(new THREE.MeshStandardMaterial({ color: 0xf5b11a, roughness: 0.45, metalness: 0.45 }));
  const hazardMat = track(new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.65 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.72 }));
  const officeMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 }));
  const officeTrimMat = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 }));
  const coneMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.55 }));
  const plasterMat = track(new THREE.MeshStandardMaterial({ color: 0xf3ead8, roughness: 0.78 }));
  const roofMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.62, metalness: 0.3 }));
  const glassMat = track(new THREE.MeshPhysicalMaterial({ color: 0x7ab4da, roughness: 0.1, clearcoat: 1.0, transparent: true, opacity: 0.72 }));
  const padMat = track(new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.28, depthWrite: false }));
  const doneGlowMat = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.5 }));
  const vestMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75 }));
  const helmMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38 }));
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xc68b59, roughness: 0.75 }));
  const pantMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 }));
  const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.86 }));

  const craneJibs: THREE.Object3D[] = [];
  const stageGroupsMap = new Map<string, THREE.Group[]>();

  for (const s of sites) {
    const sg = new THREE.Group();
    sg.position.set(s.cx, 0, s.cz);

    // Compacted gravel/earth construction pad (slightly above terrain, clean below roads)
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(s.w, 0.12, s.d)), gravelMat);
    pad.position.y = 0.05;
    pad.receiveShadow = true;
    sg.add(pad);

    // Hazard striped perimeter barriers (leave front side open for vehicles to drive in)
    const hw = s.w * 0.5;
    const hd = s.d * 0.5;
    const rearBarrier = new THREE.Mesh(track(new THREE.BoxGeometry(s.w, 0.9, 0.28)), hazardMat);
    rearBarrier.position.set(0, 0.48, -hd + 0.3);
    const leftBarrier = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.9, s.d - 8)), hazardMat);
    leftBarrier.position.set(-hw + 0.3, 0.48, -2);
    const rightBarrier = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.9, s.d - 8)), hazardMat);
    rightBarrier.position.set(hw - 0.3, 0.48, -2);
    sg.add(rearBarrier, leftBarrier, rightBarrier);

    // Orange safety cones marking the wide front entry gate
    const coneGeo = track(new THREE.ConeGeometry(0.28, 0.72, 8));
    for (const cx of [-hw + 1.8, -5.5, 5.5, hw - 1.8]) {
      const cone = new THREE.Mesh(coneGeo, coneMat);
      cone.position.set(cx, 0.4, hd - 0.8);
      sg.add(cone);
    }

    // Site office porta-cabin in rear-left corner
    const officeX = -hw + 5.2;
    const officeZ = -hd + 3.8;
    const office = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 2.9, 3.6)), officeMat);
    office.position.set(officeX, 1.5, officeZ);
    office.castShadow = true;
    office.receiveShadow = true;
    const oTrim = new THREE.Mesh(track(new THREE.BoxGeometry(7.0, 0.35, 3.8)), officeTrimMat);
    oTrim.position.set(officeX, 2.95, officeZ);
    const oWin = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 1.1, 0.12)), glassMat);
    oWin.position.set(officeX - 0.8, 1.75, officeZ + 1.82);
    const oDoor = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 2.1, 0.12)), officeTrimMat);
    oDoor.position.set(officeX + 1.8, 1.1, officeZ + 1.82);
    sg.add(office, oTrim, oWin, oDoor);
    obstacleBoxes.push({
      minX: s.cx + officeX - 3.6,
      maxX: s.cx + officeX + 3.6,
      minZ: s.cz + officeZ - 2.0,
      maxZ: s.cz + officeZ + 2.0,
    });

    // Site signboard
    const signTex = track(makeSiteSignTexture(s.name, s.stateName));
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.2, 2.2, 0.18)),
      track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 })),
    );
    signBoard.position.set(hw - 6.5, 2.4, hd - 0.8);
    const postL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 6)), steelMat);
    postL.position.set(hw - 9.0, 1.3, hd - 0.8);
    const postR = postL.clone();
    postR.position.x = hw - 4.0;
    sg.add(signBoard, postL, postR);

    // Tall Yellow Tower Crane in rear-right corner with slowly rotating jib!
    const craneX = hw - 4.2;
    const craneZ = -hd + 4.4;
    const tower = new THREE.Mesh(track(new THREE.BoxGeometry(1.35, 20.5, 1.35)), craneMat);
    tower.position.set(craneX, 10.3, craneZ);
    tower.castShadow = true;
    const craneBase = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.9, 3.2)), darkConcreteMat);
    craneBase.position.set(craneX, 0.5, craneZ);
    const jibPivot = new THREE.Group();
    jibPivot.position.set(craneX, 20.6, craneZ);
    const jib = new THREE.Mesh(track(new THREE.BoxGeometry(19.0, 0.85, 0.85)), craneMat);
    jib.position.set(-5.2, 0.2, 0);
    const counterW = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 1.5, 1.6)), darkConcreteMat);
    counterW.position.set(4.6, 0.15, 0);
    const cab = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 1.7, 1.5)), glassMat);
    cab.position.set(-1.1, -0.5, 0.9);
    const cable = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 7.5, 6)), steelMat);
    cable.position.set(-11.8, -3.7, 0);
    const hook = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.65, 0.55)), craneMat);
    hook.position.set(-11.8, -7.5, 0);
    jibPivot.add(jib, counterW, cab, cable, hook);
    jibPivot.rotation.y = (s.cx * 0.13) % (Math.PI * 2);
    craneJibs.push(jibPivot);
    sg.add(craneBase, tower, jibPivot);

    // 3 Interactive Material Piles: Bricks, Sand, Stones!
    const pxB = s.piles.bricks.x - s.cx;
    const pzB = s.piles.bricks.z - s.cz;
    const pallet = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.18, 2.4)), woodMat);
    pallet.position.set(pxB, 0.18, pzB);
    sg.add(pallet);
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 3; col++) {
        const stack = new THREE.Mesh(track(new THREE.BoxGeometry(0.92, 0.52 + row * 0.05, 0.65)), brickMat);
        stack.position.set(pxB - 0.95 + col * 0.95, 0.5 + row * 0.48, pzB - 0.4 + (row % 2) * 0.35);
        stack.castShadow = true;
        sg.add(stack);
      }
    }

    const pxS = s.piles.sand.x - s.cx;
    const pzS = s.piles.sand.z - s.cz;
    const sandMound = new THREE.Mesh(track(new THREE.ConeGeometry(2.35, 1.85, 12)), sandMat);
    sandMound.position.set(pxS, 0.96, pzS);
    sandMound.scale.set(1.15, 0.95, 1.0);
    sandMound.castShadow = true;
    const shovelHandle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 1.6, 6)), woodMat);
    shovelHandle.position.set(pxS + 0.9, 1.3, pzS + 0.5);
    shovelHandle.rotation.z = -0.5;
    sg.add(sandMound, shovelHandle);

    const pxSt = s.piles.stones.x - s.cx;
    const pzSt = s.piles.stones.z - s.cz;
    const stoneBase = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.45, 0)), stoneMat);
    stoneBase.position.set(pxSt, 0.72, pzSt);
    stoneBase.scale.set(1.3, 0.68, 1.1);
    stoneBase.castShadow = true;
    sg.add(stoneBase);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const rock = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.55 + (i % 2) * 0.22, 0)), stoneMat);
      rock.position.set(pxSt + Math.cos(ang) * 1.15, 0.42, pzSt + Math.sin(ang) * 0.95);
      rock.rotation.set(i * 0.7, i * 1.1, 0);
      sg.add(rock);
    }

    // Build Zone Pad (glowing amber circle right around the rising structure)
    const bx = s.buildPad.x - s.cx;
    const bz = s.buildPad.z - s.cz;
    const zoneRing = new THREE.Mesh(track(new THREE.RingGeometry(s.buildPad.radius - 0.35, s.buildPad.radius, 28)), padMat);
    zoneRing.rotation.x = -Math.PI / 2;
    zoneRing.position.set(bx, 0.14, bz);
    sg.add(zoneRing);

    // Hard-hat construction worker NPC standing beside the site office
    const worker = new THREE.Group();
    worker.position.set(officeX + 4.4, 0.1, officeZ + 2.2);
    const wLegs = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.78, 0.28)), pantMat);
    wLegs.position.y = 0.39;
    const wTorso = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.62, 0.3)), vestMat);
    wTorso.position.y = 1.09;
    const wHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 10, 8)), skinMat);
    wHead.position.y = 1.58;
    const wHelm = new THREE.Mesh(track(new THREE.SphereGeometry(0.23, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), helmMat);
    wHelm.position.y = 1.62;
    worker.add(wLegs, wTorso, wHead, wHelm);
    sg.add(worker);

    // 5 Visual Stages (0..4) for the buildable building at the center of this site!
    const stageGroups: THREE.Group[] = [];

    // Stage 0: Dug pit, concrete footings, protruding steel rebar
    const st0 = new THREE.Group();
    const pit = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 0.18, 8.5)), darkConcreteMat);
    pit.position.set(bx, 0.08, bz);
    st0.add(pit);
    for (const [fx, fz] of [[-4.2, -3.2], [4.2, -3.2], [-4.2, 3.2], [4.2, 3.2]]) {
      const foot = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.55, 1.5)), concreteMat);
      foot.position.set(bx + fx, 0.32, bz + fz);
      st0.add(foot);
      for (const [rx, rz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) {
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.04, 2.2, 6)), rebarMat);
        bar.position.set(bx + fx + rx, 1.35, bz + fz + rz);
        st0.add(bar);
      }
    }
    stageGroups.push(st0);

    // Stage 1: Stone & sand concrete plinth foundation + reinforced columns
    const st1 = new THREE.Group();
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(10.8, 0.85, 8.8)), concreteMat);
    plinth.position.set(bx, 0.45, bz);
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    st1.add(plinth);
    for (const [fx, fz] of [[-4.8, -3.8], [0, -3.8], [4.8, -3.8], [-4.8, 3.8], [4.8, 3.8]]) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 3.6, 0.75)), concreteMat);
      col.position.set(bx + fx, 2.65, bz + fz);
      col.castShadow = true;
      st1.add(col);
    }
    stageGroups.push(st1);

    // Stage 2: Rising red-terracotta brick walls + steel scaffolding
    const st2 = new THREE.Group();
    const bPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(10.8, 0.85, 8.8)), concreteMat);
    bPlinth.position.set(bx, 0.45, bz);
    const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(10.4, 3.6, 0.48)), brickMat);
    backWall.position.set(bx, 2.65, bz - 4.0);
    const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 3.6, 8.2)), brickMat);
    leftWall.position.set(bx - 5.0, 2.65, bz);
    const rightWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.48, 3.6, 8.2)), brickMat);
    rightWall.position.set(bx + 5.0, 2.65, bz);
    const frontL = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 3.4, 0.48)), brickMat);
    frontL.position.set(bx - 3.3, 2.55, bz + 4.0);
    const frontR = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 3.4, 0.48)), brickMat);
    frontR.position.set(bx + 3.3, 2.55, bz + 4.0);
    // Wooden scaffolding plank
    const scaff = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 0.14, 0.85)), woodMat);
    scaff.position.set(bx, 3.4, bz + 4.75);
    st2.add(bPlinth, backWall, leftWall, rightWall, frontL, frontR, scaff);
    stageGroups.push(st2);

    // Stage 3: Poured concrete roof slab + second floor frame & shuttering
    const st3 = new THREE.Group();
    const baseBox = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 4.4, 8.6)), brickMat);
    baseBox.position.set(bx, 2.25, bz);
    baseBox.castShadow = true;
    const midSlab = new THREE.Mesh(track(new THREE.BoxGeometry(11.2, 0.45, 9.2)), concreteMat);
    midSlab.position.set(bx, 4.65, bz);
    const upperWallBack = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 2.8, 0.48)), brickMat);
    upperWallBack.position.set(bx, 6.25, bz - 3.9);
    const upperColL = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 3.4, 0.65)), concreteMat);
    upperColL.position.set(bx - 4.8, 6.55, bz + 3.8);
    const upperColR = upperColL.clone();
    upperColR.position.x = bx + 4.8;
    const doorHole = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.8, 0.18)), darkConcreteMat);
    doorHole.position.set(bx, 1.45, bz + 4.32);
    st3.add(baseBox, midSlab, upperWallBack, upperColL, upperColR, doorHole);
    stageGroups.push(st3);

    // Stage 4: Fully completed plastered 2-storey civic building with windows, parapet & lights!
    const st4 = new THREE.Group();
    const fPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.7, 9.4)), darkConcreteMat);
    fPlinth.position.set(bx, 0.35, bz);
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(10.8, 7.6, 8.8)), plasterMat);
    body.position.set(bx, 4.5, bz);
    body.castShadow = true;
    body.receiveShadow = true;
    const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 0.42, 9.5)), roofMat);
    cornice.position.set(bx, 8.45, bz);
    const parapet = new THREE.Mesh(track(new THREE.BoxGeometry(11.0, 0.8, 9.0)), plasterMat);
    parapet.position.set(bx, 9.0, bz);
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 2.8, 0.22)), officeTrimMat);
    door.position.set(bx, 1.9, bz + 4.42);
    for (const wy of [2.5, 6.2]) {
      for (const wx of [-3.4, 3.4]) {
        const win = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.45, 0.16)), glassMat);
        win.position.set(bx + wx, wy, bz + 4.44);
        st4.add(win);
      }
      if (wy > 4) {
        const winC = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 1.45, 0.16)), glassMat);
        winC.position.set(bx, wy, bz + 4.44);
        st4.add(winC);
      }
    }
    const badge = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.42, 0.18)), doneGlowMat);
    badge.position.set(bx, 8.0, bz + 4.45);
    st4.add(fPlinth, body, cornice, parapet, door, badge);
    stageGroups.push(st4);

    const curStage = Math.max(0, Math.min(4, initialStages[s.id] ?? 0));
    stageGroups.forEach((grp, idx) => {
      grp.visible = idx === curStage;
      sg.add(grp);
    });
    stageGroupsMap.set(s.id, stageGroups);

    group.add(sg);
  }

  return {
    group,
    sites,
    obstacleBoxes,
    setSiteStage: (siteId: string, stage: number) => {
      const clamped = Math.max(0, Math.min(4, Math.floor(stage)));
      const groups = stageGroupsMap.get(siteId);
      if (!groups) return;
      groups.forEach((g, idx) => {
        g.visible = idx === clamped;
      });
    },
    update: (dt: number) => {
      for (let i = 0; i < craneJibs.length; i++) {
        craneJibs[i].rotation.y += dt * (i % 2 === 0 ? 0.08 : -0.06);
      }
    },
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
