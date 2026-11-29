import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Calendar,
  CheckCircle2,
  ExternalLink,
  HardDrive,
  Library,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { ALL_GENRES } from '../components/games/GameFilters';
import { EmptyState } from '../components/ui/EmptyState';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { Game, Genre } from '../types';
import { getEditionLabel } from '../utils/pricing';

export const LibraryPage: React.FC = () => {
  const { currentUser } = useAuth();
  const { games } = useStore();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [genreFilter, setGenreFilter] = useState<'ALL' | Genre>('ALL');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'rating'>('recent');
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);

  const ownedGames = useMemo(() => {
    if (!currentUser) return [];
    const list = currentUser.ownedGameIds
      .map((id) => games.find((g) => g.id === id))
      .filter((g): g is Game => Boolean(g));

    const q = query.trim().toLowerCase();
    const filtered = list.filter((g) => {
      if (q && !g.title.toLowerCase().includes(q) && !g.publisher.toLowerCase().includes(q)) {
        return false;
      }
      if (genreFilter !== 'ALL' && g.genre !== genreFilter) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'rating') return b.rating - a.rating;
      const dateA = currentUser.ownedPurchaseDates[a.id] ?? '2026-01-01';
      const dateB = currentUser.ownedPurchaseDates[b.id] ?? '2026-01-01';
      return dateB.localeCompare(dateA);
    });
  }, [currentUser, games, genreFilter, query, sortBy]);

  const totalSizeGb = useMemo(
    () => ownedGames.reduce((acc, g) => acc + g.sizeGb, 0),
    [ownedGames]
  );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            My Game Library
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {currentUser?.ownedGameIds.length ?? 0} owned titles • {totalSizeGb.toFixed(1)} GB total footprint
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-56">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search owned games..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#11151f] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#b4f82b]"
            />
          </div>

          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value as 'ALL' | Genre)}
            className="px-3 py-2 rounded-xl bg-[#11151f] border border-slate-800 text-sm font-semibold text-slate-200"
          >
            <option value="ALL">All Genres</option>
            {ALL_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'recent' | 'title' | 'rating')}
            className="px-3 py-2 rounded-xl bg-[#11151f] border border-slate-800 text-sm font-semibold text-slate-200"
          >
            <option value="recent">Recently Purchased</option>
            <option value="title">Title (A-Z)</option>
            <option value="rating">Highest Rated</option>
          </select>
        </div>
      </div>

      {ownedGames.length === 0 ? (
        <EmptyState
          icon={Library}
          title={
            (currentUser?.ownedGameIds.length ?? 0) === 0
              ? 'Your Game Library is Empty'
              : 'No Owned Games Match Your Filter'
          }
          description={
            (currentUser?.ownedGameIds.length ?? 0) === 0
              ? 'Purchase any game from the Game Grid Store to unlock it permanently in your library.'
              : 'Try clearing your search query or selecting All Genres.'
          }
          actionLabel="Explore Storefront"
          onAction={() => navigate('/discover')}
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {ownedGames.map((game) => {
            const purchaseDate = currentUser?.ownedPurchaseDates[game.id] ?? '2026-10-25';
            return (
              <div
                key={game.id}
                className="rounded-2xl border border-slate-800/80 bg-[#11151f] overflow-hidden flex flex-col shadow-card"
              >
                <Link to={`/games/${game.id}`} className="relative aspect-[3/4] overflow-hidden block group">
                  <img
                    src={game.coverImage}
                    alt={game.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#11151f] via-transparent to-black/25" />
                  <span className="absolute top-3 left-3 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-[11px] font-bold backdrop-blur-md">
                    <CheckCircle2 className="h-3 w-3" /> Ready / Owned
                  </span>
                </Link>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white truncate">{game.title}</h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {game.genre} • {getEditionLabel(game.edition)}
                    </p>
                    <p className="text-[11px] text-slate-500 mt-2 inline-flex items-center gap-1">
                      <Calendar className="h-3 w-3" /> Purchased {purchaseDate}
                    </p>
                  </div>

                  <div className="flex gap-2 pt-2 border-t border-slate-800/70">
                    <button
                      type="button"
                      onClick={() => setSelectedGame(game)}
                      className="flex-1 py-2 px-3 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold transition-colors"
                    >
                      View Game
                    </button>
                    <Link
                      to={`/games/${game.id}`}
                      className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition-colors"
                      title="Open Store Page"
                      aria-label={`Open ${game.title} details`}
                    >
                      <ExternalLink className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Launcher-style License & Info Modal */}
      <Modal
        isOpen={Boolean(selectedGame)}
        onClose={() => setSelectedGame(null)}
        title={selectedGame?.title ?? 'Game Details'}
        maxWidthClass="max-w-lg"
      >
        {selectedGame && (
          <div className="space-y-5">
            <div className="flex gap-4 items-center">
              <img
                src={selectedGame.coverImage}
                alt={selectedGame.title}
                className="h-24 w-20 rounded-xl object-cover border border-slate-800 shrink-0"
              />
              <div className="space-y-1">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-xs font-bold">
                  <ShieldCheck className="h-3.5 w-3.5" /> Verified Digital License
                </span>
                <p className="text-sm font-bold text-white">{getEditionLabel(selectedGame.edition)}</p>
                <p className="text-xs text-slate-400">
                  {selectedGame.developer} • {selectedGame.publisher}
                </p>
              </div>
            </div>

            <div className="rounded-xl bg-[#0b0e15] border border-slate-800 p-4 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">License Key</span>
                <span className="font-mono text-[#b4f82b] font-bold">
                  GG-{selectedGame.id}-{currentUser?.id}-99X
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Purchase Date</span>
                <span className="text-white">
                  {currentUser?.ownedPurchaseDates[selectedGame.id] ?? '2026-10-25'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400 inline-flex items-center gap-1">
                  <HardDrive className="h-3.5 w-3.5" /> Install Footprint
                </span>
                <span className="text-white">{selectedGame.sizeGb} GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Cloud Saves</span>
                <span className="text-emerald-400 font-semibold">Synchronized</span>
              </div>
            </div>

            <div className="flex gap-3">
              <Link
                to={`/games/${selectedGame.id}`}
                onClick={() => setSelectedGame(null)}
                className="flex-1 py-2.5 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold text-center"
              >
                Open Store & Reviews
              </Link>
              <button
                type="button"
                onClick={() => setSelectedGame(null)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-bold hover:bg-slate-700"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

