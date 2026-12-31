import { IndianStateDef } from './indiaStates';

export interface RegionalLineSet {
  who: 'A' | 'B';
  text: string;
  speakRoman: string;
  english: string;
}

export interface StateVoiceProfile {
  langCode: string;
  altLangCodes: string[];
  languageLabel: string;
  nativeScript: string;
  cadenceNote: string;
  pitchA: number;
  pitchB: number;
  rateA: number;
  rateB: number;
  pack: RegionalPackId;
  greetingNative: string;
  greetingRoman: string;
  greetingEnglish: string;
  dialectTag?: string;
}

export type RegionalPackId =
  | 'hindi_jk'
  | 'hindi_mountain'
  | 'hindi_haryana'
  | 'hindi_delhi'
  | 'hindi_up'
  | 'hindi_bihar'
  | 'hindi_rajasthan'
  | 'hindi_mp'
  | 'hindi_jharkhand'
  | 'hindi_chhattisgarh'
  | 'hindi_ladakh'
  | 'hindi_andaman'
  | 'punjabi'
  | 'marathi'
  | 'goan'
  | 'gujarati'
  | 'bengali'
  | 'assamese'
  | 'odia'
  | 'tamil'
  | 'telugu'
  | 'kannada'
  | 'malayalam'
  | 'nepali_sikkim'
  | 'ne_khasi'
  | 'ne_naga'
  | 'ne_meitei'
  | 'ne_mizo'
  | 'ne_arunachal';

