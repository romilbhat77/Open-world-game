import { getCityLayout, JAMMU_CITY_X } from './cityLayout';
import { CIVIC_CATEGORY_LABELS } from './civicBuildingsCatalog';
import { COMMERCE_CATEGORY_LABELS } from './commerceBuildingsCatalog';
import { getStateCultureFabric } from './indiaSystemsData';
import {
  getDistrictAtPosition,
  getStateAtX,
  INDIAN_STATES,
  IndianStateDef,
  StateId,
} from './indiaStates';
import { getCivicPlotsForState, getCommercePlotsForState } from './statePlotCoords';
import { getJkTerminalsForSubregion, getTerminalForState } from './travelTypes';
import type { AddressCategory, GpsWaypoint } from './types';

export interface ColonyZoneDef {
  id: string;
  stateId: StateId;
  name: string;
  shortName: string;
  subCity: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  cx: number;
  cz: number;
  accentColor: string;
}

export interface AddressEntry extends GpsWaypoint {
  buildingNo: string;
  locality: string;
  searchText: string;
}

const JK_LAYOUT = getCityLayout(1);

const SHOP_SPECS_SET = new Set([
  'supermarket',
  'restaurant_osm',
  'cafe',
  'food_stall',
  'bakery',
  'grocery_store',
  'greengrocer',
  'clothing_store',
  'electronics_shop',
  'hardware_store',
  'barber',
  'tailor',
  'laundry',
  'car_workshop',
  'marketplace',
  'shopping_mall',
  'pharmacy',
]);

const SHOP_SUBTYPE_LABEL: Record<string, string> = {
  supermarket: 'Supermarket',
  restaurant_osm: 'Restaurant',
  restaurant: 'Restaurant',
  cafe: 'Cafe',
  food_stall: 'Food Stall',
  bakery: 'Bakery',
  grocery_store: 'Kirana & Grocery',
  greengrocer: 'Vegetable Mart',
  vegetable_shop: 'Vegetable Mart',
  clothing_store: 'Clothing Store',
  electronics_shop: 'Electronics',
  hardware_store: 'Hardware Store',
  barber: 'Barber & Salon',
  tailor: 'Tailor',
  laundry: 'Laundry',
  car_workshop: 'Auto Mechanic',
  mechanic_shop: 'Auto Mechanic',
  marketplace: 'Market Plaza',
  shopping_mall: 'Shopping Mall',
  pharmacy: 'Pharmacy',
  fruit_market: 'Fruit Market',
  shop: 'General Store',
};

const colonyCache = new Map<StateId, ColonyZoneDef[]>();
const stateAddressCache = new Map<StateId, AddressEntry[]>();
const buildingAddressLookup = new Map<string, AddressEntry>();
let allAddressesCache: AddressEntry[] | null = null;

