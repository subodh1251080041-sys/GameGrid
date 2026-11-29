import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Info, ShoppingCart, Sparkles, Star, Zap } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { Game } from '../../types';
import {
  calculateFinalPrice,
  formatCurrency,
  getEditionLabel,
  getEffectiveDiscountPercentage,
  getOriginalDisplayPrice,
  hasActiveDiscount,
} from '../../utils/pricing';

interface FeaturedGameProps {
  featuredGames: Game[];
}

export const FeaturedGame: React.FC<FeaturedGameProps> = ({ featuredGames }) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const { settings } = useStore();
  const { ownsGame } = useAuth();
  const { addToCart, isInCart } = useCart();
  const navigate = useNavigate();

  const items = featuredGames.slice(0, 5);

  useEffect(() => {
    if (!settings.autoPlayHero || items.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [items.length, settings.autoPlayHero]);

  if (items.length === 0) return null;

  const game = items[activeIndex % items.length];
  const owned = ownsGame(game.id);
  const inCart = isInCart(game.id);
  const finalPrice = calculateFinalPrice(game);
  const originalPrice = getOriginalDisplayPrice(game);
  const discountPct = getEffectiveDiscountPercentage(game);
  const onSale = hasActiveDiscount(game);

  const handleBuyNow = () => {
    if (owned) {
      navigate('/library');
      return;
    }
    navigate('/checkout', { state: { directGameId: game.id } });
  };

  return (
    <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
      {/* Main Hero Banner */}
      <div className="xl:col-span-9 relative rounded-3xl overflow-hidden border border-slate-800/90 bg-[#0d111a] min-h-[380px] sm:min-h-[440px] flex items-end shadow-2xl">
        <img
          src={game.bannerImage}
          alt={game.title}
          className="absolute inset-0 w-full h-full object-cover transition-all duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#080a0f] via-[#080a0f]/80 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080a0f] via-[#080a0f]/35 to-transparent" />

        <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#b4f82b]/15 border border-[#b4f82b]/35 text-[#b4f82b] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="h-3.5 w-3.5" /> Featured Spotlight
            </span>
            <span className="px-2.5 py-1 rounded-full bg-white/10 backdrop-blur-md text-xs font-semibold text-slate-200">
              {game.genre} • {getEditionLabel(game.edition)}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/50 text-xs font-bold text-amber-400">
              <Star className="h-3.5 w-3.5 fill-amber-400" /> {game.rating.toFixed(1)}
            </span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold text-white font-display tracking-tight leading-tight">
            {game.title}
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed line-clamp-2">
            {game.shortDescription}
          </p>

          {/* Price Block */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            {onSale && (
              <span className="px-2.5 py-1 rounded-lg bg-[#b4f82b] text-[#080a0f] text-sm font-extrabold">
                -{Math.round(discountPct)}% OFF
              </span>
            )}
            <div className="flex items-baseline gap-2.5">
              <span className="text-2xl sm:text-3xl font-extrabold text-white">
                {formatCurrency(finalPrice)}
              </span>
              {onSale && (
                <span className="text-sm text-slate-400 line-through">
                  {formatCurrency(originalPrice)}
                </span>
              )}
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleBuyNow}
              className="px-6 py-3 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-sm font-extrabold flex items-center gap-2 shadow-glow transition-all"
            >
              {owned ? (
                <>
                  <Check className="h-4 w-4" /> In Your Library
                </>
              ) : (
                <>
                  <Zap className="h-4 w-4 fill-[#080a0f]" /> Buy Now
                </>
              )}
            </button>

            {!owned && (
              <button
                onClick={() => (inCart ? navigate('/cart') : addToCart(game))}
                className="px-5 py-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-sm font-bold flex items-center gap-2 backdrop-blur-md transition-all"
              >
                <ShoppingCart className="h-4 w-4" />
                {inCart ? 'Go to Cart' : 'Add to Cart'}
              </button>
            )}

            <Link
              to={`/games/${game.id}`}
              className="px-5 py-3 rounded-xl bg-black/50 hover:bg-black/75 border border-slate-700 text-slate-200 text-sm font-semibold flex items-center gap-2 transition-all"
            >
              <Info className="h-4 w-4" /> View Details
            </Link>
          </div>
        </div>
      </div>

      {/* Right Rail Selector */}
      <div className="xl:col-span-3 grid grid-cols-2 sm:grid-cols-5 xl:grid-cols-1 gap-2.5">
        {items.map((item, idx) => {
          const isActive = idx === activeIndex % items.length;
          return (
            <button
              key={item.id}
              onClick={() => setActiveIndex(idx)}
              className={`group flex items-center gap-3 p-2.5 rounded-2xl border text-left transition-all ${
                isActive
                  ? 'border-[#b4f82b]/60 bg-[#151c29] shadow-glow'
                  : 'border-slate-800/80 bg-[#10141d] hover:bg-[#151a26] hover:border-slate-700'
              }`}
            >
              <img
                src={item.coverImage}
                alt={item.title}
                className="h-14 w-11 rounded-lg object-cover shrink-0 border border-slate-700/50"
              />
              <div className="min-w-0 flex-1 hidden sm:block">
                <p
                  className={`text-xs font-bold truncate ${
                    isActive ? 'text-[#b4f82b]' : 'text-slate-200 group-hover:text-white'
                  }`}
                >
                  {item.title}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  {formatCurrency(calculateFinalPrice(item))}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};

