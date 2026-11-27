import {useCallback, useEffect, useRef, useState} from 'react';
import {AmbientLights} from './components/AmbientLights';
import {CartDrawer} from './components/CartDrawer';
import {Footer} from './components/Footer';
import {Navbar} from './components/Navbar';
import {PlayerAuthModal} from './components/PlayerAuthModal';
import {OfflineIndicator} from './components/PwaInstallSection';
import {AdminPage} from './pages/AdminPage';
import {CheckoutPage} from './pages/CheckoutPage';
import {HomePage} from './pages/HomePage';
import {LeaderboardPage} from './pages/LeaderboardPage';
import {OrdersPage} from './pages/OrdersPage';
import {StorePage} from './pages/StorePage';
import {getHostMode, smartApiFetch} from './utils/apiClient';
import type {
  CartItem,
  DiscordStatus,
  FaqItem,
  LeaderboardData,
  McStatus,
  PlayerUser,
  SiteSettings,
  StoreCategory,
  StorePackage,
  ThemeMode,
} from './types';

const RAW_BASE = import.meta.env.BASE_URL || '/';
const BASE_PREFIX = RAW_BASE === '/' ? '' : RAW_BASE.replace(/\/+$/, '');

const EMPTY_LEADERBOARD: LeaderboardData = {
  updateNotice: 'সকাল ১২ টার পরে update হবে',
  balanceTop: [],
  killTop: [],
  deathTop: [],
};

const FALLBACK_SETTINGS: SiteSettings = {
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
      bkash: {enabled: false, number: '', accountType: 'Personal', instructions: ''},
      nagad: {enabled: false, number: '', accountType: 'Personal', instructions: ''},
      rocket: {enabled: false, number: '', accountType: 'Personal', instructions: ''},
    },
    india: {
      paypal: {enabled: false, email: '', instructions: ''},
      upi: {enabled: false, upiId: '', instructions: ''},
    },
  },
};

function stripBase(pathname: string): string {
  const clean = pathname || '/';
  if (BASE_PREFIX && (clean === BASE_PREFIX || clean.startsWith(`${BASE_PREFIX}/`))) {
    return clean.slice(BASE_PREFIX.length) || '/';
  }
  return clean;
}

function withBase(route: string): string {
  const target = route.startsWith('/') ? route : `/${route}`;
  return `${BASE_PREFIX}${target}` || '/';
}

async function fetchDirectMcStatus(settings: SiteSettings): Promise<McStatus | null> {
  try {
    const edition = settings.serverEdition;
    const host =
      edition === 'bedrock' && !settings.serverIp.includes(':')
        ? `${settings.serverIp}:${settings.bedrockPort || 19132}`
        : settings.serverIp;
    const apiBase =
      edition === 'bedrock' ? 'https://api.mcsrvstat.us/bedrock/3/' : 'https://api.mcsrvstat.us/3/';
    const res = await fetch(`${apiBase}${encodeURIComponent(host)}`);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      online?: boolean;
      players?: {online?: number; max?: number; list?: Array<{name?: string} | string>};
      motd?: {clean?: string[]};
      icon?: string;
      version?: string;
    };
    const playersList = Array.isArray(json.players?.list)
      ? json.players!.list.map((p) => (typeof p === 'string' ? p : String(p?.name || ''))).filter(Boolean)
      : [];
    return {
      online: Boolean(json.online),
      playersOnline: Number(json.players?.online || 0),
      playersMax: Number(json.players?.max || 0),
      playersList,
      motd: Array.isArray(json.motd?.clean) ? json.motd!.clean : [],
      icon: typeof json.icon === 'string' ? json.icon : '',
      version: typeof json.version === 'string' ? json.version : '',
      edition,
      host,
      apiUrl: apiBase,
    };
  } catch {
    return null;
  }
}

async function fetchDirectDiscordStatus(discordLink: string): Promise<DiscordStatus | null> {
  const match = /discord\.(?:gg|com\/invite)\/([A-Za-z0-9-]+)/i.exec(discordLink || '');
  const code = match ? match[1] : '';
  if (!code) return null;
  try {
    const res = await fetch(`https://discord.com/api/v10/invites/${encodeURIComponent(code)}?with_counts=true`);
    if (!res.ok) return null;
    const json = (await res.json()) as {
      approximate_member_count?: number;
      approximate_presence_count?: number;
      guild?: {name?: string};
    };
    return {
      ok: true,
      totalMembers: Number(json.approximate_member_count || 0),
      onlineMembers: Number(json.approximate_presence_count || 0),
      guildName: String(json.guild?.name || ''),
      inviteCode: code,
    };
  } catch {
    return null;
  }
}

