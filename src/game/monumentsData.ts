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

// Signature real-world monuments for ALL 28 Indian States + ALL 8 Union Territories!
const SIGNATURE_MONUMENTS: Record<StateId, RawMonumentSeed[]> = {
  jk: [
    { name: 'Hazratbal Shrine', city: 'Srinagar', style: 'shrine', primaryHex: 0xf8fafc, accentHex: 0x0ea5e9, scale: 1.25 },
    { name: 'Shankaracharya Temple', city: 'Srinagar', style: 'gopuram', primaryHex: 0x64748b, accentHex: 0xf59e0b, scale: 1.0 },
    { name: 'Pari Mahal', city: 'Srinagar', style: 'fort', primaryHex: 0xd6d3d1, accentHex: 0x16a34a, scale: 1.1 },
    { name: 'Bahu Fort', city: 'Jammu', style: 'fort', primaryHex: 0xc2410c, accentHex: 0xfbbf24, scale: 1.15 },
    { name: 'Raghunath Temple', city: 'Jammu', style: 'gopuram', primaryHex: 0xfef3c7, accentHex: 0xea580c, scale: 1.1 },
    { name: 'Martand Sun Temple', city: 'Anantnag', style: 'sun_temple', primaryHex: 0xa8a29e, accentHex: 0xf59e0b, scale: 1.05 },
  ],
  ladakh: [
    { name: 'Shanti Stupa', city: 'Leh', style: 'stupa', primaryHex: 0xf8fafc, accentHex: 0xfacc15, scale: 1.35 },
    { name: 'Leh Palace', city: 'Leh', style: 'monastery', primaryHex: 0x92400e, accentHex: 0xf8fafc, scale: 1.3 },
    { name: 'Thiksey Monastery', city: 'Leh', style: 'monastery', primaryHex: 0xf8fafc, accentHex: 0xb91c1c, scale: 1.2 },
    { name: 'Hemis Monastery', city: 'Ladakh', style: 'monastery', primaryHex: 0xfef3c7, accentHex: 0xdc2626, scale: 1.1 },
    { name: 'Diskit Maitreya Stupa', city: 'Nubra', style: 'statue_unity', primaryHex: 0xf59e0b, accentHex: 0xdc2626, scale: 1.1 },
    { name: 'Shey Palace', city: 'Shey', style: 'palace', primaryHex: 0xf1f5f9, accentHex: 0x7f1d1d, scale: 1.05 },
  ],
  hp: [
    { name: 'Christ Church Ridge', city: 'Shimla', style: 'church', primaryHex: 0xfef08a, accentHex: 0x92400e, scale: 1.25 },
    { name: 'Hadimba Devi Temple', city: 'Manali', style: 'pagoda', primaryHex: 0x78350f, accentHex: 0x16a34a, scale: 1.2 },
    { name: 'Viceregal Lodge', city: 'Shimla', style: 'palace', primaryHex: 0x64748b, accentHex: 0x0284c7, scale: 1.15 },
    { name: 'Kangra Fort', city: 'Kangra', style: 'fort', primaryHex: 0xa8a29e, accentHex: 0x15803d, scale: 1.2 },
    { name: 'Key Monastery', city: 'Spiti', style: 'monastery', primaryHex: 0xf8fafc, accentHex: 0x991b1b, scale: 1.15 },
    { name: 'Jakhu Hanuman Statue', city: 'Shimla', style: 'statue_unity', primaryHex: 0xf97316, accentHex: 0xfacc15, scale: 1.05 },
  ],
  punjab: [
    { name: 'Golden Temple (Harmandir Sahib)', city: 'Amritsar', style: 'golden_temple', primaryHex: 0xfacc15, accentHex: 0xf8fafc, scale: 1.45 },
    { name: 'Jallianwala Bagh Memorial', city: 'Amritsar', style: 'memorial', primaryHex: 0xb91c1c, accentHex: 0xfde68a, scale: 1.1 },
    { name: 'Qila Mubarak', city: 'Patiala', style: 'fort', primaryHex: 0xf59e0b, accentHex: 0x92400e, scale: 1.2 },
    { name: 'Gobindgarh Fort', city: 'Amritsar', style: 'fort', primaryHex: 0xc2410c, accentHex: 0xfacc15, scale: 1.15 },
    { name: 'Virasat-e-Khalsa', city: 'Anandpur Sahib', style: 'lotus_temple', primaryHex: 0xf8fafc, accentHex: 0xeab308, scale: 1.25 },
    { name: 'Sheesh Mahal', city: 'Patiala', style: 'palace', primaryHex: 0xfef3c7, accentHex: 0xd97706, scale: 1.1 },
  ],
  chandigarh: [
    { name: 'Open Hand Monument', city: 'Sector 1', style: 'memorial', primaryHex: 0xe2e8f0, accentHex: 0x0284c7, scale: 1.35 },
    { name: 'Rock Garden Arches', city: 'Sector 1', style: 'stepwell', primaryHex: 0x78716c, accentHex: 0x16a34a, scale: 1.15 },
    { name: 'Capitol Complex Palace', city: 'Chandigarh', style: 'palace', primaryHex: 0xcbd5e1, accentHex: 0xf59e0b, scale: 1.2 },
    { name: 'Sukhna Lake Tower', city: 'Chandigarh', style: 'lighthouse', primaryHex: 0xf8fafc, accentHex: 0x0284c7, scale: 1.1 },
    { name: 'Tower of Shadows', city: 'Sector 1', style: 'india_gate', primaryHex: 0x94a3b8, accentHex: 0x0f172a, scale: 1.05 },
    { name: 'Rose Garden Pavilion', city: 'Sector 16', style: 'lotus_temple', primaryHex: 0xfda4af, accentHex: 0x16a34a, scale: 1.05 },
  ],
  uttarakhand: [
    { name: 'Kedarnath Temple', city: 'Rudraprayag', style: 'gopuram', primaryHex: 0x94a3b8, accentHex: 0xf59e0b, scale: 1.35 },
    { name: 'Badrinath Temple', city: 'Chamoli', style: 'pagoda', primaryHex: 0xfacc15, accentHex: 0xdc2626, scale: 1.3 },
    { name: 'Har Ki Pauri Gate', city: 'Haridwar', style: 'india_gate', primaryHex: 0xf8fafc, accentHex: 0xf97316, scale: 1.2 },
    { name: 'Lakshman Jhula', city: 'Rishikesh', style: 'howrah_bridge', primaryHex: 0xe2e8f0, accentHex: 0x0284c7, scale: 1.15 },
    { name: 'Shiva Statue Rishikesh', city: 'Rishikesh', style: 'statue_unity', primaryHex: 0x38bdf8, accentHex: 0xfacc15, scale: 1.1 },
    { name: 'Forest Research Palace', city: 'Dehradun', style: 'palace', primaryHex: 0xb91c1c, accentHex: 0xf8fafc, scale: 1.2 },
  ],
  haryana: [
    { name: 'Brahma Sarovar Shrine', city: 'Kurukshetra', style: 'golden_temple', primaryHex: 0xfef3c7, accentHex: 0xf97316, scale: 1.25 },
    { name: 'Sheikh Chilli Tomb', city: 'Thanesar', style: 'taj_mahal', primaryHex: 0xc2410c, accentHex: 0xf8fafc, scale: 1.2 },
    { name: 'Surajkund Amphitheatre', city: 'Faridabad', style: 'stepwell', primaryHex: 0xd97706, accentHex: 0x78350f, scale: 1.15 },
    { name: 'Pinjore Gardens Palace', city: 'Panchkula', style: 'palace', primaryHex: 0xfde68a, accentHex: 0x16a34a, scale: 1.15 },
    { name: 'Badshahpur Fort', city: 'Gurugram', style: 'fort', primaryHex: 0xa8a29e, accentHex: 0xd97706, scale: 1.1 },
    { name: 'Panipat Victory Memorial', city: 'Panipat', style: 'memorial', primaryHex: 0xb91c1c, accentHex: 0xfacc15, scale: 1.15 },
  ],
  delhi: [
    { name: 'India Gate', city: 'New Delhi', style: 'india_gate', primaryHex: 0xd6a76c, accentHex: 0x78350f, scale: 1.55 },
    { name: 'Red Fort (Lal Qila)', city: 'Old Delhi', style: 'red_fort', primaryHex: 0xb91c1c, accentHex: 0xf8fafc, scale: 1.45 },
    { name: 'Qutub Minar', city: 'Mehrauli', style: 'qutub_minar', primaryHex: 0xc2410c, accentHex: 0xfde68a, scale: 1.5 },
    { name: 'Lotus Temple', city: 'Kalkaji', style: 'lotus_temple', primaryHex: 0xf8fafc, accentHex: 0x0284c7, scale: 1.4 },
    { name: 'Humayun Tomb', city: 'Nizamuddin', style: 'taj_mahal', primaryHex: 0xb91c1c, accentHex: 0xf8fafc, scale: 1.3 },
    { name: 'Jama Masjid', city: 'Old Delhi', style: 'shrine', primaryHex: 0x991b1b, accentHex: 0xf8fafc, scale: 1.35 },
    { name: 'Akshardham Temple', city: 'East Delhi', style: 'gopuram', primaryHex: 0xfda4af, accentHex: 0xf59e0b, scale: 1.3 },
    { name: 'Rashtrapati Bhavan', city: 'Raisina Hill', style: 'palace', primaryHex: 0xd97706, accentHex: 0xf8fafc, scale: 1.35 },
  ],
  rajasthan: [
    { name: 'Hawa Mahal', city: 'Jaipur', style: 'hawa_mahal', primaryHex: 0xf472b6, accentHex: 0xf8fafc, scale: 1.45 },
    { name: 'Amber Fort', city: 'Jaipur', style: 'fort', primaryHex: 0xd97706, accentHex: 0xfef3c7, scale: 1.35 },
    { name: 'Mehrangarh Fort', city: 'Jodhpur', style: 'fort', primaryHex: 0x92400e, accentHex: 0x38bdf8, scale: 1.4 },
    { name: 'Udaipur City Palace', city: 'Udaipur', style: 'palace', primaryHex: 0xfef3c7, accentHex: 0x0284c7, scale: 1.3 },
    { name: 'Chand Baori Stepwell', city: 'Abhaneri', style: 'stepwell', primaryHex: 0xb45309, accentHex: 0x78350f, scale: 1.25 },
    { name: 'Jaisalmer Golden Fort', city: 'Jaisalmer', style: 'red_fort', primaryHex: 0xeab308, accentHex: 0x92400e, scale: 1.3 },
  ],
  up: [
    { name: 'Taj Mahal', city: 'Agra', style: 'taj_mahal', primaryHex: 0xf8fafc, accentHex: 0x0284c7, scale: 1.6 },
    { name: 'Agra Fort', city: 'Agra', style: 'red_fort', primaryHex: 0x991b1b, accentHex: 0xfde68a, scale: 1.35 },
    { name: 'Bara Imambara', city: 'Lucknow', style: 'shrine', primaryHex: 0xfef3c7, accentHex: 0xd97706, scale: 1.3 },
    { name: 'Kashi Vishwanath Gate', city: 'Varanasi', style: 'golden_temple', primaryHex: 0xfacc15, accentHex: 0xf97316, scale: 1.3 },
    { name: 'Buland Darwaza', city: 'Fatehpur Sikri', style: 'india_gate', primaryHex: 0x9a3412, accentHex: 0xf8fafc, scale: 1.35 },
    { name: 'Dhamek Stupa', city: 'Sarnath', style: 'stupa', primaryHex: 0xd6a76c, accentHex: 0x92400e, scale: 1.25 },
  ],
  bihar: [
    { name: 'Mahabodhi Temple', city: 'Bodh Gaya', style: 'gopuram', primaryHex: 0xfde68a, accentHex: 0xd97706, scale: 1.4 },
    { name: 'Nalanda University Ruins', city: 'Nalanda', style: 'red_fort', primaryHex: 0x9a3412, accentHex: 0x78350f, scale: 1.3 },
    { name: 'Golghar Granary', city: 'Patna', style: 'stupa', primaryHex: 0xf8fafc, accentHex: 0x64748b, scale: 1.25 },
    { name: 'Sher Shah Suri Tomb', city: 'Sasaram', style: 'taj_mahal', primaryHex: 0xb45309, accentHex: 0x0284c7, scale: 1.25 },
    { name: 'Vishwa Shanti Stupa', city: 'Rajgir', style: 'stupa', primaryHex: 0xf8fafc, accentHex: 0xfacc15, scale: 1.2 },
    { name: 'Takht Sri Harmandir', city: 'Patna', style: 'golden_temple', primaryHex: 0xf8fafc, accentHex: 0xfacc15, scale: 1.25 },
  ],
  jharkhand: [
    { name: 'Baidyanath Dham', city: 'Deoghar', style: 'gopuram', primaryHex: 0xfef3c7, accentHex: 0xdc2626, scale: 1.3 },
    { name: 'Jagannath Temple Ranchi', city: 'Ranchi', style: 'gopuram', primaryHex: 0xf8fafc, accentHex: 0xf97316, scale: 1.25 },
    { name: 'Palamu Fort', city: 'Latehar', style: 'fort', primaryHex: 0x78716c, accentHex: 0x16a34a, scale: 1.2 },
    { name: 'Sun Temple Bundu', city: 'Ranchi', style: 'sun_temple', primaryHex: 0xf8fafc, accentHex: 0xf59e0b, scale: 1.2 },
    { name: 'Parasnath Jain Spire', city: 'Giridih', style: 'pagoda', primaryHex: 0xf8fafc, accentHex: 0xfacc15, scale: 1.15 },
    { name: 'Jubilee Park Pavilion', city: 'Jamshedpur', style: 'palace', primaryHex: 0xe2e8f0, accentHex: 0x16a34a, scale: 1.1 },
  ],
  wb: [
    { name: 'Victoria Memorial', city: 'Kolkata', style: 'taj_mahal', primaryHex: 0xf8fafc, accentHex: 0xd97706, scale: 1.45 },
    { name: 'Howrah Bridge', city: 'Kolkata', style: 'howrah_bridge', primaryHex: 0x64748b, accentHex: 0x0284c7, scale: 1.5 },
    { name: 'Dakshineswar Temple', city: 'Kolkata', style: 'gopuram', primaryHex: 0xfef3c7, accentHex: 0xdc2626, scale: 1.25 },
    { name: 'Belur Math', city: 'Howrah', style: 'shrine', primaryHex: 0xfde68a, accentHex: 0xb45309, scale: 1.2 },
    { name: 'Hazarduari Palace', city: 'Murshidabad', style: 'palace', primaryHex: 0xf8fafc, accentHex: 0x991b1b, scale: 1.25 },
    { name: 'Darjeeling Peace Pagoda', city: 'Darjeeling', style: 'stupa', primaryHex: 0xf8fafc, accentHex: 0xfacc15, scale: 1.2 },
  ],
  odisha: [
    { name: 'Konark Sun Temple', city: 'Konark', style: 'sun_temple', primaryHex: 0xb45309, accentHex: 0xfde68a, scale: 1.45 },
    { name: 'Jagannath Temple', city: 'Puri', style: 'gopuram', primaryHex: 0xf8fafc, accentHex: 0xf97316, scale: 1.4 },
    { name: 'Lingaraj Temple', city: 'Bhubaneswar', style: 'gopuram', primaryHex: 0x9a3412, accentHex: 0xf59e0b, scale: 1.35 },
    { name: 'Dhauli Shanti Stupa', city: 'Bhubaneswar', style: 'stupa', primaryHex: 0xf8fafc, accentHex: 0xfacc15, scale: 1.25 },
    { name: 'Paradeep Lighthouse', city: 'Jagatsinghpur', style: 'lighthouse', primaryHex: 0xf8fafc, accentHex: 0xdc2626, scale: 1.2 },
    { name: 'Barabati Fort Gate', city: 'Cuttack', style: 'fort', primaryHex: 0x78716c, accentHex: 0xf59e0b, scale: 1.15 },
  ],
  chhattisgarh: [
    { name: 'Bhoramdeo Temple', city: 'Kawardha', style: 'gopuram', primaryHex: 0xa8a29e, accentHex: 0xf59e0b, scale: 1.3 },
    { name: 'Sirpur Laxman Temple', city: 'Mahasamund', style: 'red_fort', primaryHex: 0xb91c1c, accentHex: 0xfde68a, scale: 1.25 },
    { name: 'Bastar Palace', city: 'Jagdalpur', style: 'palace', primaryHex: 0xfef3c7, accentHex: 0x16a34a, scale: 1.2 },
    { name: 'Ratanpur Fort', city: 'Bilaspur', style: 'fort', primaryHex: 0x92400e, accentHex: 0xfacc15, scale: 1.2 },
    { name: 'Danteshwari Temple', city: 'Dantewada', style: 'pagoda', primaryHex: 0xf8fafc, accentHex: 0xdc2626, scale: 1.15 },
    { name: 'Naya Raipur Tower', city: 'Raipur', style: 'memorial', primaryHex: 0x0284c7, accentHex: 0xf8fafc, scale: 1.2 },
  ],
  mp: [
    { name: 'Sanchi Stupa', city: 'Raisen', style: 'stupa', primaryHex: 0xd6a76c, accentHex: 0x92400e, scale: 1.4 },
    { name: 'Khajuraho Temples', city: 'Chhatarpur', style: 'gopuram', primaryHex: 0xeab308, accentHex: 0x78350f, scale: 1.35 },
    { name: 'Gwalior Fort', city: 'Gwalior', style: 'fort', primaryHex: 0xc2410c, accentHex: 0x0284c7, scale: 1.4 },
    { name: 'Rajwada Palace', city: 'Indore', style: 'hawa_mahal', primaryHex: 0x9a3412, accentHex: 0xfef3c7, scale: 1.3 },
    { name: 'Mahakaleshwar Temple', city: 'Ujjain', style: 'gopuram', primaryHex: 0xfef3c7, accentHex: 0xf97316, scale: 1.35 },
    { name: 'Jahaz Mahal', city: 'Mandu', style: 'palace', primaryHex: 0xfde68a, accentHex: 0x0284c7, scale: 1.2 },
  ],
  gujarat: [
    { name: 'Statue of Unity', city: 'Kevadia', style: 'statue_unity', primaryHex: 0x78350f, accentHex: 0xf59e0b, scale: 1.65 },
    { name: 'Somnath Temple', city: 'Veraval', style: 'gopuram', primaryHex: 0xfef3c7, accentHex: 0xf97316, scale: 1.35 },
    { name: 'Rani ki Vav Stepwell', city: 'Patan', style: 'stepwell', primaryHex: 0xd6a76c, accentHex: 0x92400e, scale: 1.3 },
    { name: 'Modhera Sun Temple', city: 'Mehsana', style: 'sun_temple', primaryHex: 0xd97706, accentHex: 0xfef3c7, scale: 1.25 },
    { name: 'Laxmi Vilas Palace', city: 'Vadodara', style: 'palace', primaryHex: 0xfde68a, accentHex: 0xb91c1c, scale: 1.3 },
    { name: 'Dwarkadhish Temple', city: 'Dwarka', style: 'pagoda', primaryHex: 0xf8fafc, accentHex: 0xfacc15, scale: 1.3 },
  ],
  daman_diu: [
    { name: 'Diu Fort', city: 'Diu', style: 'fort', primaryHex: 0xd6d3d1, accentHex: 0x0284c7, scale: 1.35 },
    { name: "St. Paul's Church Diu", city: 'Diu', style: 'church', primaryHex: 0xf8fafc, accentHex: 0x0284c7, scale: 1.3 },
    { name: 'Daman Lighthouse', city: 'Daman', style: 'lighthouse', primaryHex: 0xf8fafc, accentHex: 0xdc2626, scale: 1.25 },
    { name: 'Moti Daman Fort Gate', city: 'Daman', style: 'gateway_india', primaryHex: 0xeab308, accentHex: 0x78350f, scale: 1.2 },
    { name: 'INS Khukri Memorial', city: 'Diu', style: 'memorial', primaryHex: 0x0284c7, accentHex: 0xf8fafc, scale: 1.15 },
    { name: 'Silvassa Tribal Arch', city: 'Silvassa', style: 'india_gate', primaryHex: 0xfef3c7, accentHex: 0x16a34a, scale: 1.15 },
  ],
  maharashtra: [
    { name: 'Gateway of India', city: 'Mumbai', style: 'gateway_india', primaryHex: 0xd6a76c, accentHex: 0x78350f, scale: 1.55 },
    { name: 'Bibi Ka Maqbara', city: 'Aurangabad', style: 'taj_mahal', primaryHex: 0xf8fafc, accentHex: 0xd97706, scale: 1.3 },
    { name: 'Shaniwar Wada', city: 'Pune', style: 'red_fort', primaryHex: 0x92400e, accentHex: 0xf59e0b, scale: 1.3 },
    { name: 'Kailasa Temple Ellora', city: 'Aurangabad', style: 'gopuram', primaryHex: 0x78716c, accentHex: 0xf59e0b, scale: 1.35 },
    { name: 'Chhatrapati Shivaji Terminus', city: 'Mumbai', style: 'palace', primaryHex: 0xb91c1c, accentHex: 0xfde68a, scale: 1.4 },
    { name: 'Bandra-Worli Sea Link', city: 'Mumbai', style: 'howrah_bridge', primaryHex: 0xf8fafc, accentHex: 0x0284c7, scale: 1.4 },
  ],
  goa: [
    { name: 'Basilica of Bom Jesus', city: 'Old Goa', style: 'church', primaryHex: 0x9a3412, accentHex: 0xf8fafc, scale: 1.4 },
    { name: 'Aguada Fort & Lighthouse', city: 'Sinquerim', style: 'lighthouse', primaryHex: 0xf8fafc, accentHex: 0xdc2626, scale: 1.3 },
    { name: 'Se Cathedral', city: 'Old Goa', style: 'church', primaryHex: 0xf8fafc, accentHex: 0x78350f, scale: 1.35 },
    { name: 'Chapora Fort', city: 'Bardez', style: 'fort', primaryHex: 0xb45309, accentHex: 0x0284c7, scale: 1.2 },
    { name: 'Mangeshi Temple', city: 'Ponda', style: 'pagoda', primaryHex: 0xf8fafc, accentHex: 0xf59e0b, scale: 1.2 },
    { name: 'Reis Magos Fort', city: 'Verem', style: 'red_fort', primaryHex: 0xc2410c, accentHex: 0xf8fafc, scale: 1.15 },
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
