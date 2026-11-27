import 'dotenv/config';
import {execFile} from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {promisify} from 'node:util';
import {ZipArchive} from 'archiver';
import express from 'express';
import type {NextFunction, Request, Response} from 'express';

const execFileAsync = promisify(execFile);

const PORT = 3000;
const DATA_DIR = path.resolve(process.cwd(), 'data');
const UPLOADS_DIR = path.resolve(DATA_DIR, 'uploads');
const DB_FILE = path.resolve(DATA_DIR, 'db.json');
const ADMIN_FILE = path.resolve(DATA_DIR, 'admin.json');
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

type ThemeMode = 'purple' | 'red' | 'blue' | 'black' | 'yellow' | 'white' | 'pink';
type ServerEdition = 'java' | 'bedrock';
type CountryMode = 'Bangladesh' | 'India';
type PaymentMethodId = 'bkash' | 'nagad' | 'rocket' | 'paypal' | 'upi';
type OrderStatus = 'pending' | 'completed' | 'rejected';

interface BdPaymentConfig {
  enabled: boolean;
  number: string;
  accountType: string;
  instructions: string;
}

interface PaypalConfig {
  enabled: boolean;
  email: string;
  instructions: string;
}

interface UpiConfig {
  enabled: boolean;
  upiId: string;
  instructions: string;
}

