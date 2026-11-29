import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Gamepad2, LogIn, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const LoginPage: React.FC = () => {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = (location.state as { from?: string } | null)?.from || '/';

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [initialDeposit, setInitialDeposit] = useState('50');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await login(username, password);
        navigate(user.role === 'ADMIN' ? '/admin' : redirectTo, { replace: true });
      } else {
        await register(username, email, password, Number(initialDeposit) || 0);
        navigate(redirectTo, { replace: true });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const quickDemoLogin = async (demoUser: string, demoPass: string) => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await login(demoUser, demoPass);
      navigate(user.role === 'ADMIN' ? '/admin' : redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-8 space-y-6">
      <div className="text-center space-y-2">
        <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#b4f82b] to-emerald-400 flex items-center justify-center text-[#080a0f] mx-auto shadow-glow">
          <Gamepad2 className="h-6 w-6 stroke-[2.4]" />
        </div>
        <h1 className="text-2xl font-extrabold text-white font-display">
          {mode === 'login' ? 'Sign In to Game Grid' : 'Create Gamer Account'}
        </h1>
        <p className="text-xs text-slate-400">
          Access your library, digital wallet, wishlist, and instant checkout.
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="grid grid-cols-2 p-1 rounded-2xl bg-[#11151f] border border-slate-800">
        <button
          type="button"
          onClick={() => {
            setMode('login');
            setError(null);
          }}
          className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            mode === 'login' ? 'bg-[#b4f82b] text-[#080a0f]' : 'text-slate-400 hover:text-white'
          }`}
        >
          <LogIn className="h-3.5 w-3.5" /> Sign In
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('register');
            setError(null);
          }}
          className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors ${
            mode === 'register' ? 'bg-[#b4f82b] text-[#080a0f]' : 'text-slate-400 hover:text-white'
          }`}
        >
          <UserPlus className="h-3.5 w-3.5" /> Register
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-800 bg-[#11151f] p-6 space-y-4 shadow-2xl"
      >
        {error && (
          <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Username</label>
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. gamer_john"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
            required
          />
        </div>

        {mode === 'register' && (
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="gamer@email.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
              required
            />
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-slate-400 block mb-1">Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
            required
          />
        </div>

        {mode === 'register' && (
          <div>
            <label className="text-xs font-semibold text-slate-400 block mb-1">
              Initial Wallet Deposit ($)
            </label>
            <input
              type="number"
              min="0"
              max="5000"
              step="1"
              value={initialDeposit}
              onChange={(e) => setInitialDeposit(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0b0e15] border border-slate-800 text-sm text-white focus:outline-none focus:border-[#b4f82b]"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] disabled:opacity-50 text-[#080a0f] text-sm font-extrabold shadow-glow transition-all"
        >
          {submitting
            ? 'Please wait...'
            : mode === 'login'
            ? 'Sign In'
            : 'Create Account'}
        </button>
      </form>

      {/* Quick Demo Accounts */}
      <div className="rounded-2xl border border-slate-800/80 bg-[#10141d] p-4 space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
          One-Click Demo Accounts
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => quickDemoLogin('gamer_john', 'pass123')}
            className="p-2.5 rounded-xl bg-[#151a26] hover:border-[#b4f82b]/50 border border-slate-800 text-left transition-colors"
          >
            <span className="text-xs font-bold text-white block">gamer_john</span>
            <span className="text-[10px] text-[#b4f82b]">Customer • $150</span>
          </button>

          <button
            type="button"
            onClick={() => quickDemoLogin('cyber_sam', 'pass123')}
            className="p-2.5 rounded-xl bg-[#151a26] hover:border-[#b4f82b]/50 border border-slate-800 text-left transition-colors"
          >
            <span className="text-xs font-bold text-white block">cyber_sam</span>
            <span className="text-[10px] text-sky-400">Customer • $80</span>
          </button>

          <button
            type="button"
            onClick={() => quickDemoLogin('admin', 'admin123')}
            className="p-2.5 rounded-xl bg-[#151a26] hover:border-purple-400/50 border border-slate-800 text-left transition-colors"
          >
            <span className="text-xs font-bold text-white flex items-center gap-1">
              <ShieldCheck className="h-3 w-3 text-purple-400" /> admin
            </span>
            <span className="text-[10px] text-purple-300">Store Admin</span>
          </button>
        </div>
      </div>
    </div>
  );
};

