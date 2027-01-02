export type StateId = 'jk';

export interface DistrictDef {
  id: string;
  name: string;
  places: string[];
  fruits: string[];
  shops: string[];
  peopleNames: string[];
  peopleStyle: string;
  offsetX: number;
}

export interface IndianStateDef {
  id: StateId;
  name: string;
  hindiName: string;
  kind: 'state' | 'ut';
  region: 'North' | 'West' | 'Central' | 'East';
  capital: string;
  stationName: string;
  airportName: string;
  centerX: number;
  startX: number;
  endX: number;
  temperatureC: number;
  climateLabel: string;
  snowFactor: number;
  hasCoast: boolean;
  hasMetro?: boolean;
  isIsland?: boolean;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunIntensity: number;
  groundHex: number;
  wallHex: number;
  roofHex: number;
  accentHex: number;
  mapColor: string;
  urbanLabel: string;
  ruralLabel: string;
  landmarkName: string;
  landmarkStyle: 'dome' | 'tower' | 'palace' | 'stupa' | 'arch' | 'lighthouse' | 'pagoda' | 'gate' | 'temple';
  summary: string;
  famousFood: string;
  fruits: string[];
  shops: string[];
  peopleNames: string[];
  coatPalette: number[];
  language: string;
  districts: DistrictDef[];
}

import { NATIONAL_RAIL_END_X, WORLD_CONFIG } from './worldConfig';

// Compact seamless India Corridor — every one of India's 28 States + 8 Union Territories!
export const STATE_SPACING: number = WORLD_CONFIG.stateSpacing;
export const FIRST_OTHER_STATE_X: number = WORLD_CONFIG.firstOtherStateX;
export const NATIONAL_RAIL_START_X: number = WORLD_CONFIG.nationalRailStartX;
export { NATIONAL_RAIL_END_X };
export const OCEAN_START_Z: number = WORLD_CONFIG.oceanStartZ;

interface RawStateEntry {
  id: StateId;
  name: string;
  hindiName: string;
  kind: 'state' | 'ut';
  region: IndianStateDef['region'];
  capital: string;
  stationName: string;
  airportName: string;
  temperatureC: number;
  climateLabel: string;
  snowFactor: number;
  hasCoast: boolean;
  isIsland?: boolean;
  skyHex: number;
  fogHex: number;
  fogDensity: number;
  sunIntensity: number;
  groundHex: number;
  wallHex: number;
  roofHex: number;
  accentHex: number;
  mapColor: string;
  landmarkName: string;
  landmarkStyle: IndianStateDef['landmarkStyle'];
  summary: string;
  famousFood: string;
  fruits: string[];
  shops: string[];
  peopleNames: string[];
  coatPalette: number[];
  language: string;
  districts: Array<{ name: string; places: string[]; style: string }>;
}

const RAW_STATES: RawStateEntry[] = [
  {
    id: 'jk', name: 'Jammu & Kashmir', hindiName: 'जम्मू और कश्मीर', kind: 'ut', region: 'North',
    capital: 'Srinagar', stationName: 'Srinagar', airportName: 'Srinagar Intl Airport',
    temperatureC: -2, climateLabel: 'Heavy Snowfall', snowFactor: 1.0, hasCoast: false,
    skyHex: 0xbdd7ee, fogHex: 0xcfe0ee, fogDensity: 0.00072, sunIntensity: 1.65,
    groundHex: 0xeaf2f8, wallHex: 0xd9cbb8, roofHex: 0x3b4956, accentHex: 0x38bdf8, mapColor: '#60a5fa',
    landmarkName: 'Dal Lake & Shankaracharya', landmarkStyle: 'dome',
    summary: 'Snow-capped Himalayan union territory famous for Dal Lake, shikaras, saffron fields, and warm hospitality.',
    famousFood: 'Rogan Josh, Kahwa & Rajma Chawal', fruits: ['Kashmiri Apples', 'Saffron', 'Walnuts', 'Cherries'],
    shops: ['Pashmina Emporium', 'Walnut Craft House', 'Dry Fruit Bazaar', 'Armory Gear Store'],
    peopleNames: ['Bilal', 'Tariq', 'Farooq', 'Amina', 'Rohan', 'Kavita'],
    coatPalette: [0x8b2e35, 0x295645, 0x2e4568, 0xb87e28], language: 'Kashmiri, Dogri, Urdu, Hindi',
    districts: [
      { name: 'Srinagar', places: ['Lal Chowk', 'Dal Boulevard', 'Hazratbal'], style: 'Wooden carved heritage' },
      { name: 'Jammu', places: ['Raghunath Bazaar', 'Gandhi Nagar', 'Tawi Riverfront'], style: 'Warm stone plazas' },
      { name: 'Baramulla', places: ['Gulmarg', 'Tangmarg', 'Sopore'], style: 'Alpine timber cottages' },
      { name: 'Anantnag', places: ['Pahalgam', 'Verinag', 'Kokernag'], style: 'Meadow hill lodges' },
    ],
  },
];

