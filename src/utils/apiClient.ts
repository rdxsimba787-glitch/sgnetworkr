import type {
  CountryMode,
  FaqItem,
  LeaderboardData,
  LeaderboardEntry,
  OrderItem,
  OrderStatus,
  PaymentMethodId,
  PlayerUser,
  PwaAppConfig,
  SiteSettings,
  StoreCategory,
  StoreOrder,
  StorePackage,
  ThemeMode,
} from '../types';

const STATIC_DB_KEY = 'drift_static_store_v1';
const STATIC_ADMIN_AUTH_KEY = 'drift_static_admin_auth_v1';
const REMOTE_API_KEY = 'drift_remote_api_url';

// Default SHA-256 hex digest for initial static-host admin login (no plaintext secret stored)
const DEFAULT_ADMIN_SHA256 = '240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9';

interface StaticPlayerRecord extends PlayerUser {
  mcUsernameLower: string;
  createdAt: string;
}

interface StaticDatabase {
  settings: SiteSettings;
  categories: StoreCategory[];
  packages: StorePackage[];
  users: StaticPlayerRecord[];
  orders: StoreOrder[];
  faq: FaqItem[];
  leaderboard: LeaderboardData;
}

interface StaticAdminAuth {
  salt: string;
  hash: string;
}

export type HostMode = 'unknown' | 'node' | 'static';

let detectedHostMode: HostMode = 'unknown';
let staticSeedCache: Partial<StaticDatabase> | null = null;
const activeStaticAdminTokens = new Set<string>();
const activeStaticPlayerTokens = new Map<string, StaticPlayerRecord>();

export function getHostMode(): HostMode {
  return detectedHostMode;
}

export function getRemoteApiUrl(): string {
  try {
    const saved = localStorage.getItem(REMOTE_API_KEY) || '';
    const envUrl = (import.meta.env.VITE_API_URL as string | undefined) || '';
    return (saved || envUrl).trim().replace(/\/+$/, '');
  } catch {
    return '';
  }
}

