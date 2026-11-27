import {useEffect, useState} from 'react';
import {
  Activity,
  CheckCircle2,
  CreditCard,
  Eye,
  FolderArchive,
  FolderPlus,
  Image as ImageIcon,
  KeyRound,
  Layers,
  LogOut,
  PackagePlus,
  Palette,
  Pencil,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  Swords,
  Skull,
  Trash2,
  Trophy,
  Coins,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import {PaymentLogo} from '../components/PaymentLogo';
import type {
  CountryMode,
  DiscordStatus,
  LeaderboardData,
  LeaderboardEntry,
  McStatus,
  OrderStatus,
  PwaAppConfig,
  SiteSettings,
  StoreCategory,
  StoreOrder,
  StorePackage,
  ThemeMode,
} from '../types';
import {fileToDataUrl, formatMoney, PAYMENT_BRANDS} from '../utils/currency';
import {exportStaticDataJson, getHostMode, getRemoteApiUrl, setRemoteApiUrl, smartApiFetch} from '../utils/apiClient';
import {generatePwaIconVariants} from '../utils/pwaIcons';

const EMPTY_LEADERBOARD: LeaderboardData = {
  updateNotice: 'সকাল ১২ টার পরে update হবে',
  balanceTop: Array.from({length: 10}, (_, i) => ({rank: i + 1, playerName: '', value: ''})),
  killTop: Array.from({length: 10}, (_, i) => ({rank: i + 1, playerName: '', value: ''})),
  deathTop: Array.from({length: 10}, (_, i) => ({rank: i + 1, playerName: '', value: ''})),
};

type AdminTab =
  | 'overview'
  | 'orders'
  | 'categories'
  | 'packages'
  | 'leaderboard'
  | 'payments'
  | 'settings'
  | 'app'
  | 'security';

interface AdminPageProps {
  onRefreshBootstrap: () => Promise<void>;
  mcStatus: McStatus | null;
  discordStatus: DiscordStatus | null;
  onRefreshLive: () => void;
  onNotify: (msg: string) => void;
}

const COLOR_PRESETS = [
  {label: 'Red', hex: '#ef4444'},
  {label: 'Gold', hex: '#eab308'},
  {label: 'Blue', hex: '#3b82ff'},
  {label: 'Purple', hex: '#a855f7'},
  {label: 'Green', hex: '#22c55e'},
  {label: 'Orange', hex: '#f97316'},
  {label: 'Pink', hex: '#ec4899'},
  {label: 'Cyan', hex: '#22d3ee'},
  {label: 'Dark', hex: '#3f3f46'},
];

export function AdminPage({
  onRefreshBootstrap,
  mcStatus,
  discordStatus,
  onRefreshLive,
  onNotify,
}: AdminPageProps) {
  // Admin token is held strictly in React memory (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [categories, setCategories] = useState<StoreCategory[]>([]);
  const [packages, setPackages] = useState<StorePackage[]>([]);
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [usersCount, setUsersCount] = useState(0);

  // Order filters & proof lightbox
  const [orderFilter, setOrderFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [previewProof, setPreviewProof] = useState<string | null>(null);

  // Category form
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catOrder, setCatOrder] = useState(1);

  // Package form
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [pkgName, setPkgName] = useState('');
  const [pkgTagline, setPkgTagline] = useState('');
  const [pkgCategoryId, setPkgCategoryId] = useState('ranks');
  const [pkgPosition, setPkgPosition] = useState(1);
  const [pkgColor, setPkgColor] = useState('#ef4444');
  const [pkgPerksText, setPkgPerksText] = useState('');
  const [pkgPriceBdt, setPkgPriceBdt] = useState('499');
  const [pkgPriceInr, setPkgPriceInr] = useState('449');
  const [pkgAmountBadge, setPkgAmountBadge] = useState('');
  const [pkgBadge, setPkgBadge] = useState('');
  const [pkgFeatured, setPkgFeatured] = useState(false);
  const [pkgCornerLogoEnabled, setPkgCornerLogoEnabled] = useState(false);
  const [pkgCornerLogoUrl, setPkgCornerLogoUrl] = useState('');
  const [pkgCornerLogoDataUrl, setPkgCornerLogoDataUrl] = useState('');
  const [pkgCardBgEnabled, setPkgCardBgEnabled] = useState(false);
  const [pkgCardBgUrl, setPkgCardBgUrl] = useState('');
  const [pkgCardBgDataUrl, setPkgCardBgDataUrl] = useState('');
  const [pkgFilterCat, setPkgFilterCat] = useState('all');

  // Settings upload state
  const [logoUploadDataUrl, setLogoUploadDataUrl] = useState('');
  const [savingSettings, setSavingSettings] = useState(false);

  // App Builder / PWA / Android APK state
  const [appNameInput, setAppNameInput] = useState('');
  const [appLogoUrlInput, setAppLogoUrlInput] = useState('');
  const [appLogoUploadDataUrl, setAppLogoUploadDataUrl] = useState('');
  const [publishingApp, setPublishingApp] = useState(false);
  const [buildingApk, setBuildingApk] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [apkResult, setApkResult] = useState<{
    sdkAvailable: boolean;
    apkFileName: string;
    message: string;
    missingTools?: string[];
  } | null>(null);

  // Leaderboard state
  const [leaderboard, setLeaderboard] = useState<LeaderboardData>(EMPTY_LEADERBOARD);
  const [lbBoardTab, setLbBoardTab] = useState<'balanceTop' | 'killTop' | 'deathTop'>('balanceTop');
  const [savingLeaderboard, setSavingLeaderboard] = useState(false);

  // Password change & Hosting Sync state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPass, setChangingPass] = useState(false);
  const [remoteApiInput, setRemoteApiInput] = useState(() => getRemoteApiUrl());

  async function loadAdminState(token: string) {
    setLoading(true);
    try {
      const res = await smartApiFetch('/api/admin/state', {
        headers: {Authorization: `Bearer ${token}`},
      });
      if (res.status === 401) {
        setAdminToken('');
        return;
      }
      const data = (await res.json()) as {
        settings: SiteSettings;
        categories: StoreCategory[];
        packages: StorePackage[];
        orders: StoreOrder[];
        usersCount: number;
        leaderboard?: LeaderboardData;
      };
      setSettings(data.settings);
      setCategories(data.categories);
      setPackages(data.packages);
      setOrders(data.orders);
      setUsersCount(data.usersCount);
      if (data.leaderboard) {
        setLeaderboard(data.leaderboard);
      }
      setAppNameInput(data.settings.pwa?.appName || data.settings.serverName || '');
      setAppLogoUrlInput(data.settings.pwa?.appLogoUrl || data.settings.logoUrl || '');
      if (data.categories.length > 0 && !data.categories.some((c) => c.id === pkgCategoryId)) {
        setPkgCategoryId(data.categories[0].id);
      }
    } catch {
      onNotify('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (adminToken) {
      loadAdminState(adminToken);
    }
  }, [adminToken]);

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError('');
    setLoggingIn(true);
    try {
      const res = await smartApiFetch('/api/admin/login', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({password: loginPassword}),
      });
      const data = (await res.json()) as {token?: string; error?: string};
      if (!res.ok || !data.token) {
        setLoginError(data.error || 'Incorrect password');
        setLoggingIn(false);
        return;
      }
      setAdminToken(data.token);
      setLoginPassword('');
    } catch {
      setLoginError('Network error. Please try again.');
    } finally {
      setLoggingIn(false);
    }
  }

  async function saveSettings(updated: SiteSettings, extraLogoDataUrl?: string) {
    setSavingSettings(true);
    try {
      const res = await smartApiFetch('/api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          ...updated,
          ...(extraLogoDataUrl ? {logoDataUrl: extraLogoDataUrl} : {}),
        }),
      });
      const data = (await res.json()) as {settings?: SiteSettings; error?: string};
      if (!res.ok || !data.settings) {
        onNotify(data.error || 'Failed to save settings');
        return;
      }
      setSettings(data.settings);
      setLogoUploadDataUrl('');
      await onRefreshBootstrap();
      onRefreshLive();
      onNotify('Settings saved and applied across the website');
    } catch {
      onNotify('Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  }

  async function handleSaveCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) return;
    const url = editingCatId ? `/api/admin/categories/${editingCatId}` : '/api/admin/categories';
    const method = editingCatId ? 'PUT' : 'POST';
    const res = await smartApiFetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: catName.trim(),
        description: catDesc.trim(),
        order: Number(catOrder) || 1,
        enabled: true,
      }),
    });
    if (!res.ok) {
      const err = (await res.json()) as {error?: string};
      onNotify(err.error || 'Failed to save category');
      return;
    }
    setEditingCatId(null);
    setCatName('');
    setCatDesc('');
    setCatOrder(categories.length + 1);
    await loadAdminState(adminToken);
    await onRefreshBootstrap();
    onNotify(editingCatId ? 'Category updated' : 'Category created');
  }

  async function handleDeleteCategory(id: string) {
    const res = await smartApiFetch(`/api/admin/categories/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    if (res.ok) {
      await loadAdminState(adminToken);
      await onRefreshBootstrap();
      onNotify('Category deleted');
    }
  }

  function startEditPackage(pkg: StorePackage) {
    setEditingPkgId(pkg.id);
    setPkgName(pkg.name);
    setPkgTagline(pkg.tagline);
    setPkgCategoryId(pkg.categoryId);
    setPkgPosition(pkg.position);
    setPkgColor(pkg.color);
    setPkgPerksText(pkg.perks.join('\n'));
    setPkgPriceBdt(String(pkg.priceBdt));
    setPkgPriceInr(String(pkg.priceInr));
    setPkgAmountBadge(pkg.amountBadge);
    setPkgBadge(pkg.badge);
    setPkgFeatured(pkg.featured);
    setPkgCornerLogoEnabled(Boolean(pkg.cornerLogoEnabled));
    setPkgCornerLogoUrl(pkg.cornerLogoUrl || '');
    setPkgCornerLogoDataUrl('');
    setPkgCardBgEnabled(Boolean(pkg.cardBgEnabled));
    setPkgCardBgUrl(pkg.cardBgUrl || '');
    setPkgCardBgDataUrl('');
  }

  function resetPackageForm(targetCatId?: string) {
    const cid = targetCatId || pkgCategoryId || categories[0]?.id || 'ranks';
    const countInCat = packages.filter((p) => p.categoryId === cid).length;
    setEditingPkgId(null);
    setPkgName('');
    setPkgTagline('');
    setPkgCategoryId(cid);
    setPkgPosition(countInCat + 1);
    setPkgColor('#ef4444');
    setPkgPerksText('');
    setPkgPriceBdt('499');
    setPkgPriceInr('449');
    setPkgAmountBadge('');
    setPkgBadge('');
    setPkgFeatured(false);
    setPkgCornerLogoEnabled(false);
    setPkgCornerLogoUrl('');
    setPkgCornerLogoDataUrl('');
    setPkgCardBgEnabled(false);
    setPkgCardBgUrl('');
    setPkgCardBgDataUrl('');
  }

  async function handleSavePackage(e: React.FormEvent) {
    e.preventDefault();
    if (!pkgName.trim()) return;
    const url = editingPkgId ? `/api/admin/packages/${editingPkgId}` : '/api/admin/packages';
    const method = editingPkgId ? 'PUT' : 'POST';
    const res = await smartApiFetch(url, {
      method,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        name: pkgName.trim(),
        tagline: pkgTagline.trim(),
        categoryId: pkgCategoryId,
        position: Number(pkgPosition) || 1,
        color: pkgColor,
        perks: pkgPerksText.split('\n').map((s) => s.trim()).filter(Boolean),
        priceBdt: Number(pkgPriceBdt) || 0,
        priceInr: Number(pkgPriceInr) || 0,
        amountBadge: pkgAmountBadge.trim(),
        badge: pkgBadge.trim(),
        featured: pkgFeatured,
        cornerLogoEnabled: pkgCornerLogoEnabled,
        cornerLogoUrl: pkgCornerLogoUrl.trim(),
        ...(pkgCornerLogoDataUrl ? {cornerLogoDataUrl: pkgCornerLogoDataUrl} : {}),
        cardBgEnabled: pkgCardBgEnabled,
        cardBgUrl: pkgCardBgUrl.trim(),
        ...(pkgCardBgDataUrl ? {cardBgDataUrl: pkgCardBgDataUrl} : {}),
      }),
    });
    if (!res.ok) {
      const err = (await res.json()) as {error?: string};
      onNotify(err.error || 'Could not save package');
      return;
    }
    resetPackageForm(pkgCategoryId);
    await loadAdminState(adminToken);
    await onRefreshBootstrap();
    onNotify(editingPkgId ? 'Package updated' : 'Package created');
  }

  async function handleDeletePackage(id: string) {
    const res = await smartApiFetch(`/api/admin/packages/${id}`, {
      method: 'DELETE',
      headers: {Authorization: `Bearer ${adminToken}`},
    });
    if (res.ok) {
      if (editingPkgId === id) resetPackageForm();
      await loadAdminState(adminToken);
      await onRefreshBootstrap();
      onNotify('Package deleted');
    }
  }

  async function handleOrderStatus(orderId: string, status: 'completed' | 'rejected') {
    const res = await smartApiFetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({status}),
    });
    if (res.ok) {
      await loadAdminState(adminToken);
      onNotify(status === 'completed' ? 'Order marked Completed' : 'Order marked Rejected');
    }
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      onNotify('New passwords do not match');
      return;
    }
    setChangingPass(true);
    try {
      const res = await smartApiFetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({currentPassword, newPassword}),
      });
      const data = (await res.json()) as {ok?: boolean; error?: string};
      if (!res.ok) {
        onNotify(data.error || 'Failed to update password');
        return;
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('Admin password updated securely');
    } finally {
      setChangingPass(false);
    }
  }

  async function handlePublishApp(isRecreate: boolean) {
    if (!settings) return;
    const finalName = appNameInput.trim() || settings.serverName;
    if (!finalName) {
      onNotify('Please enter an App Name');
      return;
    }
    setPublishingApp(true);
    try {
      const sourceLogo = appLogoUploadDataUrl || appLogoUrlInput.trim();
      let generatedIcons: Partial<{
        icon192DataUrl: string;
        icon512DataUrl: string;
        iconMaskableDataUrl: string;
        appleIconDataUrl: string;
      }> = {};

      if (appLogoUploadDataUrl) {
        try {
          generatedIcons = await generatePwaIconVariants(appLogoUploadDataUrl);
        } catch {
          // Fallback to saving original logo cleanly if canvas resize isn't supported
        }
      } else if (sourceLogo && sourceLogo.startsWith('/')) {
        try {
          generatedIcons = await generatePwaIconVariants(sourceLogo);
        } catch {
          // ignore
        }
      }

      const res = await smartApiFetch('/api/admin/app/publish', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          appName: finalName,
          appLogoUrl: appLogoUrlInput.trim(),
          ...(appLogoUploadDataUrl ? {logoDataUrl: appLogoUploadDataUrl} : {}),
          ...generatedIcons,
        }),
      });
      const data = (await res.json()) as {pwa?: PwaAppConfig; error?: string};
      if (!res.ok || !data.pwa) {
        onNotify(data.error || 'Failed to publish app');
        return;
      }
      setSettings({...settings, pwa: data.pwa});
      setAppLogoUploadDataUrl('');
      setAppLogoUrlInput(data.pwa.appLogoUrl || '');
      await onRefreshBootstrap();
      onNotify(isRecreate ? `App re-created (v${data.pwa.version})!` : 'App published to Homepage!');
    } catch {
      onNotify('Error publishing app');
    } finally {
      setPublishingApp(false);
    }
  }

  async function handleUnpublishApp() {
    if (!settings) return;
    setPublishingApp(true);
    try {
      const res = await smartApiFetch('/api/admin/app/unpublish', {
        method: 'POST',
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      const data = (await res.json()) as {pwa?: PwaAppConfig; error?: string};
      if (!res.ok || !data.pwa) {
        onNotify(data.error || 'Failed to unpublish app');
        return;
      }
      setSettings({...settings, pwa: data.pwa});
      await onRefreshBootstrap();
      onNotify('App unpublished from Homepage');
    } finally {
      setPublishingApp(false);
    }
  }

  async function handleBuildApk() {
    if (!settings) return;
    const rawName = (appNameInput.trim() || settings.serverName || 'MyApp')
      .replace(/[^a-zA-Z0-9 _.-]/g, '')
      .trim() || 'MyApp';
    setBuildingApk(true);
    setApkResult(null);
    try {
      const res = await smartApiFetch('/api/admin/app/build-apk', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({appName: rawName}),
      });
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/vnd.android.package-archive')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        const slug = rawName.replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'MyApp';
        a.href = url;
        a.download = `${slug}.apk`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
        onNotify(`${slug}.apk compiled and downloaded!`);
        return;
      }
      const data = (await res.json()) as {
        sdkAvailable?: boolean;
        apkFileName?: string;
        message?: string;
        missingTools?: string[];
        error?: string;
      };
      if (data.sdkAvailable === false) {
        setApkResult({
          sdkAvailable: false,
          apkFileName: data.apkFileName || `${rawName}.apk`,
          message: data.message || 'Android SDK is unavailable on this server.',
          missingTools: data.missingTools,
        });
        onNotify('APK config synced — use GitHub Actions or local Android SDK to compile .apk');
      } else {
        onNotify(data.error || 'Failed to build APK');
      }
    } catch {
      onNotify('Error communicating with APK build service');
    } finally {
      setBuildingApk(false);
    }
  }

  async function handleDownloadProjectZip() {
    setDownloadingZip(true);
    try {
      const res = await smartApiFetch('/api/admin/project-zip', {
        headers: {Authorization: `Bearer ${adminToken}`},
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as {error?: string};
        onNotify(err.error || 'Failed to generate project ZIP');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sg.zip';
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('sg.zip downloaded');
    } catch {
      onNotify('Could not download sg.zip');
    } finally {
      setDownloadingZip(false);
    }
  }

  function handleExportStaticSnapshot() {
    const json = exportStaticDataJson();
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'static-data.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    onNotify('Exported static-data.json — place in public/ on GitHub Pages to publish edits globally');
  }

  function updateLeaderboardSlot(
    boardKey: 'balanceTop' | 'killTop' | 'deathTop',
    index: number,
    field: 'playerName' | 'value',
    val: string,
  ) {
    setLeaderboard((prev) => {
      const list = [...prev[boardKey]];
      const current: LeaderboardEntry = list[index] || {rank: index + 1, playerName: '', value: ''};
      list[index] = {...current, rank: index + 1, [field]: val};
      return {...prev, [boardKey]: list};
    });
  }

  async function handleSaveLeaderboard(e: React.FormEvent) {
    e.preventDefault();
    setSavingLeaderboard(true);
    try {
      const res = await smartApiFetch('/api/admin/leaderboard', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify(leaderboard),
      });
      const data = (await res.json()) as {leaderboard?: LeaderboardData; error?: string};
      if (!res.ok || !data.leaderboard) {
        onNotify(data.error || 'Failed to save leaderboard');
        return;
      }
      setLeaderboard(data.leaderboard);
      await onRefreshBootstrap();
      onNotify('Top 10 Leaderboard updated!');
    } catch {
      onNotify('Network error saving leaderboard');
    } finally {
      setSavingLeaderboard(false);
    }
  }

  // Login Gate
  if (!adminToken) {
    return (
      <main className="relative z-10 max-w-md mx-auto px-4 py-20">
        <div className="rounded-3xl border border-white/15 bg-[#0e0b12]/90 backdrop-blur-xl p-8 shadow-2xl text-white">
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-head text-2xl text-white">Admin Access</h1>
              <p className="text-xs text-white/55">Authorized server administrators only</p>
            </div>
          </div>

          {loginError && (
            <div className="mt-4 rounded-xl border border-red-500/35 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label htmlFor="adminPassInput" className="block text-xs font-ui uppercase tracking-wider text-white/70 mb-1.5">
                Admin Password
              </label>
              <input
                id="adminPassInput"
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/45"
              />
            </div>
            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 px-4 rounded-xl font-ui font-bold text-sm transition-opacity disabled:opacity-60"
              style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
            >
              {loggingIn ? 'Verifying...' : 'Sign In to Dashboard'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const completedCount = orders.filter((o) => o.status === 'completed').length;
  const filteredOrders = orders.filter((o) => {
    if (orderFilter !== 'all' && o.status !== orderFilter) return false;
    const q = orderSearch.trim().toLowerCase();
    if (!q) return true;
    return `${o.id} ${o.mcUsername} ${o.transactionId}`.toLowerCase().includes(q);
  });

  const navItems: Array<{id: AdminTab; label: string; icon: React.ReactNode; badge?: number}> = [
    {id: 'overview', label: 'Live Monitor', icon: <Activity className="w-4 h-4" />},
    {id: 'orders', label: 'Order Requests', icon: <CheckCircle2 className="w-4 h-4" />, badge: pendingCount},
    {id: 'categories', label: 'Categories', icon: <Layers className="w-4 h-4" />},
    {id: 'packages', label: 'Packages', icon: <PackagePlus className="w-4 h-4" />},
    {id: 'leaderboard', label: 'Leaderboard Top 10', icon: <Trophy className="w-4 h-4" />},
    {id: 'payments', label: 'Country & Payments', icon: <CreditCard className="w-4 h-4" />},
    {id: 'settings', label: 'Theme, Logo & Server', icon: <Palette className="w-4 h-4" />},
    {id: 'app', label: 'App & APK Builder', icon: <Smartphone className="w-4 h-4" />},
    {id: 'security', label: 'Admin Password', icon: <KeyRound className="w-4 h-4" />},
  ];

  return (
    <main className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 py-8 text-white">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sidebar */}
        <aside className="lg:col-span-3 rounded-2xl border border-white/15 bg-[#0d0b12]/85 backdrop-blur-xl p-4 space-y-1.5 shadow-xl">
          <div className="px-3 py-2 mb-2 border-b border-white/10 flex items-center justify-between">
            <div>
              <p className="text-[11px] font-ui uppercase tracking-wider text-white/50">Control Center</p>
              <p className="font-head text-base text-white truncate max-w-[180px]">
                {settings?.serverName || 'Admin Panel'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAdminToken('')}
              className="p-2 rounded-lg border border-white/10 bg-white/5 text-white/70 hover:text-white"
              title="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>

          {navItems.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-ui font-semibold transition-colors ${
                  active ? 'text-white' : 'text-white/65 hover:text-white hover:bg-white/5'
                }`}
                style={active ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined}
              >
                <span className="flex items-center gap-2.5 truncate">
                  {item.icon}
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-2 py-0.5 rounded-full bg-black/35 text-white font-mono-tabular text-[11px]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Main Content */}
        <section className="lg:col-span-9 space-y-6 min-w-0">
          {loading && !settings ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-10 text-center text-sm text-white/60">
              Loading admin workspace...
            </div>
          ) : (
            <>
              {/* TAB 1: LIVE MONITOR OVERVIEW */}
              {tab === 'overview' && settings && (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="font-head text-2xl sm:text-3xl text-white">Live Server & Community Monitor</h1>
                      <p className="text-xs text-white/60 mt-0.5">
                        Auto-refreshes every 5 seconds from mcsrvstat.us & Discord.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onRefreshLive();
                        loadAdminState(adminToken);
                      }}
                      className="px-4 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-ui font-semibold text-white inline-flex items-center gap-2 hover:bg-white/10"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Refresh Now
                    </button>
                  </div>

                  {/* Live MC + Live Discord */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="rounded-2xl border border-white/15 bg-black/40 p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Server className="w-5 h-5" style={{color: 'var(--accent)'}} />
                          <h2 className="font-head text-lg text-white">Minecraft SMP Status</h2>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-ui font-bold border ${
                            mcStatus?.online
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300'
                              : 'bg-red-500/15 border-red-500/35 text-red-300'
                          }`}
                        >
                          {mcStatus?.online ? 'ONLINE' : 'OFFLINE'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                          <span className="block text-[11px] font-ui uppercase text-white/50">Players Online</span>
                          <span className="block font-head text-2xl font-mono-tabular text-white mt-1">
                            {mcStatus?.online ? `${mcStatus.playersOnline} / ${mcStatus.playersMax}` : '0 / —'}
                          </span>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                          <span className="block text-[11px] font-ui uppercase text-white/50">Edition & ID</span>
                          <span className="block font-ui font-bold text-sm text-white mt-1 uppercase">
                            {settings.serverEdition} {settings.serverId ? `· ${settings.serverId}` : ''}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-white/60 space-y-1 font-mono-tabular">
                        <div>IP: {settings.serverIp}</div>
                        <div className="truncate">
                          API:{' '}
                          {settings.serverEdition === 'bedrock'
                            ? 'https://api.mcsrvstat.us/bedrock/3/'
                            : 'https://api.mcsrvstat.us/3/'}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-2xl border border-white/15 bg-black/40 p-6 space-y-4">
                      <div className="flex items-center justify-between">
                        <h2 className="font-head text-lg text-white">Discord Live Stats</h2>
                        <span className="text-[11px] font-ui text-white/55">5s live sync</span>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                          <span className="block text-[11px] font-ui uppercase text-white/50">Total Members</span>
                          <span className="block font-head text-2xl font-mono-tabular text-white mt-1">
                            {discordStatus?.ok ? discordStatus.totalMembers.toLocaleString('en-US') : '—'}
                          </span>
                        </div>
                        <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5">
                          <span className="block text-[11px] font-ui uppercase text-white/50">Online Now</span>
                          <span className="block font-head text-2xl font-mono-tabular text-emerald-300 mt-1">
                            {discordStatus?.ok ? discordStatus.onlineMembers.toLocaleString('en-US') : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="text-xs text-white/60 truncate">
                        Invite: <span className="text-white/85">{settings.discordLink}</span>
                      </div>
                    </div>
                  </div>

                  {/* Store Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                      <span className="text-[11px] font-ui uppercase text-white/50">Pending Orders</span>
                      <span className="block font-head text-2xl font-mono-tabular text-amber-300 mt-1">
                        {pendingCount}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                      <span className="text-[11px] font-ui uppercase text-white/50">Completed Orders</span>
                      <span className="block font-head text-2xl font-mono-tabular text-emerald-300 mt-1">
                        {completedCount}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                      <span className="text-[11px] font-ui uppercase text-white/50">Categories / Packages</span>
                      <span className="block font-head text-2xl font-mono-tabular text-white mt-1">
                        {categories.length} / {packages.length}
                      </span>
                    </div>
                    <div className="rounded-2xl border border-white/10 bg-black/35 p-4">
                      <span className="text-[11px] font-ui uppercase text-white/50">Registered Players</span>
                      <span className="block font-head text-2xl font-mono-tabular text-white mt-1">
                        {usersCount}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 2: ORDER REQUESTS */}
              {tab === 'orders' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h1 className="font-head text-2xl text-white">Order Requests</h1>
                      <p className="text-xs text-white/60">
                        Verify Transaction IDs and payment screenshots, then mark Complete or Rejected.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {(['all', 'pending', 'completed', 'rejected'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setOrderFilter(st)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-ui font-semibold capitalize border ${
                            orderFilter === st
                              ? 'border-transparent'
                              : 'border-white/10 bg-white/5 text-white/65 hover:text-white'
                          }`}
                          style={
                            orderFilter === st ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined
                          }
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>

                  <input
                    type="search"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Search by Order ID, Minecraft username, or Transaction ID..."
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-4 py-2.5 text-sm text-white placeholder:text-white/35"
                  />

                  {filteredOrders.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center text-sm text-white/60">
                      No order requests match this filter.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {filteredOrders.map((order) => (
                        <div
                          key={order.id}
                          className="rounded-2xl border border-white/15 bg-black/45 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                        >
                          <div className="space-y-2 min-w-0">
                            <div className="flex flex-wrap items-center gap-2.5">
                              <img
                                src={`https://mc-heads.net/avatar/${encodeURIComponent(order.mcUsername)}/64`}
                                alt={order.mcUsername}
                                referrerPolicy="no-referrer"
                                className="w-7 h-7 rounded-md"
                              />
                              <span className="font-head text-base text-white">{order.mcUsername}</span>
                              <span className="text-xs font-mono-tabular text-white/50">{order.id}</span>
                              <span
                                className={`px-2.5 py-0.5 rounded-md text-[11px] font-ui font-bold uppercase ${
                                  order.status === 'completed'
                                    ? 'bg-emerald-500/20 text-emerald-300'
                                    : order.status === 'rejected'
                                      ? 'bg-red-500/20 text-red-300'
                                      : 'bg-amber-500/20 text-amber-300'
                                }`}
                              >
                                {order.status}
                              </span>
                            </div>

                            <p className="text-sm text-white/85">
                              {order.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
                            </p>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-white/65 font-mono-tabular">
                              <span>{formatMoney(order.totalAmount, order.country)}</span>
                              <span>·</span>
                              <span className="font-ui font-semibold text-white">
                                {PAYMENT_BRANDS[order.paymentMethod]?.name || order.paymentMethod}
                              </span>
                              <span>·</span>
                              <span>Tnx ID: {order.transactionId}</span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setPreviewProof(order.proofUrl)}
                              className="px-3.5 py-2 rounded-xl border border-white/15 bg-white/5 text-xs font-ui font-semibold text-white hover:bg-white/10 inline-flex items-center gap-1.5"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              View Proof
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOrderStatus(order.id, 'completed')}
                              disabled={order.status === 'completed'}
                              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-ui font-bold text-white inline-flex items-center gap-1.5"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Complete
                            </button>

                            <button
                              type="button"
                              onClick={() => handleOrderStatus(order.id, 'rejected')}
                              disabled={order.status === 'rejected'}
                              className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-500 disabled:opacity-40 text-xs font-ui font-bold text-white inline-flex items-center gap-1.5"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Reject
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* TAB 3: CATEGORIES */}
              {tab === 'categories' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSaveCategory}
                    className="lg:col-span-5 rounded-2xl border border-white/15 bg-black/45 p-6 space-y-4"
                  >
                    <div className="flex items-center gap-2">
                      <FolderPlus className="w-5 h-5" style={{color: 'var(--accent)'}} />
                      <h2 className="font-head text-xl text-white">
                        {editingCatId ? 'Edit Category' : 'Create Category'}
                      </h2>
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Category Name</label>
                      <input
                        type="text"
                        required
                        value={catName}
                        onChange={(e) => setCatName(e.target.value)}
                        placeholder="e.g. Kits, Pets, Bundles"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Description</label>
                      <textarea
                        rows={3}
                        value={catDesc}
                        onChange={(e) => setCatDesc(e.target.value)}
                        placeholder="Short description shown on category page"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Display Order</label>
                      <input
                        type="number"
                        min={1}
                        value={catOrder}
                        onChange={(e) => setCatOrder(Number(e.target.value) || 1)}
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white font-mono-tabular"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 py-2.5 px-4 rounded-xl font-ui font-bold text-sm"
                        style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                      >
                        {editingCatId ? 'Update Category' : 'Add Category'}
                      </button>
                      {editingCatId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(null);
                            setCatName('');
                            setCatDesc('');
                          }}
                          className="px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 text-xs font-ui text-white"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>

                  <div className="lg:col-span-7 space-y-3">
                    <h2 className="font-head text-xl text-white">Existing Categories</h2>
                    {categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="rounded-2xl border border-white/15 bg-black/40 p-4 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-mono-tabular text-white/50">#{cat.order}</span>
                            <h3 className="font-head text-base text-white">{cat.name}</h3>
                            <span className="text-xs text-white/45 font-mono-tabular">/{cat.slug}</span>
                          </div>
                          <p className="text-xs text-white/60 mt-1 truncate">{cat.description}</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCatId(cat.id);
                              setCatName(cat.name);
                              setCatDesc(cat.description);
                              setCatOrder(cat.order);
                            }}
                            className="p-2 rounded-lg border border-white/15 bg-white/5 text-white/80 hover:text-white"
                            aria-label={`Edit ${cat.name}`}
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat.id)}
                            className="p-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                            aria-label={`Delete ${cat.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 4: PACKAGES */}
              {tab === 'packages' && settings && (
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                  <form
                    onSubmit={handleSavePackage}
                    className="xl:col-span-5 rounded-2xl border border-white/15 bg-black/45 p-6 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-head text-xl text-white">
                        {editingPkgId ? 'Edit Package' : 'Add New Package'}
                      </h2>
                      {editingPkgId && (
                        <button
                          type="button"
                          onClick={() => resetPackageForm()}
                          className="text-xs font-ui text-white/60 hover:text-white"
                        >
                          + New
                        </button>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">1. Package Name</label>
                      <input
                        type="text"
                        required
                        value={pkgName}
                        onChange={(e) => setPkgName(e.target.value)}
                        placeholder="e.g. Rank VIP, 5,000 Coins"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">
                        2. Short Subtitle / Tagline
                      </label>
                      <input
                        type="text"
                        value={pkgTagline}
                        onChange={(e) => setPkgTagline(e.target.value)}
                        placeholder="A perfect first step to support the server."
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">3. Category</label>
                        <select
                          value={pkgCategoryId}
                          onChange={(e) => {
                            const cid = e.target.value;
                            setPkgCategoryId(cid);
                            if (!editingPkgId) {
                              setPkgPosition(packages.filter((p) => p.categoryId === cid).length + 1);
                            }
                          }}
                          className="w-full rounded-xl border border-white/15 bg-[#121216] px-3 py-2.5 text-sm text-white"
                        >
                          {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">
                          4. Position in Category
                        </label>
                        <div className="flex gap-1.5">
                          <input
                            type="number"
                            min={1}
                            value={pkgPosition}
                            onChange={(e) => setPkgPosition(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2.5 text-sm text-white font-mono-tabular"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setPkgPosition(packages.filter((p) => p.categoryId === pkgCategoryId).length + 1)
                            }
                            className="px-2.5 rounded-xl border border-white/15 bg-white/5 text-[11px] font-ui text-white/80 hover:bg-white/10 shrink-0"
                            title="Place at last position"
                          >
                            Last
                          </button>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1.5">5. Box Color</label>
                      <div className="flex flex-wrap items-center gap-2">
                        {COLOR_PRESETS.map((c) => (
                          <button
                            key={c.hex}
                            type="button"
                            onClick={() => setPkgColor(c.hex)}
                            className={`w-7 h-7 rounded-lg border-2 transition-transform ${
                              pkgColor.toLowerCase() === c.hex.toLowerCase()
                                ? 'border-white scale-110'
                                : 'border-transparent'
                            }`}
                            style={{backgroundColor: c.hex}}
                            title={c.label}
                          />
                        ))}
                        <input
                          type="color"
                          value={pkgColor}
                          onChange={(e) => setPkgColor(e.target.value)}
                          className="w-8 h-8 rounded-lg bg-transparent border border-white/20 cursor-pointer"
                          aria-label="Custom box color"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">
                        6. Features / Perks (one per line)
                      </label>
                      <textarea
                        rows={4}
                        value={pkgPerksText}
                        onChange={(e) => setPkgPerksText(e.target.value)}
                        placeholder={
                          'Everything in VIP\n5 extra /home slots\nAccess to /workbench and /enderchest\nPriority queue when the server is full'
                        }
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">
                          7. Price (BDT ৳) {settings.country === 'Bangladesh' ? '· Active' : ''}
                        </label>
                        <input
                          type="number"
                          min={0}
                          required
                          value={pkgPriceBdt}
                          onChange={(e) => setPkgPriceBdt(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white font-mono-tabular"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">
                          Price (INR ₹) {settings.country === 'India' ? '· Active' : ''}
                        </label>
                        <input
                          type="number"
                          min={0}
                          required
                          value={pkgPriceInr}
                          onChange={(e) => setPkgPriceInr(e.target.value)}
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white font-mono-tabular"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Badge (Optional)</label>
                        <input
                          type="text"
                          value={pkgBadge}
                          onChange={(e) => setPkgBadge(e.target.value)}
                          placeholder="Popular / Best value"
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Tag (Optional)</label>
                        <input
                          type="text"
                          value={pkgAmountBadge}
                          onChange={(e) => setPkgAmountBadge(e.target.value)}
                          placeholder="e.g. 5K, x10"
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2.5 text-xs font-ui text-white/80 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={pkgFeatured}
                        onChange={(e) => setPkgFeatured(e.target.checked)}
                        className="rounded border-white/25"
                      />
                      Highlight as Featured / Popular on Homepage
                    </label>

                    {/* Corner Logo ON / OFF Toggle (Replaces 01/04 number with circular logo) */}
                    <div className="rounded-xl border border-white/15 bg-white/[0.03] p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-ui font-bold text-white">Corner Logo (Instead of 01 / 04)</p>
                          <p className="text-[11px] text-white/55">
                            ON shows a circular logo in the top corner; OFF shows the number.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPkgCornerLogoEnabled((v) => !v)}
                          className={`px-3 py-1 rounded-lg text-xs font-ui font-bold border transition-colors ${
                            pkgCornerLogoEnabled
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                              : 'bg-white/5 border-white/15 text-white/60'
                          }`}
                        >
                          {pkgCornerLogoEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      {pkgCornerLogoEnabled && (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex items-center gap-2.5">
                            <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-white/5 px-3 py-2 text-xs font-ui font-semibold text-white cursor-pointer hover:border-white/45">
                              <Upload className="w-3.5 h-3.5" />
                              <span>Upload Corner Logo</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                className="sr-only"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = await fileToDataUrl(file);
                                  setPkgCornerLogoDataUrl(url);
                                }}
                              />
                            </label>
                            {(pkgCornerLogoDataUrl || pkgCornerLogoUrl) && (
                              <img
                                src={pkgCornerLogoDataUrl || pkgCornerLogoUrl}
                                alt="Corner logo preview"
                                className="w-10 h-10 rounded-full object-cover border-2 shrink-0"
                                style={{borderColor: pkgColor}}
                              />
                            )}
                          </div>
                          <input
                            type="text"
                            value={pkgCornerLogoUrl}
                            onChange={(e) => {
                              setPkgCornerLogoDataUrl('');
                              setPkgCornerLogoUrl(e.target.value);
                            }}
                            placeholder="Or paste corner logo image URL"
                            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                          />
                        </div>
                      )}
                    </div>

                    {/* Package Card Background Image ON / OFF Toggle */}
                    <div className="rounded-xl border border-white/15 bg-white/[0.03] p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-ui font-bold text-white">Package Background Image</p>
                          <p className="text-[11px] text-white/55">
                            ON shows your uploaded image as card background; OFF shows bright color glow.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setPkgCardBgEnabled((v) => !v)}
                          className={`px-3 py-1 rounded-lg text-xs font-ui font-bold border transition-colors ${
                            pkgCardBgEnabled
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                              : 'bg-white/5 border-white/15 text-white/60'
                          }`}
                        >
                          {pkgCardBgEnabled ? 'ON' : 'OFF'}
                        </button>
                      </div>

                      {pkgCardBgEnabled && (
                        <div className="space-y-2.5 pt-1">
                          <div className="flex items-center gap-2.5">
                            <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-white/5 px-3 py-2 text-xs font-ui font-semibold text-white cursor-pointer hover:border-white/45">
                              <ImageIcon className="w-3.5 h-3.5" />
                              <span>Upload Background</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                className="sr-only"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = await fileToDataUrl(file);
                                  setPkgCardBgDataUrl(url);
                                }}
                              />
                            </label>
                            {(pkgCardBgDataUrl || pkgCardBgUrl) && (
                              <img
                                src={pkgCardBgDataUrl || pkgCardBgUrl}
                                alt="Card background preview"
                                className="w-12 h-10 rounded-lg object-cover border border-white/20 shrink-0"
                              />
                            )}
                          </div>
                          <input
                            type="text"
                            value={pkgCardBgUrl}
                            onChange={(e) => {
                              setPkgCardBgDataUrl('');
                              setPkgCardBgUrl(e.target.value);
                            }}
                            placeholder="Or paste background image URL"
                            className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs text-white"
                          />
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 px-4 rounded-xl font-ui font-bold text-sm"
                      style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                    >
                      {editingPkgId ? 'Save Package Changes' : 'Create Package'}
                    </button>
                  </form>

                  <div className="xl:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-head text-xl text-white">Packages ({packages.length})</h2>
                      <select
                        value={pkgFilterCat}
                        onChange={(e) => setPkgFilterCat(e.target.value)}
                        className="rounded-xl border border-white/15 bg-[#121216] px-3 py-2 text-xs font-ui text-white"
                      >
                        <option value="all">All Categories</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-3">
                      {packages
                        .filter((p) => pkgFilterCat === 'all' || p.categoryId === pkgFilterCat)
                        .sort((a, b) => a.position - b.position)
                        .map((pkg) => {
                          const cat = categories.find((c) => c.id === pkg.categoryId);
                          return (
                            <div
                              key={pkg.id}
                              className="rounded-2xl border bg-black/40 p-4 flex items-center justify-between gap-4"
                              style={{borderColor: `${pkg.color}55`}}
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className="w-3 h-3 rounded-full shrink-0"
                                    style={{backgroundColor: pkg.color}}
                                  />
                                  <span className="font-head text-base text-white">{pkg.name}</span>
                                  <span className="text-xs font-ui text-white/55">
                                    {cat?.name || pkg.categoryId} · Pos #{pkg.position}
                                  </span>
                                </div>
                                <p className="text-xs text-white/60 mt-1 truncate">{pkg.tagline}</p>
                                <p className="text-xs font-mono-tabular text-white/80 mt-1">
                                  ৳{pkg.priceBdt} · ₹{pkg.priceInr} · {pkg.perks.length} features
                                </p>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEditPackage(pkg)}
                                  className="p-2 rounded-lg border border-white/15 bg-white/5 text-white/80 hover:text-white"
                                  aria-label={`Edit ${pkg.name}`}
                                >
                                  <Pencil className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeletePackage(pkg.id)}
                                  className="p-2 rounded-lg border border-red-500/30 bg-red-500/10 text-red-300 hover:bg-red-500/20"
                                  aria-label={`Delete ${pkg.name}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                </div>
              )}

              {/* TAB 5: COUNTRY & PAYMENTS */}
              {tab === 'payments' && settings && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-white/15 bg-black/45 p-6">
                    <h2 className="font-head text-xl text-white mb-1">Active Region & Currency</h2>
                    <p className="text-xs text-white/60 mb-4">
                      Select Bangladesh for BDT (৳) with bKash / Nagad / Rocket, or India for INR (₹) with PayPal / UPI.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {(['Bangladesh', 'India'] as CountryMode[]).map((country) => {
                        const active = settings.country === country;
                        return (
                          <button
                            key={country}
                            type="button"
                            onClick={() => setSettings({...settings, country})}
                            className={`text-left rounded-2xl border p-4 transition-all ${
                              active ? 'border-white bg-white/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/5'
                            }`}
                          >
                            <div className="font-head text-lg text-white">{country}</div>
                            <div className="text-xs text-white/65 mt-0.5">
                              {country === 'Bangladesh'
                                ? 'Currency: BDT (৳) · Methods: bKash, Nagad, Rocket'
                                : 'Currency: INR (₹) · Methods: PayPal, UPI'}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {settings.country === 'Bangladesh' ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {(['bkash', 'nagad', 'rocket'] as const).map((method) => {
                        const cfg = settings.payments.bangladesh[method];
                        const brand = PAYMENT_BRANDS[method];
                        return (
                          <div
                            key={method}
                            className="rounded-2xl border p-5 space-y-4"
                            style={{borderColor: brand.border, backgroundColor: 'rgba(0,0,0,0.45)'}}
                          >
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2.5">
                                <PaymentLogo method={method} className="w-9 h-9" />
                                <span className="font-head text-lg text-white">{brand.name}</span>
                              </div>
                              <label className="inline-flex items-center gap-2 text-xs font-ui font-bold cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={cfg.enabled}
                                  onChange={(e) =>
                                    setSettings({
                                      ...settings,
                                      payments: {
                                        ...settings.payments,
                                        bangladesh: {
                                          ...settings.payments.bangladesh,
                                          [method]: {...cfg, enabled: e.target.checked},
                                        },
                                      },
                                    })
                                  }
                                />
                                <span className={cfg.enabled ? 'text-emerald-300' : 'text-white/45'}>
                                  {cfg.enabled ? 'ON' : 'OFF'}
                                </span>
                              </label>
                            </div>

                            <div>
                              <label className="block text-xs font-ui uppercase text-white/60 mb-1">
                                {brand.name} Number
                              </label>
                              <input
                                type="text"
                                value={cfg.number}
                                onChange={(e) =>
                                  setSettings({
                                    ...settings,
                                    payments: {
                                      ...settings.payments,
                                      bangladesh: {
                                        ...settings.payments.bangladesh,
                                        [method]: {...cfg, number: e.target.value},
                                      },
                                    },
                                  })
                                }
                                placeholder="017XXXXXXXX"
                                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm font-mono-tabular text-white"
                              />
                            </div>

                            <div>
                              <label className="block text-xs font-ui uppercase text-white/60 mb-1">Account Type</label>
                              <input
                                type="text"
                                value={cfg.accountType}
                                onChange={(e) =>
                                  setSettings({
                                    ...settings,
                                    payments: {
                                      ...settings.payments,
                                      bangladesh: {
                                        ...settings.payments.bangladesh,
                                        [method]: {...cfg, accountType: e.target.value},
                                      },
                                    },
                                  })
                                }
                                placeholder="Personal / Merchant"
                                className="w-full rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-sm text-white"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                      {/* PayPal */}
                      <div
                        className="rounded-2xl border p-6 space-y-4"
                        style={{borderColor: PAYMENT_BRANDS.paypal.border, backgroundColor: 'rgba(0,0,0,0.45)'}}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <PaymentLogo method="paypal" className="w-10 h-10" />
                            <span className="font-head text-lg text-white">PayPal</span>
                          </div>
                          <label className="inline-flex items-center gap-2 text-xs font-ui font-bold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.payments.india.paypal.enabled}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  payments: {
                                    ...settings.payments,
                                    india: {
                                      ...settings.payments.india,
                                      paypal: {...settings.payments.india.paypal, enabled: e.target.checked},
                                    },
                                  },
                                })
                              }
                            />
                            <span className={settings.payments.india.paypal.enabled ? 'text-emerald-300' : 'text-white/45'}>
                              {settings.payments.india.paypal.enabled ? 'ON' : 'OFF'}
                            </span>
                          </label>
                        </div>

                        <div>
                          <label className="block text-xs font-ui uppercase text-white/60 mb-1">PayPal Email</label>
                          <input
                            type="email"
                            value={settings.payments.india.paypal.email}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                payments: {
                                  ...settings.payments,
                                  india: {
                                    ...settings.payments.india,
                                    paypal: {...settings.payments.india.paypal, email: e.target.value},
                                  },
                                },
                              })
                            }
                            placeholder="payments@example.com"
                            className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                          />
                        </div>
                      </div>

                      {/* UPI */}
                      <div
                        className="rounded-2xl border p-6 space-y-4"
                        style={{borderColor: PAYMENT_BRANDS.upi.border, backgroundColor: 'rgba(0,0,0,0.45)'}}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <PaymentLogo method="upi" className="w-10 h-10" />
                            <span className="font-head text-lg text-white">UPI</span>
                          </div>
                          <label className="inline-flex items-center gap-2 text-xs font-ui font-bold cursor-pointer">
                            <input
                              type="checkbox"
                              checked={settings.payments.india.upi.enabled}
                              onChange={(e) =>
                                setSettings({
                                  ...settings,
                                  payments: {
                                    ...settings.payments,
                                    india: {
                                      ...settings.payments.india,
                                      upi: {...settings.payments.india.upi, enabled: e.target.checked},
                                    },
                                  },
                                })
                              }
                            />
                            <span className={settings.payments.india.upi.enabled ? 'text-emerald-300' : 'text-white/45'}>
                              {settings.payments.india.upi.enabled ? 'ON' : 'OFF'}
                            </span>
                          </label>
                        </div>

                        <div>
                          <label className="block text-xs font-ui uppercase text-white/60 mb-1">UPI ID</label>
                          <input
                            type="text"
                            value={settings.payments.india.upi.upiId}
                            onChange={(e) =>
                              setSettings({
                                ...settings,
                                payments: {
                                  ...settings.payments,
                                  india: {
                                    ...settings.payments.india,
                                    upi: {...settings.payments.india.upi, upiId: e.target.value},
                                  },
                                },
                              })
                            }
                            placeholder="yourname@upi"
                            className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-mono-tabular text-white"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => saveSettings(settings)}
                    className="px-6 py-3 rounded-xl font-ui font-bold text-sm"
                    style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                  >
                    {savingSettings ? 'Saving...' : 'Save Payment & Country Settings'}
                  </button>
                </div>
              )}

              {/* TAB 6: THEME, LOGO, BRANDING & MINECRAFT/DISCORD */}
              {tab === 'settings' && settings && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-white/15 bg-black/45 p-6 space-y-5">
                    <h2 className="font-head text-xl text-white">App Theme Color (Global)</h2>
                    <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
                      {(
                        [
                          {id: 'red', label: 'Red (লাল)', swatch: '#ef4444'},
                          {id: 'purple', label: 'Purple (বেগুনি)', swatch: '#a855f7'},
                          {id: 'blue', label: 'Blue (নীল)', swatch: '#3b82f6'},
                          {id: 'black', label: 'Black (কালো)', swatch: '#18181b'},
                          {id: 'yellow', label: 'Yellow (হলুদ)', swatch: '#facc15'},
                          {id: 'white', label: 'White (সাদা)', swatch: '#f8fafc'},
                          {id: 'pink', label: 'Pink (গোলাপি)', swatch: '#ec4899'},
                        ] as Array<{id: ThemeMode; label: string; swatch: string}>
                      ).map((t) => {
                        const active = settings.theme === t.id;
                        return (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setSettings({...settings, theme: t.id})}
                            className={`rounded-2xl border p-3.5 flex flex-col items-center gap-2 text-center transition-all ${
                              active ? 'border-white bg-white/15 scale-[1.02]' : 'border-white/10 bg-white/[0.03] hover:bg-white/5'
                            }`}
                          >
                            <span
                              className="w-7 h-7 rounded-full border border-white/30 shrink-0 shadow"
                              style={{backgroundColor: t.swatch}}
                            />
                            <span className="font-ui font-bold text-xs text-white">{t.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-black/45 p-6 space-y-4">
                    <h2 className="font-head text-xl text-white">Server Name, Logo & Footer</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">
                          Server / Website Name (updates everywhere)
                        </label>
                        <input
                          type="text"
                          value={settings.serverName}
                          onChange={(e) => setSettings({...settings, serverName: e.target.value})}
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Footer Year</label>
                        <input
                          type="text"
                          value={settings.footerYear}
                          onChange={(e) => setSettings({...settings, footerYear: e.target.value})}
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-mono-tabular text-white"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Hero Tagline</label>
                      <input
                        type="text"
                        value={settings.tagline}
                        onChange={(e) => setSettings({...settings, tagline: e.target.value})}
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Footer Note</label>
                      <input
                        type="text"
                        value={settings.footerText}
                        onChange={(e) => setSettings({...settings, footerText: e.target.value})}
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Logo URL</label>
                        <input
                          type="text"
                          value={settings.logoUrl}
                          onChange={(e) => {
                            setLogoUploadDataUrl('');
                            setSettings({...settings, logoUrl: e.target.value});
                          }}
                          placeholder="https://... or upload an image"
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-white/5 px-4 py-2.5 text-xs font-ui font-semibold text-white cursor-pointer hover:border-white/45">
                          <Upload className="w-4 h-4" />
                          <span>Upload Logo Image</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const url = await fileToDataUrl(file);
                              setLogoUploadDataUrl(url);
                            }}
                          />
                        </label>
                        {(logoUploadDataUrl || settings.logoUrl) && (
                          <img
                            src={logoUploadDataUrl || settings.logoUrl}
                            alt="Logo preview"
                            className="w-10 h-10 rounded-xl object-cover border border-white/20"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/15 bg-black/45 p-6 space-y-4">
                    <h2 className="font-head text-xl text-white">Minecraft Server & Discord Setup</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Minecraft SMP IP</label>
                        <input
                          type="text"
                          value={settings.serverIp}
                          onChange={(e) => setSettings({...settings, serverIp: e.target.value})}
                          placeholder="play.example.com"
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-mono-tabular text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Server ID</label>
                        <input
                          type="text"
                          value={settings.serverId}
                          onChange={(e) => setSettings({...settings, serverId: e.target.value})}
                          placeholder="SMP-01"
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-mono-tabular text-white"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Server Edition</label>
                        <select
                          value={settings.serverEdition}
                          onChange={(e) =>
                            setSettings({...settings, serverEdition: e.target.value as 'java' | 'bedrock'})
                          }
                          className="w-full rounded-xl border border-white/15 bg-[#121216] px-3.5 py-2.5 text-sm text-white"
                        >
                          <option value="java">Java Edition</option>
                          <option value="bedrock">Bedrock Edition</option>
                        </select>
                      </div>
                    </div>

                    {settings.serverEdition === 'bedrock' && (
                      <div className="max-w-xs">
                        <label className="block text-xs font-ui uppercase text-white/65 mb-1">Bedrock Port</label>
                        <input
                          type="number"
                          value={settings.bedrockPort}
                          onChange={(e) => setSettings({...settings, bedrockPort: Number(e.target.value) || 19132})}
                          className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm font-mono-tabular text-white"
                        />
                      </div>
                    )}

                    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 text-xs font-mono-tabular text-white/65 space-y-1">
                      <div>Pre-configured Java API: https://api.mcsrvstat.us/3/</div>
                      <div>Pre-configured Bedrock API: https://api.mcsrvstat.us/bedrock/3/</div>
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Discord Invite Link</label>
                      <input
                        type="url"
                        value={settings.discordLink}
                        onChange={(e) => setSettings({...settings, discordLink: e.target.value})}
                        placeholder="https://discord.gg/..."
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={savingSettings}
                    onClick={() => saveSettings(settings, logoUploadDataUrl)}
                    className="px-6 py-3 rounded-xl font-ui font-bold text-sm"
                    style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                  >
                    {savingSettings ? 'Saving...' : 'Save All Branding & Server Settings'}
                  </button>
                </div>
              )}

              {/* TAB 7: APP BUILDER (PUBLISH / RE-CREATE / UNPUBLISH INSTALLABLE WEB APP) */}
              {tab === 'app' && settings && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-white/15 bg-[#0e0b12]/80 p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div>
                        <h1 className="font-head text-2xl text-white">App Publisher</h1>
                        <p className="text-xs text-white/60 mt-0.5">
                          Create an installable app snapshot of this entire website with your App Name and App Logo.
                        </p>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-ui font-bold border ${
                          settings.pwa?.published
                            ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                            : 'bg-white/5 border-white/15 text-white/60'
                        }`}
                      >
                        {settings.pwa?.published
                          ? `Published · v${settings.pwa.version || 1}`
                          : 'Not Published'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-start">
                      <div className="space-y-4">
                        <div>
                          <label className="block text-xs font-ui uppercase text-white/65 mb-1">1. App Name</label>
                          <input
                            type="text"
                            value={appNameInput}
                            onChange={(e) => setAppNameInput(e.target.value)}
                            placeholder={settings.serverName || 'My Server App'}
                            className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-ui uppercase text-white/65 mb-1">2. App Logo</label>
                          <div className="flex items-center gap-3 mb-2">
                            <label className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-dashed border-white/25 bg-white/5 px-4 py-3 text-xs font-ui font-semibold text-white cursor-pointer hover:border-white/45">
                              <Upload className="w-4 h-4" />
                              <span>Upload App Logo Image</span>
                              <input
                                type="file"
                                accept="image/png,image/jpeg,image/webp,image/gif"
                                className="sr-only"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  if (!file) return;
                                  const url = await fileToDataUrl(file);
                                  setAppLogoUploadDataUrl(url);
                                }}
                              />
                            </label>
                          </div>
                          <input
                            type="text"
                            value={appLogoUrlInput}
                            onChange={(e) => {
                              setAppLogoUploadDataUrl('');
                              setAppLogoUrlInput(e.target.value);
                            }}
                            placeholder="Or paste App Logo URL"
                            className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-white"
                          />
                        </div>

                        <div className="flex flex-wrap gap-3 pt-2">
                          <button
                            type="button"
                            disabled={publishingApp}
                            onClick={() => handlePublishApp(Boolean(settings.pwa?.published))}
                            className="px-5 py-3 rounded-xl font-ui font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                            style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                          >
                            <Smartphone className="w-4 h-4" />
                            {publishingApp
                              ? 'Building App...'
                              : settings.pwa?.published
                                ? 'Re-create App (Update Now)'
                                : 'Publish App'}
                          </button>

                          {settings.pwa?.published && (
                            <button
                              type="button"
                              disabled={publishingApp}
                              onClick={handleUnpublishApp}
                              className="px-5 py-3 rounded-xl border border-red-500/40 bg-red-500/15 text-red-200 font-ui font-bold text-sm hover:bg-red-500/25 disabled:opacity-60"
                            >
                              Unpublish App
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Live App Card Preview */}
                      <div className="rounded-2xl border border-white/15 bg-black/50 p-5 space-y-4">
                        <p className="text-[11px] font-ui uppercase tracking-wider text-white/50">
                          Homepage Bottom Install Preview
                        </p>
                        <div className="flex items-center gap-4">
                          {appLogoUploadDataUrl || appLogoUrlInput || settings.logoUrl ? (
                            <img
                              src={appLogoUploadDataUrl || appLogoUrlInput || settings.logoUrl}
                              alt="App icon preview"
                              className="w-16 h-16 rounded-2xl object-cover border border-white/20 shrink-0"
                            />
                          ) : (
                            <div
                              className="w-16 h-16 rounded-2xl flex items-center justify-center font-head text-2xl shrink-0"
                              style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                            >
                              {(appNameInput || settings.serverName || 'A').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="font-head text-lg text-white truncate">
                              {appNameInput.trim() || settings.serverName}
                            </p>
                            <p className="text-xs text-white/60">
                              {settings.pwa?.published
                                ? `Active on Homepage · Version v${settings.pwa.version || 1}`
                                : 'Click Publish App to show install banner at the bottom of Homepage.'}
                            </p>
                          </div>
                        </div>
                        {settings.pwa?.published && settings.pwa.publishedAt && (
                          <p className="text-[11px] font-mono-tabular text-white/45">
                            Last built: {new Date(settings.pwa.publishedAt).toLocaleString()}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Android APK Build System & GitHub/Hosting Export */}
                  <div className="rounded-2xl border border-white/15 bg-[#0e0b12]/80 p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                      <div>
                        <h2 className="font-head text-xl text-white">Android APK Builder &amp; GitHub Export</h2>
                        <p className="text-xs text-white/60 mt-0.5">
                          Package the entire website inside a real Capacitor Android WebView app (no browser address bar, custom splash screen &amp; app icon).
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full text-xs font-mono-tabular font-semibold bg-white/5 border border-white/15 text-white/80">
                        {`${((appNameInput.trim() || settings.serverName || 'MyApp').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'MyApp')}.apk`}
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-3">
                      <button
                        type="button"
                        disabled={buildingApk}
                        onClick={handleBuildApk}
                        className="px-5 py-3 rounded-xl font-ui font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                        style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                      >
                        <Smartphone className="w-4 h-4" />
                        {buildingApk
                          ? 'Checking & Compiling APK...'
                          : `Build ${((appNameInput.trim() || settings.serverName || 'MyApp').replace(/[^a-zA-Z0-9._-]+/g, '-').replace(/^-+|-+$/g, '') || 'MyApp')}.apk`}
                      </button>

                      <button
                        type="button"
                        disabled={downloadingZip}
                        onClick={handleDownloadProjectZip}
                        className="px-5 py-3 rounded-xl border border-white/20 bg-white/5 hover:bg-white/10 text-white font-ui font-bold text-sm inline-flex items-center gap-2 disabled:opacity-60"
                      >
                        <FolderArchive className="w-4 h-4" />
                        {downloadingZip ? 'Packaging Project ZIP...' : 'Download GitHub & Hosting ZIP'}
                      </button>
                    </div>

                    {apkResult && !apkResult.sdkAvailable && (
                      <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-5 space-y-3 text-xs text-amber-100">
                        <div className="flex items-start justify-between gap-3">
                          <p className="font-ui font-bold text-sm text-amber-200">
                            Android SDK not present in this cloud preview — ready for 1-click GitHub Actions APK build
                          </p>
                        </div>
                        <p className="text-amber-100/85 leading-relaxed">
                          {apkResult.message}
                        </p>
                        {apkResult.missingTools && apkResult.missingTools.length > 0 && (
                          <p className="font-mono-tabular text-[11px] text-amber-200/80">
                            Missing on preview host: {apkResult.missingTools.join(' · ')}
                          </p>
                        )}
                        <ol className="list-decimal list-inside space-y-1.5 text-amber-100/90 pt-1">
                          <li>
                            Click <strong>Download GitHub &amp; Hosting ZIP</strong> above and upload/push the extracted folder to a GitHub repository.
                          </li>
                          <li>
                            Open GitHub → <strong>Actions</strong> → <strong>Build Android APK</strong> → <strong>Run workflow</strong> and enter App Name (e.g.{' '}
                            <code className="px-1.5 py-0.5 rounded bg-black/40">{apkResult.apkFileName.replace(/\.apk$/i, '')}</code>).
                          </li>
                          <li>
                            Download the compiled <code className="px-1.5 py-0.5 rounded bg-black/40">{apkResult.apkFileName}</code> artifact directly from GitHub Actions, or build locally with <code className="px-1.5 py-0.5 rounded bg-black/40">cd android &amp;&amp; ./gradlew assembleDebug</code>.
                          </li>
                        </ol>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* TAB: LEADERBOARD TOP 10 (BALANCE YELLOW, KILL RED, DEATH BLUE) */}
              {tab === 'leaderboard' && (
                <form onSubmit={handleSaveLeaderboard} className="space-y-6">
                  <div className="rounded-2xl border border-white/15 bg-[#0e0b12]/90 p-6 space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                      <div>
                        <h1 className="font-head text-2xl text-white">Top 10 Leaderboard Editor</h1>
                        <p className="text-xs text-white/60 mt-0.5">
                          Set Top 1 to Top 10 players &amp; stats. Player skin heads load automatically from their Minecraft name.
                        </p>
                      </div>
                      <button
                        type="submit"
                        disabled={savingLeaderboard}
                        className="px-5 py-2.5 rounded-xl font-ui font-bold text-sm btn-3d disabled:opacity-60"
                        style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                      >
                        {savingLeaderboard ? 'Saving...' : 'Save Leaderboard'}
                      </button>
                    </div>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1.5">
                        Daily Update Notice (shown on Leaderboard page)
                      </label>
                      <input
                        type="text"
                        value={leaderboard.updateNotice}
                        onChange={(e) => setLeaderboard({...leaderboard, updateNotice: e.target.value})}
                        placeholder="সকাল ১২ টার পরে update হবে"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm text-white"
                      />
                    </div>

                    {/* Board Type Switcher */}
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={() => setLbBoardTab('balanceTop')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-ui font-bold inline-flex items-center gap-2 border ${
                          lbBoardTab === 'balanceTop'
                            ? 'bg-yellow-400 text-black border-yellow-300 btn-3d'
                            : 'border-yellow-400/35 bg-[#151208] text-yellow-300 btn-3d-ghost'
                        }`}
                      >
                        <Coins className="w-4 h-4" />
                        <span>Balance Top (Yellow)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLbBoardTab('killTop')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-ui font-bold inline-flex items-center gap-2 border ${
                          lbBoardTab === 'killTop'
                            ? 'bg-red-500 text-white border-red-400 btn-3d'
                            : 'border-red-500/35 bg-[#17090b] text-red-300 btn-3d-ghost'
                        }`}
                      >
                        <Swords className="w-4 h-4" />
                        <span>Kill Top (Red)</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setLbBoardTab('deathTop')}
                        className={`px-4 py-2.5 rounded-xl text-xs font-ui font-bold inline-flex items-center gap-2 border ${
                          lbBoardTab === 'deathTop'
                            ? 'bg-blue-500 text-white border-blue-400 btn-3d'
                            : 'border-blue-500/35 bg-[#09101d] text-blue-300 btn-3d-ghost'
                        }`}
                      >
                        <Skull className="w-4 h-4" />
                        <span>Death Top (Blue)</span>
                      </button>
                    </div>

                    {/* Top 1..10 Editable Slots */}
                    {(() => {
                      const activeColor =
                        lbBoardTab === 'balanceTop'
                          ? '#facc15'
                          : lbBoardTab === 'killTop'
                            ? '#ef4444'
                            : '#3b82f6';
                      const labelText =
                        lbBoardTab === 'balanceTop'
                          ? 'Balance'
                          : lbBoardTab === 'killTop'
                            ? 'Kills'
                            : 'Deaths';
                      const entries = leaderboard[lbBoardTab];

                      return (
                        <div className="space-y-2.5">
                          {Array.from({length: 10}, (_, i) => {
                            const entry = entries[i] || {rank: i + 1, playerName: '', value: ''};
                            const skinPreviewName = entry.playerName.trim() || 'Steve';
                            return (
                              <div
                                key={i}
                                className="rounded-xl border border-white/15 bg-black/55 p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                              >
                                <div className="sm:col-span-3 flex items-center gap-3">
                                  <span
                                    className="w-16 text-center py-1.5 rounded-lg text-xs font-mono-tabular font-bold border shrink-0"
                                    style={{
                                      borderColor: `${activeColor}66`,
                                      backgroundColor: `${activeColor}1a`,
                                      color: activeColor,
                                    }}
                                  >
                                    Top {i + 1}
                                  </span>
                                  <img
                                    src={`https://mc-heads.net/avatar/${encodeURIComponent(skinPreviewName)}/64`}
                                    alt={skinPreviewName}
                                    referrerPolicy="no-referrer"
                                    className="w-10 h-10 rounded-lg object-cover border border-white/20 shrink-0 bg-black/70"
                                  />
                                </div>

                                <div className="sm:col-span-5">
                                  <input
                                    type="text"
                                    value={entry.playerName}
                                    onChange={(e) => updateLeaderboardSlot(lbBoardTab, i, 'playerName', e.target.value)}
                                    placeholder={`Top ${i + 1} Minecraft Player Name`}
                                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-white/35"
                                  />
                                </div>

                                <div className="sm:col-span-4">
                                  <input
                                    type="text"
                                    value={entry.value}
                                    onChange={(e) => updateLeaderboardSlot(lbBoardTab, i, 'value', e.target.value)}
                                    placeholder={`${labelText} (e.g. ${lbBoardTab === 'balanceTop' ? '250,000' : '120'})`}
                                    className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm font-mono-tabular text-white placeholder:text-white/35"
                                    style={{color: activeColor}}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                  </div>
                </form>
              )}

              {/* TAB 8: CHANGE ADMIN PASSWORD & HOSTING SYNC */}
              {tab === 'security' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <form
                    onSubmit={handleChangePassword}
                    className="rounded-2xl border border-white/15 bg-black/45 p-6 space-y-4"
                  >
                    <h2 className="font-head text-xl text-white">Change Admin Password</h2>
                    <p className="text-xs text-white/60">
                      Passwords are hashed securely and are never displayed anywhere.
                    </p>

                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Current Password</label>
                      <input
                        type="password"
                        required
                        value={currentPassword}
                        onChange={(e) => setCurrentPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">New Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-ui uppercase text-white/65 mb-1">Confirm New Password</label>
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={changingPass}
                      className="w-full py-3 px-4 rounded-xl font-ui font-bold text-sm btn-3d"
                      style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                    >
                      {changingPass ? 'Updating...' : 'Update Admin Password'}
                    </button>
                  </form>

                  <div className="rounded-2xl border border-white/15 bg-black/45 p-6 space-y-5">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <h2 className="font-head text-xl text-white">Hosting &amp; GitHub Pages Sync</h2>
                        <span
                          className={`px-2.5 py-1 rounded-md text-[11px] font-ui font-bold uppercase ${
                            getHostMode() === 'node'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                          }`}
                        >
                          {getHostMode() === 'node' ? 'Node.js Backend Active' : 'Static Host Mode'}
                        </span>
                      </div>
                      <p className="text-xs text-white/60 leading-relaxed">
                        On GitHub Pages (static hosting), changes save directly in your browser. To publish your edited store, payments, and leaderboard to all public visitors on GitHub Pages, export <code className="text-white/85">static-data.json</code> into <code className="text-white/85">public/</code>, or connect a remote Node.js server below.
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={handleExportStaticSnapshot}
                        className="px-4 py-2.5 rounded-xl border border-white/25 bg-white/10 text-xs font-ui font-bold text-white hover:bg-white/15 btn-3d-ghost"
                      >
                        Export static-data.json
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadProjectZip}
                        disabled={downloadingZip || getHostMode() !== 'node'}
                        className="px-4 py-2.5 rounded-xl font-ui font-bold text-xs btn-3d disabled:opacity-50"
                        style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                      >
                        {downloadingZip ? 'Packaging sg.zip...' : 'Download sg.zip'}
                      </button>
                    </div>

                    <div className="pt-2 border-t border-white/10 space-y-2">
                      <label className="block text-xs font-ui uppercase text-white/65">
                        Optional Remote Node.js Backend URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          value={remoteApiInput}
                          onChange={(e) => setRemoteApiInput(e.target.value)}
                          placeholder="https://your-node-server.onrender.com"
                          className="flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-xs text-white"
                        />
                        <button
                          type="button"
                          onClick={async () => {
                            setRemoteApiUrl(remoteApiInput);
                            await onRefreshBootstrap();
                            onNotify(remoteApiInput.trim() ? 'Connected to remote Node.js backend' : 'Switched back to local mode');
                          }}
                          className="px-4 py-2 rounded-xl border border-white/20 bg-white/10 text-xs font-ui font-bold text-white hover:bg-white/15"
                        >
                          Save URL
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Proof Image Lightbox */}
      {previewProof && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm"
          onClick={() => setPreviewProof(null)}
        >
          <div className="relative max-w-2xl w-full rounded-2xl border border-white/20 bg-black p-3">
            <button
              type="button"
              onClick={() => setPreviewProof(null)}
              className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/80 border border-white/20 flex items-center justify-center text-white"
              aria-label="Close proof preview"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={previewProof}
              alt="Payment proof screenshot"
              className="w-full max-h-[80vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </main>
  );
}
