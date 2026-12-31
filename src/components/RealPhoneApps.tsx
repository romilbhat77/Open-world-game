import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  ExternalLink,
  Heart,
  MapPin,
  Maximize2,
  MessageCircle,
  Play,
  Plus,
  Search,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';

export interface SocialComment {
  id: string;
  author: string;
  text: string;
  createdAt: number;
}

export interface RealVideoItem {
  id: string;
  videoId: string;
  title: string;
  channel: string;
  views: string;
  duration: string;
  published: string;
  thumbUrl: string;
  isUserPost: boolean;
  likes: number;
  liked: boolean;
  comments: SocialComment[];
}

export interface RealPhotoPost {
  id: string;
  author: string;
  place: string;
  caption: string;
  imageUrl: string;
  filter?: string;
  isUserPost: boolean;
  likes: number;
  liked: boolean;
  comments: SocialComment[];
}

export interface StoreAppEntry {
  id: string;
  name: string;
  hindiName: string;
  category: 'Social' | 'Delhi' | 'Travel' | 'Media' | 'Info';
  sizeMb: string;
  rating: string;
  desc: string;
  bg: string;
  icon: string;
  core?: boolean;
}

export const PLAY_STORE_CATALOG: StoreAppEntry[] = [
  { id: 'youtube', name: 'YouTube', hindiName: 'यूट्यूब', category: 'Media', sizeMb: '42 MB', rating: '4.6', desc: 'Watch real creator videos & publish clips', bg: '#dc2626', icon: '▶' },
  { id: 'insta', name: 'Instagram', hindiName: 'इंस्टाग्राम', category: 'Social', sizeMb: '58 MB', rating: '4.5', desc: 'Real India & Delhi photos, likes & posts', bg: '#c026d3', icon: '📸' },
  { id: 'snapchat', name: 'Snapchat', hindiName: 'स्नैपचैट', category: 'Social', sizeMb: '64 MB', rating: '4.4', desc: 'Live Delhi stories, filters & camera snaps', bg: '#eab308', icon: '👻' },
  { id: 'whatsapp', name: 'WhatsApp', hindiName: 'व्हाट्सएप', category: 'Social', sizeMb: '39 MB', rating: '4.7', desc: 'Chat live with Delhi friends & locals', bg: '#16a34a', icon: '💬' },
  { id: 'metro', name: 'Delhi Metro', hindiName: 'दिल्ली मेट्रो', category: 'Delhi', sizeMb: '18 MB', rating: '4.8', desc: 'DMRC Yellow, Blue, Violet & Airport lines', bg: '#2563eb', icon: '🚇' },
  { id: 'zomato', name: 'Zomato', hindiName: 'ज़ोमैटो', category: 'Delhi', sizeMb: '31 MB', rating: '4.5', desc: 'Order real Delhi food & pay via Bank', bg: '#e11d48', icon: '🍛' },
  { id: 'news', name: 'India News', hindiName: 'ताज़ा खबर', category: 'Info', sizeMb: '14 MB', rating: '4.3', desc: 'Live Delhi & India headlines right now', bg: '#334155', icon: '📰' },
  { id: 'weather', name: 'Weather Pro', hindiName: 'मौसम प्रो', category: 'Info', sizeMb: '11 MB', rating: '4.6', desc: 'Real live temperatures across 8 Indian cities', bg: '#0284c7', icon: '⛅' },
  { id: 'wiki', name: 'Wikipedia', hindiName: 'विकिपीडिया', category: 'Info', sizeMb: '9 MB', rating: '4.7', desc: 'Live encyclopedia search for places & facts', bg: '#475569', icon: 'W' },
  { id: 'chalo', name: 'Chalo', hindiName: 'चलो कैब', category: 'Travel', sizeMb: '24 MB', rating: '4.4', desc: 'Book local taxi, bus, matador & bike', bg: '#0284c7', icon: '🚕', core: true },
  { id: 'sawari', name: 'Sawari', hindiName: 'सवारी बस', category: 'Travel', sizeMb: '22 MB', rating: '4.5', desc: 'Big AC interstate bus to all 36 States & UTs', bg: '#d97706', icon: '🚌', core: true },
  { id: 'flights', name: 'Flights', hindiName: 'हवाई जहाज़', category: 'Travel', sizeMb: '28 MB', rating: '4.7', desc: 'Fastest aeroplanes across every Indian hub', bg: '#0ea5e9', icon: '✈', core: true },
  { id: 'ai', name: 'Life AI', hindiName: 'एआई गाइड', category: 'Info', sizeMb: '16 MB', rating: '4.8', desc: 'Real-life advisor for what to do next', bg: '#7c3aed', icon: '✦', core: true },
  { id: 'translator', name: 'Translator', hindiName: 'अनुवादक', category: 'Info', sizeMb: '15 MB', rating: '4.8', desc: 'Translate & speak 15 Indian regional languages', bg: '#0891b2', icon: 'अA', core: true },
  { id: 'civic', name: 'India Hub', hindiName: 'भारत सिस्टम', category: 'Info', sizeMb: '19 MB', rating: '4.7', desc: 'UPI, Aadhaar, laws, taxes, culture & national symbols', bg: '#d97706', icon: '⚖', core: true },
  { id: 'music', name: 'Music', hindiName: 'गाने', category: 'Media', sizeMb: '29 MB', rating: '4.6', desc: '1,200+ playable Indian & global tracks', bg: '#e11d48', icon: '🎵', core: true },
];

export const DEFAULT_INSTALLED_APPS = [
  'playstore',
  'translator',
  'civic',
  'youtube',
  'insta',
  'snapchat',
  'chalo',
  'sawari',
  'flights',
  'ai',
  'maps',
  'google',
  'music',
  'cam',
  'bank',
  'rail',
];

const SNAP_FILTERS: Array<{ id: string; label: string; css: string }> = [
  { id: 'none', label: 'Normal', css: '' },
  { id: 'sunset', label: 'Delhi Sunset', css: 'sepia(0.32) saturate(1.45) hue-rotate(-10deg)' },
  { id: 'cool', label: 'Himalaya', css: 'contrast(1.08) saturate(1.1) hue-rotate(15deg)' },
  { id: 'noir', label: 'Noir', css: 'grayscale(1) contrast(1.22)' },
  { id: 'pop', label: 'Vibrant', css: 'saturate(1.7) contrast(1.12)' },
];

function getFilterCss(id?: string): string {
  return SNAP_FILTERS.find((f) => f.id === id)?.css ?? '';
}

