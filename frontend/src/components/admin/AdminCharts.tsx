import React, { useMemo } from 'react';
import { Game, Order } from '../../types';
import { formatCurrency } from '../../utils/pricing';

interface AdminChartsProps {
  games: Game[];
  orders: Order[];
}

export const AdminCharts: React.FC<AdminChartsProps> = ({ games, orders }) => {
  // Genre distribution across catalog
  const genreStats = useMemo(() => {
    const counts: Record<string, number> = {};
    games.forEach((g) => {
      counts[g.genre] = (counts[g.genre] || 0) + 1;
    });
    const total = Math.max(1, games.length);
    const colors = ['#b4f82b', '#38bdf8', '#a855f7', '#f59e0b', '#fb7185', '#34d399', '#818cf8'];
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .map(([genre, count], idx) => ({
        genre,
        count,
        percent: Math.round((count / total) * 100),
        color: colors[idx % colors.length],
      }));
  }, [games]);

  // Popular games by popularityScore + order occurrences
  const popularGames = useMemo(() => {
    const orderCounts: Record<string, number> = {};
    orders.forEach((o) => {
      o.gameTitles.forEach((t) => {
        orderCounts[t] = (orderCounts[t] || 0) + 1;
      });
    });
    return [...games]
      .sort((a, b) => b.popularityScore - a.popularityScore)
      .slice(0, 6)
      .map((g) => ({
        id: g.id,
        title: g.title,
        score: g.popularityScore,
        sales: (orderCounts[g.title] || 0) + Math.round(g.reviewCount / 180),
      }));
  }, [games, orders]);

  // Monthly revenue + sales series combining historical baseline + live orders
  const monthlyRevenue = useMemo(() => {
    const liveRevenue = orders.reduce((acc, o) => acc + o.finalTotal, 0);
    const base = [
      { month: 'Jun', revenue: 420, orders: 11 },
      { month: 'Jul', revenue: 615, orders: 16 },
      { month: 'Aug', revenue: 540, orders: 14 },
      { month: 'Sep', revenue: 790, orders: 21 },
      { month: 'Oct', revenue: 930, orders: 24 },
      { month: 'Nov', revenue: Math.round((980 + liveRevenue) * 100) / 100, orders: 24 + orders.length },
    ];
    const maxRev = Math.max(...base.map((b) => b.revenue), 1);
    return base.map((b) => ({ ...b, heightPct: Math.round((b.revenue / maxRev) * 100) }));
  }, [orders]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Revenue & Sales Chart */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-white font-display">Revenue & Sales Trend</h3>
            <p className="text-xs text-slate-400">6-month store gross revenue performance</p>
          </div>
          <span className="px-2.5 py-1 rounded-lg bg-[#b4f82b]/10 text-[#b4f82b] text-xs font-bold">
            Live Sync
          </span>
        </div>

        <div className="h-56 flex items-end gap-3 pt-6 pb-2 border-b border-slate-800/80">
          {monthlyRevenue.map((item) => (
            <div key={item.month} className="flex-1 flex flex-col items-center gap-2 h-full justify-end group">
              <span className="text-[10px] font-bold text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity">
                {formatCurrency(item.revenue)}
              </span>
              <div className="w-full max-w-[44px] h-40 bg-slate-900/80 rounded-xl flex items-end overflow-hidden border border-slate-800/80 p-1">
                <div
                  className="w-full rounded-lg bg-gradient-to-t from-emerald-500 to-[#b4f82b] transition-all duration-500"
                  style={{ height: `${Math.max(12, item.heightPct)}%` }}
                />
              </div>
              <div className="text-center">
                <span className="text-xs font-semibold text-slate-300 block">{item.month}</span>
                <span className="text-[10px] text-slate-500">{item.orders} orders</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Popular Games Chart */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-5">
        <div>
          <h3 className="text-base font-bold text-white font-display">Top Performing Titles</h3>
          <p className="text-xs text-slate-400">Popularity index & estimated unit sales</p>
        </div>

        <div className="space-y-3.5">
          {popularGames.map((g) => (
            <div key={g.id} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-200 truncate pr-3">{g.title}</span>
                <span className="text-slate-400 shrink-0">
                  <strong className="text-white">{g.sales}</strong> units • {g.score} pts
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-900 overflow-hidden border border-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-[#b4f82b]"
                  style={{ width: `${Math.min(100, g.score)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Genre Distribution */}
      <div className="lg:col-span-2 rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white font-display">Catalog Genre Distribution</h3>
            <p className="text-xs text-slate-400">Breakdown across {games.length} published titles</p>
          </div>
        </div>

        {/* Stacked proportional bar */}
        <div className="h-4 w-full rounded-full overflow-hidden flex bg-slate-900 border border-slate-800">
          {genreStats.map((g) => (
            <div
              key={g.genre}
              style={{ width: `${Math.max(4, g.percent)}%`, backgroundColor: g.color }}
              title={`${g.genre}: ${g.count} games (${g.percent}%)`}
            />
          ))}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 gap-3">
          {genreStats.map((g) => (
            <div
              key={g.genre}
              className="p-3 rounded-xl bg-[#0b0e15] border border-slate-800/80 flex items-center gap-2.5"
            >
              <span
                className="h-3 w-3 rounded-full shrink-0"
                style={{ backgroundColor: g.color }}
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{g.genre}</p>
                <p className="text-[11px] text-slate-400">
                  {g.count} ({g.percent}%)
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

