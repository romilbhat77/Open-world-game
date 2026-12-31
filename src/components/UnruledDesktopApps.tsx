import React, { useCallback, useEffect, useState } from 'react';
import { HomeState } from '../game/homeState';

export type UnruledAppId = 'vibetube' | 'snapvalley' | 'pulseline' | 'chaiboard' | 'codeforge';

interface AppConfig {
  id: UnruledAppId;
  name: string;
  tagline: string;
  realUrl: string;
  realLabel: string;
  accent: string;
  defaultQuery: string;
}

export const UNRULED_APP_LIST: AppConfig[] = [
  { id: 'vibetube', name: 'VibeTube', tagline: 'Live real YouTube search & player', realUrl: 'https://www.youtube.com', realLabel: 'YouTube', accent: '#ef4444', defaultQuery: 'Kashmir Dal Lake 4k' },
  { id: 'snapvalley', name: 'SnapValley', tagline: 'Real Wikimedia Commons photographs', realUrl: 'https://www.instagram.com', realLabel: 'Instagram', accent: '#ec4899', defaultQuery: 'Dal Lake Srinagar' },
  { id: 'pulseline', name: 'PulseLine', tagline: 'Live public microblog & news wire', realUrl: 'https://x.com', realLabel: 'X / Twitter', accent: '#38bdf8', defaultQuery: 'India' },
  { id: 'chaiboard', name: 'ChaiBoard', tagline: 'Live Reddit community threads', realUrl: 'https://www.reddit.com', realLabel: 'Reddit', accent: '#f97316', defaultQuery: 'india' },
  { id: 'codeforge', name: 'CodeForge', tagline: 'Live GitHub trending repositories', realUrl: 'https://github.com', realLabel: 'GitHub', accent: '#a855f7', defaultQuery: 'threejs typescript' },
];

const APPS_MAP: Record<UnruledAppId, AppConfig> = UNRULED_APP_LIST.reduce(
  (acc, item) => ({ ...acc, [item.id]: item }),
  {} as Record<UnruledAppId, AppConfig>,
);

export const UnruledAppGlyph: React.FC<{ appId: UnruledAppId; size?: 'sm' | 'md' | 'lg' }> = ({ appId, size = 'md' }) => {
  const dim = size === 'sm' ? 'w-7 h-7 text-[11px]' : size === 'lg' ? 'w-12 h-12 text-lg' : 'w-9 h-9 text-sm';
  const app = APPS_MAP[appId];
  const label = appId === 'vibetube' ? 'VT' : appId === 'snapvalley' ? 'SV' : appId === 'pulseline' ? 'PL' : appId === 'chaiboard' ? 'CB' : 'CF';
  return (
    <div
      className={`${dim} rounded-lg flex items-center justify-center font-black tracking-tight text-white shadow-inner shrink-0 border border-white/20`}
      style={{ backgroundColor: app.accent }}
    >
      {label}
    </div>
  );
};

interface UnifiedLiveItem {
  id: string;
  title: string;
  author: string;
  meta: string;
  body: string;
  imageUrl?: string | null;
  videoId?: string;
  url: string;
  likes: number;
  liked: boolean;
  comments: Array<{ id: string; author: string; text: string }>;
}

interface UnruledAppViewProps {
  appId: UnruledAppId;
  homeState: HomeState;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  compact?: boolean;
}

