export type SmartTvCategory =
  | 'Movies'
  | 'Cartoons'
  | 'Music'
  | 'Sports'
  | 'News'
  | 'Science'
  | 'Kids'
  | 'Spiritual';

export const SMART_TV_CATEGORIES: SmartTvCategory[] = [
  'Movies',
  'Cartoons',
  'Music',
  'Sports',
  'News',
  'Science',
  'Kids',
  'Spiritual',
];

export type AirtelDthPackId =
  | 'mega_vip'
  | 'kids_cartoons'
  | 'bollywood_regional'
  | 'music_beats'
  | 'sports_hd'
  | 'news_affairs'
  | 'infotainment'
  | 'spiritual';

export interface AirtelDthPackage {
  id: AirtelDthPackId;
  name: string;
  shortName: string;
  priceMonthly: number;
  description: string;
  categories: SmartTvCategory[];
  accentHex: string;
}

export const AIRTEL_DTH_PACKAGES: AirtelDthPackage[] = [
  {
    id: 'mega_vip',
    name: 'All-In-One Mega VIP Pack',
    shortName: 'Mega VIP',
    priceMonthly: 699,
    description: 'Every channel across Movies, Cartoons, Sports HD, Music, News, Science, Kids & Spiritual.',
    categories: SMART_TV_CATEGORIES,
    accentHex: '#ef4444',
  },
  {
    id: 'kids_cartoons',
    name: 'Kids & Cartoons Pack',
    shortName: 'Kids & Toons',
    priceMonthly: 149,
    description: 'Anime, cartoons, nursery rhymes, science quests & kids adventures.',
    categories: ['Kids', 'Cartoons'],
    accentHex: '#f59e0b',
  },
  {
    id: 'bollywood_regional',
    name: 'Bollywood & Regional Films Pack',
    shortName: 'Movies & Regional',
    priceMonthly: 199,
    description: 'Blockbuster cinema, regional classics, action reels & HD premieres.',
    categories: ['Movies'],
    accentHex: '#ec4899',
  },
  {
    id: 'music_beats',
    name: 'Music & Beats Pack',
    shortName: 'Music & Beats',
    priceMonthly: 129,
    description: '24×7 Bollywood hits, Lo-Fi chill, EDM festivals, classical & acoustic.',
    categories: ['Music'],
    accentHex: '#8b5cf6',
  },
  {
    id: 'sports_hd',
    name: 'Sports HD Pack',
    shortName: 'Sports HD',
    priceMonthly: 229,
    description: 'Live cricket, football leagues, F1 racing, tennis & combat sports.',
    categories: ['Sports'],
    accentHex: '#22c55e',
  },
  {
    id: 'news_affairs',
    name: 'News & Current Affairs Pack',
    shortName: 'News 24×7',
    priceMonthly: 99,
    description: 'National bulletins, global headlines, weather radar & market desks.',
    categories: ['News'],
    accentHex: '#38bdf8',
  },
  {
    id: 'infotainment',
    name: 'Infotainment & Discovery Pack',
    shortName: 'Discovery HD',
    priceMonthly: 169,
    description: 'Wildlife, space, engineering, oceans, history & science documentaries.',
    categories: ['Science'],
    accentHex: '#14b8a6',
  },
  {
    id: 'spiritual',
    name: 'Spiritual & Devotional Pack',
    shortName: 'Spiritual',
    priceMonthly: 89,
    description: 'Morning aarti, bhajans, kirtan, yoga, meditation & sacred discourses.',
    categories: ['Spiritual'],
    accentHex: '#fb923c',
  },
];

export function getAirtelPackById(packId: string | undefined): AirtelDthPackage {
  return AIRTEL_DTH_PACKAGES.find((p) => p.id === packId) ?? AIRTEL_DTH_PACKAGES[0];
}

export function isChannelInPack(channel: SmartTvChannel, packId: string | undefined): boolean {
  if (!packId || packId === 'mega_vip') return true;
  const pack = getAirtelPackById(packId);
  return pack.categories.includes(channel.category);
}

