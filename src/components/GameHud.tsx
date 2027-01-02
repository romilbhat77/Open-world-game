import { useEffect, useState } from 'react';
import { SCHOOL_SYLLABUS } from '../game/indiaStates';
import {
  DEFAULT_KEYBINDS,
  formatKeyCode,
  KEYBIND_LABELS,
  KeybindAction,
} from '../game/keybinds';
import { HudSnapshot } from '../game/types';
import { formatDistanceMeters } from '../game/worldAddresses';

interface GameHudProps {
  snap: HudSnapshot;
  phoneOpen: boolean;
  onTogglePhone: () => void;
  onToggleSettings: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onToggleVehicle: () => void;
  onExitTrain: () => void;
  onExitRide: () => void;
  onChangeFloor: (delta: number) => void;
  onJumpFloor: (floor: number) => void;
  onStandUpClassroom: () => void;
  onTalkToPerson: () => void;
  onRespawnHome: () => void;
  onSetKeybind?: (action: KeybindAction, code: string) => void;
  onResetKeybinds?: () => void;
  onSetHandAction?: (action: 'none' | 'pickup' | 'curls' | 'pushups' | 'jacks' | 'stretch' | 'wave' | 'clap') => void;
  onDropHeldItem?: () => void;
  onUseHeldItem?: () => void;
  onPayCounterItem?: () => void;
  onConstructionAction?: (action: 'pickup' | 'build', pile?: 'bricks' | 'sand' | 'stones') => void;
  onWaitUntilDeparture?: () => void;
  onOpenMaps?: () => void;
  onClearGpsWaypoint?: () => void;
  onSelectLiftFloor?: (floor: number) => void;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function GameHud({
  snap,
  phoneOpen,
  onTogglePhone,
  onToggleSettings,
  onToggleMute,
  onTogglePause: _onTogglePause,
  onToggleVehicle,
  onExitTrain,
  onExitRide,
  onChangeFloor,
  onJumpFloor,
  onStandUpClassroom,
  onTalkToPerson: _onTalkToPerson,
  onRespawnHome,
  onSetKeybind,
  onResetKeybinds,
  onSetHandAction,
  onDropHeldItem,
  onUseHeldItem,
  onPayCounterItem: _onPayCounterItem,
  onConstructionAction,
  onWaitUntilDeparture,
  onOpenMaps,
  onClearGpsWaypoint,
  onSelectLiftFloor,
}: GameHudProps) {
  const [selectedQuizChoice, setSelectedQuizChoice] = useState<number | null>(null);
  const [controlsOpen, setControlsOpen] = useState(false);
  const [handsOpen, setHandsOpen] = useState(false);
  const [editingKeys, setEditingKeys] = useState(false);
  const [rebindingAction, setRebindingAction] = useState<KeybindAction | null>(null);

  const handsKeyLabel = formatKeyCode((snap.keybinds ?? DEFAULT_KEYBINDS).hands);

  useEffect(() => {
    const onHandsShortcut = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      if (rebindingAction) return;
      const kb = snap.keybinds ?? DEFAULT_KEYBINDS;
      if (e.code === kb.hands && !e.repeat) {
        setHandsOpen((o) => !o);
        setControlsOpen(false);
      } else if (e.code === 'Escape') {
        setHandsOpen(false);
        setControlsOpen(false);
      }
    };
    window.addEventListener('keydown', onHandsShortcut);
    return () => window.removeEventListener('keydown', onHandsShortcut);
  }, [rebindingAction, snap.keybinds]);

