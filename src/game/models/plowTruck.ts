import * as THREE from 'three';
import { GameTextures } from '../textures';
import { UpgradeLevels } from '../types';

export interface PlowTruckRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  bladePivot: THREE.Group;
  bladeWidthGroup: THREE.Group;
  bucketSnowMound: THREE.Mesh;
  heatedEdgeMat: THREE.MeshStandardMaterial;
  beaconGroup: THREE.Group;
  beaconLight: THREE.PointLight;
  headlightGlowLeft: THREE.Mesh;
  headlightGlowRight: THREE.Mesh;
  exhaustStacksGroup: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  exhaustTipsLocal: THREE.Vector3[];
  updateUpgrades: (upgrades: UpgradeLevels) => void;
  setBucketFill: (fillRatio: number) => void;
  dispose: () => void;
}

export function createPlowTruck(textures: GameTextures): PlowTruckRig {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  const trackGeo = <T extends THREE.BufferGeometry | THREE.Material>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Iconic JCB Yellow & Matte Black Palette
  const jcbYellowMat = trackGeo(
    new THREE.MeshPhysicalMaterial({
      color: 0xf4b908,
      roughness: 0.34,
      metalness: 0.14,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22,
    }),
  );
  const jcbDarkYellowMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0xd49a00,
      roughness: 0.45,
      metalness: 0.18,
    }),
  );
  const matteBlackMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0x1e2226,
      roughness: 0.58,
      metalness: 0.62,
    }),
  );
  const steelMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0x3b4249,
      roughness: 0.42,
      metalness: 0.78,
    }),
  );
  const chromeMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0xdce4ed,
      roughness: 0.16,
      metalness: 0.94,
    }),
  );
  const tireRubberMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0x1d2023,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );
  const glassMat = trackGeo(
    new THREE.MeshPhysicalMaterial({
      color: 0x9ac3de,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.52,
    }),
  );
  const headlightMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0xfff7dc,
      emissive: 0xffd27a,
      emissiveIntensity: 2.3,
      roughness: 0.18,
    }),
  );
  const tailLightMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0xff4d42,
      emissive: 0xd9261c,
      emissiveIntensity: 1.5,
      roughness: 0.3,
    }),
  );
  const beaconMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0xffaa2b,
      emissive: 0xff8c1a,
      emissiveIntensity: 2.6,
      roughness: 0.15,
      transparent: true,
      opacity: 0.94,
    }),
  );
  const bladeChevronMat = trackGeo(
    new THREE.MeshStandardMaterial({
      map: textures.bladeChevronMap,
      roughness: 0.42,
      metalness: 0.42,
    }),
  );
  const heatedEdgeMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0x454c54,
      emissive: 0xff6d24,
      emissiveIntensity: 0.0,
      roughness: 0.32,
      metalness: 0.85,
    }),
  );
  const bucketSnowMat = trackGeo(
    new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      map: textures.snowMap,
      roughness: 0.88,
      metalness: 0.0,
    }),
  );

  // Soft contact shadow grounded right under the JCB wheels
  const shadowGeo = trackGeo(new THREE.PlaneGeometry(3.8, 5.2));
  const shadowMat = trackGeo(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.03, 0.0);
  root.add(contactShadow);

  // Suspension body pivot
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Heavy lower steel chassis & side fuel steps
  const chassis = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.16, 0.34, 2.7)), matteBlackMat);
  chassis.position.set(0, 0.62, -0.05);
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  bodyPivot.add(chassis);

  for (const dir of [-1, 1]) {
    const step = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.85)), matteBlackMat);
    step.position.set(dir * 0.68, 0.44, 0.0);
    bodyPivot.add(step);
  }

  // Long tapered JCB yellow engine hood facing +Z
  const hoodShape = new THREE.Shape();
  hoodShape.moveTo(0.28, 0);
  hoodShape.lineTo(1.58, 0);
  hoodShape.lineTo(1.58, 0.46);
  hoodShape.lineTo(1.42, 0.64);
  hoodShape.lineTo(0.28, 0.82);
  hoodShape.closePath();

  const hoodGeo = trackGeo(
    new THREE.ExtrudeGeometry(hoodShape, {
      depth: 0.96,
      bevelEnabled: true,
      bevelThickness: 0.05,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  hoodGeo.translate(0, 0, -0.48);
  hoodGeo.rotateY(-Math.PI / 2);
  const hood = new THREE.Mesh(hoodGeo, jcbYellowMat);
  hood.position.set(0, 0.72, 0);
  hood.castShadow = true;
  hood.receiveShadow = true;
  bodyPivot.add(hood);

  // Black front grille on nose of hood
  const grille = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.76, 0.46, 0.08)), matteBlackMat);
  grille.position.set(0, 1.0, 1.6);
  bodyPivot.add(grille);

  // Bold black JCB stripe along both sides of hood
  for (const dir of [-1, 1]) {
    const stripe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.04, 0.16, 0.96)), matteBlackMat);
    stripe.position.set(dir * 0.53, 1.18, 0.92);
    bodyPivot.add(stripe);
  }

  // Tall signature glazed JCB Operator Cab (black steel ROPS frame + yellow roof cap + seat inside)
  const cabFloor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.36, 0.18, 1.38)), jcbYellowMat);
  cabFloor.position.set(0, 0.84, -0.35);
  cabFloor.castShadow = true;
  bodyPivot.add(cabFloor);

  // Interior operator seat
  const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.5, 0.48, 0.48)), matteBlackMat);
  seat.position.set(0, 1.24, -0.42);
  bodyPivot.add(seat);

  // 4 black corner ROPS pillars
  const pillarGeo = trackGeo(new THREE.BoxGeometry(0.11, 1.26, 0.11));
  for (const px of [-0.62, 0.62]) {
    for (const pz of [-0.94, 0.24]) {
      const p = new THREE.Mesh(pillarGeo, matteBlackMat);
      p.position.set(px, 1.54, pz);
      p.castShadow = true;
      bodyPivot.add(p);
    }
  }
  // Wrap-around glass enclosure
  const cabGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.22, 1.12, 1.14)), glassMat);
  cabGlass.position.set(0, 1.52, -0.35);
  bodyPivot.add(cabGlass);

  // Yellow JCB flat overhanging roof with black trim edge
  const roofTrim = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.48, 0.1, 1.52)), matteBlackMat);
  roofTrim.position.set(0, 2.18, -0.35);
  roofTrim.castShadow = true;
  bodyPivot.add(roofTrim);

  const roofTop = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.4, 0.14, 1.44)), jcbYellowMat);
  roofTop.position.set(0, 2.28, -0.35);
  roofTop.castShadow = true;
  bodyPivot.add(roofTop);

  // Front mudguards / yellow rear fenders over oversized rear tractor tires
  for (const dir of [-1, 1]) {
    const fender = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.46, 0.14, 1.15)), jcbYellowMat);
    fender.position.set(dir * 0.86, 1.28, -0.68);
    fender.castShadow = true;
    bodyPivot.add(fender);
  }

  // Iconic folded Rear Backhoe Excavator Arm mounted behind cab!
  const backhoeGroup = new THREE.Group();
  backhoeGroup.position.set(0, 0.72, -1.36);

  const rearMount = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.18, 0.34, 0.34)), matteBlackMat);
  backhoeGroup.add(rearMount);

  // Left/right rear hydraulic stabilizer legs (raised cleanly for driving)
  for (const dir of [-1, 1]) {
    const stab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.65, 0.16)), jcbYellowMat);
    stab.position.set(dir * 0.62, 0.18, -0.05);
    stab.rotation.z = dir * -0.18;
    backhoeGroup.add(stab);
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.24)), matteBlackMat);
    pad.position.set(dir * 0.7, -0.12, -0.05);
    backhoeGroup.add(pad);
  }

  // Lower main curved boom (angled upward & forward behind cab)
  const boom1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.26, 1.45, 0.24)), jcbYellowMat);
  boom1.position.set(0, 0.82, -0.34);
  boom1.rotation.x = 0.26;
  boom1.castShadow = true;
  backhoeGroup.add(boom1);

  const boomCyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.9, 8)), chromeMat);
  boomCyl.position.set(0, 0.64, -0.16);
  boomCyl.rotation.x = 0.22;
  backhoeGroup.add(boomCyl);

  // Dipper arm folded snugly back down behind boom
  const dipper = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.2, 1.28, 0.2)), jcbDarkYellowMat);
  dipper.position.set(0, 1.05, -0.82);
  dipper.rotation.x = -0.32;
  dipper.castShadow = true;
  backhoeGroup.add(dipper);

  // Rear black excavator digging bucket
  const rearBucket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.48, 0.36, 0.42)), matteBlackMat);
  rearBucket.position.set(0, 0.42, -1.04);
  rearBucket.rotation.x = 0.38;
  rearBucket.castShadow = true;
  backhoeGroup.add(rearBucket);

  bodyPivot.add(backhoeGroup);

  // Signature tall vertical side exhaust stack (scales beefier with engine upgrade!)
  const exhaustStacksGroup = new THREE.Group();
  const stackGeo = trackGeo(new THREE.CylinderGeometry(0.06, 0.065, 1.15, 10));
  const stack = new THREE.Mesh(stackGeo, matteBlackMat);
  stack.position.set(0.56, 1.68, 0.68);
  stack.castShadow = true;
  exhaustStacksGroup.add(stack);

  const tipGeo = trackGeo(new THREE.CylinderGeometry(0.065, 0.06, 0.18, 10));
  const tip = new THREE.Mesh(tipGeo, chromeMat);
  tip.position.set(0.56, 2.28, 0.64);
  tip.rotation.x = -0.32;
  exhaustStacksGroup.add(tip);
  bodyPivot.add(exhaustStacksGroup);

  // Headlights & roof work lamps
  const lampGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.12, 0.08));
  const glowConeGeo = trackGeo(new THREE.PlaneGeometry(1.9, 4.4));
  glowConeGeo.rotateX(-Math.PI / 2);
  const glowConeMat = trackGeo(
    new THREE.MeshBasicMaterial({
      map: textures.haloGlow,
      transparent: true,
      depthWrite: false,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    }),
  );

  for (const dir of [-1, 1]) {
    // Hood headlights
    const l = new THREE.Mesh(lampGeo, headlightMat);
    l.position.set(dir * 0.42, 1.05, 1.62);
    bodyPivot.add(l);
    // Roof cab worklights
    const wl = new THREE.Mesh(lampGeo, headlightMat);
    wl.position.set(dir * 0.48, 2.18, 0.42);
    bodyPivot.add(wl);
  }

  const headlightGlowLeft = new THREE.Mesh(glowConeGeo, glowConeMat);
  headlightGlowLeft.position.set(-0.6, 0.06, 3.8);
  root.add(headlightGlowLeft);
  const headlightGlowRight = new THREE.Mesh(glowConeGeo, glowConeMat);
  headlightGlowRight.position.set(0.6, 0.06, 3.8);
  root.add(headlightGlowRight);

  // Rear taillights
  const tailGeo = trackGeo(new THREE.BoxGeometry(0.22, 0.12, 0.06));
  for (const dir of [-1, 1]) {
    const tl = new THREE.Mesh(tailGeo, tailLightMat);
    tl.position.set(dir * 0.56, 0.86, -1.48);
    bodyPivot.add(tl);
  }

  // Spinning amber rooftop beacon
  const beaconGroup = new THREE.Group();
  beaconGroup.position.set(0, 2.38, -0.35);
  const beaconBase = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.17, 0.08, 12)), matteBlackMat);
  beaconGroup.add(beaconBase);
  const beaconDome = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 12)), beaconMat);
  beaconDome.position.y = 0.14;
  beaconGroup.add(beaconDome);
  const beaconLight = new THREE.PointLight(0xffaa38, 1.8, 10, 1.7);
  beaconLight.position.set(0.18, 0.28, 0.18);
  beaconGroup.add(beaconLight);
  bodyPivot.add(beaconGroup);

  // Oversized rear tractor wheels + smaller steerable front wheels (both flush at y = 0!)
  const wheels: THREE.Mesh[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  const makeWheel = (radius: number, width: number, wx: number, wz: number, isFront: boolean) => {
    const wGeo = trackGeo(new THREE.CylinderGeometry(radius, radius, width, 18));
    wGeo.rotateZ(Math.PI / 2);
    const rimGeo = trackGeo(new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width + 0.03, 12));
    rimGeo.rotateZ(Math.PI / 2);
    const hubGeo = trackGeo(new THREE.CylinderGeometry(radius * 0.24, radius * 0.24, width + 0.06, 8));
    hubGeo.rotateZ(Math.PI / 2);
    const lugGeo = trackGeo(new THREE.BoxGeometry(width + 0.03, radius * 0.16, radius * 0.22));

    const pivot = new THREE.Group();
    pivot.position.set(wx, radius, wz);
    const tire = new THREE.Mesh(wGeo, tireRubberMat);
    tire.castShadow = true;
    tire.receiveShadow = true;
    const rim = new THREE.Mesh(rimGeo, jcbYellowMat); // iconic yellow JCB wheel rims!
    tire.add(rim);
    const hub = new THREE.Mesh(hubGeo, matteBlackMat);
    tire.add(hub);

    const lugCount = isFront ? 6 : 8;
    for (let i = 0; i < lugCount; i++) {
      const a = (i / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, tireRubberMat);
      lug.position.set(0, Math.cos(a) * (radius - 0.01), Math.sin(a) * (radius - 0.01));
      lug.rotation.x = -a;
      tire.add(lug);
    }

    pivot.add(tire);
    root.add(pivot);
    wheels.push(tire);
    if (isFront) frontWheelPivots.push(pivot);
  };

  makeWheel(0.46, 0.34, -0.78, 0.96, true);
  makeWheel(0.46, 0.34, 0.78, 0.96, true);
  makeWheel(0.66, 0.44, -0.88, -0.7, false);
  makeWheel(0.66, 0.44, 0.88, -0.7, false);

  // Heavy Front Hydraulic Loader Arms + Widening Yellow JCB Snow Scoop Bucket!
  const bladePivot = new THREE.Group();
  bladePivot.position.set(0, 0.0, 0.45);

  for (const dir of [-1, 1]) {
    const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.16, 0.2, 1.95)), jcbYellowMat);
    arm.position.set(dir * 0.64, 0.74, 0.82);
    arm.rotation.x = 0.26;
    arm.castShadow = true;
    bladePivot.add(arm);

    const cyl = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 1.05, 8)), chromeMat);
    cyl.position.set(dir * 0.64, 1.0, 1.12);
    cyl.rotation.x = 0.56;
    bladePivot.add(cyl);
  }

  // Crossbar linking loader arms
  const crossbar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.42, 0.14, 0.14)), matteBlackMat);
  crossbar.position.set(0, 0.46, 1.66);
  bladePivot.add(crossbar);

  const bladeWidthGroup = new THREE.Group();
  bladeWidthGroup.position.set(0, 0.08, 1.88);

  // Curved C-shaped wide loader bucket / snowplow moldboard
  const arcShape = new THREE.Shape();
  arcShape.moveTo(-0.34, 0);
  arcShape.lineTo(0.28, 0);
  arcShape.quadraticCurveTo(0.46, 0.36, 0.14, 0.82);
  arcShape.lineTo(-0.04, 0.76);
  arcShape.quadraticCurveTo(0.18, 0.38, -0.06, 0.16);
  arcShape.lineTo(-0.34, 0.14);
  arcShape.closePath();

  const bucketGeo = trackGeo(
    new THREE.ExtrudeGeometry(arcShape, {
      depth: 2.25,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 10,
    }),
  );
  bucketGeo.translate(0, 0, -1.125);
  bucketGeo.rotateY(-Math.PI / 2);

  const bucketMesh = new THREE.Mesh(bucketGeo, jcbYellowMat);
  bucketMesh.castShadow = true;
  bucketMesh.receiveShadow = true;
  bladeWidthGroup.add(bucketMesh);

  // Black-and-yellow hazard chevron strip across upper lip
  const chevronPlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.26, 0.24, 0.06)), bladeChevronMat);
  chevronPlate.position.set(0, 0.68, 0.16);
  chevronPlate.rotation.x = -0.22;
  bladeWidthGroup.add(chevronPlate);

  // Heated cutting steel edge along the bottom front
  const heatedLip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.3, 0.1, 0.14)), heatedEdgeMat);
  heatedLip.position.set(0, 0.04, 0.34);
  bladeWidthGroup.add(heatedLip);

  // Matte black side cheek plates
  for (const dir of [-1, 1]) {
    const sidePlate = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.56)), steelMat);
    sidePlate.position.set(dir * 1.13, 0.38, 0.04);
    sidePlate.castShadow = true;
    bladeWidthGroup.add(sidePlate);
  }

  // Rising snow mound inside the JCB bucket while picking up snow!
  const snowMoundGeo = trackGeo(new THREE.SphereGeometry(0.75, 12, 8));
  const bucketSnowMound = new THREE.Mesh(snowMoundGeo, bucketSnowMat);
  bucketSnowMound.position.set(0, 0.24, 0.18);
  bucketSnowMound.scale.set(1.32, 0.01, 0.45);
  bucketSnowMound.visible = false;
  bladeWidthGroup.add(bucketSnowMound);

  bladePivot.add(bladeWidthGroup);
  root.add(bladePivot);

  const exhaustTipsLocal = [new THREE.Vector3(0.56, 2.38, 0.64)];

  const updateUpgrades = (upgrades: UpgradeLevels) => {
    const widthScale = 0.88 + (upgrades.bladeWidth - 1) * 0.2;
    bladeWidthGroup.scale.set(widthScale, 1.0, 1.0);

    const heatT = (upgrades.heatedBlade - 1) / 4;
    heatedEdgeMat.emissiveIntensity = heatT * 1.95;
    heatedEdgeMat.color.setHex(upgrades.heatedBlade >= 2 ? 0xd98a3b : 0x454c54);

    const stackScale = 0.94 + (upgrades.engine - 1) * 0.08;
    exhaustStacksGroup.scale.set(1.0 + (upgrades.engine - 1) * 0.05, stackScale, 1.0 + (upgrades.engine - 1) * 0.05);
  };

  const setBucketFill = (fillRatio: number) => {
    const clamped = Math.max(0, Math.min(1, fillRatio));
    if (clamped < 0.04) {
      bucketSnowMound.visible = false;
      return;
    }
    bucketSnowMound.visible = true;
    bucketSnowMound.scale.set(1.32, 0.18 + clamped * 0.46, 0.42 + clamped * 0.22);
    bucketSnowMound.position.y = 0.22 + clamped * 0.2;
  };

  return {
    root,
    bodyPivot,
    bladePivot,
    bladeWidthGroup,
    bucketSnowMound,
    heatedEdgeMat,
    beaconGroup,
    beaconLight,
    headlightGlowLeft,
    headlightGlowRight,
    exhaustStacksGroup,
    wheels,
    frontWheelPivots,
    exhaustTipsLocal,
    updateUpgrades,
    setBucketFill,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
