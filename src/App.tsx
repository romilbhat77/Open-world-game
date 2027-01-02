import { useEffect, useRef, useState } from 'react';
import { ComputerDesktopModal } from './components/ComputerDesktopModal';
import { DressingRoomModal } from './components/DressingRoomModal';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { GamePhone } from './components/GamePhone';
import { LibraryReaderModal } from './components/LibraryReaderModal';
import { LoadingScreen } from './components/LoadingScreen';
import { NpcChatModal } from './components/NpcChatModal';
import { QualitySettingsModal } from './components/QualitySettingsModal';
import { ShopMenuModal } from './components/ShopMenuModal';
import { SmartTvRemoteHud } from './components/SmartTvRemoteHud';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';
import { SRINAGAR_STATION_X, RAIL_TRACK_Z } from './game/cityLayout';
import { HomeState, loadHomeState, saveHomeState } from './game/homeState';
import { WORLD_INDIA_POPULATION_LABEL } from './game/indiaSystemsData';
import { DEFAULT_KEYBINDS, KeybindMap } from './game/keybinds';
import { loadOutfit, OutfitConfig, saveOutfit } from './game/outfitState';
import { AirtelDthPackId } from './game/smartTvCatalog';
import { SnowplowGameEngine } from './game/engine';
import {
  formatCalendarDate,
  formatClock12h,
  formatClock24h,
  loadTravelSave,
} from './game/travelTypes';
import { DEFAULT_SAVE, HudSnapshot, loadSaveData, NearbyPersonInfo } from './game/types';
import { DAY_NIGHT_CONFIG, TOTAL_SIMULATED_POPULATION } from './game/worldConfig';