  useEffect(() => {
    if (!rebindingAction) return;
    const onCaptureKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setRebindingAction(null);
        return;
      }
      if (e.code) {
        onSetKeybind?.(rebindingAction, e.code);
      }
      setRebindingAction(null);
    };
    window.addEventListener('keydown', onCaptureKey, true);
    return () => window.removeEventListener('keydown', onCaptureKey, true);
  }, [rebindingAction, onSetKeybind]);

  const activeKeybinds = snap.keybinds ?? DEFAULT_KEYBINDS;
  const diveKeyLabel = formatKeyCode(activeKeybinds.diveDescend);
  const riseKeyLabel = formatKeyCode(activeKeybinds.jumpBoost);
  const sprintKeyLabel = formatKeyCode(activeKeybinds.sprint);
  const interactKeyLabel = formatKeyCode(activeKeybinds.interact);
  const rescueElapsed = snap.rescueElapsedSec ?? 0;

  const inside = Boolean(snap.insideBuildingName);
  const multiFloor = inside && snap.totalFloors >= 2;
  const activeLesson =
    snap.classroomSeatedGrade !== null
      ? SCHOOL_SYLLABUS.find((c) => c.grade === snap.classroomSeatedGrade) ?? SCHOOL_SYLLABUS[0]
      : null;

  const canRideTrain = !inside && !snap.trainRiding && snap.playerMode === 'on_foot' && snap.trainNearby;
  const canBoardRide = !inside && !snap.trainRiding && !snap.activeRideName && snap.playerMode === 'on_foot' && Boolean(snap.nearbyRideName);
  const canUseDoor = !inside && !snap.trainRiding && !snap.activeRideName && snap.playerMode === 'on_foot' && Boolean(snap.nearbyDoorPrompt);
  const canShopCounter =
    !inside &&
    !snap.trainRiding &&
    !snap.activeRideName &&
    snap.playerMode === 'on_foot' &&
    !canUseDoor &&
    Boolean(snap.insideShop?.nearCounter);
  const canEnterVehicle =
    !inside &&
    !snap.trainRiding &&
    !snap.activeRideName &&
    snap.playerMode === 'on_foot' &&
    Boolean(snap.nearbyVehicleName) &&
    !canUseDoor &&
    !canShopCounter &&
    !canRideTrain &&
    !canBoardRide;

  const activeTicket =
    snap.tickets?.find((t) => t.id === snap.activeTicketId && t.status !== 'completed') ??
    snap.tickets?.find((t) => t.status !== 'completed') ??
    null;

  const canStandOrSitBoarded = Boolean(
    snap.boardedTransit &&
      (snap.boardedTransit.phase === 'waiting_departure' ||
        snap.boardedTransit.phase === 'arrived' ||
        (snap.boardedTransit.phase === 'walk_aisle' && snap.boardedTransit.nearSeatId)),
  );
  const canTravelAction =
    !canUseDoor &&
    Boolean(snap.travelActionPrompt) &&
    (snap.travelActionPrompt!.kind === 'checkin' ||
      snap.travelActionPrompt!.kind === 'board' ||
      snap.travelActionPrompt!.kind === 'sit_seat' ||
      snap.travelActionPrompt!.kind === 'wrong_seat' ||
      snap.travelActionPrompt!.kind === 'wait_lounge' ||
      snap.travelActionPrompt!.kind === 'disembark');

  const centerPromptLabel = snap.transitionLabel
    ? snap.transitionLabel
    : snap.boardedTransit && snap.boardedTransit.phase === 'arrived'
      ? `Stand & Walk Out (${snap.boardedTransit.destTerminalName})`
      : snap.boardedTransit && snap.boardedTransit.phase === 'waiting_departure'
        ? `Stand Up From Seat ${snap.boardedTransit.seatNumber}`
        : canUseDoor && snap.nearbyDoorPrompt
          ? snap.nearbyDoorPrompt.isOpen
            ? 'Close Door'
            : 'Open Door'
          : !inside && snap.nearbyLiftPrompt
            ? snap.nearbyLiftPrompt.insideCab
              ? `Next Floor · Lift (Floor ${snap.nearbyLiftPrompt.cabFloor === 1 ? 'G' : snap.nearbyLiftPrompt.cabFloor})`
              : snap.nearbyLiftPrompt.cabFloor === snap.nearbyLiftPrompt.currentFloor
                ? snap.nearbyLiftPrompt.state === 'doors_open'
                  ? 'Close Lift Doors'
                  : 'Open Lift Doors'
                : `Call Lift (Now Floor ${snap.nearbyLiftPrompt.cabFloor === 1 ? 'G' : snap.nearbyLiftPrompt.cabFloor})`
            : canTravelAction && snap.travelActionPrompt
            ? snap.travelActionPrompt.label
            : snap.playerPosture === 'lying'
              ? `Wake Up (${snap.sleepPoseLabel || 'Sleeping'})`
              : snap.playerPosture === 'sitting'
                ? 'Stand Up'
                : snap.ridingHorse
                  ? `Dismount ${snap.ridingHorseLabel || 'Estate Horse'}`
                  : snap.nearMainGate
                    ? snap.mainGateOpen
                      ? 'Close Estate Main Gate'
                      : 'Open Estate Main Gate'
                    : snap.nearHorse
                      ? 'Ride Estate Horse'
                      : snap.nearWindowsPc
                        ? 'Use Windows 11 PC'
                        : snap.nearMacLaptop
                          ? 'Use MacBook Pro'
                          : snap.nearBookshelf
                            ? 'Read / Write Books (Library)'
                            : snap.nearDressingRoom
                              ? 'Change Outfit / Wardrobe'
                              : snap.nearRemote && !snap.holdingRemote
                                ? 'Pick Up Airtel DTH Remote'
                                : snap.nearTv
                                  ? 'Control Airtel Digital TV'
                                  : snap.nearBed
                                    ? 'Lie Down / Rest'
                                    : snap.nearChair
                                      ? 'Sit on Sofa'
                                      : inside && snap.nearGardenCar
                                        ? 'Drive Ferrari F8 to City'
                                        : canShopCounter && snap.insideShop
                  ? snap.heldItemInfo && !snap.heldItemInfo.paid
                    ? `Pay ₹${snap.heldItemInfo.price} for ${snap.heldItemInfo.name}`
                    : `Talk to ${snap.insideShop.shopkeeperName}`
                  : snap.trainRiding
                    ? `Exit Express Train (${snap.trainToName} · ${formatClock(snap.trainEtaSec)})`
                    : snap.activeRideName
                      ? `Exit ${snap.activeRideName}`
                      : canRideTrain
                        ? 'Board National Express Train'
                        : canBoardRide
                          ? `Ride ${snap.nearbyRideName}`
                          : canEnterVehicle
                            ? `Drive ${snap.nearbyVehicleName}`
                            : !inside && snap.playerMode === 'on_foot' && snap.construction?.nearPile
                              ? `Pick up ${snap.construction.nearPile === 'bricks' ? 'Bricks' : snap.construction.nearPile === 'sand' ? 'Sand' : 'Stones'}`
                              : !inside &&
                                  snap.playerMode === 'on_foot' &&
                                  snap.construction?.nearBuildPad &&
                                  snap.construction.nearSiteStage < snap.construction.nearSiteMaxStage
                                ? `Build ${snap.construction.nextStageLabel}`
                                : null;

  return (
    <div className="pointer-events-none absolute inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* Full-screen blackout drowning & rescue sequence */}
      {snap.rescuePhase === 'blackout' && (
        <div className="pointer-events-auto fixed inset-0 z-50 flex flex-col items-center justify-center bg-black px-6 text-center text-[#e2e8f0]">
          <div className="text-sm font-semibold tracking-wide text-[#94a3b8]">
            {rescueElapsed < 12
              ? 'Everything goes dark as water rushes around you...'
              : 'You hear a crowd rushing toward the shore...'}
          </div>
          <div className="mt-2 font-mono text-xs tabular-nums text-[#64748b]">
            {Math.min(24, Math.floor(rescueElapsed))}s / 24s
          </div>
        </div>
      )}

      {/* World-projected floating popups */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {snap.popups.map((p) => (
          <div
            key={p.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 font-mono text-sm font-bold tabular-nums sm:text-base"
            style={{
              left: `${p.x}px`,
              top: `${p.y}px`,
              color: p.color,
              opacity: Math.min(1, p.life * 1.4),
              textShadow: '0 2px 6px rgba(10,16,22,0.85)',
            }}
          >
            {p.text}
          </div>
        ))}
      </div>

      {/* Compact live FPS & Draw Calls corner badge (verify < 300 draw calls) */}
      {snap.phase === 'playing' && !snap.showPerfOverlay && (
        <div
          className="pointer-events-none fixed top-[60px] right-4 z-20 flex items-center gap-2.5 rounded-lg border border-[#38bdf8]/35 bg-[#0d161d]/88 px-2.5 py-1 font-mono text-[10px] tabular-nums text-[#e0f2fe] shadow-md"
          title="Live FPS and Renderer Draw Calls"
        >
          <span>
            <span className="text-[#9fb2c3]">FPS </span>
            <span className={`font-bold ${snap.perfStats.fps >= 50 ? 'text-[#4ade80]' : snap.perfStats.fps >= 30 ? 'text-[#fde047]' : 'text-[#fb7185]'}`}>
              {snap.perfStats.fps}
            </span>
          </span>
          <span className="h-2.5 w-px bg-[#f4efe6]/20" />
          <span>
            <span className="text-[#9fb2c3]">Draws </span>
            <span className={`font-bold ${snap.perfStats.drawCalls < 200 ? 'text-[#4ade80]' : snap.perfStats.drawCalls <= 350 ? 'text-[#fde047]' : 'text-[#fb7185]'}`}>
              {snap.perfStats.drawCalls}
            </span>
          </span>
          {snap.perfStats.watchdogCulprit && (
            <>
              <span className="h-2.5 w-px bg-[#f4efe6]/20" />
              <span className="font-bold text-[#fbbf24]">
                [SLOW] {snap.perfStats.watchdogCulprit}
                {snap.perfStats.watchdogCulpritMs != null ? ` (${Math.round(snap.perfStats.watchdogCulpritMs)}ms)` : ''}
              </span>
            </>
          )}
        </div>
      )}

      {/* Optional toggleable FPS & frame-time debug overlay (strictly OFF by default) */}
      {snap.showPerfOverlay && (
        <div className="pointer-events-none fixed top-20 right-4 z-30 rounded-xl border border-[#38bdf8]/40 bg-[#0d161d]/92 px-3 py-2 font-mono text-[11px] tabular-nums text-[#e0f2fe] shadow-lg">
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">FPS</span>
            <span className={`font-bold ${snap.perfStats.fps >= 50 ? 'text-[#4ade80]' : snap.perfStats.fps >= 30 ? 'text-[#fde047]' : 'text-[#fb7185]'}`}>
              {snap.perfStats.fps}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Frame</span>
            <span>{snap.perfStats.frameMs} ms</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Physics</span>
            <span>{snap.perfStats.physicsMs} ms</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">World</span>
            <span>{snap.perfStats.worldMs ?? 0} ms</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">NPC/AI</span>
            <span>{snap.perfStats.npcMs ?? 0} ms</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Render</span>
            <span>{snap.perfStats.renderMs ?? 0} ms</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">UI Sync</span>
            <span>{snap.perfStats.uiSyncMs ?? 0} ms</span>
          </div>
          {snap.perfStats.watchdogCulprit && (
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#fbbf24]">[SLOW_SUBSYSTEM]</span>
              <span className="font-bold text-[#fbbf24]">
                {snap.perfStats.watchdogCulprit}
                {snap.perfStats.watchdogCulpritMs != null ? ` (${snap.perfStats.watchdogCulpritMs}ms)` : ''}
              </span>
            </div>
          )}
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Draws</span>
            <span className={snap.perfStats.drawCalls < 200 ? 'text-[#4ade80]' : snap.perfStats.drawCalls <= 350 ? 'text-[#fde047]' : 'text-[#fb7185]'}>
              {snap.perfStats.drawCalls}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Geometries</span>
            <span>{snap.perfStats.geometries}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Tris</span>
            <span>{snap.perfStats.triangles.toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Chunks</span>
            <span>{snap.perfStats.activeChunks}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Preset</span>
            <span className="uppercase">{snap.qualityPreset === 'low' ? '4GB Ultra' : snap.qualityPreset}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <span className="text-[#9fb2c3]">Air ρ</span>
            <span>{snap.activeAirDensityKgM3} kg/m³</span>
          </div>
          {(() => {
            const memMb = (performance as unknown as { memory?: { usedJSHeapSize?: number } })?.memory?.usedJSHeapSize;
            if (!memMb) return null;
            const mb = Math.round(memMb / (1024 * 1024));
            return (
              <div className="flex items-center justify-between gap-4">
                <span className="text-[#9fb2c3]">Heap</span>
                <span className={mb < 650 ? 'text-[#4ade80]' : 'text-[#fbbf24]'}>{mb} MB</span>
              </div>
            );
          })()}
        </div>
      )}

      {/* Optional toggleable Texel Density & VRAM debug overlay (strictly OFF by default, F4) */}
      {snap.showTexelOverlay && (
        <div className="pointer-events-none fixed bottom-28 right-4 z-30 w-64 rounded-xl border border-[#f59e0b]/45 bg-[#0d161d]/94 p-2.5 font-mono text-[10px] tabular-nums text-[#fef3c7] shadow-lg">
          <div className="flex items-center justify-between border-b border-[#f4efe6]/12 pb-1 text-[10px] font-bold uppercase tracking-wide text-[#fbbf24]">
            <span>Texel Density (F4)</span>
            <span>{snap.texelStats.anisotropy}×/{snap.texelStats.maxAnisotropy}×</span>
          </div>
          <div className="mt-1.5 space-y-1">
            {snap.texelStats.entries.map((entry) => (
              <div key={entry.surface} className="flex items-center justify-between gap-2">
                <span className="truncate text-[#cfd7df]">{entry.surface}</span>
                <span className={entry.ok ? 'text-[#4ade80]' : 'text-[#fde047]'}>
                  {entry.actualPxPerM}/{entry.targetPxPerM} px/m
                </span>
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex items-center justify-between border-t border-[#f4efe6]/12 pt-1 text-[10px] text-[#9fb2c3]">
            <span>Est. VRAM</span>
            <span className={snap.texelStats.estimatedVramMb <= snap.texelStats.vramBudgetMb ? 'text-[#4ade80]' : 'text-[#fb7185]'}>
              {snap.texelStats.estimatedVramMb} / {snap.texelStats.vramBudgetMb} MB
            </span>
          </div>
        </div>
      )}

      {/* Subtle peripheral speed vignette / motion cue above 95 km/h (GPU opacity only) */}
      {snap.playerMode === 'vehicle' && !inside && snap.speedKmh > 95 && (
        <div
          className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-150"
          style={{
            opacity: Math.min(0.42, (snap.speedKmh - 95) / 170),
            background: 'radial-gradient(circle at center, transparent 58%, rgba(8, 15, 24, 0.72) 100%)',
          }}
        />
      )}

      {/* Interactive Classes 1st–12th Real-World Syllabus & Quiz Overlay */}
      {activeLesson && (
        <div className="pointer-events-auto fixed top-1/2 left-1/2 z-30 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-[#4ade80]/70 bg-[#10261c]/96 p-4 text-[#f8fafc] shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#4ade80]">
                {activeLesson.gradeLabel} · {activeLesson.subject}
              </div>
              <div className="text-base font-bold text-[#fde68a]">{activeLesson.topic}</div>
              <div className="text-[10px] text-[#bbf7d0]">Teacher: {activeLesson.teacherName}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedQuizChoice(null);
                onStandUpClassroom();
              }}
              className="cursor-pointer rounded-lg bg-[#1e293b] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#334155]"
            >
              Stand Up
            </button>
          </div>

          <div className="mt-3 rounded-xl border border-[#fde68a]/35 bg-[#0a1a13] px-3 py-2 font-mono text-xs font-bold text-[#7dd3fc]">
            {activeLesson.formulaOrFact}
          </div>

          <ul className="mt-2.5 space-y-1.5 text-xs leading-snug text-[#e2e8f0]">
            {activeLesson.keyPoints.map((pt, i) => (
              <li key={i}>• {pt}</li>
            ))}
          </ul>

          <div className="mt-3 border-t border-[#f4efe6]/14 pt-2.5">
            <div className="text-[11px] font-semibold text-[#fde68a]">
              Quick Check: {activeLesson.quiz.question}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {activeLesson.quiz.options.map((opt, idx) => {
                const picked = selectedQuizChoice === idx;
                const correct = idx === activeLesson.quiz.correctIdx;
                let cls = 'border-[#334155] bg-[#1e293b] text-white hover:border-[#4ade80]';
                if (selectedQuizChoice !== null) {
                  if (correct) cls = 'border-[#4ade80] bg-[#14532d] text-[#dcfce7]';
                  else if (picked) cls = 'border-[#fb7185] bg-[#4c0519] text-[#ffe4e6]';
                }
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setSelectedQuizChoice(idx)}
                    className={`cursor-pointer rounded-lg border px-2 py-1.5 text-[11px] font-medium ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {selectedQuizChoice !== null && (
              <div className="mt-2 text-[11px] text-[#bbf7d0]">
                {selectedQuizChoice === activeLesson.quiz.correctIdx ? 'Correct! ' : 'Not quite. '}
                {activeLesson.quiz.explanation}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Top perimeter clusters */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-left: Persistent Calendar Date, Time, Colony Address & Active GPS Route */}
        <div className="flex max-w-[275px] flex-col items-start gap-1.5">
          <div className="rounded-xl border border-[#f4efe6]/16 bg-[#16222c]/92 px-3 py-1.5 text-[#f4efe6] shadow-md">
            <div className="font-mono text-[11px] font-bold tracking-wide text-[#f2c46d] tabular-nums">
              {snap.calendarDateLabel}
            </div>
            <div className="flex items-center gap-2 font-mono text-[10px] text-[#cbd5e1] tabular-nums">
              <span>{snap.clockTimeLabel}</span>
              <span className="text-[#7dd3fc]">· {snap.seasonLabel}</span>
            </div>
          </div>

          <div className="pointer-events-auto flex w-full items-center justify-between gap-2 rounded-xl border border-[#f4efe6]/16 bg-[#16222c]/92 px-2.5 py-1.5 text-[#f4efe6] shadow-md">
            <div className="min-w-0">
              <div className="truncate text-[11px] font-semibold text-[#e2e8f0]">
                {snap.currentColonyName || snap.districtLabel}
              </div>
              <div className="truncate text-[10px] text-[#94a3b8] tabular-nums">
                {snap.nearestAddressLabel || `${snap.currentDistrictName}, ${snap.stateName}`}
              </div>
            </div>
            {onOpenMaps && (
              <button
                type="button"
                onClick={onOpenMaps}
                title="Open Phone GPS Map"
                className="flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-[#4ade80]/50 bg-[#0b2318] px-2.5 py-1 text-[11px] font-semibold text-[#86efac] transition-colors hover:bg-[#14532d]"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" />
                  <line x1="9" y1="3" x2="9" y2="18" />
                  <line x1="15" y1="6" x2="15" y2="21" />
                </svg>
                <span className="whitespace-nowrap">Maps</span>
              </button>
            )}
          </div>

          {snap.gpsWaypoint && (
            <div className="pointer-events-auto flex w-full items-center gap-2 rounded-xl border border-[#38bdf8]/55 bg-[#082f49]/95 px-2.5 py-2 text-[#e0f2fe] shadow-lg">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0c4a6e] text-[#38bdf8]"
                style={{ transform: `rotate(${Math.round(snap.gpsBearingDeg)}deg)` }}
                aria-hidden="true"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor">
                  <path d="M12 2L19 20l-7-3.5L5 20 12 2z" />
                </svg>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <span className="truncate text-[11px] font-semibold text-white">
                    {snap.gpsWaypoint.name}
                  </span>
                  <span className="shrink-0 font-mono text-[11px] font-bold text-[#38bdf8] tabular-nums">
                    {formatDistanceMeters(snap.gpsDistanceM)}
                  </span>
                </div>
                <div className="truncate text-[10px] text-[#bae6fd]">
                  {snap.gpsWaypoint.fullAddress}
                </div>
              </div>
              {onClearGpsWaypoint && (
                <button
                  type="button"
                  onClick={onClearGpsWaypoint}
                  aria-label="Clear GPS route"
                  className="shrink-0 cursor-pointer rounded-md border border-[#38bdf8]/35 bg-[#0f172a] px-2 py-1 text-[10px] font-semibold text-[#cbd5e1] hover:bg-[#1e293b] hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {multiFloor && (
            <div className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-[#f4efe6]/16 bg-[#16222c]/92 px-3 py-2 text-[#f4efe6] shadow-md">
              <span className="font-mono text-xs font-semibold tabular-nums text-[#f2c46d]">
                F{snap.currentFloor}/{snap.totalFloors}
              </span>
              <select
                aria-label="Choose floor"
                value={snap.currentFloor}
                onChange={(e) => {
                  setSelectedQuizChoice(null);
                  onJumpFloor(Number(e.target.value));
                }}
                className="cursor-pointer rounded border border-[#f4efe6]/20 bg-[#223442] px-1.5 py-0.5 text-[10px] font-semibold text-[#38bdf8] outline-none"
              >
                {Array.from({ length: snap.totalFloors }, (_, i) => i + 1).map((f) => (
                  <option key={f} value={f}>
                    {snap.insideBuildingKind === 'school' && f <= 12
                      ? `Floor ${f} (Class ${f})`
                      : `Floor ${f}`}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setSelectedQuizChoice(null);
                  onChangeFloor(-1);
                }}
                disabled={snap.currentFloor <= 1}
                aria-label="Elevator down one floor"
                className="flex h-6 w-7 cursor-pointer items-center justify-center rounded border border-[#f4efe6]/20 bg-[#223442] text-[10px] font-bold text-[#f4efe6] hover:border-[#38bdf8] disabled:opacity-40"
              >
                ▼
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedQuizChoice(null);
                  onChangeFloor(1);
                }}
                disabled={snap.currentFloor >= snap.totalFloors}
                aria-label="Elevator up one floor"
                className="flex h-6 w-7 cursor-pointer items-center justify-center rounded border border-[#f4efe6]/20 bg-[#223442] text-[10px] font-bold text-[#f4efe6] hover:border-[#38bdf8] disabled:opacity-40"
              >
                ▲
              </button>
            </div>
          )}
        </div>

        {/* Top-center: Wanted Pursuit Stars, Driver Shout Alert, Flight Status, Booked Ride, Gym Reps, Prayer Ambience */}
        <div className="flex flex-col items-center gap-1.5">
          {(snap.wantedLevel ?? 0) > 0 && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#ef4444] bg-[#450a0a]/95 px-3.5 py-1.5 text-xs font-bold tracking-wide text-[#fecaca] shadow-xl">
              <span className="uppercase text-[#fca5a5]">Police Alert</span>
              <span className="font-mono text-sm tracking-widest text-[#fde047]">
                {'★'.repeat(Math.min(5, snap.wantedLevel ?? 0))}
                <span className="text-[#7f1d1d]">
                  {'★'.repeat(Math.max(0, 5 - (snap.wantedLevel ?? 0)))}
                </span>
              </span>
              {snap.wantedReason && (
                <span className="text-[10px] font-semibold text-[#fecdd3]">· {snap.wantedReason}</span>
              )}
            </div>
          )}
          {snap.waterWarning && snap.isSwimming && snap.rescuePhase !== 'blackout' && (
            <div className="max-w-md rounded-xl border-2 border-[#f59e0b] bg-[#451a03]/95 px-4 py-2 text-center text-[#fef3c7] shadow-xl">
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#fbbf24]">
                Exhaustion Warning ·{' '}
                <span className="font-mono tabular-nums">
                  {Math.floor(snap.waterExposureSec ?? 0)}s in water
                </span>
              </div>
              <div className="mt-0.5 text-xs font-semibold leading-snug text-white">
                {snap.waterWarning}
              </div>
            </div>
          )}
          {snap.trafficAlert && (
            <div className="max-w-md rounded-xl border-2 border-[#fb7185] bg-[#4c0519]/95 px-4 py-2 text-center text-[#fff1f2] shadow-xl">
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#fda4af]">
                📯 {snap.trafficAlert.vehicleName} · {snap.trafficAlert.language}
              </div>
              <div className="mt-0.5 text-sm font-bold leading-snug text-white">
                “{snap.trafficAlert.shoutText}”
              </div>
            </div>
          )}
          {snap.insideTerminalName && !snap.boardedTransit && (
            <div className="rounded-xl border border-[#38bdf8]/45 bg-[#111c26]/92 px-3.5 py-1 text-center text-xs font-semibold text-[#e0f2fe] shadow-md">
              Inside {snap.insideTerminalName}
            </div>
          )}
          {snap.boardedTransit &&
            (snap.boardedTransit.phase === 'departing' ||
              snap.boardedTransit.phase === 'cruising' ||
              snap.boardedTransit.phase === 'arriving' ||
              snap.boardedTransit.phase === 'door_closing') && (
              <div className="w-[280px] rounded-xl border border-[#38bdf8]/70 bg-[#082f49]/95 px-3.5 py-2 text-center text-xs font-semibold text-[#e0f2fe] shadow-md">
                <div className="flex items-center justify-between">
                  <span className="truncate">
                    {snap.boardedTransit.mode === 'flight' ? '✈' : snap.boardedTransit.mode === 'train' ? '🚆' : '🚌'}{' '}
                    To {snap.boardedTransit.destStateName}
                  </span>
                  <span className="ml-2 font-mono tabular-nums text-[#fbbf24]">{snap.boardedTransit.etaSec}s</span>
                </div>
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#0f172a]">
                  <div className="h-full bg-[#38bdf8]" style={{ width: `${Math.round(snap.boardedTransit.progress * 100)}%` }} />
                </div>
                <div className="mt-1 flex justify-between font-mono text-[10px] tabular-nums text-[#7dd3fc]">
                  <span>Seat {snap.boardedTransit.seatNumber}</span>
                  <span>
                    {snap.boardedTransit.mode === 'flight' ? `${snap.altitudeM}m · ` : ''}
                    {snap.speedKmh} km/h
                  </span>
                </div>
              </div>
            )}
          {activeTicket && !snap.boardedTransit && (
            <div className="max-w-sm rounded-xl border border-[#38bdf8]/55 bg-[#0f1922]/94 px-3.5 py-1.5 text-center text-[11px] text-[#e2e8f0] shadow-md">
              <div className="flex items-center justify-center gap-2 font-mono font-bold text-[#7dd3fc] tabular-nums">
                <span>{activeTicket.pnr}</span>
                <span>· {activeTicket.gateOrPlatform}</span>
                <span>· Seat {activeTicket.seatNumber}</span>
                <span>· {activeTicket.departureTimeLabel}</span>
              </div>
              <div className="mt-0.5 text-[10px] text-[#fde68a]">
                {activeTicket.status === 'booked'
                  ? `Travel to ${activeTicket.originTerminalName} → Check-In Counter [E]`
                  : activeTicket.status === 'checked_in'
                    ? `Walk out rear ${activeTicket.gateOrPlatform} → Board & sit in Seat ${activeTicket.seatNumber}`
                    : `${activeTicket.originTerminalName} → ${activeTicket.destTerminalName}`}
              </div>
            </div>
          )}
          {snap.bookedRide && (
            <div className="rounded-xl border border-[#38bdf8]/60 bg-[#0c4a6e]/92 px-3.5 py-1.5 text-center text-xs font-semibold text-[#e0f2fe] shadow-md">
              <span className="text-[#fbbf24]">{snap.bookedRide.driverName}</span> driving{' '}
              {snap.bookedRide.vehicleName} ·{' '}
              <span className="font-mono tabular-nums">
                {snap.bookedRide.phase === 'approaching'
                  ? `${Math.round(snap.bookedRide.distanceM)}m away`
                  : snap.bookedRide.phase === 'waiting'
                    ? 'Waiting — Press E to board'
                    : `To ${snap.bookedRide.destinationName}`}
              </span>
            </div>
          )}
          {snap.gymActiveExercise && (
            <div className="rounded-xl border border-[#4ade80]/60 bg-[#14532d]/92 px-3.5 py-1.5 text-center text-xs font-semibold text-[#dcfce7] shadow-md">
              {snap.gymActiveExercise} ·{' '}
              <span className="font-mono tabular-nums text-[#fbbf24]">{snap.gymReps} reps</span>
            </div>
          )}
          {snap.prayerKind !== 'none' && (
            <div className="rounded-xl border border-[#fbbf24]/50 bg-[#1e293b]/92 px-3.5 py-1.5 text-center text-xs font-semibold text-[#fef3c7] shadow-md">
              ♪ {snap.prayerLabel} Playing
            </div>
          )}
          {snap.shopWarning && (
            <div className="max-w-md rounded-xl border-2 border-[#ef4444] bg-[#450a0a]/95 px-4 py-2 text-center text-xs font-bold text-[#fecaca] shadow-xl">
              {snap.shopWarning}
            </div>
          )}
          {snap.shopkeeperGreeting && (
            <div className="max-w-md rounded-xl border border-[#f2c46d]/65 bg-[#13202b]/95 px-4 py-2 text-center shadow-lg">
              <div className="text-[10px] font-bold uppercase tracking-wider text-[#f2c46d]">
                {snap.insideShop?.name ?? 'Shopkeeper'}
              </div>
              <div className="mt-0.5 text-xs font-semibold text-white">
                {snap.shopkeeperGreeting}
              </div>
            </div>
          )}
          {snap.insideShop && !snap.shopkeeperGreeting && (
            <div className="rounded-xl border border-[#38bdf8]/45 bg-[#111c26]/90 px-3.5 py-1 text-center text-xs font-semibold text-[#e0f2fe] shadow-md">
              Inside {snap.insideShop.name} · Shopkeeper: {snap.insideShop.shopkeeperName}
            </div>
          )}
          {(snap.heldItemInfo || snap.heldItemName) && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-xl border border-[#fde68a]/45 bg-[#16222c]/94 px-3 py-1.5 text-xs font-semibold text-[#fef3c7] shadow-md">
              <span>
                Holding: {snap.heldItemInfo?.name ?? snap.heldItemName}
                {snap.heldItemInfo && !snap.heldItemInfo.paid && (
                  <span className="ml-1.5 rounded bg-[#92400e] px-1.5 py-0.5 font-mono text-[10px] text-[#fde68a]">
                    Unpaid ₹{snap.heldItemInfo.price}
                  </span>
                )}
              </span>
              {snap.playerMode === 'on_foot' && snap.heldItemInfo && (
                <button
                  type="button"
                  onClick={() => onUseHeldItem?.()}
                  className="cursor-pointer rounded-md bg-[#22c55e] px-2 py-0.5 text-[10px] font-bold text-[#052e16] hover:bg-[#4ade80]"
                >
                  {snap.heldItemInfo.useLabel} (U)
                </button>
              )}
              {snap.playerMode === 'on_foot' && (
                <button
                  type="button"
                  onClick={() => onDropHeldItem?.()}
                  className="cursor-pointer rounded-md bg-[#334155] px-2 py-0.5 text-[10px] font-bold text-[#e2e8f0] hover:bg-[#475569]"
                >
                  Drop ({formatKeyCode(activeKeybinds.handDrop)})
                </button>
              )}
            </div>
          )}
          {snap.construction && (
            <div className="pointer-events-auto w-[300px] max-w-[90vw] rounded-xl border border-[#f59e0b]/55 bg-[#131e28]/94 px-3.5 py-2.5 text-[#f8fafc] shadow-xl">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="truncate text-[10px] font-bold uppercase tracking-wider text-[#fbbf24]">
                    {snap.construction.nearSiteName
                      ? `${snap.construction.nearSiteState} · Site ${snap.construction.completedSites}/${snap.construction.totalSites}`
                      : `Materials · Sites ${snap.construction.completedSites}/${snap.construction.totalSites}`}
                  </div>
                  {snap.construction.nearSiteName && (
                    <div className="truncate text-xs font-bold text-[#f8fafc]">
                      {snap.construction.nearSiteName}
                    </div>
                  )}
                </div>
                {snap.construction.nearSiteName && (
                  <span className="shrink-0 rounded bg-[#273645] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#fde68a]">
                    {snap.construction.nearSiteStage}/{snap.construction.nearSiteMaxStage}
                  </span>
                )}
              </div>
              <div className="mt-2 grid grid-cols-3 gap-1.5 text-center font-mono text-[10px]">
                <div className="rounded border border-[#f97316]/40 bg-[#1f1612] px-1.5 py-1 text-[#fdba74]">
                  Bricks <span className="font-bold text-white">{snap.construction.bricks}</span>
                </div>
                <div className="rounded border border-[#eab308]/40 bg-[#1e1b10] px-1.5 py-1 text-[#fde047]">
                  Sand <span className="font-bold text-white">{snap.construction.sand}</span>
                </div>
                <div className="rounded border border-[#94a3b8]/40 bg-[#1a2029] px-1.5 py-1 text-[#cbd5e1]">
                  Stones <span className="font-bold text-white">{snap.construction.stones}</span>
                </div>
              </div>
              {snap.construction.nearSiteName && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(['bricks', 'sand', 'stones'] as const).map((kind) => (
                    <button
                      key={kind}
                      type="button"
                      onClick={() => onConstructionAction?.('pickup', kind)}
                      className="flex-1 cursor-pointer rounded border border-[#f4efe6]/20 bg-[#1e2c38] px-1.5 py-1 text-[10px] font-semibold text-[#e2e8f0] hover:border-[#fbbf24] hover:bg-[#283a4a]"
                    >
                      + {kind === 'bricks' ? 'Bricks' : kind === 'sand' ? 'Sand' : 'Stones'}
                    </button>
                  ))}
                </div>
              )}
              {snap.construction.nearSiteName &&
                snap.construction.nearSiteStage < snap.construction.nearSiteMaxStage && (
                  <button
                    type="button"
                    onClick={() => onConstructionAction?.('build')}
                    disabled={
                      snap.construction.bricks < snap.construction.stageCost.bricks ||
                      snap.construction.sand < snap.construction.stageCost.sand ||
                      snap.construction.stones < snap.construction.stageCost.stones
                    }
                    className="mt-1.5 w-full cursor-pointer rounded-lg bg-[#f59e0b] px-2.5 py-1.5 text-[11px] font-bold text-[#111827] hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:bg-[#334155] disabled:text-[#94a3b8]"
                  >
                    Build {snap.construction.nextStageLabel} ({snap.construction.stageCost.bricks}/{snap.construction.stageCost.sand}/{snap.construction.stageCost.stones})
                  </button>
                )}
              {snap.construction.nearSiteName &&
                snap.construction.nearSiteStage >= snap.construction.nearSiteMaxStage && (
                  <div className="mt-1.5 rounded-lg border border-[#4ade80]/50 bg-[#14532d]/80 px-2 py-1 text-center text-[10px] font-bold text-[#bbf7d0]">
                    Building Completed
                  </div>
                )}
            </div>
          )}
        </div>

        {/* Top-right: Hands, Controls, Home Respawn, Phone, Settings & Audio */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setHandsOpen((o) => !o);
              setControlsOpen(false);
            }}
            aria-label="Hand actions"
            title={`Hand Actions — Exercise, Pick Up, Wave (${handsKeyLabel})`}
            className={`pointer-events-auto flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors duration-150 ${
              handsOpen || (snap.handAction && snap.handAction !== 'none')
                ? 'border-[#4ade80] bg-[#14532d] text-[#dcfce7]'
                : 'border-[#f4efe6]/20 bg-[#16222c]/90 text-[#e6dfd2] hover:bg-[#223442]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 11V6a2 2 0 0 0-4 0v4" />
              <path d="M14 10V4a2 2 0 0 0-4 0v6" />
              <path d="M10 10.5V6a2 2 0 0 0-4 0v8" />
              <path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2a8 8 0 0 1-8-8v-2a2 2 0 1 1 4 0" />
            </svg>
            <span className="hidden sm:inline">Hands</span>
          </button>

          {handsOpen && (
            <div className="pointer-events-auto absolute top-12 right-0 z-40 w-[260px] rounded-2xl border border-[#4ade80]/35 bg-[#0f1922]/96 p-3.5 text-[#f4efe6] shadow-2xl">
              <div className="flex items-center justify-between border-b border-[#f4efe6]/12 pb-2">
                <span className="text-xs font-bold tracking-wide text-[#86efac] uppercase">
                  Hand Actions ({handsKeyLabel})
                </span>
                <button
                  type="button"
                  onClick={() => setHandsOpen(false)}
                  aria-label="Close hand actions"
                  className="cursor-pointer rounded-md bg-[#223442] px-2 py-0.5 text-[11px] font-semibold text-[#f4efe6] hover:bg-[#2e4456]"
                >
                  ✕
                </button>
              </div>
              {snap.playerMode !== 'on_foot' && (
                <div className="mt-2 rounded-lg border border-[#f59e0b]/40 bg-[#451a03]/70 px-2.5 py-1.5 text-[11px] text-[#fef3c7]">
                  Step out of your vehicle to use your hands.
                </div>
              )}
              <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[11px]">
                {(
                  [
                    ['pickup', 'Pick Up Item', 'handPickup'],
                    ['curls', 'Arm Curls', 'handCurls'],
                    ['pushups', 'Push-Ups', 'handPushups'],
                    ['jacks', 'Jumping Jacks', 'handJacks'],
                    ['stretch', 'Stretch', 'handStretch'],
                    ['wave', 'Wave Hello', 'handWave'],
                    ['clap', 'Clap Hands', 'handClap'],
                    ['none', 'Stop / Relax', 'handStop'],
                  ] as Array<['none' | 'pickup' | 'curls' | 'pushups' | 'jacks' | 'stretch' | 'wave' | 'clap', string, KeybindAction]>
                ).map(([id, label, keyAction]) => {
                  const active = (snap.handAction ?? 'none') === id && id !== 'none';
                  const keyBadge = formatKeyCode(activeKeybinds[keyAction]);
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={snap.playerMode !== 'on_foot'}
                      onClick={() => onSetHandAction?.(id)}
                      className={`flex cursor-pointer items-center justify-between gap-1.5 rounded-lg border px-2 py-2 text-left font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-45 ${
                        active
                          ? 'border-[#4ade80] bg-[#14532d] text-[#dcfce7]'
                          : id === 'none'
                            ? 'border-[#f4efe6]/18 bg-[#1e293b] text-[#e2e8f0] hover:bg-[#334155]'
                            : 'border-[#f4efe6]/16 bg-[#17232d] text-[#f4efe6] hover:border-[#4ade80]/60 hover:bg-[#203240]'
                      }`}
                    >
                      <span className="truncate">{label}</span>
                      <span className="shrink-0 rounded border border-[#f2c46d]/35 bg-[#0f1922] px-1 py-0.5 font-mono text-[9px] font-bold text-[#fde68a]">
                        {keyBadge}
                      </span>
                    </button>
                  );
                })}
              </div>
              {snap.heldItemName && (
                <button
                  type="button"
                  onClick={() => onDropHeldItem?.()}
                  className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-[#fb7185]/45 bg-[#4c0519]/80 px-3 py-1.5 text-[11px] font-semibold text-[#ffe4e6] hover:bg-[#881337]"
                >
                  <span>Drop {snap.heldItemName}</span>
                  <span className="rounded border border-[#fda4af]/40 bg-[#0f1922] px-1 py-0.5 font-mono text-[9px] font-bold text-[#fecdd3]">
                    {formatKeyCode(activeKeybinds.handDrop)}
                  </span>
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setControlsOpen((o) => !o);
              setHandsOpen(false);
            }}
            aria-label="Keyboard controls"
            title="Keyboard Controls Guide"
            className={`pointer-events-auto flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors duration-150 ${
              controlsOpen
                ? 'border-[#fbbf24] bg-[#451a03] text-[#fef3c7]'
                : 'border-[#f4efe6]/20 bg-[#16222c]/90 text-[#e6dfd2] hover:bg-[#223442]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M6 13h.01M10 13h.01M14 13h.01M18 13h.01M8 16h8" />
            </svg>
            <span className="hidden sm:inline">Controls</span>
          </button>

          {controlsOpen && (
            <div className="pointer-events-auto absolute top-12 right-0 z-40 w-[310px] rounded-2xl border border-[#f2c46d]/35 bg-[#0f1922]/96 p-3.5 text-[#f4efe6] shadow-2xl sm:w-[350px]">
              <div className="flex items-center justify-between gap-2 border-b border-[#f4efe6]/12 pb-2">
                <span className="text-xs font-bold tracking-wide text-[#f2c46d] uppercase">
                  Keyboard Controls
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setRebindingAction(null);
                      setEditingKeys((v) => !v);
                    }}
                    className={`cursor-pointer rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      editingKeys
                        ? 'bg-[#f2c46d] text-[#0f1922]'
                        : 'bg-[#223442] text-[#fde68a] hover:bg-[#2e4456]'
                    }`}
                  >
                    {editingKeys ? 'Done' : 'Edit'}
                  </button>
                  {editingKeys && (
                    <button
                      type="button"
                      onClick={() => {
                        setRebindingAction(null);
                        onResetKeybinds?.();
                      }}
                      className="cursor-pointer rounded-md bg-[#334155] px-2 py-0.5 text-[10px] font-semibold text-[#e2e8f0] hover:bg-[#475569]"
                    >
                      Reset
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setRebindingAction(null);
                      setEditingKeys(false);
                      setControlsOpen(false);
                    }}
                    aria-label="Close controls guide"
                    className="cursor-pointer rounded-md bg-[#223442] px-2 py-0.5 text-[11px] font-semibold text-[#f4efe6] hover:bg-[#2e4456]"
                  >
                    ✕
                  </button>
                </div>
              </div>
              {editingKeys && (
                <div className="mt-2 rounded-lg border border-[#38bdf8]/35 bg-[#082f49]/65 px-2.5 py-1 text-[10px] text-[#bae6fd]">
                  {rebindingAction
                    ? 'Press any key to assign (Esc to cancel)...'
                    : 'Click any key badge below to change its binding.'}
                </div>
              )}
              <div className="mt-2.5 grid max-h-[60vh] grid-cols-1 gap-1.5 overflow-y-auto pr-0.5 text-[11px]">
                {KEYBIND_LABELS.map(({ action, label, group }, idx) => {
                  const isRebinding = rebindingAction === action;
                  const keyLabel = formatKeyCode(activeKeybinds[action]);
                  const showHandsHeader =
                    group === 'hands' && (idx === 0 || KEYBIND_LABELS[idx - 1].group !== 'hands');
                  return (
                    <div key={action}>
                      {showHandsHeader && (
                        <div className="mt-1.5 mb-1 border-t border-[#4ade80]/25 pt-1.5 text-[10px] font-bold tracking-wider text-[#4ade80] uppercase">
                          Hand Actions
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-2">
                        {editingKeys ? (
                          <button
                            type="button"
                            onClick={() => setRebindingAction(isRebinding ? null : action)}
                            className={`min-w-[68px] cursor-pointer rounded border px-1.5 py-0.5 text-center font-mono text-[10px] font-bold ${
                              isRebinding
                                ? 'border-[#38bdf8] bg-[#0c4a6e] text-[#e0f2fe]'
                                : 'border-[#f2c46d]/55 bg-[#1c2b36] text-[#fde68a] hover:border-[#fde68a]'
                            }`}
                          >
                            {isRebinding ? 'Press key...' : keyLabel}
                          </button>
                        ) : (
                          <span className="min-w-[52px] rounded border border-[#f2c46d]/30 bg-[#1c2b36] px-1.5 py-0.5 text-center font-mono text-[10px] font-bold text-[#fde68a]">
                            {keyLabel}
                          </span>
                        )}
                        <span className="text-right text-[#dce3ea]">{label}</span>
                      </div>
                    </div>
                  );
                })}
                <div className="flex items-center justify-between gap-2 border-t border-[#f4efe6]/10 pt-1.5">
                  <span className="min-w-[52px] rounded border border-[#f2c46d]/30 bg-[#1c2b36] px-1.5 py-0.5 text-center font-mono text-[10px] font-bold text-[#fde68a]">
                    Drag
                  </span>
                  <span className="text-right text-[#dce3ea]">Look Around</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-[52px] rounded border border-[#f2c46d]/30 bg-[#1c2b36] px-1.5 py-0.5 text-center font-mono text-[10px] font-bold text-[#fde68a]">
                    F3
                  </span>
                  <span className="text-right text-[#dce3ea]">Performance Overlay</span>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onRespawnHome}
            aria-label="Respawn at home"
            title="Respawn at Home (R)"
            className="pointer-events-auto flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border border-[#f2c46d]/40 bg-[#16222c]/90 px-2.5 text-xs font-semibold text-[#f2c46d] transition-colors duration-150 hover:bg-[#223442]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 10.5L12 3l9 7.5" />
              <path d="M5 9.5V20h14V9.5" />
              <path d="M9 20v-6h6v6" />
            </svg>
            <span className="hidden sm:inline">Home</span>
          </button>

          <button
            type="button"
            onClick={onTogglePhone}
            aria-label="Open phone"
            title="Smartphone (F)"
            className={`pointer-events-auto flex h-10 cursor-pointer items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors duration-150 ${
              phoneOpen
                ? 'border-[#38bdf8] bg-[#0c4a6e] text-[#e0f2fe]'
                : 'border-[#38bdf8]/45 bg-[#16222c]/90 text-[#38bdf8] hover:bg-[#223442]'
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <line x1="12" y1="18" x2="12" y2="18.01" />
            </svg>
            <span className="hidden sm:inline">Phone</span>
          </button>

          <button
            type="button"
            onClick={onToggleSettings}
            aria-label="Graphics settings"
            title="Quality & Day/Night Settings (F3 for FPS)"
            className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#f4efe6]/16 bg-[#16222c]/90 text-[#f4efe6] transition-colors duration-150 hover:bg-[#223442]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33h.01a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51h.01a1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82v.01a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
            title="Mute (M)"
            className="pointer-events-auto flex h-10 w-10 cursor-pointer items-center justify-center rounded-xl border border-[#f4efe6]/16 bg-[#16222c]/90 text-[#f4efe6] transition-colors duration-150 hover:bg-[#223442]"
          >
            {snap.muted ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <line x1="22" y1="9" x2="16" y2="15" />
                <line x1="16" y1="9" x2="22" y2="15" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M11 5L6 9H2v6h4l5 4V5z" />
                <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {/* Bottom row */}
      <div className="flex items-end justify-between gap-3">
        <div className="hidden min-w-[152px] sm:block">
          {!inside && !snap.trainRiding && !snap.activeRideName && snap.playerMode === 'vehicle' && (
            <button
              type="button"
              onClick={onToggleVehicle}
              title="Exit vehicle (E)"
              className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-xl border border-[#f4efe6]/20 bg-[#16222c]/90 px-3.5 py-2 text-xs font-semibold text-[#f4efe6] shadow-md hover:border-[#f2c46d]/60 hover:bg-[#223442]"
            >
              <span className="rounded bg-[#f2c46d] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#16222c]">
                {interactKeyLabel}
              </span>
              <span>Exit {snap.activeVehicleName}</span>
            </button>
          )}
        </div>

        <div className="flex flex-1 flex-col items-center gap-2">
          {/* Overheard conversation & proximity talk popups intentionally hidden — press T near someone to talk or check Phone */}
          {snap.rescueDialogue && snap.rescuePhase !== 'blackout' && (
            <div className="max-w-lg rounded-xl border border-[#4ade80]/55 bg-[#0b2318]/94 px-4 py-2.5 text-center text-xs leading-snug text-[#ecfdf5] shadow-xl">
              <div className="text-[10px] font-bold uppercase tracking-wide text-[#86efac]">
                {snap.rescueDialogue.speaker}
              </div>
              <div className="mt-0.5 font-medium text-white">
                “{snap.rescueDialogue.text}”
              </div>
            </div>
          )}
          {snap.isSwimming && snap.rescuePhase !== 'blackout' && (
            <div className="rounded-lg border border-[#38bdf8]/65 bg-[#082f49]/92 px-3.5 py-1.5 font-mono text-xs font-semibold tabular-nums text-[#e0f2fe] shadow-md">
              {snap.isUnderwater
                ? `Underwater ${(snap.waterDepthM ?? 0).toFixed(1)}m · ${riseKeyLabel} rise · ${diveKeyLabel} dive · ${sprintKeyLabel} fast`
                : `Swimming · ${diveKeyLabel} dive · ${riseKeyLabel} rise · ${sprintKeyLabel} fast`}
            </div>
          )}
          {snap.vehicleSinking && (
            <div className="rounded-lg border border-[#fb7185]/75 bg-[#4c0519]/94 px-3.5 py-1.5 text-xs font-semibold text-[#ffe4e6] shadow-md">
              Vehicle Sinking! Press {interactKeyLabel} to swim to land
            </div>
          )}
          {snap.playerMode === 'vehicle' && !inside && (snap.vehicleDamagePct ?? 0) > 0 && (
            <div
              className={`rounded-lg border px-3 py-1 font-mono text-[11px] font-bold tabular-nums shadow-md ${
                (snap.vehicleDamagePct ?? 0) >= 82
                  ? 'border-[#ef4444] bg-[#450a0a]/95 text-[#fecaca]'
                  : 'border-[#f59e0b]/60 bg-[#451a03]/92 text-[#fef3c7]'
              }`}
            >
              {(snap.vehicleDamagePct ?? 0) >= 99
                ? 'Engine Stalled (99%)'
                : (snap.vehicleDamagePct ?? 0) >= 82
                  ? `Engine Critical ${Math.round(snap.vehicleDamagePct ?? 0)}%`
                  : `Damage ${Math.round(snap.vehicleDamagePct ?? 0)}%`}
            </div>
          )}
          {(snap.witnessAlert || (snap.policeEtaSec ?? 0) > 0) && snap.rescuePhase !== 'blackout' && (
            <div className="rounded-lg border border-[#f59e0b]/60 bg-[#451a03]/88 px-3 py-1 font-mono text-[11px] font-semibold tabular-nums text-[#fef3c7] shadow-md">
              {(snap.policeEtaSec ?? 0) > 0
                ? `${snap.witnessAlert ?? 'Police dispatched'} · ETA ${snap.policeEtaSec}s`
                : snap.witnessAlert}
            </div>
          )}
          {snap.playerMode === 'on_foot' && snap.nearbyItemPrompt && (
            <button
              type="button"
              onClick={() => onSetHandAction?.('pickup')}
              className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-lg border border-[#4ade80]/65 bg-[#0f2419]/94 px-3.5 py-1.5 text-xs font-semibold text-[#ecfdf5] shadow-md hover:bg-[#143624]"
            >
              <span className="rounded bg-[#4ade80] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#052e16]">
                {formatKeyCode(activeKeybinds.handPickup)}
              </span>
              <span>
                Pick up {snap.nearbyItemPrompt.name}
                {snap.nearbyItemPrompt.fromShelf ? ` (₹${snap.nearbyItemPrompt.price})` : ''}
              </span>
            </button>
          )}
          {(snap.travelActionPrompt?.canWaitClock || snap.boardedTransit?.phase === 'waiting_departure') && (
            <button
              type="button"
              onClick={() => onWaitUntilDeparture?.()}
              className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-lg border border-[#38bdf8]/70 bg-[#082f49]/95 px-3.5 py-1.5 text-xs font-semibold text-[#e0f2fe] shadow-md hover:bg-[#0c4a6e]"
            >
              <span className="rounded bg-[#38bdf8] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#082f49]">
                T
              </span>
              <span>Wait Until Departure</span>
            </button>
          )}
          {snap.nearbyLiftPrompt && (snap.nearbyLiftPrompt.insideCab || snap.nearbyLiftPrompt.state === 'doors_open') && (
            <div className="pointer-events-auto flex flex-col items-center gap-1.5 rounded-xl border border-[#38bdf8]/45 bg-[#0f172a] px-3.5 py-2.5 text-[#f8fafc] shadow-xl">
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wide text-[#7dd3fc]">
                <span>{snap.nearbyLiftPrompt.buildingName} Lift</span>
                <span className="rounded bg-[#1e293b] px-1.5 py-0.5 font-mono text-[10px] text-[#fde68a]">
                  {snap.nearbyLiftPrompt.state === 'moving'
                    ? `Moving → ${snap.nearbyLiftPrompt.targetFloor === 1 ? 'G' : snap.nearbyLiftPrompt.targetFloor}`
                    : `Floor ${snap.nearbyLiftPrompt.cabFloor === 1 ? 'G' : snap.nearbyLiftPrompt.cabFloor}/${snap.nearbyLiftPrompt.totalFloors}`}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {Array.from({ length: snap.nearbyLiftPrompt.totalFloors }, (_, idx) => idx + 1).map((fl) => {
                  const isCurrent = snap.nearbyLiftPrompt!.cabFloor === fl;
                  const isTarget = snap.nearbyLiftPrompt!.targetFloor === fl && snap.nearbyLiftPrompt!.state === 'moving';
                  return (
                    <button
                      key={fl}
                      type="button"
                      onClick={() => onSelectLiftFloor?.(fl)}
                      className={`min-w-8 cursor-pointer rounded-md border px-2 py-1 font-mono text-xs font-bold transition-colors ${
                        isCurrent
                          ? 'border-[#f2c46d] bg-[#f2c46d] text-[#0f172a]'
                          : isTarget
                            ? 'border-[#38bdf8] bg-[#0284c7] text-white'
                            : 'border-[#334155] bg-[#1e293b] text-[#e2e8f0] hover:border-[#38bdf8] hover:bg-[#334155]'
                      }`}
                    >
                      {fl === 1 ? 'G' : fl}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {centerPromptLabel && (
            <button
              type="button"
              onClick={() => {
                if (snap.transitionLabel) return;
                if (canStandOrSitBoarded || canTravelAction) {
                  onToggleVehicle();
                } else if (snap.classroomSeatedGrade !== null) {
                  setSelectedQuizChoice(null);
                  onStandUpClassroom();
                } else if (snap.classroomNearbyLabel || snap.gymActiveExercise || snap.gymNearbyExercise || snap.showroomNearbyCar) {
                  onToggleVehicle();
                } else if (snap.trainRiding) {
                  onExitTrain();
                } else if (snap.activeRideName) {
                  onExitRide();
                } else {
                  onToggleVehicle();
                }
              }}
              className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-lg border border-[#f2c46d]/70 bg-[#16222c]/94 px-4 py-2 text-xs font-semibold text-[#f7f2e8] shadow-md hover:bg-[#223442]"
            >
              {!snap.transitionLabel && (
                <span className="rounded bg-[#f2c46d] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#16222c]">
                  {interactKeyLabel}
                </span>
              )}
              <span>{centerPromptLabel}</span>
            </button>
          )}

          {snap.activeVehicleKind === 'helicopter' && (
            <div className="flex items-center gap-2.5 rounded-lg border border-[#f4efe6]/14 bg-[#16222c]/88 px-3 py-1.5">
              <span className="font-mono text-[11px] font-semibold tabular-nums tracking-wide text-[#e8dfcf]">
                Alt {snap.altitudeM}m
              </span>
              <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#0d161d] sm:w-36">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: '100%',
                    transformOrigin: 'left center',
                    transform: `scaleX(${Math.max(0.01, Math.min(1, snap.altitudeM / 85))})`,
                    backgroundColor: '#38bdf8',
                  }}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
