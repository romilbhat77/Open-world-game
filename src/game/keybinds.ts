export type KeybindAction =
  | 'forward'
  | 'backward'
  | 'left'
  | 'right'
  | 'sprint'
  | 'jumpBoost'
  | 'diveDescend'
  | 'interact'
  | 'talk'
  | 'phone'
  | 'flashlight'
  | 'camera'
  | 'respawnHome'
  | 'hands'
  | 'handPickup'
  | 'handDrop'
  | 'handCurls'
  | 'handPushups'
  | 'handJacks'
  | 'handStretch'
  | 'handWave'
  | 'handClap'
  | 'handStop'
  | 'mute'
  | 'pause';

export type KeybindMap = Record<KeybindAction, string>;

export const DEFAULT_KEYBINDS: KeybindMap = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  jumpBoost: 'Space',
  diveDescend: 'KeyC',
  interact: 'KeyE',
  talk: 'KeyT',
  phone: 'KeyF',
  flashlight: 'KeyL',
  camera: 'KeyV',
  respawnHome: 'KeyR',
  hands: 'KeyH',
  handPickup: 'KeyG',
  handDrop: 'KeyX',
  handCurls: 'Digit1',
  handPushups: 'Digit2',
  handJacks: 'Digit3',
  handStretch: 'Digit4',
  handWave: 'Digit5',
  handClap: 'Digit6',
  handStop: 'Digit0',
  mute: 'KeyM',
  pause: 'KeyP',
};

export const KEYBIND_LABELS: Array<{ action: KeybindAction; label: string; group?: 'general' | 'hands' }> = [
  { action: 'forward', label: 'Walk / Drive / Throttle', group: 'general' },
  { action: 'backward', label: 'Back / Brake / Reverse', group: 'general' },
  { action: 'left', label: 'Turn / Steer Left', group: 'general' },
  { action: 'right', label: 'Turn / Steer Right', group: 'general' },
  { action: 'sprint', label: 'Sprint / Fast Swim', group: 'general' },
  { action: 'jumpBoost', label: 'Jump / Boost / Ascend', group: 'general' },
  { action: 'diveDescend', label: 'Dive Underwater / Heli Down', group: 'general' },
  { action: 'interact', label: 'Enter/Exit · Sit/Lie · Board', group: 'general' },
  { action: 'talk', label: 'Talk to Nearby Person', group: 'general' },
  { action: 'phone', label: 'Open / Close Smartphone', group: 'general' },
  { action: 'flashlight', label: 'Toggle Flashlight', group: 'general' },
  { action: 'camera', label: 'Switch Camera View', group: 'general' },
  { action: 'respawnHome', label: 'Respawn at Home', group: 'general' },
  { action: 'mute', label: 'Mute / Unmute Audio', group: 'general' },
  { action: 'hands', label: 'Open Hand Actions Menu', group: 'hands' },
  { action: 'handPickup', label: 'Hand: Pick Up Item', group: 'hands' },
  { action: 'handDrop', label: 'Hand: Drop Held Item', group: 'hands' },
  { action: 'handCurls', label: 'Hand: Arm Curls', group: 'hands' },
  { action: 'handPushups', label: 'Hand: Push-Ups', group: 'hands' },
  { action: 'handJacks', label: 'Hand: Jumping Jacks', group: 'hands' },
  { action: 'handStretch', label: 'Hand: Stretch Arms', group: 'hands' },
  { action: 'handWave', label: 'Hand: Wave Hello', group: 'hands' },
  { action: 'handClap', label: 'Hand: Clap Hands', group: 'hands' },
  { action: 'handStop', label: 'Hand: Stop / Relax', group: 'hands' },
];

const STORAGE_KEY = 'unruled_keybinds_v1';

export function loadKeybinds(): KeybindMap {
  if (typeof window === 'undefined') return { ...DEFAULT_KEYBINDS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_KEYBINDS };
    const parsed = JSON.parse(raw) as Partial<KeybindMap>;
    const merged: KeybindMap = { ...DEFAULT_KEYBINDS };
    for (const { action } of KEYBIND_LABELS) {
      const v = parsed[action];
      if (typeof v === 'string' && v.length > 0 && v.length <= 24) {
        merged[action] = v;
      }
    }
    return merged;
  } catch {
    return { ...DEFAULT_KEYBINDS };
  }
}

export function saveKeybinds(map: KeybindMap): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function formatKeyCode(code: string): string {
  if (!code) return '—';
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  const map: Record<string, string> = {
    Space: 'Space',
    ShiftLeft: 'L-Shift',
    ShiftRight: 'R-Shift',
    ControlLeft: 'L-Ctrl',
    ControlRight: 'R-Ctrl',
    AltLeft: 'L-Alt',
    AltRight: 'R-Alt',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Escape: 'Esc',
    Enter: 'Enter',
    Tab: 'Tab',
  };
  return map[code] ?? code;
}