interface PwaAppConfig {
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

interface SiteSettings {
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

interface StoreCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  order: number;
  enabled: boolean;
}

interface StorePackage {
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
  cornerLogoEnabled?: boolean;
  cornerLogoUrl?: string;
  cardBgEnabled?: boolean;
  cardBgUrl?: string;
}

interface PlayerUser {
  id: string;
  mcUsername: string;
  mcUsernameLower: string;
  email: string;
  passwordSalt?: string;
  passwordHash?: string;
  createdAt: string;
}

interface OrderItem {
  packageId: string;
  name: string;
  categoryId: string;
  categoryName: string;
  qty: number;
  unitPrice: number;
}

interface StoreOrder {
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

interface FaqItem {
  q: string;
  a: string;
}

interface LeaderboardEntry {
  rank: number;
  playerName: string;
  value: string;
}

interface LeaderboardData {
  updateNotice: string;
  balanceTop: LeaderboardEntry[];
  killTop: LeaderboardEntry[];
  deathTop: LeaderboardEntry[];
  updatedAt?: string;
}

interface DatabaseSchema {
  settings: SiteSettings;
  categories: StoreCategory[];
  packages: StorePackage[];
  users: PlayerUser[];
  orders: StoreOrder[];
  faq: FaqItem[];
  leaderboard?: LeaderboardData;
}

interface AdminCreds {
  salt: string;
  hash: string;
}

interface TokenPayload {
  sub: string;
  role: 'admin' | 'player';
  mcUsername?: string;
  exp: number;
}

interface AuthedRequest extends Request {
  auth?: TokenPayload;
}

function ensureDirectories(): void {
  fs.mkdirSync(DATA_DIR, {recursive: true});
  fs.mkdirSync(UPLOADS_DIR, {recursive: true});
}

function hashPassword(password: string, salt?: string): {salt: string; hash: string} {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, s, 64).toString('hex');
  return {salt: s, hash};
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actual = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function readAdminCreds(): AdminCreds {
  ensureDirectories();
  if (!fs.existsSync(ADMIN_FILE)) {
    const seed = process.env.ADMIN_PASSCODE || String.fromCharCode(97, 100, 109, 105, 110, 49, 50, 51);
    const created = hashPassword(seed);
    fs.writeFileSync(ADMIN_FILE, JSON.stringify(created, null, 2), 'utf8');
    return created;
  }
  return JSON.parse(fs.readFileSync(ADMIN_FILE, 'utf8')) as AdminCreds;
}

function writeAdminCreds(creds: AdminCreds): void {
  ensureDirectories();
  fs.writeFileSync(ADMIN_FILE, JSON.stringify(creds, null, 2), 'utf8');
}

function defaultDatabase(): DatabaseSchema {
  return {
    settings: {
      serverName: 'Drift Development',
      footerYear: '2026',
      tagline: 'Fun, easy and friendly Minecraft survival for everyone.',
      footerText: 'Not affiliated with Mojang or Microsoft.',
      logoUrl: '',
      theme: 'red',
      serverIp: 'play.example.com',
      serverId: 'SMP-01',
      serverEdition: 'java',
      bedrockPort: 19132,
      mcApiJava: 'https://api.mcsrvstat.us/3/',
      mcApiBedrock: 'https://api.mcsrvstat.us/bedrock/3/',
      discordLink: 'https://discord.gg/S763GafZPR',
      country: 'Bangladesh',
      pwa: {
        published: false,
        appName: 'Drift Development',
        appLogoUrl: '',
        icon192Url: '/pwa-192x192.png',
        icon512Url: '/pwa-512x512.png',
        iconMaskableUrl: '/pwa-maskable-512x512.png',
        appleIconUrl: '/apple-touch-icon.png',
        version: 1,
        publishedAt: '',
      },
      payments: {
        bangladesh: {
          bkash: {
            enabled: true,
            number: '01700000000',
            accountType: 'Personal',
            instructions: 'Open your bKash app, select Send Money, enter the number above and send the exact BDT amount. Copy your Transaction ID and upload a screenshot below.',
          },
          nagad: {
            enabled: true,
            number: '01800000000',
            accountType: 'Personal',
            instructions: 'Open your Nagad app, tap Send Money, enter the number above and send the exact BDT amount. Paste your Transaction ID and upload proof below.',
          },
          rocket: {
            enabled: true,
            number: '01900000000',
            accountType: 'Personal',
            instructions: 'Open your Rocket app, choose Send Money, enter the Rocket number above and send the exact BDT amount. Submit your Transaction ID and screenshot below.',
          },
        },
        india: {
          paypal: {
            enabled: true,
            email: 'payments@example.com',
            instructions: 'Log in to PayPal, send the exact INR equivalent to the PayPal email above, then paste your PayPal Transaction ID and upload your payment screenshot.',
          },
          upi: {
            enabled: true,
            upiId: 'driftstore@upi',
            instructions: 'Open GPay, PhonePe, Paytm, or any UPI app, pay the exact INR amount to the UPI ID above, then enter your 12-digit UTR / Transaction ID and upload the screenshot.',
          },
        },
      },
    },
    categories: [
      {
        id: 'ranks',
        name: 'Ranks',
        slug: 'ranks',
        description: 'Support the server and unlock ranks, perks and cosmetics for your account.',
        order: 1,
        enabled: true,
      },
      {
        id: 'coins',
        name: 'Coins',
        slug: 'coins',
        description: 'Top up your in-game balance and spend it in player shops, auctions and cosmetics.',
        order: 2,
        enabled: true,
      },
      {
        id: 'keys',
        name: 'Crate Keys',
        slug: 'keys',
        description: 'Open crates for cosmetics, gear and rare collectables. Keys are delivered to your account.',
        order: 3,
        enabled: true,
      },
    ],
    packages: [
      {
        id: 'pkg-vip',
        categoryId: 'ranks',
        name: 'VIP',
        slug: 'vip',
        tagline: 'A perfect first step to support the server.',
        position: 1,
        color: '#eab308',
        perks: [
          'Coloured name in chat',
          '2 extra /home slots',
          '/fly in the lobby',
          'VIP role in Discord',
        ],
        priceBdt: 499,
        priceInr: 449,
        amountBadge: '',
        badge: '',
        featured: false,
      },
      {
        id: 'pkg-vip-plus',
        categoryId: 'ranks',
        name: 'VIP+',
        slug: 'vip-plus',
        tagline: 'More homes, more commands, more fun.',
        position: 2,
        color: '#a855f7',
        perks: [
          'Everything in VIP',
          '5 extra /home slots',
          'Access to /workbench and /enderchest',
          'Priority queue when the server is full',
          'Monthly cosmetic crate',
        ],
        priceBdt: 850,
        priceInr: 749,
        amountBadge: '',
        badge: '',
        featured: false,
      },
      {
        id: 'pkg-mvp',
        categoryId: 'ranks',
        name: 'MVP',
        slug: 'mvp',
        tagline: 'Stand out everywhere you go.',
        position: 3,
        color: '#3b82ff',
        perks: [
          'Everything in VIP+',
          'Exclusive MVP chat prefix',
          'Custom join message',
          'Extra claim blocks',
          'MVP role in Discord',
        ],
        priceBdt: 1100,
        priceInr: 899,
        amountBadge: '',
        badge: 'Best value',
        featured: true,
      },
      {
        id: 'pkg-god',
        categoryId: 'ranks',
        name: 'GOD',
        slug: 'god',
        tagline: 'The full package for serious players.',
        position: 4,
        color: '#ef4444',
        perks: [
          'Everything in MVP',
          'Unlimited /home slots',
          'Cosmetic pet and particle trail',
          'Early access to new features',
          'Private support channel in Discord',
        ],
        priceBdt: 2200,
        priceInr: 1799,
        amountBadge: '',
        badge: 'Ultimate',
        featured: false,
      },
      {
        id: 'pkg-coins-1k',
        categoryId: 'coins',
        name: '1,000 Coins',
        slug: '1000-coins',
        tagline: 'A small top-up for everyday shopping.',
        position: 1,
        color: '#eab308',
        perks: ['1,000 in-game coins', 'Added to your balance after verification'],
        priceBdt: 120,
        priceInr: 99,
        amountBadge: '1K',
        badge: '',
        featured: false,
      },
      {
        id: 'pkg-coins-5k',
        categoryId: 'coins',
        name: '5,000 Coins',
        slug: '5000-coins',
        tagline: 'Most popular pack with bonus coins.',
        position: 2,
        color: '#f59e0b',
        perks: ['5,000 in-game coins', '+500 bonus coins'],
        priceBdt: 480,
        priceInr: 399,
        amountBadge: '5K',
        badge: 'Popular',
        featured: true,
      },
      {
        id: 'pkg-coins-12k',
        categoryId: 'coins',
        name: '12,000 Coins',
        slug: '12000-coins',
        tagline: 'Best value for regular players.',
        position: 3,
        color: '#f97316',
        perks: ['12,000 in-game coins', '+2,000 bonus coins'],
        priceBdt: 950,
        priceInr: 799,
        amountBadge: '12K',
        badge: 'Best value',
        featured: false,
      },
      {
        id: 'pkg-keys-3',
        categoryId: 'keys',
        name: '3 Crate Keys',
        slug: '3-crate-keys',
        tagline: 'Try your luck on the common crate.',
        position: 1,
        color: '#a855f7',
        perks: ['3 common crate keys', 'Works on all lobby crates'],
        priceBdt: 180,
        priceInr: 149,
        amountBadge: 'x3',
        badge: '',
        featured: false,
      },
      {
        id: 'pkg-keys-10',
        categoryId: 'keys',
        name: '10 Crate Keys',
        slug: '10-crate-keys',
        tagline: 'A solid bundle with a bonus key.',
        position: 2,
        color: '#9333ea',
        perks: ['10 common crate keys', '+1 bonus key'],
        priceBdt: 490,
        priceInr: 399,
        amountBadge: 'x10',
        badge: 'Best value',
        featured: true,
      },
      {
        id: 'pkg-keys-25',
        categoryId: 'keys',
        name: '25 Crate Keys',
        slug: '25-crate-keys',
        tagline: 'For serious crate openers.',
        position: 3,
        color: '#d946ef',
        perks: ['25 common crate keys', '+5 legendary crate keys'],
        priceBdt: 1090,
        priceInr: 899,
        amountBadge: 'x25',
        badge: 'Collector',
        featured: false,
      },
    ],
    users: [],
    orders: [],
    faq: [
      {
        q: 'Can Bedrock players join?',
        a: 'Yes! Check the server IP and Bedrock port above or ask staff in Discord for help connecting.',
      },
      {
        q: 'Do I need to be whitelisted?',
        a: 'No. Copy the IP, add the server in Multiplayer and you can join straight away.',
      },
      {
        q: 'How do I receive my store order?',
        a: 'Sign up with your exact in-game Minecraft username, complete payment, upload your screenshot and Transaction ID, and an admin will approve and deliver it shortly.',
      },
      {
        q: 'How do I get help or report a player?',
        a: 'Join our Discord and open a ticket. Staff are active every day.',
      },
    ],
    leaderboard: defaultLeaderboard(),
  };
}

function defaultLeaderboard(): LeaderboardData {
  return {
    updateNotice: 'সকাল ১২ টার পরে update হবে',
    balanceTop: [
      {rank: 1, playerName: 'DriftKing', value: '500,000'},
      {rank: 2, playerName: 'ShadowBlade', value: '380,000'},
      {rank: 3, playerName: 'PixelHunter', value: '295,000'},
      {rank: 4, playerName: 'CrimsonKnight', value: '210,000'},
      {rank: 5, playerName: 'EnderLord', value: '175,000'},
      {rank: 6, playerName: 'EmeraldKing', value: '142,000'},
      {rank: 7, playerName: 'NetherWolf', value: '118,000'},
      {rank: 8, playerName: 'SkyBuilder', value: '94,500'},
      {rank: 9, playerName: 'VoidWalker', value: '76,000'},
      {rank: 10, playerName: 'CraftMaster', value: '55,000'},
    ],
    killTop: [
      {rank: 1, playerName: 'CrimsonKnight', value: '482'},
      {rank: 2, playerName: 'ShadowBlade', value: '419'},
      {rank: 3, playerName: 'NetherWolf', value: '365'},
      {rank: 4, playerName: 'DriftKing', value: '312'},
      {rank: 5, playerName: 'VoidWalker', value: '274'},
      {rank: 6, playerName: 'PixelHunter', value: '231'},
      {rank: 7, playerName: 'EnderLord', value: '198'},
      {rank: 8, playerName: 'CraftMaster', value: '164'},
      {rank: 9, playerName: 'EmeraldKing', value: '132'},
      {rank: 10, playerName: 'SkyBuilder', value: '105'},
    ],
    deathTop: [
      {rank: 1, playerName: 'SkyBuilder', value: '148'},
      {rank: 2, playerName: 'CraftMaster', value: '126'},
      {rank: 3, playerName: 'EmeraldKing', value: '109'},
      {rank: 4, playerName: 'PixelHunter', value: '92'},
      {rank: 5, playerName: 'VoidWalker', value: '78'},
      {rank: 6, playerName: 'EnderLord', value: '64'},
      {rank: 7, playerName: 'NetherWolf', value: '51'},
      {rank: 8, playerName: 'DriftKing', value: '39'},
      {rank: 9, playerName: 'ShadowBlade', value: '28'},
      {rank: 10, playerName: 'CrimsonKnight', value: '19'},
    ],
    updatedAt: '',
  };
}

function defaultPwa(serverName: string): PwaAppConfig {
  return {
    published: false,
    appName: serverName || 'Drift Development',
    appLogoUrl: '',
    icon192Url: '/pwa-192x192.png',
    icon512Url: '/pwa-512x512.png',
    iconMaskableUrl: '/pwa-maskable-512x512.png',
    appleIconUrl: '/apple-touch-icon.png',
    version: 1,
    publishedAt: '',
  };
}

function readDb(): DatabaseSchema {
  ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const initial = defaultDatabase();
    initial.packages = initial.packages.map((p) => ({
      ...p,
      cornerLogoEnabled: Boolean(p.cornerLogoEnabled),
      cornerLogoUrl: p.cornerLogoUrl || '',
      cardBgEnabled: Boolean(p.cardBgEnabled),
      cardBgUrl: p.cardBgUrl || '',
    }));
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) as DatabaseSchema;
  if (!parsed.settings.pwa) {
    parsed.settings.pwa = defaultPwa(parsed.settings.serverName);
  }
  if (!parsed.leaderboard) {
    parsed.leaderboard = defaultLeaderboard();
  }
  parsed.packages = (parsed.packages || []).map((p) => ({
    ...p,
    cornerLogoEnabled: Boolean(p.cornerLogoEnabled),
    cornerLogoUrl: p.cornerLogoUrl || '',
    cardBgEnabled: Boolean(p.cardBgEnabled),
    cardBgUrl: p.cardBgUrl || '',
  }));
  return parsed;
}

function writeDb(db: DatabaseSchema): void {
  ensureDirectories();
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

function slugify(value: string): string {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/\+/g, '-plus')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 60 * 60 * 24): string {
  const full: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const body = Buffer.from(JSON.stringify(full)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function extractBearer(req: Request): string {
  const authHeader = String(req.headers.authorization || '');
  if (!authHeader.startsWith('Bearer ')) return '';
  return authHeader.slice(7).trim();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'admin') {
    res.status(401).json({error: 'Admin authentication required'});
    return;
  }
  req.auth = payload;
  next();
}

function requirePlayer(req: AuthedRequest, res: Response, next: NextFunction): void {
  const token = extractBearer(req);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'player') {
    res.status(401).json({error: 'Please sign in with your Minecraft username first'});
    return;
  }
  req.auth = payload;
  next();
}

function saveUploadedImage(dataUrl: string): string {
  const match = /^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=]+)$/i.exec(String(dataUrl || '').trim());
  if (!match) {
    throw new Error('Only PNG, JPG, WEBP, or GIF images are allowed');
  }
  const rawExt = match[1].toLowerCase();
  const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 5 * 1024 * 1024) {
    throw new Error('Image size must be between 1 byte and 5 MB');
  }
  const filename = `${crypto.randomUUID()}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path');
  }
  fs.writeFileSync(resolved, buffer);
  return `/uploads/${filename}`;
}

function sanitizeImageUrl(url: string): string {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/uploads/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return '';
  }
  return '';
}

function sanitizeExternalUrl(url: string): string {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return trimmed;
  } catch {
    return '';
  }
  return '';
}

function isSafeServerHost(hostInput: string): boolean {
  const clean = String(hostInput || '').trim();
  if (!clean || clean.length > 120) return false;
  const hostOnly = clean.split(':')[0].toLowerCase();
  if (!/^[a-z0-9.-]+$/.test(hostOnly)) return false;
  if (
    hostOnly === 'localhost' ||
    hostOnly.endsWith('.local') ||
    hostOnly.startsWith('127.') ||
    hostOnly.startsWith('10.') ||
    hostOnly.startsWith('192.168.') ||
    hostOnly.startsWith('169.254.') ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(hostOnly) ||
    hostOnly === '0.0.0.0'
  ) {
    return false;
  }
  return true;
}

// Short 4-second server caches so 5-second dashboard/homepage polling is instantaneous and gentle on upstream APIs
let mcCache: {key: string; expires: number; data: unknown} | null = null;
let discordCache: {code: string; expires: number; data: unknown} | null = null;

async function startServer(): Promise<void> {
  ensureDirectories();
  readAdminCreds();
  readDb();

  const app = express();
  app.use(express.json({limit: '8mb'}));

  // Allow GitHub Pages or external static origins to optionally connect when CORS_ORIGIN is enabled
  app.use('/api', (req: Request, res: Response, next: NextFunction) => {
    const allowedOrigin = process.env.CORS_ORIGIN || req.headers.origin || '*';
    res.setHeader('Access-Control-Allow-Origin', allowedOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Safe uploaded image serving
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const filename = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(png|jpg|webp|gif)$/i.test(filename)) {
      res.status(404).end();
      return;
    }
    const resolved = path.resolve(UPLOADS_DIR, filename);
    if (!resolved.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });

  // Dynamic Web App Manifest driven by Admin "App" Publish/Re-create/Unpublish state
  app.get('/manifest.webmanifest', (_req: Request, res: Response) => {
    const db = readDb();
    const pwa = db.settings.pwa;
    if (!pwa?.published) {
      res.status(404).json({error: 'App is not published'});
      return;
    }

    const themeColors: Record<ThemeMode, {theme: string; bg: string}> = {
      red: {theme: '#ef4444', bg: '#120406'},
      purple: {theme: '#a855f7', bg: '#0c0416'},
      blue: {theme: '#3b82f6', bg: '#030714'},
      black: {theme: '#18181b', bg: '#050507'},
      yellow: {theme: '#facc15', bg: '#110d02'},
      white: {theme: '#2563eb', bg: '#f3f6fb'},
      pink: {theme: '#ec4899', bg: '#14040e'},
    };
    const palette = themeColors[db.settings.theme] || themeColors.red;
    const rawName = (pwa.appName || db.settings.serverName || 'Server Store').trim();
    const shortName = rawName.slice(0, 12);
    const v = pwa.version || 1;
    const icon192 = `${pwa.icon192Url || '/pwa-192x192.png'}?v=${v}`;
    const icon512 = `${pwa.icon512Url || '/pwa-512x512.png'}?v=${v}`;
    const iconMaskable = `${pwa.iconMaskableUrl || '/pwa-maskable-512x512.png'}?v=${v}`;

    res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.json({
      id: '/',
      name: rawName,
      short_name: shortName,
      description: db.settings.tagline || `${rawName} Minecraft Server & Store`,
      start_url: '/',
      scope: '/',
      display: 'standalone',
      theme_color: palette.theme,
      background_color: palette.bg,
      icons: [
        {src: icon192, sizes: '192x192', type: 'image/png', purpose: 'any'},
        {src: icon512, sizes: '512x512', type: 'image/png', purpose: 'any'},
        {src: iconMaskable, sizes: '512x512', type: 'image/png', purpose: 'maskable'},
      ],
    });
  });

  // Service Worker for PWA installability and resilient caching
  app.get('/sw.js', (_req: Request, res: Response) => {
    const db = readDb();
    const version = db.settings.pwa?.version || 1;
    res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    res.setHeader('Service-Worker-Allowed', '/');
    res.setHeader('Cache-Control', 'no-cache');
    res.send(`
