import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { VehicleKind } from '../types';

export type VehiclePhysicsClass = 'cycle' | 'scooter' | 'motorcycle' | 'car' | 'heavy' | 'aircraft';

export interface VehicleAssetSpec {
  fileName: string;
  url: string;
  physicsClass: VehiclePhysicsClass;
  targetLength: number;
  displayName: string;
  kindEquivalent: VehicleKind;
}

export const ALL_VEHICLE_SPECS: VehicleAssetSpec[] = [
  // Cycles (~1.8m)
  { fileName: 'pf_city-bicycle-5b67d1.glb', url: './assets/vehicles/pf_city-bicycle-5b67d1.glb', physicsClass: 'cycle', targetLength: 1.8, displayName: 'City Bicycle', kindEquivalent: 'scooter' },
  { fileName: 'pf_flower-bicycle-284d0e.glb', url: './assets/vehicles/pf_flower-bicycle-284d0e.glb', physicsClass: 'cycle', targetLength: 1.8, displayName: 'Flower Cruiser', kindEquivalent: 'scooter' },
  { fileName: 'pf_food-delivery-bicycle-d5761f.glb', url: './assets/vehicles/pf_food-delivery-bicycle-d5761f.glb', physicsClass: 'cycle', targetLength: 1.8, displayName: 'Delivery Cycle', kindEquivalent: 'scooter' },
  { fileName: 'pf_kid-s-bmx-bike-cec43e.glb', url: './assets/vehicles/pf_kid-s-bmx-bike-cec43e.glb', physicsClass: 'cycle', targetLength: 1.6, displayName: 'BMX Sport Bike', kindEquivalent: 'scooter' },
  { fileName: 'pf_amsterdam-bakfiets-cargo-bike-2e7a88.glb', url: './assets/vehicles/pf_amsterdam-bakfiets-cargo-bike-2e7a88.glb', physicsClass: 'cycle', targetLength: 2.2, displayName: 'Cargo Trike', kindEquivalent: 'scooter' },

  // Scooters (~1.9m)
  { fileName: 'pf_classic-italian-scooter-1960s-f41fe3.glb', url: './assets/vehicles/pf_classic-italian-scooter-1960s-f41fe3.glb', physicsClass: 'scooter', targetLength: 1.9, displayName: 'Chetak Classic Scooter', kindEquivalent: 'scooter' },
  { fileName: 'pf_delivery-moped-1aa2ce.glb', url: './assets/vehicles/pf_delivery-moped-1aa2ce.glb', physicsClass: 'scooter', targetLength: 1.9, displayName: 'Swiggy Delivery Moped', kindEquivalent: 'scooter' },
  { fileName: 'pf_hover-scooter-c9d027.glb', url: './assets/vehicles/pf_hover-scooter-c9d027.glb', physicsClass: 'scooter', targetLength: 1.8, displayName: 'Ather Electric Scooter', kindEquivalent: 'scooter' },
  { fileName: 'pf_parked-electric-moped-eeb1e5.glb', url: './assets/vehicles/pf_parked-electric-moped-eeb1e5.glb', physicsClass: 'scooter', targetLength: 1.85, displayName: 'Ola S1 Pro Electric', kindEquivalent: 'scooter' },

  // Motorcycles (~2.1m)
  { fileName: 'pf_touring-motorcycle-3b1ad3.glb', url: './assets/vehicles/pf_touring-motorcycle-3b1ad3.glb', physicsClass: 'motorcycle', targetLength: 2.2, displayName: 'Royal Enfield Classic 350', kindEquivalent: 'motorbike' },
  { fileName: 'pf_motorcycle-and-sidecar-7d39b8.glb', url: './assets/vehicles/pf_motorcycle-and-sidecar-7d39b8.glb', physicsClass: 'motorcycle', targetLength: 2.3, displayName: 'Sidecar Cruiser', kindEquivalent: 'motorbike' },
  { fileName: 'pf_manila-motorcycle-tricycle-b241d1.glb', url: './assets/vehicles/pf_manila-motorcycle-tricycle-b241d1.glb', physicsClass: 'motorcycle', targetLength: 2.4, displayName: 'Indian Auto-Rickshaw', kindEquivalent: 'motorbike' },

  // Luxury & Street Cars (~4.6m)
  { fileName: 'car_ferrari_supercar.glb', url: './assets/vehicles/car_ferrari_supercar.glb', physicsClass: 'car', targetLength: 4.6, displayName: 'Ferrari F8 Supercar', kindEquivalent: 'audi' },
  { fileName: 'car_luxury_concept.glb', url: './assets/vehicles/car_luxury_concept.glb', physicsClass: 'car', targetLength: 4.8, displayName: 'Mercedes Vision Concept', kindEquivalent: 'mercedes' },
  { fileName: 'car_classic_coupe.glb', url: './assets/vehicles/car_classic_coupe.glb', physicsClass: 'car', targetLength: 4.6, displayName: 'BMW M8 Gran Coupe', kindEquivalent: 'bmw' },
  { fileName: 'suv_luxury_patrol.glb', url: './assets/vehicles/suv_luxury_patrol.glb', physicsClass: 'car', targetLength: 4.9, displayName: 'Mahindra Scorpio SUV', kindEquivalent: 'suv' },
  { fileName: 'pf_police-cruiser-a2d25e.glb', url: './assets/vehicles/pf_police-cruiser-a2d25e.glb', physicsClass: 'car', targetLength: 4.85, displayName: 'Police Patrol Interceptor', kindEquivalent: 'sedan' },
  { fileName: 'pf_police-patrol-car-1ad7b3.glb', url: './assets/vehicles/pf_police-patrol-car-1ad7b3.glb', physicsClass: 'car', targetLength: 4.85, displayName: 'Highway Police Cruiser', kindEquivalent: 'sedan' },
  { fileName: 'pf_amsterdam-black-taxi-4483ef.glb', url: './assets/vehicles/pf_amsterdam-black-taxi-4483ef.glb', physicsClass: 'car', targetLength: 4.75, displayName: 'City Black Taxi', kindEquivalent: 'taxi' },
  { fileName: 'pf_berlin-ivory-taxi-8b5577.glb', url: './assets/vehicles/pf_berlin-ivory-taxi-8b5577.glb', physicsClass: 'car', targetLength: 4.75, displayName: 'Airport Yellow Taxi', kindEquivalent: 'taxi' },
  { fileName: 'pf_boxy-sedan-70s-7d55f7.glb', url: './assets/vehicles/pf_boxy-sedan-70s-7d55f7.glb', physicsClass: 'car', targetLength: 4.65, displayName: 'Ambassador Classic Sedan', kindEquivalent: 'sedan' },
  { fileName: 'pf_family-crossover-suv-42027f.glb', url: './assets/vehicles/pf_family-crossover-suv-42027f.glb', physicsClass: 'car', targetLength: 4.65, displayName: 'Tata Safari SUV', kindEquivalent: 'suv' },
  { fileName: 'pf_rounded-1950s-sedan-and-3c5eb8.glb', url: './assets/vehicles/pf_rounded-1950s-sedan-and-3c5eb8.glb', physicsClass: 'car', targetLength: 4.7, displayName: 'Premier Padmini Vintage', kindEquivalent: 'sedan' },
  { fileName: 'pf_wedge-coupe-80s-9f8b5e.glb', url: './assets/vehicles/pf_wedge-coupe-80s-9f8b5e.glb', physicsClass: 'car', targetLength: 4.55, displayName: 'Sports Wedge Coupe', kindEquivalent: 'sedan' },
  { fileName: 'pf_wheeled-city-coupe-5c381e.glb', url: './assets/vehicles/pf_wheeled-city-coupe-5c381e.glb', physicsClass: 'car', targetLength: 4.4, displayName: 'Maruti Swift City Coupe', kindEquivalent: 'sedan' },
  { fileName: 'pf_camper-trailer-b2f706.glb', url: './assets/vehicles/pf_camper-trailer-b2f706.glb', physicsClass: 'car', targetLength: 4.6, displayName: 'Overland Camper', kindEquivalent: 'pickup' },

  // Heavy Trucks, Buses & Transit (~7.5m - 14m)
  { fileName: 'truck_heavy_delivery.glb', url: './assets/vehicles/truck_heavy_delivery.glb', physicsClass: 'heavy', targetLength: 7.8, displayName: 'Tata 1613 Heavy Truck', kindEquivalent: 'dump_truck' },
  { fileName: 'pf_apron-passenger-bus-c46aef.glb', url: './assets/vehicles/pf_apron-passenger-bus-c46aef.glb', physicsClass: 'heavy', targetLength: 12.8, displayName: 'Air India Airport Shuttle Bus', kindEquivalent: 'bus' },
  { fileName: 'pf_amsterdam-electric-city-bus-d3fa94.glb', url: './assets/vehicles/pf_amsterdam-electric-city-bus-d3fa94.glb', physicsClass: 'heavy', targetLength: 12.2, displayName: 'DTC Electric Metro Bus', kindEquivalent: 'bus' },
  { fileName: 'pf_ambulance-van-29919a.glb', url: './assets/vehicles/pf_ambulance-van-29919a.glb', physicsClass: 'heavy', targetLength: 6.2, displayName: '108 Emergency Ambulance', kindEquivalent: 'ambulance' },
  { fileName: 'pf_black-hire-minivan-7994f2.glb', url: './assets/vehicles/pf_black-hire-minivan-7994f2.glb', physicsClass: 'heavy', targetLength: 5.6, displayName: 'Toyota Innova Tourist Van', kindEquivalent: 'van' },
  { fileName: 'pf_boxy-delivery-van-a3ceae.glb', url: './assets/vehicles/pf_boxy-delivery-van-a3ceae.glb', physicsClass: 'heavy', targetLength: 6.2, displayName: 'Tata Matador Express Van', kindEquivalent: 'matador' },
  { fileName: 'pf_camper-van-8d10e2.glb', url: './assets/vehicles/pf_camper-van-8d10e2.glb', physicsClass: 'heavy', targetLength: 5.8, displayName: 'Force Traveler Expedition Van', kindEquivalent: 'van' },
  { fileName: 'pf_beijing-subway-train-car-dfc958.glb', url: './assets/vehicles/pf_beijing-subway-train-car-dfc958.glb', physicsClass: 'heavy', targetLength: 19.0, displayName: 'Vande Bharat Express Coach', kindEquivalent: 'bus' },
  { fileName: 'pf_berlin-s-bahn-train-4a453a.glb', url: './assets/vehicles/pf_berlin-s-bahn-train-4a453a.glb', physicsClass: 'heavy', targetLength: 18.5, displayName: 'Indian Railways Express Coach', kindEquivalent: 'bus' },
  { fileName: 'pf_brake-coach-f83456.glb', url: './assets/vehicles/pf_brake-coach-f83456.glb', physicsClass: 'heavy', targetLength: 18.0, displayName: 'Northern Railways Guard Coach', kindEquivalent: 'bus' },
  { fileName: 'pf_city-tram-0d092d.glb', url: './assets/vehicles/pf_city-tram-0d092d.glb', physicsClass: 'heavy', targetLength: 9.5, displayName: 'Kolkata Heritage Tram', kindEquivalent: 'bus' },
  { fileName: 'pf_istanbul-t1-street-tram-ec54fa.glb', url: './assets/vehicles/pf_istanbul-t1-street-tram-ec54fa.glb', physicsClass: 'heavy', targetLength: 18.0, displayName: 'Metro Light Rail Transit', kindEquivalent: 'bus' },
  { fileName: 'pf_stagecoach-94db88.glb', url: './assets/vehicles/pf_stagecoach-94db88.glb', physicsClass: 'heavy', targetLength: 4.8, displayName: 'Heritage Regal Carriage', kindEquivalent: 'pickup' },
  { fileName: 'milk_truck.glb', url: './assets/models/milk_truck.glb', physicsClass: 'heavy', targetLength: 7.2, displayName: 'Amul Dairy Tanker Truck', kindEquivalent: 'concrete_mixer' },

  // Aircraft (Helicopters & Airplanes)
  { fileName: 'helicopter_executive.glb', url: './assets/vehicles/helicopter_executive.glb', physicsClass: 'aircraft', targetLength: 8.5, displayName: 'HAL Dhruv Executive Helicopter', kindEquivalent: 'helicopter' },
  { fileName: 'helicopter_quad_rotor.glb', url: './assets/vehicles/helicopter_quad_rotor.glb', physicsClass: 'aircraft', targetLength: 5.2, displayName: 'Surveillance Drone Quadcopter', kindEquivalent: 'helicopter' },
  { fileName: 'pf_air-ambulance-helicopter-ed9acc.glb', url: './assets/vehicles/pf_air-ambulance-helicopter-ed9acc.glb', physicsClass: 'aircraft', targetLength: 8.8, displayName: 'Indian Air Rescue Helicopter', kindEquivalent: 'helicopter' },
  { fileName: 'airplane_boeing_737.glb', url: './assets/vehicles/airplane_boeing_737.glb', physicsClass: 'aircraft', targetLength: 28.0, displayName: 'Air India Boeing 737 Commercial Jet', kindEquivalent: 'helicopter' },
  { fileName: 'airplane_vip_twinprop.glb', url: './assets/vehicles/airplane_vip_twinprop.glb', physicsClass: 'aircraft', targetLength: 14.5, displayName: 'VIP Executive Twin-Prop Plane', kindEquivalent: 'helicopter' },
];

