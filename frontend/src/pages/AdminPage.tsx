import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  DollarSign,
  Edit,
  Gamepad2,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
  Users,
} from 'lucide-react';
import { AdminCharts } from '../components/admin/AdminCharts';
import { CouponFormModal } from '../components/admin/CouponFormModal';
import { GameFormModal } from '../components/admin/GameFormModal';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useStore } from '../context/StoreContext';
import { Coupon, Game } from '../types';
import { calculateFinalPrice, formatCurrency, getEditionLabel } from '../utils/pricing';

type AdminTab = 'dashboard' | 'games' | 'coupons' | 'analytics';

export const AdminPage: React.FC = () => {
  const { games, allUsers, orders, coupons, saveGame, deleteGame, saveCoupon, deleteCoupon } =
    useStore();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [gameModalOpen, setGameModalOpen] = useState(false);
  const [editingGame, setEditingGame] = useState<Game | null>(null);
  const [deletingGame, setDeletingGame] = useState<Game | null>(null);

  const [couponModalOpen, setCouponModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState<Coupon | null>(null);
  const [deletingCouponCode, setDeletingCouponCode] = useState<string | null>(null);

  const totalRevenue = useMemo(
    () => orders.reduce((sum, o) => sum + o.finalTotal, 0),
    [orders]
  );

  const tabs: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: ShieldCheck },
    { id: 'games', label: 'Game Management', icon: Gamepad2 },
    { id: 'coupons', label: 'Coupons', icon: Tag },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Admin Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-purple-400">
            <ShieldCheck className="h-4 w-4" /> Store Administration
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display mt-1">
            Admin Command Center
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 border transition-all ${
                  active
                    ? 'bg-[#b4f82b] text-[#080a0f] border-[#b4f82b]'
                    : 'bg-[#11151f] text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB 1: DASHBOARD */}
      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { label: 'Total Games', val: String(games.length), icon: Gamepad2, color: 'text-[#b4f82b] bg-[#b4f82b]/15' },
              { label: 'Registered Users', val: String(allUsers.length), icon: Users, color: 'text-sky-400 bg-sky-500/15' },
              { label: 'Total Orders', val: String(orders.length), icon: ShoppingBag, color: 'text-purple-400 bg-purple-500/15' },
              { label: 'Gross Revenue', val: formatCurrency(totalRevenue), icon: DollarSign, color: 'text-emerald-400 bg-emerald-500/15' },
            ].map((kpi) => {
              const Icon = kpi.icon;
              return (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-5 flex items-center gap-4"
                >
                  <div className={`p-3 rounded-xl ${kpi.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-400 font-semibold">{kpi.label}</p>
                    <p className="text-2xl font-extrabold text-white">{kpi.val}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recent Purchases */}
          <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-4">
            <h2 className="text-lg font-bold text-white font-display">Recent Purchases</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                    <th className="py-3 pr-4">Order ID</th>
                    <th className="py-3 pr-4">Customer</th>
                    <th className="py-3 pr-4">Games</th>
                    <th className="py-3 pr-4">Payment</th>
                    <th className="py-3 pr-4">Date</th>
                    <th className="py-3 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {orders.map((o) => (
                    <tr key={o.orderId} className="hover:bg-slate-800/25">
                      <td className="py-3 pr-4 font-mono text-xs font-bold text-[#b4f82b]">
                        {o.orderId}
                      </td>
                      <td className="py-3 pr-4 font-semibold text-white">{o.customerUsername}</td>
                      <td className="py-3 pr-4 text-xs text-slate-300">
                        {o.gameTitles.join(', ')}
                      </td>
                      <td className="py-3 pr-4 text-xs text-slate-400">{o.paymentMethod}</td>
                      <td className="py-3 pr-4 text-xs text-slate-400">{o.timestamp}</td>
                      <td className="py-3 text-right font-bold text-white">
                        {formatCurrency(o.finalTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GAME MANAGEMENT */}
      {activeTab === 'games' && (
        <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white font-display">Catalog Management</h2>
              <p className="text-xs text-slate-400">
                Add, edit, price, discount, or remove Standard, Deluxe, and Early Access games.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingGame(null);
                setGameModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold flex items-center gap-1.5 self-start"
            >
              <Plus className="h-4 w-4" /> Add New Game
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <th className="py-3 pr-4">Title</th>
                  <th className="py-3 pr-4">Genre</th>
                  <th className="py-3 pr-4">Edition</th>
                  <th className="py-3 pr-4">Base Price</th>
                  <th className="py-3 pr-4">Discount</th>
                  <th className="py-3 pr-4">Final Price</th>
                  <th className="py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {games.map((g) => (
                  <tr key={g.id} className="hover:bg-slate-800/25">
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={g.coverImage}
                          alt={g.title}
                          className="h-10 w-8 rounded object-cover border border-slate-700"
                        />
                        <div>
                          <p className="font-bold text-white">{g.title}</p>
                          <p className="text-[11px] text-slate-400">
                            {g.id} • {g.publisher}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">{g.genre}</td>
                    <td className="py-3 pr-4 text-xs text-purple-300 font-semibold">
                      {getEditionLabel(g.edition)}
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-300">
                      {formatCurrency(g.basePrice)}
                    </td>
                    <td className="py-3 pr-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-bold ${
                          g.discountPercentage > 0
                            ? 'bg-[#b4f82b]/15 text-[#b4f82b]'
                            : 'text-slate-500'
                        }`}
                      >
                        {g.discountPercentage > 0 ? `${g.discountPercentage}%` : '—'}
                      </span>
                    </td>
                    <td className="py-3 pr-4 font-bold text-white">
                      {formatCurrency(calculateFinalPrice(g))}
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingGame(g);
                            setGameModalOpen(true);
                          }}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                          title="Edit game"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => setDeletingGame(g)}
                          className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                          title="Delete game"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: COUPONS */}
      {activeTab === 'coupons' && (
        <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white font-display">Promotional Coupons</h2>
              <p className="text-xs text-slate-400">
                Create, edit, enable/disable, or delete checkout promo codes.
              </p>
            </div>
            <button
              onClick={() => {
                setEditingCoupon(null);
                setCouponModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold flex items-center gap-1.5 self-start"
            >
              <Plus className="h-4 w-4" /> Create Coupon
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {coupons.map((c) => (
              <div
                key={c.code}
                className="p-4 rounded-2xl bg-[#0b0e15] border border-slate-800 flex items-center justify-between gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-base font-extrabold text-white">{c.code}</span>
                    <button
                      onClick={() => saveCoupon({ ...c, active: !c.active })}
                      className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                        c.active
                          ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {c.active ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                  <p className="text-xs text-[#b4f82b] font-bold mt-1">
                    {c.discountPercentage}% OFF • Min order {formatCurrency(c.minOrderValue)}
                  </p>
                  {c.description && <p className="text-xs text-slate-400 mt-0.5">{c.description}</p>}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      setEditingCoupon(c);
                      setCouponModalOpen(true);
                    }}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200"
                    title="Edit coupon"
                  >
                    <Edit className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={() => setDeletingCouponCode(c.code)}
                    className="p-2 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400"
                    title="Delete coupon"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS */}
      {activeTab === 'analytics' && <AdminCharts games={games} orders={orders} />}

      {/* Modals */}
      <GameFormModal
        isOpen={gameModalOpen}
        onClose={() => setGameModalOpen(false)}
        editingGame={editingGame}
        onSave={saveGame}
      />

      <CouponFormModal
        isOpen={couponModalOpen}
        onClose={() => setCouponModalOpen(false)}
        editingCoupon={editingCoupon}
        onSave={saveCoupon}
      />

      <ConfirmDialog
        isOpen={Boolean(deletingGame)}
        onClose={() => setDeletingGame(null)}
        onConfirm={() => {
          if (deletingGame) deleteGame(deletingGame.id);
        }}
        title="Delete Game from Catalog?"
        message={`Are you sure you want to permanently remove "${deletingGame?.title}" from the store catalog?`}
        confirmLabel="Delete Game"
      />

      <ConfirmDialog
        isOpen={Boolean(deletingCouponCode)}
        onClose={() => setDeletingCouponCode(null)}
        onConfirm={() => {
          if (deletingCouponCode) deleteCoupon(deletingCouponCode);
        }}
        title="Delete Promo Coupon?"
        message={`Remove coupon "${deletingCouponCode}"? Customers will no longer be able to apply it.`}
        confirmLabel="Delete Coupon"
      />
    </div>
  );
};

