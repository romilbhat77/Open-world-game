import { useMemo, useState } from 'react';
import { INDIAN_STATES, StateId } from '../game/indiaStates';
import {
  computeTicketQuote,
  formatCalendarDate,
  formatClock12h,
  fromAbsoluteGameMinutes,
  getSeatsForMode,
  getTerminalForState,
  toAbsoluteGameMinutes,
  TravelMode,
  TravelTicket,
} from '../game/travelTypes';
import { HudSnapshot } from '../game/types';

interface TravelBookingPanelProps {
  initialMode: TravelMode;
  snap: HudSnapshot;
  onBookTicket: (opts: {
    mode: TravelMode;
    originStateId: StateId;
    destStateId: StateId;
    departureDay: number;
    departureHour: number;
    seatNumber: string;
  }) => void;
  onSelectTicket: (ticketId: string) => void;
  onCancelTicket: (ticketId: string) => void;
}

const MODE_LABELS: Record<TravelMode, { title: string; hubNoun: string; color: string }> = {
  flight: { title: 'Flight (Air)', hubNoun: 'Airport', color: '#38bdf8' },
  train: { title: 'Train (Rail)', hubNoun: 'Railway Stn', color: '#facc15' },
  bus: { title: 'Bus (Coach)', hubNoun: 'Bus Stand', color: '#fb923c' },
};

const STATUS_LABELS: Record<TravelTicket['status'], string> = {
  booked: 'Booked · Go to Terminal',
  checked_in: 'Checked In · Board Craft',
  boarded: 'Boarded · Find Seat',
  seated: 'Seated · Ready',
  in_transit: 'En Route',
  arrived: 'Arrived · Walk Out',
  completed: 'Completed',
};

