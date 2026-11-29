import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass,
  Crosshair,
  Flame,
  Gamepad2,
  Sparkles,
  Swords,
  Trophy,
  Wand2,
} from 'lucide-react';
import { FeaturedGame } from '../components/games/FeaturedGame';
import { GameCarousel } from '../components/games/GameCarousel';
import { GameGrid } from '../components/games/GameGrid';
import { PageSkeleton } from '../components/ui/Skeleton';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { Genre } from '../types';
import { hasActiveDiscount } from '../utils/pricing';

const FEATURED_CATEGORIES: {
  genre: Genre;
  subtitle: string;
  accent: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { genre: 'Action', subtitle: 'Adrenaline & combat', accent: 'from-rose-500/20 to-orange-500/10 border-rose-500/25', icon: Flame },
  { genre: 'RPG', subtitle: 'Worlds & choices', accent: 'from-purple-500/20 to-indigo-500/10 border-purple-500/25', icon: Wand2 },
  { genre: 'Adventure', subtitle: 'Cinematic odysseys', accent: 'from-sky-500/20 to-cyan-500/10 border-sky-500/25', icon: Compass },
  { genre: 'FPS', subtitle: 'Precision gunplay', accent: 'from-amber-500/20 to-red-500/10 border-amber-500/25', icon: Crosshair },
  { genre: 'Indie', subtitle: 'Handcrafted gems', accent: 'from-lime-500/20 to-emerald-500/10 border-lime-500/25', icon: Gamepad2 },
  { genre: 'Strategy', subtitle: 'Tactical mastery', accent: 'from-teal-500/20 to-blue-500/10 border-teal-500/25', icon: Swords },
];

export const HomePage: React.FC = () => {
  const { games, recentlyViewedIds, isLoading } = useStore();
  const { currentUser } = useAuth();

  const featuredGames = useMemo(
    () => games.filter((g) => g.featured).concat(games.filter((g) => !g.featured)).slice(0, 5),
    [games]
  );

  const trendingGames = useMemo(
    () => [...games].sort((a, b) => b.popularityScore - a.popularityScore).slice(0, 8),
    [games]
  );

  const specialOffers = useMemo(
    () => games.filter((g) => hasActiveDiscount(g)).slice(0, 8),
    [games]
  );

  const newReleases = useMemo(
    () =>
      [...games]
        .sort((a, b) => new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime())
        .slice(0, 4),
    [games]
  );

  // Personalized mock recommendations using user's owned/wishlisted/recently-viewed genres
  const recommendedGames = useMemo(() => {
    const ownedSet = new Set(currentUser?.ownedGameIds ?? []);
    const signalIds = [
      ...(currentUser?.ownedGameIds ?? []),
      ...(currentUser?.wishlistGameIds ?? []),
      ...recentlyViewedIds,
    ];
    const preferredGenres = new Set(
      signalIds
        .map((id) => games.find((g) => g.id === id)?.genre)
        .filter((g): g is Genre => Boolean(g))
    );

    const candidates = games.filter((g) => !ownedSet.has(g.id));
    const scored = [...candidates].sort((a, b) => {
      const aMatch = preferredGenres.has(a.genre) ? 20 : 0;
      const bMatch = preferredGenres.has(b.genre) ? 20 : 0;
      return bMatch + b.rating * 10 - (aMatch + a.rating * 10);
    });
    return scored.slice(0, 4);
  }, [currentUser, games, recentlyViewedIds]);

  if (isLoading) {
    return <PageSkeleton />;
  }

  return (
    <div className="space-y-12 pb-8">
      {/* Hero Banner */}
      <FeaturedGame featuredGames={featuredGames} />

      {/* Featured Categories */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white font-display tracking-tight">
              Browse by Category
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Jump directly into your favorite genres
            </p>
          </div>
          <Link
            to="/discover"
            className="text-xs font-bold text-[#b4f82b] hover:underline"
          >
            Explore All →
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {FEATURED_CATEGORIES.map(({ genre, subtitle, accent, icon: Icon }) => {
            const count = games.filter((g) => g.genre === genre).length;
            return (
              <Link
                key={genre}
                to={`/discover?genre=${encodeURIComponent(genre)}`}
                className={`group rounded-2xl border bg-gradient-to-br ${accent} p-4 hover:-translate-y-0.5 transition-all`}
              >
                <div className="h-9 w-9 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center text-white mb-3 group-hover:scale-110 transition-transform">
                  <Icon className="h-4 w-4 text-[#b4f82b]" />
                </div>
                <h3 className="text-sm font-bold text-white">{genre}</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{subtitle}</p>
                <span className="inline-block mt-2 text-[10px] font-bold uppercase tracking-wider text-slate-300">
                  {count} {count === 1 ? 'Title' : 'Titles'}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Trending Games Horizontal Carousel */}
      <GameCarousel
        title="Trending Now"
        subtitle="Most popular titles across the Game Grid community"
        games={trendingGames}
        viewAllLink="/discover?sort=popularity"
      />

      {/* Special Offers Carousel */}
      <GameCarousel
        title="Special Offers & Deals"
        subtitle="Limited-time price drops — stack with promo codes at checkout"
        games={specialOffers}
        viewAllLink="/deals"
      />

      {/* Promo Banner Strip */}
      <section className="rounded-3xl border border-[#b4f82b]/25 bg-gradient-to-r from-[#131b14] via-[#121620] to-[#171327] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#b4f82b]">
            <Sparkles className="h-4 w-4" /> Storewide Promo Codes Active
          </span>
          <h3 className="text-2xl font-extrabold text-white font-display">
            Save up to 50% Extra with <span className="text-[#b4f82b]">SUMMER50</span>
          </h3>
          <p className="text-sm text-slate-300">
            Apply <code className="px-1.5 py-0.5 rounded bg-black/50 text-[#b4f82b] font-bold">GRID10</code> (10% off any order),{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/50 text-[#b4f82b] font-bold">WELCOME20</code> ($20+ min), or{' '}
            <code className="px-1.5 py-0.5 rounded bg-black/50 text-[#b4f82b] font-bold">SUMMER50</code> ($40+ min) in your cart.
          </p>
        </div>
        <Link
          to="/deals"
          className="px-6 py-3 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-sm font-extrabold shrink-0 shadow-glow transition-all"
        >
          Browse All Deals
        </Link>
      </section>

      {/* New Releases */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-white font-display tracking-tight">
              New Releases
            </h2>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Freshly launched adventures & early access drops
            </p>
          </div>
          <Link
            to="/discover?sort=recent"
            className="text-xs font-bold text-[#b4f82b] hover:underline"
          >
            View All →
          </Link>
        </div>
        <GameGrid games={newReleases} />
      </section>

      {/* Recommended For You */}
      <section className="space-y-4">
        <div className="flex items-end justify-between">
          <div className="flex items-center gap-2.5">
            <Trophy className="h-5 w-5 text-[#b4f82b]" />
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-white font-display tracking-tight">
                Recommended For You
              </h2>
              <p className="text-xs sm:text-sm text-slate-400">
                {currentUser
                  ? `Curated around ${currentUser.username}'s library, wishlist & recent views`
                  : 'Top-rated picks tailored from trending genres'}
              </p>
            </div>
          </div>
        </div>
        <GameGrid games={recommendedGames} />
      </section>
    </div>
  );
};

