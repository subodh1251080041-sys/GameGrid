import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Heart, ShoppingCart, Star, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { Game } from '../../types';
import {
  calculateFinalPrice,
  formatCurrency,
  getEditionLabel,
  getEffectiveDiscountPercentage,
  getOriginalDisplayPrice,
  hasActiveDiscount,
} from '../../utils/pricing';

interface GameCardProps {
  game: Game;
  variant?: 'grid' | 'list';
}

export const GameCard: React.FC<GameCardProps> = ({ game, variant = 'grid' }) => {
  const { ownsGame, isWishlisted, toggleWishlist } = useAuth();
  const { addToCart, isInCart } = useCart();
  const navigate = useNavigate();

  const owned = ownsGame(game.id);
  const inCart = isInCart(game.id);
  const wishlisted = isWishlisted(game.id);
  const finalPrice = calculateFinalPrice(game);
  const originalPrice = getOriginalDisplayPrice(game);
  const discountPct = getEffectiveDiscountPercentage(game);
  const onSale = hasActiveDiscount(game);

  const handleCartClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (owned) {
      navigate('/library');
      return;
    }
    if (inCart) {
      navigate('/cart');
      return;
    }
    addToCart(game);
  };

  const handleWishlistClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    await toggleWishlist(game.id, game.title);
  };

  if (variant === 'list') {
    return (
      <Link
        to={`/games/${game.id}`}
        className="group flex flex-col sm:flex-row items-stretch gap-4 p-4 rounded-2xl border border-slate-800/80 bg-[#11151f] hover:border-slate-700 hover:bg-[#151a27] transition-all"
      >
        <div className="relative w-full sm:w-48 h-44 sm:h-32 rounded-xl overflow-hidden shrink-0 border border-slate-800">
          <img
            src={game.bannerImage}
            alt={game.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {onSale && (
            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-[#b4f82b] text-[#080a0f] text-xs font-extrabold">
              -{Math.round(discountPct)}%
            </span>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col justify-between py-0.5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-semibold">
                {game.genre}
              </span>
              {game.edition !== 'STANDARD' && (
                <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 border border-purple-500/25 text-[11px] font-semibold">
                  {getEditionLabel(game.edition)}
                </span>
              )}
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400" />
                {game.rating.toFixed(1)}
              </span>
            </div>
            <h3 className="text-base font-bold text-white group-hover:text-[#b4f82b] transition-colors truncate">
              {game.title}
            </h3>
            <p className="text-xs text-slate-400 mt-1 line-clamp-2">{game.shortDescription}</p>
          </div>

          <p className="text-xs text-slate-500 mt-2">
            {game.developer} • Released {game.releaseDate}
          </p>
        </div>

        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-800/70">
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
            {!owned && (
              <button
                onClick={handleWishlistClick}
                className={`p-2 rounded-xl border transition-colors ${
                  wishlisted
                    ? 'border-rose-500/40 bg-rose-500/15 text-rose-400'
                    : 'border-slate-700 bg-slate-800/60 text-slate-400 hover:text-white'
                }`}
                title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                aria-label="Toggle wishlist"
              >
                <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-400' : ''}`} />
              </button>
            )}
            <button
              onClick={handleCartClick}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                owned
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : inCart
                  ? 'bg-slate-800 text-[#b4f82b] border border-[#b4f82b]/40'
                  : 'bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f]'
              }`}
            >
              {owned ? (
                <>
                  <Check className="h-3.5 w-3.5" /> In Library
                </>
              ) : inCart ? (
                <>
                  <ShoppingCart className="h-3.5 w-3.5" /> In Cart
                </>
              ) : (
                <>
                  <ShoppingCart className="h-3.5 w-3.5" /> Add
                </>
              )}
            </button>
          </div>
        </div>
      </Link>
    );
  }

  return (
    <Link
      to={`/games/${game.id}`}
      className="group flex flex-col rounded-2xl border border-slate-800/80 bg-[#11151f] hover:border-slate-700 hover:-translate-y-1 transition-all duration-200 overflow-hidden shadow-card"
    >
      {/* Artwork Header */}
      <div className="relative aspect-[3/4] overflow-hidden bg-[#0a0d14]">
        <img
          src={game.coverImage}
          alt={game.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#11151f] via-transparent to-black/30" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-start justify-between gap-2">
          <div className="flex flex-col gap-1.5">
            {onSale && (
              <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#b4f82b] text-[#080a0f] text-xs font-extrabold shadow-lg">
                -{Math.round(discountPct)}%
              </span>
            )}
            {game.edition !== 'STANDARD' && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-md border border-white/10 text-[10px] font-bold uppercase tracking-wide text-purple-200">
                <Sparkles className="h-2.5 w-2.5 text-purple-400" />
                {game.edition === 'DELUXE' ? 'Deluxe' : 'Early Access'}
              </span>
            )}
          </div>

          {!owned && (
            <button
              onClick={handleWishlistClick}
              className={`p-2 rounded-xl backdrop-blur-md border transition-all ${
                wishlisted
                  ? 'bg-rose-500/25 border-rose-400/50 text-rose-300'
                  : 'bg-black/50 border-white/10 text-slate-300 hover:text-white hover:bg-black/75'
              }`}
              title={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
              aria-label="Toggle wishlist"
            >
              <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-400' : ''}`} />
            </button>
          )}
        </div>

        {/* Bottom rating & genre overlay */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
          <span className="px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm border border-white/10 text-[11px] font-semibold text-slate-200">
            {game.genre}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm border border-white/10 text-[11px] font-bold text-amber-400">
            <Star className="h-3 w-3 fill-amber-400" />
            {game.rating.toFixed(1)}
          </span>
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white group-hover:text-[#b4f82b] transition-colors line-clamp-1">
            {game.title}
          </h3>
          <p className="text-xs text-slate-400 mt-0.5 truncate">{game.publisher}</p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800/70">
          <div>
            {onSale && (
              <span className="text-[11px] text-slate-500 line-through block leading-none mb-0.5">
                {formatCurrency(originalPrice)}
              </span>
            )}
            <span className="text-base font-extrabold text-white leading-none">
              {formatCurrency(finalPrice)}
            </span>
          </div>

          <button
            onClick={handleCartClick}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
              owned
                ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                : inCart
                ? 'bg-slate-800 text-[#b4f82b] border border-[#b4f82b]/40'
                : 'bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f]'
            }`}
          >
            {owned ? (
              <>
                <Check className="h-3.5 w-3.5" /> Owned
              </>
            ) : inCart ? (
              <>
                <ShoppingCart className="h-3.5 w-3.5" /> In Cart
              </>
            ) : (
              <>
                <ShoppingCart className="h-3.5 w-3.5" /> Add
              </>
            )}
          </button>
        </div>
      </div>
    </Link>
  );
};

