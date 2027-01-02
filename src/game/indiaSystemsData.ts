import { StateId } from './indiaStates';
import { getStatePopulationLabel, TOTAL_POPULATION_LABEL } from './worldConfig';

export interface RegionalLanguageInfo {
  code: string;
  label: string;
  nativeName: string;
  speechLang: string;
  greeting: string;
  moveAsideShout: string;
  phrases: {
    hello: string;
    howAreYou: string;
    thankYou: string;
    whereMarket: string;
    howMuch: string;
    goodFood: string;
    needHelp: string;
    moveAside: string;
  };
}

export const REGIONAL_LANGUAGES: RegionalLanguageInfo[] = [
  {
    code: 'en', label: 'English', nativeName: 'English', speechLang: 'en-IN',
    greeting: 'Hello! Welcome.',
    moveAsideShout: 'Hey! Please move aside from the road!',
    phrases: {
      hello: 'Hello, nice to meet you!', howAreYou: 'How are you doing?',
      thankYou: 'Thank you very much!', whereMarket: 'Where is the local market?',
      howMuch: 'How much does this cost?', goodFood: 'This local food is delicious!',
      needHelp: 'Could you please help me?', moveAside: 'Please step aside from the road!',
    },
  },
  {
    code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', speechLang: 'hi-IN',
    greeting: 'नमस्ते! आपका स्वागत है।',
    moveAsideShout: 'अरे भाई, सड़क से हट जाइए!',
    phrases: {
      hello: 'नमस्ते, आपसे मिलकर अच्छा लगा!', howAreYou: 'आप कैसे हैं?',
      thankYou: 'बहुत बहुत धन्यवाद!', whereMarket: 'यहाँ का बाज़ार कहाँ है?',
      howMuch: 'इसकी कीमत कितनी है?', goodFood: 'यहाँ का खाना बहुत स्वादिष्ट है!',
      needHelp: 'क्या आप मेरी मदद कर सकते हैं?', moveAside: 'कृपया सड़क के किनारे हट जाएँ!',
    },
  },
  {
    code: 'ks', label: 'Kashmiri', nativeName: 'کٲشُر / कॉशुर', speechLang: 'ur-IN',
    greeting: 'आदाब / नमस्कार! खोश आमदीद।',
    moveAsideShout: 'अरे भैया, सड़क मंज़ साइड होइए!',
    phrases: {
      hello: 'आदाब, तूहि क्यथ छिव?', howAreYou: 'तूहि क्यथ छिव वज़?',
      thankYou: 'बड़ शुक्रिया / धन्यवाद!', whereMarket: 'लाल चौक बाज़ार कति छु?',
      howMuch: 'यि कति छु?', goodFood: 'यि कहवा त रोगन जोश छु जान!',
      needHelp: 'मेहरबानी करिथ म्य मदद करिव!', moveAside: 'कृपया सड़क पेठ साइड लगिव!',
    },
  },
  {
    code: 'doi', label: 'Dogri', nativeName: 'डोगरी', speechLang: 'hi-IN',
    greeting: 'नमस्ते जी! जम्मू च स्वागत ऐ।',
    moveAsideShout: 'ओए! सड़क थमां इक पास्से होओ!',
    phrases: {
      hello: 'नमस्ते जी, ठीक-ठाक ओ?', howAreYou: 'तुंदा हाल-चाल के ऐ?',
      thankYou: 'बड़ा धन्यवाद जी!', whereMarket: 'रघुनाथ बाज़ार कुत्थै ऐ?',
      howMuch: 'एह किन्ने दा ऐ?', goodFood: 'राजमा-चावल बड़ा सुआद ऐ!',
      needHelp: 'मिगी थोड़ा मदद करगे?', moveAside: 'मेहरबानी करिए साइड होओ!',
    },
  },
  {
    code: 'pa', label: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', speechLang: 'pa-IN',
    greeting: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ! ਜੀ ਆਇਆਂ ਨੂੰ।',
    moveAsideShout: 'ਓਏ ਵੀਰੇ, ਸੜਕ ਤੋਂ ਪਾਸੇ ਹੋ ਜਾਓ!',
    phrases: {
      hello: 'ਸਤਿ ਸ੍ਰੀ ਅਕਾਲ ਜੀ!', howAreYou: 'ਤੁਸੀਂ ਕਿਵੇਂ ਹੋ?',
      thankYou: 'ਬਹੁਤ ਧੰਨਵਾਦ ਜੀ!', whereMarket: 'ਇੱਥੋਂ ਦਾ ਬਾਜ਼ਾਰ ਕਿੱਥੇ ਹੈ?',
      howMuch: 'ਇਸ ਦੀ ਕੀਮਤ ਕੀ ਹੈ?', goodFood: 'ਇੱਥੋਂ ਦਾ ਖਾਣਾ ਬਹੁਤ ਸੁਆਦੀ ਹੈ!',
      needHelp: 'ਕੀ ਤੁਸੀਂ ਮੇਰੀ ਮਦਦ ਕਰੋਗੇ?', moveAside: 'ਕਿਰਪਾ ਕਰਕੇ ਸੜਕ ਤੋਂ ਪਾਸੇ ਹਟੋ!',
    },
  },
  {
    code: 'bn', label: 'Bengali', nativeName: 'বাংলা', speechLang: 'bn-IN',
    greeting: 'নমস্কার! স্বাগতম।',
    moveAsideShout: 'দাদা, রাস্তা থেকে সরে দাঁড়ান!',
    phrases: {
      hello: 'নমস্কার, কেমন আছেন?', howAreYou: 'আপনি কেমন আছেন?',
      thankYou: 'অনেক ধন্যবাদ!', whereMarket: 'এখানের বাজার কোথায়?',
      howMuch: 'এটার দাম কত?', goodFood: 'খাবারটা দারুণ সুস্বাদু!',
      needHelp: 'আমাকে একটু সাহায্য করবেন?', moveAside: 'অনুগ্রহ করে রাস্তা থেকে সরে যান!',
    },
  },
  {
    code: 'gu', label: 'Gujarati', nativeName: 'ગુજરાતી', speechLang: 'gu-IN',
    greeting: 'નમસ્તે! પધારો।',
    moveAsideShout: 'અરે ભાઈ, રસ્તા પરથી બાજુમાં હટો!',
    phrases: {
      hello: 'નમસ્તે, કેમ છો?', howAreYou: 'તમે કેમ છો?',
      thankYou: 'ખૂબ ખૂબ આભાર!', whereMarket: 'અહીંનું બજાર ક્યાં છે?',
      howMuch: 'આનો ભાવ શું છે?', goodFood: 'આ ભોજન ખૂબ સ્વાદિષ્ટ છે!',
      needHelp: 'શું તમે મને મદદ કરશો?', moveAside: 'મહેરબાની કરીને બાજુમાં ઊભા રહો!',
    },
  },
  {
    code: 'mr', label: 'Marathi', nativeName: 'मराठी', speechLang: 'mr-IN',
    greeting: 'नमस्कार! आपले स्वागत आहे।',
    moveAsideShout: 'अरे भाऊ, रस्त्यावरून बाजूला व्हा!',
    phrases: {
      hello: 'नमस्कार, कसे आहात?', howAreYou: 'तुम्ही कसे आहात?',
      thankYou: 'खूप खूप धन्यवाद!', whereMarket: 'इथले मार्केट कुठे आहे?',
      howMuch: 'याची किंमत किती आहे?', goodFood: 'जेवण खूप चवदार आहे!',
      needHelp: 'कृपया मला मदत कराल का?', moveAside: 'कृपया रस्त्यावरून बाजूला व्हा!',
    },
  },
  {
    code: 'ta', label: 'Tamil', nativeName: 'தமிழ்', speechLang: 'ta-IN',
    greeting: 'வணக்கம்! நல்வரவு.',
    moveAsideShout: 'அண்ணா, சாலையிலிருந்து ஒதுங்கி நில்லுங்கள்!',
    phrases: {
      hello: 'வணக்கம், எப்படி இருக்கிறீர்கள்?', howAreYou: 'நீங்கள் நலமா?',
      thankYou: 'மிக்க நன்றி!', whereMarket: 'சந்தை எங்கே இருக்கிறது?',
      howMuch: 'இதன் விலை என்ன?', goodFood: 'உணவு மிகவும் சுவையாக உள்ளது!',
      needHelp: 'எனக்கு உதவ முடியுமா?', moveAside: 'தயவு செய்து ஓரமாக செல்லுங்கள்!',
    },
  },
  {
    code: 'te', label: 'Telugu', nativeName: 'తెలుగు', speechLang: 'te-IN',
    greeting: 'నమస్కారం! స్వాగతం.',
    moveAsideShout: 'అన్నయ్యా, రోడ్డుపై నుండి పక్కకు తప్పుకోండి!',
    phrases: {
      hello: 'నమస్కారం, ఎలా ఉన్నారు?', howAreYou: 'మీరు బాగున్నారా?',
      thankYou: 'ధన్యవాదాలు!', whereMarket: 'మార్కెట్ ఎక్కడ ఉంది?',
      howMuch: 'దీని ధర ఎంత?', goodFood: 'భోజనం చాలా రుచిగా ఉంది!',
      needHelp: 'దయచేసి నాకు సహాయం చేస్తారా?', moveAside: 'దయచేసి రోడ్డు నుండి పక్కకు వెళ్ళండి!',
    },
  },
  {
    code: 'kn', label: 'Kannada', nativeName: 'ಕನ್ನಡ', speechLang: 'kn-IN',
    greeting: 'ನಮಸ್ಕಾರ! ಸುಸ್ವಾಗತ.',
    moveAsideShout: 'ಅಣ್ಣ, ರಸ್ತೆಯಿಂದ ಪಕ್ಕಕ್ಕೆ ಸರಿಯಿರಿ!',
    phrases: {
      hello: 'ನಮಸ್ಕಾರ, ಹೇಗಿದ್ದೀರಿ?', howAreYou: 'ನೀವು ಚೆನ್ನಾಗಿದ್ದೀರಾ?',
      thankYou: 'ತುಂಬಾ ಧನ್ಯವಾದಗಳು!', whereMarket: 'ಮಾರುಕಟ್ಟೆ ಎಲ್ಲಿದೆ?',
      howMuch: 'ಇದರ ಬೆಲೆ ಎಷ್ಟು?', goodFood: 'ಊಟ ತುಂಬಾ ರುಚಿಯಾಗಿದೆ!',
      needHelp: 'ದಯವಿಟ್ಟು ನನಗೆ ಸಹಾಯ ಮಾಡುತ್ತೀರಾ?', moveAside: 'ದಯವಿಟ್ಟು ರಸ್ತೆಯ ಬದಿಗೆ ಸರಿಯಿರಿ!',
    },
  },
  {
    code: 'ml', label: 'Malayalam', nativeName: 'മലയാളം', speechLang: 'ml-IN',
    greeting: 'നമസ്കാരം! സ്വാഗതം.',
    moveAsideShout: 'ചേട്ടാ, റോഡിൽ നിന്ന് മാറി നിൽക്കൂ!',
    phrases: {
      hello: 'നമസ്കാരം, സുഖമാണോ?', howAreYou: 'എങ്ങനെയുണ്ട് വിശേഷം?',
      thankYou: 'വളരെ നന്ദി!', whereMarket: 'ചന്ത എവിടെയാണ്?',
      howMuch: 'ഇതിന്റെ വില എത്രയാണ്?', goodFood: 'ഭക്ഷണം വളരെ രുചികരമാണ്!',
      needHelp: 'എന്നെ സഹായിക്കാമോ?', moveAside: 'ദയവായി വഴിയിൽ നിന്ന് മാറൂ!',
    },
  },
  {
    code: 'or', label: 'Odia', nativeName: 'ଓଡ଼ିଆ', speechLang: 'or-IN',
    greeting: 'ନମସ୍କାର! ସ୍ୱାଗତ।',
    moveAsideShout: 'ଭାଇ, ରାସ୍ତାରୁ ସାଇଡ୍ ହୁଅନ୍ତୁ!',
    phrases: {
      hello: 'ନମସ୍କାର, କେମିତି ଅଛନ୍ତି?', howAreYou: 'ଆପଣ ଭଲ ଅଛନ୍ତି ତ?',
      thankYou: 'ବହୁତ ଧନ୍ୟବାଦ!', whereMarket: 'ବଜାର କେଉଁଠି ଅଛି?',
      howMuch: 'ଏହାର ଦାମ କେତେ?', goodFood: 'ଖାଦ୍ୟ ବହୁତ ସ୍ୱାଦିଷ୍ଟ!',
      needHelp: 'ମୋତେ ଟିକେ ସାହାଯ୍ୟ କରିବେ କି?', moveAside: 'ଦୟାକରି ରାସ୍ତାରୁ ପାଖକୁ ଯାଆନ୍ତୁ!',
    },
  },
  {
    code: 'as', label: 'Assamese', nativeName: 'অসমীয়া', speechLang: 'as-IN',
    greeting: 'নমস্কাৰ! স্বাগতম।',
    moveAsideShout: 'দাদা, ৰাস্তাৰ পৰা কাষ চাপক!',
    phrases: {
      hello: 'নমস্কাৰ, কেনে আছে?', howAreYou: 'আপুনি ভালে আছেনে?',
      thankYou: 'বহুত ধন্যবাদ!', whereMarket: 'বজাৰখন ক’ত আছে?',
      howMuch: 'ইয়াৰ দাম কিমান?', goodFood: 'খাদ্য বহুত সোৱাদ লগা!',
      needHelp: 'মোক অলপ সহায় কৰিব নেকি?', moveAside: 'অনুগ্ৰহ কৰি ৰাস্তাৰ কাষলৈ যাওক!',
    },
  },
  {
    code: 'ur', label: 'Urdu', nativeName: 'اردو', speechLang: 'ur-IN',
    greeting: 'آداب! خوش آمدید۔',
    moveAsideShout: 'بھائی، سڑک سے ایک طرف ہو جائیں!',
    phrases: {
      hello: 'آداب، آپ کیسے ہیں؟', howAreYou: 'آپ کا کیا حال ہے؟',
      thankYou: 'بہت شکریہ!', whereMarket: 'بازار کہاں ہے؟',
      howMuch: 'اس کی قیمت کیا ہے؟', goodFood: 'کھانا بہت لذیذ ہے!',
      needHelp: 'کیا آپ میری مدد کر سکتے ہیں؟', moveAside: 'براہ کرم سڑک سے ہٹ جائیں!',
    },
  },
];