const METRO_STATE_IDS = new Set<StateId>([]);

export const INDIAN_STATES: IndianStateDef[] = RAW_STATES.map((raw, idx) => {
  const centerX = idx === 0 ? 0 : FIRST_OTHER_STATE_X + (idx - 1) * STATE_SPACING;
  const firstBoundaryX = FIRST_OTHER_STATE_X - STATE_SPACING * 0.5;
  const startX = idx === 0 ? -1200 : idx === 1 ? firstBoundaryX : centerX - STATE_SPACING * 0.5;
  const endX = idx === 0 ? firstBoundaryX : idx === RAW_STATES.length - 1 ? centerX + STATE_SPACING * 0.5 : centerX + STATE_SPACING * 0.5;
  return {
    id: raw.id,
    name: raw.name,
    hindiName: raw.hindiName,
    kind: raw.kind,
    region: raw.region,
    capital: raw.capital,
    stationName: raw.stationName,
    airportName: raw.airportName,
    centerX,
    startX,
    endX,
    temperatureC: raw.temperatureC,
    climateLabel: raw.climateLabel,
    snowFactor: raw.snowFactor,
    hasCoast: raw.hasCoast,
    hasMetro: METRO_STATE_IDS.has(raw.id),
    isIsland: raw.isIsland,
    skyHex: raw.skyHex,
    fogHex: raw.fogHex,
    fogDensity: raw.fogDensity,
    sunIntensity: raw.sunIntensity,
    groundHex: raw.groundHex,
    wallHex: raw.wallHex,
    roofHex: raw.roofHex,
    accentHex: raw.accentHex,
    mapColor: raw.mapColor,
    urbanLabel: `${raw.capital} City`,
    ruralLabel: `${raw.districts[raw.districts.length - 1].name} Village`,
    landmarkName: raw.landmarkName,
    landmarkStyle: raw.landmarkStyle,
    summary: raw.summary,
    famousFood: raw.famousFood,
    fruits: raw.fruits,
    shops: raw.shops,
    peopleNames: raw.peopleNames,
    coatPalette: raw.coatPalette,
    language: raw.language,
    districts: raw.districts.map((d, dIdx) => ({
      id: `${raw.id}_d${dIdx}`,
      name: d.name,
      places: d.places,
      fruits: raw.fruits,
      shops: raw.shops,
      peopleNames: raw.peopleNames,
      peopleStyle: d.style,
      offsetX: (dIdx - (raw.districts.length - 1) * 0.5) * 4200,
    })),
  };
});

export function getStateAtX(x: number): IndianStateDef {
  for (const st of INDIAN_STATES) {
    if (x >= st.startX && x < st.endX) return st;
  }
  return x < 0 ? INDIAN_STATES[0] : INDIAN_STATES[INDIAN_STATES.length - 1];
}

