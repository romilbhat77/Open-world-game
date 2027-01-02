import type { HudSnapshot } from '../game/types';
import type { WorldItemTemplateId } from '../game/worldItems';

interface ShopMenuModalProps {
  menu: NonNullable<HudSnapshot['activeShopMenu']>;
  coins: number;
  bankBalance: number;
  heldItemInfo: HudSnapshot['heldItemInfo'];
  onBuyItem: (templateId: WorldItemTemplateId) => void;
  onPayCounterItem: () => void;
  onClose: () => void;
}

export function ShopMenuModal({
  menu,
  coins,
  bankBalance,
  heldItemInfo,
  onBuyItem,
  onPayCounterItem,
  onClose,
}: ShopMenuModalProps) {
  const totalFunds = coins + bankBalance;
  const hasUnpaidHeld = Boolean(heldItemInfo && !heldItemInfo.paid);

  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/55 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-[#f2c46d]/45 bg-[#111c26] p-5 text-[#f4efe6] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[#f4efe6]/12 pb-3">
          <div>
            <div className="text-[11px] font-bold tracking-wider text-[#f2c46d] uppercase">
              {menu.shopName}
            </div>
            <h2 className="mt-0.5 text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {menu.shopkeeperName}
            </h2>
            <p className="mt-1 text-xs text-[#cbd5e1]">
              “{menu.greeting}”
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close shop menu"
            className="cursor-pointer rounded-lg bg-[#223442] px-2.5 py-1 text-xs font-semibold text-[#f4efe6] hover:bg-[#314a5e]"
          >
            Close
          </button>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-[#f4efe6]/10 bg-[#172532] px-3 py-2 text-xs">
          <span className="text-[#9fb2c3]">Available Funds</span>
          <span className="font-mono font-bold tabular-nums text-[#4ade80]">
            ₹{totalFunds.toLocaleString('en-IN')}
          </span>
        </div>

        {hasUnpaidHeld && heldItemInfo && (
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#f59e0b]/60 bg-[#451a03]/80 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#fde68a]">
                Pay for carried {heldItemInfo.name}
              </div>
              <div className="font-mono text-[11px] text-[#fef3c7]">
                ₹{heldItemInfo.price.toLocaleString('en-IN')}
              </div>
            </div>
            <button
              type="button"
              onClick={onPayCounterItem}
              disabled={totalFunds < heldItemInfo.price}
              className="shrink-0 cursor-pointer rounded-lg bg-[#f59e0b] px-3 py-1.5 text-xs font-bold text-[#111827] hover:bg-[#fbbf24] disabled:cursor-not-allowed disabled:opacity-45"
            >
              Pay Counter
            </button>
          </div>
        )}

        <div className="mt-3 max-h-[52vh] space-y-2 overflow-y-auto pr-1">
          {menu.items.map((item) => {
            const canAfford = totalFunds >= item.price;
            return (
              <div
                key={item.templateId}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#f4efe6]/12 bg-[#16232f] px-3.5 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-white">
                      {item.name}
                    </span>
                    {item.isTool && (
                      <span className="rounded bg-[#0c4a6e] px-1.5 py-0.5 text-[10px] font-bold text-[#7dd3fc]">
                        Tool
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-[11px] text-[#9fb2c3]">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onBuyItem(item.templateId as WorldItemTemplateId)}
                  disabled={!canAfford}
                  className="shrink-0 cursor-pointer rounded-lg bg-[#22c55e] px-3 py-1.5 font-mono text-xs font-bold tabular-nums text-[#052e16] hover:bg-[#4ade80] disabled:cursor-not-allowed disabled:bg-[#334155] disabled:text-[#94a3b8]"
                >
                  Buy ₹{item.price}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
