import * as THREE from 'three';
import { CityLayout } from '../cityLayout';
import {
  applyUpwardSnowShader,
  applyWindClothShader,
  createPuddleMaterial,
  ShaderUniformHandles,
} from '../rendering/shaders';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';

export interface StreetLifeSystem {
  group: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    timeOfDay: number,
    nightFactor: number,
    snowFactor: number,
    wetness: number,
    tempC: number,
    playerX: number,
    playerZ: number,
    playerYaw: number,
    playerMoving: boolean,
    playerSpeed: number,
    vehicles: Array<{ x: number; y: number; z: number; yaw: number; speed: number; radius: number; active: boolean }>,
  ) => void;
  addFootprint: (x: number, z: number, yaw: number, isLeft: boolean, strength?: number) => void;
  dispose: () => void;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeRadialGlowTexture(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  g.addColorStop(0, innerRgba);
  g.addColorStop(0.45, midRgba);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeDecalTexture(kind: 'oil' | 'skid' | 'moss' | 'crack' | 'footprint' | 'mist'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  const rand = seeded(kind.length * 9137 + kind.charCodeAt(0) * 31);

  if (kind === 'oil') {
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 52);
    g.addColorStop(0, 'rgba(14,16,22,0.82)');
    g.addColorStop(0.48, 'rgba(26,34,42,0.48)');
    g.addColorStop(0.75, 'rgba(48,38,52,0.22)');
    g.addColorStop(1, 'rgba(14,16,22,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(64, 64, 52, 34, 0.35, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'skid') {
    ctx.fillStyle = 'rgba(16,18,22,0.62)';
    for (const y of [40, 84]) {
      const grad = ctx.createLinearGradient(0, y, 128, y);
      grad.addColorStop(0, 'rgba(16,18,22,0)');
      grad.addColorStop(0.2, 'rgba(16,18,22,0.62)');
      grad.addColorStop(0.8, 'rgba(16,18,22,0.52)');
      grad.addColorStop(1, 'rgba(16,18,22,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, y - 7, 128, 14);
    }
  } else if (kind === 'moss') {
    for (let i = 0; i < 48; i++) {
      const x = 16 + rand() * 96;
      const y = 16 + rand() * 96;
      const r = 6 + rand() * 14;
      ctx.fillStyle = `rgba(${42 + Math.floor(rand() * 24)},${76 + Math.floor(rand() * 34)},${34 + Math.floor(rand() * 18)},${0.28 + rand() * 0.28})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 'crack') {
    ctx.strokeStyle = 'rgba(18,20,24,0.82)';
    ctx.lineCap = 'round';
    for (let b = 0; b < 4; b++) {
      ctx.lineWidth = 1.6 + rand() * 1.4;
      ctx.beginPath();
      let cx = 64 + (rand() - 0.5) * 20;
      let cy = 64 + (rand() - 0.5) * 20;
      ctx.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rand() - 0.5) * 32;
        cy += (rand() - 0.5) * 32;
        ctx.lineTo(cx, cy);
      }
      ctx.stroke();
    }
  } else if (kind === 'footprint') {
    // Boot sole impression with heel + forefoot oval
    ctx.fillStyle = 'rgba(130,152,182,0.58)';
    ctx.beginPath();
    ctx.ellipse(64, 44, 22, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(64, 92, 18, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(226,238,252,0.45)';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    g.addColorStop(0, 'rgba(224,234,244,0.34)');
    g.addColorStop(0.55, 'rgba(210,224,238,0.16)');
    g.addColorStop(1, 'rgba(210,224,238,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSignboardTexture(title: string, subtitle: string, bg: string, fg: string, accent: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = fg;
  ctx.font = 'bold 28px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 44);
  ctx.fillStyle = accent;
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.fillText(subtitle, 128, 72);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makePosterTexture(colorA: string, colorB: string, label: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 96);
  g.addColorStop(0, colorA);
  g.addColorStop(1, colorB);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 96);
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  ctx.fillRect(6, 10, 52, 36);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(label, 32, 70);
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillRect(10, 78, 44, 5);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function buildStreetDetailsSystem(
  layout: CityLayout,
  shaderRegistry?: ShaderUniformHandles,
): StreetLifeSystem {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const rand = seeded(442019);

  // ------------------------------------------------------------------
  // 1) ROAD WEAR DECALS: oil stains, skid marks, curb moss, cracks
  // ------------------------------------------------------------------
  const oilTex = track(makeDecalTexture('oil'));
  const skidTex = track(makeDecalTexture('skid'));
  const mossTex = track(makeDecalTexture('moss'));
  const crackTex = track(makeDecalTexture('crack'));

  const decalGeo = track(new THREE.PlaneGeometry(1, 1));
  decalGeo.rotateX(-Math.PI / 2);

  const mkDecalMat = (map: THREE.CanvasTexture, opacity: number) =>
    track(
      new THREE.MeshBasicMaterial({
        map,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );

  const oilCount = 64;
  const skidCount = 72;
  const mossCount = 96;
  const crackCount = 80;

  const oilMat = mkDecalMat(oilTex, 0.72);
  const skidMat = mkDecalMat(skidTex, 0.56);
  const oilMesh = new THREE.InstancedMesh(decalGeo, oilMat, oilCount);
  const skidMesh = new THREE.InstancedMesh(decalGeo, skidMat, skidCount);
  const mossMesh = new THREE.InstancedMesh(decalGeo, mkDecalMat(mossTex, 0.65), mossCount);
  const crackMesh = new THREE.InstancedMesh(decalGeo, mkDecalMat(crackTex, 0.68), crackCount);
  oilMesh.renderOrder = 2;
  skidMesh.renderOrder = 2;
  mossMesh.renderOrder = 2;
  crackMesh.renderOrder = 2;

  const mat4 = new THREE.Matrix4();
  const pos = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const scl = new THREE.Vector3();

  // Spread wear along main highway & nearby cross streets (higher wear near center/markets)
  const scatterRoadDecal = (mesh: THREE.InstancedMesh, count: number, kind: 'oil' | 'skid' | 'moss' | 'crack') => {
    for (let i = 0; i < count; i++) {
      const x = -220 + rand() * 680;
      const trafficBias = 1 - Math.min(0.85, Math.abs(x - 10) / 360);
      let z = 0;
      let rotY = 0;
      let sx = 2;
      let sz = 2;
      if (kind === 'oil') {
        z = (rand() < 0.5 ? -1 : 1) * (1.8 + rand() * 3.4);
        sx = 1.4 + rand() * 1.9 * trafficBias;
        sz = 1.1 + rand() * 1.5;
        rotY = rand() * Math.PI * 2;
      } else if (kind === 'skid') {
        z = (rand() < 0.5 ? -1 : 1) * (2.6 + rand() * 2.2);
        sx = 4.2 + rand() * 5.6;
        sz = 1.6 + rand() * 0.5;
        rotY = (rand() - 0.5) * 0.14;
      } else if (kind === 'moss') {
        z = (rand() < 0.5 ? -1 : 1) * (7.2 + rand() * 1.8);
        sx = 2.6 + rand() * 3.8;
        sz = 1.4 + rand() * 1.4;
        rotY = rand() * Math.PI * 2;
      } else {
        z = (rand() - 0.5) * 14.5;
        sx = 1.9 + rand() * 3.2;
        sz = 1.9 + rand() * 3.2;
        rotY = rand() * Math.PI * 2;
      }
      pos.set(x, 0.148, z);
      euler.set(0, rotY, 0);
      quat.setFromEuler(euler);
      scl.set(sx, 1, sz);
      mat4.compose(pos, quat, scl);
      mesh.setMatrixAt(i, mat4);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
  };
  scatterRoadDecal(oilMesh, oilCount, 'oil');
  scatterRoadDecal(skidMesh, skidCount, 'skid');
  scatterRoadDecal(mossMesh, mossCount, 'moss');
  scatterRoadDecal(crackMesh, crackCount, 'crack');

  // ------------------------------------------------------------------
  // 2) BUILDING VARIATION: balconies, laundry, AC units, drainpipes,
  //    flower planters & snow ledges
  // ------------------------------------------------------------------
  const buildings = layout.buildings.slice(0, 65);
  const acBoxGeo = track(new THREE.BoxGeometry(0.92, 0.62, 0.36));
  const acFanGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.06, 10));
  acFanGeo.rotateX(Math.PI / 2);
  const pipeGeo = track(new THREE.CylinderGeometry(0.085, 0.085, 1, 7));
  const balcGeo = track(new THREE.BoxGeometry(2.8, 0.16, 1.05));
  const railGeo = track(new THREE.BoxGeometry(2.8, 0.72, 0.07));
  const clothGeo = track(new THREE.BoxGeometry(0.46, 0.68, 0.05));
  const potGeo = track(new THREE.BoxGeometry(0.95, 0.24, 0.28));
  const plantGeo = track(new THREE.SphereGeometry(0.24, 6, 5));
  const snowLedgeGeo = track(new THREE.BoxGeometry(2.75, 0.14, 0.98));

  const acMat = track(new THREE.MeshStandardMaterial({ color: 0xd8dde2, roughness: 0.55, metalness: 0.28 }));
  const fanMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72, metalness: 0.4 }));
  const pipeMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.5 }));
  const balcMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 }));
  const clothMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.88 }));
  if (shaderRegistry) applyWindClothShader(clothMat, shaderRegistry);
  const potMat = track(new THREE.MeshStandardMaterial({ color: 0x8b4513, roughness: 0.9 }));
  const plantMat = track(new THREE.MeshStandardMaterial({ color: 0x2f7a3e, roughness: 0.86 }));
  const snowLedgeMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.88, transparent: true, opacity: 1 }));
  if (shaderRegistry) applyUpwardSnowShader(snowLedgeMat, shaderRegistry);
  if (shaderRegistry) applyUpwardSnowShader(balcMat, shaderRegistry);

  const acTransforms: THREE.Matrix4[] = [];
  const pipeTransforms: THREE.Matrix4[] = [];
  const balcTransforms: THREE.Matrix4[] = [];
  const railTransforms: THREE.Matrix4[] = [];
  const clothTransforms: Array<{ m: THREE.Matrix4; c: number }> = [];
  const potTransforms: THREE.Matrix4[] = [];
  const plantTransforms: THREE.Matrix4[] = [];
  const snowLedgeTransforms: THREE.Matrix4[] = [];

  const laundryPalette = [0xef4444, 0x3b82f6, 0xfacc15, 0xec4899, 0x22c55e, 0xf8fafc, 0xf97316, 0xa855f7];

  for (let i = 0; i < buildings.length; i++) {
    const b = buildings[i];
    const bw = 7.2 * Math.max(0.85, b.scale);
    const bd = 5.8 * Math.max(0.85, b.scale);
    const bcx = b.x;
    const bcz = b.z;
    const side = bcz >= 0 ? -1 : 1; // face toward the road (z=0)
    const faceZ = bcz + side * (bd * 0.5 + 0.08);
    const bH = Math.max(5.5, b.stories * 3.2 + 1.2);
    const cols = Math.max(1, Math.min(3, Math.floor(bw / 4.2)));

    // Vertical rainwater drainpipe near corner (slightly offset per building)
    const pipeX = bcx + (rand() < 0.5 ? -1 : 1) * (bw * 0.44);
    pos.set(pipeX, bH * 0.48, faceZ + side * 0.09);
    euler.set(0, 0, 0);
    quat.setFromEuler(euler);
    scl.set(1, bH * 0.96, 1);
    pipeTransforms.push(new THREE.Matrix4().compose(pos, quat, scl));

    // Wall-mounted AC units
    const acCount = 1 + Math.floor(rand() * 2);
    for (let a = 0; a < acCount; a++) {
      const ax = bcx + (rand() - 0.5) * Math.max(1.5, bw - 2.6);
      const ay = 2.6 + rand() * Math.max(1.8, bH - 4.0);
      pos.set(ax, ay, faceZ + side * 0.18);
      euler.set(0, side === -1 ? Math.PI : 0, 0);
      quat.setFromEuler(euler);
      scl.set(1, 1, 1);
      acTransforms.push(new THREE.Matrix4().compose(pos, quat, scl));
    }

    // Varied balconies, draped laundry, window flower boxes & roof/ledge snow
    for (let c = 0; c < cols; c++) {
      const bx = bcx + (c - (cols - 1) * 0.5) * (bw / (cols + 0.5));
      if (bH > 5.8 && rand() > 0.25) {
        const by = 3.6 + (rand() > 0.5 && bH > 9.5 ? 3.2 : 0);
        pos.set(bx, by, faceZ + side * 0.52);
        euler.set(0, 0, 0);
        quat.setFromEuler(euler);
        scl.set(0.85 + rand() * 0.35, 1, 1);
        balcTransforms.push(new THREE.Matrix4().compose(pos, quat, scl));

        pos.set(bx, by + 0.42, faceZ + side * 0.98);
        railTransforms.push(new THREE.Matrix4().compose(pos, quat, scl));

        // Snow ledge sitting neatly on top of balcony/window ledge
        pos.set(bx, by + 0.14, faceZ + side * 0.52);
        snowLedgeTransforms.push(new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(0.85, 1, 0.92)));

        // Laundry draped on ~65% of balconies
        if (rand() > 0.35) {
          const items = 2 + Math.floor(rand() * 3);
          for (let l = 0; l < items; l++) {
            const lx = bx - 0.85 + l * 0.56;
            pos.set(lx, by + 0.44, faceZ + side * 1.03);
            euler.set(0.08 * side, 0, (rand() - 0.5) * 0.12);
            quat.setFromEuler(euler);
            clothTransforms.push({
              m: new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(0.8 + rand() * 0.35, 0.78 + rand() * 0.4, 1)),
              c: laundryPalette[Math.floor(rand() * laundryPalette.length)],
            });
          }
        }
      }
      // Window flower box + leafy plant
      if (rand() > 0.42) {
        const py = 2.1 + rand() * 1.1;
        pos.set(bx + (rand() - 0.5) * 0.9, py, faceZ + side * 0.16);
        euler.set(0, 0, 0);
        quat.setFromEuler(euler);
        scl.set(1, 1, 1);
        potTransforms.push(new THREE.Matrix4().compose(pos, quat, scl));
        for (const pxOff of [-0.28, 0, 0.28]) {
          pos.set(bx + pxOff, py + 0.24, faceZ + side * 0.18);
          plantTransforms.push(new THREE.Matrix4().compose(pos, quat, new THREE.Vector3(0.85 + rand() * 0.45, 0.9 + rand() * 0.35, 0.8)));
        }
      }
    }
  }

  const buildInst = (geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], colors?: number[]) => {
    if (mats.length === 0) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, mats.length);
    const c = new THREE.Color();
    for (let i = 0; i < mats.length; i++) {
      mesh.setMatrixAt(i, mats[i]);
      if (colors) {
        c.setHex(colors[i]);
        mesh.setColorAt(i, c);
      }
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (colors && mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    group.add(mesh);
    return mesh;
  };

  buildInst(acBoxGeo, acMat, acTransforms);
  // Fan discs offset onto AC front faces
  const fanTransforms = acTransforms.map((m) => {
    const p = new THREE.Vector3().setFromMatrixPosition(m);
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    const fwd = new THREE.Vector3(0, 0, 0.2).applyQuaternion(q);
    return new THREE.Matrix4().compose(p.add(fwd), q, new THREE.Vector3(1, 1, 1));
  });
  buildInst(acFanGeo, fanMat, fanTransforms);
  buildInst(pipeGeo, pipeMat, pipeTransforms);
  buildInst(balcGeo, balcMat, balcTransforms);
  buildInst(railGeo, railMat, railTransforms);
  buildInst(
    clothGeo,
    clothMat,
    clothTransforms.map((t) => t.m),
    clothTransforms.map((t) => t.c),
  );
  buildInst(potGeo, potMat, potTransforms);
  buildInst(plantGeo, plantMat, plantTransforms);
  const snowLedgeMesh = buildInst(snowLedgeGeo, snowLedgeMat, snowLedgeTransforms);

  // ------------------------------------------------------------------
  // 3) OVERHEAD ELECTRIC CABLES (real 3D TubeGeometry) + ceramic insulators
  // ------------------------------------------------------------------
  const cableMat = track(new THREE.MeshStandardMaterial({ color: 0x1a1f26, roughness: 0.78, metalness: 0.25 }));
  const insulatorMat = track(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.22, metalness: 0.1 }));
  const insulatorGeo = track(new THREE.CylinderGeometry(0.055, 0.075, 0.16, 6));
  const poleXCoords: number[] = [];
  for (let x = -180; x <= 380; x += 28) poleXCoords.push(x);

  const poleGeo = track(new THREE.CylinderGeometry(0.11, 0.14, 7.6, 8));
  const armGeo = track(new THREE.BoxGeometry(0.12, 0.12, 1.8));
  const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x3f4752, roughness: 0.75, metalness: 0.45 }));
  const poleMats: THREE.Matrix4[] = [];
  const armMats: THREE.Matrix4[] = [];
  const insulatorMats: THREE.Matrix4[] = [];

  const inHeroSpan = (x: number) => x >= -64 && x <= 54;
  for (const side of [-1, 1]) {
    const pz = side * 11.4;
    for (let i = 0; i < poleXCoords.length; i++) {
      const px = poleXCoords[i];
      if (!inHeroSpan(px)) {
        poleMats.push(new THREE.Matrix4().compose(new THREE.Vector3(px, 3.8, pz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
        armMats.push(new THREE.Matrix4().compose(new THREE.Vector3(px, 7.2, pz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
        for (const wireOff of [-0.65, 0, 0.65]) {
          insulatorMats.push(new THREE.Matrix4().compose(new THREE.Vector3(px, 7.34, pz + wireOff), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
        }
      }
      if (i < poleXCoords.length - 1) {
        const nx = poleXCoords[i + 1];
        if (Math.max(px, nx) > -64 && Math.min(px, nx) < 54) continue;
        for (const wireOff of [-0.65, 0, 0.65]) {
          const curve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(px, 7.34, pz + wireOff),
            new THREE.Vector3((px + nx) * 0.5, 6.28 - (wireOff === 0 ? 0.2 : 0), pz + wireOff),
            new THREE.Vector3(nx, 7.34, pz + wireOff),
          );
          const geo = track(new THREE.TubeGeometry(curve, 8, 0.028, 4, false));
          group.add(new THREE.Mesh(geo, cableMat));
        }
      }
    }
    // Cross-street diagonal wires every 3 poles
    if (side === 1) {
      for (let i = 1; i < poleXCoords.length - 1; i += 3) {
        const px = poleXCoords[i];
        if (inHeroSpan(px) || inHeroSpan(px + 5.0)) continue;
        const curve = new THREE.QuadraticBezierCurve3(
          new THREE.Vector3(px, 7.34, -11.4),
          new THREE.Vector3(px + 2.5, 6.18, 0),
          new THREE.Vector3(px + 5.0, 7.34, 11.4),
        );
        const geo = track(new THREE.TubeGeometry(curve, 8, 0.024, 4, false));
        group.add(new THREE.Mesh(geo, cableMat));
      }
    }
  }
  buildInst(poleGeo, poleMat, poleMats);
  buildInst(armGeo, poleMat, armMats);
  buildInst(insulatorGeo, insulatorMat, insulatorMats);

  // ------------------------------------------------------------------
  // 4) STREET SIGNS, SHOP SIGNS, POSTERS, BINS, BENCHES, BUS STOPS, PARKED BIKES
  // ------------------------------------------------------------------
  const streetSignDefs = [
    { x: -16, z: 10.6, t: 'RESIDENCY RD', sub: 'Srinagar 190001', bg: '#15803d', fg: '#f8fafc', acc: '#facc15' },
    { x: 44, z: -10.6, t: 'LAL CHOWK', sub: 'Clock Tower Square', bg: '#0369a1', fg: '#f8fafc', acc: '#fbbf24' },
    { x: 108, z: 10.6, t: 'BOULEVARD', sub: 'Dal Lake Front', bg: '#15803d', fg: '#f8fafc', acc: '#e2e8f0' },
    { x: 172, z: -10.6, t: 'NH-44 JAMMU', sub: 'Banihal Tunnel →', bg: '#1d4ed8', fg: '#f8fafc', acc: '#fde047' },
    { x: -84, z: -10.6, t: 'GULMARG RD', sub: 'Snow Valley →', bg: '#0f766e', fg: '#f8fafc', acc: '#fde047' },
    { x: 24, z: 10.6, t: 'KAHWA & CHAI', sub: 'Fresh Bakery · 24H', bg: '#7c2d12', fg: '#fef3c7', acc: '#f59e0b' },
    { x: 76, z: -10.6, t: 'PASHMINA HOUSE', sub: 'Kashmir Crafts', bg: '#581c87', fg: '#faf5ff', acc: '#f472b6' },
    { x: 140, z: 10.6, t: 'CITY PHARMACY', sub: 'Open Day & Night', bg: '#0f172a', fg: '#e2e8f0', acc: '#22c55e' },
  ];
  const signPostGeo = track(new THREE.CylinderGeometry(0.06, 0.07, 3.0, 6));
  const signBoardGeo = track(new THREE.BoxGeometry(2.3, 0.85, 0.08));
  for (const s of streetSignDefs) {
    const tex = track(makeSignboardTexture(s.t, s.sub, s.bg, s.fg, s.acc));
    const post = new THREE.Mesh(signPostGeo, poleMat);
    post.position.set(s.x, 1.5, s.z);
    const board = new THREE.Mesh(
      signBoardGeo,
      track(
        new THREE.MeshStandardMaterial({
          map: tex,
          roughness: 0.42,
          emissive: new THREE.Color(s.bg),
          emissiveMap: tex,
          emissiveIntensity: 0.25,
        }),
      ),
    );
    post.userData.lodCategory = 'SmallClutter';
    board.userData.lodCategory = 'SmallClutter';
    board.position.set(s.x, 2.75, s.z);
    group.add(post, board);
  }

  // Colorful street posters pinned along utility poles / kiosk walls
  const posterTexA = track(makePosterTexture('#dc2626', '#7f1d1d', 'MUSIC'));
  const posterTexB = track(makePosterTexture('#2563eb', '#1e3a8a', 'FEST'));
  const posterMatA = track(new THREE.MeshStandardMaterial({ map: posterTexA, roughness: 0.82, side: THREE.DoubleSide }));
  const posterMatB = track(new THREE.MeshStandardMaterial({ map: posterTexB, roughness: 0.82, side: THREE.DoubleSide }));
  const posterGeo = track(new THREE.PlaneGeometry(0.55, 0.82));
  for (let i = 0; i < poleXCoords.length; i += 2) {
    const px = poleXCoords[i];
    if (inHeroSpan(px)) continue;
    const side = i % 4 === 0 ? -1 : 1;
    const pMesh = new THREE.Mesh(
      posterGeo,
      i % 4 === 0 ? posterMatA : posterMatB,
    );
    pMesh.position.set(px, 1.85, side * 11.24);
    pMesh.rotation.y = side === 1 ? Math.PI : 0;
    pMesh.userData.lodCategory = 'SmallClutter';
    group.add(pMesh);
  }

  // Benches & Dual Dustbins (Green/Blue) along sidewalks
  const benchSeatGeo = track(new THREE.BoxGeometry(1.85, 0.1, 0.56));
  const benchBackGeo = track(new THREE.BoxGeometry(1.85, 0.48, 0.08));
  const binGeo = track(new THREE.CylinderGeometry(0.24, 0.21, 0.68, 8));
  const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.85 }));
  const binGreen = track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 }));
  const binBlue = track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 }));
  const benchSeats: THREE.Matrix4[] = [];
  const benchBacks: THREE.Matrix4[] = [];
  const gBins: THREE.Matrix4[] = [];
  const bBins: THREE.Matrix4[] = [];

  for (let x = -110; x <= 290; x += 38) {
    if (inHeroSpan(x)) continue;
    for (const side of [-1, 1]) {
      const bz = side * 12.1;
      benchSeats.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.5, bz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
      benchBacks.push(new THREE.Matrix4().compose(new THREE.Vector3(x, 0.8, bz + side * 0.24), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
      gBins.push(new THREE.Matrix4().compose(new THREE.Vector3(x + 1.5, 0.34, bz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
      bBins.push(new THREE.Matrix4().compose(new THREE.Vector3(x + 2.1, 0.34, bz), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
    }
  }
  buildInst(benchSeatGeo, woodMat, benchSeats);
  buildInst(benchBackGeo, woodMat, benchBacks);
  buildInst(binGeo, binGreen, gBins);
  buildInst(binGeo, binBlue, bBins);

  // Bus Stop Shelters
  const busStopXs = [-42, 62, 168, 272];
  const shelterRoofGeo = track(new THREE.BoxGeometry(5.2, 0.16, 2.2));
  const shelterBackGeo = track(new THREE.BoxGeometry(5.0, 2.35, 0.1));
  const glassMat = track(new THREE.MeshStandardMaterial({ color: 0xbae6fd, roughness: 0.15, metalness: 0.2, transparent: true, opacity: 0.55 }));
  const busSignTex = track(makeSignboardTexture('BUS STOP', 'City Express Route', '#0284c7', '#f8fafc', '#fde047'));
  const busSignMat = track(new THREE.MeshStandardMaterial({ map: busSignTex, roughness: 0.38, emissive: 0x0284c7, emissiveMap: busSignTex, emissiveIntensity: 0.35 }));
  for (let i = 0; i < busStopXs.length; i++) {
    const bx = busStopXs[i];
    const side = i % 2 === 0 ? 1 : -1;
    const bz = side * 12.8;
    const roof = new THREE.Mesh(shelterRoofGeo, railMat);
    roof.position.set(bx, 2.6, bz);
    const back = new THREE.Mesh(shelterBackGeo, glassMat);
    back.position.set(bx, 1.35, bz + side * 0.95);
    const sign = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.62, 0.08)), busSignMat);
    sign.position.set(bx, 2.95, bz - side * 0.92);
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 0.12, 0.5)), woodMat);
    seat.position.set(bx, 0.52, bz + side * 0.55);
    roof.userData.lodCategory = 'Building';
    back.userData.lodCategory = 'Building';
    sign.userData.lodCategory = 'SmallClutter';
    seat.userData.lodCategory = 'SmallClutter';
    group.add(roof, back, sign, seat);
  }

  // Parked Bicycles along sidewalks
  const bikeWheelGeo = track(new THREE.TorusGeometry(0.32, 0.045, 6, 14));
  const bikeFrameGeo = track(new THREE.BoxGeometry(0.95, 0.08, 0.06));
  const bikeBarGeo = track(new THREE.BoxGeometry(0.06, 0.42, 0.52));
  const bikeTireMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 }));
  const bikeFrameMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0.65 }));
  const bikeColors = [0xdc2626, 0x2563eb, 0x16a34a, 0x0f172a, 0xd97706];
  const bikeCount = 24;
  const bikeWheels: THREE.Matrix4[] = [];
  const bikeFrames: THREE.Matrix4[] = [];
  const bikeBars: THREE.Matrix4[] = [];
  const bikeFrameCols: number[] = [];
  for (let i = 0; i < bikeCount; i++) {
    const bx = -95 + rand() * 360;
    const side = rand() < 0.5 ? -1 : 1;
    const bz = side * (11.6 + rand() * 1.4);
    const yaw = (rand() - 0.5) * 0.5;
    const bq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, 0.08));
    const fwd = new THREE.Vector3(0.5, 0, 0).applyQuaternion(bq);
    bikeWheels.push(new THREE.Matrix4().compose(new THREE.Vector3(bx, 0.35, bz).sub(fwd), bq, new THREE.Vector3(1, 1, 1)));
    bikeWheels.push(new THREE.Matrix4().compose(new THREE.Vector3(bx, 0.35, bz).add(fwd), bq, new THREE.Vector3(1, 1, 1)));
    bikeFrames.push(new THREE.Matrix4().compose(new THREE.Vector3(bx, 0.62, bz), bq, new THREE.Vector3(1, 1, 1)));
    bikeBars.push(new THREE.Matrix4().compose(new THREE.Vector3(bx, 0.78, bz).add(fwd.clone().multiplyScalar(0.8)), bq, new THREE.Vector3(1, 1, 1)));
    bikeFrameCols.push(bikeColors[i % bikeColors.length]);
  }
  buildInst(bikeWheelGeo, bikeTireMat, bikeWheels);
  buildInst(bikeFrameGeo, bikeFrameMat, bikeFrames, bikeFrameCols);
  buildInst(bikeBarGeo, railMat, bikeBars);

  // ------------------------------------------------------------------
  // 5) STREETLIGHT WARM GROUND POOLS (brighter at night & on wet road)
  // ------------------------------------------------------------------
  const poolTex = track(makeRadialGlowTexture('rgba(255,205,120,0.68)', 'rgba(255,168,72,0.22)'));
  const poolMat = track(
    new THREE.MeshBasicMaterial({
      map: poolTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  const poolGeo = track(new THREE.PlaneGeometry(11.5, 11.5));
  poolGeo.rotateX(-Math.PI / 2);
  const poolMats: THREE.Matrix4[] = [];
  for (let i = 0; i < poleXCoords.length; i++) {
    const px = poleXCoords[i];
    for (const side of [-1, 1]) {
      poolMats.push(new THREE.Matrix4().compose(new THREE.Vector3(px, 0.16, side * 6.8), new THREE.Quaternion(), new THREE.Vector3(1, 1, 1)));
    }
  }
  const lightPoolMesh = buildInst(poolGeo, poolMat, poolMats);
  if (lightPoolMesh) lightPoolMesh.renderOrder = 3;

  // Low-spot animated sky-reflecting rain/meltwater puddles along road dips
  let puddleMesh: THREE.InstancedMesh | null = null;
  if (shaderRegistry) {
    const puddleMat = track(createPuddleMaterial(shaderRegistry));
    const puddleGeo = track(new THREE.PlaneGeometry(1, 1));
    puddleGeo.rotateX(-Math.PI / 2);
    const puddleMats: THREE.Matrix4[] = [];
    for (let i = 0; i < 34; i++) {
      const px = -190 + rand() * 590;
      const pz = (rand() < 0.5 ? -1 : 1) * (3.2 + rand() * 4.8);
      const sx = 2.8 + rand() * 4.2;
      const sz = 1.9 + rand() * 2.8;
      puddleMats.push(
        new THREE.Matrix4().compose(
          new THREE.Vector3(px, 0.156, pz),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, rand() * Math.PI * 2, 0)),
          new THREE.Vector3(sx, 1, sz),
        ),
      );
    }
    puddleMesh = buildInst(puddleGeo, puddleMat, puddleMats);
    if (puddleMesh) puddleMesh.renderOrder = 3;
  }

  // ------------------------------------------------------------------
  // 6) SNOW FOOTPRINT RING BUFFER (player + NPC impressions)
  // ------------------------------------------------------------------
  const MAX_PRINTS = 160;
  const printTex = track(makeDecalTexture('footprint'));
  const printGeo = track(new THREE.PlaneGeometry(0.32, 0.48));
  printGeo.rotateX(-Math.PI / 2);
  const printMat = track(
    new THREE.MeshBasicMaterial({
      map: printTex,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  );
  const printMesh = new THREE.InstancedMesh(printGeo, printMat, MAX_PRINTS);
  printMesh.frustumCulled = false;
  printMesh.renderOrder = 3;
  const printAges = new Float32Array(MAX_PRINTS).fill(99);
  const printPos = Array.from({ length: MAX_PRINTS }, () => ({ x: 0, z: -9999, yaw: 0 }));
  let printCursor = 0;
  let lastPlayerPrintX = 0;
  let lastPlayerPrintZ = 0;
  let nextLeft = true;

  for (let i = 0; i < MAX_PRINTS; i++) {
    mat4.makeScale(0, 0, 0);
    printMesh.setMatrixAt(i, mat4);
  }
  printMesh.instanceMatrix.needsUpdate = true;
  group.add(printMesh);

  const addFootprint = (x: number, z: number, yaw: number, isLeft: boolean, strength = 1) => {
    const side = isLeft ? -0.13 : 0.13;
    const rx = Math.cos(yaw) * side;
    const rz = -Math.sin(yaw) * side;
    const idx = printCursor;
    printCursor = (printCursor + 1) % MAX_PRINTS;
    printAges[idx] = Math.max(0, (1 - strength) * 18);
    printPos[idx] = { x: x + rx, z: z + rz, yaw };
    pos.set(x + rx, 0.175, z + rz);
    euler.set(0, yaw, 0);
    quat.setFromEuler(euler);
    scl.set(isLeft ? 1 : -1, 1, 1);
    mat4.compose(pos, quat, scl);
    printMesh.setMatrixAt(idx, mat4);
    printMesh.instanceMatrix.needsUpdate = true;
  };

  // ------------------------------------------------------------------
  // 7) VALLEY MORNING MIST RIBBONS (drifts softly 05:00 – 09:30)
  // ------------------------------------------------------------------
  const mistTex = track(makeDecalTexture('mist'));
  const mistMat = track(
    new THREE.MeshBasicMaterial({
      map: mistTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const mistGeo = track(new THREE.PlaneGeometry(78, 22));
  const mistCount = 22;
  const mistMesh = new THREE.InstancedMesh(mistGeo, mistMat, mistCount);
  mistMesh.frustumCulled = false;
  mistMesh.renderOrder = 4;
  const mistSeeds = Array.from({ length: mistCount }, (_, i) => ({
    x: -180 + (i / mistCount) * 560,
    y: 4.5 + rand() * 8,
    z: (rand() < 0.5 ? -1 : 1) * (28 + rand() * 95),
    speed: 1.4 + rand() * 2.2,
    phase: rand() * Math.PI * 2,
  }));
  group.add(mistMesh);

  // ------------------------------------------------------------------
  // 8) COLD-WEATHER VEHICLE EXHAUST PLUMES
  // ------------------------------------------------------------------
  const MAX_EXHAUST = 96;
  const exhaustTex = track(makeRadialGlowTexture('rgba(235,242,250,0.62)', 'rgba(210,222,238,0.2)'));
  const exhaustMat = track(
    new THREE.MeshBasicMaterial({
      map: exhaustTex,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    }),
  );
  const exhaustGeo = track(new THREE.PlaneGeometry(1, 1));
  const exhaustMesh = new THREE.InstancedMesh(exhaustGeo, exhaustMat, MAX_EXHAUST);
  exhaustMesh.frustumCulled = false;
  exhaustMesh.renderOrder = 5;
  const puffs = Array.from({ length: MAX_EXHAUST }, () => ({
    life: 0,
    maxLife: 1,
    x: 0,
    y: -100,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
  }));
  let puffCursor = 0;
  let puffEmitTimer = 0;
  group.add(exhaustMesh);

  const update: StreetLifeSystem['update'] = (
    dt,
    elapsed,
    timeOfDay,
    nightFactor,
    snowFactor,
    wetness,
    tempC,
    playerX,
    playerZ,
    playerYaw,
    playerMoving,
    playerSpeed,
    vehicles,
  ) => {
    // 1. Streetlight warm pools brighten at night and shimmer slightly stronger on wet roads
    poolMat.opacity = nightFactor * (0.42 + wetness * 0.36);

    // Subtle age/traffic fade pulse on oil & skid decals (fresher near heavy traffic)
    oilMat.opacity = 0.56 + 0.16 * (0.5 + 0.5 * Math.sin(elapsed * 0.04));
    skidMat.opacity = 0.44 + 0.12 * (0.5 + 0.5 * Math.cos(elapsed * 0.03));

    if (puddleMesh) {
      puddleMesh.visible = wetness > 0.08;
    }

    // 2. Balcony/ledge snow fades smoothly during spring melt
    if (snowLedgeMesh) {
      snowLedgeMesh.visible = snowFactor > 0.08;
      snowLedgeMat.opacity = snowFactor;
    }

    // 3. Morning valley mist peaks softly between 05:30 and 08:00, clears by 09:00
    let morningMist = 0;
    if (timeOfDay >= 5.0 && timeOfDay <= 9.0) {
      const peak = Math.sin(((timeOfDay - 5.0) / 4.0) * Math.PI);
      morningMist = Math.max(0, peak) * 0.16;
    }
    mistMesh.visible = morningMist > 0.02;
    if (mistMesh.visible) {
      mistMat.opacity = morningMist;
      for (let i = 0; i < mistCount; i++) {
        const ms = mistSeeds[i];
        const mx = ms.x + Math.sin(elapsed * 0.08 * ms.speed + ms.phase) * 18;
        pos.set(mx, ms.y + Math.sin(elapsed * 0.25 + ms.phase) * 0.8, ms.z);
        euler.set(0, Math.atan2(playerX - mx, playerZ - ms.z), 0);
        quat.setFromEuler(euler);
        scl.set(1.2, 0.9, 1);
        mat4.compose(pos, quat, scl);
        mistMesh.setMatrixAt(i, mat4);
      }
      mistMesh.instanceMatrix.needsUpdate = true;
    }

    // 4. Player snow footprints (strictly on real off-road snow — never on asphalt road or grass)
    const isOnSnowSurface = snowFactor > 0.28 && Math.abs(playerZ) > 10.2;
    if (isOnSnowSurface && playerMoving && playerSpeed > 0.35) {
      const dist = Math.hypot(playerX - lastPlayerPrintX, playerZ - lastPlayerPrintZ);
      if (dist > 0.72) {
        addFootprint(playerX, playerZ, playerYaw, nextLeft, snowFactor);
        nextLeft = !nextLeft;
        lastPlayerPrintX = playerX;
        lastPlayerPrintZ = playerZ;
      }
    }

    // Fade footprints smoothly over 32 seconds or when snow melts
    printMesh.visible = snowFactor > 0.08;
    if (printMesh.visible) {
      let dirty = false;
      for (let i = 0; i < MAX_PRINTS; i++) {
        if (printAges[i] < 32) {
          printAges[i] += dt;
          const fade = Math.max(0, 1 - printAges[i] / 32) * snowFactor;
          const pp = printPos[i];
          pos.set(pp.x, 0.175, pp.z);
          euler.set(0, pp.yaw, 0);
          quat.setFromEuler(euler);
          scl.set(fade * (i % 2 === 0 ? 1 : -1), 1, fade);
          mat4.compose(pos, quat, scl);
          printMesh.setMatrixAt(i, mat4);
          dirty = true;
        }
      }
      if (dirty) printMesh.instanceMatrix.needsUpdate = true;
    }

    // 5. Cold-weather exhaust plumes behind nearby vehicles (temp <= 14°C or snowy season)
    const coldFactor = Math.max(snowFactor * 0.85, THREE.MathUtils.clamp((15 - tempC) / 15, 0, 1));
    exhaustMesh.visible = coldFactor > 0.12;
    if (exhaustMesh.visible) {
      puffEmitTimer -= dt;
      if (puffEmitTimer <= 0) {
        puffEmitTimer = 0.085;
        for (let i = 0; i < vehicles.length; i++) {
          const v = vehicles[i];
          if (v.y > 1.5) continue;
          if (Math.hypot(v.x - playerX, v.z - playerZ) > 65) continue;
          if (!v.active && rand() > 0.35) continue;
          const p = puffs[puffCursor];
          puffCursor = (puffCursor + 1) % MAX_EXHAUST;
          const bx = -Math.sin(v.yaw) * (v.radius * 0.92 + 0.4);
          const bz = -Math.cos(v.yaw) * (v.radius * 0.92 + 0.4);
          p.life = 0;
          p.maxLife = 0.85 + rand() * 0.55;
          p.x = v.x + bx;
          p.y = 0.45;
          p.z = v.z + bz;
          p.vx = bx * 0.55 + (rand() - 0.5) * 0.4;
          p.vy = 0.85 + rand() * 0.45;
          p.vz = bz * 0.55 + (rand() - 0.5) * 0.4;
        }
      }
      exhaustMat.opacity = 0.46 * coldFactor;
      for (let i = 0; i < MAX_EXHAUST; i++) {
        const p = puffs[i];
        if (p.life < p.maxLife) {
          p.life += dt;
          p.x += p.vx * dt;
          p.y += p.vy * dt;
          p.z += p.vz * dt;
          const t = p.life / p.maxLife;
          const s = (0.35 + t * 1.45) * (1 - t * 0.35);
          pos.set(p.x, p.y, p.z);
          euler.set(0, Math.atan2(playerX - p.x, playerZ - p.z), 0);
          quat.setFromEuler(euler);
          scl.set(s, s, s);
          mat4.compose(pos, quat, scl);
          exhaustMesh.setMatrixAt(i, mat4);
        } else {
          mat4.makeScale(0, 0, 0);
          exhaustMesh.setMatrixAt(i, mat4);
        }
      }
      exhaustMesh.instanceMatrix.needsUpdate = true;
    }
  };

  const dynamicStreetSet = new Set<THREE.Object3D>([mistMesh, printMesh, exhaustMesh]);
  const mergedStreetGeos = mergeStaticByMaterial(group, {
    sectorSize: 55,
    skipRoots: dynamicStreetSet,
    shadowRadiusThreshold: 1.25,
    namePrefix: 'street_static',
  });
  for (const mg of mergedStreetGeos) disposables.push(mg);
  group.traverse((obj) => {
    if (dynamicStreetSet.has(obj)) return;
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      m.castShadow = false;
      m.frustumCulled = true;
      if (!m.userData.lodCategory) m.userData.lodCategory = 'SmallClutter';
    }
    if (obj !== group) {
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
    }
  });

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return { group, update, addFootprint, dispose };
}
