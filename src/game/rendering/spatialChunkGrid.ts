import * as THREE from 'three';
import { mergeStaticByMaterial } from './staticMeshMerger';

export interface SpatialChunkStats {
  totalChunks: number;
  activeChunks: number;
  culledChunks: number;
  activeObjects: number;
  mergedGeometries: number;
}

const _box = new THREE.Box3();
const _center = new THREE.Vector3();
const _size = new THREE.Vector3();

/**
 * Minecraft / BGMI / Free Fire style 96m x 96m spatial chunk grid.
 *
 * - Partitions static city blocks, buildings, trees, poles, and props into
 *   named THREE.Group cells ("chunkX_chunkZ").
 * - Runs per-chunk static material batching via BufferGeometryUtils.mergeGeometries
 *   (matrixAutoUpdate = false, frustumCulled = true, castShadow = false) to drive
 *   draw calls well below 200.
 * - Supports async time-sliced chunk meshing so startup never freezes the UI.
 * - Re-evaluates active chunk visibility only when the player moves >= 16m
 *   (zero per-frame traversal).
 */
export class SpatialChunkGrid {
  public readonly root: THREE.Group;
  public readonly chunkSize: number;
  public readonly activeRadiusChunks: number;

  private chunks = new Map<string, { cx: number; cz: number; centerX: number; centerZ: number; group: THREE.Group; merged: boolean }>();
  private smallClutter: Array<{ obj: THREE.Object3D; x: number; z: number; visible: boolean }> = [];
  private createdGeometries: THREE.BufferGeometry[] = [];
  private lastPlayerX = Number.NaN;
  private lastPlayerZ = Number.NaN;
  private lastClutterX = Number.NaN;
  private lastClutterZ = Number.NaN;
  private activeChunkCount = 0;
  private totalObjects = 0;
  private activeRadiusMeters = 240;

  constructor(chunkSize = 96, activeRadiusChunks = 3) {
    this.chunkSize = chunkSize;
    this.activeRadiusChunks = activeRadiusChunks;
    this.root = new THREE.Group();
    this.root.name = 'spatial_chunk_grid';
    this.root.matrixAutoUpdate = false;
    this.root.updateMatrix();
  }

  public clear(): void {
    for (const g of this.createdGeometries) {
      g.dispose();
    }
    this.createdGeometries.length = 0;
    for (const cell of this.chunks.values()) {
      this.root.remove(cell.group);
    }
    this.chunks.clear();
    this.smallClutter.length = 0;
    this.lastPlayerX = Number.NaN;
    this.lastPlayerZ = Number.NaN;
    this.lastClutterX = Number.NaN;
    this.lastClutterZ = Number.NaN;
    this.activeChunkCount = 0;
    this.totalObjects = 0;
  }

  private getOrCreateChunk(cx: number, cz: number): THREE.Group {
    const key = `${cx}_${cz}`;
    let cell = this.chunks.get(key);
    if (!cell) {
      const g = new THREE.Group();
      g.name = key;
      g.visible = false;
      cell = {
        cx,
        cz,
        centerX: (cx + 0.5) * this.chunkSize,
        centerZ: (cz + 0.5) * this.chunkSize,
        group: g,
        merged: false,
      };
      this.chunks.set(key, cell);
      this.root.add(g);
    }
    return cell.group;
  }

  private disableStaticShadows(obj: THREE.Object3D): void {
    const stack: THREE.Object3D[] = [obj];
    let guard = 0;
    while (stack.length > 0 && guard++ < 250) {
      const cur = stack.pop()!;
      if ((cur as THREE.Mesh).isMesh) {
        (cur as THREE.Mesh).castShadow = false;
      }
      const ch = cur.children;
      for (let i = 0; i < ch.length; i++) {
        stack.push(ch[i]);
      }
    }
  }

  private containsProtected(obj: THREE.Object3D, skipRoots: Set<THREE.Object3D>): boolean {
    if (skipRoots.has(obj)) return true;
    if (obj.userData?.noLodCull || obj.userData?.noChunk || obj.userData?.dynamic || obj.userData?.interactive) {
      return true;
    }
    const stack: THREE.Object3D[] = [obj];
    let guard = 0;
    while (stack.length > 0 && guard++ < 25000) {
      const cur = stack.pop()!;
      if (skipRoots.has(cur)) return true;
      if (cur.userData?.dynamic || cur.userData?.interactive || cur.userData?.noChunk) return true;
      for (let i = 0; i < cur.children.length; i++) {
        stack.push(cur.children[i]);
      }
    }
    // If subtree was larger than our safety guard, treat as protected to avoid accidental reparenting
    return stack.length > 0;
  }

