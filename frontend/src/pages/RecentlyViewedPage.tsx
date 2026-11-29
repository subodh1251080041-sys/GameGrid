import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { History, Trash2 } from 'lucide-react';
import { GameGrid } from '../components/games/GameGrid';
import { EmptyState } from '../components/ui/EmptyState';
import { useStore } from '../context/StoreContext';
import { Game } from '../types';

export const RecentlyViewedPage: React.FC = () => {
  const { games, recentlyViewedIds, clearRecentlyViewed } = useStore();
  const navigate = useNavigate();

  const recentGames = useMemo(
    () =>
      recentlyViewedIds
        .map((id) => games.find((g) => g.id === id))
        .filter((g): g is Game => Boolean(g)),
    [games, recentlyViewedIds]
  );

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
            Recently Viewed
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Quickly revisit titles you inspected across the storefront
          </p>
        </div>

        {recentGames.length > 0 && (
          <button
            onClick={clearRecentlyViewed}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-800 bg-[#11151f] text-xs font-bold text-slate-300 hover:text-rose-400 hover:border-rose-500/40 transition-colors self-start"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear History
          </button>
        )}
      </div>

      {recentGames.length === 0 ? (
        <EmptyState
          icon={History}
          title="No Recently Viewed Games"
          description="Open any game page to track your browsing history here."
          actionLabel="Explore Catalog"
          onAction={() => navigate('/discover')}
        />
      ) : (
        <GameGrid games={recentGames} />
      )}
    </div>
  );
};

