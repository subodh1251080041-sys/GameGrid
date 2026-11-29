import { Coupon, Game } from '../types';

/**
 * Mirrors Java backend polymorphic Game.calculateFinalPrice() across Standard, Deluxe, and EarlyAccess editions.
 */
export function calculateFinalPrice(game: Game): number {
  if (game.edition === 'DELUXE') {
    const premium = Math.max(0, game.bundlePremium ?? 0);
    const totalBase = game.basePrice + premium;
    const discounted = totalBase * (1 - game.discountPercentage / 100);
    return Math.max(0, Math.round(discounted * 100) / 100);
  }

  if (game.edition === 'EARLY_ACCESS') {
    const supporter = Math.max(0, Math.min(30, game.earlySupporterDiscount ?? 0));
    const totalDiscountPercent = Math.min(90, game.discountPercentage + supporter);
    const discounted = game.basePrice * (1 - totalDiscountPercent / 100);
    return Math.max(0, Math.round(discounted * 100) / 100);
  }

  // STANDARD
  const discounted = game.basePrice * (1 - game.discountPercentage / 100);
  return Math.max(0, Math.round(discounted * 100) / 100);
}

export function getOriginalDisplayPrice(game: Game): number {
  if (game.edition === 'DELUXE') {
    return Math.round((game.basePrice + Math.max(0, game.bundlePremium ?? 0)) * 100) / 100;
  }
  return Math.round(game.basePrice * 100) / 100;
}

export function getEffectiveDiscountPercentage(game: Game): number {
  if (game.edition === 'EARLY_ACCESS') {
    return Math.min(90, game.discountPercentage + Math.max(0, Math.min(30, game.earlySupporterDiscount ?? 0)));
  }
  return game.discountPercentage;
}

export function hasActiveDiscount(game: Game): boolean {
  return getEffectiveDiscountPercentage(game) > 0.01;
}

export function getEditionLabel(edition: Game['edition']): string {
  switch (edition) {
    case 'DELUXE':
      return 'Deluxe Edition';
    case 'EARLY_ACCESS':
      return 'Early Access';
    default:
      return 'Standard Edition';
  }
}

export function calculateCouponDiscount(coupon: Coupon | null, subtotal: number): number {
  if (!coupon || !coupon.active || subtotal < coupon.minOrderValue) {
    return 0;
  }
  return Math.round(subtotal * (coupon.discountPercentage / 100) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

