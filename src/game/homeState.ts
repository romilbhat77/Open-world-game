export type HomeFurnitureTheme = 'walnut' | 'birch' | 'slate';
export type DesktopWallpaperId = 'himalaya' | 'sunset' | 'midnight' | 'emerald';

export interface UserAppComment {
  id: string;
  author: string;
  text: string;
}

export interface HomeState {
  furnitureTheme: HomeFurnitureTheme;
  lightsOn: boolean;
  wallpaper: DesktopWallpaperId;
  unlockedApps: string[];
  likedPostIds: string[];
  customComments: Record<string, UserAppComment[]>;
  respawnCount: number;
}

export const HOME_STORAGE_KEY = 'unruled_home_state_v1';

export const DEFAULT_HOME_STATE: HomeState = {
  furnitureTheme: 'walnut',
  lightsOn: true,
  wallpaper: 'himalaya',
  unlockedApps: ['vibetube', 'snapvalley', 'pulseline', 'chaiboard', 'codeforge', 'home_settings'],
  likedPostIds: [],
  customComments: {},
  respawnCount: 0,
};

export function loadHomeState(): HomeState {
  try {
    const raw = window.localStorage.getItem(HOME_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_HOME_STATE, unlockedApps: [...DEFAULT_HOME_STATE.unlockedApps], likedPostIds: [], customComments: {} };
    const parsed = JSON.parse(raw) as Partial<HomeState>;
    return {
      furnitureTheme:
        parsed.furnitureTheme === 'birch' || parsed.furnitureTheme === 'slate' || parsed.furnitureTheme === 'walnut'
          ? parsed.furnitureTheme
          : 'walnut',
      lightsOn: typeof parsed.lightsOn === 'boolean' ? parsed.lightsOn : true,
      wallpaper:
        parsed.wallpaper === 'sunset' ||
        parsed.wallpaper === 'midnight' ||
        parsed.wallpaper === 'emerald' ||
        parsed.wallpaper === 'himalaya'
          ? parsed.wallpaper
          : 'himalaya',
      unlockedApps: Array.isArray(parsed.unlockedApps)
        ? Array.from(new Set([...DEFAULT_HOME_STATE.unlockedApps, ...parsed.unlockedApps.filter((x): x is string => typeof x === 'string')]))
        : [...DEFAULT_HOME_STATE.unlockedApps],
      likedPostIds: Array.isArray(parsed.likedPostIds)
        ? parsed.likedPostIds.filter((x): x is string => typeof x === 'string')
        : [],
      customComments:
        parsed.customComments && typeof parsed.customComments === 'object'
          ? parsed.customComments
          : {},
      respawnCount: typeof parsed.respawnCount === 'number' && Number.isFinite(parsed.respawnCount) ? parsed.respawnCount : 0,
    };
  } catch {
    return { ...DEFAULT_HOME_STATE, unlockedApps: [...DEFAULT_HOME_STATE.unlockedApps], likedPostIds: [], customComments: {} };
  }
}

export function saveHomeState(state: HomeState): void {
  try {
    window.localStorage.setItem(HOME_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export const FURNITURE_THEME_PALETTES: Record<
  HomeFurnitureTheme,
  { label: string; woodDark: number; woodWarm: number; sofa: number; sheet: number }
> = {
  walnut: {
    label: 'Walnut Classic',
    woodDark: 0x3b2618,
    woodWarm: 0x7c4d2c,
    sofa: 0x1e40af,
    sheet: 0xb91c1c,
  },
  birch: {
    label: 'Alpine Birch',
    woodDark: 0x7d6348,
    woodWarm: 0xc2a27c,
    sofa: 0x0f766e,
    sheet: 0x1d4ed8,
  },
  slate: {
    label: 'Midnight Slate',
    woodDark: 0x1f2937,
    woodWarm: 0x475569,
    sofa: 0x334155,
    sheet: 0x7c3aed,
  },
};

export const WALLPAPER_STYLES: Record<DesktopWallpaperId, { label: string; css: string }> = {
  himalaya: {
    label: 'Himalayan Noon',
    css: 'linear-gradient(155deg, #1b3650 0%, #2f5c7a 42%, #8c5c4a 78%, #1e293b 100%)',
  },
  sunset: {
    label: 'Dusk Ridge',
    css: 'linear-gradient(155deg, #3b1d36 0%, #8c3d4a 45%, #d97706 82%, #1c1917 100%)',
  },
  midnight: {
    label: 'Midnight Valley',
    css: 'linear-gradient(155deg, #090d16 0%, #172554 50%, #1e1b4b 100%)',
  },
  emerald: {
    label: 'Pine Forest',
    css: 'linear-gradient(155deg, #0b241d 0%, #134e4a 52%, #1e293b 100%)',
  },
};
