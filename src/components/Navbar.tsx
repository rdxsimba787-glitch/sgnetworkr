import {useEffect, useState} from 'react';
import {
  Copy,
  ExternalLink,
  Home,
  Layers,
  MoreVertical,
  Package,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Trophy,
  User,
  X,
} from 'lucide-react';
import type {McStatus, PlayerUser, SiteSettings, StoreCategory} from '../types';

interface NavbarProps {
  settings: SiteSettings;
  mcStatus: McStatus | null;
  categories: StoreCategory[];
  currentPath: string;
  navigate: (to: string) => void;
  user: PlayerUser | null;
  onOpenAuth: () => void;
  onLogoutPlayer: () => void;
  cartCount: number;
  onOpenCart: () => void;
  onCopyIp: () => void;
}

export function Navbar({
  settings,
  mcStatus,
  categories,
  currentPath,
  navigate,
  user,
  onOpenAuth,
  onLogoutPlayer,
  cartCount,
  onOpenCart,
  onCopyIp,
}: NavbarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const activeLogo = settings.logoUrl || mcStatus?.icon || '';

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen]);

  const go = (to: string) => {
    setDrawerOpen(false);
    navigate(to);
  };

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-theme bg-theme-nav backdrop-blur-xl transition-colors">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Brand Zone */}
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              go('/');
            }}
            className="flex items-center gap-3 min-w-0 shrink-0 no-underline"
          >
            {activeLogo ? (
              <img
                src={activeLogo}
                alt={`${settings.serverName} logo`}
                referrerPolicy="no-referrer"
                className="w-9 h-9 rounded-xl object-cover border border-theme-strong shrink-0"
              />
            ) : (
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center font-head text-sm shrink-0 border border-theme-strong"
                style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
              >
                {settings.serverName.charAt(0).toUpperCase() || 'M'}
              </div>
            )}
            <span className="font-head text-base sm:text-lg text-theme truncate max-w-[155px] sm:max-w-[240px]">
              {settings.serverName}
            </span>
          </a>

          {/* Desktop Primary Links */}
          <nav className="hidden lg:flex items-center gap-6 text-sm font-ui font-medium" aria-label="Primary">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                go('/');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                currentPath === '/' ? 'text-theme font-bold' : 'text-theme-muted hover:text-theme'
              }`}
            >
              Home
            </a>
            <a
              href="/store"
              onClick={(e) => {
                e.preventDefault();
                go('/store');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                currentPath.startsWith('/store') ? 'text-theme font-bold' : 'text-theme-muted hover:text-theme'
              }`}
            >
              Store
            </a>
            <a
              href="/leaderboard"
              onClick={(e) => {
                e.preventDefault();
                go('/leaderboard');
              }}
              className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                currentPath === '/leaderboard' ? 'text-theme font-bold' : 'text-theme-muted hover:text-theme'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" style={currentPath === '/leaderboard' ? {color: 'var(--accent)'} : undefined} />
              Leaderboard
            </a>
            <a
              href="/orders"
              onClick={(e) => {
                e.preventDefault();
                go('/orders');
              }}
              className={`whitespace-nowrap shrink-0 transition-colors ${
                currentPath === '/orders' ? 'text-theme font-bold' : 'text-theme-muted hover:text-theme'
              }`}
            >
              My Orders
            </a>
            <a
              href="/admin"
              onClick={(e) => {
                e.preventDefault();
                go('/admin');
              }}
              className={`whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 transition-colors ${
                currentPath.startsWith('/admin') ? 'text-theme font-bold' : 'text-theme-muted hover:text-theme'
              }`}
            >
              <Shield className="w-3.5 h-3.5" />
              Admin
            </a>
          </nav>

          {/* Action Zone + 3-Dot Drawer Button */}
          <div className="flex items-center gap-2 shrink-0">
            {user ? (
              <div className="inline-flex items-center gap-1.5 rounded-xl border border-theme-strong bg-theme-input pl-1.5 pr-2.5 py-1">
                <img
                  src={`https://mc-heads.net/avatar/${encodeURIComponent(user.mcUsername)}/64`}
                  alt={user.mcUsername}
                  referrerPolicy="no-referrer"
                  className="w-6 h-6 rounded-md shrink-0"
                />
                <span className="hidden sm:inline text-xs font-ui font-semibold text-theme max-w-[90px] truncate">
                  {user.mcUsername}
                </span>
                <button
                  type="button"
                  onClick={onLogoutPlayer}
                  className="text-[11px] font-ui text-theme-muted hover:text-theme ml-0.5"
                  title="Sign out"
                >
                  Out
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="inline-flex items-center gap-1.5 rounded-xl border border-theme-strong bg-theme-input px-3 py-2 text-xs font-ui font-semibold text-theme btn-3d-ghost whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Up</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-1.5 rounded-xl border border-theme-strong bg-theme-input px-3 py-2 text-xs font-ui font-semibold text-theme btn-3d-ghost whitespace-nowrap shrink-0"
              aria-label="Open cart"
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Cart</span>
              {cartCount > 0 && (
                <span
                  className="min-w-5 h-5 px-1 rounded-full inline-flex items-center justify-center text-[11px] font-bold font-mono-tabular"
                  style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                >
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => go('/leaderboard')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-theme-strong bg-theme-input text-xs font-ui font-bold text-theme btn-3d-ghost whitespace-nowrap shrink-0"
            >
              <Trophy className="w-3.5 h-3.5 text-yellow-400" />
              <span>Leaderboard</span>
            </button>

            {/* 3-Dot Navigation Drawer Button */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="w-10 h-10 rounded-xl flex items-center justify-center btn-3d shrink-0"
              style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
            >
              <MoreVertical className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* 3-Dot Slide-Out Drawer Menu */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation Menu"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDrawerOpen(false);
          }}
        >
          <aside className="w-full max-w-xs h-full bg-[#0b0910] border-l border-white/15 flex flex-col shadow-2xl text-white">
            {/* Drawer Header */}
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {activeLogo ? (
                  <img
                    src={activeLogo}
                    alt={settings.serverName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-xl object-cover border border-white/20 shrink-0"
                  />
                ) : (
                  <div
                    className="w-9 h-9 rounded-xl flex items-center justify-center font-head text-sm shrink-0"
                    style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                  >
                    {settings.serverName.charAt(0).toUpperCase() || 'M'}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="font-head text-base text-white truncate">{settings.serverName}</p>
                  <p className="text-[11px] font-ui text-white/50">Menu &amp; Categories</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="w-9 h-9 rounded-xl border border-white/15 bg-white/5 flex items-center justify-center text-white/75 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Links & All Store Categories */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => go('/')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-ui font-bold transition-all ${
                    currentPath === '/' ? 'btn-3d' : 'bg-white/[0.04] text-white/85 hover:bg-white/10 border border-white/10'
                  }`}
                  style={currentPath === '/' ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined}
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>Home</span>
                </button>

                <button
                  type="button"
                  onClick={() => go('/leaderboard')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-ui font-bold transition-all ${
                    currentPath === '/leaderboard'
                      ? 'btn-3d'
                      : 'bg-white/[0.04] text-white/85 hover:bg-white/10 border border-white/10'
                  }`}
                  style={
                    currentPath === '/leaderboard'
                      ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}
                      : undefined
                  }
                >
                  <Trophy className="w-4 h-4 shrink-0 text-yellow-400" />
                  <span>Leaderboard</span>
                </button>

                <button
                  type="button"
                  onClick={() => go('/store')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-ui font-bold transition-all ${
                    currentPath === '/store'
                      ? 'btn-3d'
                      : 'bg-white/[0.04] text-white/85 hover:bg-white/10 border border-white/10'
                  }`}
                  style={
                    currentPath === '/store' ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined
                  }
                >
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span>All Store Packages</span>
                </button>
              </div>

              {/* Dynamic Store Categories */}
              <div>
                <p className="px-1 mb-2 text-[11px] font-ui font-bold uppercase tracking-wider text-white/50 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Store Categories ({categories.length})</span>
                </p>
                <div className="space-y-1.5">
                  {categories.map((cat) => {
                    const active = currentPath.startsWith(`/store/${cat.slug}`);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => go(`/store/${cat.slug}`)}
                        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-ui font-semibold transition-all border ${
                          active
                            ? 'border-transparent btn-3d'
                            : 'border-white/10 bg-[#14111b] text-white/85 hover:bg-white/10'
                        }`}
                        style={active ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined}
                      >
                        <span className="truncate">{cat.name}</span>
                        <span className="text-[11px] opacity-75">→</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Account & Admin */}
              <div className="space-y-1.5 pt-1 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => go('/orders')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-ui font-semibold transition-all border ${
                    currentPath === '/orders'
                      ? 'border-transparent btn-3d'
                      : 'border-white/10 bg-white/[0.03] text-white/80 hover:bg-white/10'
                  }`}
                  style={currentPath === '/orders' ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined}
                >
                  <Package className="w-4 h-4 shrink-0" />
                  <span>My Orders</span>
                </button>

                <button
                  type="button"
                  onClick={() => go('/admin')}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-ui font-semibold transition-all border ${
                    currentPath.startsWith('/admin')
                      ? 'border-transparent btn-3d'
                      : 'border-white/10 bg-white/[0.03] text-white/80 hover:bg-white/10'
                  }`}
                  style={
                    currentPath.startsWith('/admin')
                      ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}
                      : undefined
                  }
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Admin Panel</span>
                </button>
              </div>
            </div>

            {/* Bottom Pinned IP & Discord Buttons */}
            <div className="p-4 border-t border-white/15 bg-[#07050a] space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  onCopyIp();
                  setDrawerOpen(false);
                }}
                className="w-full px-4 py-3 rounded-xl font-ui font-bold text-xs flex items-center justify-between gap-2 btn-3d"
                style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
              >
                <span className="truncate font-mono-tabular">
                  IP: {settings.serverIp}
                  {settings.serverEdition === 'bedrock' ? `:${settings.bedrockPort}` : ''}
                </span>
                <span className="inline-flex items-center gap-1 shrink-0 uppercase tracking-wider text-[11px]">
                  <Copy className="w-3.5 h-3.5" />
                  Copy IP
                </span>
              </button>

              {settings.discordLink && (
                <a
                  href={settings.discordLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setDrawerOpen(false)}
                  className="w-full px-4 py-3 rounded-xl bg-[#5865F2] hover:bg-[#4752c4] text-white font-ui font-bold text-xs flex items-center justify-center gap-2 btn-3d"
                  style={{
                    boxShadow:
                      'inset 0 1px 0 rgba(255,255,255,0.32), 0 4px 0 rgba(40,46,120,0.8), 0 10px 22px -6px rgba(88,101,242,0.55)',
                  }}
                >
                  <span>Join Discord</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
