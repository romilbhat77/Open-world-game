import { useMemo, useRef, useState } from 'react';
import {
  computeRouteComparison,
  getMusicCatalog,
  INDIAN_STATES,
  searchGoogleKnowledge,
  SongSpec,
  StateId,
} from '../game/indiaStates';
import { HudSnapshot } from '../game/types';
import {
  DEFAULT_INSTALLED_APPS,
  DelhiMetroApp,
  IndiaNewsApp,
  PlayStoreApp,
  RealVideoItem,
  WeatherProApp,
  WhatsAppApp,
  WikipediaApp,
  ZomatoDelhiApp,
} from './RealPhoneApps';
import {
  FaceBookletApp,
  InstaGrammyApp,
  loadSnowdriftState,
  saveSnowdriftState,
  SnapChatrApp,
  SnowdriftAppIcon,
  SnowdriftOsState,
  SnowdriftYouTubeApp,
  XPulseApp,
} from './SnowdriftOsApps';
import { HomeState } from '../game/homeState';
import { CityMinimap } from './CityMinimap';
import { IndiaSystemsApp, TranslatorApp } from './TranslatorAndSystemsApps';
import { UNRULED_APP_LIST, UnruledAppId, UnruledAppView } from './UnruledDesktopApps';

interface GamePhoneProps {
  snap: HudSnapshot;
  open: boolean;
  homeState: HomeState;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onClose: () => void;
  onBookVehicle: (kind: 'taxi' | 'motorbike' | 'scooter' | 'bus' | 'matador', destinationName?: string) => void;
  onBookSawari: (stateId: StateId) => void;
  onBookFlight: (stateId: StateId) => void;
  onCapturePhoto: () => string | null;
  onBankDeposit: (amount: number) => void;
  onBankWithdraw: (amount: number, label?: string) => void;
  onExitTrain: () => void;
  onPlaySong: (song: SongSpec) => void;
  onToggleSongPause: () => void;
  onToggleFlashlight?: () => void;
}

type PhoneApp =
  | 'home'
  | 'playstore'
  | 'chalo'
  | 'sawari'
  | 'flights'
  | 'ai'
  | 'translator'
  | 'civic'
  | 'maps'
  | 'music'
  | 'google'
  | 'youtube'
  | 'insta'
  | 'xpulse'
  | 'facebooklet'
  | 'snapchat'
  | 'whatsapp'
  | 'metro'
  | 'zomato'
  | 'news'
  | 'weather'
  | 'wiki'
  | 'cam'
  | 'bank'
  | 'rail'
  | 'dictation'
  | UnruledAppId;

const GENRES = ['All', 'Kashmiri', 'Punjabi', 'Bollywood', 'Raga', 'Lo-Fi', 'Bhajan', 'Rajasthani', 'Garba', 'South Coastal', 'Pub Club'];
const INSTALLED_STORAGE_KEY = 'unruled_phone_installed_apps_v1';
const LEGACY_INSTALLED_STORAGE_KEY = 'india_phone_installed_apps_v1';
const UNRULED_APP_IDS: UnruledAppId[] = ['vibetube', 'snapvalley', 'pulseline', 'chaiboard', 'codeforge'];
const SNOWDRIFT_CORE_IDS = ['xpulse', 'facebooklet', 'dictation'];