export interface SmartTvChannel {
  id: number; // 1..1600
  code: string; // "0001".."1600"
  name: string;
  logoCode: string;
  category: SmartTvCategory;
  showTitle: string;
  subtitle: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bpm: number;
}

const NETWORK_PREFIXES: Record<SmartTvCategory, string[]> = {
  Movies: ['StarGold', 'SonyMAX', 'ZeeCinema', 'ColorsCine', 'CineMax', 'BolliHD', 'PrimeFlix', 'ActionBox', 'RegionalHD', 'ClassicReel'],
  Cartoons: ['CartoonNet', 'PogoHD', 'Animax', 'DisneyToon', 'NickelToon', 'AnimeWave', 'ChibiTV', 'HeroArc', 'MegaToon', 'MangaPlus'],
  Music: ['MTVBass', '9XMBeats', 'ZingHD', 'VH1Air', 'RhythmHD', 'LoFiFM', 'SynthWave', 'MelodyAir', 'ClassicalHD', 'PopChart'],
  Sports: ['StarSports', 'SonyTen', 'Cricket360', 'GoalRush', 'F1Track', 'CourtSide', 'ApexSports', 'ProLeague', 'MatchDay', 'UltraSport'],
  News: ['AajTak', 'NDTV24', 'IndiaToday', 'BBCWorld', 'Metro24', 'CivicPulse', 'EconToday', 'WeatherNet', 'PrimeNews', 'BharatLive'],
  Science: ['Discovery', 'NatGeoHD', 'HistoryTV', 'CosmosHD', 'TerraGeo', 'BioScope', 'QuantumAir', 'TechEdge', 'DeepOcean', 'AstroNet'],
  Kids: ['NickJr', 'BabyTV', 'SunnySprout', 'WonderCubs', 'BrightStar', 'PlayNest', 'StoryLand', 'RainbowTV', 'JuniorJoy', 'DreamPop'],
  Spiritual: ['AasthaHD', 'SanskarTV', 'BhaktiAir', 'KirtanLive', 'YogaPeace', 'DharmaHD', 'Mandir24', 'GangaLive', 'ShantiTV', 'VedaPlus'],
};

const SHOW_TITLES: Record<SmartTvCategory, string[]> = {
  Movies: [
    'Sholay 4K Restored', 'Himalayan Storm', 'Neon Harbor', 'The Last Horizon', 'Crimson Valley',
    'Steel & Velvet', 'Golden Compass', 'Shadow Boulevard', 'Emerald Heist', 'Desert Mirage',
    'Clockwork Train', 'Silver Tide', 'Skyline Pursuit', 'Winter Watch', 'Amber Lantern',
  ],
  Cartoons: [
    'Shinchan Family Hour', 'Doraemon Future Lab', 'Rocket Fox Adventures', 'Skyblade Academy', 'Turbo Pals',
    'Mecha Robo Squad', 'Ninja Noodles', 'Stardust Kitties', 'Pixel Raiders', 'Thunder Duck',
    'Dragon Courier', 'Astro Hamsters', 'Gadget Crew', 'Crystal Quest', 'Neon Drift Kids',
  ],
  Music: [
    'Top 40 Live Countdown', 'Lo-Fi Study Sessions', 'Midnight Synth Club', 'Acoustic Rooftop',
    'Festival Mainstage', 'Retro 90s Mix', 'Bollywood Beats', 'Indie Horizon', 'Jazz After Hours',
    'Electronic Pulse', 'Piano Reflections', 'Drum & Bass Live', 'Vinyl Classics', 'Morning Chill',
  ],
  Sports: [
    'India vs Australia Live', 'Premier League Live', 'Grand Prix Qualifying', 'Center Court Open',
    'Pro Hoops Overtime', 'Mountain Bike Rally', 'World Athletics Final', 'Badminton Masters',
    'Boxing Night Main Event', 'Classic Derby Replay', 'Ski Jump Cup', 'IPL Highlights HD',
  ],
  News: [
    'Breaking National Bulletin', 'Morning Market Brief', 'All-India Weather Radar', 'City Traffic Live',
    'Tech Industry Hour', 'Global Headlines', 'Evening Debate Desk', 'Travel & Aviation Report',
    'Regional Metro Update', 'Science & Health Brief', 'Sports Desk Recap', 'Weekend Digest',
  ],
  Science: [
    'Journey to Europa', 'Inside Coral Reefs', 'Bridges That Defy Gravity', 'Quantum Computing 101',
    'Himalayan Glaciers', 'Secret Life of Forests', 'Fusion Energy Race', 'Telescopes of Tomorrow',
    'Ancient Engineering', 'Volcano Watch', 'Deep Trench Explorers', 'How Cities Run',
  ],
  Kids: [
    'Alphabet Rocket', 'Sunny Farm Friends', 'Counting Clouds', 'Dino Picnic', 'Paper Craft Club',
    'Bedtime Storytime', 'Animal Sounds Safari', 'Little Chefs Kitchen', 'Color Magic Studio',
    'Tiny Train Station', 'Rainy Day Rhymes', 'Garden Explorers', 'Starlight Lullabies',
  ],
  Spiritual: [
    'Morning Ganga Aarti', 'Vaishno Devi Live', 'Golden Temple Kirtan', 'Suryanamskar Yoga',
    'Bhagavad Gita Discourse', 'Evening Sandhya Bhajan', 'Himalayan Meditation', 'Sacred Chants HD',
    'Peaceful Flute Rag', 'Temple Bells Live', 'Pranayama Morning', 'Devotional Classics',
  ],
};

