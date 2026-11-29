import React from 'react';
import { Game } from '../../types';
import { GameCard } from './GameCard';

interface GameGridProps {
  games: Game[];
  viewMode?: 'grid' | 'list';
  columnsClass?: string;
}

export const GameGrid: React.FC<GameGridProps> = ({
  games,
  viewMode = 'grid',
  columnsClass = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}) => {
  if (viewMode === 'list') {
    return (
      <div className="flex flex-col gap-3.5">
        {games.map((game) => (
          <GameCard key={game.id} game={game} variant="list" />
        ))}
      </div>
    );
  }

  return (
    <div className={`grid ${columnsClass} gap-5`}>
      {games.map((game) => (
        <GameCard key={game.id} game={game} variant="grid" />
      ))}
    </div>
  );
};

