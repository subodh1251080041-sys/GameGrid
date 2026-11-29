import React from 'react';
import { Link } from 'react-router-dom';
import { Trash2, Heart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Game } from '../../types';
import {
  calculateFinalPrice,
  formatCurrency,
  getEditionLabel,
  getEffectiveDiscountPercentage,
  getOriginalDisplayPrice,
  hasActiveDiscount,
} from '../../utils/pricing';

interface CartItemProps {
  game: Game;
  onRemove: (gameId: string) => void;
}

export const CartItem: React.FC<CartItemProps> = ({ game, onRemove }) => {
  const { isWishlisted, toggleWishlist } = useAuth();
  const finalPrice = calculateFinalPrice(game);
  const originalPrice = getOriginalDisplayPrice(game);
  const discountPct = getEffectiveDiscountPercentage(game);
  const onSale = hasActiveDiscount(game);
  const wishlisted = isWishlisted(game.id);

  return (
    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 p-4 rounded-2xl border border-slate-800/80 bg-[#11151f] hover:border-slate-700 transition-colors">
      <Link
        to={`/games/${game.id}`}
        className="w-full sm:w-28 h-40 sm:h-24 rounded-xl overflow-hidden shrink-0 border border-slate-800"
      >
        <img
          src={game.bannerImage}
          alt={game.title}
          className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
        />
      </Link>

      <div className="flex-1 min-w-0">
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] font-semibold">
            {game.genre}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-purple-500/15 text-purple-300 text-[11px] font-semibold">
            {getEditionLabel(game.edition)}
          </span>
          {onSale && (
            <span className="px-2 py-0.5 rounded-md bg-[#b4f82b] text-[#080a0f] text-[11px] font-extrabold">
              -{Math.round(discountPct)}%
            </span>
          )}
        </div>
        <Link
          to={`/games/${game.id}`}
          className="text-base font-bold text-white hover:text-[#b4f82b] transition-colors truncate block"
        >
          {game.title}
        </Link>
        <p className="text-xs text-slate-400 mt-0.5">
          {game.publisher} • {game.sizeGb} GB download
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
            type="button"
            onClick={() => toggleWishlist(game.id, game.title)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1 transition-colors ${
              wishlisted
                ? 'border-rose-500/40 bg-rose-500/10 text-rose-300'
                : 'border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-rose-400' : ''}`} />
            <span className="hidden md:inline">{wishlisted ? 'Wishlisted' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => onRemove(game.id)}
            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 text-slate-400 hover:text-rose-400 hover:border-rose-500/40 hover:bg-rose-500/10 flex items-center gap-1 transition-colors"
            aria-label={`Remove ${game.title} from cart`}
          >
            <Trash2 className="h-3.5 w-3.5" /> Remove
          </button>
        </div>
      </div>
    </div>
  );
};

