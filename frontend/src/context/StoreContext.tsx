import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../services/api';
import { Coupon, Game, NotificationItem, Order, Review, User, UserSettings } from '../types';
import { useToast } from './ToastContext';

interface StoreContextValue {
  games: Game[];
  coupons: Coupon[];
  orders: Order[];
  reviews: Review[];
  allUsers: User[];
  recentlyViewedIds: string[];
  notifications: NotificationItem[];
  settings: UserSettings;
  isLoading: boolean;
  refreshStore: () => Promise<void>;
  saveGame: (game: Game) => Promise<void>;
  deleteGame: (gameId: string) => Promise<void>;
  saveCoupon: (coupon: Coupon) => Promise<void>;
  deleteCoupon: (code: string) => Promise<void>;
  submitReview: (user: User, gameId: string, rating: number, comment: string) => Promise<void>;
  recordRecentlyViewed: (gameId: string) => void;
  clearRecentlyViewed: () => void;
  pushNotification: (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => void;
  markAllNotificationsRead: () => void;
  updateSettings: (next: Partial<UserSettings>) => void;
  resetDemoStore: () => Promise<void>;
}

const StoreContext = createContext<StoreContextValue | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { showToast } = useToast();
  const [games, setGames] = useState<Game[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [recentlyViewedIds, setRecentlyViewedIds] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [settings, setSettings] = useState<UserSettings>(api.getSettings());
  const [isLoading, setIsLoading] = useState(true);

  const refreshStore = useCallback(async () => {
    setIsLoading(true);
    try {
      const [g, c, o, r, u] = await Promise.all([
        api.getGames(),
        api.getCoupons(),
        api.getOrders(),
        api.getReviews(),
        api.getUsers(),
      ]);
      setGames(g);
      setCoupons(c);
      setOrders(o);
      setReviews(r);
      setAllUsers(u);
      setRecentlyViewedIds(api.getRecentlyViewedIds());
      setNotifications(api.getNotifications());
      setSettings(api.getSettings());
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  const saveGame = useCallback(
    async (game: Game) => {
      const updated = await api.saveGame(game);
      setGames(updated);
      showToast(`Saved "${game.title}" to catalog.`, 'success');
    },
    [showToast]
  );

  const deleteGame = useCallback(
    async (gameId: string) => {
      const updated = await api.deleteGame(gameId);
      setGames(updated);
      showToast('Game removed from catalog.', 'info');
    },
    [showToast]
  );

  const saveCoupon = useCallback(
    async (coupon: Coupon) => {
      const updated = await api.saveCoupon(coupon);
      setCoupons(updated);
      showToast(`Coupon ${coupon.code.toUpperCase()} saved.`, 'success');
    },
    [showToast]
  );

  const deleteCoupon = useCallback(
    async (code: string) => {
      const updated = await api.deleteCoupon(code);
      setCoupons(updated);
      showToast(`Coupon ${code} deleted.`, 'info');
    },
    [showToast]
  );

  const submitReview = useCallback(
    async (user: User, gameId: string, rating: number, comment: string) => {
      const res = await api.addReview({ user, gameId, rating, comment });
      setReviews(res.reviews);
      setGames(res.games);
      showToast('Thank you! Your verified review has been posted.', 'success');
    },
    [showToast]
  );

  const recordRecentlyViewed = useCallback((gameId: string) => {
    const next = api.pushRecentlyViewedId(gameId);
    setRecentlyViewedIds(next);
  }, []);

  const clearRecentlyViewed = useCallback(() => {
    const next = api.clearRecentlyViewed();
    setRecentlyViewedIds(next);
    showToast('Recently viewed history cleared.', 'info');
  }, [showToast]);

  const pushNotification = useCallback(
    (item: Omit<NotificationItem, 'id' | 'timestamp' | 'read'>) => {
      setNotifications((prev) => {
        const next: NotificationItem[] = [
          {
            ...item,
            id: `N-${Date.now()}`,
            timestamp: 'Just now',
            read: false,
          },
          ...prev,
        ].slice(0, 12);
        api.saveNotifications(next);
        return next;
      });
    },
    []
  );

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => {
      const next = prev.map((n) => ({ ...n, read: true }));
      api.saveNotifications(next);
      return next;
    });
  }, []);

  const updateSettings = useCallback(
    (nextPartial: Partial<UserSettings>) => {
      setSettings((prev) => {
        const merged = { ...prev, ...nextPartial };
        api.saveSettings(merged);
        return merged;
      });
      showToast('Preferences updated.', 'success');
    },
    [showToast]
  );

  const resetDemoStore = useCallback(async () => {
    api.resetAllData();
    await refreshStore();
    showToast('Store data reset to factory demo defaults.', 'info');
  }, [refreshStore, showToast]);

  return (
    <StoreContext.Provider
      value={{
        games,
        coupons,
        orders,
        reviews,
        allUsers,
        recentlyViewedIds,
        notifications,
        settings,
        isLoading,
        refreshStore,
        saveGame,
        deleteGame,
        saveCoupon,
        deleteCoupon,
        submitReview,
        recordRecentlyViewed,
        clearRecentlyViewed,
        pushNotification,
        markAllNotificationsRead,
        updateSettings,
        resetDemoStore,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used within StoreProvider');
  return ctx;
}

