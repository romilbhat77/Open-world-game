import * as THREE from 'three';
import type { VehicleKind } from '../types';

export interface CockpitTelemetry {
  speedKmh: number;
  maxSpeedKmh: number;
  rpm: number;
  gear: number; // -1 = R, 0 = N, 1..6
  fuelRatio: number; // 0..1
  tempC: number;
  steerAngleRad: number;
  steeringRatio: number;
  throttle: number; // -1..1
  braking: boolean;
  nightMode: boolean;
  headlightsOn: boolean;
  frostLevel: number; // 0..1 (Kashmir snow!)
}

export interface CockpitInteriorRig {
  group: THREE.Group;
  eyeLocalPos: THREE.Vector3;
  mirrorMeshes: THREE.Mesh[];
  update: (t: CockpitTelemetry, envTex: THREE.Texture | null) => void;
  dispose: () => void;
}

/**
 * Full detailed 3D vehicle cockpit interior:
 * - Bucket seats, center console, gear stick, handbrake, moving pedals
 * - Multi-part sculpted dashboard & live canvas instrument cluster (speedo, tacho, fuel, temp, gear)
 * - Rotating 3-spoke steering wheel (wheelRotation = steerAngle × steeringRatio) with rim-attached driver hands
 * - Visible A-pillars framing sloped windshield with subtle frost/dirt sheen
 * - Rear-view & side mirrors ready for CubeCamera live reflection envMap
 * - Automatic night dome light & dashboard glow
 */