async function compressPhotoForUpload(dataUrl: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxW = 540;
      const scale = img.width > maxW ? maxW / img.width : 1;
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      resolve(canvas.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

// ============================================================================
// 1. REAL YOUTUBE APP (Live creator videos + Embedded iframe + Theatre modal + Publish!)
// ============================================================================

const YT_TOPICS = ['Delhi India Gate', 'Kashmir Dal Lake', 'Old Delhi Street Food', 'Mumbai 4K', 'Jaipur', 'Goa', 'Bollywood'];

interface RealYouTubeAppProps {
  onExpandVideo: (video: RealVideoItem | null) => void;
}

export const RealYouTubeApp: React.FC<RealYouTubeAppProps> = ({ onExpandVideo }) => {
  const [query, setQuery] = useState('Delhi India Gate 4k');
  const [inputQ, setInputQ] = useState('');
  const [videos, setVideos] = useState<RealVideoItem[]>([]);
  const [nextToken, setNextToken] = useState<string | null>(null);
  const [ytApiKey, setYtApiKey] = useState<string | null>(null);
  const [ytClientVer, setYtClientVer] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<RealVideoItem | null>(null);
  const [showPublish, setShowPublish] = useState(false);
  const [pubUrl, setPubUrl] = useState('');
  const [pubTitle, setPubTitle] = useState('');
  const [pubChannel, setPubChannel] = useState('@you');
  const [pubMsg, setPubMsg] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  const loadVideos = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    setNextToken(null);
    try {
      const resp = await fetch(`/api/social/youtube?q=${encodeURIComponent(q)}`);
      const data = (await resp.json().catch(() => ({}))) as {
        videos?: RealVideoItem[];
        nextToken?: string | null;
        apiKey?: string | null;
        clientVersion?: string | null;
        error?: string;
      };
      if (!resp.ok) {
        setError(data.error || 'Could not load YouTube videos.');
        setVideos([]);
        return;
      }
      setVideos(Array.isArray(data.videos) ? data.videos : []);
      setNextToken(data.nextToken ?? null);
      setYtApiKey(data.apiKey ?? null);
      setYtClientVer(data.clientVersion ?? null);
    } catch {
      setError('Network error loading live YouTube videos.');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMoreVideos = useCallback(async () => {
    if (!nextToken || loadingMore || loading) return;
    setLoadingMore(true);
    setError(null);
    try {
      const params = new URLSearchParams({ q: query, token: nextToken });
      if (ytApiKey) params.set('key', ytApiKey);
      if (ytClientVer) params.set('ver', ytClientVer);
      const resp = await fetch(`/api/social/youtube?${params.toString()}`);
      const data = (await resp.json().catch(() => ({}))) as {
        videos?: RealVideoItem[];
        nextToken?: string | null;
        apiKey?: string | null;
        clientVersion?: string | null;
        error?: string;
      };
      if (!resp.ok) {
        setError(data.error || 'Could not load more videos.');
        return;
      }
      const incoming = Array.isArray(data.videos) ? data.videos : [];
      let addedCount = 0;
      setVideos((prev) => {
        const ids = new Set(prev.map((v) => v.videoId));
        const fresh = incoming.filter((v) => !ids.has(v.videoId));
        addedCount = fresh.length;
        return fresh.length > 0 ? [...prev, ...fresh] : prev;
      });
      const nextTok = data.nextToken ?? null;
      setNextToken(addedCount > 0 && nextTok && nextTok !== nextToken ? nextTok : null);
      if (data.apiKey) setYtApiKey(data.apiKey);
      if (data.clientVersion) setYtClientVer(data.clientVersion);
    } catch {
      setError('Network error loading more YouTube videos.');
    } finally {
      setLoadingMore(false);
    }
  }, [nextToken, loadingMore, loading, query, ytApiKey, ytClientVer]);

  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    void loadVideos(query);
  }, [query, loadVideos]);

  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || active || !nextToken || loading || loadingMore) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          void loadMoreVideos();
        }
      },
      { rootMargin: '140px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [active, nextToken, loading, loadingMore, loadMoreVideos]);

  const handleLike = async (vid: RealVideoItem) => {
    try {
      const r = await fetch('/api/social/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: vid.id, action: 'like' }),
      });
      const d = (await r.json()) as { likes: number; liked: boolean };
      if (!r.ok) return;
      setVideos((prev) => prev.map((x) => (x.id === vid.id ? { ...x, likes: d.likes, liked: d.liked } : x)));
      setActive((a) => (a && a.id === vid.id ? { ...a, likes: d.likes, liked: d.liked } : a));
    } catch {
      // Ignore transient failure
    }
  };

  const handleComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !commentText.trim()) return;
    try {
      const r = await fetch('/api/social/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: active.id, action: 'comment', text: commentText.trim(), author: '@you' }),
      });
      const d = (await r.json()) as { comments?: SocialComment[] };
      if (!r.ok || !d.comments) return;
      setCommentText('');
      setActive((a) => (a ? { ...a, comments: d.comments! } : a));
      setVideos((prev) => prev.map((x) => (x.id === active.id ? { ...x, comments: d.comments! } : x)));
    } catch {
      // Ignore
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setPubMsg(null);
    try {
      const r = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ kind: 'video', videoUrl: pubUrl, title: pubTitle, channel: pubChannel }),
      });
      const d = (await r.json()) as { ok?: boolean; video?: RealVideoItem; error?: string };
      if (!r.ok || !d.video) {
        setPubMsg(d.error || 'Could not publish video.');
        return;
      }
      setVideos((prev) => [d.video!, ...prev]);
      setPubUrl('');
      setPubTitle('');
      setShowPublish(false);
      setActive(d.video);
    } catch {
      setPubMsg('Network error publishing video.');
    }
  };

  return (
    <div className="flex flex-col gap-2" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-1 text-xs font-bold text-[#ef4444]">
          <Play className="h-3.5 w-3.5 fill-current" /> YouTube
        </span>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => setShowPublish((s) => !s)}
            className="flex cursor-pointer items-center gap-0.5 rounded bg-[#ef4444] px-2 py-0.5 text-[9px] font-bold text-white"
          >
            <Plus className="h-2.5 w-2.5" /> Post
          </button>
          {active && (
            <button
              type="button"
              onClick={() => setActive(null)}
              className="cursor-pointer rounded bg-[#1e293b] px-1.5 py-0.5 text-[9px] text-[#cbd5e1]"
            >
              Feed
            </button>
          )}
        </div>
      </div>

      {showPublish && (
        <form onSubmit={(e) => void handlePublish(e)} className="flex flex-col gap-1.5 rounded-xl border border-[#ef4444]/45 bg-[#1e293b] p-2">
          <div className="text-[10px] font-bold text-white">Publish a Real YouTube Video</div>
          <input
            type="text"
            value={pubUrl}
            onChange={(e) => setPubUrl(e.target.value)}
            placeholder="Paste YouTube URL or 11-char ID…"
            className="rounded border border-[#334155] bg-[#0f172a] px-2 py-1 text-[10px] text-white outline-none focus:border-[#ef4444]"
          />
          <input
            type="text"
            value={pubTitle}
            onChange={(e) => setPubTitle(e.target.value)}
            placeholder="Video title…"
            className="rounded border border-[#334155] bg-[#0f172a] px-2 py-1 text-[10px] text-white outline-none focus:border-[#ef4444]"
          />
          <div className="flex gap-1.5">
            <input
              type="text"
              value={pubChannel}
              onChange={(e) => setPubChannel(e.target.value)}
              placeholder="@channel"
              className="flex-1 rounded border border-[#334155] bg-[#0f172a] px-2 py-1 text-[10px] text-white outline-none"
            />
            <button type="submit" className="cursor-pointer rounded bg-[#ef4444] px-2.5 py-1 text-[10px] font-bold text-white">
              Publish
            </button>
          </div>
          {pubMsg && <div className="text-[9px] text-rose-300">{pubMsg}</div>}
        </form>
      )}

      {active ? (
        <div className="flex flex-col gap-2">
          <div className="relative overflow-hidden rounded-xl border border-[#334155] bg-black">
            <iframe
              key={active.videoId}
              src={`https://www.youtube-nocookie.com/embed/${active.videoId}?autoplay=1&rel=0`}
              title={active.title}
              className="aspect-video w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
          <div className="text-[11px] font-bold leading-snug text-white">{active.title}</div>
          <div className="flex items-center justify-between gap-2 text-[9px] text-[#94a3b8]">
            <span className="truncate">{active.channel} · {active.views}</span>
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => onExpandVideo(active)}
                className="flex cursor-pointer items-center gap-0.5 rounded bg-[#1e293b] px-1.5 py-0.5 text-[#38bdf8] hover:bg-[#334155]"
                title="Watch in Theatre Mode"
              >
                <Maximize2 className="h-2.5 w-2.5" /> Big
              </button>
              <a
                href={`https://www.youtube.com/watch?v=${active.videoId}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-0.5 rounded bg-[#1e293b] px-1.5 py-0.5 text-[#fbbf24] hover:bg-[#334155]"
              >
                <ExternalLink className="h-2.5 w-2.5" /> YT
              </a>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleLike(active)}
              className={`flex cursor-pointer items-center gap-1 rounded-lg border px-2.5 py-1 text-[10px] font-semibold ${
                active.liked
                  ? 'border-[#ef4444] bg-[#450a0a] text-[#fca5a5]'
                  : 'border-[#334155] bg-[#1e293b] text-[#e2e8f0]'
              }`}
            >
              <Heart className={`h-3 w-3 ${active.liked ? 'fill-current' : ''}`} />
              <span className="font-mono tabular-nums">{active.likes}</span>
            </button>
            <span className="text-[9px] text-[#94a3b8]">{active.comments.length} comments</span>
          </div>

          <div className="space-y-1">
            {active.comments.map((c) => (
              <div key={c.id} className="rounded-lg bg-[#1e293b] px-2 py-1 text-[9px] text-[#e2e8f0]">
                <b className="text-[#38bdf8]">{c.author}</b> {c.text}
              </div>
            ))}
          </div>

          <form onSubmit={(e) => void handleComment(e)} className="flex gap-1">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment…"
              className="flex-1 rounded-lg border border-[#334155] bg-[#1e293b] px-2 py-1 text-[10px] text-white outline-none focus:border-[#ef4444]"
            />
            <button type="submit" className="cursor-pointer rounded-lg bg-[#ef4444] px-2 text-white">
              <Send className="h-3 w-3" />
            </button>
          </form>
        </div>
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (inputQ.trim()) setQuery(inputQ.trim());
            }}
            className="flex gap-1"
          >
            <input
              type="text"
              value={inputQ}
              onChange={(e) => setInputQ(e.target.value)}
              placeholder="Search real YouTube videos…"
              className="flex-1 rounded-full border border-[#334155] bg-[#1e293b] px-3 py-1 text-[10px] text-white outline-none focus:border-[#ef4444]"
            />
            <button type="submit" className="cursor-pointer rounded-full bg-[#1e293b] px-2.5 text-[#cbd5e1] hover:text-white">
              <Search className="h-3 w-3" />
            </button>
          </form>

          <div className="flex gap-1 overflow-x-auto pb-1">
            {YT_TOPICS.map((tp) => (
              <button
                key={tp}
                type="button"
                onClick={() => setQuery(tp)}
                className={`shrink-0 cursor-pointer rounded-md px-2 py-0.5 text-[9px] font-semibold ${
                  query.toLowerCase().includes(tp.toLowerCase())
                    ? 'bg-[#ef4444] text-white'
                    : 'bg-[#1e293b] text-[#cbd5e1]'
                }`}
              >
                {tp}
              </button>
            ))}
          </div>

          {!loading && videos.length > 0 && (
            <div className="flex items-center justify-between px-0.5 text-[9px] text-[#94a3b8]">
              <span className="font-mono tabular-nums">
                {videos.length}{nextToken ? '+' : ''} videos loaded
              </span>
              {nextToken && <span className="text-[#ef4444]">Scroll or tap Load More</span>}
            </div>
          )}

          {loading && <div className="py-4 text-center text-[10px] text-[#94a3b8]">Loading real videos…</div>}
          {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 p-2 text-[10px] text-rose-200">{error}</div>}

          <div className="flex flex-col gap-2">
            {videos.map((vid) => (
              <button
                key={vid.id}
                type="button"
                onClick={() => setActive(vid)}
                className="flex cursor-pointer flex-col overflow-hidden rounded-xl border border-[#334155] bg-[#1e293b] text-left hover:border-[#ef4444]"
              >
                <div className="relative h-28 w-full bg-black">
                  <img src={vid.thumbUrl} alt={vid.title} className="h-full w-full object-cover" loading="lazy" />
                  <span className="absolute right-1.5 bottom-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white">
                    {vid.duration}
                  </span>
                  {vid.isUserPost && (
                    <span className="absolute top-1.5 left-1.5 rounded bg-[#ef4444] px-1.5 py-0.5 text-[8px] font-bold text-white">
                      COMMUNITY
                    </span>
                  )}
                </div>
                <div className="p-2">
                  <div className="line-clamp-2 text-[10px] font-semibold leading-snug text-white">{vid.title}</div>
                  <div className="mt-0.5 truncate text-[9px] text-[#94a3b8]">
                    {vid.channel} · {vid.views} {vid.published ? `· ${vid.published}` : ''}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {!loading && nextToken && (
            <div ref={loadMoreRef} className="pt-1 pb-2">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void loadMoreVideos()}
                className="w-full cursor-pointer rounded-xl border border-[#ef4444]/60 bg-[#ef4444]/20 py-2 text-[10px] font-bold text-white hover:bg-[#ef4444]/35 disabled:opacity-50"
              >
                {loadingMore ? 'Loading more real videos…' : `Load More Real Videos (${videos.length} shown)`}
              </button>
            </div>
          )}

          {!loading && !nextToken && videos.length > 0 && (
            <div className="py-2 text-center font-mono text-[9px] tabular-nums text-[#64748b]">
              End of results ({videos.length} total videos)
            </div>
          )}
        </>
      )}
    </div>
  );
};

// ============================================================================
// 2. REAL INSTAGRAM APP (Live Wikimedia Commons India/Delhi Photos + Camera Publish!)
// ============================================================================

const INSTA_PLACES = ['New Delhi', 'Red Fort Delhi', 'India Gate', 'Kashmir Dal Lake', 'Jaipur', 'Goa', 'Taj Mahal', 'Mumbai'];

interface RealInstagramAppProps {
  currentPlace: string;
  onCapturePhoto: () => string | null;
}

export const RealInstagramApp: React.FC<RealInstagramAppProps> = ({ currentPlace, onCapturePhoto }) => {
  const [place, setPlace] = useState('New Delhi');
  const [posts, setPosts] = useState<RealPhotoPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCompose, setShowCompose] = useState(false);
  const [draftPhoto, setDraftPhoto] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [openCommentId, setOpenCommentId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');

  const loadFeed = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/social/photos?kind=insta&q=${encodeURIComponent(q)}`);
      const d = (await r.json().catch(() => ({}))) as { posts?: RealPhotoPost[]; error?: string };
      if (!r.ok) {
        setError(d.error || 'Could not load Instagram feed.');
        return;
      }
      setPosts(Array.isArray(d.posts) ? d.posts : []);
    } catch {
      setError('Network error loading photos.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadFeed(place);
  }, [place, loadFeed]);

  const handleLike = async (p: RealPhotoPost) => {
    try {
      const r = await fetch('/api/social/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: p.id, action: 'like' }),
      });
      const d = (await r.json()) as { likes: number; liked: boolean };
      if (!r.ok) return;
      setPosts((prev) => prev.map((x) => (x.id === p.id ? { ...x, likes: d.likes, liked: d.liked } : x)));
    } catch {
      // Ignore
    }
  };

  const handleComment = async (postId: string) => {
    if (!commentText.trim()) return;
    try {
      const r = await fetch('/api/social/interact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId: postId, action: 'comment', text: commentText.trim(), author: '@you' }),
      });
      const d = (await r.json()) as { comments?: SocialComment[] };
      if (!r.ok || !d.comments) return;
      setCommentText('');
      setPosts((prev) => prev.map((x) => (x.id === postId ? { ...x, comments: d.comments! } : x)));
    } catch {
      // Ignore
    }
  };

  const publishPost = async () => {
    if (!draftPhoto) return;
    setError(null);
    const compressed = await compressPhotoForUpload(draftPhoto);
    try {
      const r = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'insta',
          author: '@you',
          place: currentPlace || place,
          caption: caption.trim() || `Live from ${currentPlace || place}`,
          imageUrl: compressed,
        }),
      });
      const d = (await r.json()) as { post?: RealPhotoPost; error?: string };
      if (!r.ok || !d.post) {
        setError(d.error || 'Could not share post.');
        return;
      }
      setPosts((prev) => [d.post!, ...prev]);
      setDraftPhoto(null);
      setCaption('');
      setShowCompose(false);
    } catch {
      setError('Network error sharing post.');
    }
  };

  return (
    <div className="flex flex-col gap-2" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#e879f9]">Instagram</span>
        <button
          type="button"
          onClick={() => {
            setShowCompose((s) => !s);
            if (!draftPhoto) {
              const snapImg = onCapturePhoto();
              if (snapImg) setDraftPhoto(snapImg);
            }
          }}
          className="flex cursor-pointer items-center gap-0.5 rounded bg-[#c026d3] px-2 py-0.5 text-[9px] font-bold text-white"
        >
          <Plus className="h-2.5 w-2.5" /> New Post
        </button>
      </div>

      {showCompose && (
        <div className="flex flex-col gap-1.5 rounded-xl border border-[#e879f9]/50 bg-[#1e293b] p-2">
          {draftPhoto ? (
            <img src={draftPhoto} alt="Preview" className="h-28 w-full rounded-lg object-cover" />
          ) : (
            <div className="flex h-20 items-center justify-center rounded-lg bg-[#0f172a] text-[10px] text-[#94a3b8]">
              Tap Snap View to capture live screen
            </div>
          )}
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => {
                const img = onCapturePhoto();
                if (img) setDraftPhoto(img);
              }}
              className="flex-1 cursor-pointer rounded bg-[#334155] py-1 text-[9px] font-semibold text-white"
            >
              Snap View
            </button>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption…"
              className="flex-[2] rounded border border-[#334155] bg-[#0f172a] px-2 py-1 text-[10px] text-white outline-none"
            />
          </div>
          <button
            type="button"
            disabled={!draftPhoto}
            onClick={() => void publishPost()}
            className="cursor-pointer rounded bg-[#c026d3] py-1 text-[10px] font-bold text-white disabled:opacity-40"
          >
            Share to World Feed
          </button>
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto pb-1">
        {INSTA_PLACES.map((pl) => (
          <button
            key={pl}
            type="button"
            onClick={() => setPlace(pl)}
            className={`shrink-0 cursor-pointer rounded-md px-2 py-0.5 text-[9px] font-semibold ${
              place === pl ? 'bg-[#c026d3] text-white' : 'bg-[#1e293b] text-[#cbd5e1]'
            }`}
          >
            {pl}
          </button>
        ))}
      </div>

      {loading && <div className="py-4 text-center text-[10px] text-[#94a3b8]">Loading real photos…</div>}
      {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/60 p-2 text-[10px] text-rose-200">{error}</div>}

      <div className="flex flex-col gap-2.5">
        {posts.map((ph) => (
          <div key={ph.id} className="overflow-hidden rounded-xl border border-[#334155] bg-[#1e293b]">
            <div className="flex items-center justify-between px-2.5 py-1.5 text-[10px]">
              <span className="truncate font-bold text-white">{ph.author}</span>
              <span className="ml-2 shrink-0 flex items-center gap-0.5 text-[8px] text-[#94a3b8]">
                <MapPin className="h-2.5 w-2.5" /> {ph.place}
              </span>
            </div>
            <img src={ph.imageUrl} alt={ph.caption} className="h-40 w-full bg-black object-cover" loading="lazy" />
            <div className="p-2">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => void handleLike(ph)}
                  className={`flex cursor-pointer items-center gap-1 text-[10px] font-semibold ${
                    ph.liked ? 'text-[#f43f5e]' : 'text-[#e2e8f0]'
                  }`}
                >
                  <Heart className={`h-3.5 w-3.5 ${ph.liked ? 'fill-current' : ''}`} />
                  <span className="font-mono tabular-nums">{ph.likes}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpenCommentId((id) => (id === ph.id ? null : ph.id))}
                  className="flex cursor-pointer items-center gap-1 text-[10px] text-[#cbd5e1]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span className="font-mono tabular-nums">{ph.comments.length}</span>
                </button>
                {ph.isUserPost && (
                  <span className="ml-auto rounded bg-[#c026d3]/30 px-1.5 py-0.5 text-[8px] font-bold text-[#f0abfc]">
                    YOU
                  </span>
                )}
              </div>
              <div className="mt-1 line-clamp-2 text-[9px] leading-snug text-[#cbd5e1]">{ph.caption}</div>
              {openCommentId === ph.id && (
                <div className="mt-1.5 space-y-1 border-t border-[#334155] pt-1.5">
                  {ph.comments.map((c) => (
                    <div key={c.id} className="text-[9px] text-[#e2e8f0]">
                      <b className="text-[#e879f9]">{c.author}</b> {c.text}
                    </div>
                  ))}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void handleComment(ph.id);
                    }}
                    className="flex gap-1"
                  >
                    <input
                      type="text"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      placeholder="Comment…"
                      className="flex-1 rounded border border-[#334155] bg-[#0f172a] px-2 py-0.5 text-[9px] text-white outline-none"
                    />
                    <button type="submit" className="cursor-pointer rounded bg-[#c026d3] px-2 py-0.5 text-[9px] font-bold text-white">
                      Post
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 3. SNAPCHAT APP (Real Delhi & India Stories + Live Camera Snap + Filters!)
// ============================================================================

interface SnapchatAppProps {
  currentPlace: string;
  onCapturePhoto: () => string | null;
}

export const SnapchatApp: React.FC<SnapchatAppProps> = ({ currentPlace, onCapturePhoto }) => {
  const [stories, setStories] = useState<RealPhotoPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [viewing, setViewing] = useState<RealPhotoPost | null>(null);
  const [snapImg, setSnapImg] = useState<string | null>(null);
  const [filter, setFilter] = useState('sunset');
  const [caption, setCaption] = useState('');
  const [streak, setStreak] = useState(1);
  const [msg, setMsg] = useState<string | null>(null);

  const loadStories = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch('/api/social/photos?kind=snap&q=Connaught%20Place%20New%20Delhi');
      const d = (await r.json()) as { posts?: RealPhotoPost[] };
      if (r.ok && Array.isArray(d.posts)) setStories(d.posts);
    } catch {
      // Ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStories();
  }, [loadStories]);

  const postSnap = async () => {
    if (!snapImg) return;
    setMsg(null);
    const compressed = await compressPhotoForUpload(snapImg);
    try {
      const r = await fetch('/api/social/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          kind: 'snap',
          author: '@you',
          place: currentPlace || 'New Delhi',
          caption: caption.trim() || `Streak 🔥 from ${currentPlace || 'Delhi'}`,
          imageUrl: compressed,
          filter,
        }),
      });
      const d = (await r.json()) as { post?: RealPhotoPost; error?: string };
      if (!r.ok || !d.post) {
        setMsg(d.error || 'Could not post snap.');
        return;
      }
      setStories((prev) => [d.post!, ...prev]);
      setStreak((s) => s + 1);
      setSnapImg(null);
      setCaption('');
      setMsg('Posted to My Story!');
    } catch {
      setMsg('Network error posting snap.');
    }
  };

  return (
    <div className="flex flex-col gap-2" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#facc15]">👻 Snapchat</span>
        <span className="rounded bg-[#422006] px-2 py-0.5 font-mono text-[9px] font-bold tabular-nums text-[#facc15]">
          🔥 {streak} streak
        </span>
      </div>

      {viewing ? (
        <div className="relative overflow-hidden rounded-xl border-2 border-[#facc15] bg-black">
          <img
            src={viewing.imageUrl}
            alt={viewing.caption}
            className="h-64 w-full object-cover"
            style={{ filter: getFilterCss(viewing.filter) }}
          />
          <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-black/55 px-2.5 py-1.5 text-[10px]">
            <span className="font-bold text-white">{viewing.author} · {viewing.place}</span>
            <button
              type="button"
              onClick={() => setViewing(null)}
              className="cursor-pointer rounded bg-black/70 p-0.5 text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="absolute inset-x-0 bottom-5 bg-black/65 px-3 py-1.5 text-center text-[11px] font-medium text-white">
            {viewing.caption}
          </div>
        </div>
      ) : (
        <>
          <div className="flex gap-2 overflow-x-auto pb-1">
            {stories.slice(0, 8).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => setViewing(st)}
                className="flex w-14 shrink-0 cursor-pointer flex-col items-center gap-1"
              >
                <div className="h-12 w-12 overflow-hidden rounded-full border-2 border-[#facc15] p-0.5">
                  <img
                    src={st.imageUrl}
                    alt={st.author}
                    className="h-full w-full rounded-full object-cover"
                    style={{ filter: getFilterCss(st.filter) }}
                  />
                </div>
                <span className="w-full truncate text-center text-[8px] text-[#e2e8f0]">{st.author}</span>
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#facc15]/40 bg-[#1e293b] p-2">
            <div className="text-[10px] font-bold text-[#fde047]">Live Snap Camera</div>
            {snapImg ? (
              <div className="relative mt-1.5 overflow-hidden rounded-lg">
                <img
                  src={snapImg}
                  alt="Snap draft"
                  className="h-36 w-full object-cover"
                  style={{ filter: getFilterCss(filter) }}
                />
                {caption && (
                  <div className="absolute inset-x-0 bottom-3 bg-black/60 px-2 py-1 text-center text-[10px] text-white">
                    {caption}
                  </div>
                )}
              </div>
            ) : (
              <div className="mt-1.5 flex h-24 items-center justify-center rounded-lg bg-[#0f172a] text-[10px] text-[#94a3b8]">
                Capture your live 3D view as a Snap!
              </div>
            )}

            <div className="mt-1.5 flex gap-1 overflow-x-auto">
              {SNAP_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFilter(f.id)}
                  className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[8px] font-bold ${
                    filter === f.id ? 'bg-[#facc15] text-black' : 'bg-[#0f172a] text-[#cbd5e1]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Add snap caption…"
              className="mt-1.5 w-full rounded border border-[#334155] bg-[#0f172a] px-2 py-1 text-[10px] text-white outline-none"
            />
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const img = onCapturePhoto();
                  if (img) setSnapImg(img);
                }}
                className="cursor-pointer rounded-lg bg-[#334155] py-1.5 text-[10px] font-bold text-white"
              >
                Take Snap
              </button>
              <button
                type="button"
                disabled={!snapImg}
                onClick={() => void postSnap()}
                className="cursor-pointer rounded-lg bg-[#facc15] py-1.5 text-[10px] font-bold text-black disabled:opacity-40"
              >
                Send to Story
              </button>
            </div>
            {msg && <div className="mt-1 text-center text-[9px] text-[#4ade80]">{msg}</div>}
          </div>

          {loading && <div className="text-center text-[9px] text-[#94a3b8]">Refreshing Delhi stories…</div>}
        </>
      )}
    </div>
  );
};