export interface HumanModelAssetSpec {
  id: string;
  url: string;
  displayName: string;
  isFemale?: boolean;
  isSoldier?: boolean;
}

export const HUMAN_MODEL_SPECS: HumanModelAssetSpec[] = [
  { id: 'soldier', url: './assets/characters/human_male_soldier.glb', displayName: 'Indian Army Officer', isSoldier: true },
  { id: 'michelle', url: './assets/characters/human_female_michelle.glb', displayName: 'Michelle Local Resident', isFemale: true },
  { id: 'boy_player', url: './assets/characters/ready_player_me_male_avatar__vrchatgame.glb', displayName: 'Clothed Male Avatar' },
  { id: 'female_ready', url: './assets/characters/ready_player_me_female_character.glb', displayName: 'Priya College Scholar', isFemale: true },
  { id: 'female_ready2', url: './assets/characters/ready_player_me_female_character (1).glb', displayName: 'Ananya Software Engineer', isFemale: true },
  { id: 'harry', url: './assets/characters/ready_player_me_harry_potter.glb', displayName: 'Aarav University Student' },
];

export interface ClonedVehicleResult {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  wheels: THREE.Mesh[];
  frontWheelPivots: THREE.Group[];
  driverDoorPivot?: THREE.Group;
  rotors: THREE.Group[];
  mainRotor?: THREE.Group;
  tailRotor?: THREE.Group;
  headlightMat?: THREE.MeshStandardMaterial;
  brakeLightMat?: THREE.MeshStandardMaterial;
  spec: VehicleAssetSpec;
  boundingRadius: number;
}

export type HumanLimbName =
  | 'head'
  | 'leftArm'
  | 'rightArm'
  | 'leftForearm'
  | 'rightForearm'
  | 'leftLeg'
  | 'rightLeg';

export interface ClonedHumanResult {
  root: THREE.Group;
  head: THREE.Object3D;
  jaw?: THREE.Object3D;
  leftLeg: THREE.Object3D;
  rightLeg: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  leftForearm?: THREE.Object3D;
  rightForearm?: THREE.Object3D;
  rightHandSocket?: THREE.Group;
  mouth?: THREE.Object3D;
  coatMat?: THREE.MeshStandardMaterial;
  pantMat?: THREE.MeshStandardMaterial;
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  usesGlbRig?: boolean;
  hasVisibleMesh: boolean;
  setCharLimbPose: (limb: HumanLimbName, rx: number, ry: number, rz: number) => void;
  playClip: (name: string, fadeSec?: number) => void;
  update: (dt: number, speed?: number, isTalking?: boolean, skipLimbProcedural?: boolean) => void;
}

const _tmpVec3 = new THREE.Vector3();
const _tmpVec3B = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();
const _tmpQuatA = new THREE.Quaternion();
const _tmpQuatB = new THREE.Quaternion();
const _tmpQuatC = new THREE.Quaternion();
const _tmpQuatD = new THREE.Quaternion();

class ModelAssetCacheManager {
  private loadingManager: THREE.LoadingManager;
  private gltfLoader: GLTFLoader;
  private dracoLoader: DRACOLoader;
  private fbxLoader: FBXLoader;

  private vehiclePrototypes = new Map<string, { group: THREE.Group; spec: VehicleAssetSpec }>();
  private vehiclePromises = new Map<string, Promise<THREE.Group>>();

  private humanPrototypes = new Map<
    string,
    {
      group: THREE.Group;
      clips: THREE.AnimationClip[];
      spec: HumanModelAssetSpec;
      normScale: number;
      normOffset: THREE.Vector3;
    }
  >();
  private humanPromises = new Map<
    string,
    Promise<{
      group: THREE.Group;
      clips: THREE.AnimationClip[];
      normScale: number;
      normOffset: THREE.Vector3;
    }>
  >();

  private tintedMaterialCache = new Map<string, THREE.Material>();
  private downscaledTextureCache = new Map<string, THREE.Texture>();
  private sharedDowngradedMatPool = new Map<string, THREE.MeshStandardMaterial>();
  private static readonly MAX_GLB_TEX_SIZE = 512;