export function getDistrictAtPosition(x: number, z: number): { state: IndianStateDef; district: DistrictDef; subPlace: string } {
  const state = getStateAtX(x);
  let best = state.districts[0];
  let bestD = Infinity;
  for (const d of state.districts) {
    const dist = Math.abs(x - (state.centerX + d.offsetX));
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  const placeIdx = Math.abs(Math.round(z / 90)) % best.places.length;
  return { state, district: best, subPlace: best.places[placeIdx] };
}

export function getNationalStationPositions(): Array<{ state: IndianStateDef; x: number; z: number }> {
  return INDIAN_STATES.map((st) => ({
    state: st,
    x: st.id === 'jk' ? 240 : st.centerX,
    z: 240,
  }));
}

export interface RouteComparisonResult {
  fromState: IndianStateDef;
  toState: IndianStateDef;
  distanceKm: number;
  modes: Array<{
    mode: 'flight' | 'train' | 'sawari' | 'drive';
    label: string;
    durationMin: number;
    fareRs: number;
    fastest: boolean;
    note: string;
  }>;
}

export function computeRouteComparison(currentX: number, targetState: IndianStateDef): RouteComparisonResult {
  const fromState = getStateAtX(currentX);
  const rawUnits = Math.abs(targetState.centerX - currentX);
  const distanceKm = Math.max(12, Math.round((rawUnits / STATE_SPACING) * 200));
  const flightMin = Math.max(4, Math.round(distanceKm / 14));
  const trainMin = Math.max(12, Math.round(distanceKm / 2.6));
  const sawariMin = Math.max(15, Math.round(distanceKm / 1.9));
  const driveMin = Math.max(10, Math.round(distanceKm / 2.2));
  return {
    fromState,
    toState: targetState,
    distanceKm,
    modes: [
      {
        mode: 'flight',
        label: `Aeroplane (${targetState.airportName})`,
        durationMin: flightMin,
        fareRs: 1800 + Math.round(distanceKm * 1.6),
        fastest: true,
        note: 'Fastest way across India — direct sky corridor',
      },
      {
        mode: 'train',
        label: `National Express (${targetState.stationName})`,
        durationMin: trainMin,
        fareRs: 220 + Math.round(distanceKm * 0.4),
        fastest: false,
        note: 'Scenic railway linking Srinagar & Jammu',
      },
      {
        mode: 'sawari',
        label: 'Sawari Interstate Big Bus',
        durationMin: sawariMin,
        fareRs: 180 + Math.round(distanceKm * 0.55),
        fastest: false,
        note: 'Big AC coach picks you up right where you stand',
      },
      {
        mode: 'drive',
        label: 'Drive / Chalo Highway',
        durationMin: driveMin,
        fareRs: 120 + Math.round(distanceKm * 1.2),
        fastest: false,
        note: 'Flexible road trip with urban & village stops',
      },
    ],
  };
}

export interface SyllabusQuiz {
  question: string;
  options: string[];
  correctIdx: number;
  explanation: string;
}

export interface ClassCurriculum {
  grade: number;
  gradeLabel: string;
  subject: string;
  topic: string;
  keyPoints: string[];
  formulaOrFact: string;
  teacherName: string;
  quiz: SyllabusQuiz;
}

export const SCHOOL_SYLLABUS: ClassCurriculum[] = [
  {
    grade: 1, gradeLabel: 'Class 1st', subject: 'Maths & Phonics', topic: 'Counting, Addition & Vowels',
    keyPoints: ['Numbers 1 to 100 in order; skip counting by 2s and 5s.', 'Simple addition puts two groups together (4 + 3 = 7).', 'English vowels are A, E, I, O, U.'],
    formulaOrFact: '4 + 3 = 7   |   Vowels: A, E, I, O, U', teacherName: 'Ms. Sunita',
    quiz: { question: 'If you have 6 pencils and get 4 more, how many pencils do you have?', options: ['8', '9', '10', '12'], correctIdx: 2, explanation: 'Adding 6 + 4 gives 10 pencils in total.' },
  },
  {
    grade: 2, gradeLabel: 'Class 2nd', subject: 'Maths & EVS', topic: 'Place Value & Plants Around Us',
    keyPoints: ['Left digit shows Tens and right shows Ones.', 'Plants need sunlight, water, air, and soil.', 'Roots absorb water while leaves make food.'],
    formulaOrFact: '47 = 4 Tens + 7 Ones', teacherName: 'Mr. Rajiv',
    quiz: { question: 'Which part of a plant absorbs water from the soil?', options: ['Flower', 'Leaf', 'Root', 'Fruit'], correctIdx: 2, explanation: 'Roots anchor the plant and pull water from soil.' },
  },
  {
    grade: 3, gradeLabel: 'Class 3rd', subject: 'Science & Maths', topic: 'Multiplication & States of Matter',
    keyPoints: ['Multiplication is fast repeated addition (3 × 4 = 12).', 'Matter has 3 states: Solid, Liquid, and Gas.', 'Ice melts to water and boils into steam.'],
    formulaOrFact: 'Ice → Water → Steam (Heat Added)', teacherName: 'Ms. Meera',
    quiz: { question: 'What is 7 × 8?', options: ['48', '54', '56', '64'], correctIdx: 2, explanation: 'Seven groups of eight equals 56.' },
  },
  {
    grade: 4, gradeLabel: 'Class 4th', subject: 'Geography & Science', topic: 'Water Cycle & Indian Rivers',
    keyPoints: ['Evaporation → Condensation → Precipitation.', 'Major rivers: Ganga, Yamuna, Indus, Brahmaputra, Godavari.', 'Animals adapt to snow, desert, and coastal climates.'],
    formulaOrFact: 'Evaporation → Condensation → Precipitation', teacherName: 'Mr. Farooq',
    quiz: { question: 'Which process turns vapour into clouds?', options: ['Condensation', 'Freezing', 'Digestion', 'Melting'], correctIdx: 0, explanation: 'Water vapour cools high in the sky and condenses into clouds.' },
  },
  {
    grade: 5, gradeLabel: 'Class 5th', subject: 'Maths & Astronomy', topic: 'Fractions & Solar System',
    keyPoints: ['A fraction shows equal parts of a whole (1/2 = 50%).', 'Earth orbits the Sun every 365.25 days.', 'Eight planets orbit our Sun.'],
    formulaOrFact: '1/2 + 1/4 = 3/4   |   3rd Planet: Earth', teacherName: 'Ms. Priya',
    quiz: { question: 'Which is the largest planet in our Solar System?', options: ['Earth', 'Mars', 'Jupiter', 'Saturn'], correctIdx: 2, explanation: 'Jupiter is the largest gas giant.' },
  },
  {
    grade: 6, gradeLabel: 'Class 6th', subject: 'Physics & History', topic: 'Light, Shadows & Indus Valley',
    keyPoints: ['Light travels in straight lines.', 'Harappa & Mohenjo-daro had planned grid roads and drainage.', 'Perimeter = 2(l + b), Area = l × b.'],
    formulaOrFact: 'Perimeter = 2(l + b)   |   Area = l × b', teacherName: 'Mr. Deepak',
    quiz: { question: 'Area of a room 8 m long and 5 m wide?', options: ['13 m²', '26 m²', '40 m²', '45 m²'], correctIdx: 2, explanation: 'Area = 8 × 5 = 40 m².' },
  },
  {
    grade: 7, gradeLabel: 'Class 7th', subject: 'Biology & Maths', topic: 'Photosynthesis & Integers',
    keyPoints: ['CO₂ + water + sunlight → glucose + oxygen.', 'Chlorophyll inside leaves traps sunlight.', 'Two negative numbers multiplied give a positive.'],
    formulaOrFact: '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂', teacherName: 'Ms. Kavita',
    quiz: { question: 'Which gas is released during photosynthesis?', options: ['Nitrogen', 'Oxygen', 'CO', 'Helium'], correctIdx: 1, explanation: 'Plants release oxygen during photosynthesis.' },
  },
  {
    grade: 8, gradeLabel: 'Class 8th', subject: 'Physics & Civics', topic: 'Force, Pressure & Constitution',
    keyPoints: ['Pressure = Force / Area.', 'Friction opposes motion between surfaces.', 'The Indian Constitution guarantees Fundamental Rights.'],
    formulaOrFact: 'P = F / A   [Pascal]', teacherName: 'Mr. Harpreet',
    quiz: { question: '100 N force over 4 m² gives what pressure?', options: ['25 Pa', '40 Pa', '96 Pa', '400 Pa'], correctIdx: 0, explanation: 'P = 100 / 4 = 25 Pa.' },
  },
  {
    grade: 9, gradeLabel: 'Class 9th', subject: 'Physics & Maths', topic: 'Newton’s Laws & Linear Equations',
    keyPoints: ['1st Law: Inertia.', '2nd Law: F = m × a.', '3rd Law: Equal and opposite reaction.'],
    formulaOrFact: 'F = m · a   |   v = u + a · t', teacherName: 'Dr. Anand',
    quiz: { question: 'Force to accelerate 10 kg at 3 m/s²?', options: ['3 N', '13 N', '30 N', '33 N'], correctIdx: 2, explanation: 'F = 10 × 3 = 30 N.' },
  },
  {
    grade: 10, gradeLabel: 'Class 10th (Board)', subject: 'Physics & Algebra', topic: 'Ohm’s Law & Quadratics',
    keyPoints: ['Ohm’s Law: V = I · R.', 'Pythagoras theorem: a² + b² = c².', 'Quadratic formula finds roots of ax² + bx + c = 0.'],
    formulaOrFact: 'V = I · R   |   x = (-b ± √(b² - 4ac)) / 2a', teacherName: 'Prof. Sharma',
    quiz: { question: '12 V driving 2 A has what resistance?', options: ['2 Ω', '6 Ω', '10 Ω', '24 Ω'], correctIdx: 1, explanation: 'R = V / I = 12 / 2 = 6 Ω.' },
  },
  {
    grade: 11, gradeLabel: 'Class 11th', subject: 'Physics & Chemistry', topic: 'Projectile Motion & Ideal Gas',
    keyPoints: ['Max projectile range occurs at 45°.', 'KE = ½mv².', 'Ideal Gas Law: PV = nRT.'],
    formulaOrFact: 'PV = nRT   |   KE = ½ m v²', teacherName: 'Prof. Bilal',
    quiz: { question: 'Best launch angle for maximum horizontal range?', options: ['30°', '45°', '60°', '90°'], correctIdx: 1, explanation: 'sin(2θ) peaks at θ = 45°.' },
  },
  {
    grade: 12, gradeLabel: 'Class 12th (Board)', subject: 'Calculus & EM', topic: 'Derivatives, Faraday & DNA',
    keyPoints: ['d/dx(xⁿ) = n·xⁿ⁻¹.', 'Changing magnetic flux induces EMF.', 'DNA uses A, T, C, G base pairs.'],
    formulaOrFact: 'd/dx(xⁿ) = n·xⁿ⁻¹   |   ε = -dΦ/dt', teacherName: 'Dr. Nair',
    quiz: { question: 'What is d/dx(x³)?', options: ['x²', '2x²', '3x²', '3x³'], correctIdx: 2, explanation: 'Power rule gives 3x².' },
  },
  {
    grade: 13, gradeLabel: 'University CS', subject: 'Algorithms & Systems', topic: 'Big-O & Pathfinding',
    keyPoints: ['Hash maps give O(1) average lookup.', 'Binary search runs in O(log n).', 'A* / Dijkstra route vehicles around obstacles.'],
    formulaOrFact: 'O(1) < O(log n) < O(n) < O(n log n) < O(n²)', teacherName: 'Dr. Kulkarni',
    quiz: { question: 'Time complexity of Binary Search?', options: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], correctIdx: 1, explanation: 'It halves the search space each step.' },
  },
];

