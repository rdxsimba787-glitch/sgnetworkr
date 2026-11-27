import {useState} from 'react';
import {
  ArrowRight,
  ChevronDown,
  Copy,
  Crown,
  ExternalLink,
  Gamepad2,
  Search,
  ShieldCheck,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {PackageCard} from '../components/PackageCard';
import {PwaInstallSection} from '../components/PwaInstallSection';
import type {
  DiscordStatus,
  FaqItem,
  McStatus,
  SiteSettings,
  StoreCategory,
  StorePackage,
} from '../types';
import {formatMoney, getPackagePrice} from '../utils/currency';

interface HomePageProps {
  settings: SiteSettings;
  categories: StoreCategory[];
  packages: StorePackage[];
  faq: FaqItem[];
  mcStatus: McStatus | null;
  discordStatus: DiscordStatus | null;
  navigate: (to: string) => void;
  onCopyIp: () => void;
  onAddToCart: (packageId: string) => void;
  onBuyNow: (packageId: string) => void;
  onNotify: (msg: string) => void;
}

export function HomePage({
  settings,
  categories,
  packages,
  faq,
  mcStatus,
  discordStatus,
  navigate,
  onCopyIp,
  onAddToCart,
  onBuyNow,
  onNotify,
}: HomePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const activeLogo = settings.logoUrl || mcStatus?.icon || '';
  const onlineNow = mcStatus?.online ? mcStatus.playersOnline : 0;
  const maxPlayers = mcStatus?.online ? mcStatus.playersMax : 0;
  const capacityPct = maxPlayers > 0 ? Math.min(100, (onlineNow / maxPlayers) * 100) : 0;

  const featuredList = packages.filter((p) => p.featured);
  const showcasePackages = (featuredList.length >= 3 ? featuredList : packages).slice(0, 3);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const searchMatches = trimmedQuery
    ? packages
        .filter((p) => `${p.name} ${p.tagline} ${p.perks.join(' ')}`.toLowerCase().includes(trimmedQuery))
        .slice(0, 12)
    : [];

  return (
    <main className="relative z-10">
      {/* Hero Section */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 pt-10 sm:pt-14 pb-12 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-7 min-w-0 animate-card-rise">
          <div className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full border border-theme bg-theme-card text-xs font-ui text-theme-muted mb-5 backdrop-blur-md shadow-sm">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                mcStatus?.online ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]' : 'bg-red-500'
              }`}
            />
            <span className="font-semibold text-theme">{mcStatus?.online ? 'Server Online' : 'Server Offline'}</span>
            <span aria-hidden="true">·</span>
            <span className="uppercase text-[11px] tracking-wider">
              {settings.serverEdition === 'bedrock' ? 'Bedrock' : 'Java'}
            </span>
            {settings.serverId && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[11px]">{settings.serverId}</span>
              </>
            )}
          </div>

          <h1
            className="font-head text-4xl sm:text-6xl text-theme leading-[1.06] mb-4 break-words"
            style={{textWrap: 'balance'}}
          >
            {settings.serverName}
          </h1>
          <p className="text-theme-muted text-base sm:text-lg max-w-xl mb-7 leading-relaxed">{settings.tagline}</p>

          {/* Copy Server IP Bar */}
          <div className="flex flex-col sm:flex-row gap-3 max-w-lg mb-5">
            <div
              className="flex-1 flex items-center justify-between rounded-2xl border border-theme-strong bg-theme-card overflow-hidden backdrop-blur-xl shadow-lg"
              style={{boxShadow: '0 14px 36px -14px var(--bg-glow-1)'}}
            >
              <code className="px-4 py-3.5 font-ui font-semibold text-sm sm:text-base text-theme truncate">
                {settings.serverIp}
                {settings.serverEdition === 'bedrock' ? `:${settings.bedrockPort}` : ''}
              </code>
              <button
                type="button"
                onClick={onCopyIp}
                className="h-full px-5 py-3.5 font-ui font-bold text-sm inline-flex items-center gap-2 shrink-0 transition-opacity hover:opacity-90"
                style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
              >
                <Copy className="w-4 h-4" />
                Copy IP
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-8">
            <button
              type="button"
              onClick={() => navigate('/store')}
              className="px-6 py-3 rounded-xl font-ui font-bold text-sm inline-flex items-center gap-2 btn-3d"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--on-accent)',
              }}
            >
              <span>Open Store</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/leaderboard')}
              className="px-5 py-3 rounded-xl border border-theme-strong bg-theme-card font-ui font-bold text-sm text-theme inline-flex items-center gap-2 backdrop-blur-md btn-3d-ghost"
            >
              <Trophy className="w-4 h-4 text-yellow-400" />
              <span>Leaderboard</span>
            </button>
            {settings.discordLink && (
              <a
                href={settings.discordLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-3 rounded-xl border border-theme-strong bg-theme-card font-ui font-semibold text-sm text-theme inline-flex items-center gap-2 backdrop-blur-md btn-3d-ghost"
              >
                <span>Join Discord</span>
                <ExternalLink className="w-3.5 h-3.5 text-theme-muted" />
              </a>
            )}
          </div>

          {/* Live Stats Row (5s Polling) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-lg">
            <div
              className="rounded-2xl border border-theme bg-theme-card p-4 backdrop-blur-md transition-transform hover:-translate-y-0.5"
              style={{boxShadow: '0 10px 28px -16px var(--bg-glow-1)'}}
            >
              <div className="flex items-center justify-between">
                <span className="font-head text-2xl font-mono-tabular text-theme">{mcStatus?.online ? onlineNow : 0}</span>
                <Gamepad2 className="w-4 h-4" style={{color: 'var(--accent)'}} />
              </div>
              <span className="block text-[11px] font-ui uppercase tracking-wider text-theme-muted mt-1">
                Players online right now
              </span>
            </div>
            <div
              className="rounded-2xl border border-theme bg-theme-card p-4 backdrop-blur-md transition-transform hover:-translate-y-0.5"
              style={{boxShadow: '0 10px 28px -16px var(--bg-glow-2)'}}
            >
              <div className="flex items-center justify-between">
                <span className="font-head text-2xl font-mono-tabular text-theme">
                  {discordStatus?.ok ? discordStatus.totalMembers.toLocaleString('en-US') : '—'}
                </span>
                <Users className="w-4 h-4" style={{color: 'var(--accent)'}} />
              </div>
              <span className="block text-[11px] font-ui uppercase tracking-wider text-theme-muted mt-1">
                Discord Members
                {discordStatus?.ok && discordStatus.onlineMembers > 0
                  ? ` · ${discordStatus.onlineMembers.toLocaleString('en-US')} online`
                  : ''}
              </span>
            </div>
          </div>
        </div>

        {/* Live Player Count & Server Telemetry Card */}
        <div className="lg:col-span-5 animate-card-rise" style={{animationDelay: '100ms'}}>
          <div
            className="relative overflow-hidden rounded-3xl border border-theme-strong bg-theme-card p-6 sm:p-7 backdrop-blur-xl shadow-2xl"
            style={{
              boxShadow: '0 22px 60px -18px var(--bg-glow-1), inset 0 1px 0 rgba(255,255,255,0.14)',
            }}
          >
            <div
              className="absolute -top-24 -right-24 w-56 h-56 rounded-full blur-3xl opacity-35 pointer-events-none"
              style={{backgroundColor: 'var(--accent)'}}
            />

            <div className="relative flex items-center justify-between mb-4">
              <p className="text-[11px] font-ui font-bold uppercase tracking-[0.16em]" style={{color: 'var(--accent)'}}>
                Live Player Count
              </p>
              {mcStatus?.version && (
                <span className="text-[11px] font-mono-tabular text-theme-muted">{mcStatus.version}</span>
              )}
            </div>

            <div className="relative flex items-center gap-5 mb-5">
              {activeLogo ? (
                <img
                  src={activeLogo}
                  alt={settings.serverName}
                  referrerPolicy="no-referrer"
                  className="w-20 h-20 rounded-2xl object-cover border border-theme-strong shrink-0 shadow-lg"
                  style={{boxShadow: '0 0 24px -6px var(--bg-glow-1)'}}
                />
              ) : (
                <div
                  className="w-20 h-20 rounded-2xl flex items-center justify-center font-head text-3xl shrink-0 border border-theme-strong shadow-lg"
                  style={{
                    backgroundColor: 'var(--accent)',
                    color: 'var(--on-accent)',
                    boxShadow: '0 0 26px -4px var(--bg-glow-1)',
                  }}
                >
                  {settings.serverName.charAt(0).toUpperCase() || 'M'}
                </div>
              )}
              <div className="min-w-0">
                <div className="font-head text-4xl sm:text-5xl font-mono-tabular text-theme leading-none">
                  <span>{mcStatus?.online ? onlineNow : 0}</span>
                  <span className="opacity-35 mx-1.5">/</span>
                  <span className="opacity-55">{mcStatus?.online ? maxPlayers : '—'}</span>
                </div>
                <p className="text-xs font-ui text-theme-muted mt-2">
                  {mcStatus?.online ? 'Players active in-game' : 'Waiting for server response'}
                </p>
              </div>
            </div>

            <div className="h-2.5 rounded-full bg-theme-input overflow-hidden mb-4 border border-theme">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${capacityPct}%`,
                  backgroundColor: 'var(--accent)',
                  boxShadow: '0 0 14px var(--accent)',
                }}
              />
            </div>

            {mcStatus?.motd && mcStatus.motd.length > 0 && (
              <div className="rounded-xl border border-theme bg-theme-input p-3 font-mono-tabular text-xs text-theme text-center space-y-0.5 mb-3">
                {mcStatus.motd.map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            )}

            {mcStatus?.playersList && mcStatus.playersList.length > 0 && (
              <div>
                <p className="text-[11px] font-ui uppercase tracking-wider text-theme-muted mb-2">Online Players</p>
                <div className="flex flex-wrap gap-1.5">
                  {mcStatus.playersList.slice(0, 12).map((name) => (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-theme bg-theme-input text-xs font-ui text-theme"
                    >
                      <img
                        src={`https://mc-heads.net/avatar/${encodeURIComponent(name)}/32`}
                        alt={name}
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 rounded-sm"
                      />
                      <span>{name}</span>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Server Highlights Strip */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 py-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              icon: <Zap className="w-5 h-5" style={{color: 'var(--accent)'}} />,
              title: 'Instant Checkout',
              desc: 'Fast verified rank, coin & key delivery straight to your username.',
            },
            {
              icon: <Gamepad2 className="w-5 h-5" style={{color: 'var(--accent)'}} />,
              title: 'Java & Bedrock',
              desc: 'Cross-play ready so friends on PC and mobile play together.',
            },
            {
              icon: <ShieldCheck className="w-5 h-5" style={{color: 'var(--accent)'}} />,
              title: 'Manual Proof Review',
              desc: 'Every payment screenshot & Transaction ID is checked safely.',
            },
            {
              icon: <Sparkles className="w-5 h-5" style={{color: 'var(--accent)'}} />,
              title: 'Live 5s Sync',
              desc: 'Real-time player count & Discord member stats always up to date.',
            },
          ].map((item, i) => (
            <div
              key={i}
              className="rounded-2xl border border-theme bg-theme-card p-5 backdrop-blur-md animate-card-rise"
              style={{animationDelay: `${i * 75}ms`}}
            >
              <div className="w-10 h-10 rounded-xl border border-theme bg-theme-input flex items-center justify-center mb-3">
                {item.icon}
              </div>
              <h3 className="font-head text-base text-theme">{item.title}</h3>
              <p className="text-xs text-theme-muted mt-1 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured & Luminous Packages Showcase */}
      {showcasePackages.length > 0 && (
        <section className="max-w-[1240px] mx-auto px-4 sm:px-8 py-12">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-7 border-b border-theme pb-5">
            <div>
              <p className="text-xs font-ui font-bold uppercase tracking-[0.16em] mb-2 inline-flex items-center gap-1.5" style={{color: 'var(--accent)'}}>
                <Crown className="w-3.5 h-3.5" />
                <span>Featured Ranks & Bundles</span>
              </p>
              <h2 className="font-head text-2xl sm:text-4xl text-theme">Most Popular in Store</h2>
              <p className="text-sm text-theme-muted mt-1 max-w-xl">
                Unlock glowing perks, bonus coins, and crate keys in {settings.country === 'Bangladesh' ? '৳' : '₹'}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/store')}
              className="px-4 py-2.5 rounded-xl border border-theme-strong bg-theme-card text-xs font-ui font-bold text-theme hover:opacity-90 inline-flex items-center gap-1.5"
            >
              <span>Explore All Packages</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {showcasePackages.map((pkg, idx) => {
              const cat = categories.find((c) => c.id === pkg.categoryId) || categories[0];
              if (!cat) return null;
              return (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  idx={idx}
                  category={cat}
                  country={settings.country}
                  onOpen={() => navigate(`/store/${cat.slug}/${pkg.slug}`)}
                  onBuyNow={() => onBuyNow(pkg.id)}
                  onAddToCart={() => onAddToCart(pkg.id)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* Store Categories Showcase */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-7 border-b border-theme pb-5">
          <div>
            <p className="text-xs font-ui font-bold uppercase tracking-[0.16em] mb-2" style={{color: 'var(--accent)'}}>
              Server Store · {settings.country === 'Bangladesh' ? '৳' : '₹'}
            </p>
            <h2 className="font-head text-2xl sm:text-4xl text-theme">Store Categories</h2>
            <p className="text-sm text-theme-muted mt-1 max-w-xl">
              Support {settings.serverName} and browse all active categories.
            </p>
          </div>
          <span className="text-xs font-ui text-theme-muted">{onlineNow} players online</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {categories.map((cat, idx) => {
            const count = packages.filter((p) => p.categoryId === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/store/${cat.slug}`)}
                className="text-left rounded-2xl border border-theme bg-theme-card hover:border-theme-strong p-6 flex flex-col gap-2 backdrop-blur-md card-3d animate-card-rise"
                style={{
                  animationDelay: `${idx * 65}ms`,
                }}
              >
                <span className="text-[11px] font-ui font-bold uppercase tracking-wider" style={{color: 'var(--accent)'}}>
                  {count} {count === 1 ? 'package' : 'packages'}
                </span>
                <h3 className="font-head text-xl text-theme">{cat.name}</h3>
                <p className="text-sm text-theme-muted line-clamp-2">
                  {cat.description || `Browse ${cat.name} packages.`}
                </p>
                <span className="mt-auto pt-3 text-xs font-ui font-bold" style={{color: 'var(--accent)'}}>
                  Open {cat.name} →
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Store Search */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 py-8">
        <div className="mb-5">
          <p className="text-xs font-ui font-bold uppercase tracking-[0.16em] mb-2" style={{color: 'var(--accent)'}}>
            Find Anything
          </p>
          <h2 className="font-head text-2xl sm:text-3xl text-theme mb-1">Search the store</h2>
          <p className="text-sm text-theme-muted">Type a rank, coin bundle, or crate key name to jump straight to it.</p>
        </div>

        <div className="relative mb-5">
          <Search className="w-4 h-4 text-theme-muted absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ranks, coins, keys..."
            aria-label="Search the store"
            className="w-full rounded-2xl border border-theme bg-theme-card pl-11 pr-4 py-3.5 text-sm text-theme placeholder:text-theme-muted/60 focus:outline-none focus:border-theme-strong backdrop-blur-md"
          />
        </div>

        {trimmedQuery && (
          <div className="mb-6">
            {searchMatches.length === 0 ? (
              <p className="text-sm text-theme-muted">No packages match &ldquo;{searchQuery}&rdquo;.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchMatches.map((pkg) => {
                  const cat = categories.find((c) => c.id === pkg.categoryId);
                  return (
                    <button
                      key={pkg.id}
                      type="button"
                      onClick={() => navigate(`/store/${cat?.slug || pkg.categoryId}/${pkg.slug}`)}
                      className="text-left rounded-xl border border-theme bg-theme-card hover:border-theme-strong p-4 transition-all"
                      style={{boxShadow: `0 10px 26px -14px ${pkg.color}66`}}
                    >
                      <span className="block text-[11px] font-ui uppercase tracking-wider" style={{color: pkg.color}}>
                        {cat?.name || pkg.categoryId}
                      </span>
                      <span className="block font-head text-base text-theme mt-0.5">{pkg.name}</span>
                      <span className="block text-xs font-ui font-semibold text-theme-muted mt-1 font-mono-tabular">
                        {formatMoney(getPackagePrice(pkg, settings.country), settings.country)}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* How to Join */}
      <section className="max-w-[1240px] mx-auto px-4 sm:px-8 py-10">
        <h2 className="font-head text-2xl sm:text-3xl text-theme mb-6">How to join</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            `Open Minecraft (${settings.serverEdition === 'bedrock' ? 'Bedrock Edition' : 'Java Edition'}).`,
            'Go to Multiplayer and click Add Server.',
            `Paste ${settings.serverIp} and press Join Server.`,
          ].map((step, i) => (
            <div key={i} className="rounded-2xl border border-theme bg-theme-card p-5 backdrop-blur-md">
              <span className="block font-head text-3xl mb-2" style={{color: 'var(--accent)'}}>
                0{i + 1}
              </span>
              <p className="text-sm text-theme-muted">{step}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      {faq.length > 0 && (
        <section className="max-w-[960px] mx-auto px-4 sm:px-8 py-10">
          <p className="text-xs font-ui font-bold uppercase tracking-[0.16em] mb-2" style={{color: 'var(--accent)'}}>
            Help Center
          </p>
          <h2 className="font-head text-2xl sm:text-3xl text-theme mb-6">Questions, answered</h2>
          <div className="space-y-3">
            {faq.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={idx} className="rounded-2xl border border-theme bg-theme-card overflow-hidden backdrop-blur-md">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-ui font-semibold text-theme"
                  >
                    <span className="flex items-center gap-3">
                      <span className="text-xs font-mono-tabular" style={{color: 'var(--accent)'}}>
                        0{idx + 1}
                      </span>
                      <span>{item.q}</span>
                    </span>
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                  </button>
                  {isOpen && <div className="px-5 pb-4 pl-12 text-sm text-theme-muted leading-relaxed">{item.a}</div>}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Admin-Published Installable App Section (Bottom of Homepage) */}
      <PwaInstallSection settings={settings} pwa={settings.pwa} onNotify={onNotify} />
    </main>
  );
}
