import { useRef, useState } from 'react';

interface TouchControlsProps {
  onInput: (moveX: number, moveY: number, boost: boolean) => void;
  onToggleVehicle?: () => void;
  actionLabel?: string | null;
}

export function TouchControls({ onInput, onToggleVehicle, actionLabel }: TouchControlsProps) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const activePointer = useRef<number | null>(null);
  const moveRef = useRef({ x: 0, y: 0 });
  const boostRef = useRef(false);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  const emit = () => {
    onInput(moveRef.current.x, moveRef.current.y, boostRef.current);
  };

  const updateStick = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width * 0.5;
    const cy = rect.top + rect.height * 0.5;
    const maxR = rect.width * 0.36;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxR);
    const angle = Math.atan2(dy, dx);
    const nx = dist > 0.001 ? Math.cos(angle) * (clamped / maxR) : 0;
    const ny = dist > 0.001 ? Math.sin(angle) * (clamped / maxR) : 0;
    moveRef.current = { x: nx, y: ny };
    setKnob({ x: nx * maxR, y: ny * maxR });
    emit();
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-20 flex items-end justify-between px-6">
      <div
        ref={baseRef}
        className="pointer-events-auto relative h-28 w-28 rounded-full border border-[#f4efe6]/24 bg-[#16222c]/70"
        onPointerDown={(e) => {
          activePointer.current = e.pointerId;
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (activePointer.current !== e.pointerId) return;
          updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={(e) => {
          if (activePointer.current !== e.pointerId) return;
          activePointer.current = null;
          moveRef.current = { x: 0, y: 0 };
          setKnob({ x: 0, y: 0 });
          emit();
        }}
        onPointerCancel={() => {
          activePointer.current = null;
          moveRef.current = { x: 0, y: 0 };
          setKnob({ x: 0, y: 0 });
          emit();
        }}
      >
        <div
          className="absolute top-1/2 left-1/2 h-11 w-11 rounded-full bg-[#e8a849]/90 shadow-md"
          style={{
            transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          }}
        />
      </div>

      <div className="flex items-end gap-3">
        {onToggleVehicle && actionLabel && (
          <button
            type="button"
            className="pointer-events-auto h-14 rounded-full border border-[#f4efe6]/30 bg-[#16222c]/88 px-4 text-xs font-bold text-[#f4efe6] shadow-lg active:scale-95"
            onClick={onToggleVehicle}
          >
            {actionLabel}
          </button>
        )}
        <button
          type="button"
          className="pointer-events-auto h-16 w-16 rounded-full border border-[#f2c46d]/50 bg-[#e8a849]/88 text-xs font-bold text-[#16222c] shadow-lg active:scale-95"
          onPointerDown={() => {
            boostRef.current = true;
            emit();
          }}
          onPointerUp={() => {
            boostRef.current = false;
            emit();
          }}
          onPointerCancel={() => {
            boostRef.current = false;
            emit();
          }}
        >
          Boost
        </button>
      </div>
    </div>
  );
}
