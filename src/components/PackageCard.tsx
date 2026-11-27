import {Check, ShoppingBag} from 'lucide-react';
import type {CountryMode, StoreCategory, StorePackage} from '../types';
import {formatMoney, getPackagePrice} from '../utils/currency';

interface PackageCardProps {
  pkg: StorePackage;
  idx: number;
  category: StoreCategory;
  country: CountryMode;
  onOpen: () => void;
  onBuyNow: () => void;
  onAddToCart: () => void;
}

export function PackageCard({
  pkg,
  idx,
  country,
  onOpen,
  onBuyNow,
  onAddToCart,
}: PackageCardProps) {
  const price = getPackagePrice(pkg, country);
  const boxColor = pkg.color || '#ef4444';
  const showCustomBg = Boolean(pkg.cardBgEnabled && pkg.cardBgUrl);
  const showCornerLogo = Boolean(pkg.cornerLogoEnabled && pkg.cornerLogoUrl);

  return (
    <article
      onClick={onOpen}
      className="group relative overflow-hidden cursor-pointer rounded-2xl border p-6 flex flex-col card-3d animate-card-rise"
      style={{
        animationDelay: `${idx * 65}ms`,
        borderColor: `${boxColor}99`,
        boxShadow: showCustomBg
          ? `0 20px 44px -14px rgba(0,0,0,0.92), 0 0 24px -8px ${boxColor}55`
          : `0 20px 46px -12px rgba(0,0,0,0.9), 0 0 28px -8px ${boxColor}58, inset 0 1px 0 ${boxColor}90`,
        background: showCustomBg
          ? '#08070b'
          : `linear-gradient(165deg, color-mix(in srgb, ${boxColor} 20%, #0d0a12) 0%, #09070d 48%, #060508 100%)`,
      }}
    >
      {/* Optional Admin-Uploaded Package Background Image OR Crisp Dark Gradient + Corner Glow */}
      {showCustomBg ? (
        <>
          <img
            src={pkg.cardBgUrl}
            alt={`${pkg.name} background`}
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(6,5,9,0.58) 0%, rgba(6,5,9,0.88) 52%, rgba(6,5,9,0.97) 100%)',
            }}
          />
        </>
      ) : (
        <div
          className="absolute -top-24 -right-24 w-48 h-48 rounded-full pointer-events-none blur-3xl opacity-30 group-hover:opacity-55 transition-opacity duration-300"
          style={{backgroundColor: boxColor}}
        />
      )}

      {/* Content */}
      <div className="relative z-10 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-3">
          {showCornerLogo ? (
            <div
              className="w-10 h-10 rounded-full overflow-hidden border-2 shrink-0 bg-black/70"
              style={{
                borderColor: boxColor,
                boxShadow: `0 0 18px ${boxColor}88`,
              }}
            >
              <img
                src={pkg.cornerLogoUrl}
                alt={`${pkg.name} logo`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          ) : (
            <span
              className="px-2.5 py-1 rounded-lg bg-black/75 border text-[11px] font-mono-tabular font-bold text-white"
              style={{borderColor: `${boxColor}66`}}
            >
              {String(idx + 1).padStart(2, '0')}
            </span>
          )}

          <div className="flex items-center gap-1.5">
            {pkg.amountBadge && (
              <span className="px-2.5 py-0.5 rounded-md bg-black/70 border border-white/20 text-[11px] font-ui font-bold text-white">
                {pkg.amountBadge}
              </span>
            )}
            {(pkg.badge || pkg.featured) && (
              <span
                className="px-2.5 py-0.5 rounded-md text-[10px] font-ui font-bold uppercase tracking-wider text-white shadow-md"
                style={{
                  backgroundColor: boxColor,
                  boxShadow: `0 4px 14px ${boxColor}77`,
                }}
              >
                {pkg.badge || 'Popular'}
              </span>
            )}
          </div>
        </div>

        <h3 className="font-head text-xl text-white mb-1 drop-shadow-sm">{pkg.name}</h3>
        {pkg.tagline && <p className="text-sm text-white/80 mb-4">{pkg.tagline}</p>}

        <div className="mb-5">
          <span
            className="font-head text-2xl sm:text-3xl font-mono-tabular text-white drop-shadow"
            style={!showCustomBg ? {textShadow: `0 0 20px ${boxColor}66`} : undefined}
          >
            {formatMoney(price, country)}
          </span>
        </div>

        {pkg.perks.length > 0 && (
          <ul className="space-y-2 mb-6 text-sm text-white/95 flex-1">
            {pkg.perks.map((perk, pIdx) => (
              <li key={pIdx} className="flex items-start gap-2.5">
                <span
                  className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 mt-0.5"
                  style={{
                    backgroundColor: `${boxColor}55`,
                    color: '#ffffff',
                    boxShadow: `0 0 8px ${boxColor}66`,
                  }}
                >
                  <Check className="w-3 h-3" />
                </span>
                <span>{perk}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-auto grid grid-cols-1 gap-2.5" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={onBuyNow}
            className="w-full py-3 px-4 rounded-xl font-ui font-bold text-sm text-white btn-3d"
            style={{
              backgroundColor: boxColor,
              boxShadow: `inset 0 1px 0 rgba(255,255,255,0.35), 0 4px 0 rgba(0,0,0,0.45), 0 10px 26px -4px ${boxColor}88`,
            }}
          >
            Buy Now
          </button>
          <button
            type="button"
            onClick={onAddToCart}
            className="w-full py-2.5 px-4 rounded-xl border border-white/25 bg-[#14111a] font-ui font-semibold text-xs text-white hover:bg-white/15 inline-flex items-center justify-center gap-1.5 btn-3d-ghost"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Add to Cart
          </button>
        </div>
      </div>
    </article>
  );
}
