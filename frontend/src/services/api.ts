import { INITIAL_COUPONS } from '../data/coupons';
import { INITIAL_GAMES } from '../data/games';
import { INITIAL_ORDERS } from '../data/orders';
import { INITIAL_REVIEWS } from '../data/reviews';
import { INITIAL_USERS } from '../data/users';
import {
  Coupon,
  Game,
  NotificationItem,
  Order,
  PaymentDetails,
  Review,
  User,
  UserSettings,
} from '../types';
import { calculateCouponDiscount, calculateFinalPrice } from '../utils/pricing';
import { STORAGE_KEYS, storage } from './storage';

/**
 * Centralized API Service Layer.
 * Currently backed by mock data + localStorage persistence.
 * Replace method bodies with `fetch('/api/...')` calls when connecting to the Java backend.
 */
const DEFAULT_SETTINGS: UserSettings = {
  saleAlerts: true,
  orderReceipts: true,
  compactCards: false,
  autoPlayHero: true,
};

function nowFormatted(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function seedIfEmpty<T>(key: string, initialData: T): T {
  const existing = storage.get<T | null>(key, null);
  if (existing === null) {
    storage.set(key, initialData);
    return initialData;
  }
  return existing;
}

export const api = {
  // ==========================================
  // GAMES CATALOG (GET /api/games, POST/PUT/DELETE)
  // ==========================================
  async getGames(): Promise<Game[]> {
    return seedIfEmpty<Game[]>(STORAGE_KEYS.GAMES, INITIAL_GAMES);
  },

  async getGameById(id: string): Promise<Game | undefined> {
    const games = await this.getGames();
    return games.find((g) => g.id.toUpperCase() === id.toUpperCase());
  },

  async saveGame(game: Game): Promise<Game[]> {
    const games = await this.getGames();
    const idx = games.findIndex((g) => g.id.toUpperCase() === game.id.toUpperCase());
    const updated =
      idx >= 0 ? games.map((g, i) => (i === idx ? game : g)) : [game, ...games];
    storage.set(STORAGE_KEYS.GAMES, updated);
    return updated;
  },

  async deleteGame(gameId: string): Promise<Game[]> {
    const games = await this.getGames();
    const updated = games.filter((g) => g.id.toUpperCase() !== gameId.toUpperCase());
    storage.set(STORAGE_KEYS.GAMES, updated);
    return updated;
  },

  // ==========================================
  // AUTH & USERS (POST /api/auth/login, /register, GET /api/users/profile)
  // ==========================================
  async getUsers(): Promise<User[]> {
    return seedIfEmpty<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  },

  async getSessionUser(): Promise<User | null> {
    const userId = storage.get<string | null>(STORAGE_KEYS.SESSION_USER_ID, null);
    if (!userId) return null;
    const users = await this.getUsers();
    return users.find((u) => u.id === userId) ?? null;
  },

  async login(username: string, password: string): Promise<User> {
    const normalized = username.trim().toLowerCase();
    if (!normalized || !password) {
      throw new Error('Username and password are required.');
    }
    const users = await this.getUsers();
    const user = users.find((u) => u.username.toLowerCase() === normalized);
    if (!user) {
      throw new Error(`No account found for username "${username}".`);
    }
    if (user.password !== password) {
      throw new Error('Invalid password. Please verify your credentials.');
    }
    storage.set(STORAGE_KEYS.SESSION_USER_ID, user.id);
    return user;
  },

  async register(
    username: string,
    email: string,
    password: string,
    initialDeposit: number
  ): Promise<User> {
    const cleanName = username.trim();
    const cleanEmail = email.trim();
    if (cleanName.length < 3) {
      throw new Error('Username must be at least 3 characters.');
    }
    if (!cleanEmail.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (password.length < 4) {
      throw new Error('Password must be at least 4 characters.');
    }
    const users = await this.getUsers();
    if (users.some((u) => u.username.toLowerCase() === cleanName.toLowerCase())) {
      throw new Error(`Username "${cleanName}" is already taken.`);
    }

    const initials = cleanName
      .split(/[\s_]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((s) => s[0].toUpperCase())
      .join('') || cleanName.slice(0, 2).toUpperCase();

    const newUser: User = {
      id: `U${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      username: cleanName,
      email: cleanEmail,
      password,
      role: 'CUSTOMER',
      avatarColor: '#b4f82b',
      avatarInitials: initials,
      bio: 'New Game Grid member.',
      createdAt: todayIso(),
      walletBalance: Math.max(0, Math.round(initialDeposit * 100) / 100),
      ownedGameIds: [],
      ownedPurchaseDates: {},
      wishlistGameIds: [],
    };

    const updated = [...users, newUser];
    storage.set(STORAGE_KEYS.USERS, updated);
    storage.set(STORAGE_KEYS.SESSION_USER_ID, newUser.id);
    return newUser;
  },

  async logout(): Promise<void> {
    storage.remove(STORAGE_KEYS.SESSION_USER_ID);
  },

  async saveUser(user: User): Promise<User> {
    const users = await this.getUsers();
    const updated = users.map((u) => (u.id === user.id ? user : u));
    storage.set(STORAGE_KEYS.USERS, updated);
    return user;
  },

  // ==========================================
  // COUPONS
  // ==========================================
  async getCoupons(): Promise<Coupon[]> {
    return seedIfEmpty<Coupon[]>(STORAGE_KEYS.COUPONS, INITIAL_COUPONS);
  },

  async saveCoupon(coupon: Coupon): Promise<Coupon[]> {
    const normalized: Coupon = {
      ...coupon,
      code: coupon.code.trim().toUpperCase(),
      discountPercentage: Math.max(1, Math.min(80, coupon.discountPercentage)),
      minOrderValue: Math.max(0, coupon.minOrderValue),
    };
    const coupons = await this.getCoupons();
    const exists = coupons.some((c) => c.code === normalized.code);
    const updated = exists
      ? coupons.map((c) => (c.code === normalized.code ? normalized : c))
      : [...coupons, normalized];
    storage.set(STORAGE_KEYS.COUPONS, updated);
    return updated;
  },

  async deleteCoupon(code: string): Promise<Coupon[]> {
    const coupons = await this.getCoupons();
    const updated = coupons.filter((c) => c.code !== code.toUpperCase());
    storage.set(STORAGE_KEYS.COUPONS, updated);
    return updated;
  },

  async validateCoupon(code: string, subtotal: number): Promise<Coupon> {
    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) {
      throw new Error('Please enter a promotional coupon code.');
    }
    const coupons = await this.getCoupons();
    const found = coupons.find((c) => c.code === cleanCode);
    if (!found || !found.active) {
      throw new Error(`Promo code "${cleanCode}" is invalid or inactive.`);
    }
    if (subtotal < found.minOrderValue) {
      throw new Error(
        `Promo code "${found.code}" requires a minimum order of $${found.minOrderValue.toFixed(2)}.`
      );
    }
    return found;
  },

  // ==========================================
  // CART & CHECKOUT (POST /api/cart, POST /api/orders)
  // ==========================================
  getCartIds(userKey: string): string[] {
    const map = storage.get<Record<string, string[]>>(STORAGE_KEYS.CART_BY_USER, {});
    return map[userKey] ?? [];
  },

  setCartIds(userKey: string, gameIds: string[]): void {
    const map = storage.get<Record<string, string[]>>(STORAGE_KEYS.CART_BY_USER, {});
    map[userKey] = gameIds;
    storage.set(STORAGE_KEYS.CART_BY_USER, map);
  },

  getAppliedCouponCode(): string | null {
    return storage.get<string | null>(STORAGE_KEYS.APPLIED_COUPON, null);
  },

  setAppliedCouponCode(code: string | null): void {
    if (code) {
      storage.set(STORAGE_KEYS.APPLIED_COUPON, code);
    } else {
      storage.remove(STORAGE_KEYS.APPLIED_COUPON);
    }
  },

  async getOrders(): Promise<Order[]> {
    return seedIfEmpty<Order[]>(STORAGE_KEYS.ORDERS, INITIAL_ORDERS);
  },

  async processCheckout(params: {
    user: User;
    games: Game[];
    payment: PaymentDetails;
    couponCode?: string | null;
  }): Promise<{ order: Order; updatedUser: User }> {
    const { user, games, payment, couponCode } = params;

    if (games.length === 0) {
      throw new Error('No games selected for checkout.');
    }

    for (const g of games) {
      if (user.ownedGameIds.includes(g.id)) {
        throw new Error(`You already own "${g.title}".`);
      }
    }

    const subtotal = Math.round(
      games.reduce((sum, g) => sum + calculateFinalPrice(g), 0) * 100
    ) / 100;

    let discountAmount = 0;
    let appliedCode: string | undefined;
    if (couponCode) {
      const coupon = await this.validateCoupon(couponCode, subtotal);
      discountAmount = calculateCouponDiscount(coupon, subtotal);
      appliedCode = coupon.code;
    }

    const finalTotal = Math.max(0, Math.round((subtotal - discountAmount) * 100) / 100);

    // Validate & apply PaymentStrategy rules matching Java backend
    let paymentLabel = 'Game Grid Digital Wallet';
    let nextBalance = user.walletBalance;

    if (payment.method === 'WALLET') {
      if (user.walletBalance < finalTotal) {
        throw new Error(
          `Insufficient wallet funds. Available: $${user.walletBalance.toFixed(2)}, Required: $${finalTotal.toFixed(2)}.`
        );
      }
      nextBalance = Math.round((user.walletBalance - finalTotal) * 100) / 100;
    } else if (payment.method === 'CREDIT_CARD') {
      const digits = (payment.cardNumber ?? '').replace(/\s+/g, '');
      if (digits.length < 12 || !/^\d+$/.test(digits)) {
        throw new Error('Invalid card number. Please enter 12 to 16 digits.');
      }
      if (!payment.cardHolder?.trim()) {
        throw new Error('Please enter the cardholder name.');
      }
      if (!/^\d{2}\/\d{2}$/.test((payment.expiry ?? '').trim())) {
        throw new Error('Invalid expiration date. Use MM/YY format.');
      }
      paymentLabel = `Credit/Debit Card (•••• ${digits.slice(-4)})`;
    } else if (payment.method === 'UPI') {
      const upi = (payment.upiId ?? '').trim();
      if (!upi.includes('@') || upi.length < 5) {
        throw new Error('Invalid UPI ID. Expected format: username@bank');
      }
      paymentLabel = `UPI Transfer (${upi})`;
    }

    const purchaseDate = todayIso();
    const newOwnedDates = { ...user.ownedPurchaseDates };
    const purchasedIds = games.map((g) => g.id);
    purchasedIds.forEach((id) => {
      newOwnedDates[id] = purchaseDate;
    });

    const updatedUser: User = {
      ...user,
      walletBalance: nextBalance,
      ownedGameIds: Array.from(new Set([...user.ownedGameIds, ...purchasedIds])),
      ownedPurchaseDates: newOwnedDates,
      wishlistGameIds: user.wishlistGameIds.filter((id) => !purchasedIds.includes(id)),
    };

    await this.saveUser(updatedUser);

    const order: Order = {
      orderId: `ORD-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      customerId: user.id,
      customerUsername: user.username,
      gameIds: purchasedIds,
      gameTitles: games.map((g) => g.title),
      subtotal,
      discountAmount,
      couponCode: appliedCode,
      finalTotal,
      paymentMethod: paymentLabel,
      timestamp: nowFormatted(),
    };

    const existingOrders = await this.getOrders();
    storage.set(STORAGE_KEYS.ORDERS, [order, ...existingOrders]);

    return { order, updatedUser };
  },

  // ==========================================
  // REVIEWS
  // ==========================================
  async getReviews(): Promise<Review[]> {
    return seedIfEmpty<Review[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
  },

  async addReview(params: {
    user: User;
    gameId: string;
    rating: number;
    comment: string;
  }): Promise<{ reviews: Review[]; games: Game[] }> {
    const { user, gameId, rating, comment } = params;
    if (!user.ownedGameIds.includes(gameId)) {
      throw new Error('Verified purchase required: You can only review games you own.');
    }
    const cleanComment = comment.trim();
    if (cleanComment.length < 4) {
      throw new Error('Please write a brief review comment (at least 4 characters).');
    }

    const reviews = await this.getReviews();
    const newReview: Review = {
      id: `REV-${Math.random().toString(36).substring(2, 7).toUpperCase()}`,
      gameId,
      username: user.username,
      rating: Math.max(1, Math.min(5, Math.round(rating))),
      comment: cleanComment,
      timestamp: nowFormatted().slice(0, 16),
    };

    const updatedReviews = [newReview, ...reviews];
    storage.set(STORAGE_KEYS.REVIEWS, updatedReviews);

    // Recalculate game rating
    const gameReviews = updatedReviews.filter((r) => r.gameId === gameId);
    const avg =
      gameReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, gameReviews.length);

    const games = await this.getGames();
    const updatedGames = games.map((g) =>
      g.id === gameId
        ? {
            ...g,
            rating: Math.round(avg * 10) / 10,
            reviewCount: g.reviewCount + 1,
          }
        : g
    );
    storage.set(STORAGE_KEYS.GAMES, updatedGames);

    return { reviews: updatedReviews, games: updatedGames };
  },

  // ==========================================
  // RECENTLY VIEWED, NOTIFICATIONS & SETTINGS
  // ==========================================
  getRecentlyViewedIds(): string[] {
    return storage.get<string[]>(STORAGE_KEYS.RECENTLY_VIEWED, ['G102', 'G103', 'G110']);
  },

  pushRecentlyViewedId(gameId: string): string[] {
    const current = this.getRecentlyViewedIds().filter((id) => id !== gameId);
    const next = [gameId, ...current].slice(0, 12);
    storage.set(STORAGE_KEYS.RECENTLY_VIEWED, next);
    return next;
  },

  clearRecentlyViewed(): string[] {
    storage.set(STORAGE_KEYS.RECENTLY_VIEWED, []);
    return [];
  },

  getNotifications(): NotificationItem[] {
    return seedIfEmpty<NotificationItem[]>(STORAGE_KEYS.NOTIFICATIONS, [
      {
        id: 'N1',
        title: 'Seasonal Sale Active',
        message: 'Use SUMMER50 for 50% OFF orders over $40.00 or GRID10 for 10% OFF anything.',
        type: 'promo',
        timestamp: 'Just now',
        read: false,
        link: '/deals',
      },
      {
        id: 'N2',
        title: 'Wishlist Price Drop',
        message: 'Cyberpunk 2077: Phantom Liberty is currently 25% OFF!',
        type: 'sale',
        timestamp: '2h ago',
        read: false,
        link: '/games/G102',
      },
      {
        id: 'N3',
        title: 'New Release Spotlight',
        message: 'Black Myth: Wukong is now available in the Game Grid Store.',
        type: 'system',
        timestamp: '1d ago',
        read: true,
        link: '/games/G110',
      },
    ]);
  },

  saveNotifications(items: NotificationItem[]): void {
    storage.set(STORAGE_KEYS.NOTIFICATIONS, items);
  },

  getSettings(): UserSettings {
    return seedIfEmpty<UserSettings>(STORAGE_KEYS.SETTINGS, DEFAULT_SETTINGS);
  },

  saveSettings(settings: UserSettings): UserSettings {
    storage.set(STORAGE_KEYS.SETTINGS, settings);
    return settings;
  },

  resetAllData(): void {
    storage.clearAllGameGridData();
  },
};

