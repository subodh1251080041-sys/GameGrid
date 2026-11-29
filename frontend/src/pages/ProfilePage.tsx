import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Edit3,
  Gamepad2,
  PlusCircle,
  Receipt,
  Save,
  ShoppingBag,
  Wallet,
} from 'lucide-react';
import { Modal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/pricing';

const AVATAR_COLORS = ['#b4f82b', '#38bdf8', '#a855f7', '#fb7185', '#f59e0b', '#34d399'];

export const ProfilePage: React.FC = () => {
  const { currentUser, isAdmin, updateProfile, addWalletFunds } = useAuth();
  const { orders } = useStore();

  const [editing, setEditing] = useState(false);
  const [email, setEmail] = useState(currentUser?.email ?? '');
  const [bio, setBio] = useState(currentUser?.bio ?? '');
  const [avatarColor, setAvatarColor] = useState(currentUser?.avatarColor ?? '#b4f82b');
  const [newPassword, setNewPassword] = useState('');

  const [fundsModalOpen, setFundsModalOpen] = useState(false);
  const [depositAmount, setDepositAmount] = useState('25');

  const userOrders = useMemo(
    () => (currentUser ? orders.filter((o) => o.customerId === currentUser.id) : []),
    [currentUser, orders]
  );

  const totalSpent = useMemo(
    () => userOrders.reduce((acc, o) => acc + o.finalTotal, 0),
    [userOrders]
  );

  if (!currentUser) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile({
      email,
      bio,
      avatarColor,
      password: newPassword || undefined,
    });
    setNewPassword('');
    setEditing(false);
  };

  const handleAddFunds = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(depositAmount);
    if (Number.isNaN(num) || num <= 0) return;
    await addWalletFunds(num);
    setFundsModalOpen(false);
  };

  return (
    <div className="space-y-8 pb-8">
      {/* Header Profile Card */}
      <section className="rounded-3xl border border-slate-800 bg-gradient-to-br from-[#121722] via-[#10141d] to-[#151226] p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-center gap-5">
          <div
            className="h-20 w-20 rounded-2xl flex items-center justify-center text-2xl font-extrabold text-[#080a0f] shadow-xl shrink-0"
            style={{ backgroundColor: currentUser.avatarColor }}
          >
            {currentUser.avatarInitials}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display">
                {currentUser.username}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                  isAdmin
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                    : 'bg-[#b4f82b]/15 text-[#b4f82b] border border-[#b4f82b]/30'
                }`}
              >
                {currentUser.role}
              </span>
            </div>
            <p className="text-sm text-slate-400">{currentUser.email}</p>
            {currentUser.bio && <p className="text-xs text-slate-300 pt-1">{currentUser.bio}</p>}
            <p className="text-[11px] text-slate-500 inline-flex items-center gap-1 pt-1">
              <Calendar className="h-3.5 w-3.5" /> Member since {currentUser.createdAt}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {!isAdmin && (
            <button
              onClick={() => setFundsModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold flex items-center gap-1.5 shadow-glow transition-colors"
            >
              <PlusCircle className="h-4 w-4" /> Add Wallet Funds
            </button>
          )}
          <button
            onClick={() => {
              setEmail(currentUser.email);
              setBio(currentUser.bio ?? '');
              setAvatarColor(currentUser.avatarColor);
              setEditing((v) => !v);
            }}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
          >
            <Edit3 className="h-4 w-4" /> {editing ? 'Cancel Edit' : 'Edit Profile'}
          </button>
        </div>
      </section>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-[#b4f82b]/15 text-[#b4f82b]">
            <Wallet className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-semibold">Wallet Balance</p>
            <p className="text-2xl font-extrabold text-white">
              {formatCurrency(currentUser.walletBalance)}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-sky-500/15 text-sky-400">
            <Gamepad2 className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-semibold">Owned Games</p>
            <p className="text-2xl font-extrabold text-white">
              {currentUser.ownedGameIds.length}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-5 flex items-center gap-4">
          <div className="p-3 rounded-xl bg-purple-500/15 text-purple-400">
            <ShoppingBag className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs text-slate-400 font-semibold">
              Total Purchases ({userOrders.length} orders)
            </p>
            <p className="text-2xl font-extrabold text-white">{formatCurrency(totalSpent)}</p>
          </div>
        </div>
      </div>

      {/* Edit Profile Panel */}
      {editing && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-800 bg-[#11151f] p-6 space-y-4"
        >
          <h2 className="text-lg font-bold text-white font-display">Edit Account Details</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
                required
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-400 block mb-1">
                New Password (optional)
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Leave blank to keep current"
                minLength={4}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Bio / Tagline</label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-2">
              Avatar Accent Color
            </label>
            <div className="flex gap-2.5">
              {AVATAR_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAvatarColor(c)}
                  className={`h-8 w-8 rounded-xl border-2 transition-transform ${
                    avatarColor === c ? 'border-white scale-110' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: c }}
                  aria-label={`Select color ${c}`}
                />
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold flex items-center gap-1.5"
            >
              <Save className="h-3.5 w-3.5" /> Save Changes
            </button>
          </div>
        </form>
      )}

      {/* Recent Transactions */}
      <section className="rounded-2xl border border-slate-800/80 bg-[#11151f] p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Receipt className="h-5 w-5 text-[#b4f82b]" />
          <h2 className="text-lg font-bold text-white font-display">Recent Transactions</h2>
        </div>

        {userOrders.length === 0 ? (
          <p className="text-sm text-slate-400">No completed orders on this account yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-800 text-xs uppercase text-slate-400">
                  <th className="py-3 pr-4">Order ID</th>
                  <th className="py-3 pr-4">Titles</th>
                  <th className="py-3 pr-4">Payment Method</th>
                  <th className="py-3 pr-4">Date</th>
                  <th className="py-3 text-right">Total Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {userOrders.map((o) => (
                  <tr key={o.orderId} className="hover:bg-slate-800/25">
                    <td className="py-3 pr-4 font-mono text-xs font-bold text-[#b4f82b]">
                      {o.orderId}
                    </td>
                    <td className="py-3 pr-4 text-white font-medium">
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
        )}
      </section>

      {/* Add Funds Modal */}
      <Modal
        isOpen={fundsModalOpen}
        onClose={() => setFundsModalOpen(false)}
        title="Add Digital Wallet Funds"
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddFunds} className="space-y-4">
          <p className="text-xs text-slate-400">
            Select a quick top-up preset or enter a custom amount to deposit into your Game Grid Wallet.
          </p>
          <div className="grid grid-cols-4 gap-2">
            {[10, 25, 50, 100].map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setDepositAmount(String(amt))}
                className={`py-2 rounded-xl text-xs font-extrabold border transition-colors ${
                  depositAmount === String(amt)
                    ? 'border-[#b4f82b] bg-[#b4f82b]/15 text-[#b4f82b]'
                    : 'border-slate-800 bg-[#0b0e15] text-slate-300 hover:border-slate-700'
                }`}
              >
                +${amt}
              </button>
            ))}
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">Amount ($)</label>
            <input
              type="number"
              min="1"
              max="5000"
              step="0.01"
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
              required
            />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setFundsModalOpen(false)}
              className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold"
            >
              Deposit Funds
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

