import React from 'react';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import { Coupon } from '../../types';
import { formatCurrency } from '../../utils/pricing';
import { CouponInput } from './CouponInput';

interface CartSummaryProps {
  itemCount: number;
  subtotal: number;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  finalTotal: number;
  onApplyCoupon: (code: string) => Promise<Coupon>;
  onRemoveCoupon: () => void;
  onProceedToCheckout: () => void;
}

export const CartSummary: React.FC<CartSummaryProps> = ({
  itemCount,
  subtotal,
  appliedCoupon,
  couponDiscount,
  finalTotal,
  onApplyCoupon,
  onRemoveCoupon,
  onProceedToCheckout,
}) => {
  return (
    <div className="rounded-2xl border border-slate-800/90 bg-[#11151f] p-6 space-y-5 sticky top-24">
      <h2 className="text-lg font-bold text-white font-display">Order Summary</h2>

      <div className="space-y-3 text-sm border-b border-slate-800 pb-4">
        <div className="flex items-center justify-between text-slate-300">
          <span>Games ({itemCount})</span>
          <span className="font-semibold text-white">{formatCurrency(subtotal)}</span>
        </div>

        <div className="flex items-center justify-between text-slate-300">
          <span>Coupon Savings</span>
          <span className={couponDiscount > 0 ? 'font-bold text-[#b4f82b]' : 'text-slate-500'}>
            {couponDiscount > 0 ? `-${formatCurrency(couponDiscount)}` : '$0.00'}
          </span>
        </div>

        <div className="flex items-center justify-between text-slate-300">
          <span>Platform Delivery</span>
          <span className="text-xs font-semibold text-emerald-400">Instant Digital Key</span>
        </div>
      </div>

      <CouponInput
        appliedCoupon={appliedCoupon}
        subtotal={subtotal}
        onApply={onApplyCoupon}
        onRemove={onRemoveCoupon}
      />

      <div className="pt-4 border-t border-slate-800 flex items-baseline justify-between">
        <span className="text-sm font-bold text-slate-200">Estimated Total</span>
        <span className="text-2xl font-extrabold text-white">{formatCurrency(finalTotal)}</span>
      </div>

      <button
        type="button"
        onClick={onProceedToCheckout}
        disabled={itemCount === 0}
        className="w-full py-3.5 px-5 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] disabled:opacity-50 text-[#080a0f] text-sm font-extrabold flex items-center justify-center gap-2 shadow-glow transition-all"
      >
        Proceed to Checkout <ArrowRight className="h-4 w-4" />
      </button>

      <p className="text-[11px] text-slate-500 flex items-center justify-center gap-1.5">
        <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
        1-license per account • Instant library delivery
      </p>
    </div>
  );
};

