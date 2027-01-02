export type SmartTvCategory =
  | 'Movies'
  | 'Cartoons'
  | 'Music'
  | 'Sports'
  | 'News'
  | 'Science'
  | 'Kids';

export const SMART_TV_CATEGORIES: SmartTvCategory[] = [
  'Movies',
  'Cartoons',
  'Music',
  'Sports',
  'News',
  'Science',
  'Kids',
];

export interface SmartTvChannel {
  id: number; // 1..1500
  code: string; // "0001".."1500"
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
  Movies: ['CineMax', 'StarCinema', 'PrimeFlix', 'SilverScreen', 'ActionBox', 'RetroReel', 'BolliGold', 'NoirHD', 'Blockbuster', 'IndieVault'],
  Cartoons: ['ToonBox', 'AnimeWave', 'PixelPop', 'ChibiTV', 'SketchJet', 'MegaToon', 'HeroArc', 'CloudToon', 'ComicPlus', 'OtakuHD'],
  Music: ['BeatPulse', 'RhythmHD', 'BassDrop', 'MelodyFM', 'SynthWave', 'IndieGroove', 'AcousticLive', 'PopChart', 'ClassicalAir', 'NightBeats'],
  Sports: ['ArenaLive', 'Cricket360', 'GoalRush', 'TurboTrack', 'CourtSide', 'KnockoutHD', 'ApexSports', 'ProLeague', 'MatchDay', 'UltraSport'],
  News: ['WorldDesk', 'Metro24', 'GlobalWire', 'CivicPulse', 'EconToday', 'WeatherNet', 'HeadlineHD', 'PrimeNews', 'BharatLive', 'Signal24'],
  Science: ['CosmosHD', 'LabFocus', 'TerraGeo', 'BioScope', 'QuantumAir', 'TechEdge', 'DeepOcean', 'AstroNet', 'NaturePeak', 'MakerTV'],
  Kids: ['SunnySprout', 'WonderCubs', 'BrightStar', 'PlayNest', 'StoryLand', 'HappyBugs', 'PuzzleKid', 'RainbowTV', 'JuniorJoy', 'DreamPop'],
};