function buildColonyZonesForState(st: IndianStateDef): ColonyZoneDef[] {
  if (st.id === 'jk') {
    const zones: ColonyZoneDef[] = [
      {
        id: 'jk_main_bazaar',
        stateId: 'jk',
        name: 'Main Bazaar',
        shortName: 'Main Bazaar',
        subCity: 'Srinagar',
        minX: -62,
        maxX: 46,
        minZ: -120,
        maxZ: -52,
        cx: -8,
        cz: -82,
        accentColor: '#f59e0b',
      },
      {
        id: 'jk_sector_1',
        stateId: 'jk',
        name: 'Sector 1 · Residency Road',
        shortName: 'Sector 1',
        subCity: 'Srinagar',
        minX: -62,
        maxX: 46,
        minZ: -52,
        maxZ: 60,
        cx: -8,
        cz: 4,
        accentColor: '#38bdf8',
      },
      {
        id: 'jk_rajbagh_colony',
        stateId: 'jk',
        name: 'Rajbagh Colony',
        shortName: 'Rajbagh',
        subCity: 'Srinagar',
        minX: -195,
        maxX: -62,
        minZ: -125,
        maxZ: 125,
        cx: -126,
        cz: 0,
        accentColor: '#4ade80',
      },
      {
        id: 'jk_dal_sector',
        stateId: 'jk',
        name: 'Dal Boulevard Sector',
        shortName: 'Dal Blvd',
        subCity: 'Srinagar',
        minX: 46,
        maxX: 335,
        minZ: -125,
        maxZ: 145,
        cx: 130,
        cz: 0,
        accentColor: '#06b6d4',
      },
      {
        id: 'jk_karan_nagar',
        stateId: 'jk',
        name: 'Karan Nagar Medical Enclave',
        shortName: 'Karan Nagar',
        subCity: 'Srinagar',
        minX: -620,
        maxX: -135,
        minZ: -245,
        maxZ: -62,
        cx: -290,
        cz: -145,
        accentColor: '#ef4444',
      },
      {
        id: 'jk_skyline_sector',
        stateId: 'jk',
        name: 'Sector 2 · Financial Square',
        shortName: 'Sector 2',
        subCity: 'Srinagar',
        minX: -540,
        maxX: -195,
        minZ: -440,
        maxZ: -245,
        cx: -380,
        cz: -345,
        accentColor: '#818cf8',
      },
      {
        id: 'jk_hazratbal_campus',
        stateId: 'jk',
        name: 'Hazratbal University Sector',
        shortName: 'Hazratbal',
        subCity: 'Srinagar',
        minX: 195,
        maxX: 540,
        minZ: -350,
        maxZ: -80,
        cx: 380,
        cz: -210,
        accentColor: '#a78bfa',
      },
      {
        id: 'jk_bemina_transit',
        stateId: 'jk',
        name: 'Bemina Airport & Zoo Sector',
        shortName: 'Bemina',
        subCity: 'Srinagar',
        minX: -720,
        maxX: -95,
        minZ: 125,
        maxZ: 455,
        cx: -360,
        cz: 265,
        accentColor: '#0ea5e9',
      },
      {
        id: 'jk_nowgam_rail',
        stateId: 'jk',
        name: 'Nowgam Railway Colony',
        shortName: 'Nowgam',
        subCity: 'Srinagar',
        minX: -95,
        maxX: 465,
        minZ: 145,
        maxZ: 455,
        cx: 210,
        cz: 245,
        accentColor: '#eab308',
      },
      {
        id: 'jk_gulmarg_colony',
        stateId: 'jk',
        name: 'Gulmarg Peak Colony',
        shortName: 'Gulmarg',
        subCity: 'Gulmarg',
        minX: 720,
        maxX: 1300,
        minZ: -420,
        maxZ: 420,
        cx: 980,
        cz: -50,
        accentColor: '#22c55e',
      },
      {
        id: 'jk_raghunath_bazaar',
        stateId: 'jk',
        name: 'Raghunath Main Bazaar',
        shortName: 'Raghunath Bazaar',
        subCity: 'Jammu',
        minX: JAMMU_CITY_X - 95,
        maxX: JAMMU_CITY_X + 100,
        minZ: -175,
        maxZ: 85,
        cx: JAMMU_CITY_X,
        cz: -30,
        accentColor: '#f97316',
      },
      {
        id: 'jk_gandhi_nagar_jammu',
        stateId: 'jk',
        name: 'Gandhi Nagar Colony',
        shortName: 'Gandhi Nagar',
        subCity: 'Jammu',
        minX: JAMMU_CITY_X - 245,
        maxX: JAMMU_CITY_X + 340,
        minZ: -385,
        maxZ: 175,
        cx: JAMMU_CITY_X + 40,
        cz: 115,
        accentColor: '#fbbf24',
      },
      {
        id: 'jk_tawi_transit',
        stateId: 'jk',
        name: 'Satwari & Tawi Transit Sector',
        shortName: 'Satwari Sector',
        subCity: 'Jammu',
        minX: JAMMU_CITY_X - 660,
        maxX: JAMMU_CITY_X + 340,
        minZ: 175,
        maxZ: 460,
        cx: JAMMU_CITY_X - 180,
        cz: 265,
        accentColor: '#fb923c',
      },
      {
        id: 'jk_chinar_forest',
        stateId: 'jk',
        name: 'Pinewood Royal Forest',
        shortName: 'Pinewood Forest',
        subCity: 'Pahalgam',
        minX: -1950,
        maxX: -920,
        minZ: -1020,
        maxZ: -120,
        cx: -1400,
        cz: -540,
        accentColor: '#16a34a',
      },
      {
        id: 'jk_heritage_manor',
        stateId: 'jk',
        name: 'Grand Vintage Heritage Estate',
        shortName: 'Heritage Estate',
        subCity: 'Pahalgam',
        minX: -1235,
        maxX: -1125,
        minZ: -415,
        maxZ: -305,
        cx: -1180,
        cz: -360,
        accentColor: '#d97706',
      },
      {
        id: 'jk_pahalgam_town',
        stateId: 'jk',
        name: 'Pahalgam New Town',
        shortName: 'Pahalgam Town',
        subCity: 'Pahalgam',
        minX: -1950,
        maxX: -1350,
        minZ: -120,
        maxZ: 465,
        cx: -1660,
        cz: 240,
        accentColor: '#14b8a6',
      },
    ];
    return zones;
  }

  const cx = st.centerX;
  const zones: ColonyZoneDef[] = [
    {
      id: `${st.id}_main_bazaar`,
      stateId: st.id,
      name: 'Main Bazaar',
      shortName: 'Main Bazaar',
      subCity: st.capital,
      minX: cx - 175,
      maxX: cx + 175,
      minZ: -115,
      maxZ: 120,
      cx,
      cz: 0,
      accentColor: '#f59e0b',
    },
    {
      id: `${st.id}_market_strip`,
      stateId: st.id,
      name: 'Gandhi Market Strip',
      shortName: 'Gandhi Market',
      subCity: st.capital,
      minX: cx - 720,
      maxX: cx - 565,
      minZ: -560,
      maxZ: 145,
      cx: cx - 635,
      cz: -280,
      accentColor: '#fb7185',
    },
    {
      id: `${st.id}_sector_a`,
      stateId: st.id,
      name: 'Sector 1 · Education & Parks',
      shortName: 'Sector 1',
      subCity: st.capital,
      minX: cx - 565,
      maxX: cx - 210,
      minZ: -520,
      maxZ: -255,
      cx: cx - 390,
      cz: -365,
      accentColor: '#4ade80',
    },
    {
      id: `${st.id}_sector_b`,
      stateId: st.id,
      name: 'Sector 2 · Sports Enclave',
      shortName: 'Sector 2',
      subCity: st.capital,
      minX: cx + 210,
      maxX: cx + 565,
      minZ: -520,
      maxZ: -205,
      cx: cx + 380,
      cz: -355,
      accentColor: '#22c55e',
    },
    {
      id: `${st.id}_sector_c`,
      stateId: st.id,
      name: 'Sector 3 · Civic Plaza',
      shortName: 'Sector 3',
      subCity: st.capital,
      minX: cx - 210,
      maxX: cx + 210,
      minZ: -520,
      maxZ: -295,
      cx,
      cz: -395,
      accentColor: '#818cf8',
    },
    {
      id: `${st.id}_medical_colony`,
      stateId: st.id,
      name: 'Health & Services Colony',
      shortName: 'Health Colony',
      subCity: st.capital,
      minX: cx - 565,
      maxX: cx - 220,
      minZ: -255,
      maxZ: -30,
      cx: cx - 385,
      cz: -135,
      accentColor: '#ef4444',
    },
    {
      id: `${st.id}_east_colony`,
      stateId: st.id,
      name: 'East Civic Colony',
      shortName: 'East Colony',
      subCity: st.capital,
      minX: cx + 220,
      maxX: cx + 565,
      minZ: -205,
      maxZ: -30,
      cx: cx + 405,
      cz: -120,
      accentColor: '#06b6d4',
    },
    {
      id: `${st.id}_transit_sector`,
      stateId: st.id,
      name: 'Terminal & Transit Sector',
      shortName: 'Transit Sector',
      subCity: st.capital,
      minX: cx - 720,
      maxX: cx + 720,
      minZ: 45,
      maxZ: 495,
      cx,
      cz: 220,
      accentColor: '#0ea5e9',
    },
    {
      id: `${st.id}_industrial_park`,
      stateId: st.id,
      name: 'Sector 4 · Industrial & IT Park',
      shortName: 'Sector 4',
      subCity: st.capital,
      minX: cx - 720,
      maxX: cx + 720,
      minZ: -960,
      maxZ: -520,
      cx,
      cz: -740,
      accentColor: '#a855f7',
    },
  ];

  // Add each named district residential colony (where 6 regional houses live!)
  st.districts.forEach((dist, dIdx) => {
    const dx = cx + (dIdx % 2 === 0 ? -125 : 125);
    const dz = -155 - Math.floor(dIdx / 2) * 76;
    zones.unshift({
      id: `${st.id}_col_d${dIdx}`,
      stateId: st.id,
      name: `${dist.name} Colony`,
      shortName: dist.name,
      subCity: st.capital,
      minX: dx - 72,
      maxX: dx + 72,
      minZ: dz - 36,
      maxZ: dz + 38,
      cx: dx,
      cz: dz,
      accentColor: st.mapColor,
    });
  });

  return zones;
}

