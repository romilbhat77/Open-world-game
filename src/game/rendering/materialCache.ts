import * as THREE from 'three';

const DEFAULT_COLOR = 0xcbd5e1;

const standardMaterialCache = new Map<string, THREE.MeshStandardMaterial>();
const lambertMaterialCache = new Map<string, THREE.MeshLambertMaterial>();

let sharedBlobShadowGeo: THREE.PlaneGeometry | null = null;
let sharedBlobShadowTex: THREE.CanvasTexture | null = null;
const blobShadowMatCache = new Map<string, THREE.MeshBasicMaterial>();

/**
 * Shared MeshStandardMaterial cache keyed by (color, roughness, metalness).
 * Defaults undefined color to 0xcbd5e1 so materials are safely deduplicated.
 * Keeps VRAM low on 4 GB RAM / integrated GPU laptops.
 */
export function getSharedStandardMaterial(
  color: number | undefined,
  roughness = 0.72,
  metalness = 0.05,
): THREE.MeshStandardMaterial {
  const safeColor = color ?? DEFAULT_COLOR;
  const r = Math.round(roughness * 100) / 100;
  const m = Math.round(metalness * 100) / 100;
  const key = `std_${safeColor}_${r}_${m}`;
  let mat = standardMaterialCache.get(key);
  if (!mat) {
    mat = new THREE.MeshStandardMaterial({
      color: safeColor,
      roughness: r,
      metalness: m,
    });
    standardMaterialCache.set(key, mat);
  }
  return mat;
}

/**
 * Shared fast MeshLambertMaterial cache for distant or minor static props
 * where specular highlights are unnecessary (massive fragment-shader savings).
 */
export function getSharedLambertMaterial(
  color: number | undefined,
  emissive?: number,
): THREE.MeshLambertMaterial {
  const safeColor = color ?? DEFAULT_COLOR;
  const key = `lam_${safeColor}_${emissive ?? 0}`;
  let mat = lambertMaterialCache.get(key);
  if (!mat) {
    mat = new THREE.MeshLambertMaterial({
      color: safeColor,
      emissive: emissive ?? 0x000000,
    });
    lambertMaterialCache.set(key, mat);
  }
  return mat;
}

/**
 * Returns the single shared GTA-style soft radial contact blob shadow texture.
 */
export function getSharedBlobShadowTexture(): THREE.CanvasTexture {
  if (sharedBlobShadowTex) return sharedBlobShadowTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(10, 14, 22, 0.62)');
  grad.addColorStop(0.52, 'rgba(10, 14, 22, 0.28)');
  grad.addColorStop(1, 'rgba(10, 14, 22, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  sharedBlobShadowTex = tex;
  return tex;
}

/**
 * Returns a shared lightweight blob shadow material with polygonOffset to avoid z-fighting.
 */
export function getSharedBlobShadowMaterial(opacity = 0.56): THREE.MeshBasicMaterial {
  const op = Math.round(THREE.MathUtils.clamp(opacity, 0.1, 0.95) * 100) / 100;
  const key = `blob_${op}`;
  let mat = blobShadowMatCache.get(key);
  if (!mat) {
    mat = new THREE.MeshBasicMaterial({
      map: getSharedBlobShadowTexture(),
      transparent: true,
      opacity: op,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    blobShadowMatCache.set(key, mat);
  }
  return mat;
}

/**
 * Shared unit flat disc PlaneGeometry (rotated horizontally).
 */
export function getSharedBlobShadowGeometry(): THREE.PlaneGeometry {
  if (!sharedBlobShadowGeo) {
    sharedBlobShadowGeo = new THREE.PlaneGeometry(2, 2);
    sharedBlobShadowGeo.rotateX(-Math.PI / 2);
  }
  return sharedBlobShadowGeo;
}

/**
 * Creates a GTA III / Vice City style soft contact blob shadow decal flat on yOffset (default +0.03m).
 * Reuses a single shared geometry, texture, and material instance (zero per-actor allocations).
 */
export function createBlobShadowMesh(
  radiusX: number,
  radiusZ = radiusX,
  yOffset = 0.03,
  opacity = 0.56,
): THREE.Mesh {
  const mesh = new THREE.Mesh(getSharedBlobShadowGeometry(), getSharedBlobShadowMaterial(opacity));
  mesh.name = 'blob_shadow_decal';
  mesh.scale.set(Math.max(0.2, radiusX), 1, Math.max(0.2, radiusZ));
  mesh.position.y = yOffset;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.renderOrder = 1;
  mesh.userData.noMerge = true;
  mesh.userData.isBlobShadow = true;
  return mesh;
}

/**
 * Safely disables castShadow on every mesh inside a subtree (buildings, trees, poles, traffic, NPCs).
 */
export function disableCastShadowDeep(root: THREE.Object3D): void {
  const stack: THREE.Object3D[] = [root];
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

/**
 * Returns the number of cached shared materials currently resident.
 */
export function getSharedMaterialCount(): number {
  return standardMaterialCache.size + lambertMaterialCache.size + blobShadowMatCache.size;
}
