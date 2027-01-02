import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export interface StaticMergeOptions {
  /** Sector grid size in world units for spatially grouped culling (default 140m). */
  sectorSize?: number;
  /** Object subtrees to never merge (doors, animated boats, animals, rides, NPCs, particles). */
  skipRoots?: Set<THREE.Object3D>;
  /** Materials whose meshes must remain separate. */
  skipMaterials?: Set<THREE.Material>;
  /** Disable castShadow on thin poles, wires, trims & small props below this bounding radius. */
  shadowRadiusThreshold?: number;
  /** Name prefix for created merged sector meshes. */
  namePrefix?: string;
}

const _tmpBox = new THREE.Box3();
const _tmpSize = new THREE.Vector3();
const _tmpCenter = new THREE.Vector3();
const _invRoot = new THREE.Matrix4();
const _relMatrix = new THREE.Matrix4();

/**
 * Returns true if a mesh is a thin pole, wire, railing, trim, or small prop
 * whose castShadow should be disabled for crisp, fast Intel-safe shadows.
 */
export function isThinOrSmallProp(mesh: THREE.Mesh, radiusThreshold = 1.2): boolean {
  const geo = mesh.geometry;
  if (!geo) return true;
  if (!geo.boundingSphere) geo.computeBoundingSphere();
  if (!geo.boundingBox) geo.computeBoundingBox();

  const s = mesh.scale;
  const maxScale = Math.max(Math.abs(s.x), Math.abs(s.y), Math.abs(s.z));
  const rad = (geo.boundingSphere?.radius ?? 0) * maxScale;
  if (rad > 0 && rad < radiusThreshold) return true;

  if (geo.boundingBox) {
    geo.boundingBox.getSize(_tmpSize);
    const sx = _tmpSize.x * Math.abs(s.x);
    const sy = _tmpSize.y * Math.abs(s.y);
    const sz = _tmpSize.z * Math.abs(s.z);
    // Sort dimensions ascending to detect thin poles/wires/pickets/trims
    const dims = [sx, sy, sz].sort((a, b) => a - b);
    // Very thin across two axes (poles, wires, drainpipes, balusters, fence pickets, railings)
    if (dims[1] < 0.38) return true;
    // Flat ground markings / thin strips
    if (dims[0] < 0.16 && dims[1] < 1.1) return true;
  }

  return false;
}

function isInsideSkippedSubtree(obj: THREE.Object3D, root: THREE.Object3D, skipRoots?: Set<THREE.Object3D>): boolean {
  let cur: THREE.Object3D | null = obj;
  let guard = 0;
  while (cur && cur !== root && guard++ < 200) {
    if (skipRoots?.has(cur)) return true;
    if (cur.userData?.noMerge || cur.userData?.interactive || cur.userData?.dynamic) return true;
    cur = cur.parent;
  }
  return false;
}

function hasValidAttributes(geo: THREE.BufferGeometry): boolean {
  const pos = geo.getAttribute('position');
  return Boolean(pos && pos.count > 0 && pos.itemSize === 3);
}

/**
 * Merges ONLY purely decorative, non-interactive static child meshes sharing the same
 * material within spatial sectors using BufferGeometryUtils.mergeGeometries.
 * Leaves interactive doors, vehicles, wheels, collectibles, InstancedMeshes,
 * SkinnedMeshes, transparent glass/decals, and animated subtrees 100% untouched.
 *
 * Returns newly created merged BufferGeometries so callers can dispose them cleanly.
 */
