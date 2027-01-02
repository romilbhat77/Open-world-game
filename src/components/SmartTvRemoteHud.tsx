import React, { useMemo, useState } from 'react';
import {
  SMART_TV_CATEGORIES,
  SmartTvCategory,
  TOTAL_SMART_TV_CHANNELS,
  getSmartTvChannelById,
  getSmartTvChannels,
} from '../game/smartTvCatalog';

interface SmartTvRemoteHudProps {
  open: boolean;
  poweredOn: boolean;
  channelId: number;
  volume: number;
  muted: boolean;
  holdingRemote: boolean;
  onClose: () => void;
  onTogglePower: () => void;
  onSelectChannel: (id: number) => void;
  onStepChannel: (delta: number) => void;
  onSetVolume: (vol: number) => void;
  onToggleMute: () => void;
}

export const SmartTvRemoteHud: React.FC<SmartTvRemoteHudProps> = ({
  open,
  poweredOn,
  channelId,
  volume,
  muted,
  holdingRemote,
  onClose,
  onTogglePower,
  onSelectChannel,
  onStepChannel,
  onSetVolume,
  onToggleMute,
}) => {
  const [category, setCategory] = useState<'All' | SmartTvCategory>('All');
  const [dialInput, setDialInput] = useState('');
  const [search, setSearch] = useState('');

  const allChannels = useMemo(() => getSmartTvChannels(), []);
  const activeChannel = useMemo(() => getSmartTvChannelById(channelId), [channelId]);

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allChannels
      .filter((ch) => {
        if (category !== 'All' && ch.category !== category) return false;
        if (!q) return true;
        return (
          ch.code.includes(q) ||
          ch.name.toLowerCase().includes(q) ||
          ch.showTitle.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [allChannels, category, search]);

  if (!open) return null;

  const commitDial = () => {
    const num = parseInt(dialInput, 10);
    if (Number.isFinite(num) && num >= 1 && num <= TOTAL_SMART_TV_CHANNELS) {
      onSelectChannel(num);
    }
    setDialInput('');
  };

  return (
    <div className="pointer-events-auto fixed right-4 bottom-4 z-40 flex max-h-[88vh] w-[360px] max-w-[95vw] flex-col overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-950/95 text-slate-100 shadow-2xl backdrop-blur-md">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-2.5">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-400">
            <span>Smart TV Remote</span>
            {holdingRemote && (
              <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] text-emerald-300">
                In Hand
              </span>
            )}
          </div>
          <div className="text-[11px] text-slate-400">
            {TOTAL_SMART_TV_CHANNELS.toLocaleString()} Live Channels
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={onTogglePower}
            className={`rounded-lg px-2.5 py-1 text-xs font-bold transition ${
              poweredOn
                ? 'bg-emerald-600 text-white hover:bg-emerald-500'
                : 'bg-rose-600 text-white hover:bg-rose-500'
            }`}
          >
            {poweredOn ? 'ON' : 'OFF'}
          </button>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-slate-700"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Live Now-Playing Strip */}
      <div
        className="border-b border-slate-800 px-4 py-2.5"
        style={{
          background: poweredOn
            ? `linear-gradient(120deg, ${activeChannel.primaryColor}, ${activeChannel.secondaryColor})`
            : '#090d16',
        }}
      >
        {poweredOn ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded bg-black/50 px-1.5 py-0.5 font-mono text-xs font-bold text-amber-300">
                  CH {activeChannel.code}
                </span>
                <span className="truncate text-sm font-bold text-white">{activeChannel.name}</span>
              </div>
              <div className="truncate text-xs text-white/85">
                {activeChannel.showTitle} · {activeChannel.category}
              </div>
            </div>
            <span className="shrink-0 rounded bg-red-600 px-1.5 py-0.5 text-[10px] font-bold uppercase text-white">
              LIVE
            </span>
          </div>
        ) : (
          <div className="py-1 text-center text-xs font-medium text-slate-500">
            TV Standby — Press ON to watch live channels
          </div>
        )}
      </div>

      {/* Direct Controls: CH +/-, VOL +/-, Direct Dial */}
      <div className="grid grid-cols-2 gap-2 border-b border-slate-800 p-3">
        <div className="flex items-center justify-between rounded-xl bg-slate-900 px-2 py-1.5">
          <button
            onClick={() => onStepChannel(-1)}
            className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold hover:bg-slate-700"
          >
            CH−
          </button>
          <span className="font-mono text-xs font-bold text-sky-300">{activeChannel.code}</span>
          <button
            onClick={() => onStepChannel(1)}
            className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold hover:bg-slate-700"
          >
            CH+
          </button>
        </div>

        <div className="flex items-center justify-between rounded-xl bg-slate-900 px-2 py-1.5">
          <button
            onClick={() => onSetVolume(volume - 5)}
            className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-bold hover:bg-slate-700"
          >
            VOL−
          </button>
          <button
            onClick={onToggleMute}
            className={`font-mono text-[11px] font-bold ${muted ? 'text-rose-400' : 'text-emerald-300'}`}
          >
            {muted ? 'MUTE' : `${volume}%`}
          </button>
          <button
            onClick={() => onSetVolume(volume + 5)}
            className="rounded-lg bg-slate-800 px-2 py-1 text-xs font-bold hover:bg-slate-700"
          >
            VOL+
          </button>
        </div>

        <form
          className="col-span-2 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            commitDial();
          }}
        >
          <input
            type="text"
            inputMode="numeric"
            maxLength={4}
            value={dialInput}
            onChange={(e) => setDialInput(e.target.value.replace(/\D/g, ''))}
            placeholder="Jump to Ch 0001–1500"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-xs text-white placeholder-slate-500 outline-none focus:border-sky-500"
          />
          <button
            type="submit"
            className="rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-sky-500"
          >
            Tune
          </button>
        </form>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1 border-b border-slate-800 px-3 py-2">
        {(['All', ...SMART_TV_CATEGORIES] as const).map((cat) => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition ${
              category === cat
                ? 'bg-sky-600 text-white'
                : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Search */}
      <div className="border-b border-slate-800 px-3 py-1.5">
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search channels or shows..."
          className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-sky-500"
        />
      </div>

      {/* Channel List */}
      <div className="flex-1 overflow-y-auto px-2 py-1.5">
        {filteredChannels.map((ch) => {
          const isCur = ch.id === channelId;
          return (
            <button
              key={ch.id}
              onClick={() => onSelectChannel(ch.id)}
              className={`mb-1 flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left transition ${
                isCur
                  ? 'border border-sky-500/60 bg-sky-900/50 text-white'
                  : 'border border-transparent bg-slate-900/50 text-slate-300 hover:bg-slate-800/80'
              }`}
            >
              <div className="min-w-0 pr-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[11px] font-bold text-amber-300">{ch.code}</span>
                  <span className="truncate text-xs font-semibold">{ch.name}</span>
                </div>
                <div className="truncate text-[10px] text-slate-400">{ch.showTitle}</div>
              </div>
              <span
                className="shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold uppercase text-white/95"
                style={{ backgroundColor: ch.secondaryColor }}
              >
                {ch.category}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
