import React from 'react';
import { RotateCcw, SlidersHorizontal, Star } from 'lucide-react';
import { GameEdition, Genre } from '../../types';

export const ALL_GENRES: Genre[] = [
  'Action',
  'RPG',
  'Adventure',
  'FPS',
  'Indie',
  'Strategy',
  'Simulation',
];

export interface FilterState {
  genres: Genre[];
  maxPrice: number;
  minRating: number;
  onSaleOnly: boolean;
  edition: 'ALL' | GameEdition;
}

interface GameFiltersProps {
  filters: FilterState;
  onChange: (next: FilterState) => void;
  onReset: () => void;
}

export const GameFilters: React.FC<GameFiltersProps> = ({ filters, onChange, onReset }) => {
  const toggleGenre = (genre: Genre) => {
    const exists = filters.genres.includes(genre);
    const nextGenres = exists
      ? filters.genres.filter((g) => g !== genre)
      : [...filters.genres, genre];
    onChange({ ...filters, genres: nextGenres });
  };

  return (
    <aside className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-5 space-y-6">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <SlidersHorizontal className="h-4 w-4 text-[#b4f82b]" />
          Filters
        </div>
        <button
          onClick={onReset}
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-[#b4f82b] transition-colors"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset
        </button>
      </div>

      {/* Genres */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Genres</h4>
        <div className="flex flex-wrap gap-2">
          {ALL_GENRES.map((genre) => {
            const active = filters.genres.includes(genre);
            return (
              <button
                key={genre}
                type="button"
                onClick={() => toggleGenre(genre)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  active
                    ? 'bg-[#b4f82b] text-[#080a0f] border-[#b4f82b] font-bold'
                    : 'bg-slate-900/60 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                {genre}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Ceiling */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Max Price</h4>
          <span className="text-xs font-bold text-[#b4f82b]">
            {filters.maxPrice >= 100 ? 'Any Price' : `Up to $${filters.maxPrice}`}
          </span>
        </div>
        <input
          type="range"
          min={10}
          max={100}
          step={5}
          value={filters.maxPrice}
          onChange={(e) => onChange({ ...filters, maxPrice: Number(e.target.value) })}
          className="w-full accent-[#b4f82b] cursor-pointer"
        />
        <div className="flex justify-between text-[11px] text-slate-500">
          <span>$10</span>
          <span>$50</span>
          <span>$100+</span>
        </div>
      </div>

      {/* Minimum Rating */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Minimum Rating</h4>
        <div className="grid grid-cols-2 gap-2">
          {[0, 4.0, 4.5, 4.8].map((r) => {
            const active = filters.minRating === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => onChange({ ...filters, minRating: r })}
                className={`px-3 py-2 rounded-xl text-xs font-semibold border flex items-center justify-center gap-1 transition-all ${
                  active
                    ? 'bg-[#b4f82b]/15 border-[#b4f82b] text-[#b4f82b]'
                    : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {r === 0 ? (
                  'All Ratings'
                ) : (
                  <>
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {r.toFixed(1)}+
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Edition */}
      <div className="space-y-2.5">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Edition</h4>
        <select
          value={filters.edition}
          onChange={(e) =>
            onChange({ ...filters, edition: e.target.value as FilterState['edition'] })
          }
          className="w-full px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 text-xs font-semibold text-slate-200 focus:outline-none focus:border-[#b4f82b]"
        >
          <option value="ALL">All Editions</option>
          <option value="STANDARD">Standard Edition</option>
          <option value="DELUXE">Deluxe Edition</option>
          <option value="EARLY_ACCESS">Early Access</option>
        </select>
      </div>

      {/* Discount Toggle */}
      <label className="flex items-center justify-between cursor-pointer pt-2 border-t border-slate-800">
        <span className="text-xs font-semibold text-slate-200">On Sale / Discounted Only</span>
        <input
          type="checkbox"
          checked={filters.onSaleOnly}
          onChange={(e) => onChange({ ...filters, onSaleOnly: e.target.checked })}
          className="h-4 w-4 rounded accent-[#b4f82b]"
        />
      </label>
    </aside>
  );
};

