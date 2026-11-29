import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  Heart,
  Library,
  LogIn,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  User as UserIcon,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { useStore } from '../../context/StoreContext';
import { calculateFinalPrice, formatCurrency } from '../../utils/pricing';

interface TopbarProps {
  onOpenMobileMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onOpenMobileMenu }) => {
  const { currentUser, isAuthenticated, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const { games, notifications, markAllNotificationsRead } = useStore();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchRef.current && !searchRef.current.contains(target)) setSearchFocused(false);
      if (notifRef.current && !notifRef.current.contains(target)) setNotifOpen(false);
      if (profileRef.current && !profileRef.current.contains(target)) setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const liveResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return games
      .filter(
        (g) =>
          g.title.toLowerCase().includes(q) ||
          g.genre.toLowerCase().includes(q) ||
          g.publisher.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [games, query]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const wishlistCount = currentUser?.wishlistGameIds.length ?? 0;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchFocused(false);
    const clean = query.trim();
    navigate(clean ? `/discover?q=${encodeURIComponent(clean)}` : '/discover');
  };

  return (
    <header className="sticky top-0 z-20 h-16 border-b border-slate-800/80 bg-[#080a0f]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu + Search */}
      <div className="flex items-center gap-3 flex-1 max-w-xl">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div ref={searchRef} className="relative flex-1">
          <form onSubmit={handleSearchSubmit}>
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games, genres, studios..."
              className="w-full pl-10 pr-9 py-2 rounded-xl bg-[#11151f] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-[#b4f82b]/60 focus:ring-1 focus:ring-[#b4f82b]/40 transition-all"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </form>

          {/* Live Search Popover */}
          {searchFocused && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-2 rounded-2xl border border-slate-800 bg-[#121620] shadow-2xl overflow-hidden z-40">
              {liveResults.length === 0 ? (
                <div className="p-4 text-sm text-slate-400 text-center">
                  No matching games found for &ldquo;{query}&rdquo;
                </div>
              ) : (
                <div className="divide-y divide-slate-800/60">
                  {liveResults.map((game) => (
                    <button
                      key={game.id}
                      type="button"
                      onClick={() => {
                        setSearchFocused(false);
                        setQuery('');
                        navigate(`/games/${game.id}`);
                      }}
                      className="w-full flex items-center gap-3 p-3 hover:bg-slate-800/50 text-left transition-colors"
                    >
                      <img
                        src={game.coverImage}
                        alt={game.title}
                        className="h-12 w-9 rounded-lg object-cover border border-slate-700/60 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-white truncate">{game.title}</p>
                        <p className="text-xs text-slate-400 truncate">
                          {game.genre} • {game.publisher}
                        </p>
                      </div>
                      <span className="text-sm font-bold text-[#b4f82b]">
                        {formatCurrency(calculateFinalPrice(game))}
                      </span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleSearchSubmit}
                    className="w-full py-2.5 text-xs font-semibold text-[#b4f82b] hover:bg-slate-800/40 transition-colors"
                  >
                    See all results for &ldquo;{query}&rdquo; →
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Quick Actions & Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Notifications */}
        <div ref={notifRef} className="relative">
          <button
            onClick={() => setNotifOpen((prev) => !prev)}
            className="relative p-2.5 rounded-xl bg-[#11151f] border border-slate-800/90 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[#b4f82b] text-[#080a0f] text-[10px] font-extrabold flex items-center justify-center">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-800 bg-[#121620] shadow-2xl overflow-hidden z-40">
              <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
                <span className="text-sm font-bold text-white">Notifications</span>
                {unreadCount > 0 && (
                  <button
                    onClick={markAllNotificationsRead}
                    className="text-xs font-semibold text-[#b4f82b] hover:underline"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/70">
                {notifications.length === 0 ? (
                  <p className="p-6 text-center text-sm text-slate-400">All caught up!</p>
                ) : (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      onClick={() => {
                        setNotifOpen(false);
                        if (n.link) navigate(n.link);
                      }}
                      className={`w-full text-left p-4 hover:bg-slate-800/40 transition-colors flex gap-3 ${
                        !n.read ? 'bg-[#b4f82b]/[0.03]' : ''
                      }`}
                    >
                      <span
                        className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${
                          !n.read ? 'bg-[#b4f82b]' : 'bg-slate-700'
                        }`}
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-white truncate">{n.title}</p>
                          <span className="text-[11px] text-slate-500 shrink-0">{n.timestamp}</span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{n.message}</p>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Wishlist Shortcut */}
        <Link
          to="/wishlist"
          className="relative p-2.5 rounded-xl bg-[#11151f] border border-slate-800/90 text-slate-300 hover:text-white hover:border-slate-700 transition-colors"
          title="Wishlist"
          aria-label="Wishlist"
        >
          <Heart className="h-4 w-4" />
          {wishlistCount > 0 && (
            <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-purple-500 text-white text-[10px] font-extrabold flex items-center justify-center">
              {wishlistCount}
            </span>
          )}
        </Link>

        {/* Cart Shortcut */}
        <Link
          to="/cart"
          className="relative flex items-center gap-2 px-3 py-2 rounded-xl bg-[#11151f] border border-slate-800/90 text-slate-200 hover:border-[#b4f82b]/50 transition-colors"
          aria-label="Shopping Cart"
        >
          <ShoppingCart className="h-4 w-4 text-[#b4f82b]" />
          <span className="hidden sm:inline text-xs font-bold">Cart</span>
          <span className="px-1.5 py-0.5 rounded-md bg-slate-800 text-[#b4f82b] text-xs font-extrabold">
            {cartCount}
          </span>
        </Link>

        {/* User Avatar / Profile Dropdown */}
        {isAuthenticated && currentUser ? (
          <div ref={profileRef} className="relative">
            <button
              onClick={() => setProfileOpen((prev) => !prev)}
              className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1.5 rounded-xl bg-[#11151f] border border-slate-800 hover:border-slate-700 transition-colors"
            >
              <div
                className="h-7 w-7 rounded-lg flex items-center justify-center text-xs font-extrabold text-[#080a0f]"
                style={{ backgroundColor: currentUser.avatarColor }}
              >
                {currentUser.avatarInitials}
              </div>
              <div className="hidden md:block text-left leading-tight">
                <span className="text-xs font-bold text-white block">{currentUser.username}</span>
                <span className="text-[10px] text-[#b4f82b] font-semibold">
                  {isAdmin ? 'Admin' : formatCurrency(currentUser.walletBalance)}
                </span>
              </div>
              <ChevronDown className="h-3.5 w-3.5 text-slate-400 hidden sm:block" />
            </button>

            {profileOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-slate-800 bg-[#121620] shadow-2xl overflow-hidden z-40 py-1.5">
                <div className="px-4 py-3 border-b border-slate-800">
                  <p className="text-sm font-bold text-white truncate">{currentUser.username}</p>
                  <p className="text-xs text-slate-400 truncate">{currentUser.email}</p>
                  {!isAdmin && (
                    <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#b4f82b]/10 text-[#b4f82b] text-xs font-bold">
                      <Wallet className="h-3.5 w-3.5" />
                      {formatCurrency(currentUser.walletBalance)}
                    </div>
                  )}
                </div>

                <Link
                  to="/profile"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800/60 hover:text-white"
                >
                  <UserIcon className="h-4 w-4" /> Profile & Wallet
                </Link>
                <Link
                  to="/library"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800/60 hover:text-white"
                >
                  <Library className="h-4 w-4" /> My Library ({currentUser.ownedGameIds.length})
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-purple-300 hover:bg-purple-500/10"
                  >
                    <ShieldCheck className="h-4 w-4" /> Admin Console
                  </Link>
                )}
                <Link
                  to="/settings"
                  onClick={() => setProfileOpen(false)}
                  className="flex items-center gap-2.5 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800/60 hover:text-white"
                >
                  <Settings className="h-4 w-4" /> Settings
                </Link>
                <div className="my-1 border-t border-slate-800" />
                <button
                  onClick={async () => {
                    setProfileOpen(false);
                    await logout();
                    navigate('/');
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2.5 text-sm text-rose-400 hover:bg-rose-500/10 text-left"
                >
                  <LogOut className="h-4 w-4" /> Logout
                </button>
              </div>
            )}
          </div>
        ) : (
          <Link
            to="/login"
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#b4f82b] hover:bg-[#c7ff52] text-[#080a0f] text-xs font-extrabold transition-colors"
          >
            <LogIn className="h-4 w-4" />
            <span>Sign In</span>
          </Link>
        )}
      </div>
    </header>
  );
};

