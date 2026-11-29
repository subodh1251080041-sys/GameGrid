import React, { useEffect, useState } from 'react';
import { Coupon } from '../../types';
import { Modal } from '../ui/Modal';

interface CouponFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  editingCoupon: Coupon | null;
  onSave: (coupon: Coupon) => Promise<void>;
}

export const CouponFormModal: React.FC<CouponFormModalProps> = ({
  isOpen,
  onClose,
  editingCoupon,
  onSave,
}) => {
  const [code, setCode] = useState('');
  const [discountPercentage, setDiscountPercentage] = useState('15');
  const [minOrderValue, setMinOrderValue] = useState('20');
  const [active, setActive] = useState(true);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingCoupon) {
      setCode(editingCoupon.code);
      setDiscountPercentage(String(editingCoupon.discountPercentage));
      setMinOrderValue(String(editingCoupon.minOrderValue));
      setActive(editingCoupon.active);
      setDescription(editingCoupon.description ?? '');
    } else {
      setCode('');
      setDiscountPercentage('20');
      setMinOrderValue('25');
      setActive(true);
      setDescription('');
    }
  }, [editingCoupon, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) return;
    const pct = Math.max(1, Math.min(80, Number(discountPercentage) || 10));
    const min = Math.max(0, Number(minOrderValue) || 0);
    await onSave({
      code: code.trim().toUpperCase(),
      discountPercentage: pct,
      minOrderValue: min,
      active,
      description:
        description.trim() ||
        `${pct}% off ${min > 0 ? `orders over $${min.toFixed(2)}` : 'any order'}`,
    });
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={editingCoupon ? `Edit Coupon: ${editingCoupon.code}` : 'Create Promo Coupon'}
      maxWidthClass="max-w-md"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Coupon Code</label>
          <input
            type="text"
            value={code}
            disabled={Boolean(editingCoupon)}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="e.g. WINTER25"
            className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white uppercase disabled:opacity-50"
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">
              Discount % (1-80)
            </label>
            <input
              type="number"
              min="1"
              max="80"
              value={discountPercentage}
              onChange={(e) => setDiscountPercentage(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
              required
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">
              Min Order ($)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={minOrderValue}
              onChange={(e) => setMinOrderValue(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
              required
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Description</label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional promotional tagline"
            className="w-full px-3 py-2 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white"
          />
        </div>

        <label className="flex items-center gap-2 text-xs font-semibold text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
            className="accent-[#b4f82b]"
          />
          Active & Redeemable at Checkout
        </label>

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-sm font-semibold hover:bg-slate-700"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-sm font-extrabold"
          >
            Save Coupon
          </button>
        </div>
      </form>
    </Modal>
  );
};

