import React, { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  CreditCard,
  Lock,
  Receipt,
  Smartphone,
  Wallet,
  ArrowLeft,
} from 'lucide-react';
import { CouponInput } from '../components/cart/CouponInput';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { Order, PaymentMethodType } from '../types';
import { calculateCouponDiscount, calculateFinalPrice, formatCurrency } from '../utils/pricing';

export const CheckoutPage: React.FC = () => {
  const { currentUser } = useAuth();
  const {
    cartItems,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
    checkout,
  } = useCart();
  const { games } = useStore();
  const location = useLocation();
  const navigate = useNavigate();

  const directGameId = (location.state as { directGameId?: string } | null)?.directGameId;
  const directGame = useMemo(
    () => (directGameId ? games.find((g) => g.id === directGameId) ?? null : null),
    [directGameId, games]
  );

  const itemsToPurchase = useMemo(
    () => (directGame ? [directGame] : cartItems),
    [cartItems, directGame]
  );

  const subtotal = useMemo(
    () =>
      Math.round(itemsToPurchase.reduce((sum, g) => sum + calculateFinalPrice(g), 0) * 100) /
      100,
    [itemsToPurchase]
  );

  const effectiveCoupon = useMemo(() => {
    if (!appliedCoupon || subtotal < appliedCoupon.minOrderValue) return null;
    return appliedCoupon;
  }, [appliedCoupon, subtotal]);

  const discountAmount = calculateCouponDiscount(effectiveCoupon, subtotal);
  const finalTotal = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('WALLET');
  const [cardNumber, setCardNumber] = useState('4532 8890 1234 4242');
  const [cardHolder, setCardHolder] = useState(currentUser?.username ?? '');
  const [expiry, setExpiry] = useState('12/28');
  const [upiId, setUpiId] = useState(`${currentUser?.username ?? 'gamer'}@okaxis`);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  if (completedOrder) {
    return (
      <div className="max-w-2xl mx-auto py-8 space-y-6">
        <div className="rounded-3xl border border-[#b4f82b]/40 bg-[#11151f] p-8 space-y-6 shadow-2xl">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="h-16 w-16 rounded-2xl bg-[#b4f82b]/15 border border-[#b4f82b]/40 flex items-center justify-center text-[#b4f82b]">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
              Purchase Successful!
            </h1>
            <p className="text-sm text-slate-300">
              All purchased games have been permanently unlocked in your Game Grid Library.
            </p>
          </div>

          {/* Receipt Box */}
          <div className="rounded-2xl border border-slate-800 bg-[#0b0e15] p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                <Receipt className="h-4 w-4 text-[#b4f82b]" /> Official Receipt
              </span>
              <span className="text-xs font-bold text-[#b4f82b]">{completedOrder.orderId}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-slate-500 block">Account</span>
                <strong className="text-white">{completedOrder.customerUsername}</strong>
              </div>
              <div>
                <span className="text-slate-500 block">Date & Time</span>
                <strong className="text-white">{completedOrder.timestamp}</strong>
              </div>
              <div className="col-span-2">
                <span className="text-slate-500 block">Payment Method</span>
                <strong className="text-white">{completedOrder.paymentMethod}</strong>
              </div>
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-1.5">
              <span className="text-xs text-slate-500 block">Delivered Titles</span>
              {completedOrder.gameTitles.map((title) => (
                <div key={title} className="flex items-center gap-2 text-sm font-semibold text-white">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                  <span>{title}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-slate-800 pt-3 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-400">
                <span>Subtotal</span>
                <span>{formatCurrency(completedOrder.subtotal)}</span>
              </div>
              {completedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-[#b4f82b]">
                  <span>
                    Coupon Savings{' '}
                    {completedOrder.couponCode ? `(${completedOrder.couponCode})` : ''}
                  </span>
                  <span>-{formatCurrency(completedOrder.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-extrabold text-white pt-1">
                <span>Total Paid</span>
                <span>{formatCurrency(completedOrder.finalTotal)}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <Link
              to="/library"
              className="flex-1 py-3 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-sm font-extrabold text-center transition-colors"
            >
              Go to My Library
            </Link>
            <Link
              to="/discover"
              className="flex-1 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-bold text-center transition-colors"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (itemsToPurchase.length === 0) {
    return (
      <EmptyState
        icon={Wallet}
        title="Nothing to Checkout"
        description="Add a game to your cart or choose Buy Now on any title."
        actionLabel="Browse Games"
        onAction={() => navigate('/discover')}
      />
    );
  }

  const handleConfirmPurchase = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const order = await checkout(
        {
          method: paymentMethod,
          cardNumber,
          cardHolder,
          expiry,
          upiId,
        },
        directGame
      );
      setCompletedOrder(order);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 pb-10">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back
      </button>

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
          Secure Checkout
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Select your payment strategy and confirm instant digital delivery.
        </p>
      </div>

      <form onSubmit={handleConfirmPurchase} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Payment Strategy & Form */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-slate-800/90 bg-[#11151f] p-6 space-y-5">
            <h2 className="text-lg font-bold text-white font-display">
              1. Payment Method
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'WALLET' as PaymentMethodType,
                  label: 'Digital Wallet',
                  sub: currentUser ? formatCurrency(currentUser.walletBalance) : '$0.00',
                  icon: Wallet,
                },
                {
                  id: 'CREDIT_CARD' as PaymentMethodType,
                  label: 'Credit / Debit',
                  sub: 'Visa / Mastercard',
                  icon: CreditCard,
                },
                {
                  id: 'UPI' as PaymentMethodType,
                  label: 'Instant UPI',
                  sub: 'VPA Transfer',
                  icon: Smartphone,
                },
              ].map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(opt.id);
                      setError(null);
                    }}
                    className={`p-4 rounded-xl border text-left transition-all ${
                      active
                        ? 'border-[#b4f82b] bg-[#b4f82b]/10'
                        : 'border-slate-800 bg-[#0b0e15] hover:border-slate-700'
                    }`}
                  >
                    <Icon className={`h-5 w-5 mb-2 ${active ? 'text-[#b4f82b]' : 'text-slate-400'}`} />
                    <p className="text-sm font-bold text-white">{opt.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{opt.sub}</p>
                  </button>
                );
              })}
            </div>

            {/* Strategy Specific Inputs */}
            {paymentMethod === 'WALLET' && currentUser && (
              <div className="p-4 rounded-xl bg-[#0b0e15] border border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-400">Available Wallet Balance</p>
                  <p className="text-xl font-extrabold text-[#b4f82b]">
                    {formatCurrency(currentUser.walletBalance)}
                  </p>
                </div>
                {currentUser.walletBalance < finalTotal ? (
                  <Link
                    to="/profile"
                    className="px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-bold hover:bg-amber-500/25"
                  >
                    Insufficient Funds — Add Funds
                  </Link>
                ) : (
                  <span className="text-xs font-semibold text-emerald-400">
                    Remaining after order: {formatCurrency(currentUser.walletBalance - finalTotal)}
                  </span>
                )}
              </div>
            )}

            {paymentMethod === 'CREDIT_CARD' && (
              <div className="space-y-3 pt-1">
                <div>
                  <label className="text-xs font-semibold text-slate-400 block mb-1">
                    Card Number
                  </label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    placeholder="4532 8890 1234 4242"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1">
                      Cardholder Name
                    </label>
                    <input
                      type="text"
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-400 block mb-1">
                      Expiration (MM/YY)
                    </label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="12/28"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
                      required
                    />
                  </div>
                </div>
              </div>
            )}

            {paymentMethod === 'UPI' && (
              <div className="pt-1">
                <label className="text-xs font-semibold text-slate-400 block mb-1">
                  UPI VPA Address
                </label>
                <input
                  type="text"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  placeholder="gamer@okaxis"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
                  required
                />
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Order Review */}
        <div className="lg:col-span-5 rounded-2xl border border-slate-800/90 bg-[#11151f] p-6 space-y-5 sticky top-24">
          <h2 className="text-lg font-bold text-white font-display">2. Order Review</h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {itemsToPurchase.map((game) => (
              <div
                key={game.id}
                className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0b0e15] border border-slate-800/70"
              >
                <img
                  src={game.coverImage}
                  alt={game.title}
                  className="h-12 w-9 rounded-lg object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{game.title}</p>
                  <p className="text-[11px] text-slate-400">{game.genre}</p>
                </div>
                <span className="text-sm font-bold text-white">
                  {formatCurrency(calculateFinalPrice(game))}
                </span>
              </div>
            ))}
          </div>

          <CouponInput
            appliedCoupon={effectiveCoupon}
            subtotal={subtotal}
            onApply={(code) => applyCoupon(code, subtotal)}
            onRemove={removeCoupon}
          />

          <div className="border-t border-slate-800 pt-4 space-y-2 text-sm">
            <div className="flex justify-between text-slate-300">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-slate-300">
              <span>Discount</span>
              <span className={discountAmount > 0 ? 'text-[#b4f82b] font-bold' : 'text-slate-500'}>
                {discountAmount > 0 ? `-${formatCurrency(discountAmount)}` : '$0.00'}
              </span>
            </div>
            <div className="flex justify-between text-lg font-extrabold text-white pt-2 border-t border-slate-800">
              <span>Final Total</span>
              <span className="text-[#b4f82b]">{formatCurrency(finalTotal)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 px-5 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] disabled:opacity-60 text-[#080a0f] text-sm font-extrabold flex items-center justify-center gap-2 shadow-glow transition-all"
          >
            <Lock className="h-4 w-4" />
            {submitting ? 'Authorizing Payment...' : `Confirm & Pay ${formatCurrency(finalTotal)}`}
          </button>
        </div>
      </form>
    </div>
  );
};

