import * as THREE from 'three';
import type { BuildingKind } from '../types';

export interface CivicInteriorDims {
  hw: number;
  hd: number;
  h: number;
  wall: number;
  floorTile?: boolean;
  floors?: number;
}

export const CIVIC_INTERIOR_DIMS: Partial<Record<BuildingKind, CivicInteriorDims>> = {
  primary_school: { hw: 16.0, hd: 11.5, h: 5.6, wall: 0xf4ead8, floors: 2 },
  secondary_school: { hw: 18.0, hd: 12.5, h: 5.8, wall: 0xeee4d2, floors: 3 },
  madrasa: { hw: 14.5, hd: 11.5, h: 6.2, wall: 0xeef5ef, floorTile: true },
  coaching_center: { hw: 14.0, hd: 11.0, h: 5.4, wall: 0xe2e8f0, floorTile: true, floors: 2 },
  kindergarten: { hw: 12.5, hd: 10.0, h: 4.8, wall: 0xfef3c7 },
  government_office: { hw: 18.0, hd: 13.0, h: 5.8, wall: 0xe7dfd2, floorTile: true, floors: 2 },
  municipal_office: { hw: 15.0, hd: 11.0, h: 5.4, wall: 0xeae5dc, floorTile: true },
  police_station: { hw: 15.5, hd: 11.5, h: 5.4, wall: 0xe2e8f0, floorTile: true },
  fire_station: { hw: 18.0, hd: 12.5, h: 7.4, wall: 0xe5e7eb, floorTile: true },
  post_office: { hw: 13.5, hd: 9.5, h: 5.0, wall: 0xfef2f2, floorTile: true },
  courthouse: { hw: 19.0, hd: 14.0, h: 7.8, wall: 0xe6d4be, floorTile: true },
  town_hall: { hw: 17.0, hd: 13.0, h: 7.2, wall: 0xf1eadc, floorTile: true },
  clinic: { hw: 13.5, hd: 10.5, h: 5.0, wall: 0xecfeff, floorTile: true },
  dispensary: { hw: 11.0, hd: 9.0, h: 4.6, wall: 0xf0fdf4, floorTile: true },
  pharmacy: { hw: 9.5, hd: 7.5, h: 4.5, wall: 0xf8fafc, floorTile: true },
  diagnostic_lab: { hw: 12.5, hd: 9.5, h: 4.8, wall: 0xeff6ff, floorTile: true },
  veterinary_clinic: { hw: 12.0, hd: 9.0, h: 4.8, wall: 0xf7fee7, floorTile: true },
  sports_hall: { hw: 20.0, hd: 14.0, h: 9.2, wall: 0xe2e8f0 },
  swimming_pool: { hw: 19.0, hd: 13.5, h: 7.8, wall: 0xe0f2fe, floorTile: true },
  stadium: { hw: 26.0, hd: 18.0, h: 11.5, wall: 0xcbd5e1 },
  cricket_pavilion: { hw: 14.5, hd: 9.5, h: 5.2, wall: 0xf8fafc },
  cinema: { hw: 19.0, hd: 14.5, h: 9.0, wall: 0x1e293b, floorTile: true },
  theatre: { hw: 18.0, hd: 13.5, h: 9.0, wall: 0x3b1f14 },
  shrine: { hw: 14.0, hd: 12.0, h: 8.6, wall: 0xf0fdf4, floorTile: true },
  monastery: { hw: 17.0, hd: 13.5, h: 9.2, wall: 0xf4efe6, floorTile: false },
  museum: { hw: 20.0, hd: 14.0, h: 8.2, wall: 0xebe4d8, floorTile: true },
  art_gallery: { hw: 15.5, hd: 11.5, h: 6.4, wall: 0xf8fafc, floorTile: true },
  cultural_center: { hw: 17.5, hd: 13.0, h: 7.8, wall: 0xf3e8d8 },
};

type TrackFn = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T) => T;
type SpawnNpcFn = (
  x: number,
  y: number,
  z: number,
  yaw: number,
  coatHex?: number,
  capHex?: number,
  pose?: 'standing' | 'sitting',
) => void;

