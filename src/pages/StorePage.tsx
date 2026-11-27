import {ArrowLeft, Check, ShoppingBag} from 'lucide-react';
import {PackageCard} from '../components/PackageCard';
import type {SiteSettings, StoreCategory, StorePackage} from '../types';
import {formatMoney, getPackagePrice} from '../utils/currency';

interface StorePageProps {
  settings: SiteSettings;
  categories: StoreCategory[];
  packages: StorePackage[];
  categorySlug?: string;
  packageSlug?: string;
  navigate: (to: string) => void;
  onAddToCart: (packageId: string) => void;
  onBuyNow: (packageId: string) => void;
}

export function StorePage({
  settings,
  categories,
  packages,
  categorySlug,
  packageSlug,
  navigate,
  onAddToCart,
  onBuyNow,
}: StorePageProps) {
  const activeCategory = categorySlug
    ? categories.find((c) => c.slug === categorySlug || c.id === categorySlug) || null
    : null;

  const activePackage =
    activeCategory && packageSlug
      ? packages.find((p) => p.categoryId === activeCategory.id && p.slug === packageSlug) || null
      : null;

  return (
    <main className="relative z-10 max-w-[1240px] mx-auto px-4 sm:px-8 py-10">
      {/* Header + Category Tabs */}
      <div className="mb-8">
        <p className="text-xs font-ui font-bold uppercase tracking-[0.16em] mb-2" style={{color: 'var(--accent)'}}>
          {settings.serverName} Store · {settings.country === 'Bangladesh' ? 'Bangladesh (৳)' : 'India (₹)'}
        </p>
        <h1 className="font-head text-3xl sm:text-5xl text-theme mb-2">
          {activePackage ? activePackage.name : activeCategory ? activeCategory.name : 'Store'}
        </h1>
        <p className="text-theme-muted max-w-2xl text-sm sm:text-base">
          {activePackage
            ? activePackage.tagline
            : activeCategory
              ? activeCategory.description
              : 'Browse every category and package available on the server.'}
        </p>

        <div className="flex flex-wrap gap-2.5 mt-6">
          <button
            type="button"
            onClick={() => navigate('/store')}
            className={`px-4 py-2 rounded-xl text-xs font-ui font-semibold border ${
              !activeCategory
                ? 'border-transparent btn-3d'
                : 'border-theme bg-[#100d15] text-white/80 hover:text-white btn-3d-ghost'
            }`}
            style={!activeCategory ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined}
          >
            Browse All
          </button>
          {categories.map((cat) => {
            const isSelected = activeCategory?.id === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/store/${cat.slug}`)}
                className={`px-4 py-2 rounded-xl text-xs font-ui font-semibold border ${
                  isSelected
                    ? 'border-transparent btn-3d'
                    : 'border-theme bg-[#100d15] text-white/80 hover:text-white btn-3d-ghost'
                }`}
                style={isSelected ? {backgroundColor: 'var(--accent)', color: 'var(--on-accent)'} : undefined}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Package Detail View */}
      {activeCategory && activePackage ? (
        <section
          className="relative overflow-hidden rounded-3xl border p-6 sm:p-8 max-w-3xl card-3d animate-card-rise"
          style={{
            borderColor: `${activePackage.color}99`,
            boxShadow: `0 22px 48px -12px rgba(0,0,0,0.92), 0 0 28px -8px ${activePackage.color}60, inset 0 1px 0 ${activePackage.color}88`,
            background:
              activePackage.cardBgEnabled && activePackage.cardBgUrl
                ? '#07060a'
                : `linear-gradient(165deg, color-mix(in srgb, ${activePackage.color} 18%, #0d0a12) 0%, #09070d 50%, #060508 100%)`,
          }}
        >
          {activePackage.cardBgEnabled && activePackage.cardBgUrl && (
            <>
              <img
                src={activePackage.cardBgUrl}
                alt={`${activePackage.name} background`}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(8,8,12,0.58) 0%, rgba(8,8,12,0.82) 60%, rgba(8,8,12,0.95) 100%)',
                }}
              />
            </>
          )}

          <div className="relative z-10">
            <button
              type="button"
              onClick={() => navigate(`/store/${activeCategory.slug}`)}
              className="inline-flex items-center gap-2 text-xs font-ui font-semibold text-white/85 hover:text-white mb-6 px-3 py-1.5 rounded-lg border border-white/15 bg-black/40"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to {activeCategory.name}
            </button>

            <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
              <div className="flex items-center gap-4">
                {activePackage.cornerLogoEnabled && activePackage.cornerLogoUrl && (
                  <img
                    src={activePackage.cornerLogoUrl}
                    alt={`${activePackage.name} logo`}
                    referrerPolicy="no-referrer"
                    className="w-14 h-14 rounded-full object-cover border-2 shrink-0"
                    style={{
                      borderColor: activePackage.color,
                      boxShadow: `0 0 20px ${activePackage.color}88`,
                    }}
                  />
                )}
                <div>
                  {activePackage.badge && (
                    <span
                      className="inline-block px-3 py-1 rounded-full text-[11px] font-ui font-bold uppercase tracking-wider text-white mb-2"
                      style={{backgroundColor: activePackage.color}}
                    >
                      {activePackage.badge}
                    </span>
                  )}
                  <h2 className="font-head text-3xl sm:text-4xl text-white">{activePackage.name}</h2>
                </div>
              </div>
              <div className="font-head text-3xl font-mono-tabular text-white">
                {formatMoney(getPackagePrice(activePackage, settings.country), settings.country)}
              </div>
            </div>

            {activePackage.tagline && <p className="text-white/80 mb-6">{activePackage.tagline}</p>}

            {activePackage.perks.length > 0 && (
              <div className="mb-8">
                <h3 className="font-ui font-bold text-sm uppercase tracking-wider text-white/70 mb-3">
                  What you receive
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activePackage.perks.map((perk, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 rounded-xl border border-white/15 bg-black/35 px-3.5 py-2.5 text-sm text-white/95"
                    >
                      <Check className="w-4 h-4 shrink-0 mt-0.5" style={{color: activePackage.color}} />
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onBuyNow(activePackage.id)}
                className="px-6 py-3.5 rounded-xl font-ui font-bold text-sm text-white btn-3d"
                style={{
                  backgroundColor: activePackage.color,
                  boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 4px 0 rgba(0,0,0,0.45), 0 10px 26px -6px ${activePackage.color}99`,
                }}
              >
                Buy Now · {formatMoney(getPackagePrice(activePackage, settings.country), settings.country)}
              </button>
              <button
                type="button"
                onClick={() => onAddToCart(activePackage.id)}
                className="px-6 py-3.5 rounded-xl border border-white/25 bg-[#14111a] font-ui font-semibold text-sm text-white hover:bg-white/15 inline-flex items-center gap-2 btn-3d-ghost"
              >
                <ShoppingBag className="w-4 h-4" />
                Add to Cart
              </button>
            </div>
          </div>
        </section>
      ) : activeCategory ? (
        /* Single Category View */
        (() => {
          const catPkgs = packages
            .filter((p) => p.categoryId === activeCategory.id)
            .sort((a, b) => a.position - b.position);
          if (catPkgs.length === 0) {
            return (
              <div className="rounded-2xl border border-dashed border-theme bg-theme-card p-10 text-center text-sm text-theme-muted">
                No packages added to {activeCategory.name} yet.
              </div>
            );
          }
          return (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {catPkgs.map((pkg, idx) => (
                <PackageCard
                  key={pkg.id}
                  pkg={pkg}
                  idx={idx}
                  category={activeCategory}
                  country={settings.country}
                  onOpen={() => navigate(`/store/${activeCategory.slug}/${pkg.slug}`)}
                  onBuyNow={() => onBuyNow(pkg.id)}
                  onAddToCart={() => onAddToCart(pkg.id)}
                />
              ))}
            </div>
          );
        })()
      ) : (
        /* Browse All Categories */
        <div className="space-y-12">
          {categories.map((cat) => {
            const catPkgs = packages
              .filter((p) => p.categoryId === cat.id)
              .sort((a, b) => a.position - b.position);
            if (catPkgs.length === 0) return null;
            return (
              <section key={cat.id}>
                <div className="flex items-center justify-between gap-4 border-b border-theme pb-3 mb-6">
                  <div>
                    <h2 className="font-head text-2xl text-theme">{cat.name}</h2>
                    {cat.description && <p className="text-xs text-theme-muted mt-0.5">{cat.description}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate(`/store/${cat.slug}`)}
                    className="text-xs font-ui font-bold whitespace-nowrap"
                    style={{color: 'var(--accent)'}}
                  >
                    View {cat.name} ({catPkgs.length}) →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {catPkgs.map((pkg, idx) => (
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
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </main>
  );
}
