import React, { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BellRing, Heart, ShoppingCart, Trash2 } from 'lucide-react';
import { EmptyState } from '../components/ui/EmptyState';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { Game } from '../types';
import {
  calculateFinalPrice,
  formatCurrency,
  getEffectiveDiscountPercentage,
  getOriginalDisplayPrice,
  hasActiveDiscount,
} from '../utils/pricing';

export const WishlistPage: React.FC = () => {
  const { currentUser, removeFromWishlist } = useAuth();
  const { games } = useStore();
  const { addToCart, isInCart } = useCart();
  const navigate = useNavigate();

  const wishlistedGames = useMemo(() => {
    if (!currentUser) return [];
    return currentUser.wishlistGameIds
      .map((id) => games.find((g) => g.id === id))
      .filter((g): g is Game => Boolean(g));
  }, [currentUser, games]);

  const onSaleCount = wishlistedGames.filter((g) => hasActiveDiscount(g)).length;

  const handleMoveToCart = async (game: Game) => {
    if (!isInCart(game.id)) {
      addToCart(game);
    }
    await removeFromWishlist(game.id, game.title);
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            My Wishlist
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {wishlistedGames.length} saved {wishlistedGames.length === 1 ? 'title' : 'titles'}
          </p>
        </div>
      </div>

      {/* Discount Notification Banner */}
      {onSaleCount > 0 && (
        <div className="rounded-2xl border border-[#b4f82b]/35 bg-[#b4f82b]/10 p-4 flex items-center gap-3">
          <BellRing className="h-5 w-5 text-[#b4f82b] shrink-0" />
          <p className="text-sm text-slate-100">
            <strong className="text-[#b4f82b]">Price Drop Alert:</strong> {onSaleCount}{' '}
            {onSaleCount === 1 ? 'game in your wishlist is' : 'games in your wishlist are'} currently on sale!
          </p>
        </div>
      )}

      {wishlistedGames.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your Wishlist is Empty"
          description="Tap the heart icon on any game to track price drops and save it for later."
          actionLabel="Discover Games"
          onAction={() => navigate('/discover')}
        />
      ) : (
        <div className="space-y-3.5">
          {wishlistedGames.map((game) => {
            const finalPrice = calculateFinalPrice(game);
            const originalPrice = getOriginalDisplayPrice(game);
            const discountPct = getEffectiveDiscountPercentage(game);
            const onSale = hasActiveDiscount(game);
            const inCart = isInCart(game.id);

            return (
              <div
                key={game.id}
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-4 rounded-2xl border border-slate-800/80 bg-[#11151f] hover:border-slate-700 transition-colors"
              >
                <Link
                  to={`/games/${game.id}`}
                  className="w-full sm:w-32 h-40 sm:h-24 rounded-xl overflow-hidden shrink-0 border border-slate-800"
                >
                  <img
                    src={game.bannerImage}
                    alt={game.title}
                    className="w-full h-full object-cover"
                  />
                </Link>

                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-semibold">
                      {game.genre}
                    </span>
                    {onSale && (
                      <span className="px-2 py-0.5 rounded-md bg-[#b4f82b] text-[#080a0f] text-[11px] font-extrabold">
                        ON SALE -{Math.round(discountPct)}%
                      </span>
                    )}
                  </div>
                  <Link
                    to={`/games/${game.id}`}
                    className="text-base font-bold text-white hover:text-[#b4f82b] transition-colors truncate block"
                  >
                    {game.title}
                  </Link>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-1">
                    {game.shortDescription}
                  </p>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-800/70">
                  <div className="text-left sm:text-right">
                    {onSale && (
                      <span className="text-xs text-slate-500 line-through block">
                        {formatCurrency(originalPrice)}
                      </span>
                    )}
                    <span className="text-lg font-extrabold text-white">
                      {formatCurrency(finalPrice)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleMoveToCart(game)}
                      className="px-3.5 py-2 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold flex items-center gap-1.5 transition-colors"
                    >
                      <ShoppingCart className="h-3.5 w-3.5" />
                      {inCart ? 'In Cart (Remove)' : 'Move to Cart'}
                    </button>
                    <button
                      onClick={() => removeFromWishlist(game.id, game.title)}
                      className="p-2 rounded-xl border border-slate-700 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 transition-colors"
                      title="Remove from wishlist"
                      aria-label={`Remove ${game.title} from wishlist`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

