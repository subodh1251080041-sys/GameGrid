import React, { useState } from 'react';
import { Tag, X, CheckCircle2, AlertCircle } from 'lucide-react';
import { Coupon } from '../../types';

interface CouponInputProps {
  appliedCoupon: Coupon | null;
  subtotal: number;
  onApply: (code: string) => Promise<Coupon>;
  onRemove: () => void;
}

export const CouponInput: React.FC<CouponInputProps> = ({
  appliedCoupon,
  subtotal,
  onApply,
  onRemove,
}) => {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      await onApply(code);
      setCode('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to apply coupon.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-3">
      <label className="text-xs font-bold uppercase tracking-wider text-slate-400 block">
        Promotional Coupon
      </label>

      {appliedCoupon ? (
        <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[#b4f82b]/10 border border-[#b4f82b]/35">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 text-[#b4f82b] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-extrabold text-[#b4f82b] truncate">
                {appliedCoupon.code} ({appliedCoupon.discountPercentage}% OFF)
              </p>
              <p className="text-[11px] text-slate-300">
                Active on orders ≥ ${appliedCoupon.minOrderValue.toFixed(2)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setError(null);
              onRemove();
            }}
            className="p-1 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            aria-label="Remove coupon"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Tag className="h-4 w-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (error) setError(null);
              }}
              placeholder="e.g. WELCOME20"
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white placeholder:text-slate-500 uppercase focus:outline-none focus:border-[#b4f82b]"
            />
          </div>
          <button
            type="submit"
            disabled={loading || subtotal <= 0}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-bold transition-colors"
          >
            {loading ? 'Applying...' : 'Apply'}
          </button>
        </form>
      )}

      {error && (
        <div className="flex items-start gap-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-xl p-2.5">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1.5 pt-1">
        {['GRID10', 'WELCOME20', 'LEVELUP15', 'SUMMER50'].map((hint) => (
          <button
            key={hint}
            type="button"
            onClick={() => setCode(hint)}
            className="px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-[10px] font-semibold text-slate-400 hover:text-[#b4f82b] hover:border-[#b4f82b]/40 transition-colors"
          >
            {hint}
          </button>
        ))}
      </div>
    </div>
  );
};

