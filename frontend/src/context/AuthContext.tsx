import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { User } from '../types';
import { useStore } from './StoreContext';
import { useToast } from './ToastContext';

interface AuthContextValue {
  currentUser: User | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isAuthReady: boolean;
  login: (username: string, password: string) => Promise<User>;
  register: (
    username: string,
    email: string,
    password: string,
    initialDeposit: number
  ) => Promise<User>;
  logout: () => Promise<void>;
  updateProfile: (updates: {
    email?: string;
    bio?: string;
    avatarColor?: string;
    password?: string;
  }) => Promise<void>;
  addWalletFunds: (amount: number) => Promise<void>;
  toggleWishlist: (gameId: string, gameTitle?: string) => Promise<boolean>;
  removeFromWishlist: (gameId: string, gameTitle?: string) => Promise<void>;
  syncUser: (user: User) => void;
  ownsGame: (gameId: string) => boolean;
  isWishlisted: (gameId: string) => boolean;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);

  useEffect(() => {
    api.getSessionUser().then((user) => {
      setCurrentUser(user);
      setIsAuthReady(true);
    });
  }, []);

  const login = useCallback(
    async (username: string, password: string) => {
      const user = await api.login(username, password);
      setCurrentUser(user);
      await refreshStore();
      showToast(`Welcome back, ${user.username}!`, 'success');
      return user;
    },
    [refreshStore, showToast]
  );

  const register = useCallback(
    async (username: string, email: string, password: string, initialDeposit: number) => {
      const user = await api.register(username, email, password, initialDeposit);
      setCurrentUser(user);
      await refreshStore();
      showToast(`Account created! Welcome to Game Grid, ${user.username}.`, 'success');
      return user;
    },
    [refreshStore, showToast]
  );

  const logout = useCallback(async () => {
    await api.logout();
    setCurrentUser(null);
    showToast('Signed out of Game Grid.', 'info');
  }, [showToast]);

  const syncUser = useCallback((user: User) => {
    setCurrentUser(user);
  }, []);

  const updateProfile = useCallback(
    async (updates: { email?: string; bio?: string; avatarColor?: string; password?: string }) => {
      if (!currentUser) return;
      const next: User = {
        ...currentUser,
        email: updates.email?.trim() || currentUser.email,
        bio: updates.bio !== undefined ? updates.bio.trim() : currentUser.bio,
        avatarColor: updates.avatarColor || currentUser.avatarColor,
        password: updates.password && updates.password.length >= 4 ? updates.password : currentUser.password,
      };
      await api.saveUser(next);
      setCurrentUser(next);
      await refreshStore();
      showToast('Profile settings saved.', 'success');
    },
    [currentUser, refreshStore, showToast]
  );

  const addWalletFunds = useCallback(
    async (amount: number) => {
      if (!currentUser || amount <= 0) return;
      const next: User = {
        ...currentUser,
        walletBalance: Math.round((currentUser.walletBalance + amount) * 100) / 100,
      };
      await api.saveUser(next);
      setCurrentUser(next);
      await refreshStore();
      showToast(`Added $${amount.toFixed(2)} to your Digital Wallet.`, 'success');
    },
    [currentUser, refreshStore, showToast]
  );

  const toggleWishlist = useCallback(
    async (gameId: string, gameTitle?: string): Promise<boolean> => {
      if (!currentUser) {
        showToast('Please sign in to save games to your wishlist.', 'warning');
        return false;
      }
      if (currentUser.ownedGameIds.includes(gameId)) {
        showToast('You already own this game in your library.', 'info');
        return false;
      }
      const exists = currentUser.wishlistGameIds.includes(gameId);
      const nextWishlist = exists
        ? currentUser.wishlistGameIds.filter((id) => id !== gameId)
        : [gameId, ...currentUser.wishlistGameIds];

      const nextUser: User = { ...currentUser, wishlistGameIds: nextWishlist };
      await api.saveUser(nextUser);
      setCurrentUser(nextUser);
      await refreshStore();

      if (exists) {
        showToast(`${gameTitle ?? 'Game'} removed from wishlist.`, 'info');
        return false;
      } else {
        showToast(`${gameTitle ?? 'Game'} added to wishlist.`, 'success');
        return true;
      }
    },
    [currentUser, refreshStore, showToast]
  );

  const removeFromWishlist = useCallback(
    async (gameId: string, gameTitle?: string) => {
      if (!currentUser) return;
      const nextUser: User = {
        ...currentUser,
        wishlistGameIds: currentUser.wishlistGameIds.filter((id) => id !== gameId),
      };
      await api.saveUser(nextUser);
      setCurrentUser(nextUser);
      await refreshStore();
      showToast(`${gameTitle ?? 'Game'} removed from wishlist.`, 'info');
    },
    [currentUser, refreshStore, showToast]
  );

  const ownsGame = useCallback(
    (gameId: string) => Boolean(currentUser?.ownedGameIds.includes(gameId)),
    [currentUser]
  );

  const isWishlisted = useCallback(
    (gameId: string) => Boolean(currentUser?.wishlistGameIds.includes(gameId)),
    [currentUser]
  );

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        isAuthenticated: Boolean(currentUser),
        isAdmin: currentUser?.role === 'ADMIN',
        isAuthReady,
        login,
        register,
        logout,
        updateProfile,
        addWalletFunds,
        toggleWishlist,
        removeFromWishlist,
        syncUser,
        ownsGame,
        isWishlisted,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

