export type Genre =
  | 'Action'
  | 'RPG'
  | 'Adventure'
  | 'FPS'
  | 'Indie'
  | 'Strategy'
  | 'Simulation';

export type GameEdition = 'STANDARD' | 'DELUXE' | 'EARLY_ACCESS';

export interface SystemSpec {
  os: string;
  processor: string;
  memory: string;
  graphics: string;
  storage: string;
}

export interface SystemRequirements {
  minimum: SystemSpec;
  recommended: SystemSpec;
}

export interface Game {
  id: string;
  title: string;
  shortDescription: string;
  description: string;
  genre: Genre;
  publisher: string;
  developer: string;
  basePrice: number;
  discountPercentage: number;
  rating: number;
  reviewCount: number;
  releaseDate: string; // YYYY-MM-DD
  sizeGb: number;
  edition: GameEdition;
  // Edition-specific polymorphic fields matching Java backend
  includesDrmFreeCopy?: boolean;
  seasonPassIncluded?: boolean;
  soundtrackIncluded?: boolean;
  bundlePremium?: number;
  buildVersion?: string;
  earlySupporterDiscount?: number;
  // Media & Storefront metadata
  coverImage: string;
  bannerImage: string;
  screenshots: string[];
  tags: string[];
  popularityScore: number;
  featured?: boolean;
  trending?: boolean;
  systemRequirements: SystemRequirements;
}

export type UserRole = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: string;
  username: string;
  email: string;
  password: string;
  role: UserRole;
  avatarColor: string;
  avatarInitials: string;
  bio?: string;
  createdAt: string;
  // Customer fields
  walletBalance: number;
  ownedGameIds: string[];
  ownedPurchaseDates: Record<string, string>;
  wishlistGameIds: string[];
  // Admin fields
  department?: string;
}

export interface Coupon {
  code: string;
  discountPercentage: number;
  minOrderValue: number;
  active: boolean;
  description?: string;
}

export type PaymentMethodType = 'WALLET' | 'CREDIT_CARD' | 'UPI';

export interface PaymentDetails {
  method: PaymentMethodType;
  cardNumber?: string;
  cardHolder?: string;
  expiry?: string;
  upiId?: string;
}

export interface Order {
  orderId: string;
  customerId: string;
  customerUsername: string;
  gameIds: string[];
  gameTitles: string[];
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  finalTotal: number;
  paymentMethod: string;
  timestamp: string;
}

export interface Review {
  id: string;
  gameId: string;
  username: string;
  rating: number;
  comment: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: 'sale' | 'order' | 'promo' | 'system';
  timestamp: string;
  read: boolean;
  link?: string;
}

export interface UserSettings {
  saleAlerts: boolean;
  orderReceipts: boolean;
  compactCards: boolean;
  autoPlayHero: boolean;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info' | 'warning';
}