export function getPrimaryLanguageForState(stateId: string): RegionalLanguageInfo {
  const map: Record<string, string> = {
    jk: 'hi',
  };
  const code = map[stateId] || 'hi';
  return REGIONAL_LANGUAGES.find((l) => l.code === code) || REGIONAL_LANGUAGES[1];
}

export interface StateCultureFabric {
  festival: string;
  folklore: string;
  danceMusic: string;
  custom: string;
  landform: string;
  waterBody: string;
  protectedArea: string;
  wildlife: string;
  assemblyName: string;
  highCourt: string;
  populationLabel: string;
}

const DEFAULT_CULTURE: StateCultureFabric = {
  festival: 'Diwali, Holi & Regional Harvest',
  folklore: 'Epic ballads & village storytelling',
  danceMusic: 'Classical ragas & folk percussion',
  custom: 'Namaste greeting & warm guest hospitality',
  landform: 'Fertile plains & rolling hills',
  waterBody: 'Sacred river & irrigation canal',
  protectedArea: 'National Park & Reserve Forest',
  wildlife: 'Spotted deer, peacocks & elephants',
  assemblyName: 'Vidhan Sabha',
  highCourt: 'State High Court',
  populationLabel: '85 Lakh',
};

const STATE_FABRIC: Partial<Record<StateId, Partial<StateCultureFabric>>> = {
  jk: {
    festival: 'Tulip Festival, Eid, Lohri & Herath',
    folklore: 'Habba Khatoon & Lal Ded poetic verses',
    danceMusic: 'Rouf Dance, Santoor & Sufi Qawwali',
    custom: 'Serving saffron Kahwa in brass samovars',
    landform: 'Snow-capped Himalayas & Alpine Valleys',
    waterBody: 'Jhelum River, Dal Lake & Siachen/Kolahoi Glaciers',
    protectedArea: 'Dachigam National Park & Tulip Botanical Garden',
    wildlife: 'Hangul deer, snow leopard & Himalayan monal',
    assemblyName: 'J&K Legislative Assembly',
    highCourt: 'High Court of J&K and Ladakh',
    populationLabel: '41 Lakh',
  },
};

