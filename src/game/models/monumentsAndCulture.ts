import * as THREE from 'three';
import { IndianStateDef } from '../indiaStates';
import { MonumentDef } from '../monumentsData';
import { GameTextures } from '../textures';

export type TrackFn = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T) => T;

export type RegionalHouseArchetype =
  | 'himalayan_chalet'
  | 'rajasthan_haveli'
  | 'punjab_bungalow'
  | 'coastal_villa'
  | 'northeast_stilt'
  | 'deccan_courtyard';

export type CulturalDressStyle =
  | 'pheran_cap'
  | 'himalayan_goncha'
  | 'turban_kurta'
  | 'rajasthan_pagri'
  | 'mundu_saree'
  | 'northeast_shawl'
  | 'urban_ethnic';

export type BuildingRoofStyle = 'chhatri_dome' | 'sloped_tile' | 'pagoda_ridge' | 'glass_crown';

export function getRegionalHouseArchetype(state: IndianStateDef): RegionalHouseArchetype {
  switch (state.id) {
    case 'jk':
    case 'ladakh':
    case 'hp':
    case 'uttarakhand':
    case 'sikkim':
    case 'arunachal':
      return 'himalayan_chalet';
    case 'rajasthan':
    case 'gujarat':
    case 'mp':
    case 'daman_diu':
      return 'rajasthan_haveli';
    case 'punjab':
    case 'haryana':
    case 'chandigarh':
    case 'delhi':
    case 'up':
    case 'bihar':
      return 'punjab_bungalow';
    case 'assam':
    case 'meghalaya':
    case 'nagaland':
    case 'manipur':
    case 'mizoram':
    case 'tripura':
      return 'northeast_stilt';
    case 'telangana':
    case 'jharkhand':
    case 'chhattisgarh':
    case 'wb':
      return 'deccan_courtyard';
    default:
      return 'coastal_villa';
  }
}

export function getCulturalDressStyle(state: IndianStateDef): CulturalDressStyle {
  switch (state.id) {
    case 'jk':
      return 'pheran_cap';
    case 'ladakh':
    case 'hp':
    case 'uttarakhand':
    case 'sikkim':
    case 'arunachal':
      return 'himalayan_goncha';
    case 'punjab':
    case 'haryana':
      return 'turban_kurta';
    case 'rajasthan':
    case 'gujarat':
    case 'mp':
    case 'daman_diu':
      return 'rajasthan_pagri';
    case 'kerala':
    case 'tn':
    case 'ap':
    case 'karnataka':
    case 'goa':
    case 'puducherry':
    case 'lakshadweep':
    case 'andaman':
    case 'odisha':
      return 'mundu_saree';
    case 'assam':
    case 'meghalaya':
    case 'nagaland':
    case 'manipur':
    case 'mizoram':
    case 'tripura':
      return 'northeast_shawl';
    default:
      return 'urban_ethnic';
  }
}

export function getBuildingRoofStyle(state: IndianStateDef): BuildingRoofStyle {
  switch (state.id) {
    case 'rajasthan':
    case 'gujarat':
    case 'up':
    case 'delhi':
    case 'telangana':
    case 'mp':
      return 'chhatri_dome';
    case 'ladakh':
    case 'sikkim':
    case 'arunachal':
    case 'assam':
    case 'nagaland':
    case 'manipur':
    case 'mizoram':
    case 'meghalaya':
    case 'tripura':
      return 'pagoda_ridge';
    case 'jk':
    case 'hp':
    case 'uttarakhand':
    case 'kerala':
    case 'goa':
    case 'tn':
    case 'karnataka':
    case 'ap':
    case 'odisha':
    case 'puducherry':
    case 'daman_diu':
    case 'lakshadweep':
    case 'andaman':
      return 'sloped_tile';
    default:
      return 'glass_crown';
  }
}

const plaqueTexCache = new Map<string, THREE.CanvasTexture>();
const MAX_CACHED_PLAQUES = 360;

/**
 * Generates a crisp high-contrast painted signboard with a shared disposal-safe CanvasTexture cache.
 */
export function makeTextPlaque(
  title: string,
  subtitle: string,
  bgHex: string,
  fgHex: string,
  accentHex: string,
  width: number,
  height: number,
  track: TrackFn,
): THREE.Mesh {
  const isCompact = width < 8;
  const cacheKey = `${isCompact ? 's' : 'l'}|${title}|${subtitle}|${bgHex}|${fgHex}|${accentHex}`;
  let tex = plaqueTexCache.get(cacheKey);
  if (!tex) {
    const canvas = document.createElement('canvas');
    canvas.width = isCompact ? 256 : 512;
    canvas.height = isCompact ? 80 : 160;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const scale = isCompact ? 0.5 : 1;
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = accentHex;
      ctx.lineWidth = Math.max(4, Math.round(10 * scale));
      const pad = Math.round(8 * scale);
      ctx.strokeRect(pad, pad, canvas.width - pad * 2, canvas.height - pad * 2);

      ctx.fillStyle = fgHex;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const maxTitle = title.slice(0, 34);
      const titlePx = Math.round((maxTitle.length > 22 ? 28 : 34) * scale);
      ctx.font = `bold ${titlePx}px sans-serif`;
      ctx.fillText(maxTitle, canvas.width / 2, (subtitle ? 64 : 80) * scale);

      if (subtitle) {
        ctx.fillStyle = accentHex;
        ctx.font = `bold ${Math.round(22 * scale)}px sans-serif`;
        ctx.fillText(subtitle.slice(0, 42), canvas.width / 2, 114 * scale);
      }
    }
    const created = new THREE.CanvasTexture(canvas);
    created.colorSpace = THREE.SRGBColorSpace;
    created.anisotropy = 4;
    created.needsUpdate = true;

    if (plaqueTexCache.size < MAX_CACHED_PLAQUES) {
      // Shared cached texture — intentionally NOT passed to per-chunk track() so chunk unloads never black out other hubs
      plaqueTexCache.set(cacheKey, created);
    } else {
      track(created);
    }
    tex = created;
  }

  const mat = track(
    new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.48,
      metalness: 0.08,
    }),
  );
  return new THREE.Mesh(track(new THREE.PlaneGeometry(width, height)), mat);
}

/**
 * Grand state welcome arch near the airport/main avenue exit so players immediately see where they landed.
 */