export function setRemoteApiUrl(url: string): void {
  try {
    const clean = url.trim().replace(/\/+$/, '');
    if (clean) {
      localStorage.setItem(REMOTE_API_KEY, clean);
    } else {
      localStorage.removeItem(REMOTE_API_KEY);
    }
    detectedHostMode = 'unknown';
  } catch {
    // ignore storage errors
  }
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

function createInitialStaticDb(): StaticDatabase {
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
        icon192Url: './pwa-192x192.png',
        icon512Url: './pwa-512x512.png',
        iconMaskableUrl: './pwa-maskable-512x512.png',
        appleIconUrl: './apple-touch-icon.png',
        version: 1,
        publishedAt: '',
      },
      payments: {
        bangladesh: {
          bkash: {
            enabled: true,
            number: '01700000000',
            accountType: 'Personal',
            instructions: 'Open your bKash app, select Send Money, enter the number above and send the exact amount. Copy your Transaction ID and upload a screenshot below.',
          },
          nagad: {
            enabled: true,
            number: '01800000000',
            accountType: 'Personal',
            instructions: 'Open your Nagad app, tap Send Money, enter the number above and send the exact amount. Paste your Transaction ID and upload proof below.',
          },
          rocket: {
            enabled: true,
            number: '01900000000',
            accountType: 'Personal',
            instructions: 'Open your Rocket app, choose Send Money, enter the Rocket number above and send the exact amount. Submit your Transaction ID and screenshot below.',
          },
        },
        india: {
          paypal: {
            enabled: true,
            email: 'payments@example.com',
            instructions: 'Log in to PayPal, send the exact equivalent to the PayPal email above, then paste your PayPal Transaction ID and upload your payment screenshot.',
          },
          upi: {
            enabled: true,
            upiId: 'driftstore@upi',
            instructions: 'Open GPay, PhonePe, Paytm, or any UPI app, pay the exact amount to the UPI ID above, then enter your 12-digit UTR / Transaction ID and upload the screenshot.',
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
        perks: ['Coloured name in chat', '2 extra /home slots', '/fly in the lobby', 'VIP role in Discord'],
        priceBdt: 499,
        priceInr: 449,
        amountBadge: '',
        badge: '',
        featured: false,
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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
        cornerLogoEnabled: false,
        cornerLogoUrl: '',
        cardBgEnabled: false,
        cardBgUrl: '',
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

async function loadOptionalStaticSnapshot(): Promise<Partial<StaticDatabase> | null> {
  if (staticSeedCache) return staticSeedCache;
  try {
    const base = (import.meta.env.BASE_URL || '/').replace(/\/+$/, '');
    const res = await fetch(`${base}/static-data.json`, {cache: 'no-store'});
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      staticSeedCache = (await res.json()) as Partial<StaticDatabase>;
      return staticSeedCache;
    }
  } catch {
    // ignore when static-data.json is absent
  }
  return null;
}

function readStaticDb(): StaticDatabase {
  const base = createInitialStaticDb();
  try {
    const raw = localStorage.getItem(STATIC_DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StaticDatabase>;
      return {
        settings: parsed.settings ? {...base.settings, ...parsed.settings} : base.settings,
        categories: Array.isArray(parsed.categories) ? parsed.categories : base.categories,
        packages: Array.isArray(parsed.packages) ? parsed.packages : base.packages,
        users: Array.isArray(parsed.users) ? parsed.users : [],
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
        faq: Array.isArray(parsed.faq) ? parsed.faq : base.faq,
        leaderboard: parsed.leaderboard || base.leaderboard,
      };
    }
  } catch {
    // ignore storage parse error
  }

  if (staticSeedCache) {
    return {
      settings: staticSeedCache.settings ? {...base.settings, ...staticSeedCache.settings} : base.settings,
      categories: Array.isArray(staticSeedCache.categories) ? staticSeedCache.categories : base.categories,
      packages: Array.isArray(staticSeedCache.packages) ? staticSeedCache.packages : base.packages,
      users: [],
      orders: [],
      faq: Array.isArray(staticSeedCache.faq) ? staticSeedCache.faq : base.faq,
      leaderboard: staticSeedCache.leaderboard || base.leaderboard,
    };
  }
  return base;
}

function writeStaticDb(db: StaticDatabase): void {
  try {
    localStorage.setItem(STATIC_DB_KEY, JSON.stringify(db));
  } catch {
    // ignore quota error
  }
}

function slugify(value: string): string {
  return (
    String(value || '')
      .toLowerCase()
      .trim()
      .replace(/\+/g, '-plus')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  );
}

async function sha256Hex(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(byteLen = 16): string {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function verifyStaticAdminPassword(password: string): Promise<boolean> {
  try {
    const raw = localStorage.getItem(STATIC_ADMIN_AUTH_KEY);
    if (raw) {
      const auth = JSON.parse(raw) as StaticAdminAuth;
      if (auth.salt && auth.hash) {
        const computed = await sha256Hex(`${auth.salt}:${password}`);
        return computed === auth.hash;
      }
    }
  } catch {
    // fallback to initial verifier
  }
  const computed = await sha256Hex(password);
  return computed === DEFAULT_ADMIN_SHA256;
}

async function updateStaticAdminPassword(newPassword: string): Promise<void> {
  const salt = randomHex(16);
  const hash = await sha256Hex(`${salt}:${newPassword}`);
  localStorage.setItem(STATIC_ADMIN_AUTH_KEY, JSON.stringify({salt, hash}));
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {'Content-Type': 'application/json'},
  });
}

function parseJsonBody(init?: RequestInit): Record<string, unknown> {
  if (!init?.body || typeof init.body !== 'string') return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function getAuthHeader(init?: RequestInit): string {
  const h = init?.headers;
  if (!h) return '';
  if (h instanceof Headers) return h.get('Authorization') || h.get('authorization') || '';
  if (Array.isArray(h)) {
    const found = h.find(([k]) => k.toLowerCase() === 'authorization');
    return found ? found[1] : '';
  }
  const rec = h as Record<string, string>;
  return rec.Authorization || rec.authorization || '';
}

function requireStaticAdmin(init?: RequestInit): boolean {
  const auth = getAuthHeader(init);
  if (!auth.startsWith('Bearer ')) return false;
  const token = auth.slice(7).trim();
  return activeStaticAdminTokens.has(token);
}

function requireStaticPlayer(init?: RequestInit): StaticPlayerRecord | null {
  const auth = getAuthHeader(init);
  if (!auth.startsWith('Bearer ')) return null;
  const token = auth.slice(7).trim();
  return activeStaticPlayerTokens.get(token) || null;
}

function sanitizeImage(url: string): string {
  const trimmed = String(url || '').trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('data:image/')) return trimmed;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('/') || trimmed.startsWith('./')) {
    return trimmed.slice(0, 400);
  }
  return '';
}

async function handleStaticApi(pathname: string, init?: RequestInit): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const body = parseJsonBody(init);

  if (pathname === '/api/bootstrap' && method === 'GET') {
    await loadOptionalStaticSnapshot();
    const db = readStaticDb();
    return jsonResponse({
      settings: db.settings,
      categories: db.categories.filter((c) => c.enabled).sort((a, b) => a.order - b.order),
      packages: [...db.packages].sort((a, b) => a.position - b.position),
      faq: db.faq,
      leaderboard: db.leaderboard,
    });
  }

  // Player Auth
  if (pathname === '/api/auth/signup' && method === 'POST') {
    const mcUsername = String(body.mcUsername || '').trim();
    const email = String(body.email || '').trim().slice(0, 120);
    if (!/^[a-zA-Z0-9_.]{3,16}$/.test(mcUsername)) {
      return jsonResponse({error: 'Enter a valid Minecraft username (3-16 chars)'}, 400);
    }
    const db = readStaticDb();
    const lower = mcUsername.toLowerCase();
    let user = db.users.find((u) => u.mcUsernameLower === lower);
    if (!user) {
      user = {
        id: `usr-${randomHex(6)}`,
        mcUsername,
        mcUsernameLower: lower,
        email,
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      writeStaticDb(db);
    }
    const token = `static-player-${randomHex(16)}`;
    activeStaticPlayerTokens.set(token, user);
    return jsonResponse({
      token,
      user: {id: user.id, mcUsername: user.mcUsername, email: user.email},
    });
  }

  if (pathname === '/api/auth/login' && method === 'POST') {
    const mcUsername = String(body.mcUsername || '').trim();
    if (!/^[a-zA-Z0-9_.]{3,16}$/.test(mcUsername)) {
      return jsonResponse({error: 'Enter a valid Minecraft username (3-16 chars)'}, 400);
    }
    const db = readStaticDb();
    const lower = mcUsername.toLowerCase();
    let user = db.users.find((u) => u.mcUsernameLower === lower);
    if (!user) {
      // Allow frictionless login in static mode or create player record cleanly
      user = {
        id: `usr-${randomHex(6)}`,
        mcUsername,
        mcUsernameLower: lower,
        email: '',
        createdAt: new Date().toISOString(),
      };
      db.users.push(user);
      writeStaticDb(db);
    }
    const token = `static-player-${randomHex(16)}`;
    activeStaticPlayerTokens.set(token, user);
    return jsonResponse({
      token,
      user: {id: user.id, mcUsername: user.mcUsername, email: user.email},
    });
  }

  // Player Orders
  if (pathname === '/api/orders' && method === 'POST') {
    const player = requireStaticPlayer(init);
    if (!player) return jsonResponse({error: 'Please sign in first'}, 401);

    const db = readStaticDb();
    const itemsIn = Array.isArray(body.items) ? (body.items as Array<{packageId?: string; qty?: number}>) : [];
    const paymentMethod = String(body.paymentMethod || '') as PaymentMethodId;
    const transactionId = String(body.transactionId || '').trim().slice(0, 80);
    const proofDataUrl = String(body.proofDataUrl || '');

    if (!itemsIn.length) return jsonResponse({error: 'Cart is empty'}, 400);
    if (!transactionId) return jsonResponse({error: 'Transaction ID is required'}, 400);
    if (!proofDataUrl.startsWith('data:image/')) {
      return jsonResponse({error: 'Payment proof screenshot is required'}, 400);
    }

    const country = db.settings.country;
    const currency: 'BDT' | 'INR' = country === 'Bangladesh' ? 'BDT' : 'INR';
    const orderItems: OrderItem[] = [];
    let totalAmount = 0;

    for (const entry of itemsIn) {
      const pkg = db.packages.find((p) => p.id === entry.packageId);
      if (!pkg) return jsonResponse({error: 'Selected package not found'}, 400);
      const qty = Math.max(1, Math.min(20, Math.floor(Number(entry.qty) || 1)));
      const unitPrice = currency === 'BDT' ? Number(pkg.priceBdt) : Number(pkg.priceInr);
      const cat = db.categories.find((c) => c.id === pkg.categoryId);
      orderItems.push({
        packageId: pkg.id,
        name: pkg.name,
        categoryId: pkg.categoryId,
        categoryName: cat?.name || pkg.categoryId,
        qty,
        unitPrice,
      });
      totalAmount += unitPrice * qty;
    }

    const order: StoreOrder = {
      id: `ORD-${Date.now().toString(36).toUpperCase()}-${randomHex(2).toUpperCase()}`,
      userId: player.id,
      mcUsername: player.mcUsername,
      items: orderItems,
      totalAmount,
      currency,
      country,
      paymentMethod,
      paymentDestination: '',
      transactionId,
      proofUrl: proofDataUrl,
      status: 'pending',
      adminNote: '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.orders.unshift(order);
    writeStaticDb(db);
    return jsonResponse({order}, 201);
  }

  if (pathname === '/api/orders/mine' && method === 'GET') {
    const player = requireStaticPlayer(init);
    if (!player) return jsonResponse({error: 'Unauthorized'}, 401);
    const db = readStaticDb();
    return jsonResponse({orders: db.orders.filter((o) => o.userId === player.id)});
  }

  // Admin Login
  if (pathname === '/api/admin/login' && method === 'POST') {
    const password = String(body.password || body.passcode || '');
    const ok = await verifyStaticAdminPassword(password);
    if (!ok) return jsonResponse({error: 'Incorrect password'}, 401);
    const token = `static-admin-${randomHex(16)}`;
    activeStaticAdminTokens.add(token);
    return jsonResponse({token});
  }

  if (pathname.startsWith('/api/admin/')) {
    if (!requireStaticAdmin(init)) {
      return jsonResponse({error: 'Admin authentication required'}, 401);
    }
    const db = readStaticDb();

    if (pathname === '/api/admin/state' && method === 'GET') {
      return jsonResponse({
        settings: db.settings,
        categories: [...db.categories].sort((a, b) => a.order - b.order),
        packages: [...db.packages].sort((a, b) => a.position - b.position),
        orders: db.orders,
        usersCount: db.users.length,
        leaderboard: db.leaderboard,
      });
    }

    if (pathname === '/api/admin/settings' && method === 'PUT') {
      const prev = db.settings;
      const theme = (['purple', 'red', 'blue', 'black', 'yellow', 'white', 'pink'] as ThemeMode[]).includes(
        body.theme as ThemeMode,
      )
        ? (body.theme as ThemeMode)
        : prev.theme;
      const country: CountryMode = body.country === 'India' ? 'India' : body.country === 'Bangladesh' ? 'Bangladesh' : prev.country;
      const logoDataUrl = typeof body.logoDataUrl === 'string' && body.logoDataUrl.startsWith('data:image/')
        ? body.logoDataUrl
        : undefined;
      const nextLogo = logoDataUrl ?? (typeof body.logoUrl === 'string' ? sanitizeImage(body.logoUrl) : prev.logoUrl);

      db.settings = {
        ...prev,
        serverName: String(body.serverName ?? prev.serverName).trim().slice(0, 60) || prev.serverName,
        footerYear: String(body.footerYear ?? prev.footerYear).trim().slice(0, 12) || '2026',
        tagline: String(body.tagline ?? prev.tagline).trim().slice(0, 200),
        footerText: String(body.footerText ?? prev.footerText).trim().slice(0, 200),
        logoUrl: nextLogo,
        theme,
        serverIp: String(body.serverIp ?? prev.serverIp).trim().slice(0, 120),
        serverId: String(body.serverId ?? prev.serverId).trim().slice(0, 60),
        serverEdition: body.serverEdition === 'bedrock' ? 'bedrock' : 'java',
        bedrockPort: Math.max(1, Math.min(65535, Number(body.bedrockPort ?? prev.bedrockPort) || 19132)),
        discordLink: String(body.discordLink ?? prev.discordLink).trim().slice(0, 240),
        country,
        payments: (body.payments as SiteSettings['payments']) || prev.payments,
      };
      writeStaticDb(db);
      return jsonResponse({settings: db.settings});
    }

    if (pathname === '/api/admin/categories' && method === 'POST') {
      const name = String(body.name || '').trim().slice(0, 50);
      if (!name) return jsonResponse({error: 'Category name is required'}, 400);
      const baseSlug = slugify(name);
      let slug = baseSlug;
      let suffix = 2;
      while (db.categories.some((c) => c.slug === slug || c.id === slug)) {
        slug = `${baseSlug}-${suffix++}`;
      }
      const category: StoreCategory = {
        id: slug,
        name,
        slug,
        description: String(body.description || '').trim().slice(0, 220),
        order: Number(body.order) || db.categories.length + 1,
        enabled: body.enabled !== false,
      };
      db.categories.push(category);
      writeStaticDb(db);
      return jsonResponse({category}, 201);
    }

    if (pathname.startsWith('/api/admin/categories/') && method === 'PUT') {
      const id = pathname.slice('/api/admin/categories/'.length);
      const cat = db.categories.find((c) => c.id === id);
      if (!cat) return jsonResponse({error: 'Category not found'}, 404);
      if (typeof body.name === 'string' && body.name.trim()) cat.name = body.name.trim().slice(0, 50);
      if (typeof body.description === 'string') cat.description = body.description.trim().slice(0, 220);
      if (body.order !== undefined) cat.order = Math.max(1, Number(body.order) || 1);
      if (body.enabled !== undefined) cat.enabled = Boolean(body.enabled);
      writeStaticDb(db);
      return jsonResponse({category: cat});
    }

    if (pathname.startsWith('/api/admin/categories/') && method === 'DELETE') {
      const id = pathname.slice('/api/admin/categories/'.length);
      db.categories = db.categories.filter((c) => c.id !== id);
      writeStaticDb(db);
      return jsonResponse({ok: true});
    }

    if (pathname === '/api/admin/packages' && method === 'POST') {
      const name = String(body.name || '').trim().slice(0, 60);
      if (!name) return jsonResponse({error: 'Package name is required'}, 400);
      const categoryId = String(body.categoryId || db.categories[0]?.id || 'ranks');
      const baseSlug = slugify(name);
      let slug = baseSlug;
      let suffix = 2;
      while (db.packages.some((p) => p.slug === slug)) {
        slug = `${baseSlug}-${suffix++}`;
      }
      const perksRaw = Array.isArray(body.perks) ? body.perks : String(body.perks || '').split('\n');
      const pkg: StorePackage = {
        id: `pkg-${randomHex(4)}`,
        categoryId,
        name,
        slug,
        tagline: String(body.tagline || '').trim().slice(0, 220),
        position: Math.max(1, Math.floor(Number(body.position) || 1)),
        color: /^#[0-9a-f]{3,6}$/i.test(String(body.color || '')) ? String(body.color) : '#ef4444',
        perks: perksRaw.map((s) => String(s || '').trim()).filter(Boolean),
        priceBdt: Math.max(0, Number(body.priceBdt) || 0),
        priceInr: Math.max(0, Number(body.priceInr) || 0),
        amountBadge: String(body.amountBadge || '').trim().slice(0, 12),
        badge: String(body.badge || '').trim().slice(0, 24),
        featured: Boolean(body.featured),
        cornerLogoEnabled: Boolean(body.cornerLogoEnabled),
        cornerLogoUrl: sanitizeImage(String(body.cornerLogoDataUrl || body.cornerLogoUrl || '')),
        cardBgEnabled: Boolean(body.cardBgEnabled),
        cardBgUrl: sanitizeImage(String(body.cardBgDataUrl || body.cardBgUrl || '')),
      };
      db.packages.push(pkg);
      writeStaticDb(db);
      return jsonResponse({package: pkg}, 201);
    }

    if (pathname.startsWith('/api/admin/packages/') && method === 'PUT') {
      const id = pathname.slice('/api/admin/packages/'.length);
      const pkg = db.packages.find((p) => p.id === id);
      if (!pkg) return jsonResponse({error: 'Package not found'}, 404);
      if (typeof body.name === 'string' && body.name.trim()) pkg.name = body.name.trim().slice(0, 60);
      if (typeof body.categoryId === 'string') pkg.categoryId = body.categoryId;
      if (typeof body.tagline === 'string') pkg.tagline = body.tagline.trim().slice(0, 220);
      if (body.position !== undefined) pkg.position = Math.max(1, Math.floor(Number(body.position) || 1));
      if (typeof body.color === 'string' && /^#[0-9a-f]{3,6}$/i.test(body.color.trim())) pkg.color = body.color.trim();
      if (body.perks !== undefined) {
        const perksRaw = Array.isArray(body.perks) ? body.perks : String(body.perks || '').split('\n');
        pkg.perks = perksRaw.map((s) => String(s || '').trim()).filter(Boolean);
      }
      if (body.priceBdt !== undefined) pkg.priceBdt = Math.max(0, Number(body.priceBdt) || 0);
      if (body.priceInr !== undefined) pkg.priceInr = Math.max(0, Number(body.priceInr) || 0);
      if (body.amountBadge !== undefined) pkg.amountBadge = String(body.amountBadge || '').trim().slice(0, 12);
      if (body.badge !== undefined) pkg.badge = String(body.badge || '').trim().slice(0, 24);
      if (body.featured !== undefined) pkg.featured = Boolean(body.featured);
      if (body.cornerLogoEnabled !== undefined) pkg.cornerLogoEnabled = Boolean(body.cornerLogoEnabled);
      if (body.cardBgEnabled !== undefined) pkg.cardBgEnabled = Boolean(body.cardBgEnabled);
      if (typeof body.cornerLogoDataUrl === 'string' && body.cornerLogoDataUrl.startsWith('data:image/')) {
        pkg.cornerLogoUrl = body.cornerLogoDataUrl;
      } else if (typeof body.cornerLogoUrl === 'string') {
        pkg.cornerLogoUrl = sanitizeImage(body.cornerLogoUrl);
      }
      if (typeof body.cardBgDataUrl === 'string' && body.cardBgDataUrl.startsWith('data:image/')) {
        pkg.cardBgUrl = body.cardBgDataUrl;
      } else if (typeof body.cardBgUrl === 'string') {
        pkg.cardBgUrl = sanitizeImage(body.cardBgUrl);
      }
      writeStaticDb(db);
      return jsonResponse({package: pkg});
    }

    if (pathname.startsWith('/api/admin/packages/') && method === 'DELETE') {
      const id = pathname.slice('/api/admin/packages/'.length);
      db.packages = db.packages.filter((p) => p.id !== id);
      writeStaticDb(db);
      return jsonResponse({ok: true});
    }

    if (pathname.startsWith('/api/admin/orders/') && method === 'PATCH') {
      const id = pathname.slice('/api/admin/orders/'.length);
      const order = db.orders.find((o) => o.id === id);
      if (!order) return jsonResponse({error: 'Order not found'}, 404);
      const status = String(body.status || '') as OrderStatus;
      if (status !== 'completed' && status !== 'rejected' && status !== 'pending') {
        return jsonResponse({error: 'Invalid status'}, 400);
      }
      order.status = status;
      if (typeof body.adminNote === 'string') order.adminNote = body.adminNote.trim().slice(0, 240);
      order.updatedAt = new Date().toISOString();
      writeStaticDb(db);
      return jsonResponse({order});
    }

    if (pathname === '/api/admin/leaderboard' && method === 'PUT') {
      const cleanBoard = (arr: unknown): LeaderboardEntry[] => {
        const list = Array.isArray(arr) ? arr : [];
        return Array.from({length: 10}, (_, i) => {
          const row = (list[i] || {}) as {playerName?: unknown; value?: unknown};
          return {
            rank: i + 1,
            playerName: String(row.playerName || '').trim().slice(0, 32),
            value: String(row.value || '').trim().slice(0, 32),
          };
        });
      };
      db.leaderboard = {
        updateNotice:
          String(body.updateNotice ?? db.leaderboard.updateNotice).trim().slice(0, 120) ||
          'সকাল ১২ টার পরে update হবে',
        balanceTop: cleanBoard(body.balanceTop),
        killTop: cleanBoard(body.killTop),
        deathTop: cleanBoard(body.deathTop),
        updatedAt: new Date().toISOString(),
      };
      writeStaticDb(db);
      return jsonResponse({leaderboard: db.leaderboard});
    }

    if (pathname === '/api/admin/app/publish' && method === 'POST') {
      const prevPwa = db.settings.pwa;
      const appName = String(body.appName ?? prevPwa.appName ?? db.settings.serverName).trim().slice(0, 50);
      if (!appName) return jsonResponse({error: 'App name is required'}, 400);
      const nextPwa: PwaAppConfig = {
        ...prevPwa,
        published: true,
        appName,
        appLogoUrl: sanitizeImage(String(body.logoDataUrl || body.appLogoUrl || prevPwa.appLogoUrl || '')),
        icon192Url: sanitizeImage(String(body.icon192DataUrl || prevPwa.icon192Url || './pwa-192x192.png')),
        icon512Url: sanitizeImage(String(body.icon512DataUrl || prevPwa.icon512Url || './pwa-512x512.png')),
        iconMaskableUrl: sanitizeImage(
          String(body.iconMaskableDataUrl || prevPwa.iconMaskableUrl || './pwa-maskable-512x512.png'),
        ),
        appleIconUrl: sanitizeImage(String(body.appleIconDataUrl || prevPwa.appleIconUrl || './apple-touch-icon.png')),
        version: prevPwa.published ? (prevPwa.version || 1) + 1 : Math.max(1, prevPwa.version || 1),
        publishedAt: new Date().toISOString(),
      };
      db.settings.pwa = nextPwa;
      writeStaticDb(db);
      return jsonResponse({pwa: nextPwa});
    }

    if (pathname === '/api/admin/app/unpublish' && method === 'POST') {
      db.settings.pwa = {...db.settings.pwa, published: false};
      writeStaticDb(db);
      return jsonResponse({pwa: db.settings.pwa});
    }

    if (pathname === '/api/admin/app/build-apk' && method === 'POST') {
      const rawName = String(body.appName || db.settings.pwa?.appName || db.settings.serverName || 'MyApp')
        .replace(/[^a-zA-Z0-9 _.-]/g, '')
        .trim()
        .slice(0, 40) || 'MyApp';
      const fileSlug = rawName.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'MyApp';
      return jsonResponse({
        ok: false,
        sdkAvailable: false,
        appName: rawName,
        apkFileName: `${fileSlug}.apk`,
        missingTools: ['Java JDK & Android SDK (Static Host)'],
        githubWorkflow: '.github/workflows/build-apk.yml',
        message:
          'Static hosts (like GitHub Pages) cannot run Gradle directly in the browser. Use GitHub Actions → Build Android APK with your chosen App Name to download a real installable APK.',
      });
    }

    if (pathname === '/api/admin/change-password' && method === 'POST') {
      const currentPassword = String(body.currentPassword || '');
      const newPassword = String(body.newPassword || '');
      if (newPassword.length < 6) {
        return jsonResponse({error: 'New password must be at least 6 characters'}, 400);
      }
      const valid = await verifyStaticAdminPassword(currentPassword);
      if (!valid) return jsonResponse({error: 'Current password is incorrect'}, 401);
      await updateStaticAdminPassword(newPassword);
      return jsonResponse({ok: true});
    }

    if (pathname === '/api/admin/project-zip' && method === 'GET') {
      return jsonResponse(
        {
          error:
            'Use the sg.zip package provided in your project root or download directly from your GitHub repository.',
        },
        400,
      );
    }
  }

  return jsonResponse({error: 'Endpoint not found'}, 404);
}

export async function smartApiFetch(path: string, init?: RequestInit): Promise<Response> {
  const remoteBase = getRemoteApiUrl();
  const targetUrl = remoteBase ? `${remoteBase}${path}` : path;

  if (detectedHostMode !== 'static' || remoteBase) {
    try {
      const res = await fetch(targetUrl, init);
      const ct = res.headers.get('content-type') || '';
      const isZipOrApk =
        ct.includes('application/zip') || ct.includes('application/vnd.android.package-archive');
      if (ct.includes('application/json') || isZipOrApk) {
        detectedHostMode = 'node';
        return res;
      }
      // Non-JSON response (such as GitHub Pages 404 HTML) -> switch to static engine
      detectedHostMode = 'static';
    } catch {
      detectedHostMode = 'static';
    }
  }

  return handleStaticApi(path, init);
}

export function exportStaticDataJson(): string {
  const db = readStaticDb();
  return JSON.stringify(
    {
      settings: db.settings,
      categories: db.categories,
      packages: db.packages,
      faq: db.faq,
      leaderboard: db.leaderboard,
    },
    null,
    2,
  );
}
