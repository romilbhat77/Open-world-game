import { useEffect, useRef, useState } from 'react';
import {
  CAMERA_VIEW_LABELS,
  CAMERA_VIEW_ORDER,
  CameraViewMode,
  HudSnapshot,
} from '../game/types';
import {
  computeRenderDistanceTiers,
  formatPopulationCompact,
  QUALITY_PRESETS,
  QualityPresetId,
  RENDER_DISTANCE_DEFAULT,
  RENDER_DISTANCE_MAX,
  RENDER_DISTANCE_MIN,
  RENDER_DISTANCE_STEP,
  UI_QUALITY_PRESET_ORDER,
} from '../game/worldConfig';

interface QualitySettingsModalProps {
  snap: HudSnapshot;
  open: boolean;
  onClose: () => void;
  onSetQuality: (preset: QualityPresetId) => void;
  onSetRenderDistance: (distance: number) => void;
  onSetCameraMode: (mode: CameraViewMode) => void;
  onTogglePerfOverlay: () => void;
  onToggleTexelOverlay: () => void;
}

export function QualitySettingsModal({
  snap,
  open,
  onClose,
  onSetQuality,
  onSetRenderDistance,
  onSetCameraMode,
  onTogglePerfOverlay,
  onToggleTexelOverlay,
}: QualitySettingsModalProps) {
  const [draftDist, setDraftDist] = useState(snap.renderDistance);
  const debounceRef = useRef<number | null>(null);

  useEffect(() => {
    setDraftDist(snap.renderDistance);
  }, [snap.renderDistance]);

  useEffect(() => {
    return () => {
      if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    };
  }, []);

  if (!open) return null;
  const tiers = computeRenderDistanceTiers(draftDist);

  const scheduleRenderDistance = (val: number) => {
    setDraftDist(val);
    if (debounceRef.current !== null) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => {
      debounceRef.current = null;
      onSetRenderDistance(val);
    }, 150);
  };

  const flushRenderDistance = (val: number) => {
    if (debounceRef.current !== null) {
      window.clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    onSetRenderDistance(val);
  };

  return (
    <div className="pointer-events-auto fixed top-1/2 left-1/2 z-40 w-[92vw] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-[#f4efe6]/20 bg-[#14202b] p-5 text-[#f4efe6] shadow-2xl">
      <div className="flex items-center justify-between border-b border-[#f4efe6]/12 pb-3">
        <div>
          <h2 className="text-base font-semibold tracking-tight">Graphics &amp; World Settings</h2>
          <p className="text-xs text-[#9fb2c3]">
            Simulated population: <span className="font-mono tabular-nums text-[#fde68a]">{formatPopulationCompact(snap.perfStats.simPopulation)}</span> (0.44B)
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close settings"
          className="cursor-pointer rounded-lg border border-[#f4efe6]/20 bg-[#1e2f3e] px-2.5 py-1 text-xs font-semibold hover:bg-[#2a4054]"
        >
          Close
        </button>
      </div>

      {/* Active Render & Physics Backends */}
      <div className="mt-3 grid grid-cols-2 gap-2 text-[10px]">
        <div className="rounded-lg border border-[#f4efe6]/10 bg-[#1b2b39] px-2.5 py-1.5">
          <div className="text-[#9fb2c3]">Graphics API</div>
          <div className={`mt-0.5 font-mono font-semibold ${snap.perfStats.renderBackend.startsWith('WebGPU') ? 'text-[#4ade80]' : 'text-[#38bdf8]'}`}>
            {snap.perfStats.renderBackend}
          </div>
        </div>
        <div className="rounded-lg border border-[#f4efe6]/10 bg-[#1b2b39] px-2.5 py-1.5">
          <div className="text-[#9fb2c3]">Physics Engine</div>
          <div className={`mt-0.5 font-mono font-semibold ${snap.perfStats.physicsBackend.includes('Worker') ? 'text-[#4ade80]' : 'text-[#fde68a]'}`}>
            {snap.perfStats.physicsBackend}
          </div>
        </div>
      </div>

      {/* Graphics Quality Presets */}
      <div className="mt-4">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#9fb2c3]">
          Quality Preset
        </div>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {UI_QUALITY_PRESET_ORDER.map((id) => {
            const p = QUALITY_PRESETS[id];
            const active = snap.qualityPreset === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSetQuality(id)}
                className={`cursor-pointer rounded-xl border px-2 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#38bdf8] bg-[#0c4a6e] text-[#e0f2fe]'
                    : 'border-[#f4efe6]/15 bg-[#1b2b39] text-[#cbd5e1] hover:bg-[#24394c]'
                }`}
              >
                <div>{p.label}{id === 'medium' ? ' · Default' : ''}</div>
                <div className="mt-0.5 font-mono text-[10px] font-normal opacity-80">
                  {p.defaultRenderDistance}m
                </div>
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] text-[#9fb2c3]">
          {QUALITY_PRESETS[snap.qualityPreset].description}
        </p>
      </div>

      {/* Tiered Render Distance Slider */}
      <div className="mt-4 border-t border-[#f4efe6]/10 pt-3.5">
        <div className="flex items-center justify-between">
          <label htmlFor="render-distance-slider" className="text-[11px] font-semibold uppercase tracking-wide text-[#9fb2c3]">
            Render Distance
          </label>
          <span className="font-mono text-xs font-semibold tabular-nums text-[#38bdf8]">
            {tiers.base}m
          </span>
        </div>
        <input
          id="render-distance-slider"
          type="range"
          min={RENDER_DISTANCE_MIN}
          max={RENDER_DISTANCE_MAX}
          step={RENDER_DISTANCE_STEP}
          value={tiers.base}
          onChange={(e) => scheduleRenderDistance(Number(e.target.value))}
          onPointerUp={(e) => flushRenderDistance(Number((e.target as HTMLInputElement).value))}
          className="mt-2 h-1.5 w-full cursor-pointer appearance-none rounded-lg bg-[#24394c] accent-[#38bdf8]"
        />
        <div className="mt-1 flex justify-between font-mono text-[10px] text-[#9fb2c3]">
          <span>{RENDER_DISTANCE_MIN}m</span>
          <span>{RENDER_DISTANCE_DEFAULT}m (Default)</span>
          <span>{RENDER_DISTANCE_MAX}m</span>
        </div>
        <div className="mt-2.5 grid grid-cols-2 gap-1.5 text-[10px]">
          <div className="flex items-center justify-between rounded-lg border border-[#f4efe6]/10 bg-[#1b2b39] px-2 py-1">
            <span className="text-[#9fb2c3]">Terrain &amp; Landmarks</span>
            <span className="font-mono tabular-nums text-[#e0f2fe]">{tiers.tier1TerrainLandmark}m</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#f4efe6]/10 bg-[#1b2b39] px-2 py-1">
            <span className="text-[#9fb2c3]">Buildings &amp; Props</span>
            <span className="font-mono tabular-nums text-[#e0f2fe]">{tiers.tier2Building}m</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#f4efe6]/10 bg-[#1b2b39] px-2 py-1">
            <span className="text-[#9fb2c3]">Trees, Traffic &amp; NPCs</span>
            <span className="font-mono tabular-nums text-[#e0f2fe]">{tiers.tier3DynamicActor}m</span>
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#f4efe6]/10 bg-[#1b2b39] px-2 py-1">
            <span className="text-[#9fb2c3]">Small Details</span>
            <span className="font-mono tabular-nums text-[#e0f2fe]">{tiers.tier4SmallClutter}m</span>
          </div>
        </div>
      </div>

      {/* Driving Camera Mode Selector (also cycles with V key) */}
      <div className="mt-4 border-t border-[#f4efe6]/10 pt-3.5">
        <div className="flex items-center justify-between">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#9fb2c3]">
            Camera Mode
          </div>
          <span className="font-mono text-[10px] text-[#9fb2c3]">Press V to cycle</span>
        </div>
        <div className="mt-2 grid grid-cols-5 gap-1.5">
          {CAMERA_VIEW_ORDER.map((mode) => {
            const active = snap.cameraMode === mode;
            return (
              <button
                key={mode}
                type="button"
                onClick={() => onSetCameraMode(mode)}
                className={`cursor-pointer rounded-xl border px-1.5 py-2 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'border-[#f59e0b] bg-[#78350f] text-[#fef3c7]'
                    : 'border-[#f4efe6]/15 bg-[#1b2b39] text-[#cbd5e1] hover:bg-[#24394c]'
                }`}
              >
                {CAMERA_VIEW_LABELS[mode]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Debug Overlays (strictly OFF by default) */}
      <div className="mt-4 space-y-2.5 border-t border-[#f4efe6]/10 pt-3.5">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold">FPS &amp; Frame-Time Overlay</div>
            <div className="text-[11px] text-[#9fb2c3]">Toggle with F3 anytime</div>
          </div>
          <button
            type="button"
            onClick={onTogglePerfOverlay}
            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              snap.showPerfOverlay
                ? 'border-[#38bdf8] bg-[#0c4a6e] text-[#e0f2fe]'
                : 'border-[#f4efe6]/15 bg-[#1b2b39] text-[#cbd5e1]'
            }`}
          >
            {snap.showPerfOverlay ? 'Shown' : 'Hidden'}
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold">Texel Density &amp; VRAM Overlay</div>
            <div className="text-[11px] text-[#9fb2c3]">Toggle with F4 · procedural mipmaps</div>
          </div>
          <button
            type="button"
            onClick={onToggleTexelOverlay}
            className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
              snap.showTexelOverlay
                ? 'border-[#38bdf8] bg-[#0c4a6e] text-[#e0f2fe]'
                : 'border-[#f4efe6]/15 bg-[#1b2b39] text-[#cbd5e1]'
            }`}
          >
            {snap.showTexelOverlay ? 'Shown' : 'Hidden'}
          </button>
        </div>
      </div>
    </div>
  );
}
