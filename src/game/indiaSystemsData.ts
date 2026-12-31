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
    jk: 'hi', ladakh: 'hi', hp: 'hi', punjab: 'pa', chandigarh: 'pa',
    uttarakhand: 'hi', haryana: 'hi', delhi: 'hi', rajasthan: 'hi',
    up: 'hi', bihar: 'hi', jharkhand: 'hi', wb: 'bn', sikkim: 'hi',
    assam: 'as', arunachal: 'hi', meghalaya: 'en', nagaland: 'en',
    manipur: 'en', mizoram: 'en', tripura: 'bn', odisha: 'or',
    chhattisgarh: 'hi', mp: 'hi', gujarat: 'gu', daman_diu: 'gu',
    maharashtra: 'mr', goa: 'mr', telangana: 'te', ap: 'te',
    karnataka: 'kn', kerala: 'ml', tn: 'ta', puducherry: 'ta',
    lakshadweep: 'ml', andaman: 'hi',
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
  ladakh: {
    festival: 'Hemis Festival & Losar New Year',
    folklore: 'King Gesar Himalayan epic',
    danceMusic: 'Cham Mask Dance & Tibetan chants',
    custom: 'Offering white khatak scarf to guests',
    landform: 'Cold Desert Plateau & Karakoram Peaks',
    waterBody: 'Indus River, Pangong Lake & Nubra Glacier',
    protectedArea: 'Hemis National Park',
    wildlife: 'Snow leopard, Tibetan wild ass & marmots',
    populationLabel: '92 Thousand',
  },
  punjab: {
    festival: 'Baisakhi, Lohri & Gurpurab',
    folklore: 'Heer-Ranjha & Mirza-Sahiban',
    danceMusic: 'Bhangra, Giddha & Dhol',
    custom: 'Community Langar & warm hospitality',
    landform: 'Alluvial Five-River Plains',
    waterBody: 'Sutlej, Beas & Ravi Canals',
    protectedArea: 'Harike Wetland Sanctuary',
    populationLabel: '95 Lakh',
  },
  rajasthan: {
    festival: 'Teej, Gangaur, Pushkar Mela & Diwali',
    folklore: 'Dhola-Maru & heroic Rajput ballads',
    danceMusic: 'Ghoomar, Kalbeliya & Manganiyar',
    custom: 'Padharo Mhare Des welcome with saffron turban',
    landform: 'Thar Desert Dunes & Aravalli Hills',
    waterBody: 'Chambal River, Indira Gandhi Canal & Pichola Lake',
    protectedArea: 'Ranthambore National Park',
    populationLabel: '2.5 Cr',
  },
  gujarat: {
    festival: 'Navratri, Uttarayan & Rann Utsav',
    folklore: 'Saurashtra duha & bhajan tales',
    danceMusic: 'Garba, Dandiya Raas & Folk Dhol',
    custom: 'Vegetarian thali hospitality & business integrity',
    landform: 'Salt Desert, Gir Hills & Coastline',
    waterBody: 'Narmada Dam, Sabarmati River & Arabian Sea',
    protectedArea: 'Gir National Park',
    populationLabel: '2.2 Cr',
  },
  maharashtra: {
    festival: 'Ganesh Chaturthi, Gudi Padwa & Diwali',
    folklore: 'Povada heroic songs & Sant Tukaram abhangs',
    danceMusic: 'Lavani & Dhol-Tasha',
    custom: 'Modak sweets & vibrant community processions',
    landform: 'Western Ghats, Deccan Plateau & Konkan Coast',
    waterBody: 'Godavari River, Koyna Dam & Arabian Sea',
    protectedArea: 'Tadoba National Park',
    populationLabel: '3.9 Cr',
  },
  goa: {
    festival: 'Goa Carnival, Shigmo & Christmas',
    folklore: 'Konkani coastal folk tales',
    danceMusic: 'Fugdi, Mando & Guitar ballads',
    custom: 'Relaxed Susegad lifestyle & coastal hospitality',
    landform: 'Tropical Beaches, Cliffs & Western Ghats',
    waterBody: 'Mandovi River & Arabian Sea Coast',
    protectedArea: 'Bhagwan Mahaveer Wildlife Sanctuary',
    populationLabel: '4.8 Lakh',
  },
  kerala: {
    festival: 'Onam, Vishu & Thrissur Pooram',
    folklore: 'Mahabali legend & Vadakkan Pattukal',
    danceMusic: 'Kathakali, Mohiniyattam & Chenda Melam',
    custom: 'Onam Sadya served on banana leaves',
    landform: 'Western Ghats, Emerald Valleys & Coastline',
    waterBody: 'Periyar River, Vembanad Backwaters & Wetlands',
    protectedArea: 'Periyar National Park',
    populationLabel: '1.1 Cr',
  },
  tn: {
    festival: 'Pongal, Deepavali & Karthigai Deepam',
    folklore: 'Silappathikaram & Sangam poetry',
    danceMusic: 'Bharatanatyam, Carnatic Music & Parai',
    custom: 'Morning Kolam art & filter coffee',
    landform: 'Coromandel Coast, Nilgiri Hills & Plains',
    waterBody: 'Kaveri River, Mettur Dam & Bay of Bengal',
    protectedArea: 'Mudumalai Tiger Reserve',
    populationLabel: '2.3 Cr',
  },
  karnataka: {
    festival: 'Mysuru Dasara & Ugadi',
    folklore: 'Vachana literature & Yakshagana epics',
    danceMusic: 'Yakshagana, Carnatic & Hindustani',
    custom: 'Mysuru silk, sandalwood & filter kaapi',
    landform: 'Malnad Hills, Deccan Plateau & Coast',
    waterBody: 'Krishna River, KRS Dam & Jog Falls',
    protectedArea: 'Bandipur National Park',
    populationLabel: '2.1 Cr',
  },
  wb: {
    festival: 'Durga Puja, Poila Boishakh & Kali Puja',
    folklore: 'Thakurmar Jhuli & Baul mysticism',
    danceMusic: 'Rabindra Sangeet & Baul Ektara',
    custom: 'Adda discussions over tea & sweet rasgulla',
    landform: 'Ganges Delta, Sundarbans & Darjeeling Hills',
    waterBody: 'Hooghly River, Sundarbans Wetland & Bay of Bengal',
    protectedArea: 'Sundarbans National Park',
    populationLabel: '3.0 Cr',
  },
  assam: {
    festival: 'Bihu (Bohag, Magh & Kati)',
    folklore: 'Burhi Aair Sadhu folk tales',
    danceMusic: 'Bihu Dance, Sattriya & Pepa horn',
    custom: 'Presenting woven Gamosa scarf to elders',
    landform: 'Brahmaputra Valley & Tea Hills',
    waterBody: 'Brahmaputra River & Majuli Wetland',
    protectedArea: 'Kaziranga National Park',
    populationLabel: '1.1 Cr',
  },
  delhi: {
    festival: 'Diwali, Republic Day, Eid & Holi',
    folklore: 'Yamuna & Indraprastha heritage chronicles',
    danceMusic: 'Qawwali, Hindustani Classical & Indie',
    custom: 'Cosmopolitan capital uniting all 36 regions',
    landform: 'Yamuna Plains & Aravalli Ridge',
    waterBody: 'Yamuna River & Okhla Wetland',
    protectedArea: 'National Zoological Park & Lodhi Botanical Garden',
    assemblyName: 'Delhi Vidhan Sabha & Parliament of India',
    highCourt: 'Supreme Court & Delhi High Court',
    populationLabel: '64 Lakh',
  },
  up: {
    festival: 'Kumbh Mela, Diwali, Holi & Eid',
    folklore: 'Ramcharitmanas & Birha folk ballads',
    danceMusic: 'Kathak, Kajri & Thumri',
    custom: 'Tehzeeb courtesy & riverfront evening Aarti',
    landform: 'Indo-Gangetic Plains & Vindhya Plateau',
    waterBody: 'Ganga, Yamuna, Sangam & Rihand Dam',
    protectedArea: 'Dudhwa National Park',
    populationLabel: '7.3 Cr',
  },
  hp: {
    festival: 'Kullu Dussehra & Minjar Fair',
    folklore: 'Pahari devta processions & songs',
    danceMusic: 'Nati Folk Dance & Mountain Flute',
    custom: 'Himachali Topi cap & apple orchard warmth',
    landform: 'Snowy Himalayas, Kangra & Kullu Valleys',
    waterBody: 'Beas, Sutlej, Bhakra Dam & Glaciers',
    protectedArea: 'Great Himalayan National Park',
    populationLabel: '23 Lakh',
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
