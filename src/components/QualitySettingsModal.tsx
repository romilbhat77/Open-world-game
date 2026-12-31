import {
  CAMERA_VIEW_LABELS,
  CAMERA_VIEW_ORDER,
  CameraViewMode,
  HudSnapshot,
} from '../game/types';
import {
  formatPopulationCompact,
  QUALITY_PRESET_ORDER,
  QUALITY_PRESETS,
  QualityPresetId,
} from '../game/worldConfig';

interface QualitySettingsModalProps {
  snap: HudSnapshot;
  open: boolean;
  onClose: () => void;
  onSetQuality: (preset: QualityPresetId) => void;
  onSetCameraMode: (mode: CameraViewMode) => void;
  onTogglePerfOverlay: () => void;
  onToggleTexelOverlay: () => void;
}

export function QualitySettingsModal({
  snap,
  open,
  onClose,
  onSetQuality,
  onSetCameraMode,
  onTogglePerfOverlay,
  onToggleTexelOverlay,
}: QualitySettingsModalProps) {
  if (!open) return null;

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

      {/* Graphics Quality Presets */}
      <div className="mt-4">
        <div className="text-[11px] font-semibold uppercase tracking-wide text-[#9fb2c3]">
          Quality Preset
        </div>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {QUALITY_PRESET_ORDER.map((id) => {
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
                {p.label}
              </button>
            );
          })}
        </div>
        <p className="mt-1.5 text-[11px] text-[#9fb2c3]">
          {QUALITY_PRESETS[snap.qualityPreset].description}
        </p>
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