export function TravelBookingPanel({
  initialMode,
  snap,
  onBookTicket,
  onSelectTicket,
  onCancelTicket,
}: TravelBookingPanelProps) {
  const [tab, setTab] = useState<'book' | 'tickets'>(
    (snap.tickets?.length ?? 0) > 0 && snap.tickets?.some((t) => t.status !== 'completed') ? 'tickets' : 'book',
  );
  const [mode, setMode] = useState<TravelMode>(initialMode);
  const [originStateId, setOriginStateId] = useState<StateId>((snap.stateId as StateId) || 'jk');
  const [destStateId, setDestStateId] = useState<StateId>(snap.stateId === 'maharashtra' ? 'jk' : 'maharashtra');
  const [slotIdx, setSlotIdx] = useState<number>(0);
  const [seatNumber, setSeatNumber] = useState<string>(() => getSeatsForMode(initialMode)[0]);

  const seats = useMemo(() => getSeatsForMode(mode), [mode]);
  const activeSeat = seats.includes(seatNumber) ? seatNumber : seats[0];

  const timeSlots = useMemo(() => {
    const nowAbs = toAbsoluteGameMinutes(snap.gameDay, snap.timeOfDay);
    const makeSlot = (label: string, targetAbs: number) => {
      const c = fromAbsoluteGameMinutes(targetAbs);
      return {
        label,
        day: c.gameDay,
        hour: c.timeOfDay,
        dateText: formatCalendarDate(c.gameDay),
        timeText: formatClock12h(c.timeOfDay),
      };
    };
    const nextMorningAbs = snap.gameDay * 1440 + 8 * 60;
    const nextAfternoonAbs = snap.gameDay * 1440 + 14 * 60;
    return [
      makeSlot('In 10m', nowAbs + 10),
      makeSlot('+30m', nowAbs + 30),
      makeSlot('+1 hr', nowAbs + 60),
      makeSlot('+2 hr', nowAbs + 120),
      makeSlot('Tomorrow 8 AM', nextMorningAbs),
      makeSlot('Tomorrow 2 PM', nextAfternoonAbs),
    ];
  }, [snap.gameDay, snap.timeOfDay]);

  const selectedSlot = timeSlots[slotIdx] ?? timeSlots[0];
  const originHub = useMemo(
    () => getTerminalForState(originStateId, mode, snap.minimap.playerX),
    [originStateId, mode, snap.minimap.playerX],
  );
  const destHub = useMemo(
    () => getTerminalForState(destStateId, mode, destStateId === 'jk' && originStateId === 'jk' ? 3500 : 0),
    [destStateId, originStateId, mode],
  );
  const quote = useMemo(
    () => computeTicketQuote(originStateId, destStateId, mode, snap.minimap.playerX),
    [originStateId, destStateId, mode, snap.minimap.playerX],
  );

  const tickets = snap.tickets ?? [];
  const sameHub = originHub.id === destHub.id;
  const canAfford = snap.bankBalance >= quote.fareRs;

  return (
    <div className="flex flex-col gap-2">
      {/* Sub-navigation: Book vs Digital Tickets */}
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-[#334155] bg-[#0f172a] p-1 text-[10px] font-bold">
        <button
          type="button"
          onClick={() => setTab('book')}
          className={`cursor-pointer rounded py-1 ${
            tab === 'book' ? 'bg-[#1e293b] text-white' : 'text-[#94a3b8] hover:text-white'
          }`}
        >
          Book Ticket
        </button>
        <button
          type="button"
          onClick={() => setTab('tickets')}
          className={`cursor-pointer rounded py-1 ${
            tab === 'tickets' ? 'bg-[#1e293b] text-white' : 'text-[#94a3b8] hover:text-white'
          }`}
        >
          My Tickets ({tickets.length})
        </button>
      </div>

      {tab === 'book' ? (
        <>
          {/* Mode selector */}
          <div className="grid grid-cols-3 gap-1">
            {(['flight', 'train', 'bus'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setMode(m);
                  setSeatNumber(getSeatsForMode(m)[0]);
                }}
                className={`cursor-pointer rounded-lg border py-1.5 text-[10px] font-bold transition-colors ${
                  mode === m
                    ? 'border-[#38bdf8] bg-[#0c4a6e]/65 text-white'
                    : 'border-[#334155] bg-[#1e293b] text-[#cbd5e1] hover:border-[#475569]'
                }`}
              >
                {m === 'flight' ? '✈ Flight' : m === 'train' ? '🚆 Train' : '🚌 Bus'}
              </button>
            ))}
          </div>

          {/* Origin & Destination States */}
          <div className="space-y-1.5 rounded-xl border border-[#334155] bg-[#131d2d] p-2">
            <div>
              <label className="block text-[9px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                Origin State ({MODE_LABELS[mode].hubNoun})
              </label>
              <select
                aria-label="Origin State"
                value={originStateId}
                onChange={(e) => setOriginStateId(e.target.value as StateId)}
                className="mt-0.5 w-full cursor-pointer rounded border border-[#334155] bg-[#1e293b] px-2 py-1 text-[10px] font-semibold text-white outline-none"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.capital})
                  </option>
                ))}
              </select>
              <div className="mt-0.5 truncate text-[9px] text-[#7dd3fc]">{originHub.name}</div>
            </div>

            <div>
              <label className="block text-[9px] font-semibold uppercase tracking-wide text-[#94a3b8]">
                Destination State
              </label>
              <select
                aria-label="Destination State"
                value={destStateId}
                onChange={(e) => setDestStateId(e.target.value as StateId)}
                className="mt-0.5 w-full cursor-pointer rounded border border-[#334155] bg-[#1e293b] px-2 py-1 text-[10px] font-semibold text-white outline-none"
              >
                {INDIAN_STATES.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.name} ({st.capital})
                  </option>
                ))}
              </select>
              <div className="mt-0.5 truncate text-[9px] text-[#fde68a]">{destHub.name}</div>
            </div>
          </div>

          {/* Departure Date & Time Selector */}
          <div className="rounded-xl border border-[#334155] bg-[#131d2d] p-2">
            <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-wide text-[#94a3b8]">
              <span>Departure Date &amp; Time</span>
              <span className="font-mono tabular-nums text-[#fbbf24]">
                {selectedSlot.timeText}
              </span>
            </div>
            <div className="mt-1 grid grid-cols-3 gap-1">
              {timeSlots.map((slot, idx) => (
                <button
                  key={slot.label}
                  type="button"
                  onClick={() => setSlotIdx(idx)}
                  className={`cursor-pointer rounded border px-1 py-1 text-[9px] font-semibold ${
                    slotIdx === idx
                      ? 'border-[#38bdf8] bg-[#0c4a6e]/70 text-white'
                      : 'border-[#334155] bg-[#1e293b] text-[#cbd5e1] hover:border-[#475569]'
                  }`}
                >
                  {slot.label}
                </button>
              ))}
            </div>
            <div className="mt-1 font-mono text-[9px] tabular-nums text-[#94a3b8]">
              Scheduled: {selectedSlot.dateText} · {selectedSlot.timeText}
            </div>
          </div>

          {/* Physical Seat Map */}
          <div className="rounded-xl border border-[#334155] bg-[#131d2d] p-2">
            <div className="flex items-center justify-between text-[9px] font-semibold uppercase tracking-wide text-[#94a3b8]">
              <span>Select Seat ({mode === 'flight' ? '4x4 Cabin' : '2x6 Coach'})</span>
              <span className="font-mono text-[10px] font-bold text-[#38bdf8]">{activeSeat}</span>
            </div>
            <div className={`mt-1.5 grid gap-1 ${mode === 'flight' ? 'grid-cols-4' : 'grid-cols-4'}`}>
              {seats.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setSeatNumber(s)}
                  className={`cursor-pointer rounded border py-1 font-mono text-[9px] font-bold ${
                    activeSeat === s
                      ? 'border-[#38bdf8] bg-[#0284c7] text-white'
                      : 'border-[#334155] bg-[#1e293b] text-[#cbd5e1] hover:border-[#38bdf8]/60'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Fare Summary & Issue Digital Ticket */}
          <div className="rounded-xl border border-[#334155] bg-[#0f172a] p-2 text-[10px]">
            <div className="flex items-center justify-between text-[#cbd5e1]">
              <span>{quote.gateOrPlatform} · {quote.distanceKm} km</span>
              <span className="font-mono font-bold tabular-nums text-[#4ade80]">₹{quote.fareRs.toLocaleString('en-IN')}</span>
            </div>
            <div className="mt-0.5 text-[9px] text-[#94a3b8]">
              No teleport: drive or walk to {originHub.name} to check in and board.
            </div>
            <button
              type="button"
              disabled={sameHub || !canAfford}
              onClick={() => {
                onBookTicket({
                  mode,
                  originStateId,
                  destStateId,
                  departureDay: selectedSlot.day,
                  departureHour: selectedSlot.hour,
                  seatNumber: activeSeat,
                });
                setTab('tickets');
              }}
              className="mt-2 w-full cursor-pointer rounded-lg bg-[#0284c7] py-1.5 text-[11px] font-bold text-white hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:bg-[#334155] disabled:text-[#94a3b8]"
            >
              {sameHub
                ? 'Select a different Destination'
                : !canAfford
                  ? `Need ₹${quote.fareRs.toLocaleString('en-IN')} in Bank`
                  : `Book Ticket · ₹${quote.fareRs.toLocaleString('en-IN')}`}
            </button>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          {tickets.length === 0 ? (
            <div className="rounded-xl border border-[#334155] bg-[#131d2d] p-4 text-center text-[10px] text-[#94a3b8]">
              No tickets booked yet. Book a Flight, Train, or Bus ticket, then travel to your origin terminal to board physically.
            </div>
          ) : (
            tickets.map((tkt) => {
              const isSelected = tkt.id === snap.activeTicketId;
              const isActive = tkt.status !== 'completed';
              return (
                <div
                  key={tkt.id}
                  onClick={() => onSelectTicket(tkt.id)}
                  className={`cursor-pointer rounded-xl border p-2.5 text-[10px] transition-colors ${
                    isSelected
                      ? 'border-[#38bdf8] bg-[#0c4a6e]/40'
                      : 'border-[#334155] bg-[#131d2d] hover:border-[#475569]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-mono">
                    <span className="font-bold text-white">{tkt.pnr}</span>
                    <span className="text-[9px] font-bold text-[#fbbf24]">
                      {STATUS_LABELS[tkt.status]}
                    </span>
                  </div>
                  <div className="mt-1 font-semibold text-[#e2e8f0]">
                    {tkt.originStateName} → {tkt.destStateName}
                  </div>
                  <div className="mt-0.5 text-[9px] text-[#94a3b8]">
                    {tkt.originTerminalName} → {tkt.destTerminalName}
                  </div>
                  <div className="mt-1.5 grid grid-cols-2 gap-1 rounded border border-[#334155]/80 bg-[#0b1220] p-1.5 font-mono text-[9px] tabular-nums text-[#cbd5e1]">
                    <span>{tkt.departureDateLabel}</span>
                    <span className="text-right text-[#7dd3fc]">{tkt.departureTimeLabel}</span>
                    <span>{tkt.gateOrPlatform}</span>
                    <span className="text-right text-[#4ade80]">Seat {tkt.seatNumber}</span>
                  </div>
                  {isActive && (
                    <div className="mt-1.5 flex items-center justify-between gap-2 text-[9px]">
                      <span className="text-[#94a3b8]">
                        {tkt.status === 'booked'
                          ? `Go to ${tkt.originTerminalName} check-in`
                          : tkt.status === 'checked_in'
                            ? `Walk out ${tkt.gateOrPlatform} & board`
                            : tkt.status === 'boarded'
                              ? `Sit in Seat ${tkt.seatNumber}`
                              : tkt.status === 'arrived'
                                ? `Walk out onto ${tkt.destTerminalName}`
                                : `Hold position`}
                      </span>
                      {(tkt.status === 'booked' || tkt.status === 'checked_in') && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onCancelTicket(tkt.id);
                          }}
                          className="cursor-pointer rounded border border-[#fb7185]/40 bg-[#4c0519]/60 px-1.5 py-0.5 text-[9px] font-semibold text-[#fda4af] hover:bg-[#881337]"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
