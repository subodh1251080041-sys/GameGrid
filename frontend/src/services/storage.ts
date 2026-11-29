const STORAGE_PREFIX = 'gamegrid_v1_';

export const STORAGE_KEYS = {
  SESSION_USER_ID: `${STORAGE_PREFIX}session_user_id`,
  USERS: `${STORAGE_PREFIX}users`,
  GAMES: `${STORAGE_PREFIX}games`,
  COUPONS: `${STORAGE_PREFIX}coupons`,
  ORDERS: `${STORAGE_PREFIX}orders`,
  REVIEWS: `${STORAGE_PREFIX}reviews`,
  CART_BY_USER: `${STORAGE_PREFIX}cart_by_user`,
  APPLIED_COUPON: `${STORAGE_PREFIX}applied_coupon`,
  RECENTLY_VIEWED: `${STORAGE_PREFIX}recently_viewed`,
  NOTIFICATIONS: `${STORAGE_PREFIX}notifications`,
  SETTINGS: `${STORAGE_PREFIX}settings`,
} as const;

class StorageService {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = window.localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  }

  set<T>(key: string, value: T): void {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors in restricted browsing contexts
    }
  }

  remove(key: string): void {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore storage errors
    }
  }

  clearAllGameGridData(): void {
    try {
      Object.values(STORAGE_KEYS).forEach((key) => {
        window.localStorage.removeItem(key);
      });
    } catch {
      // Ignore storage errors
    }
  }
}

export const storage = new StorageService();

