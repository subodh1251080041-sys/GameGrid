import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  Cpu,
  HardDrive,
  Heart,
  Monitor,
  ShoppingCart,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { GameGrid } from '../components/games/GameGrid';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useStore } from '../context/StoreContext';
import { useToast } from '../context/ToastContext';
import {
  calculateFinalPrice,
  formatCurrency,
  getEditionLabel,
  getEffectiveDiscountPercentage,
  getOriginalDisplayPrice,
  hasActiveDiscount,
} from '../utils/pricing';

export const GameDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { games, reviews, recordRecentlyViewed, submitReview } = useStore();
  const { currentUser, ownsGame, isWishlisted, toggleWishlist } = useAuth();
  const { addToCart, isInCart } = useCart();
  const { showToast } = useToast();

  const [specTab, setSpecTab] = useState<'minimum' | 'recommended'>('recommended');
  const [activeShot, setActiveShot] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const game = useMemo(
    () => games.find((g) => g.id.toUpperCase() === (id ?? '').toUpperCase()),
    [games, id]
  );

  useEffect(() => {
    if (game) {
      recordRecentlyViewed(game.id);
    }
  }, [game, recordRecentlyViewed]);

  const gameReviews = useMemo(
    () => (game ? reviews.filter((r) => r.gameId === game.id) : []),
    [game, reviews]
  );

  const relatedGames = useMemo(() => {
    if (!game) return [];
    return games
      .filter((g) => g.id !== game.id && (g.genre === game.genre || g.publisher === game.publisher))
      .slice(0, 4);
  }, [game, games]);

  if (!game) {
    return (
      <EmptyState
        icon={Monitor}
        title="Game Not Found"
        description="The requested title could not be found in the Game Grid catalog."
        actionLabel="Return to Discover"
        onAction={() => navigate('/discover')}
      />
    );
  }

  const owned = ownsGame(game.id);
  const inCart = isInCart(game.id);
  const wishlisted = isWishlisted(game.id);
  const finalPrice = calculateFinalPrice(game);
  const originalPrice = getOriginalDisplayPrice(game);
  const discountPct = getEffectiveDiscountPercentage(game);
  const onSale = hasActiveDiscount(game);
  const activeSpecs = game.systemRequirements[specTab];

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    setSubmittingReview(true);
    try {
      await submitReview(currentUser, game.id, reviewRating, reviewComment);
      setReviewComment('');
      setReviewRating(5);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to post review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="space-y-10 pb-12">
      {/* Breadcrumb Back */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Store
      </button>

      {/* Cinematic Banner Header */}
      <section className="relative rounded-3xl overflow-hidden border border-slate-800 bg-[#0d111a]">
        <div className="relative h-64 sm:h-80 lg:h-96">
          <img
            src={game.bannerImage}
            alt={game.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0d111a] via-[#0d111a]/60 to-transparent" />
        </div>

        <div className="relative z-10 px-6 sm:px-8 pb-8 -mt-28 sm:-mt-36 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          {/* Cover & Key Meta */}
          <div className="lg:col-span-8 flex flex-col sm:flex-row gap-6 items-start sm:items-end">
            <img
              src={game.coverImage}
              alt={game.title}
              className="w-36 sm:w-44 aspect-[3/4] rounded-2xl object-cover border-2 border-slate-700/80 shadow-2xl shrink-0"
            />
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-[#b4f82b]/15 border border-[#b4f82b]/30 text-[#b4f82b] text-xs font-bold">
                  {game.genre}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-200 text-xs font-bold inline-flex items-center gap-1">
                  <Sparkles className="h-3 w-3" /> {getEditionLabel(game.edition)}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/60 text-amber-400 text-xs font-bold">
                  <Star className="h-3.5 w-3.5 fill-amber-400" /> {game.rating.toFixed(1)} ({game.reviewCount} reviews)
                </span>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-white font-display tracking-tight">
                {game.title}
              </h1>

              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-300">
                <span>
                  Developer: <strong className="text-white">{game.developer}</strong>
                </span>
                <span>
                  Publisher: <strong className="text-white">{game.publisher}</strong>
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  {game.releaseDate}
                </span>
                <span className="inline-flex items-center gap-1">
                  <HardDrive className="h-3.5 w-3.5 text-slate-400" />
                  {game.sizeGb} GB
                </span>
              </div>
            </div>
          </div>

          {/* Purchase Card */}
          <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#131823]/95 backdrop-blur-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                {onSale && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded bg-[#b4f82b] text-[#080a0f] text-xs font-extrabold">
                      -{Math.round(discountPct)}%
                    </span>
                    <span className="text-xs text-slate-400 line-through">
                      {formatCurrency(originalPrice)}
                    </span>
                  </div>
                )}
                <p className="text-3xl font-extrabold text-white">{formatCurrency(finalPrice)}</p>
              </div>
              <span className="text-xs font-semibold text-slate-400">{game.id}</span>
            </div>

            {/* Edition Bonus Info */}
            <div className="p-3 rounded-xl bg-[#0b0e15] border border-slate-800/80 text-xs text-slate-300 space-y-1">
              {game.edition === 'DELUXE' && (
                <>
                  <p className="font-bold text-purple-300">Deluxe Bundle Includes:</p>
                  <p>
                    Base Game
                    {game.seasonPassIncluded ? ' + Season Pass' : ''}
                    {game.soundtrackIncluded ? ' + Digital OST & Artbook' : ''}
                    {game.bundlePremium ? ` (+$${game.bundlePremium.toFixed(2)} content value)` : ''}
                  </p>
                </>
              )}
              {game.edition === 'EARLY_ACCESS' && (
                <>
                  <p className="font-bold text-amber-300">
                    Early Access Build ({game.buildVersion ?? 'v0.8'})
                  </p>
                  <p>
                    Includes {game.earlySupporterDiscount ?? 10}% early supporter discount + roadmap updates.
                  </p>
                </>
              )}
              {game.edition === 'STANDARD' && (
                <p>
                  {game.includesDrmFreeCopy
                    ? 'Includes DRM-Free offline installer + Game Grid Cloud Sync.'
                    : 'Standard Digital License with Game Grid Cloud Saves.'}
                </p>
              )}
            </div>

            {/* Action Buttons */}
            <div className="space-y-2.5">
              {owned ? (
                <Link
                  to="/library"
                  className="w-full py-3 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-sm font-extrabold flex items-center justify-center gap-2"
                >
                  <Check className="h-4 w-4" /> Owned — View in My Library
                </Link>
              ) : (
                <>
                  <button
                    onClick={() => navigate('/checkout', { state: { directGameId: game.id } })}
                    className="w-full py-3 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-sm font-extrabold flex items-center justify-center gap-2 shadow-glow transition-all"
                  >
                    <Zap className="h-4 w-4 fill-[#080a0f]" /> Buy Now
                  </button>

                  <div className="grid grid-cols-2 gap-2.5">
                    <button
                      onClick={() => (inCart ? navigate('/cart') : addToCart(game))}
                      className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ShoppingCart className="h-4 w-4 text-[#b4f82b]" />
                      {inCart ? 'In Cart' : 'Add to Cart'}
                    </button>

                    <button
                      onClick={() => toggleWishlist(game.id, game.title)}
                      className={`py-2.5 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
                        wishlisted
                          ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:text-white'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${wishlisted ? 'fill-rose-400' : ''}`} />
                      {wishlisted ? 'Wishlisted' : 'Wishlist'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Details + Screenshots + System Specs */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-7 space-y-8">
          {/* About */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-4">
            <h2 className="text-xl font-bold text-white font-display">About {game.title}</h2>
            <p className="text-sm text-slate-300 leading-relaxed">{game.description}</p>
            <div className="flex flex-wrap gap-2 pt-2">
              {game.tags.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-lg bg-[#0b0e15] border border-slate-800 text-xs font-semibold text-slate-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>

          {/* Screenshots Gallery */}
          <div className="space-y-3">
            <h2 className="text-xl font-bold text-white font-display">Screenshots Gallery</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {game.screenshots.map((shot, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveShot(shot)}
                  className="group relative aspect-video rounded-xl overflow-hidden border border-slate-800 hover:border-[#b4f82b]/60 transition-all"
                >
                  <img
                    src={shot}
                    alt={`${game.title} screenshot ${idx + 1}`}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* System Requirements */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Cpu className="h-5 w-5 text-[#b4f82b]" />
                <h2 className="text-lg font-bold text-white font-display">System Requirements</h2>
              </div>
              <div className="flex rounded-xl bg-[#0b0e15] p-1 border border-slate-800">
                <button
                  type="button"
                  onClick={() => setSpecTab('minimum')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    specTab === 'minimum'
                      ? 'bg-[#b4f82b] text-[#080a0f]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Minimum
                </button>
                <button
                  type="button"
                  onClick={() => setSpecTab('recommended')}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                    specTab === 'recommended'
                      ? 'bg-[#b4f82b] text-[#080a0f]'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Recommended
                </button>
              </div>
            </div>

            <dl className="space-y-3 text-sm divide-y divide-slate-800/70">
              {[
                ['Operating System', activeSpecs.os],
                ['Processor', activeSpecs.processor],
                ['Memory', activeSpecs.memory],
                ['Graphics', activeSpecs.graphics],
                ['Storage', activeSpecs.storage],
              ].map(([label, val]) => (
                <div key={label} className="pt-3 first:pt-0 flex justify-between gap-4">
                  <dt className="text-slate-400 text-xs font-semibold">{label}</dt>
                  <dd className="text-slate-100 text-xs font-medium text-right">{val}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Community Reviews */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-white font-display">Community Reviews</h2>
            <p className="text-xs text-slate-400">
              Verified player feedback for {game.title}
            </p>
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#0b0e15] border border-slate-800">
            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
            <span className="text-sm font-extrabold text-white">{game.rating.toFixed(1)}</span>
            <span className="text-xs text-slate-400">/ 5.0</span>
          </div>
        </div>

        {owned && (
          <form
            onSubmit={handleReviewSubmit}
            className="p-4 rounded-xl bg-[#0b0e15] border border-slate-800 space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#b4f82b]">Write a Verified Review</span>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setReviewRating(star)}
                    className="p-0.5"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      className={`h-4 w-4 ${
                        star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-600'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this title..."
                className="flex-1 px-3 py-2 rounded-xl bg-[#11151f] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#b4f82b]"
                required
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="px-4 py-2 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold transition-colors"
              >
                {submittingReview ? 'Posting...' : 'Post Review'}
              </button>
            </div>
          </form>
        )}

        {gameReviews.length === 0 ? (
          <p className="text-sm text-slate-400">No community reviews yet. Own the game to leave the first review!</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {gameReviews.map((rev) => (
              <div
                key={rev.id}
                className="p-4 rounded-xl bg-[#0b0e15] border border-slate-800/80 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">{rev.username}</span>
                  <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                    <Star className="h-3.5 w-3.5 fill-amber-400" /> {rev.rating}.0
                  </div>
                </div>
                <p className="text-sm text-slate-300">{rev.comment}</p>
                <p className="text-[11px] text-slate-500">{rev.timestamp}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Games */}
      {relatedGames.length > 0 && (
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-white font-display">Related Games</h2>
          <GameGrid games={relatedGames} />
        </section>
      )}

      {/* Screenshot Lightbox */}
      <Modal
        isOpen={Boolean(activeShot)}
        onClose={() => setActiveShot(null)}
        title={`${game.title} — Screenshot`}
        maxWidthClass="max-w-4xl"
      >
        {activeShot && (
          <img
            src={activeShot}
            alt="Enlarged screenshot"
            className="w-full rounded-xl border border-slate-800"
          />
        )}
      </Modal>
    </div>
  );
};