export function getFloorDescription(kind: string, floor: number, totalFloors: number): string {
  if (kind === 'school' || kind === 'university') {
    if (floor >= 1 && floor <= 12) {
      const c = SCHOOL_SYLLABUS[floor - 1];
      return `${c.gradeLabel} · ${c.subject}`;
    }
    return kind === 'university' ? `University Wing · Hall ${floor}` : `Activity Floor ${floor}`;
  }
  if (kind === 'armory') return floor === 1 ? 'Sports Armory & Tactical Gear Desk' : `Safety Training Floor ${floor}`;
  if (kind === 'pub') return floor === 1 ? 'Main Pub Lounge & DJ Stage' : `Rooftop Terrace · F${floor}`;
  if (kind === 'fruit_market') return 'Fresh Regional Fruit Market';
  if (kind === 'hospital') return floor === 1 ? 'Emergency & Reception' : floor === 10 ? 'Intensive Care Unit (ICU)' : `Hospital Ward · F${floor}`;
  if (kind === 'hotel' || kind === 'resort') return floor === 1 ? 'Grand Lobby' : floor === totalFloors ? 'Rooftop Lounge' : `Deluxe Suites · F${floor}`;
  if (kind === 'airport') return floor === 1 ? 'Arrivals & Flight Desk' : floor === totalFloors ? 'Air Traffic Control Tower' : `Departure Gate · F${floor}`;
  if (kind === 'bank') return floor === 1 ? 'Teller Hall' : floor === 2 ? 'Safe Vault' : `Wealth Advisory · F${floor}`;
  if (kind === 'station') return floor === 1 ? 'Main Platform' : floor === totalFloors ? 'Rail Control Room' : `Passenger Hall · F${floor}`;
  if (kind === 'skyscraper') return floor === 1 ? 'Marble Lobby' : floor === totalFloors ? 'Sky Observatory' : `Corporate Wing · F${floor}`;
  if (kind === 'primary_school') return floor === 1 ? 'Classrooms & Courtyard' : `Upper Classrooms · F${floor}`;
  if (kind === 'secondary_school') return floor === 1 ? 'Classrooms & Office' : floor === 2 ? 'Science Labs' : `Senior Wing · F${floor}`;
  if (kind === 'madrasa') return 'Prayer Hall & Reading Desks';
  if (kind === 'coaching_center') return `Lecture Room · F${floor}`;
  if (kind === 'kindergarten') return 'Play Room & Activity Yard';
  if (kind === 'government_office') return floor === 1 ? 'Public Reception & Desks' : `Department Wing · F${floor}`;
  if (kind === 'municipal_office') return 'Service Counters & Queue Hall';
  if (kind === 'police_station') return 'Front Desk & Duty Room';
  if (kind === 'fire_station') return 'Fire Engine Bay & Equipment';
  if (kind === 'post_office') return 'Postal Counter & Sorting';
  if (kind === 'courthouse') return 'Courtroom & Corridor';
  if (kind === 'town_hall') return 'Council Meeting Hall';
  if (kind === 'clinic') return 'Consultation & Waiting Room';
  if (kind === 'dispensary') return 'Dispensary Room';
  if (kind === 'pharmacy') return 'Pharmacy Counter';
  if (kind === 'diagnostic_lab') return 'Sample Lab & Blood Bank';
  if (kind === 'veterinary_clinic') return 'Veterinary Exam Room';
  if (kind === 'sports_hall') return 'Indoor Sports Court';
  if (kind === 'swimming_pool') return 'Pool Hall & Lanes';
  if (kind === 'stadium') return 'Stadium Pitch & Stands';
  if (kind === 'cricket_pavilion') return 'Pavilion & Changing Room';
  if (kind === 'cinema') return 'Cinema Foyer & Screen';
  if (kind === 'theatre') return 'Auditorium & Stage';
  if (kind === 'shrine') return 'Sanctum Chamber';
  if (kind === 'monastery') return 'Prayer Hall & Altar';
  if (kind === 'museum') return 'Exhibition Galleries';
  if (kind === 'art_gallery') return 'Art Gallery Rooms';
  if (kind === 'cultural_center') return 'Cultural Stage & Hall';
  if (kind === 'marketplace') return 'Bazaar Lanes & Stalls';
  if (kind === 'supermarket') return 'Grocery Aisles & Checkout';
  if (kind === 'mall') return floor === 1 ? 'Grand Atrium & Plaza' : `Shopping Level ${floor}`;
  if (kind === 'cafe') return 'Cafe Counter & Seating';
  if (kind === 'bakery') return 'Bakery Counter & Oven';
  if (kind === 'grocery_store') return 'Convenience Counter & Racks';
  if (kind === 'clothing_store') return 'Apparel Racks & Fitting Area';
  if (kind === 'electronics_shop') return 'Gadgets & Display Floor';
  if (kind === 'barber') return 'Barber Chairs & Mirrors';
  if (kind === 'tailor') return 'Stitching Workroom';
  if (kind === 'laundry') return 'Washing & Pressing Room';
  if (kind === 'guest_house') return floor === 1 ? 'Reception & Lounge' : `Guest Rooms · F${floor}`;
  if (kind === 'houseboat') return 'Floating Deck & Cedar Suites';
  if (kind === 'petrol_pump') return 'Fuel Station Kiosk';
  if (kind === 'bus_station') return 'Ticket Hall & Waiting Bays';
  if (kind === 'metro_station') return 'Metro Concourse & Fare Gates';
  if (kind === 'parking_garage') return `Parking Level ${floor}`;
  if (kind === 'public_toilet') return 'Restroom Block';
  if (kind === 'atm_booth') return '24h ATM Kiosk';
  if (kind === 'telecom_exchange') return 'Switching & Server Room';
  if (kind === 'internet_hub') return 'Data Center Server Hall';
  if (kind === 'company_office') return floor === 1 ? 'Reception & Lobby' : `Open-Plan Office · F${floor}`;
  if (kind === 'it_park') return floor === 1 ? 'Security Lobby & Atrium' : `Tech Wing · Floor ${floor}`;
  if (kind === 'coworking_space') return floor === 1 ? 'Hot Desks & Lounge' : `Quiet Pods · F${floor}`;
  if (kind === 'call_center') return floor === 1 ? 'Security Desk & Bays' : `Operations Cubicles · F${floor}`;
  if (kind === 'newspaper_office') return floor === 1 ? 'Dispatch & Reception' : 'Editorial Newsroom';
  if (kind === 'lawyer_office') return 'Client Consultation Office';
  if (kind === 'factory') return 'Main Manufacturing Floor';
  if (kind === 'warehouse') return 'Storage Racks & Loading Bay';
  if (kind === 'cold_storage') return 'Cold Chamber & Apple Crates';
  if (kind === 'handicraft_workshop') return 'Artisan Looms & Display';
  if (kind === 'carpentry_workshop') return 'Timber Benches & Workshop';
  if (kind === 'community_hall') return 'Main Meeting Hall';
  if (kind === 'wedding_hall') return floor === 1 ? 'Grand Banquet Stage & Hall' : 'Balcony Seating';
  if (kind === 'exhibition_center') return 'Exhibition Pavilions & Stalls';
  if (kind === 'social_care_home') return floor === 1 ? 'Common Room & Dining' : `Care Rooms · F${floor}`;
  return floor === 1 ? 'Main Floor' : `Level ${floor}`;
}