export function getColonyZonesForState(stateId: StateId): ColonyZoneDef[] {
  const cached = colonyCache.get(stateId);
  if (cached) return cached;
  const st = INDIAN_STATES.find((s) => s.id === stateId) ?? INDIAN_STATES[0];
  const built = buildColonyZonesForState(st);
  colonyCache.set(stateId, built);
  return built;
}

export function getColonyAtPosition(x: number, z: number): ColonyZoneDef {
  const st = getStateAtX(x);
  const zones = getColonyZonesForState(st.id);
  for (const zDef of zones) {
    if (x >= zDef.minX && x <= zDef.maxX && z >= zDef.minZ && z <= zDef.maxZ) {
      return zDef;
    }
  }
  // Nearest colony in this state by Euclidean distance to center
  let best = zones[0];
  let bestD = Infinity;
  for (const zDef of zones) {
    const d = Math.hypot(x - zDef.cx, z - zDef.cz);
    if (d < bestD) {
      bestD = d;
      best = zDef;
    }
  }
  return best;
}

function resolveLocalityName(st: IndianStateDef, colony: ColonyZoneDef, x: number): string {
  if (st.id === 'jk') {
    if (colony.subCity === 'Jammu' || x >= JAMMU_CITY_X - 660) return 'Jammu';
    if (colony.subCity === 'Gulmarg') return 'Gulmarg';
    if (colony.subCity === 'Pahalgam') return 'Pahalgam';
    return 'Srinagar';
  }
  return st.name;
}