  private downscaleTextureToMax512(tex: THREE.Texture | null | undefined): THREE.Texture | null {
    if (!tex) return null;
    const cached = this.downscaledTextureCache.get(tex.uuid);
    if (cached) return cached;

    const img = tex.image as (ImageBitmap | HTMLImageElement | HTMLCanvasElement | OffscreenCanvas | undefined);
    if (!img || typeof document === 'undefined') {
      tex.anisotropy = 1;
      return tex;
    }

    const w = Number((img as { width?: number }).width) || 0;
    const h = Number((img as { height?: number }).height) || 0;
    const maxDim = ModelAssetCacheManager.MAX_GLB_TEX_SIZE;

    if (w <= 0 || h <= 0) {
      tex.anisotropy = 1;
      return tex;
    }
    if (w <= maxDim && h <= maxDim) {
      tex.anisotropy = 1;
      this.downscaledTextureCache.set(tex.uuid, tex);
      return tex;
    }

    const scale = maxDim / Math.max(w, h);
    const nw = Math.max(1, Math.round(w * scale));
    const nh = Math.max(1, Math.round(h * scale));

    try {
      const canvas = document.createElement('canvas');
      canvas.width = nw;
      canvas.height = nh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        tex.anisotropy = 1;
        return tex;
      }
      ctx.drawImage(img as CanvasImageSource, 0, 0, nw, nh);

      const small = new THREE.CanvasTexture(canvas);
      small.colorSpace = tex.colorSpace;
      small.wrapS = tex.wrapS;
      small.wrapT = tex.wrapT;
      small.flipY = tex.flipY;
      small.repeat.copy(tex.repeat);
      small.offset.copy(tex.offset);
      small.center.copy(tex.center);
      small.rotation = tex.rotation;
      small.anisotropy = 1;
      small.generateMipmaps = true;
      small.minFilter = THREE.LinearMipmapLinearFilter;
      small.magFilter = THREE.LinearFilter;
      small.needsUpdate = true;

      this.downscaledTextureCache.set(tex.uuid, small);
      // Dispose the oversized 2K/4K source texture immediately
      try {
        tex.dispose();
        if (typeof ImageBitmap !== 'undefined' && img instanceof ImageBitmap) {
          img.close();
        }
      } catch {
        // ignore disposal errors on shared browser bitmaps
      }
      return small;
    } catch {
      tex.anisotropy = 1;
      return tex;
    }
  }

  private downgradeMaterial(rawMat: THREE.Material, isHuman = false): THREE.MeshStandardMaterial {
    const src = rawMat as THREE.MeshPhysicalMaterial;
    const isPhys = Boolean((rawMat as THREE.MeshPhysicalMaterial).isMeshPhysicalMaterial);
    const isStd = Boolean((rawMat as THREE.MeshStandardMaterial).isMeshStandardMaterial);

    const safeMap = this.downscaleTextureToMax512(src.map ?? null);
    const rough = isHuman
      ? 0.78
      : isStd || isPhys
        ? (Number.isFinite(src.roughness) ? Math.max(0.35, src.roughness) : 0.7)
        : 0.7;
    const metal = isHuman
      ? 0.04
      : isStd || isPhys
        ? (Number.isFinite(src.metalness) ? Math.min(0.85, src.metalness) : 0.1)
        : 0.05;
    const isTransparent = Boolean(src.transparent);
    const opacity = Number.isFinite(src.opacity) && src.opacity > 0.05 ? src.opacity : 1.0;
    const side = src.side ?? THREE.FrontSide;
    const alphaTest = src.alphaTest ?? 0;
    const hasEmissive = Boolean(src.emissive && src.emissiveIntensity > 0);
    const colorObj = src.color ? src.color : null;

    // Aggressively reuse a compact shared pool of MeshStandardMaterial instances across GLBs
    // so WebGL never compiles redundant shader programs mid-walk.
    const rBucket = isHuman ? 0.78 : Math.round(rough * 2) / 2; // 0.5 / 1.0
    const mBucket = isHuman ? 0 : metal > 0.45 ? 1 : 0; // matte vs metallic
    const poolKey = safeMap
      ? `tex:${safeMap.uuid}:${isHuman ? 1 : 0}:${isTransparent ? 1 : 0}:${side}:${alphaTest > 0 ? 1 : 0}`
      : hasEmissive
        ? `em:${colorObj ? colorObj.getHex() : 0xffffff}:${src.emissive.getHex()}:${Math.round(src.emissiveIntensity * 2)}`
        : `std:${rBucket}:${mBucket}:${isHuman ? 1 : 0}:${isTransparent ? 1 : 0}:${side}:${colorObj ? (colorObj.getHex() & 0xf0f0f0) : 0xffffff}`;

    let std = this.sharedDowngradedMatPool.get(poolKey);
    if (!std) {
      std = new THREE.MeshStandardMaterial({
        name: src.name,
        color: isHuman && safeMap ? new THREE.Color(0xffffff) : colorObj ? colorObj.clone() : new THREE.Color(0xffffff),
        map: safeMap,
        roughness: rBucket,
        metalness: isHuman ? 0.04 : mBucket === 1 ? 0.75 : 0.08,
        transparent: isTransparent,
        opacity,
        side,
        alphaTest,
        vertexColors: Boolean(src.vertexColors),
        envMapIntensity: isHuman ? 0.45 : Math.min(0.9, Number.isFinite(src.envMapIntensity) ? src.envMapIntensity : 0.75),
        depthWrite: src.depthWrite ?? true,
      });
      if (hasEmissive && src.emissive) {
        std.emissive.copy(src.emissive);
        std.emissiveIntensity = Math.min(2.0, src.emissiveIntensity);
      }
      this.sharedDowngradedMatPool.set(poolKey, std);
    }

    // Dispose heavy stripped PBR maps (4K normal/ao/roughness/metalness/clearcoat/transmission/sheen)
    const heavyKeys = [
      'normalMap',
      'bumpMap',
      'displacementMap',
      'aoMap',
      'roughnessMap',
      'metalnessMap',
      'emissiveMap',
      'alphaMap',
      'clearcoatMap',
      'clearcoatNormalMap',
      'clearcoatRoughnessMap',
      'transmissionMap',
      'thicknessMap',
      'sheenColorMap',
      'sheenRoughnessMap',
      'specularColorMap',
      'specularIntensityMap',
      'iridescenceMap',
      'iridescenceThicknessMap',
      'anisotropyMap',
    ] as const;
    const rec = rawMat as unknown as Record<string, THREE.Texture | null | undefined>;
    for (let i = 0; i < heavyKeys.length; i++) {
      const t = rec[heavyKeys[i]];
      if (t && t !== safeMap && !this.downscaledTextureCache.has(t.uuid)) {
        try {
          t.dispose();
        } catch {
          // ignore
        }
      }
    }
    try {
      rawMat.dispose();
    } catch {
      // ignore
    }
    return std;
  }

  private downgradeModelMaterialsAndTextures(root: THREE.Group, isHuman = false): void {
    const replaced = new Map<string, THREE.MeshStandardMaterial>();
    root.traverse((obj) => {
      if (!(obj as THREE.Mesh).isMesh) return;
      const m = obj as THREE.Mesh;
      m.castShadow = false;
      m.receiveShadow = false;
      m.frustumCulled = !(m as THREE.SkinnedMesh).isSkinnedMesh;
      if (!m.material) return;
      if (Array.isArray(m.material)) {
        m.material = m.material.map((mat) => {
          const hit = replaced.get(mat.uuid);
          if (hit) return hit;
          const next = this.downgradeMaterial(mat, isHuman);
          replaced.set(mat.uuid, next);
          return next;
        });
      } else {
        const hit = replaced.get(m.material.uuid);
        if (hit) {
          m.material = hit;
        } else {
          const next = this.downgradeMaterial(m.material, isHuman);
          replaced.set(m.material.uuid, next);
          m.material = next;
        }
      }
    });
  }

  private sharedFBXClips: THREE.AnimationClip[] = [];
  private fbxLoaded = false;
  private fbxPromise: Promise<THREE.AnimationClip[]> | null = null;

  private static readonly RETRY_COOLDOWN_MS = 30_000;

  private bootMode = false;
  private activeLoads = 0;
  private lastLoadDispatchAt = 0;
  private queueTimerScheduled = false;
  private loadQueue: Array<() => void> = [];
  private failedUrlCooldown = new Map<string, number>();

  private get maxConcurrentLoads(): number {
    return this.bootMode ? 6 : 2;
  }

  private get minLoadGapMs(): number {
    return this.bootMode ? 0 : 240;
  }

  public setBootMode(active: boolean): void {
    this.bootMode = active;
    if (active) this.pumpQueue();
  }

  // Staggered GLB swap queue: executes at most 1 pre-loaded model attachment per 20 frames
  // Never performs SkeletonUtils.clone() or canvas.getContext('2d') texture downscaling during live play
  private pendingSwapQueue: Array<{ kind: 'vehicle' | 'human'; task: () => void }> = [];
  private swapFrameCounter = 0;
  private liveGameplay = false;
  private fallbackMatCache = new Map<number, THREE.MeshStandardMaterial>();
  private fallbackWheelGeo: THREE.CylinderGeometry | null = null;
  private fallbackWheelMat: THREE.MeshStandardMaterial | null = null;
  private fallbackGlassMat: THREE.MeshStandardMaterial | null = null;
  private fallbackLightGeo: THREE.BoxGeometry | null = null;
  private warmupStarted = false;
  private preloadPromise: Promise<void> | null = null;

  public setLiveGameplay(active: boolean): void {
    this.liveGameplay = active;
  }

  public isLiveGameplay(): boolean {
    return this.liveGameplay;
  }

  private getFallbackBodyMat(colorHex: number): THREE.MeshStandardMaterial {
    let mat = this.fallbackMatCache.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshStandardMaterial({
        color: colorHex,
        roughness: 0.48,
        metalness: 0.35,
      });
      this.fallbackMatCache.set(colorHex, mat);
    }
    return mat;
  }

  private buildFallbackVehicleBody(
    spec: VehicleAssetSpec,
    colorOverride: number | undefined,
    headlightMat: THREE.MeshStandardMaterial,
    brakeLightMat: THREE.MeshStandardMaterial,
    outWheels: THREE.Mesh[],
    outFrontWheelPivots: THREE.Group[],
  ): THREE.Group {
    const g = new THREE.Group();
    g.name = 'procedural_vehicle_fallback';

    const isTaxi = spec.fileName.includes('taxi') || spec.kindEquivalent === 'taxi';
    const isBlackTaxi = spec.fileName.includes('black-taxi');
    const isTwoWheeler = spec.physicsClass === 'cycle' || spec.physicsClass === 'scooter' || spec.physicsClass === 'motorcycle';
    const isHeavy = spec.physicsClass === 'heavy';
    const isAircraft = spec.physicsClass === 'aircraft';

    const len = THREE.MathUtils.clamp(spec.targetLength || 4.6, 1.6, 14.0);
    const width = isTwoWheeler ? 0.62 : isHeavy ? 2.4 : isAircraft ? 2.6 : 1.92;
    const bodyHeight = isTwoWheeler ? 0.58 : isHeavy ? 1.55 : isAircraft ? 1.3 : 0.72;
    const baseColor =
      colorOverride !== undefined
        ? colorOverride
        : isBlackTaxi
          ? 0x16191f
          : isTaxi
            ? 0xf4b41a
            : spec.fileName.includes('police')
              ? 0x1e293b
              : spec.fileName.includes('ambulance')
                ? 0xf1f5f9
                : 0x334155;

    const bodyMat = this.getFallbackBodyMat(baseColor);
    if (!this.fallbackGlassMat) {
      this.fallbackGlassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.18, metalness: 0.72 });
    }
    if (!this.fallbackWheelGeo) {
      this.fallbackWheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.24, 12);
      this.fallbackWheelGeo.rotateZ(Math.PI / 2);
    }
    if (!this.fallbackWheelMat) {
      this.fallbackWheelMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.85, metalness: 0.1 });
    }
    if (!this.fallbackLightGeo) {
      this.fallbackLightGeo = new THREE.BoxGeometry(0.34, 0.14, 0.08);
    }

    const wheelRadius = isTwoWheeler ? 0.3 : isHeavy ? 0.48 : 0.36;
    const lowerGeo = new THREE.BoxGeometry(width, bodyHeight, len * 0.94);
    const lower = new THREE.Mesh(lowerGeo, bodyMat);
    lower.position.y = wheelRadius + bodyHeight * 0.48;
    g.add(lower);

    if (!isTwoWheeler && !isAircraft) {
      const cabinH = isHeavy ? 1.15 : 0.62;
      const cabinLen = isHeavy ? len * 0.84 : len * 0.52;
      const cabinGeo = new THREE.BoxGeometry(width * 0.86, cabinH, cabinLen);
      const cabin = new THREE.Mesh(cabinGeo, bodyMat);
      cabin.position.set(0, wheelRadius + bodyHeight + cabinH * 0.44, isHeavy ? 0 : -len * 0.04);
      g.add(cabin);

      const glassGeo = new THREE.BoxGeometry(width * 0.88, cabinH * 0.68, cabinLen * 0.88);
      const glass = new THREE.Mesh(glassGeo, this.fallbackGlassMat);
      glass.position.copy(cabin.position);
      g.add(glass);

      if (isTaxi) {
        const signGeo = new THREE.BoxGeometry(0.56, 0.18, 0.24);
        const sign = new THREE.Mesh(
          signGeo,
          new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.9, roughness: 0.3 }),
        );
        sign.position.set(0, cabin.position.y + cabinH * 0.5 + 0.09, cabin.position.z + 0.05);
        g.add(sign);
      }
    }

    if (isAircraft) {
      const rotorGeo = new THREE.BoxGeometry(len * 0.92, 0.06, 0.24);
      const rotor = new THREE.Mesh(rotorGeo, this.fallbackWheelMat);
      rotor.position.set(0, wheelRadius + bodyHeight + 0.45, 0);
      g.add(rotor);
    }

    const headL = new THREE.Mesh(this.fallbackLightGeo, headlightMat);
    const headR = new THREE.Mesh(this.fallbackLightGeo, headlightMat);
    const tailL = new THREE.Mesh(this.fallbackLightGeo, brakeLightMat);
    const tailR = new THREE.Mesh(this.fallbackLightGeo, brakeLightMat);
    const frontZ = len * 0.47;
    const lx = isTwoWheeler ? 0 : width * 0.34;
    const ly = wheelRadius + bodyHeight * 0.58;
    headL.position.set(-lx, ly, frontZ);
    headR.position.set(lx, ly, frontZ);
    tailL.position.set(-lx, ly, -frontZ);
    tailR.position.set(lx, ly, -frontZ);
    g.add(headL, tailL);
    if (!isTwoWheeler) g.add(headR, tailR);

    if (!isAircraft) {
      const wScale = wheelRadius / 0.36;
      const wz = len * 0.31;
      const wx = isTwoWheeler ? 0 : width * 0.49;
      const coords: Array<[number, number, boolean]> = isTwoWheeler
        ? [
            [0, wz, true],
            [0, -wz, false],
          ]
        : [
            [-wx, wz, true],
            [wx, wz, true],
            [-wx, -wz, false],
            [wx, -wz, false],
          ];
      for (const [x, z, isFront] of coords) {
        const wMesh = new THREE.Mesh(this.fallbackWheelGeo, this.fallbackWheelMat);
        wMesh.scale.setScalar(wScale);
        if (isFront) {
          const pivot = new THREE.Group();
          pivot.position.set(x, wheelRadius, z);
          pivot.add(wMesh);
          g.add(pivot);
          outFrontWheelPivots.push(pivot);
        } else {
          wMesh.position.set(x, wheelRadius, z);
          g.add(wMesh);
        }
        outWheels.push(wMesh);
      }
    }

    return g;
  }

  public flushSwapQueue(): void {
    if (this.pendingSwapQueue.length === 0) return;
    this.swapFrameCounter++;
    if (this.swapFrameCounter < 8) return;
    this.swapFrameCounter = 0;
    const item = this.pendingSwapQueue.shift();
    if (item) {
      try {
        item.task();
      } catch (err) {
        console.warn('[ModelAssetCache] Staggered swap error:', err);
      }
    }
  }

  private pumpQueue(): void {
    const maxLoads = this.maxConcurrentLoads;
    const minGap = this.minLoadGapMs;
    while (this.activeLoads < maxLoads && this.loadQueue.length > 0) {
      const now = performance.now();
      const waitMs = Math.max(0, minGap - (now - this.lastLoadDispatchAt));
      if (waitMs > 0) {
        if (!this.queueTimerScheduled) {
          this.queueTimerScheduled = true;
          setTimeout(() => {
            this.queueTimerScheduled = false;
            this.pumpQueue();
          }, waitMs);
        }
        return;
      }
      const task = this.loadQueue.shift();
      if (!task) break;
      this.activeLoads++;
      this.lastLoadDispatchAt = performance.now();
      task();
    }
  }

  private enqueueLoad<T>(url: string, startFn: (resolve: (val: T) => void, reject: (err: unknown) => void) => void): Promise<T> {
    const blockedUntil = this.failedUrlCooldown.get(url) ?? 0;
    if (blockedUntil > Date.now()) {
      return Promise.reject(new Error(`Temporarily backing off from ${url}`));
    }

    return new Promise<T>((resolve, reject) => {
      const runWithRetry = (attempt: number) => {
        startFn(
          (val) => {
            this.failedUrlCooldown.delete(url);
            this.activeLoads = Math.max(0, this.activeLoads - 1);
            this.pumpQueue();
            resolve(val);
          },
          (err) => {
            this.activeLoads = Math.max(0, this.activeLoads - 1);
            const errObj = err as { message?: string; target?: { status?: number }; status?: number } | null;
            const status = errObj?.status ?? errObj?.target?.status;
            const msg = String(errObj?.message ?? err ?? '');
            const isRateOrTransient =
              status === 429 ||
              status === 502 ||
              status === 503 ||
              msg.includes('429') ||
              msg.includes('503') ||
              msg.includes('502') ||
              msg.includes('Failed to fetch') ||
              msg.includes('NetworkError');
            if (isRateOrTransient && attempt < 1) {
              const backoffMs = 1500 + Math.floor(Math.random() * 600);
              setTimeout(() => {
                this.loadQueue.push(() => runWithRetry(attempt + 1));
                this.pumpQueue();
              }, backoffMs);
              this.pumpQueue();
              return;
            }
            this.failedUrlCooldown.set(url, Date.now() + ModelAssetCacheManager.RETRY_COOLDOWN_MS);
            this.pumpQueue();
            reject(err);
          },
        );
      };

      this.loadQueue.push(() => runWithRetry(0));
      this.pumpQueue();
    });
  }

  private getTintedMaterial(baseMat: THREE.Material, colorHex: number): THREE.Material {
    const key = `${baseMat.uuid}_${colorHex}`;
    const existing = this.tintedMaterialCache.get(key);
    if (existing) return existing;
    const cloned = baseMat.clone();
    if ('color' in cloned) {
      (cloned as THREE.MeshStandardMaterial).color.setHex(colorHex);
    }
    this.tintedMaterialCache.set(key, cloned);
    return cloned;
  }

  constructor() {
    this.loadingManager = new THREE.LoadingManager();
    this.dracoLoader = new DRACOLoader(this.loadingManager);
    try {
      this.dracoLoader.setDecoderPath('./draco/');
    } catch {
      this.dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    }

    this.gltfLoader = new GLTFLoader(this.loadingManager);
    this.gltfLoader.setDRACOLoader(this.dracoLoader);
    this.gltfLoader.setMeshoptDecoder(MeshoptDecoder);
    this.fbxLoader = new FBXLoader(this.loadingManager);

    // Core vehicle/character models are preloaded via preloadCoreAssets() at startup.
  }

  public warmStartupPool(): void {
    if (this.warmupStarted || typeof window === 'undefined') return;
    this.warmupStarted = true;
    void this.preloadCoreAssets();
  }

  public preloadCoreAssets(onProgress?: (pct: number, stageLabel: string) => void): Promise<void> {
    if (this.preloadPromise) return this.preloadPromise;
    this.warmupStarted = true;

    const run = async () => {
      const coreVehicleNames = [
        // Mansion garage & underground basement supercars (all 15 pads)
        'car_ferrari_supercar.glb',
        'car_luxury_concept.glb',
        'car_classic_coupe.glb',
        'suv_luxury_patrol.glb',
        'pf_wedge-coupe-80s-9f8b5e.glb',
        'pf_wheeled-city-coupe-5c381e.glb',
        'pf_rounded-1950s-sedan-and-3c5eb8.glb',
        'pf_family-crossover-suv-42027f.glb',
        'pf_boxy-sedan-70s-7d55f7.glb',
        'pf_amsterdam-black-taxi-4483ef.glb',
        'pf_berlin-ivory-taxi-8b5577.glb',
        // City traffic, police, emergency, buses, bikes & scooters
        'pf_police-cruiser-a2d25e.glb',
        'pf_police-patrol-car-1ad7b3.glb',
        'pf_camper-trailer-b2f706.glb',
        'pf_ambulance-van-29919a.glb',
        'pf_black-hire-minivan-7994f2.glb',
        'pf_boxy-delivery-van-a3ceae.glb',
        'pf_camper-van-8d10e2.glb',
        'pf_apron-passenger-bus-c46aef.glb',
        'pf_amsterdam-electric-city-bus-d3fa94.glb',
        'truck_heavy_delivery.glb',
        'milk_truck.glb',
        'pf_classic-italian-scooter-1960s-f41fe3.glb',
        'pf_delivery-moped-1aa2ce.glb',
        'pf_hover-scooter-c9d027.glb',
        'pf_parked-electric-moped-eeb1e5.glb',
        'pf_touring-motorcycle-3b1ad3.glb',
        'pf_motorcycle-and-sidecar-7d39b8.glb',
        'pf_manila-motorcycle-tricycle-b241d1.glb',
        'pf_city-bicycle-5b67d1.glb',
        'pf_flower-bicycle-284d0e.glb',
        'pf_food-delivery-bicycle-d5761f.glb',
        'pf_kid-s-bmx-bike-cec43e.glb',
        'pf_amsterdam-bakfiets-cargo-bike-2e7a88.glb',
        'helicopter_executive.glb',
        'helicopter_quad_rotor.glb',
        'pf_air-ambulance-helicopter-ed9acc.glb',
      ];

      const vehicleSpecs = coreVehicleNames
        .map((name) => ALL_VEHICLE_SPECS.find((s) => s.fileName === name))
        .filter((s): s is VehicleAssetSpec => Boolean(s));

      const tasks: Array<{ label: string; run: () => Promise<unknown> }> = [
        ...HUMAN_MODEL_SPECS.map((spec) => ({
          label: `Loading Character Rig · ${spec.displayName}`,
          run: () => this.loadHumanModel(spec).catch(() => null),
        })),
        ...vehicleSpecs.map((spec) => ({
          label: `Loading Vehicle Mesh · ${spec.displayName}`,
          run: () => this.loadVehicleModel(spec).catch(() => null),
        })),
      ];

      const total = Math.max(1, tasks.length);
      let completed = 0;
      const BATCH_SIZE = 6;
      this.setBootMode(true);
      try {
        for (let i = 0; i < tasks.length; i += BATCH_SIZE) {
          const wave = tasks.slice(i, i + BATCH_SIZE);
          onProgress?.(Math.round((completed / total) * 100), wave[0].label);
          await Promise.allSettled(
            wave.map((t) =>
              t.run().finally(() => {
                completed++;
                onProgress?.(Math.round((completed / total) * 100), t.label);
              }),
            ),
          );
        }
      } finally {
        this.setBootMode(false);
      }
      onProgress?.(100, 'All 3D Vehicle & Character Models Ready');
    };

    this.preloadPromise = run();
    return this.preloadPromise;
  }

  private loadFbxClips(): Promise<THREE.AnimationClip[]> {
    if (this.fbxLoaded) return Promise.resolve(this.sharedFBXClips);
    if (this.fbxPromise) return this.fbxPromise;

    this.fbxPromise = new Promise((resolve) => {
      const fbxFiles = ['Walk With Rifle.fbx', 'Run Backwards.fbx', 'Standing Walk Back.fbx'];
      const clips: THREE.AnimationClip[] = [];
      let pending = fbxFiles.length;

      // Temporarily mute noisy FBX texture warnings during clip extraction
      const origWarn = console.warn;
      console.warn = (...args: unknown[]) => {
        const str = String(args[0] || '');
        if (str.includes('FBXLoader') && (str.includes('texture') || str.includes('Material'))) return;
        origWarn.apply(console, args);
      };

      for (const f of fbxFiles) {
        this.fbxLoader.load(
          `./assets/characters/${encodeURIComponent(f)}`,
          (fbx) => {
            if (fbx.animations && fbx.animations.length > 0) {
              for (const c of fbx.animations) {
                const cleanName = f.replace('.fbx', '').toLowerCase();
                c.name = cleanName;
                clips.push(c);
              }
            }
            pending--;
            if (pending <= 0) {
              console.warn = origWarn;
              this.sharedFBXClips = clips;
              this.fbxLoaded = true;
              resolve(clips);
            }
          },
          undefined,
          () => {
            pending--;
            if (pending <= 0) {
              console.warn = origWarn;
              this.sharedFBXClips = clips;
              this.fbxLoaded = true;
              resolve(clips);
            }
          },
        );
      }
    });

    return this.fbxPromise;
  }

  public loadHumanModel(
    spec: HumanModelAssetSpec,
    allowFallback = true,
  ): Promise<{ group: THREE.Group; clips: THREE.AnimationClip[]; normScale: number; normOffset: THREE.Vector3 }> {
    const cached = this.humanPrototypes.get(spec.id);
    if (cached) return Promise.resolve(cached);

    const pending = this.humanPromises.get(spec.id);
    if (pending) return pending;

    const prom = this.enqueueLoad<GLTF>(spec.url, (resolve, reject) => {
      this.gltfLoader.load(spec.url, resolve, undefined, reject);
    })
      .then((gltf) => {
        const root = gltf.scene;
        root.name = `human_proto_${spec.id}`;

        // Compute Box3 ONCE on the loaded prototype (normalize to 1.72m tall, feet flush at y = 0, centered X/Z)
        root.scale.setScalar(1);
        root.position.set(0, 0, 0);
        root.updateMatrixWorld(true);
        const rawBox = new THREE.Box3().setFromObject(root);
        const rawHeight = rawBox.max.y - rawBox.min.y;
        const normScale = Number.isFinite(rawHeight) && rawHeight > 0.001 ? 1.72 / rawHeight : 1;

        root.scale.setScalar(normScale);
        root.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(root);
        const normOffset = new THREE.Vector3(0, 0, 0);
        if (Number.isFinite(scaledBox.min.y) && Number.isFinite(scaledBox.max.y)) {
          normOffset.set(
            -(scaledBox.min.x + scaledBox.max.x) * 0.5,
            -scaledBox.min.y,
            -(scaledBox.min.z + scaledBox.max.z) * 0.5,
          );
        }
        // Reset prototype transform so clones apply cached normScale/normOffset cleanly without double-scaling
        root.scale.setScalar(1);
        root.position.set(0, 0, 0);
        root.updateMatrixWorld(true);

        // Downgrade MeshPhysicalMaterial -> lightweight MeshStandardMaterial & downscale 2K/4K textures to <=512px
        this.downgradeModelMaterialsAndTextures(root, true);

        const clips = [...gltf.animations];
        const proto = { group: root, clips, spec, normScale, normOffset };
        this.humanPrototypes.set(spec.id, proto);
        return proto;
      })
      .catch((err) => {
        this.humanPromises.delete(spec.id);
        console.warn(`[ModelAssetCache] Failed to load human model ${spec.url}:`, err);
        if (allowFallback && spec.id !== 'soldier') {
          const fallbackCached = this.humanPrototypes.get('soldier');
          if (fallbackCached) return fallbackCached;
          // Single non-recursive hop only so mutual fallback deadlocks can never occur
          return this.loadHumanModel(HUMAN_MODEL_SPECS[0], false);
        }
        throw err;
      });

    this.humanPromises.set(spec.id, prom);
    return prom;
  }

  public loadVehicleModel(
    spec: VehicleAssetSpec,
    allowFallback = true,
  ): Promise<THREE.Group> {
    const cached = this.vehiclePrototypes.get(spec.fileName);
    if (cached) return Promise.resolve(cached.group);

    const pending = this.vehiclePromises.get(spec.fileName);
    if (pending) return pending;

    const prom = this.enqueueLoad<GLTF>(spec.url, (resolve, reject) => {
      this.gltfLoader.load(spec.url, resolve, undefined, reject);
    })
      .then((gltf) => {
        const sceneRoot = gltf.scene;

        // Strip studio fabric drapes, helper cameras, ground planes, and extra lights before Box3 normalization
        const stripNodes: THREE.Object3D[] = [];
        sceneRoot.traverse((obj) => {
          const lname = (obj.name || '').toLowerCase();
          if (
            obj !== sceneRoot &&
            (lname === 'fabric' ||
              lname.includes('backdrop') ||
              lname.includes('studio') ||
              lname.startsWith('camera') ||
              lname === 'plane' ||
              lname === 'floor' ||
              lname.includes('ground') ||
              lname.includes('shadow') ||
              lname.startsWith('light') ||
              lname.includes('target'))
          ) {
            stripNodes.push(obj);
          }
        });
        for (const n of stripNodes) n.removeFromParent();

        // Wrap normalized child inside an identity outer prototype group so clone() inherits rotation+scale+offset cleanly
        const wrapper = new THREE.Group();
        wrapper.name = `vehicle_proto_${spec.fileName}`;
        wrapper.add(sceneRoot);

        // Normalize model orientation so +Z = Front Hood, +Y = Up, +X = Left
        if (spec.fileName === 'car_luxury_concept.glb') {
          // Test X candidates [0, -PI/2, PI/2] and pick whichever places roof lowest (smallest size.y / max(size.x, size.z))
          let bestRx = 0;
          let bestScore = Infinity;
          for (const candRx of [0, -Math.PI / 2, Math.PI / 2]) {
            sceneRoot.rotation.set(candRx, 0, 0);
            wrapper.updateMatrixWorld(true);
            const cSize = new THREE.Box3().setFromObject(wrapper).getSize(new THREE.Vector3());
            const flatHoriz = Math.max(1e-5, cSize.x, cSize.z);
            const score = cSize.y / flatHoriz;
            if (score < bestScore) {
              bestScore = score;
              bestRx = candRx;
            }
          }
          sceneRoot.rotation.set(bestRx, 0, 0);
          wrapper.updateMatrixWorld(true);
          const orientedSize = new THREE.Box3().setFromObject(wrapper).getSize(new THREE.Vector3());
          if (orientedSize.x > orientedSize.z * 1.05) {
            sceneRoot.rotateY(Math.PI / 2);
          }
        } else if (spec.fileName === 'car_ferrari_supercar.glb') {
          sceneRoot.rotation.set(0, Math.PI, 0);
        } else if (spec.fileName === 'car_classic_coupe.glb') {
          sceneRoot.rotation.set(0, Math.PI, 0);
        } else if (spec.fileName === 'truck_heavy_delivery.glb') {
          sceneRoot.rotation.set(0, Math.PI, 0);
        }

        wrapper.updateMatrixWorld(true);

        let box = new THREE.Box3().setFromObject(wrapper);
        let size = box.getSize(new THREE.Vector3());

        // Guard against any Z-up or side-facing car GLB (including newly added packs)
        if (spec.physicsClass === 'car') {
          const longestHoriz = Math.max(1e-5, size.x, size.z);
          if (size.y > longestHoriz * 0.72) {
            let bestRx = sceneRoot.rotation.x;
            let bestRatio = size.y / longestHoriz;
            for (const candRx of [0, -Math.PI / 2, Math.PI / 2]) {
              sceneRoot.rotation.set(candRx, sceneRoot.rotation.y, 0);
              wrapper.updateMatrixWorld(true);
              const sCand = new THREE.Box3().setFromObject(wrapper).getSize(new THREE.Vector3());
              const ratio = sCand.y / Math.max(1e-5, sCand.x, sCand.z);
              if (ratio < bestRatio) {
                bestRatio = ratio;
                bestRx = candRx;
              }
            }
            sceneRoot.rotation.set(bestRx, sceneRoot.rotation.y, 0);
            wrapper.updateMatrixWorld(true);
            box = new THREE.Box3().setFromObject(wrapper);
            size = box.getSize(new THREE.Vector3());
          }
          if (size.x > size.z * 1.05) {
            sceneRoot.rotateY(Math.PI / 2);
            wrapper.updateMatrixWorld(true);
            box = new THREE.Box3().setFromObject(wrapper);
            size = box.getSize(new THREE.Vector3());
          }
        }

        // Remove the 0.1 floor so micro-scaled models (e.g. 0.0001 export scale = 0.0384m) normalize to full targetLength!
        const maxDim = Math.max(1e-5, size.x, size.z);
        const scale = spec.targetLength / maxDim;
        sceneRoot.scale.multiplyScalar(scale);
        wrapper.updateMatrixWorld(true);

        // Re-center X/Z and plant wheel bottoms strictly at y = 0
        const shiftedBox = new THREE.Box3().setFromObject(wrapper);
        if (Number.isFinite(shiftedBox.min.y) && Number.isFinite(shiftedBox.max.y)) {
          sceneRoot.position.y -= shiftedBox.min.y;
          sceneRoot.position.x -= (shiftedBox.min.x + shiftedBox.max.x) * 0.5;
          sceneRoot.position.z -= (shiftedBox.min.z + shiftedBox.max.z) * 0.5;
        }
        wrapper.updateMatrixWorld(true);

        // Downgrade MeshPhysicalMaterial -> lightweight MeshStandardMaterial & downscale 2K/4K textures to <=512px
        this.downgradeModelMaterialsAndTextures(wrapper);

        this.vehiclePrototypes.set(spec.fileName, { group: wrapper, spec });
        return wrapper;
      })
      .catch((err) => {
        this.vehiclePromises.delete(spec.fileName);
        console.warn(`[ModelAssetCache] Failed to load vehicle ${spec.url}:`, err);
        if (allowFallback) {
          // Prefer an already-cached same-class sibling first; otherwise perform at most ONE non-recursive hop
          const cachedSibling = ALL_VEHICLE_SPECS.find(
            (s) =>
              s.physicsClass === spec.physicsClass &&
              s.fileName !== spec.fileName &&
              this.vehiclePrototypes.has(s.fileName),
          );
          if (cachedSibling) {
            return this.vehiclePrototypes.get(cachedSibling.fileName)!.group;
          }
          const fallbackSpec = ALL_VEHICLE_SPECS.find(
            (s) =>
              s.physicsClass === spec.physicsClass &&
              s.fileName !== spec.fileName &&
              !s.fileName.includes('supercar') &&
              !this.vehiclePromises.has(s.fileName),
          );
          if (fallbackSpec) {
            return this.loadVehicleModel(fallbackSpec, false);
          }
        }
        throw err;
      });

    this.vehiclePromises.set(spec.fileName, prom);
    return prom;
  }

  public getVehicleSpecForKind(kind: VehicleKind, index = 0): VehicleAssetSpec {
    let pool: VehicleAssetSpec[] = [];
    switch (kind) {
      case 'scooter':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.physicsClass === 'scooter' || s.physicsClass === 'cycle');
        break;
      case 'motorbike':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.physicsClass === 'motorcycle');
        break;
      case 'audi':
      case 'mercedes':
      case 'bmw':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.fileName.includes('supercar') || s.fileName.includes('luxury') || s.fileName.includes('coupe'));
        break;
      case 'taxi':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.fileName.includes('taxi'));
        break;
      case 'police' as unknown as VehicleKind:
        pool = ALL_VEHICLE_SPECS.filter((s) => s.fileName.includes('police'));
        break;
      case 'suv':
      case 'army_jeep':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.fileName.includes('suv') || s.fileName.includes('patrol'));
        break;
      case 'bus':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.fileName.includes('bus') || s.fileName.includes('tram') || s.fileName.includes('train'));
        break;
      case 'van':
      case 'matador':
      case 'ambulance':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.fileName.includes('van') || s.fileName.includes('ambulance') || s.fileName.includes('minivan'));
        break;
      case 'dump_truck':
      case 'army_truck':
      case 'concrete_mixer':
      case 'jcb':
      case 'bulldozer':
      case 'road_roller':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.physicsClass === 'heavy');
        break;
      case 'helicopter':
        pool = ALL_VEHICLE_SPECS.filter((s) => s.fileName.includes('helicopter') || s.fileName.includes('quad'));
        break;
      case 'sedan':
      default:
        pool = ALL_VEHICLE_SPECS.filter((s) => s.physicsClass === 'car');
        break;
    }

    if (pool.length === 0) pool = ALL_VEHICLE_SPECS.filter((s) => s.physicsClass === 'car');
    return pool[Math.abs(index) % pool.length];
  }

  public cloneVehicleRigBySpec(
    spec: VehicleAssetSpec,
    colorOverride?: number,
  ): ClonedVehicleResult {
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    const wheels: THREE.Mesh[] = [];
    const frontWheelPivots: THREE.Group[] = [];
    const rotors: THREE.Group[] = [];
    let mainRotor: THREE.Group | undefined;
    let tailRotor: THREE.Group | undefined;

    // Emissive materials for headlights & dynamic brake lights
    const headlightMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffeaad,
      emissiveIntensity: 1.8,
      roughness: 0.1,
    });
    const brakeLightMat = new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xd9261c,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    });

    const resultObj: ClonedVehicleResult = {
      root,
      bodyPivot,
      wheels,
      frontWheelPivots,
      driverDoorPivot: undefined,
      rotors,
      mainRotor,
      tailRotor,
      headlightMat,
      brakeLightMat,
      spec,
      boundingRadius: spec.targetLength * 0.52,
    };

    const populateModel = (protoGroup: THREE.Group) => {
      // Remove temporary grounded procedural fallback body once real GLB attaches
      const prevFallback = bodyPivot.getObjectByName('procedural_vehicle_fallback');
      if (prevFallback) {
        bodyPivot.remove(prevFallback);
        wheels.length = 0;
        frontWheelPivots.length = 0;
      }

      // Clone identity wrapper (inherits normalized inner transform + orientation cleanly)
      const clone = protoGroup.clone(true);
      bodyPivot.add(clone);
      clone.updateMatrixWorld(true);

      const steerMeshes: THREE.Mesh[] = [];
      const seenSteerGroups = new Set<THREE.Group>();
      let foundDoorPivot: THREE.Group | undefined;

      clone.traverse((child) => {
        const name = (child.name || '').toLowerCase();
        if (
          !foundDoorPivot &&
          (name === 'door-fl' ||
            name === 'door_fl' ||
            name === 'door-l' ||
            name === 'bodydoorlcolor1')
        ) {
          if (child instanceof THREE.Group) {
            foundDoorPivot = child;
          } else if (child instanceof THREE.Mesh) {
            const dp = new THREE.Group();
            dp.position.copy(child.position);
            child.position.set(0, 0, 0);
            child.parent?.add(dp);
            dp.add(child);
            foundDoorPivot = dp;
          }
        }

        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          mesh.frustumCulled = true;
          if (name.includes('wheel') || name.includes('tire') || name.includes('tyre')) {
            wheels.push(mesh);
            mesh.getWorldPosition(_tmpVec3);
            const parentGroup = mesh.parent instanceof THREE.Group ? mesh.parent : null;
            const parentName = (parentGroup?.name || '').toLowerCase();
            if (parentName.includes('steer') && parentGroup) {
              if (!seenSteerGroups.has(parentGroup)) {
                seenSteerGroups.add(parentGroup);
                frontWheelPivots.push(parentGroup);
              }
            } else if (name.includes('front') || name.includes('steer') || name.includes('fl') || name.includes('fr') || _tmpVec3.z > 0.25) {
              steerMeshes.push(mesh);
            }
          }

          // Share cached tinted material instead of cloning materials per vehicle instance
          if (
            colorOverride !== undefined &&
            !Array.isArray(mesh.material) &&
            (name.includes('body') || name.includes('paint') || name.includes('chassis') || name.includes('car_') || name === 'toycar')
          ) {
            mesh.material = this.getTintedMaterial(mesh.material, colorOverride);
          }
        }

        if (name.includes('rotor') || name.includes('propeller') || name.includes('blade')) {
          if (child instanceof THREE.Group || child instanceof THREE.Mesh) {
            rotors.push(child as THREE.Group);
            if (name.includes('main') || name.includes('top')) mainRotor = child as THREE.Group;
            else if (name.includes('tail') || name.includes('back')) tailRotor = child as THREE.Group;
          }
        }
      });

      // Wrap loose front steer meshes in dedicated pivots AFTER traversal completes
      for (const mesh of steerMeshes) {
        if (!mesh.parent) continue;
        const pivot = new THREE.Group();
        pivot.position.copy(mesh.position);
        mesh.position.set(0, 0, 0);
        mesh.parent.add(pivot);
        pivot.add(mesh);
        frontWheelPivots.push(pivot);
      }

      if (!foundDoorPivot && spec.physicsClass === 'car') {
        const dp = new THREE.Group();
        dp.name = 'synth_driver_door_pivot';
        dp.position.set(0.92, 0.72, 0.42);
        bodyPivot.add(dp);
        foundDoorPivot = dp;
      }

      if (!mainRotor && rotors.length > 0) mainRotor = rotors[0];
      if (!tailRotor && rotors.length > 1) tailRotor = rotors[1];
      resultObj.driverDoorPivot = foundDoorPivot;
      resultObj.mainRotor = mainRotor;
      resultObj.tailRotor = tailRotor;
    };

    const cached = this.vehiclePrototypes.get(spec.fileName);
    if (cached) {
      populateModel(cached.group);
    } else {
      // Immediately populate a visible, grounded chassis fallback so no vehicle spawns invisible
      const fallback = this.buildFallbackVehicleBody(
        spec,
        colorOverride,
        headlightMat,
        brakeLightMat,
        wheels,
        frontWheelPivots,
      );
      bodyPivot.add(fallback);

      void this.loadVehicleModel(spec)
        .then((proto) => {
          this.pendingSwapQueue.push({ kind: 'vehicle', task: () => populateModel(proto) });
        })
        .catch(() => {});
    }

    return resultObj;
  }

  public cloneVehicleRigByFileName(
    fileName: string,
    colorOverride?: number,
  ): ClonedVehicleResult {
    const spec = ALL_VEHICLE_SPECS.find((s) => s.fileName === fileName) ?? ALL_VEHICLE_SPECS[0];
    return this.cloneVehicleRigBySpec(spec, colorOverride);
  }

  public cloneVehicleRig(
    kind: VehicleKind,
    colorOverride?: number,
    varietyIndex = 0,
  ): ClonedVehicleResult {
    const spec = this.getVehicleSpecForKind(kind, varietyIndex);
    return this.cloneVehicleRigBySpec(spec, colorOverride);
  }

  public cloneHumanCharacter(
    options: {
      seedIndex?: number;
      isPlayer?: boolean;
      isSoldier?: boolean;
      coatColor?: number;
      capColor?: number;
      pantColor?: number;
      bmiIndex?: number; // 0..4 (Slim, Athletic, Average, Stocky, Heavy)
      ageGroup?: 'teen' | 'young' | 'middle' | 'senior';
      heightScale?: number;
      onAttach?: (res: ClonedHumanResult) => void;
    } = {},
  ): ClonedHumanResult {
    const root = new THREE.Group();
    root.name = 'real_3d_human';
    // Ensure parent group scale is strictly 1 so the normalized clone is never double-scaled
    root.scale.setScalar(1);

    // Pick appropriate base model spec
    const idx = options.seedIndex ?? Math.floor(Math.random() * 100);
    let chosenSpec = HUMAN_MODEL_SPECS[0];
    if (options.isSoldier) {
      chosenSpec = HUMAN_MODEL_SPECS[0];
    } else if (options.isPlayer) {
      chosenSpec = HUMAN_MODEL_SPECS[2]; // XBot / Sporty outfit for player
    } else {
      chosenSpec = HUMAN_MODEL_SPECS[idx % HUMAN_MODEL_SPECS.length];
    }

    // Dummy pivots until model is populated
    let head: THREE.Object3D = new THREE.Object3D();
    let jaw: THREE.Object3D | undefined;
    let leftLeg: THREE.Object3D = new THREE.Object3D();
    let rightLeg: THREE.Object3D = new THREE.Object3D();
    let leftArm: THREE.Object3D = new THREE.Object3D();
    let rightArm: THREE.Object3D = new THREE.Object3D();
    let leftForearm: THREE.Object3D | undefined;
    let rightForearm: THREE.Object3D | undefined;
    let mouth: THREE.Object3D | undefined;
    const rightHandSocket = new THREE.Group();

    const mixer = new THREE.AnimationMixer(root);
    const actions = new Map<string, THREE.AnimationAction>();

    const playClip = (name: string, fadeSec = 0.25) => {
      const target = actions.get(name.toLowerCase());
      if (!target) return;
      target.reset().fadeIn(fadeSec).play();
    };

    let currentActionName = 'idle';
    let talkTimer = 0;
    let procPhase = 0;
    let hasAttachedModel = false;
    let hasEmbeddedWalk = false;

    const boneRestQ: Partial<Record<HumanLimbName, THREE.Quaternion>> = {};
    const charToLocalQ: Partial<Record<HumanLimbName, THREE.Quaternion>> = {};

    const getBoneForLimb = (limb: HumanLimbName): THREE.Object3D | undefined => {
      switch (limb) {
        case 'head':
          return head;
        case 'leftArm':
          return leftArm;
        case 'rightArm':
          return rightArm;
        case 'leftForearm':
          return leftForearm;
        case 'rightForearm':
          return rightForearm;
        case 'leftLeg':
          return leftLeg;
        case 'rightLeg':
          return rightLeg;
      }
    };

    const setCharLimbPose = (limb: HumanLimbName, rx: number, ry: number, rz: number) => {
      const bone = getBoneForLimb(limb);
      if (!bone) return;
      const rq = boneRestQ[limb];
      const clq = charToLocalQ[limb];
      if (!hasAttachedModel || !rq || !clq) {
        bone.rotation.set(rx, ry, rz);
        return;
      }
      _tmpEuler.set(rx, ry, rz, 'XYZ');
      _tmpQuatA.setFromEuler(_tmpEuler); // desired delta in character space
      // Convert delta into bone's parent frame: localDelta = clq * qChar * clq^-1
      _tmpQuatB.copy(clq).multiply(_tmpQuatA);
      _tmpQuatC.copy(clq).invert();
      _tmpQuatB.multiply(_tmpQuatC);
      bone.quaternion.copy(_tmpQuatB).multiply(rq);
    };

    const update = (dt: number, speed = 0, isTalking = false, skipLimbProcedural = false) => {
      mixer.update(dt);

      // Drive Walk/Run/Idle states via AnimationMixer when embedded clips exist
      let nextAction = 'idle';
      if (speed > 4.2) nextAction = 'run';
      else if (speed > 0.15) nextAction = 'walk';

      if (nextAction !== currentActionName) {
        const cur = actions.get(currentActionName);
        const next = actions.get(nextAction);
        if (next) {
          next.reset().fadeIn(0.2).play();
          if (cur && cur !== next) cur.fadeOut(0.2);
          currentActionName = nextAction;
        }
      }

      // Clean procedural fallback animation in true character space for GLB avatars without walk/run clips
      if (hasAttachedModel && !hasEmbeddedWalk && !skipLimbProcedural) {
        const isMoving = speed > 0.15;
        const isRun = speed > 4.2;
        if (isMoving) {
          procPhase += dt * (isRun ? 13.5 : 8.5);
          const amp = isRun ? 0.65 : 0.44;
          const swing = Math.sin(procPhase) * amp;
          setCharLimbPose('leftLeg', swing, 0, 0);
          setCharLimbPose('rightLeg', -swing, 0, 0);
          setCharLimbPose('leftArm', -swing * 0.72, 0, 0);
          setCharLimbPose('rightArm', swing * 0.72, 0, 0);
          setCharLimbPose('leftForearm', -(isRun ? 0.72 : 0.22 + Math.max(0, -swing) * 0.28), 0, 0);
          setCharLimbPose('rightForearm', -(isRun ? 0.72 : 0.22 + Math.max(0, swing) * 0.28), 0, 0);
        } else {
          // Relaxed natural idle: arms hanging down at sides with gentle breathing sway
          procPhase += dt * 1.9;
          const breath = Math.sin(procPhase) * 0.025;
          setCharLimbPose('leftLeg', 0, 0, 0);
          setCharLimbPose('rightLeg', 0, 0, 0);
          setCharLimbPose('leftArm', breath, 0, 0);
          setCharLimbPose('rightArm', -breath, 0, 0);
          setCharLimbPose('leftForearm', -0.08, 0, 0);
          setCharLimbPose('rightForearm', -0.08, 0, 0);
        }
      }

      // Talking Lip/Jaw sync: oscillate jaw bone in speech cadence
      if (isTalking && jaw) {
        talkTimer += dt * 18;
        jaw.rotation.x = Math.sin(talkTimer) * 0.14 + 0.05;
      } else if (jaw) {
        jaw.rotation.x = THREE.MathUtils.damp(jaw.rotation.x, 0, 10, dt);
      }
    };

    const result: ClonedHumanResult = {
      root,
      head,
      jaw,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      leftForearm,
      rightForearm,
      rightHandSocket,
      mouth,
      mixer,
      actions,
      usesGlbRig: false,
      hasVisibleMesh: false,
      setCharLimbPose,
      playClip,
      update,
    };

    const attachModel = (
      protoGroup: THREE.Group,
      clips: THREE.AnimationClip[],
      normScale: number,
      normOffset: THREE.Vector3,
    ) => {
      let clone: THREE.Group;
      try {
        // Use SkeletonUtils.clone to share BufferGeometry across crowd humans
        clone = SkeletonUtils.clone(protoGroup) as THREE.Group;
      } catch (err) {
        console.warn('[ModelAssetCache] SkeletonUtils.clone failed, using clone(true):', err);
        clone = protoGroup.clone(true);
      }

      // Apply cached prototype normalization (1.72m height, feet flush at y = 0, centered X/Z)
      clone.scale.setScalar(normScale);
      clone.position.copy(normOffset);
      clone.updateMatrixWorld(true);

      // Keep parent root scale 1 so clone.scale is never double-scaled
      root.scale.setScalar(1);
      root.add(clone);

      let rightHandBone: THREE.Object3D | null = null;
      const spineBones: THREE.Object3D[] = [];
      let neckBone: THREE.Object3D | null = null;

      clone.traverse((obj) => {
        const name = obj.name.toLowerCase();
        if (name.includes('head') && !name.includes('top')) head = obj;
        if (name.includes('neck') && !name.includes('top')) neckBone = obj;
        if (name.includes('spine') && !name.includes('end')) spineBones.push(obj);
        if (name.includes('jaw') || name.includes('mouth')) jaw = obj;
        if (name.includes('left') && (name.includes('leg') || name.includes('thigh') || name.includes('upleg'))) leftLeg = obj;
        if (name.includes('right') && (name.includes('leg') || name.includes('thigh') || name.includes('upleg'))) rightLeg = obj;
        if (name.includes('left') && name.includes('arm') && !name.includes('fore')) leftArm = obj;
        if (name.includes('right') && name.includes('arm') && !name.includes('fore')) rightArm = obj;
        if (name.includes('left') && (name.includes('forearm') || name.includes('elbow'))) leftForearm = obj;
        if (name.includes('right') && (name.includes('forearm') || name.includes('elbow'))) rightForearm = obj;
        if (
          !rightHandBone &&
          (name === 'mixamorigrighthand' ||
            name.includes('righthand') ||
            name.includes('right_hand') ||
            name.includes('hand_r') ||
            (name.includes('right') &&
              name.includes('hand') &&
              !name.includes('thumb') &&
              !name.includes('index') &&
              !name.includes('middle') &&
              !name.includes('ring') &&
              !name.includes('pinky')))
        ) {
          rightHandBone = obj;
        }
      });

      const attachTarget: THREE.Object3D = rightHandBone ?? clone;
      attachTarget.updateMatrixWorld(true);
      attachTarget.getWorldScale(_tmpVec3);
      if (_tmpVec3.x > 0.001 && _tmpVec3.y > 0.001 && _tmpVec3.z > 0.001) {
        rightHandSocket.scale.set(1 / _tmpVec3.x, 1 / _tmpVec3.y, 1 / _tmpVec3.z);
      }
      attachTarget.add(rightHandSocket);

      mouth = jaw;
      result.head = head;
      result.jaw = jaw;
      result.leftLeg = leftLeg;
      result.rightLeg = rightLeg;
      result.leftArm = leftArm;
      result.rightArm = rightArm;
      result.leftForearm = leftForearm;
      result.rightForearm = rightForearm;
      result.mouth = mouth;

      for (const clip of clips) {
        const act = mixer.clipAction(clip, clone);
        actions.set(clip.name.toLowerCase(), act);
      }
      hasEmbeddedWalk = actions.has('walk') || actions.has('run') || actions.has('walking') || actions.has('running');
      hasAttachedModel = true;
      result.usesGlbRig = true;

      // Measure true character-space bone vectors: straighten hunched ReadyPlayerMe spines/necks & drop T-pose arms!
      root.updateMatrixWorld(true);
      root.getWorldQuaternion(_tmpQuatA);
      const rootInvQ = _tmpQuatD.copy(_tmpQuatA).invert();

      const straightenTorsoBone = (bone: THREE.Object3D | null, targetChild?: THREE.Object3D) => {
        if (!bone || !bone.parent || bone === clone) return;
        const child = targetChild ?? bone.children.find((c) => !c.name.toLowerCase().includes('shoulder')) ?? bone.children[0];
        if (!child) return;
        bone.updateMatrixWorld(true);
        bone.getWorldPosition(_tmpVec3);
        child.getWorldPosition(_tmpVec3B);
        _tmpVec3B.sub(_tmpVec3).applyQuaternion(rootInvQ);
        if (_tmpVec3B.lengthSq() < 1e-5) return;
        _tmpVec3B.normalize();
        // If spine/neck leans forward significantly (+Z), gently align upright
        if (_tmpVec3B.y > 0.15 && Math.abs(_tmpVec3B.z) > 0.16 * _tmpVec3B.y) {
          _tmpVec3.set(_tmpVec3B.x * 0.25, 0.99, _tmpVec3B.z * 0.18).normalize();
          _tmpQuatB.setFromUnitVectors(_tmpVec3B, _tmpVec3);
          bone.parent.getWorldQuaternion(_tmpQuatC);
          _tmpQuatC.invert().multiply(_tmpQuatA);
          const localDelta = _tmpQuatC.clone().multiply(_tmpQuatB).multiply(_tmpQuatC.clone().invert());
          bone.quaternion.premultiply(localDelta);
          bone.updateMatrixWorld(true);
        }
      };

      const dropUpperArmToSide = (armBone: THREE.Object3D, childBone?: THREE.Object3D) => {
        const targetChild = childBone ?? armBone.children[0];
        if (!targetChild || armBone === clone || !armBone.parent) return;
        armBone.updateMatrixWorld(true);
        armBone.getWorldPosition(_tmpVec3);
        targetChild.getWorldPosition(_tmpVec3B);
        _tmpVec3B.sub(_tmpVec3).applyQuaternion(rootInvQ);
        if (_tmpVec3B.lengthSq() < 1e-5) return;
        _tmpVec3B.normalize();
        // If upper arm isn't already pointing downward along the torso (y <= -0.82), rotate it down to side!
        if (_tmpVec3B.y > -0.82) {
          const xSign = _tmpVec3B.x >= 0 ? 1 : -1;
          _tmpVec3.set(xSign * 0.14, -0.99, 0.02).normalize();
          _tmpQuatB.setFromUnitVectors(_tmpVec3B, _tmpVec3); // character-space delta
          armBone.parent.getWorldQuaternion(_tmpQuatC);
          _tmpQuatC.invert().multiply(_tmpQuatA); // charToLocal = parentWorldQ^-1 * rootWorldQ
          const localDelta = _tmpQuatC.clone().multiply(_tmpQuatB).multiply(_tmpQuatC.clone().invert());
          armBone.quaternion.premultiply(localDelta);
          armBone.updateMatrixWorld(true);
        }
      };

      if (!hasEmbeddedWalk) {
        for (const sb of spineBones) {
          straightenTorsoBone(sb);
        }
        straightenTorsoBone(neckBone, head !== clone ? head : undefined);
        dropUpperArmToSide(leftArm, leftForearm);
        dropUpperArmToSide(rightArm, rightForearm);
      }

      // Snapshot true rest quaternions & char->local frame conversions AFTER torso straighten & arm drop
      root.updateMatrixWorld(true);
      const limbs: HumanLimbName[] = ['head', 'leftArm', 'rightArm', 'leftForearm', 'rightForearm', 'leftLeg', 'rightLeg'];
      for (const limb of limbs) {
        const bone = getBoneForLimb(limb);
        if (!bone || !bone.parent) continue;
        boneRestQ[limb] = bone.quaternion.clone();
        bone.parent.getWorldQuaternion(_tmpQuatC);
        charToLocalQ[limb] = _tmpQuatC.clone().invert().multiply(_tmpQuatA);
      }

      const initialAct =
        actions.get(currentActionName) ??
        actions.get('idle') ??
        actions.get('standing') ??
        actions.values().next().value;
      if (initialAct && hasEmbeddedWalk) {
        initialAct.play();
      }

      // Prevent SkinnedMesh frustum-culling disappearance + strip shadows across clones
      let visibleMeshCount = 0;
      clone.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          mesh.frustumCulled = false;
          mesh.castShadow = false;
          mesh.receiveShadow = false;
          visibleMeshCount++;
          if (!Array.isArray(mesh.material)) {
            const stdMat = mesh.material as THREE.MeshStandardMaterial;
            // NEVER tint UV-mapped meshes (skin/clothes baked textures get corrupted into blotches!)
            if (!stdMat.map) {
              const lname = mesh.name.toLowerCase();
              if (options.coatColor !== undefined && (lname.includes('top') || lname.includes('coat') || lname.includes('body'))) {
                mesh.material = this.getTintedMaterial(mesh.material, options.coatColor);
              } else if (options.pantColor !== undefined && (lname.includes('bottom') || lname.includes('pant') || lname.includes('leg'))) {
                mesh.material = this.getTintedMaterial(mesh.material, options.pantColor);
              }
            }
          }
        }
      });
      result.hasVisibleMesh = visibleMeshCount > 0;

      if (options.onAttach) {
        try {
          options.onAttach(result);
        } catch {
          // ignore pose callback errors
        }
      }
    };

    const cached = this.humanPrototypes.get(chosenSpec.id);
    if (cached) {
      attachModel(cached.group, cached.clips, cached.normScale, cached.normOffset);
    } else {
      void this.loadHumanModel(chosenSpec)
        .then((proto) => {
          if (options.isPlayer) {
            attachModel(proto.group, proto.clips, proto.normScale, proto.normOffset);
          } else {
            this.pendingSwapQueue.push({
              kind: 'human',
              task: () => attachModel(proto.group, proto.clips, proto.normScale, proto.normOffset),
            });
          }
        })
        .catch(() => {});
    }

    return result;
  }

  private rawModelCache = new Map<string, Promise<THREE.Group>>();

  /**
   * Loads & caches a generic decorative GLB pack (e.g. oak_forest_-_256_trees_pack_low-poly.glb)
   * once, downgrading heavy materials/textures automatically so draw calls & FPS stay crisp.
   */
  public loadCachedGlbGroup(url: string): Promise<THREE.Group> {
    const existing = this.rawModelCache.get(url);
    if (existing) return existing;
    const prom = this.enqueueLoad<GLTF>(url, (resolve, reject) => {
      this.gltfLoader.load(url, resolve, undefined, reject);
    }).then((gltf) => {
      const root = gltf.scene;
      this.downgradeModelMaterialsAndTextures(root);
      return root;
    });
    this.rawModelCache.set(url, prom);
    return prom;
  }
}

export const modelAssetCache = new ModelAssetCacheManager();
