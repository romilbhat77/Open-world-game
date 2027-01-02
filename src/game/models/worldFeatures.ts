import * as THREE from 'three';
import { isWebGpuShaderMode } from '../rendering/shaders';

const _wgpuSkyDay = new THREE.Color(0x8ec3ee);
const _wgpuSkyDusk = new THREE.Color(0xd98a64);
const _wgpuSkyNight = new THREE.Color(0x0b1526);

export interface SkyCelestials {
  group: THREE.Group;
  starPoints: THREE.Points;
  moonMesh: THREE.Mesh;
  moonHalo: THREE.Mesh;
  sunDisc: THREE.Mesh;
  update: (
    focusX: number,
    focusZ: number,
    sunOffsetX: number,
    sunOffsetY: number,
    sunOffsetZ: number,
    dayFactor: number,
    nightFactor: number,
  ) => void;
  dispose: () => void;
}

/**
 * Exclusive Day/Night sky bodies:
 * - Daytime shows ONLY the crisp sun disc (no stars or moon overpowering the sky).
 * - Nighttime shows a black/deep-navy sky with shimmering stars and a glowing moon.
 */
export function buildSkyCelestials(): SkyCelestials {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  // Starfield hemisphere (only visible at night)
  const starCount = 1200;
  const starPos = new Float32Array(starCount * 3);
  const starColors = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(0.08 + Math.random() * 0.92); // upper sky hemisphere only
    const r = 1350;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    const tint = 0.8 + Math.random() * 0.2;
    starColors[i * 3] = i % 7 === 0 ? 0.88 : tint;
    starColors[i * 3 + 1] = tint;
    starColors[i * 3 + 2] = i % 5 === 0 ? 1.0 : tint;
  }
  const starGeo = track(new THREE.BufferGeometry());
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(starColors, 3));
  const starMat = track(
    new THREE.PointsMaterial({
      size: 4.5,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    }),
  );
  const starPoints = new THREE.Points(starGeo, starMat);
  starPoints.frustumCulled = false;
  starPoints.renderOrder = -2;
  group.add(starPoints);

  // Soft radial glow texture shared by moon halo & sun disc
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gCtx = glowCanvas.getContext('2d')!;
  const grad = gCtx.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(220,234,255,0.55)');
  grad.addColorStop(0.6, 'rgba(160,196,245,0.14)');
  grad.addColorStop(1, 'rgba(160,196,245,0)');
  gCtx.fillStyle = grad;
  gCtx.fillRect(0, 0, 128, 128);
  const glowTex = track(new THREE.CanvasTexture(glowCanvas));
  glowTex.needsUpdate = true;

  // Moon crater texture
  const mCanvas = document.createElement('canvas');
  mCanvas.width = 128;
  mCanvas.height = 128;
  const mCtx = mCanvas.getContext('2d')!;
  mCtx.fillStyle = '#e5edf7';
  mCtx.fillRect(0, 0, 128, 128);
  mCtx.fillStyle = 'rgba(130,150,178,0.35)';
  for (const [cx, cy, cr] of [
    [42, 46, 16],
    [82, 38, 11],
    [68, 76, 19],
    [32, 86, 10],
    [94, 82, 13],
  ]) {
    mCtx.beginPath();
    mCtx.arc(cx, cy, cr, 0, Math.PI * 2);
    mCtx.fill();
  }
  const moonTex = track(new THREE.CanvasTexture(mCanvas));
  moonTex.needsUpdate = true;

  const moonMat = track(
    new THREE.MeshBasicMaterial({
      map: moonTex,
      color: 0xeef4ff,
      fog: false,
      transparent: true,
      opacity: 0,
    }),
  );
  const moonMesh = new THREE.Mesh(track(new THREE.SphereGeometry(28, 20, 16)), moonMat);
  moonMesh.renderOrder = -1;
  group.add(moonMesh);

  const haloMat = track(
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xbad6ff,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
  );
  const moonHalo = new THREE.Mesh(track(new THREE.PlaneGeometry(165, 165)), haloMat);
  moonHalo.renderOrder = -1;
  group.add(moonHalo);

  const sunMat = track(
    new THREE.MeshBasicMaterial({
      map: glowTex,
      color: 0xfff3c4,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false,
      side: THREE.DoubleSide,
    }),
  );
  const sunDisc = new THREE.Mesh(track(new THREE.PlaneGeometry(195, 195)), sunMat);
  sunDisc.renderOrder = -1;
  group.add(sunDisc);

  // Procedural Rayleigh + Mie Atmospheric Sky Dome (dynamic winter zenith, horizon mist, sunset band, cirrus wisps & night twilight)
  const skyDomeMat = track(
    isWebGpuShaderMode()
      ? new THREE.MeshBasicMaterial({
          side: THREE.BackSide,
          depthWrite: false,
          fog: false,
          color: 0x8ec3ee,
        })
      : new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0.45, 0.35, 0.8).normalize() },
        uDayFactor: { value: 1.0 },
        uNightFactor: { value: 0.0 },
        uDuskFactor: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vWorldDir = normalize(position);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform float uDayFactor;
        uniform float uNightFactor;
        uniform float uDuskFactor;
        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }
        float vnoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float elev = max(dir.y, 0.0);
          float horiz = pow(1.0 - elev, 3.2);
          float sunDot = max(dot(dir, normalize(uSunDir)), 0.0);

          // Rayleigh crisp clear-day sky gradient matched to DaySkyHDRI069A reference
          vec3 dayZenith = vec3(0.11, 0.36, 0.72);
          vec3 dayHorizon = vec3(0.66, 0.81, 0.94);
          vec3 daySky = mix(dayZenith, dayHorizon, horiz);

          // Warm golden-amber sunset/dawn scattering near sun azimuth
          vec3 duskZenith = vec3(0.18, 0.22, 0.44);
          vec3 duskHorizon = vec3(0.92, 0.48, 0.26);
          vec3 duskSky = mix(duskZenith, duskHorizon, pow(1.0 - elev, 2.2));
          duskSky += vec3(0.45, 0.22, 0.06) * pow(sunDot, 5.0) * (0.4 + 0.6 * horiz);

          // Deep moonlit winter night sky (never flat pure #000 void)
          vec3 nightZenith = vec3(0.014, 0.024, 0.055);
          vec3 nightHorizon = vec3(0.048, 0.072, 0.13);
          vec3 nightSky = mix(nightZenith, nightHorizon, pow(1.0 - elev, 2.6));

          vec3 col = mix(daySky, nightSky, uNightFactor);
          col = mix(col, duskSky, uDuskFactor * 0.78);

          // Mie forward-scattering solar aureole & crisp sun core glow
          float mieHalo = pow(sunDot, 12.0) * 0.32 + pow(sunDot, 160.0) * 0.95;
          vec3 sunTint = mix(vec3(1.0, 0.96, 0.86), vec3(1.0, 0.56, 0.28), uDuskFactor);
          col += sunTint * mieHalo * max(uDayFactor, uDuskFactor * 0.85);

          // Sunlit puffy cumulus cloud clusters + high cirrus wisps (matching DaySkyHDRI069A)
          if (dir.y > 0.03) {
            vec2 cuv = dir.xz / (dir.y + 0.22) * 1.15;
            float n1 = vnoise(cuv * 1.15 + vec2(1.3, -2.1));
            float n2 = vnoise(cuv * 2.4 + vec2(-4.2, 3.3));
            float n3 = vnoise(cuv * 5.2 + vec2(2.7, 1.4));
            float cumulusShape = n1 * 0.56 + n2 * 0.30 + n3 * 0.14;
            float cumulusMask = smoothstep(0.57, 0.77, cumulusShape) * smoothstep(0.03, 0.16, dir.y) * (1.0 - smoothstep(0.72, 1.0, dir.y) * 0.25);

            // Soft sunlit top vs cool sky-blue shadow base
            float litSample = vnoise((cuv + uSunDir.xz * 0.09) * 1.15 + vec2(1.3, -2.1)) * 0.65 + n2 * 0.35;
            float shade = clamp(0.45 + (cumulusShape - litSample) * 2.4 + pow(sunDot, 4.0) * 0.35, 0.18, 1.0);
            vec3 cloudLit = mix(vec3(1.0, 1.0, 1.0), vec3(1.0, 0.74, 0.54), uDuskFactor * 0.75);
            vec3 cloudShadow = mix(vec3(0.64, 0.74, 0.86), vec3(0.56, 0.36, 0.34), uDuskFactor * 0.7);
            vec3 cloudCol = mix(cloudShadow, cloudLit, shade);
            cloudCol = mix(cloudCol, vec3(0.11, 0.15, 0.24), uNightFactor * 0.88);
            col = mix(col, cloudCol, cumulusMask * 0.86);

            // Faint wispy cirrus streaks behind cumulus
            vec2 wuv = dir.xz / (dir.y + 0.18) * 1.85;
            float cirrusN = vnoise(wuv) * 0.6 + vnoise(wuv * 2.3 + vec2(3.7, -1.9)) * 0.4;
            float cirrus = smoothstep(0.62, 0.88, cirrusN) * smoothstep(0.08, 0.30, dir.y) * (1.0 - cumulusMask);
            col = mix(col, mix(vec3(0.95, 0.98, 1.0), vec3(0.12, 0.16, 0.25), uNightFactor), cirrus * 0.22);
          }

          // Blend slightly below horizon smoothly into atmospheric haze
          if (dir.y < 0.0) {
            vec3 groundFade = mix(dayHorizon, nightHorizon, uNightFactor);
            col = mix(groundFade, groundFade * 0.82, clamp(-dir.y * 4.0, 0.0, 1.0));
          }

          gl_FragColor = vec4(col, 1.0);
        }
      `,
    }),
  );
  const skyDome = new THREE.Mesh(track(new THREE.SphereGeometry(2150, 32, 20)), skyDomeMat);
  skyDome.frustumCulled = false;
  skyDome.renderOrder = -10;
  group.add(skyDome);

  const update: SkyCelestials['update'] = (
    focusX,
    focusZ,
    sunOffsetX,
    sunOffsetY,
    sunOffsetZ,
    dayFactor,
    nightFactor,
  ) => {
    group.position.set(focusX, 0, focusZ);

    const sunLen = Math.hypot(sunOffsetX, sunOffsetY, sunOffsetZ) || 1;
    const sunDirX = sunOffsetX / sunLen;
    const sunDirY = sunOffsetY / sunLen;
    const sunDirZ = sunOffsetZ / sunLen;
    const duskGlow = THREE.MathUtils.clamp(Math.sin(Math.min(1, dayFactor) * Math.PI) * (1.0 - Math.max(0, sunDirY - 0.12) * 1.9), 0, 1);

    if (skyDomeMat instanceof THREE.ShaderMaterial) {
      skyDomeMat.uniforms.uSunDir.value.set(sunDirX, Math.max(0.02, sunDirY), sunDirZ).normalize();
      skyDomeMat.uniforms.uDayFactor.value = dayFactor;
      skyDomeMat.uniforms.uNightFactor.value = nightFactor;
      skyDomeMat.uniforms.uDuskFactor.value = duskGlow;
    } else {
      skyDomeMat.color.copy(_wgpuSkyDay).lerp(_wgpuSkyDusk, duskGlow * 0.72).lerp(_wgpuSkyNight, nightFactor);
    }

    // Sun visible ONLY during day/sunset (hidden cleanly at night)
    const sDist = 1150;
    sunDisc.position.set(sunDirX * sDist, Math.max(40, sunDirY * sDist), sunDirZ * sDist);
    sunDisc.lookAt(focusX, 12, focusZ);
    sunMat.opacity = THREE.MathUtils.clamp((dayFactor - 0.08) / 0.5, 0, 1);
    sunDisc.visible = sunMat.opacity > 0.03;

    // Moon & stars visible ONLY at night (hidden cleanly during day)
    const mDist = 1100;
    moonMesh.position.set(
      -sunDirX * mDist,
      Math.max(240, (1.0 - Math.max(0, sunDirY) * 0.55) * 620),
      -sunDirZ * mDist * 0.85,
    );
    moonHalo.position.copy(moonMesh.position);
    moonHalo.lookAt(focusX, 12, focusZ);

    starMat.opacity = THREE.MathUtils.clamp((nightFactor - 0.1) / 0.65, 0, 0.96);
    starPoints.visible = starMat.opacity > 0.02;
    moonMat.opacity = THREE.MathUtils.clamp((nightFactor - 0.1) / 0.5, 0, 1);
    haloMat.opacity = moonMat.opacity * 0.52;
    moonMesh.visible = moonMat.opacity > 0.02;
    moonHalo.visible = moonMat.opacity > 0.02;
  };

  return {
    group,
    starPoints,
    moonMesh,
    moonHalo,
    sunDisc,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Interstate Highway Toll Plazas (FASTag boom gates + real SMS fee deduction)
// ---------------------------------------------------------------------------
export interface TollPlazaDef {
  id: string;
  name: string;
  x: number;
  z: number;
  fee: number;
}

export interface TollPlazaSystem {
  group: THREE.Group;
  plazas: TollPlazaDef[];
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  update: (
    dt: number,
    playerX: number,
    playerZ: number,
    inVehicle: boolean,
    speedAbs: number,
    onChargeToll: (plaza: TollPlazaDef) => void,
  ) => void;
  dispose: () => void;
}

export function buildTollPlazas(): TollPlazaSystem {
  const group = new THREE.Group();
  const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const plazas: TollPlazaDef[] = [
    { id: 'banihal', name: 'NH-44 Banihal Toll Plaza', x: 1320, z: 0, fee: 85 },
    { id: 'lakhanpur', name: 'Lakhanpur Inter-State Toll', x: 2620, z: 0, fee: 75 },
    { id: 'punjab_hr', name: 'Shambhu Border Toll Plaza', x: 3820, z: 0, fee: 95 },
    { id: 'delhi_exp', name: 'Eastern Peripheral Toll', x: 5020, z: 0, fee: 110 },
    { id: 'yamuna', name: 'Yamuna Expressway Toll', x: 6220, z: 0, fee: 120 },
    { id: 'mp_border', name: 'Gwalior-Morena Toll Plaza', x: 7420, z: 0, fee: 90 },
    { id: 'rj_nh', name: 'Jaipur-Kishangarh Toll', x: 8620, z: 0, fee: 105 },
    { id: 'mh_samruddhi', name: 'Samruddhi Mahamarg Toll', x: 11020, z: 0, fee: 125 },
    { id: 'ka_blr', name: 'NICE Corridor Toll Plaza', x: 13420, z: 0, fee: 80 },
    { id: 'tn_chennai', name: 'Paranur Highway Toll Plaza', x: 15820, z: 0, fee: 70 },
  ];

  const roofMat = track(new THREE.MeshStandardMaterial({ color: 0x0f4c81, roughness: 0.45, metalness: 0.3 }));
  const stripeMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 }));
  const boothMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 }));
  const pillarMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.4 }));
  const barrierMat = track(new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 }));
  const lampGreenMat = track(new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
  const lampRedMat = track(new THREE.MeshBasicMaterial({ color: 0xf87171 }));

  const makeSignTex = (title: string, fee: number) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 96;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(0, 0, 512, 96);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 88);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`FASTag · ${title}`, 256, 40);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`TOLL FEE: ₹${fee}  |  SLOW DOWN`, 256, 74);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.needsUpdate = true;
    return track(t);
  };

  const state: Array<{
    def: TollPlazaDef;
    gatePivot: THREE.Group;
    openAngle: number;
    cooldown: number;
    chargedInside: boolean;
    lampMat: THREE.MeshBasicMaterial;
  }> = [];

  for (const def of plazas) {
    const pg = new THREE.Group();
    pg.position.set(def.x, 0, def.z);

    // Overhead canopy roof across full highway width
    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(7.6, 1.1, 21.5)), roofMat);
    canopy.position.set(0, 6.2, 0);
    canopy.castShadow = false;
    const trim = new THREE.Mesh(track(new THREE.BoxGeometry(7.9, 0.36, 21.8)), stripeMat);
    trim.position.set(0, 5.55, 0);

    // Side & center toll booths (with solid colliders outside the driving lane)
    const boothGeo = track(new THREE.BoxGeometry(3.2, 3.0, 2.2));
    for (const bz of [-8.8, 8.8]) {
      const booth = new THREE.Mesh(boothGeo, boothMat);
      booth.position.set(0, 1.5, bz);
      booth.castShadow = false;
      pg.add(booth);
      const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 5.6, 0.65)), pillarMat);
      pillar.position.set(0, 2.8, bz);
      pg.add(pillar);
      boxes.push({
        minX: def.x - 1.7,
        maxX: def.x + 1.7,
        minZ: def.z + bz - 1.2,
        maxZ: def.z + bz + 1.2,
      });
    }

    // Overhead sign boards facing both highway directions
    const signTex = makeSignTex(def.name, def.fee);
    const signMat = track(new THREE.MeshBasicMaterial({ map: signTex }));
    const signGeo = track(new THREE.PlaneGeometry(14.5, 2.3));
    const signW = new THREE.Mesh(signGeo, signMat);
    signW.position.set(-4.0, 6.5, 0);
    signW.rotation.y = -Math.PI / 2;
    const signE = new THREE.Mesh(signGeo, signMat);
    signE.position.set(4.0, 6.5, 0);
    signE.rotation.y = Math.PI / 2;

    // Boom gate barrier pivot
    const gatePivot = new THREE.Group();
    gatePivot.position.set(0, 1.35, -7.2);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 0.2, 13.8)), barrierMat);
    arm.position.set(0, 0, 6.9);
    gatePivot.add(arm);

    const lampMat = lampRedMat.clone();
    disposables.push(lampMat);
    const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 8, 8)), lampMat);
    lamp.position.set(-4.0, 5.0, 0);
    const lamp2 = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 8, 8)), lampMat);
    lamp2.position.set(4.0, 5.0, 0);

    pg.add(canopy, trim, signW, signE, gatePivot, lamp, lamp2);
    group.add(pg);

    state.push({
      def,
      gatePivot,
      openAngle: 0,
      cooldown: 0,
      chargedInside: false,
      lampMat,
    });
  }

  const update: TollPlazaSystem['update'] = (
    dt,
    playerX,
    playerZ,
    inVehicle,
    speedAbs,
    onChargeToll,
  ) => {
    for (const s of state) {
      if (s.cooldown > 0) s.cooldown = Math.max(0, s.cooldown - dt);
      const dx = Math.abs(playerX - s.def.x);
      const dz = Math.abs(playerZ - s.def.z);
      const near = dx < 20 && dz < 11.5;
      const crossing = dx < 4.5 && dz < 10.5;

      if (near && inVehicle) {
        s.openAngle = THREE.MathUtils.damp(s.openAngle, -Math.PI * 0.44, 7.0, dt);
        s.lampMat.color.copy(lampGreenMat.color);
      } else {
        s.openAngle = THREE.MathUtils.damp(s.openAngle, 0, 4.5, dt);
        s.lampMat.color.copy(lampRedMat.color);
      }
      s.gatePivot.rotation.x = s.openAngle;

      if (crossing && inVehicle && speedAbs > 0.35 && !s.chargedInside && s.cooldown <= 0) {
        s.chargedInside = true;
        s.cooldown = 18.0;
        onChargeToll(s.def);
      } else if (!crossing && dx > 12) {
        s.chargedInside = false;
      }
    }
  };

  return {
    group,
    plazas,
    boxes,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Jungle Wild Animals (Deer, Bears, Tigers/Leopards, Elephants, Wild Boars)
// ---------------------------------------------------------------------------
export interface WildAnimalAgent {
  group: THREE.Group;
  legs: THREE.Mesh[];
  kind: 'deer' | 'bear' | 'tiger' | 'elephant' | 'boar';
  x: number;
  z: number;
  homeX: number;
  homeZ: number;
  yaw: number;
  speed: number;
  phase: number;
  turnTimer: number;
  radius: number;
}

export interface JungleWildlifeSystem {
  group: THREE.Group;
  animals: WildAnimalAgent[];
  update: (dt: number, elapsed: number, playerX: number, playerZ: number, playerSpeed: number) => void;
  dispose: () => void;
}

export function buildJungleWildlife(): JungleWildlifeSystem {
  const group = new THREE.Group();
  const animals: WildAnimalAgent[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const makeAnimal = (kind: WildAnimalAgent['kind'], x: number, z: number): WildAnimalAgent => {
    const ag = new THREE.Group();
    const specs = {
      deer: { body: 0x9c6b43, leg: 0x7c502d, len: 1.45, h: 0.65, w: 0.56, legH: 0.85, rad: 0.85, spd: 2.3 },
      bear: { body: 0x452c1e, leg: 0x331f14, len: 1.85, h: 0.92, w: 0.95, legH: 0.65, rad: 1.15, spd: 1.7 },
      tiger: { body: 0xd97706, leg: 0xb45309, len: 1.9, h: 0.68, w: 0.68, legH: 0.68, rad: 1.0, spd: 2.8 },
      elephant: { body: 0x64748b, leg: 0x475569, len: 3.1, h: 1.65, w: 1.55, legH: 1.35, rad: 1.85, spd: 1.3 },
      boar: { body: 0x57534e, leg: 0x3f3d3a, len: 1.25, h: 0.58, w: 0.62, legH: 0.42, rad: 0.72, spd: 2.1 },
    }[kind];

    const bodyMat = track(new THREE.MeshStandardMaterial({ color: specs.body, roughness: 0.86 }));
    const legMat = track(new THREE.MeshStandardMaterial({ color: specs.leg, roughness: 0.9 }));
    const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.8 }));

    const torso = new THREE.Mesh(track(new THREE.BoxGeometry(specs.w, specs.h, specs.len)), bodyMat);
    torso.position.y = specs.legH + specs.h * 0.42;
    torso.castShadow = false;
    ag.add(torso);

    const head = new THREE.Mesh(
      track(new THREE.BoxGeometry(specs.w * 0.68, specs.h * 0.66, specs.len * 0.36)),
      bodyMat,
    );
    head.position.set(0, specs.legH + specs.h * 0.78, specs.len * 0.56);
    head.castShadow = false;
    ag.add(head);

    if (kind === 'deer') {
      // Antlers
      for (const sx of [-0.14, 0.14]) {
        const ant = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.035, 0.52, 5)), darkMat);
        ant.position.set(sx, specs.legH + specs.h + 0.34, specs.len * 0.56);
        ant.rotation.z = sx > 0 ? -0.35 : 0.35;
        ag.add(ant);
      }
    } else if (kind === 'elephant') {
      // Trunk + ears + tusks
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.22, 1.4, 8)), bodyMat);
      trunk.position.set(0, specs.legH + 0.45, specs.len * 0.78);
      trunk.rotation.x = 0.28;
      const tuskMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.4 }));
      for (const sx of [-0.34, 0.34]) {
        const ear = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.95, 0.7)), bodyMat);
        ear.position.set(sx * 1.9, specs.legH + specs.h * 0.85, specs.len * 0.42);
        const tusk = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.75, 6)), tuskMat);
        tusk.position.set(sx, specs.legH + 0.55, specs.len * 0.84);
        tusk.rotation.x = Math.PI * 0.42;
        ag.add(ear, tusk);
      }
      ag.add(trunk);
    } else if (kind === 'tiger') {
      // Dark stripes
      for (const sz of [-0.5, -0.1, 0.3]) {
        const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(specs.w + 0.04, specs.h * 0.7, 0.11)), darkMat);
        stripe.position.set(0, specs.legH + specs.h * 0.42, sz);
        ag.add(stripe);
      }
    }

    const legs: THREE.Mesh[] = [];
    const legGeo = track(new THREE.BoxGeometry(specs.w * 0.24, specs.legH, specs.w * 0.24));
    legGeo.translate(0, -specs.legH * 0.5, 0);
    for (const [lx, lz] of [
      [-specs.w * 0.32, specs.len * 0.32],
      [specs.w * 0.32, specs.len * 0.32],
      [-specs.w * 0.32, -specs.len * 0.32],
      [specs.w * 0.32, -specs.len * 0.32],
    ]) {
      const lm = new THREE.Mesh(legGeo, legMat);
      lm.position.set(lx, specs.legH, lz);
      lm.castShadow = false;
      ag.add(lm);
      legs.push(lm);
    }

    ag.position.set(x, -0.15, z);
    group.add(ag);
    return {
      group: ag,
      legs,
      kind,
      x,
      z,
      homeX: x,
      homeZ: z,
      yaw: Math.random() * Math.PI * 2,
      speed: specs.spd,
      phase: Math.random() * Math.PI * 2,
      turnTimer: 1 + Math.random() * 4,
      radius: specs.rad,
    };
  };

  // Kashmir / Foothill Jungle Zones (north & south forest belts away from highway)
  const spawns: Array<[WildAnimalAgent['kind'], number, number]> = [
    ['deer', -480, -340], ['deer', -520, -365], ['bear', -610, -390], ['deer', 460, -360],
    ['bear', 590, -420], ['tiger', 920, -320], ['deer', 1050, 180], ['boar', 1140, -190],
    ['deer', 1420, -240], ['tiger', 1520, 210], ['boar', 1680, -280],
    // Interstate Forest Sanctuaries (Jim Corbett / MP / Western Ghats / Assam vibes)
    ['elephant', 3050, -240], ['elephant', 3110, -270], ['tiger', 3320, 210], ['deer', 4280, -220],
    ['tiger', 6820, -250], ['deer', 6900, -210], ['boar', 7050, 195], ['bear', 8220, -270],
    ['elephant', 10420, -240], ['tiger', 10680, 185], ['deer', 12220, -260], ['elephant', 14550, -230],
    ['deer', 14620, -200], ['boar', 15220, 210],
  ];
  for (const [kind, sx, sz] of spawns) {
    animals.push(makeAnimal(kind, sx, sz));
  }

  const update: JungleWildlifeSystem['update'] = (dt, _elapsed, playerX, playerZ, playerSpeed) => {
    for (const a of animals) {
      if (Math.abs(a.x - playerX) > 420) {
        a.group.visible = false;
        continue;
      }
      a.group.visible = true;

      // Flee/scatter if player approaches closely in a car or sprinting
      const dx = a.x - playerX;
      const dz = a.z - playerZ;
      const dist = Math.hypot(dx, dz);
      let moveSpd = a.speed;
      if (dist < 20 && (playerSpeed > 1.5 || dist < 11)) {
        a.yaw = Math.atan2(dx, dz);
        moveSpd = a.speed * 2.2;
      } else {
        a.turnTimer -= dt;
        if (a.turnTimer <= 0) {
          a.turnTimer = 2.0 + Math.random() * 4.0;
          const distHome = Math.hypot(a.x - a.homeX, a.z - a.homeZ);
          if (distHome > 68) {
            a.yaw = Math.atan2(a.homeX - a.x, a.homeZ - a.z);
          } else {
            a.yaw += (Math.random() - 0.5) * 1.9;
          }
        }
      }

      a.x += Math.sin(a.yaw) * moveSpd * dt;
      a.z += Math.cos(a.yaw) * moveSpd * dt;
      // Keep wild animals out of highway lanes
      if (Math.abs(a.z) < 22) a.z = Math.sign(a.z || 1) * 22;

      a.phase += dt * moveSpd * 3.4;
      const swing = Math.sin(a.phase) * 0.45;
      a.legs[0].rotation.x = swing;
      a.legs[1].rotation.x = -swing;
      a.legs[2].rotation.x = -swing;
      a.legs[3].rotation.x = swing;

      a.group.position.set(a.x, -0.15 + Math.abs(Math.cos(a.phase)) * 0.04, a.z);
      a.group.rotation.y = a.yaw;
    }
  };

  return {
    group,
    animals,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// Offshore Islands (separated from mainland), Ocean Safety Fence, Pier,
// Fishermen, Coastal Military Helipad & Drowning Rescue Crowd
// ---------------------------------------------------------------------------
export interface OffshoreIslandDef {
  id: string;
  name: string;
  x: number;
  z: number;
  radius: number;
  elevation: number;
}

export function getOffshoreIslands(oceanStartZ: number): OffshoreIslandDef[] {
  return [
    { id: 'emerald_atoll', name: 'Emerald Atoll Island', x: -145, z: oceanStartZ + 220, radius: 42, elevation: 1.4 },
    { id: 'coral_bay', name: 'Coral Bay Island', x: 175, z: oceanStartZ + 265, radius: 48, elevation: 1.7 },
    { id: 'lighthouse_isle', name: 'Lighthouse Isle', x: 18, z: oceanStartZ + 445, radius: 52, elevation: 2.1 },
  ];
}

export interface CoastalWorldSystem {
  group: THREE.Group;
  boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }>;
  islands: OffshoreIslandDef[];
  militaryHelipad: { x: number; z: number };
  update: (elapsed: number) => void;
  dispose: () => void;
}

export function buildCoastalWorld(oceanStartZ: number): CoastalWorldSystem {
  const group = new THREE.Group();
  const boxes: Array<{ minX: number; maxX: number; minZ: number; maxZ: number }> = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const islands = getOffshoreIslands(oceanStartZ);
  const militaryHelipad = { x: 220, z: oceanStartZ - 42 };
  const rodPivots: THREE.Object3D[] = [];
  const beaconMats: THREE.MeshBasicMaterial[] = [];

  // 1. Ocean Safety Fence along shoreline (with open wooden boat pier gap at x = -18..18)
  const postMat = track(new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.55, metalness: 0.45 }));
  const railMat = track(new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));
  const fenceZ = oceanStartZ + 1.5;
  const segments: Array<[number, number]> = [
    [-900, -18],
    [18, 900],
  ];
  for (const [sx, ex] of segments) {
    const len = ex - sx;
    const midX = (sx + ex) * 0.5;
    // Top & bottom guardrail bars
    const railTop = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.14, 0.14)), railMat);
    railTop.position.set(midX, 1.15, fenceZ);
    const railBot = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.12, 0.12)), postMat);
    railBot.position.set(midX, 0.62, fenceZ);
    group.add(railTop, railBot);
    // Posts every 10m
    const postGeo = track(new THREE.BoxGeometry(0.18, 1.45, 0.18));
    for (let px = sx; px <= ex; px += 10) {
      const p = new THREE.Mesh(postGeo, postMat);
      p.position.set(px, 0.72, fenceZ);
      group.add(p);
    }
    boxes.push({ minX: sx, maxX: ex, minZ: fenceZ - 0.6, maxZ: fenceZ + 0.6 });
  }

  // 2. Wooden Boat Pier & Dock extending into ocean
  const woodMat = track(new THREE.MeshStandardMaterial({ color: 0x7c4a21, roughness: 0.85 }));
  const pier = new THREE.Mesh(track(new THREE.BoxGeometry(14, 0.55, 48)), woodMat);
  pier.position.set(0, 0.15, oceanStartZ + 16);
  pier.receiveShadow = true;
  group.add(pier);
  const pilingGeo = track(new THREE.CylinderGeometry(0.26, 0.28, 3.6, 7));
  for (const px of [-6.2, 6.2]) {
    for (let pz = oceanStartZ - 2; pz <= oceanStartZ + 38; pz += 10) {
      const piling = new THREE.Mesh(pilingGeo, woodMat);
      piling.position.set(px, -1.2, pz);
      group.add(piling);
    }
  }

  // Pier Fisherman NPCs holding fishing rods!
  const makeFisherman = (fx: number, fy: number, fz: number, yaw: number, shirtColor: number) => {
    const fg = new THREE.Group();
    const sMat = track(new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.8 }));
    const pMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 }));
    const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a17a, roughness: 0.65 }));
    const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.64, 0.26)), sMat);
    torso.position.y = 1.04;
    const legs = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.68, 0.22)), pMat);
    legs.position.y = 0.36;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 10, 8)), skinMat);
    head.position.y = 1.56;
    const hat = new THREE.Mesh(track(new THREE.ConeGeometry(0.34, 0.18, 10)), track(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 })));
    hat.position.y = 1.76;
    const rodPivot = new THREE.Group();
    rodPivot.position.set(0.22, 1.12, 0.18);
    const rod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.032, 3.2, 5)), track(new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.7 })));
    rod.position.set(0, 0.6, 1.45);
    rod.rotation.x = Math.PI * 0.36;
    const line = new THREE.Mesh(track(new THREE.CylinderGeometry(0.005, 0.005, 2.8, 4)), track(new THREE.MeshBasicMaterial({ color: 0xe2e8f0, transparent: true, opacity: 0.6 })));
    line.position.set(0, -0.5, 2.75);
    rodPivot.add(rod, line);
    rodPivots.push(rodPivot);
    fg.add(torso, legs, head, hat, rodPivot);
    fg.position.set(fx, fy, fz);
    fg.rotation.y = yaw;
    group.add(fg);
  };
  makeFisherman(-5.2, 0.42, oceanStartZ + 22, -Math.PI / 2, 0x0284c7);
  makeFisherman(5.2, 0.42, oceanStartZ + 32, Math.PI / 2, 0x16a34a);
  makeFisherman(-3.6, 0.42, oceanStartZ + 38, 0, 0xea580c);

  // 3. Coastal Military Helipad close to the ocean!
  const padGroup = new THREE.Group();
  padGroup.position.set(militaryHelipad.x, 0.06, militaryHelipad.z);
  const padSlab = new THREE.Mesh(
    track(new THREE.CylinderGeometry(16, 16.5, 0.35, 24)),
    track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85 })),
  );
  padSlab.receiveShadow = true;
  const ringMat = track(new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
  const padRing = new THREE.Mesh(track(new THREE.RingGeometry(11.2, 12.6, 32)), ringMat);
  padRing.rotation.x = -Math.PI / 2;
  padRing.position.y = 0.2;
  // Crisp yellow 'H' helipad markings
  const hL = new THREE.Mesh(track(new THREE.PlaneGeometry(1.4, 9.2)), ringMat);
  hL.rotation.x = -Math.PI / 2;
  hL.position.set(-3.2, 0.21, 0);
  const hR = new THREE.Mesh(track(new THREE.PlaneGeometry(1.4, 9.2)), ringMat);
  hR.rotation.x = -Math.PI / 2;
  hR.position.set(3.2, 0.21, 0);
  const hM = new THREE.Mesh(track(new THREE.PlaneGeometry(6.8, 1.4)), ringMat);
  hM.rotation.x = -Math.PI / 2;
  hM.position.set(0, 0.21, 0);
  padGroup.add(padSlab, padRing, hL, hR, hM);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const bm = track(new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    beaconMats.push(bm);
    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 8, 8)), bm);
    bulb.position.set(Math.cos(a) * 14.2, 0.42, Math.sin(a) * 14.2);
    padGroup.add(bulb);
  }
  group.add(padGroup);

  // 4. Offshore Islands (separated cleanly from mainland!)
  const sandMat = track(new THREE.MeshStandardMaterial({ color: 0xecd2a2, roughness: 0.94 }));
  const grassMat = track(new THREE.MeshStandardMaterial({ color: 0x2f7d45, roughness: 0.9 }));
  const trunkMat = track(new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.92 }));
  const frondMat = track(new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.78 }));

  for (const isl of islands) {
    const ig = new THREE.Group();
    ig.position.set(isl.x, 0, isl.z);

    // Sandy sloping island base rising above water surface
    const beach = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.radius * 0.85, isl.radius + 8, isl.elevation + 10, 24)),
      sandMat,
    );
    beach.position.y = (isl.elevation - 10) * 0.5;
    beach.receiveShadow = true;
    const turf = new THREE.Mesh(
      track(new THREE.CylinderGeometry(isl.radius * 0.62, isl.radius * 0.8, 0.9, 20)),
      grassMat,
    );
    turf.position.y = isl.elevation - 0.1;
    turf.receiveShadow = true;
    ig.add(beach, turf);

    // Island boat dock facing north toward mainland
    const dock = new THREE.Mesh(track(new THREE.BoxGeometry(9, 0.45, 22)), woodMat);
    dock.position.set(0, 0.25, -isl.radius * 0.85 - 6);
    ig.add(dock);

    // Palm trees around the island
    for (let t = 0; t < 7; t++) {
      const ang = (t / 7) * Math.PI * 2 + 0.35;
      const dist = isl.radius * (0.42 + (t % 2) * 0.18);
      const px = Math.cos(ang) * dist;
      const pz = Math.sin(ang) * dist;
      const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.46, 6.2, 7)), trunkMat);
      trunk.position.set(px, isl.elevation + 3.0, pz);
      trunk.rotation.z = (t % 2 === 0 ? 1 : -1) * 0.12;
      const crown = new THREE.Mesh(track(new THREE.ConeGeometry(2.8, 2.2, 7)), frondMat);
      crown.position.set(px + (t % 2 === 0 ? -0.35 : 0.35), isl.elevation + 6.4, pz);
      ig.add(trunk, crown);
    }

    // Island Hut or Lighthouse landmark
    if (isl.id === 'lighthouse_isle') {
      const tower = new THREE.Mesh(
        track(new THREE.CylinderGeometry(2.4, 3.8, 19, 12)),
        track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })),
      );
      tower.position.set(0, isl.elevation + 9.5, 0);
      const redBand = new THREE.Mesh(
        track(new THREE.CylinderGeometry(2.9, 3.25, 4.2, 12)),
        track(new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })),
      );
      redBand.position.set(0, isl.elevation + 10.5, 0);
      const lMat = track(new THREE.MeshBasicMaterial({ color: 0xfef08a }));
      beaconMats.push(lMat);
      const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(1.75, 10, 10)), lMat);
      lamp.position.set(0, isl.elevation + 20.0, 0);
      ig.add(tower, redBand, lamp);
    } else {
      const hut = new THREE.Mesh(
        track(new THREE.BoxGeometry(8.5, 4.4, 6.8)),
        track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.8 })),
      );
      hut.position.set(0, isl.elevation + 2.2, 0);
      const roof = new THREE.Mesh(
        track(new THREE.ConeGeometry(6.4, 3.2, 4)),
        track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })),
      );
      roof.position.set(0, isl.elevation + 5.8, 0);
      roof.rotation.y = Math.PI / 4;
      ig.add(hut, roof);
    }

    // Island fisherman on the dock!
    makeFisherman(isl.x + 3.2, 0.5, isl.z - isl.radius * 0.85 - 12, Math.PI, 0xf43f5e);
    group.add(ig);
  }

  const update = (elapsed: number) => {
    for (let i = 0; i < rodPivots.length; i++) {
      rodPivots[i].rotation.x = Math.sin(elapsed * 1.4 + i) * 0.04;
    }
    const pulse = 0.65 + Math.sin(elapsed * 3.8) * 0.35;
    for (const bm of beaconMats) {
      bm.opacity = pulse;
    }
  };

  return {
    group,
    boxes,
    islands,
    militaryHelipad,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export function buildRescueCrowdGroup(): { group: THREE.Group; dispose: () => void } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(x: T): T => {
    disposables.push(x);
    return x;
  };
  const colors = [0x0284c7, 0xdc2626, 0x16a34a, 0xd97706, 0x7c3aed];
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xd9a17a, roughness: 0.65 }));
  const pantMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 }));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const person = new THREE.Group();
    const coat = track(new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.8 }));
    const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.64, 0.26)), coat);
    torso.position.y = 1.02;
    const legs = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.68, 0.22)), pantMat);
    legs.position.y = 0.34;
    const head = new THREE.Mesh(track(new THREE.SphereGeometry(0.2, 10, 8)), skinMat);
    head.position.y = 1.56;
    person.add(torso, legs, head);
    const rx = Math.cos(a) * 2.4;
    const rz = Math.sin(a) * 2.4;
    person.position.set(rx, 0, rz);
    person.rotation.y = Math.atan2(-rx, -rz);
    group.add(person);
  }
  return {
    group,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