export function makeStateWelcomeArch(state: IndianStateDef, track: TrackFn): THREE.Group {
  const g = new THREE.Group();
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: state.wallHex, roughness: 0.78 }));
  const accentMat = track(new THREE.MeshStandardMaterial({ color: state.accentHex, roughness: 0.35, metalness: 0.35 }));
  const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.75 }));

  for (const sx of [-9.2, 9.2]) {
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 1.4, 3.2)), stoneMat);
    base.position.set(sx, 0.7, 0);
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 10.6, 2.2)), stoneMat);
    pillar.position.set(sx, 6.2, 0);
    const collar = new THREE.Mesh(track(new THREE.BoxGeometry(2.7, 0.5, 2.7)), accentMat);
    collar.position.set(sx, 11.4, 0);
    const dome = new THREE.Mesh(track(new THREE.SphereGeometry(1.1, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), goldMat);
    dome.position.set(sx, 12.1, 0);
    g.add(base, pillar, collar, dome);
  }

  const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(21.4, 3.4, 2.6)), stoneMat);
  lintel.position.set(0, 10.4, 0);
  const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(22.4, 0.55, 3.1)), accentMat);
  cornice.position.set(0, 12.2, 0);
  const finial = new THREE.Mesh(track(new THREE.ConeGeometry(0.9, 2.4, 8)), goldMat);
  finial.position.set(0, 13.7, 0);
  g.add(lintel, cornice, finial);

  const kindLabel = state.kind === 'ut' ? 'UNION TERRITORY' : 'STATE';
  const signFront = makeTextPlaque(
    state.name.toUpperCase(),
    `${kindLabel} · ${state.capital.toUpperCase()}`,
    '#0f172a',
    '#f8fafc',
    '#facc15',
    16.2,
    2.65,
    track,
  );
  signFront.position.set(0, 10.4, 1.36);

  const signBack = makeTextPlaque(
    state.name.toUpperCase(),
    `${kindLabel} · ${state.capital.toUpperCase()}`,
    '#0f172a',
    '#f8fafc',
    '#facc15',
    16.2,
    2.65,
    track,
  );
  signBack.rotation.y = Math.PI;
  signBack.position.set(0, 10.4, -1.36);

  g.add(signFront, signBack);
  return g;
}

/**
 * Multi-part iconic 3D silhouettes for all 23 real-world Indian monument archetypes + base name plaque.
 */