export interface SongSpec {
  id: number;
  title: string;
  artist: string;
  genre: string;
  bpm: number;
  durationSec: number;
  scaleHz: number[];
  waveform: OscillatorType;
  seed: number;
  hasBeats: boolean;
}

const GENRE_CONFIGS: Array<{
  genre: string;
  artists: string[];
  wordsA: string[];
  wordsB: string[];
  bpmRange: [number, number];
  scale: number[];
  waveform: OscillatorType;
  hasBeats: boolean;
}> = [
  { genre: 'Kashmiri', artists: ['Ameer Jan', 'Rouf Collective', 'Dal Strings', 'Shireen Bano', 'Gulmarg Echo'], wordsA: ['Chinar', 'Dal', 'Shikara', 'Saffron', 'Barfani', 'Jhelum', 'Zabarwan', 'Pahalgam', 'Nishat', 'Wular'], wordsB: ['Breeze', 'Evening', 'Raag', 'Echoes', 'Mist', 'Moonlight', 'Sails', 'Memories', 'Dawn', 'Melody'], bpmRange: [82, 108], scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], waveform: 'triangle', hasBeats: true },
  { genre: 'Punjabi', artists: ['Diljit Vibes', 'Amritsar Beat', 'Dhol Kings', 'Jassi Flow', 'Patiala Brass'], wordsA: ['Mustard', 'Bhangra', 'Dhol', 'Sher', 'Satluj', 'Highway', 'Gidha', 'Patiala', 'Jatt', 'Velvet'], wordsB: ['Pulse', 'Groove', 'Night', 'Anthem', 'Bounce', 'Drive', 'Vibes', 'Fever', 'Beats', 'Drop'], bpmRange: [112, 134], scale: [293.66, 329.63, 369.99, 440.0, 493.88, 587.33], waveform: 'sawtooth', hasBeats: true },
  { genre: 'Bollywood', artists: ['Arijit Mood', 'Shreya Tone', 'Kishore Retro', 'Mumbai Tape', 'Rhythm Express'], wordsA: ['Barish', 'Sitara', 'Dil', 'Safar', 'Chandni', 'Sapna', 'Hawa', 'Khwab', 'Raasta', 'Pal'], wordsB: ['Ki Raat', 'Tera', 'Suhana', 'Reprise', 'Lofi', 'Unplugged', 'Symphony', 'Story', 'Theme', 'Forever'], bpmRange: [92, 122], scale: [246.94, 277.18, 329.63, 369.99, 415.3, 493.88], waveform: 'triangle', hasBeats: true },
  { genre: 'Raga', artists: ['Pt. Raghav', 'Sitar Sabha', 'Bansuri Mist', 'Yaman Ensemble', 'Morning Alap'], wordsA: ['Yaman', 'Bhairavi', 'Desh', 'Malkauns', 'Bageshri', 'Todi', 'Kedar', 'Hamsadhwani', 'Darbari', 'Pahadi'], wordsB: ['Alap', 'Bandish', 'Taal', 'Sitar', 'Flute', 'Santoor', 'Sarod', 'Dawn', 'Dusk', 'Meditation'], bpmRange: [64, 88], scale: [220.0, 246.94, 277.18, 329.63, 369.99, 440.0], waveform: 'sine', hasBeats: false },
  { genre: 'Lo-Fi', artists: ['Chai & Rain', 'Study Desk', 'Late Train', 'Pixel Clouds', 'Kashmir Tape'], wordsA: ['Rainy', 'Warm', 'Cozy', 'Midnight', 'Quiet', 'Dreamy', 'Window', 'Paper', 'Soft', 'Amber'], wordsB: ['Study', 'Loop', 'Coffee', 'Notebook', 'Glow', 'Drift', 'Waves', 'Lantern', 'Hours', 'Beats'], bpmRange: [70, 88], scale: [261.63, 311.13, 349.23, 392.0, 466.16, 523.25], waveform: 'sine', hasBeats: true },
  { genre: 'Bhajan', artists: ['Kashi Mandali', 'Prabhat Sur', 'Aarti Ensemble', 'Shanti Dham', 'Sufi Noor'], wordsA: ['Om', 'Govind', 'Shiv', 'Aarti', 'Ganga', 'Prabhat', 'Karuna', 'Bhakti', 'Anand', 'Noor'], wordsB: ['Dhyan', 'Kirtan', 'Vandana', 'Dhun', 'Chant', 'Arti', 'Prarthana', 'Shanti', 'Stuti', 'Sagar'], bpmRange: [74, 96], scale: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25], waveform: 'triangle', hasBeats: true },
  { genre: 'Rajasthani', artists: ['Thar Strings', 'Jaisalmer Folk', 'Marwar Choir', 'Desert Winds', 'Pink City Troupe'], wordsA: ['Kesariya', 'Thar', 'Dunes', 'Hawa', 'Padharo', 'Rang', 'Jharokha', 'Camel', 'Moomal', 'Saffron'], wordsB: ['Folk', 'Caravan', 'Sunset', 'Rhythm', 'Sand', 'Ballad', 'Dance', 'Palace', 'Sarangi', 'Song'], bpmRange: [98, 120], scale: [293.66, 329.63, 349.23, 440.0, 493.88, 587.33], waveform: 'sawtooth', hasBeats: true },
  { genre: 'Garba', artists: ['Navrang Dandiya', 'Ahmedabad Beat', 'Rann Circle', 'Vadodara Drums', 'Aarti Rhythm'], wordsA: ['Dandiya', 'Garba', 'Rann', 'Navrang', 'Kutch', 'Diya', 'Rangilo', 'Amdavad', 'Tara', 'Utsav'], wordsB: ['Night', 'Raas', 'Spin', 'Fever', 'Claps', 'Festival', 'Taal', 'Spark', 'Circle', 'Energy'], bpmRange: [118, 140], scale: [261.63, 293.66, 329.63, 349.23, 440.0, 523.25], waveform: 'triangle', hasBeats: true },
  { genre: 'South Coastal', artists: ['Marina Waves', 'Kochi Beats', 'Goa Lounge', 'Carnatic Pulse', 'Coral FM'], wordsA: ['Marina', 'Lagoon', 'Coconut', 'Sunset', 'Coral', 'Monsoon', 'Harbor', 'Palm', 'Breeze', 'Tide'], wordsB: ['Groove', 'Drift', 'Waves', 'Echo', 'Lounge', 'Evening', 'Dance', 'Sail', 'Vibes', 'Tune'], bpmRange: [92, 118], scale: [246.94, 277.18, 329.63, 369.99, 440.0, 493.88], waveform: 'triangle', hasBeats: true },
  { genre: 'Pub Club', artists: ['DJ Kabir', 'Neon Lounge', 'Mumbai Bass', 'Bengaluru Club', 'Goa Trance'], wordsA: ['Neon', 'Bassline', 'Midnight', 'Rooftop', 'Laser', 'Velvet', 'Pulse', 'Horizon', 'Skyline', 'Starlight'], wordsB: ['Mix', 'Drop', 'Club', 'Party', 'Bounce', 'Night', 'FM', 'Rave', 'Beat', 'Flow'], bpmRange: [120, 138], scale: [220.0, 261.63, 329.63, 392.0, 440.0, 523.25], waveform: 'sawtooth', hasBeats: true },
];

