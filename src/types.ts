export type ThemeMode = 'purple' | 'red' | 'blue' | 'black' | 'yellow' | 'white' | 'pink';
export type ServerEdition = 'java' | 'bedrock';
export type CountryMode = 'Bangladesh' | 'India';
export type PaymentMethodId = 'bkash' | 'nagad' | 'rocket' | 'paypal' | 'upi';
export type OrderStatus = 'pending' | 'completed' | 'rejected';

export interface BdPaymentConfig {
  enabled: boolean;
  number: string;
  accountType: string;
  instructions: string;
}

export interface PaypalConfig {
  enabled: boolean;
  email: string;
  instructions: string;
}

export interface UpiConfig {
  enabled: boolean;
  upiId: string;
  instructions: string;
}

export interface PwaAppConfig {
  published: boolean;
  appName: string;
  appLogoUrl: string;
  icon192Url: string;
  icon512Url: string;
  iconMaskableUrl: string;
  appleIconUrl: string;
  version: number;
  publishedAt: string;
}

export interface SiteSettings {
  serverName: string;
  footerYear: string;
  tagline: string;
  footerText: string;
  logoUrl: string;
  theme: ThemeMode;
  serverIp: string;
  serverId: string;
  serverEdition: ServerEdition;
  bedrockPort: number;
  mcApiJava: string;
  mcApiBedrock: string;
  discordLink: string;
  country: CountryMode;
  pwa: PwaAppConfig;
  payments: {
    bangladesh: {
      bkash: BdPaymentConfig;
      nagad: BdPaymentConfig;
      rocket: BdPaymentConfig;
    };
    india: {
      paypal: PaypalConfig;
      upi: UpiConfig;
    };
  };
}

export interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  order: number;
  enabled: boolean;
}

export interface StorePackage {
  id: string;
  categoryId: string;
  name: string;
  slug: string;
  tagline: string;
  position: number;
  color: string;
  perks: string[];
  priceBdt: number;
  priceInr: number;
  amountBadge: string;
  badge: string;
  featured: boolean;
  cornerLogoEnabled: boolean;
  cornerLogoUrl: string;
  cardBgEnabled: boolean;
  cardBgUrl: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

export interface McStatus {
  online: boolean;
  playersOnline: number;
  playersMax: number;
  playersList: string[];
  motd: string[];
  icon: string;
  version: string;
  edition: ServerEdition;
  host: string;
  apiUrl: string;
  checkedAt?: string;
}

export interface DiscordStatus {
  ok: boolean;
  totalMembers: number;
  onlineMembers: number;
  guildName: string;
  inviteCode: string;
  checkedAt?: string;
}

export interface PlayerUser {
  id: string;
  mcUsername: string;
  email?: string;
}

export interface CartItem {
  packageId: string;
  qty: number;
}

export interface OrderItem {
  packageId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  qty: number;
  unitPrice: number;
}

export interface StoreOrder {
  id: string;
  userId: string;
  mcUsername: string;
  items: OrderItem[];
  totalAmount: number;
  currency: 'BDT' | 'INR';
  country: CountryMode;
  paymentMethod: PaymentMethodId;
  paymentDestination: string;
  transactionId: string;
  proofUrl: string;
  status: OrderStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  playerName: string;
  value: string;
}

export interface LeaderboardData {
  updateNotice: string;
  balanceTop: LeaderboardEntry[];
  killTop: LeaderboardEntry[];
  deathTop: LeaderboardEntry[];
  updatedAt?: string;
}