function buildAddressesForState(st: IndianStateDef): AddressEntry[] {
  const entries: AddressEntry[] = [];
  const counters: Record<AddressCategory, number> = {
    shop: 0,
    house: 0,
    public: 0,
    park: 0,
    zoo: 0,
    airport: 0,
    station: 0,
    bus_stand: 0,
    hospital: 0,
  };

  const pushEntry = (
    id: string,
    name: string,
    category: AddressCategory,
    x: number,
    z: number,
    subType?: string,
    buildingKey?: string,
    customColonyName?: string,
  ) => {
    counters[category] += 1;
    const num = counters[category];
    const colonyZone = getColonyAtPosition(x, z);
    const colony = customColonyName ?? colonyZone.name;
    const locality = resolveLocalityName(st, colonyZone, x);
    let buildingNo = `Plot No. ${num}`;
    if (category === 'shop') buildingNo = `Shop No. ${num}`;
    else if (category === 'house') buildingNo = `House No. ${num}`;
    else if (category === 'public') buildingNo = `Bldg No. ${num}`;
    else if (category === 'hospital') buildingNo = `Med Block ${num}`;
    else if (category === 'park') buildingNo = `Park Gate ${num}`;
    else if (category === 'zoo') buildingNo = `Zoo Gate ${num}`;
    else if (category === 'airport') buildingNo = `Terminal A${num}`;
    else if (category === 'station') buildingNo = `Platform Stn ${num}`;
    else if (category === 'bus_stand') buildingNo = `Bay Terminal ${num}`;

    const fullAddress = `${buildingNo}, ${colony}, ${locality}`;
    const entry: AddressEntry = {
      id,
      name,
      buildingNo,
      colony,
      locality,
      fullAddress,
      stateId: st.id,
      stateName: st.name,
      category,
      subType,
      x: Math.round(x * 10) / 10,
      z: Math.round(z * 10) / 10,
      searchText: `${name} ${buildingNo} ${colony} ${locality} ${st.name} ${st.capital} ${subType ?? ''} ${category}`.toLowerCase(),
    };
    entries.push(entry);
    buildingAddressLookup.set(id, entry);
    if (buildingKey) {
      buildingAddressLookup.set(buildingKey, entry);
    }
  };

  if (st.id === 'jk') {
    // 1. Travel Terminals (Srinagar & Jammu Airports, Railway Stations, ISBT Bus Stands)
    for (const subX of [0, JAMMU_CITY_X]) {
      const terms = getJkTerminalsForSubregion(subX);
      pushEntry(terms.airport.id, terms.airport.name, 'airport', terms.airport.x, terms.airport.z, 'Intl / Domestic Airport', terms.airport.id);
      pushEntry(terms.station.id, terms.station.name, 'station', terms.station.x, terms.station.z, 'Railway Junction', terms.station.id);
      pushEntry(terms.bus_stand.id, terms.bus_stand.name, 'bus_stand', terms.bus_stand.x, terms.bus_stand.z, 'ISBT Coach Terminal', terms.bus_stand.id);
    }

    // 2. Parks & Zoo & Funland
    for (const pk of JK_LAYOUT.parks) {
      pushEntry(
        `jk_park_${pk.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}`,
        pk.name,
        'park',
        pk.cx,
        pk.cz,
        'Public Park & Garden',
      );
    }
    pushEntry('jk_alpine_zoo', JK_LAYOUT.zoo.name, 'zoo', JK_LAYOUT.zoo.lodgeX, JK_LAYOUT.zoo.lodgeZ, 'Wildlife Zoo', 'zoo_lodge');
    pushEntry('jk_funland_park', JK_LAYOUT.amusementPark.name, 'park', JK_LAYOUT.amusementPark.cx, JK_LAYOUT.amusementPark.cz, 'Amusement Park');

    // 3. Key Civic Landmarks (School, Hospital, University, Showroom, Sports Club, Gym, Banks, Shrines, Hotels, Barracks)
    pushEntry('jk_hospital_main', JK_LAYOUT.hospital.name, 'hospital', JK_LAYOUT.hospital.x, JK_LAYOUT.hospital.z, 'Multi-Specialty Hospital', 'hospital_main');
    pushEntry('jk_school_main', JK_LAYOUT.school.name, 'public', JK_LAYOUT.school.x, JK_LAYOUT.school.z, 'School', 'school_main');
    pushEntry('jk_university_main', JK_LAYOUT.university.name, 'public', JK_LAYOUT.university.x, JK_LAYOUT.university.z, 'University', 'university_main');
    pushEntry('jk_showroom_main', JK_LAYOUT.showroom.name, 'shop', JK_LAYOUT.showroom.x, JK_LAYOUT.showroom.z, 'Auto Showroom', JK_LAYOUT.showroom.id);
    pushEntry('jk_sports_club', JK_LAYOUT.sportsClub.name, 'public', JK_LAYOUT.sportsClub.clubhouseX, JK_LAYOUT.sportsClub.clubhouseZ, 'Sports Club', JK_LAYOUT.sportsClub.id);
    pushEntry('jk_gym_main', JK_LAYOUT.gym.name, 'public', JK_LAYOUT.gym.x, JK_LAYOUT.gym.z, 'Fitness Gym', JK_LAYOUT.gym.id);
    for (const bk of JK_LAYOUT.banks) {
      pushEntry(bk.id, bk.name, 'public', bk.x, bk.z, 'Bank', bk.id);
    }
    for (const rs of JK_LAYOUT.religiousSites) {
      pushEntry(rs.id, rs.name, 'public', rs.x, rs.z, rs.kind === 'temple' ? 'Temple' : rs.kind === 'mosque' ? 'Mosque' : rs.kind === 'church' ? 'Church' : 'Gurudwara', rs.id);
    }
    JK_LAYOUT.hotels.forEach((ht, idx) => {
      pushEntry(`jk_hotel_${idx}`, ht.name, 'public', ht.x, ht.z, 'Hotel & Resort', `hotel_${idx}`);
    });
    for (const bar of JK_LAYOUT.militaryCamp.barracks) {
      pushEntry(`jk_${bar.id}`, bar.name, 'public', bar.x, bar.z, 'Military Camp', bar.id);
    }
    pushEntry('jk_heritage_manor_bldg', 'Grand Vintage Heritage Mansion', 'house', -1180, -360, 'Historic Luxury Estate', 'city_heritage_mansion', 'Grand Vintage Heritage Estate');
    pushEntry('jk_pinewood_forest', 'Pinewood Royal Forest Reserve', 'park', -1360, -480, 'Dense Woodland Forest', undefined, 'Pinewood Royal Forest');

    // 4. All City Shops & Houses from getCityLayout(1).buildings
    JK_LAYOUT.buildings.forEach((b, idx) => {
      if (b.isShop) {
        const sub = SHOP_SUBTYPE_LABEL[b.shopKind ?? 'grocery_store'] ?? 'Retail Shop';
        pushEntry(`jk_city_shop_${idx}`, b.name, 'shop', b.x, b.z, sub, `city_shop_${idx}`);
      } else {
        pushEntry(`jk_city_house_${idx}`, b.name, 'house', b.x, b.z, 'Residential Home', `city_house_${idx}`);
      }
    });

    // 5. Outer Civic & Commerce buildings in J&K
    const jkCivic = getCivicPlotsForState('jk');
    for (const { spec, dx, dz } of jkCivic) {
      const x = dx;
      const z = dz;
      const isHosp = spec.id === 'hospital' || spec.id === 'clinic' || spec.id === 'dispensary' || spec.id === 'diagnostic_lab' || spec.id === 'veterinary_clinic';
      const isShop = spec.id === 'pharmacy';
      const cat: AddressCategory = isShop ? 'shop' : isHosp ? 'hospital' : 'public';
      pushEntry(
        `jk_civic_${spec.id}`,
        `${spec.name} (J&K)`,
        cat,
        x,
        z,
        CIVIC_CATEGORY_LABELS[spec.category],
        isShop ? 'jk_civic_pharmacy' : `jk_civic_door_${spec.id}`,
      );
    }
    const jkCom = getCommercePlotsForState(st);
    for (const { spec, plot } of jkCom) {
      const x = plot.dx;
      const z = plot.dz;
      let cat: AddressCategory = 'public';
      if (SHOP_SPECS_SET.has(spec.id)) cat = 'shop';
      else if (spec.id === 'bus_station') cat = 'bus_stand';
      else if (spec.id === 'railway_station_osm') cat = 'station';
      else if (spec.id === 'airport_terminal_osm') cat = 'airport';
      pushEntry(
        `jk_com_${spec.id}`,
        `${spec.name} (J&K)`,
        cat,
        x,
        z,
        SHOP_SUBTYPE_LABEL[spec.id] ?? COMMERCE_CATEGORY_LABELS[spec.category],
        `jk_com_${spec.id}`,
      );
    }

    // 6. Srinagar & Jammu Eco Botanical Gardens / Wildlife Sanctuaries from macroWorldPack
    for (const baseX of [0, JAMMU_CITY_X]) {
      const geoBaseX = baseX - 520;
      const geoZ = -345;
      const fabric = getStateCultureFabric('jk');
      const cityTag = baseX === 0 ? 'Srinagar' : 'Jammu';
      pushEntry(`jk_${cityTag.toLowerCase()}_sanctuary`, `${fabric.protectedArea} (${cityTag})`, 'park', geoBaseX + 98, geoZ + 8, 'Wildlife Sanctuary');
      pushEntry(`jk_${cityTag.toLowerCase()}_botanical`, `${cityTag} Botanical Garden`, 'park', geoBaseX + 122, geoZ + 8, 'Botanical Garden');
    }
  } else {
    const cx = st.centerX;

    // 1. State Travel Terminals
    for (const mode of ['flight', 'train', 'bus'] as const) {
      const term = getTerminalForState(st.id, mode, cx);
      const cat: AddressCategory = mode === 'flight' ? 'airport' : mode === 'train' ? 'station' : 'bus_stand';
      const sub = mode === 'flight' ? 'Airport' : mode === 'train' ? 'Railway Station' : 'Central Bus Stand';
      pushEntry(term.id, term.name, cat, term.x, term.z, sub, term.id);
    }

    // 2. State Urban Hub Buildings (exact coordinates matching indiaStatesBuilder.ts lines 729-739)
    pushEntry(`${st.id}_hub_school`, `${st.name} Public School`, 'public', cx - 58, -76, 'Public School', `${st.id}_school_${Math.round(cx - 58)}_-76`);
    pushEntry(`${st.id}_hub_hospital`, `${st.name} Central Hospital`, 'hospital', cx + 58, -76, 'Central Hospital', `${st.id}_hospital_${Math.round(cx + 58)}_-76`);
    pushEntry(`${st.id}_hub_university`, `${st.name} University`, 'public', cx - 112, -76, 'University', `${st.id}_university_${Math.round(cx - 112)}_-76`);
    pushEntry(`${st.id}_hub_hotel`, `${st.name} Royal Hotel`, 'public', cx + 112, -76, 'Hotel', `${st.id}_hotel_${Math.round(cx + 112)}_-76`);
    pushEntry(`${st.id}_hub_bank`, `${st.name} National Bank`, 'public', cx - 54, 76, 'Bank', `${st.id}_bank_${Math.round(cx - 54)}_76`);
    pushEntry(`${st.id}_hub_skyline`, `${st.name} Skyline Tower`, 'public', cx + 56, 76, 'Skyscraper', `${st.id}_skyscraper_${Math.round(cx + 56)}_76`);
    pushEntry(`${st.id}_hub_armory`, `${st.capital} Armory & Gun Store`, 'shop', cx - 102, 76, 'Armory & Gear', `${st.id}_armory_${Math.round(cx - 102)}_76`);
    pushEntry(`${st.id}_hub_pub`, `${st.capital} Neon Pub & Lounge`, 'public', cx + 104, 76, 'Pub & Lounge', `${st.id}_pub_${Math.round(cx + 104)}_76`);
    pushEntry(`${st.id}_hub_fruit`, `${st.capital} ${st.fruits[0]} Market`, 'shop', cx, -44, 'Fruit Market', `${st.id}_fruit_market_${Math.round(cx)}_-44`);

    // 3. Macro Parks & Zoo (exact coordinates matching macroWorldPack.ts lines 355-367)
    const geoBaseX = cx - 260;
    const geoZ = -345;
    const fabric = getStateCultureFabric(st.id);
    pushEntry(`${st.id}_sanctuary`, fabric.protectedArea, 'park', geoBaseX + 98, geoZ + 8, 'National Park & Sanctuary');
    pushEntry(`${st.id}_botanical`, `${st.capital} Botanical Garden`, 'park', geoBaseX + 122, geoZ + 8, 'Botanical Garden');
    pushEntry(`${st.id}_city_zoo`, `${st.capital} City Zoo`, 'zoo', geoBaseX + 146, geoZ + 8, 'City Zoo');

    // 4. All State Districts Residential Houses (exact coordinates matching indiaStatesBuilder.ts lines 762-790)
    st.districts.forEach((dist, dIdx) => {
      const dx = cx + (dIdx % 2 === 0 ? -125 : 125);
      const dz = -155 - Math.floor(dIdx / 2) * 76;
      const colonyName = `${dist.name} Colony`;
      for (let h = 0; h < 6; h++) {
        const col = h % 3;
        const row = Math.floor(h / 3);
        const hx = dx + (col - 1) * 16;
        const hz = dz + (row === 0 ? -12 : 12);
        pushEntry(
          `${st.id}_d${dIdx}_h${h}`,
          `${dist.name} Residence`,
          'house',
          hx,
          hz,
          dist.peopleStyle,
          `${st.id}_d${dIdx}_h${h}`,
          colonyName,
        );
      }
    });

    // 5. All Distributed Civic Buildings
    const civicPlots = getCivicPlotsForState(st.id);
    for (const { spec, dx, dz } of civicPlots) {
      const x = cx + dx;
      const z = dz;
      const isHosp = spec.id === 'hospital' || spec.id === 'clinic' || spec.id === 'dispensary' || spec.id === 'diagnostic_lab' || spec.id === 'veterinary_clinic';
      const isShop = spec.id === 'pharmacy';
      const cat: AddressCategory = isShop ? 'shop' : isHosp ? 'hospital' : 'public';
      pushEntry(
        `${st.id}_civic_${spec.id}`,
        `${spec.name} (${st.capital})`,
        cat,
        x,
        z,
        CIVIC_CATEGORY_LABELS[spec.category],
        isShop ? `${st.id}_civic_pharmacy` : `${st.id}_civic_door_${spec.id}`,
      );
    }

    // 6. All Distributed Commerce & Walk-In Shops
    const comPlots = getCommercePlotsForState(st);
    for (const { spec, plot } of comPlots) {
      const x = plot.worldAbs ? plot.dx : cx + plot.dx;
      const z = plot.dz;
      let cat: AddressCategory = 'public';
      if (SHOP_SPECS_SET.has(spec.id)) cat = 'shop';
      else if (spec.id === 'bus_station') cat = 'bus_stand';
      else if (spec.id === 'railway_station_osm') cat = 'station';
      else if (spec.id === 'airport_terminal_osm') cat = 'airport';
      pushEntry(
        `${st.id}_com_${spec.id}`,
        `${spec.name} (${st.capital})`,
        cat,
        x,
        z,
        SHOP_SUBTYPE_LABEL[spec.id] ?? COMMERCE_CATEGORY_LABELS[spec.category],
        `${st.id}_com_${spec.id}`,
      );
    }
  }

  stateAddressCache.set(st.id, entries);
  return entries;
}