const PALETTES: Record<SmartTvCategory, Array<[string, string, string]>> = {
  Movies: [['#1f0612', '#7f1d1d', '#fbbf24'], ['#0f172a', '#312e81', '#f59e0b'], ['#111827', '#1e3a5f', '#38bdf8']],
  Cartoons: [['#1d4ed8', '#ec4899', '#fde047'], ['#7c3aed', '#06b6d4', '#a3e635'], ['#ea580c', '#db2777', '#facc15']],
  Music: [['#3b0764', '#be185d', '#38bdf8'], ['#064e3b', '#0d9488', '#f472b6'], ['#172554', '#4f46e5', '#fb923c']],
  Sports: [['#064e3b', '#166534', '#facc15'], ['#0f172a', '#1d4ed8', '#22c55e'], ['#450a0a', '#b91c1c', '#fde047']],
  News: [['#450a0a', '#0f172a', '#ef4444'], ['#0c4a6e', '#1e293b', '#f97316'], ['#1e293b', '#334155', '#38bdf8']],
  Science: [['#082f49', '#0f766e', '#2dd4bf'], ['#090d16', '#1e1b4b', '#38bdf8'], ['#14532d', '#0369a1', '#a3e635']],
  Kids: [['#0284c7', '#f59e0b', '#fef08a'], ['#16a34a', '#06b6d4', '#fb7185'], ['#8b5cf6', '#f97316', '#bef264']],
  Spiritual: [['#431407', '#b45309', '#fde047'], ['#451a03', '#c2410c', '#fbbf24'], ['#2e1065', '#9a3412', '#fef08a']],
};

export const TOTAL_SMART_TV_CHANNELS = 1600;

let cachedCatalog: SmartTvChannel[] | null = null;

