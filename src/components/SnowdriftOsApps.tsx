import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getMusicCatalog, SongSpec } from '../game/indiaStates';
import { HudSnapshot } from '../game/types';

// ============================================================================
// Persistent Snowdrift OS Store (localStorage for user posts/reactions/chats)
// ============================================================================

export const SNOWDRIFT_STORAGE_KEY = 'snowdrift_os_state_v1';

export interface OsComment {
  id: string;
  author: string;
  text: string;
  timeLabel: string;
}

export interface InstaPost {
  id: string;
  author: string;
  handle: string;
  avatarColor: string;
  location: string;
  caption: string;
  slides: string[];
  likes: number;
  liked: boolean;
  comments: OsComment[];
  timeLabel: string;
  isUserPost?: boolean;
}

export interface PulseTweet {
  id: string;
  author: string;
  handle: string;
  verified?: boolean;
  badgeColor: string;
  text: string;
  hashtags: string[];
  likes: number;
  liked: boolean;
  reposts: number;
  reposted: boolean;
  timeLabel: string;
  isBreaking?: boolean;
  isUserPost?: boolean;
  url?: string;
}

export type FbReactionKind = 'like' | 'love' | 'haha';

export interface FbGroupPost {
  id: string;
  groupId: 'jk_market' | 'traffic_updates' | 'dal_riders';
  author: string;
  avatarColor: string;
  text: string;
  timeLabel: string;
  reactions: Record<FbReactionKind, number>;
  myReaction: FbReactionKind | null;
  comments: OsComment[];
  isUserPost?: boolean;
  url?: string;
}

export interface FbFriendRequest {
  id: string;
  name: string;
  role: string;
  mutuals: number;
  avatarColor: string;
  status: 'pending' | 'accepted' | 'ignored';
}

export interface DirectSnapMessage {
  id: string;
  npcId: 'rohan' | 'amina' | 'sanitation';
  fromMe: boolean;
  text: string;
  imageUrl?: string;
  filterId?: SnapFilterId;
  timeLabel: string;
}

export type SnapFilterId = 'none' | 'snowfall' | 'sunglasses' | 'city_frame' | 'golden' | 'noir';

export interface SnowdriftOsState {
  instaPosts: InstaPost[];
  viewedStoryIds: string[];
  tweets: PulseTweet[];
  fbPosts: FbGroupPost[];
  friendRequests: FbFriendRequest[];
  viewedSnapIds: string[];
  snapMessages: DirectSnapMessage[];
}

const DEFAULT_FRIEND_REQUESTS: FbFriendRequest[] = [
  { id: 'fr-1', name: 'Rohan Sharma', role: 'Residency Blvd', mutuals: 14, avatarColor: '#0284c7', status: 'pending' },
  { id: 'fr-2', name: 'Amina Farooq', role: 'Dal Lake', mutuals: 22, avatarColor: '#ec4899', status: 'pending' },
  { id: 'fr-3', name: 'Bilal Khan', role: 'Jammu Line', mutuals: 9, avatarColor: '#16a34a', status: 'pending' },
];

const DEFAULT_SNAP_MESSAGES: DirectSnapMessage[] = [
  { id: 'sm-1', npcId: 'rohan', fromMe: false, text: 'Yo! Send a live snap from where you are!', timeLabel: '10m' },
  { id: 'sm-2', npcId: 'amina', fromMe: false, text: 'Check the Live Snaps tab for real photos around India.', timeLabel: '34m' },
  { id: 'sm-3', npcId: 'sanitation', fromMe: false, text: 'All road patrol updates are live on X-Pulse.', timeLabel: '1h' },
];

export function loadSnowdriftState(): SnowdriftOsState {
  const fallback: SnowdriftOsState = {
    instaPosts: [],
    viewedStoryIds: [],
    tweets: [],
    fbPosts: [],
    friendRequests: DEFAULT_FRIEND_REQUESTS,
    viewedSnapIds: [],
    snapMessages: DEFAULT_SNAP_MESSAGES,
  };
  try {
    const raw = window.localStorage.getItem(SNOWDRIFT_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SnowdriftOsState>;
    return {
      instaPosts: Array.isArray(parsed.instaPosts) ? parsed.instaPosts : [],
      viewedStoryIds: Array.isArray(parsed.viewedStoryIds) ? parsed.viewedStoryIds : [],
      tweets: Array.isArray(parsed.tweets) ? parsed.tweets : [],
      fbPosts: Array.isArray(parsed.fbPosts) ? parsed.fbPosts : [],
      friendRequests:
        Array.isArray(parsed.friendRequests) && parsed.friendRequests.length > 0
          ? parsed.friendRequests
          : fallback.friendRequests,
      viewedSnapIds: Array.isArray(parsed.viewedSnapIds) ? parsed.viewedSnapIds : [],
      snapMessages:
        Array.isArray(parsed.snapMessages) && parsed.snapMessages.length > 0
          ? parsed.snapMessages
          : fallback.snapMessages,
    };
  } catch {
    return fallback;
  }
}

export function saveSnowdriftState(state: SnowdriftOsState): void {
  try {
    window.localStorage.setItem(SNOWDRIFT_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

// ============================================================================
// Shared Browser / Web-Link Launcher Bar (No blocked iframes)
// ============================================================================

export const WebLinkLauncherBar: React.FC<{
  label: string;
  url: string;
  accent?: string;
  sourceTag?: string;
}> = ({ label, url, accent = '#38bdf8', sourceTag }) => (
  <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1.5 text-[10px]">
    <div className="min-w-0 flex items-center gap-1.5 text-slate-300">
      <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" title="Live public feed" />
      <span className="truncate font-mono text-[9px] text-slate-300">
        {sourceTag || url.replace(/^https?:\/\//, '')}
      </span>
    </div>
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="shrink-0 rounded px-2 py-0.5 text-[9px] font-bold text-white transition-opacity hover:opacity-90"
      style={{ backgroundColor: accent }}
    >
      Open {label} ↗
    </a>
  </div>
);

// ============================================================================
// Custom SVG App Icons for Snowdrift OS Home Screen
// ============================================================================

export const SnowdriftAppIcon: React.FC<{ id: string; size?: 'sm' | 'md' }> = ({ id, size = 'md' }) => {
  const cls = size === 'sm' ? 'h-5 w-5' : 'h-6 w-6';
  switch (id) {
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="white">
          <rect x="2" y="5" width="20" height="14" rx="4" fill="white" opacity="0.22" />
          <polygon points="10,8.5 16.5,12 10,15.5" fill="white" />
        </svg>
      );
    case 'insta':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="white" strokeWidth="2">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="white" stroke="none" />
        </svg>
      );
    case 'xpulse':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="white" strokeWidth="2.2" strokeLinecap="round">
          <path d="M4 4l16 16M20 4L4 20" />
          <circle cx="12" cy="12" r="2.2" fill="#38bdf8" stroke="none" />
        </svg>
      );
    case 'facebooklet':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="white">
          <path d="M14 21v-8h2.6l.4-3h-3V8.2c0-.9.3-1.5 1.6-1.5H17V4a19 19 0 0 0-2.4-.1C12.2 3.9 10.6 5.4 10.6 8v2H8v3h2.6v8H14z" />
        </svg>
      );
    case 'snapchat':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="white" stroke="#0f172a" strokeWidth="1">
          <path d="M12 3c-3.2 0-5.4 2.4-5.4 5.8 0 1.4.2 2.4-.4 3-.5.5-1.6.7-2.1 1-.4.2-.2.9.4 1.1.8.3 1.4.5 1.4 1.1 0 .9-1.8 1.5-2.6 1.8-.5.2-.3.9.3 1.1 1.4.4 2.4.5 3.1 1.1.7.6 1.8 1.3 5.3 1.3s4.6-.7 5.3-1.3c.7-.6 1.7-.7 3.1-1.1.6-.2.8-.9.3-1.1-.8-.3-2.6-.9-2.6-1.8 0-.6.6-.8 1.4-1.1.6-.2.8-.9.4-1.1-.5-.3-1.6-.5-2.1-1-.6-.6-.4-1.6-.4-3C17.4 5.4 15.2 3 12 3z" />
        </svg>
      );
    case 'chalo':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="white" strokeWidth="2">
          <path d="M5 14l1.8-5h10.4l1.8 5M4 14h16v4H4z" />
          <circle cx="7.5" cy="18" r="1.5" fill="white" />
          <circle cx="16.5" cy="18" r="1.5" fill="white" />
        </svg>
      );
    case 'maps':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="white" strokeWidth="2">
          <polygon points="3,6 9,4 15,6 21,4 21,18 15,20 9,18 3,20" />
          <line x1="9" y1="4" x2="9" y2="18" />
          <line x1="15" y1="6" x2="15" y2="20" />
        </svg>
      );
    case 'music':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="white" strokeWidth="2">
          <path d="M9 18V6l11-2v12" />
          <circle cx="6.5" cy="18" r="2.5" fill="white" />
          <circle cx="17.5" cy="16" r="2.5" fill="white" />
        </svg>
      );
    case 'bank':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="white" strokeWidth="2">
          <polygon points="12,3 3,8 21,8" />
          <path d="M5 8v9M9.5 8v9M14.5 8v9M19 8v9M3 20h18" />
        </svg>
      );
    case 'flights':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="white">
          <path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z" />
        </svg>
      );
    case 'cam':
      return (
        <svg viewBox="0 0 24 24" className={cls} fill="none" stroke="white" strokeWidth="2">
          <path d="M4 7h4l2-2h4l2 2h4v12H4z" />
          <circle cx="12" cy="13" r="3.5" />
        </svg>
      );
    default:
      return null;
  }
};

