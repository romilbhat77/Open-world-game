export interface OutfitConfig {
  presetId: string;
  coatHex: string;
  trouserHex: string;
  capHex: string;
  shoeHex: string;
}

export interface OutfitPreset {
  id: string;
  name: string;
  description: string;
  coatHex: string;
  trouserHex: string;
  capHex: string;
  shoeHex: string;
}

export const OUTFIT_PRESETS: OutfitPreset[] = [
  {
    id: 'kashmir_gold',
    name: 'Kashmir Amber',
    description: 'Signature warm mustard jacket with dark denim.',
    coatHex: '#d99b1e',
    trouserHex: '#262c34',
    capHex: '#1c2228',
    shoeHex: '#1e1b18',
  },
  {
    id: 'royal_kurta',
    name: 'Royal Indigo',
    description: 'Deep indigo sherwani-cut coat with crisp charcoal trousers.',
    coatHex: '#1e3a8a',
    trouserHex: '#1e293b',
    capHex: '#0f172a',
    shoeHex: '#3b2314',
  },
  {
    id: 'saffron_festive',
    name: 'Saffron Festive',
    description: 'Warm festive saffron kurta for temple & family visits.',
    coatHex: '#ea580c',
    trouserHex: '#f1f5f9',
    capHex: '#9a3412',
    shoeHex: '#451a03',
  },
  {
    id: 'alpine_ranger',
    name: 'Alpine Forest',
    description: 'Pine green mountain parka built for Gulmarg passes.',
    coatHex: '#15803d',
    trouserHex: '#334155',
    capHex: '#14532d',
    shoeHex: '#1c1917',
  },
  {
    id: 'crimson_blazer',
    name: 'Crimson Blazer',
    description: 'Tailored burgundy jacket with sleek slate slacks.',
    coatHex: '#9f1239',
    trouserHex: '#0f172a',
    capHex: '#27272a',
    shoeHex: '#111827',
  },
  {
    id: 'snow_minimal',
    name: 'Snow Minimal',
    description: 'Crisp ivory overcoat with stone-grey trousers.',
    coatHex: '#e2e8f0',
    trouserHex: '#475569',
    capHex: '#334155',
    shoeHex: '#0f172a',
  },
  {
    id: 'sunset_street',
    name: 'Sunset Streetwear',
    description: 'Teal bomber jacket with dark cargo trousers.',
    coatHex: '#0d9488',
    trouserHex: '#18181b',
    capHex: '#115e59',
    shoeHex: '#27272a',
  },
  {
    id: 'classic_noir',
    name: 'Classic Noir',
    description: 'All-black formal wool coat for city nights.',
    coatHex: '#1f2937',
    trouserHex: '#111827',
    capHex: '#030712',
    shoeHex: '#0f172a',
  },
];

export const OUTFIT_STORAGE_KEY = 'unruled_outfit_v1';

export const DEFAULT_OUTFIT: OutfitConfig = {
  presetId: OUTFIT_PRESETS[0].id,
  coatHex: OUTFIT_PRESETS[0].coatHex,
  trouserHex: OUTFIT_PRESETS[0].trouserHex,
  capHex: OUTFIT_PRESETS[0].capHex,
  shoeHex: OUTFIT_PRESETS[0].shoeHex,
};

export function hexStringToInt(hex: string, fallback = 0xd99b1e): number {
  const clean = hex.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return fallback;
  return parseInt(clean, 16);
}

export function loadOutfit(): OutfitConfig {
  try {
    const raw = window.localStorage.getItem(OUTFIT_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_OUTFIT };
    const parsed = JSON.parse(raw) as Partial<OutfitConfig>;
    return {
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'custom',
      coatHex: typeof parsed.coatHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.coatHex) ? parsed.coatHex : DEFAULT_OUTFIT.coatHex,
      trouserHex: typeof parsed.trouserHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.trouserHex) ? parsed.trouserHex : DEFAULT_OUTFIT.trouserHex,
      capHex: typeof parsed.capHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.capHex) ? parsed.capHex : DEFAULT_OUTFIT.capHex,
      shoeHex: typeof parsed.shoeHex === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.shoeHex) ? parsed.shoeHex : DEFAULT_OUTFIT.shoeHex,
    };
  } catch {
    return { ...DEFAULT_OUTFIT };
  }
}

export function saveOutfit(outfit: OutfitConfig): void {
  try {
    window.localStorage.setItem(OUTFIT_STORAGE_KEY, JSON.stringify(outfit));
  } catch {
    // Ignore storage quota errors
  }
}
