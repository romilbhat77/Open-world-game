import * as THREE from 'three';
import type { BuildingKind } from '../types';
import type { CivicInteriorDims } from './civicInteriors';

export const COMMERCE_INTERIOR_DIMS: Partial<Record<BuildingKind, CivicInteriorDims>> = {
  marketplace: { hw: 20.0, hd: 14.0, h: 6.2, wall: 0xf7e6c4, floorTile: false },
  supermarket: { hw: 16.0, hd: 12.5, h: 5.4, wall: 0xf8fafc, floorTile: true },
  mall: { hw: 24.0, hd: 18.0, h: 9.8, wall: 0xe2e8f0, floorTile: true, floors: 3 },
  cafe: { hw: 10.5, hd: 8.5, h: 4.8, wall: 0xf5ebe0 },
  bakery: { hw: 9.5, hd: 7.5, h: 4.6, wall: 0xfef3c7, floorTile: true },
  grocery_store: { hw: 9.5, hd: 8.0, h: 4.6, wall: 0xecfdf5, floorTile: true },
  clothing_store: { hw: 12.5, hd: 10.0, h: 5.0, wall: 0xfce7f3, floorTile: true },
  electronics_shop: { hw: 12.5, hd: 10.0, h: 5.0, wall: 0xe0f2fe, floorTile: true },
  barber: { hw: 8.0, hd: 6.5, h: 4.4, wall: 0xf1f5f9, floorTile: true },
  tailor: { hw: 8.0, hd: 6.5, h: 4.4, wall: 0xede9fe },
  laundry: { hw: 9.5, hd: 7.5, h: 4.5, wall: 0xe0f2fe, floorTile: true },
  guest_house: { hw: 13.0, hd: 10.5, h: 5.2, wall: 0xfdf2f8, floors: 2 },
  houseboat: { hw: 14.5, hd: 5.6, h: 4.4, wall: 0x784824 },
  petrol_pump: { hw: 9.5, hd: 7.5, h: 4.6, wall: 0xf8fafc, floorTile: true },
  bus_station: { hw: 21.0, hd: 13.5, h: 7.2, wall: 0xe2e8f0, floorTile: true },
  metro_station: { hw: 22.0, hd: 12.0, h: 6.8, wall: 0xf1f5f9, floorTile: true },
  parking_garage: { hw: 20.0, hd: 13.5, h: 5.6, wall: 0xcbd5e1, floorTile: false, floors: 2 },
  public_toilet: { hw: 7.5, hd: 5.5, h: 4.0, wall: 0xf8fafc, floorTile: true },
  atm_booth: { hw: 5.5, hd: 4.5, h: 3.9, wall: 0xe0f2fe, floorTile: true },
  telecom_exchange: { hw: 14.0, hd: 10.5, h: 5.8, wall: 0xe2e8f0, floorTile: true },
  internet_hub: { hw: 15.5, hd: 11.5, h: 6.2, wall: 0xcbd5e1, floorTile: true },
  company_office: { hw: 16.0, hd: 11.5, h: 5.6, wall: 0xe2e8f0, floorTile: true, floors: 4 },
  it_park: { hw: 24.0, hd: 16.5, h: 6.8, wall: 0xdbeafe, floorTile: true, floors: 6 },
  coworking_space: { hw: 13.0, hd: 10.0, h: 5.0, wall: 0xfef3c7, floors: 2 },
  call_center: { hw: 18.5, hd: 12.5, h: 5.6, wall: 0xcbd5e1, floorTile: true, floors: 3 },
  newspaper_office: { hw: 14.0, hd: 10.0, h: 5.0, wall: 0xf1f5f9, floorTile: true, floors: 2 },
  lawyer_office: { hw: 9.0, hd: 7.0, h: 4.4, wall: 0xf5efe6 },
  factory: { hw: 26.0, hd: 18.0, h: 8.6, wall: 0xd6d3d1, floorTile: false },
  warehouse: { hw: 22.0, hd: 14.5, h: 7.4, wall: 0xe7e5e4, floorTile: false },
  cold_storage: { hw: 20.0, hd: 13.5, h: 7.0, wall: 0xe0f2fe, floorTile: true },
  handicraft_workshop: { hw: 11.0, hd: 8.0, h: 4.8, wall: 0xfef3c7 },
  carpentry_workshop: { hw: 11.5, hd: 9.0, h: 4.8, wall: 0xe6d5b8, floorTile: false },
  community_hall: { hw: 16.5, hd: 12.0, h: 6.0, wall: 0xfaf3e0, floorTile: true },
  wedding_hall: { hw: 22.0, hd: 16.0, h: 8.2, wall: 0xfff1f2, floorTile: true, floors: 2 },
  exhibition_center: { hw: 25.0, hd: 18.0, h: 8.6, wall: 0xf8fafc, floorTile: true },
  social_care_home: { hw: 15.5, hd: 11.5, h: 5.4, wall: 0xecfdf5, floorTile: true, floors: 2 },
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

export function populateCommerceInterior(
  kind: BuildingKind,
  group: THREE.Group,
  hw: number,
  hd: number,
  _roomH: number,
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
  const amberMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.55 }));
  const pinkMat = track(new THREE.MeshStandardMaterial({ color: 0xec4899, roughness: 0.6 }));
  const cyanMat = track(new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: 0x0891b2, emissiveIntensity: 0.45, roughness: 0.3 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 }));

  const addBox = (w: number, h: number, d: number, mat: THREE.Material, x: number, y: number, z: number, solid = false) => {
    const m = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    group.add(m);
    if (solid) addSolid(x, z, w * 0.5, d * 0.5);
    return m;
  };

  switch (kind) {
    case 'marketplace': {
      const awningCols = [redMat, amberMat, greenMat, blueMat];
      for (let i = 0; i < 4; i++) {
        const sx = -12 + i * 8;
        addBox(5.2, 1.0, 2.2, woodWarm, sx, 0.5, -5.5, true);
        addBox(5.4, 0.25, 2.8, awningCols[i], sx, 2.8, -5.5);
        addBox(5.2, 1.0, 2.2, woodWarm, sx, 0.5, 4.5, true);
        addBox(5.4, 0.25, 2.8, awningCols[(i + 2) % 4], sx, 2.8, 4.5);
      }
      spawnNpc(-4, 0, -3.5, 0, 0xea580c, 0xfacc15);
      spawnNpc(8, 0, 2.6, Math.PI, 0x0f766e, 0xf8fafc);
      return true;
    }

    case 'supermarket': {
      for (const ax of [-8.5, -2.5, 3.5, 9.5]) {
        addBox(1.4, 2.6, 9.5, whiteMat, ax, 1.3, -2.2, true);
        addBox(1.5, 0.35, 9.6, greenMat, ax, 1.9, -2.2);
        addBox(1.5, 0.35, 9.6, amberMat, ax, 1.0, -2.2);
      }
      addBox(7.2, 1.05, 1.2, steelMat, -4.5, 0.52, hd - 3.6, true);
      addBox(7.2, 1.05, 1.2, steelMat, 5.5, 0.52, hd - 3.6, true);
      spawnNpc(-4.5, 0, hd - 2.3, Math.PI, 0x16a34a, 0xf8fafc);
      return true;
    }

    case 'mall': {
      // Fountain atrium + surrounding boutique storefronts
      addBox(7.5, 0.45, 7.5, whiteMat, 0, 0.22, -1.0, true);
      addBox(6.2, 0.28, 6.2, cyanMat, 0, 0.5, -1.0);
      for (const [sx, col] of [[-16, pinkMat], [-16, blueMat], [16, amberMat], [16, greenMat]] as Array<[number, THREE.Material]>) {
        addBox(4.0, 3.6, 8.5, col, sx, 1.8, sx < 0 ? (col === pinkMat ? -6 : 5) : (col === amberMat ? -6 : 5), true);
      }
      addBox(10.0, 1.1, 1.8, woodDark, 0, 0.55, -hd + 4.2, true);
      spawnNpc(0, 0, -hd + 2.8, 0, 0x334155, 0x0ea5e9);
      spawnNpc(-6.5, 0, 1.0, Math.PI * 0.4, 0xec4899, 0xf8fafc);
      spawnNpc(6.5, 0, -1.0, -Math.PI * 0.4, 0x2563eb, 0xfacc15);
      return true;
    }

    case 'cafe': {
      addBox(8.5, 1.05, 1.2, woodDark, 0, 0.52, -hd + 3.0, true);
      addBox(1.8, 0.72, 1.2, steelMat, -2.5, 1.4, -hd + 3.0);
      for (const [tx, tz] of [[-4.8, 1.2], [4.8, 1.2], [0, 3.2]] as Array<[number, number]>) {
        addBox(2.2, 0.75, 1.4, woodWarm, tx, 0.38, tz, true);
      }
      spawnNpc(0, 0, -hd + 1.6, 0, 0x7c2d12, 0xfef3c7);
      spawnNpc(-4.8, 0, 2.2, Math.PI, 0x0f766e, 0x1e293b, 'sitting');
      return true;
    }

    case 'bakery': {
      addBox(10.5, 1.1, 1.4, woodWarm, 0, 0.55, -1.0, true);
      addBox(4.0, 2.4, 2.4, redMat, -4.5, 1.2, -hd + 2.2, true); // brick oven
      addBox(5.2, 2.2, 0.8, woodDark, 3.5, 1.1, -hd + 1.2, true); // bread rack
      spawnNpc(0, 0, -2.5, 0, 0xf8fafc, 0xf8fafc);
      return true;
    }

    case 'grocery_store': {
      addBox(9.2, 1.05, 1.2, greenMat, 0, 0.52, -hd + 3.5, true);
      addBox(1.5, 2.4, 7.5, woodWarm, -hw + 1.8, 1.2, 0, true);
      addBox(1.5, 2.4, 7.5, woodWarm, hw - 1.8, 1.2, 0, true);
      addBox(1.2, 0.75, 1.2, amberMat, -2.8, 0.38, 2.4, true); // grain sacks
      addBox(1.2, 0.75, 1.2, amberMat, -1.4, 0.38, 2.4, true);
      spawnNpc(0, 0, -hd + 2.1, 0, 0x15803d, 0xfef3c7);
      return true;
    }

    case 'clothing_store': {
      for (const rx of [-6.0, 0, 6.0]) {
        addBox(4.2, 1.6, 0.5, pinkMat, rx, 0.8, -2.5, true);
        addBox(4.2, 1.6, 0.5, blueMat, rx, 0.8, 2.0, true);
      }
      addBox(6.0, 1.0, 1.2, woodDark, 0, 0.5, -hd + 2.4, true);
      spawnNpc(0, 0, -hd + 1.1, 0, 0xec4899, 0xf8fafc);
      return true;
    }

    case 'electronics_shop': {
      addBox(14.0, 2.2, 0.4, cyanMat, 0, 2.6, -hd + 0.5);
      for (const dx of [-5.5, 0, 5.5]) {
        addBox(3.4, 1.0, 1.6, darkMat, dx, 0.5, -1.5, true);
        addBox(2.2, 0.14, 1.0, steelMat, dx, 1.07, -1.5);
      }
      spawnNpc(0, 0, -hd + 2.0, 0, 0x1d4ed8, 0x0f172a);
      return true;
    }

    case 'barber': {
      for (const bx of [-3.5, 0, 3.5]) {
        addBox(1.1, 1.15, 1.1, redMat, bx, 0.58, -1.2, true);
        addBox(2.2, 1.6, 0.12, cyanMat, bx, 2.1, -hd + 0.25); // mirror
      }
      spawnNpc(-3.5, 0, 0.2, Math.PI, 0xf8fafc, 0x1e293b);
      return true;
    }

    case 'tailor': {
      addBox(5.8, 0.9, 1.8, woodWarm, 0, 0.45, -1.0, true);
      addBox(1.0, 0.65, 0.6, darkMat, 0, 1.22, -1.0); // sewing machine
      addBox(7.2, 2.6, 0.6, pinkMat, 0, 1.3, -hd + 0.8, true); // fabric bolts
      spawnNpc(0, 0, -2.5, 0, 0x7c3aed, 0xf8fafc, 'sitting');
      return true;
    }

    case 'laundry': {
      for (let i = 0; i < 4; i++) {
        addBox(1.8, 1.4, 1.5, whiteMat, -4.5 + i * 3.0, 0.7, -hd + 1.8, true);
        addBox(1.0, 1.0, 0.12, cyanMat, -4.5 + i * 3.0, 0.75, -hd + 2.58);
      }
      addBox(4.5, 0.9, 1.2, woodWarm, 0, 0.45, 2.0, true);
      spawnNpc(0, 0, 0.6, 0, 0x0284c7, 0xf8fafc);
      return true;
    }

    case 'guest_house': {
      addBox(5.4, 1.0, 1.2, woodDark, -4.5, 0.5, -hd + 3.2, true);
      addBox(3.4, 0.65, 2.4, amberMat, 5.2, 0.32, -2.0, true); // cozy bed/sofa
      addBox(4.0, 0.55, 1.5, greenMat, -4.5, 0.28, 3.0, true);
      spawnNpc(-4.5, 0, -hd + 1.8, 0, 0x831843, 0xfef3c7);
      return true;
    }

    case 'houseboat': {
      // Ornate carved cedar living lounge + carpeted deck + bedroom suite
      addBox(hw * 1.4, 0.06, 3.4, redMat, 0, 0.03, 0);
      addBox(3.6, 0.65, 2.2, woodDark, -7.2, 0.32, 0, true); // master bed
      addBox(3.2, 0.65, 1.2, amberMat, 4.2, 0.32, -1.6, true); // sofa
      addBox(3.2, 0.65, 1.2, amberMat, 4.2, 0.32, 1.6, true);
      addBox(2.0, 0.55, 1.2, woodWarm, 4.2, 0.28, 0, true); // coffee table
      spawnNpc(0, 0, -1.6, 0, 0xd9a441, 0x78350f);
      return true;
    }

    case 'petrol_pump': {
      addBox(7.2, 1.05, 1.1, amberMat, 0, 0.52, -hd + 2.8, true);
      addBox(3.0, 2.2, 0.7, whiteMat, -hw + 2.5, 1.1, -1.5, true);
      spawnNpc(0, 0, -hd + 1.4, 0, 0x0f766e, 0xfacc15);
      return true;
    }

    case 'bus_station': {
      addBox(12.0, 1.1, 1.4, redMat, 0, 0.55, -hd + 3.2, true);
      for (const bx of [-10, -3.5, 3.5, 10]) {
        addBox(5.2, 0.52, 0.9, steelMat, bx, 0.26, 2.4, true);
      }
      spawnNpc(0, 0, -hd + 1.8, 0, 0xb91c1c, 0xfacc15);
      spawnNpc(-3.5, 0, 2.4, Math.PI, 0x1d4ed8, 0xf8fafc, 'sitting');
      return true;
    }

    case 'metro_station': {
      // Turnstile fare gates + glowing route strip + platform bench
      for (let i = -3; i <= 3; i++) {
        addBox(0.45, 1.1, 1.8, steelMat, i * 2.2, 0.55, 2.0, true);
      }
      addBox(hw * 1.4, 0.4, 0.25, blueMat, 0, 4.2, -hd + 0.4);
      addBox(8.0, 1.05, 1.2, whiteMat, 0, 0.52, -hd + 3.2, true);
      spawnNpc(0, 0, -hd + 1.8, 0, 0x1d4ed8, 0xef4444);
      return true;
    }

    case 'parking_garage': {
      // Painted parking bays & pillars
      for (const px of [-10, 0, 10]) {
        addBox(0.9, 5.2, 0.9, darkMat, px, 2.6, -5.0, true);
        addBox(0.9, 5.2, 0.9, darkMat, px, 2.6, 5.0, true);
      }
      addBox(2.2, 1.5, 4.4, redMat, -12, 0.85, 0, true);
      addBox(2.2, 1.5, 4.4, blueMat, 12, 0.85, 0, true);
      return true;
    }

    case 'public_toilet': {
      addBox(0.25, 2.8, 6.5, whiteMat, 0, 1.4, -1.2, true);
      addBox(1.8, 0.85, 0.7, steelMat, -4.2, 0.42, -hd + 1.0, true);
      addBox(1.8, 0.85, 0.7, steelMat, 4.2, 0.42, -hd + 1.0, true);
      return true;
    }

    case 'atm_booth': {
      addBox(1.2, 1.85, 0.9, darkMat, 0, 0.92, -hd + 1.2, true);
      addBox(0.8, 0.55, 0.08, cyanMat, 0, 1.22, -hd + 1.66);
      return true;
    }

    case 'telecom_exchange':
    case 'internet_hub': {
      // Rows of dark server racks with blinking cyan status strips
      for (const rz of [-5.2, -1.0, 3.2]) {
        for (const sx of [-8.0, -4.0, 0, 4.0, 8.0]) {
          addBox(1.8, 2.6, 1.1, darkMat, sx, 1.3, rz, true);
          addBox(1.4, 0.14, 1.16, cyanMat, sx, 1.9, rz);
          addBox(1.4, 0.14, 1.16, greenMat, sx, 1.3, rz);
        }
      }
      spawnNpc(-10.5, 0, 0, Math.PI / 2, 0x334155, 0x06b6d4);
      return true;
    }

    case 'company_office':
    case 'it_park': {
      addBox(7.0, 1.05, 1.4, woodDark, 0, 0.52, hd - 4.0, true); // reception desk
      const cols = kind === 'it_park' ? [-14, -7, 0, 7, 14] : [-9, -3, 3, 9];
      for (const cx of cols) {
        for (const rz of [-6.0, -1.0, 3.5]) {
          addBox(4.2, 0.78, 1.6, whiteMat, cx, 0.39, rz, true);
          addBox(1.1, 0.65, 0.12, darkMat, cx - 1.1, 1.1, rz - 0.35);
          addBox(1.1, 0.65, 0.12, darkMat, cx + 1.1, 1.1, rz - 0.35);
        }
      }
      spawnNpc(0, 0, hd - 2.6, Math.PI, 0x1e3a8a, 0x0ea5e9);
      spawnNpc(-3, 0, -4.6, 0, 0x334155, 0x38bdf8, 'sitting');
      return true;
    }

    case 'coworking_space': {
      for (const tx of [-6.5, 0, 6.5]) {
        addBox(4.6, 0.76, 1.8, woodWarm, tx, 0.38, -2.0, true);
        addBox(4.6, 0.76, 1.8, woodWarm, tx, 0.38, 3.2, true);
      }
      addBox(3.4, 2.2, 2.8, amberMat, -hw + 2.8, 1.1, -hd + 2.6, true); // phone booth
      spawnNpc(0, 0, -0.6, Math.PI, 0xf59e0b, 0x1e293b, 'sitting');
      return true;
    }

    case 'call_center': {
      for (const rz of [-6.5, -2.5, 1.5, 5.5]) {
        addBox(hw * 1.4, 1.35, 0.18, blueMat, 0, 0.68, rz, true);
        for (let sx = -12; sx <= 12; sx += 4) {
          addBox(2.2, 0.74, 1.1, whiteMat, sx, 0.37, rz + 0.75, true);
          addBox(0.75, 0.45, 0.08, cyanMat, sx, 1.0, rz + 0.35);
        }
      }
      spawnNpc(-8, 0, -1.0, Math.PI, 0x0284c7, 0xf8fafc, 'sitting');
      return true;
    }

    case 'newspaper_office': {
      addBox(12.0, 0.78, 2.6, woodDark, 0, 0.39, -1.5, true); // copy desk
      for (const px of [-4.2, 0, 4.2]) {
        addBox(1.2, 0.65, 0.12, darkMat, px, 1.1, -1.5);
      }
      addBox(10.0, 1.8, 0.45, redMat, 0, 2.2, -hd + 0.4); // headline ticker board
      spawnNpc(0, 0, 0.5, Math.PI, 0x7f1d1d, 0xf8fafc, 'sitting');
      return true;
    }

    case 'lawyer_office': {
      addBox(4.2, 0.8, 1.8, woodDark, 0, 0.4, -2.2, true);
      addBox(6.8, 2.6, 0.7, woodWarm, 0, 1.3, -hd + 0.7, true); // law books shelf
      addBox(1.1, 0.6, 1.0, darkMat, -1.4, 0.3, 0.6, true);
      addBox(1.1, 0.6, 1.0, darkMat, 1.4, 0.3, 0.6, true);
      spawnNpc(0, 0, -3.5, 0, 0x1e293b, 0xb45309, 'sitting');
      return true;
    }

    case 'factory': {
      // Assembly conveyor lines + yellow safety pillars
      for (const lz of [-8.0, 0, 8.0]) {
        addBox(36.0, 1.05, 2.4, steelMat, 0, 0.52, lz, true);
        addBox(36.0, 0.2, 1.8, darkMat, 0, 1.1, lz);
        for (const bx of [-12, -4, 4, 12]) {
          addBox(1.8, 1.0, 1.6, amberMat, bx, 1.62, lz);
        }
      }
      spawnNpc(-15, 0, 4.0, Math.PI / 2, 0xf97316, 0xfacc15);
      return true;
    }

    case 'warehouse': {
      for (const rx of [-14, -7, 0, 7, 14]) {
        addBox(2.2, 4.8, 16.0, steelMat, rx, 2.4, -2.0, true);
        addBox(2.3, 1.1, 15.6, amberMat, rx, 1.2, -2.0);
        addBox(2.3, 1.1, 15.6, redMat, rx, 3.1, -2.0);
      }
      spawnNpc(-10.5, 0, 6.5, 0, 0xeab308, 0x1e293b);
      return true;
    }

    case 'cold_storage': {
      // Insulated blue racks stacked with apple crates
      for (const rx of [-12, -4, 4, 12]) {
        addBox(2.8, 4.2, 14.0, blueMat, rx, 2.1, -1.5, true);
        for (const cz of [-5, -1, 3]) {
          addBox(2.9, 1.2, 2.2, redMat, rx, 1.3, cz); // apple crates
          addBox(2.9, 1.2, 2.2, greenMat, rx, 2.8, cz);
        }
      }
      spawnNpc(0, 0, 6.0, Math.PI, 0x0284c7, 0xf8fafc);
      return true;
    }

    case 'handicraft_workshop': {
      for (const lx of [-5.5, 0, 5.5]) {
        addBox(3.4, 1.6, 2.2, woodWarm, lx, 0.8, -2.2, true); // wooden loom
        addBox(2.8, 0.2, 1.8, pinkMat, lx, 1.65, -2.2);
      }
      addBox(7.5, 0.9, 1.2, woodDark, 0, 0.45, 3.2, true);
      spawnNpc(0, 0, -0.5, Math.PI, 0xd97706, 0xfef3c7);
      return true;
    }

    case 'carpentry_workshop': {
      for (const bx of [-5.5, 5.5]) {
        addBox(4.8, 0.9, 1.6, woodWarm, bx, 0.45, -1.5, true); // workbench
      }
      addBox(6.5, 1.2, 2.2, woodDark, 0, 0.6, -hd + 2.8, true); // stacked timber
      spawnNpc(-5.5, 0, 0.4, Math.PI, 0x78350f, 0xfacc15);
      return true;
    }

    case 'community_hall': {
      addBox(12.0, 0.8, 4.0, woodDark, 0, 0.4, -hd + 3.2, true); // dais
      for (const rz of [-3.0, 1.0, 5.0]) {
        addBox(16.0, 0.62, 1.2, woodWarm, 0, 0.31, rz, true);
      }
      spawnNpc(0, 0.8, -hd + 2.8, 0, 0x0f766e, 0xf8fafc);
      return true;
    }

    case 'wedding_hall': {
      // Grand crimson floral stage + banquet round tables
      addBox(18.0, 1.0, 6.0, redMat, 0, 0.5, -hd + 4.0, true);
      addBox(14.0, 3.8, 0.8, amberMat, 0, 2.9, -hd + 1.8);
      for (const [tx, tz] of [[-11, -1], [0, -1], [11, -1], [-11, 7], [0, 7], [11, 7]] as Array<[number, number]>) {
        addBox(4.2, 0.82, 4.2, whiteMat, tx, 0.41, tz, true);
      }
      spawnNpc(0, 1.0, -hd + 3.6, 0, 0xf43f5e, 0xfacc15);
      spawnNpc(-11, 0, 1.8, Math.PI, 0x16a34a, 0xf8fafc);
      return true;
    }

    case 'exhibition_center': {
      const stallCols = [blueMat, amberMat, greenMat, pinkMat, redMat];
      let idx = 0;
      for (const rz of [-8.0, 2.0]) {
        for (const sx of [-14, -4.5, 4.5, 14]) {
          addBox(5.5, 2.8, 4.2, whiteMat, sx, 1.4, rz, true);
          addBox(5.7, 0.45, 4.4, stallCols[idx % stallCols.length], sx, 2.95, rz);
          idx++;
        }
      }
      spawnNpc(0, 0, -2.5, 0, 0x6366f1, 0xf8fafc);
      return true;
    }

    case 'social_care_home': {
      for (const rx of [-9, 9]) {
        addBox(4.2, 0.72, 2.4, whiteMat, rx, 0.36, -5.2, true); // beds
        addBox(4.2, 0.16, 2.4, greenMat, rx, 0.78, -5.2);
      }
      addBox(8.5, 0.78, 2.8, woodWarm, 0, 0.39, 3.0, true); // dining table
      spawnNpc(0, 0, 0.5, 0, 0x10b981, 0xf8fafc);
      return true;
    }

    default:
      return false;
  }
}
