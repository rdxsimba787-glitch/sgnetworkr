import {Minus, Plus, ShoppingBag, Trash2, X} from 'lucide-react';
import type {CartItem, CountryMode, StoreCategory, StorePackage} from '../types';
import {formatMoney, getPackagePrice} from '../utils/currency';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: CartItem[];
  packages: StorePackage[];
  categories: StoreCategory[];
  country: CountryMode;
  onUpdateQty: (packageId: string, qty: number) => void;
  onRemove: (packageId: string) => void;
  onClear: () => void;
  onCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  cart,
  packages,
  categories,
  country,
  onUpdateQty,
  onRemove,
  onClear,
  onCheckout,
}: CartDrawerProps) {
  if (!open) return null;

  const resolved = cart
    .map((item) => {
      const pkg = packages.find((p) => p.id === item.packageId);
      if (!pkg) return null;
      const cat = categories.find((c) => c.id === pkg.categoryId);
      return {item, pkg, categoryName: cat?.name || pkg.categoryId};
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const total = resolved.reduce((sum, row) => sum + getPackagePrice(row.pkg, country) * row.item.qty, 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cartModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[88vh] flex flex-col rounded-2xl border border-theme-strong bg-theme-card p-6 shadow-2xl backdrop-blur-xl">
        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="w-5 h-5" style={{color: 'var(--accent)'}} />
            <h2 id="cartModalTitle" className="font-head text-lg text-theme">
              Your Cart
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl border border-theme bg-theme-input flex items-center justify-center text-theme-muted hover:text-theme"
            aria-label="Close cart"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {resolved.length === 0 ? (
          <div className="rounded-xl border border-dashed border-theme bg-theme-input p-8 text-center">
            <p className="text-sm text-theme-muted mb-4">
              Your cart is empty. Add a rank, coin pack, or key bundle to get started.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-theme-strong bg-theme-surface text-sm font-ui text-theme hover:opacity-90"
            >
              Browse Store
            </button>
          </div>
        ) : (
          <>
            <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
              {resolved.map(({item, pkg, categoryName}) => {
                const unit = getPackagePrice(pkg, country);
                return (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-theme bg-theme-input p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{backgroundColor: pkg.color}}
                          aria-hidden="true"
                        />
                        <p className="font-head text-sm text-theme truncate">{pkg.name}</p>
                      </div>
                      <p className="text-xs text-theme-muted mt-0.5">
                        {categoryName} · {formatMoney(unit, country)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center gap-1 rounded-lg border border-theme bg-theme-surface p-0.5">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(pkg.id, Math.max(1, item.qty - 1))}
                          className="w-7 h-7 rounded-md flex items-center justify-center text-theme hover:opacity-80"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-mono-tabular font-semibold text-theme">
                          {item.qty}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(pkg.id, Math.min(20, item.qty + 1))}
                          className="w-7 h-7 rounded-md flex items-center justify-center text-theme hover:opacity-80"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(pkg.id)}
                        className="w-8 h-8 rounded-lg flex items-center justify-center text-theme-muted hover:text-red-500 hover:bg-red-500/10"
                        aria-label={`Remove ${pkg.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-4 border-t border-theme space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-ui uppercase tracking-wider text-theme-muted">Total</span>
                <span className="font-head text-xl font-mono-tabular text-theme">{formatMoney(total, country)}</span>
              </div>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={onClear}
                  className="px-4 py-3 rounded-xl border border-theme bg-theme-input text-xs font-ui font-semibold text-theme hover:border-theme-strong"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={onCheckout}
                  className="flex-1 py-3 px-4 rounded-xl font-ui font-bold text-sm"
                  style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                >
                  Proceed to Payment
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