export default function App() {
  const [path, setPath] = useState<string>(() => stripBase(window.location.pathname));
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [packages, setPackages] = useState<StorePackage[]>([]);
  const [faq, setFaq] = useState<FaqItem[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardData>(EMPTY_LEADERBOARD);
  const [mcStatus, setMcStatus] = useState<McStatus | null>(null);
  const [discordStatus, setDiscordStatus] = useState<DiscordStatus | null>(null);

  const settingsRef = useRef<SiteSettings>(FALLBACK_SETTINGS);

  // Player session kept in memory; cart kept in state
  const [playerToken, setPlayerToken] = useState('');
  const [user, setUser] = useState<PlayerUser | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState('');

  const notify = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(''), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const navigate = useCallback((to: string) => {
    const clean = to.startsWith('/') ? to : `/${to}`;
    const fullUrl = withBase(clean);
    if (window.location.pathname !== fullUrl) {
      window.history.pushState({}, '', fullUrl);
    }
    setPath(clean);
    window.scrollTo({top: 0, behavior: 'smooth'});
  }, []);

  useEffect(() => {
    const onPop = () => setPath(stripBase(window.location.pathname));
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const applyStaticFallback = useCallback(() => {
    setSettings((prev) => {
      if (prev) return prev;
      settingsRef.current = FALLBACK_SETTINGS;
      return FALLBACK_SETTINGS;
    });
  }, []);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await smartApiFetch('/api/bootstrap', {cache: 'no-store'});
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        applyStaticFallback();
        return;
      }
      const data = (await res.json()) as {
        settings: SiteSettings;
        categories: StoreCategory[];
        packages: StorePackage[];
        faq: FaqItem[];
        leaderboard?: LeaderboardData;
      };
      settingsRef.current = data.settings;
      setSettings(data.settings);
      setCategories(data.categories);
      setPackages(data.packages);
      setFaq(data.faq);
      if (data.leaderboard) {
        setLeaderboard(data.leaderboard);
      }
    } catch {
      applyStaticFallback();
    }
  }, [applyStaticFallback]);

  const fetchLiveStats = useCallback(async () => {
    try {
      const useDirect = getHostMode() === 'static';
      const [mcRes, dcRes] = useDirect
        ? [null, null]
        : await Promise.all([
            smartApiFetch('/api/mc-status', {cache: 'no-store'}),
            smartApiFetch('/api/discord-status', {cache: 'no-store'}),
          ]);
      const mcJsonOk = Boolean(mcRes && mcRes.ok && (mcRes.headers.get('content-type') || '').includes('application/json'));
      const dcJsonOk = Boolean(dcRes && dcRes.ok && (dcRes.headers.get('content-type') || '').includes('application/json'));

      if (mcJsonOk && mcRes) {
        setMcStatus((await mcRes.json()) as McStatus);
      } else {
        const directMc = await fetchDirectMcStatus(settingsRef.current);
        if (directMc) setMcStatus(directMc);
      }

      if (dcJsonOk && dcRes) {
        setDiscordStatus((await dcRes.json()) as DiscordStatus);
      } else {
        const directDc = await fetchDirectDiscordStatus(settingsRef.current.discordLink);
        if (directDc) setDiscordStatus(directDc);
      }
    } catch {
      const [directMc, directDc] = await Promise.all([
        fetchDirectMcStatus(settingsRef.current),
        fetchDirectDiscordStatus(settingsRef.current.discordLink),
      ]);
      if (directMc) setMcStatus(directMc);
      if (directDc) setDiscordStatus(directDc);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
    fetchLiveStats();
    const timer = setInterval(fetchLiveStats, 5000);
    return () => clearInterval(timer);
  }, [fetchBootstrap, fetchLiveStats]);

  // Apply global theme (all 7 themes), title, and favicon everywhere
  useEffect(() => {
    if (!settings) return;
    const theme = settings.theme || 'red';
    document.documentElement.setAttribute('data-theme', theme);
    document.title = `${settings.serverName} – Minecraft Server & Store`;

    const themeColorMap: Record<ThemeMode, string> = {
      red: '#ef4444',
      purple: '#a855f7',
      blue: '#3b82f6',
      black: '#09090b',
      yellow: '#facc15',
      white: '#2563eb',
      pink: '#ec4899',
    };
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', themeColorMap[theme] || '#ef4444');

    const favicon = document.getElementById('favicon') as HTMLLinkElement | null;
    const iconHref = settings.logoUrl || mcStatus?.icon || '';
    if (favicon && iconHref) {
      favicon.href = iconHref;
    }
  }, [settings, mcStatus]);

  function copyText(value: string, label: string) {
    if (!value) return;
    navigator.clipboard
      ?.writeText(value)
      .then(() => notify(`${label} copied`))
      .catch(() => notify(`Could not copy ${label}`));
  }

  function handleAddToCart(packageId: string) {
    const pkg = packages.find((p) => p.id === packageId);
    setCart((prev) => {
      const existing = prev.find((i) => i.packageId === packageId);
      if (existing) {
        return prev.map((i) => (i.packageId === packageId ? {...i, qty: Math.min(20, i.qty + 1)} : i));
      }
      return [...prev, {packageId, qty: 1}];
    });
    notify(`${pkg?.name || 'Item'} added to cart`);
  }

  function handleBuyNow(packageId: string) {
    setCart([{packageId, qty: 1}]);
    if (!user) {
      setAuthModalOpen(true);
    }
    navigate('/checkout');
  }

  if (!settings) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#120406] text-white/70 font-ui text-sm">
        Loading server store...
      </div>
    );
  }

  const normalizedPath = path.replace(/\/+$/, '') || '/';
  const storeSegments = normalizedPath.startsWith('/store')
    ? normalizedPath.slice('/store'.length).split('/').filter(Boolean)
    : [];
  const totalCartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <div className="min-h-screen flex flex-col relative text-theme">
      <AmbientLights />

      <Navbar
        settings={settings}
        mcStatus={mcStatus}
        categories={categories}
        currentPath={normalizedPath}
        navigate={navigate}
        user={user}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogoutPlayer={() => {
          setPlayerToken('');
          setUser(null);
          notify('Signed out');
        }}
        cartCount={totalCartCount}
        onOpenCart={() => setCartOpen(true)}
        onCopyIp={() => copyText(settings.serverIp, 'Server IP')}
      />

      <div className="flex-1">
        {normalizedPath === '/admin' ? (
          <AdminPage
            onRefreshBootstrap={fetchBootstrap}
            mcStatus={mcStatus}
            discordStatus={discordStatus}
            onRefreshLive={fetchLiveStats}
            onNotify={notify}
          />
        ) : normalizedPath === '/leaderboard' ? (
          <LeaderboardPage serverName={settings.serverName} leaderboard={leaderboard} />
        ) : normalizedPath === '/checkout' ? (
          <CheckoutPage
            settings={settings}
            categories={categories}
            packages={packages}
            cart={cart}
            user={user}
            playerToken={playerToken}
            onOpenAuth={() => setAuthModalOpen(true)}
            onClearCart={() => setCart([])}
            onCopyText={copyText}
            navigate={navigate}
          />
        ) : normalizedPath === '/orders' ? (
          <OrdersPage
            user={user}
            playerToken={playerToken}
            onOpenAuth={() => setAuthModalOpen(true)}
            navigate={navigate}
          />
        ) : normalizedPath === '/store' || normalizedPath.startsWith('/store/') ? (
          <StorePage
            settings={settings}
            categories={categories}
            packages={packages}
            categorySlug={storeSegments[0]}
            packageSlug={storeSegments[1]}
            navigate={navigate}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
          />
        ) : (
          <HomePage
            settings={settings}
            categories={categories}
            packages={packages}
            faq={faq}
            mcStatus={mcStatus}
            discordStatus={discordStatus}
            navigate={navigate}
            onCopyIp={() => copyText(settings.serverIp, 'Server IP')}
            onAddToCart={handleAddToCart}
            onBuyNow={handleBuyNow}
            onNotify={notify}
          />
        )}
      </div>

      <Footer settings={settings} navigate={navigate} />

      <PlayerAuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={(token, authedUser) => {
          setPlayerToken(token);
          setUser(authedUser);
          notify(`Signed in as ${authedUser.mcUsername}`);
        }}
        serverName={settings.serverName}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        packages={packages}
        categories={categories}
        country={settings.country}
        onUpdateQty={(packageId, qty) =>
          setCart((prev) => prev.map((i) => (i.packageId === packageId ? {...i, qty} : i)))
        }
        onRemove={(packageId) => setCart((prev) => prev.filter((i) => i.packageId !== packageId))}
        onClear={() => setCart([])}
        onCheckout={() => {
          setCartOpen(false);
          if (!user) setAuthModalOpen(true);
          navigate('/checkout');
        }}
      />

      <OfflineIndicator />

      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 rounded-xl border border-theme-strong bg-theme-card backdrop-blur-lg text-xs font-ui font-semibold text-theme shadow-2xl"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
