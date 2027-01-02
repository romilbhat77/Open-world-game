import { INDIAN_STATES, StateId } from './indiaStates';

export type MonumentStyle =
  | 'taj_mahal'
  | 'india_gate'
  | 'red_fort'
  | 'qutub_minar'
  | 'lotus_temple'
  | 'hawa_mahal'
  | 'golden_temple'
  | 'gateway_india'
  | 'charminar'
  | 'howrah_bridge'
  | 'statue_unity'
  | 'gopuram'
  | 'sun_temple'
  | 'stupa'
  | 'monastery'
  | 'church'
  | 'palace'
  | 'fort'
  | 'lighthouse'
  | 'stepwell'
  | 'memorial'
  | 'pagoda'
  | 'shrine';

export interface MonumentDef {
  id: string;
  name: string;
  city: string;
  stateId: StateId;
  style: MonumentStyle;
  primaryHex: number;
  accentHex: number;
  scale: number;
  offsetX: number;
  offsetZ: number;
  isSignature: boolean;
}

interface RawMonumentSeed {
  name: string;
  city: string;
  style: MonumentStyle;
  primaryHex: number;
  accentHex: number;
  scale?: number;
}

// Signature real-world monuments for Jammu & Kashmir
const SIGNATURE_MONUMENTS: Record<StateId, RawMonumentSeed[]> = {
  jk: [
    { name: 'Hazratbal Shrine', city: 'Srinagar', style: 'shrine', primaryHex: 0xf8fafc, accentHex: 0x0ea5e9, scale: 1.25 },
    { name: 'Shankaracharya Temple', city: 'Srinagar', style: 'gopuram', primaryHex: 0x64748b, accentHex: 0xf59e0b, scale: 1.0 },
    { name: 'Pari Mahal', city: 'Srinagar', style: 'fort', primaryHex: 0xd6d3d1, accentHex: 0x16a34a, scale: 1.1 },
    { name: 'Bahu Fort', city: 'Jammu', style: 'fort', primaryHex: 0xc2410c, accentHex: 0xfbbf24, scale: 1.15 },
    { name: 'Raghunath Temple', city: 'Jammu', style: 'gopuram', primaryHex: 0xfef3c7, accentHex: 0xea580c, scale: 1.1 },
    { name: 'Martand Sun Temple', city: 'Anantnag', style: 'sun_temple', primaryHex: 0xa8a29e, accentHex: 0xf59e0b, scale: 1.05 },
  ],
};

const HERITAGE_SUFFIXES: Array<{ suffix: string; style: MonumentStyle }> = [
  { suffix: 'Heritage Gate', style: 'india_gate' },
  { suffix: 'Old Fort', style: 'fort' },
  { suffix: 'Victory Pillar', style: 'qutub_minar' },
  { suffix: 'Royal Stepwell', style: 'stepwell' },
  { suffix: 'Peace Stupa', style: 'stupa' },
  { suffix: 'Civic Palace', style: 'palace' },
  { suffix: 'Sacred Shrine', style: 'shrine' },
  { suffix: 'Clock Memorial', style: 'memorial' },
  { suffix: 'Temple Spire', style: 'gopuram' },
  { suffix: 'Watch Lighthouse', style: 'lighthouse' },
];

const cachedByState = new Map<StateId, MonumentDef[]>();

/**
 * Generates 35+ named, real-world-inspired monuments per state/UT:
 * 20 States & UTs × 35 = 700+ unique monuments across the India map!
 */
export function getMonumentsForState(stateId: StateId): MonumentDef[] {
  const existing = cachedByState.get(stateId);
  if (existing) return existing;

  const st = INDIAN_STATES.find((s) => s.id === stateId) ?? INDIAN_STATES[0];
  const sigs = SIGNATURE_MONUMENTS[stateId] ?? [];
  const list: MonumentDef[] = [];

  // Place signature world-famous monuments along the grand Heritage Boulevard & Plaza (easy to spot on arrival!)
  sigs.forEach((m, i) => {
    const col = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    list.push({
      id: `${stateId}_sig_${i}`,
      name: m.name,
      city: m.city,
      stateId,
      style: m.style,
      primaryHex: m.primaryHex,
      accentHex: m.accentHex,
      scale: m.scale ?? 1.25,
      offsetX: col * (42 + row * 12),
      offsetZ: -135 - row * 72,
      isSignature: true,
    });
  });

  // Expand district-level heritage monuments up to 35 total per state (1,260+ nationwide!)
  const targetCount = 35;
  for (let i = list.length; i < targetCount; i++) {
    const dist = st.districts[i % st.districts.length];
    const placeName = dist.places[i % dist.places.length] ?? dist.name;
    const hDef = HERITAGE_SUFFIXES[(i * 3) % HERITAGE_SUFFIXES.length];
    const side = i % 2 === 0 ? -1 : 1;
    const ring = Math.floor((i - sigs.length) / 2);
    const ox = side * (165 + (ring % 5) * 68);
    const oz = -85 - Math.floor(ring / 2) * 58 + (i % 3) * 18;
    list.push({
      id: `${stateId}_her_${i}`,
      name: `${placeName} ${hDef.suffix}`,
      city: dist.name,
      stateId,
      style: hDef.style,
      primaryHex: i % 3 === 0 ? st.wallHex : i % 3 === 1 ? st.accentHex : 0xf1f5f9,
      accentHex: i % 2 === 0 ? st.accentHex : st.roofHex,
      scale: 0.72 + (i % 4) * 0.12,
      offsetX: ox,
      offsetZ: Math.max(-440, Math.min(250, oz)),
      isSignature: false,
    });
  }

  cachedByState.set(stateId, list);
  return list;
}

export function getTotalMonumentCount(): number {
  return INDIAN_STATES.reduce((sum, st) => sum + getMonumentsForState(st.id).length, 0);
}
