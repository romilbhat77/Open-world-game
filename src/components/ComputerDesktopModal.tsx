import React, { useEffect, useRef, useState } from 'react';
import {
  DesktopWallpaperId,
  FURNITURE_THEME_PALETTES,
  HomeFurnitureTheme,
  HomeState,
  WALLPAPER_STYLES,
} from '../game/homeState';
import { ActiveOsMode } from '../game/types';
import { UNRULED_APP_LIST, UnruledAppGlyph, UnruledAppId, UnruledAppView } from './UnruledDesktopApps';

type DesktopWindowId =
  | UnruledAppId
  | 'home_settings'
  | 'browser'
  | 'notes'
  | 'files'
  | 'calculator'
  | 'paint'
  | 'mail'
  | 'messages'
  | 'music_app';

interface OpenWindowState {
  id: DesktopWindowId;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

interface ComputerDesktopModalProps {
  open: boolean;
  osMode?: ActiveOsMode;
  homeState: HomeState;
  gameDay?: number;
  seasonLabel?: string;
  onSetGameDay?: (day: number) => void;
  onClose: () => void;
  onUpdateHomeState: (patch: Partial<HomeState>) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
}

const NOTES_STORAGE_KEY = 'unruled_os_notes_v1';

const WINDOW_TITLES_MAC: Record<DesktopWindowId, string> = {
  vibetube: 'VibeTube',
  snapvalley: 'Photos (Live)',
  pulseline: 'PulseLine',
  chaiboard: 'ChaiBoard',
  codeforge: 'CodeForge',
  home_settings: 'System Settings',
  browser: 'Safari',
  notes: 'Notes',
  files: 'Finder',
  calculator: 'Calculator',
  paint: 'Freeform Sketch',
  mail: 'Mail',
  messages: 'Messages',
  music_app: 'Music',
};

const WINDOW_TITLES_WIN: Record<DesktopWindowId, string> = {
  vibetube: 'VibeTube (YouTube)',
  snapvalley: 'SnapValley Photos',
  pulseline: 'PulseLine News',
  chaiboard: 'ChaiBoard Community',
  codeforge: 'CodeForge GitHub',
  home_settings: 'Settings',
  browser: 'Edge Browser',
  notes: 'Notepad',
  files: 'File Explorer',
  calculator: 'Calculator',
  paint: 'Paint',
  mail: 'Outlook Mail',
  messages: 'Chat',
  music_app: 'Media Player',
};

const UTILITY_ICONS: Array<{ id: DesktopWindowId; macName: string; winName: string; glyph: string; bg: string }> = [
  { id: 'browser', macName: 'Safari', winName: 'Edge', glyph: '🌐', bg: '#0284c7' },
  { id: 'files', macName: 'Finder', winName: 'Explorer', glyph: '📁', bg: '#2563eb' },
  { id: 'notes', macName: 'Notes', winName: 'Notepad', glyph: '📝', bg: '#eab308' },
  { id: 'calculator', macName: 'Calc', winName: 'Calculator', glyph: '🧮', bg: '#475569' },
  { id: 'paint', macName: 'Sketch', winName: 'Paint', glyph: '🎨', bg: '#db2777' },
  { id: 'mail', macName: 'Mail', winName: 'Mail', glyph: '✉️', bg: '#0ea5e9' },
  { id: 'messages', macName: 'Messages', winName: 'Chat', glyph: '💬', bg: '#16a34a' },
  { id: 'music_app', macName: 'Music', winName: 'Music', glyph: '🎵', bg: '#e11d48' },
];

const BrowserApp: React.FC<{ isMac: boolean }> = ({ isMac }) => {
  const [query, setQuery] = useState('Kashmir valley');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Array<{ title: string; snippet: string; url: string }>>([]);
  const [error, setError] = useState<string | null>(null);

  const runSearch = async (q: string) => {
    const clean = q.trim();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/social/wiki?q=${encodeURIComponent(clean)}`);
      if (!res.ok) throw new Error('Search unavailable');
      const data = await res.json();
      if (Array.isArray(data.results)) {
        setResults(
          data.results.slice(0, 8).map((r: { title?: string; snippet?: string; url?: string }) => ({
            title: String(r.title || 'Article'),
            snippet: String(r.snippet || '').replace(/<[^>]+>/g, ''),
            url: String(r.url || ''),
          })),
        );
      } else if (data.extract || data.summary) {
        setResults([
          {
            title: String(data.title || clean),
            snippet: String(data.extract || data.summary),
            url: String(data.url || ''),
          },
        ]);
      } else {
        setResults([]);
      }
    } catch {
      setError('Unable to reach live web search right now.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch('Kashmir valley');
  }, []);

  return (
    <div className="flex h-full flex-col bg-[#f8fafc] text-[#0f172a]">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(query);
        }}
        className={`flex items-center gap-2 border-b px-3 py-2 ${isMac ? 'border-slate-200 bg-slate-100' : 'border-slate-300 bg-slate-200'}`}
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Wikipedia & live knowledge..."
          className="flex-1 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-sky-500 focus:outline-none"
        />
        <button
          type="submit"
          className="cursor-pointer rounded-md bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
        >
          Go
        </button>
      </form>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {loading && <div className="text-xs text-slate-500">Searching live web…</div>}
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{error}</div>}
        {!loading && !error && results.length === 0 && (
          <div className="text-xs text-slate-500">No articles found. Try another query.</div>
        )}
        {results.map((item, idx) => (
          <div key={idx} className="rounded-lg border border-slate-200 bg-white p-3 shadow-xs">
            <div className="text-sm font-bold text-sky-800">{item.title}</div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">{item.snippet}</p>
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-1.5 inline-block text-[11px] font-semibold text-sky-600 hover:underline"
              >
                Open source article
              </a>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const NotesApp: React.FC = () => {
  const [text, setText] = useState(() => {
    try {
      return window.localStorage.getItem(NOTES_STORAGE_KEY) ?? 'Welcome to Unruled Notes!\n\n- Visit the Mandir downstairs\n- Read books in the Library\n- Try new outfits in the Dressing Room\n';
    } catch {
      return '';
    }
  });
  return (
    <div className="flex h-full flex-col bg-[#fefce8] text-[#1f2937]">
      <div className="flex items-center justify-between border-b border-amber-200 bg-amber-100 px-3 py-1.5 text-[11px] font-semibold text-amber-900">
        <span>Auto-saved locally</span>
        <span className="font-mono tabular-nums">{text.length} chars</span>
      </div>
      <textarea
        value={text}
        onChange={(e) => {
          setText(e.target.value);
          try {
            window.localStorage.setItem(NOTES_STORAGE_KEY, e.target.value);
          } catch {
            // Ignore quota errors
          }
        }}
        className="flex-1 resize-none bg-transparent p-4 font-mono text-xs leading-relaxed focus:outline-none"
      />
    </div>
  );
};

const CalculatorApp: React.FC = () => {
  const [expr, setExpr] = useState('0');
  const tap = (val: string) => {
    if (val === 'C') {
      setExpr('0');
      return;
    }
    if (val === '⌫') {
      setExpr((prev) => (prev.length <= 1 ? '0' : prev.slice(0, -1)));
      return;
    }
    if (val === '=') {
      try {
        if (!/^[0-9+\-*/.() ]+$/.test(expr)) return;
        const result = Function(`"use strict"; return (${expr});`)();
        setExpr(Number.isFinite(result) ? String(Number(result.toFixed(6))) : 'Error');
      } catch {
        setExpr('Error');
      }
      return;
    }
    setExpr((prev) => (prev === '0' || prev === 'Error' ? val : prev + val));
  };
  const keys = ['C', '(', ')', '⌫', '7', '8', '9', '/', '4', '5', '6', '*', '1', '2', '3', '-', '0', '.', '=', '+'];
  return (
    <div className="flex h-full flex-col bg-slate-900 p-3 text-white">
      <div className="mb-3 flex h-16 items-end justify-end rounded-lg bg-slate-950 px-3 py-2 font-mono text-2xl font-bold tabular-nums">
        {expr}
      </div>
      <div className="grid flex-1 grid-cols-4 gap-2">
        {keys.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => tap(k)}
            className={`cursor-pointer rounded-lg text-sm font-bold ${
              k === '='
                ? 'bg-sky-600 hover:bg-sky-500'
                : '/*-+'.includes(k)
                  ? 'bg-amber-600 hover:bg-amber-500'
                  : 'bg-slate-700 hover:bg-slate-600'
            }`}
          >
            {k}
          </button>
        ))}
      </div>
    </div>
  );
};

const PaintApp: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const [color, setColor] = useState('#0284c7');

  const drawAt = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * c.width;
    const y = ((e.clientY - rect.top) / rect.height) * c.height;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, 4.5, 0, Math.PI * 2);
    ctx.fill();
  };

  const clear = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, c.width, c.height);
  };

  useEffect(() => {
    clear();
  }, []);

  return (
    <div className="flex h-full flex-col bg-slate-100">
      <div className="flex items-center gap-2 border-b border-slate-300 bg-slate-200 px-3 py-2">
        {['#0284c7', '#dc2626', '#16a34a', '#d97706', '#7c3aed', '#0f172a'].map((sw) => (
          <button
            key={sw}
            type="button"
            onClick={() => setColor(sw)}
            aria-label={`Brush ${sw}`}
            className={`h-5 w-5 cursor-pointer rounded-full border ${color === sw ? 'border-black ring-2 ring-sky-400' : 'border-white'}`}
            style={{ backgroundColor: sw }}
          />
        ))}
        <button
          type="button"
          onClick={clear}
          className="ml-auto cursor-pointer rounded bg-slate-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-slate-600"
        >
          Clear
        </button>
      </div>
      <div className="flex-1 p-2">
        <canvas
          ref={canvasRef}
          width={640}
          height={380}
          onPointerDown={(e) => {
            drawing.current = true;
            drawAt(e);
          }}
          onPointerMove={(e) => {
            if (drawing.current) drawAt(e);
          }}
          onPointerUp={() => {
            drawing.current = false;
          }}
          onPointerLeave={() => {
            drawing.current = false;
          }}
          className="h-full w-full cursor-crosshair rounded border border-slate-300 bg-white"
        />
      </div>
    </div>
  );
};

const FilesApp: React.FC<{ isMac: boolean }> = ({ isMac }) => (
  <div className="grid h-full grid-cols-1 bg-white text-slate-800 sm:grid-cols-[150px_1fr]">
    <div className="border-r border-slate-200 bg-slate-100 p-3 text-xs font-semibold space-y-1.5">
      <div className="text-[10px] uppercase tracking-wider text-slate-400">
        {isMac ? 'Favorites' : 'Quick Access'}
      </div>
      {['Desktop', 'Documents', 'Downloads', 'Pictures', 'Valley Maps', 'Saved Books'].map((f) => (
        <div key={f} className="rounded px-2 py-1 hover:bg-slate-200">
          {f}
        </div>
      ))}
    </div>
    <div className="grid grid-cols-2 content-start gap-3 p-4 sm:grid-cols-3">
      {[
        { name: 'Home Blueprint.pdf', size: '2.4 MB' },
        { name: 'Kashmir Route.gpx', size: '840 KB' },
        { name: 'Reading List.txt', size: '48 KB' },
        { name: 'Outfit Presets.json', size: '12 KB' },
        { name: 'Family Photos', size: '18 items' },
        { name: 'Music Library', size: '42 tracks' },
      ].map((file) => (
        <div key={file.name} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
          <div className="text-lg">📄</div>
          <div className="mt-1 truncate font-semibold">{file.name}</div>
          <div className="font-mono text-[10px] text-slate-500">{file.size}</div>
        </div>
      ))}
    </div>
  </div>
);

const SimpleInboxApp: React.FC<{ kind: 'mail' | 'messages' | 'music_app' }> = ({ kind }) => {
  if (kind === 'music_app') {
    return (
      <div className="flex h-full flex-col gap-3 bg-slate-950 p-4 text-white">
        <div className="text-sm font-bold text-rose-400">Local Valley Audio Library</div>
        {[
          { title: 'Santoor Morning in Srinagar', artist: 'Kashmir Ensemble', len: '04:12' },
          { title: 'Highway Drive to Jammu', artist: 'Indie Pulse', len: '03:48' },
          { title: 'Evening Aarti & Bells', artist: 'Mandir Sessions', len: '05:05' },
          { title: 'Library Rain Ambience', artist: 'Acoustic Study', len: '06:20' },
        ].map((t) => (
          <div key={t.title} className="flex items-center justify-between rounded-lg border border-white/10 bg-slate-900 px-3 py-2.5 text-xs">
            <div>
              <div className="font-bold">{t.title}</div>
              <div className="text-[11px] text-slate-400">{t.artist}</div>
            </div>
            <span className="font-mono tabular-nums text-rose-300">{t.len}</span>
          </div>
        ))}
      </div>
    );
  }
  const items =
    kind === 'mail'
      ? [
          { from: 'Grand Library Desk', sub: '1,200 books indexed on your shelf', body: 'Your reading bookmarks sync automatically across visits.' },
          { from: 'Weather Bureau', sub: 'Seasonal thaw forecast (Day 45–60)', body: 'Expect snow to retreat steadily after 2 in-game months as summer arrives.' },
          { from: 'Srinagar Civic Office', sub: 'Traffic lane & horn safety reminder', body: 'Vehicles now strictly keep to lanes and yield to pedestrians.' },
        ]
      : [
          { from: 'Aarav', sub: '2 min ago', body: 'Drop by the library later—new history volumes just arrived!' },
          { from: 'Meera', sub: '18 min ago', body: 'Try the new dressing room mirror upstairs and check out the presets.' },
          { from: 'Tariq', sub: '1 hr ago', body: 'Two-wheelers are riding smoothly down Residency Boulevard now.' },
        ];
  return (
    <div className="h-full space-y-2.5 overflow-y-auto bg-slate-50 p-4 text-slate-900">
      {items.map((m) => (
        <div key={m.from} className="rounded-xl border border-slate-200 bg-white p-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>{m.from}</span>
            <span className="font-normal text-slate-400">{m.sub}</span>
          </div>
          <p className="mt-1 text-xs text-slate-600">{m.body}</p>
        </div>
      ))}
    </div>
  );
};

export const ComputerDesktopModal: React.FC<ComputerDesktopModalProps> = ({
  open,
  osMode = 'windows',
  homeState,
  gameDay = 1,
  seasonLabel = 'Winter',
  onSetGameDay,
  onClose,
  onUpdateHomeState,
  onToggleLike,
  onAddComment,
}) => {
  const isMac = osMode === 'mac';
  const titles = isMac ? WINDOW_TITLES_MAC : WINDOW_TITLES_WIN;

  const [windows, setWindows] = useState<OpenWindowState[]>([
    { id: isMac ? 'browser' : 'vibetube', x: 140, y: 46, w: 680, h: 460, z: 2 },
  ]);
  const [nextZ, setNextZ] = useState(3);
  const [startOpen, setStartOpen] = useState(false);
  const [clockText, setClockText] = useState(() =>
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
  );
  const dragRef = useRef<{
    id: DesktopWindowId;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setWindows([{ id: isMac ? 'browser' : 'vibetube', x: 132, y: 46, w: 680, h: 460, z: 2 }]);
    setStartOpen(false);
  }, [open, isMac]);

  useEffect(() => {
    if (!open) return;
    const updateClock = () =>
      setClockText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    updateClock();
    const id = window.setInterval(updateClock, 15000);
    return () => window.clearInterval(id);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;
      const nx = Math.max(8, Math.min(window.innerWidth - 220, d.origX + (e.clientX - d.startX)));
      const ny = Math.max(isMac ? 32 : 8, Math.min(window.innerHeight - 120, d.origY + (e.clientY - d.startY)));
      setWindows((prev) => prev.map((w) => (w.id === d.id ? { ...w, x: nx, y: ny } : w)));
    };
    const onUp = () => {
      dragRef.current = null;
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [isMac]);

  if (!open) return null;

  const focusWindow = (id: DesktopWindowId) => {
    setWindows((prev) => prev.map((w) => (w.id === id ? { ...w, z: nextZ } : w)));
    setNextZ((z) => z + 1);
  };

  const openApp = (id: DesktopWindowId) => {
    setStartOpen(false);
    const existing = windows.find((w) => w.id === id);
    if (existing) {
      focusWindow(id);
      return;
    }
    const offset = (windows.length % 5) * 26;
    const maxW = Math.min(id === 'calculator' ? 320 : id === 'home_settings' ? 480 : 680, window.innerWidth - 64);
    const maxH = Math.min(id === 'calculator' ? 420 : id === 'home_settings' ? 460 : 480, window.innerHeight - 120);
    setWindows((prev) => [
      ...prev,
      {
        id,
        x: Math.min(window.innerWidth - maxW - 20, 118 + offset),
        y: Math.min(window.innerHeight - maxH - 72, (isMac ? 42 : 28) + offset),
        w: maxW,
        h: maxH,
        z: nextZ,
      },
    ]);
    setNextZ((z) => z + 1);
  };

  const closeWindow = (id: DesktopWindowId) => {
    setWindows((prev) => prev.filter((w) => w.id !== id));
  };

  const wallpaper = isMac
    ? 'linear-gradient(135deg, #1d4ed8 0%, #6d28d9 45%, #db2777 100%)'
    : (WALLPAPER_STYLES[homeState.wallpaper] ?? WALLPAPER_STYLES.himalaya).css;

  const renderWindowBody = (id: DesktopWindowId) => {
    if (id === 'browser') return <BrowserApp isMac={isMac} />;
    if (id === 'notes') return <NotesApp />;
    if (id === 'calculator') return <CalculatorApp />;
    if (id === 'paint') return <PaintApp />;
    if (id === 'files') return <FilesApp isMac={isMac} />;
    if (id === 'mail' || id === 'messages' || id === 'music_app') return <SimpleInboxApp kind={id} />;
    if (id === 'home_settings') {
      return (
        <div className="h-full space-y-5 overflow-y-auto bg-slate-950 p-4 text-slate-100">
          <div>
            <h2 className="text-sm font-bold text-white">Room Lighting</h2>
            <p className="mb-2 text-[11px] text-slate-400">
              Controls the ceiling fixtures and bedside lamp inside your home.
            </p>
            <button
              type="button"
              onClick={() => onUpdateHomeState({ lightsOn: !homeState.lightsOn })}
              className={`cursor-pointer rounded-md border px-3.5 py-2 text-xs font-bold ${
                homeState.lightsOn
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300'
              }`}
            >
              Ceiling Lights: {homeState.lightsOn ? 'ON' : 'OFF'}
            </button>
          </div>

          {onSetGameDay && (
            <div>
              <h2 className="text-sm font-bold text-white">Season &amp; Calendar Day</h2>
              <p className="mb-2 text-[11px] text-slate-400">
                Current: <strong className="text-amber-300">Day {gameDay} · {seasonLabel}</strong>. Winter snow melts over Days 45–60 (2 in-game months).
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onSetGameDay(1)}
                  className="cursor-pointer rounded-md border border-sky-500/50 bg-sky-900/40 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-800/60"
                >
                  Day 1 (Winter)
                </button>
                <button
                  type="button"
                  onClick={() => onSetGameDay(52)}
                  className="cursor-pointer rounded-md border border-amber-500/50 bg-amber-900/40 px-3 py-1.5 text-xs font-bold text-amber-200 hover:bg-amber-800/60"
                >
                  Day 52 (Thaw)
                </button>
                <button
                  type="button"
                  onClick={() => onSetGameDay(65)}
                  className="cursor-pointer rounded-md border border-emerald-500/50 bg-emerald-900/40 px-3 py-1.5 text-xs font-bold text-emerald-200 hover:bg-emerald-800/60"
                >
                  Day 65 (No Snow)
                </button>
              </div>
            </div>
          )}

          <div>
            <h2 className="text-sm font-bold text-white">Furniture Wood &amp; Fabric Theme</h2>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(Object.keys(FURNITURE_THEME_PALETTES) as HomeFurnitureTheme[]).map((key) => {
                const pal = FURNITURE_THEME_PALETTES[key];
                const active = homeState.furnitureTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onUpdateHomeState({ furnitureTheme: key })}
                    className={`cursor-pointer rounded-md border p-2 text-left ${
                      active
                        ? 'border-sky-400 bg-sky-500/15 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="mb-1.5 flex gap-1">
                      <span
                        className="h-4 w-4 rounded-sm border border-white/20"
                        style={{ backgroundColor: `#${pal.woodWarm.toString(16).padStart(6, '0')}` }}
                      />
                      <span
                        className="h-4 w-4 rounded-sm border border-white/20"
                        style={{ backgroundColor: `#${pal.sofa.toString(16).padStart(6, '0')}` }}
                      />
                    </div>
                    <div className="text-[11px] font-bold">{pal.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {!isMac && (
            <div>
              <h2 className="text-sm font-bold text-white">Desktop Wallpaper</h2>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(Object.keys(WALLPAPER_STYLES) as DesktopWallpaperId[]).map((key) => {
                  const wp = WALLPAPER_STYLES[key];
                  const active = homeState.wallpaper === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => onUpdateHomeState({ wallpaper: key })}
                      className={`cursor-pointer overflow-hidden rounded-md border text-left ${
                        active ? 'border-sky-400' : 'border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      <div className="h-10 w-full" style={{ background: wp.css }} />
                      <div className="bg-slate-900 px-2 py-1 text-[11px] font-semibold text-slate-200">
                        {wp.label}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      );
    }
    return (
      <UnruledAppView
        appId={id}
        homeState={homeState}
        onToggleLike={onToggleLike}
        onAddComment={onAddComment}
      />
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-hidden select-none"
      style={{ background: wallpaper }}
      role="dialog"
      aria-label={isMac ? 'Mac Laptop Desktop' : 'Windows PC Desktop'}
    >
      {/* macOS Top Menu Bar */}
      {isMac && (
        <div className="relative z-40 flex h-8 items-center justify-between border-b border-white/15 bg-[#1e1b2e]/95 px-4 text-xs font-semibold text-white">
          <div className="flex items-center gap-4">
            <span className="text-sm font-black"></span>
            <span className="font-bold">MacBook · Room 1</span>
            <button type="button" onClick={() => openApp('files')} className="cursor-pointer opacity-85 hover:opacity-100">Finder</button>
            <button type="button" onClick={() => openApp('browser')} className="cursor-pointer opacity-85 hover:opacity-100">Safari</button>
            <button type="button" onClick={() => openApp('notes')} className="cursor-pointer opacity-85 hover:opacity-100">Notes</button>
            <button type="button" onClick={() => openApp('home_settings')} className="cursor-pointer opacity-85 hover:opacity-100">Settings</button>
          </div>
          <div className="flex items-center gap-3">
            <span className="font-mono tabular-nums text-[11px] opacity-90">Day {gameDay} · {clockText}</span>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded bg-white/15 px-2.5 py-0.5 text-[11px] font-bold hover:bg-rose-500"
            >
              Close Mac
            </button>
          </div>
        </div>
      )}

      {/* Desktop workspace area */}
      <div className="relative flex-1 overflow-hidden p-4">
        {/* Desktop icons grid */}
        <div className="grid w-fit grid-flow-col grid-rows-6 gap-2">
          {UNRULED_APP_LIST.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => openApp(app.id)}
              className="flex w-20 cursor-pointer flex-col items-center gap-1 rounded-lg p-1.5 hover:bg-white/15"
            >
              <UnruledAppGlyph appId={app.id} size="md" />
              <span className="text-center text-[10px] font-semibold leading-tight text-white drop-shadow">
                {titles[app.id]}
              </span>
            </button>
          ))}
          {UTILITY_ICONS.slice(0, 6).map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => openApp(u.id)}
              className="flex w-20 cursor-pointer flex-col items-center gap-1 rounded-lg p-1.5 hover:bg-white/15"
            >
              <div
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 text-lg shadow"
                style={{ backgroundColor: u.bg }}
              >
                {u.glyph}
              </div>
              <span className="text-center text-[10px] font-semibold leading-tight text-white drop-shadow">
                {isMac ? u.macName : u.winName}
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => openApp('home_settings')}
            className="flex w-20 cursor-pointer flex-col items-center gap-1 rounded-lg p-1.5 hover:bg-white/15"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/25 bg-slate-800 text-lg text-white">
              ⚙️
            </div>
            <span className="text-center text-[10px] font-semibold leading-tight text-white drop-shadow">
              Settings
            </span>
          </button>
        </div>

        {/* Open draggable windows */}
        {windows.map((win) => (
          <div
            key={win.id}
            style={{
              left: win.x,
              top: win.y,
              width: win.w,
              height: win.h,
              zIndex: win.z,
            }}
            onPointerDown={() => focusWindow(win.id)}
            className={`absolute flex flex-col overflow-hidden border shadow-2xl ${
              isMac
                ? 'rounded-xl border-white/25 bg-slate-900'
                : 'rounded-lg border-slate-600 bg-slate-950'
            }`}
          >
            {/* Title bar */}
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                focusWindow(win.id);
                dragRef.current = {
                  id: win.id,
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: win.x,
                  origY: win.y,
                };
              }}
              className={`flex cursor-move items-center justify-between border-b px-3 py-2 ${
                isMac
                  ? 'border-slate-700 bg-[#27272a]'
                  : 'border-slate-700 bg-slate-800'
              }`}
            >
              {isMac ? (
                <>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => closeWindow(win.id)}
                      aria-label={`Close ${titles[win.id]}`}
                      className="h-3 w-3 cursor-pointer rounded-full bg-[#ff5f57] hover:brightness-110"
                    />
                    <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                    <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                  </div>
                  <div className="text-xs font-bold text-slate-200">{titles[win.id]}</div>
                  <div className="w-10" />
                </>
              ) : (
                <>
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <span>{titles[win.id]}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => closeWindow(win.id)}
                    aria-label={`Close ${titles[win.id]}`}
                    className="cursor-pointer rounded bg-rose-600 px-2 py-0.5 text-xs font-bold text-white hover:bg-rose-500"
                  >
                    ×
                  </button>
                </>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-hidden">{renderWindowBody(win.id)}</div>
          </div>
        ))}

        {/* Windows Start Menu */}
        {!isMac && startOpen && (
          <div className="absolute bottom-2 left-2 z-50 w-72 rounded-xl border border-slate-600 bg-slate-900 p-2.5 shadow-2xl">
            <div className="mb-2 border-b border-slate-800 px-2 pb-1.5 text-[11px] font-black uppercase tracking-wider text-sky-300">
              Windows PC · Room 2
            </div>
            <div className="grid grid-cols-2 gap-1">
              {UTILITY_ICONS.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => openApp(u.id)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-semibold text-slate-100 hover:bg-slate-800"
                >
                  <span>{u.glyph}</span>
                  <span>{u.winName}</span>
                </button>
              ))}
              {UNRULED_APP_LIST.map((app) => (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => openApp(app.id)}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs font-semibold text-slate-100 hover:bg-slate-800"
                >
                  <UnruledAppGlyph appId={app.id} size="sm" />
                  <span className="truncate">{app.name}</span>
                </button>
              ))}
            </div>
            <div className="mt-2 border-t border-slate-800 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="w-full cursor-pointer rounded-md bg-rose-600 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-rose-500"
              >
                Back to Room (Esc)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* macOS Dock OR Windows Taskbar */}
      {isMac ? (
        <div className="relative z-40 flex justify-center pb-2.5">
          <div className="flex items-center gap-2 rounded-2xl border border-white/25 bg-[#1e1b2e]/92 px-3 py-1.5 shadow-2xl">
            {UTILITY_ICONS.slice(0, 7).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => openApp(u.id)}
                title={u.macName}
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-white/20 text-lg transition-transform hover:-translate-y-1"
                style={{ backgroundColor: u.bg }}
              >
                {u.glyph}
              </button>
            ))}
            <div className="h-7 w-px bg-white/20" />
            {UNRULED_APP_LIST.slice(0, 3).map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => openApp(app.id)}
                title={app.name}
                className="cursor-pointer transition-transform hover:-translate-y-1"
              >
                <UnruledAppGlyph appId={app.id} size="md" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative z-40 flex h-12 items-center justify-between gap-2 border-t border-slate-700 bg-slate-950 px-3">
          <div className="flex min-w-0 items-center gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setStartOpen((s) => !s)}
              className="shrink-0 cursor-pointer rounded-md bg-sky-600 px-3 py-1.5 text-xs font-black tracking-wide text-white hover:bg-sky-500"
            >
              ⊞ Start
            </button>
            <div className="h-5 w-px shrink-0 bg-slate-700" />
            {windows.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => focusWindow(w.id)}
                className="shrink-0 cursor-pointer rounded-md border border-slate-700 bg-slate-800 px-2.5 py-1 text-[11px] font-semibold text-slate-100 hover:bg-slate-700"
              >
                {titles[w.id]}
              </button>
            ))}
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => onUpdateHomeState({ lightsOn: !homeState.lightsOn })}
              className={`cursor-pointer rounded-md border px-2.5 py-1 text-[11px] font-semibold ${
                homeState.lightsOn
                  ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                  : 'border-slate-700 bg-slate-800 text-slate-300'
              }`}
            >
              Lights: {homeState.lightsOn ? 'ON' : 'OFF'}
            </button>
            <span className="px-1.5 font-mono text-xs font-bold tabular-nums text-slate-200">
              {clockText}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-md border border-slate-600 bg-slate-800 px-3 py-1 text-[11px] font-bold text-white hover:bg-slate-700"
            >
              Exit PC
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
