import React from 'react';

export const GameCardSkeleton: React.FC = () => (
  <div className="rounded-2xl border border-slate-800/70 bg-[#121620] overflow-hidden animate-pulse">
    <div className="aspect-[3/4] bg-slate-800/70" />
    <div className="p-4 space-y-3">
      <div className="h-4 w-3/4 rounded bg-slate-800" />
      <div className="h-3 w-1/2 rounded bg-slate-800/80" />
      <div className="flex justify-between items-center pt-2">
        <div className="h-5 w-16 rounded bg-slate-800" />
        <div className="h-8 w-20 rounded-lg bg-slate-800" />
      </div>
    </div>
  </div>
);

export const PageSkeleton: React.FC = () => (
  <div className="space-y-8 animate-pulse">
    <div className="h-72 sm:h-96 rounded-3xl bg-slate-800/50 border border-slate-800" />
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
      {Array.from({ length: 8 }).map((_, idx) => (
        <GameCardSkeleton key={idx} />
      ))}
    </div>
  </div>
);

