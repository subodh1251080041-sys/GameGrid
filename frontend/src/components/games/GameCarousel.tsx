import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { Game } from '../../types';
import { GameCard } from './GameCard';

interface GameCarouselProps {
  title: string;
  subtitle?: string;
  games: Game[];
  viewAllLink?: string;
}

export const GameCarousel: React.FC<GameCarouselProps> = ({
  title,
  subtitle,
  games,
  viewAllLink,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  if (games.length === 0) return null;

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollRef.current) return;
    const offset = direction === 'left' ? -520 : 520;
    scrollRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white font-display tracking-tight">
            {title}
          </h2>
          {subtitle && <p className="text-xs sm:text-sm text-slate-400 mt-0.5">{subtitle}</p>}
        </div>

        <div className="flex items-center gap-2">
          {viewAllLink && (
            <Link
              to={viewAllLink}
              className="hidden sm:inline-flex items-center gap-1 text-xs font-bold text-[#b4f82b] hover:underline mr-2"
            >
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          <button
            onClick={() => scroll('left')}
            className="p-2 rounded-xl border border-slate-800 bg-[#11151f] text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
            aria-label={`Scroll ${title} left`}
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scroll('right')}
            className="p-2 rounded-xl border border-slate-800 bg-[#11151f] text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
            aria-label={`Scroll ${title} right`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-4 overflow-x-auto no-scrollbar pb-2 snap-x snap-mandatory"
      >
        {games.map((game) => (
          <div
            key={game.id}
            className="w-[220px] sm:w-[240px] shrink-0 snap-start"
          >
            <GameCard game={game} />
          </div>
        ))}
      </div>
    </section>
  );
};

