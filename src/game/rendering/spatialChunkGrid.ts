import * as THREE from 'three';

export interface SpatialChunkStats {
  totalChunks: number;
  activeChunks: number;
  culledChunks: number;
  activeObjects: number;
}

const _box = new THREE.Box3();
const _center = new THREE.Vector3();
const _size = new THREE.Vector3();

/**
 * BGMI / Free Fire style 100m x 100m spatial chunk grid.
 * Partitions static city blocks, buildings, trees, poles, and props into
 * named THREE.Group cells ("chunkX_chunkZ"). Only cells within a 2-chunk
 * radius (~160m) of the player are set visible = true; every other cell
 * stays visible = false so Three.js skips them with zero draw calls.
 *
 * Visibility is ONLY re-evaluated when the player crosses into a new 100m
 * grid cell (zero per-frame overhead).
 */
export class SpatialChunkGrid {
  public readonly root: THREE.Group;
  public readonly chunkSize: number;
  public readonly activeRadiusChunks: number;

  private chunks = new Map<string, { cx: number; cz: number; group: THREE.Group }>();
  private smallClutter: Array<{ obj: THREE.Object3D; x: number; z: number; visible: boolean }> = [];
  private lastPlayerChunkX = Number.NaN;
  private lastPlayerChunkZ = Number.NaN;
  private lastClutterX = Number.NaN;
  private lastClutterZ = Number.NaN;
  private activeChunkCount = 0;
  private totalObjects = 0;

  constructor(chunkSize = 100, activeRadiusChunks = 2) {
    this.chunkSize = chunkSize;
    this.activeRadiusChunks = activeRadiusChunks;
    this.root = new THREE.Group();
    this.root.name = 'spatial_chunk_grid';
  }

  public clear(): void {
    for (const cell of this.chunks.values()) {
      this.root.remove(cell.group);
    }
    this.chunks.clear();
    this.smallClutter.length = 0;
    this.lastPlayerChunkX = Number.NaN;
    this.lastPlayerChunkZ = Number.NaN;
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
      cell = { cx, cz, group: g };
      this.chunks.set(key, cell);
      this.root.add(g);
    }
    return cell.group;
  }

  private containsProtected(obj: THREE.Object3D, skipRoots: Set<THREE.Object3D>): boolean {
    if (skipRoots.has(obj)) return true;
    if (obj.userData?.noLodCull || obj.userData?.noChunk || obj.userData?.dynamic || obj.userData?.interactive) {
      return true;
    }
    const stack: THREE.Object3D[] = [obj];
    let guard = 0;
    while (stack.length > 0 && guard++ < 4000) {
      const cur = stack.pop()!;
      if (skipRoots.has(cur)) return true;
      if (cur.userData?.dynamic || cur.userData?.interactive || cur.userData?.noChunk) return true;
      for (let i = 0; i < cur.children.length; i++) {
        stack.push(cur.children[i]);
      }
    }
    return false;
  }

  /**
   * Moves static objects from a container group into 100m x 100m chunk groups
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
      // Snapshot children because attach() mutates parent.children
      const snapshot = parent.children.slice();
      for (let i = 0; i < snapshot.length; i++) {
        const child = snapshot[i];
        if (!child || skipRoots.has(child)) continue;
        if (child.userData?.noLodCull || child.userData?.noChunk || child.userData?.dynamic || child.userData?.interactive || child.frustumCulled === false) {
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
          child.frustumCulled = true;
          chunkGroup.attach(child);
          this.totalObjects++;
          if (forceSmall || child.userData?.lodCategory === 'SmallClutter') {
            this.smallClutter.push({ obj: child, x: _center.x, z: _center.z, visible: true });
          }
          continue;
        }

        // If this node holds protected animated/interactive descendants, recurse deeper
        // so static siblings inside the same group still get chunk-culled!
        if (this.containsProtected(child, skipRoots)) {
          if (child.children.length > 0 && depth < 4) {
            visit(child, depth + 1);
          }
          continue;
        }

        _box.setFromObject(child);
        if (_box.isEmpty()) continue;
        _box.getSize(_size);

        // Large composite group spanning > 110m: split into child buildings/props
        if ((_size.x > 110 || _size.z > 110) && child.children.length > 1 && depth < 4) {
          visit(child, depth + 1);
          continue;
        }

        // World-spanning terrain / lake / ocean / highway stays always mounted
        if (_size.x > maxSpan || _size.z > maxSpan) continue;

        _box.getCenter(_center);
        const cx = Math.floor(_center.x / this.chunkSize);
        const cz = Math.floor(_center.z / this.chunkSize);
        const chunkGroup = this.getOrCreateChunk(cx, cz);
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
   * Updates chunk visibility ONLY when player crosses into a new 100m grid cell.
   * Also hides small clutter (wires, signs, rocks, minor street props) beyond 55m.
   */
  public update(playerX: number, playerZ: number, smallClutterDist = 55, force = false): void {
    const px = Math.floor(playerX / this.chunkSize);
    const pz = Math.floor(playerZ / this.chunkSize);

    if (force || px !== this.lastPlayerChunkX || pz !== this.lastPlayerChunkZ) {
      this.lastPlayerChunkX = px;
      this.lastPlayerChunkZ = pz;
      let active = 0;
      const r = this.activeRadiusChunks;
      for (const cell of this.chunks.values()) {
        const visible = Math.abs(cell.cx - px) <= r && Math.abs(cell.cz - pz) <= r;
        if (cell.group.visible !== visible) {
          cell.group.visible = visible;
        }
        if (visible) active++;
      }
      this.activeChunkCount = active;
    }

    // Small clutter check only when player moves >= 4m (zero wasted churn when standing still)
    const movedClutter =
      Number.isNaN(this.lastClutterX) ||
      (playerX - this.lastClutterX) * (playerX - this.lastClutterX) +
        (playerZ - this.lastClutterZ) * (playerZ - this.lastClutterZ) >= 16;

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
    };
  }
}