export const UnruledAppView: React.FC<UnruledAppViewProps> = ({
  appId,
  compact = false,
}) => {
  const app = APPS_MAP[appId];
  const [query, setQuery] = useState(app.defaultQuery);
  const [draftQ, setDraftQ] = useState(app.defaultQuery);
  const [items, setItems] = useState<UnifiedLiveItem[]>([]);
  const [playingVideoId, setPlayingVideoId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sourceBadge, setSourceBadge] = useState('Live');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commentDraft, setCommentDraft] = useState('');

  const prevAppIdRef = React.useRef(appId);

  useEffect(() => {
    setQuery(app.defaultQuery);
    setDraftQ(app.defaultQuery);
    setPlayingVideoId(null);
  }, [app.defaultQuery, appId]);

  const fetchFeed = useCallback(async (id: UnruledAppId, q: string) => {
    setLoading(true);
    setError(null);
    try {
      if (id === 'vibetube') {
        const r = await fetch(`/api/social/youtube?q=${encodeURIComponent(q)}`);
        const d = (await r.json().catch(() => ({}))) as {
          videos?: Array<{ id: string; videoId: string; title: string; channel: string; views: string; duration: string; thumbUrl: string; likes: number; liked: boolean; comments: Array<{ id: string; author: string; text: string }> }>;
          error?: string;
        };
        if (!r.ok || !Array.isArray(d.videos)) throw new Error(d.error || 'Could not load YouTube.');
        setSourceBadge('YouTube Live');
        setItems(
          d.videos.map((v) => ({
            id: v.id,
            title: v.title,
            author: v.channel,
            meta: `${v.duration} ${v.views ? `· ${v.views}` : ''}`.trim(),
            body: 'Tap Watch to stream directly inside Unruled via youtube-nocookie.com.',
            imageUrl: v.thumbUrl,
            videoId: v.videoId,
            url: `https://www.youtube.com/watch?v=${v.videoId}`,
            likes: v.likes ?? 0,
            liked: Boolean(v.liked),
            comments: v.comments ?? [],
          })),
        );
      } else if (id === 'snapvalley') {
        const r = await fetch(`/api/social/photos?kind=insta&q=${encodeURIComponent(q)}`);
        const d = (await r.json().catch(() => ({}))) as {
          posts?: Array<{ id: string; author: string; place: string; caption: string; imageUrl: string; likes: number; liked: boolean; comments: Array<{ id: string; author: string; text: string }> }>;
          error?: string;
        };
        if (!r.ok || !Array.isArray(d.posts)) throw new Error(d.error || 'Could not load live photos.');
        setSourceBadge('Wikimedia Live');
        setItems(
          d.posts.map((p) => ({
            id: p.id,
            title: p.caption,
            author: p.author,
            meta: p.place,
            body: '',
            imageUrl: p.imageUrl,
            url: p.imageUrl,
            likes: p.likes ?? 0,
            liked: Boolean(p.liked),
            comments: p.comments ?? [],
          })),
        );
      } else if (id === 'pulseline') {
        const r = await fetch(`/api/social/pulse?q=${encodeURIComponent(q)}`);
        const d = (await r.json().catch(() => ({}))) as {
          source?: string;
          posts?: Array<{ id: string; author: string; handle: string; text: string; timeLabel: string; baseLikes: number; likes: number; liked: boolean; url: string; comments: Array<{ id: string; author: string; text: string }> }>;
          error?: string;
        };
        if (!r.ok || !Array.isArray(d.posts)) throw new Error(d.error || 'Could not load live dispatches.');
        setSourceBadge(d.source || 'Live Wire');
        setItems(
          d.posts.map((p) => ({
            id: p.id,
            title: p.author,
            author: p.handle,
            meta: p.timeLabel,
            body: p.text,
            url: p.url,
            likes: (p.baseLikes ?? 0) + (p.likes ?? 0),
            liked: Boolean(p.liked),
            comments: p.comments ?? [],
          })),
        );
      } else if (id === 'chaiboard') {
        const sub = /^[a-zA-Z0-9_]{2,28}$/.test(q.trim()) ? q.trim() : 'india';
        const r = await fetch(`/api/social/reddit?sub=${encodeURIComponent(sub)}`);
        const d = (await r.json().catch(() => ({}))) as {
          source?: string;
          posts?: Array<{ id: string; title: string; author: string; subreddit: string; body: string; upvotes: number; commentCount: number; timeLabel: string; thumbUrl?: string | null; permalink: string; likes: number; liked: boolean; comments: Array<{ id: string; author: string; text: string }> }>;
          error?: string;
        };
        if (!r.ok || !Array.isArray(d.posts)) throw new Error(d.error || 'Could not load live community posts.');
        setSourceBadge(d.source || `c/${sub} Live`);
        setItems(
          d.posts.map((p) => ({
            id: p.id,
            title: p.title,
            author: p.author,
            meta: `${p.subreddit} · ↑ ${p.upvotes} · ${p.timeLabel}`,
            body: p.body,
            imageUrl: p.thumbUrl,
            url: p.permalink,
            likes: p.likes ?? 0,
            liked: Boolean(p.liked),
            comments: p.comments ?? [],
          })),
        );
      } else {
        const r = await fetch(`/api/social/github?q=${encodeURIComponent(q)}`);
        const d = (await r.json().catch(() => ({}))) as {
          repos?: Array<{ id: string; name: string; author: string; description: string; stars: number; forks: number; language: string; url: string; likes: number; liked: boolean; comments: Array<{ id: string; author: string; text: string }> }>;
          error?: string;
        };
        if (!r.ok || !Array.isArray(d.repos)) throw new Error(d.error || 'Could not load GitHub repositories.');
        setSourceBadge('GitHub Live');
        setItems(
          d.repos.map((rp) => ({
            id: rp.id,
            title: rp.name,
            author: rp.author,
            meta: `${rp.language} · ★ ${rp.stars.toLocaleString()} · Forks ${rp.forks.toLocaleString()}`,
            body: rp.description,
            url: rp.url,
            likes: rp.likes ?? 0,
            liked: Boolean(rp.liked),
            comments: rp.comments ?? [],
          })),
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load live real-world content.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (prevAppIdRef.current !== appId) {
      prevAppIdRef.current = appId;
      if (query !== app.defaultQuery) return;
    }
    void fetchFeed(appId, query);
  }, [app.defaultQuery, appId, fetchFeed, query]);

  const handleLike = async (item: UnifiedLiveItem) => {
    const r = await fetch('/api/social/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: item.id, action: 'like' }),
    }).catch(() => null);
    if (!r || !r.ok) return;
    const d = (await r.json()) as { likes: number; liked: boolean };
    setItems((prev) => prev.map((it) => (it.id === item.id ? { ...it, likes: d.likes, liked: d.liked } : it)));
  };

  const handleComment = async (itemId: string) => {
    const text = commentDraft.trim();
    if (!text) return;
    const r = await fetch('/api/social/interact', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId, action: 'comment', text, author: '@you' }),
    }).catch(() => null);
    if (!r || !r.ok) return;
    const d = (await r.json()) as { comments: Array<{ id: string; author: string; text: string }> };
    setItems((prev) => prev.map((it) => (it.id === itemId ? { ...it, comments: d.comments } : it)));
    setCommentDraft('');
  };

  return (
    <div className="flex flex-col h-full bg-slate-950 text-slate-100 select-text">
      {/* Header */}
      <div className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 ${compact ? 'px-2.5 py-2' : 'px-4 py-3'}`}>
        <div className="flex items-center gap-2.5 min-w-0">
          <UnruledAppGlyph appId={appId} size={compact ? 'sm' : 'md'} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-sm text-white truncate">{app.name}</span>
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-300 shrink-0">{sourceBadge}</span>
            </div>
            {!compact && <div className="text-[11px] text-slate-400 truncate">{app.tagline}</div>}
          </div>
        </div>
        <a
          href={app.realUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 hover:bg-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-100 shrink-0"
        >
          Open {app.realLabel} ↗
        </a>
      </div>

      {/* Live Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (draftQ.trim()) setQuery(draftQ.trim());
        }}
        className={`flex items-center gap-1.5 border-b border-slate-800 bg-slate-950 ${compact ? 'px-2.5 py-2' : 'px-4 py-2.5'}`}
      >
        <input
          type="text"
          value={draftQ}
          onChange={(e) => setDraftQ(e.target.value)}
          placeholder={appId === 'chaiboard' ? 'Subreddit (e.g. india, Kashmiri, gaming)…' : `Search live ${app.realLabel}…`}
          className="min-w-0 flex-1 rounded-md bg-slate-900 border border-slate-700 focus:border-sky-400 focus:outline-none px-2.5 py-1.5 text-xs text-slate-100"
        />
        <button type="submit" className="shrink-0 cursor-pointer rounded-md px-3 py-1.5 text-xs font-bold text-white" style={{ backgroundColor: app.accent }}>
          Search
        </button>
      </form>

      {/* Live Feed Body */}
      <div className={`flex-1 overflow-y-auto space-y-3 ${compact ? 'p-2.5' : 'p-4'}`}>
        {playingVideoId && (
          <div className="overflow-hidden rounded-lg border border-red-500/60 bg-black">
            <iframe
              key={playingVideoId}
              src={`https://www.youtube-nocookie.com/embed/${playingVideoId}?rel=0`}
              title="YouTube Live Player"
              className="aspect-video w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
            <button
              type="button"
              onClick={() => setPlayingVideoId(null)}
              className="w-full cursor-pointer bg-slate-900 py-1 text-[11px] font-bold text-slate-300 hover:text-white"
            >
              Close Player
            </button>
          </div>
        )}

        {loading && <div className="py-8 text-center text-xs text-slate-400">Fetching live real-world content…</div>}
        {error && <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">{error}</div>}

        {!loading && !error && items.map((item) => {
          const isExpanded = expandedId === item.id;
          return (
            <article key={item.id} className="rounded-lg border border-slate-800 bg-slate-900 overflow-hidden">
              {item.imageUrl && (
                <div
                  className="relative cursor-pointer bg-black"
                  onClick={() => {
                    if (item.videoId) setPlayingVideoId(item.videoId);
                  }}
                >
                  <img src={item.imageUrl} alt={item.title} className={`${compact ? 'h-28' : 'h-40'} w-full object-cover`} loading="lazy" />
                  {item.videoId && (
                    <span className="absolute right-2 bottom-2 rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      ▶ Watch
                    </span>
                  )}
                </div>
              )}

              <div className={compact ? 'p-2.5' : 'p-3.5'}>
                <h3 className={`${compact ? 'text-xs' : 'text-sm'} font-bold text-white leading-snug`}>{item.title}</h3>
                <div className="mt-0.5 text-[10px] text-sky-300">{item.author} {item.meta ? `· ${item.meta}` : ''}</div>
                {item.body && <p className="mt-1.5 text-xs text-slate-300 leading-relaxed line-clamp-3">{item.body}</p>}

                <div className="mt-2.5 pt-2 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => void handleLike(item)}
                      className={`cursor-pointer rounded-md px-2 py-1 text-[10px] font-semibold border tabular-nums ${
                        item.liked ? 'border-rose-500 bg-rose-500/20 text-rose-200' : 'border-slate-700 bg-slate-800 text-slate-200'
                      }`}
                    >
                      {item.liked ? '♥' : '♡'} {item.likes}
                    </button>
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-2 py-1 text-[10px] font-semibold text-slate-200 tabular-nums"
                    >
                      Comments {item.comments.length}
                    </button>
                  </div>
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="text-[10px] font-bold text-sky-400 hover:underline">
                    Source ↗
                  </a>
                </div>

                {isExpanded && (
                  <div className="mt-2 rounded border border-slate-800 bg-slate-950 p-2 space-y-1.5">
                    {item.comments.map((c) => (
                      <div key={c.id} className="text-[10px]">
                        <span className="font-bold text-amber-300 mr-1.5">{c.author}</span>
                        <span className="text-slate-200">{c.text}</span>
                      </div>
                    ))}
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleComment(item.id);
                      }}
                      className="flex gap-1.5 pt-1"
                    >
                      <input
                        type="text"
                        value={commentDraft}
                        onChange={(e) => setCommentDraft(e.target.value)}
                        placeholder="Add comment…"
                        className="min-w-0 flex-1 rounded bg-slate-900 border border-slate-700 px-2 py-1 text-[10px] text-white"
                      />
                      <button type="submit" className="cursor-pointer rounded px-2.5 py-1 text-[10px] font-bold text-white" style={{ backgroundColor: app.accent }}>
                        Post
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