// ============================================================================
// 4. PLAY STORE APP (Download, Install, Open & Uninstall real apps!)
// ============================================================================

interface PlayStoreAppProps {
  installed: string[];
  hindi: boolean;
  onInstall: (appId: string) => void;
  onUninstall: (appId: string) => void;
  onOpenApp: (appId: string) => void;
}

export const PlayStoreApp: React.FC<PlayStoreAppProps> = ({
  installed,
  hindi,
  onInstall,
  onUninstall,
  onOpenApp,
}) => {
  const [search, setSearch] = useState('');
  const [cat, setCat] = useState('All');
  const [downloading, setDownloading] = useState<Record<string, number>>({});

  const startDownload = (appId: string) => {
    if (downloading[appId] !== undefined) return;
    setDownloading((d) => ({ ...d, [appId]: 12 }));
    let pct = 12;
    const timer = window.setInterval(() => {
      pct += 22 + Math.round(Math.random() * 14);
      if (pct >= 100) {
        window.clearInterval(timer);
        setDownloading((d) => {
          const next = { ...d };
          delete next[appId];
          return next;
        });
        onInstall(appId);
      } else {
        setDownloading((d) => ({ ...d, [appId]: pct }));
      }
    }, 220);
  };

  const list = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PLAY_STORE_CATALOG.filter((a) => {
      if (cat !== 'All' && a.category !== cat) return false;
      if (!q) return true;
      return a.name.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || a.category.toLowerCase().includes(q);
    });
  }, [search, cat]);

  return (
    <div className="flex flex-col gap-2" onKeyDown={(e) => e.stopPropagation()}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#4ade80]">▶ Play Store</span>
        <span className="font-mono text-[9px] tabular-nums text-[#94a3b8]">{installed.length} installed</span>
      </div>

      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search Delhi apps, social, news…"
        className="w-full rounded-full border border-[#334155] bg-[#1e293b] px-3 py-1.5 text-[10px] text-white outline-none focus:border-[#4ade80]"
      />

      <div className="flex gap-1 overflow-x-auto pb-1">
        {['All', 'Social', 'Delhi', 'Media', 'Info', 'Travel'].map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`shrink-0 cursor-pointer rounded-md px-2 py-0.5 text-[9px] font-semibold ${
              cat === c ? 'bg-[#16a34a] text-white' : 'bg-[#1e293b] text-[#cbd5e1]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-1.5">
        {list.map((app) => {
          const isInst = installed.includes(app.id);
          const prog = downloading[app.id];
          return (
            <div key={app.id} className="flex items-center gap-2 rounded-xl border border-[#334155] bg-[#1e293b] p-2">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white"
                style={{ backgroundColor: app.bg }}
              >
                {app.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[10px] font-bold text-white">
                  {hindi ? app.hindiName : app.name}
                </div>
                <div className="truncate text-[8px] text-[#94a3b8]">{app.desc}</div>
                <div className="mt-0.5 flex items-center gap-2 text-[8px] text-[#cbd5e1]">
                  <span className="flex items-center gap-0.5 text-[#fbbf24]">
                    <Star className="h-2 w-2 fill-current" /> {app.rating}
                  </span>
                  <span>{app.sizeMb}</span>
                  <span>{app.category}</span>
                </div>
                {prog !== undefined && (
                  <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#0f172a]">
                    <div className="h-full bg-[#4ade80]" style={{ width: `${prog}%` }} />
                  </div>
                )}
              </div>
              <div className="flex shrink-0 flex-col gap-1">
                {isInst ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onOpenApp(app.id)}
                      className="flex cursor-pointer items-center justify-center gap-0.5 rounded-lg bg-[#16a34a] px-2 py-1 text-[9px] font-bold text-white"
                    >
                      <Check className="h-2.5 w-2.5" /> Open
                    </button>
                    {!app.core && (
                      <button
                        type="button"
                        onClick={() => onUninstall(app.id)}
                        className="flex cursor-pointer items-center justify-center rounded bg-[#334155] p-0.5 text-[#94a3b8] hover:text-rose-300"
                        title="Uninstall"
                      >
                        <Trash2 className="h-2.5 w-2.5" />
                      </button>
                    )}
                  </>
                ) : prog !== undefined ? (
                  <span className="font-mono text-[9px] font-bold tabular-nums text-[#4ade80]">{prog}%</span>
                ) : (
                  <button
                    type="button"
                    onClick={() => startDownload(app.id)}
                    className="flex cursor-pointer items-center gap-0.5 rounded-lg bg-[#0284c7] px-2.5 py-1 text-[9px] font-bold text-white hover:bg-[#0369a1]"
                  >
                    <Download className="h-2.5 w-2.5" /> Get
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 5. DELHI METRO ROUTE PLANNER
// ============================================================================

const METRO_STATIONS: Array<{ name: string; line: string; color: string; idx: number }> = [
  { name: 'Kashmere Gate', line: 'Yellow / Red / Violet', color: '#facc15', idx: 0 },
  { name: 'Chandni Chowk', line: 'Yellow', color: '#facc15', idx: 1 },
  { name: 'New Delhi', line: 'Yellow / Airport Express', color: '#f97316', idx: 2 },
  { name: 'Rajiv Chowk (CP)', line: 'Yellow / Blue', color: '#38bdf8', idx: 3 },
  { name: 'Central Secretariat', line: 'Yellow / Violet', color: '#a855f7', idx: 4 },
  { name: 'AIIMS', line: 'Yellow', color: '#facc15', idx: 5 },
  { name: 'Hauz Khas', line: 'Yellow / Magenta', color: '#ec4899', idx: 6 },
  { name: 'Qutub Minar', line: 'Yellow', color: '#facc15', idx: 7 },
  { name: 'Millennium City Gurugram', line: 'Yellow', color: '#facc15', idx: 9 },
  { name: 'IGI Airport T3', line: 'Airport Express', color: '#f97316', idx: 5 },
  { name: 'Noida Sector 18', line: 'Blue', color: '#38bdf8', idx: 8 },
];

export const DelhiMetroApp: React.FC = () => {
  const [fromIdx, setFromIdx] = useState(2);
  const [toIdx, setToIdx] = useState(6);
  const a = METRO_STATIONS[fromIdx];
  const b = METRO_STATIONS[toIdx];
  const stops = Math.max(1, Math.abs(a.idx - b.idx) + (a.line === b.line ? 0 : 1));
  const fare = Math.min(60, 10 + stops * 6);
  const mins = 4 + stops * 3;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="text-xs font-bold text-[#60a5fa]">🚇 Delhi Metro (DMRC)</div>
      <div className="space-y-1.5 rounded-xl border border-[#334155] bg-[#1e293b] p-2.5">
        <label className="block text-[9px] text-[#94a3b8]">From Station</label>
        <select
          value={fromIdx}
          onChange={(e) => setFromIdx(Number(e.target.value))}
          className="w-full rounded bg-[#0f172a] px-2 py-1 text-[10px] text-white"
        >
          {METRO_STATIONS.map((s, i) => (
            <option key={s.name} value={i}>{s.name} ({s.line})</option>
          ))}
        </select>
        <label className="block text-[9px] text-[#94a3b8]">To Station</label>
        <select
          value={toIdx}
          onChange={(e) => setToIdx(Number(e.target.value))}
          className="w-full rounded bg-[#0f172a] px-2 py-1 text-[10px] text-white"
        >
          {METRO_STATIONS.map((s, i) => (
            <option key={s.name} value={i}>{s.name} ({s.line})</option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-3 gap-1.5 text-center">
        <div className="rounded-lg bg-[#1e293b] p-2">
          <div className="font-mono text-sm font-bold tabular-nums text-[#4ade80]">₹{fare}</div>
          <div className="text-[8px] text-[#94a3b8]">Fare</div>
        </div>
        <div className="rounded-lg bg-[#1e293b] p-2">
          <div className="font-mono text-sm font-bold tabular-nums text-[#38bdf8]">{mins}m</div>
          <div className="text-[8px] text-[#94a3b8]">Time</div>
        </div>
        <div className="rounded-lg bg-[#1e293b] p-2">
          <div className="font-mono text-sm font-bold tabular-nums text-[#facc15]">{stops}</div>
          <div className="text-[8px] text-[#94a3b8]">Stops</div>
        </div>
      </div>
      <div className="rounded-lg border border-[#334155] bg-[#1e293b] p-2 text-[9px] text-[#cbd5e1]">
        Board at <b className="text-white">{a.name}</b> → Ride {b.name} corridor. First train 05:30 AM · Last 11:30 PM.
      </div>
    </div>
  );
};

// ============================================================================
// 6. ZOMATO DELHI (Real iconic eateries + live Bank payment!)
// ============================================================================

const DELHI_FOOD = [
  { name: "Karim's Mutton Nihari", spot: 'Jama Masjid, Old Delhi', price: 380, rating: '4.7' },
  { name: 'Paranthe Wali Gali Thali', spot: 'Chandni Chowk', price: 220, rating: '4.6' },
  { name: 'Chole Bhature Plate', spot: 'Karol Bagh', price: 140, rating: '4.8' },
  { name: 'Saravana Masala Dosa', spot: 'Connaught Place', price: 210, rating: '4.5' },
  { name: 'Dolma Aunty Momos', spot: 'Lajpat Nagar', price: 110, rating: '4.6' },
  { name: 'Hauz Khas Cold Coffee', spot: 'Hauz Khas Village', price: 190, rating: '4.4' },
];

export const ZomatoDelhiApp: React.FC<{ onOrder: (amount: number, label: string) => void }> = ({ onOrder }) => {
  const [ordered, setOrdered] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold text-[#fb7185]">🍛 Zomato · Delhi</div>
      {ordered && (
        <div className="rounded-lg border border-[#4ade80]/50 bg-[#14532d]/60 px-2.5 py-1.5 text-[10px] text-[#dcfce7]">
          Order placed: {ordered}! Rider arriving shortly.
        </div>
      )}
      {DELHI_FOOD.map((item) => (
        <div key={item.name} className="flex items-center justify-between rounded-xl border border-[#334155] bg-[#1e293b] p-2">
          <div className="min-w-0 pr-2">
            <div className="truncate text-[10px] font-bold text-white">{item.name}</div>
            <div className="truncate text-[8px] text-[#94a3b8]">{item.spot} · ★ {item.rating}</div>
          </div>
          <button
            type="button"
            onClick={() => {
              onOrder(item.price, `Zomato: ${item.name}`);
              setOrdered(item.name);
            }}
            className="shrink-0 cursor-pointer rounded-lg bg-[#e11d48] px-2.5 py-1 font-mono text-[9px] font-bold tabular-nums text-white"
          >
            ₹{item.price}
          </button>
        </div>
      ))}
    </div>
  );
};

// ============================================================================
// 7. INDIA NEWS (Real Google News RSS Delhi & India!)
// ============================================================================

export const IndiaNewsApp: React.FC = () => {
  const [articles, setArticles] = useState<Array<{ title: string; link: string; source: string; published: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [topic, setTopic] = useState('Delhi India');

  const load = useCallback(async (q: string) => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetch(`/api/social/news?q=${encodeURIComponent(q)}`);
      const d = (await r.json()) as { articles?: typeof articles; error?: string };
      if (!r.ok) {
        setError(d.error || 'News unavailable.');
        return;
      }
      setArticles(d.articles || []);
    } catch {
      setError('Network error loading news.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(topic);
  }, [topic, load]);

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold text-[#e2e8f0]">📰 Live India &amp; Delhi News</div>
      <div className="flex gap-1">
        {['Delhi India', 'Kashmir', 'Cricket India', 'Tech India'].map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTopic(t)}
            className={`shrink-0 cursor-pointer rounded px-2 py-0.5 text-[8px] font-bold ${
              topic === t ? 'bg-[#38bdf8] text-[#082f49]' : 'bg-[#1e293b] text-[#cbd5e1]'
            }`}
          >
            {t.split(' ')[0]}
          </button>
        ))}
      </div>
      {loading && <div className="py-4 text-center text-[10px] text-[#94a3b8]">Fetching live headlines…</div>}
      {error && <div className="rounded bg-rose-950/60 p-2 text-[10px] text-rose-200">{error}</div>}
      {articles.map((a, i) => (
        <a
          key={i}
          href={a.link}
          target="_blank"
          rel="noreferrer"
          className="block rounded-xl border border-[#334155] bg-[#1e293b] p-2 hover:border-[#38bdf8]"
        >
          <div className="text-[10px] font-semibold leading-snug text-white">{a.title}</div>
          <div className="mt-1 flex items-center justify-between text-[8px] text-[#94a3b8]">
            <span className="truncate text-[#38bdf8]">{a.source}</span>
            <span>{a.published}</span>
          </div>
        </a>
      ))}
    </div>
  );
};

// ============================================================================
// 8. WEATHER PRO (Real Open-Meteo API across 8 Indian Cities!)
// ============================================================================

export const WeatherProApp: React.FC = () => {
  const [cities, setCities] = useState<Array<{ city: string; tempC: number | null; humidity: number | null; windKmh: number | null; condition: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const r = await fetch('/api/social/weather');
        const d = (await r.json()) as { cities?: typeof cities; error?: string };
        if (!r.ok) {
          setError(d.error || 'Weather unavailable.');
          return;
        }
        setCities(d.cities || []);
      } catch {
        setError('Network error loading weather.');
      }
    })();
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <div className="text-xs font-bold text-[#38bdf8]">⛅ Live India Weather</div>
      {error && <div className="rounded bg-rose-950/60 p-2 text-[10px] text-rose-200">{error}</div>}
      <div className="grid grid-cols-2 gap-1.5">
        {cities.map((c) => (
          <div key={c.city} className="rounded-xl border border-[#334155] bg-[#1e293b] p-2">
            <div className="truncate text-[10px] font-bold text-white">{c.city}</div>
            <div className="mt-0.5 font-mono text-lg font-bold tabular-nums text-[#fbbf24]">
              {c.tempC !== null ? `${c.tempC}°C` : '—'}
            </div>
            <div className="truncate text-[8px] text-[#7dd3fc]">{c.condition}</div>
            <div className="mt-0.5 text-[8px] text-[#94a3b8]">
              {c.humidity ?? '—'}% RH · {c.windKmh ?? '—'} km/h
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ============================================================================
// 9. WHATSAPP (Real AI-powered chat with Delhi friends!)
// ============================================================================

const WA_CONTACTS = [
  { name: 'Rohan Sharma', role: 'Connaught Place Student', stateName: 'Delhi', districtName: 'New Delhi', language: 'Hindi / English', food: 'Chole Bhature' },
  { name: 'Meera Nair', role: 'Travel Photographer', stateName: 'Delhi', districtName: 'Hauz Khas', language: 'Hindi / English', food: 'South Indian Dosa' },
  { name: 'Arjun Verma', role: 'Metro Commuter', stateName: 'Delhi', districtName: 'Chandni Chowk', language: 'Hindi', food: 'Paranthe' },
];

export const WhatsAppApp: React.FC = () => {
  const [contactIdx, setContactIdx] = useState(0);
  const [historyMap, setHistoryMap] = useState<Record<number, Array<{ role: 'user' | 'assistant'; text: string }>>>({});
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const c = WA_CONTACTS[contactIdx];
  const msgs = historyMap[contactIdx] ?? [
    { role: 'assistant' as const, text: `Hey! I'm in ${c.districtName}, Delhi. Want to catch up?` },
  ];

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setError(null);
    const next = [...msgs, { role: 'user' as const, text }];
    setHistoryMap((m) => ({ ...m, [contactIdx]: next }));
    setInput('');
    setLoading(true);
    try {
      const r = await fetch('/api/chat/npc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          npcName: c.name,
          role: c.role,
          stateName: c.stateName,
          districtName: c.districtName,
          language: c.language,
          famousFood: c.food,
          fruits: 'Mango, Jamun, Guava',
          climateLabel: 'Sunny',
          message: text,
          history: msgs.slice(-6),
        }),
      });
      const d = (await r.json()) as { reply?: string; error?: string };
      if (!r.ok || !d.reply) {
        setError(d.error || 'Could not send message.');
        return;
      }
      setHistoryMap((m) => ({ ...m, [contactIdx]: [...next, { role: 'assistant', text: d.reply! }] }));
    } catch {
      setError('Network error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-full flex-col gap-2" onKeyDown={(e) => e.stopPropagation()}>
      <div className="text-xs font-bold text-[#4ade80]">💬 WhatsApp</div>
      <div className="flex gap-1 overflow-x-auto pb-0.5">
        {WA_CONTACTS.map((ct, i) => (
          <button
            key={ct.name}
            type="button"
            onClick={() => setContactIdx(i)}
            className={`shrink-0 cursor-pointer rounded-full px-2 py-0.5 text-[9px] font-semibold ${
              i === contactIdx ? 'bg-[#16a34a] text-white' : 'bg-[#1e293b] text-[#cbd5e1]'
            }`}
          >
            {ct.name.split(' ')[0]}
          </button>
        ))}
      </div>
      <div className="flex-1 space-y-1.5 overflow-y-auto text-[10px]">
        {msgs.map((m, i) => (
          <div
            key={i}
            className={`rounded-xl px-2.5 py-1.5 ${
              m.role === 'user' ? 'ml-6 bg-[#15803d] text-white' : 'mr-6 bg-[#1e293b] text-[#e2e8f0]'
            }`}
          >
            {m.text}
          </div>
        ))}
        {loading && <div className="text-[9px] text-[#94a3b8]">{c.name.split(' ')[0]} typing…</div>}
        {error && <div className="rounded bg-rose-950/60 p-1.5 text-[9px] text-rose-200">{error}</div>}
      </div>
      <form onSubmit={(e) => void send(e)} className="flex gap-1">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={`Message ${c.name.split(' ')[0]}…`}
          className="flex-1 rounded-full border border-[#334155] bg-[#1e293b] px-3 py-1 text-[10px] text-white outline-none"
        />
        <button type="submit" disabled={loading} className="cursor-pointer rounded-full bg-[#16a34a] px-2.5 text-white">
          <Send className="h-3 w-3" />
        </button>
      </form>
    </div>
  );
};

