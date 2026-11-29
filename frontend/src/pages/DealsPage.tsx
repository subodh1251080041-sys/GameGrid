import React, { useMemo } from 'react';
import { Copy, Tag, Percent } from 'lucide-react';
import { GameGrid } from '../components/games/GameGrid';
import { EmptyState } from '../components/ui/EmptyState';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import { getEffectiveDiscountPercentage, hasActiveDiscount } from '../utils/pricing';

export const DealsPage: React.FC = () => {
  const { games, coupons } = useStore();
  const { showToast } = useToast();

  const discountedGames = useMemo(
    () =>
      games
        .filter((g) => hasActiveDiscount(g))
        .sort((a, b) => getEffectiveDiscountPercentage(b) - getEffectiveDiscountPercentage(a)),
    [games]
  );

  const activeCoupons = useMemo(() => coupons.filter((c) => c.active), [coupons]);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    showToast(`Copied coupon code "${code}"! Apply it in your cart.`, 'success');
  };

  return (
    <div className="space-y-8 pb-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#b4f82b]">
          <Percent className="h-4 w-4" /> Storewide Specials
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display mt-1">
          Deals & Promotional Coupons
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Save on discounted titles and stack eligible promo codes at checkout.
        </p>
      </div>

      {/* Active Coupons Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {activeCoupons.map((coupon) => (
          <div
            key={coupon.code}
            className="p-4 rounded-2xl border border-slate-800 bg-[#11151f] flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-[#b4f82b]/15 text-[#b4f82b] text-xs font-extrabold">
                  {coupon.discountPercentage}% OFF
                </span>
                <span className="text-[11px] text-slate-400">
                  {coupon.minOrderValue > 0 ? `Min $${coupon.minOrderValue}` : 'No minimum'}
                </span>
              </div>
              <p className="text-lg font-extrabold text-white font-display mt-3">{coupon.code}</p>
              <p className="text-xs text-slate-400 mt-0.5">{coupon.description}</p>
            </div>
            <button
              onClick={() => copyCode(coupon.code)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Copy className="h-3.5 w-3.5 text-[#b4f82b]" /> Copy Code
            </button>
          </div>
        ))}
      </div>

      {/* Discounted Titles */}
      {discountedGames.length === 0 ? (
        <EmptyState
          icon={Tag}
          title="No active discounts right now"
          description="Check back soon or use a promotional coupon at checkout."
        />
      ) : (
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white font-display">
            On Sale Now ({discountedGames.length})
          </h2>
          <GameGrid games={discountedGames} />
        </div>
      )}
    </div>
  );
};

