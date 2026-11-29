import React, { useState } from 'react';
import { RotateCcw, Settings } from 'lucide-react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useStore } from '../context/StoreContext';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetDemoStore } = useStore();
  const { logout } = useAuth();
  const [confirmReset, setConfirmReset] = useState(false);

  const handleReset = async () => {
    await logout();
    await resetDemoStore();
  };

  return (
    <div className="max-w-2xl space-y-6 pb-8">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#b4f82b]">
          <Settings className="h-4 w-4" /> Preferences
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white font-display mt-1">
          Storefront Settings
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Customize notifications, storefront playback, and local demo storage.
        </p>
      </div>

      <div className="rounded-2xl border border-slate-800/80 bg-[#11151f] divide-y divide-slate-800/80">
        {[
          {
            key: 'autoPlayHero' as const,
            title: 'Auto-rotate Featured Hero Banner',
            desc: 'Automatically cycle through spotlighted games on the home page.',
          },
          {
            key: 'saleAlerts' as const,
            title: 'Wishlist Discount Alerts',
            desc: 'Receive storefront notifications when wishlisted games go on sale.',
          },
          {
            key: 'orderReceipts' as const,
            title: 'Order Receipt Notifications',
            desc: 'Log purchase confirmations in your topbar notification feed.',
          },
        ].map((item) => (
          <label
            key={item.key}
            className="p-5 flex items-center justify-between gap-4 cursor-pointer hover:bg-slate-800/20"
          >
            <div>
              <p className="text-sm font-bold text-white">{item.title}</p>
              <p className="text-xs text-slate-400 mt-0.5">{item.desc}</p>
            </div>
            <input
              type="checkbox"
              checked={settings[item.key]}
              onChange={(e) => updateSettings({ [item.key]: e.target.checked })}
              className="h-4 w-4 accent-[#b4f82b] cursor-pointer"
            />
          </label>
        ))}
      </div>

      <div className="rounded-2xl border border-rose-500/25 bg-rose-500/5 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-white">Reset Demo Persistence</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Restores initial catalog, demo accounts, wallet balances, and sample orders in localStorage.
          </p>
        </div>
        <button
          onClick={() => setConfirmReset(true)}
          className="px-4 py-2.5 rounded-xl bg-rose-500/15 border border-rose-500/35 text-rose-300 hover:bg-rose-500/25 text-xs font-bold flex items-center gap-1.5 shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Store Data
        </button>
      </div>

      <ConfirmDialog
        isOpen={confirmReset}
        onClose={() => setConfirmReset(false)}
        onConfirm={handleReset}
        title="Reset All Demo Data?"
        message="This clears localStorage changes, custom games, orders, and signs out your active session."
        confirmLabel="Reset Everything"
      />
    </div>
  );
};

