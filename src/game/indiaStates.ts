export type StateId =
  | 'jk'
  | 'ladakh'
  | 'hp'
  | 'punjab'
  | 'chandigarh'
  | 'uttarakhand'
  | 'haryana'
  | 'delhi'
  | 'rajasthan'
  | 'up'
  | 'bihar'
  | 'jharkhand'
  | 'wb'
  | 'sikkim'
  | 'assam'
  | 'arunachal'
  | 'meghalaya'
  | 'nagaland'
  | 'manipur'
  | 'mizoram'
  | 'tripura'
  | 'odisha'
  | 'chhattisgarh'
  | 'mp'
  | 'gujarat'
  | 'daman_diu'
  | 'maharashtra'
  | 'goa'
  | 'telangana'
  | 'ap'
  | 'karnataka'
  | 'kerala'
  | 'tn'
  | 'puducherry'
  | 'lakshadweep'
  | 'andaman';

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
  region: 'North' | 'West' | 'Central' | 'East' | 'North-East' | 'South' | 'Islands';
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
  {
    id: 'ladakh', name: 'Ladakh', hindiName: 'लद्दाख', kind: 'ut', region: 'North',
    capital: 'Leh', stationName: 'Leh Alpine Hub', airportName: 'Kushok Bakula Airport',
    temperatureC: -7, climateLabel: 'Crisp High-Altitude', snowFactor: 0.75, hasCoast: false,
    skyHex: 0x7cb9e8, fogHex: 0xc2d8ea, fogDensity: 0.0005, sunIntensity: 2.35,
    groundHex: 0xc9b39a, wallHex: 0xf4efe6, roofHex: 0x8b2e35, accentHex: 0xf59e0b, mapColor: '#93c5fd',
    landmarkName: 'Shanti Stupa & Pangong', landmarkStyle: 'pagoda',
    summary: 'High-altitude Himalayan cold desert lined with prayer flags, monasteries, and deep sapphire lakes.',
    famousFood: 'Thukpa, Momos & Butter Tea', fruits: ['Ladakhi Apricots', 'Sea Buckthorn', 'Himalayan Apples'],
    shops: ['Monastery Craft Shop', 'Bike Gear Rental', 'Pashmina Loom'],
    peopleNames: ['Tashi', 'Dorjee', 'Rigzin', 'Pema', 'Sonam'],
    coatPalette: [0x991b1b, 0xd97706, 0x334155, 0x0f766e], language: 'Ladakhi, Tibetan, Hindi',
    districts: [
      { name: 'Leh', places: ['Leh Market', 'Shanti Ridge', 'Choglamsar'], style: 'Whitewashed monastery stone' },
      { name: 'Kargil', places: ['Suru Valley', 'Dras Pass', 'Zanskar Gate'], style: 'Mountain brick terraces' },
    ],
  },
  {
    id: 'hp', name: 'Himachal Pradesh', hindiName: 'हिमाचल प्रदेश', kind: 'state', region: 'North',
    capital: 'Shimla', stationName: 'Kalka-Shimla Jn', airportName: 'Bhuntar Airport',
    temperatureC: 9, climateLabel: 'Pine Mountain Breeze', snowFactor: 0.35, hasCoast: false,
    skyHex: 0xa6d5f2, fogHex: 0xd0e2ea, fogDensity: 0.00058, sunIntensity: 2.0,
    groundHex: 0x6f9960, wallHex: 0xf1e8d8, roofHex: 0x8b3a2e, accentHex: 0x10b981, mapColor: '#34d399',
    landmarkName: 'Shimla Ridge Church & Pine Hills', landmarkStyle: 'temple',
    summary: 'Cedar-covered Himalayan state with hillside toy trains, apple orchards, and cozy wooden cafes.',
    famousFood: 'Siddu, Dham & Chana Madra', fruits: ['Shimla Red Apples', 'Plums', 'Peaches', 'Kiwis'],
    shops: ['Kullu Shawl House', 'Orchard Fruit Stall', 'Mountain Bakery'],
    peopleNames: ['Vikram', 'Ananya', 'Devender', 'Priya', 'Harsh'],
    coatPalette: [0x15803d, 0x991b1b, 0x1d4ed8, 0xd97706], language: 'Pahari, Hindi',
    districts: [
      { name: 'Shimla', places: ['Mall Road', 'The Ridge', 'Kufri'], style: 'Colonial sloped gables' },
      { name: 'Kullu', places: ['Manali', 'Kasol', 'Solang Valley'], style: 'Deodar timber chalets' },
      { name: 'Kangra', places: ['Dharamshala', 'McLeod Ganj', 'Palampur'], style: 'Tea-garden villas' },
    ],
  },
  {
    id: 'punjab', name: 'Punjab', hindiName: 'पंजाब', kind: 'state', region: 'North',
    capital: 'Chandigarh', stationName: 'Amritsar Jn', airportName: 'Sri Guru Ram Dass Airport',
    temperatureC: 29, climateLabel: 'Warm Mustard Plains', snowFactor: 0, hasCoast: false,
    skyHex: 0xb0d9f0, fogHex: 0xe3e6c8, fogDensity: 0.00042, sunIntensity: 2.35,
    groundHex: 0x7ea644, wallHex: 0xfef3c7, roofHex: 0xb45309, accentHex: 0xeab308, mapColor: '#84cc16',
    landmarkName: 'Golden Sanctuary & Sarovar', landmarkStyle: 'dome',
    summary: 'Land of five rivers celebrated for fertile wheat and mustard fields, golden architecture, and bhangra.',
    famousFood: 'Makki di Roti & Sarson da Saag', fruits: ['Kinnow Oranges', 'Guavas', 'Mangoes', 'Melons'],
    shops: ['Phulkari Textile Store', 'Tractor & Auto Hub', 'Lassi & Sweet Corner'],
    peopleNames: ['Harpreet', 'Gurmeet', 'Simran', 'Jaspreet', 'Maninder'],
    coatPalette: [0xeab308, 0x15803d, 0x2563eb, 0xdc2626], language: 'Punjabi, Hindi',
    districts: [
      { name: 'Amritsar', places: ['Hall Bazaar', 'Heritage Street', 'Wagah Rd'], style: 'Marble golden arches' },
      { name: 'Ludhiana', places: ['Model Town', 'Sarabha Nagar', 'Clock Tower'], style: 'Bustling urban markets' },
      { name: 'Jalandhar', places: ['Sports Market', 'Model House', 'Rama Mandi'], style: 'Bright concrete villas' },
    ],
  },
  {
    id: 'chandigarh', name: 'Chandigarh', hindiName: 'चंडीगढ़', kind: 'ut', region: 'North',
    capital: 'Chandigarh', stationName: 'Chandigarh Jn', airportName: 'Shaheed Bhagat Singh Intl',
    temperatureC: 28, climateLabel: 'Pleasant Grid City', snowFactor: 0, hasCoast: false,
    skyHex: 0x9bd2f2, fogHex: 0xdce8e0, fogDensity: 0.00038, sunIntensity: 2.3,
    groundHex: 0x7ea35a, wallHex: 0xe2e8f0, roofHex: 0x334155, accentHex: 0x06b6d4, mapColor: '#2dd4bf',
    landmarkName: 'Open Hand & Sukhna Lake', landmarkStyle: 'arch',
    summary: 'Modernist planned city known for wide tree-lined sectors, Sukhna Lake, and manicured Rock Garden.',
    famousFood: 'Chole Bhature & Stuffed Kulcha', fruits: ['Mangoes', 'Lychees', 'Sweet Lime'],
    shops: ['Sector 17 Plaza', 'Designer Boutique', 'Modern Café Lounge'],
    peopleNames: ['Aarav', 'Neha', 'Kabir', 'Ritu', 'Sidharth'],
    coatPalette: [0x0284c7, 0x475569, 0x0f766e, 0xe11d48], language: 'Punjabi, Hindi, English',
    districts: [
      { name: 'Central Sector', places: ['Sector 17', 'Sukhna Promenade', 'Rose Garden'], style: 'Brutalist concrete & glass' },
      { name: 'IT Park', places: ['Rajiv Gandhi Tech', 'Manimajra', 'Elante District'], style: 'Sleek glass campuses' },
    ],
  },
  {
    id: 'uttarakhand', name: 'Uttarakhand', hindiName: 'उत्तराखंड', kind: 'state', region: 'North',
    capital: 'Dehradun', stationName: 'Dehradun Jn', airportName: 'Jolly Grant Airport',
    temperatureC: 17, climateLabel: 'Misty Foothills', snowFactor: 0.25, hasCoast: false,
    skyHex: 0xb2d8f0, fogHex: 0xd6e6df, fogDensity: 0.00054, sunIntensity: 2.1,
    groundHex: 0x5c8a52, wallHex: 0xf4efe6, roofHex: 0x3b6e4c, accentHex: 0x22c55e, mapColor: '#4ade80',
    landmarkName: 'Rishikesh Suspension Bridge', landmarkStyle: 'temple',
    summary: 'Devbhoomi of sacred rivers, valley treks, peaceful ashrams, and emerald Himalayan foothills.',
    famousFood: 'Kafuli, Bal Mithai & Aloo Ke Gutke', fruits: ['Kumaon Apples', 'Malta Oranges', 'Apricots'],
    shops: ['Yoga & Herb Center', 'Woolen Handicrafts', 'River Gear Outfitter'],
    peopleNames: ['Pankaj', 'Meenakshi', 'Deepak', 'Shweta', 'Gaurav'],
    coatPalette: [0x0f766e, 0xd97706, 0x1e3a8a, 0x8b2e35], language: 'Garhwali, Kumaoni, Hindi',
    districts: [
      { name: 'Dehradun', places: ['Rajpur Road', 'Clock Tower', 'Mussoorie Mall'], style: 'Hill colonial brick' },
      { name: 'Nainital', places: ['Naini Lake', 'Bhimtal', 'Haldwani'], style: 'Slate-roofed lakeside homes' },
      { name: 'Haridwar', places: ['Har Ki Pauri', 'Rishikesh', 'Tapovan'], style: 'Sacred ghat sandstone' },
    ],
  },
  {
    id: 'haryana', name: 'Haryana', hindiName: 'हरियाणा', kind: 'state', region: 'North',
    capital: 'Chandigarh', stationName: 'Gurugram Jn', airportName: 'Hisar Airport',
    temperatureC: 33, climateLabel: 'Dry Sunny Plains', snowFactor: 0, hasCoast: false,
    skyHex: 0xc2def0, fogHex: 0xe7dec6, fogDensity: 0.00044, sunIntensity: 2.4,
    groundHex: 0xb3a76b, wallHex: 0xe2e8f0, roofHex: 0x0f172a, accentHex: 0x06b6d4, mapColor: '#22d3ee',
    landmarkName: 'Cyber Hub Twin Glass Towers', landmarkStyle: 'tower',
    summary: 'Vibrant blend of futuristic Cyber City skyscrapers and proud agricultural heartland villages.',
    famousFood: 'Bajre ki Khichdi & Kadhi Pakora', fruits: ['Guavas', 'Ber', 'Sweet Melons', 'Mangoes'],
    shops: ['Cyber Electronics', 'Highway Dhaba Mart', 'Auto Showroom Row'],
    peopleNames: ['Vikas', 'Sunita', 'Sandeep', 'Pooja', 'Ajay'],
    coatPalette: [0x0891b2, 0x334155, 0x15803d, 0xb45309], language: 'Haryanvi, Hindi',
    districts: [
      { name: 'Gurugram', places: ['Cyber City', 'Golf Course Rd', 'MG Road'], style: 'Curved steel high-rises' },
      { name: 'Faridabad', places: ['Surajkund', 'Sector 15', 'Badkhal'], style: 'Industrial modern plazas' },
      { name: 'Rohtak', places: ['Model Town', 'Asthal Bohar', 'Tilyar'], style: 'Courtyard brick havelis' },
    ],
  },
  {
    id: 'delhi', name: 'Delhi NCR', hindiName: 'दिल्ली', kind: 'ut', region: 'North',
    capital: 'New Delhi', stationName: 'New Delhi Jn', airportName: 'Indira Gandhi Intl Airport',
    temperatureC: 35, climateLabel: 'Warm Capital Haze', snowFactor: 0, hasCoast: false,
    skyHex: 0xcbd5e1, fogHex: 0xe2d8c5, fogDensity: 0.0005, sunIntensity: 2.35,
    groundHex: 0x9b987a, wallHex: 0xd98a6c, roofHex: 0x475569, accentHex: 0xf43f5e, mapColor: '#fb7185',
    landmarkName: 'Kartavya War Arch Gate', landmarkStyle: 'gate',
    summary: 'India’s bustling capital blending sandstone imperial boulevards, metro hubs, and vibrant street food.',
    famousFood: 'Chole Kulche, Paranthas & Chaat', fruits: ['Alphonso Mangoes', 'Jamun', 'Pomegranates'],
    shops: ['Connaught Emporium', 'Chandni Spice Market', 'Metro Book Depot'],
    peopleNames: ['Arjun', 'Riya', 'Karan', 'Sakshi', 'Nikhil'],
    coatPalette: [0xe11d48, 0x1e293b, 0x2563eb, 0xd97706], language: 'Hindi, Punjabi, Urdu, English',
    districts: [
      { name: 'New Delhi', places: ['Connaught Place', 'India Gate', 'Lutyens Ave'], style: 'Sandstone colonnades' },
      { name: 'Old Delhi', places: ['Chandni Chowk', 'Jama Lane', 'Daryaganj'], style: 'Dense bazaar facades' },
      { name: 'South Delhi', places: ['Hauz Khas', 'Saket', 'Mehrauli'], style: 'Chic boutiques & pubs' },
    ],
  },
  {
    id: 'rajasthan', name: 'Rajasthan', hindiName: 'राजस्थान', kind: 'state', region: 'West',
    capital: 'Jaipur', stationName: 'Jaipur Pink Jn', airportName: 'Jaipur Intl Airport',
    temperatureC: 41, climateLabel: 'Hot Desert Dunes', snowFactor: 0, hasCoast: false,
    skyHex: 0xf2d3a8, fogHex: 0xe8c89b, fogDensity: 0.0005, sunIntensity: 2.6,
    groundHex: 0xd9a868, wallHex: 0xe07a5f, roofHex: 0x9a3412, accentHex: 0xf97316, mapColor: '#fb923c',
    landmarkName: 'Pink Hawa Palace & Thar Dunes', landmarkStyle: 'palace',
    summary: 'Royal desert state famous for sandstone forts, vibrant pink palaces, rolling dunes, and folk music.',
    famousFood: 'Dal Baati Churma & Ghevar', fruits: ['Desert Dates', 'Pomegranates', 'Kair Berries', 'Guavas'],
    shops: ['Blue Pottery Studio', 'Bandhani Textiles', 'Desert Spice Mart'],
    peopleNames: ['Mahendra', 'Kiran', 'Bhawani', 'Leela', 'Devraj'],
    coatPalette: [0xea580c, 0xd946ef, 0xeab308, 0xbe123c], language: 'Rajasthani, Marwari, Hindi',
    districts: [
      { name: 'Jaipur', places: ['Pink City', 'Johari Bazaar', 'Amber Rd'], style: 'Carved pink sandstone' },
      { name: 'Jodhpur', places: ['Blue City', 'Clock Square', 'Mandore'], style: 'Indigo limestone homes' },
      { name: 'Udaipur', places: ['Lake Pichola', 'City Promenade', 'Fateh Sagar'], style: 'White marble lakeside' },
      { name: 'Jaisalmer', places: ['Golden Fort', 'Sam Dunes', 'Patwon Lane'], style: 'Honey-yellow desert huts' },
    ],
  },
  {
    id: 'up', name: 'Uttar Pradesh', hindiName: 'उत्तर प्रदेश', kind: 'state', region: 'North',
    capital: 'Lucknow', stationName: 'Lucknow Charbagh Jn', airportName: 'Chaudhary Charan Singh Intl',
    temperatureC: 34, climateLabel: 'Warm River Plains', snowFactor: 0, hasCoast: false,
    skyHex: 0xc2d8e8, fogHex: 0xe4dcc8, fogDensity: 0.00046, sunIntensity: 2.35,
    groundHex: 0x8ea35a, wallHex: 0xf5efe6, roofHex: 0x8c5a3c, accentHex: 0xec4899, mapColor: '#f472b6',
    landmarkName: 'White Marble Dome Monument', landmarkStyle: 'dome',
    summary: 'Historic heartland of the Ganga & Yamuna featuring white marble wonders, ghats, and royal cuisine.',
    famousFood: 'Tunday Kebab, Petha & Banarasi Paan', fruits: ['Dasheri Mangoes', 'Allahabad Guavas', 'Amla'],
    shops: ['Chikankari Showroom', 'Brassware Market', 'Sweets & Petha House'],
    peopleNames: ['Aditya', 'Shalini', 'Ramesh', 'Pallavi', 'Vivek'],
    coatPalette: [0xf43f5e, 0x0f766e, 0xd97706, 0x1d4ed8], language: 'Hindi, Awadhi, Bhojpuri, Urdu',
    districts: [
      { name: 'Agra', places: ['Taj Ganj', 'Sadar Bazaar', 'Mehtab Park'], style: 'Mughal white marble' },
      { name: 'Lucknow', places: ['Hazratganj', 'Aminabad', 'Gomti Nagar'], style: 'Nawabi arched halls' },
      { name: 'Varanasi', places: ['Dashashwamedh Ghat', 'Assi', 'Godowlia'], style: 'Ancient riverside sandstone' },
      { name: 'Noida', places: ['Sector 18', 'Expressway Hub', 'Botanical Plaza'], style: 'Modern glass offices' },
    ],
  },
  {
    id: 'bihar', name: 'Bihar', hindiName: 'बिहार', kind: 'state', region: 'East',
    capital: 'Patna', stationName: 'Patna Ganga Jn', airportName: 'Jay Prakash Narayan Airport',
    temperatureC: 31, climateLabel: 'Humid Gangetic Plains', snowFactor: 0, hasCoast: false,
    skyHex: 0xbdd4e0, fogHex: 0xd5dfd8, fogDensity: 0.00048, sunIntensity: 2.2,
    groundHex: 0x739c57, wallHex: 0xefe5d4, roofHex: 0x7c4a2e, accentHex: 0xa855f7, mapColor: '#c084fc',
    landmarkName: 'Bodh Gaya Maha Stupa', landmarkStyle: 'stupa',
    summary: 'Ancient cradle of learning along the mighty Ganga, home to Nalanda heritage and fertile villages.',
    famousFood: 'Litti Chokha & Sattu Paratha', fruits: ['Shahi Lychees', 'Bhagalpuri Mangoes', 'Bananas'],
    shops: ['Madhubani Art Gallery', 'Tussar Silk Mart', 'Sattu & Spice Store'],
    peopleNames: ['Rakesh', 'Nisha', 'Santosh', 'Komal', 'Alok'],
    coatPalette: [0x9333ea, 0xd97706, 0x0f766e, 0xb91c1c], language: 'Hindi, Bhojpuri, Maithili, Magahi',
    districts: [
      { name: 'Patna', places: ['Marine Drive', 'Maurya Lok', 'Kankarbagh'], style: 'Gangetic brick promenades' },
      { name: 'Gaya', places: ['Bodh Gaya', 'Vishnupad Lane', 'Falgu Bank'], style: 'Terracotta stupa courtyards' },
      { name: 'Muzaffarpur', places: ['Lychee Gardens', 'Motijheel', 'Mithila Hub'], style: 'Orchard rural homes' },
    ],
  },
  {
    id: 'jharkhand', name: 'Jharkhand', hindiName: 'झारखंड', kind: 'state', region: 'East',
    capital: 'Ranchi', stationName: 'Ranchi Jn', airportName: 'Birsa Munda Airport',
    temperatureC: 28, climateLabel: 'Forested Plateau', snowFactor: 0, hasCoast: false,
    skyHex: 0xa9cfe0, fogHex: 0xd2dcd2, fogDensity: 0.00046, sunIntensity: 2.2,
    groundHex: 0x5c8549, wallHex: 0xe6ddd0, roofHex: 0x5f4634, accentHex: 0x16a34a, mapColor: '#4ade80',
    landmarkName: 'Hundru Falls & Tribal Arch', landmarkStyle: 'arch',
    summary: 'Land of forests, cascading waterfalls, mineral plateaus, and vibrant tribal art.',
    famousFood: 'Dhuska, Rugra & Thekua', fruits: ['Jackfruit', 'Wild Berries', 'Guavas', 'Mangoes'],
    shops: ['Sohrai Painting Studio', 'Bamboo Craft Mart', 'Mineral Gear Shop'],
    peopleNames: ['Hemant', 'Babita', 'Suresh', 'Anita', 'Manoj'],
    coatPalette: [0x15803d, 0xb45309, 0x334155, 0xdc2626], language: 'Hindi, Santali, Nagpuri',
    districts: [
      { name: 'Ranchi', places: ['Main Road', 'Kanke Dam', 'Morabadi'], style: 'Green plateau villas' },
      { name: 'Jamshedpur', places: ['Bistupur', 'Sakchi', 'Jubilee Park'], style: 'Planned steel-town blocks' },
    ],
  },
  {
    id: 'wb', name: 'West Bengal', hindiName: 'पश्चिम बंगाल', kind: 'state', region: 'East',
    capital: 'Kolkata', stationName: 'Howrah Jn', airportName: 'Netaji Subhas Intl Airport',
    temperatureC: 32, climateLabel: 'Humid Delta Breeze', snowFactor: 0, hasCoast: true,
    skyHex: 0xb5d3e3, fogHex: 0xd6dede, fogDensity: 0.0005, sunIntensity: 2.15,
    groundHex: 0x628c54, wallHex: 0xf7f0e2, roofHex: 0x7c3a2d, accentHex: 0xf59e0b, mapColor: '#fcd34d',
    landmarkName: 'Hooghly Steel Arch Bridge', landmarkStyle: 'arch',
    summary: 'Cultural river delta blending grand bridges, tramways, literature cafes, and Bay of Bengal shores.',
    famousFood: 'Rosogolla, Fish Curry & Mishti Doi', fruits: ['Himsagar Mangoes', 'Jackfruit', 'Coconuts', 'Guavas'],
    shops: ['College St Bookshop', 'Sweet Halwai Corner', 'Baluchari Silk House'],
    peopleNames: ['Sourav', 'Moumita', 'Anirban', 'Rituparna', 'Subhajit'],
    coatPalette: [0xf59e0b, 0xbe123c, 0x0f766e, 0x1e3a8a], language: 'Bengali, Hindi, English',
    districts: [
      { name: 'Kolkata', places: ['Park Street', 'Howrah Promenade', 'Salt Lake'], style: 'Heritage yellow arcades' },
      { name: 'Darjeeling', places: ['Tiger Hill', 'Tea Estates', 'Chowrasta'], style: 'Mist hillside bungalows' },
      { name: 'Digha', places: ['Sea Beach', 'Marine Quay', 'Mandarmani'], style: 'Coastal pastel lodges' },
    ],
  },
  {
    id: 'sikkim', name: 'Sikkim', hindiName: 'सिक्किम', kind: 'state', region: 'North-East',
    capital: 'Gangtok', stationName: 'Gangtok Sky Hub', airportName: 'Pakyong Airport',
    temperatureC: 11, climateLabel: 'Alpine Cloud Mist', snowFactor: 0.4, hasCoast: false,
    skyHex: 0xaad0e6, fogHex: 0xd5e3eb, fogDensity: 0.00062, sunIntensity: 1.9,
    groundHex: 0x4f7d4d, wallHex: 0xf4eee4, roofHex: 0x991b1b, accentHex: 0xef4444, mapColor: '#f87171',
    landmarkName: 'Rumtek Golden Pagoda', landmarkStyle: 'pagoda',
    summary: 'Organic mountain state ringed by orchids, misty prayer wheels, and dramatic Himalayan peaks.',
    famousFood: 'Thukpa, Gundruk & Steamed Momos', fruits: ['Sikkim Mandarin', 'Kiwi', 'Cardamom'],
    shops: ['Organic Tea House', 'Thangka Art Gallery', 'Trek Supply Shop'],
    peopleNames: ['Tenzing', 'Diki', 'Karma', 'Pema', 'Norden'],
    coatPalette: [0xb91c1c, 0xd97706, 0x15803d, 0x1e3a8a], language: 'Nepali, Sikkimese, Lepcha, English',
    districts: [
      { name: 'Gangtok', places: ['MG Marg', 'Enchey Ridge', 'Tsomgo Rd'], style: 'Pagoda-roofed terraces' },
      { name: 'Namchi', places: ['Temi Tea Garden', 'Samdruptse', 'Ravangla'], style: 'Orchid slope cottages' },
    ],
  },
  {
    id: 'assam', name: 'Assam', hindiName: 'असम', kind: 'state', region: 'North-East',
    capital: 'Dispur', stationName: 'Guwahati Jn', airportName: 'Lokpriya Gopinath Intl',
    temperatureC: 27, climateLabel: 'Lush Monsoon Valley', snowFactor: 0, hasCoast: false,
    skyHex: 0x9cc7db, fogHex: 0xcbdcd6, fogDensity: 0.00056, sunIntensity: 2.05,
    groundHex: 0x4c8044, wallHex: 0xf1ebd8, roofHex: 0x6b4226, accentHex: 0x10b981, mapColor: '#34d399',
    landmarkName: 'Brahmaputra River Gate', landmarkStyle: 'temple',
    summary: 'Emerald valley of the Brahmaputra famed for rolling tea gardens, silk looms, and wildlife reserves.',
    famousFood: 'Assam Laksa, Pitha & Masala Chai', fruits: ['Assam Lemons', 'Pineapples', 'Bananas', 'Jackfruit'],
    shops: ['Muga Silk Loom', 'Fresh Tea Factory', 'Bamboo Craft Stall'],
    peopleNames: ['Bhaskar', 'Priyanka', 'Dipankar', 'Bornali', 'Partha'],
    coatPalette: [0x15803d, 0xdc2626, 0xeab308, 0x0f766e], language: 'Assamese, Bodo, Hindi',
    districts: [
      { name: 'Guwahati', places: ['Fancy Bazaar', 'Brahmaputra Wharf', 'Dispur'], style: 'Sloped Assam-type homes' },
      { name: 'Jorhat', places: ['Tea Estates', 'Majuli Ferry', 'Gar Ali'], style: 'Timber veranda bungalows' },
    ],
  },
  {
    id: 'arunachal', name: 'Arunachal Pradesh', hindiName: 'अरुणाचल प्रदेश', kind: 'state', region: 'North-East',
    capital: 'Itanagar', stationName: 'Naharlagun Jn', airportName: 'Donyi Polo Airport',
    temperatureC: 15, climateLabel: 'Sunrise Mountain Mist', snowFactor: 0.3, hasCoast: false,
    skyHex: 0xf5d6bc, fogHex: 0xd9e1e6, fogDensity: 0.00056, sunIntensity: 2.15,
    groundHex: 0x528250, wallHex: 0xe6dac5, roofHex: 0x7c2d12, accentHex: 0xf97316, mapColor: '#fdba74',
    landmarkName: 'Tawang Sunrise Monastery', landmarkStyle: 'pagoda',
    summary: 'Land of the rising sun filled with orchid ridges, bamboo bridges, and golden monasteries.',
    famousFood: 'Thukpa, Bamboo Shoot Curry', fruits: ['Oranges', 'Kiwis', 'Persimmons', 'Apples'],
    shops: ['Tribal Handloom', 'Orchid Nursery', 'Mountain Cafe'],
    peopleNames: ['Tamo', 'Yani', 'Nabam', 'Kime', 'Joram'],
    coatPalette: [0xd97706, 0x991b1b, 0x15803d, 0x334155], language: 'Nyishi, Adi, Monpa, Hindi, English',
    districts: [
      { name: 'Itanagar', places: ['Ganga Lake', 'Ita Fort', 'Naharlagun'], style: 'Bamboo-gable hill buildings' },
      { name: 'Tawang', places: ['Monastery Ridge', 'Sela Pass', 'Bumla Rd'], style: 'Stone alpine sanctuaries' },
    ],
  },
  {
    id: 'meghalaya', name: 'Meghalaya', hindiName: 'मेघालय', kind: 'state', region: 'North-East',
    capital: 'Shillong', stationName: 'Shillong Ridge Hub', airportName: 'Umroi Airport',
    temperatureC: 18, climateLabel: 'Cloudy Rain Hills', snowFactor: 0, hasCoast: false,
    skyHex: 0x8ea9ba, fogHex: 0xbacbd4, fogDensity: 0.00072, sunIntensity: 1.75,
    groundHex: 0x3f7546, wallHex: 0xede6dc, roofHex: 0x2c4c3b, accentHex: 0x14b8a6, mapColor: '#2dd4bf',
    landmarkName: 'Living Root Falls Pavilion', landmarkStyle: 'temple',
    summary: 'Abode of clouds offering misty pine hills, crystal waterfalls, music cafes, and limestone caves.',
    famousFood: 'Jadoh, Dohneiiong & Hot Tea', fruits: ['Khasi Mandarins', 'Pineapples', 'Jackfruit', 'Plums'],
    shops: ['Vinyl & Guitar Café', 'Bamboo Basket Mart', 'Wild Honey Shop'],
    peopleNames: ['Banshan', 'Wanri', 'Pynsuk', 'Ibankhraw', 'Dapbiang'],
    coatPalette: [0x0f766e, 0x334155, 0xd97706, 0x7c3aed], language: 'Khasi, Garo, English',
    districts: [
      { name: 'Shillong', places: ['Police Bazaar', 'Umiam Lake', 'Laitumkhrah'], style: 'Tin-roof pine cottages' },
      { name: 'Cherrapunji', places: ['Sohra Falls', 'Mawsynram', 'Nohkalikai'], style: 'Rain-swept cliff lodges' },
    ],
  },
  {
    id: 'nagaland', name: 'Nagaland', hindiName: 'नागालैंड', kind: 'state', region: 'North-East',
    capital: 'Kohima', stationName: 'Dimapur Jn', airportName: 'Dimapur Airport',
    temperatureC: 20, climateLabel: 'Crisp Festival Hills', snowFactor: 0, hasCoast: false,
    skyHex: 0xa2c8de, fogHex: 0xd0dce0, fogDensity: 0.00052, sunIntensity: 2.05,
    groundHex: 0x568249, wallHex: 0xdfd3c0, roofHex: 0x7f1d1d, accentHex: 0xdc2626, mapColor: '#ef4444',
    landmarkName: 'Hornbill Festival Pavilion', landmarkStyle: 'pagoda',
    summary: 'Picturesque hill state celebrated for Hornbill heritage festivals, terraced valleys, and vibrant shawls.',
    famousFood: 'Smoked Pork Curry & Bamboo Rice', fruits: ['Passion Fruit', 'Naga Oranges', 'Pineapples'],
    shops: ['Naga Shawl Emporium', 'Wood Carving Studio', 'Coffee Roastery'],
    peopleNames: ['Kevil', 'Alem', 'Imkong', 'Temsu', 'Khuvi'],
    coatPalette: [0xdc2626, 0x111827, 0xd97706, 0x15803d], language: 'English, Nagamese, Ao',
    districts: [
      { name: 'Kohima', places: ['Kisama Village', 'Main Town', 'Dzukou Trail'], style: 'Carved timber peak halls' },
      { name: 'Dimapur', places: ['Hong Kong Market', 'Kachari Ruins', 'Dhansiri'], style: 'Warm market arcades' },
    ],
  },
  {
    id: 'manipur', name: 'Manipur', hindiName: 'मणिपुर', kind: 'state', region: 'North-East',
    capital: 'Imphal', stationName: 'Imphal Valley Jn', airportName: 'Bir Tikendrajit Intl',
    temperatureC: 23, climateLabel: 'Floating Lake Breeze', snowFactor: 0, hasCoast: false,
    skyHex: 0xa9d2e8, fogHex: 0xd4e2e0, fogDensity: 0.00048, sunIntensity: 2.15,
    groundHex: 0x5c9154, wallHex: 0xf4eee2, roofHex: 0x0f766e, accentHex: 0x06b6d4, mapColor: '#38bdf8',
    landmarkName: 'Loktak Floating Isles', landmarkStyle: 'pagoda',
    summary: 'Jewel of India cradled in lush valleys around Loktak Lake’s floating green phumdis.',
    famousFood: 'Eromba, Singju & Chakhao Kheer', fruits: ['Queen Pineapples', 'Black Rice Cakes', 'Plums'],
    shops: ['Ima Keithel Market', 'Handloom Silk Store', 'Pottery Bazaar'],
    peopleNames: ['Thoiba', 'Sanatombi', 'Biren', 'Linthoi', 'Premjit'],
    coatPalette: [0x0284c7, 0xe11d48, 0x15803d, 0xd97706], language: 'Meitei, English',
    districts: [
      { name: 'Imphal', places: ['Ima Market', 'Kangla Gate', 'Paona Bazaar'], style: 'Graceful arched white halls' },
      { name: 'Bishnupur', places: ['Loktak Lake', 'Moirang', 'Sendra'], style: 'Floating lake boardwalks' },
    ],
  },
  {
    id: 'mizoram', name: 'Mizoram', hindiName: 'मिज़ोरम', kind: 'state', region: 'North-East',
    capital: 'Aizawl', stationName: 'Bairabi Rail Hub', airportName: 'Lengpui Airport',
    temperatureC: 21, climateLabel: 'Cool Rolling Hills', snowFactor: 0, hasCoast: false,
    skyHex: 0xa3cce3, fogHex: 0xd0e0de, fogDensity: 0.0005, sunIntensity: 2.05,
    groundHex: 0x4d8252, wallHex: 0xeef2f6, roofHex: 0x2563eb, accentHex: 0x3b82f6, mapColor: '#60a5fa',
    landmarkName: 'Aizawl Hilltop Observatory', landmarkStyle: 'tower',
    summary: 'Clean hilltop cities cascading along green mountain ridges filled with song and bamboo crafts.',
    famousFood: 'Bai, Misa Mach Poora & Tea', fruits: ['Mizo Oranges', 'Passion Fruit', 'Bananas'],
    shops: ['Puan Loom Store', 'Hilltop Coffee House', 'Bamboo Craft Shop'],
    peopleNames: ['Lalhmangaiha', 'Zodin', 'Rema', 'Mawii', 'Fela'],
    coatPalette: [0x2563eb, 0x0f766e, 0xdc2626, 0xeab308], language: 'Mizo, English',
    districts: [
      { name: 'Aizawl', places: ['Bara Bazaar', 'Durtlang Hills', 'Chaltlang'], style: 'Tiered cliffside towers' },
      { name: 'Lunglei', places: ['Zobawk', 'Serkawn', 'Bridge Point'], style: 'Misty valley cottages' },
    ],
  },
  {
    id: 'tripura', name: 'Tripura', hindiName: 'त्रिपुरा', kind: 'state', region: 'North-East',
    capital: 'Agartala', stationName: 'Agartala Jn', airportName: 'Maharaja Bir Bikram Airport',
    temperatureC: 29, climateLabel: 'Warm Tropical Plains', snowFactor: 0, hasCoast: false,
    skyHex: 0xb2d6e8, fogHex: 0xdbe2d8, fogDensity: 0.00046, sunIntensity: 2.2,
    groundHex: 0x62964a, wallHex: 0xfaf5ee, roofHex: 0xb45309, accentHex: 0xf59e0b, mapColor: '#fbbf24',
    landmarkName: 'Neermahal Water Palace', landmarkStyle: 'palace',
    summary: 'Lush royal kingdom of floating white palaces, bamboo art, and sunlit tea slopes.',
    famousFood: 'Mui Borok, Wahan & Sweet Pitha', fruits: ['Queen Pineapples', 'Jackfruit', 'Oranges'],
    shops: ['Cane & Bamboo Hub', 'Silk Handloom', 'Sweet Corner'],
    peopleNames: ['Sujit', 'Rupa', 'Bikram', 'Mita', 'Subrata'],
    coatPalette: [0xf59e0b, 0x0f766e, 0x991b1b, 0x2563eb], language: 'Bengali, Kokborok, Hindi',
    districts: [
      { name: 'Agartala', places: ['Ujjayanta Sq', 'Battala', 'Kunjaban'], style: 'White royal domed villas' },
      { name: 'Gomati', places: ['Udaipur', 'Neermahal', 'Melaghar'], style: 'Lakeside palace porches' },
    ],
  },
  {
    id: 'odisha', name: 'Odisha', hindiName: 'ओडिशा', kind: 'state', region: 'East',
    capital: 'Bhubaneswar', stationName: 'Bhubaneswar Jn', airportName: 'Biju Patnaik Intl Airport',
    temperatureC: 33, climateLabel: 'Coastal Bay Breeze', snowFactor: 0, hasCoast: true,
    skyHex: 0x9ed2f0, fogHex: 0xd8e0d8, fogDensity: 0.00044, sunIntensity: 2.35,
    groundHex: 0x8ea35a, wallHex: 0xe6cdb0, roofHex: 0x9a3412, accentHex: 0xf97316, mapColor: '#fb923c',
    landmarkName: 'Konark Sun Wheel Temple', landmarkStyle: 'temple',
    summary: 'Sculpted temple coastline along the Bay of Bengal featuring Chilika lagoons and classical dance.',
    famousFood: 'Dalma, Chhena Poda & Pakhala', fruits: ['Coconuts', 'Mangoes', 'Cashews', 'Guavas'],
    shops: ['Pattachitra Art Shop', 'Sambalpuri Silk', 'Coastal Seafood Grill'],
    peopleNames: ['Subrat', 'Smita', 'Prakash', 'Sasmita', 'Bibek'],
    coatPalette: [0xea580c, 0x0284c7, 0x15803d, 0xbe123c], language: 'Odia, Hindi',
    districts: [
      { name: 'Bhubaneswar', places: ['Old Town', 'Janpath', 'Khandagiri'], style: 'Carved sandstone spires' },
      { name: 'Puri', places: ['Sea Beach', 'Grand Road', 'Chilika Gate'], style: 'Coastal breezy colonnades' },
    ],
  },
  {
    id: 'chhattisgarh', name: 'Chhattisgarh', hindiName: 'छत्तीसगढ़', kind: 'state', region: 'Central',
    capital: 'Raipur', stationName: 'Raipur Jn', airportName: 'Swami Vivekananda Airport',
    temperatureC: 33, climateLabel: 'Sunny Rice Bowl', snowFactor: 0, hasCoast: false,
    skyHex: 0xbcdcf0, fogHex: 0xe2dec9, fogDensity: 0.00043, sunIntensity: 2.35,
    groundHex: 0x8fa34f, wallHex: 0xf0e6d6, roofHex: 0x8c5a3c, accentHex: 0x84cc16, mapColor: '#a3e635',
    landmarkName: 'Chitrakote Horseshoe Falls', landmarkStyle: 'arch',
    summary: 'Central rice bowl blessed with wide plains, roaring horseshoe waterfalls, and bell-metal art.',
    famousFood: 'Chila, Fara & Muthia', fruits: ['Custard Apples', 'Mangoes', 'Papayas', 'Tamarind'],
    shops: ['Dhokra Brass Studio', 'Kosa Silk Mart', 'Organic Grain Store'],
    peopleNames: ['Rajendra', 'Kanti', 'Mahesh', 'Rekha', 'Deepak'],
    coatPalette: [0x65a30d, 0xd97706, 0x1e3a8a, 0x991b1b], language: 'Chhattisgarhi, Hindi',
    districts: [
      { name: 'Raipur', places: ['Naya Raipur', 'Marine Drive', 'Pandri'], style: 'Modern planned avenues' },
      { name: 'Bastar', places: ['Jagdalpur', 'Chitrakote', 'Kanger'], style: 'Terracotta rural huts' },
    ],
  },
  {
    id: 'mp', name: 'Madhya Pradesh', hindiName: 'मध्य प्रदेश', kind: 'state', region: 'Central',
    capital: 'Bhopal', stationName: 'Bhopal Habibganj Jn', airportName: 'Raja Bhoj Airport',
    temperatureC: 35, climateLabel: 'Warm Heartland', snowFactor: 0, hasCoast: false,
    skyHex: 0xc2def0, fogHex: 0xe8ddc2, fogDensity: 0.00042, sunIntensity: 2.45,
    groundHex: 0xa89f5c, wallHex: 0xebd9be, roofHex: 0x7c4a2e, accentHex: 0xd97706, mapColor: '#fbbf24',
    landmarkName: 'Sanchi Great Stupa', landmarkStyle: 'stupa',
    summary: 'Heart of India rich in ancient stupas, lakeside capitals, royal palaces, and tiger reserves.',
    famousFood: 'Poha Jalebi, Dal Bafla & Bhutte Ka Kees', fruits: ['Oranges', 'Guavas', 'Mangoes', 'Custard Apples'],
    shops: ['Chanderi Silk House', 'Namkeen Sarafa', 'Heritage Spice Shop'],
    peopleNames: ['Nitin', 'Swati', 'Pankaj', 'Neha', 'Sourabh'],
    coatPalette: [0xd97706, 0x15803d, 0x991b1b, 0x2563eb], language: 'Hindi, Malwi, Bundeli',
    districts: [
      { name: 'Bhopal', places: ['Upper Lake', 'New Market', 'MP Nagar'], style: 'Lakeside sandstone arches' },
      { name: 'Indore', places: ['Rajwada', 'Sarafa Night', 'Vijay Nagar'], style: 'Clean modern avenues' },
      { name: 'Gwalior', places: ['Fort Road', 'Lashkar', 'City Center'], style: 'Regal fort-stone mansions' },
    ],
  },
  {
    id: 'gujarat', name: 'Gujarat', hindiName: 'गुजरात', kind: 'state', region: 'West',
    capital: 'Gandhinagar', stationName: 'Ahmedabad Jn', airportName: 'Sardar Vallabhbhai Intl',
    temperatureC: 36, climateLabel: 'Warm Coastal Breeze', snowFactor: 0, hasCoast: true,
    skyHex: 0xa3d6f0, fogHex: 0xdfd8c0, fogDensity: 0.00043, sunIntensity: 2.45,
    groundHex: 0xc2b27c, wallHex: 0xf8f3e8, roofHex: 0x0f766e, accentHex: 0x14b8a6, mapColor: '#2dd4bf',
    landmarkName: 'Sabarmati Arch & Coastal Pier', landmarkStyle: 'arch',
    summary: 'Vibrant western coastal state famed for Garba nights, white salt desert, textiles, and diamond trade.',
    famousFood: 'Dhokla, Fafda & Thepla', fruits: ['Kesar Mangoes', 'Chikoo', 'Dates', 'Coconuts'],
    shops: ['Bandhani Fabric Hub', 'Diamond Arcade', 'Farsan Sweet House'],
    peopleNames: ['Darshan', 'Kajal', 'Harshil', 'Forum', 'Nirav'],
    coatPalette: [0x14b8a6, 0xf97316, 0xeab308, 0x1d4ed8], language: 'Gujarati, Hindi',
    districts: [
      { name: 'Ahmedabad', places: ['Sabarmati Front', 'CG Road', 'Manek Chowk'], style: 'Clean riverfront towers' },
      { name: 'Surat', places: ['Diamond Bourse', 'Dumas Beach', 'Adajan'], style: 'Coastal glass towers' },
      { name: 'Kutch', places: ['White Rann', 'Bhuj', 'Mandvi Port'], style: 'Painted round bhunga huts' },
    ],
  },
  {
    id: 'daman_diu', name: 'Dadra & Daman Diu', hindiName: 'दमन और दीव', kind: 'ut', region: 'West',
    capital: 'Daman', stationName: 'Vapi Coastal Jn', airportName: 'Daman Airport',
    temperatureC: 32, climateLabel: 'Sea Salt Breeze', snowFactor: 0, hasCoast: true,
    skyHex: 0x99d1f0, fogHex: 0xd5e4e8, fogDensity: 0.00042, sunIntensity: 2.35,
    groundHex: 0xd4c294, wallHex: 0xf8f0dc, roofHex: 0xb91c1c, accentHex: 0x0ea5e9, mapColor: '#38bdf8',
    landmarkName: 'Diu Fort Lighthouse', landmarkStyle: 'lighthouse',
    summary: 'Sun-warmed coastal union territory with sea forts, palm beaches, and pastel heritage lanes.',
    famousFood: 'Coastal Thali & Coconut Sweets', fruits: ['Coconuts', 'Chikoo', 'Mangoes'],
    shops: ['Seaside Shell Craft', 'Beachwear Boutique', 'Bakery Café'],
    peopleNames: ['Rohan', 'Priya', 'Sagar', 'Meera', 'Sameer'],
    coatPalette: [0x0ea5e9, 0xf59e0b, 0x15803d, 0xbe123c], language: 'Gujarati, Hindi, Portuguese, English',
    districts: [
      { name: 'Daman', places: ['Devka Beach', 'Moti Fort', 'Nani Quay'], style: 'Pastel Portuguese gables' },
      { name: 'Diu', places: ['Nagoa Beach', 'Lighthouse Point', 'Ghoghla'], style: 'Ocean-facing stone villas' },
    ],
  },
  {
    id: 'maharashtra', name: 'Maharashtra', hindiName: 'महाराष्ट्र', kind: 'state', region: 'West',
    capital: 'Mumbai', stationName: 'Mumbai CSMT Jn', airportName: 'Chhatrapati Shivaji Intl',
    temperatureC: 33, climateLabel: 'Humid Sea Metropolis', snowFactor: 0, hasCoast: true,
    skyHex: 0xa4cee8, fogHex: 0xd5dce0, fogDensity: 0.00046, sunIntensity: 2.3,
    groundHex: 0x809458, wallHex: 0xdfdfd8, roofHex: 0x334155, accentHex: 0x6366f1, mapColor: '#818cf8',
    landmarkName: 'Arabian Sea Arch Gateway', landmarkStyle: 'gate',
    summary: 'Dynamic coastal powerhouse home to Mumbai’s skyline, cinema studios, sea links, and Sahyadri forts.',
    famousFood: 'Vada Pav, Pav Bhaji & Puran Poli', fruits: ['Alphonso Mangoes', 'Nashik Grapes', 'Oranges', 'Bananas'],
    shops: ['Marine Boutique', 'Film City Gear', 'Irani Bakery Café'],
    peopleNames: ['Omkar', 'Snehal', 'Prasad', 'Sayali', 'Ritesh'],
    coatPalette: [0x4f46e5, 0xf97316, 0x0f766e, 0xe11d48], language: 'Marathi, Hindi, English',
    districts: [
      { name: 'Mumbai', places: ['Marine Drive', 'Bandra Bay', 'Colaba'], style: 'Tall sea-facing skyscrapers' },
      { name: 'Pune', places: ['FC Road', 'Koregaon Park', 'Hinjewadi'], style: 'Leafy tech & café quarters' },
      { name: 'Nagpur', places: ['Sitabuldi', 'Futala Lake', 'Orange Yard'], style: 'Warm veranda avenues' },
    ],
  },
  {
    id: 'goa', name: 'Goa', hindiName: 'गोवा', kind: 'state', region: 'West',
    capital: 'Panaji', stationName: 'Madgaon Konkan Jn', airportName: 'Dabolim Intl Airport',
    temperatureC: 31, climateLabel: 'Tropical Beach Sun', snowFactor: 0, hasCoast: true,
    skyHex: 0x7ecbf2, fogHex: 0xd4eaf0, fogDensity: 0.00038, sunIntensity: 2.45,
    groundHex: 0xd9bf86, wallHex: 0xfef08a, roofHex: 0xb91c1c, accentHex: 0x06b6d4, mapColor: '#22d3ee',
    landmarkName: 'Aguada Beach Lighthouse', landmarkStyle: 'lighthouse',
    summary: 'Golden coastline lined with swaying palms, vibrant pubs, sunset beaches, and Latin-quarter homes.',
    famousFood: 'Goan Fish Curry, Bebinca & Vindaloo', fruits: ['Cashew Apples', 'Coconuts', 'Kokum', 'Mangoes'],
    shops: ['Surf & Dive Shop', 'Sunset Beach Pub', 'Spice Plantation Stall'],
    peopleNames: ['Riyan', 'Melisa', 'Aaron', 'Divya', 'Nikhil'],
    coatPalette: [0x06b6d4, 0xf43f5e, 0xeab308, 0x10b981], language: 'Konkani, Marathi, English, Hindi',
    districts: [
      { name: 'North Goa', places: ['Baga Beach', 'Panaji Latin Qtr', 'Anjuna'], style: 'Yellow/teal arched villas' },
      { name: 'South Goa', places: ['Palolem Bay', 'Colva Shore', 'Madgaon'], style: 'Palm-shaded beach shacks' },
    ],
  },
  {
    id: 'telangana', name: 'Telangana', hindiName: 'तेलंगाना', kind: 'state', region: 'South',
    capital: 'Hyderabad', stationName: 'Secunderabad Jn', airportName: 'Rajiv Gandhi Intl Airport',
    temperatureC: 36, climateLabel: 'Warm Deccan Sun', snowFactor: 0, hasCoast: false,
    skyHex: 0xb5d6ea, fogHex: 0xe2dad0, fogDensity: 0.00043, sunIntensity: 2.45,
    groundHex: 0xb09f6c, wallHex: 0xf4ead8, roofHex: 0x475569, accentHex: 0x8b5cf6, mapColor: '#a78bfa',
    landmarkName: 'Four-Minaret Royal Arch', landmarkStyle: 'gate',
    summary: 'Deccan tech & heritage hub blending pearl bazaars, grand minarets, and gleaming HITEC towers.',
    famousFood: 'Hyderabadi Biryani & Irani Chai', fruits: ['Banganapalli Mangoes', 'Custard Apples', 'Guavas'],
    shops: ['Pearl Bazaar', 'HITEC Gadget Store', 'Biryani Royal Hall'],
    peopleNames: ['Srinivas', 'Harika', 'Pranav', 'Divya', 'Rakesh'],
    coatPalette: [0x7c3aed, 0x0f766e, 0xd97706, 0x1e3a8a], language: 'Telugu, Urdu, Hindi, English',
    districts: [
      { name: 'Hyderabad', places: ['HITEC City', 'Banjara Hills', 'Old Bazaar'], style: 'Marble domes & glass towers' },
      { name: 'Warangal', places: ['Thousand Pillar', 'Kakatiya Gate', 'Kazipet'], style: 'Carved granite gateways' },
    ],
  },
  {
    id: 'ap', name: 'Andhra Pradesh', hindiName: 'आंध्र प्रदेश', kind: 'state', region: 'South',
    capital: 'Amaravati', stationName: 'Visakhapatnam Jn', airportName: 'Visakhapatnam Intl Airport',
    temperatureC: 35, climateLabel: 'Warm Coastal Sun', snowFactor: 0, hasCoast: true,
    skyHex: 0x9cd2f0, fogHex: 0xdce4e0, fogDensity: 0.00042, sunIntensity: 2.45,
    groundHex: 0x94a85c, wallHex: 0xf4eee0, roofHex: 0x9a3412, accentHex: 0x0ea5e9, mapColor: '#38bdf8',
    landmarkName: 'Vizag Submarine Bay Pier', landmarkStyle: 'lighthouse',
    summary: 'Sunny coastal state of naval harbors, submarine museums, temple hills, and lush rice deltas.',
    famousFood: 'Pulihora, Gongura & Pesarattu', fruits: ['Banganapalli Mangoes', 'Coconuts', 'Bananas', 'Cashews'],
    shops: ['Kalamkari Art Store', 'Harbor Fish Market', 'Pearl Craft Shop'],
    peopleNames: ['Venkat', 'Lakshmi', 'Karthik', 'Padma', 'Raju'],
    coatPalette: [0x0284c7, 0xeab308, 0x15803d, 0xbe123c], language: 'Telugu, Hindi, English',
    districts: [
      { name: 'Visakhapatnam', places: ['RK Beach', 'Submarine Quay', 'Araku Hills'], style: 'Coastal terraced towers' },
      { name: 'Vijayawada', places: ['Krishna Bank', 'MG Road', 'Amaravati'], style: 'Bright concrete river hubs' },
      { name: 'Tirupati', places: ['Hill Gate', 'Renigunta', 'Temple Town'], style: 'Gopuram-inspired stonework' },
    ],
  },
  {
    id: 'karnataka', name: 'Karnataka', hindiName: 'कर्नाटक', kind: 'state', region: 'South',
    capital: 'Bengaluru', stationName: 'KSR Bengaluru Jn', airportName: 'Kempegowda Intl Airport',
    temperatureC: 26, climateLabel: 'Pleasant Garden City', snowFactor: 0, hasCoast: true,
    skyHex: 0x9fd4f2, fogHex: 0xd5e4df, fogDensity: 0.0004, sunIntensity: 2.25,
    groundHex: 0x629656, wallHex: 0xf2ebe0, roofHex: 0x8b3a2e, accentHex: 0x10b981, mapColor: '#34d399',
    landmarkName: 'Vidhana Stone Dome & Tech Park', landmarkStyle: 'dome',
    summary: 'Garden tech capital uniting lush parks, craft breweries, royal Mysuru palaces, and coffee hills.',
    famousFood: 'Masala Dosa, Bisi Bele Bath & Filter Coffee', fruits: ['Coorg Oranges', 'Coconuts', 'Mangoes', 'Jackfruit'],
    shops: ['Silk Saree Palace', 'Tech Startup Hub', 'Filter Coffee Roaster'],
    peopleNames: ['Karthik', 'Ananya', 'Rohan', 'Shruti', 'Manjunath'],
    coatPalette: [0x10b981, 0x1e3a8a, 0xd97706, 0xe11d48], language: 'Kannada, English, Hindi',
    districts: [
      { name: 'Bengaluru', places: ['MG Road', 'Indiranagar', 'Electronic City'], style: 'Tree-lined glass & pubs' },
      { name: 'Mysuru', places: ['Royal Palace Rd', 'Chamundi', 'Brindavan'], style: 'Ivory domes & gardens' },
      { name: 'Mangaluru', places: ['Panambur Beach', 'Coastal Pier', 'Hampankatta'], style: 'Tiled coastal roofs' },
    ],
  },
  {
    id: 'kerala', name: 'Kerala', hindiName: 'केरल', kind: 'state', region: 'South',
    capital: 'Thiruvananthapuram', stationName: 'Ernakulam Kochi Jn', airportName: 'Cochin Intl Airport',
    temperatureC: 30, climateLabel: 'Lush Backwater Breeze', snowFactor: 0, hasCoast: true,
    skyHex: 0x8ccbe8, fogHex: 0xcbe0da, fogDensity: 0.00048, sunIntensity: 2.2,
    groundHex: 0x3f8246, wallHex: 0xf7f2e8, roofHex: 0x8b3222, accentHex: 0x22c55e, mapColor: '#4ade80',
    landmarkName: 'Backwater Houseboat Harbor', landmarkStyle: 'lighthouse',
    summary: 'God’s Own Country draped in coconut palms, emerald lagoons, spice markets, and serene houseboats.',
    famousFood: 'Appam, Puttu & Kerala Sadya', fruits: ['Coconuts', 'Nendran Bananas', 'Jackfruit', 'Mangoes'],
    shops: ['Ayurveda Spice Store', 'Coir & Craft Market', 'Harbor Boat Tours'],
    peopleNames: ['Arjun', 'Meera', 'Akhil', 'Devika', 'Nithin'],
    coatPalette: [0x15803d, 0xf8fafc, 0xd97706, 0x0284c7], language: 'Malayalam, English, Hindi',
    districts: [
      { name: 'Kochi', places: ['Fort Kochi', 'Marine Drive', 'Ernakulam'], style: 'Tiled tropical coastal homes' },
      { name: 'Alappuzha', places: ['Backwaters', 'Beach Pier', 'Kuttanad'], style: 'Floating lagoon boats' },
      { name: 'Munnar', places: ['Tea Hills', 'Top Station', 'Eravikulam'], style: 'Mist hillside bungalows' },
    ],
  },
  {
    id: 'tn', name: 'Tamil Nadu', hindiName: 'तमिलनाडु', kind: 'state', region: 'South',
    capital: 'Chennai', stationName: 'Chennai Central Jn', airportName: 'Chennai Intl Airport',
    temperatureC: 35, climateLabel: 'Warm Bay Coast', snowFactor: 0, hasCoast: true,
    skyHex: 0x97d0f0, fogHex: 0xd9e2e0, fogDensity: 0.00042, sunIntensity: 2.45,
    groundHex: 0xb8a368, wallHex: 0xf5efe6, roofHex: 0x9a3412, accentHex: 0xf43f5e, mapColor: '#fb7185',
    landmarkName: 'Dravidian Gopuram & Marina', landmarkStyle: 'temple',
    summary: 'Historic coastal powerhouse of towering painted temple spires, Marina Beach, silk weavers, and music.',
    famousFood: 'Idli Sambar, Chettinad Curry & Filter Coffee', fruits: ['Mangoes', 'Coconuts', 'Bananas', 'Guavas'],
    shops: ['Kanchipuram Silk Hall', 'Carnatic Music Store', 'Marina Snack Stall'],
    peopleNames: ['Surya', 'Keerthi', 'Vignesh', 'Priya', 'Karthik'],
    coatPalette: [0xe11d48, 0xeab308, 0x0f766e, 0x2563eb], language: 'Tamil, English',
    districts: [
      { name: 'Chennai', places: ['Marina Beach', 'T. Nagar', 'Adyar'], style: 'Dravidian domes & tech hubs' },
      { name: 'Madurai', places: ['Meenakshi Lane', 'West Masi', 'Teppakulam'], style: 'Colorful stepped towers' },
      { name: 'Coimbatore', places: ['RS Puram', 'Gandhipuram', 'Ooty Rd'], style: 'Textiles & foothill estates' },
    ],
  },
  {
    id: 'puducherry', name: 'Puducherry', hindiName: 'पुडुचेरी', kind: 'ut', region: 'South',
    capital: 'Puducherry', stationName: 'Puducherry Jn', airportName: 'Puducherry Airport',
    temperatureC: 32, climateLabel: 'Breezy French Coast', snowFactor: 0, hasCoast: true,
    skyHex: 0x8fd0f2, fogHex: 0xd6e6ec, fogDensity: 0.0004, sunIntensity: 2.38,
    groundHex: 0xd6c28e, wallHex: 0xfef08a, roofHex: 0x0284c7, accentHex: 0x06b6d4, mapColor: '#67e8f9',
    landmarkName: 'White Town Promenade Lighthouse', landmarkStyle: 'lighthouse',
    summary: 'Charming seaside union territory with mustard-yellow French villas, bike boulevards, and bakeries.',
    famousFood: 'Croissants, Coastal Curry & Filter Coffee', fruits: ['Coconuts', 'Mangoes', 'Sapota'],
    shops: ['French Bakery Café', 'Bougainvillea Boutique', 'Cycle Rental Shop'],
    peopleNames: ['Sathish', 'Claire', 'Aravind', 'Kavya', 'Jean'],
    coatPalette: [0xeab308, 0x0284c7, 0xbe123c, 0x15803d], language: 'Tamil, French, English',
    districts: [
      { name: 'White Town', places: ['Rock Beach', 'Rue Romain', 'Promenade'], style: 'Mustard colonial villas' },
      { name: 'Auroville', places: ['Matri Lane', 'Beach Rd', 'Craft Zone'], style: 'Eco terracotta domes' },
    ],
  },
  {
    id: 'lakshadweep', name: 'Lakshadweep', hindiName: 'लक्षद्वीप', kind: 'ut', region: 'Islands',
    capital: 'Kavaratti', stationName: 'Kavaratti Ferry Jetty', airportName: 'Agatti Island Airport',
    temperatureC: 29, climateLabel: 'Turquoise Coral Breeze', snowFactor: 0, hasCoast: true, isIsland: true,
    skyHex: 0x5cc3f2, fogHex: 0xc2ebfa, fogDensity: 0.00032, sunIntensity: 2.45,
    groundHex: 0xf5deb3, wallHex: 0xf8fafc, roofHex: 0x0284c7, accentHex: 0x06b6d4, mapColor: '#22d3ee',
    landmarkName: 'Kavaratti Coral Lagoon & Reef', landmarkStyle: 'lighthouse',
    summary: 'Pristine Arabian Sea coral islands surrounded by crystal lagoons, dolphins, manta rays, and dive boats.',
    famousFood: 'Tuna Curry, Coconut Rice & Bonda', fruits: ['Fresh Coconuts', 'Breadfruit', 'Bananas'],
    shops: ['Scuba & Kayak Dock', 'Coral Souvenir Hut', 'Coconut Juice Bar'],
    peopleNames: ['Riyas', 'Amina', 'Faisal', 'Noor', 'Hameed'],
    coatPalette: [0x06b6d4, 0xf8fafc, 0x0f766e, 0xf59e0b], language: 'Malayalam, Jeseri, Mahl',
    districts: [
      { name: 'Kavaratti', places: ['Lagoon Beach', 'Marine Aquarium', 'Jetty Pier'], style: 'White coral island huts' },
      { name: 'Agatti', places: ['Runway Reef', 'Sunset Spit', 'Dive Bay'], style: 'Palm thatched villas' },
    ],
  },
  {
    id: 'andaman', name: 'Andaman & Nicobar', hindiName: 'अंडमान और निकोबार', kind: 'ut', region: 'Islands',
    capital: 'Sri Vijaya Puram', stationName: 'Port Blair Jetty', airportName: 'Veer Savarkar Intl Airport',
    temperatureC: 30, climateLabel: 'Emerald Island Tropics', snowFactor: 0, hasCoast: true, isIsland: true,
    skyHex: 0x62c5f0, fogHex: 0xc8eaf2, fogDensity: 0.00036, sunIntensity: 2.4,
    groundHex: 0x548f50, wallHex: 0xf4eee0, roofHex: 0x0f766e, accentHex: 0x10b981, mapColor: '#34d399',
    landmarkName: 'Ross Island Naval Beacon', landmarkStyle: 'lighthouse',
    summary: 'Tropical archipelago where naval ships, submarines, sea turtles, and whales glide past coral bays.',
    famousFood: 'Grilled Snapper & Coconut Prawn Curry', fruits: ['Coconuts', 'Mangoes', 'Pineapples', 'Papayas'],
    shops: ['Pearl & Shell Market', 'Submarine Tour Desk', 'Tropical Fruit Shack'],
    peopleNames: ['Raju', 'Ankita', 'Suman', 'Deepa', 'Vikash'],
    coatPalette: [0x0f766e, 0x0284c7, 0xeab308, 0xf43f5e], language: 'Hindi, Bengali, Tamil, Nicobarese, English',
    districts: [
      { name: 'Port Blair', places: ['Aberdeen Bazaar', 'Marina Park', 'Cellular Pier'], style: 'Coastal naval quarters' },
      { name: 'Swaraj Dweep', places: ['Radhanagar Beach', 'Elephant Reef', 'Jetty'], style: 'Emerald jungle cottages' },
    ],
  },
];

const METRO_STATE_IDS = new Set<StateId>([
  'delhi', 'wb', 'maharashtra', 'karnataka', 'telangana', 'tn',
  'kerala', 'gujarat', 'rajasthan', 'up', 'haryana', 'mp', 'bihar',
]);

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
        note: 'Scenic railway linking all 36 states & UTs',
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