function makePaintingTexture(seed: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 192;
  const ctx = c.getContext('2d')!;
  const palettes = [
    ['#1e3a8a', '#f59e0b', '#ef4444'],
    ['#0f766e', '#ec4899', '#fde047'],
    ['#4f46e5', '#06b6d4', '#f97316'],
    ['#7c2d12', '#10b981', '#fef3c7'],
  ];
  const pal = palettes[seed % palettes.length];
  ctx.fillStyle = pal[0];
  ctx.fillRect(0, 0, 256, 192);
  ctx.fillStyle = pal[1];
  ctx.beginPath();
  ctx.arc(88 + (seed % 3) * 32, 92, 54, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal[2];
  ctx.fillRect(110, 42, 90, 88);
  ctx.strokeStyle = '#fefce8';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 184);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function populateCivicInterior(
  kind: BuildingKind,
  group: THREE.Group,
  hw: number,
  hd: number,
  roomH: number,
  track: TrackFn,
  addSolid: (cx: number, cz: number, hwb: number, hdb: number) => void,
  spawnNpc: SpawnNpcFn,
): boolean {
  const woodDark = track(new THREE.MeshStandardMaterial({ color: 0x4b3324, roughness: 0.72 }));
  const woodWarm = track(new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.68 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.35, metalness: 0.72 }));
  const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.78 }));
  const redMat = track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.52 }));
  const greenMat = track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.65 }));
  const blueMat = track(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.58 }));
  const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a441, roughness: 0.25, metalness: 0.85 }));
  const saffronMat = track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.6 }));
  const glassMat = track(new THREE.MeshStandardMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.45, roughness: 0.1 }));

  const addBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, solid = false) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    group.add(m);
    if (solid) addSolid(x, z, w * 0.5, d * 0.5);
    return m;
  };

  switch (kind) {
    case 'primary_school':
    case 'secondary_school':
    case 'coaching_center': {
      // Chalkboard/Whiteboard + teacher desk + student rows (+ lab bench for secondary school)
      addBox(9.2, 2.8, 0.18, track(new THREE.MeshStandardMaterial({ color: kind === 'coaching_center' ? 0xf8fafc : 0x143326, roughness: 0.5 })), 0, 2.6, -hd + 0.35);
      addBox(3.0, 0.9, 1.1, woodDark, 0, 0.45, -hd + 2.6, true);
      const rows = kind === 'coaching_center' ? [-4.0, -1.5, 1.0, 3.5] : [-3.5, -0.5, 2.5];
      for (const rz of rows) {
        for (const dx of [-7.5, -3.5, 0.5, 4.5, 8.0]) {
          addBox(1.8, 0.78, 0.9, woodWarm, dx, 0.39, rz, true);
        }
      }
      if (kind === 'secondary_school') {
        addBox(9.0, 0.95, 1.3, steelMat, -hw + 5.6, 0.48, -hd + 5.2, true);
        for (let b = 0; b < 4; b++) {
          const beaker = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 0.45, 8)), glassMat);
          beaker.position.set(-hw + 3.0 + b * 1.6, 1.18, -hd + 5.2);
          group.add(beaker);
        }
      }
      spawnNpc(0, 0, -hd + 1.5, 0, 0x1e3a8a, 0x0f172a);
      spawnNpc(-3.5, 0, -0.5, Math.PI, 0x0f766e, 0x334155, 'sitting');
      spawnNpc(4.5, 0, -0.5, Math.PI, 0xd97706, 0x1e293b, 'sitting');
      return true;
    }

    case 'kindergarten': {
      addBox(8.5, 0.08, 6.5, track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.9 })), 0, 0.04, -1.0);
      addBox(3.5, 0.55, 2.0, track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 })), -5.2, 0.28, -2.5, true);
      addBox(3.5, 0.55, 2.0, track(new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 })), 5.2, 0.28, -2.5, true);
      addBox(2.2, 1.8, 1.0, redMat, 0, 0.9, -hd + 1.2, true);
      addBox(1.5, 1.5, 1.5, saffronMat, 0, 0.75, 0.5, true);
      spawnNpc(-2.2, 0, -3.5, 0, 0xec4899, 0xfacc15);
      spawnNpc(2.2, 0, -2.5, -Math.PI * 0.4, 0x22c55e, 0x2563eb);
      return true;
    }

    case 'madrasa': {
      // Prayer carpets + wooden reading stands (rehal) + shoe racks
      const carpetMat = track(new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.92 }));
      for (const rz of [-5.5, -1.5, 2.5]) {
        addBox(hw * 1.45, 0.06, 2.6, carpetMat, 0, 0.03, rz);
      }
      for (const rx of [-5.5, 0, 5.5]) {
        addBox(1.1, 0.42, 0.75, woodDark, rx, 0.21, -5.2, true);
        addBox(1.1, 0.42, 0.75, woodDark, rx, 0.21, -1.2, true);
      }
      addBox(3.4, 0.9, 0.8, woodWarm, -hw + 2.8, 0.45, hd - 2.6, true);
      spawnNpc(0, 0, -hd + 2.2, 0, 0xf8fafc, 0x065f46, 'sitting');
      spawnNpc(-5.5, 0, -5.0, Math.PI, 0xe2e8f0, 0x0f766e, 'sitting');
      spawnNpc(5.5, 0, -1.0, Math.PI, 0x15803d, 0xf8fafc, 'sitting');
      return true;
    }

    case 'government_office':
    case 'municipal_office': {
      const counterCount = kind === 'municipal_office' ? 4 : 3;
      for (let i = 0; i < counterCount; i++) {
        const cx = (i - (counterCount - 1) * 0.5) * 5.2;
        addBox(4.0, 1.05, 1.2, woodWarm, cx, 0.52, -hd + 4.4, true);
        addBox(3.8, 1.1, 0.12, glassMat, cx, 1.55, -hd + 4.4);
        spawnNpc(cx, 0, -hd + 3.0, 0, 0x334155, 0x0f172a, 'sitting');
      }
      addBox(3.2, 2.2, 0.8, steelMat, -hw + 2.0, 1.1, -2.0, true);
      addBox(3.2, 2.2, 0.8, steelMat, hw - 2.0, 1.1, -2.0, true);
      // Waiting benches
      addBox(5.5, 0.5, 0.9, woodDark, -4.5, 0.25, 3.8, true);
      addBox(5.5, 0.5, 0.9, woodDark, 4.5, 0.25, 3.8, true);
      spawnNpc(-4.5, 0, 3.8, Math.PI, 0x2563eb, 0x1e293b, 'sitting');
      return true;
    }

    case 'police_station': {
      // Duty desk + holding cell bars + evidence rack
      addBox(6.8, 1.15, 1.4, track(new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.45 })), 0, 0.58, -hd + 4.6, true);
      addBox(1.8, 2.4, 0.8, steelMat, -hw + 2.6, 1.2, -3.5, true);
      // Back-right barred holding cell
      for (let b = 0; b < 7; b++) {
        const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 3.6, 6)), steelMat);
        bar.position.set(hw - 6.5 + b * 0.9, 1.8, -hd + 5.6);
        group.add(bar);
      }
      addSolid(hw - 3.6, -hd + 5.6, 3.0, 0.2);
      spawnNpc(0, 0, -hd + 3.2, 0, 0x854d0e, 0x1e3a8a);
      spawnNpc(-5.5, 0, 1.0, Math.PI * 0.3, 0x854d0e, 0xdc2626);
      return true;
    }

    case 'fire_station': {
      // Red Fire Engine Truck parked inside the bay!
      addBox(3.4, 2.8, 9.2, redMat, -4.5, 1.6, -1.5, true);
      addBox(3.2, 1.6, 2.6, whiteMat, -4.5, 2.6, 1.8);
      addBox(3.5, 0.6, 2.0, steelMat, -4.5, 3.1, -3.2);
      // Brass fire pole & gear racks
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.12, roomH, 10)), goldMat);
      pole.position.set(6.5, roomH * 0.5, -2.5);
      group.add(pole);
      addBox(6.0, 2.0, 0.9, saffronMat, hw - 4.0, 1.0, -hd + 2.0, true);
      spawnNpc(3.5, 0, -1.0, -Math.PI * 0.5, 0xdc2626, 0xfacc15);
      spawnNpc(6.0, 0, 2.2, Math.PI, 0x991b1b, 0xfacc15);
      return true;
    }

    case 'post_office': {
      addBox(12.0, 1.1, 1.3, redMat, 0, 0.55, -hd + 4.0, true);
      addBox(10.0, 2.6, 0.7, woodWarm, 0, 1.3, -hd + 1.1, true);
      addBox(1.8, 1.2, 1.8, track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 })), -6.5, 0.6, 2.5, true);
      spawnNpc(-2.2, 0, -hd + 2.6, 0, 0xb91c1c, 0xfacc15);
      spawnNpc(2.6, 0, -hd + 2.6, 0, 0x991b1b, 0xf8fafc);
      return true;
    }

    case 'courthouse': {
      // Elevated Judge Bench + Lawyer tables + Spectator gallery rows
      addBox(9.2, 1.8, 2.4, woodDark, 0, 0.9, -hd + 2.8, true);
      addBox(2.2, 1.1, 1.6, woodWarm, -6.2, 0.55, -hd + 4.2, true); // witness stand
      addBox(3.4, 0.85, 1.5, woodWarm, -3.6, 0.42, -3.2, true);
      addBox(3.4, 0.85, 1.5, woodWarm, 3.6, 0.42, -3.2, true);
      for (const rz of [0.8, 3.6, 6.4]) {
        addBox(6.8, 0.52, 0.85, woodDark, -4.8, 0.26, rz, true);
        addBox(6.8, 0.52, 0.85, woodDark, 4.8, 0.26, rz, true);
      }
      spawnNpc(0, 1.0, -hd + 1.6, 0, 0x111827, 0xf8fafc, 'sitting');
      spawnNpc(-3.6, 0, -2.0, Math.PI, 0x111827, 0x111827);
      spawnNpc(3.6, 0, -2.0, Math.PI, 0x1e293b, 0x1e293b);
      return true;
    }

    case 'town_hall': {
      // Central council table + podium + audience seating
      const table = new THREE.Mesh(track(new THREE.CylinderGeometry(4.2, 4.2, 0.85, 18)), woodDark);
      table.position.set(0, 0.42, -3.5);
      group.add(table);
      addSolid(0, -3.5, 4.2, 4.2);
      addBox(1.8, 1.2, 1.0, woodWarm, 0, 0.6, -hd + 1.8, true);
      for (const rz of [3.4, 6.2]) {
        addBox(10.0, 0.5, 0.85, blueMat, 0, 0.25, rz, true);
      }
      spawnNpc(0, 0, -hd + 1.0, 0, 0x334155, 0xd9a441);
      spawnNpc(-4.8, 0, -3.5, Math.PI / 2, 0x0f766e, 0xf8fafc, 'sitting');
      spawnNpc(4.8, 0, -3.5, -Math.PI / 2, 0x8b2e35, 0xf8fafc, 'sitting');
      return true;
    }

    case 'clinic':
    case 'dispensary':
    case 'veterinary_clinic': {
      addBox(4.8, 1.05, 1.2, track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 })), -3.0, 0.52, -hd + 3.2, true);
      addBox(1.8, 0.72, 3.0, whiteMat, 4.2, 0.36, -2.0, true);
      addBox(3.4, 2.2, 0.7, whiteMat, hw - 2.2, 1.1, -hd + 1.6, true);
      addBox(4.2, 0.5, 0.85, woodWarm, -3.5, 0.25, 3.0, true);
      spawnNpc(-3.0, 0, -hd + 1.9, 0, 0xf8fafc, 0x0f766e);
      spawnNpc(4.2, 0, -0.2, Math.PI, 0xf8fafc, 0x22c55e);
      return true;
    }

    case 'pharmacy': {
      addBox(10.0, 1.1, 1.1, greenMat, 0, 0.55, -2.0, true);
      for (const sx of [-5.0, 0, 5.0]) {
        addBox(3.8, 2.8, 0.65, whiteMat, sx, 1.4, -hd + 1.0, true);
        addBox(3.4, 0.45, 0.72, blueMat, sx, 1.8, -hd + 1.0);
        addBox(3.4, 0.45, 0.72, redMat, sx, 1.1, -hd + 1.0);
      }
      spawnNpc(0, 0, -3.4, 0, 0xf8fafc, 0x16a34a);
      return true;
    }

    case 'diagnostic_lab': {
      addBox(10.5, 0.95, 1.4, steelMat, 0, 0.48, -hd + 3.4, true);
      addBox(2.2, 2.4, 1.2, whiteMat, -hw + 2.5, 1.2, -1.8, true); // blood-bank cold unit
      addBox(0.55, 0.85, 0.55, blueMat, -2.0, 1.38, -hd + 3.4);
      addBox(0.55, 0.85, 0.55, redMat, 2.0, 1.38, -hd + 3.4);
      spawnNpc(0, 0, -hd + 1.8, 0, 0xf8fafc, 0x1d4ed8);
      return true;
    }

    case 'sports_hall': {
      // Indoor badminton / basketball wooden court + hoops
      addBox(hw * 1.45, 0.06, hd * 1.35, track(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.45 })), 0, 0.03, 0);
      addBox(hw * 1.4, 0.08, 0.2, whiteMat, 0, 0.05, 0);
      addBox(0.2, 0.08, hd * 1.3, whiteMat, 0, 0.05, 0);
      for (const sx of [-hw + 2.2, hw - 2.2]) {
        addBox(0.4, 4.2, 0.4, steelMat, sx, 2.1, 0, true);
        addBox(0.18, 1.4, 2.2, whiteMat, sx + (sx < 0 ? 0.5 : -0.5), 3.6, 0);
      }
      spawnNpc(-4.5, 0, 2.0, Math.PI / 2, 0x2563eb, 0xf8fafc);
      spawnNpc(4.5, 0, -2.0, -Math.PI / 2, 0xdc2626, 0xf8fafc);
      return true;
    }

    case 'swimming_pool': {
      const poolWater = track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.1, transparent: true, opacity: 0.86 }));
      addBox(22.0, 0.22, 12.0, poolWater, 0, 0.11, -1.0);
      for (const lz of [-4.0, -1.0, 2.0]) {
        addBox(21.6, 0.26, 0.18, redMat, 0, 0.13, lz);
      }
      addBox(1.8, 1.4, 1.8, whiteMat, hw - 4.2, 0.7, -1.0, true); // lifeguard stand
      spawnNpc(hw - 4.2, 1.4, -1.0, -Math.PI / 2, 0xf97316, 0xfacc15, 'sitting');
      return true;
    }

    case 'stadium': {
      addBox(hw * 1.75, 0.08, hd * 1.65, greenMat, 0, 0.04, 0);
      addBox(16.0, 0.1, 3.0, whiteMat, 0, 0.06, 0);
      // Tiered stands on North & sides
      for (let t = 0; t < 3; t++) {
        addBox(hw * 1.6, 1.6, 2.4, steelMat, 0, 0.8 + t * 1.6, -hd + 2.4 + t * 2.2, true);
      }
      spawnNpc(-4, 0, 0, Math.PI / 2, 0x2563eb, 0xf8fafc);
      spawnNpc(4, 0, 0, -Math.PI / 2, 0xf8fafc, 0x16a34a);
      spawnNpc(0, 0, -5.5, 0, 0xfacc15, 0x1e293b);
      return true;
    }

    case 'cricket_pavilion': {
      addBox(14.0, 2.2, 0.9, woodDark, 0, 1.1, -hd + 1.2, true); // lockers
      addBox(8.0, 0.52, 0.9, woodWarm, 0, 0.26, 0.8, true);
      addBox(1.2, 1.4, 0.8, goldMat, -hw + 2.6, 0.7, -2.5, true); // trophy case
      spawnNpc(-3.0, 0, 0.8, Math.PI, 0xf8fafc, 0x15803d, 'sitting');
      spawnNpc(3.5, 0, -2.5, 0, 0x2563eb, 0xf8fafc);
      return true;
    }

    case 'cinema': {
      // Massive glowing screen + sloped dark velvet seat rows
      addBox(22.0, 6.2, 0.3, track(new THREE.MeshStandardMaterial({ color: 0xe0f2fe, emissive: 0x38bdf8, emissiveIntensity: 0.75, roughness: 0.2 })), 0, 4.4, -hd + 0.6);
      for (let r = 0; r < 5; r++) {
        addBox(18.0, 0.9, 1.2, redMat, 0, 0.45 + r * 0.45, -3.5 + r * 2.6, true);
      }
      spawnNpc(-4.5, 0.8, -0.9, Math.PI, 0x334155, 0xf8fafc, 'sitting');
      spawnNpc(3.2, 0.8, 1.7, Math.PI, 0x7c3aed, 0xfacc15, 'sitting');
      return true;
    }

    case 'theatre':
    case 'cultural_center': {
      addBox(20.0, 1.2, 6.0, woodDark, 0, 0.6, -hd + 3.6, true); // stage
      addBox(3.0, roomH * 0.85, 0.5, redMat, -10.5, roomH * 0.42, -hd + 6.4); // velvet curtain L
      addBox(3.0, roomH * 0.85, 0.5, redMat, 10.5, roomH * 0.42, -hd + 6.4); // velvet curtain R
      for (const rz of [-1.0, 2.0, 5.0]) {
        addBox(14.0, 0.72, 1.0, track(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.8 })), 0, 0.36, rz, true);
      }
      spawnNpc(0, 1.2, -hd + 4.2, 0, 0xd97706, 0x7c2d12);
      spawnNpc(-3.2, 0, 2.0, Math.PI, 0x0f766e, 0xf8fafc, 'sitting');
      return true;
    }

    case 'shrine': {
      // Sacred emerald chadar tomb + marigold garlands + hanging brass lamps
      addBox(4.2, 1.35, 2.4, track(new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.65 })), 0, 0.68, -2.5, true);
      addBox(4.4, 0.22, 2.6, goldMat, 0, 1.4, -2.5);
      for (const px of [-5.2, 5.2]) {
        const lamp = new THREE.Mesh(track(new THREE.CylinderGeometry(0.3, 0.16, 0.6, 8)), goldMat);
        lamp.position.set(px, roomH - 2.6, -2.5);
        group.add(lamp);
      }
      addBox(hw * 1.3, 0.06, 4.0, greenMat, 0, 0.03, 3.2);
      spawnNpc(-3.8, 0, -2.5, Math.PI / 2, 0xf8fafc, 0x059669, 'sitting');
      spawnNpc(3.8, 0, 2.8, Math.PI, 0x10b981, 0xf8fafc, 'sitting');
      return true;
    }

    case 'monastery': {
      // Ladakh Buddhist monastery: raised golden altar + statue + maroon prayer cushions + prayer wheels
      addBox(8.5, 1.2, 3.8, track(new THREE.MeshStandardMaterial({ color: 0x8b2e35, roughness: 0.72 })), 0, 0.6, -hd + 3.2, true);
      const buddhaBody = new THREE.Mesh(track(new THREE.ConeGeometry(1.8, 3.8, 12)), goldMat);
      buddhaBody.position.set(0, 3.1, -hd + 3.2);
      const buddhaHead = new THREE.Mesh(track(new THREE.SphereGeometry(0.85, 12, 10)), goldMat);
      buddhaHead.position.set(0, 5.4, -hd + 3.2);
      group.add(buddhaBody, buddhaHead);
      for (const lx of [-7.5, 7.5]) {
        addBox(1.4, 0.36, 7.2, track(new THREE.MeshStandardMaterial({ color: 0x7f1d1d, roughness: 0.88 })), lx, 0.18, 0.2, true);
      }
      for (let w = 0; w < 5; w++) {
        const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.45, 1.1, 10)), goldMat);
        wheel.position.set(-hw + 1.2, 1.3, -4.5 + w * 2.2);
        group.add(wheel);
      }
      spawnNpc(-7.5, 0.2, -1.0, Math.PI / 2, 0x991b1b, 0xf59e0b, 'sitting');
      spawnNpc(7.5, 0.2, 1.0, -Math.PI / 2, 0x991b1b, 0xf59e0b, 'sitting');
      return true;
    }

    case 'museum':
    case 'art_gallery': {
      // Sculptures on pedestals + framed wall paintings + gallery bench
      for (const [px, pz, col] of [[-7.0, -3.5, 0xd9a441], [0, -4.2, 0x64748b], [7.0, -3.5, 0x9a3412]] as Array<[number, number, number]>) {
        addBox(1.6, 1.15, 1.6, whiteMat, px, 0.58, pz, true);
        const art = new THREE.Mesh(
          track(new THREE.DodecahedronGeometry(0.68, 0)),
          track(new THREE.MeshStandardMaterial({ color: col, roughness: 0.3, metalness: 0.45 })),
        );
        art.position.set(px, 1.85, pz);
        group.add(art);
      }
      for (let i = 0; i < 4; i++) {
        const pTex = track(makePaintingTexture(i + (kind === 'museum' ? 2 : 0)));
        const frame = new THREE.Mesh(
          track(new THREE.BoxGeometry(3.2, 2.4, 0.14)),
          track(new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.48 })),
        );
        frame.position.set(-9.0 + i * 6.0, 2.9, -hd + 0.32);
        group.add(frame);
      }
      addBox(5.2, 0.5, 1.1, woodDark, 0, 0.25, 3.2, true);
      spawnNpc(-6.8, 0, -1.0, Math.PI, 0x334155, 0x0f172a);
      spawnNpc(6.8, 0, -0.8, Math.PI, 0xa855f7, 0xf8fafc);
      return true;
    }

    default:
      return false;
  }
}
