import { INDIAN_STATES, StateId, getStateAtX } from './indiaStates';
import { WORLD_CONFIG } from './worldConfig';

export type TravelMode = 'flight' | 'train' | 'bus';

export type TerminalKind = 'airport' | 'station' | 'bus_stand';

export type TicketStatus =
  | 'booked'
  | 'checked_in'
  | 'boarded'
  | 'seated'
  | 'in_transit'
  | 'arrived'
  | 'completed';

export interface TravelTicket {
  id: string;
  pnr: string;
  mode: TravelMode;
  originStateId: StateId;
  originStateName: string;
  originTerminalId: string;
  originTerminalName: string;
  destStateId: StateId;
  destStateName: string;
  destTerminalId: string;
  destTerminalName: string;
  departureDay: number;
  departureHour: number;
  departureAbsMin: number;
  departureDateLabel: string;
  departureTimeLabel: string;
  gateOrPlatform: string;
  seatNumber: string;
  fareRs: number;
  vehicleLabel: string;
  status: TicketStatus;
  createdAtDay: number;
  createdAtHour: number;
}

export interface TerminalHubSpec {
  id: string;
  kind: TerminalKind;
  stateId: StateId;
  stateName: string;
  name: string;
  x: number;
  z: number;
  yaw: number;
  noSnow?: boolean;
}

export interface TravelSaveData {
  gameDay: number;
  timeOfDay: number;
  tickets: TravelTicket[];
  activeTicketId: string | null;
}

export const TRAVEL_STORAGE_KEY = 'unruled_travel_state_v1';

// Epoch: Day 1 = Friday, 01 January 2027
const EPOCH_UTC_MS = Date.UTC(2027, 0, 1);
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const;

export function formatCalendarDate(gameDay: number): string {
  const safeDay = Math.max(1, Math.floor(gameDay));
  const d = new Date(EPOCH_UTC_MS + (safeDay - 1) * 86_400_000);
  const wk = WEEKDAYS[d.getUTCDay()];
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mon = MONTHS[d.getUTCMonth()];
  const yr = d.getUTCFullYear();
  return `${wk}, ${dd} ${mon} ${yr}`;
}

export function formatCalendarShort(gameDay: number): string {
  const safeDay = Math.max(1, Math.floor(gameDay));
  const d = new Date(EPOCH_UTC_MS + (safeDay - 1) * 86_400_000);
  const dd = String(d.getUTCDate()).padStart(2, '0');
  const mon = MONTHS[d.getUTCMonth()];
  const yr = d.getUTCFullYear();
  return `${dd} ${mon} ${yr}`;
}

