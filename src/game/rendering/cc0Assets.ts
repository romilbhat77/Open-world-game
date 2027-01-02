import * as THREE from 'three';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export interface Cc0AssetBundle {
  envTarget: THREE.WebGLRenderTarget | null;
  brickDiff: THREE.Texture | null;
  brickNor: THREE.Texture | null;
  brickRough: THREE.Texture | null;
  dirtDiff: THREE.Texture | null;
  dirtNor: THREE.Texture | null;
  pavingDiff: THREE.Texture | null;
  pavingNor: THREE.Texture | null;
  pavingRough: THREE.Texture | null;
  barkNor: THREE.Texture | null;
  dispose: () => void;
}

/**
 * Streams verified CC0 Poly Haven HDRI and PBR texture maps served locally
 * from ./assets/cc0/ (downloaded from Poly Haven under CC0 1.0 Universal license).
 * Gracefully falls back if a file fails to load so the game never blocks or errors.
 */
export async function loadPolyHavenCc0Assets(
  renderer: THREE.WebGLRenderer,
  pmremGenerator: THREE.PMREMGenerator,
  scene: THREE.Scene,
  onEnvReady?: (envTex: THREE.Texture) => void,
  isCancelled?: () => boolean,
): Promise<Cc0AssetBundle> {
  const maxAniso = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  const texLoader = new THREE.TextureLoader();
  const rgbeLoader = new RGBELoader();

  const bundle: Cc0AssetBundle = {
    envTarget: null,
    brickDiff: null,
    brickNor: null,
    brickRough: null,
    dirtDiff: null,
    dirtNor: null,
    pavingDiff: null,
    pavingNor: null,
    pavingRough: null,
    barkNor: null,
    dispose: () => {
      bundle.envTarget?.dispose();
      bundle.brickDiff?.dispose();
      bundle.brickNor?.dispose();
      bundle.brickRough?.dispose();
      bundle.dirtDiff?.dispose();
      bundle.dirtNor?.dispose();
      bundle.pavingDiff?.dispose();
      bundle.pavingNor?.dispose();
      bundle.pavingRough?.dispose();
      bundle.barkNor?.dispose();
    },
  };

  const configure = (tex: THREE.Texture, isColor: boolean, repeatX: number, repeatY: number): THREE.Texture => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    tex.needsUpdate = true;
    return tex;
  };

  const loadTex = (url: string, isColor: boolean, rx: number, ry: number): Promise<THREE.Texture | null> =>
    new Promise((resolve) => {
      texLoader.load(
        url,
        (t) => resolve(configure(t, isColor, rx, ry)),
        undefined,
        () => resolve(null),
      );
    });

  // Load real CC0 Poly Haven HDRI for physically-based sky & metal reflections
  const loadHdr = () =>
    new Promise<THREE.WebGLRenderTarget | null>((resolve) => {
      rgbeLoader.load(
        './assets/cc0/sky_1k.hdr',
        (hdrTex) => {
          try {
            hdrTex.mapping = THREE.EquirectangularReflectionMapping;
            const rt = pmremGenerator.fromEquirectangular(hdrTex);
            hdrTex.dispose();
            bundle.envTarget = rt;
            scene.environment = rt.texture;
            onEnvReady?.(rt.texture);
            resolve(rt);
          } catch {
            hdrTex.dispose();
            resolve(null);
          }
        },
        undefined,
        () => resolve(null),
      );
    });

  // Gently pace CC0 streaming after initial paint so reloads never burst preview proxy rate limits
  const pause = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
  const waitAndCheck = async (ms: number): Promise<boolean> => {
    await pause(ms);
    return Boolean(isCancelled?.());
  };

  if (await waitAndCheck(2800)) return bundle;
  await loadHdr();
  if (await waitAndCheck(700)) return bundle;
  bundle.brickDiff = await loadTex('./assets/cc0/red_brick_diff_1k.jpg', true, 2, 2);
  if (await waitAndCheck(700)) return bundle;
  bundle.brickNor = await loadTex('./assets/cc0/red_brick_nor_1k.jpg', false, 2, 2);
  if (await waitAndCheck(700)) return bundle;
  bundle.brickRough = await loadTex('./assets/cc0/red_brick_rough_1k.jpg', false, 2, 2);
  if (await waitAndCheck(700)) return bundle;
  bundle.dirtDiff = await loadTex('./assets/cc0/dirt_diff_1k.jpg', true, 8, 8);
  if (await waitAndCheck(700)) return bundle;
  bundle.dirtNor = await loadTex('./assets/cc0/dirt_nor_1k.jpg', false, 8, 8);
  if (await waitAndCheck(700)) return bundle;
  bundle.pavingDiff = await loadTex('./assets/cc0/paving_stones_diff_1k.jpg', true, 14, 1.8);
  if (await waitAndCheck(700)) return bundle;
  bundle.pavingNor = await loadTex('./assets/cc0/paving_stones_nor_1k.jpg', false, 14, 1.8);
  if (await waitAndCheck(700)) return bundle;
  bundle.pavingRough = await loadTex('./assets/cc0/paving_stones_rough_1k.jpg', false, 14, 1.8);
  if (await waitAndCheck(700)) return bundle;
  bundle.barkNor = await loadTex('./assets/cc0/tree_bark_nor_1k.jpg', false, 2, 3);

  return bundle;
}