export function makeMonumentMesh(mon: MonumentDef, track: TrackFn): { group: THREE.Group; halfW: number; halfD: number } {
  const g = new THREE.Group();
  const s = mon.scale;
  const primaryMat = track(new THREE.MeshStandardMaterial({ color: mon.primaryHex, roughness: 0.55, metalness: 0.08 }));
  const accentMat = track(new THREE.MeshStandardMaterial({ color: mon.accentHex, roughness: 0.36, metalness: 0.32 }));
  const marbleMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.32, metalness: 0.06 }));
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 }));
  const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.82 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 }));
  const waterMat = track(new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.14, metalness: 0.45 }));

  const model = new THREE.Group();
  let halfW = 8;
  let halfD = 8;

  switch (mon.style) {
    case 'taj_mahal': {
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(18, 2.2, 18)), primaryMat);
      plinth.position.y = 1.1;
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 7.6, 10.5)), primaryMat);
      body.position.y = 6.0;
      const iwan = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 5.2, 11.0)), darkMat);
      iwan.position.y = 4.9;
      const drum = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 3.4, 2.2, 16)), primaryMat);
      drum.position.y = 10.9;
      const onion = new THREE.Mesh(track(new THREE.SphereGeometry(3.55, 18, 14)), primaryMat);
      onion.scale.set(1, 1.18, 1);
      onion.position.y = 13.6;
      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 2.4, 8)), goldMat);
      spire.position.y = 18.6;
      model.add(plinth, body, iwan, drum, onion, spire);
      for (const sx of [-7.8, 7.8]) {
        for (const sz of [-7.8, 7.8]) {
          const minaret = new THREE.Mesh(track(new THREE.CylinderGeometry(0.55, 0.85, 12.5, 10)), marbleMat);
          minaret.position.set(sx, 8.2, sz);
          const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.75, 10, 8)), accentMat);
          cap.position.set(sx, 14.8, sz);
          model.add(minaret, cap);
        }
      }
      // Mirror pool foreground
      const pool = new THREE.Mesh(track(new THREE.BoxGeometry(5.5, 0.35, 8.5)), waterMat);
      pool.position.set(0, 0.2, 12.2);
      model.add(pool);
      halfW = 10.5;
      halfD = 12.5;
      break;
    }
    case 'india_gate':
    case 'gateway_india': {
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(15, 1.0, 7.5)), stoneMat);
      base.position.y = 0.5;
      const left = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 12.2, 5.2)), primaryMat);
      left.position.set(-4.4, 7.0, 0);
      const right = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 12.2, 5.2)), primaryMat);
      right.position.set(4.4, 7.0, 0);
      const top = new THREE.Mesh(track(new THREE.BoxGeometry(13.6, 3.8, 5.4)), primaryMat);
      top.position.set(0, 14.6, 0);
      const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(14.8, 0.85, 6.4)), accentMat);
      cornice.position.set(0, 16.9, 0);
      const arch = new THREE.Mesh(track(new THREE.TorusGeometry(2.35, 0.48, 8, 16, Math.PI)), accentMat);
      arch.position.set(0, 10.6, 2.5);
      const archB = arch.clone();
      archB.position.z = -2.5;
      model.add(base, left, right, top, cornice, arch, archB);
      if (mon.style === 'gateway_india') {
        const dome = new THREE.Mesh(track(new THREE.SphereGeometry(2.5, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6)), primaryMat);
        dome.position.y = 17.3;
        model.add(dome);
        for (const sx of [-5.8, 5.8]) {
          const turret = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.2, 3.4, 10)), accentMat);
          turret.position.set(sx, 18.6, 0);
          model.add(turret);
        }
      } else {
        const flameBase = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 1.1, 1.6)), darkMat);
        flameBase.position.y = 1.5;
        const flame = new THREE.Mesh(track(new THREE.ConeGeometry(0.42, 1.2, 8)), track(new THREE.MeshStandardMaterial({ color: 0xf97316, emissive: 0xea580c, emissiveIntensity: 0.9 })));
        flame.position.y = 2.6;
        model.add(flameBase, flame);
      }
      halfW = 8.5;
      halfD = 5.2;
      break;
    }
    case 'red_fort': {
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(20, 7.6, 9.5)), primaryMat);
      wall.position.y = 3.8;
      const gate = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 10.8, 10.6)), primaryMat);
      gate.position.y = 5.4;
      const door = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 4.8, 11.0)), darkMat);
      door.position.y = 2.4;
      model.add(wall, gate, door);
      for (const sx of [-9.4, -3.8, 3.8, 9.4]) {
        const turret = new THREE.Mesh(track(new THREE.CylinderGeometry(1.6, 1.8, Math.abs(sx) < 5 ? 13.0 : 9.4, 8)), primaryMat);
        turret.position.set(sx, Math.abs(sx) < 5 ? 6.5 : 4.7, 3.8);
        const cap = new THREE.Mesh(track(new THREE.SphereGeometry(1.5, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), accentMat);
        cap.position.set(sx, Math.abs(sx) < 5 ? 13.0 : 9.4, 3.8);
        model.add(turret, cap);
      }
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 6)), marbleMat);
      pole.position.set(0, 13.4, 3.2);
      const flag = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 1.3, 0.1)), track(new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.7 })));
      flag.position.set(1.3, 15.2, 3.2);
      model.add(pole, flag);
      halfW = 11.5;
      halfD = 6.5;
      break;
    }
    case 'qutub_minar': {
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(9.5, 1.6, 9.5)), stoneMat);
      plinth.position.y = 0.8;
      const tiers: Array<[number, number, number, number]> = [
        [2.9, 3.4, 7.6, 5.4],
        [2.3, 2.8, 6.4, 12.4],
        [1.8, 2.25, 5.2, 18.2],
        [1.35, 1.7, 4.4, 23.0],
      ];
      model.add(plinth);
      tiers.forEach(([rt, rb, h, y], idx) => {
        const seg = new THREE.Mesh(track(new THREE.CylinderGeometry(rt, rb, h, 14)), idx % 2 === 0 ? primaryMat : accentMat);
        seg.position.y = y;
        const balc = new THREE.Mesh(track(new THREE.CylinderGeometry(rt + 0.55, rt + 0.3, 0.65, 14)), marbleMat);
        balc.position.y = y + h * 0.5;
        model.add(seg, balc);
      });
      const tip = new THREE.Mesh(track(new THREE.ConeGeometry(1.1, 2.6, 10)), marbleMat);
      tip.position.y = 26.8;
      model.add(tip);
      halfW = 5.5;
      halfD = 5.5;
      break;
    }
    case 'lotus_temple': {
      const pool = new THREE.Mesh(track(new THREE.CylinderGeometry(10.5, 10.8, 0.7, 20)), waterMat);
      pool.position.y = 0.35;
      const core = new THREE.Mesh(track(new THREE.SphereGeometry(4.2, 14, 12)), primaryMat);
      core.scale.set(1, 1.35, 1);
      core.position.y = 4.6;
      model.add(pool, core);
      for (let i = 0; i < 9; i++) {
        const ang = (i / 9) * Math.PI * 2;
        const petal = new THREE.Mesh(track(new THREE.ConeGeometry(2.5, 9.2, 4)), primaryMat);
        petal.position.set(Math.cos(ang) * 4.4, 4.6, Math.sin(ang) * 4.4);
        petal.rotation.y = -ang;
        petal.rotation.z = -0.34;
        const inner = new THREE.Mesh(track(new THREE.ConeGeometry(1.8, 7.6, 4)), marbleMat);
        inner.position.set(Math.cos(ang + 0.35) * 3.1, 6.4, Math.sin(ang + 0.35) * 3.1);
        inner.rotation.y = -(ang + 0.35);
        inner.rotation.z = -0.18;
        model.add(petal, inner);
      }
      halfW = 10.5;
      halfD = 10.5;
      break;
    }
    case 'hawa_mahal': {
      const tiers = [
        [15.5, 4.2, 5.2, 2.1],
        [13.0, 3.6, 4.5, 6.0],
        [10.2, 3.4, 3.8, 9.5],
        [7.2, 3.0, 3.2, 12.7],
        [4.0, 2.6, 2.8, 15.5],
      ];
      tiers.forEach(([w, h, d, y]) => {
        const box = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), primaryMat);
        box.position.y = y;
        const trim = new THREE.Mesh(track(new THREE.BoxGeometry(w + 0.5, 0.38, d + 0.5)), accentMat);
        trim.position.y = y + h * 0.5;
        model.add(box, trim);
        const winCount = Math.max(2, Math.floor(w / 2.2));
        for (let k = 0; k < winCount; k++) {
          const wx = -w * 0.4 + (winCount === 1 ? 0 : (k / (winCount - 1)) * w * 0.8);
          const jh = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.4, d + 0.25)), darkMat);
          jh.position.set(wx, y, 0);
          model.add(jh);
        }
      });
      for (const sx of [-4.2, 0, 4.2]) {
        const dome = new THREE.Mesh(track(new THREE.SphereGeometry(1.15, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), accentMat);
        dome.position.set(sx, sx === 0 ? 17.2 : 14.3, 0);
        model.add(dome);
      }
      halfW = 8.5;
      halfD = 4.2;
      break;
    }
    case 'golden_temple': {
      const sarovar = new THREE.Mesh(track(new THREE.BoxGeometry(20, 0.6, 20)), waterMat);
      sarovar.position.y = 0.3;
      const walk = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.72, 10.5)), marbleMat);
      walk.position.set(0, 0.4, 5.2);
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 4.2, 8.5)), marbleMat);
      base.position.y = 2.6;
      const upper = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 4.0, 7.2)), goldMat);
      upper.position.y = 6.7;
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(2.6, 16, 12)), goldMat);
      dome.scale.set(1, 1.2, 1);
      dome.position.y = 10.4;
      const fin = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 2.2, 8)), goldMat);
      fin.position.y = 13.8;
      model.add(sarovar, walk, base, upper, dome, fin);
      for (const sx of [-2.8, 2.8]) {
        for (const sz of [-2.8, 2.8]) {
          const ch = new THREE.Mesh(track(new THREE.SphereGeometry(0.85, 10, 8)), goldMat);
          ch.position.set(sx, 9.2, sz);
          model.add(ch);
        }
      }
      halfW = 10.5;
      halfD = 10.5;
      break;
    }
    case 'charminar': {
      const body = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 9.2, 10.5)), primaryMat);
      body.position.y = 4.6;
      const upper = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 3.2, 9.6)), primaryMat);
      upper.position.y = 10.6;
      const archX = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 6.2, 10.9)), darkMat);
      archX.position.y = 3.1;
      const archZ = new THREE.Mesh(track(new THREE.BoxGeometry(10.9, 6.2, 4.2)), darkMat);
      archZ.position.y = 3.1;
      model.add(body, upper, archX, archZ);
      for (const sx of [-5.1, 5.1]) {
        for (const sz of [-5.1, 5.1]) {
          const min = new THREE.Mesh(track(new THREE.CylinderGeometry(0.85, 1.05, 18.5, 10)), primaryMat);
          min.position.set(sx, 9.25, sz);
          const balc = new THREE.Mesh(track(new THREE.CylinderGeometry(1.3, 1.2, 0.7, 10)), accentMat);
          balc.position.set(sx, 14.5, sz);
          const dome = new THREE.Mesh(track(new THREE.SphereGeometry(1.05, 12, 8)), primaryMat);
          dome.scale.set(1, 1.25, 1);
          dome.position.set(sx, 19.3, sz);
          model.add(min, balc, dome);
        }
      }
      halfW = 6.8;
      halfD = 6.8;
      break;
    }
    case 'howrah_bridge': {
      const deck = new THREE.Mesh(track(new THREE.BoxGeometry(26, 1.1, 6.8)), stoneMat);
      deck.position.y = 3.4;
      const river = new THREE.Mesh(track(new THREE.BoxGeometry(28, 0.35, 11.0)), waterMat);
      river.position.y = 0.2;
      model.add(deck, river);
      for (const sx of [-8.2, 8.2]) {
        for (const sz of [-3.0, 3.0]) {
          const tower = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 15.5, 1.2)), primaryMat);
          tower.position.set(sx, 7.8, sz);
          model.add(tower);
        }
        const cross = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 1.1, 7.0)), accentMat);
        cross.position.set(sx, 14.2, 0);
        model.add(cross);
      }
      const trussL = new THREE.Mesh(track(new THREE.TorusGeometry(8.2, 0.35, 6, 18, Math.PI)), primaryMat);
      trussL.position.set(0, 6.8, 3.0);
      const trussR = trussL.clone();
      trussR.position.z = -3.0;
      model.add(trussL, trussR);
      halfW = 14.0;
      halfD = 5.8;
      break;
    }
    case 'statue_unity': {
      const ped1 = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 2.5, 11.5)), stoneMat);
      ped1.position.y = 1.25;
      const ped2 = new THREE.Mesh(track(new THREE.CylinderGeometry(3.2, 4.6, 5.2, 12)), primaryMat);
      ped2.position.y = 5.1;
      const robe = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.1, 10.6, 12)), primaryMat);
      robe.position.y = 12.8;
      const shawl = new THREE.Mesh(track(new THREE.BoxGeometry(4.8, 6.6, 2.6)), accentMat);
      shawl.position.y = 14.6;
      const head = new THREE.Mesh(track(new THREE.SphereGeometry(1.7, 14, 12)), primaryMat);
      head.position.y = 19.8;
      model.add(ped1, ped2, robe, shawl, head);
      halfW = 6.5;
      halfD = 6.5;
      break;
    }
    case 'gopuram': {
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(13.5, 4.0, 9.5)), primaryMat);
      base.position.y = 2.0;
      const gate = new THREE.Mesh(track(new THREE.BoxGeometry(3.8, 3.6, 9.9)), darkMat);
      gate.position.y = 1.8;
      model.add(base, gate);
      const levels = 6;
      for (let i = 0; i < levels; i++) {
        const t = i / levels;
        const w = 11.8 * (1 - t * 0.62);
        const d = 8.2 * (1 - t * 0.62);
        const tier = new THREE.Mesh(
          track(new THREE.BoxGeometry(w, 2.4, d)),
          i % 2 === 0 ? primaryMat : accentMat,
        );
        tier.position.y = 5.2 + i * 2.35;
        model.add(tier);
      }
      const barrel = new THREE.Mesh(track(new THREE.CylinderGeometry(1.5, 1.5, 5.2, 10)), goldMat);
      barrel.rotation.z = Math.PI / 2;
      barrel.position.y = 19.8;
      model.add(barrel);
      halfW = 7.5;
      halfD = 5.5;
      break;
    }
    case 'sun_temple': {
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(15.5, 2.8, 10.5)), primaryMat);
      base.position.y = 2.1;
      const hall = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 6.4, 8.2)), primaryMat);
      hall.position.set(-1.2, 6.6, 0);
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(6.8, 5.8, 4)), accentMat);
      roof.rotation.y = Math.PI / 4;
      roof.position.set(-1.2, 12.6, 0);
      model.add(base, hall, roof);
      for (const sx of [-5.2, 0, 5.2]) {
        for (const sz of [-5.5, 5.5]) {
          const wheel = new THREE.Mesh(track(new THREE.TorusGeometry(1.45, 0.28, 6, 12)), goldMat);
          wheel.position.set(sx, 1.7, sz);
          model.add(wheel);
        }
      }
      halfW = 8.5;
      halfD = 6.2;
      break;
    }
    case 'stupa': {
      const plinth = new THREE.Mesh(track(new THREE.CylinderGeometry(9.2, 9.8, 2.2, 20)), stoneMat);
      plinth.position.y = 1.1;
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(7.6, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.55)), primaryMat);
      dome.position.y = 2.1;
      const harmika = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 1.8, 2.6)), accentMat);
      harmika.position.y = 10.1;
      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.95, 4.4, 8)), goldMat);
      spire.position.y = 13.0;
      const gateL = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 5.2, 0.7)), accentMat);
      gateL.position.set(-2.4, 2.6, 10.2);
      const gateR = gateL.clone();
      gateR.position.x = 2.4;
      const gateTop = new THREE.Mesh(track(new THREE.BoxGeometry(6.8, 0.85, 0.9)), accentMat);
      gateTop.position.set(0, 5.1, 10.2);
      model.add(plinth, dome, harmika, spire, gateL, gateR, gateTop);
      halfW = 9.5;
      halfD = 10.5;
      break;
    }
    case 'monastery': {
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(16, 6.2, 10)), primaryMat);
      base.position.y = 3.1;
      const mid = new THREE.Mesh(track(new THREE.BoxGeometry(12.2, 5.2, 8.2)), accentMat);
      mid.position.y = 8.8;
      const top = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 4.0, 6.4)), primaryMat);
      top.position.y = 13.4;
      const roof = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 1.1, 7.6)), goldMat);
      roof.position.y = 15.8;
      const band = new THREE.Mesh(track(new THREE.BoxGeometry(16.4, 0.9, 10.4)), accentMat);
      band.position.y = 6.0;
      model.add(base, mid, top, roof, band);
      halfW = 8.8;
      halfD = 5.8;
      break;
    }
    case 'church': {
      const nave = new THREE.Mesh(track(new THREE.BoxGeometry(10.5, 9.2, 15.5)), primaryMat);
      nave.position.y = 4.6;
      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(8.6, 4.2, 4)), accentMat);
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(1.0, 1.0, 1.4);
      roof.position.y = 11.2;
      const gable = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 3.2, 1.2)), marbleMat);
      gable.position.set(0, 10.6, 7.2);
      const crossV = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 3.2, 0.45)), goldMat);
      crossV.position.set(0, 13.8, 7.3);
      const crossH = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.45, 0.45)), goldMat);
      crossH.position.set(0, 14.3, 7.3);
      model.add(nave, roof, gable, crossV, crossH);
      for (const sx of [-4.2, 4.2]) {
        const sp = new THREE.Mesh(track(new THREE.CylinderGeometry(1.1, 1.3, 13.8, 8)), primaryMat);
        sp.position.set(sx, 6.9, 6.8);
        const cone = new THREE.Mesh(track(new THREE.ConeGeometry(1.5, 4.4, 8)), accentMat);
        cone.position.set(sx, 16.0, 6.8);
        model.add(sp, cone);
      }
      halfW = 6.2;
      halfD = 8.6;
      break;
    }
    case 'lighthouse': {
      const base = new THREE.Mesh(track(new THREE.CylinderGeometry(4.4, 5.2, 2.2, 16)), stoneMat);
      base.position.y = 1.1;
      model.add(base);
      for (let i = 0; i < 5; i++) {
        const seg = new THREE.Mesh(
          track(new THREE.CylinderGeometry(3.2 - i * 0.36, 3.55 - i * 0.36, 3.8, 16)),
          i % 2 === 0 ? marbleMat : accentMat,
        );
        seg.position.y = 4.1 + i * 3.8;
        model.add(seg);
      }
      const lantern = new THREE.Mesh(
        track(new THREE.CylinderGeometry(1.75, 1.75, 2.2, 12)),
        track(new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.95 })),
      );
      lantern.position.y = 22.4;
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(2.1, 2.6, 12)), accentMat);
      cap.position.y = 24.8;
      model.add(lantern, cap);
      halfW = 5.4;
      halfD = 5.4;
      break;
    }
    case 'stepwell': {
      const outer = new THREE.Mesh(track(new THREE.BoxGeometry(16, 1.2, 16)), primaryMat);
      outer.position.y = 0.6;
      model.add(outer);
      for (let i = 0; i < 5; i++) {
        const sRing = new THREE.Mesh(
          track(new THREE.BoxGeometry(13.8 - i * 2.1, 1.0, 13.8 - i * 2.1)),
          i % 2 === 0 ? accentMat : stoneMat,
        );
        sRing.position.y = 1.4 + i * 0.7;
        model.add(sRing);
      }
      const pool = new THREE.Mesh(track(new THREE.BoxGeometry(3.6, 0.3, 3.6)), waterMat);
      pool.position.y = 5.05;
      model.add(pool);
      for (const sx of [-6.4, 6.4]) {
        const pav = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 4.8, 2.6)), primaryMat);
        pav.position.set(sx, 3.6, -6.2);
        const cap = new THREE.Mesh(track(new THREE.SphereGeometry(1.3, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), goldMat);
        cap.position.set(sx, 6.0, -6.2);
        model.add(pav, cap);
      }
      halfW = 8.6;
      halfD = 8.6;
      break;
    }
    case 'pagoda': {
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(11, 2.2, 11)), stoneMat);
      base.position.y = 1.1;
      model.add(base);
      for (let i = 0; i < 4; i++) {
        const w = 8.2 - i * 1.45;
        const body = new THREE.Mesh(track(new THREE.BoxGeometry(w, 2.8, w)), i % 2 === 0 ? primaryMat : marbleMat);
        body.position.y = 3.5 + i * 3.6;
        const roof = new THREE.Mesh(track(new THREE.ConeGeometry(w * 0.92, 1.8, 4)), accentMat);
        roof.rotation.y = Math.PI / 4;
        roof.position.y = 5.4 + i * 3.6;
        model.add(body, roof);
      }
      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 3.2, 8)), goldMat);
      spire.position.y = 18.6;
      model.add(spire);
      halfW = 6.2;
      halfD = 6.2;
      break;
    }
    case 'palace': {
      const wing = new THREE.Mesh(track(new THREE.BoxGeometry(20, 8.6, 11)), primaryMat);
      wing.position.y = 4.3;
      const center = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 12.2, 12.4)), primaryMat);
      center.position.y = 6.1;
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(3.8, 16, 12)), accentMat);
      dome.scale.set(1, 1.08, 1);
      dome.position.y = 13.6;
      const finial = new THREE.Mesh(track(new THREE.ConeGeometry(0.35, 2.2, 8)), goldMat);
      finial.position.y = 18.4;
      model.add(wing, center, dome, finial);
      for (const sx of [-7.8, 7.8]) {
        const td = new THREE.Mesh(track(new THREE.SphereGeometry(2.1, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65)), accentMat);
        td.position.set(sx, 8.8, 0);
        model.add(td);
      }
      halfW = 10.6;
      halfD = 6.8;
      break;
    }
    case 'fort': {
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(17.5, 7.8, 13.5)), primaryMat);
      wall.position.y = 3.9;
      const parapet = new THREE.Mesh(track(new THREE.BoxGeometry(18.2, 0.9, 14.2)), accentMat);
      parapet.position.y = 8.1;
      const gate = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 5.2, 14.0)), darkMat);
      gate.position.y = 2.6;
      model.add(wall, parapet, gate);
      for (const sx of [-8.4, 8.4]) {
        for (const sz of [-6.4, 6.4]) {
          const bastion = new THREE.Mesh(track(new THREE.CylinderGeometry(2.2, 2.5, 10.4, 10)), primaryMat);
          bastion.position.set(sx, 5.2, sz);
          const cap = new THREE.Mesh(track(new THREE.SphereGeometry(1.75, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55)), accentMat);
          cap.position.set(sx, 10.4, sz);
          model.add(bastion, cap);
        }
      }
      halfW = 10.6;
      halfD = 8.6;
      break;
    }
    case 'memorial': {
      const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 2.2, 11.5)), stoneMat);
      plinth.position.y = 1.1;
      const obelisk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.95, 2.5, 17.5, 4)), primaryMat);
      obelisk.rotation.y = Math.PI / 4;
      obelisk.position.y = 10.9;
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(1.35, 2.4, 4)), accentMat);
      cap.rotation.y = Math.PI / 4;
      cap.position.y = 20.8;
      model.add(plinth, obelisk, cap);
      halfW = 6.2;
      halfD = 6.2;
      break;
    }
    case 'shrine':
    default: {
      const base = new THREE.Mesh(track(new THREE.BoxGeometry(14.5, 2.0, 12.5)), stoneMat);
      base.position.y = 1.0;
      const hall = new THREE.Mesh(track(new THREE.BoxGeometry(11.5, 6.8, 9.8)), primaryMat);
      hall.position.y = 5.4;
      const dome = new THREE.Mesh(track(new THREE.SphereGeometry(3.6, 16, 12)), accentMat);
      dome.scale.set(1, 1.12, 1);
      dome.position.y = 10.6;
      const spire = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 2.2, 8)), goldMat);
      spire.position.y = 15.2;
      model.add(base, hall, dome, spire);
      for (const sx of [-5.8, 5.8]) {
        const min = new THREE.Mesh(track(new THREE.CylinderGeometry(0.65, 0.85, 13.5, 10)), marbleMat);
        min.position.set(sx, 7.2, 4.4);
        const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.85, 10, 8)), accentMat);
        cap.position.set(sx, 14.3, 4.4);
        model.add(min, cap);
      }
      halfW = 7.8;
      halfD = 6.8;
      break;
    }
  }

  model.scale.setScalar(s);
  g.add(model);

  // Foreground plaque signboard displaying real monument name + city
  const plaqueW = mon.isSignature ? 11.2 : 8.2;
  const plaqueH = mon.isSignature ? 3.0 : 2.3;
  const plaque = makeTextPlaque(
    mon.name,
    mon.city,
    mon.isSignature ? '#0f172a' : '#1e293b',
    '#f8fafc',
    mon.isSignature ? '#facc15' : '#38bdf8',
    plaqueW,
    plaqueH,
    track,
  );
  const standZ = halfD * s + 1.8;
  const postL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 3.1, 6)), darkMat);
  postL.position.set(-plaqueW * 0.35, 1.55, standZ);
  const postR = postL.clone();
  postR.position.x = plaqueW * 0.35;
  plaque.position.set(0, 2.95, standZ + 0.08);
  g.add(postL, postR, plaque);

  return { group: g, halfW: halfW * s, halfD: halfD * s };
}

