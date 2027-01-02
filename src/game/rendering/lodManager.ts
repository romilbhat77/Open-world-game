import * as THREE from 'three';
import type { RenderDistanceTiers } from '../worldConfig';

export type LodTierCategory = 'TerrainLandmark' | 'Building' | 'DynamicActor' | 'SmallClutter';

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
  category?: LodTierCategory;
  onCullChange?: (culled: boolean) => void;
  tier: 'high' | 'mid' | 'low' | 'culled';
}

const _frustum = new THREE.Frustum();
const _projScreen = new THREE.Matrix4();
const _sphere = new THREE.Sphere();
const _camPos = new THREE.Vector3();
const _objPos = new THREE.Vector3();

/**
 * Throttled (150ms), zero-GC tiered distance & frustum culling manager.
 * Categorizes world objects into 4 tiers scaled proportionally from the active Render Distance:
 *  - TerrainLandmark (~1.35x base)
 *  - Building (1.0x base)
 *  - DynamicActor (~0.55x base)
 *  - SmallClutter (~0.22x base)
 */
export class WorldLodManager {
  private entries: LodEntry[] = [];
  private activeCount = 0;
  private culledCount = 0;
  private lastUpdateMs = -1000;
  private readonly throttleMs = 150;

  public register(entry: Omit<LodEntry, 'tier'>): void {
    entry.object.frustumCulled = true;
    this.entries.push({ ...entry, tier: 'high' });
  }

  public clear(): void {
    this.entries.length = 0;
    this.activeCount = 0;
    this.culledCount = 0;
    this.lastUpdateMs = -1000;
  }

  private getCutoffForEntry(e: LodEntry, tiers: RenderDistanceTiers): number {
    switch (e.category) {
      case 'TerrainLandmark':
        return tiers.tier1TerrainLandmark + e.radius * 0.5;
      case 'Building':
        return tiers.tier2Building + e.radius * 0.5;
      case 'DynamicActor':
        return tiers.tier3DynamicActor + e.radius * 0.4;
      case 'SmallClutter':
        return tiers.tier4SmallClutter + e.radius * 0.25;
      default:
        return (e.cullDist / 300) * tiers.base;
    }
  }

  public update(
    camera: THREE.Camera,
    tiers: RenderDistanceTiers,
    nowMs = 0,
    force = false,
  ): { active: number; culled: number } {
    if (!force && nowMs > 0 && nowMs - this.lastUpdateMs < this.throttleMs) {
      return { active: this.activeCount, culled: this.culledCount };
    }
    this.lastUpdateMs = nowMs;

    _projScreen.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    _frustum.setFromProjectionMatrix(_projScreen);
    camera.getWorldPosition(_camPos);

    let active = 0;
    let culled = 0;

    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      _objPos.set(e.x, e.y, e.z);
      const distSq = _camPos.distanceToSquared(_objPos);
      const maxCull = this.getCutoffForEntry(e, tiers);

      if (distSq > maxCull * maxCull) {
        if (e.tier !== 'culled') {
          e.object.visible = false;
          e.tier = 'culled';
          e.onCullChange?.(true);
        }
        culled++;
        continue;
      }

      _sphere.center.copy(_objPos);
      _sphere.radius = e.radius;
      if (!_frustum.intersectsSphere(_sphere)) {
        if (e.tier !== 'culled') {
          e.object.visible = false;
          e.tier = 'culled';
          e.onCullChange?.(true);
        }
        culled++;
        continue;
      }

      const midCutoff = maxCull * 0.72;
      const highCutoff = maxCull * 0.42;
      let nextTier: 'high' | 'mid' | 'low' = 'high';
      if (distSq > midCutoff * midCutoff) nextTier = 'low';
      else if (distSq > highCutoff * highCutoff) nextTier = 'mid';

      if (e.tier !== nextTier) {
        const wasCulled = e.tier === 'culled';
        e.object.visible = true;
        if (e.high) e.high.visible = nextTier === 'high';
        if (e.mid) e.mid.visible = nextTier === 'mid' || (!e.low && nextTier === 'low');
        if (e.low) e.low.visible = nextTier === 'low';
        e.tier = nextTier;
        if (wasCulled) e.onCullChange?.(false);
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