export function buildCockpitInterior(kind: VehicleKind): CockpitInteriorRig {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends THREE.BufferGeometry | THREE.Material | THREE.Texture>(x: T): T => {
    disposables.push(x);
    return x;
  };

  const isSport = kind === 'audi' || kind === 'bmw' || kind === 'mercedes';
  const isHeavy = kind === 'bus' || kind === 'army_truck' || kind === 'jcb' || kind === 'armored_apc';
  const cabW = isHeavy ? 2.1 : isSport ? 1.56 : 1.62;
  const seatY = isHeavy ? 0.56 : isSport ? 0.34 : 0.44;
  const driverX = -cabW * 0.24; // left-side driver eye offset

  // Real physical materials (dielectric leather/plastic F0=0.04, metallic trim metalness=1.0)
  const leatherMat = track(
    new THREE.MeshStandardMaterial({ color: isSport ? 0x16191f : 0x242830, roughness: 0.72, metalness: 0.04 }),
  );
  const stitchAccent = track(
    new THREE.MeshStandardMaterial({ color: isSport ? 0xdc2626 : 0x94a3b8, roughness: 0.55, metalness: 0.1 }),
  );
  const dashMat = track(
    new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.68, metalness: 0.04 }),
  );
  const metalMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.22, metalness: 0.96 }),
  );
  const pillarMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1f242d, roughness: 0.78, metalness: 0.05 }),
  );
  const skinMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd19f78, roughness: 0.66, metalness: 0.0 }),
  );
  const sleeveMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.0 }),
  );
  const mirrorMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.04,
      metalness: 1.0,
      envMapIntensity: 1.35,
    }),
  );

  // Subtle floor & firewall backing so player never sees road through pedals
  const floor = new THREE.Mesh(track(new THREE.BoxGeometry(cabW, 0.08, 2.2)), dashMat);
  floor.position.set(0, seatY - 0.34, -0.1);
  const firewall = new THREE.Mesh(track(new THREE.BoxGeometry(cabW, 0.88, 0.12)), dashMat);
  firewall.position.set(0, seatY + 0.06, 0.96);
  group.add(floor, firewall);

  // Sculpted Dashboard Cowl + Upper Pad + Instrument Hood
  const dashBase = new THREE.Mesh(track(new THREE.BoxGeometry(cabW, 0.42, 0.56)), dashMat);
  dashBase.position.set(0, seatY + 0.28, 0.72);
  const dashHood = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.16, 0.38)), leatherMat);
  dashHood.position.set(driverX, seatY + 0.52, 0.62);
  group.add(dashBase, dashHood);

  // Left & Right Door Panels with Armrests
  for (const dir of [-1, 1]) {
    const panel = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.58, 1.48)), leatherMat);
    panel.position.set(dir * (cabW * 0.5), seatY + 0.18, 0.08);
    const armrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.08, 0.56)), stitchAccent);
    armrest.position.set(dir * (cabW * 0.46), seatY + 0.12, 0.06);
    group.add(panel, armrest);
  }

  // Visible A-Pillars framing the front windshield (authentic cockpit reference feel!)
  for (const dir of [-1, 1]) {
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(0.085, 0.86, 0.095)), pillarMat);
    pillar.position.set(dir * (cabW * 0.46), seatY + 0.76, 0.54);
    pillar.rotation.x = -0.58;
    pillar.rotation.z = dir * 0.12;
    group.add(pillar);
  }

  // Windshield subtle dirt/frost/reflection overlay pane
  const windshieldMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      roughness: 0.08,
      metalness: 0.06,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  const windshield = new THREE.Mesh(track(new THREE.PlaneGeometry(cabW * 0.9, 0.72)), windshieldMat);
  windshield.position.set(0, seatY + 0.78, 0.62);
  windshield.rotation.x = -0.58;
  group.add(windshield);

  // Center Console + Infotainment Screen + Animated Gear Stick
  const consoleBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.34, 1.15)), leatherMat);
  consoleBox.position.set(0, seatY + 0.02, 0.24);
  const infoScreen = new THREE.Mesh(
    track(new THREE.PlaneGeometry(0.24, 0.14)),
    track(new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0284c7, emissiveIntensity: 0.65, roughness: 0.2 })),
  );
  infoScreen.position.set(0, seatY + 0.42, 0.44);
  infoScreen.rotation.y = Math.PI;
  group.add(consoleBox, infoScreen);

  const gearPivot = new THREE.Group();
  gearPivot.position.set(0, seatY + 0.18, 0.34);
  const gearRod = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.018, 0.24, 8)), metalMat);
  gearRod.position.y = 0.12;
  const gearKnob = new THREE.Mesh(track(new THREE.SphereGeometry(0.036, 10, 10)), stitchAccent);
  gearKnob.position.y = 0.24;
  gearPivot.add(gearRod, gearKnob);
  group.add(gearPivot);

  // Driver & Passenger Bucket Seats
  for (const sx of [driverX, -driverX]) {
    const cushion = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.12, 0.48)), leatherMat);
    cushion.position.set(sx, seatY - 0.16, -0.18);
    const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.62, 0.12)), leatherMat);
    backrest.position.set(sx, seatY + 0.16, -0.44);
    backrest.rotation.x = -0.16;
    const headrest = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.18, 0.1)), stitchAccent);
    headrest.position.set(sx, seatY + 0.54, -0.49);
    group.add(cushion, backrest, headrest);
  }

  // Animated Pedals (Gas, Brake, Clutch)
  const brakePedal = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.12, 0.02)), metalMat);
  brakePedal.position.set(driverX, seatY - 0.18, 0.84);
  const gasPedal = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.15, 0.02)), metalMat);
  gasPedal.position.set(driverX + 0.11, seatY - 0.18, 0.84);
  const clutchPedal = new THREE.Mesh(track(new THREE.BoxGeometry(0.065, 0.12, 0.02)), metalMat);
  clutchPedal.position.set(driverX - 0.11, seatY - 0.18, 0.84);
  group.add(brakePedal, gasPedal, clutchPedal);

  // Live Canvas Instrument Cluster (Speedometer, Tachometer, Fuel, Temp, Gear)
  const gaugeCanvas = document.createElement('canvas');
  gaugeCanvas.width = 512;
  gaugeCanvas.height = 192;
  const gCtx = gaugeCanvas.getContext('2d')!;
  const gaugeTex = track(new THREE.CanvasTexture(gaugeCanvas));
  gaugeTex.colorSpace = THREE.SRGBColorSpace;
  gaugeTex.anisotropy = 8;

  const gaugeMat = track(
    new THREE.MeshBasicMaterial({ map: gaugeTex }),
  );
  const gaugePlane = new THREE.Mesh(track(new THREE.PlaneGeometry(0.46, 0.16)), gaugeMat);
  gaugePlane.position.set(driverX, seatY + 0.42, 0.45);
  gaugePlane.rotation.y = Math.PI;
  gaugePlane.rotation.x = -0.18;
  group.add(gaugePlane);

  // Rotating 3-spoke Steering Wheel + rim-attached driver hands (simple IK placement!)
  const wheelPivot = new THREE.Group();
  wheelPivot.position.set(driverX, seatY + 0.36, 0.34);
  wheelPivot.rotation.x = -0.38;

  const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.168, 0.022, 10, 28)), leatherMat);
  const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.056, 0.056, 0.036, 16)), dashMat);
  hub.rotation.x = Math.PI / 2;
  const topStripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.022, 0.048, 0.048)), stitchAccent);
  topStripe.position.set(0, 0.168, 0);
  wheelPivot.add(rim, hub, topStripe);

  for (const ang of [-Math.PI / 2, Math.PI / 2, Math.PI]) {
    const spoke = new THREE.Mesh(track(new THREE.BoxGeometry(0.028, 0.15, 0.02)), metalMat);
    spoke.position.set(Math.sin(ang) * 0.085, Math.cos(ang) * 0.085, 0);
    spoke.rotation.z = -ang;
    wheelPivot.add(spoke);
  }

  // Driver hands gripping the wheel at 9 o'clock & 3 o'clock (rotating cleanly with wheel!)
  for (const side of [-1, 1]) {
    const hand = new THREE.Mesh(track(new THREE.SphereGeometry(0.038, 10, 8)), skinMat);
    hand.position.set(side * 0.168, 0.015, 0.018);
    const arm = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.036, 0.34, 8)), sleeveMat);
    arm.position.set(side * 0.21, -0.09, -0.13);
    arm.rotation.x = 1.05;
    arm.rotation.z = side * 0.22;
    wheelPivot.add(hand, arm);
  }
  group.add(wheelPivot);

  // Rear-View Mirror & Left/Right Side Mirrors (backed by live CubeCamera reflection envMap!)
  const mirrorMeshes: THREE.Mesh[] = [];
  const rvHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.075, 0.04)), dashMat);
  rvHousing.position.set(0, seatY + 0.94, 0.36);
  const rvGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(0.25, 0.058)), mirrorMat);
  rvGlass.position.set(0, seatY + 0.94, 0.335);
  rvGlass.rotation.y = Math.PI;
  group.add(rvHousing, rvGlass);
  mirrorMeshes.push(rvGlass);

  for (const side of [-1, 1]) {
    const smHousing = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.11, 0.05)), pillarMat);
    smHousing.position.set(side * (cabW * 0.56), seatY + 0.48, 0.56);
    const smGlass = new THREE.Mesh(track(new THREE.PlaneGeometry(0.17, 0.088)), mirrorMat);
    smGlass.position.set(side * (cabW * 0.56), seatY + 0.48, 0.53);
    smGlass.rotation.y = Math.PI + side * 0.22;
    group.add(smHousing, smGlass);
    mirrorMeshes.push(smGlass);
  }

  // Interior night dome light + subtle dashboard glow
  const domeLight = new THREE.PointLight(0xffe5b8, 0, 3.8, 1.8);
  domeLight.position.set(0, seatY + 0.92, 0.1);
  group.add(domeLight);

  const eyeLocalPos = new THREE.Vector3(driverX, seatY + 0.64, -0.06);

  const drawGaugeDial = (
    cx: number,
    cy: number,
    radius: number,
    ratio: number,
    label: string,
    valText: string,
    accent: string,
    redline = false,
  ) => {
    const start = Math.PI * 0.78;
    const sweep = Math.PI * 1.44;
    gCtx.strokeStyle = '#334155';
    gCtx.lineWidth = 8;
    gCtx.beginPath();
    gCtx.arc(cx, cy, radius, start, start + sweep);
    gCtx.stroke();

    if (redline) {
      gCtx.strokeStyle = '#ef4444';
      gCtx.beginPath();
      gCtx.arc(cx, cy, radius, start + sweep * 0.78, start + sweep);
      gCtx.stroke();
    }

    const clamped = Math.max(0, Math.min(1, ratio));
    gCtx.strokeStyle = accent;
    gCtx.lineWidth = 6;
    gCtx.beginPath();
    gCtx.arc(cx, cy, radius, start, start + sweep * clamped);
    gCtx.stroke();

    // Needle
    const ang = start + sweep * clamped;
    gCtx.strokeStyle = '#f8fafc';
    gCtx.lineWidth = 4;
    gCtx.beginPath();
    gCtx.moveTo(cx, cy);
    gCtx.lineTo(cx + Math.cos(ang) * (radius - 10), cy + Math.sin(ang) * (radius - 10));
    gCtx.stroke();

    gCtx.fillStyle = '#94a3b8';
    gCtx.font = 'bold 14px sans-serif';
    gCtx.textAlign = 'center';
    gCtx.fillText(label, cx, cy + radius * 0.48);

    gCtx.fillStyle = '#f8fafc';
    gCtx.font = 'bold 20px monospace';
    gCtx.fillText(valText, cx, cy + radius * 0.8);
  };

  let lastRedrawMs = 0;

  const update = (t: CockpitTelemetry, envTex: THREE.Texture | null) => {
    // Rotate steering wheel linearly from front wheel steerAngle × steeringRatio
    wheelPivot.rotation.z = -t.steerAngleRad * t.steeringRatio * 0.35;

    // Animated pedals & gear stick
    gasPedal.rotation.x = t.throttle > 0 ? t.throttle * 0.32 : 0;
    brakePedal.rotation.x = t.braking ? 0.32 : 0;
    clutchPedal.rotation.x = t.gear === 0 ? 0.2 : 0;
    gearPivot.rotation.x = t.gear === -1 ? -0.22 : (t.gear % 2 === 1 ? 0.18 : -0.14);
    gearPivot.rotation.z = t.gear <= 2 ? -0.12 : t.gear >= 5 ? 0.12 : 0;

    // Automatic dome light at night & subtle frost on windshield in snow biome
    domeLight.intensity = t.nightMode ? 1.45 : 0.0;
    windshieldMat.opacity = 0.1 + t.frostLevel * 0.12;

    if (envTex && mirrorMat.envMap !== envTex) {
      mirrorMat.envMap = envTex;
      mirrorMat.needsUpdate = true;
    }

    // Throttle gauge canvas updates to ~20 Hz to keep CPU overhead negligible
    const now = performance.now();
    if (now - lastRedrawMs < 50) return;
    lastRedrawMs = now;

    gCtx.fillStyle = t.nightMode ? '#090f1a' : '#0f172a';
    gCtx.fillRect(0, 0, 512, 192);
    gCtx.strokeStyle = t.nightMode ? '#38bdf8' : '#334155';
    gCtx.lineWidth = 4;
    gCtx.strokeRect(2, 2, 508, 188);

    // Speedometer (left), Tachometer (right)
    drawGaugeDial(118, 102, 66, t.speedKmh / Math.max(80, t.maxSpeedKmh), 'KM/H', `${Math.round(t.speedKmh)}`, '#38bdf8');
    drawGaugeDial(394, 102, 66, t.rpm / 8000, 'RPM', `${(t.rpm / 1000).toFixed(1)}k`, '#f59e0b', true);

    // Center Gear, Fuel & Coolant Temp readout
    const gearText = t.gear === -1 ? 'R' : t.gear === 0 ? 'N' : `${t.gear}`;
    gCtx.fillStyle = '#fde047';
    gCtx.font = 'bold 48px monospace';
    gCtx.textAlign = 'center';
    gCtx.fillText(gearText, 256, 86);

    gCtx.fillStyle = t.headlightsOn ? '#4ade80' : '#475569';
    gCtx.font = 'bold 14px sans-serif';
    gCtx.fillText(t.headlightsOn ? 'LIGHTS ON' : 'LIGHTS OFF', 256, 32);

    // Fuel bar
    gCtx.fillStyle = '#94a3b8';
    gCtx.font = 'bold 12px monospace';
    gCtx.fillText('FUEL', 256, 122);
    gCtx.fillStyle = '#1e293b';
    gCtx.fillRect(204, 128, 104, 10);
    gCtx.fillStyle = t.fuelRatio > 0.25 ? '#4ade80' : '#ef4444';
    gCtx.fillRect(204, 128, 104 * t.fuelRatio, 10);

    // Coolant Temp bar
    gCtx.fillStyle = '#94a3b8';
    gCtx.fillText(`TEMP ${Math.round(t.tempC)}°C`, 256, 160);
    gCtx.fillStyle = '#1e293b';
    gCtx.fillRect(204, 166, 104, 10);
    const tempRatio = Math.max(0.1, Math.min(1, (t.tempC - 40) / 85));
    gCtx.fillStyle = tempRatio > 0.85 ? '#ef4444' : '#38bdf8';
    gCtx.fillRect(204, 166, 104 * tempRatio, 10);

    gaugeTex.needsUpdate = true;
  };

  return {
    group,
    eyeLocalPos,
    mirrorMeshes,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