export const STATE_VOICE_PROFILES: Record<string, StateVoiceProfile> = {
  jk: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Hindi', nativeScript: 'हिन्दी (जम्मू-कश्मीर)',
    cadenceNote: 'Warm J&K Hindi tone',
    pitchA: 0.96, pitchB: 1.14, rateA: 0.94, rateB: 1.0,
    pack: 'hindi_jk',
    greetingNative: 'नमस्ते जी! जम्मू-कश्मीर में आपका स्वागत है।',
    greetingRoman: 'Namaste ji! Jammu Kashmir mein aapka swagat hai.',
    greetingEnglish: 'Hello! Welcome to Jammu & Kashmir.',
  },
  ladakh: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Ladakhi Hindi', nativeScript: 'हिन्दी · जुले',
    cadenceNote: 'Calm Himalayan pace',
    pitchA: 0.92, pitchB: 1.1, rateA: 0.86, rateB: 0.92,
    pack: 'hindi_ladakh',
    greetingNative: 'जुले जी! लद्दाख में आपका स्वागत है।',
    greetingRoman: 'Julley ji! Ladakh mein aapka swagat hai.',
    greetingEnglish: 'Hello! Welcome to Ladakh.',
  },
  hp: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Pahadi Hindi', nativeScript: 'हिन्दी (पहाड़ी)',
    cadenceNote: 'Gentle hill melody',
    pitchA: 0.98, pitchB: 1.18, rateA: 0.92, rateB: 0.98,
    pack: 'hindi_mountain',
    greetingNative: 'राम राम जी! हिमाचल के पहाड़ों में स्वागत है।',
    greetingRoman: 'Ram Ram ji! Himachal ke pahadon mein swagat hai.',
    greetingEnglish: 'Greetings! Welcome to the hills of Himachal.',
  },
  punjab: {
    langCode: 'pa-IN', altLangCodes: ['pa', 'hi-IN'],
    languageLabel: 'Punjabi', nativeScript: 'ਪੰਜਾਬੀ',
    cadenceNote: 'Lively Punjabi rhythm',
    pitchA: 0.9, pitchB: 1.16, rateA: 1.06, rateB: 1.12,
    pack: 'punjabi',
    greetingNative: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ! ਪੰਜਾਬ ਵਿੱਚ ਜੀ ਆਇਆਂ ਨੂੰ।',
    greetingRoman: 'Sat Sri Akal ji! Punjab vich ji aayan nu.',
    greetingEnglish: 'Sat Sri Akal! Welcome to Punjab.',
  },
  chandigarh: {
    langCode: 'pa-IN', altLangCodes: ['pa', 'hi-IN'],
    languageLabel: 'Punjabi', nativeScript: 'ਪੰਜਾਬੀ (ਚੰਡੀਗੜ੍ਹ)',
    cadenceNote: 'Crisp urban Punjabi',
    pitchA: 0.94, pitchB: 1.2, rateA: 1.02, rateB: 1.08,
    pack: 'punjabi',
    greetingNative: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਸਿਟੀ ਬਿਊਟੀਫੁਲ ਚੰਡੀਗੜ੍ਹ ਵਿੱਚ ਸੁਆਗਤ ਹੈ।',
    greetingRoman: 'Sat Sri Akal! City Beautiful Chandigarh vich swagat hai.',
    greetingEnglish: 'Hello! Welcome to Chandigarh.',
  },
  uttarakhand: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Garhwali Hindi', nativeScript: 'हिन्दी (उत्तराखंड)',
    cadenceNote: 'Soft mountain cadence',
    pitchA: 0.95, pitchB: 1.15, rateA: 0.9, rateB: 0.96,
    pack: 'hindi_mountain',
    greetingNative: 'पैलाग जी! देवभूमि उत्तराखंड में स्वागत है।',
    greetingRoman: 'Pailag ji! Devbhoomi Uttarakhand mein swagat hai.',
    greetingEnglish: 'Warm greetings! Welcome to Uttarakhand.',
  },
  haryana: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Haryanvi', nativeScript: 'हरियाणवी हिन्दी',
    cadenceNote: 'Bold hearty Haryanvi',
    pitchA: 0.82, pitchB: 1.06, rateA: 1.04, rateB: 1.1,
    pack: 'hindi_haryana',
    greetingNative: 'राम राम भाई! हरियाणा में थारा स्वागत सै।',
    greetingRoman: 'Ram Ram bhai! Haryana mein thara swagat sai.',
    greetingEnglish: 'Ram Ram brother! Welcome to Haryana.',
  },
  delhi: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Hindi (Delhi)', nativeScript: 'हिन्दी (दिल्ली)',
    cadenceNote: 'Fast energetic Delhi tone',
    pitchA: 0.97, pitchB: 1.21, rateA: 1.08, rateB: 1.14,
    pack: 'hindi_delhi',
    greetingNative: 'अरे नमस्ते यार! दिल्ली में आपका स्वागत है।',
    greetingRoman: 'Arre namaste yaar! Dilli mein aapka swagat hai.',
    greetingEnglish: 'Hey hello! Welcome to Delhi.',
  },
  rajasthan: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Rajasthani', nativeScript: 'राजस्थानी हिन्दी',
    cadenceNote: 'Royal desert drawl',
    pitchA: 0.88, pitchB: 1.13, rateA: 0.9, rateB: 0.97,
    pack: 'hindi_rajasthan',
    greetingNative: 'खम्मा घणी सा! राजस्थान में पधारो।',
    greetingRoman: 'Khamma Ghani sa! Rajasthan mein padharo.',
    greetingEnglish: 'Khamma Ghani! Welcome to Rajasthan.',
  },
  up: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Hindi (Awadhi)', nativeScript: 'हिन्दी · अवधी',
    cadenceNote: 'Polite tehzeeb tone',
    pitchA: 0.91, pitchB: 1.17, rateA: 0.94, rateB: 1.01,
    pack: 'hindi_up',
    greetingNative: 'आदाब और नमस्ते भाईसाहब! उत्तर प्रदेश में आपका स्वागत है।',
    greetingRoman: 'Aadaab aur namaste bhaisaab! Uttar Pradesh mein aapka swagat hai.',
    greetingEnglish: 'Greetings sir! Welcome to Uttar Pradesh.',
  },
  bihar: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Bhojpuri / Hindi', nativeScript: 'भोजपुरी · हिन्दी',
    cadenceNote: 'Warm cheerful Bihar lilt',
    pitchA: 0.93, pitchB: 1.19, rateA: 1.0, rateB: 1.06,
    pack: 'hindi_bihar',
    greetingNative: 'प्रणाम भइया! का हाल बा? बिहार में स्वागत बा।',
    greetingRoman: 'Pranaam bhaiya! Ka haal ba? Bihar mein swagat ba.',
    greetingEnglish: 'Greetings brother! How are you? Welcome to Bihar.',
  },
  jharkhand: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Hindi (Nagpuri)', nativeScript: 'हिन्दी · नागपुरी',
    cadenceNote: 'Earthy plateau tone',
    pitchA: 0.9, pitchB: 1.12, rateA: 0.95, rateB: 1.02,
    pack: 'hindi_jharkhand',
    greetingNative: 'जोहार जी! झारखंड में आपका स्वागत है।',
    greetingRoman: 'Johar ji! Jharkhand mein aapka swagat hai.',
    greetingEnglish: 'Johar! Welcome to Jharkhand.',
  },
  wb: {
    langCode: 'bn-IN', altLangCodes: ['bn', 'bn-BD', 'hi-IN'],
    languageLabel: 'Bengali', nativeScript: 'বাংলা',
    cadenceNote: 'Melodic Bengali tone',
    pitchA: 1.01, pitchB: 1.24, rateA: 0.96, rateB: 1.02,
    pack: 'bengali',
    greetingNative: 'নমস্কার দাদা! পশ্চিমবঙ্গে স্বাগতম।',
    greetingRoman: 'Nomoshkar dada! Poshchimbongo e swagotom.',
    greetingEnglish: 'Hello brother! Welcome to West Bengal.',
  },
  sikkim: {
    langCode: 'ne-NP', altLangCodes: ['ne', 'hi-IN'],
    languageLabel: 'Nepali', nativeScript: 'नेपाली',
    cadenceNote: 'Sweet Himalayan Nepali',
    pitchA: 1.04, pitchB: 1.26, rateA: 0.93, rateB: 0.99,
    pack: 'nepali_sikkim',
    greetingNative: 'नमस्ते हजुर! सिक्किममा स्वागत छ।',
    greetingRoman: 'Namaste hajur! Sikkim ma swagat cha.',
    greetingEnglish: 'Hello! Welcome to Sikkim.',
  },
  assam: {
    langCode: 'as-IN', altLangCodes: ['as', 'bn-IN', 'hi-IN'],
    languageLabel: 'Assamese', nativeScript: 'অসমীয়া',
    cadenceNote: 'Gentle Brahmaputra flow',
    pitchA: 0.99, pitchB: 1.22, rateA: 0.91, rateB: 0.97,
    pack: 'assamese',
    greetingNative: 'নমস্কাৰ! অসমলৈ স্বাগতম।',
    greetingRoman: 'Nomoskar! Oxomoloi swagotom.',
    greetingEnglish: 'Hello! Welcome to Assam.',
  },
  arunachal: {
    langCode: 'hi-IN', altLangCodes: ['hi', 'en-IN'],
    languageLabel: 'Arunachali Hindi', nativeScript: 'हिन्दी · अरुणाचल',
    cadenceNote: 'Bright sunrise cadence',
    pitchA: 1.02, pitchB: 1.23, rateA: 0.95, rateB: 1.0,
    pack: 'ne_arunachal',
    greetingNative: 'नमस्ते दोस्त! अरुणाचल प्रदेश में स्वागत है।',
    greetingRoman: 'Namaste dost! Arunachal Pradesh mein swagat hai.',
    greetingEnglish: 'Hello friend! Welcome to Arunachal Pradesh.',
  },
  meghalaya: {
    langCode: 'en-IN', altLangCodes: ['hi-IN'],
    languageLabel: 'Khasi / English', nativeScript: 'Khasi · खसी',
    cadenceNote: 'Musical Shillong tone',
    pitchA: 1.06, pitchB: 1.28, rateA: 0.94, rateB: 1.0,
    pack: 'ne_khasi',
    greetingNative: 'Khublei shibun! Meghalaya mein swagat.',
    greetingRoman: 'Khublei shibun! Welcome to the clouds of Meghalaya.',
    greetingEnglish: 'Khublei (blessings)! Welcome to Meghalaya.',
  },
  nagaland: {
    langCode: 'en-IN', altLangCodes: ['hi-IN'],
    languageLabel: 'Nagamese', nativeScript: 'Nagamese',
    cadenceNote: 'Warm rhythmic Nagamese',
    pitchA: 0.96, pitchB: 1.18, rateA: 0.98, rateB: 1.04,
    pack: 'ne_naga',
    greetingNative: 'Hello bhai! Nagaland te ahibo bhal lagise.',
    greetingRoman: 'Hello bhai! Nagaland te ahibo bhal lagise.',
    greetingEnglish: 'Hello brother! Happy to see you in Nagaland.',
  },
  manipur: {
    langCode: 'hi-IN', altLangCodes: ['en-IN'],
    languageLabel: 'Meitei', nativeScript: 'মৈতৈলোন্ · Meitei',
    cadenceNote: 'Soft Imphal cadence',
    pitchA: 1.03, pitchB: 1.25, rateA: 0.9, rateB: 0.96,
    pack: 'ne_meitei',
    greetingNative: 'Khurumjari! Manipur da taramna okchari.',
    greetingRoman: 'Khurumjari! Manipur da taramna okchari.',
    greetingEnglish: 'Khurumjari! Warm welcome to Manipur.',
  },
  mizoram: {
    langCode: 'en-IN', altLangCodes: ['hi-IN'],
    languageLabel: 'Mizo', nativeScript: 'Mizo ṭawng',
    cadenceNote: 'Crisp hilltop Mizo',
    pitchA: 1.05, pitchB: 1.27, rateA: 0.92, rateB: 0.98,
    pack: 'ne_mizo',
    greetingNative: 'Chibai! Mizoram ah kan lo lawm a che.',
    greetingRoman: 'Chibai! Mizoram ah kan lo lawm a che.',
    greetingEnglish: 'Chibai! Welcome to Mizoram.',
  },
  tripura: {
    langCode: 'bn-IN', altLangCodes: ['bn', 'hi-IN'],
    languageLabel: 'Bengali / Kokborok', nativeScript: 'বাংলা · ককবরক',
    cadenceNote: 'Warm Tripura Bengali',
    pitchA: 0.98, pitchB: 1.2, rateA: 0.93, rateB: 0.99,
    pack: 'bengali',
    greetingNative: 'নমস্কার / খুলুমখা! ত্রিপুরায় স্বাগতম।',
    greetingRoman: 'Nomoshkar! Khulumkha! Tripura e swagotom.',
    greetingEnglish: 'Hello! Welcome to Tripura.',
  },
  odisha: {
    langCode: 'or-IN', altLangCodes: ['or', 'hi-IN'],
    languageLabel: 'Odia', nativeScript: 'ଓଡ଼ିଆ',
    cadenceNote: 'Soft lyrical Odia',
    pitchA: 0.95, pitchB: 1.19, rateA: 0.92, rateB: 0.98,
    pack: 'odia',
    greetingNative: 'ନମସ୍କାର ଭାଇ! ଓଡ଼ିଶାକୁ ସ୍ୱାଗତ।',
    greetingRoman: 'Nomoskar bhai! Odisha ku swagota.',
    greetingEnglish: 'Hello brother! Welcome to Odisha.',
  },
  chhattisgarh: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Chhattisgarhi', nativeScript: 'छत्तीसगढ़ी',
    cadenceNote: 'Friendly forest cadence',
    pitchA: 0.89, pitchB: 1.14, rateA: 0.94, rateB: 1.0,
    pack: 'hindi_chhattisgarh',
    greetingNative: 'जय जोहार संगवारी! छत्तीसगढ़ मा स्वागत हे।',
    greetingRoman: 'Jai Johar sangwari! Chhattisgarh ma swagat he.',
    greetingEnglish: 'Jai Johar friend! Welcome to Chhattisgarh.',
  },
  mp: {
    langCode: 'hi-IN', altLangCodes: ['hi'],
    languageLabel: 'Hindi (Malwi)', nativeScript: 'हिन्दी · मालवी',
    cadenceNote: 'Easy-going Indore-Bhopal',
    pitchA: 0.92, pitchB: 1.16, rateA: 0.97, rateB: 1.03,
    pack: 'hindi_mp',
    greetingNative: 'नमस्ते भीया! मध्य प्रदेश में स्वागत है जी।',
    greetingRoman: 'Namaste bhiya! Madhya Pradesh mein swagat hai ji.',
    greetingEnglish: 'Hello brother! Welcome to Madhya Pradesh.',
  },
  gujarat: {
    langCode: 'gu-IN', altLangCodes: ['gu', 'hi-IN'],
    languageLabel: 'Gujarati', nativeScript: 'ગુજરાતી',
    cadenceNote: 'Cheerful lilting Gujarati',
    pitchA: 0.99, pitchB: 1.24, rateA: 1.04, rateB: 1.1,
    pack: 'gujarati',
    greetingNative: 'કેમ છો ભાઈ! ગુજરાતમાં પધારો।',
    greetingRoman: 'Kem cho bhai! Gujarat ma padharo.',
    greetingEnglish: 'How are you brother! Welcome to Gujarat.',
  },
  daman_diu: {
    langCode: 'gu-IN', altLangCodes: ['gu', 'hi-IN'],
    languageLabel: 'Gujarati (Coastal)', nativeScript: 'ગુજરાતી (દમણ)',
    cadenceNote: 'Breezy coastal Gujarati',
    pitchA: 1.02, pitchB: 1.26, rateA: 0.98, rateB: 1.04,
    pack: 'gujarati',
    greetingNative: 'કેમ છો! દમણ અને દીવમાં સ્વાગત છે.',
    greetingRoman: 'Kem cho! Daman ane Diu ma swagat che.',
    greetingEnglish: 'How are you! Welcome to Daman & Diu.',
  },
  maharashtra: {
    langCode: 'mr-IN', altLangCodes: ['mr', 'hi-IN'],
    languageLabel: 'Marathi', nativeScript: 'मराठी',
    cadenceNote: 'Crisp spirited Marathi',
    pitchA: 0.88, pitchB: 1.14, rateA: 1.03, rateB: 1.09,
    pack: 'marathi',
    greetingNative: 'नमस्कार भाऊ! महाराष्ट्रात तुमचे स्वागत आहे.',
    greetingRoman: 'Namaskar bhau! Maharashtraat tumche swagat aahe.',
    greetingEnglish: 'Hello brother! Welcome to Maharashtra.',
  },
  goa: {
    langCode: 'mr-IN', altLangCodes: ['mr', 'hi-IN', 'en-IN'],
    languageLabel: 'Konkani', nativeScript: 'कोंकणी',
    cadenceNote: 'Relaxed Susegad coastal tone',
    pitchA: 0.96, pitchB: 1.19, rateA: 0.91, rateB: 0.97,
    pack: 'goan',
    greetingNative: 'देव बरें करूं! गोंयांत येवकार.',
    greetingRoman: 'Dev bare karu! Goyan yevkar.',
    greetingEnglish: 'May God bless you! Welcome to Goa.',
  },
  telangana: {
    langCode: 'te-IN', altLangCodes: ['te', 'hi-IN'],
    languageLabel: 'Telugu', nativeScript: 'తెలుగు (తెలంగాణ)',
    cadenceNote: 'Warm Deccani Telugu',
    pitchA: 0.91, pitchB: 1.16, rateA: 1.01, rateB: 1.07,
    pack: 'telugu',
    greetingNative: 'నమస్కారం అన్నా! తెలంగాణకు స్వాగతం.',
    greetingRoman: 'Namaskaram anna! Telangana ku swagatham.',
    greetingEnglish: 'Hello brother! Welcome to Telangana.',
  },
  ap: {
    langCode: 'te-IN', altLangCodes: ['te', 'hi-IN'],
    languageLabel: 'Telugu', nativeScript: 'తెలుగు (ఆంధ్ర)',
    cadenceNote: 'Musical coastal Telugu',
    pitchA: 0.94, pitchB: 1.2, rateA: 1.05, rateB: 1.11,
    pack: 'telugu',
    greetingNative: 'నమస్కారం అండీ! ఆంధ్రప్రదేశ్ కి స్వాగతం.',
    greetingRoman: 'Namaskaram andi! Andhra Pradesh ki swagatham.',
    greetingEnglish: 'Hello! Welcome to Andhra Pradesh.',
  },
  karnataka: {
    langCode: 'kn-IN', altLangCodes: ['kn', 'hi-IN'],
    languageLabel: 'Kannada', nativeScript: 'ಕನ್ನಡ',
    cadenceNote: 'Steady melodic Kannada',
    pitchA: 0.93, pitchB: 1.18, rateA: 0.99, rateB: 1.05,
    pack: 'kannada',
    greetingNative: 'ನಮಸ್ಕಾರ ಅಣ್ಣ! ಕರ್ನಾಟಕಕ್ಕೆ ಸುಸ್ವಾಗತ.',
    greetingRoman: 'Namaskara anna! Karnataka kke suswagatha.',
    greetingEnglish: 'Hello brother! Welcome to Karnataka.',
  },
  kerala: {
    langCode: 'ml-IN', altLangCodes: ['ml', 'hi-IN'],
    languageLabel: 'Malayalam', nativeScript: 'മലയാളം',
    cadenceNote: 'Rich rhythmic Malayalam',
    pitchA: 0.9, pitchB: 1.15, rateA: 1.08, rateB: 1.15,
    pack: 'malayalam',
    greetingNative: 'നമസ്കാരം ചേട്ടാ! കേരളത്തിലേക്ക് സ്വാഗതം.',
    greetingRoman: 'Namaskaram chetta! Keralathilekku swagatham.',
    greetingEnglish: 'Hello brother! Welcome to Kerala.',
  },
  tn: {
    langCode: 'ta-IN', altLangCodes: ['ta', 'hi-IN'],
    languageLabel: 'Tamil', nativeScript: 'தமிழ்',
    cadenceNote: 'Brisk rhythmic Tamil',
    pitchA: 0.92, pitchB: 1.17, rateA: 1.1, rateB: 1.16,
    pack: 'tamil',
    greetingNative: 'வணக்கம் அண்ணா! தமிழ்நாட்டுக்கு நல்வரவு.',
    greetingRoman: 'Vanakkam anna! Tamil Naattukku nalvaravu.',
    greetingEnglish: 'Vanakkam brother! Welcome to Tamil Nadu.',
  },
  puducherry: {
    langCode: 'ta-IN', altLangCodes: ['ta', 'en-IN'],
    languageLabel: 'Tamil (Puducherry)', nativeScript: 'தமிழ் · புதுவை',
    cadenceNote: 'Gentle breezy Pondy Tamil',
    pitchA: 0.98, pitchB: 1.22, rateA: 0.98, rateB: 1.04,
    pack: 'tamil',
    greetingNative: 'வணக்கம்! புதுச்சேரிக்கு நல்வரவு.',
    greetingRoman: 'Vanakkam! Puducherry kku nalvaravu.',
    greetingEnglish: 'Vanakkam! Welcome to Puducherry.',
  },
  lakshadweep: {
    langCode: 'ml-IN', altLangCodes: ['ml', 'en-IN'],
    languageLabel: 'Malayalam (Island)', nativeScript: 'മലയാളം · द्वीप',
    cadenceNote: 'Calm ocean breeze tone',
    pitchA: 0.97, pitchB: 1.2, rateA: 0.93, rateB: 0.98,
    pack: 'malayalam',
    greetingNative: 'നമസ്കാരം! ലക്ഷദ്വീപിലേക്ക് സ്വാഗതം.',
    greetingRoman: 'Namaskaram! Lakshadweep ilekku swagatham.',
    greetingEnglish: 'Hello! Welcome to Lakshadweep.',
  },
  andaman: {
    langCode: 'hi-IN', altLangCodes: ['hi', 'bn-IN'],
    languageLabel: 'Hindi (Island)', nativeScript: 'हिन्दी · अंडमान',
    cadenceNote: 'Relaxed harbor pace',
    pitchA: 0.95, pitchB: 1.16, rateA: 0.91, rateB: 0.97,
    pack: 'hindi_andaman',
    greetingNative: 'नमस्ते जी! अंडमान और निकोबार में स्वागत है।',
    greetingRoman: 'Namaste ji! Andaman aur Nicobar mein swagat hai.',
    greetingEnglish: 'Hello! Welcome to Andaman & Nicobar.',
  },
};