export function getSmartTvChannels(): SmartTvChannel[] {
  if (cachedCatalog) return cachedCatalog;
  const list: SmartTvChannel[] = [];
  for (let i = 1; i <= TOTAL_SMART_TV_CHANNELS; i++) {
    const cat = SMART_TV_CATEGORIES[(i - 1) % SMART_TV_CATEGORIES.length];
    const prefixes = NETWORK_PREFIXES[cat];
    const shows = SHOW_TITLES[cat];
    const palettes = PALETTES[cat];
    const netIdx = Math.floor((i - 1) / SMART_TV_CATEGORIES.length) % prefixes.length;
    const tierNum = Math.floor((i - 1) / (SMART_TV_CATEGORIES.length * prefixes.length)) + 1;
    const prefix = prefixes[netIdx];
    const name = tierNum === 1 ? `${prefix} HD` : tierNum === 2 ? `${prefix} Plus` : `${prefix} ${tierNum}`;
    const showTitle = shows[(i * 7 + netIdx * 3) % shows.length];
    const pal = palettes[(i + tierNum) % palettes.length];
    const code = String(i).padStart(4, '0');
    const logoCode = prefix.slice(0, 3).toUpperCase();
    const bpm =
      cat === 'Music' ? 116 + (i % 24)
        : cat === 'Sports' ? 128 + (i % 16)
          : cat === 'Cartoons' ? 132 + (i % 20)
            : cat === 'Kids' ? 108 + (i % 12)
              : cat === 'News' ? 96 + (i % 8)
                : cat === 'Spiritual' ? 68 + (i % 10)
                  : cat === 'Movies' ? 84 + (i % 18)
                    : 76 + (i % 14);
    list.push({
      id: i,
      code,
      name,
      logoCode,
      category: cat,
      showTitle,
      subtitle: `${cat} · Airtel DTH 1080i HD`,
      primaryColor: pal[0],
      secondaryColor: pal[1],
      accentColor: pal[2],
      bpm,
    });
  }
  cachedCatalog = list;
  return list;
}

export function getSmartTvChannelById(id: number): SmartTvChannel {
  const all = getSmartTvChannels();
  const clamped = ((Math.floor(id) - 1) % all.length + all.length) % all.length;
  return all[clamped];
}

/**
 * Renders live animated Airtel Digital TV (DTH) broadcast artwork onto a 2D canvas.
 * Called ONLY while TV is powered ON and player is near the Mansion TV lounge.
 */
