import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  Compass,
  LayoutGrid,
  Heart,
  Library,
  ShoppingCart,
  Tag,
  History,
  User as UserIcon,
  Settings,
  LogOut,
  LogIn,
  ShieldCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Gamepad2,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { currentUser, isAuthenticated, isAdmin, logout } = useAuth();
  const { cartCount } = useCart();
  const navigate = useNavigate();

  const wishlistCount = currentUser?.wishlistGameIds.length ?? 0;

  const mainNav = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/discover', label: 'Discover', icon: Compass },
    { to: '/browse', label: 'Browse Games', icon: LayoutGrid },
    { to: '/deals', label: 'Deals', icon: Tag },
    { to: '/wishlist', label: 'Wishlist', icon: Heart, badge: wishlistCount },
    { to: '/library', label: 'My Library', icon: Library },
    { to: '/cart', label: 'Cart', icon: ShoppingCart, badge: cartCount },
    { to: '/recently-viewed', label: 'Recently Viewed', icon: History },
  ];

  const handleLogout = async () => {
    await logout();
    onCloseMobile();
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? 'bg-[#b4f82b] text-[#080a0f] font-bold shadow-glow'
        : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
    } ${collapsed ? 'justify-center px-2' : ''}`;

  const content = (
    <div className="flex flex-col h-full bg-[#0b0e15] border-r border-slate-800/80 select-none">
      {/* Brand Header */}
      <div
        className={`flex items-center h-16 px-4 border-b border-slate-800/80 ${
          collapsed ? 'justify-center' : 'justify-between'
        }`}
      >
        <NavLink
          to="/"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 group"
        >
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#b4f82b] to-emerald-400 flex items-center justify-center text-[#080a0f] shadow-glow shrink-0">
            <Gamepad2 className="h-5 w-5 stroke-[2.4]" />
          </div>
          {!collapsed && (
            <div className="leading-none">
              <span className="font-display font-bold text-base tracking-tight text-white block">
                GAME <span className="text-[#b4f82b]">GRID</span>
              </span>
              <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">
                Digital Store
              </span>
            </div>
          )}
        </NavLink>

        {/* Desktop collapse button */}
        <button
          onClick={onToggleCollapse}
          className="hidden lg:flex p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70 transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          aria-label="Toggle sidebar"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </button>

        {/* Mobile close button */}
        <button
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/70"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {!collapsed && (
          <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Storefront
          </p>
        )}
        {mainNav.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onCloseMobile}
              className={navLinkClass}
              title={collapsed ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
                  {!collapsed && typeof item.badge === 'number' && item.badge > 0 && (
                    <span
                      className={`px-2 py-0.5 text-[11px] font-bold rounded-full ${
                        isActive
                          ? 'bg-[#080a0f]/20 text-[#080a0f]'
                          : 'bg-slate-800 text-[#b4f82b]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        {isAdmin && (
          <div className="pt-4 mt-4 border-t border-slate-800/70">
            {!collapsed && (
              <p className="px-3 pb-2 text-[11px] font-bold uppercase tracking-wider text-purple-400">
                Administration
              </p>
            )}
            <NavLink
              to="/admin"
              onClick={onCloseMobile}
              className={navLinkClass}
              title={collapsed ? 'Admin Panel' : undefined}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              {!collapsed && <span className="flex-1 truncate">Admin Panel</span>}
            </NavLink>
          </div>
        )}
      </nav>

      {/* Bottom Account Section */}
      <div className="p-3 border-t border-slate-800/80 space-y-1">
        <NavLink
          to="/profile"
          onClick={onCloseMobile}
          className={navLinkClass}
          title={collapsed ? 'User Profile' : undefined}
        >
          <UserIcon className="h-4 w-4 shrink-0" />
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <span className="block truncate">
                {currentUser ? currentUser.username : 'User Profile'}
              </span>
              {currentUser && (
                <span className="block text-[11px] text-slate-500 font-normal">
                  {currentUser.role === 'ADMIN'
                    ? 'Administrator'
                    : `$${currentUser.walletBalance.toFixed(2)} Wallet`}
                </span>
              )}
            </div>
          )}
        </NavLink>

        <NavLink
          to="/settings"
          onClick={onCloseMobile}
          className={navLinkClass}
          title={collapsed ? 'Settings' : undefined}
        >
          <Settings className="h-4 w-4 shrink-0" />
          {!collapsed && <span className="flex-1 truncate">Settings</span>}
        </NavLink>

        {isAuthenticated ? (
          <button
            onClick={handleLogout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors ${
              collapsed ? 'justify-center px-2' : ''
            }`}
            title={collapsed ? 'Logout' : undefined}
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </button>
        ) : (
          <NavLink
            to="/login"
            onClick={onCloseMobile}
            className={navLinkClass}
            title={collapsed ? 'Sign In' : undefined}
          >
            <LogIn className="h-4 w-4 shrink-0" />
            {!collapsed && <span>Sign In</span>}
          </NavLink>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 transition-all duration-300 sticky top-0 h-screen z-30 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative w-72 max-w-[85vw] h-full z-10">{content}</aside>
        </div>
      )}
    </>
  );
};

