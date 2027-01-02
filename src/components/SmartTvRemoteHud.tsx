import React, { useMemo, useState } from 'react';
import {
  AIRTEL_DTH_PACKAGES,
  AirtelDthPackId,
  SMART_TV_CATEGORIES,
  SmartTvCategory,
  TOTAL_SMART_TV_CHANNELS,
  getAirtelPackById,
  getSmartTvChannelById,
  getSmartTvChannels,
  isChannelInPack,
} from '../game/smartTvCatalog';

interface SmartTvRemoteHudProps {
  open: boolean;
  poweredOn: boolean;
  channelId: number;
  volume: number;
  muted: boolean;
  holdingRemote: boolean;
  activePackId?: AirtelDthPackId;
  onClose: () => void;
  onTogglePower: () => void;
  onSelectChannel: (id: number) => void;
  onStepChannel: (delta: number) => void;
  onSetVolume: (vol: number) => void;
  onToggleMute: () => void;
  onSelectPack?: (packId: AirtelDthPackId) => void;
}

export const SmartTvRemoteHud: React.FC<SmartTvRemoteHudProps> = ({
  open,
  poweredOn,
  channelId,
  volume,
  muted,
  holdingRemote,
  activePackId = 'mega_vip',
  onClose,
  onTogglePower,
  onSelectChannel,
  onStepChannel,
  onSetVolume,
  onToggleMute,
  onSelectPack,
}) => {
  const [category, setCategory] = useState<'All' | SmartTvCategory>('All');
  const [dialInput, setDialInput] = useState('');
  const [search, setSearch] = useState('');
  const [showPacks, setShowPacks] = useState(false);

  const allChannels = useMemo(() => getSmartTvChannels(), []);
  const activeChannel = useMemo(() => getSmartTvChannelById(channelId), [channelId]);
  const activePack = useMemo(() => getAirtelPackById(activePackId), [activePackId]);

  const filteredChannels = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allChannels
      .filter((ch) => {
        if (category !== 'All' && ch.category !== category) return false;
        if (!q) return true;
        return (
          ch.name.toLowerCase().includes(q) ||
          ch.showTitle.toLowerCase().includes(q) ||
          ch.code.includes(q) ||
          ch.category.toLowerCase().includes(q)
        );
      })
      .slice(0, 60);
  }, [allChannels, category, search]);

  if (!open) return null;

  const handleDial = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(dialInput.trim());
    if (Number.isFinite(num) && num >= 1 && num <= TOTAL_SMART_TV_CHANNELS) {
      onSelectChannel(num);
      setDialInput('');
    }
  };

  const inPack = isChannelInPack(activeChannel, activePackId);

  return (
    <div className="pointer-events-auto fixed right-4 bottom-4 z-40 flex max-h-[88vh] w-[356px] max-w-[95vw] flex-col overflow-hidden rounded-2xl border border-red-500/35 bg-[#0f1118]/95 text-slate-100 shadow-2xl backdrop-blur-md">
      {/* Airtel Digital TV Header */}
      <div className="flex items-center justify-between border-b border-white/10 bg-gradient-to-r from-[#7f1d1d] via-[#991b1b] to-[#1e1b24] px-4 py-2.5">
        <div>
          <div className="flex items-center gap-2 text-xs font-extrabold tracking-wide text-white">
            <span className="rounded bg-white px-1.5 py-0.5 text-[10px] font-black text-red-600">airtel</span>
            <span>Digital TV · DTH</span>
          </div>
          <div className="text-[10px] text-red-100/80">
            {holdingRemote ? 'Holding Remote' : 'Set-Top Box'} · {activePack.shortName}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setShowPacks((v) => !v)}
            className={`cursor-pointer rounded-lg px-2 py-1 text-[10px] font-bold ${
              showPacks ? 'bg-amber-400 text-slate-950' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            8 Packs
          </button>
          <button
            type="button"
            onClick={onTogglePower}
            className={`cursor-pointer rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
              poweredOn
                ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                : 'bg-red-600 text-white hover:bg-red-500'
            }`}
          >
            {poweredOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-white/10 px-2 py-1 text-xs font-bold text-slate-100 hover:bg-white/20"
          >
            ✕
          </button>
        </div>
      </div>

      {/* Now Playing Strip */}
      <div className="border-b border-white/10 bg-[#151822] px-4 py-2">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate font-mono text-[11px] font-bold text-amber-300">
              CH {activeChannel.code} · {activeChannel.name}
            </div>
            <div className="truncate text-xs font-semibold text-white">
              {poweredOn ? (inPack ? activeChannel.showTitle : 'Locked — Switch Bouquet Pack') : 'Set-Top Box Standby'}
            </div>
          </div>
          <span
            className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-bold ${
              inPack ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/25 text-red-300'
            }`}
          >
            {inPack ? activeChannel.category : 'LOCKED'}
          </span>
        </div>
      </div>

      {/* Selectable 8 Airtel DTH Channel Packages / Bouquets */}
      {showPacks ? (
        <div className="flex-1 space-y-1.5 overflow-y-auto p-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
              Choose DTH Bouquet ({AIRTEL_DTH_PACKAGES.length} Packages)
            </span>
            <button
              type="button"
              onClick={() => setShowPacks(false)}
              className="cursor-pointer text-[10px] font-bold text-sky-300 hover:underline"
            >
              Back to Channels
            </button>
          </div>
          {AIRTEL_DTH_PACKAGES.map((pack) => {
            const active = pack.id === activePackId;
            return (
              <button
                key={pack.id}
                type="button"
                onClick={() => {
                  onSelectPack?.(pack.id);
                  setShowPacks(false);
                }}
                className={`flex w-full cursor-pointer flex-col rounded-xl border p-2.5 text-left transition ${
                  active
                    ? 'border-red-400 bg-red-500/20'
                    : 'border-white/10 bg-white/5 hover:border-amber-400/50 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white">{pack.name}</span>
                  <span className="font-mono text-[10px] font-bold text-emerald-300">
                    ₹{pack.priceMonthly}/mo
                  </span>
                </div>
                <div className="mt-0.5 text-[10px] text-slate-300">{pack.description}</div>
                <div className="mt-1 flex items-center justify-between text-[9px] font-bold">
                  <span className="text-slate-400">{pack.categories.join(' · ')}</span>
                  <span className={active ? 'text-amber-300' : 'text-sky-300'}>
                    {active ? 'SUBSCRIBED ✓' : 'ACTIVATE'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      ) : (
        <>
          {/* Channel & Volume Remote Controls */}
          <div className="grid grid-cols-2 gap-2 border-b border-white/10 p-3">
            <div className="flex items-center justify-between rounded-xl bg-white/5 p-1.5">
              <button
                type="button"
                onClick={() => onStepChannel(-1)}
                className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
              >
                CH−
              </button>
              <span className="font-mono text-[11px] font-bold text-slate-300">CH</span>
              <button
                type="button"
                onClick={() => onStepChannel(1)}
                className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
              >
                CH+
              </button>
            </div>
            <div className="flex items-center justify-between rounded-xl bg-white/5 p-1.5">
              <button
                type="button"
                onClick={() => onSetVolume(volume - 10)}
                className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
              >
                −
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className={`cursor-pointer rounded px-1.5 py-1 font-mono text-[10px] font-bold ${
                  muted ? 'bg-red-500/30 text-red-200' : 'text-slate-200'
                }`}
              >
                {muted ? 'MUTE' : `${volume}%`}
              </button>
              <button
                type="button"
                onClick={() => onSetVolume(volume + 10)}
                className="cursor-pointer rounded-lg bg-white/10 px-2.5 py-1.5 text-xs font-bold hover:bg-white/20"
              >
                +
              </button>
            </div>
          </div>

          {/* Direct Channel Number Dial */}
          <form onSubmit={handleDial} className="flex gap-2 border-b border-white/10 px-3 py-2">
            <input
              type="number"
              min={1}
              max={TOTAL_SMART_TV_CHANNELS}
              value={dialInput}
              onChange={(e) => setDialInput(e.target.value)}
              placeholder={`Dial CH 0001–${TOTAL_SMART_TV_CHANNELS}`}
              className="flex-1 rounded-lg border border-white/15 bg-black/40 px-2.5 py-1.5 font-mono text-xs text-white placeholder:text-slate-400 focus:border-red-400 focus:outline-none"
            />
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-red-500"
            >
              Tune
            </button>
          </form>

          {/* Categories + Search */}
          <div className="space-y-2 border-b border-white/10 px-3 py-2">
            <div className="flex gap-1 overflow-x-auto pb-1">
              {(['All', ...SMART_TV_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`shrink-0 cursor-pointer rounded-md px-2 py-1 text-[10px] font-bold transition ${
                    category === cat
                      ? 'bg-red-600 text-white'
                      : 'bg-white/8 text-slate-300 hover:bg-white/15'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Airtel DTH channels or shows..."
              className="w-full rounded-lg border border-white/12 bg-black/35 px-2.5 py-1.5 text-xs text-white placeholder:text-slate-400 focus:border-red-400 focus:outline-none"
            />
          </div>

          {/* Scrollable Channel Guide (60 visible rows at a time for crisp performance) */}
          <div className="flex-1 space-y-1 overflow-y-auto px-2 py-2">
            {filteredChannels.map((ch) => {
              const active = ch.id === channelId;
              const unlocked = isChannelInPack(ch, activePackId);
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onSelectChannel(ch.id)}
                  className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left transition ${
                    active
                      ? 'bg-red-500/25 ring-1 ring-red-400/60'
                      : 'hover:bg-white/8'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[10px] font-bold text-amber-300">{ch.code}</span>
                      <span className="truncate text-xs font-semibold text-white">{ch.name}</span>
                    </div>
                    <div className="truncate text-[10px] text-slate-400">{ch.showTitle}</div>
                  </div>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 text-[9px] font-bold ${
                      unlocked ? 'bg-white/10 text-slate-200' : 'bg-red-500/20 text-red-300'
                    }`}
                  >
                    {unlocked ? ch.category : '🔒'}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