export function getVoiceProfileForState(stateId: string): StateVoiceProfile {
  return STATE_VOICE_PROFILES[stateId] || STATE_VOICE_PROFILES.delhi;
}

type TopicBucket = 'food' | 'market' | 'civic' | 'travel' | 'life';

function getTopicBucket(topic: string): TopicBucket {
  if (topic === 'chai') return 'food';
  if (topic === 'mandi' || topic === 'farm' || topic === 'mall') return 'market';
  if (topic === 'transport') return 'travel';
  if (topic === 'admin' || topic === 'court' || topic === 'sanitation' || topic === 'health' || topic === 'utility') return 'civic';
  return 'life';
}

function makePackLines(
  pack: RegionalPackId,
  bucket: TopicBucket,
  st: IndianStateDef,
  place: string,
): RegionalLineSet[] {
  const food = st.famousFood;
  const fruit = st.fruits[0] || 'ताज़ा फल';

  switch (pack) {
    case 'punjabi':
      if (bucket === 'food')
        return [
          { who: 'A', text: `ਓਏ ਵੀਰੇ! ਦੋ ਕੱਪ ਅਦਰਕ ਵਾਲੀ ਚਾਹ ਪਿਲਾ ਦੇ, ਅੱਜ ${place} ਵਿੱਚ ਮਜ਼ਾ ਆ ਰਿਹਾ।`, speakRoman: `Oye veere! Do cup adrak wali chaah pila de, ajj ${place} vich maza aa reha.`, english: `Hey brother! Two cups of ginger tea, ${place} feels great today.` },
          { who: 'B', text: `ਹੁਣੇ ਲੈ ਆਇਆ ਭਾਜੀ! ਨਾਲ ਗਰਮ ${food} ਵੀ ਰੱਖਾਂ?`, speakRoman: `Hune le aaya bhaji! Naal garam ${food} vi rakhaan?`, english: `Coming right up! Should I serve warm ${food} too?` },
          { who: 'A', text: `ਹਾਂ ਜੀ, ਪੰਜਾਬ ਦੀ ਸਵੇਰ ਬਿਨਾਂ ਚਾਹ ਤੇ ਵਧੀਆ ਖਾਣੇ ਦੇ ਅਧੂਰੀ ਹੈ।`, speakRoman: `Haan ji, Punjab di saver bina chaah te vadhiya khaane de adhuri hai.`, english: `Yes, a Punjab morning is incomplete without tea and great food.` },
          { who: 'B', text: `ਬਿਲਕੁਲ ਸਹੀ ਕਿਹਾ, ਬੱਸ ਅੱਡੇ ਤੋਂ ਲੋਕ ਆ ਰਹੇ ਨੇ।`, speakRoman: `Bilkul sahi keha, bus adde ton lok aa rahe ne.`, english: `Absolutely right, folks are arriving from the bus stand.` },
        ];
      if (bucket === 'market')
        return [
          { who: 'A', text: `ਆਹ ਦੇਖੋ ਜੀ, ਅੱਜ ਸਵੇਰੇ ਖੇਤਾਂ ਤੋਂ ਤਾਜ਼ੇ ${fruit} ਆਏ ਨੇ।`, speakRoman: `Aah dekho ji, ajj savere khetan ton taaze ${fruit} aaye ne.`, english: `Look here, fresh ${fruit} arrived from the farms this morning.` },
          { who: 'B', text: `ਦੋ ਕਿਲੋ ਤੋਲ ਦਿਓ ਭਾਜੀ, ਭਾਅ ਬਿਲਕੁਲ ਸਹੀ ਰੱਖਿਓ।`, speakRoman: `Do kilo tol diyo bhaji, bhaa bilkul sahi rakhiyo.`, english: `Weigh two kilos brother, keep a fair price.` },
          { who: 'A', text: `ਤੁਹਾਡੇ ਲਈ ਹਮੇਸ਼ਾ ਖ਼ਾਸ ਭਾਅ ਹੈ, ਬੈਗ ਵਿੱਚ ਪੈਕ ਕਰ ਦਿੰਦਾ।`, speakRoman: `Tuhade layi hamesha khaas bhaa hai, bag vich pack kar dinda.`, english: `Always a special price for you, packing it right now.` },
          { who: 'B', text: `ਧੰਨਵਾਦ ਜੀ! ਅੱਗੇ ਮੰਡੀ ਤੇ ਡੇਅਰੀ ਵੀ ਜਾਣਾ ਹੈ।`, speakRoman: `Dhannvaad ji! Agge mandi te dairy vi jaana hai.`, english: `Thank you! Heading to the dairy next.` },
        ];
      return [
        { who: 'A', text: `ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਵੀਰੇ! ${place} ਦੀਆਂ ਸੜਕਾਂ ਤੇ ਰੌਣਕ ਬਹੁਤ ਵਧੀਆ ਹੈ।`, speakRoman: `Sat Sri Akal veere! ${place} diyan sadkan te raunak bahut vadhiya hai.`, english: `Sat Sri Akal! The streets of ${place} look so lively.` },
        { who: 'B', text: `ਹਾਂ ਭਾਜੀ, ਸਾਰਾ ਸ਼ਹਿਰ ਆਪਣੇ ਕੰਮ-ਕਾਰ ਵਿੱਚ ਖੁਸ਼ ਹੈ।`, speakRoman: `Haan bhaji, saara shehar apne kaam-kaar vich khush hai.`, english: `Yes brother, the whole town is bustling happily.` },
        { who: 'A', text: `ਸ਼ਾਮ ਨੂੰ ਗੁਰਦੁਆਰਾ ਸਾਹਿਬ ਮੱਥਾ ਟੇਕਣ ਚੱਲੀਏ?`, speakRoman: `Shaam nu Gurdwara Sahib mattha tekan challiye?`, english: `Shall we visit the Gurdwara this evening?` },
        { who: 'B', text: `ਜ਼ਰੂਰ ਜੀ! ਫਿਰ ਮਿਲ ਕੇ ${food} ਖਾਵਾਂਗੇ।`, speakRoman: `Zaroor ji! Phir mil ke ${food} khaawange.`, english: `Of course! Then we'll eat ${food} together.` },
      ];

    case 'marathi':
      if (bucket === 'food')
        return [
          { who: 'A', text: `अरे भाऊ! दोन कटिंग चहा दे ना, ${place} मध्ये छान वाटतंय.`, speakRoman: `Arre bhau! Don cutting chaha de na, ${place} madhye chhaan vaat-tay.`, english: `Hey brother! Two cutting teas please, ${place} feels great.` },
          { who: 'B', text: `लगेच देतो दादा! सोबत गरमागरम ${food} ठेवू का?`, speakRoman: `Lagech deto dada! Sobat garmagaram ${food} thevu ka?`, english: `Right away! Shall I serve hot ${food} with it?` },
          { who: 'A', text: `हो नक्की! सकाळचा चहा म्हणजे वेगळीच मजा आहे.`, speakRoman: `Ho nakki! Sakalcha chaha mhanje veglich majaa aahe.`, english: `Yes definitely! Morning tea has its own charm.` },
          { who: 'B', text: `बरोबर, बस स्टॉपवरून गर्दी आता येतेच आहे.`, speakRoman: `Barobar, bus stop varun gardi aata yetech aahe.`, english: `True, the bus stop crowd is coming right now.` },
        ];
      if (bucket === 'market')
        return [
          { who: 'A', text: `ताजी ${fruit} आली आहे सकाळीच बागेतून, या पाहून घ्या!`, speakRoman: `Taaji ${fruit} aali aahe sakalich baagetoon, yaa paahun ghya!`, english: `Fresh ${fruit} came straight from the orchard this morning!` },
          { who: 'B', text: `दोन किलो द्या भाऊ, दर जरा नीट लावा हं.`, speakRoman: `Don kilo dya bhau, dar jara neet laava han.`, english: `Give me two kilos brother, keep a good rate.` },
          { who: 'A', text: `एकदम योग्य भाव आहे, पिशवीत नीट भरून देतो.`, speakRoman: `Ekdam yogya bhav aahe, pishvit neet bharun deto.`, english: `Very fair price, packing it nicely for you.` },
          { who: 'B', text: `धन्यवाद! नंतर बँक आणि पोस्टात जायचंय.`, speakRoman: `Dhanyavaad! Nantar bank aani postat jaaychay.`, english: `Thanks! Next I need to visit the bank and post office.` },
        ];
      return [
        { who: 'A', text: `नमस्कार दादा! ${place} चा परिसर किती स्वच्छ आणि छान दिसतोय.`, speakRoman: `Namaskar dada! ${place} cha parisar kiti swachha aani chhaan distoy.`, english: `Hello brother! ${place} looks so clean and nice.` },
        { who: 'B', text: `हो ना, सर्वजण आपापलं काम मनापासून करत आहेत.`, speakRoman: `Ho na, sarvajan aapapla kaam manaapasoon karat aahet.`, english: `Yes, everyone is doing their work whole-heartedly.` },
        { who: 'A', text: `संध्याकाळी मंदिरात जाऊन येऊया का?`, speakRoman: `Sandhyakali mandiraat jaaoon yeuya ka?`, english: `Shall we visit the temple this evening?` },
        { who: 'B', text: `नक्कीच! मग ${food} चा आस्वाद घेऊ.`, speakRoman: `Nakkich! Mag ${food} cha aaswaad gheu.`, english: `For sure! Then we'll enjoy ${food}.` },
      ];

    case 'bengali':
      if (bucket === 'food')
        return [
          { who: 'A', text: `দাদা, দু-কাপ গরম আদা চা দিন তো! ${place}-এর হাওয়া দারুণ।`, speakRoman: `Dada, du-cup gorom ada cha din to! ${place}-er hawa darun.`, english: `Brother, two cups of hot ginger tea! The breeze in ${place} is lovely.` },
          { who: 'B', text: `এক্ষুনি দিচ্ছি! সাথে গরম ${food} দেবো নাকি?`, speakRoman: `Ekkhuni dichchi! Sathe gorom ${food} debo naki?`, english: `Right away! Should I give warm ${food} with it?` },
          { who: 'A', text: `অবশ্যই! সকালের আড্ডা চা ছাড়া জমে নাকি?`, speakRoman: `Oboshshoi! Sokaler adda cha chhara jome naki?`, english: `Of course! Morning chat never shines without tea.` },
          { who: 'B', text: `একদম ঠিক বলেছেন, বাজারে লোকজন জমছে।`, speakRoman: `Ekdom thik bolechen, bajare lokjon jomche.`, english: `Exactly right, the market crowd is gathering.` },
        ];
      return [
        { who: 'A', text: `নমস্কার দাদা! আজ ${place}-এ কেমন বাজার চলছে?`, speakRoman: `Nomoshkar dada! Aaj ${place}-e kemon bajar cholche?`, english: `Hello brother! How is the market in ${place} today?` },
        { who: 'B', text: `খুব ভালো, একদম টাটকা ${fruit} এসেছে সকালবেলা।`, speakRoman: `Khub bhalo, ekdom tatka ${fruit} esheche sokalbela.`, english: `Very good, super fresh ${fruit} arrived this morning.` },
        { who: 'A', text: `সন্ধ্যায় একটু গান-বাজনা আর আড্ডা হবে তো?`, speakRoman: `Sondhyay ektu gaan-bajna aar adda hobe to?`, english: `Shall we have some music and adda this evening?` },
        { who: 'B', text: `নিশ্চয়ই! সাথে মিষ্টি আর ${food} থাকবে।`, speakRoman: `Nishchoyi! Sathe mishti aar ${food} thakbe.`, english: `Certainly! With sweets and ${food}.` },
      ];

    case 'gujarati':
      if (bucket === 'food')
        return [
          { who: 'A', text: `અરે ભાઈ, બે કપ મસાલા ચા આપો ને! ${place} માં મજા આવે છે.`, speakRoman: `Arre bhai, be cup masala cha aapo ne! ${place} ma maja aave che.`, english: `Hey brother, two cups of masala tea! ${place} feels wonderful.` },
          { who: 'B', text: `તરત લાવું છું! સાથે ગરમાગરમ ${food} ખાશો ને?`, speakRoman: `Tarat laavu chu! Sathe garmagaram ${food} khasho ne?`, english: `Bringing it right away! Will you have hot ${food} too?` },
          { who: 'A', text: `હા જી, સવારની ચા અને નાસ્તો એટલે જલસો!`, speakRoman: `Haa ji, savaarni cha ane naasto etle jalso!`, english: `Yes, morning tea and snacks mean pure joy!` },
          { who: 'B', text: `બરાબર, બજારમાં ગ્રાહકો આવવા લાગ્યા છે.`, speakRoman: `Baraabar, bajaarma grahako aavva laagya che.`, english: `True, shoppers are already arriving at the market.` },
        ];
      return [
        { who: 'A', text: `કેમ છો ભાઈ? ${place} ની બજારમાં આજે તાજાં ${fruit} આવ્યાં છે!`, speakRoman: `Kem cho bhai? ${place} ni bajaarma aaje taaja ${fruit} aavya che!`, english: `How are you? Fresh ${fruit} arrived in ${place} market today!` },
        { who: 'B', text: `બહુ સરસ! બે કિલો આપી દો, ભાવ વ્યાજબી રાખજો.`, speakRoman: `Bahu saras! Be kilo aapi do, bhaav vyajbi rakhjo.`, english: `Very nice! Give two kilos at a fair price.` },
        { who: 'A', text: `ચોક્કસ, તમારા માટે ખાસ પસંદ કરીને મૂકું છું.`, speakRoman: `Chokkas, tamara maate khaas pasand karine muku chu.`, english: `Sure, picking the best ones just for you.` },
        { who: 'B', text: `આભાર ભાઈ, સાંજે ગરબા અને ફરવા જઈશું.`, speakRoman: `Aabhar bhai, saanje garba ane farva jaishu.`, english: `Thanks brother, we'll go for a stroll this evening.` },
      ];

    case 'tamil':
      if (bucket === 'food')
        return [
          { who: 'A', text: `அண்ணா, ரெண்டு ஃபில்டர் காபி கொடுங்க! ${place} ரொம்ப சூப்பரா இருக்கு.`, speakRoman: `Anna, rendu filter coffee kodunga! ${place} romba superaa irukku.`, english: `Brother, two filter coffees please! ${place} looks awesome.` },
          { who: 'B', text: `இதோ உடனே தர்றேன்! சூடான ${food} வேணுமா?`, speakRoman: `Idho udane tharren! Soodaana ${food} venuma?`, english: `Coming right now! Would you like hot ${food}?` },
          { who: 'A', text: `ஆமாங்க, காலை காபியும் நல்ல உணவும் இருந்தா நாள் அமோகமா இருக்கும்.`, speakRoman: `Aamaanga, kaalai coffee-yum nalla unavum irundha naal amogama irukkum.`, english: `Yes, morning coffee and good food make the day great.` },
          { who: 'B', text: `சரிங்க, பஸ் ஸ்டாண்ட்ல கூட்டம் இப்போ வர ஆரம்பிச்சிடுச்சு.`, speakRoman: `Saringa, bus stand-la koottam ippo vara aarambichiduchu.`, english: `True, the bus stand crowd is starting to gather.` },
        ];
      return [
        { who: 'A', text: `வணக்கம் அண்ணா! ${place} சந்தைக்கு இன்னைக்கு புது ${fruit} வந்திருக்கு.`, speakRoman: `Vanakkam anna! ${place} sandhaikku innaikku pudhu ${fruit} vandhirukku.`, english: `Vanakkam! Fresh ${fruit} arrived at ${place} market today.` },
        { who: 'B', text: `ரொம்ப நல்லது, ரெண்டு கிலோ போடுங்க! விலை சரியா சொல்லுங்க.`, speakRoman: `Romba nalladhu, rendu kilo podunga! Vilai sariya sollunga.`, english: `Very good, pack two kilos at a fair price.` },
        { who: 'A', text: `உங்களுக்காக நல்ல பழமா எடுத்துத் தர்றேன்.`, speakRoman: `Ungalukkaaga nalla pazhamaa eduthu tharren.`, english: `I'll pick the finest fruit just for you.` },
        { who: 'B', text: `ரொம்ப நன்றி! சாயங்காலம் கோயிலுக்குப் போலாம்.`, speakRoman: `Romba nandri! Saayangalam koyilukku polaam.`, english: `Thank you very much! Let's visit the temple this evening.` },
      ];

    case 'telugu':
      if (bucket === 'food')
        return [
          { who: 'A', text: `అన్నా, రెండు అల్లం టీ ఇవ్వండి! ${place} వాతావరణం చాలా బాగుంది.`, speakRoman: `Anna, rendu allam tea ivvandi! ${place} vaathaavaranam chaala baagundi.`, english: `Brother, two ginger teas! The weather in ${place} is lovely.` },
          { who: 'B', text: `ఇప్పుడే ఇస్తాను! వేడివేడి ${food} కూడా పెట్టాలా?`, speakRoman: `Ippude isthaanu! Vedivedi ${food} kooda pettaala?`, english: `Right away! Should I serve hot ${food} too?` },
          { who: 'A', text: `అవునన్నా, ఉదయం టీ తాగితేనే రోజంతా హుషారుగా ఉంటుంది.`, speakRoman: `Avunanna, udayam tea thaagithene rojantha hushaaruga untundi.`, english: `Yes, morning tea keeps the whole day energetic.` },
          { who: 'B', text: `నిజమే, మార్కెట్‌లో సందడి మొదలైంది.`, speakRoman: `Nijame, market-lo sandadi modalaindi.`, english: `True, the market hustle has started.` },
        ];
      return [
        { who: 'A', text: `నమస్కారం అండీ! ${place} లో తాజా ${fruit} ఇప్పుడే దిగాయి.`, speakRoman: `Namaskaram andi! ${place} lo thaaja ${fruit} ippude digaayi.`, english: `Hello! Fresh ${fruit} just arrived in ${place}.` },
        { who: 'B', text: `బాగున్నాయి! రెండు కిలోలు కట్టండి, మంచి ధర ఇవ్వండి.`, speakRoman: `Baagunnayi! Rendu kilolu kattandi, manchi dhara ivvandi.`, english: `They look great! Pack two kilos at a good price.` },
        { who: 'A', text: `తప్పకుండా, మీకోసం ఏరి పెడతాను.`, speakRoman: `Thappakunda, meekosam eri pedathaanu.`, english: `Definitely, handpicking the best for you.` },
        { who: 'B', text: `ధన్యవాదాలు! సాయంత్రం గుడికి వెళ్దాం.`, speakRoman: `Dhanyavaadaalu! Saayanthram gudiki veldhaam.`, english: `Thanks! Let's visit the temple this evening.` },
      ];

    case 'kannada':
      if (bucket === 'food')
        return [
          { who: 'A', text: `ಅಣ್ಣಾ, ಎರಡು ಫಿಲ್ಟರ್ ಕಾಫಿ ಕೊಡಿ! ${place} ತುಂಬಾ ಚೆನ್ನಾಗಿದೆ.`, speakRoman: `Anna, eradu filter coffee kodi! ${place} tumba chennaagide.`, english: `Brother, two filter coffees! ${place} looks wonderful.` },
          { who: 'B', text: `ಈಗಲೇ ಕೊಡ್ತೀನಿ! ಬಿಸಿ ${food} ಬೇಕಾ?`, speakRoman: `Eegale kodteeni! Bisi ${food} beka?`, english: `Coming right up! Want hot ${food}?` },
          { who: 'A', text: `ಹೌದು ಅಣ್ಣ, ಬೆಳಗಿನ ಕಾಫಿ ಕುಡಿದರೆ ಮನಸ್ಸಿಗೆ ಖುಷಿ.`, speakRoman: `Haudu anna, belagina coffee kudidare manassige khushi.`, english: `Yes brother, morning coffee makes the heart happy.` },
          { who: 'B', text: `ನಿಜ, ಬಸ್ ಸ್ಟ್ಯಾಂಡ್ ಹತ್ರ ಜನ ಸೇರ್ತಿದ್ದಾರೆ.`, speakRoman: `Nija, bus stand hatra jana sertiddaare.`, english: `True, crowds are gathering near the bus stand.` },
        ];
      return [
        { who: 'A', text: `ನಮಸ್ಕಾರ! ${place} ಮಾರುಕಟ್ಟೆಗೆ ತಾಜಾ ${fruit} ಬಂದಿದೆ ನೋಡಿ.`, speakRoman: `Namaskara! ${place} maarukattege taaja ${fruit} bandide nodi.`, english: `Hello! Look, fresh ${fruit} arrived at ${place} market.` },
        { who: 'B', text: `ಚೆನ್ನಾಗಿದೆ, ಎರಡು ಕಿಲೋ ಕೊಡಿ! ಸರಿಯಾದ ಬೆಲೆ ಹಾಕಿ.`, speakRoman: `Chennaagide, eradu kilo kodi! Sariyaada bele haaki.`, english: `Looks good, give two kilos at a fair price.` },
        { who: 'A', text: `ಖಂಡಿತಾ, ಒಳ್ಳೆಯ ಹಣ್ಣುಗಳನ್ನೇ ಆರಿಸಿ ಕೊಡ್ತೀನಿ.`, speakRoman: `Khandita, olleya hannugalannae aarisi kodteeni.`, english: `Sure, choosing only the best fruits for you.` },
        { who: 'B', text: `ಧನ್ಯವಾದಗಳು! ಸಂಜೆ ದೇವಸ್ಥಾನಕ್ಕೆ ಹೋಗೋಣ.`, speakRoman: `Dhanyavaadagalu! Sanje devasthaanakke hogona.`, english: `Thank you! Let's go to the temple in the evening.` },
      ];

    case 'malayalam':
      if (bucket === 'food')
        return [
          { who: 'A', text: `ചേട്ടാ, രണ്ട് ചൂടു ചായ തരൂ! ${place} വളരെ സുന്ദരമാണ്.`, speakRoman: `Chetta, randu choodu chaaya tharoo! ${place} valare sundaramaanu.`, english: `Brother, two hot teas! ${place} is so beautiful.` },
          { who: 'B', text: `ഇപ്പോൾ തരാം! നല്ല ചൂട് ${food} വേണോ?`, speakRoman: `Ippol tharaam! Nalla choodu ${food} veno?`, english: `Right away! Would you like hot ${food}?` },
          { who: 'A', text: `വേണം ചേട്ടാ, രാവിലത്തെ ചായക്ക് ഒരു പ്രത്യേക രുചിയുണ്ട്.`, speakRoman: `Venam chetta, raavilathe chaayakku oru prathyeka ruchiyundu.`, english: `Yes brother, morning tea has a special taste.` },
          { who: 'B', text: `ശരിയാണ്, മാർക്കറ്റിൽ ആളുകൾ എത്തിത്തുടങ്ങി.`, speakRoman: `Shariyaanu, market-il aalukal ethithudangi.`, english: `Right, people are starting to arrive at the market.` },
        ];
      return [
        { who: 'A', text: `നമസ്കാരം! ഇന്ന് ${place} ചന്തയിൽ ഫ്രഷ് ${fruit} വന്നിട്ടുണ്ട്.`, speakRoman: `Namaskaram! Innu ${place} chanthayil fresh ${fruit} vannittundu.`, english: `Hello! Fresh ${fruit} arrived at ${place} market today.` },
        { who: 'B', text: `രണ്ട് കിലോ എടുക്ക്, നല്ല വിലയ്ക്ക് തരണം.`, speakRoman: `Randu kilo edukku, nalla vilaykku tharanam.`, english: `Pack two kilos at a fair price.` },
        { who: 'A', text: `തീർച്ചയായും, നല്ലത് നോക്കി പാക്ക് ചെയ്യാം.`, speakRoman: `Theerchayaayum, nallathu nokki pack cheyyaam.`, english: `Definitely, selecting the best ones for you.` },
        { who: 'B', text: `വളരെ നന്ദി! വൈകുന്നേരം നമുക്ക് കായൽക്കരയിൽ കാണാം.`, speakRoman: `Valare nandi! Vaikunneram namukku kaayalkkarayil kaanaam.`, english: `Thank you! Let's meet by the waterside this evening.` },
      ];

    case 'odia':
      return [
        { who: 'A', text: `ନମସ୍କାର ଭାଇ! ${place} ରେ ଆଜି ବହୁତ ତାଜା ${fruit} ଆସିଛି।`, speakRoman: `Nomoskar bhai! ${place} re aaji bahut taaja ${fruit} aasichi.`, english: `Hello brother! Very fresh ${fruit} arrived in ${place} today.` },
        { who: 'B', text: `ବଢ଼ିଆ କଥା! ଦୁଇ କପ୍ ଚା ଆଉ ଗରମ ${food} ମଧ୍ୟ ଦିଅନ୍ତୁ।`, speakRoman: `Badhiya katha! Dui cup chaa aau gorom ${food} madhya diantu.`, english: `Wonderful! Give two cups of tea and warm ${food} too.` },
        { who: 'A', text: `ଏବେ ଦେଉଛି, ସକାଳର ପରିବେଶ ଭାରି ଭଲ ଲାଗୁଛି।`, speakRoman: `Ebe deuchi, sakaalara paribesa bhaari bhala laaguchi.`, english: `Right away, the morning atmosphere feels lovely.` },
        { who: 'B', text: `ଧନ୍ୟବାଦ ଭାଇ, ସନ୍ଧ୍ୟାରେ ମନ୍ଦିରକୁ ଯିବା।`, speakRoman: `Dhanyavaad bhai, sandhyare mandiraku jiba.`, english: `Thanks brother, let's go to the temple this evening.` },
      ];

    case 'assamese':
      return [
        { who: 'A', text: `নমস্কাৰ দাদা! ${place}-ত আজি বৰ সুন্দৰ বতৰ। দুকাপ চাহ খাব নেকি?`, speakRoman: `Nomoskar dada! ${place}-ot aaji bor xundor botor. Dukaap saah khabo neki?`, english: `Hello brother! Lovely weather in ${place}. Shall we have two teas?` },
        { who: 'B', text: `হয় নিশ্চয়! লগত অলপ ${food} আৰু তাজা ${fruit} হ’লে ভাল।`, speakRoman: `Hoy nishchoy! Logot olop ${food} aaru taaja ${fruit} hole bhaal.`, english: `Yes certainly! Great with ${food} and fresh ${fruit}.` },
        { who: 'A', text: `মই এতিয়াই আনি আছোঁ, বজাৰখন জমেই উঠিছে।`, speakRoman: `Moi etiyai aani aaso, bojarkhon jomei uthise.`, english: `Bringing it right now, the market is coming alive.` },
        { who: 'B', text: `বহুত ধন্যবাদ দাদা, আবেলি নৈৰ পাৰত লগ পাম।`, speakRoman: `Bohut dhonyobaad dada, aabeli noir paarot log paam.`, english: `Thank you brother, let's meet by the river this evening.` },
      ];

    case 'nepali_sikkim':
      return [
        { who: 'A', text: `नमस्ते हजुर! ${place} मा आज चिसो हावा र घाम रमाइलो छ।`, speakRoman: `Namaste hajur! ${place} ma aaja chiso hawa ra ghaam ramailo cha.`, english: `Hello! Cool breeze and warm sun feel lovely in ${place}.` },
        { who: 'B', text: `दुई कप तातो चिया र ${food} ल्याउनुहोस् न!`, speakRoman: `Dui cup taato chiya ra ${food} lyaunuhos na!`, english: `Please bring two cups of hot tea and ${food}!` },
        { who: 'A', text: `अहिले नै लिएर आउँछु, ताजा ${fruit} पनि आएको छ।`, speakRoman: `Ahile nai liyera aauchu, taaja ${fruit} pani aayeko cha.`, english: `Bringing it right away, fresh ${fruit} arrived too.` },
        { who: 'B', text: `धेरै धन्यवाद हजुर, पहाडको जीवन एकदम शान्त छ।`, speakRoman: `Dherai dhanyavaad hajur, pahadko jeevan ekdam shanta cha.`, english: `Thank you so much, hill life is so peaceful.` },
      ];

    case 'goan':
      return [
        { who: 'A', text: `देव बरें करूं! ${place} च्या वाऱ्यान आज मस्त वाटता.`, speakRoman: `Dev bare karu! ${place} chya vaaryan aaj mast vaat-ta.`, english: `Blessings! The breeze at ${place} feels great today.` },
        { who: 'B', text: `दोन कप च्या आनी गरम ${food} दी मरे!`, speakRoman: `Don cup cha aani gorom ${food} di mare!`, english: `Give us two cups of tea and hot ${food}!` },
        { who: 'A', text: `आतां दितो, सुसेगाद जिवित आमचें गोंयचें.`, speakRoman: `Aatan dito, susegad jivit aamchen Goychen.`, english: `Right away, our relaxed Goan life.` },
        { who: 'B', text: `बरोबर, सांजे समुद्राचेर वचून येवया.`, speakRoman: `Barobar, saanje samudraacher vachun yevya.`, english: `True, let's head down to the sea this evening.` },
      ];

    case 'hindi_haryana':
      return [
        { who: 'A', text: `राम राम भाई! ${place} में आज बढ़िया रौनक लाग रही सै।`, speakRoman: `Ram Ram bhai! ${place} mein aaj badhiya raunak laag rahi sai.`, english: `Ram Ram brother! ${place} is looking super lively today.` },
        { who: 'B', text: `दो गिलास लस्सी और गरम ${food} ला दे, ताज़ा ${fruit} भी रखियो।`, speakRoman: `Do glass lassi aur garam ${food} la de, taaza ${fruit} bhi rakhiyo.`, english: `Bring two glasses of lassi, hot ${food}, and fresh ${fruit}.` },
        { who: 'A', text: `ले भाई, अभी धर दूं। मंडी में ट्रॉली भी पहुंच गई।`, speakRoman: `Le bhai, abhi dhar doon. Mandi mein trolley bhi pahunch gayi.`, english: `Right away brother. The cart just reached the market too.` },
        { who: 'B', text: `बढ़िया काम सै, साँझ ने अखाड़े में मिल्यांगे।`, speakRoman: `Badhiya kaam sai, saanjh ne akhaade mein milange.`, english: `Great job, we'll meet in the evening.` },
      ];

    case 'hindi_rajasthan':
      return [
        { who: 'A', text: `खम्मा घणी सा! आज ${place} री हवा में बड़ी मीठास है।`, speakRoman: `Khamma Ghani sa! Aaj ${place} ri hawa mein badi meethaas hai.`, english: `Khamma Ghani! There's sweetness in the breeze of ${place} today.` },
        { who: 'B', text: `दो कप अदरक चाय अर गरम ${food} लगा दो सा।`, speakRoman: `Do cup adrak chai ar garam ${food} laga do sa.`, english: `Please serve two cups of ginger tea and hot ${food}.` },
        { who: 'A', text: `हुकुम, अबार लायो! ताजा ${fruit} भी बाजार में आया है।`, speakRoman: `Hukum, abaar layo! Taaza ${fruit} bhi bajaar mein aaya hai.`, english: `Right away! Fresh ${fruit} also arrived in the market.` },
        { who: 'B', text: `घणो धन्यवाद सा, सांझ ने घूमने चालां।`, speakRoman: `Ghano dhanyavaad sa, saanjh ne ghoomne chaalaan.`, english: `Many thanks, let's stroll around this evening.` },
      ];

    case 'hindi_bihar':
      return [
        { who: 'A', text: `प्रणाम भइया! आज ${place} के बाजार में बड़ा भीड़ बा।`, speakRoman: `Pranaam bhaiya! Aaj ${place} ke bajaar mein bada bheed ba.`, english: `Greetings brother! ${place} market is bustling today.` },
        { who: 'B', text: `हँ भाई, दु कप चाय आ गरम ${food} मिल जाई त मजा आ जाई!`, speakRoman: `Haan bhai, du cup chai aa garam ${food} mil jaayi ta maja aa jaayi!`, english: `Yes, two teas and hot ${food} would be awesome!` },
        { who: 'A', text: `अभी देत बानी, बाग से ताज़ा ${fruit} भी आइल बा।`, speakRoman: `Abhi det baani, baag se taaza ${fruit} bhi aail ba.`, english: `Coming right up, fresh ${fruit} came from the orchard too.` },
        { who: 'B', text: `बहुत धन्यवाद भइया, साँझ के घाट पर मिलब जा।`, speakRoman: `Bahut dhanyavaad bhaiya, saanjh ke ghaat par milab ja.`, english: `Thanks brother, see you at the river ghat this evening.` },
      ];

    case 'hindi_up':
      return [
        { who: 'A', text: `आदाब भाईसाहब! ${place} में आज सुबह का मौसम बड़ा सुहाना है।`, speakRoman: `Aadaab bhaisaab! ${place} mein aaj subah ka mausam bada suhana hai.`, english: `Greetings sir! Morning weather in ${place} is very pleasant.` },
        { who: 'B', text: `बिल्कुल जनाब, दो कुल्हड़ चाय और गरमागरम ${food} हो जाए।`, speakRoman: `Bilkul janaab, do kulhad chai aur garmagaram ${food} ho jaaye.`, english: `Indeed, let's have two clay-cup teas and hot ${food}.` },
        { who: 'A', text: `जी ज़रूर, मंडी से ताज़े ${fruit} भी आ चुके हैं।`, speakRoman: `Ji zaroor, mandi se taaze ${fruit} bhi aa chuke hain.`, english: `Of course, fresh ${fruit} have already arrived at the market.` },
        { who: 'B', text: `शुक्रिया भाईसाहब, शाम की आरती में मिलते हैं।`, speakRoman: `Shukriya bhaisaab, shaam ki aarti mein milte hain.`, english: `Thank you sir, see you at the evening aarti.` },
      ];

    case 'hindi_delhi':
      return [
        { who: 'A', text: `अरे भाई, दो कटिंग चाय पिलवा दे! आज ${place} में फुल ट्रैफिक है।`, speakRoman: `Arre bhai, do cutting chai pilwa de! Aaj ${place} mein full traffic hai.`, english: `Hey bro, two cutting teas! ${place} is packed with traffic today.` },
        { who: 'B', text: `सही में यार, मेट्रो ले लेनी चाहिए थी। साथ में ${food} ले लें?`, speakRoman: `Sahi mein yaar, metro le leni chahiye thi. Saath mein ${food} le lein?`, english: `Seriously, should've taken the metro. Grab ${food} too?` },
        { who: 'A', text: `एकदम बढ़िया! मंडी के ताज़े ${fruit} भी पैक करवा लेंगे।`, speakRoman: `Ekdam badhiya! Mandi ke taaze ${fruit} bhi pack karwa lenge.`, english: `Awesome! We'll pack fresh ${fruit} from the market too.` },
        { who: 'B', text: `डन भाई, शाम को मिलते हैं।`, speakRoman: `Done bhai, shaam ko milte hain.`, english: `Deal bro, see you in the evening.` },
      ];

    case 'hindi_chhattisgarh':
      return [
        { who: 'A', text: `जय जोहार संगवारी! ${place} मा आज बढ़िया सुहाना मौसम हे।`, speakRoman: `Jai Johar sangwari! ${place} ma aaj badhiya suhana mausam he.`, english: `Jai Johar friend! Lovely weather in ${place} today.` },
        { who: 'B', text: `दु कप चाय अऊ गरम ${food} मंगा ले संगी।`, speakRoman: `Du cup chai aau garam ${food} manga le sangi.`, english: `Order two cups of tea and hot ${food}, friend.` },
        { who: 'A', text: `तुरते लावत हंव, ताजा ${fruit} घलो आ गे हे।`, speakRoman: `Turte laavat hanv, taaza ${fruit} ghalo aa ge he.`, english: `Bringing it right now, fresh ${fruit} arrived too.` },
        { who: 'B', text: `बहुत धन्यवाद संगवारी, संझा बेरा मिलबो।`, speakRoman: `Bahut dhanyavaad sangwari, sanjha bera milbo.`, english: `Thanks friend, let's meet in the evening.` },
      ];

    case 'hindi_mp':
      return [
        { who: 'A', text: `अरे भीया! ${place} में आज सुबह-सुबह बड़ा मज़ा आ रहा है।`, speakRoman: `Arre bhiya! ${place} mein aaj subah-subah bada maja aa raha hai.`, english: `Hey brother! Morning feels awesome in ${place} today.` },
        { who: 'B', text: `दो कप चाय और गरमागरम ${food} लगा दो भाई।`, speakRoman: `Do cup chai aur garmagaram ${food} laga do bhai.`, english: `Serve two cups of tea and hot ${food}, brother.` },
        { who: 'A', text: `अभी लो भीया! मंडी में ताज़े ${fruit} भी बढ़िया आए हैं।`, speakRoman: `Abhi lo bhiya! Mandi mein taaze ${fruit} bhi badhiya aaye hain.`, english: `Right away! Fresh ${fruit} came to the market too.` },
        { who: 'B', text: `बहुत बढ़िया, शाम को घूमने चलते हैं।`, speakRoman: `Bahut badhiya, shaam ko ghoomne chalte hain.`, english: `Great, let's go for an evening walk.` },
      ];

    case 'hindi_jharkhand':
      return [
        { who: 'A', text: `जोहार जी! ${place} का हरा-भरा मौसम आज बहुत बढ़िया लग रहा है।`, speakRoman: `Johar ji! ${place} ka hara-bhara mausam aaj bahut badhiya lag raha hai.`, english: `Johar! The green weather of ${place} feels great today.` },
        { who: 'B', text: `दो कप गरम चाय और ${food} दे दीजिए भाई।`, speakRoman: `Do cup garam chai aur ${food} de dijiye bhai.`, english: `Please give two cups of hot tea and ${food}.` },
        { who: 'A', text: `तुरंत लाता हूं, बाज़ार में ताज़ा ${fruit} भी मिला है।`, speakRoman: `Turant laata hoon, bajaar mein taaza ${fruit} bhi mila hai.`, english: `Bringing it now, fresh ${fruit} is in the market too.` },
        { who: 'B', text: `धन्यवाद भाई, शाम को मिलते हैं।`, speakRoman: `Dhanyavaad bhai, shaam ko milte hain.`, english: `Thanks brother, see you this evening.` },
      ];

    case 'hindi_ladakh':
      return [
        { who: 'A', text: `जुले जी! आज ${place} की ठंडी हवा में धूप कितनी अच्छी लग रही है।`, speakRoman: `Julley ji! Aaj ${place} ki thandi hawa mein dhoop kitni acchi lag rahi hai.`, english: `Julley! Sunlight feels so warm in the crisp air of ${place}.` },
        { who: 'B', text: `बिल्कुल, दो कप गरम चाय और ${food} तैयार है।`, speakRoman: `Bilkul, do cup garam chai aur ${food} taiyaar hai.`, english: `Indeed, two cups of hot tea and ${food} are ready.` },
        { who: 'A', text: `यहाँ के लोग और पहाड़ कितने शांत हैं।`, speakRoman: `Yahaan ke log aur pahaad kitne shaant hain.`, english: `The people and mountains here are so peaceful.` },
        { who: 'B', text: `धन्यवाद जी, ताज़ा ${fruit} भी चख कर देखिए।`, speakRoman: `Dhanyavaad ji, taaza ${fruit} bhi chakh kar dekhiye.`, english: `Thank you, do try the fresh ${fruit} too.` },
      ];

    case 'ne_khasi':
      return [
        { who: 'A', text: `Khublei! Today ${place} clouds and fresh rain feel so peaceful.`, speakRoman: `Khublei! Today ${place} clouds and fresh rain feel so peaceful.`, english: `Blessings! The clouds in ${place} feel peaceful today.` },
        { who: 'B', text: `Have two cups of red tea with warm ${food} and ${fruit}.`, speakRoman: `Have two cups of red tea with warm ${food} and ${fruit}.`, english: `Have two cups of tea with warm ${food} and ${fruit}.` },
        { who: 'A', text: `Khublei shibun, Shillong music sounds lovely tonight.`, speakRoman: `Khublei shibun, Shillong music sounds lovely tonight.`, english: `Thank you very much, the music sounds lovely.` },
        { who: 'B', text: `See you at Police Bazaar in the evening!`, speakRoman: `See you at Police Bazaar in the evening!`, english: `See you at Police Bazaar in the evening!` },
      ];

    case 'ne_naga':
      return [
        { who: 'A', text: `Hello bhai! Aji ${place} te mausam bhal ase.`, speakRoman: `Hello bhai! Aji ${place} te mausam bhal ase.`, english: `Hello brother! Weather in ${place} is great today.` },
        { who: 'B', text: `Dui cup chah aru ${food} loi lobo neki?`, speakRoman: `Dui cup chah aru ${food} loi lobo neki?`, english: `Shall we take two cups of tea and ${food}?` },
        { who: 'A', text: `Bhal kotha! Taja ${fruit} bhi bajar te pabo.`, speakRoman: `Bhal kotha! Taja ${fruit} bhi bajar te pabo.`, english: `Good idea! Fresh ${fruit} is in the market too.` },
        { who: 'B', text: `Thik ase bhai, sandhya te milibo.`, speakRoman: `Thik ase bhai, sandhya te milibo.`, english: `All right brother, see you in the evening.` },
      ];

    case 'ne_meitei':
      return [
        { who: 'A', text: `Khurumjari! ${place} da ngasi nungsit yamna nungai.`, speakRoman: `Khurumjari! ${place} da ngasi nungsit yamna nungai.`, english: `Hello! The breeze in ${place} feels very pleasant today.` },
        { who: 'B', text: `Cha cup ani ga ${food} ga charashi.`, speakRoman: `Cha cup ani ga ${food} ga charashi.`, english: `Let's have two cups of tea and ${food}.` },
        { who: 'A', text: `Yamna phajei, fresh ${fruit} su keithel da phang-i.`, speakRoman: `Yamna phajei, fresh ${fruit} su keithel da phang-i.`, english: `Very nice, fresh ${fruit} is at the market too.` },
        { who: 'B', text: `Thagatchari, numidang unaba oirasi.`, speakRoman: `Thagatchari, numidang unaba oirasi.`, english: `Thank you, let's meet in the evening.` },
      ];

    case 'ne_mizo':
      return [
        { who: 'A', text: `Chibai! Vawiin chu ${place} khua a nuam hle mai.`, speakRoman: `Chibai! Vawiin chu ${place} khua a nuam hle mai.`, english: `Hello! ${place} feels so pleasant today.` },
        { who: 'B', text: `Thingpui no hnih leh ${food} ei ang aw.`, speakRoman: `Thingpui no hnih leh ${food} ei ang aw.`, english: `Let's have two cups of tea and ${food}.` },
        { who: 'A', text: `A tha lutuk! Fresh ${fruit} pawh bazara a tam khawp mai.`, speakRoman: `A tha lutuk! Fresh ${fruit} pawh bazara a tam khawp mai.`, english: `Awesome! Plenty of fresh ${fruit} in the market too.` },
        { who: 'B', text: `Ka lawm e, tlai lamah kan inhmu dawn nia.`, speakRoman: `Ka lawm e, tlai lamah kan inhmu dawn nia.`, english: `Thank you, see you this evening.` },
      ];

    case 'hindi_jk':
      if (bucket === 'food')
        return [
          { who: 'A', text: `नमस्ते जी! दो कप गरम चाय पिलाइए, आज ${place} का मौसम बहुत बढ़िया है।`, speakRoman: `Namaste ji! Do cup garam chai pilaiye, aaj ${place} ka mausam bahut badhiya hai.`, english: `Hello! Two cups of hot tea please, weather in ${place} is lovely.` },
          { who: 'B', text: `अभी लाया भैया! अदरक और इलायची के साथ गरम ${food} भी दूं?`, speakRoman: `Abhi laya bhaiya! Adrak aur elaichi ke saath garam ${food} bhi doon?`, english: `Coming right up! Shall I serve hot ${food} with ginger-cardamom tea?` },
          { who: 'A', text: `हाँ जी बिल्कुल! जम्मू-कश्मीर की सुबह बिना चाय के अधूरी है।`, speakRoman: `Haan ji bilkul! Jammu Kashmir ki subah bina chai ke adhuri hai.`, english: `Yes of course! Morning in J&K is incomplete without tea.` },
          { who: 'B', text: `सही कहा आपने, बाज़ार में अब खूब रौनक आने वाली है।`, speakRoman: `Sahi kaha aapne, bajaar mein ab khoob raunak aane wali hai.`, english: `Very true, the market is about to get super lively.` },
        ];
      if (bucket === 'market')
        return [
          { who: 'A', text: `अरे भैया, आज सुबह बाग़ से ताज़े ${fruit} आए हैं, एकदम बढ़िया!`, speakRoman: `Arre bhaiya, aaj subah baag se taaze ${fruit} aaye hain, ekdam badhiya!`, english: `Hey brother, fresh ${fruit} came straight from the orchard today!` },
          { who: 'B', text: `दो किलो तौल दीजिए जी, और दाम बिल्कुल सही रखिएगा।`, speakRoman: `Do kilo taul dijiye ji, aur daam bilkul sahi rakhiyega.`, english: `Weigh two kilos please, and keep the price fair.` },
          { who: 'A', text: `आपके लिए हमेशा खास दाम है, अच्छे से थैले में रख देता हूं।`, speakRoman: `Aapke liye hamesha khaas daam hai, acche se thaile mein rakh deta hoon.`, english: `Always a special price for you, packing it carefully.` },
          { who: 'B', text: `बहुत धन्यवाद जी! आगे से दूध भी लेना है।`, speakRoman: `Bahut dhanyavaad ji! Aage se doodh bhi lena hai.`, english: `Thank you very much! Picking up milk ahead too.` },
        ];
      return [
        { who: 'A', text: `नमस्ते जी! ${place} की सड़कें आज कितनी साफ़ और खूबसूरत लग रही हैं।`, speakRoman: `Namaste ji! ${place} ki sadkein aaj kitni saaf aur khoobsurat lag rahi hain.`, english: `Hello! The streets of ${place} look so clean and beautiful.` },
        { who: 'B', text: `हाँ भाई, हर मोहल्ले में सब लोग मिलजुल कर काम कर रहे हैं।`, speakRoman: `Haan bhai, har mohalle mein sab log miljul kar kaam kar rahe hain.`, english: `Yes brother, everyone is working warmly together.` },
        { who: 'A', text: `शाम को मंदिर या झील के किनारे घूमने चलें?`, speakRoman: `Shaam ko mandir ya jheel ke kinare ghoomne chalein?`, english: `Shall we stroll near the shrine or lake this evening?` },
        { who: 'B', text: `ज़रूर जी! साथ में गरम ${food} भी खाएंगे।`, speakRoman: `Zaroor ji! Saath mein garam ${food} bhi khayenge.`, english: `For sure! And enjoy warm ${food} together.` },
      ];

    case 'hindi_mountain':
    case 'hindi_andaman':
    case 'ne_arunachal':
    default:
      return [
        { who: 'A', text: `नमस्ते जी! आज ${place} में मौसम बड़ा प्यारा है, दो कप चाय हो जाए?`, speakRoman: `Namaste ji! Aaj ${place} mein mausam bada pyara hai, do cup chai ho jaaye?`, english: `Hello! Lovely weather in ${place} today, shall we have two teas?` },
        { who: 'B', text: `जी ज़रूर! साथ में गरमागरम ${food} और ताज़े ${fruit} भी ले लेते हैं।`, speakRoman: `Ji zaroor! Saath mein garmagaram ${food} aur taaze ${fruit} bhi le lete hain.`, english: `Yes of course! Let's grab hot ${food} and fresh ${fruit} too.` },
        { who: 'A', text: `वाह, यहाँ के लोग बहुत अच्छे हैं और बाज़ार में बड़ी रौनक है।`, speakRoman: `Waah, yahaan ke log bahut acche hain aur bajaar mein badi raunak hai.`, english: `Wow, the people here are so friendly and the market is vibrant.` },
        { who: 'B', text: `बिल्कुल सही कहा, शाम को फिर मिलते हैं।`, speakRoman: `Bilkul sahi kaha, shaam ko phir milte hain.`, english: `So true, let's catch up again in the evening.` },
      ];
  }
}

export function buildRegionalDialogueLines(
  topic: string,
  st: IndianStateDef,
  placeLabel?: string,
): RegionalLineSet[] {
  const profile = getVoiceProfileForState(st.id);
  const bucket = getTopicBucket(topic);
  const place = placeLabel || st.capital;
  return makePackLines(profile.pack, bucket, st, place);
}
