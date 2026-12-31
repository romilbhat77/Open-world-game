import React, { useEffect } from 'react';
import { OUTFIT_PRESETS, OutfitConfig } from '../game/outfitState';

interface DressingRoomModalProps {
  open: boolean;
  outfit: OutfitConfig;
  onChangeOutfit: (next: OutfitConfig) => void;
  onClose: () => void;
}

const COLOR_SWATCHES = [
  '#d99b1e', '#1e3a8a', '#ea580c', '#15803d', '#9f1239',
  '#e2e8f0', '#0d9488', '#1f2937', '#7c3aed', '#262c34',
  '#3b2314', '#f1f5f9', '#0f172a', '#b91c1c', '#0284c7',
];

export const DressingRoomModal: React.FC<DressingRoomModalProps> = ({
  open,
  outfit,
  onChangeOutfit,
  onClose,
}) => {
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

  if (!open) return null;

  const updateField = (key: keyof OutfitConfig, value: string) => {
    onChangeOutfit({ ...outfit, presetId: 'custom', [key]: value });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0f172a]/85 p-4"
      role="dialog"
      aria-label="Home Dressing Room"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-[#f2c46d]/35 bg-[#191d24] text-[#f8fafc] shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#232933] px-5 py-3.5">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#f2c46d]">
              Home Dressing Room
            </div>
            <h2 className="text-base font-bold">Wardrobe &amp; Outfit Customizer</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg bg-[#e11d48] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#be123c]"
          >
            Done (Esc)
          </button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 gap-5 overflow-y-auto p-5 md:grid-cols-[200px_1fr]">
          {/* Simple live mannequin preview */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-white/10 bg-[#12161c] p-5">
            <svg viewBox="0 0 120 210" className="h-52 w-32" aria-label="Outfit Preview">
              {/* Cap / Hair */}
              <path d="M40 34 C40 16 80 16 80 34 Z" fill={outfit.capHex} />
              {/* Head */}
              <circle cx="60" cy="44" r="18" fill="#d9a17a" />
              <circle cx="53" cy="42" r="2.2" fill="#0f172a" />
              <circle cx="67" cy="42" r="2.2" fill="#0f172a" />
              <path d="M53 51 Q60 56 67 51" fill="none" stroke="#8b3a3a" strokeWidth="2.2" strokeLinecap="round" />
              {/* Scarf / Collar */}
              <rect x="44" y="61" width="32" height="9" rx="4" fill={outfit.capHex} />
              {/* Coat / Arms */}
              <rect x="26" y="70" width="14" height="52" rx="6" fill={outfit.coatHex} />
              <rect x="80" y="70" width="14" height="52" rx="6" fill={outfit.coatHex} />
              <rect x="40" y="68" width="40" height="62" rx="8" fill={outfit.coatHex} />
              {/* Hands */}
              <circle cx="33" cy="126" r="5" fill="#d9a17a" />
              <circle cx="87" cy="126" r="5" fill="#d9a17a" />
              {/* Trousers */}
              <rect x="42" y="128" width="16" height="54" rx="5" fill={outfit.trouserHex} />
              <rect x="62" y="128" width="16" height="54" rx="5" fill={outfit.trouserHex} />
              {/* Shoes */}
              <rect x="38" y="180" width="22" height="12" rx="4" fill={outfit.shoeHex} />
              <rect x="60" y="180" width="22" height="12" rx="4" fill={outfit.shoeHex} />
            </svg>
            <div className="mt-2 text-center text-[11px] font-semibold text-[#cbd5e1]">
              Updates your 3D character immediately
            </div>
          </div>

          {/* Presets & custom swatches */}
          <div className="space-y-5">
            <div>
              <div className="mb-2 text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                Outfit Presets
              </div>
              <div className="grid grid-cols-2 gap-2">
                {OUTFIT_PRESETS.map((p) => {
                  const active = outfit.presetId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() =>
                        onChangeOutfit({
                          presetId: p.id,
                          coatHex: p.coatHex,
                          trouserHex: p.trouserHex,
                          capHex: p.capHex,
                          shoeHex: p.shoeHex,
                        })
                      }
                      className={`cursor-pointer rounded-xl border p-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#f2c46d] bg-[#f2c46d]/15 text-white'
                          : 'border-white/10 bg-[#232933] text-[#e2e8f0] hover:border-white/25'
                      }`}
                    >
                      <div className="mb-1.5 flex gap-1">
                        <span className="h-3.5 w-3.5 rounded-sm border border-white/20" style={{ backgroundColor: p.coatHex }} />
                        <span className="h-3.5 w-3.5 rounded-sm border border-white/20" style={{ backgroundColor: p.trouserHex }} />
                        <span className="h-3.5 w-3.5 rounded-sm border border-white/20" style={{ backgroundColor: p.capHex }} />
                        <span className="h-3.5 w-3.5 rounded-sm border border-white/20" style={{ backgroundColor: p.shoeHex }} />
                      </div>
                      <div className="text-xs font-bold">{p.name}</div>
                      <div className="line-clamp-1 text-[10px] text-[#94a3b8]">{p.description}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 border-t border-white/10 pt-4">
              <div className="text-xs font-bold uppercase tracking-wider text-[#94a3b8]">
                Custom Colors
              </div>
              {([
                { key: 'coatHex', label: 'Jacket / Coat / Kurta' },
                { key: 'trouserHex', label: 'Trousers / Jeans' },
                { key: 'capHex', label: 'Cap / Scarf Accent' },
                { key: 'shoeHex', label: 'Boots / Shoes' },
              ] as const).map((item) => (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#e2e8f0]">{item.label}</span>
                    <input
                      type="color"
                      value={outfit[item.key]}
                      onChange={(e) => updateField(item.key, e.target.value)}
                      className="h-6 w-10 cursor-pointer rounded border border-white/20 bg-transparent"
                      aria-label={item.label}
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw}
                        type="button"
                        onClick={() => updateField(item.key, sw)}
                        aria-label={`${item.label} ${sw}`}
                        className={`h-5 w-5 cursor-pointer rounded border ${
                          outfit[item.key].toLowerCase() === sw.toLowerCase()
                            ? 'scale-110 border-[#f2c46d] ring-1 ring-[#f2c46d]'
                            : 'border-white/20'
                        }`}
                        style={{ backgroundColor: sw }}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