// ============================================================================
// 1. REAL LIVE YOUTUBE APP (/api/social/youtube + youtube-nocookie.com)
// ============================================================================

interface LiveYtVideo {
  id: string;
  videoId: string;
  title: string;
  channel: string;
  views: string;
  duration: string;
  published: string;
  thumbUrl: string;
  likes: number;
  liked: boolean;
  comments: Array<{ id: string; author: string; text: string }>;
}

const YT_CATEGORIES: Array<{ label: string; query: string }> = [
  { label: 'India', query: 'Kashmir Dal Lake India 4k' },
  { label: 'Music', query: 'Bollywood lofi music live' },
  { label: 'Gaming', query: 'open world driving game 4k' },
  { label: 'News', query: 'India news live today' },
  { label: 'Study', query: 'study ambience piano live' },
];

function extractYouTubeId(input: string): string | null {
  const s = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(s)) return s;
  try {
    const u = new URL(s.startsWith('http') ? s : `https://${s}`);
    const v = u.searchParams.get('v');
    if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    const parts = u.pathname.split('/').filter(Boolean);
    const last = parts[parts.length - 1];
    if (last && /^[a-zA-Z0-9_-]{11}$/.test(last)) return last;
  } catch {
    return null;
  }
  return null;
}

export const SnowdriftYouTubeApp: React.FC<{
  onPlayLocalSong: (song: SongSpec) => void;
}> = ({ onPlayLocalSong }) => {
  const [category, setCategory] = useState(YT_CATEGORIES[0].label);
  const [query, setQuery] = useState(YT_CATEGORIES[0].query);
  const [searchInput, setSearchInput] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customError, setCustomError] = useState<string | null>(null);
  const [videos, setVideos] = useState<LiveYtVideo[]>([]);
  const [activeVideo, setActiveVideo] = useState<LiveYtVideo | null>(null);
  const [nextToken, setNextToken] = useState<string | null>(null);
  const [ytApiKey, setYtApiKey] = useState<string | null>(null);
  const [ytClientVer, setYtClientVer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));
  const localSongs = useMemo(() => getMusicCatalog().slice(0, 5), []);

  useEffect(() => {
    const onUp = () => setIsOnline(true);
    const onDown = () => setIsOnline(false);
    window.addEventListener('online', onUp);
    window.addEventListener('offline', onDown);
    return () => {
      window.removeEventListener('online', onUp);
      window.removeEventListener('offline', onDown);
    };
  }, []);

  const fetchVideos = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    setNextToken(null);
    try {
      const resp = await fetch(`/api/social/youtube?q=${encodeURIComponent(q)}`);
      const data = (await resp.json().catch(() => ({}))) as {
        videos?: LiveYtVideo[];
        nextToken?: string | null;
        apiKey?: string | null;
        clientVersion?: string | null;
        error?: string;
      };
      if (!resp.ok || !Array.isArray(data.videos)) {
        setError(data.error || 'Could not load live YouTube videos.');
        setVideos([]);
        return;
      }
      setVideos(data.videos);
      setNextToken(data.nextToken ?? null);
      setYtApiKey(data.apiKey ?? null);
      setYtClientVer(data.clientVersion ?? null);
      setActiveVideo((prev) => prev ?? data.videos?.[0] ?? null);
    } catch {
      setError('Network error fetching live YouTube results.');
      setVideos([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOnline) {
      void fetchVideos(query);
    }
  }, [fetchVideos, isOnline, query]);

  const loadMore = async () => {
    if (!nextToken || loadingMore) return;
    setLoadingMore(true);
    try {
      const params = new URLSearchParams({ q: query, token: nextToken });
      if (ytApiKey) params.set('key', ytApiKey);
      if (ytClientVer) params.set('ver', ytClientVer);
      const resp = await fetch(`/api/social/youtube?${params.toString()}`);
      const data = (await resp.json().catch(() => ({}))) as {
        videos?: LiveYtVideo[];
        nextToken?: string | null;
      };
      if (resp.ok && Array.isArray(data.videos)) {
        setVideos((prev) => {
          const seen = new Set(prev.map((v) => v.videoId));
          return [...prev, ...data.videos!.filter((v) => !seen.has(v.videoId))];
        });
        setNextToken(data.nextToken ?? null);
      }
    } finally {
      setLoadingMore(false);
    }
  };

  const handleLike = async (vid: LiveYtVideo) => {
    const r = await fetch('/api/social/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: vid.id, action: 'like' }),
    }).catch(() => null);
    if (!r || !r.ok) return;
    const d = (await r.json()) as { likes: number; liked: boolean };
    setVideos((prev) => prev.map((v) => (v.id === vid.id ? { ...v, likes: d.likes, liked: d.liked } : v)));
    if (activeVideo?.id === vid.id) setActiveVideo({ ...vid, likes: d.likes, liked: d.liked });
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeVideo || !commentDraft.trim()) return;
    const r = await fetch('/api/social/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: activeVideo.id, action: 'comment', text: commentDraft.trim(), author: '@you' }),
    }).catch(() => null);
    if (!r || !r.ok) return;
    const d = (await r.json()) as { comments: Array<{ id: string; author: string; text: string }> };
    setVideos((prev) => prev.map((v) => (v.id === activeVideo.id ? { ...v, comments: d.comments } : v)));
    setActiveVideo({ ...activeVideo, comments: d.comments });
    setCommentDraft('');
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchInput.trim();
    if (!q) return;
    setCategory('');
    setActiveVideo(null);
    setQuery(q);
  };

  const handleLoadCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const id = extractYouTubeId(customUrl);
    if (!id) {
      setCustomError('Enter a valid YouTube URL or 11-char video ID.');
      return;
    }
    setCustomError(null);
    setActiveVideo({
      id: `yt_${id}`,
      videoId: id,
      title: `YouTube Video (${id})`,
      channel: 'Direct Link',
      views: '',
      duration: 'LIVE',
      published: '',
      thumbUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      likes: 0,
      liked: false,
      comments: [],
    });
    setCustomUrl('');
  };

  return (
    <div className="flex flex-col gap-2">
      <WebLinkLauncherBar label="YouTube" url="https://www.youtube.com" accent="#dc2626" sourceTag="YouTube Live API" />

      {!isOnline ? (
        <div className="rounded-xl border border-amber-500/50 bg-amber-950/60 p-2.5 text-[10px] text-amber-100">
          <div className="font-bold">Offline Mode</div>
          <p className="mt-0.5 text-amber-200/90">No internet connection. Play local songs instead:</p>
          <div className="mt-2 space-y-1">
            {localSongs.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => onPlayLocalSong(s)}
                className="flex w-full cursor-pointer items-center justify-between rounded bg-slate-900 px-2 py-1 text-left"
              >
                <span className="truncate text-white">♪ {s.title}</span>
                <span className="text-[9px] text-amber-300">Play</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        activeVideo && (
          <div className="overflow-hidden rounded-xl border border-slate-700 bg-black">
            <iframe
              key={activeVideo.videoId}
              src={`https://www.youtube-nocookie.com/embed/${activeVideo.videoId}?rel=0`}
              title={activeVideo.title}
              className="aspect-video w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <div className="bg-slate-900 px-2.5 py-2 space-y-1.5">
              <div className="text-[11px] font-bold leading-snug text-white">{activeVideo.title}</div>
              <div className="flex items-center justify-between text-[9px] text-slate-400">
                <span className="truncate">{activeVideo.channel} {activeVideo.views ? `· ${activeVideo.views}` : ''}</span>
                <button
                  type="button"
                  onClick={() => void handleLike(activeVideo)}
                  className={`shrink-0 cursor-pointer rounded px-1.5 py-0.5 font-bold tabular-nums ${
                    activeVideo.liked ? 'bg-rose-500/25 text-rose-300' : 'bg-slate-800 text-slate-200'
                  }`}
                >
                  {activeVideo.liked ? '♥' : '♡'} {activeVideo.likes}
                </button>
              </div>
              <form onSubmit={(e) => void handleComment(e)} className="flex gap-1">
                <input
                  type="text"
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  placeholder="Add comment…"
                  className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] text-white"
                />
                <button type="submit" className="cursor-pointer rounded bg-red-600 px-2 py-0.5 text-[9px] font-bold text-white">
                  Send
                </button>
              </form>
              {activeVideo.comments.slice(-2).map((c) => (
                <div key={c.id} className="text-[9px] text-slate-300">
                  <span className="font-bold text-red-300 mr-1">{c.author}</span>
                  {c.text}
                </div>
              ))}
            </div>
          </div>
        )
      )}

      {/* Search Real YouTube */}
      <form onSubmit={handleSearch} className="flex gap-1">
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search real YouTube…"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white placeholder:text-slate-500 focus:border-red-400 focus:outline-none"
        />
        <button type="submit" className="shrink-0 cursor-pointer rounded-lg bg-red-600 px-2.5 py-1 text-[10px] font-bold text-white">
          Go
        </button>
      </form>

      {/* Paste Custom URL / ID */}
      <form onSubmit={handleLoadCustom} className="flex gap-1">
        <input
          type="text"
          value={customUrl}
          onChange={(e) => setCustomUrl(e.target.value)}
          placeholder="Paste YouTube URL or 11-char ID"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[9px] text-white placeholder:text-slate-500"
        />
        <button type="submit" className="shrink-0 cursor-pointer rounded-lg bg-slate-700 px-2 py-1 text-[9px] font-bold text-white">
          Play ID
        </button>
      </form>
      {customError && <div className="text-[9px] text-rose-400">{customError}</div>}

      {/* Categories */}
      <div className="flex gap-1 overflow-x-auto pb-0.5">
        {YT_CATEGORIES.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => {
              setCategory(c.label);
              setSearchInput('');
              setActiveVideo(null);
              setQuery(c.query);
            }}
            className={`shrink-0 cursor-pointer rounded-full px-2.5 py-0.5 text-[9px] font-bold ${
              category === c.label ? 'bg-red-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {loading && <div className="py-4 text-center text-[10px] text-slate-400">Loading live YouTube videos…</div>}
      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2 text-[10px] text-rose-200">{error}</div>}

      {/* Real Video List */}
      <div className="space-y-1.5">
        {videos.map((v) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setActiveVideo(v)}
            className={`flex w-full cursor-pointer items-center gap-2 rounded-lg border p-1.5 text-left ${
              activeVideo?.videoId === v.videoId
                ? 'border-red-500 bg-red-950/30'
                : 'border-slate-800 bg-slate-900 hover:border-slate-600'
            }`}
          >
            <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded bg-black">
              <img src={v.thumbUrl} alt={v.title} className="h-full w-full object-cover" loading="lazy" />
              <span className="absolute right-0.5 bottom-0.5 rounded bg-black/80 px-1 font-mono text-[8px] text-white">
                {v.duration}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="line-clamp-2 text-[10px] font-bold leading-snug text-white">{v.title}</div>
              <div className="truncate text-[9px] text-slate-400">{v.channel} {v.views ? `· ${v.views}` : ''}</div>
            </div>
          </button>
        ))}
      </div>

      {nextToken && !loading && (
        <button
          type="button"
          onClick={() => void loadMore()}
          disabled={loadingMore}
          className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 py-1.5 text-[10px] font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-50"
        >
          {loadingMore ? 'Loading more…' : 'Load more real videos'}
        </button>
      )}
    </div>
  );
};

// ============================================================================
// 2. REAL LIVE INSTAGRAMMY (Wikimedia Commons Real Photos + Player 3D Posts)
// ============================================================================

const INSTA_PLACES = ['Dal Lake Srinagar', 'New Delhi India Gate', 'Mumbai Marine Drive', 'Jaipur Hawa Mahal', 'Goa beach', 'Ladakh'];

interface LivePhotoPost {
  id: string;
  author: string;
  place: string;
  caption: string;
  imageUrl: string;
  isUserPost: boolean;
  likes: number;
  liked: boolean;
  comments: Array<{ id: string; author: string; text: string }>;
}

export const InstaGrammyApp: React.FC<{
  snap: HudSnapshot;
  state: SnowdriftOsState;
  onUpdate: (next: SnowdriftOsState) => void;
  onCapturePhoto: () => string | null;
}> = ({ snap, state, onUpdate, onCapturePhoto }) => {
  const [placeQuery, setPlaceQuery] = useState('Dal Lake Srinagar');
  const [searchInput, setSearchInput] = useState('');
  const [posts, setPosts] = useState<LivePhotoPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeStory, setActiveStory] = useState<LivePhotoPost | null>(null);
  const [storyProgress, setStoryProgress] = useState(0);
  const [heartPopId, setHeartPopId] = useState<string | null>(null);
  const [openCommentsId, setOpenCommentsId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');
  const [composerOpen, setComposerOpen] = useState(false);
  const [capturedPreview, setCapturedPreview] = useState<string | null>(null);
  const [newCaption, setNewCaption] = useState('');
  const [publishing, setPublishing] = useState(false);
  const lastTapRef = useRef<{ id: string; t: number }>({ id: '', t: 0 });

  const loadPhotos = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/social/photos?kind=insta&q=${encodeURIComponent(q)}`);
      const d = (await r.json().catch(() => ({}))) as { posts?: LivePhotoPost[]; error?: string };
      if (!r.ok || !Array.isArray(d.posts)) {
        setError(d.error || 'Could not load live photos.');
        setPosts([]);
        return;
      }
      setPosts(d.posts);
    } catch {
      setError('Network error loading live photos.');
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPhotos(placeQuery);
  }, [loadPhotos, placeQuery]);

  useEffect(() => {
    if (!activeStory) return;
    setStoryProgress(0);
    const id = window.setInterval(() => {
      setStoryProgress((p) => {
        if (p >= 100) {
          setActiveStory(null);
          return 0;
        }
        return p + 4;
      });
    }, 160);
    return () => window.clearInterval(id);
  }, [activeStory]);

  const toggleLike = async (post: LivePhotoPost, forceLike = false) => {
    if (forceLike && post.liked) return;
    const r = await fetch('/api/social/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: post.id, action: 'like' }),
    }).catch(() => null);
    if (!r || !r.ok) return;
    const d = (await r.json()) as { likes: number; liked: boolean };
    setPosts((prev) => prev.map((p) => (p.id === post.id ? { ...p, likes: d.likes, liked: d.liked } : p)));
  };

  const handlePhotoTap = (post: LivePhotoPost) => {
    const now = Date.now();
    if (lastTapRef.current.id === post.id && now - lastTapRef.current.t < 320) {
      void toggleLike(post, true);
      setHeartPopId(post.id);
      window.setTimeout(() => setHeartPopId((cur) => (cur === post.id ? null : cur)), 650);
      lastTapRef.current = { id: '', t: 0 };
    } else {
      lastTapRef.current = { id: post.id, t: now };
    }
  };

  const submitComment = async (postId: string) => {
    const text = commentDraft.trim();
    if (!text) return;
    const r = await fetch('/api/social/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: postId, action: 'comment', text, author: '@you' }),
    }).catch(() => null);
    if (!r || !r.ok) return;
    const d = (await r.json()) as { comments: Array<{ id: string; author: string; text: string }> };
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, comments: d.comments } : p)));
    setCommentDraft('');
  };

  const publishPost = async () => {
    if (!capturedPreview || publishing) return;
    setPublishing(true);
    try {
      const r = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'insta',
          author: '@you',
          place: `${snap.currentDistrictName}, ${snap.stateName}`,
          caption: newCaption.trim() || `Live from ${snap.currentDistrictName}`,
          imageUrl: capturedPreview,
        }),
      });
      const d = (await r.json().catch(() => ({}))) as { post?: LivePhotoPost };
      if (r.ok && d.post) {
        setPosts((prev) => [d.post!, ...prev]);
        setComposerOpen(false);
        setCapturedPreview(null);
        setNewCaption('');
      }
    } finally {
      setPublishing(false);
    }
  };

  if (activeStory) {
    return (
      <div className="relative flex h-full flex-col overflow-hidden rounded-xl bg-black text-white">
        <div className="h-1 w-full bg-white/25">
          <div className="h-full bg-pink-400 transition-all duration-150" style={{ width: `${storyProgress}%` }} />
        </div>
        <div className="flex items-center justify-between px-2.5 py-2 text-[10px]">
          <span className="truncate font-bold">{activeStory.author}</span>
          <button type="button" onClick={() => setActiveStory(null)} className="cursor-pointer rounded bg-white/15 px-1.5 py-0.5 text-[10px]">
            ✕
          </button>
        </div>
        <img src={activeStory.imageUrl} alt={activeStory.caption} className="min-h-0 flex-1 w-full object-cover" />
        <div className="bg-slate-950/90 px-3 py-2 text-xs">
          <div className="text-[9px] font-bold text-pink-300">{activeStory.place}</div>
          <div className="line-clamp-2">{activeStory.caption}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-pink-300">InstaGrammy</span>
        <button
          type="button"
          onClick={() => {
            const shot = onCapturePhoto();
            if (shot) {
              setCapturedPreview(shot);
              setComposerOpen(true);
            }
          }}
          className="cursor-pointer rounded-lg bg-gradient-to-r from-pink-600 to-amber-500 px-2 py-1 text-[9px] font-bold text-white"
        >
          + Camera Post
        </button>
      </div>

      <WebLinkLauncherBar label="Instagram" url="https://www.instagram.com" accent="#c026d3" sourceTag="Wikimedia Live Photos" />

      {composerOpen && capturedPreview && (
        <div className="space-y-1.5 rounded-xl border border-pink-500/60 bg-slate-900 p-2">
          <img src={capturedPreview} alt="Live capture" className="h-28 w-full rounded-lg object-cover" />
          <input
            type="text"
            value={newCaption}
            onChange={(e) => setNewCaption(e.target.value)}
            placeholder="Write a caption…"
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-white"
          />
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => void publishPost()}
              disabled={publishing}
              className="flex-1 cursor-pointer rounded bg-pink-600 py-1 text-[10px] font-bold text-white disabled:opacity-50"
            >
              {publishing ? 'Posting…' : 'Publish Live'}
            </button>
            <button type="button" onClick={() => setComposerOpen(false)} className="cursor-pointer rounded bg-slate-700 px-2.5 py-1 text-[10px] text-white">
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Search real photos */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (searchInput.trim()) setPlaceQuery(searchInput.trim());
        }}
        className="flex gap-1"
      >
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search real places/photos…"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white"
        />
        <button type="submit" className="cursor-pointer rounded-lg bg-pink-600 px-2.5 py-1 text-[10px] font-bold text-white">
          Go
        </button>
      </form>

      <div className="flex gap-1 overflow-x-auto pb-0.5">
        {INSTA_PLACES.map((pl) => (
          <button
            key={pl}
            type="button"
            onClick={() => {
              setSearchInput('');
              setPlaceQuery(pl);
            }}
            className={`shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-[9px] font-bold ${
              placeQuery === pl ? 'bg-pink-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {pl.split(' ')[0]}
          </button>
        ))}
      </div>

      {/* Live Stories Row */}
      {posts.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {posts.slice(0, 6).map((st) => {
            const viewed = state.viewedStoryIds.includes(st.id);
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setActiveStory(st);
                  if (!viewed) onUpdate({ ...state, viewedStoryIds: [...state.viewedStoryIds, st.id] });
                }}
                className="flex shrink-0 cursor-pointer flex-col items-center gap-0.5"
              >
                <div className={`rounded-full p-[2px] ${viewed ? 'bg-slate-600' : 'bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-500'}`}>
                  <img src={st.imageUrl} alt={st.author} className="h-10 w-10 rounded-full border-2 border-slate-950 object-cover" />
                </div>
                <span className="max-w-[46px] truncate text-[8px] text-slate-300">{st.author.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      )}

      {loading && <div className="py-4 text-center text-[10px] text-slate-400">Loading real photographs…</div>}
      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2 text-[10px] text-rose-200">{error}</div>}

      <div className="space-y-2.5">
        {posts.map((post) => {
          const commentsOpen = openCommentsId === post.id;
          return (
            <article key={post.id} className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900">
              <div className="flex items-center justify-between px-2.5 py-1.5">
                <div className="min-w-0">
                  <div className="truncate text-[10px] font-bold text-white">{post.author}</div>
                  <div className="truncate text-[8px] text-slate-400">{post.place}</div>
                </div>
                {post.isUserPost && <span className="rounded bg-pink-600/30 px-1.5 py-0.5 text-[8px] font-bold text-pink-200">YOU</span>}
              </div>

              <div onClick={() => handlePhotoTap(post)} className="relative cursor-pointer bg-black" title="Double-tap to like">
                <img src={post.imageUrl} alt={post.caption} className="h-44 w-full object-cover" loading="lazy" />
                {heartPopId === post.id && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/15">
                    <span className="text-5xl text-rose-500">♥</span>
                  </div>
                )}
              </div>

              <div className="p-2 text-[10px]">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void toggleLike(post)}
                    className={`cursor-pointer font-bold tabular-nums ${post.liked ? 'text-rose-400' : 'text-slate-300'}`}
                  >
                    {post.liked ? '♥' : '♡'} {post.likes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenCommentsId(commentsOpen ? null : post.id)}
                    className="cursor-pointer text-slate-300 tabular-nums"
                  >
                    💬 {post.comments.length}
                  </button>
                </div>
                <p className="mt-1 line-clamp-2 leading-snug text-slate-200">{post.caption}</p>

                {commentsOpen && (
                  <div className="mt-2 space-y-1 border-t border-slate-800 pt-1.5">
                    {post.comments.map((c) => (
                      <div key={c.id} className="text-[9px] text-slate-300">
                        <span className="font-bold text-pink-300 mr-1">{c.author}</span>
                        {c.text}
                      </div>
                    ))}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void submitComment(post.id);
                      }}
                      className="flex gap-1 pt-0.5"
                    >
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Add comment…"
                        className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[9px] text-white"
                      />
                      <button type="submit" className="cursor-pointer rounded bg-pink-600 px-2 py-0.5 text-[9px] font-bold text-white">
                        Send
                      </button>
                    </form>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. REAL LIVE X-PULSE (/api/social/pulse → Bluesky Live + Google News Fallback)
// ============================================================================

interface LivePulseItem {
  id: string;
  author: string;
  handle: string;
  avatarUrl?: string | null;
  text: string;
  hashtags: string[];
  baseLikes: number;
  baseReposts: number;
  likes: number;
  liked: boolean;
  timeLabel: string;
  url: string;
}

const PULSE_TOPICS = ['India', 'Kashmir', 'Delhi', 'Tech', 'Cricket'];

export const XPulseApp: React.FC<{
  snap: HudSnapshot;
  state: SnowdriftOsState;
  onUpdate: (next: SnowdriftOsState) => void;
}> = ({ snap, state, onUpdate }) => {
  const [topic, setTopic] = useState('India');
  const [searchInput, setSearchInput] = useState('');
  const [sourceLabel, setSourceLabel] = useState('Live Wire');
  const [posts, setPosts] = useState<LivePulseItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');

  const loadPulse = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/social/pulse?q=${encodeURIComponent(q)}`);
      const d = (await r.json().catch(() => ({}))) as {
        source?: string;
        posts?: LivePulseItem[];
        error?: string;
      };
      if (!r.ok || !Array.isArray(d.posts)) {
        setError(d.error || 'Could not load live dispatches.');
        setPosts([]);
        return;
      }
      setSourceLabel(d.source || 'Live Wire');
      setPosts(d.posts);
    } catch {
      setError('Network error loading live feed.');
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadPulse(topic);
  }, [loadPulse, topic]);

  const toggleLiveLike = async (item: LivePulseItem) => {
    const r = await fetch('/api/social/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: item.id, action: 'like' }),
    }).catch(() => null);
    if (!r || !r.ok) return;
    const d = (await r.json()) as { likes: number; liked: boolean };
    setPosts((prev) => prev.map((p) => (p.id === item.id ? { ...p, likes: d.likes, liked: d.liked } : p)));
  };

  const postTweet = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const tags = text.match(/#\w+/g) ?? [`#${snap.currentDistrictName.replace(/\s+/g, '')}`];
    onUpdate({
      ...state,
      tweets: [
        {
          id: `tw-u-${Date.now()}`,
          author: 'You',
          handle: '@you',
          badgeColor: '#38bdf8',
          text,
          hashtags: tags,
          likes: 1,
          liked: true,
          reposts: 0,
          reposted: false,
          timeLabel: 'now',
          isUserPost: true,
        },
        ...state.tweets,
      ],
    });
    setDraft('');
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-sky-300">X-Pulse</span>
        <span className="rounded bg-sky-500/20 px-1.5 py-0.5 text-[9px] font-bold text-sky-300">{sourceLabel}</span>
      </div>

      <WebLinkLauncherBar label="X" url="https://x.com" accent="#0284c7" sourceTag={sourceLabel} />

      <form onSubmit={postTweet} className="space-y-1.5 rounded-xl border border-slate-800 bg-slate-900 p-2">
        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Post from ${snap.currentDistrictName}…`}
          className="w-full resize-none rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[10px] text-white"
        />
        <div className="flex justify-end">
          <button type="submit" className="cursor-pointer rounded-full bg-sky-500 px-3 py-1 text-[10px] font-bold text-slate-950">
            Post
          </button>
        </div>
      </form>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (searchInput.trim()) setTopic(searchInput.trim());
        }}
        className="flex gap-1"
      >
        <input
          type="text"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="Search live posts…"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white"
        />
        <button type="submit" className="cursor-pointer rounded-lg bg-sky-600 px-2.5 py-1 text-[10px] font-bold text-white">
          Go
        </button>
      </form>

      <div className="flex gap-1 overflow-x-auto pb-0.5">
        {PULSE_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => {
              setSearchInput('');
              setTopic(t);
            }}
            className={`shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-[9px] font-bold ${
              topic === t ? 'bg-sky-500 text-slate-950' : 'bg-slate-800 text-sky-300'
            }`}
          >
            #{t}
          </button>
        ))}
      </div>

      {loading && <div className="py-4 text-center text-[10px] text-slate-400">Loading real-world live feed…</div>}
      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2 text-[10px] text-rose-200">{error}</div>}

      <div className="space-y-2">
        {state.tweets.slice(0, 4).map((tw) => (
          <article key={tw.id} className="rounded-xl border border-sky-500/40 bg-sky-950/20 p-2.5 text-[10px]">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-200">{tw.author} ({tw.handle})</span>
              <span className="text-[8px] text-slate-400">{tw.timeLabel}</span>
            </div>
            <p className="mt-1 text-slate-100">{tw.text}</p>
          </article>
        ))}

        {posts.map((p) => (
          <article key={p.id} className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-[10px]">
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex min-w-0 items-center gap-1.5">
                {p.avatarUrl && <img src={p.avatarUrl} alt={p.author} className="h-5 w-5 shrink-0 rounded-full object-cover" />}
                <div className="min-w-0 truncate">
                  <span className="font-bold text-white">{p.author}</span>{' '}
                  <span className="text-slate-400 text-[9px]">{p.handle}</span>
                </div>
              </div>
              <span className="shrink-0 font-mono text-[8px] text-slate-500">{p.timeLabel}</span>
            </div>
            <p className="mt-1 leading-snug text-slate-200">{p.text}</p>
            <div className="mt-1.5 flex items-center justify-between border-t border-slate-800 pt-1.5 text-[9px]">
              <button
                type="button"
                onClick={() => void toggleLiveLike(p)}
                className={`cursor-pointer font-bold tabular-nums ${p.liked ? 'text-rose-400' : 'text-slate-400'}`}
              >
                {p.liked ? '♥' : '♡'} {p.baseLikes + p.likes}
              </button>
              <a
                href={p.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-sky-400 hover:underline"
              >
                Read source ↗
              </a>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 4. REAL LIVE FACEBOOKLET (/api/social/reddit + /api/social/news)
// ============================================================================

interface LiveRedditPost {
  id: string;
  title: string;
  author: string;
  subreddit: string;
  body: string;
  upvotes: number;
  commentCount: number;
  timeLabel: string;
  thumbUrl?: string | null;
  permalink: string;
  likes: number;
  liked: boolean;
}

const FB_SUBS: Array<{ sub: string; label: string }> = [
  { sub: 'india', label: 'r/india' },
  { sub: 'Kashmiri', label: 'r/Kashmiri' },
  { sub: 'mumbai', label: 'r/mumbai' },
  { sub: 'bangalore', label: 'r/bangalore' },
];

export const FaceBookletApp: React.FC<{
  snap: HudSnapshot;
  state: SnowdriftOsState;
  onUpdate: (next: SnowdriftOsState) => void;
}> = ({ snap, state, onUpdate }) => {
  const [sub, setSub] = useState('india');
  const [posts, setPosts] = useState<LiveRedditPost[]>([]);
  const [sourceLabel, setSourceLabel] = useState('Community Live');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [statusText, setStatusText] = useState('');
  const [myReactions, setMyReactions] = useState<Record<string, FbReactionKind>>({});

  const pendingReqs = state.friendRequests.filter((r) => r.status === 'pending');

  const loadGroup = useCallback(async (targetSub: string) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/social/reddit?sub=${encodeURIComponent(targetSub)}`);
      const d = (await r.json().catch(() => ({}))) as { source?: string; posts?: LiveRedditPost[]; error?: string };
      if (!r.ok || !Array.isArray(d.posts)) {
        setError(d.error || 'Could not load live group threads.');
        setPosts([]);
        return;
      }
      setSourceLabel(d.source || 'Community Live');
      setPosts(d.posts);
    } catch {
      setError('Network error loading community group.');
      setPosts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGroup(sub);
  }, [loadGroup, sub]);

  const handleFriend = (id: string, status: 'accepted' | 'ignored') => {
    onUpdate({
      ...state,
      friendRequests: state.friendRequests.map((r) => (r.id === id ? { ...r, status } : r)),
    });
  };

  const postStatus = (e: React.FormEvent) => {
    e.preventDefault();
    const text = statusText.trim();
    if (!text) return;
    onUpdate({
      ...state,
      fbPosts: [
        {
          id: `fb-u-${Date.now()}`,
          groupId: 'jk_market',
          author: `You (${snap.currentDistrictName})`,
          avatarColor: '#38bdf8',
          text,
          timeLabel: 'just now',
          reactions: { like: 1, love: 0, haha: 0 },
          myReaction: 'like',
          comments: [],
          isUserPost: true,
        },
        ...state.fbPosts,
      ],
    });
    setStatusText('');
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-black text-blue-400">FaceBooklet</span>
        <span className="text-[9px] text-emerald-400 font-bold">{sourceLabel}</span>
      </div>

      <WebLinkLauncherBar label="Facebook" url="https://www.facebook.com" accent="#2563eb" sourceTag={sourceLabel} />

      {pendingReqs.length > 0 && (
        <div className="space-y-1 rounded-xl border border-blue-500/40 bg-slate-900 p-2">
          <div className="text-[9px] font-bold uppercase text-blue-300">Friend Requests ({pendingReqs.length})</div>
          {pendingReqs.slice(0, 2).map((r) => (
            <div key={r.id} className="flex items-center justify-between text-[10px]">
              <span className="truncate font-semibold text-white">{r.name} · <span className="text-slate-400 font-normal">{r.role}</span></span>
              <div className="flex gap-1">
                <button type="button" onClick={() => handleFriend(r.id, 'accepted')} className="cursor-pointer rounded bg-blue-600 px-1.5 py-0.5 text-[9px] font-bold text-white">Add</button>
                <button type="button" onClick={() => handleFriend(r.id, 'ignored')} className="cursor-pointer rounded bg-slate-700 px-1.5 py-0.5 text-[9px] text-white">✕</button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-4 gap-1">
        {FB_SUBS.map((g) => (
          <button
            key={g.sub}
            type="button"
            onClick={() => setSub(g.sub)}
            className={`cursor-pointer rounded-lg py-1 text-[8px] font-bold truncate px-1 ${
              sub === g.sub ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <form onSubmit={postStatus} className="flex gap-1">
        <input
          type="text"
          value={statusText}
          onChange={(e) => setStatusText(e.target.value)}
          placeholder="Post a status update…"
          className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white"
        />
        <button type="submit" className="cursor-pointer rounded-lg bg-blue-600 px-2.5 py-1 text-[10px] font-bold text-white">
          Post
        </button>
      </form>

      {loading && <div className="py-4 text-center text-[10px] text-slate-400">Loading real community posts…</div>}
      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-2 text-[10px] text-rose-200">{error}</div>}

      <div className="space-y-2">
        {state.fbPosts.slice(0, 3).map((up) => (
          <article key={up.id} className="rounded-xl border border-blue-500/40 bg-blue-950/20 p-2 text-[10px]">
            <div className="flex justify-between">
              <span className="font-bold text-blue-200">{up.author}</span>
              <span className="text-[8px] text-slate-400">{up.timeLabel}</span>
            </div>
            <p className="mt-1 text-slate-100">{up.text}</p>
          </article>
        ))}

        {posts.map((p) => {
          const rx = myReactions[p.id];
          return (
            <article key={p.id} className="rounded-xl border border-slate-800 bg-slate-900 p-2.5 text-[10px]">
              <div className="flex items-center justify-between text-[9px] text-slate-400">
                <span className="truncate font-bold text-blue-300">{p.subreddit} · {p.author}</span>
                <span className="shrink-0 font-mono">{p.timeLabel}</span>
              </div>
              <div className="mt-1 font-bold leading-snug text-white">{p.title}</div>
              {p.thumbUrl && <img src={p.thumbUrl} alt={p.title} className="mt-1.5 h-28 w-full rounded object-cover" loading="lazy" />}
              {p.body && <p className="mt-1 line-clamp-2 text-slate-300">{p.body}</p>}
              <div className="mt-2 flex items-center justify-between border-t border-slate-800 pt-1.5">
                <div className="flex gap-1">
                  {(['like', 'love', 'haha'] as FbReactionKind[]).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setMyReactions((prev) => ({ ...prev, [p.id]: prev[p.id] === k ? (undefined as unknown as FbReactionKind) : k }))}
                      className={`cursor-pointer rounded px-1.5 py-0.5 text-[9px] font-bold ${
                        rx === k ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {k === 'like' ? '👍' : k === 'love' ? '❤️' : '😂'}
                    </button>
                  ))}
                </div>
                <a href={p.permalink} target="_blank" rel="noopener noreferrer" className="text-[9px] font-bold text-blue-400 hover:underline">
                  ↑ {p.upvotes} · Open ↗
                </a>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 5. REAL LIVE SNAPCHATR (3D Viewfinder + Real Wikimedia 24h Snaps + Chat)
// ============================================================================

const AR_FILTERS: Array<{ id: SnapFilterId; label: string; css: string }> = [
  { id: 'none', label: 'Clean', css: '' },
  { id: 'snowfall', label: 'Snowfall', css: 'brightness(1.06) saturate(0.9)' },
  { id: 'sunglasses', label: 'Shades', css: 'contrast(1.12)' },
  { id: 'city_frame', label: 'Frame', css: 'saturate(1.2)' },
  { id: 'golden', label: 'Golden', css: 'sepia(0.32) saturate(1.4)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.2)' },
];

const SNAP_CONTACTS: Array<{ id: DirectSnapMessage['npcId']; name: string }> = [
  { id: 'rohan', name: 'Rohan' },
  { id: 'amina', name: 'Amina' },
  { id: 'sanitation', name: 'Crew HQ' },
];

export const SnapChatrApp: React.FC<{
  snap: HudSnapshot;
  state: SnowdriftOsState;
  onUpdate: (next: SnowdriftOsState) => void;
  onCapturePhoto: () => string | null;
}> = ({ snap, state, onUpdate, onCapturePhoto }) => {
  const [tab, setTab] = useState<'cam' | 'snaps' | 'chat'>('cam');
  const [filterId, setFilterId] = useState<SnapFilterId>('snowfall');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [liveSnaps, setLiveSnaps] = useState<LivePhotoPost[]>([]);
  const [loadingSnaps, setLoadingSnaps] = useState(false);
  const [viewingSnap, setViewingSnap] = useState<LivePhotoPost | null>(null);
  const [chatNpc, setChatNpc] = useState<DirectSnapMessage['npcId']>('rohan');
  const [msgDraft, setMsgDraft] = useState('');
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  const refreshViewfinder = useCallback(() => {
    const live = onCapturePhoto();
    if (live) setPreviewUrl(live);
  }, [onCapturePhoto]);

  useEffect(() => {
    if (tab !== 'cam') return;
    refreshViewfinder();
    const id = window.setInterval(refreshViewfinder, 1200);
    return () => window.clearInterval(id);
  }, [tab, refreshViewfinder]);

  useEffect(() => {
    if (tab !== 'snaps') return;
    setLoadingSnaps(true);
    void fetch(`/api/social/photos?kind=snap&q=${encodeURIComponent(snap.stateName + ' India')}`)
      .then((r) => r.json())
      .then((d: { posts?: LivePhotoPost[] }) => {
        if (Array.isArray(d.posts)) setLiveSnaps(d.posts);
      })
      .catch(() => {})
      .finally(() => setLoadingSnaps(false));
  }, [tab, snap.stateName]);

  const activeFilter = AR_FILTERS.find((f) => f.id === filterId) ?? AR_FILTERS[0];

  const sendLiveSnap = async () => {
    const shot = onCapturePhoto() ?? previewUrl;
    if (!shot) return;
    void fetch('/api/social/posts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'snap',
        author: '@you',
        place: snap.currentDistrictName,
        caption: `Snap from ${snap.currentDistrictName}`,
        imageUrl: shot,
        filter: filterId,
      }),
    }).catch(() => {});
    const msg: DirectSnapMessage = {
      id: `sm-u-${Date.now()}`,
      npcId: chatNpc,
      fromMe: true,
      text: `Snap from ${snap.currentDistrictName}`,
      imageUrl: shot,
      filterId,
      timeLabel: 'now',
    };
    onUpdate({ ...state, snapMessages: [...state.snapMessages, msg] });
    setSentNotice(`Sent to ${SNAP_CONTACTS.find((c) => c.id === chatNpc)?.name}!`);
    window.setTimeout(() => setSentNotice(null), 1800);
  };

  const renderArOverlay = (fId: SnapFilterId) => {
    if (fId === 'snowfall') {
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {[[14, 18], [44, 12], [78, 28], [28, 56], [62, 68], [86, 52], [18, 82]].map(([l, t], i) => (
            <span key={i} className="absolute text-white/90 text-xs" style={{ left: `${l}%`, top: `${t}%` }}>❄</span>
          ))}
        </div>
      );
    }
    if (fId === 'sunglasses') {
      return (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="flex items-center gap-1">
            <div className="h-6 w-10 rounded-b-xl border-2 border-white bg-black/85" />
            <div className="h-1 w-3 bg-white" />
            <div className="h-6 w-10 rounded-b-xl border-2 border-white bg-black/85" />
          </div>
        </div>
      );
    }
    if (fId === 'city_frame') {
      return (
        <div className="pointer-events-none absolute inset-2 rounded-lg border-2 border-yellow-300 flex items-end justify-center pb-1">
          <span className="rounded bg-black/75 px-2 py-0.5 text-[9px] font-black text-yellow-300 uppercase">
            {snap.currentDistrictName} · {snap.temperatureC}°C
          </span>
        </div>
      );
    }
    return null;
  };

  if (viewingSnap) {
    return (
      <div className="relative flex h-full flex-col overflow-hidden rounded-xl bg-black text-white">
        <div className="flex items-center justify-between px-2.5 py-2 text-[10px]">
          <span className="truncate font-bold text-yellow-300">{viewingSnap.author}</span>
          <button type="button" onClick={() => setViewingSnap(null)} className="cursor-pointer rounded bg-white/15 px-2 py-0.5 text-[10px]">
            Close
          </button>
        </div>
        <div className="relative min-h-0 flex-1">
          <img src={viewingSnap.imageUrl} alt={viewingSnap.caption} className="h-full w-full object-cover" />
          <div className="absolute inset-x-0 bottom-3 bg-black/70 px-3 py-1.5 text-center text-xs font-semibold">
            {viewingSnap.caption}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <WebLinkLauncherBar label="Snapchat" url="https://www.snapchat.com" accent="#ca8a04" sourceTag="Live 3D + Real Photos" />

      <div className="grid grid-cols-3 gap-1">
        {(
          [
            { id: 'cam', label: 'Camera' },
            { id: 'snaps', label: 'Live Snaps' },
            { id: 'chat', label: 'Chat' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`cursor-pointer rounded-lg py-1 text-[10px] font-bold ${
              tab === t.id ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'cam' && (
        <div className="space-y-2">
          <div className="relative h-44 overflow-hidden rounded-xl border border-yellow-400/50 bg-black flex items-center justify-center">
            {previewUrl ? (
              <img src={previewUrl} alt="3D Viewfinder" className="h-full w-full object-cover" style={{ filter: activeFilter.css }} />
            ) : (
              <span className="text-[10px] text-slate-400">Capturing live 3D camera…</span>
            )}
            {renderArOverlay(filterId)}
            <span className="absolute top-2 left-2 rounded bg-black/65 px-1.5 py-0.5 text-[8px] font-bold text-yellow-300">
              LIVE 3D VIEW
            </span>
          </div>
          <div className="flex gap-1 overflow-x-auto pb-1">
            {AR_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilterId(f.id)}
                className={`shrink-0 cursor-pointer rounded-full px-2.5 py-1 text-[9px] font-bold ${
                  filterId === f.id ? 'bg-yellow-400 text-slate-950' : 'bg-slate-800 text-slate-200'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void sendLiveSnap()}
            className="w-full cursor-pointer rounded-xl bg-yellow-400 py-2 text-[11px] font-black text-slate-950"
          >
            ● Snap &amp; Post Live
          </button>
          {sentNotice && <div className="text-center text-[10px] font-bold text-emerald-400">{sentNotice}</div>}
        </div>
      )}

      {tab === 'snaps' && (
        <div className="space-y-1.5">
          {loadingSnaps && <div className="py-4 text-center text-[10px] text-slate-400">Loading real snaps from {snap.stateName}…</div>}
          {liveSnaps.map((sn) => {
            const viewed = state.viewedSnapIds.includes(sn.id);
            return (
              <button
                key={sn.id}
                type="button"
                onClick={() => {
                  setViewingSnap(sn);
                  if (!viewed) onUpdate({ ...state, viewedSnapIds: [...state.viewedSnapIds, sn.id] });
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900 px-2 py-1.5 text-left hover:border-yellow-400/60"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <img src={sn.imageUrl} alt={sn.author} className="h-9 w-9 shrink-0 rounded-lg object-cover" />
                  <div className="min-w-0">
                    <div className="truncate text-[10px] font-bold text-white">{sn.author}</div>
                    <div className="truncate text-[9px] text-slate-400">{viewed ? 'Viewed' : 'New real snap'} · {sn.place}</div>
                  </div>
                </div>
                <span className={`h-2.5 w-2.5 shrink-0 rounded-sm ${viewed ? 'border border-slate-500' : 'bg-rose-500'}`} />
              </button>
            );
          })}
        </div>
      )}

      {tab === 'chat' && (
        <div className="space-y-2">
          <div className="grid grid-cols-3 gap-1">
            {SNAP_CONTACTS.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setChatNpc(c.id)}
                className={`cursor-pointer rounded-lg py-1 text-[9px] font-bold ${
                  chatNpc === c.id ? 'bg-slate-200 text-slate-950' : 'bg-slate-800 text-slate-300'
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
          <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-2">
            {state.snapMessages
              .filter((m) => m.npcId === chatNpc)
              .map((m) => (
                <div
                  key={m.id}
                  className={`rounded-lg px-2 py-1 text-[10px] ${
                    m.fromMe ? 'ml-5 border border-yellow-400/40 bg-yellow-400/20 text-yellow-100' : 'mr-5 bg-slate-800 text-slate-100'
                  }`}
                >
                  {m.imageUrl && <img src={m.imageUrl} alt="Snap" className="mb-1 h-20 w-full rounded object-cover" />}
                  <div>{m.text}</div>
                  <div className="text-[8px] text-slate-400">{m.timeLabel}</div>
                </div>
              ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!msgDraft.trim()) return;
              onUpdate({
                ...state,
                snapMessages: [
                  ...state.snapMessages,
                  { id: `sm-t-${Date.now()}`, npcId: chatNpc, fromMe: true, text: msgDraft.trim(), timeLabel: 'now' },
                ],
              });
              setMsgDraft('');
            }}
            className="flex gap-1.5"
          >
            <input
              type="text"
              value={msgDraft}
              onChange={(e) => setMsgDraft(e.target.value)}
              placeholder="Send a chat…"
              className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] text-white"
            />
            <button type="submit" className="cursor-pointer rounded-lg bg-yellow-400 px-2.5 py-1 text-[10px] font-bold text-slate-950">
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