function createInitialSnapshot(): HudSnapshot {
  const saved = typeof window !== 'undefined' ? loadSaveData() : DEFAULT_SAVE;
  const travel = typeof window !== 'undefined'
    ? loadTravelSave()
    : { gameDay: 1, timeOfDay: DAY_NIGHT_CONFIG.defaultHour, tickets: [], activeTicketId: null };
  return {
    phase: 'title',
    stage: saved.highestStage,
    stageName: 'Srinagar Grand Valley',
    clearedPct: 0,
    targetPct: 72,
    timeLeft: 420,
    timeTotal: 420,
    coins: saved.coins,
    shiftCoins: 0,
    score: 0,
    bestScore: saved.bestScore,
    comboStreak: 0,
    comboMult: 1,
    comboRatio: 0,
    nextComboProgress: 0,
    boostCharge: 1,
    isBoosting: false,
    bellsCollected: 0,
    bellsTotal: 14,
    upgrades: { ...saved.upgrades },
    muted: saved.muted,
    lastShiftBonus: 0,
    lastSpeedBonus: 0,
    spotlessBonus: false,
    maxComboThisShift: 1,
    popups: [],
    hasMoved: false,
    isTouchDevice: false,
    webglError: null,
    playerMode: 'on_foot',
    cameraMode: 'chase',
    activeVehicleName: 'On Foot',
    activeVehicleKind: null,
    nearbyVehicleName: null,
    insideBuildingName: null,
    insideBuildingKind: null,
    nearbyBuildingName: null,
    nearbyBuildingKind: null,
    districtLabel: 'Residency Boulevard',
    biomeLabel: 'Kashmir Snow Valley',
    speedKmh: 0,
    altitudeM: 0,
    distanceToJammuKm: 12.0,
    prayerKind: 'none',
    prayerLabel: '',
    bankBalance: 12500,
    bankTransactions: [{ id: 1, label: 'Opening Balance', amount: 12500, time: '09:00' }],
    activeRideName: null,
    nearbyRideName: null,
    trainRiding: false,
    trainNearby: false,
    trainEtaSec: 330,
    trainProgress: 0,
    trainFromName: 'Srinagar',
    trainToName: 'Jammu Tawi',
    transitionLabel: null,
    currentFloor: 1,
    totalFloors: 1,
    nearbyNpcCount: 0,
    chaloBuses: [],
    bookedRide: null,
    gymReps: 0,
    gymActiveExercise: null,
    gymNearbyExercise: null,
    showroomNearbyCar: null,
    stateId: 'jk',
    stateName: 'Jammu & Kashmir',
    temperatureC: -2,
    climateLabel: 'Heavy Snowfall',
    insideFloorLabel: '',
    classroomNearbyGrade: null,
    classroomNearbyLabel: null,
    classroomSeatedGrade: null,
    nearbyMapEntities: [],
    currentSongId: null,
    isSongPlaying: false,
    currentDistrictName: 'Srinagar',
    currentStateKind: 'ut',
    currentRegion: 'North',
    currentStateFruits: ['Kashmiri Apple', 'Saffron', 'Walnut', 'Cherry'],
    currentStateShops: ['Pashmina Emporium', 'Dry Fruit Bazaar', 'Kahwa Stall'],
    currentStateFood: 'Rogan Josh & Kahwa',
    currentStateLanguage: 'Kashmiri / Urdu / Hindi',
    nearbyPerson: null,
    flightStatus: null,
    oceanNearby: false,
    airportNearbyName: null,
    activeAmbientTalk: null,
    trafficAlert: null,
    worldPopulationLabel: WORLD_INDIA_POPULATION_LABEL,
    qualityPreset: saved.qualityPreset ?? 'medium',
    renderDistance: saved.renderDistance ?? 240,
    timeOfDay: travel.timeOfDay,
    dayNightAuto: true,
    showPerfOverlay: false,
    showTexelOverlay: false,
    nearComputer: false,
    computerOpen: false,
    activeOsMode: null,
    nearMacLaptop: false,
    nearWindowsPc: false,
    nearDressingRoom: false,
    nearBookshelf: false,
    nearChair: false,
    nearBed: false,
    playerPosture: 'standing',
    sleepPoseLabel: '',
    gameDay: travel.gameDay,
    calendarDateLabel: formatCalendarDate(travel.gameDay),
    clockTimeLabel: `${formatClock12h(travel.timeOfDay)} (${formatClock24h(travel.timeOfDay)})`,
    tickets: travel.tickets,
    activeTicketId: travel.activeTicketId,
    insideTerminalName: null,
    boardedTransit: null,
    travelActionPrompt: null,
    seasonLabel: 'Winter',
    snowMeltPct: 0,
    dictationLog: [],
    activeAirDensityKgM3: 1.05,
    activeGear: 1,
    activeRpm: 850,
    wantedLevel: 0,
    wantedReason: null,
    currentColonyName: 'Sector 1 · Residency Road',
    nearestAddressLabel: 'Main Boulevard, Sector 1',
    gpsWaypoint: null,
    gpsDistanceM: 0,
    gpsBearingDeg: 0,
    texelStats: {
      estimatedVramMb: 48.0,
      vramBudgetMb: 1024,
      anisotropy: 8,
      maxAnisotropy: 16,
      mipmapsEnabled: true,
      entries: [],
    },
    perfStats: {
      fps: 60,
      frameMs: 16.7,
      physicsMs: 0.4,
      drawCalls: 0,
      triangles: 0,
      geometries: 0,
      textures: 0,
      activeObstacles: 0,
      activeChunks: 0,
      simPopulation: TOTAL_SIMULATED_POPULATION,
      renderBackend: 'WebGL2',
      physicsBackend: 'Rapier3D Initializing…',
    },
    minimap: {
      worldSpan: 4096,
      playerX: -18,
      playerZ: 4.5,
      playerYaw: Math.PI / 2,
      onFoot: true,
      insideBuilding: false,
      trainX: SRINAGAR_STATION_X,
      trainZ: RAIL_TRACK_Z,
      landmarks: [],
      vehicles: [],
    },
  };
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SnowplowGameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(createInitialSnapshot);
  const [bootError, setBootError] = useState<string | null>(null);
  const [loadProgress, setLoadProgress] = useState<{ pct: number; stage: string }>({
    pct: 2,
    stage: 'Initializing Unruled Engine...',
  });
  const [engineReady, setEngineReady] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phoneReq, setPhoneReq] = useState<{ app: 'maps' | 'home'; seq: number } | undefined>(undefined);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [dressingOpen, setDressingOpen] = useState(false);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [librarySource, setLibrarySource] = useState('Central Grand Library');
  const [talkingPerson, setTalkingPerson] = useState<NearbyPersonInfo | null>(null);
  const [outfit, setOutfit] = useState<OutfitConfig>(() => loadOutfit());
  const [homeState, setHomeState] = useState<HomeState>(() =>
    typeof window !== 'undefined' ? loadHomeState() : loadHomeState(),
  );
  const nearbyPersonRef = useRef<NearbyPersonInfo | null>(null);
  nearbyPersonRef.current = snap.nearbyPerson;
  const keybindsRef = useRef<KeybindMap>(DEFAULT_KEYBINDS);
  keybindsRef.current = snap.keybinds ?? DEFAULT_KEYBINDS;

  const handleChangeOutfit = (next: OutfitConfig) => {
    setOutfit(next);
    saveOutfit(next);
    engineRef.current?.applyOutfit(next);
  };

  const updateHomeState = (patch: Partial<HomeState>) => {
    setHomeState((prev) => {
      const next: HomeState = { ...prev, ...patch };
      saveHomeState(next);
      engineRef.current?.applyHomeState(next);
      return next;
    });
  };

  const togglePostLike = (postId: string) => {
    setHomeState((prev) => {
      const exists = prev.likedPostIds.includes(postId);
      const next: HomeState = {
        ...prev,
        likedPostIds: exists
          ? prev.likedPostIds.filter((id) => id !== postId)
          : [...prev.likedPostIds, postId],
      };
      saveHomeState(next);
      engineRef.current?.applyHomeState(next);
      return next;
    });
  };

  const addPostComment = (postId: string, text: string) => {
    setHomeState((prev) => {
      const existing = prev.customComments[postId] ?? [];
      const next: HomeState = {
        ...prev,
        customComments: {
          ...prev.customComments,
          [postId]: [
            ...existing,
            { id: `u-${Date.now()}`, author: 'You', text },
          ],
        },
      };
      saveHomeState(next);
      engineRef.current?.applyHomeState(next);
      return next;
    });
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: SnowplowGameEngine | null = null;
    let cancelled = false;
    void SnowplowGameEngine.create(
      container,
      (next) => {
        if (!cancelled) setSnap(next);
      },
      (pct, stage) => {
        if (!cancelled) {
          setLoadProgress((prev) => ({
            pct: Math.max(prev.pct, pct),
            stage,
          }));
        }
      },
    )
      .then((instance) => {
        if (cancelled) {
          instance.dispose();
          return;
        }
        engine = instance;
        engine.setModalCallbacks({
          onOpenDressing: () => setDressingOpen(true),
          onOpenLibrary: (label) => {
            setLibrarySource(label);
            setLibraryOpen(true);
          },
        });
        engine.applyOutfit(loadOutfit());
        engineRef.current = engine;
        setLoadProgress({ pct: 100, stage: 'Welcome to Unruled · Srinagar' });
        setEngineReady(true);
      })
      .catch(() => {
        if (!cancelled) setBootError('Unable to start the 3D scene on this device.');
      });

    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      const kb = keybindsRef.current;
      if (e.code === kb.phone && !e.repeat) {
        setPhoneOpen((o) => {
          const next = !o;
          engineRef.current?.setPhoneOpen(next);
          return next;
        });
      }
      if (e.code === kb.talk && !e.repeat && nearbyPersonRef.current) {
        setTalkingPerson(nearbyPersonRef.current);
      }
    };
    window.addEventListener('keydown', onKey);

    return () => {
      cancelled = true;
      window.removeEventListener('keydown', onKey);
      engineRef.current = null;
      engine?.dispose();
    };
  }, []);

  const togglePhone = () => {
    setPhoneOpen((o) => {
      const next = !o;
      engineRef.current?.setPhoneOpen(next);
      return next;
    });
  };

  const openPhoneToMaps = () => {
    setPhoneReq((prev) => ({ app: 'maps', seq: (prev?.seq ?? 0) + 1 }));
    setPhoneOpen(true);
    engineRef.current?.setPhoneOpen(true);
  };

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#16222c]">
      {/* Isolated WebGL canvas mount — sibling overlays never unmount the renderer */}
      <div ref={mountRef} className="absolute inset-0 h-full w-full" />

      {!bootError && (
        <LoadingScreen
          progress={loadProgress.pct}
          stageLabel={loadProgress.stage}
          ready={engineReady}
        />
      )}

      {bootError && (
        <div className="absolute inset-0 z-40 flex items-center justify-center bg-[#16222c] p-6 text-center text-[#f4efe6]">
          <div className="max-w-sm rounded-2xl border border-[#f4efe6]/20 bg-[#1c2b38] p-6">
            <h1 className="text-xl font-semibold" style={{ fontFamily: 'var(--font-display)' }}>
              Unruled
            </h1>
            <p className="mt-2 text-sm text-[#cfd7df]">{bootError}</p>
          </div>
        </div>
      )}

      {!bootError && snap.phase === 'title' && (
        <TitleOverlay
          bestScore={snap.bestScore}
          highestStage={snap.stage}
          muted={snap.muted}
          onStart={() => engineRef.current?.startGame()}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {!bootError && snap.phase !== 'title' && (
        <>
          <GameHud
            snap={snap}
            phoneOpen={phoneOpen}
            onTogglePhone={togglePhone}
            onToggleSettings={() => setSettingsOpen((o) => !o)}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onTogglePause={() => engineRef.current?.togglePause()}
            onToggleVehicle={() => engineRef.current?.toggleEnterExitVehicle()}
            onExitTrain={() => engineRef.current?.exitTrain()}
            onExitRide={() => engineRef.current?.exitRide()}
            onChangeFloor={(delta) => engineRef.current?.changeSkyscraperFloor(delta)}
            onJumpFloor={(floor) => engineRef.current?.jumpToBuildingFloor(floor)}
            onStandUpClassroom={() => engineRef.current?.standUpFromClassroom()}
            onTalkToPerson={() => {
              if (snap.nearbyPerson) setTalkingPerson(snap.nearbyPerson);
            }}
            onRespawnHome={() => {
              setPhoneOpen(false);
              engineRef.current?.setPhoneOpen(false);
              engineRef.current?.respawnAtHome();
            }}
            onSetKeybind={(action, code) => engineRef.current?.setKeybind(action, code)}
            onResetKeybinds={() => engineRef.current?.resetKeybinds()}
            onSetHandAction={(action) => engineRef.current?.setHandAction(action)}
            onDropHeldItem={() => engineRef.current?.dropHeldItem()}
            onUseHeldItem={() => engineRef.current?.useHeldItem()}
            onPayCounterItem={() => engineRef.current?.payCounterItem()}
            onConstructionAction={(action, pile) => engineRef.current?.performConstructionAction(action, pile)}
            onWaitUntilDeparture={() => engineRef.current?.waitUntilDeparture()}
            onOpenMaps={openPhoneToMaps}
            onClearGpsWaypoint={() => engineRef.current?.clearGpsWaypoint()}
            onSelectLiftFloor={(floor) => engineRef.current?.selectLiftFloor(floor)}
          />
          <GamePhone
            snap={snap}
            open={phoneOpen}
            requestedApp={phoneReq}
            homeState={homeState}
            onToggleLike={togglePostLike}
            onAddComment={addPostComment}
            onClose={() => {
              setPhoneOpen(false);
              engineRef.current?.setPhoneOpen(false);
            }}
            onBookVehicle={(kind, dest) => engineRef.current?.bookVehicleViaPhone(kind, dest)}
            onBookSawari={(stateId) => engineRef.current?.bookSawariBus(stateId)}
            onBookFlight={(stateId) => engineRef.current?.bookFlightToState(stateId)}
            onBookTravelTicket={(opts) => {
              engineRef.current?.bookTravelTicket(opts);
            }}
            onSelectTicket={(ticketId) => engineRef.current?.selectActiveTicket(ticketId)}
            onCancelTicket={(ticketId) => engineRef.current?.cancelTicket(ticketId)}
            onCapturePhoto={() => engineRef.current?.captureScreenshot() ?? null}
            onBankDeposit={(amt) => engineRef.current?.bankDeposit(amt)}
            onBankWithdraw={(amt, label) => engineRef.current?.bankWithdraw(amt, label)}
            onExitTrain={() => engineRef.current?.exitTrain()}
            onPlaySong={(song) => engineRef.current?.playPhoneSong(song)}
            onToggleSongPause={() => engineRef.current?.togglePhoneSongPause()}
            onToggleFlashlight={() => engineRef.current?.toggleFlashlight()}
            onSetGpsWaypoint={(wp) => engineRef.current?.setGpsWaypoint(wp)}
            onClearGpsWaypoint={() => engineRef.current?.clearGpsWaypoint()}
          />
          <ComputerDesktopModal
            open={snap.computerOpen}
            osMode={snap.activeOsMode ?? 'windows'}
            homeState={homeState}
            gameDay={snap.gameDay}
            seasonLabel={snap.seasonLabel}
            onSetGameDay={(day) => engineRef.current?.setGameDay(day)}
            onClose={() => engineRef.current?.setComputerOpen(false)}
            onUpdateHomeState={updateHomeState}
            onToggleLike={togglePostLike}
            onAddComment={addPostComment}
          />
          <DressingRoomModal
            open={dressingOpen}
            outfit={outfit}
            onChangeOutfit={handleChangeOutfit}
            onClose={() => setDressingOpen(false)}
          />
          <LibraryReaderModal
            open={libraryOpen}
            sourceLabel={librarySource}
            onClose={() => setLibraryOpen(false)}
          />
          <SmartTvRemoteHud
            open={Boolean(snap.smartTv?.open)}
            poweredOn={Boolean(snap.smartTv?.poweredOn)}
            channelId={snap.smartTv?.channelId ?? 1}
            volume={snap.smartTv?.volume ?? 65}
            muted={Boolean(snap.smartTv?.muted)}
            holdingRemote={Boolean(snap.holdingRemote)}
            activePackId={(snap.smartTv?.activePackId as AirtelDthPackId | undefined) ?? 'mega_vip'}
            onClose={() => engineRef.current?.setSmartTvOpen(false)}
            onTogglePower={() => engineRef.current?.toggleSmartTvPower()}
            onSelectChannel={(id) => engineRef.current?.setSmartTvChannel(id)}
            onStepChannel={(delta) => engineRef.current?.stepSmartTvChannel(delta)}
            onSetVolume={(vol) => engineRef.current?.setSmartTvVolume(vol)}
            onToggleMute={() => engineRef.current?.toggleSmartTvMute()}
            onSelectPack={(packId) => engineRef.current?.setAirtelPack(packId)}
          />
          {talkingPerson && (
            <NpcChatModal
              person={talkingPerson}
              stateId={snap.stateId}
              onClose={() => setTalkingPerson(null)}
              onTalkingChange={(talking) => engineRef.current?.setTalking(talking)}
            />
          )}
          <QualitySettingsModal
            snap={snap}
            open={settingsOpen}
            onClose={() => setSettingsOpen(false)}
            onSetQuality={(preset) => engineRef.current?.setQualityPreset(preset)}
            onSetRenderDistance={(dist) => engineRef.current?.setRenderDistance(dist)}
            onSetCameraMode={(mode) => engineRef.current?.setCameraMode(mode)}
            onTogglePerfOverlay={() => engineRef.current?.togglePerfOverlay()}
            onToggleTexelOverlay={() => engineRef.current?.toggleTexelOverlay()}
          />
          {snap.activeShopMenu && (
            <ShopMenuModal
              menu={snap.activeShopMenu}
              coins={snap.coins}
              bankBalance={snap.bankBalance}
              heldItemInfo={snap.heldItemInfo ?? null}
              onBuyItem={(tid) => engineRef.current?.buyShopItem(tid)}
              onPayCounterItem={() => engineRef.current?.payCounterItem()}
              onClose={() => engineRef.current?.closeShopMenu()}
            />
          )}
        </>
      )}

      {!bootError && snap.phase === 'playing' && snap.isTouchDevice && (
        <TouchControls
          onInput={(mx, my, boost) => engineRef.current?.setTouchControls(mx, my, boost)}
          onToggleVehicle={() => engineRef.current?.toggleEnterExitVehicle()}
          actionLabel={
            snap.trainRiding || snap.activeRideName
              ? 'Exit'
              : snap.nearbyDoorPrompt
                ? snap.nearbyDoorPrompt.isOpen
                  ? 'Close Door'
                  : 'Open Door'
                : snap.insideShop?.nearCounter
                  ? 'Shop'
                  : snap.travelActionPrompt
                    ? snap.travelActionPrompt.kind === 'checkin'
                      ? 'Check In'
                      : snap.travelActionPrompt.kind === 'board'
                        ? 'Board'
                        : snap.travelActionPrompt.kind === 'sit_seat'
                          ? 'Sit'
                          : snap.travelActionPrompt.kind === 'disembark'
                            ? 'Exit'
                            : 'Wait'
                    : snap.nearbyItemPrompt
                      ? 'Pick Up'
                    : snap.trainNearby
                      ? 'Train'
                      : snap.nearbyRideName
                        ? 'Ride'
                        : snap.playerMode === 'vehicle'
                          ? 'Exit'
                          : snap.nearbyVehicleName
                            ? 'Drive'
                            : null
          }
        />
      )}

      {!bootError && (
        <GameModals
          snap={snap}
          onResume={() => engineRef.current?.togglePause()}
          onNextStage={() => engineRef.current?.startNextStage()}
          onRestart={() => engineRef.current?.restartStage()}
          onRespawnHome={() => {
            setPhoneOpen(false);
            engineRef.current?.setPhoneOpen(false);
            engineRef.current?.respawnAtHome();
          }}
        />
      )}

      {snap.webglError && (
        <div className="pointer-events-none absolute right-4 bottom-4 z-40 rounded-lg border border-[#f2c46d]/40 bg-[#16222c]/90 px-3 py-2 text-xs text-[#f4efe6]">
          {snap.webglError}
        </div>
      )}
    </main>
  );
}