const SHOW_TITLES: Record<SmartTvCategory, string[]> = {
  Movies: [
    'Midnight Express Run', 'Himalayan Storm', 'Neon Harbor', 'The Last Horizon', 'Crimson Valley',
    'Steel & Velvet', 'Golden Compass', 'Shadow Boulevard', 'Emerald Heist', 'Desert Mirage',
    'Clockwork Train', 'Silver Tide', 'Skyline Pursuit', 'Winter Watch', 'Amber Lantern',
  ],
  Cartoons: [
    'Rocket Fox Adventures', 'Skyblade Academy', 'Turbo Pals', 'Cloud Kingdom', 'Mecha Robo Squad',
    'Ninja Noodles', 'Stardust Kitties', 'Pixel Raiders', 'Thunder Duck', 'Dragon Courier',
    'Astro Hamsters', 'Gadget Crew', 'Crystal Quest', 'Bouncy Bears', 'Neon Drift Kids',
  ],
  Music: [
    'Top 40 Live Countdown', 'Lo-Fi Study Sessions', 'Midnight Synth Club', 'Acoustic Rooftop',
    'Festival Mainstage', 'Retro 90s Mix', 'Bollywood Beats', 'Indie Horizon', 'Jazz After Hours',
    'Electronic Pulse', 'Piano Reflections', 'Drum & Bass Live', 'Vinyl Classics', 'Morning Chill',
  ],
  Sports: [
    'Premier Cricket Live', 'Championship Football', 'Grand Prix Qualifying', 'Center Court Open',
    'Pro Hoops Overtime', 'Mountain Bike Rally', 'World Athletics Final', 'Badminton Masters',
    'Boxing Night Main Event', 'Classic Derby Replay', 'Ski Jump Cup', 'Surf Pipeline Pro',
  ],
  News: [
    'Breaking World Bulletin', 'Morning Market Brief', 'National Weather Map', 'City Traffic Live',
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
};

const PALETTES: Record<SmartTvCategory, Array<[string, string, string]>> = {
  Movies: [['#0f172a', '#312e81', '#f59e0b'], ['#1e1b4b', '#7f1d1d', '#fbbf24'], ['#111827', '#1e3a5f', '#38bdf8']],
  Cartoons: [['#1d4ed8', '#ec4899', '#fde047'], ['#7c3aed', '#06b6d4', '#a3e635'], ['#ea580c', '#db2777', '#facc15']],
  Music: [['#3b0764', '#be185d', '#38bdf8'], ['#064e3b', '#0d9488', '#f472b6'], ['#172554', '#4f46e5', '#fb923c']],
  Sports: [['#064e3b', '#166534', '#facc15'], ['#0f172a', '#1d4ed8', '#22c55e'], ['#450a0a', '#b91c1c', '#fde047']],
  News: [['#0c4a6e', '#1e293b', '#ef4444'], ['#172554', '#0f172a', '#f97316'], ['#1e293b', '#334155', '#38bdf8']],
  Science: [['#082f49', '#0f766e', '#2dd4bf'], ['#090d16', '#1e1b4b', '#38bdf8'], ['#14532d', '#0369a1', '#a3e635']],
  Kids: [['#0284c7', '#f59e0b', '#fef08a'], ['#16a34a', '#06b6d4', '#fb7185'], ['#8b5cf6', '#f97316', '#bef264']],
};

export const TOTAL_SMART_TV_CHANNELS = 1500;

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
                : cat === 'Movies' ? 84 + (i % 18)
                  : 76 + (i % 14);
    list.push({
      id: i,
      code,
      name,
      logoCode,
      category: cat,
      showTitle,
      subtitle: `${cat} · Live Broadcast · 1080p`,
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
 * Renders live animated TV broadcast artwork onto a 2D canvas.
 * Called ONLY while TV is powered ON and player is inside the house (0 FPS cost outside).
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
): void {
  if (!poweredOn) {
    ctx.fillStyle = '#06090e';
    ctx.fillRect(0, 0, width, height);
    // Tiny standby LED glow in bottom-right bezel corner
    ctx.fillStyle = 'rgba(239,68,68,0.65)';
    ctx.beginPath();
    ctx.arc(width - 18, height - 14, 3.2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  // Animated background gradient
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, channel.primaryColor);
  grad.addColorStop(0.55 + Math.sin(elapsed * 0.5) * 0.1, channel.secondaryColor);
  grad.addColorStop(1, channel.primaryColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const cx = width * 0.5;
  const cy = height * 0.5;

  // Distinct live procedural motion graphic per TV category!
  if (channel.category === 'Music') {
    const bars = 24;
    const bw = (width - 64) / bars;
    for (let i = 0; i < bars; i++) {
      const hNorm =
        0.22 +
        0.58 *
          Math.abs(
            Math.sin(elapsed * 5.2 + i * 0.45 + channel.id) *
              Math.cos(elapsed * 2.1 + i * 0.2),
          );
      const bh = hNorm * (height * 0.52);
      ctx.fillStyle = i % 3 === 0 ? channel.accentColor : 'rgba(255,255,255,0.72)';
      ctx.fillRect(32 + i * bw + 2, height - 62 - bh, bw - 4, bh);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy * 0.72, 42 + Math.sin(elapsed * 6) * 8, 0, Math.PI * 2);
    ctx.stroke();
  } else if (channel.category === 'Sports') {
    // Field markings & animated live ball/tracker
    ctx.strokeStyle = 'rgba(255,255,255,0.32)';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(28, 36, width - 56, height - 92);
    ctx.beginPath();
    ctx.moveTo(cx, 36);
    ctx.lineTo(cx, height - 56);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 38, 0, Math.PI * 2);
    ctx.stroke();
    const bx = cx + Math.sin(elapsed * 1.9 + channel.id) * (width * 0.34);
    const by = cy - 10 + Math.cos(elapsed * 2.7 + channel.id) * (height * 0.22);
    ctx.fillStyle = channel.accentColor;
    ctx.beginPath();
    ctx.arc(bx, by, 10, 0, Math.PI * 2);
    ctx.fill();
    // Live scoreboard strip
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    ctx.fillRect(28, 42, 168, 28);
    ctx.fillStyle = '#fef08a';
    ctx.font = 'bold 13px monospace';
    const scA = (channel.id * 3 + Math.floor(elapsed * 0.08)) % 9;
    const scB = (channel.id * 2 + Math.floor(elapsed * 0.06)) % 7;
    ctx.fillText(`LIVE  ${scA} - ${scB}   ${Math.floor(elapsed) % 90}'`, 38, 61);
  } else if (channel.category === 'Cartoons' || channel.category === 'Kids') {
    // Bouncy cheerful characters & clouds
    for (let i = 0; i < 6; i++) {
      const px = ((elapsed * (38 + i * 11) + i * 95) % (width + 80)) - 40;
      const py = height * 0.28 + Math.sin(elapsed * 3.1 + i * 1.3) * 34 + (i % 2) * 36;
      const r = 18 + (i % 3) * 8;
      ctx.fillStyle = i % 2 === 0 ? channel.accentColor : 'rgba(255,255,255,0.86)';
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(px - 5, py - 3, 2.5, 0, Math.PI * 2);
      ctx.arc(px + 5, py - 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (channel.category === 'Science') {
    // Orbiting atoms & planetary rings
    ctx.save();
    ctx.translate(cx, cy - 12);
    for (let i = 0; i < 3; i++) {
      ctx.rotate(Math.PI / 3);
      ctx.strokeStyle = 'rgba(255,255,255,0.34)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 108, 36, 0, 0, Math.PI * 2);
      ctx.stroke();
      const ang = elapsed * (1.4 + i * 0.5) + i;
      ctx.fillStyle = channel.accentColor;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 108, Math.sin(ang) * 36, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = '#e0f2fe';
    ctx.beginPath();
    ctx.arc(cx, cy - 12, 18, 0, Math.PI * 2);
    ctx.fill();
  } else if (channel.category === 'News') {
    // Rotating globe grid + broadcast headline desk
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy - 18, 66, 0, Math.PI * 2);
    ctx.stroke();
    for (let m = -2; m <= 2; m++) {
      const rx = Math.max(4, Math.abs(Math.sin(elapsed * 0.8 + m * 0.55)) * 66);
      ctx.beginPath();
      ctx.ellipse(cx, cy - 18, rx, 66, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(0, height - 58, width, 24);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.fillText('BREAKING', 14, height - 41);
    const ticker = `  •  ${channel.showTitle.toUpperCase()}  •  LIVE GLOBAL COVERAGE  •  WEATHER CLEAR 21°C  •  CHANNEL ${channel.code}  `;
    const offset = ((elapsed * 65) % 420);
    ctx.fillStyle = 'rgba(15,23,42,0.9)';
    ctx.fillRect(92, height - 58, width - 92, 24);
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(ticker + ticker, 102 - offset * 0.5, height - 41);
  } else {
    // Movies: widescreen cinematic bars, moody spotlight sweeps & film title
    const sx = cx + Math.sin(elapsed * 0.75 + channel.id) * 110;
    const spot = ctx.createRadialGradient(sx, cy - 10, 10, sx, cy - 10, 170);
    spot.addColorStop(0, 'rgba(255,255,255,0.24)');
    spot.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(0,0,0,0.88)';
    ctx.fillRect(0, 0, width, 28);
    ctx.fillRect(0, height - 28, width, 28);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(channel.showTitle, cx, cy);
    ctx.fillStyle = channel.accentColor;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('NOW SHOWING · DOLBY SURROUND', cx, cy + 26);
    ctx.textAlign = 'left';
  }

  // Channel logo badge in top-right corner
  ctx.fillStyle = 'rgba(0,0,0,0.58)';
  ctx.fillRect(width - 96, 16, 80, 32);
  ctx.fillStyle = channel.accentColor;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(channel.logoCode, width - 86, 37);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('HD', width - 42, 36);

  // Temporary OSD Channel Banner (fades nicely after tuning)
  if (osdAlpha > 0.04) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, osdAlpha);
    ctx.fillStyle = 'rgba(9, 13, 22, 0.86)';
    ctx.fillRect(16, height - 88, width - 32, 66);
    ctx.fillStyle = channel.accentColor;
    ctx.fillRect(16, height - 88, 6, 66);
    ctx.fillStyle = channel.accentColor;
    ctx.font = 'bold 22px monospace';
    ctx.fillText(`CH ${channel.code}`, 34, height - 56);
    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(channel.name, 146, height - 58);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(`${channel.showTitle} · ${channel.category}`, 146, height - 38);
    // Volume bar on right
    ctx.fillStyle = '#94a3b8';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(muted ? 'MUTE' : `VOL ${volume}%`, width - 102, height - 58);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(width - 102, height - 46, 70, 7);
    ctx.fillStyle = muted ? '#ef4444' : '#38bdf8';
    ctx.fillRect(width - 102, height - 46, muted ? 0 : (70 * volume) / 100, 7);
    ctx.restore();
  }

  // Brief realistic TV tuning static burst when switching channels
  if (staticBurst > 0.02) {
    ctx.save();
    ctx.globalAlpha = Math.min(0.85, staticBurst);
    for (let y = 0; y < height; y += 8) {
      const shade = Math.floor(80 + Math.random() * 170);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, width, 5);
    }
    ctx.restore();
  }
}