export function renderSmartTvFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  channel: SmartTvChannel,
  elapsed: number,
  poweredOn: boolean,
  volume: number,
  muted: boolean,
  staticBurst: number, // 0..1 when tuning
  osdAlpha: number, // 0..1 channel info banner visibility
  packId?: string,
): void {
  if (!poweredOn) {
    ctx.fillStyle = '#06090e';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(239,68,68,0.65)';
    ctx.beginPath();
    ctx.arc(width - 18, height - 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Tuning static burst
  if (staticBurst > 0.05) {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, width, height);
    for (let y = 0; y < height; y += 6) {
      const shade = Math.floor(80 + Math.random() * 165);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, width, 4);
    }
    ctx.fillStyle = 'rgba(220,38,38,0.92)';
    ctx.fillRect(width * 0.5 - 92, height * 0.5 - 24, 184, 48);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`AIRTEL CH ${channel.code}`, width * 0.5, height * 0.5 + 7);
    ctx.textAlign = 'left';
    return;
  }

  // Show subscription screen if channel isn't in player's active DTH bouquet
  if (!isChannelInPack(channel, packId)) {
    const grad = ctx.createLinearGradient(0, 0, width, height);
    grad.addColorStop(0, '#2a070b');
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(width * 0.14, height * 0.24, width * 0.72, 4);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef2f2';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Airtel Digital TV', width * 0.5, height * 0.36);
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`CH ${channel.code} · ${channel.name}`, width * 0.5, height * 0.48);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px sans-serif';
    ctx.fillText('Not included in your active bouquet.', width * 0.5, height * 0.6);
    ctx.fillStyle = '#86efac';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('Switch to Mega VIP or this Pack on Remote', width * 0.5, height * 0.71);
    ctx.textAlign = 'left';
    return;
  }

  // Animated background gradient
  const grad = ctx.createLinearGradient(
    Math.sin(elapsed * 0.5) * width * 0.25,
    0,
    width,
    height + Math.cos(elapsed * 0.4) * 60,
  );
  grad.addColorStop(0, channel.primaryColor);
  grad.addColorStop(1, channel.secondaryColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Category-specific animated broadcast graphics
  if (channel.category === 'Music') {
    const bars = 28;
    const barW = (width - 40) / bars;
    for (let i = 0; i < bars; i++) {
      const h = (0.18 + 0.62 * Math.abs(Math.sin(elapsed * 5.2 + i * 0.52))) * height * 0.62;
      ctx.fillStyle = i % 2 === 0 ? channel.accentColor : 'rgba(255,255,255,0.65)';
      ctx.fillRect(20 + i * barW, height - 46 - h, barW - 4, h);
    }
  } else if (channel.category === 'Sports') {
    ctx.fillStyle = 'rgba(22,101,52,0.55)';
    ctx.fillRect(0, height * 0.52, width, height * 0.48);
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, height * 0.56, width - 48, height * 0.3);
    const ballX = 48 + (width - 96) * (0.5 + 0.45 * Math.sin(elapsed * 2.2));
    const ballY = height * 0.68 - Math.abs(Math.sin(elapsed * 4.4)) * 42;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ballX, ballY, 11, 0, Math.PI * 2);
    ctx.fill();
  } else if (channel.category === 'Spiritual') {
    // Glowing golden mandala & temple flame
    const cx = width * 0.5;
    const cy = height * 0.46;
    for (let r = 0; r < 4; r++) {
      ctx.strokeStyle = `rgba(253,224,71,${0.18 + r * 0.1})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, 34 + r * 26 + Math.sin(elapsed * 1.4 + r) * 5, 0, Math.PI * 2);
      ctx.stroke();
    }
    const flameH = 26 + Math.sin(elapsed * 8.5) * 4;
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(cx, cy - flameH);
    ctx.quadraticCurveTo(cx + 18, cy + 8, cx, cy + 16);
    ctx.quadraticCurveTo(cx - 18, cy + 8, cx, cy - flameH);
    ctx.fill();
  } else if (channel.category === 'Cartoons' || channel.category === 'Kids') {
    for (let i = 0; i < 6; i++) {
      const cx = (width * ((i + 0.5) / 6) + Math.sin(elapsed * 1.8 + i) * 28 + width) % width;
      const cy = height * 0.45 + Math.cos(elapsed * 2.4 + i * 1.3) * 48;
      ctx.fillStyle = i % 2 === 0 ? channel.accentColor : '#ffffff';
      ctx.beginPath();
      ctx.arc(cx, cy, 20 + (i % 3) * 7, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (channel.category === 'News') {
    ctx.fillStyle = 'rgba(220,38,38,0.92)';
    ctx.fillRect(0, height - 34, width, 34);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px sans-serif';
    const ticker = `BREAKING: ${channel.showTitle} · All-India Live Update · Residency Road Clear · ${channel.name}   `;
    const offset = (elapsed * 68) % (width + 420);
    ctx.fillText(ticker + ticker, width - offset, height - 13);
  } else {
    // Movies / Science cinematic horizon & starfield
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    for (let i = 0; i < 20; i++) {
      const sx = ((i * 73 + elapsed * (8 + (i % 4) * 4)) % width);
      const sy = ((i * 41) % (height * 0.65));
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.arc(width * 0.5 + Math.sin(elapsed * 0.4) * 42, height * 0.48, 52, 0, Math.PI * 2);
    ctx.fill();
  }

  // Airtel Digital TV top-right watermark badge
  ctx.fillStyle = 'rgba(220,38,38,0.92)';
  ctx.fillRect(width - 116, 12, 102, 24);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`airtel · ${channel.code}`, width - 108, 28);

  // Bottom-left Airtel DTH channel OSD banner
  const alpha = Math.max(0.45, Math.min(1, osdAlpha));
  ctx.fillStyle = `rgba(9,13,22,${alpha * 0.86})`;
  ctx.fillRect(14, height - 86, width - 28, 48);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(14, height - 86, 5, 48);
  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`${channel.code}  ${channel.name}`, 28, height - 65);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 14px sans-serif';
  ctx.fillText(channel.showTitle, 28, height - 47);

  // Volume indicator
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'right';
  ctx.fillText(muted ? 'MUTED' : `VOL ${volume}%`, width - 24, height - 56);
  ctx.textAlign = 'left';
}