let cachedCatalog: SongSpec[] | null = null;

export function getMusicCatalog(): SongSpec[] {
  if (cachedCatalog) return cachedCatalog;
  const list: SongSpec[] = [];
  let id = 1;
  for (let gIdx = 0; gIdx < GENRE_CONFIGS.length; gIdx++) {
    const g = GENRE_CONFIGS[gIdx];
    for (let i = 0; i < 120; i++) {
      const a = g.wordsA[i % g.wordsA.length];
      const b = g.wordsB[(i * 3 + Math.floor(i / 10)) % g.wordsB.length];
      const vol = i >= 100 ? ' III' : i >= 50 ? ' II' : i >= 20 ? ` #${i - 19}` : '';
      const artist = g.artists[(i + gIdx) % g.artists.length];
      const span = g.bpmRange[1] - g.bpmRange[0];
      const bpm = g.bpmRange[0] + ((i * 7 + gIdx * 11) % (span + 1));
      const durationSec = 148 + ((i * 19 + gIdx * 31) % 140);
      list.push({
        id: id++,
        title: `${a} ${b}${vol}`,
        artist,
        genre: g.genre,
        bpm,
        durationSec,
        scaleHz: g.scale,
        waveform: g.waveform,
        seed: id * 2654435761,
        hasBeats: g.hasBeats,
      });
    }
  }
  cachedCatalog = list;
  return list;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet: string;
  actionStateId?: StateId;
}

