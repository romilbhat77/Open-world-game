import * as THREE from 'three';

/**
 * Safely resolves a color lookup with a guaranteed valid fallback so Three.js
 * never emits `parameter 'color' has value of undefined`.
 */
export function colorOf(
  value: THREE.ColorRepresentation | null | undefined,
  fallback: THREE.ColorRepresentation = 0xffffff,
): THREE.ColorRepresentation {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === 'string') {
    return value.trim().length > 0 ? value : fallback;
  }
  return value;
}

/**
 * Strips all undefined/null entries from material parameter objects so Three.js
 * never warns about `parameter 'color' / 'map' has value of undefined`.
 * Attaches textures only when they are defined and valid.
 */
export function sanitizeMaterialParams<T extends Record<string, unknown>>(
  params: T,
  fallbackColor?: THREE.ColorRepresentation,
): Partial<T> {
  const clean: Record<string, unknown> = {};
  for (const key of Object.keys(params)) {
    const val = params[key];
    if (val === undefined || val === null) continue;
    if (key === 'color' || key === 'emissive' || key === 'specular' || key === 'sheenColor') {
      clean[key] = colorOf(val as THREE.ColorRepresentation, fallbackColor ?? 0xffffff);
      continue;
    }
    if (key.endsWith('Map') || key === 'map') {
      if (val instanceof THREE.Texture) {
        clean[key] = val;
      }
      continue;
    }
    clean[key] = val;
  }
  if (fallbackColor !== undefined && !('color' in clean) && !('map' in clean)) {
    clean.color = colorOf(fallbackColor, 0xffffff);
  }
  return clean as Partial<T>;
}

/**
 * Central material factory that strips undefined/null parameters, applies safe
 * defaults, and guards texture attachments.
 */
export function makeMaterial<T extends THREE.Material, P extends Record<string, unknown>>(
  Ctor: new (parameters?: P) => T,
  params: P,
  fallbackColor?: THREE.ColorRepresentation,
): T {
  const sanitized = sanitizeMaterialParams(params, fallbackColor) as P;
  return new Ctor(sanitized);
}

export function makeStandardMat(
  params: THREE.MeshStandardMaterialParameters = {},
  fallbackColor: THREE.ColorRepresentation = 0xdbe3ec,
): THREE.MeshStandardMaterial {
  return makeMaterial(THREE.MeshStandardMaterial, params as Record<string, unknown>, fallbackColor);
}

export function makePhysicalMat(
  params: THREE.MeshPhysicalMaterialParameters = {},
  fallbackColor: THREE.ColorRepresentation = 0xdbe3ec,
): THREE.MeshPhysicalMaterial {
  return makeMaterial(THREE.MeshPhysicalMaterial, params as Record<string, unknown>, fallbackColor);
}

export function makeBasicMat(
  params: THREE.MeshBasicMaterialParameters = {},
  fallbackColor: THREE.ColorRepresentation = 0xffffff,
): THREE.MeshBasicMaterial {
  return makeMaterial(THREE.MeshBasicMaterial, params as Record<string, unknown>, fallbackColor);
}