export interface MixamoCharacterInstance {
  scene: THREE.Group;
  mixer: THREE.AnimationMixer;
  actions: Map<string, THREE.AnimationAction>;
  playClip: (name: string, fadeSec?: number) => void;
  update: (dt: number) => void;
  dispose: () => void;
}

const sharedGltfLoader = new GLTFLoader();

/**
 * Mixamo-compatible GLTF/GLB skeletal character loader.
 * Drop any Mixamo-exported animated character .glb (converted from FBX via Blender)
 * into /public/assets/characters/ and wire it directly into Unruled actors.
 */
export function loadMixamoCompatibleGltf(url: string, targetHeightM = 1.72): Promise<MixamoCharacterInstance> {
  return new Promise((resolve, reject) => {
    sharedGltfLoader.load(
      url,
      (gltf: GLTF) => {
        const root = gltf.scene;
        const box = new THREE.Box3().setFromObject(root);
        const size = box.getSize(new THREE.Vector3());
        if (size.y > 0.01) {
          root.scale.setScalar(targetHeightM / size.y);
          root.updateMatrixWorld(true);
          const shifted = new THREE.Box3().setFromObject(root);
          root.position.y -= shifted.min.y;
        }
        root.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = child as THREE.Mesh;
            m.castShadow = false;
            m.receiveShadow = false;
            const mat = m.material as THREE.MeshStandardMaterial | undefined;
            if (mat && 'envMapIntensity' in mat) {
              mat.envMapIntensity = 0.85;
            }
          }
        });

        const mixer = new THREE.AnimationMixer(root);
        const actions = new Map<string, THREE.AnimationAction>();
        for (const clip of gltf.animations) {
          actions.set(clip.name.toLowerCase(), mixer.clipAction(clip));
        }

        let currentAction: THREE.AnimationAction | null = null;
        const playClip = (name: string, fadeSec = 0.25) => {
          const next = actions.get(name.toLowerCase());
          if (!next || next === currentAction) return;
          next.reset().fadeIn(fadeSec).play();
          if (currentAction) currentAction.fadeOut(fadeSec);
          currentAction = next;
        };

        const firstClip = gltf.animations[0];
        if (firstClip) playClip(firstClip.name, 0);

        resolve({
          scene: root,
          mixer,
          actions,
          playClip,
          update: (dt: number) => mixer.update(dt),
          dispose: () => {
            mixer.stopAllAction();
            root.traverse((obj) => {
              const mesh = obj as THREE.Mesh;
              if (mesh.isMesh) {
                mesh.geometry?.dispose();
                const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
                mats.forEach((mt) => mt?.dispose());
              }
            });
          },
        });
      },
      undefined,
      reject,
    );
  });
}