function formatGameClock(hourFloat: number): string {
  const normalized = ((hourFloat % 24) + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  const hh = h % 12 === 0 ? 12 : h % 12;
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${hh}:${m.toString().padStart(2, '0')} ${suffix}`;
}

function loadInstalledApps(): string[] {
  try {
    const raw =
      window.localStorage.getItem(INSTALLED_STORAGE_KEY) ??
      window.localStorage.getItem(LEGACY_INSTALLED_STORAGE_KEY);
    if (!raw) return Array.from(new Set([...DEFAULT_INSTALLED_APPS, ...SNOWDRIFT_CORE_IDS, ...UNRULED_APP_IDS]));
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      const clean = parsed.filter((x): x is string => typeof x === 'string');
      return Array.from(new Set(['playstore', 'translator', 'civic', ...SNOWDRIFT_CORE_IDS, ...UNRULED_APP_IDS, ...clean]));
    }
  } catch {
    // Ignore storage errors
  }
  return Array.from(new Set([...DEFAULT_INSTALLED_APPS, ...SNOWDRIFT_CORE_IDS, ...UNRULED_APP_IDS]));
}

function formatEta(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function GamePhone({
  snap,
  open,
  homeState,
  onToggleLike,
  onAddComment,
  onClose,
  onBookVehicle,
  onBookSawari,
  onBookFlight,
  onCapturePhoto,
  onBankDeposit,
  onBankWithdraw,
  onExitTrain,
  onPlaySong,
  onToggleSongPause,
  onToggleFlashlight,
}: GamePhoneProps) {
  const [app, setApp] = useState<PhoneApp>('home');
  const [hindi, setHindi] = useState(false);
  const [selectedDest, setSelectedDest] = useState<string>('');
  const [stateFilter, setStateFilter] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>('All');
  const [photos, setPhotos] = useState<Array<{ id: number; url: string; place: string }>>([]);
  const [flash, setFlash] = useState(false);
  const [installedApps, setInstalledApps] = useState<string[]>(loadInstalledApps);
  const [expandedVideo, setExpandedVideo] = useState<RealVideoItem | null>(null);
  const [osState, setOsState] = useState<SnowdriftOsState>(() =>
    typeof window !== 'undefined' ? loadSnowdriftState() : loadSnowdriftState(),
  );
  const [appAnimKey, setAppAnimKey] = useState(0);
  const gestureStartY = useRef<number | null>(null);

  const updateOsState = (next: SnowdriftOsState) => {
    setOsState(next);
    saveSnowdriftState(next);
  };

  const openApp = (nextApp: PhoneApp) => {
    setApp(nextApp);
    setAppAnimKey((k) => k + 1);
  };

  // Maps state
  const [mapZoom, setMapZoom] = useState<'near' | 'india'>('near');

  // Music state (1,200+ unique playable songs!)
  const catalog = useMemo(() => getMusicCatalog(), []);
  const [genre, setGenre] = useState('All');
  const [songQuery, setSongQuery] = useState('');

  // Google search + fastest route planner state
  const [googleQ, setGoogleQ] = useState('');
  const googleResults = useMemo(
    () => searchGoogleKnowledge(googleQ, snap.minimap.playerX),
    [googleQ, snap.minimap.playerX],
  );
  const routeTarget = useMemo(() => {
    const q = googleQ.trim().toLowerCase();
    if (!q) return INDIAN_STATES.find((s) => s.id === 'goa') ?? INDIAN_STATES[0];
    return (
      INDIAN_STATES.find(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.capital.toLowerCase().includes(q) ||
          s.districts.some((d) => d.name.toLowerCase().includes(q)),
      ) ?? null
    );
  }, [googleQ]);
  const routePlan = useMemo(
    () => (routeTarget ? computeRouteComparison(snap.minimap.playerX, routeTarget) : null),
    [routeTarget, snap.minimap.playerX],
  );

  // Life AI chat state
  const [aiMessages, setAiMessages] = useState<Array<{ role: 'user' | 'assistant'; text: string }>>([
    {
      role: 'assistant',
      text: `Hi! I see you're in ${snap.currentDistrictName}, ${snap.stateName}. Ask what to do next, where to fly fastest, or which local places and fruits to check out!`,
    },
  ]);
  const [aiInput, setAiInput] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // (Real YouTube player handles its own live feed state)

  const filteredSongs = useMemo(() => {
    const q = songQuery.trim().toLowerCase();
    return catalog.filter((s) => {
      if (genre !== 'All' && s.genre !== genre) return false;
      if (!q) return true;
      return s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q) || s.genre.toLowerCase().includes(q);
    });
  }, [catalog, genre, songQuery]);

  const currentSong = useMemo(
    () => (snap.currentSongId ? catalog.find((s) => s.id === snap.currentSongId) ?? null : null),
    [catalog, snap.currentSongId],
  );

  const filteredStates = useMemo(() => {
    const q = stateFilter.trim().toLowerCase();
    return INDIAN_STATES.filter((st) => {
      if (regionFilter !== 'All' && st.region !== regionFilter) return false;
      if (!q) return true;
      return (
        st.name.toLowerCase().includes(q) ||
        st.capital.toLowerCase().includes(q) ||
        st.districts.some((d) => d.name.toLowerCase().includes(q)) ||
        st.fruits.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [stateFilter, regionFilter]);

  if (!open) return null;

  const landmarks = snap.minimap.landmarks;
  const activeDest =
    selectedDest && landmarks.some((l) => l.name === selectedDest)
      ? selectedDest
      : landmarks[0]?.name ?? '';

  const handleSnap = () => {
    setFlash(true);
    const dataUrl = onCapturePhoto();
    if (dataUrl) {
      setPhotos((prev) => [{ id: Date.now(), url: dataUrl, place: `${snap.stateName}` }, ...prev].slice(0, 8));
    }
    window.setTimeout(() => setFlash(false), 180);
  };

  const playNextSong = (delta: number) => {
    const list = filteredSongs.length > 0 ? filteredSongs : catalog;
    const idx = currentSong ? list.findIndex((s) => s.id === currentSong.id) : -1;
    const nextIdx = (idx + delta + list.length) % list.length;
    onPlaySong(list[nextIdx]);
  };

  const askLifeAi = async (raw: string) => {
    const text = raw.trim();
    if (!text || aiLoading) return;
    setAiError(null);
    const nextHistory = [...aiMessages, { role: 'user' as const, text }];
    setAiMessages(nextHistory);
    setAiInput('');
    setAiLoading(true);
    try {
      const resp = await fetch('/api/chat/ai-guide', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: aiMessages.slice(-6),
          context: {
            stateName: snap.stateName,
            districtName: snap.currentDistrictName,
            climateLabel: snap.climateLabel,
            temperatureC: snap.temperatureC,
            bankBalance: snap.bankBalance,
            playerMode: snap.playerMode,
            nearbyPlace: snap.nearbyBuildingName ?? snap.insideBuildingName ?? snap.districtLabel,
            fruits: snap.currentStateFruits.join(', '),
            food: snap.currentStateFood,
            oceanNearby: snap.oceanNearby,
          },
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setAiError(data.error || 'Could not reach Life AI right now.');
        return;
      }
      setAiMessages((prev) => [...prev, { role: 'assistant', text: data.reply! }]);
    } catch {
      setAiError('Network error reaching the Life AI service.');
    } finally {
      setAiLoading(false);
    }
  };

  const saveInstalled = (next: string[]) => {
    setInstalledApps(next);
    try {
      window.localStorage.setItem(INSTALLED_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const installApp = (id: string) => {
    if (!installedApps.includes(id)) saveInstalled([...installedApps, id]);
  };

  const uninstallApp = (id: string) => {
    if (id === 'playstore') return;
    saveInstalled(installedApps.filter((a) => a !== id));
  };

  const unreadStoriesCount = Math.max(0, 4 - osState.viewedStoryIds.length);
  const unreadSnapsCount = Math.max(0, 3 - osState.viewedSnapIds.length);
  const pendingFriendsCount = osState.friendRequests.filter((r) => r.status === 'pending').length;
  const breakingBadgeCount = (snap.trafficAlert ? 1 : 0) + (snap.speedKmh > 60 && snap.playerMode === 'vehicle' ? 1 : 0);

  const badgeByApp: Partial<Record<PhoneApp, number>> = {
    insta: unreadStoriesCount,
    snapchat: unreadSnapsCount,
    facebooklet: pendingFriendsCount,
    xpulse: breakingBadgeCount,
  };

  const allApps: Array<{ id: PhoneApp; label: string; hi: string; bg: string; icon: string }> = [
    { id: 'youtube', label: 'YouTube', hi: 'यूट्यूब', bg: '#dc2626', icon: '▶' },
    { id: 'insta', label: 'InstaGrammy', hi: 'इंस्टा', bg: '#c026d3', icon: 'IG' },
    { id: 'xpulse', label: 'X-Pulse', hi: 'एक्स पल्स', bg: '#0f172a', icon: 'X' },
    { id: 'facebooklet', label: 'FaceBooklet', hi: 'फेसबुक', bg: '#2563eb', icon: 'f' },
    { id: 'snapchat', label: 'SnapChatr', hi: 'स्नैपचैट', bg: '#eab308', icon: 'SC' },
    ...UNRULED_APP_LIST.map((ua) => ({
      id: ua.id as PhoneApp,
      label: ua.name,
      hi: ua.name,
      bg: ua.accent,
      icon:
        ua.id === 'vibetube'
          ? 'VT'
          : ua.id === 'snapvalley'
            ? 'SV'
            : ua.id === 'pulseline'
              ? 'PL'
              : ua.id === 'chaiboard'
                ? 'CB'
                : 'CF',
    })),
    { id: 'playstore', label: 'Play Store', hi: 'प्ले स्टोर', bg: '#16a34a', icon: '▶' },
    { id: 'whatsapp', label: 'WhatsApp', hi: 'व्हाट्सएप', bg: '#15803d', icon: '💬' },
    { id: 'metro', label: 'Delhi Metro', hi: 'दिल्ली मेट्रो', bg: '#2563eb', icon: '🚇' },
    { id: 'zomato', label: 'Zomato', hi: 'ज़ोमैटो', bg: '#e11d48', icon: '🍛' },
    { id: 'news', label: 'India News', hi: 'ताज़ा खबर', bg: '#334155', icon: '📰' },
    { id: 'weather', label: 'Weather Pro', hi: 'मौसम प्रो', bg: '#0284c7', icon: '⛅' },
    { id: 'wiki', label: 'Wikipedia', hi: 'विकिपीडिया', bg: '#475569', icon: 'W' },
    { id: 'chalo', label: 'Chalo', hi: 'चलो कैब', bg: '#0284c7', icon: '🚕' },
    { id: 'sawari', label: 'Sawari', hi: 'सवारी बस', bg: '#d97706', icon: '🚌' },
    { id: 'flights', label: 'Flights', hi: 'हवाई जहाज़', bg: '#0ea5e9', icon: '✈' },
    { id: 'ai', label: 'Life AI', hi: 'एआई गाइड', bg: '#7c3aed', icon: '✦' },
    { id: 'translator', label: 'Translator', hi: 'अनुवादक', bg: '#0891b2', icon: 'अA' },
    { id: 'civic', label: 'India Hub', hi: 'भारत सिस्टम', bg: '#d97706', icon: '⚖' },
    { id: 'maps', label: 'Maps', hi: 'नक्शा', bg: '#16a34a', icon: '🗺️' },
    { id: 'google', label: 'Google', hi: 'गूगल', bg: '#2563eb', icon: 'G' },
    { id: 'music', label: 'Music', hi: 'गाने', bg: '#e11d48', icon: '🎵' },
    { id: 'cam', label: 'Camera', hi: 'कैमरा', bg: '#475569', icon: '📷' },
    { id: 'bank', label: 'Bank', hi: 'बैंक', bg: '#0f766e', icon: '₹' },
    { id: 'rail', label: 'Rail', hi: 'ट्रेन', bg: '#ca8a04', icon: '🚆' },
    { id: 'dictation', label: 'Dictation', hi: 'बातचीत', bg: '#0d9488', icon: '🎙️' },
  ];

  const appGrid = allApps.filter((a) => installedApps.includes(a.id));

  const t = (en: string, hi: string) => (hindi ? hi : en);

  return (
    <>
      {expandedVideo && (
        <div
          className="pointer-events-auto fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setExpandedVideo(null)}
        >
          <div
            className="w-full max-w-3xl overflow-hidden rounded-2xl border border-[#334155] bg-[#0b1220] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#1e293b] px-4 py-2.5 text-white">
              <div className="min-w-0 pr-3">
                <div className="truncate text-sm font-bold">{expandedVideo.title}</div>
                <div className="truncate text-[11px] text-[#94a3b8]">
                  {expandedVideo.channel} · {expandedVideo.views}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExpandedVideo(null)}
                className="cursor-pointer rounded-lg bg-[#1e293b] px-2.5 py-1 text-xs font-bold text-white hover:bg-[#334155]"
              >
                Close ✕
              </button>
            </div>
            <iframe
              key={expandedVideo.videoId}
              src={`https://www.youtube-nocookie.com/embed/${expandedVideo.videoId}?autoplay=1&rel=0`}
              title={expandedVideo.title}
              className="aspect-video w-full bg-black"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        </div>
      )}

      <div className="pointer-events-auto fixed right-4 bottom-20 z-30 flex w-[318px] flex-col overflow-hidden rounded-[34px] border-[4px] border-[#334155] bg-[#060a14] text-[#f8fafc] shadow-2xl sm:right-5 sm:bottom-24">
        {flash && <div className="pointer-events-none absolute inset-0 z-40 bg-white/85" />}

      {/* Snowdrift OS Status Bar & Dynamic Notch */}
      <div className="relative flex items-center justify-between bg-[#020617] px-3.5 pt-2 pb-1.5 text-[10px] font-semibold text-[#e2e8f0]">
        <span className="font-mono text-[10px] font-bold tabular-nums">{formatGameClock(snap.timeOfDay)}</span>
        <div className="h-3.5 w-16 rounded-full bg-[#111827] border border-slate-800 flex items-center justify-center">
          <span className="h-1.5 w-1.5 rounded-full bg-slate-600" />
        </div>
        <div className="flex items-center gap-1.5">
          <span className="font-mono text-[9px] text-amber-300 tabular-nums">{snap.temperatureC}°C</span>
          <button
            type="button"
            onClick={() => setHindi((h) => !h)}
            className="cursor-pointer rounded bg-[#1e293b] px-1 py-0.5 text-[8px] font-bold text-[#fbbf24] hover:bg-[#334155]"
          >
            {hindi ? 'EN' : 'हिं'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close phone"
            className="cursor-pointer rounded bg-[#1e293b] px-1.5 py-0.5 text-[9px] text-[#f8fafc] hover:bg-[#334155]"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Main Smartphone Display with Smooth App-Open Transition */}
      <div
        key={appAnimKey}
        className="h-[396px] overflow-y-auto bg-[#0b1220] p-3 transition-opacity duration-200"
        style={{ background: app === 'home' ? 'linear-gradient(165deg, #0d1b2a 0%, #1b263b 48%, #090d16 100%)' : '#0b1220' }}
      >
        {app === 'home' && (
          <div className="flex h-full flex-col justify-between gap-2">
            <div>
              {/* Snowdrift OS Live Weather & Clock Card */}
              <div className="rounded-2xl border border-sky-400/25 bg-[#101e30] p-3 shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[9px] font-black uppercase tracking-widest text-sky-300">
                      Snowdrift OS
                    </div>
                    <div className="truncate text-xs font-bold text-white">
                      {snap.currentDistrictName}, {snap.stateName}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono text-lg font-black tabular-nums leading-none text-amber-300">
                      {snap.temperatureC}°C
                    </div>
                    <div className="mt-0.5 text-[9px] text-slate-300">{snap.climateLabel}</div>
                  </div>
                </div>
                {onToggleFlashlight && (
                  <button
                    type="button"
                    onClick={onToggleFlashlight}
                    className={`mt-2.5 flex w-full cursor-pointer items-center justify-between rounded-xl border px-2.5 py-1.5 text-[10px] font-bold transition-colors ${
                      snap.flashlightOn
                        ? 'border-amber-300/80 bg-amber-400/20 text-amber-200'
                        : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6l-4 4m-1-5l-4 4m-3 3l-3 7 7-3 8-8-4-4z" />
                      </svg>
                      <span>{snap.flashlightOn ? 'Flashlight ON' : 'Flashlight OFF'}</span>
                    </span>
                    <span className="rounded bg-black/40 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">L</span>
                  </button>
                )}
              </div>

              {/* Latest FASTag / Toll Plaza SMS Alert */}
              {snap.tollMessages && snap.tollMessages.length > 0 && (
                <div className="mt-2 rounded-xl border border-emerald-400/35 bg-emerald-950/70 px-2.5 py-1.5 text-[10px]">
                  <div className="flex items-center justify-between gap-2 font-bold text-emerald-300">
                    <span className="truncate">{snap.tollMessages[0].title}</span>
                    <span className="shrink-0 font-mono text-[9px] tabular-nums text-emerald-200/80">
                      {snap.tollMessages[0].time}
                    </span>
                  </div>
                  <div className="mt-0.5 line-clamp-2 text-[9px] leading-snug text-emerald-50/90">
                    {snap.tollMessages[0].body}
                  </div>
                </div>
              )}

              {/* Apps Grid with Custom SVG Icons & Notification Badges */}
              <div className="mt-3 grid grid-cols-4 gap-2">
                {appGrid.map((item) => {
                  const badge = badgeByApp[item.id] ?? 0;
                  const svgIcon = <SnowdriftAppIcon id={item.id} />;
                  const hasCustomSvg = ['youtube', 'insta', 'xpulse', 'facebooklet', 'snapchat', 'chalo', 'maps', 'music', 'bank', 'flights', 'cam'].includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => openApp(item.id)}
                      className="relative flex cursor-pointer flex-col items-center gap-1 rounded-xl p-1 transition-transform duration-150 hover:scale-105 active:scale-95"
                    >
                      <div
                        className="relative flex h-11 w-11 items-center justify-center rounded-2xl text-sm font-black text-white shadow-md border border-white/15"
                        style={{ backgroundColor: item.bg }}
                      >
                        {hasCustomSvg ? svgIcon : item.icon}
                        {badge > 0 && (
                          <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 font-mono text-[9px] font-black text-white shadow tabular-nums">
                            {badge}
                          </span>
                        )}
                      </div>
                      <span className="max-w-[58px] truncate text-[9px] font-medium text-[#e2e8f0]">
                        {hindi ? item.hi : item.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Now Playing Mini Bar */}
            {currentSong && (
              <button
                type="button"
                onClick={() => setApp('music')}
                className="flex cursor-pointer items-center justify-between rounded-xl border border-[#334155] bg-[#1e293b] px-2.5 py-2 text-left"
              >
                <div className="min-w-0">
                  <div className="truncate text-[10px] font-bold text-[#fb7185]">
                    ♪ {currentSong.title}
                  </div>
                  <div className="truncate text-[9px] text-[#94a3b8]">
                    {currentSong.artist} · {snap.isSongPlaying ? 'Playing' : 'Paused'}
                  </div>
                </div>
                <span className="shrink-0 font-mono text-xs text-[#f8fafc]">
                  {snap.isSongPlaying ? '❚❚' : '▶'}
                </span>
              </button>
            )}
          </div>
        )}

        {app === 'maps' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#4ade80]">
                {t('Live Surroundings Map', 'लाइव नक्शा')}
              </span>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setMapZoom('near')}
                  className={`cursor-pointer rounded px-2 py-0.5 text-[9px] font-bold ${
                    mapZoom === 'near' ? 'bg-[#4ade80] text-[#052e16]' : 'bg-[#1e293b] text-[#cbd5e1]'
                  }`}
                >
                  {t('Near', 'पास')}
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom('india')}
                  className={`cursor-pointer rounded px-2 py-0.5 text-[9px] font-bold ${
                    mapZoom === 'india' ? 'bg-[#4ade80] text-[#052e16]' : 'bg-[#1e293b] text-[#cbd5e1]'
                  }`}
                >
                  {t('India', 'भारत')}
                </button>
              </div>
            </div>

            {mapZoom === 'near' ? (
              <>
                <CityMinimap
                  embedded
                  minimap={snap.minimap}
                  districtLabel={snap.districtLabel}
                  stateName={snap.insideBuildingName ?? snap.stateName}
                  districtName={snap.insideFloorLabel || snap.currentDistrictName}
                  temperatureC={snap.temperatureC}
                  climateLabel={snap.climateLabel}
                  gameDay={snap.gameDay}
                  seasonLabel={snap.seasonLabel}
                  timeOfDay={snap.timeOfDay}
                  speedKmh={snap.speedKmh}
                  onFoot={snap.playerMode === 'on_foot'}
                />
                <div className="mt-1 text-[9px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                  {t('Nearby Radar', 'आसपास का रडार')}
                </div>
                <svg
                  viewBox="0 0 260 220"
                  className="h-[155px] w-full rounded-xl border border-[#334155] bg-[#16222c]"
                  role="img"
                  aria-label="Live surrounding area radar map"
                >
                  {/* Grid circles */}
                  <circle cx="130" cy="110" r="35" fill="none" stroke="#334155" strokeWidth="1" />
                  <circle cx="130" cy="110" r="70" fill="none" stroke="#334155" strokeWidth="1" />
                  <circle cx="130" cy="110" r="102" fill="none" stroke="#1e293b" strokeWidth="1" />
                  <line x1="130" y1="8" x2="130" y2="212" stroke="#1e293b" strokeWidth="1" />
                  <line x1="18" y1="110" x2="242" y2="110" stroke="#1e293b" strokeWidth="1" />

                  {snap.nearbyMapEntities.map((ent, idx) => {
                    const dx = ent.x - snap.minimap.playerX;
                    const dz = ent.z - snap.minimap.playerZ;
                    const sx = 130 + (dx / 240) * 105;
                    const sy = 110 + (dz / 240) * 95;
                    if (sx < 8 || sx > 252 || sy < 8 || sy > 212) return null;
                    const color =
                      ent.kind === 'bus'
                        ? '#2dd4bf'
                        : ent.kind === 'matador'
                          ? '#fb923c'
                          : ent.kind === 'ped'
                            ? '#e2e8f0'
                            : ent.kind === 'station'
                              ? '#facc15'
                              : ent.kind === 'airport'
                                ? '#38bdf8'
                                : ent.kind === 'shrine'
                                  ? '#f472b6'
                                  : '#94a3b8';
                    return (
                      <g key={idx}>
                        <circle
                          cx={sx}
                          cy={sy}
                          r={ent.kind === 'ped' ? 2.0 : ent.kind === 'station' || ent.kind === 'airport' ? 4.8 : 3.2}
                          fill={color}
                        />
                      </g>
                    );
                  })}

                  {/* Player center arrow */}
                  <circle cx="130" cy="110" r="5" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.5" />
                </svg>
                <div className="grid grid-cols-3 gap-1 text-[9px] text-[#cbd5e1]">
                  <span><b className="text-[#fbbf24]">●</b> You</span>
                  <span><b className="text-[#2dd4bf]">●</b> Bus</span>
                  <span><b className="text-[#fb923c]">●</b> Matador</span>
                  <span><b className="text-[#e2e8f0]">●</b> People</span>
                  <span><b className="text-[#38bdf8]">●</b> Airport</span>
                  <span><b className="text-[#facc15]">●</b> Station</span>
                </div>
              </>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between rounded-lg bg-[#1e293b] px-2.5 py-1.5 text-[9px] text-[#94a3b8]">
                  <span>All 28 States + 8 UTs ({INDIAN_STATES.length} total)</span>
                  <span className="text-[#38bdf8]">Ocean South →</span>
                </div>
                {INDIAN_STATES.map((st) => {
                  const distKm = Math.abs(Math.round((st.centerX - snap.minimap.playerX) / 1000));
                  const here = st.id === snap.stateId;
                  return (
                    <div
                      key={st.id}
                      className={`rounded-lg border px-2.5 py-2 ${
                        here
                          ? 'border-[#4ade80] bg-[#14532d]/50'
                          : 'border-[#334155] bg-[#1e293b]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-bold">
                        <span style={{ color: st.mapColor }} className="truncate">
                          {hindi ? st.hindiName : st.name}{' '}
                          <span className="text-[8px] uppercase text-[#94a3b8]">[{st.kind}]</span>
                        </span>
                        <span className="font-mono text-[10px] tabular-nums text-[#fbbf24]">
                          {st.temperatureC}°C
                        </span>
                      </div>
                      <div className="mt-0.5 flex items-center justify-between text-[9px] text-[#cbd5e1]">
                        <span>{st.districts.length} districts · {st.climateLabel}</span>
                        <span className="font-mono tabular-nums">
                          {here ? t('You are here', 'आप यहाँ हैं') : `${distKm} km`}
                        </span>
                      </div>
                      <div className="mt-0.5 truncate text-[8px] text-[#94a3b8]">
                        Fruits: {st.fruits.join(', ')}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {app === 'music' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#fb7185]">
                {t('Music · 1,200 Songs', 'संगीत · 1,200 गाने')}
              </span>
              <span className="font-mono text-[10px] tabular-nums text-[#94a3b8]">
                {filteredSongs.length}
              </span>
            </div>

            {currentSong && (
              <div className="rounded-xl border border-[#fb7185]/50 bg-[#3f1422] p-2.5">
                <div className="truncate text-[11px] font-bold text-white">{currentSong.title}</div>
                <div className="truncate text-[9px] text-[#fda4af]">
                  {currentSong.artist} · {currentSong.genre} · {currentSong.bpm} BPM
                </div>
                <div className="mt-2 flex items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => playNextSong(-1)}
                    className="cursor-pointer rounded bg-[#1e293b] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#334155]"
                  >
                    ◀◀
                  </button>
                  <button
                    type="button"
                    onClick={onToggleSongPause}
                    className="cursor-pointer rounded bg-[#e11d48] px-3.5 py-1 text-[10px] font-bold text-white hover:bg-[#be123c]"
                  >
                    {snap.isSongPlaying ? 'Pause' : 'Play'}
                  </button>
                  <button
                    type="button"
                    onClick={() => playNextSong(1)}
                    className="cursor-pointer rounded bg-[#1e293b] px-2.5 py-1 text-[10px] font-bold text-white hover:bg-[#334155]"
                  >
                    ▶▶
                  </button>
                </div>
              </div>
            )}

            <input
              type="text"
              value={songQuery}
              onChange={(e) => setSongQuery(e.target.value)}
              placeholder={t('Search 1,200+ songs…', 'गाना खोजें…')}
              className="w-full rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#fb7185]"
            />

            <div className="flex gap-1 overflow-x-auto pb-1">
              {GENRES.map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGenre(g)}
                  className={`shrink-0 cursor-pointer rounded-md px-2 py-0.5 text-[9px] font-semibold ${
                    genre === g ? 'bg-[#e11d48] text-white' : 'bg-[#1e293b] text-[#cbd5e1]'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-1">
              {filteredSongs.slice(0, 60).map((song) => {
                const active = song.id === snap.currentSongId;
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => onPlaySong(song)}
                    className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left ${
                      active
                        ? 'border-[#fb7185] bg-[#3f1422]'
                        : 'border-[#334155] bg-[#1e293b] hover:border-[#fb7185]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-[10px] font-semibold text-white">
                        {song.title}
                      </div>
                      <div className="truncate text-[9px] text-[#94a3b8]">
                        {song.artist} · {song.genre}
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 font-mono text-[9px] tabular-nums text-[#fda4af]">
                      {formatEta(song.durationSec)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {app === 'google' && (
          <div className="flex flex-col gap-2">
            <div className="text-center text-base font-bold tracking-tight">
              <span className="text-[#4285f4]">G</span>
              <span className="text-[#ea4335]">o</span>
              <span className="text-[#fbbc05]">o</span>
              <span className="text-[#4285f4]">g</span>
              <span className="text-[#34a853]">l</span>
              <span className="text-[#ea4335]">e</span>
            </div>
            <input
              type="text"
              value={googleQ}
              onChange={(e) => setGoogleQ(e.target.value)}
              placeholder={t('Search any State, UT, district, route…', 'कोई भी राज्य, जिला, रास्ता खोजें…')}
              className="w-full rounded-full border border-[#334155] bg-[#1e293b] px-3 py-1.5 text-[11px] text-white outline-none focus:border-[#4285f4]"
            />
            {routePlan && (
              <div className="rounded-xl border border-[#38bdf8]/50 bg-[#0c4a6e]/40 p-2.5">
                <div className="text-[10px] font-bold text-[#7dd3fc]">
                  Route: {routePlan.fromState.name} → {routePlan.toState.name} ({routePlan.distanceKm} km)
                </div>
                <div className="mt-1.5 flex flex-col gap-1">
                  {routePlan.modes.map((m) => (
                    <div
                      key={m.mode}
                      className={`flex items-center justify-between rounded-lg px-2 py-1 text-[9px] ${
                        m.fastest ? 'bg-[#0284c7]/45 text-white border border-[#38bdf8]/50' : 'bg-[#0f172a]/70 text-[#cbd5e1]'
                      }`}
                    >
                      <span className="truncate font-semibold">
                        {m.fastest ? '★ ' : ''}{m.label}
                      </span>
                      <span className="ml-1.5 shrink-0 font-mono tabular-nums text-[#fbbf24]">
                        {m.durationMin}m · ₹{m.fareRs}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onBookFlight(routePlan.toState.id);
                      setApp('flights');
                    }}
                    className="cursor-pointer rounded-lg bg-[#0284c7] py-1 text-[9px] font-bold text-white hover:bg-[#0369a1]"
                  >
                    ✈ Fly (Fastest)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onBookSawari(routePlan.toState.id);
                      setApp('chalo');
                    }}
                    className="cursor-pointer rounded-lg bg-[#d97706] py-1 text-[9px] font-bold text-white hover:bg-[#b45309]"
                  >
                    🚌 Sawari Bus
                  </button>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2">
              {googleResults.map((res, i) => (
                <div key={i} className="rounded-lg border border-[#334155] bg-[#1e293b] p-2">
                  <div className="truncate text-[9px] text-[#4ade80]">{res.url}</div>
                  <div className="text-[11px] font-semibold text-[#60a5fa]">{res.title}</div>
                  <div className="mt-0.5 text-[10px] leading-snug text-[#cbd5e1]">{res.snippet}</div>
                  {res.actionStateId && (
                    <div className="mt-1.5 flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => onBookFlight(res.actionStateId!)}
                        className="cursor-pointer rounded bg-[#0284c7] px-2 py-0.5 text-[9px] font-bold text-white"
                      >
                        ✈ Fly
                      </button>
                      <button
                        type="button"
                        onClick={() => onBookSawari(res.actionStateId!)}
                        className="cursor-pointer rounded bg-[#d97706] px-2 py-0.5 text-[9px] font-bold text-white"
                      >
                        🚌 Sawari
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {app === 'sawari' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#f59e0b]">
                {t('Sawari Interstate Bus', 'सवारी अंतरराज्यीय बस')}
              </span>
              <span className="text-[9px] text-[#cbd5e1]">36 States & UTs</span>
            </div>
            <div className="rounded-lg border border-[#f59e0b]/40 bg-[#78350f]/25 px-2.5 py-1.5 text-[9px] text-[#fde68a]">
              A big AC Sawari coach with a driver will pick you up and drop you at any Indian State or UT!
            </div>
            <input
              type="text"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              placeholder={t('Search state, district, or fruit…', 'राज्य या जिला खोजें…')}
              className="w-full rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#f59e0b]"
            />
            <div className="flex gap-1 overflow-x-auto pb-1">
              {['All', 'North', 'West', 'Central', 'East', 'North-East', 'South', 'Islands'].map((rg) => (
                <button
                  key={rg}
                  type="button"
                  onClick={() => setRegionFilter(rg)}
                  className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[9px] font-semibold ${
                    regionFilter === rg ? 'bg-[#d97706] text-white' : 'bg-[#1e293b] text-[#cbd5e1]'
                  }`}
                >
                  {rg}
                </button>
              ))}
            </div>
            <div className="flex flex-col gap-1.5">
              {filteredStates.map((st) => {
                const distKm = Math.max(2, Math.round(Math.abs(st.centerX - snap.minimap.playerX) / 1000));
                const fare = Math.min(2500, Math.max(150, Math.round(150 + distKm * 0.9)));
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => {
                      onBookSawari(st.id);
                      setApp('chalo');
                    }}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-2 text-left hover:border-[#f59e0b]"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-[11px] font-bold text-white">
                        {st.name} <span className="text-[8px] uppercase text-[#94a3b8]">({st.kind})</span>
                      </div>
                      <div className="truncate text-[9px] text-[#cbd5e1]">
                        {st.capital} · {st.districts.length} districts · {st.temperatureC}°C
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-bold tabular-nums text-[#fbbf24]">
                      ₹{fare}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {app === 'flights' && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#38bdf8]">
                {t('India Air · Fastest', 'हवाई यात्रा · सबसे तेज़')}
              </span>
              <span className="text-[9px] font-semibold text-[#4ade80]">All 36 Hubs</span>
            </div>
            {snap.flightStatus && (
              <div className="rounded-xl border border-[#38bdf8] bg-[#0c4a6e]/60 p-2.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-white">
                  <span>{snap.flightStatus.fromStateName} → {snap.flightStatus.toStateName}</span>
                  <span className="font-mono tabular-nums text-[#fbbf24]">{snap.flightStatus.etaSec}s</span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#0f172a]">
                  <div className="h-full bg-[#38bdf8]" style={{ width: `${Math.round(snap.flightStatus.progress * 100)}%` }} />
                </div>
                <div className="mt-1 flex justify-between font-mono text-[9px] tabular-nums text-[#bae6fd]">
                  <span>{snap.flightStatus.altitudeM} m</span>
                  <span>{snap.flightStatus.speedKmh} km/h</span>
                </div>
              </div>
            )}
            <input
              type="text"
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              placeholder={t('Fly to any State, UT or airport…', 'हवाई अड्डा या राज्य खोजें…')}
              className="w-full rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-1.5 text-[11px] text-white outline-none focus:border-[#38bdf8]"
            />
            <div className="flex flex-col gap-1.5">
              {filteredStates.map((st) => {
                const distKm = Math.round(Math.abs(st.centerX - snap.minimap.playerX) / 1000);
                const fare = Math.min(8500, Math.max(950, Math.round(950 + distKm * 3.1)));
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onBookFlight(st.id)}
                    className="flex cursor-pointer items-center justify-between rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-2 text-left hover:border-[#38bdf8]"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="truncate text-[11px] font-bold text-white">
                        ✈ {st.name}
                      </div>
                      <div className="truncate text-[9px] text-[#7dd3fc]">
                        {st.airportName}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-bold tabular-nums text-[#38bdf8]">
                      ₹{fare}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {app === 'ai' && (
          <div className="flex h-full flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#c4b5fd]">✦ Life AI Guide</span>
              <span className="truncate text-[9px] text-[#94a3b8]">{snap.currentDistrictName}</span>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto pr-0.5 text-[10px]">
              {aiMessages.map((m, i) => (
                <div
                  key={i}
                  className={`rounded-xl px-2.5 py-2 leading-relaxed ${
                    m.role === 'user'
                      ? 'ml-6 bg-[#6d28d9] text-white'
                      : 'mr-4 border border-[#334155] bg-[#1e293b] text-[#e2e8f0]'
                  }`}
                >
                  {m.text}
                </div>
              ))}
              {aiLoading && (
                <div className="mr-8 rounded-xl border border-[#334155] bg-[#1e293b] px-2.5 py-2 text-[#94a3b8]">
                  Thinking…
                </div>
              )}
              {aiError && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-2.5 py-2 text-rose-200">
                  {aiError}
                </div>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {[
                'What should I do here?',
                'Best state to fly to next?',
                'Where to see the ocean?',
              ].map((q) => (
                <button
                  key={q}
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void askLifeAi(q)}
                  className="cursor-pointer rounded bg-[#1e293b] px-2 py-1 text-[9px] text-[#c4b5fd] hover:bg-[#334155]"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void askLifeAi(aiInput);
              }}
              className="flex gap-1.5"
              onKeyDown={(e) => e.stopPropagation()}
            >
              <input
                type="text"
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                placeholder="Ask Life AI what to do…"
                className="flex-1 rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-1.5 text-[10px] text-white outline-none focus:border-[#a78bfa]"
              />
              <button
                type="submit"
                disabled={aiLoading || !aiInput.trim()}
                className="cursor-pointer rounded-lg bg-[#7c3aed] px-2.5 py-1.5 text-[10px] font-bold text-white disabled:opacity-40"
              >
                Ask
              </button>
            </form>
          </div>
        )}

        {app === 'translator' && (
          <TranslatorApp
            stateId={snap.stateId}
            stateName={snap.stateName}
            stateLanguage={snap.currentStateLanguage}
          />
        )}

        {app === 'civic' && (
          <IndiaSystemsApp
            snap={snap}
            onBankWithdraw={(amt, label) => onBankWithdraw(amt, label)}
            onBankDeposit={(amt) => onBankDeposit(amt)}
          />
        )}

        {app === 'playstore' && (
          <PlayStoreApp
            installed={installedApps}
            hindi={hindi}
            onInstall={installApp}
            onUninstall={uninstallApp}
            onOpenApp={(id) => setApp(id as PhoneApp)}
          />
        )}

        {app === 'youtube' && (
          <SnowdriftYouTubeApp onPlayLocalSong={onPlaySong} />
        )}

        {app === 'insta' && (
          <InstaGrammyApp
            snap={snap}
            state={osState}
            onUpdate={updateOsState}
            onCapturePhoto={onCapturePhoto}
          />
        )}

        {app === 'xpulse' && (
          <XPulseApp
            snap={snap}
            state={osState}
            onUpdate={updateOsState}
          />
        )}

        {app === 'facebooklet' && (
          <FaceBookletApp
            snap={snap}
            state={osState}
            onUpdate={updateOsState}
          />
        )}

        {app === 'snapchat' && (
          <SnapChatrApp
            snap={snap}
            state={osState}
            onUpdate={updateOsState}
            onCapturePhoto={onCapturePhoto}
          />
        )}

        {app === 'whatsapp' && <WhatsAppApp />}

        {app === 'metro' && <DelhiMetroApp />}

        {app === 'zomato' && (
          <ZomatoDelhiApp onOrder={(amt, label) => onBankWithdraw(amt, label)} />
        )}

        {app === 'news' && <IndiaNewsApp />}

        {app === 'weather' && <WeatherProApp />}

        {app === 'wiki' && <WikipediaApp />}

        {app === 'chalo' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#38bdf8]">{t('Chalo Live Transit', 'चलो बस ट्रैकर')}</span>
              <span className="font-mono text-[10px] tabular-nums text-[#4ade80]">
                {snap.chaloBuses.length} active
              </span>
            </div>
            {snap.bookedRide && (
              <div className="rounded-xl border border-[#38bdf8]/60 bg-[#0c4a6e]/55 p-2.5">
                <div className="flex items-center justify-between text-[11px] font-bold text-[#e0f2fe]">
                  <span>
                    {snap.bookedRide.driverName} · {snap.bookedRide.vehicleName}
                  </span>
                  <span className="font-mono text-[10px] uppercase tabular-nums text-[#fbbf24]">
                    {snap.bookedRide.phase === 'approaching'
                      ? `${Math.round(snap.bookedRide.distanceM)}m`
                      : snap.bookedRide.phase === 'waiting'
                        ? 'Arrived'
                        : 'En Route'}
                  </span>
                </div>
                <div className="mt-1 text-[10px] text-[#bae6fd]">
                  {snap.bookedRide.phase === 'approaching'
                    ? `Driving safely to you · ETA ${Math.max(1, Math.round(snap.bookedRide.etaSec))}s`
                    : snap.bookedRide.phase === 'waiting'
                      ? 'Press E to sit inside with driver'
                      : `Heading to ${snap.bookedRide.destinationName} · Press E to exit`}
                </div>
              </div>
            )}
            <select
              aria-label="Drop Destination"
              value={activeDest}
              onChange={(e) => setSelectedDest(e.target.value)}
              className="w-full cursor-pointer rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-1.5 text-[11px] text-[#f8fafc] outline-none"
            >
              {landmarks.map((lm) => (
                <option key={lm.id} value={lm.name}>
                  {lm.name}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { kind: 'taxi', name: 'Yellow Taxi', fare: '₹120', color: '#eab308' },
                  { kind: 'matador', name: 'Matador Van', fare: '₹30', color: '#fb923c' },
                  { kind: 'bus', name: 'City Bus', fare: '₹20', color: '#14b8a6' },
                  { kind: 'motorbike', name: 'Motorbike', fare: '₹60', color: '#38bdf8' },
                  { kind: 'scooter', name: 'City Scooter', fare: '₹60', color: '#4ade80' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.kind}
                  type="button"
                  onClick={() => onBookVehicle(opt.kind, activeDest || undefined)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border border-[#334155] bg-[#1e293b] px-2 py-1.5 text-left hover:border-[#fbbf24] ${
                    opt.kind === 'scooter' ? 'col-span-2' : ''
                  }`}
                >
                  <span className="truncate text-[10px] font-semibold text-[#f8fafc]">
                    <span
                      className="mr-1.5 inline-block h-2 w-2 rounded-full"
                      style={{ backgroundColor: opt.color }}
                    />
                    {opt.name}
                  </span>
                  <span className="font-mono text-[10px] font-bold tabular-nums text-[#fbbf24]">
                    {opt.fare}
                  </span>
                </button>
              ))}
            </div>
            {snap.chaloBuses.slice(0, 6).map((bus) => (
              <div key={bus.id} className="rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-2">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="truncate">{bus.name}</span>
                  <span className="font-mono tabular-nums text-[#fbbf24]">{Math.round(bus.distanceM)}m</span>
                </div>
                <div className="truncate text-[9px] text-[#cbd5e1]">{bus.routeLabel}</div>
                <div className="mt-0.5 flex justify-between text-[9px] text-[#94a3b8]">
                  <span className="truncate">{bus.district}</span>
                  <span className="font-mono tabular-nums">ETA {formatEta(bus.etaSec)}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {app === 'cam' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#38bdf8]">{t('Camera', 'कैमरा')}</span>
              <span className="font-mono text-[10px] tabular-nums text-[#94a3b8]">{photos.length}/8</span>
            </div>
            <button
              type="button"
              onClick={handleSnap}
              className="cursor-pointer rounded-xl bg-[#0284c7] py-2.5 text-xs font-bold text-white hover:bg-[#0369a1]"
            >
              {t('Click Photo', 'फोटो खींचें')}
            </button>
            <div className="grid grid-cols-2 gap-2">
              {photos.map((ph) => (
                <div key={ph.id} className="overflow-hidden rounded-lg border border-[#334155] bg-[#1e293b]">
                  <img src={ph.url} alt={ph.place} className="h-20 w-full object-cover" />
                  <div className="flex items-center justify-between px-1.5 py-1 text-[9px]">
                    <span className="truncate">{ph.place}</span>
                    <a href={ph.url} download={`india-${ph.id}.png`} className="font-bold text-[#38bdf8]">
                      Save
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {app === 'bank' && (
          <div className="flex flex-col gap-2.5">
            <div className="rounded-xl bg-[#0f766e] p-3 text-white">
              <div className="text-[10px] opacity-85">{t('National Bank of India', 'भारतीय राष्ट्रीय बैंक')}</div>
              <div className="mt-1 font-mono text-2xl font-bold tabular-nums">
                ₹{snap.bankBalance.toLocaleString()}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onBankDeposit(1000)}
                className="cursor-pointer rounded-lg bg-[#15803d] py-1.5 text-[11px] font-semibold text-white"
              >
                + ₹1000
              </button>
              <button
                type="button"
                onClick={() => onBankWithdraw(500)}
                className="cursor-pointer rounded-lg bg-[#b45309] py-1.5 text-[11px] font-semibold text-white"
              >
                − ₹500
              </button>
            </div>
            {snap.bankTransactions.slice(0, 5).map((tx) => (
              <div key={tx.id} className="flex items-center justify-between rounded-lg bg-[#1e293b] px-2.5 py-1.5 text-[10px]">
                <span className="truncate">{tx.label}</span>
                <span className={`font-mono font-bold tabular-nums ${tx.amount >= 0 ? 'text-[#4ade80]' : 'text-[#fb7185]'}`}>
                  {tx.amount >= 0 ? '+' : ''}₹{tx.amount}
                </span>
              </div>
            ))}
          </div>
        )}

        {app === 'rail' && (
          <div className="flex flex-col gap-2.5">
            <div className="text-xs font-bold text-[#facc15]">{t('National Express Rail', 'राष्ट्रीय एक्सप्रेस ट्रेन')}</div>
            <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-3">
              <div className="flex items-center justify-between text-[11px] font-semibold">
                <span>{snap.trainFromName}</span>
                <span className="text-[#facc15]">→</span>
                <span>{snap.trainToName}</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#0f172a]">
                <div className="h-full rounded-full bg-[#facc15]" style={{ width: `${Math.round(snap.trainProgress * 100)}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[10px] tabular-nums text-[#94a3b8]">
                <span>ETA {formatEta(snap.trainEtaSec)}</span>
                <span className="font-sans">{snap.trainRiding ? 'On Board' : 'Live'}</span>
              </div>
            </div>
            <div className="rounded-xl border border-[#334155] bg-[#1e293b] p-2.5 text-[10px] leading-relaxed text-[#cbd5e1]">
              All-India Corridor links all 28 States &amp; 8 Union Territories — from Srinagar (J&amp;K) &amp; Ladakh through Punjab, Delhi, Rajasthan, Gujarat, Maharashtra, Goa, Kerala, Tamil Nadu, West Bengal, Assam &amp; Port Blair (Andaman). Fastest mode: use the Flights app!
            </div>
            {snap.trainRiding && (
              <button
                type="button"
                onClick={onExitTrain}
                className="cursor-pointer rounded-lg bg-[#dc2626] py-2 text-xs font-bold text-white"
              >
                Exit Train Now
              </button>
            )}
          </div>
        )}
        {app === 'dictation' && (
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#2dd4bf]">Live Conversation Dictation</span>
              <span className="font-mono text-[10px] tabular-nums text-[#94a3b8]">
                {snap.dictationLog.length} heard
              </span>
            </div>
            <div className="rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-2 text-[10px] leading-snug text-[#cbd5e1]">
              Stand very close to two people talking for a couple of seconds to pick up their live transcript here.
            </div>
            {snap.activeAmbientTalk && (
              <div className="rounded-xl border border-[#2dd4bf]/60 bg-[#042f2e] p-2.5">
                <div className="flex items-center justify-between text-[10px] font-bold text-[#5eead4]">
                  <span>{snap.activeAmbientTalk.speaker} → {snap.activeAmbientTalk.listener}</span>
                  <span className="font-mono tabular-nums">{snap.activeAmbientTalk.distanceM}m</span>
                </div>
                <div className="mt-1 text-xs font-medium text-white">“{snap.activeAmbientTalk.text}”</div>
                {snap.activeAmbientTalk.english && snap.activeAmbientTalk.english !== snap.activeAmbientTalk.text && (
                  <div className="mt-0.5 text-[10px] italic text-[#99f6e4]">{snap.activeAmbientTalk.english}</div>
                )}
              </div>
            )}
            <div className="space-y-2">
              {snap.dictationLog.length === 0 ? (
                <div className="py-6 text-center text-[11px] text-[#64748b]">
                  No nearby two-person conversations heard yet.
                </div>
              ) : (
                snap.dictationLog.map((entry) => (
                  <div key={entry.id} className="rounded-lg border border-[#334155] bg-[#1e293b] p-2">
                    <div className="flex items-center justify-between text-[9px] text-[#7dd3fc]">
                      <span className="font-bold">{entry.speaker} → {entry.listener}</span>
                      <span className="font-mono tabular-nums text-[#94a3b8]">{entry.timeLabel}</span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#f8fafc]">“{entry.text}”</div>
                    {entry.english && entry.english !== entry.text && (
                      <div className="mt-0.5 text-[9px] italic text-[#94a3b8]">{entry.english}</div>
                    )}
                    <div className="mt-1 text-[9px] text-[#64748b]">
                      {entry.topic} · {entry.distanceM}m
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
        {UNRULED_APP_IDS.includes(app as UnruledAppId) && (
          <div className="-m-3 h-[364px]">
            <UnruledAppView
              appId={app as UnruledAppId}
              homeState={homeState}
              onToggleLike={onToggleLike}
              onAddComment={onAddComment}
              compact
            />
          </div>
        )}
      </div>

      {/* Smartphone Quick Dock + Swipe/Click Home Gesture Bar */}
      <div className="border-t border-[#1e293b] bg-[#020617] px-2 pt-1.5 pb-1">
        <div className="grid grid-cols-4 gap-1 text-[9px] font-bold">
          <button
            type="button"
            onClick={() => openApp('insta')}
            className={`cursor-pointer rounded-lg py-1 ${app === 'insta' ? 'bg-pink-500/20 text-pink-300' : 'text-slate-400 hover:text-white'}`}
          >
            Insta
          </button>
          <button
            type="button"
            onClick={() => openApp('home')}
            className={`cursor-pointer rounded-lg py-1 ${app === 'home' ? 'bg-amber-400/20 text-amber-300' : 'text-white hover:bg-slate-800'}`}
          >
            ● Home
          </button>
          <button
            type="button"
            onClick={() => openApp('xpulse')}
            className={`cursor-pointer rounded-lg py-1 ${app === 'xpulse' ? 'bg-sky-500/20 text-sky-300' : 'text-slate-400 hover:text-white'}`}
          >
            X-Pulse
          </button>
          <button
            type="button"
            onClick={() => openApp('youtube')}
            className={`cursor-pointer rounded-lg py-1 ${app === 'youtube' ? 'bg-red-500/20 text-red-300' : 'text-slate-400 hover:text-white'}`}
          >
            YouTube
          </button>
        </div>
        <button
          type="button"
          aria-label="Swipe or tap to go Home"
          onClick={() => openApp('home')}
          onPointerDown={(e) => {
            gestureStartY.current = e.clientY;
          }}
          onPointerUp={(e) => {
            if (gestureStartY.current !== null && gestureStartY.current - e.clientY > 12) {
              openApp('home');
            }
            gestureStartY.current = null;
          }}
          className="mt-1 flex w-full cursor-pointer items-center justify-center py-1"
        >
          <span className="h-1 w-24 rounded-full bg-slate-500 hover:bg-slate-300 transition-colors" />
        </button>
      </div>
    </div>
    </>
  );
}
