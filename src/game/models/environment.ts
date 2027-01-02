import * as THREE from 'three';
import { GameTextures } from '../textures';
import { CabinPlacement, IceZone, LakeZone, LightingMood, PropPlacement, SchoolPlacement } from '../levels';
import { mergeStaticByMaterial } from '../rendering/staticMeshMerger';

export interface WorldRefs {
  group: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  lanternMaterials: THREE.MeshStandardMaterial[];
  lanternLights: THREE.PointLight[];
  chimneyTips: THREE.Vector3[];
  waterMeshes: THREE.Mesh[];
  bobbingBoats: Array<{ group: THREE.Group; baseY: number; phase: number }>;
  dispose: () => void;
}

export interface BellInstance {
  group: THREE.Group;
  x: number;
  z: number;
  collected: boolean;
  baseY: number;
  phase: number;
}

export function buildVillageProps(
  textures: GameTextures,
  cabins: CabinPlacement[],
  lamps: PropPlacement[],
  snowmen: PropPlacement[],
  icePatches: IceZone[],
  lakes: LakeZone[],
  houseboats: PropPlacement[],
  shikaras: PropPlacement[],
  school: SchoolPlacement,
  hasKiosk: { x: number; z: number } | undefined,
  mood: LightingMood,
): WorldRefs {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const lanternMaterials: THREE.MeshStandardMaterial[] = [];
  const lanternLights: THREE.PointLight[] = [];
  const chimneyTips: THREE.Vector3[] = [];
  const waterMeshes: THREE.Mesh[] = [];
  const bobbingBoats: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];

  const stoneBaseMat = track(new THREE.MeshStandardMaterial({ color: 0x5c646d, roughness: 0.9, metalness: 0.05 }));
  const snowCapMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf4f8fc,
      roughness: 0.88,
      metalness: 0.0,
      map: textures.snowMap,
    }),
  );
  const woodDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x4b3628, roughness: 0.82, metalness: 0.04 }));
  const woodCarvedMat = track(new THREE.MeshStandardMaterial({ color: 0x6e4f3a, roughness: 0.78 }));
  const brickMat = track(new THREE.MeshStandardMaterial({ color: 0x82473b, roughness: 0.9, metalness: 0.02 }));
  const windowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffe4b3,
      emissive: 0xffb347,
      emissiveIntensity: mood.windowGlow,
      roughness: 0.25,
    }),
  );
  windowMaterials.push(windowMat);

  const lanternGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff0cc,
      emissive: 0xffb84d,
      emissiveIntensity: 1.5 + mood.lanternIntensity * 0.45,
      roughness: 0.18,
    }),
  );
  lanternMaterials.push(lanternGlassMat);

  const contactShadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.46,
    }),
  );

  // Lakes (Dal Lake & Nigeen Pond with shimmering teal water & stone embankment edges!)
  const waterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      map: textures.waterMap,
      roughness: 0.14,
      metalness: 0.12,
      clearcoat: 0.9,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.92,
    }),
  );
  for (const lk of lakes) {
    const waterGeo = track(new THREE.PlaneGeometry(lk.w, lk.d));
    waterGeo.rotateX(-Math.PI / 2);
    const water = new THREE.Mesh(waterGeo, waterMat);
    water.position.set(lk.cx, -0.02, lk.cz);
    water.receiveShadow = true;
    group.add(water);
    waterMeshes.push(water);

    // Subtle stone retaining embankment wall around lake edges
    const wallH = 0.28;
    const thick = 0.55;
    const emGeoNS = track(new THREE.BoxGeometry(lk.w + thick * 2, wallH, thick));
    const emGeoEW = track(new THREE.BoxGeometry(thick, wallH, lk.d));
    const north = new THREE.Mesh(emGeoNS, stoneBaseMat);
    north.position.set(lk.cx, 0.0, lk.cz - lk.d * 0.5);
    const south = new THREE.Mesh(emGeoNS, stoneBaseMat);
    south.position.set(lk.cx, 0.0, lk.cz + lk.d * 0.5);
    const west = new THREE.Mesh(emGeoEW, stoneBaseMat);
    west.position.set(lk.cx - lk.w * 0.5, 0.0, lk.cz);
    const east = new THREE.Mesh(emGeoEW, stoneBaseMat);
    east.position.set(lk.cx + lk.w * 0.5, 0.0, lk.cz);
    group.add(north, south, west, east);
  }

  // Iconic Wooden Kashmiri Houseboats moored on Dal Lake
  houseboats.forEach((hb, idx) => {
    const boat = new THREE.Group();
    const s = hb.scale ?? 1.0;

    // Wide cedar flat hull
    const hull = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.58, 6.4)), woodDarkMat);
    hull.position.y = 0.16;
    hull.castShadow = true;
    boat.add(hull);

    // Ornate floating cabin superstructure
    const superBody = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 1.35, 4.9)), woodCarvedMat);
    superBody.position.set(0, 1.08, -0.2);
    superBody.castShadow = true;
    boat.add(superBody);

    // Front veranda posts
    for (const dir of [-0.82, 0.82]) {
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.06, 1.28, 6)), woodDarkMat);
      post.position.set(dir, 1.05, 2.75);
      boat.add(post);
    }

    // Pitched Kashmiri tin roof + plump snow blanket
    const roofGeo = track(new THREE.ConeGeometry(1.65, 0.9, 4));
    roofGeo.rotateY(Math.PI / 4);
    roofGeo.scale(1.0, 1.0, 2.65);
    const roof = new THREE.Mesh(roofGeo, track(new THREE.MeshStandardMaterial({ color: 0x3a4852, roughness: 0.72 })));
    roof.position.set(0, 2.15, 0.0);
    roof.castShadow = true;
    boat.add(roof);

    const snowRoofGeo = track(new THREE.ConeGeometry(1.48, 0.5, 4));
    snowRoofGeo.rotateY(Math.PI / 4);
    snowRoofGeo.scale(1.0, 1.0, 2.5);
    const snowRoof = new THREE.Mesh(snowRoofGeo, snowCapMat);
    snowRoof.position.set(0, 2.42, 0.0);
    boat.add(snowRoof);

    // Warm glowing houseboat windows on both sides
    const wGeo = track(new THREE.BoxGeometry(0.08, 0.56, 0.68));
    for (const side of [-1, 1]) {
      for (const wz of [-1.4, -0.2, 1.0]) {
        const win = new THREE.Mesh(wGeo, windowMat);
        win.position.set(side * 0.97, 1.12, wz);
        boat.add(win);
      }
    }

    boat.position.set(hb.x, 0.06, hb.z);
    boat.rotation.y = hb.rot ?? 0;
    boat.scale.setScalar(s);
    group.add(boat);
    bobbingBoats.push({ group: boat, baseY: 0.06, phase: idx * 1.4 });
  });

  // Charming Kashmiri Shikara Boats gliding gently on the lakes
  const canopyMat = track(new THREE.MeshStandardMaterial({ color: 0x9c3730, roughness: 0.75 }));
  shikaras.forEach((sh, idx) => {
    const sk = new THREE.Group();
    const s = sh.scale ?? 1.0;

    const hullGeo = track(new THREE.BoxGeometry(0.76, 0.24, 3.1));
    const hull = new THREE.Mesh(hullGeo, woodDarkMat);
    hull.position.y = 0.08;
    sk.add(hull);

    // Pointed bow & stern prows
    const prowGeo = track(new THREE.ConeGeometry(0.38, 0.9, 4));
    prowGeo.rotateX(Math.PI / 2);
    prowGeo.rotateZ(Math.PI / 4);
    const bow = new THREE.Mesh(prowGeo, woodDarkMat);
    bow.position.set(0, 0.14, 1.9);
    sk.add(bow);
    const stern = new THREE.Mesh(prowGeo, woodDarkMat);
    stern.rotation.y = Math.PI;
    stern.position.set(0, 0.14, -1.9);
    sk.add(stern);

    // Crimson canopy with 4 slim poles
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.12, 1.4)), canopyMat);
    roof.position.y = 0.74;
    sk.add(roof);
    for (const px of [-0.36, 0.36]) {
      for (const pz of [-0.58, 0.58]) {
        const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 6)), woodDarkMat);
        pole.position.set(px, 0.44, pz);
        sk.add(pole);
      }
    }

    sk.position.set(sh.x, 0.04, sh.z);
    sk.rotation.y = sh.rot ?? 0;
    sk.scale.setScalar(s);
    group.add(sk);
    bobbingBoats.push({ group: sk, baseY: 0.04, phase: idx * 2.1 + 0.5 });
  });

  // Grand Civic Kashmir Public School Complex
  {
    const sch = new THREE.Group();
    const creamMat = track(new THREE.MeshStandardMaterial({ color: 0xdccbb2, roughness: 0.78 }));
    const brickAccentMat = track(new THREE.MeshStandardMaterial({ color: 0x8f4338, roughness: 0.85 }));
    const roofMat = track(new THREE.MeshStandardMaterial({ color: 0x2d4b44, roughness: 0.72 }));

    // Wide stone foundation terrace
    const terrace = new THREE.Mesh(track(new THREE.BoxGeometry(10.8, 0.48, 6.2)), stoneBaseMat);
    terrace.position.y = 0.24;
    terrace.castShadow = true;
    terrace.receiveShadow = true;
    sch.add(terrace);

    // Main two-story school wing
    const mainBody = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 4.4, 5.2)), creamMat);
    mainBody.position.y = 2.68;
    mainBody.castShadow = true;
    mainBody.receiveShadow = true;
    sch.add(mainBody);

    // Lower brick wainscot trim
    const wainscot = new THREE.Mesh(track(new THREE.BoxGeometry(10.0, 1.35, 5.4)), brickAccentMat);
    wainscot.position.y = 1.15;
    sch.add(wainscot);

    // Pitched hipped green-tin roof with plump snow cover
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-3.2, 0);
    roofShape.lineTo(0, 2.35);
    roofShape.lineTo(3.2, 0);
    roofShape.closePath();
    const roofGeo = track(
      new THREE.ExtrudeGeometry(roofShape, {
        depth: 10.6,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.08,
        bevelSegments: 2,
      }),
    );
    roofGeo.translate(0, 0, -5.3);
    roofGeo.rotateY(Math.PI / 2);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = 4.86;
    roof.castShadow = true;
    sch.add(roof);

    const snowTop = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 0.28, 5.6)), snowCapMat);
    snowTop.position.set(0, 5.15, 0);
    sch.add(snowTop);

    // Central clock tower / gabled entrance portico
    const portico = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 4.9, 1.2)), brickAccentMat);
    portico.position.set(0, 2.9, 2.9);
    portico.castShadow = true;
    sch.add(portico);

    // White clock face
    const clockFace = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.56, 0.56, 0.12, 18)),
      track(new THREE.MeshStandardMaterial({ color: 0xf7f2e8, emissive: 0xffe0a8, emissiveIntensity: 0.35 })),
    );
    clockFace.rotation.x = Math.PI / 2;
    clockFace.position.set(0, 4.55, 3.52);
    sch.add(clockFace);

    // Procedural signboard reading "KASHMIR PUBLIC SCHOOL"
    const signMat = track(
      new THREE.MeshStandardMaterial({ map: textures.schoolSignMap, roughness: 0.5, metalness: 0.1 }),
    );
    const signBoard = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 1.05, 0.14)), signMat);
    signBoard.position.set(0, 3.35, 3.6);
    sch.add(signBoard);

    // Double arched entrance door
    const door = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 1.9, 0.16)), woodDarkMat);
    door.position.set(0, 1.42, 3.52);
    sch.add(door);

    // Rows of warm glowing classroom windows
    const winGeo = track(new THREE.BoxGeometry(0.95, 0.92, 0.1));
    for (const wx of [-3.6, -2.2, 2.2, 3.6]) {
      for (const wy of [1.85, 3.65]) {
        const w = new THREE.Mesh(winGeo, windowMat);
        w.position.set(wx, wy, 2.62);
        sch.add(w);
        const wb = new THREE.Mesh(winGeo, windowMat);
        wb.position.set(wx, wy, -2.62);
        sch.add(wb);
      }
    }

    // Tall Flagpole outside the school gate
    const pole = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.055, 0.08, 6.2, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.28, metalness: 0.8 })),
    );
    pole.position.set(4.8, 3.1, 4.2);
    sch.add(pole);
    const flag = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.3, 0.72, 0.05)),
      track(new THREE.MeshStandardMaterial({ color: 0xd94b3b, roughness: 0.75 })),
    );
    flag.position.set(5.45, 5.75, 4.2);
    sch.add(flag);

    sch.position.set(school.x, 0, school.z);
    sch.rotation.y = school.rot;
    group.add(sch);
    chimneyTips.push(new THREE.Vector3(school.x - 3.2, 6.4, school.z));
  }

  // Multi-story Kashmiri Heritage Buildings & Bazaar Shops
  const awningPalette = [0xa83b32, 0x2d6a5c, 0xc7892e, 0x455a7d];
  cabins.forEach((c, cIdx) => {
    const cabin = new THREE.Group();
    const s = c.scale ?? 1.0;
    const stories = c.stories ?? 2;
    const wallH = stories === 3 ? 4.35 : stories === 2 ? 3.2 : 2.25;

    const sh = new THREE.Mesh(track(new THREE.PlaneGeometry(5.6, 5.2)), contactShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.03;
    cabin.add(sh);

    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(4.3, 0.42, 3.5)), stoneBaseMat);
    plinth.position.y = 0.21;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    cabin.add(plinth);

    const wallMat = track(
      new THREE.MeshStandardMaterial({
        color: c.color,
        map: textures.timberMap,
        roughness: 0.78,
        metalness: 0.03,
      }),
    );
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(4.0, wallH, 3.2)), wallMat);
    body.position.y = 0.42 + wallH * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    cabin.add(body);

    // Carved wooden Kashmiri jharokha balcony band on upper floor
    if (stories >= 2) {
      const band = new THREE.Mesh(track(new THREE.BoxGeometry(4.24, 0.24, 3.44)), woodDarkMat);
      band.position.y = 2.38;
      cabin.add(band);
    }

    // Colorful bazaar awning on street-facing shopfronts
    if (c.hasAwning) {
      const awMat = track(new THREE.MeshStandardMaterial({ color: awningPalette[cIdx % awningPalette.length], roughness: 0.8 }));
      const aw = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.14, 1.05)), awMat);
      aw.position.set(0, 1.95, 2.02);
      aw.rotation.x = 0.28;
      aw.castShadow = true;
      cabin.add(aw);
    }

    // Steep pitched Kashmiri roof with thick snow cap
    const roofBaseY = 0.42 + wallH;
    const roofShape = new THREE.Shape();
    roofShape.moveTo(-2.45, 0);
    roofShape.lineTo(0, 1.95);
    roofShape.lineTo(2.45, 0);
    roofShape.lineTo(2.05, -0.2);
    roofShape.lineTo(0, 1.5);
    roofShape.lineTo(-2.05, -0.2);
    roofShape.closePath();

    const roofGeo = track(
      new THREE.ExtrudeGeometry(roofShape, {
        depth: 3.9,
        bevelEnabled: true,
        bevelThickness: 0.06,
        bevelSize: 0.06,
        bevelSegments: 2,
      }),
    );
    roofGeo.translate(0, 0, -1.95);
    const roofMat = track(new THREE.MeshStandardMaterial({ color: c.roofColor, roughness: 0.74, metalness: 0.08 }));
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.y = roofBaseY;
    roof.castShadow = true;
    roof.receiveShadow = true;
    cabin.add(roof);

    const snowRoofShape = new THREE.Shape();
    snowRoofShape.moveTo(-2.4, 0.05);
    snowRoofShape.quadraticCurveTo(-1.1, 1.1, 0, 2.08);
    snowRoofShape.quadraticCurveTo(1.1, 1.1, 2.4, 0.05);
    snowRoofShape.lineTo(2.15, -0.06);
    snowRoofShape.lineTo(0, 1.72);
    snowRoofShape.lineTo(-2.15, -0.06);
    snowRoofShape.closePath();
    const snowRoofGeo = track(
      new THREE.ExtrudeGeometry(snowRoofShape, {
        depth: 3.85,
        bevelEnabled: true,
        bevelThickness: 0.14,
        bevelSize: 0.1,
        bevelSegments: 2,
      }),
    );
    snowRoofGeo.translate(0, 0, -1.925);
    const snowRoof = new THREE.Mesh(snowRoofGeo, snowCapMat);
    snowRoof.position.y = roofBaseY + 0.08;
    snowRoof.castShadow = true;
    cabin.add(snowRoof);

    // Brick chimney + snow lip
    const chimney = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 1.55, 0.66)), brickMat);
    chimney.position.set(1.05, roofBaseY + 1.15, -0.6);
    chimney.castShadow = true;
    cabin.add(chimney);
    const chimCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 0.18, 0.82)), snowCapMat);
    chimCap.position.set(1.05, roofBaseY + 1.98, -0.6);
    cabin.add(chimCap);

    // Multi-story glowing mullioned windows
    const winGeo = track(new THREE.BoxGeometry(0.76, 0.72, 0.08));
    const frameGeo = track(new THREE.BoxGeometry(0.88, 0.84, 0.06));
    const floorsY = stories === 3 ? [1.45, 2.85, 4.05] : stories === 2 ? [1.45, 2.95] : [1.45];
    for (const fy of floorsY) {
      for (const fx of [-1.1, 0, 1.1]) {
        const f = new THREE.Mesh(frameGeo, woodDarkMat);
        f.position.set(fx, fy, 1.62);
        cabin.add(f);
        const w = new THREE.Mesh(winGeo, windowMat);
        w.position.set(fx, fy, 1.65);
        cabin.add(w);
        const fb = new THREE.Mesh(frameGeo, woodDarkMat);
        fb.position.set(fx, fy, -1.62);
        cabin.add(fb);
        const wb = new THREE.Mesh(winGeo, windowMat);
        wb.position.set(fx, fy, -1.65);
        cabin.add(wb);
      }
    }

    cabin.position.set(c.x, 0, c.z);
    cabin.rotation.y = c.rot;
    cabin.scale.setScalar(s);
    group.add(cabin);

    const localTip = new THREE.Vector3(1.05, roofBaseY + 2.1, -0.6).multiplyScalar(s);
    localTip.applyAxisAngle(new THREE.Vector3(0, 1, 0), c.rot);
    localTip.add(new THREE.Vector3(c.x, 0, c.z));
    chimneyTips.push(localTip);
  });

  // Wooden Island Pier Pavilion Gazebo across the Dal Lake Bridge
  if (hasKiosk) {
    const kiosk = new THREE.Group();
    const base = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.9, 0.44, 8)), stoneBaseMat);
    base.position.y = 0.22;
    base.castShadow = true;
    base.receiveShadow = true;
    kiosk.add(base);

    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.22, 5.6)), woodDarkMat);
    deck.position.y = 0.11;
    deck.receiveShadow = true;
    kiosk.add(deck);

    const glowCore = new THREE.Mesh(track(new THREE.CylinderGeometry(1.25, 1.25, 1.15, 8)), windowMat);
    glowCore.position.y = 1.65;
    kiosk.add(glowCore);

    const postGeo = track(new THREE.CylinderGeometry(0.11, 0.12, 2.2, 8));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(postGeo, woodDarkMat);
      p.position.set(Math.cos(a) * 1.78, 1.6, Math.sin(a) * 1.78);
      p.castShadow = true;
      kiosk.add(p);
    }

    const kRoof = new THREE.Mesh(
      track(new THREE.ConeGeometry(2.85, 1.65, 8)),
      track(new THREE.MeshStandardMaterial({ color: 0x963b33, roughness: 0.72 })),
    );
    kRoof.position.y = 3.25;
    kRoof.castShadow = true;
    kiosk.add(kRoof);
    const kSnow = new THREE.Mesh(track(new THREE.ConeGeometry(2.55, 0.78, 8)), snowCapMat);
    kSnow.position.y = 3.82;
    kiosk.add(kSnow);

    const kioskLight = new THREE.PointLight(0xffb55a, 3.2, 14, 1.6);
    kioskLight.position.set(0, 2.2, 0);
    kiosk.add(kioskLight);
    lanternLights.push(kioskLight);

    kiosk.position.set(hasKiosk.x, 0, hasKiosk.z);
    group.add(kiosk);
  }

  // City Streetlamps with warm golden ground pools
  const postMetalMat = track(new THREE.MeshStandardMaterial({ color: 0x262e35, roughness: 0.45, metalness: 0.72 }));
  const haloMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.haloGlow,
      transparent: true,
      depthWrite: false,
      opacity: 0.24 + mood.lanternIntensity * 0.12,
      blending: THREE.AdditiveBlending,
    }),
  );

  for (let i = 0; i < lamps.length; i++) {
    const lp = lamps[i];
    const lamp = new THREE.Group();
    const foot = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.24, 0.36, 8)), postMetalMat);
    foot.position.y = 0.18;
    lamp.add(foot);

    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 8)), postMetalMat);
    pole.position.y = 1.82;
    pole.castShadow = false;
    lamp.add(pole);

    const lantern = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.24, 0)), lanternGlassMat);
    lantern.position.y = 3.5;
    lamp.add(lantern);

    const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 0.22, 6)), postMetalMat);
    cap.position.y = 3.74;
    lamp.add(cap);

    const pool = new THREE.Mesh(track(new THREE.PlaneGeometry(5.8, 5.8)), haloMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = 0.04;
    lamp.add(pool);

    if (i < 4) {
      const pl = new THREE.PointLight(0xffb55a, mood.lanternIntensity * 1.4, 13, 1.8);
      pl.position.set(0, 3.2, 0);
      lamp.add(pl);
      lanternLights.push(pl);
    }

    lamp.position.set(lp.x, 0, lp.z);
    group.add(lamp);
  }

  // Cute 3-tier Snowmen
  const carrotMat = track(new THREE.MeshStandardMaterial({ color: 0xe37627, roughness: 0.7 }));
  const scarfMat = track(new THREE.MeshStandardMaterial({ color: 0xc03b32, roughness: 0.85 }));
  const coalMat = track(new THREE.MeshStandardMaterial({ color: 0x1d2024, roughness: 0.9 }));

  for (const sm of snowmen) {
    const man = new THREE.Group();
    const s = sm.scale ?? 1;
    const b1 = new THREE.Mesh(track(new THREE.SphereGeometry(0.46, 12, 10)), snowCapMat);
    b1.position.y = 0.42;
    b1.castShadow = true;
    man.add(b1);
    const b2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.34, 12, 10)), snowCapMat);
    b2.position.y = 0.96;
    b2.castShadow = true;
    man.add(b2);
    const b3 = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 12, 10)), snowCapMat);
    b3.position.y = 1.4;
    b3.castShadow = true;
    man.add(b3);

    const scarf = new THREE.Mesh(track(new THREE.TorusGeometry(0.22, 0.055, 8, 14)), scarfMat);
    scarf.rotation.x = Math.PI / 2;
    scarf.position.y = 1.22;
    man.add(scarf);

    const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.045, 0.24, 8)), carrotMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 1.4, 0.28);
    man.add(nose);

    const hatBrim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12)), coalMat);
    hatBrim.position.y = 1.6;
    man.add(hatBrim);
    const hatTop = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.19, 0.28, 12)), coalMat);
    hatTop.position.y = 1.74;
    man.add(hatTop);

    man.position.set(sm.x, 0, sm.z);
    man.rotation.y = sm.rot ?? 0;
    man.scale.setScalar(s);
    group.add(man);
  }

  // Glossy Ice Patches sitting subtly above road asphalt
  const iceMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xa7d8f0,
      roughness: 0.08,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
      transparent: true,
      opacity: 0.56,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  for (const ice of icePatches) {
    const patch = new THREE.Mesh(track(new THREE.CircleGeometry(1, 24)), iceMat);
    patch.rotation.x = -Math.PI / 2;
    patch.rotation.z = ice.rot ?? 0;
    patch.scale.set(ice.rx, ice.rz, 1);
    patch.position.set(ice.x, 0.036, ice.z);
    patch.receiveShadow = true;
    group.add(patch);
  }

  // Himalayan Deodar Pines surrounding the Kashmir city & lakeside parks
  const treeCoords = generateSurroundingPines(cabins, lakes, school);
  const trunkGeo = track(new THREE.CylinderGeometry(0.2, 0.3, 1.5, 7));
  trunkGeo.translate(0, 0.75, 0);
  const boughGeo1 = track(new THREE.ConeGeometry(1.7, 2.4, 8));
  boughGeo1.translate(0, 2.15, 0);
  const boughGeo2 = track(new THREE.ConeGeometry(1.28, 2.1, 8));
  boughGeo2.translate(0, 3.45, 0);
  const capGeo1 = track(new THREE.ConeGeometry(1.22, 0.92, 8));
  capGeo1.translate(0, 2.94, 0);
  const capGeo2 = track(new THREE.ConeGeometry(0.88, 0.92, 8));
  capGeo2.translate(0, 4.12, 0);

  const barkMat = track(new THREE.MeshStandardMaterial({ color: 0x4f3b2e, roughness: 0.92 }));
  const pineMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.85 }));

  const n = treeCoords.length;
  const trunks = new THREE.InstancedMesh(trunkGeo, barkMat, n);
  const boughs1 = new THREE.InstancedMesh(boughGeo1, pineMat, n);
  const boughs2 = new THREE.InstancedMesh(boughGeo2, pineMat, n);
  const caps1 = new THREE.InstancedMesh(capGeo1, snowCapMat, n);
  const caps2 = new THREE.InstancedMesh(capGeo2, snowCapMat, n);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const greens = [0x2a5041, 0x315948, 0x244439, 0x3b5e4a];

  for (let i = 0; i < n; i++) {
    const t = treeCoords[i];
    dummy.position.set(t.x, -0.08, t.z);
    dummy.rotation.set(0, t.rot, 0);
    dummy.scale.set(t.scale, t.scale * (0.94 + (i % 3) * 0.1), t.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);
    boughs1.setMatrixAt(i, dummy.matrix);
    boughs2.setMatrixAt(i, dummy.matrix);
    caps1.setMatrixAt(i, dummy.matrix);
    caps2.setMatrixAt(i, dummy.matrix);

    color.setHex(greens[i % greens.length]);
    boughs1.setColorAt(i, color);
    boughs2.setColorAt(i, color);
  }
  boughs1.castShadow = true;
  boughs2.castShadow = true;
  boughs1.receiveShadow = true;
  boughs2.receiveShadow = true;
  trunks.computeBoundingSphere();
  boughs1.computeBoundingSphere();
  boughs2.computeBoundingSphere();
  caps1.computeBoundingSphere();
  caps2.computeBoundingSphere();
  group.add(trunks, boughs1, boughs2, caps1, caps2);

  // Sweeping Zabarwan / Himalayan snow-capped valley & peaked mountain horizon (220 × 220)
  const valleyGeo = track(new THREE.PlaneGeometry(220, 220, 48, 48));
  valleyGeo.rotateX(-Math.PI / 2);
  const vp = valleyGeo.attributes.position;
  for (let i = 0; i < vp.count; i++) {
    const x = vp.getX(i);
    const z = vp.getZ(i);
    const dist = Math.max(Math.abs(x), Math.abs(z));
    let h = -0.22;
    if (dist > 31.5) {
      const t = (dist - 31.5) / 24;
      h += Math.pow(Math.min(1.6, t), 1.45) * 6.5 + Math.sin(x * 0.09) * Math.cos(z * 0.08) * 2.2;
    }
    if (dist > 54) {
      const t2 = (dist - 54) / 30;
      h += t2 * t2 * 18.0 + Math.abs(Math.sin(x * 0.055 + z * 0.04)) * 9.5;
    }
    vp.setY(i, h);
  }
  valleyGeo.computeVertexNormals();
  const valleyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6eff7,
      roughness: 0.92,
      metalness: 0.0,
      map: textures.snowMap,
    }),
  );
  const valley = new THREE.Mesh(valleyGeo, valleyMat);
  valley.receiveShadow = true;
  group.add(valley);

  const envSkipRoots = new Set<THREE.Object3D>();
  for (const b of bobbingBoats) envSkipRoots.add(b.group);
  for (const w of waterMeshes) envSkipRoots.add(w);
  const mergedEnvGeos = mergeStaticByMaterial(group, {
    sectorSize: 100,
    skipRoots: envSkipRoots,
    shadowRadiusThreshold: 1.25,
    namePrefix: 'env_static',
  });
  for (const mg of mergedEnvGeos) disposables.push(mg);

  return {
    group,
    windowMaterials,
    lanternMaterials,
    lanternLights,
    chimneyTips,
    waterMeshes,
    bobbingBoats,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function createGoldenBellMesh(): {
  group: THREE.Group;
  dispose: () => void;
} {
  const group = new THREE.Group();
  const brassMat = new THREE.MeshPhysicalMaterial({
    color: 0xf4c14e,
    emissive: 0xd98a16,
    emissiveIntensity: 0.65,
    roughness: 0.18,
    metalness: 0.92,
    clearcoat: 0.8,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: 0xd93832, roughness: 0.6 });

  const domeGeo = new THREE.SphereGeometry(0.42, 14, 12);
  const dome = new THREE.Mesh(domeGeo, brassMat);
  dome.castShadow = true;
  group.add(dome);

  const ringGeo = new THREE.TorusGeometry(0.43, 0.06, 8, 18);
  const ring = new THREE.Mesh(ringGeo, brassMat);
  ring.rotation.x = Math.PI / 2;
  group.add(ring);

  const topLoopGeo = new THREE.TorusGeometry(0.12, 0.036, 6, 12);
  const topLoop = new THREE.Mesh(topLoopGeo, brassMat);
  topLoop.position.y = 0.46;
  group.add(topLoop);

  const bowGeo = new THREE.BoxGeometry(0.32, 0.14, 0.1);
  const bow = new THREE.Mesh(bowGeo, ribbonMat);
  bow.position.set(0, 0.4, 0.16);
  group.add(bow);

  return {
    group,
    dispose: () => {
      domeGeo.dispose();
      ringGeo.dispose();
      topLoopGeo.dispose();
      bowGeo.dispose();
      brassMat.dispose();
      ribbonMat.dispose();
    },
  };
}

function generateSurroundingPines(
  cabins: CabinPlacement[],
  lakes: LakeZone[],
  school: SchoolPlacement,
): Array<{ x: number; z: number; scale: number; rot: number }> {
  const result: Array<{ x: number; z: number; scale: number; rot: number }> = [];
  let seed = 314159;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 120; i++) {
    const angle = (i / 120) * Math.PI * 2 + (rand() - 0.5) * 0.1;
    const radius = 34.5 + rand() * 18.0;
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;

    let blocked = false;
    for (const c of cabins) {
      if (Math.hypot(x - c.x, z - c.z) < 5.0) {
        blocked = true;
        break;
      }
    }
    for (const lk of lakes) {
      if (Math.abs(x - lk.cx) < lk.w * 0.5 + 2.2 && Math.abs(z - lk.cz) < lk.d * 0.5 + 2.2) {
        blocked = true;
        break;
      }
    }
    if (Math.hypot(x - school.x, z - school.z) < 7.5) blocked = true;
    if (!blocked) {
      result.push({
        x,
        z,
        scale: 0.9 + rand() * 0.72,
        rot: rand() * Math.PI * 2,
      });
    }
  }

  return result;
}
