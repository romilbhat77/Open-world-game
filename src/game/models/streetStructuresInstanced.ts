import * as THREE from 'three';

export interface InstancedStreetStructuresResult {
  group: THREE.Group;
  disposables: Array<{ dispose: () => void }>;
  lampGlowMat: THREE.MeshStandardMaterial;
}

interface Placement {
  x: number;
  z: number;
  yaw: number;
  scaleY?: number;
}

/**
 * Instanced small repeated street structures rendered with THREE.InstancedMesh:
 *  - Streetlights (highway=street_lamp)
 *  - Benches (amenity=bench)
 *  - Waste bins (amenity=waste_basket)
 *  - Post boxes (amenity=post_box)
 *  - Drinking water points (amenity=drinking_water)
 *  - Traffic signals (highway=traffic_signals)
 *  - Bus stop shelters (highway=bus_stop)
 *
 * Uses one InstancedMesh per sub-part so dozens of street items per state cost minimal draw calls.
 */
export function buildInstancedStreetStructures(
  centerX: number,
  spanX: number,
): InstancedStreetStructuresResult {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const dummy = new THREE.Object3D();
  const halfSpan = Math.min(spanX * 0.45, 620);

  // Build deterministic placement arrays well clear of the road lanes (highway |z|<9, avenue |x|<7)
  const lamps: Placement[] = [];
  const benches: Placement[] = [];
  const bins: Placement[] = [];
  const postBoxes: Placement[] = [];
  const waterPoints: Placement[] = [];
  const signals: Placement[] = [];
  const busStops: Placement[] = [];

  // Along the main East-West highway sidewalks (z = ±11.5)
  for (let dx = -halfSpan; dx <= halfSpan; dx += 48) {
    if (Math.abs(dx) < 18) continue;
    lamps.push({ x: centerX + dx, z: -11.5, yaw: 0 });
    lamps.push({ x: centerX + dx + 24, z: 11.5, yaw: Math.PI });
  }
  // Along the North-South cross avenue (x = ±9.5)
  for (let dz = -480; dz <= 460; dz += 58) {
    if (Math.abs(dz) < 22 || (dz > 224 && dz < 258)) continue;
    lamps.push({ x: centerX - 9.5, z: dz, yaw: Math.PI / 2 });
    lamps.push({ x: centerX + 9.5, z: dz + 28, yaw: -Math.PI / 2 });
  }

  // Benches, waste bins, drinking water points & post boxes spaced along boulevards
  for (let dx = -420; dx <= 420; dx += 76) {
    if (Math.abs(dx) < 28) continue;
    benches.push({ x: centerX + dx, z: -13.2, yaw: 0 });
    benches.push({ x: centerX + dx + 38, z: 13.2, yaw: Math.PI });
    bins.push({ x: centerX + dx + 3.2, z: -12.6, yaw: 0 });
    bins.push({ x: centerX + dx + 41.2, z: 12.6, yaw: 0 });
  }
  for (const dx of [-340, -140, 140, 340]) {
    postBoxes.push({ x: centerX + dx, z: -12.5, yaw: 0 });
    waterPoints.push({ x: centerX + dx + 8, z: 12.5, yaw: Math.PI });
  }
  for (const dz of [-320, -160, 140, 360]) {
    postBoxes.push({ x: centerX - 10.6, z: dz, yaw: Math.PI / 2 });
    waterPoints.push({ x: centerX + 10.6, z: dz, yaw: -Math.PI / 2 });
    benches.push({ x: centerX - 11.2, z: dz + 14, yaw: Math.PI / 2 });
    bins.push({ x: centerX + 11.0, z: dz + 14, yaw: 0 });
  }

  // Traffic signals at main avenue / highway junction & outer intersections
  signals.push(
    { x: centerX - 11.5, z: -11.5, yaw: 0 },
    { x: centerX + 11.5, z: -11.5, yaw: Math.PI },
    { x: centerX - 11.5, z: 11.5, yaw: 0 },
    { x: centerX + 11.5, z: 11.5, yaw: Math.PI },
    { x: centerX - 240, z: -11.5, yaw: 0 },
    { x: centerX + 240, z: 11.5, yaw: Math.PI },
  );

  // Bus stop shelters spaced widely along the main highway & avenue
  busStops.push(
    { x: centerX - 310, z: -14.2, yaw: 0 },
    { x: centerX - 95, z: 14.2, yaw: Math.PI },
    { x: centerX + 165, z: -14.2, yaw: 0 },
    { x: centerX + 360, z: 14.2, yaw: Math.PI },
    { x: centerX - 12.5, z: -265, yaw: Math.PI / 2 },
    { x: centerX + 12.5, z: 330, yaw: -Math.PI / 2 },
  );

  const buildInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    list: Placement[],
    localX: number,
    localY: number,
    localZ: number,
    localRotZ = 0,
  ) => {
    if (list.length === 0) return;
    const mesh = new THREE.InstancedMesh(track(geo), mat, list.length);
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      dummy.position.set(
        p.x + Math.cos(p.yaw) * localX + Math.sin(p.yaw) * localZ,
        localY,
        p.z - Math.sin(p.yaw) * localX + Math.cos(p.yaw) * localZ,
      );
      dummy.rotation.set(0, p.yaw, localRotZ);
      dummy.scale.set(1, p.scaleY ?? 1, 1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.frustumCulled = false;
    group.add(mesh);
  };

  // Shared materials
  const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 }));
  const lampGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.65,
      roughness: 0.2,
    }),
  );
  const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.78 }));
  const greenBinMat = track(new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.6 }));
  const redBoxMat = track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.48 }));
  const steelMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.75 }));
  const waterMat = track(new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.22, metalness: 0.3 }));
  const sigRedMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.4 }));
  const sigAmberMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xeab308, emissiveIntensity: 0.9 }));
  const sigGreenMat = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 1.2 }));
  const shelterRoofMat = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42, metalness: 0.2 }));
  const shelterGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.55,
      roughness: 0.14,
    }),
  );

  // 1) Streetlights (6–9m tall)
  buildInstanced(new THREE.CylinderGeometry(0.11, 0.16, 7.2, 7), poleMat, lamps, 0, 3.6, 0);
  buildInstanced(new THREE.BoxGeometry(0.24, 0.14, 1.4), poleMat, lamps, 0, 7.1, 0.6);
  buildInstanced(new THREE.BoxGeometry(0.36, 0.16, 0.55), lampGlowMat, lamps, 0, 6.95, 1.15);

  // 2) Benches (2m x 0.6m x 0.85m)
  buildInstanced(new THREE.BoxGeometry(2.0, 0.1, 0.58), woodMat, benches, 0, 0.46, 0);
  buildInstanced(new THREE.BoxGeometry(2.0, 0.42, 0.08), woodMat, benches, 0, 0.72, -0.25);
  buildInstanced(new THREE.BoxGeometry(0.1, 0.45, 0.52), poleMat, benches, -0.82, 0.22, 0);
  buildInstanced(new THREE.BoxGeometry(0.1, 0.45, 0.52), poleMat, benches, 0.82, 0.22, 0);

  // 3) Waste bins (0.6m x 0.6m x 1.0m)
  buildInstanced(new THREE.CylinderGeometry(0.28, 0.24, 0.95, 8), greenBinMat, bins, 0, 0.48, 0);
  buildInstanced(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 8), poleMat, bins, 0, 0.98, 0);

  // 4) Post boxes (red pillar box 0.5m x 1.35m)
  buildInstanced(new THREE.CylinderGeometry(0.25, 0.25, 1.32, 10), redBoxMat, postBoxes, 0, 0.66, 0);
  buildInstanced(new THREE.CylinderGeometry(0.28, 0.27, 0.14, 10), poleMat, postBoxes, 0, 1.34, 0);

  // 5) Drinking water points (1m x 1m x 1.25m basin + tap)
  buildInstanced(new THREE.BoxGeometry(0.92, 0.82, 0.75), steelMat, waterPoints, 0, 0.41, 0);
  buildInstanced(new THREE.BoxGeometry(0.76, 0.12, 0.55), waterMat, waterPoints, 0, 0.85, 0.04);
  buildInstanced(new THREE.BoxGeometry(0.12, 0.45, 0.14), steelMat, waterPoints, 0, 1.06, -0.26);

  // 6) Traffic signals (4–6m mast + R/Y/G housing)
  buildInstanced(new THREE.CylinderGeometry(0.1, 0.13, 4.8, 7), poleMat, signals, 0, 2.4, 0);
  buildInstanced(new THREE.BoxGeometry(0.42, 1.25, 0.38), poleMat, signals, 0, 4.5, 0.22);
  buildInstanced(new THREE.SphereGeometry(0.12, 8, 6), sigRedMat, signals, 0, 4.88, 0.4);
  buildInstanced(new THREE.SphereGeometry(0.12, 8, 6), sigAmberMat, signals, 0, 4.5, 0.4);
  buildInstanced(new THREE.SphereGeometry(0.12, 8, 6), sigGreenMat, signals, 0, 4.12, 0.4);

  // 7) Bus stops (6m x 2m x 2.8m shelter + bench + route sign)
  buildInstanced(new THREE.BoxGeometry(6.0, 0.2, 2.1), shelterRoofMat, busStops, 0, 2.7, 0);
  buildInstanced(new THREE.BoxGeometry(5.6, 2.45, 0.12), shelterGlassMat, busStops, 0, 1.32, -0.92);
  buildInstanced(new THREE.BoxGeometry(0.14, 2.6, 0.14), poleMat, busStops, -2.75, 1.3, 0.82);
  buildInstanced(new THREE.BoxGeometry(0.14, 2.6, 0.14), poleMat, busStops, 2.75, 1.3, 0.82);
  buildInstanced(new THREE.BoxGeometry(3.4, 0.12, 0.55), woodMat, busStops, -0.6, 0.5, -0.35);
  buildInstanced(new THREE.BoxGeometry(0.9, 0.65, 0.12), sigAmberMat, busStops, 2.55, 2.25, 0.86);

  return { group, disposables, lampGlowMat };
}