export function getAddressEntriesForState(stateId: StateId): AddressEntry[] {
  const cached = stateAddressCache.get(stateId);
  if (cached) return cached;
  const st = INDIAN_STATES.find((s) => s.id === stateId) ?? INDIAN_STATES[0];
  return buildAddressesForState(st);
}

export function getAllAddressEntries(): AddressEntry[] {
  if (allAddressesCache) return allAddressesCache;
  const all: AddressEntry[] = [];
  for (const st of INDIAN_STATES) {
    all.push(...getAddressEntriesForState(st.id));
  }
  allAddressesCache = all;
  return all;
}

export function getAddressForBuildingKey(key: string): AddressEntry | undefined {
  const hit = buildingAddressLookup.get(key);
  if (hit) return hit;
  getAllAddressEntries();
  return buildingAddressLookup.get(key);
}

export function getAddressNearCoords(stateId: StateId, x: number, z: number, maxDist = 8): AddressEntry | undefined {
  const list = getAddressEntriesForState(stateId);
  let best: AddressEntry | undefined;
  let bestD = maxDist;
  for (const item of list) {
    const d = Math.hypot(item.x - x, item.z - z);
    if (d < bestD) {
      bestD = d;
      best = item;
    }
  }
  return best;
}

export function getNearestAddressAtPosition(x: number, z: number): {
  colony: ColonyZoneDef;
  nearest: AddressEntry | null;
  distanceM: number;
  districtName: string;
} {
  const st = getStateAtX(x);
  const colony = getColonyAtPosition(x, z);
  const entries = getAddressEntriesForState(st.id);
  let best: AddressEntry | null = null;
  let bestD = Infinity;
  for (const e of entries) {
    const d = Math.hypot(e.x - x, e.z - z);
    if (d < bestD) {
      bestD = d;
      best = e;
    }
  }
  const distInfo = getDistrictAtPosition(x, z);
  return {
    colony,
    nearest: best,
    distanceM: Number.isFinite(bestD) ? Math.round(bestD) : 0,
    districtName: distInfo.district.name,
  };
}