  /**
   * Moves static objects from a container group into 96m x 96m chunk groups
   * while preserving exact world transforms via Group.attach().
   * Protected / dynamic / world-spanning terrain objects stay untouched in place.
   */
  public ingestStaticTree(
    container: THREE.Object3D,
    skipRoots: Set<THREE.Object3D>,
    options?: { forceSmallClutter?: boolean; maxSpan?: number },
  ): void {
    const maxSpan = options?.maxSpan ?? 180;
    const forceSmall = options?.forceSmallClutter ?? false;
    container.updateMatrixWorld(true);

    const visit = (parent: THREE.Object3D, depth: number): void => {
      const snapshot = parent.children.slice();
      for (let i = 0; i < snapshot.length; i++) {
        const child = snapshot[i];
        if (!child || skipRoots.has(child)) continue;
        if (
          child.userData?.noLodCull ||
          child.userData?.noChunk ||
          child.userData?.dynamic ||
          child.userData?.interactive ||
          child.frustumCulled === false
        ) {
          continue;
        }
        const isInst = Boolean((child as THREE.InstancedMesh).isInstancedMesh);
        if (isInst) {
          _box.setFromObject(child);
          if (_box.isEmpty()) continue;
          _box.getSize(_size);
          if (_size.x > maxSpan || _size.z > maxSpan) continue;
          _box.getCenter(_center);
          const cx = Math.floor(_center.x / this.chunkSize);
          const cz = Math.floor(_center.z / this.chunkSize);
          const chunkGroup = this.getOrCreateChunk(cx, cz);
          child.castShadow = false;
          child.frustumCulled = true;
          chunkGroup.attach(child);
          this.totalObjects++;
          if (forceSmall || child.userData?.lodCategory === 'SmallClutter') {
            this.smallClutter.push({ obj: child, x: _center.x, z: _center.z, visible: true });
          }
          continue;
        }

        if (this.containsProtected(child, skipRoots)) {
          if (child.children.length > 0 && depth < 8) {
            visit(child, depth + 1);
          }
          continue;
        }

        _box.setFromObject(child);
        if (_box.isEmpty()) continue;
        _box.getSize(_size);

        if ((_size.x > this.chunkSize * 1.15 || _size.z > this.chunkSize * 1.15) && child.children.length > 1 && depth < 8) {
          visit(child, depth + 1);
          continue;
        }

        if (_size.x > maxSpan || _size.z > maxSpan) continue;

        _box.getCenter(_center);
        const cx = Math.floor(_center.x / this.chunkSize);
        const cz = Math.floor(_center.z / this.chunkSize);
        const chunkGroup = this.getOrCreateChunk(cx, cz);
        this.disableStaticShadows(child);
        child.frustumCulled = true;
        chunkGroup.attach(child);
        this.totalObjects++;

        if (forceSmall || child.userData?.lodCategory === 'SmallClutter') {
          this.smallClutter.push({ obj: child, x: _center.x, z: _center.z, visible: true });
        }
      }
    };

    visit(container, 0);
  }

  /**
   * Synchronously merges purely static meshes inside a single chunk group by material
   * (matrixAutoUpdate = false, frustumCulled = true, castShadow = false).
   */
  private mergeSingleChunk(key: string, cell: { group: THREE.Group; merged: boolean }, skipRoots: Set<THREE.Object3D>): void {
    if (cell.merged) return;
    cell.merged = true;
    const geos = mergeStaticByMaterial(cell.group, {
      sectorSize: this.chunkSize,
      skipRoots,
      shadowRadiusThreshold: 999, // disable castShadow on all static chunk geometry (GTA blob shadows + optional High)
      namePrefix: `chunk_${key}`,
    });
    for (let i = 0; i < geos.length; i++) {
      this.createdGeometries.push(geos[i]);
    }
    // Freeze static transform matrices on chunk group and all static child meshes
    // to eliminate uniformMatrix4fv recalculation/upload overhead every frame
    const freezeNode = (obj: THREE.Object3D) => {
      if (skipRoots.has(obj) || obj.userData?.dynamic || obj.userData?.interactive) return;
      obj.updateMatrix();
      obj.matrixAutoUpdate = false;
      const ch = obj.children;
      for (let i = 0; i < ch.length; i++) {
        freezeNode(ch[i]);
      }
    };
    freezeNode(cell.group);
  }