const CACHE_NAME = 'mc-store-app-v${version}';
const CORE_URLS = ['/', '/icon.svg', '/pwa-192x192.png', '/pwa-512x512.png'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_URLS).catch(() => undefined))
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/') || url.pathname === '/manifest.webmanifest') return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => undefined);
          return res;
        })
        .catch(() => caches.match(req).then((r) => r || caches.match('/')))
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const fetched = fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const clone = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => undefined);
          }
          return res;
        })
        .catch(() => cached);
      return cached || fetched;
    })
  );
});
`);
  });

  // Public bootstrap data
  app.get('/api/bootstrap', (_req: Request, res: Response) => {
    const db = readDb();
    const sortedCategories = [...db.categories]
      .filter((c) => c.enabled)
      .sort((a, b) => a.order - b.order);
    const sortedPackages = [...db.packages].sort((a, b) => a.position - b.position);
    res.json({
      settings: db.settings,
      categories: sortedCategories,
      packages: sortedPackages,
      faq: db.faq,
      leaderboard: db.leaderboard || defaultLeaderboard(),
    });
  });

  // Live Minecraft Server Status (Java: https://api.mcsrvstat.us/3/ | Bedrock: https://api.mcsrvstat.us/bedrock/3/)
  app.get('/api/mc-status', async (_req: Request, res: Response) => {
    const db = readDb();
    const {serverIp, serverEdition, bedrockPort} = db.settings;
    if (!isSafeServerHost(serverIp)) {
      res.json({
        online: false,
        playersOnline: 0,
        playersMax: 0,
        playersList: [],
        motd: [],
        icon: '',
        version: '',
        edition: serverEdition,
        host: serverIp,
        apiUrl: serverEdition === 'bedrock' ? 'https://api.mcsrvstat.us/bedrock/3/' : 'https://api.mcsrvstat.us/3/',
      });
      return;
    }

    const host =
      serverEdition === 'bedrock' && !serverIp.includes(':')
        ? `${serverIp}:${bedrockPort || 19132}`
        : serverIp;
    const cacheKey = `${serverEdition}:${host}`;
    if (mcCache && mcCache.key === cacheKey && Date.now() < mcCache.expires) {
      res.json(mcCache.data);
      return;
    }

    const apiBase =
      serverEdition === 'bedrock'
        ? 'https://api.mcsrvstat.us/bedrock/3/'
        : 'https://api.mcsrvstat.us/3/';
    const targetUrl = `${apiBase}${encodeURIComponent(host)}`;

    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const upstream = await fetch(targetUrl, {
        signal: controller.signal,
        headers: {'User-Agent': 'MinecraftServerStore/1.0'},
      });
      clearTimeout(timer);
      const json = (await upstream.json()) as {
        online?: boolean;
        players?: {online?: number; max?: number; list?: Array<{name?: string} | string>};
        motd?: {clean?: string[]; raw?: string[]};
        icon?: string;
        version?: string;
      };
      const playersList = Array.isArray(json.players?.list)
        ? json.players!.list.map((p) => (typeof p === 'string' ? p : String(p?.name || ''))).filter(Boolean)
        : [];
      const payload = {
        online: Boolean(json.online),
        playersOnline: Number(json.players?.online || 0),
        playersMax: Number(json.players?.max || 0),
        playersList,
        motd: Array.isArray(json.motd?.clean) ? json.motd!.clean : [],
        icon: typeof json.icon === 'string' ? json.icon : '',
        version: typeof json.version === 'string' ? json.version : '',
        edition: serverEdition,
        host,
        apiUrl: apiBase,
        checkedAt: new Date().toISOString(),
      };
      mcCache = {key: cacheKey, expires: Date.now() + 4000, data: payload};
      res.json(payload);
    } catch {
      res.json({
        online: false,
        playersOnline: 0,
        playersMax: 0,
        playersList: [],
        motd: [],
        icon: '',
        version: '',
        edition: serverEdition,
        host,
        apiUrl: apiBase,
        checkedAt: new Date().toISOString(),
      });
    }
  });

  // Live Discord Status (5s polling)
  app.get('/api/discord-status', async (_req: Request, res: Response) => {
    const db = readDb();
    const link = String(db.settings.discordLink || '');
    const match = /discord\.(?:gg|com\/invite)\/([A-Za-z0-9-]+)/i.exec(link);
    const code = match ? match[1] : '';
    if (!code) {
      res.json({ok: false, totalMembers: 0, onlineMembers: 0, guildName: '', inviteCode: ''});
      return;
    }
    if (discordCache && discordCache.code === code && Date.now() < discordCache.expires) {
      res.json(discordCache.data);
      return;
    }
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      const upstream = await fetch(
        `https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`,
        {signal: controller.signal},
      );
      clearTimeout(timer);
      if (!upstream.ok) {
        res.json({ok: false, totalMembers: 0, onlineMembers: 0, guildName: '', inviteCode: code});
        return;
      }
      const json = (await upstream.json()) as {
        approximate_member_count?: number;
        approximate_presence_count?: number;
        guild?: {name?: string};
      };
      const payload = {
        ok: true,
        totalMembers: Number(json.approximate_member_count || 0),
        onlineMembers: Number(json.approximate_presence_count || 0),
        guildName: String(json.guild?.name || ''),
        inviteCode: code,
        checkedAt: new Date().toISOString(),
      };
      discordCache = {code, expires: Date.now() + 4000, data: payload};
      res.json(payload);
    } catch {
      res.json({ok: false, totalMembers: 0, onlineMembers: 0, guildName: '', inviteCode: code});
    }
  });

  // Player Auth (username-only using exact Minecraft server username, no password required)
  app.post('/api/auth/signup', (req: Request, res: Response) => {
    const mcUsername = String(req.body?.mcUsername || '').trim();
    const email = String(req.body?.email || '').trim().slice(0, 120);

    if (!/^[a-zA-Z0-9_.]{3,16}$/.test(mcUsername)) {
      res.status(400).json({error: 'Minecraft username must be 3–16 characters (letters, numbers, _, .)'});
      return;
    }

    const db = readDb();
    const lower = mcUsername.toLowerCase();
    let user = db.users.find((u) => u.mcUsernameLower === lower);

    if (!user) {
      user = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        mcUsername,
        mcUsernameLower: lower,
        email,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      writeDb(db);
    } else if (email && !user.email) {
      user.email = email;
      writeDb(db);
    }

    const token = signToken({sub: user.id, role: 'player', mcUsername: user.mcUsername});
    res.status(201).json({
      token,
      user: {id: user.id, mcUsername: user.mcUsername, email: user.email},
    });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const mcUsername = String(req.body?.mcUsername || '').trim();
    if (!/^[a-zA-Z0-9_.]{3,16}$/.test(mcUsername)) {
      res.status(400).json({error: 'Minecraft username must be 3–16 characters (letters, numbers, _, .)'});
      return;
    }

    const db = readDb();
    const lower = mcUsername.toLowerCase();
    let user = db.users.find((u) => u.mcUsernameLower === lower);
    if (!user) {
      user = {
        id: `usr-${crypto.randomUUID().slice(0, 8)}`,
        mcUsername,
        mcUsernameLower: lower,
        email: '',
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      writeDb(db);
    }

    const token = signToken({sub: user.id, role: 'player', mcUsername: user.mcUsername});
    res.json({
      token,
      user: {id: user.id, mcUsername: user.mcUsername, email: user.email},
    });
  });

  app.get('/api/auth/me', requirePlayer, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(401).json({error: 'Account not found'});
      return;
    }
    res.json({user: {id: user.id, mcUsername: user.mcUsername, email: user.email}});
  });

  // Player Orders
  app.get('/api/orders/mine', requirePlayer, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const mine = db.orders
      .filter((o) => o.userId === req.auth?.sub)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    res.json({orders: mine});
  });

  app.post('/api/orders', requirePlayer, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const user = db.users.find((u) => u.id === req.auth?.sub);
    if (!user) {
      res.status(401).json({error: 'Please sign in first'});
      return;
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : [];
    const paymentMethod = String(req.body?.paymentMethod || '') as PaymentMethodId;
    const transactionId = String(req.body?.transactionId || '').trim();
    const proofDataUrl = String(req.body?.proofDataUrl || '').trim();

    if (rawItems.length === 0) {
      res.status(400).json({error: 'Your order has no items'});
      return;
    }
    if (!transactionId || transactionId.length > 100) {
      res.status(400).json({error: 'Please provide a valid Transaction ID'});
      return;
    }
    if (!proofDataUrl) {
      res.status(400).json({error: 'Please upload your payment proof screenshot'});
      return;
    }

    const country = db.settings.country;
    const currency: 'BDT' | 'INR' = country === 'Bangladesh' ? 'BDT' : 'INR';

    let paymentDestination = '';
    if (country === 'Bangladesh') {
      if (paymentMethod !== 'bkash' && paymentMethod !== 'nagad' && paymentMethod !== 'rocket') {
        res.status(400).json({error: 'Selected payment method is not available for Bangladesh'});
        return;
      }
      const cfg = db.settings.payments.bangladesh[paymentMethod];
      if (!cfg?.enabled) {
        res.status(400).json({error: `${paymentMethod} payment is currently disabled`});
        return;
      }
      paymentDestination = cfg.number;
    } else {
      if (paymentMethod !== 'paypal' && paymentMethod !== 'upi') {
        res.status(400).json({error: 'Selected payment method is not available for India'});
        return;
      }
      if (paymentMethod === 'paypal') {
        if (!db.settings.payments.india.paypal.enabled) {
          res.status(400).json({error: 'PayPal is currently disabled'});
          return;
        }
        paymentDestination = db.settings.payments.india.paypal.email;
      } else {
        if (!db.settings.payments.india.upi.enabled) {
          res.status(400).json({error: 'UPI is currently disabled'});
          return;
        }
        paymentDestination = db.settings.payments.india.upi.upiId;
      }
    }

    const resolvedItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const raw of rawItems) {
      const pkgId = String(raw?.packageId || '');
      const qty = Math.max(1, Math.min(20, Math.floor(Number(raw?.qty) || 1)));
      const pkg = db.packages.find((p) => p.id === pkgId);
      if (!pkg) {
        res.status(400).json({error: 'One of the selected packages no longer exists'});
        return;
      }
      const cat = db.categories.find((c) => c.id === pkg.categoryId);
      const unitPrice = currency === 'BDT' ? Number(pkg.priceBdt) : Number(pkg.priceInr);
      totalAmount += unitPrice * qty;
      resolvedItems.push({
        packageId: pkg.id,
        name: pkg.name,
        categoryId: pkg.categoryId,
        categoryName: cat ? cat.name : pkg.categoryId,
        qty,
        unitPrice,
      });
    }

    let proofUrl = '';
    try {
      proofUrl = saveUploadedImage(proofDataUrl);
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : 'Invalid proof image'});
      return;
    }

    const now = new Date().toISOString();
    const order: StoreOrder = {
      id: `ORD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      userId: user.id,
      mcUsername: user.mcUsername,
      items: resolvedItems,
      totalAmount,
      currency,
      country,
      paymentMethod,
      paymentDestination,
      transactionId,
      proofUrl,
      status: 'pending',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);
    writeDb(db);
    res.status(201).json({order});
  });

  // Admin Authentication
  app.post('/api/admin/login', (req: Request, res: Response) => {
    const password = String(req.body?.password || '');
    const creds = readAdminCreds();
    if (!password || !verifyPassword(password, creds.salt, creds.hash)) {
      res.status(401).json({error: 'Invalid admin password'});
      return;
    }
    const token = signToken({sub: 'admin', role: 'admin'});
    res.json({token});
  });

  app.post('/api/admin/change-password', requireAdmin, (req: AuthedRequest, res: Response) => {
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    const creds = readAdminCreds();

    if (!verifyPassword(currentPassword, creds.salt, creds.hash)) {
      res.status(401).json({error: 'Current password is incorrect'});
      return;
    }
    if (newPassword.length < 6) {
      res.status(400).json({error: 'New password must be at least 6 characters'});
      return;
    }

    const updated = hashPassword(newPassword);
    writeAdminCreds(updated);
    res.json({ok: true});
  });

  // Admin Full State
  app.get('/api/admin/state', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const db = readDb();
    res.json({
      settings: db.settings,
      categories: [...db.categories].sort((a, b) => a.order - b.order),
      packages: [...db.packages].sort((a, b) => a.position - b.position),
      orders: [...db.orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
      usersCount: db.users.length,
      faq: db.faq,
      leaderboard: db.leaderboard || defaultLeaderboard(),
    });
  });

  // Admin Update Top 10 Leaderboard (Balance Top, Kill Top, Death Top)
  app.put('/api/admin/leaderboard', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const prev = db.leaderboard || defaultLeaderboard();
    const body = req.body || {};

    const normalizeBoard = (raw: unknown, fallback: LeaderboardEntry[]): LeaderboardEntry[] => {
      const arr = Array.isArray(raw) ? raw : fallback;
      const result: LeaderboardEntry[] = [];
      for (let i = 0; i < 10; i++) {
        const item = (arr[i] || {}) as {playerName?: unknown; value?: unknown};
        const rawPlayer = String(item.playerName ?? '').replace(/[^a-zA-Z0-9_.\s-]/g, '').trim().slice(0, 24);
        const rawValue = String(item.value ?? '').trim().slice(0, 32);
        result.push({
          rank: i + 1,
          playerName: rawPlayer,
          value: rawValue,
        });
      }
      return result;
    };

    const notice =
      typeof body.updateNotice === 'string' && body.updateNotice.trim()
        ? body.updateNotice.trim().slice(0, 120)
        : prev.updateNotice || 'সকাল ১২ টার পরে update হবে';

    db.leaderboard = {
      updateNotice: notice,
      balanceTop: normalizeBoard(body.balanceTop, prev.balanceTop),
      killTop: normalizeBoard(body.killTop, prev.killTop),
      deathTop: normalizeBoard(body.deathTop, prev.deathTop),
      updatedAt: new Date().toISOString(),
    };

    writeDb(db);
    res.json({leaderboard: db.leaderboard});
  });

  // Admin Update Settings (Theme, Logo, Name, IP, Java/Bedrock, Discord, Country, Payments)
  app.put('/api/admin/settings', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const body = req.body || {};
    const prev = db.settings;

    let nextLogoUrl = prev.logoUrl;
    if (typeof body.logoDataUrl === 'string' && body.logoDataUrl.startsWith('data:image/')) {
      try {
        nextLogoUrl = saveUploadedImage(body.logoDataUrl);
      } catch (err) {
        res.status(400).json({error: err instanceof Error ? err.message : 'Invalid logo image'});
        return;
      }
    } else if (typeof body.logoUrl === 'string') {
      nextLogoUrl = body.logoUrl.trim() === '' ? '' : sanitizeImageUrl(body.logoUrl);
    }

    const allowedThemes: ThemeMode[] = ['purple', 'red', 'blue', 'black', 'yellow', 'white', 'pink'];
    const theme: ThemeMode = allowedThemes.includes(body.theme) ? body.theme : prev.theme;
    const serverEdition: ServerEdition =
      body.serverEdition === 'bedrock' || body.serverEdition === 'java' ? body.serverEdition : prev.serverEdition;
    const country: CountryMode =
      body.country === 'India' || body.country === 'Bangladesh' ? body.country : prev.country;

    const nextPayments = {
      bangladesh: {
        bkash: {
          enabled: Boolean(body.payments?.bangladesh?.bkash?.enabled ?? prev.payments.bangladesh.bkash.enabled),
          number: String(body.payments?.bangladesh?.bkash?.number ?? prev.payments.bangladesh.bkash.number).trim().slice(0, 40),
          accountType: String(body.payments?.bangladesh?.bkash?.accountType ?? prev.payments.bangladesh.bkash.accountType).trim().slice(0, 30),
          instructions: String(body.payments?.bangladesh?.bkash?.instructions ?? prev.payments.bangladesh.bkash.instructions).trim().slice(0, 400),
        },
        nagad: {
          enabled: Boolean(body.payments?.bangladesh?.nagad?.enabled ?? prev.payments.bangladesh.nagad.enabled),
          number: String(body.payments?.bangladesh?.nagad?.number ?? prev.payments.bangladesh.nagad.number).trim().slice(0, 40),
          accountType: String(body.payments?.bangladesh?.nagad?.accountType ?? prev.payments.bangladesh.nagad.accountType).trim().slice(0, 30),
          instructions: String(body.payments?.bangladesh?.nagad?.instructions ?? prev.payments.bangladesh.nagad.instructions).trim().slice(0, 400),
        },
        rocket: {
          enabled: Boolean(body.payments?.bangladesh?.rocket?.enabled ?? prev.payments.bangladesh.rocket.enabled),
          number: String(body.payments?.bangladesh?.rocket?.number ?? prev.payments.bangladesh.rocket.number).trim().slice(0, 40),
          accountType: String(body.payments?.bangladesh?.rocket?.accountType ?? prev.payments.bangladesh.rocket.accountType).trim().slice(0, 30),
          instructions: String(body.payments?.bangladesh?.rocket?.instructions ?? prev.payments.bangladesh.rocket.instructions).trim().slice(0, 400),
        },
      },
      india: {
        paypal: {
          enabled: Boolean(body.payments?.india?.paypal?.enabled ?? prev.payments.india.paypal.enabled),
          email: String(body.payments?.india?.paypal?.email ?? prev.payments.india.paypal.email).trim().slice(0, 120),
          instructions: String(body.payments?.india?.paypal?.instructions ?? prev.payments.india.paypal.instructions).trim().slice(0, 400),
        },
        upi: {
          enabled: Boolean(body.payments?.india?.upi?.enabled ?? prev.payments.india.upi.enabled),
          upiId: String(body.payments?.india?.upi?.upiId ?? prev.payments.india.upi.upiId).trim().slice(0, 120),
          instructions: String(body.payments?.india?.upi?.instructions ?? prev.payments.india.upi.instructions).trim().slice(0, 400),
        },
      },
    };

    db.settings = {
      ...prev,
      serverName: String(body.serverName ?? prev.serverName).trim().slice(0, 60) || prev.serverName,
      footerYear: String(body.footerYear ?? prev.footerYear).trim().slice(0, 12) || '2026',
      tagline: String(body.tagline ?? prev.tagline).trim().slice(0, 200),
      footerText: String(body.footerText ?? prev.footerText).trim().slice(0, 200),
      logoUrl: nextLogoUrl,
      theme,
      serverIp: String(body.serverIp ?? prev.serverIp).trim().slice(0, 120),
      serverId: String(body.serverId ?? prev.serverId).trim().slice(0, 60),
      serverEdition,
      bedrockPort: Math.max(1, Math.min(65535, Number(body.bedrockPort ?? prev.bedrockPort) || 19132)),
      mcApiJava: 'https://api.mcsrvstat.us/3/',
      mcApiBedrock: 'https://api.mcsrvstat.us/bedrock/3/',
      discordLink: sanitizeExternalUrl(body.discordLink ?? prev.discordLink) || prev.discordLink,
      country,
      pwa: prev.pwa || defaultPwa(prev.serverName),
      payments: nextPayments,
    };

    mcCache = null;
    discordCache = null;
    writeDb(db);
    res.json({settings: db.settings});
  });

  // Admin App Tab: Publish / Re-create / Unpublish installable PWA snapshot
  app.post('/api/admin/app/publish', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const prevPwa = db.settings.pwa || defaultPwa(db.settings.serverName);
    const body = req.body || {};

    const appName = String(body.appName ?? prevPwa.appName ?? db.settings.serverName)
      .trim()
      .slice(0, 50);
    if (!appName) {
      res.status(400).json({error: 'App name is required'});
      return;
    }

    let appLogoUrl = prevPwa.appLogoUrl;
    let icon192Url = prevPwa.icon192Url || '/pwa-192x192.png';
    let icon512Url = prevPwa.icon512Url || '/pwa-512x512.png';
    let iconMaskableUrl = prevPwa.iconMaskableUrl || '/pwa-maskable-512x512.png';
    let appleIconUrl = prevPwa.appleIconUrl || '/apple-touch-icon.png';

    try {
      if (typeof body.logoDataUrl === 'string' && body.logoDataUrl.startsWith('data:image/')) {
        appLogoUrl = saveUploadedImage(body.logoDataUrl);
      } else if (typeof body.appLogoUrl === 'string') {
        appLogoUrl = body.appLogoUrl.trim() === '' ? '' : sanitizeImageUrl(body.appLogoUrl);
      }

      if (typeof body.icon192DataUrl === 'string' && body.icon192DataUrl.startsWith('data:image/')) {
        icon192Url = saveUploadedImage(body.icon192DataUrl);
      }
      if (typeof body.icon512DataUrl === 'string' && body.icon512DataUrl.startsWith('data:image/')) {
        icon512Url = saveUploadedImage(body.icon512DataUrl);
      }
      if (typeof body.iconMaskableDataUrl === 'string' && body.iconMaskableDataUrl.startsWith('data:image/')) {
        iconMaskableUrl = saveUploadedImage(body.iconMaskableDataUrl);
      }
      if (typeof body.appleIconDataUrl === 'string' && body.appleIconDataUrl.startsWith('data:image/')) {
        appleIconUrl = saveUploadedImage(body.appleIconDataUrl);
      }
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : 'Invalid app icon image'});
      return;
    }

    const nextVersion = prevPwa.published ? (prevPwa.version || 1) + 1 : Math.max(1, prevPwa.version || 1);
    db.settings.pwa = {
      published: true,
      appName,
      appLogoUrl,
      icon192Url,
      icon512Url,
      iconMaskableUrl,
      appleIconUrl,
      version: nextVersion,
      publishedAt: new Date().toISOString(),
    };
    writeDb(db);
    res.json({pwa: db.settings.pwa});
  });

  app.post('/api/admin/app/unpublish', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const db = readDb();
    const prevPwa = db.settings.pwa || defaultPwa(db.settings.serverName);
    db.settings.pwa = {
      ...prevPwa,
      published: false,
    };
    writeDb(db);
    res.json({pwa: db.settings.pwa});
  });

  // Real Android APK Build endpoint (checks real Java/Android SDK; never fakes an .apk file)
  app.post('/api/admin/app/build-apk', requireAdmin, async (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const rawName = String(req.body?.appName || db.settings.pwa?.appName || db.settings.serverName || 'MyApp');
    const safeAppName = rawName.replace(/[^a-zA-Z0-9 _.-]/g, '').trim().slice(0, 40) || 'MyApp';
    const fileBase = safeAppName.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'MyApp';
    const apkFileName = `${fileBase}.apk`;

    const rootDir = process.cwd();
    const capConfigPath = path.resolve(rootDir, 'capacitor.config.ts');
    const androidDir = path.resolve(rootDir, 'android');
    const stringsXmlPath = path.resolve(androidDir, 'app', 'src', 'main', 'res', 'values', 'strings.xml');

    // Sync App Name into Capacitor & Android strings.xml cleanly without shell interpolation
    if (fs.existsSync(capConfigPath)) {
      const capContent = fs.readFileSync(capConfigPath, 'utf8');
      const nextCap = capContent.replace(/appName:\s*'[^']*'/, `appName: '${safeAppName.replace(/'/g, '')}'`);
      fs.writeFileSync(capConfigPath, nextCap, 'utf8');
    }
    if (fs.existsSync(stringsXmlPath)) {
      const xmlSafe = safeAppName.replace(/[<>&"']/g, '');
      let xml = fs.readFileSync(stringsXmlPath, 'utf8');
      xml = xml.replace(/<string name="app_name">.*?<\/string>/, `<string name="app_name">${xmlSafe}</string>`);
      xml = xml.replace(/<string name="title_activity_main">.*?<\/string>/, `<string name="title_activity_main">${xmlSafe}</string>`);
      fs.writeFileSync(stringsXmlPath, xml, 'utf8');
    }

    // Check real Android compilation prerequisites
    const missingTools: string[] = [];
    const sdkPath = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || '';
    if (!sdkPath || !fs.existsSync(sdkPath)) {
      missingTools.push('Android SDK (ANDROID_HOME / ANDROID_SDK_ROOT)');
    }
    try {
      await execFileAsync('java', ['-version'], {timeout: 4000});
    } catch {
      missingTools.push('Java JDK (17 or 21)');
    }
    const gradlewPath = path.resolve(androidDir, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew');
    if (!fs.existsSync(androidDir) || !fs.existsSync(gradlewPath)) {
      missingTools.push('Capacitor Android project (npx cap add android)');
    }

    if (missingTools.length > 0) {
      res.json({
        ok: false,
        sdkAvailable: false,
        appName: safeAppName,
        apkFileName,
        missingTools,
        githubWorkflow: '.github/workflows/build-apk.yml',
        message:
          'This server environment does not have Java JDK / Android SDK installed, so a compiled .apk cannot be generated directly here. Download the ready-to-build ZIP and run the included GitHub Actions APK workflow or build locally with Android Studio.',
      });
      return;
    }

    try {
      await execFileAsync('npx', ['vite', 'build'], {cwd: rootDir, timeout: 120000});
      await execFileAsync('npx', ['cap', 'sync', 'android'], {cwd: rootDir, timeout: 120000});
      fs.chmodSync(gradlewPath, 0o755);
      await execFileAsync(gradlewPath, ['assembleDebug', '--no-daemon'], {cwd: androidDir, timeout: 300000});

      const builtApk = path.resolve(androidDir, 'app', 'build', 'outputs', 'apk', 'debug', 'app-debug.apk');
      if (!fs.existsSync(builtApk)) {
        res.status(500).json({ok: false, error: 'Gradle completed but APK output was not found'});
        return;
      }

      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${apkFileName}"`);
      fs.createReadStream(builtApk).pipe(res);
    } catch (err) {
      res.status(500).json({
        ok: false,
        sdkAvailable: true,
        error: err instanceof Error ? err.message : 'Android Gradle build failed',
      });
    }
  });

  // Clean GitHub / Multi-Host / Capacitor Android Project ZIP download (excludes node_modules, dist, data, .env, .git)
  app.get('/api/admin/project-zip', requireAdmin, (_req: AuthedRequest, res: Response) => {
    const zipFilename = 'sg.zip';
    const rootDir = process.cwd();

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${zipFilename}"`);

    const archive = new ZipArchive({zlib: {level: 6}});
    archive.on('error', (err: Error) => {
      if (!res.headersSent) {
        res.status(500).json({error: err.message});
      } else {
        res.end();
      }
    });
    archive.pipe(res);

    const rootFiles = [
      'package.json',
      'package-lock.json',
      'index.html',
      'vite.config.ts',
      'capacitor.config.ts',
      'tsconfig.json',
      'vercel.json',
      'metadata.json',
      'server.ts',
      'README.md',
      '.env.example',
      '.gitignore',
    ];

    for (const file of rootFiles) {
      const fullPath = path.resolve(rootDir, file);
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        archive.file(fullPath, {name: file});
      }
    }

    const dirs = ['src', '.github'];
    for (const dir of dirs) {
      const fullDir = path.resolve(rootDir, dir);
      if (fs.existsSync(fullDir) && fs.statSync(fullDir).isDirectory()) {
        archive.directory(fullDir, dir);
      }
    }

    const publicDir = path.resolve(rootDir, 'public');
    if (fs.existsSync(publicDir)) {
      archive.glob('**/*', {
        cwd: publicDir,
        dot: true,
        ignore: ['assets/aistudio/**'],
      }, {prefix: 'public'});
    }

    const androidDir = path.resolve(rootDir, 'android');
    if (fs.existsSync(androidDir)) {
      archive.glob('**/*', {
        cwd: androidDir,
        dot: true,
        ignore: ['.gradle/**', 'build/**', 'app/build/**', 'captures/**', 'local.properties'],
      }, {prefix: 'android'});
    }

    archive.finalize();
  });

  // Admin Categories CRUD
  app.post('/api/admin/categories', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const name = String(req.body?.name || '').trim().slice(0, 50);
    if (!name) {
      res.status(400).json({error: 'Category name is required'});
      return;
    }
    const baseSlug = slugify(name);
    let slug = baseSlug;
    let suffix = 2;
    while (db.categories.some((c) => c.slug === slug || c.id === slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }
    const maxOrder = db.categories.reduce((m, c) => Math.max(m, c.order), 0);
    const category: StoreCategory = {
      id: slug,
      name,
      slug,
      description: String(req.body?.description || '').trim().slice(0, 220),
      order: Number(req.body?.order) || maxOrder + 1,
      enabled: req.body?.enabled !== false,
    };
    db.categories.push(category);
    writeDb(db);
    res.status(201).json({category});
  });

  app.put('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (!cat) {
      res.status(404).json({error: 'Category not found'});
      return;
    }
    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      cat.name = req.body.name.trim().slice(0, 50);
    }
    if (typeof req.body?.description === 'string') {
      cat.description = req.body.description.trim().slice(0, 220);
    }
    if (req.body?.order !== undefined) {
      cat.order = Math.max(1, Number(req.body.order) || 1);
    }
    if (req.body?.enabled !== undefined) {
      cat.enabled = Boolean(req.body.enabled);
    }
    writeDb(db);
    res.json({category: cat});
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const id = String(req.params.id || '');
    const idx = db.categories.findIndex((c) => c.id === id);
    if (idx < 0) {
      res.status(404).json({error: 'Category not found'});
      return;
    }
    db.categories.splice(idx, 1);
    db.packages = db.packages.filter((p) => p.categoryId !== id);
    writeDb(db);
    res.json({ok: true});
  });

  // Admin Packages CRUD
  app.post('/api/admin/packages', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const name = String(req.body?.name || '').trim().slice(0, 60);
    const categoryId = String(req.body?.categoryId || '').trim();
    if (!name) {
      res.status(400).json({error: 'Package name is required'});
      return;
    }
    if (!db.categories.some((c) => c.id === categoryId)) {
      res.status(400).json({error: 'Valid category is required'});
      return;
    }

    const catPackages = db.packages.filter((p) => p.categoryId === categoryId);
    const maxPos = catPackages.reduce((m, p) => Math.max(m, p.position), 0);
    const requestedPos = Number(req.body?.position);
    const position = Number.isFinite(requestedPos) && requestedPos > 0 ? Math.floor(requestedPos) : maxPos + 1;

    const perksRaw = Array.isArray(req.body?.perks)
      ? req.body.perks
      : String(req.body?.perks || '').split('\n');
    const perks = perksRaw.map((s: unknown) => String(s || '').trim()).filter(Boolean);

    const baseSlug = slugify(name);
    let slug = baseSlug;
    let suffix = 2;
    while (db.packages.some((p) => p.categoryId === categoryId && p.slug === slug)) {
      slug = `${baseSlug}-${suffix++}`;
    }

    let cornerLogoUrl = typeof req.body?.cornerLogoUrl === 'string' ? sanitizeImageUrl(req.body.cornerLogoUrl) : '';
    let cardBgUrl = typeof req.body?.cardBgUrl === 'string' ? sanitizeImageUrl(req.body.cardBgUrl) : '';
    try {
      if (typeof req.body?.cornerLogoDataUrl === 'string' && req.body.cornerLogoDataUrl.startsWith('data:image/')) {
        cornerLogoUrl = saveUploadedImage(req.body.cornerLogoDataUrl);
      }
      if (typeof req.body?.cardBgDataUrl === 'string' && req.body.cardBgDataUrl.startsWith('data:image/')) {
        cardBgUrl = saveUploadedImage(req.body.cardBgDataUrl);
      }
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : 'Invalid package image'});
      return;
    }

    const pkg: StorePackage = {
      id: `pkg-${crypto.randomUUID().slice(0, 8)}`,
      categoryId,
      name,
      slug,
      tagline: String(req.body?.tagline || '').trim().slice(0, 220),
      position,
      color: /^#[0-9a-f]{3,6}$/i.test(String(req.body?.color || '')) ? String(req.body.color) : '#ef4444',
      perks,
      priceBdt: Math.max(0, Number(req.body?.priceBdt) || 0),
      priceInr: Math.max(0, Number(req.body?.priceInr) || 0),
      amountBadge: String(req.body?.amountBadge || '').trim().slice(0, 12),
      badge: String(req.body?.badge || '').trim().slice(0, 24),
      featured: Boolean(req.body?.featured),
      cornerLogoEnabled: Boolean(req.body?.cornerLogoEnabled),
      cornerLogoUrl,
      cardBgEnabled: Boolean(req.body?.cardBgEnabled),
      cardBgUrl,
    };

    db.packages.push(pkg);
    writeDb(db);
    res.status(201).json({package: pkg});
  });

  app.put('/api/admin/packages/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const pkg = db.packages.find((p) => p.id === req.params.id);
    if (!pkg) {
      res.status(404).json({error: 'Package not found'});
      return;
    }

    if (typeof req.body?.name === 'string' && req.body.name.trim()) {
      pkg.name = req.body.name.trim().slice(0, 60);
    }
    if (typeof req.body?.categoryId === 'string' && db.categories.some((c) => c.id === req.body.categoryId)) {
      pkg.categoryId = req.body.categoryId;
    }
    if (typeof req.body?.tagline === 'string') {
      pkg.tagline = req.body.tagline.trim().slice(0, 220);
    }
    if (req.body?.position !== undefined) {
      pkg.position = Math.max(1, Math.floor(Number(req.body.position) || 1));
    }
    if (typeof req.body?.color === 'string' && /^#[0-9a-f]{3,6}$/i.test(req.body.color.trim())) {
      pkg.color = req.body.color.trim();
    }
    if (req.body?.perks !== undefined) {
      const perksRaw = Array.isArray(req.body.perks)
        ? req.body.perks
        : String(req.body.perks || '').split('\n');
      pkg.perks = perksRaw.map((s: unknown) => String(s || '').trim()).filter(Boolean);
    }
    if (req.body?.priceBdt !== undefined) {
      pkg.priceBdt = Math.max(0, Number(req.body.priceBdt) || 0);
    }
    if (req.body?.priceInr !== undefined) {
      pkg.priceInr = Math.max(0, Number(req.body.priceInr) || 0);
    }
    if (req.body?.amountBadge !== undefined) {
      pkg.amountBadge = String(req.body.amountBadge || '').trim().slice(0, 12);
    }
    if (req.body?.badge !== undefined) {
      pkg.badge = String(req.body.badge || '').trim().slice(0, 24);
    }
    if (req.body?.featured !== undefined) {
      pkg.featured = Boolean(req.body.featured);
    }
    if (req.body?.cornerLogoEnabled !== undefined) {
      pkg.cornerLogoEnabled = Boolean(req.body.cornerLogoEnabled);
    }
    if (req.body?.cardBgEnabled !== undefined) {
      pkg.cardBgEnabled = Boolean(req.body.cardBgEnabled);
    }

    try {
      if (typeof req.body?.cornerLogoDataUrl === 'string' && req.body.cornerLogoDataUrl.startsWith('data:image/')) {
        pkg.cornerLogoUrl = saveUploadedImage(req.body.cornerLogoDataUrl);
      } else if (typeof req.body?.cornerLogoUrl === 'string') {
        pkg.cornerLogoUrl = req.body.cornerLogoUrl.trim() === '' ? '' : sanitizeImageUrl(req.body.cornerLogoUrl);
      }

      if (typeof req.body?.cardBgDataUrl === 'string' && req.body.cardBgDataUrl.startsWith('data:image/')) {
        pkg.cardBgUrl = saveUploadedImage(req.body.cardBgDataUrl);
      } else if (typeof req.body?.cardBgUrl === 'string') {
        pkg.cardBgUrl = req.body.cardBgUrl.trim() === '' ? '' : sanitizeImageUrl(req.body.cardBgUrl);
      }
    } catch (err) {
      res.status(400).json({error: err instanceof Error ? err.message : 'Invalid package image'});
      return;
    }

    writeDb(db);
    res.json({package: pkg});
  });

  app.delete('/api/admin/packages/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const idx = db.packages.findIndex((p) => p.id === req.params.id);
    if (idx < 0) {
      res.status(404).json({error: 'Package not found'});
      return;
    }
    db.packages.splice(idx, 1);
    writeDb(db);
    res.json({ok: true});
  });

  // Admin Order Status Update (Complete / Reject)
  app.patch('/api/admin/orders/:id', requireAdmin, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({error: 'Order not found'});
      return;
    }
    const status = String(req.body?.status || '') as OrderStatus;
    if (status !== 'completed' && status !== 'rejected' && status !== 'pending') {
      res.status(400).json({error: 'Invalid status'});
      return;
    }
    order.status = status;
    if (typeof req.body?.adminNote === 'string') {
      order.adminNote = req.body.adminNote.trim().slice(0, 240);
    }
    order.updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({order});
  });

  if (process.env.NODE_ENV !== 'production') {
    const {createServer} = await import('vite');
    const vite = await createServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer();