/**
 * 6 genuinely distinct regional Indian house archetypes (no more identical boxes!).
 */
export function makeRegionalHouseMesh(
  state: IndianStateDef,
  variant: number,
  track: TrackFn,
  textures: GameTextures,
): THREE.Group {
  const g = new THREE.Group();
  const arch = getRegionalHouseArchetype(state);
  const wallMat = track(new THREE.MeshStandardMaterial({ color: state.wallHex, map: textures.plasterMap, roughness: 0.85 }));
  const roofMat = track(new THREE.MeshStandardMaterial({ color: state.roofHex, roughness: 0.78 }));
  const accentMat = track(new THREE.MeshStandardMaterial({ color: state.accentHex, roughness: 0.55 }));
  const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.9 }));
  const winMat = track(new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.2, metalness: 0.6 }));

  if (arch === 'himalayan_chalet') {
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 1.1, 8.6)), track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.95 })));
    plinth.position.y = 0.55;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(9.6, 5.2, 7.6)), variant % 2 === 0 ? woodMat : wallMat);
    body.position.y = 3.7;
    const balcony = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 0.32, 1.8)), woodMat);
    balcony.position.set(0, 3.8, 4.3);
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(9.8, 0.8, 0.2)), woodMat);
    rail.position.set(0, 4.3, 5.1);
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(7.9, 3.6, 4)), roofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.08, 1, 0.94);
    roof.position.y = 8.1;
    const chimney = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.8, 1.1)), track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 })));
    chimney.position.set(2.8, 8.4, -1.2);
    g.add(plinth, body, balcony, rail, roof, chimney);
  } else if (arch === 'rajasthan_haveli') {
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 6.2, 8.2)), wallMat);
    body.position.y = 3.1;
    const parapet = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.9, 8.6)), accentMat);
    parapet.position.y = 6.6;
    const jharokha = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 2.6, 1.3)), accentMat);
    jharokha.position.set(0, 4.4, 4.4);
    const domeL = new THREE.Mesh(track(new THREE.SphereGeometry(1.25, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6)), accentMat);
    domeL.position.set(-3.4, 7.0, 2.4);
    const domeR = domeL.clone();
    domeR.position.x = 3.4;
    const win = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 1.6, 1.45)), winMat);
    win.position.set(0, 4.4, 4.5);
    g.add(body, parapet, jharokha, domeL, domeR, win);
  } else if (arch === 'northeast_stilt') {
    for (const sx of [-3.6, 3.6]) {
      for (const sz of [-2.8, 2.8]) {
        const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.32, 2.2, 8)), woodMat);
        post.position.set(sx, 1.1, sz);
        g.add(post);
      }
    }
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(10.4, 0.4, 8.6)), woodMat);
    deck.position.y = 2.2;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(8.8, 3.8, 6.6)), wallMat);
    body.position.set(0, 4.3, -0.4);
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(7.8, 3.2, 4)), roofMat);
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.12, 1, 0.96);
    roof.position.y = 7.7;
    const steps = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 1.4, 2.2)), woodMat);
    steps.position.set(0, 0.7, 4.6);
    g.add(deck, body, roof, steps);
  } else if (arch === 'coastal_villa') {
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(10.0, 4.6, 7.8)), wallMat);
    body.position.y = 2.3;
    const veranda = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 0.4, 2.6)), roofMat);
    veranda.position.set(0, 3.2, 4.8);
    for (const px of [-4.2, -1.4, 1.4, 4.2]) {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.26, 3.2, 8)), track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 })));
      col.position.set(px, 1.6, 5.8);
      g.add(col);
    }
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(7.9, 2.9, 4)), track(new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 })));
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.12, 1, 0.92);
    roof.position.y = 6.0;
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(10.1, 0.45, 7.9)), accentMat);
    trim.position.y = 4.6;
    g.add(body, veranda, roof, trim);
  } else if (arch === 'punjab_bungalow') {
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 5.4, 8.2)), wallMat);
    body.position.y = 2.7;
    const upper = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 3.4, 5.6)), wallMat);
    upper.position.set(-1.2, 7.1, -0.8);
    const roof = new THREE.Mesh(track(new THREE.BoxGeometry(10.6, 0.6, 8.6)), roofMat);
    roof.position.y = 5.6;
    const topCap = new THREE.Mesh(track(new THREE.BoxGeometry(6.6, 0.5, 6.0)), accentMat);
    topCap.position.set(-1.2, 9.0, -0.8);
    const porch = new THREE.Mesh(track(new THREE.BoxGeometry(4.2, 0.45, 2.8)), accentMat);
    porch.position.set(1.6, 3.5, 4.9);
    const tank = new THREE.Mesh(track(new THREE.CylinderGeometry(0.75, 0.75, 1.4, 10)), track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })));
    tank.position.set(3.2, 6.6, -2.0);
    g.add(body, upper, roof, topCap, porch, tank);
  } else {
    // deccan_courtyard
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(10.4, 5.0, 8.4)), wallMat);
    body.position.y = 2.5;
    const cornice = new THREE.Mesh(track(new THREE.BoxGeometry(10.9, 0.55, 8.9)), accentMat);
    cornice.position.y = 5.2;
    const archRoof = new THREE.Mesh(track(new THREE.CylinderGeometry(2.6, 2.6, 7.2, 12, 1, false, 0, Math.PI)), roofMat);
    archRoof.rotation.z = Math.PI / 2;
    archRoof.position.set(0, 5.5, 0);
    const winL = new THREE.Mesh(track(new THREE.BoxGeometry(1.8, 1.8, 8.6)), winMat);
    winL.position.set(-2.6, 3.0, 0);
    const winR = winL.clone();
    winR.position.x = 2.6;
    g.add(body, cornice, archRoof, winL, winR);
  }

  // Front painted wooden door on every regional house
  const door = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 2.5, 0.25)), woodMat);
  door.position.set(0, arch === 'northeast_stilt' ? 3.5 : 1.25, arch === 'coastal_villa' ? 4.0 : 4.2);
  g.add(door);

  return g;
}