  /**
   * Temporarily makes all chunk groups visible so renderer.compile(scene, camera)
   * can pre-warm every shader program once during startup loading.
   */
  public prewarmWithAllVisible(compileFn: () => void): void {
    const prev: Array<[THREE.Object3D, boolean]> = [];
    for (const [, cell] of this.chunks) {
      prev.push([cell.group, cell.group.visible]);
      cell.group.visible = true;
    }
    const prevRoot = this.root.visible;
    this.root.visible = true;
    try {
      compileFn();
    } finally {
      this.root.visible = prevRoot;
      for (let i = 0; i < prev.length; i++) {
        prev[i][0].visible = prev[i][1];
      }
    }
  }

  /**
   * Synchronously merges only the visible spawn-area chunks immediately so the first frame
   * renders with batched draw calls (< 220) before offscreen chunks merge asynchronously.
   */
  public mergeActiveChunksSync(playerX: number, playerZ: number, skipRoots: Set<THREE.Object3D>): void {
    const maxReach = this.activeRadiusMeters + this.chunkSize * 0.5;
    const maxReachSq = maxReach * maxReach;
    for (const [key, cell] of this.chunks) {
      if (cell.merged) continue;
      const dx = cell.centerX - playerX;
      const dz = cell.centerZ - playerZ;
      if (dx * dx + dz * dz <= maxReachSq) {
        this.mergeSingleChunk(key, cell, skipRoots);
      }
    }
  }

  /**
   * Async time-sliced chunk meshing: merges static decorative geometry inside every
   * 96m x 96m chunk while yielding to the browser every ~15ms so Chrome UI never locks up.
   */
  public async mergeChunksTimeSliced(skipRoots: Set<THREE.Object3D>, isCancelled?: () => boolean): Promise<void> {
    let sliceStart = performance.now();
    for (const [key, cell] of this.chunks) {
      if (isCancelled?.()) return;
      if (cell.merged) continue;
      this.mergeSingleChunk(key, cell, skipRoots);
      if (performance.now() - sliceStart >= 15) {
        await new Promise<void>((r) => setTimeout(r, 12));
        sliceStart = performance.now();
      }
    }
  }

  /**
   * Updates the active render radius (meters) cleanly with zero scene.traverse() calls.
   */
  public setRenderDistance(buildingDist: number): void {
    this.activeRadiusMeters = Math.max(96, buildingDist);
  }

  /**
   * Updates chunk visibility ONLY when player moves >= 16m from the last check
   * (or when forced after a render-distance slider change).
   * Also hides small clutter (wires, signs, curbs, rocks) past tier4SmallClutter.
   */
  public update(playerX: number, playerZ: number, smallClutterDist = 52, force = false): void {
    const movedChunk =
      Number.isNaN(this.lastPlayerX) ||
      (playerX - this.lastPlayerX) * (playerX - this.lastPlayerX) +
        (playerZ - this.lastPlayerZ) * (playerZ - this.lastPlayerZ) >= 256; // 16m threshold

    if (force || movedChunk) {
      this.lastPlayerX = playerX;
      this.lastPlayerZ = playerZ;
      let active = 0;
      const halfChunk = this.chunkSize * 0.5;
      const maxReach = this.activeRadiusMeters + halfChunk;
      const maxReachSq = maxReach * maxReach;
      for (const cell of this.chunks.values()) {
        const dx = cell.centerX - playerX;
        const dz = cell.centerZ - playerZ;
        const visible = dx * dx + dz * dz <= maxReachSq;
        if (cell.group.visible !== visible) {
          cell.group.visible = visible;
        }
        if (visible) active++;
      }
      this.activeChunkCount = active;
    }

    const movedClutter =
      Number.isNaN(this.lastClutterX) ||
      (playerX - this.lastClutterX) * (playerX - this.lastClutterX) +
        (playerZ - this.lastClutterZ) * (playerZ - this.lastClutterZ) >= 256; // 16m threshold

    if (force || movedClutter) {
      this.lastClutterX = playerX;
      this.lastClutterZ = playerZ;
      const maxSq = smallClutterDist * smallClutterDist;
      for (let i = 0; i < this.smallClutter.length; i++) {
        const item = this.smallClutter[i];
        const dx = item.x - playerX;
        const dz = item.z - playerZ;
        const vis = dx * dx + dz * dz <= maxSq;
        if (item.visible !== vis) {
          item.visible = vis;
          item.obj.visible = vis;
        }
      }
    }
  }

  public getStats(): SpatialChunkStats {
    return {
      totalChunks: this.chunks.size,
      activeChunks: this.activeChunkCount,
      culledChunks: Math.max(0, this.chunks.size - this.activeChunkCount),
      activeObjects: this.totalObjects,
      mergedGeometries: this.createdGeometries.length,
    };
  }
}
