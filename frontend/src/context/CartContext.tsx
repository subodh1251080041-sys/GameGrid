import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api } from '../services/api';
import { Coupon, Game, Order, PaymentDetails } from '../types';
import { calculateCouponDiscount, calculateFinalPrice } from '../utils/pricing';
import { useAuth } from './AuthContext';
import { useStore } from './StoreContext';
import { useToast } from './ToastContext';

interface CartContextValue {
  cartItems: Game[];
  cartCount: number;
  subtotal: number;
  appliedCoupon: Coupon | null;
  couponDiscount: number;
  finalTotal: number;
  isInCart: (gameId: string) => boolean;
  addToCart: (game: Game) => boolean;
  removeFromCart: (gameId: string) => void;
  clearCart: () => void;
  applyCoupon: (code: string, customSubtotal?: number) => Promise<Coupon>;
  removeCoupon: () => void;
  checkout: (payment: PaymentDetails, directGame?: Game | null) => Promise<Order>;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { currentUser, ownsGame, syncUser } = useAuth();
  const { games, coupons, refreshStore, pushNotification } = useStore();
  const { showToast } = useToast();

  const userKey = currentUser?.id ?? 'guest';

  const [cartIds, setCartIds] = useState<string[]>(() => api.getCartIds(userKey));
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(() =>
    api.getAppliedCouponCode()
  );

  useEffect(() => {
    const saved = api.getCartIds(userKey);
    // Merge guest cart items on login if user had items added before signing in
    if (userKey !== 'guest') {
      const guestItems = api.getCartIds('guest').filter((id) => !currentUser?.ownedGameIds.includes(id));
      if (guestItems.length > 0) {
        const merged = Array.from(new Set([...saved, ...guestItems]));
        api.setCartIds(userKey, merged);
        api.setCartIds('guest', []);
        setCartIds(merged);
        return;
      }
    }
    setCartIds(saved);
  }, [userKey, currentUser?.ownedGameIds]);

  const cartItems = useMemo(() => {
    return cartIds
      .map((id) => games.find((g) => g.id === id))
      .filter((g): g is Game => Boolean(g));
  }, [cartIds, games]);

  const subtotal = useMemo(() => {
    return Math.round(cartItems.reduce((acc, g) => acc + calculateFinalPrice(g), 0) * 100) / 100;
  }, [cartItems]);

  const appliedCoupon = useMemo(() => {
    if (!appliedCouponCode) return null;
    const found = coupons.find((c) => c.code === appliedCouponCode && c.active);
    if (!found) return null;
    if (cartItems.length > 0 && subtotal < found.minOrderValue) return null;
    return found;
  }, [appliedCouponCode, coupons, cartItems.length, subtotal]);

  const couponDiscount = useMemo(() => {
    return calculateCouponDiscount(appliedCoupon, subtotal);
  }, [appliedCoupon, subtotal]);

  const finalTotal = useMemo(() => {
    return Math.max(0, Math.round((subtotal - couponDiscount) * 100) / 100);
  }, [subtotal, couponDiscount]);

  const isInCart = useCallback((gameId: string) => cartIds.includes(gameId), [cartIds]);

  const addToCart = useCallback(
    (game: Game): boolean => {
      if (ownsGame(game.id)) {
        showToast(`You already own "${game.title}" in your library.`, 'info');
        return false;
      }
      if (cartIds.includes(game.id)) {
        showToast(`"${game.title}" is already in your cart.`, 'info');
        return false;
      }
      const next = [...cartIds, game.id];
      setCartIds(next);
      api.setCartIds(userKey, next);
      showToast(`${game.title} added to cart.`, 'success');
      return true;
    },
    [cartIds, ownsGame, showToast, userKey]
  );

  const removeFromCart = useCallback(
    (gameId: string) => {
      const target = games.find((g) => g.id === gameId);
      const next = cartIds.filter((id) => id !== gameId);
      setCartIds(next);
      api.setCartIds(userKey, next);
      if (next.length === 0) {
        setAppliedCouponCode(null);
        api.setAppliedCouponCode(null);
      }
      showToast(`${target?.title ?? 'Game'} removed from cart.`, 'info');
    },
    [cartIds, games, showToast, userKey]
  );

  const clearCart = useCallback(() => {
    setCartIds([]);
    api.setCartIds(userKey, []);
    setAppliedCouponCode(null);
    api.setAppliedCouponCode(null);
  }, [userKey]);

  const applyCoupon = useCallback(
    async (code: string, customSubtotal?: number): Promise<Coupon> => {
      const effectiveSubtotal = customSubtotal !== undefined ? customSubtotal : subtotal;
      const validCoupon = await api.validateCoupon(code, effectiveSubtotal);
      setAppliedCouponCode(validCoupon.code);
      api.setAppliedCouponCode(validCoupon.code);
      showToast(`Coupon ${validCoupon.code} applied successfully.`, 'success');
      return validCoupon;
    },
    [showToast, subtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCouponCode(null);
    api.setAppliedCouponCode(null);
    showToast('Promotional coupon removed.', 'info');
  }, [showToast]);

  const checkout = useCallback(
    async (payment: PaymentDetails, directGame?: Game | null): Promise<Order> => {
      if (!currentUser) {
        throw new Error('Please sign in to complete your purchase.');
      }

      const itemsToBuy = directGame ? [directGame] : cartItems;
      const itemsSubtotal =
        Math.round(itemsToBuy.reduce((acc, g) => acc + calculateFinalPrice(g), 0) * 100) / 100;

      const validCode =
        appliedCoupon && itemsSubtotal >= appliedCoupon.minOrderValue ? appliedCoupon.code : null;

      const { order, updatedUser } = await api.processCheckout({
        user: currentUser,
        games: itemsToBuy,
        payment,
        couponCode: validCode,
      });

      syncUser(updatedUser);

      if (!directGame) {
        setCartIds([]);
        api.setCartIds(userKey, []);
        setAppliedCouponCode(null);
        api.setAppliedCouponCode(null);
      } else {
        // Also remove direct-bought game if it happened to be in cart
        const remaining = cartIds.filter((id) => id !== directGame.id);
        setCartIds(remaining);
        api.setCartIds(userKey, remaining);
      }

      await refreshStore();
      pushNotification({
        title: `Order ${order.orderId} Confirmed`,
        message: `Purchased ${order.gameTitles.join(', ')} for $${order.finalTotal.toFixed(2)}.`,
        type: 'order',
        link: '/library',
      });
      showToast('Purchase completed successfully.', 'success');
      return order;
    },
    [appliedCoupon, cartIds, cartItems, currentUser, pushNotification, refreshStore, showToast, syncUser, userKey]
  );

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount: cartItems.length,
        subtotal,
        appliedCoupon,
        couponDiscount,
        finalTotal,
        isInCart,
        addToCart,
        removeFromCart,
        clearCart,
        applyCoupon,
        removeCoupon,
        checkout,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}