// ============================================================================
// 10. WIKIPEDIA LIVE SEARCH
// ============================================================================

export const WikipediaApp: React.FC = () => {
  const [q, setQ] = useState('New Delhi');
  const [input, setInput] = useState('');
  const [article, setArticle] = useState<{ title: string; description: string; extract: string; thumbUrl: string | null; pageUrl: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (topic: string) => {
    setError(null);
    try {
      const r = await fetch(`/api/social/wiki?q=${encodeURIComponent(topic)}`);
      const d = (await r.json()) as typeof article & { error?: string };
      if (!r.ok) {
        setError(d.error || 'Article not found.');
        setArticle(null);
        return;
      }
      setArticle(d);
    } catch {
      setError('Network error.');
    }
  }, []);

  useEffect(() => {
    void load(q);
  }, [q, load]);

  return (
    <div className="flex flex-col gap-2" onKeyDown={(e) => e.stopPropagation()}>
      <div className="text-xs font-bold text-white">W Wikipedia</div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (input.trim()) setQ(input.trim());
        }}
        className="flex gap-1"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Search India, Delhi, history…"
          className="flex-1 rounded-lg border border-[#334155] bg-[#1e293b] px-2.5 py-1 text-[10px] text-white outline-none"
        />
        <button type="submit" className="cursor-pointer rounded-lg bg-[#334155] px-2 text-white">
          <Search className="h-3 w-3" />
        </button>
      </form>
      {error && <div className="rounded bg-rose-950/60 p-2 text-[10px] text-rose-200">{error}</div>}
      {article && (
        <div className="space-y-1.5 rounded-xl border border-[#334155] bg-[#1e293b] p-2.5">
          {article.thumbUrl && <img src={article.thumbUrl} alt={article.title} className="h-28 w-full rounded-lg object-cover" />}
          <div className="text-xs font-bold text-white">{article.title}</div>
          {article.description && <div className="text-[9px] text-[#38bdf8]">{article.description}</div>}
          <div className="text-[10px] leading-relaxed text-[#cbd5e1]">{article.extract}</div>
          {article.pageUrl && (
            <a href={article.pageUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[9px] font-semibold text-[#60a5fa]">
              Read full article <ExternalLink className="h-2.5 w-2.5" />
            </a>
          )}
        </div>
      )}
    </div>
  );
};
