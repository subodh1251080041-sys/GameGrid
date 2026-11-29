import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Trash2 } from 'lucide-react';
import { CartItem } from '../components/cart/CartItem';
import { CartSummary } from '../components/cart/CartSummary';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';

export const CartPage: React.FC = () => {
  const {
    cartItems,
    cartCount,
    subtotal,
    appliedCoupon,
    couponDiscount,
    finalTotal,
    removeFromCart,
    clearCart,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const handleCheckout = () => {
    if (!isAuthenticated) {
      showToast('Please sign in to proceed to checkout.', 'warning');
      navigate('/login', { state: { from: '/checkout' } });
      return;
    }
    navigate('/checkout');
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            Shopping Cart
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {cartCount === 0
              ? 'Your cart is waiting for your next adventure.'
              : `${cartCount} ${cartCount === 1 ? 'title' : 'titles'} ready for instant delivery`}
          </p>
        </div>

        {cartCount > 0 && (
          <button
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-800 bg-[#11151f] text-xs font-bold text-slate-300 hover:text-rose-400 hover:border-rose-500/40 transition-colors self-start"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Cart
          </button>
        )}
      </div>

      {cartCount === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="Your Shopping Cart is Empty"
          description="Explore trending games, special deals, or your wishlist to add titles to your cart."
          actionLabel="Browse Storefront"
          onAction={() => navigate('/discover')}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3.5">
            {cartItems.map((game) => (
              <CartItem key={game.id} game={game} onRemove={removeFromCart} />
            ))}
            <div className="pt-2">
              <Link
                to="/discover"
                className="text-xs font-bold text-[#b4f82b] hover:underline"
              >
                ← Continue Browsing Games
              </Link>
            </div>
          </div>

          <div className="lg:col-span-4">
            <CartSummary
              itemCount={cartCount}
              subtotal={subtotal}
              appliedCoupon={appliedCoupon}
              couponDiscount={couponDiscount}
              finalTotal={finalTotal}
              onApplyCoupon={(code) => applyCoupon(code)}
              onRemoveCoupon={removeCoupon}
              onProceedToCheckout={handleCheckout}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={clearCart}
        title="Clear Shopping Cart?"
        message="This will remove all games and any applied promo coupon from your cart."
        confirmLabel="Clear Cart"
      />
    </div>
  );
};

