import * as THREE from 'three';

export interface LodEntry {
  object: THREE.Object3D;
  high?: THREE.Object3D;
  mid?: THREE.Object3D;
  low?: THREE.Object3D;
  x: number;
  y: number;
  z: number;
  radius: number;
  highDist: number;
  midDist: number;
  cullDist: number;
  tier: 'high' | 'mid' | 'low' | 'culled';
}

const _frustum = new THREE.Frustum();
const _projScreen = new THREE.Matrix4();
const _sphere = new THREE.Sphere();

/**
 * Zero-GC camera-distance LOD + frustum culling manager.
 * Switches detail tiers smoothly and culls distant groups outside the camera frustum.
 */
export class WorldLodManager {
  private entries: LodEntry[] = [];
  private activeCount = 0;
  private culledCount = 0;

  public register(entry: Omit<LodEntry, 'tier'>): void {
    this.entries.push({ ...entry, tier: 'high' });
  }

  public clear(): void {
    this.entries.length = 0;
    this.activeCount = 0;
    this.culledCount = 0;
  }

  public update(camera: THREE.Camera, farCullScale = 1.0): { active: number; culled: number } {
    _projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreen);

    const cx = camera.position.x;
    const cy = camera.position.y;
    const cz = camera.position.z;

    let active = 0;
    let culled = 0;

    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      const dx = e.x - cx;
      const dy = e.y - cy;
      const dz = e.z - cz;
      const distSq = dx * dx + dy * dy + dz * dz;
      const maxCull = e.cullDist * farCullScale;

      if (distSq > maxCull * maxCull) {
        if (e.tier !== 'culled') {
          e.object.visible = false;
          e.tier = 'culled';
        }
        culled++;
        continue;
      }

      _sphere.center.set(e.x, e.y, e.z);
      _sphere.radius = e.radius;
      if (!_frustum.intersectsSphere(_sphere)) {
        if (e.tier !== 'culled') {
          e.object.visible = false;
          e.tier = 'culled';
        }
        culled++;
        continue;
      }

      const dist = Math.sqrt(distSq);
      let nextTier: 'high' | 'mid' | 'low' = 'high';
      if (dist > e.midDist * farCullScale) nextTier = 'low';
      else if (dist > e.highDist * farCullScale) nextTier = 'mid';

      if (e.tier !== nextTier) {
        e.object.visible = true;
        if (e.high) e.high.visible = nextTier === 'high';
        if (e.mid) e.mid.visible = nextTier === 'mid' || (!e.low && nextTier === 'low');
        if (e.low) e.low.visible = nextTier === 'low';
        e.tier = nextTier;
      }
      active++;
    }

    this.activeCount = active;
    this.culledCount = culled;
    return { active, culled };
  }

  public getStats(): { total: number; active: number; culled: number } {
    return {
      total: this.entries.length,
      active: this.activeCount,
      culled: this.culledCount,
    };
  }
}