export interface AddressSearchResult {
  entry: AddressEntry;
  distanceM: number;
}

export function searchAddressDirectory(
  query: string,
  playerX: number,
  playerZ: number,
  category: AddressCategory | 'all' = 'all',
  stateFilterId: StateId | 'all' = 'all',
  limit = 60,
): AddressSearchResult[] {
  const q = query.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const pool =
    stateFilterId !== 'all'
      ? getAddressEntriesForState(stateFilterId)
      : tokens.length === 0
        ? getAddressEntriesForState(getStateAtX(playerX).id)
        : getAllAddressEntries();

  const matches: AddressSearchResult[] = [];
  for (const entry of pool) {
    if (category !== 'all' && entry.category !== category) continue;
    if (tokens.length > 0) {
      let ok = true;
      for (const tok of tokens) {
        if (!entry.searchText.includes(tok)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }
    const dist = Math.round(Math.hypot(entry.x - playerX, entry.z - playerZ));
    matches.push({ entry, distanceM: dist });
  }

  matches.sort((a, b) => a.distanceM - b.distanceM);
  return matches.slice(0, limit);
}

export function formatDistanceMeters(meters: number): string {
  const m = Math.max(0, Math.round(meters));
  if (m < 1000) return `${m} m`;
  return `${m.toLocaleString('en-IN')} m`;
}