/**
 * Animates a character's 3D mouth/lips when talking. Safe on any group built by makeCulturalPersonMesh.
 */
export function animateCharacterLips(
  group: THREE.Object3D,
  talking: boolean,
  elapsed: number,
  seed = 0,
): void {
  const mouth = group.userData.mouthMesh as THREE.Object3D | undefined;
  if (!mouth) return;
  if (talking) {
    const wave = Math.abs(Math.sin(elapsed * 13.5 + seed * 1.9));
    mouth.scale.y = 0.65 + wave * 2.25;
    mouth.scale.x = 1.0 - wave * 0.14;
  } else {
    mouth.scale.y = 1.0;
    mouth.scale.x = 1.0;
  }
}

/**
 * Culturally authentic, physically diverse Indian citizen mesh:
 * varied height (short/average/tall), body build (thin/athletic/heavy), gender,
 * 6 skin tones, distinct hairstyles, beards & moustaches, 3D eyes, eyebrows, nose, ears,
 * and an animated mouth/lips mesh (`userData.mouthMesh`) that moves when talking!
 */
export function makeCulturalPersonMesh(
  state: IndianStateDef,
  variant: number,
  track: TrackFn,
): THREE.Group {
  const g = new THREE.Group();
  const hSeed = Math.abs(variant * 2654435761 + Math.round(state.centerX * 0.01)) >>> 0;
  const rnd = (shift: number) => ((hSeed >>> shift) & 0xff) / 255;

  const dress = getCulturalDressStyle(state);
  const clothHex = state.coatPalette[variant % state.coatPalette.length];
  const altHex = state.coatPalette[(variant + 1) % state.coatPalette.length];
  const clothMat = track(new THREE.MeshStandardMaterial({ color: clothHex, roughness: 0.78 }));
  const altMat = track(new THREE.MeshStandardMaterial({ color: altHex, roughness: 0.72 }));
  const whiteMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }));
  const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
  const skinTones = [0xc68642, 0xd9a17a, 0xa86b3f, 0xe0b289, 0x8d5524, 0xf1c27d];
  const skinMat = track(new THREE.MeshStandardMaterial({ color: skinTones[hSeed % skinTones.length], roughness: 0.62 }));
  const hairColors = [0x111827, 0x1f2937, 0x3b2314, 0x292524, 0x4b5563];
  const hairMat = track(new THREE.MeshStandardMaterial({ color: hairColors[(hSeed >> 3) % hairColors.length], roughness: 0.86 }));
  const goldMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35, metalness: 0.45 }));
  const lipMat = track(new THREE.MeshStandardMaterial({ color: 0x8b3a3a, roughness: 0.45 }));
  const scleraMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
  const irisMat = track(new THREE.MeshBasicMaterial({ color: 0x0f172a }));

  const isWoman = variant % 2 === 1;
  // Physical diversity: short (0.86) to tall (1.16)
  const heightScale = 0.86 + rnd(4) * 0.30;
  // Body build: thin (0.78), athletic (1.0), stocky/heavy (1.36)
  const buildBucket = (hSeed >> 6) % 4;
  const widthScale = buildBucket === 0 ? 0.78 : buildBucket === 1 ? 0.96 : buildBucket === 2 ? 1.12 : 1.34;
  const depthScale = buildBucket === 0 ? 0.8 : buildBucket === 1 ? 0.94 : buildBucket === 2 ? 1.08 : 1.30;

  // Lower garment
  if (dress === 'mundu_saree' && !isWoman) {
    const mundu = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24 * widthScale, 0.28 * widthScale, 0.76, 10)), whiteMat);
    mundu.position.y = 0.42;
    const border = new THREE.Mesh(track(new THREE.CylinderGeometry(0.275 * widthScale, 0.285 * widthScale, 0.08, 10)), goldMat);
    border.position.y = 0.09;
    g.add(mundu, border);
  } else if (isWoman && (dress === 'mundu_saree' || dress === 'rajasthan_pagri' || dress === 'urban_ethnic')) {
    const skirt = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22 * widthScale, 0.38 * widthScale, 0.82, 12)), clothMat);
    skirt.position.y = 0.43;
    const hem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.36 * widthScale, 0.39 * widthScale, 0.09, 12)), goldMat);
    hem.position.y = 0.08;
    g.add(skirt, hem);
  } else {
    for (const lx of [-0.1 * widthScale, 0.1 * widthScale]) {
      const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.085 * Math.sqrt(widthScale), 0.075, 0.62, 8)), dress === 'turban_kurta' ? whiteMat : darkMat);
      leg.position.set(lx, 0.31, 0);
      g.add(leg);
    }
  }

  // Torso (scaled by build)
  const torsoH = dress === 'pheran_cap' || dress === 'himalayan_goncha' ? 0.92 : 0.68;
  const torsoY = dress === 'pheran_cap' || dress === 'himalayan_goncha' ? 0.96 : 1.02;
  const topRadius = (buildBucket === 1 ? 0.27 : 0.24) * widthScale;
  const botRadius = (isWoman ? 0.21 : 0.27) * (buildBucket === 3 ? 1.08 : 0.96) * widthScale;
  const torso = new THREE.Mesh(
    track(new THREE.CylinderGeometry(topRadius, botRadius, torsoH, 12)),
    dress === 'mundu_saree' && !isWoman ? whiteMat : clothMat,
  );
  torso.scale.set(1, 1, depthScale / widthScale);
  torso.position.y = torsoY;
  g.add(torso);

  // Arms
  for (const ax of [-0.28 * widthScale - 0.02, 0.28 * widthScale + 0.02]) {
    const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.064 * Math.sqrt(widthScale), 0.056, 0.56, 8)), clothMat);
    arm.position.set(ax, 1.02, 0);
    arm.rotation.z = ax < 0 ? 0.12 : -0.12;
    g.add(arm);
    // Hand sphere
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 6, 6)), skinMat);
    hand.position.set(0, -0.29, 0);
    arm.add(hand);
  }

  // Cultural sash / dupatta / shawl
  if (dress === 'northeast_shawl' || dress === 'himalayan_goncha' || isWoman) {
    const sash = new THREE.Mesh(track(new THREE.BoxGeometry(0.56 * widthScale, 0.22, 0.36 * depthScale)), altMat);
    sash.position.set(0, 1.24, 0.02);
    sash.rotation.z = 0.26;
    g.add(sash);
  }
  if (dress === 'pheran_cap') {
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.5 * widthScale, 0.08, 0.32 * depthScale)), goldMat);
    trim.position.set(0, 0.58, 0.06);
    g.add(trim);
  }

  // Head group with complete 3D facial anatomy (Eyes, Brows, Nose, Ears, Animated Lips, Hair, Beards & Moustaches!)
  const headGrp = new THREE.Group();
  headGrp.position.y = 1.62;
  const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.21, 14, 12)), skinMat);
  headGrp.add(head);

  // Left & Right 3D Ears
  for (const ex of [-0.205, 0.205]) {
    const ear = new THREE.Mesh(track(new THREE.SphereGeometry(0.044, 6, 6)), skinMat);
    ear.scale.set(0.55, 1.05, 0.72);
    ear.position.set(ex, 0.0, 0.01);
    headGrp.add(ear);
    if (isWoman) {
      const earring = new THREE.Mesh(track(new THREE.SphereGeometry(0.02, 6, 6)), goldMat);
      earring.position.set(ex * 1.02, -0.055, 0.02);
      headGrp.add(earring);
    }
  }

  // 3D Eyes (White sclera + dark pupil + eyebrows)
  for (const ex of [-0.072, 0.072]) {
    const sclera = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 6, 6)), scleraMat);
    sclera.position.set(ex, 0.038, 0.178);
    const pupil = new THREE.Mesh(track(new THREE.SphereGeometry(0.017, 6, 6)), irisMat);
    pupil.position.set(ex, 0.038, 0.204);
    const brow = new THREE.Mesh(track(new THREE.BoxGeometry(0.062, 0.015, 0.02)), hairMat);
    brow.position.set(ex, 0.088, 0.184);
    brow.rotation.z = ex < 0 ? 0.08 : -0.08;
    headGrp.add(sclera, pupil, brow);
  }

  // 3D Sculpted Nose
  const nose = new THREE.Mesh(track(new THREE.ConeGeometry(0.028, 0.078, 6)), skinMat);
  nose.rotation.x = Math.PI * 0.42;
  nose.position.set(0, -0.005, 0.212);
  headGrp.add(nose);

  // Animated 3D Mouth / Lips (scales vertically when talking!)
  const mouth = new THREE.Mesh(track(new THREE.BoxGeometry(0.088, 0.024, 0.026)), lipMat);
  mouth.position.set(0, -0.082, 0.194);
  headGrp.add(mouth);
  g.userData.mouthMesh = mouth;

  // Men: Varied Beards & Moustaches (0 = clean, 1 = moustache, 2 = full beard, 3 = goatee, 4 = stubble/trim)
  if (!isWoman) {
    const facialStyle = (hSeed >> 9) % 5;
    if (facialStyle === 1 || facialStyle === 2 || facialStyle === 4) {
      // Handlebar / neat moustache
      const stacheL = new THREE.Mesh(track(new THREE.BoxGeometry(0.062, 0.022, 0.03)), hairMat);
      stacheL.position.set(-0.03, -0.052, 0.202);
      stacheL.rotation.z = 0.16;
      const stacheR = new THREE.Mesh(track(new THREE.BoxGeometry(0.062, 0.022, 0.03)), hairMat);
      stacheR.position.set(0.03, -0.052, 0.202);
      stacheR.rotation.z = -0.16;
      headGrp.add(stacheL, stacheR);
    }
    if (facialStyle === 2) {
      // Full beard wrapping jaw & chin
      const beard = new THREE.Mesh(track(new THREE.SphereGeometry(0.185, 10, 8, 0, Math.PI * 2, Math.PI * 0.56, Math.PI * 0.4)), hairMat);
      beard.scale.set(1.0, 1.05, 1.08);
      beard.position.set(0, -0.025, 0.05);
      headGrp.add(beard);
    } else if (facialStyle === 3) {
      // Stylish goatee
      const goatee = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.085, 0.055)), hairMat);
      goatee.position.set(0, -0.145, 0.168);
      headGrp.add(goatee);
    } else if (facialStyle === 4) {
      // Neat trimmed jaw beard
      const trim = new THREE.Mesh(track(new THREE.SphereGeometry(0.195, 10, 8, 0, Math.PI * 2, Math.PI * 0.68, Math.PI * 0.26)), hairMat);
      trim.position.set(0, -0.02, 0.03);
      headGrp.add(trim);
    }
  }

  // Distinct Hairstyles + Regional Headgear!
  const hairStyle = (hSeed >> 12) % 4;
  if (dress === 'turban_kurta' && !isWoman) {
    const turb = new THREE.Mesh(track(new THREE.SphereGeometry(0.25, 12, 10)), altMat);
    turb.scale.set(1.06, 0.72, 1.06);
    turb.position.y = 0.17;
    headGrp.add(turb);
  } else if (dress === 'rajasthan_pagri' && !isWoman) {
    const pagri = new THREE.Mesh(track(new THREE.TorusGeometry(0.21, 0.095, 8, 14)), altMat);
    pagri.rotation.x = Math.PI / 2;
    pagri.position.y = 0.15;
    const plume = new THREE.Mesh(track(new THREE.ConeGeometry(0.09, 0.24, 6)), goldMat);
    plume.position.set(0.14, 0.26, 0.08);
    headGrp.add(pagri, plume);
  } else if (dress === 'pheran_cap') {
    const cap = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.22, 0.14, 12)), isWoman ? altMat : darkMat);
    cap.position.y = 0.17;
    headGrp.add(cap);
  } else if (dress === 'himalayan_goncha') {
    const topi = new THREE.Mesh(track(new THREE.CylinderGeometry(0.2, 0.21, 0.16, 12)), darkMat);
    topi.position.y = 0.17;
    const band = new THREE.Mesh(track(new THREE.CylinderGeometry(0.215, 0.215, 0.055, 12)), altMat);
    band.position.y = 0.13;
    headGrp.add(topi, band);
  } else if (dress === 'northeast_shawl') {
    const band = new THREE.Mesh(track(new THREE.TorusGeometry(0.205, 0.035, 6, 12)), altMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 0.12;
    headGrp.add(band);
    if (!isWoman) {
      const feather = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.28, 0.02)), whiteMat);
      feather.position.set(-0.18, 0.28, 0);
      feather.rotation.z = 0.25;
      headGrp.add(feather);
    }
  } else {
    const hair = new THREE.Mesh(track(new THREE.SphereGeometry(0.218, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56)), hairMat);
    hair.position.y = 0.02;
    headGrp.add(hair);
    if (isWoman) {
      if (hairStyle === 0 || hairStyle === 1) {
        // Long flowing back hair / plait
        const backHair = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.11, 0.44, 8)), hairMat);
        backHair.position.set(0, -0.14, -0.14);
        headGrp.add(backHair);
      } else {
        // High bun hairstyle
        const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 8, 8)), hairMat);
        bun.position.set(0, 0.14, -0.19);
        headGrp.add(bun);
      }
      const bindi = new THREE.Mesh(track(new THREE.SphereGeometry(0.018, 6, 6)), track(new THREE.MeshBasicMaterial({ color: 0xdc2626 })));
      bindi.position.set(0, 0.08, 0.196);
      headGrp.add(bindi);
    } else if (hairStyle === 2) {
      // Wavy puff / quiff
      const puff = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.09, 0.18)), hairMat);
      puff.position.set(0, 0.21, 0.06);
      headGrp.add(puff);
    } else if (hairStyle === 3) {
      // Curly afro/volume crown
      const curl = new THREE.Mesh(track(new THREE.SphereGeometry(0.23, 10, 8)), hairMat);
      curl.scale.set(1.04, 0.72, 1.0);
      curl.position.set(0, 0.14, -0.02);
      headGrp.add(curl);
    }
  }

  g.add(headGrp);
  g.scale.set(1, heightScale, 1);
  return g;
}
