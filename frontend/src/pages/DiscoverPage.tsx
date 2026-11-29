import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGrid, List, Search, SlidersHorizontal, Gamepad2 } from 'lucide-react';
import { FilterState, GameFilters } from '../components/games/GameFilters';
import { GameGrid } from '../components/games/GameGrid';
import { EmptyState } from '../components/ui/EmptyState';
import { PageSkeleton } from '../components/ui/Skeleton';
import { useStore } from '../context/StoreContext';
import { Genre } from '../types';
import { calculateFinalPrice, hasActiveDiscount } from '../utils/pricing';

type SortOption = 'popularity' | 'price-asc' | 'price-desc' | 'rating' | 'recent';

const DEFAULT_FILTERS: FilterState = {
  genres: [],
  maxPrice: 100,
  minRating: 0,
  onSaleOnly: false,
  edition: 'ALL',
};

export const DiscoverPage: React.FC = () => {
  const { games, isLoading } = useStore();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get('q') ?? '';
  const initialGenre = searchParams.get('genre') as Genre | null;
  const initialSort = (searchParams.get('sort') as SortOption) ?? 'popularity';

  const [query, setQuery] = useState(initialQuery);
  const [sortBy, setSortBy] = useState<SortOption>(initialSort);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<FilterState>(() => ({
    ...DEFAULT_FILTERS,
    genres: initialGenre ? [initialGenre] : [],
  }));

  useEffect(() => {
    const qParam = searchParams.get('q') ?? '';
    const genreParam = searchParams.get('genre') as Genre | null;
    const sortParam = searchParams.get('sort') as SortOption | null;
    setQuery(qParam);
    setFilters((prev) => ({
      ...prev,
      genres: genreParam ? [genreParam] : [],
    }));
    setSortBy(sortParam ?? 'popularity');
  }, [searchParams]);

  const resetAll = () => {
    setQuery('');
    setFilters(DEFAULT_FILTERS);
    setSortBy('popularity');
    setSearchParams({});
  };

  const filteredGames = useMemo(() => {
    const q = query.trim().toLowerCase();

    const matched = games.filter((g) => {
      if (q) {
        const hay = `${g.title} ${g.publisher} ${g.developer} ${g.genre} ${g.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.genres.length > 0 && !filters.genres.includes(g.genre)) {
        return false;
      }
      const finalPrice = calculateFinalPrice(g);
      if (filters.maxPrice < 100 && finalPrice > filters.maxPrice) {
        return false;
      }
      if (filters.minRating > 0 && g.rating < filters.minRating) {
        return false;
      }
      if (filters.onSaleOnly && !hasActiveDiscount(g)) {
        return false;
      }
      if (filters.edition !== 'ALL' && g.edition !== filters.edition) {
        return false;
      }
      return true;
    });

    return [...matched].sort((a, b) => {
      switch (sortBy) {
        case 'price-asc':
          return calculateFinalPrice(a) - calculateFinalPrice(b);
        case 'price-desc':
          return calculateFinalPrice(b) - calculateFinalPrice(a);
        case 'rating':
          return b.rating - a.rating;
        case 'recent':
          return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
        case 'popularity':
        default:
          return b.popularityScore - a.popularityScore;
      }
    });
  }, [filters, games, query, sortBy]);

  if (isLoading) return <PageSkeleton />;

  return (
    <div className="space-y-6 pb-8">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display tracking-tight">
            Discover & Browse Catalog
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Showing <strong className="text-white">{filteredGames.length}</strong> of {games.length} PC titles
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Inline Search */}
          <div className="relative flex-1 sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by title or studio..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#11151f] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#b4f82b]"
            />
          </div>

          {/* Sort Dropdown */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-2 rounded-xl bg-[#11151f] border border-slate-800 text-sm font-semibold text-slate-200 focus:outline-none focus:border-[#b4f82b]"
            aria-label="Sort games"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="recent">Recently Added</option>
          </select>

          {/* View Mode Toggle */}
          <div className="flex rounded-xl border border-slate-800 bg-[#11151f] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'grid' ? 'bg-[#b4f82b] text-[#080a0f]' : 'text-slate-400 hover:text-white'
              }`}
              aria-label="Grid view"
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition-colors ${
                viewMode === 'list' ? 'bg-[#b4f82b] text-[#080a0f]' : 'text-slate-400 hover:text-white'
              }`}
              aria-label="List view"
            >
              <List className="h-4 w-4" />
            </button>
          </div>

          {/* Mobile Filter Trigger */}
          <button
            type="button"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            className="lg:hidden px-3 py-2 rounded-xl border border-slate-800 bg-[#11151f] text-xs font-bold text-white flex items-center gap-1.5"
          >
            <SlidersHorizontal className="h-4 w-4 text-[#b4f82b]" /> Filters
          </button>
        </div>
      </div>

      {/* Main Split Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className={`lg:col-span-3 ${mobileFiltersOpen ? 'block' : 'hidden lg:block'}`}>
          <GameFilters filters={filters} onChange={setFilters} onReset={resetAll} />
        </div>

        <div className="lg:col-span-9">
          {filteredGames.length === 0 ? (
            <EmptyState
              icon={Gamepad2}
              title="No matching games found"
              description="Try adjusting your genre filters, maximum budget, or search keyword."
              actionLabel="Reset All Filters"
              onAction={resetAll}
            />
          ) : (
            <GameGrid
              games={filteredGames}
              viewMode={viewMode}
              columnsClass="grid-cols-1 sm:grid-cols-2 xl:grid-cols-3"
            />
          )}
        </div>
      </div>
    </div>
  );
};