export function formatClock12h(hourFloat: number): string {
  const norm = ((hourFloat % 24) + 24) % 24;
  const totalMins = Math.floor(norm * 60 + 1e-6) % 1440;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  const hh = h % 12 === 0 ? 12 : h % 12;
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${String(hh).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function formatClock24h(hourFloat: number): string {
  const norm = ((hourFloat % 24) + 24) % 24;
  const totalMins = Math.floor(norm * 60 + 1e-6) % 1440;
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function toAbsoluteGameMinutes(gameDay: number, timeOfDay: number): number {
  const d = Math.max(1, Math.floor(gameDay));
  const norm = ((timeOfDay % 24) + 24) % 24;
  return Math.floor((d - 1) * 1440 + norm * 60);
}

export function fromAbsoluteGameMinutes(absMin: number): { gameDay: number; timeOfDay: number } {
  const safe = Math.max(0, absMin);
  const gameDay = Math.floor(safe / 1440) + 1;
  const remMin = safe % 1440;
  return { gameDay, timeOfDay: remMin / 60 };
}

export const FLIGHT_SEATS = [
  '1A', '1B', '1C', '1D',
  '2A', '2B', '2C', '2D',
  '3A', '3B', '3C', '3D',
  '4A', '4B', '4C', '4D',
] as const;

export const TRAIN_SEATS = [
  'C1', 'C2',
  'C3', 'C4',
  'C5', 'C6',
  'C7', 'C8',
  'C9', 'C10',
  'C11', 'C12',
] as const;

export const BUS_SEATS = [
  '1A', '1B',
  '2A', '2B',
  '3A', '3B',
  '4A', '4B',
  '5A', '5B',
  '6A', '6B',
] as const;

export function getSeatsForMode(mode: TravelMode): readonly string[] {
  if (mode === 'flight') return FLIGHT_SEATS;
  if (mode === 'train') return TRAIN_SEATS;
  return BUS_SEATS;
}

export function getJkTerminalsForSubregion(nearX: number): Record<TerminalKind, TerminalHubSpec> {
  const useJammu = nearX >= 1100;
  if (useJammu) {
    return {
      airport: {
        id: 'airport_jammu',
        kind: 'airport',
        stateId: 'jk',
        stateName: 'Jammu & Kashmir',
        name: 'Jammu Satwari Airport',
        x: WORLD_CONFIG.jammuCityX - 420,
        z: 288,
        yaw: Math.PI,
        noSnow: true,
      },
      station: {
        id: 'station_jammu',
        kind: 'station',
        stateId: 'jk',
        stateName: 'Jammu & Kashmir',
        name: 'Jammu Tawi Station',
        x: WORLD_CONFIG.jammuStationX,
        z: 214,
        yaw: Math.PI,
        noSnow: true,
      },
      bus_stand: {
        id: 'bus_stand_jammu',
        kind: 'bus_stand',
        stateId: 'jk',
        stateName: 'Jammu & Kashmir',
        name: 'Jammu ISBT Bus Stand',
        x: WORLD_CONFIG.jammuCityX - 118,
        z: 152,
        yaw: Math.PI,
        noSnow: true,
      },
    };
  }
  return {
    airport: {
      id: 'airport_srinagar',
      kind: 'airport',
      stateId: 'jk',
      stateName: 'Jammu & Kashmir',
      name: 'Srinagar Intl Airport',
      x: -560,
      z: 288,
      yaw: Math.PI,
      noSnow: false,
    },
    station: {
      id: 'station_srinagar',
      kind: 'station',
      stateId: 'jk',
      stateName: 'Jammu & Kashmir',
      name: 'Srinagar Railway Station',
      x: WORLD_CONFIG.srinagarStationX,
      z: 214,
      yaw: Math.PI,
      noSnow: false,
    },
    bus_stand: {
      id: 'bus_stand_srinagar',
      kind: 'bus_stand',
      stateId: 'jk',
      stateName: 'Jammu & Kashmir',
      name: 'Srinagar ISBT Bus Stand',
      x: 24,
      z: 152,
      yaw: Math.PI,
      noSnow: false,
    },
  };
}

export function getTerminalForState(
  stateId: StateId,
  mode: TravelMode,
  nearXForJk = 0,
): TerminalHubSpec {
  const kind: TerminalKind = mode === 'flight' ? 'airport' : mode === 'train' ? 'station' : 'bus_stand';
  if (stateId === 'jk') {
    return getJkTerminalsForSubregion(nearXForJk)[kind];
  }
  const st = INDIAN_STATES.find((s) => s.id === stateId) ?? INDIAN_STATES[0];
  if (kind === 'airport') {
    return {
      id: `airport_${st.id}`,
      kind: 'airport',
      stateId: st.id,
      stateName: st.name,
      name: st.airportName,
      x: st.centerX - 190,
      z: 180,
      yaw: 0,
      noSnow: st.snowFactor <= 0.1,
    };
  }
  if (kind === 'station') {
    return {
      id: `station_${st.id}`,
      kind: 'station',
      stateId: st.id,
      stateName: st.name,
      name: `${st.stationName}`,
      x: st.centerX,
      z: WORLD_CONFIG.railTrackZ - 34,
      yaw: Math.PI,
      noSnow: st.snowFactor <= 0.1,
    };
  }
  return {
    id: `bus_stand_${st.id}`,
    kind: 'bus_stand',
    stateId: st.id,
    stateName: st.name,
    name: `${st.capital} Central Bus Stand`,
    x: st.centerX + 108,
    z: 162,
    yaw: Math.PI,
    noSnow: st.snowFactor <= 0.1,
  };
}

export function computeTicketQuote(
  originStateId: StateId,
  destStateId: StateId,
  mode: TravelMode,
  nearX = 0,
): { distanceKm: number; fareRs: number; gateOrPlatform: string; vehicleLabel: string } {
  const orig = getTerminalForState(originStateId, mode, nearX);
  const dest = getTerminalForState(destStateId, mode, destStateId === 'jk' ? 0 : 3500);
  const dx = Math.abs(dest.x - orig.x);
  const distanceKm = Math.max(18, Math.round((dx / WORLD_CONFIG.stateSpacing) * 200));

  const destSt = INDIAN_STATES.find((s) => s.id === destStateId) ?? getStateAtX(dest.x);
  const hash = (originStateId.charCodeAt(0) * 17 + destStateId.charCodeAt(0) * 31) % 9;

  if (mode === 'flight') {
    const fareRs = Math.min(8900, Math.max(1150, Math.round(1150 + distanceKm * 1.45)));
    return {
      distanceKm,
      fareRs,
      gateOrPlatform: `Gate G${(hash % 4) + 1}`,
      vehicleLabel: `India Air A320 · ${destSt.capital} Jet`,
    };
  }
  if (mode === 'train') {
    const fareRs = Math.min(2650, Math.max(220, Math.round(220 + distanceKm * 0.42)));
    return {
      distanceKm,
      fareRs,
      gateOrPlatform: `Platform ${(hash % 2) + 1}`,
      vehicleLabel: `Vande Bharat Exp · ${destSt.stationName}`,
    };
  }
  const fareRs = Math.min(2200, Math.max(160, Math.round(160 + distanceKm * 0.48)));
  return {
    distanceKm,
    fareRs,
    gateOrPlatform: `Bay B${(hash % 3) + 1}`,
    vehicleLabel: `Sawari Volvo AC · ${destSt.capital}`,
  };
}

export function generatePnr(mode: TravelMode, counter: number): string {
  const prefix = mode === 'flight' ? 'IA' : mode === 'train' ? 'IR' : 'SB';
  const num = ((counter * 7919 + 4123) % 899999) + 100000;
  return `${prefix}-${num}`;
}

export function loadTravelSave(): TravelSaveData {
  const fallback: TravelSaveData = {
    gameDay: 1,
    timeOfDay: WORLD_CONFIG ? 15.2 : 15.2,
    tickets: [],
    activeTicketId: null,
  };
  try {
    const raw = window.localStorage.getItem(TRAVEL_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<TravelSaveData>;
    const gameDay =
      typeof parsed.gameDay === 'number' && Number.isFinite(parsed.gameDay)
        ? Math.max(1, Math.floor(parsed.gameDay))
        : 1;
    const timeOfDay =
      typeof parsed.timeOfDay === 'number' && Number.isFinite(parsed.timeOfDay)
        ? ((parsed.timeOfDay % 24) + 24) % 24
        : 15.2;
    const tickets = Array.isArray(parsed.tickets)
      ? parsed.tickets
          .filter((t): t is TravelTicket => Boolean(t && typeof t.id === 'string' && typeof t.pnr === 'string'))
          .map((t) => {
            // If player saved while physically mid-boarding/in-transit, safely reset back to checked_in at origin or completed if arrived
            if (t.status === 'boarded' || t.status === 'seated' || t.status === 'in_transit') {
              return { ...t, status: 'checked_in' as TicketStatus };
            }
            if (t.status === 'arrived') {
              return { ...t, status: 'completed' as TicketStatus };
            }
            return t;
          })
          .slice(0, 12)
      : [];
    const activeTicketId =
      typeof parsed.activeTicketId === 'string' && tickets.some((t) => t.id === parsed.activeTicketId)
        ? parsed.activeTicketId
        : tickets.find((t) => t.status !== 'completed')?.id ?? null;
    return { gameDay, timeOfDay, tickets, activeTicketId };
  } catch {
    return fallback;
  }
}

export function persistTravelSave(data: TravelSaveData): void {
  try {
    window.localStorage.setItem(TRAVEL_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}