export function getStateCultureFabric(stateId: StateId): StateCultureFabric {
  return {
    ...DEFAULT_CULTURE,
    ...(STATE_FABRIC[stateId] || {}),
    // Always derived from single source of truth (0.44B exact distribution)
    populationLabel: getStatePopulationLabel(stateId),
  };
}

export const NATIONAL_SYMBOLS_INFO = {
  currencyNotes: ['₹10', '₹20', '₹50', '₹100', '₹200', '₹500'],
  coins: ['₹1', '₹2', '₹5', '₹10', '₹20'],
  timeZone: 'IST (UTC +05:30)',
  standards: 'SI Metric — km, m, kg, litre, °C (BIS Standards)',
  flag: 'Tiranga: Saffron (Courage), White (Peace + Ashoka Chakra), Green (Growth)',
  emblem: 'Lion Capital of Ashoka — “Satyameva Jayate” (Truth Alone Triumphs)',
  anthemTitle: 'Jana Gana Mana (Rabindranath Tagore · 52 sec)',
  anthemOpening: 'Jana-gana-mana-adhinayaka, jaya he, Bharata-bhagya-vidhata...',
  laws: [
    'Constitution of India (Fundamental Rights & Duties)',
    'Bharatiya Nyaya Sanhita & Motor Vehicles Act (Road Safety)',
    'GST & Income Tax Framework (Direct + Indirect Taxation)',
    'Right to Information (RTI) & Consumer Protection Act',
  ],
};

export const WORLD_INDIA_POPULATION_LABEL = TOTAL_POPULATION_LABEL;