export function mergeStaticByMaterial(
  root: THREE.Object3D,
  options: StaticMergeOptions = {},
): THREE.BufferGeometry[] {
  const sectorSize = options.sectorSize ?? 140;
  const skipRoots = options.skipRoots;
  const skipMaterials = options.skipMaterials;
  const shadowRadiusThreshold = options.shadowRadiusThreshold ?? 1.25;
  const namePrefix = options.namePrefix ?? 'merged_static';

  root.updateMatrixWorld(true);
  _invRoot.copy(root.matrixWorld).invert();

  interface Candidate {
    mesh: THREE.Mesh;
    material: THREE.Material;
    castShadow: boolean;
    receiveShadow: boolean;
    renderOrder: number;
    sectorKey: string;
    relMatrix: THREE.Matrix4;
  }

  const buckets = new Map<string, Candidate[]>();

  const collect = (obj: THREE.Object3D) => {
    if (obj !== root) {
      if (skipRoots?.has(obj)) return;
      if (obj.userData?.noMerge || obj.userData?.interactive || obj.userData?.dynamic) return;
      if (!obj.visible) return;
    }

    const asMesh = obj as THREE.Mesh;
    if (
      asMesh.isMesh &&
      !(obj as THREE.InstancedMesh).isInstancedMesh &&
      !(obj as THREE.SkinnedMesh).isSkinnedMesh &&
      !Array.isArray(asMesh.material) &&
      asMesh.material &&
      !skipMaterials?.has(asMesh.material) &&
      !asMesh.material.transparent &&
      hasValidAttributes(asMesh.geometry)
    ) {
      // Disable castShadow on thin poles, wires, trims & small props
      if (asMesh.castShadow && isThinOrSmallProp(asMesh, shadowRadiusThreshold)) {
        asMesh.castShadow = false;
      }

      // Compute relative transform into `root` local space
      _relMatrix.multiplyMatrices(_invRoot, asMesh.matrixWorld);

      // Determine spatial sector from geometry bounds center in root space
      if (!asMesh.geometry.boundingBox) asMesh.geometry.computeBoundingBox();
      if (asMesh.geometry.boundingBox) {
        _tmpBox.copy(asMesh.geometry.boundingBox).applyMatrix4(_relMatrix);
        _tmpBox.getCenter(_tmpCenter);
      } else {
        _tmpCenter.setFromMatrixPosition(_relMatrix);
      }
      const sx = Math.floor(_tmpCenter.x / sectorSize);
      const sz = Math.floor(_tmpCenter.z / sectorSize);

      const g = asMesh.geometry;
      const hasNormal = Boolean(g.getAttribute('normal'));
      const hasUv = Boolean(g.getAttribute('uv') && g.getAttribute('uv').itemSize === 2);
      const hasColor = Boolean(g.getAttribute('color'));
      const hasUv1 = Boolean(g.getAttribute('uv1') && g.getAttribute('uv1').itemSize === 2);

      // Keep bucket signatures strictly matching so mergeGeometries never fails
      const castFlag = asMesh.castShadow ? 1 : 0;
      const recvFlag = asMesh.receiveShadow ? 1 : 0;
      const key = `${sx}_${sz}|${asMesh.material.uuid}|n${hasNormal ? 1 : 0}u${hasUv ? 1 : 0}c${hasColor ? 1 : 0}v${hasUv1 ? 1 : 0}|s${castFlag}${recvFlag}|r${asMesh.renderOrder}`;

      let list = buckets.get(key);
      if (!list) {
        list = [];
        buckets.set(key, list);
      }
      list.push({
        mesh: asMesh,
        material: asMesh.material,
        castShadow: asMesh.castShadow,
        receiveShadow: asMesh.receiveShadow,
        renderOrder: asMesh.renderOrder,
        sectorKey: `${sx}_${sz}`,
        relMatrix: _relMatrix.clone(),
      });
    }

    const children = obj.children;
    for (let i = 0; i < children.length; i++) {
      collect(children[i]);
    }
  };

  collect(root);

  const createdGeometries: THREE.BufferGeometry[] = [];
  const mergedGroup = new THREE.Group();
  mergedGroup.name = `${namePrefix}_batches`;
  let mergedBatchCount = 0;

  for (const [, items] of buckets) {
    if (items.length < 2) continue;

    // Double-check none of the items became part of a skipped subtree
    const valid = items.filter((it) => !isInsideSkippedSubtree(it.mesh, root, skipRoots));
    if (valid.length < 2) continue;

    const template = valid[0];
    const refGeo = template.mesh.geometry;
    const keepNormal = true; // always provide normals for consistent shading
    const keepUv = Boolean(refGeo.getAttribute('uv') && refGeo.getAttribute('uv').itemSize === 2);
    const keepColor = Boolean(refGeo.getAttribute('color'));
    const keepUv1 = Boolean(refGeo.getAttribute('uv1') && refGeo.getAttribute('uv1').itemSize === 2);
    const allowed = new Set<string>(['position']);
    if (keepNormal) allowed.add('normal');
    if (keepUv) allowed.add('uv');
    if (keepColor) allowed.add('color');
    if (keepUv1) allowed.add('uv1');

    const prepared: THREE.BufferGeometry[] = [];
    let abortBucket = false;

    for (let i = 0; i < valid.length; i++) {
      const it = valid[i];
      const raw = it.mesh.geometry;
      const g = raw.index ? raw.toNonIndexed() : raw.clone();

      // Strip extraneous attributes that would cause mergeGeometries mismatch
      for (const attrName of Object.keys(g.attributes)) {
        if (!allowed.has(attrName)) {
          g.deleteAttribute(attrName);
        }
      }
      g.applyMatrix4(it.relMatrix);
      if (keepNormal && !g.getAttribute('normal')) {
        g.computeVertexNormals();
      }
      // Verify attribute presence & itemSize match across bucket
      if (keepNormal && g.getAttribute('normal')?.itemSize !== 3) abortBucket = true;
      if (keepUv && g.getAttribute('uv')?.itemSize !== 2) abortBucket = true;
      if (keepColor && !g.getAttribute('color')) abortBucket = true;
      if (keepUv1 && g.getAttribute('uv1')?.itemSize !== 2) abortBucket = true;
      if (g.getAttribute('color') && g.getAttribute('color')?.itemSize !== refGeo.getAttribute('color')?.itemSize) {
        abortBucket = true;
      }

      prepared.push(g);
      if (abortBucket) break;
    }

    if (abortBucket) {
      for (const pg of prepared) pg.dispose();
      continue;
    }

    let merged: THREE.BufferGeometry | null = null;
    try {
      merged = mergeGeometries(prepared, false);
    } catch {
      merged = null;
    }
    for (const pg of prepared) pg.dispose();
    if (!merged) continue;

    merged.computeBoundingBox();
    merged.computeBoundingSphere();

    const batchMesh = new THREE.Mesh(merged, template.material);
    batchMesh.name = `${namePrefix}_${template.sectorKey}_${mergedBatchCount++}`;
    batchMesh.castShadow = template.castShadow;
    batchMesh.receiveShadow = template.receiveShadow;
    batchMesh.renderOrder = template.renderOrder;
    batchMesh.frustumCulled = true;
    batchMesh.matrixAutoUpdate = false;
    batchMesh.updateMatrix();
    mergedGroup.add(batchMesh);
    createdGeometries.push(merged);

    // Detach original unmerged static meshes cleanly
    for (let i = 0; i < valid.length; i++) {
      const m = valid[i].mesh;
      if (m.parent) m.parent.remove(m);
    }
  }

  if (mergedGroup.children.length > 0) {
    mergedGroup.matrixAutoUpdate = false;
    mergedGroup.updateMatrix();
    root.add(mergedGroup);

    // Prune completely empty static Group containers (never prune skipRoots or root)
    const pruneEmpty = (obj: THREE.Object3D) => {
      for (let i = obj.children.length - 1; i >= 0; i--) {
        const ch = obj.children[i];
        if (ch === mergedGroup || skipRoots?.has(ch)) continue;
        if (ch.userData?.noMerge || ch.userData?.interactive || ch.userData?.dynamic) continue;
        pruneEmpty(ch);
        if (
          ch.type === 'Group' &&
          ch.children.length === 0 &&
          !skipRoots?.has(ch)
        ) {
          obj.remove(ch);
        }
      }
    };
    pruneEmpty(root);
  }

  return createdGeometries;
}