export function searchGoogleKnowledge(query: string, currentX = 0): SearchResultItem[] {
  const q = query.trim().toLowerCase();
  const base: SearchResultItem[] = [];

  for (const st of INDIAN_STATES) {
    const dist = Math.abs(Math.round(((st.centerX - currentX) / STATE_SPACING) * 200));
    base.push({
      title: `${st.name} (${st.kind === 'ut' ? 'UT' : 'State'}) — ${dist === 0 ? 'Current Location' : `${dist} km away`}`,
      url: `india.gov.in/${st.id}`,
      snippet: `${st.temperatureC}°C · ${st.climateLabel}. Fruits: ${st.fruits.join(', ')}. Districts: ${st.districts.map((d) => d.name).join(', ')}. Fastest: Aeroplane to ${st.airportName}.`,
      actionStateId: st.id,
    });
  }
  for (const c of SCHOOL_SYLLABUS) {
    base.push({
      title: `${c.gradeLabel}: ${c.topic} (${c.subject})`,
      url: `ncert.nic.in/syllabus/class-${c.grade}`,
      snippet: `${c.formulaOrFact} — ${c.keyPoints[0]}`,
    });
  }

  if (!q) return base.slice(0, 6);
  const hits = base.filter(
    (item) =>
      item.title.toLowerCase().includes(q) ||
      item.snippet.toLowerCase().includes(q) ||
      item.url.toLowerCase().includes(q),
  );
  if (hits.length > 0) return hits.slice(0, 8);
  return [
    {
      title: `Search results for "${query.trim()}"`,
      url: `search.in/india/${encodeURIComponent(q)}`,
      snippet: `Explore all 28 States & 8 UTs! Try typing any destination like "Goa", "Kerala", "Mumbai", "Andaman", "Ladakh", or "Class 10" to see the fastest route & flight options.`,
    },
  ];
}
