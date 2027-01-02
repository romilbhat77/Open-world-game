import * as THREE from 'three';

export interface AddressSignPool {
  unitBoxGeo: THREE.BoxGeometry;
  postGeo: THREE.CylinderGeometry;
  postMat: THREE.MeshStandardMaterial;
  frameMat: THREE.MeshStandardMaterial;
  mats: Map<string, THREE.MeshStandardMaterial>;
  textures: THREE.CanvasTexture[];
  dispose: () => void;
}

export function createAddressSignPool(): AddressSignPool {
  const unitBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  const postGeo = new THREE.CylinderGeometry(0.11, 0.14, 3.6, 8);
  const postMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.6 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55, metalness: 0.3 });
  const mats = new Map<string, THREE.MeshStandardMaterial>();
  const textures: THREE.CanvasTexture[] = [];

  return {
    unitBoxGeo,
    postGeo,
    postMat,
    frameMat,
    mats,
    textures,
    dispose: () => {
      unitBoxGeo.dispose();
      postGeo.dispose();
      postMat.dispose();
      frameMat.dispose();
      mats.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      mats.clear();
      textures.length = 0;
    },
  };
}

function getPlaqueMat(
  pool: AddressSignPool,
  buildingNo: string,
  colonyName: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const key = `plq|${buildingNo}|${colonyName}|${accentHex}`;
  const cached = pool.mats.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 96;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 96);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 88);
  ctx.fillStyle = accentHex;
  ctx.fillRect(4, 4, 14, 88);

  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 30px sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(buildingNo.slice(0, 16), 26, 34);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(colonyName.slice(0, 22), 26, 70);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  pool.textures.push(tex);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.42,
    emissive: 0x1e293b,
    emissiveIntensity: 0.22,
  });
  pool.mats.set(key, mat);
  return mat;
}

function getColonyMat(
  pool: AddressSignPool,
  colonyName: string,
  subtitle: string,
  accentHex: string,
): THREE.MeshStandardMaterial {
  const key = `col|${colonyName}|${subtitle}|${accentHex}`;
  const cached = pool.mats.get(key);
  if (cached) return cached;

  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 384, 128);
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 7;
  ctx.strokeRect(6, 6, 372, 116);
  ctx.fillStyle = accentHex;
  ctx.fillRect(6, 6, 372, 12);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(colonyName.toUpperCase().slice(0, 24), 192, 52);

  ctx.fillStyle = '#fde68a';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText(subtitle.toUpperCase().slice(0, 30), 192, 94);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  pool.textures.push(tex);
  const mat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.38,
    emissive: 0x064e3b,
    emissiveIntensity: 0.16,
  });
  pool.mats.set(key, mat);
  return mat;
}

/**
 * Compact doorway address plaque mounted beside/above exterior entrances
 * e.g. "Shop No. 14" / "Main Bazaar"
 */
export function buildBuildingAddressPlaque(
  pool: AddressSignPool,
  buildingNo: string,
  colonyName: string,
  accentHex = '#fbbf24',
  width = 1.05,
): THREE.Group {
  const g = new THREE.Group();
  const h = width * 0.38;

  const backing = new THREE.Mesh(pool.unitBoxGeo, pool.frameMat);
  backing.scale.set(width + 0.06, h + 0.06, 0.05);
  g.add(backing);

  const face = new THREE.Mesh(pool.unitBoxGeo, getPlaqueMat(pool, buildingNo, colonyName, accentHex));
  face.scale.set(width, h, 0.02);
  face.position.z = 0.025;
  g.add(face);

  return g;
}

/**
 * Twin-post green roadside Colony / Sector Welcome Signboard
 */
export function buildColonyEntranceSign(
  pool: AddressSignPool,
  colonyName: string,
  subtitle: string,
  accentHex = '#fbbf24',
): THREE.Group {
  const g = new THREE.Group();
  const bw = 3.6;
  const bh = 1.22;

  for (const px of [-bw * 0.42, bw * 0.42]) {
    const post = new THREE.Mesh(pool.postGeo, pool.postMat);
    post.position.set(px, 1.8, 0);
    g.add(post);
  }

  const frame = new THREE.Mesh(pool.unitBoxGeo, pool.frameMat);
  frame.scale.set(bw + 0.14, bh + 0.14, 0.14);
  frame.position.y = 3.25;
  g.add(frame);

  const board = new THREE.Mesh(pool.unitBoxGeo, getColonyMat(pool, colonyName, subtitle, accentHex));
  board.scale.set(bw, bh, 0.18);
  board.position.y = 3.25;
  g.add(board);

  return g;
}
