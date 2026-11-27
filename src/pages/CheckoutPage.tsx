import {useState} from 'react';
import {ArrowLeft, Check, CheckCircle2, Copy, ShieldAlert, Upload, UserCheck} from 'lucide-react';
import {PaymentLogo} from '../components/PaymentLogo';
import type {
  CartItem,
  PaymentMethodId,
  PlayerUser,
  SiteSettings,
  StoreCategory,
  StoreOrder,
  StorePackage,
} from '../types';
import {fileToDataUrl, formatMoney, getPackagePrice, PAYMENT_BRANDS} from '../utils/currency';
import {smartApiFetch} from '../utils/apiClient';

interface CheckoutPageProps {
  settings: SiteSettings;
  categories: StoreCategory[];
  packages: StorePackage[];
  cart: CartItem[];
  user: PlayerUser | null;
  playerToken: string;
  onOpenAuth: () => void;
  onClearCart: () => void;
  onCopyText: (value: string, label: string) => void;
  navigate: (to: string) => void;
}

export function CheckoutPage({
  settings,
  categories,
  packages,
  cart,
  user,
  playerToken,
  onOpenAuth,
  onClearCart,
  onCopyText,
  navigate,
}: CheckoutPageProps) {
  const availableMethods: PaymentMethodId[] =
    settings.country === 'Bangladesh'
      ? (['bkash', 'nagad', 'rocket'] as PaymentMethodId[]).filter(
          (m) => settings.payments.bangladesh[m as 'bkash' | 'nagad' | 'rocket']?.enabled,
        )
      : (['paypal', 'upi'] as PaymentMethodId[]).filter(
          (m) => settings.payments.india[m as 'paypal' | 'upi']?.enabled,
        );

  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId | null>(availableMethods[0] || null);
  const [transactionId, setTransactionId] = useState('');
  const [proofDataUrl, setProofDataUrl] = useState('');
  const [proofName, setProofName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [submittedOrder, setSubmittedOrder] = useState<StoreOrder | null>(null);

  const effectiveMethod =
    selectedMethod && availableMethods.includes(selectedMethod) ? selectedMethod : availableMethods[0] || null;

  const resolved = cart
    .map((item) => {
      const pkg = packages.find((p) => p.id === item.packageId);
      if (!pkg) return null;
      const cat = categories.find((c) => c.id === pkg.categoryId);
      return {item, pkg, categoryName: cat?.name || pkg.categoryId};
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const totalAmount = resolved.reduce((sum, r) => sum + getPackagePrice(r.pkg, settings.country) * r.item.qty, 0);

  function getMethodDetails(method: PaymentMethodId) {
    if (settings.country === 'Bangladesh') {
      const cfg = settings.payments.bangladesh[method as 'bkash' | 'nagad' | 'rocket'];
      return {
        destinationLabel: `${PAYMENT_BRANDS[method].name} Number (${cfg.accountType || 'Personal'})`,
        destinationValue: cfg.number,
        instructions: cfg.instructions,
      };
    }
    if (method === 'paypal') {
      return {
        destinationLabel: 'PayPal Email Address',
        destinationValue: settings.payments.india.paypal.email,
        instructions: settings.payments.india.paypal.instructions,
      };
    }
    return {
      destinationLabel: 'UPI ID',
      destinationValue: settings.payments.india.upi.upiId,
      instructions: settings.payments.india.upi.instructions,
    };
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    if (file.size > 5 * 1024 * 1024) {
      setError('Screenshot must be under 5 MB');
      return;
    }
    try {
      const url = await fileToDataUrl(file);
      setProofDataUrl(url);
      setProofName(file.name);
    } catch {
      setError('Failed to read image file');
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!user || !playerToken) {
      onOpenAuth();
      return;
    }
    if (!effectiveMethod) {
      setError('No payment method is available');
      return;
    }
    if (!transactionId.trim()) {
      setError('Please enter your Transaction ID');
      return;
    }
    if (!proofDataUrl) {
      setError('Please upload your payment proof screenshot');
      return;
    }

    setSubmitting(true);
    try {
      const res = await smartApiFetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${playerToken}`,
        },
        body: JSON.stringify({
          items: resolved.map((r) => ({packageId: r.pkg.id, qty: r.item.qty})),
          paymentMethod: effectiveMethod,
          transactionId: transactionId.trim(),
          proofDataUrl,
        }),
      });
      const data = (await res.json()) as {order?: StoreOrder; error?: string};
      if (!res.ok || !data.order) {
        setError(data.error || 'Could not submit order');
        setSubmitting(false);
        return;
      }
      setSubmittedOrder(data.order);
      onClearCart();
    } catch {
      setError('Network error submitting order');
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedOrder) {
    return (
      <main className="relative z-10 max-w-2xl mx-auto px-4 sm:px-8 py-14">
        <div className="rounded-3xl border border-emerald-500/35 bg-emerald-500/10 p-8 text-center">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
          <h1 className="font-head text-3xl text-white mb-2">Order Submitted</h1>
          <p className="text-sm text-white/75 mb-6">
            Order <span className="font-mono-tabular font-bold text-white">{submittedOrder.id}</span> for{' '}
            <span className="font-bold text-white">{submittedOrder.mcUsername}</span> has been sent to the admin team
            for verification.
          </p>
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4 text-left text-sm space-y-2 mb-6">
            <div className="flex justify-between">
              <span className="text-white/60">Amount</span>
              <span className="font-mono-tabular font-bold text-white">
                {formatMoney(submittedOrder.totalAmount, submittedOrder.country)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Payment Method</span>
              <span className="font-ui font-semibold text-white">
                {PAYMENT_BRANDS[submittedOrder.paymentMethod].name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Transaction ID</span>
              <span className="font-mono-tabular text-white">{submittedOrder.transactionId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-white/60">Status</span>
              <span className="text-amber-300 font-ui font-semibold uppercase text-xs">Pending Review</span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/orders')}
              className="px-5 py-3 rounded-xl font-ui font-bold text-sm"
              style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
            >
              View My Orders
            </button>
            <button
              type="button"
              onClick={() => navigate('/store')}
              className="px-5 py-3 rounded-xl border border-white/15 bg-white/5 font-ui font-semibold text-sm text-white hover:bg-white/10"
            >
              Back to Store
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (resolved.length === 0) {
    return (
      <main className="relative z-10 max-w-2xl mx-auto px-4 sm:px-8 py-14 text-center">
        <div className="rounded-3xl border border-white/15 bg-white/[0.04] p-10">
          <h1 className="font-head text-2xl text-white mb-2">Nothing in your checkout</h1>
          <p className="text-sm text-white/65 mb-6">Pick a rank, coin pack, or key bundle from the store first.</p>
          <button
            type="button"
            onClick={() => navigate('/store')}
            className="px-6 py-3 rounded-xl font-ui font-bold text-sm"
            style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
          >
            Browse Store
          </button>
        </div>
      </main>
    );
  }

  const brand = effectiveMethod ? PAYMENT_BRANDS[effectiveMethod] : null;
  const details = effectiveMethod ? getMethodDetails(effectiveMethod) : null;

  return (
    <main className="relative z-10 max-w-[1100px] mx-auto px-4 sm:px-8 py-10">
      <button
        type="button"
        onClick={() => navigate('/store')}
        className="inline-flex items-center gap-2 text-xs font-ui font-semibold text-theme-muted hover:text-theme mb-6 px-3 py-1.5 rounded-lg border border-theme bg-theme-card"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Store
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Left: Order Summary + Player Account Verification */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl border border-theme-strong bg-theme-card p-6 backdrop-blur-md">
            <h1 className="font-head text-2xl text-theme mb-4">Order Summary</h1>
            <div className="space-y-3 mb-5">
              {resolved.map(({item, pkg, categoryName}) => (
                <div
                  key={pkg.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-theme bg-theme-input p-3"
                >
                  <div className="min-w-0">
                    <p className="font-head text-sm text-theme truncate">
                      {pkg.name} × {item.qty}
                    </p>
                    <p className="text-xs text-theme-muted">{categoryName}</p>
                  </div>
                  <span className="font-mono-tabular text-sm font-semibold text-theme shrink-0">
                    {formatMoney(getPackagePrice(pkg, settings.country) * item.qty, settings.country)}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-theme pt-4 flex items-center justify-between">
              <span className="text-xs font-ui uppercase tracking-wider text-theme-muted">Total Payable</span>
              <span className="font-head text-2xl font-mono-tabular text-theme">
                {formatMoney(totalAmount, settings.country)}
              </span>
            </div>
          </div>

          <div className="rounded-2xl border border-theme-strong bg-theme-card p-6 backdrop-blur-md">
            <h2 className="font-ui font-bold text-sm uppercase tracking-wider text-theme-muted mb-3">
              Minecraft Delivery Account
            </h2>
            {user ? (
              <div className="flex items-center gap-3 rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3.5">
                <img
                  src={`https://mc-heads.net/avatar/${encodeURIComponent(user.mcUsername)}/64`}
                  alt={user.mcUsername}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-lg shrink-0"
                />
                <div className="min-w-0">
                  <p className="font-head text-sm text-theme truncate">{user.mcUsername}</p>
                  <p className="text-xs text-emerald-500 font-semibold flex items-center gap-1">
                    <Check className="w-3.5 h-3.5" /> Signed in with server username
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-theme-muted leading-relaxed">
                  Enter your exact Minecraft server username before placing an order (no password needed).
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="w-full py-3 px-4 rounded-xl font-ui font-bold text-sm inline-flex items-center justify-center gap-2"
                  style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
                >
                  <UserCheck className="w-4 h-4" />
                  Enter Username to Order
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Right: Payment Method Selection + Dedicated Branded Payment Page */}
        <div className="lg:col-span-7 space-y-5">
          <div className="rounded-2xl border border-theme-strong bg-theme-card p-6 backdrop-blur-md">
            <h2 className="font-head text-xl text-theme mb-1">
              Select Payment Method ({settings.country})
            </h2>
            <p className="text-xs text-theme-muted mb-4">
              Choose an active payment option below to view payment instructions.
            </p>

            {availableMethods.length === 0 ? (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-500">
                All payment methods for {settings.country} are currently turned off by the admin. Please check back soon
                or contact staff on Discord.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {availableMethods.map((method) => {
                  const b = PAYMENT_BRANDS[method];
                  const isActive = effectiveMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      onClick={() => setSelectedMethod(method)}
                      className="text-left rounded-2xl border p-3.5 flex items-center gap-3 transition-all"
                      style={{
                        borderColor: isActive ? b.primary : 'var(--stroke)',
                        backgroundColor: isActive ? b.surface : 'var(--input-bg)',
                      }}
                    >
                      <PaymentLogo method={method} className="w-10 h-10" />
                      <div className="min-w-0">
                        <p className="font-head text-sm text-theme">{b.name}</p>
                        <p className="text-[11px] text-theme-muted truncate">{b.subtitle}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Dedicated Provider-Colored Payment Screen */}
          {brand && details && (
            <form
              onSubmit={handleSubmit}
              className="rounded-3xl border p-6 sm:p-7 space-y-5 transition-colors"
              style={{
                borderColor: brand.border,
                background: `linear-gradient(155deg, ${brand.surface}, rgba(10, 10, 14, 0.92))`,
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
                <div className="flex items-center gap-3.5">
                  <PaymentLogo method={brand.id} className="w-12 h-12" />
                  <div>
                    <h2 className="font-head text-2xl text-white">Pay with {brand.name}</h2>
                    <p className="text-xs text-white/70">{brand.subtitle}</p>
                  </div>
                </div>
                <div
                  className="px-4 py-2 rounded-xl font-head text-lg font-mono-tabular"
                  style={{backgroundColor: brand.primary, color: brand.textOnPrimary}}
                >
                  {formatMoney(totalAmount, settings.country)}
                </div>
              </div>

              <div className="rounded-2xl border border-white/15 bg-black/35 p-4 space-y-3">
                <p className="text-xs font-ui uppercase tracking-wider text-white/60">How to pay</p>
                <p className="text-sm text-white/85 leading-relaxed">{details.instructions}</p>

                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3">
                  <div className="min-w-0">
                    <span className="block text-[11px] font-ui uppercase tracking-wider text-white/55">
                      {details.destinationLabel}
                    </span>
                    <span className="block font-mono-tabular font-bold text-base sm:text-lg text-white break-all">
                      {details.destinationValue || 'Not configured'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCopyText(details.destinationValue, details.destinationLabel)}
                    className="px-4 py-2 rounded-xl text-xs font-ui font-bold inline-flex items-center gap-1.5 shrink-0"
                    style={{backgroundColor: brand.primary, color: brand.textOnPrimary}}
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                </div>

                <div className="text-xs text-white/75">
                  Exact amount to send:{' '}
                  <strong className="font-mono-tabular text-white">{formatMoney(totalAmount, settings.country)}</strong>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 rounded-xl border border-red-500/35 bg-red-500/15 px-4 py-3 text-xs text-red-200">
                  <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="tnxInput" className="block text-xs font-ui uppercase tracking-wider text-white/75 mb-1.5">
                    Transaction ID (Tnx ID)
                  </label>
                  <input
                    id="tnxInput"
                    type="text"
                    required
                    maxLength={100}
                    value={transactionId}
                    onChange={(e) => setTransactionId(e.target.value)}
                    placeholder="e.g. 9G7H2K1L8P"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-3 text-sm font-mono-tabular text-white placeholder:text-white/35 focus:outline-none focus:border-white/45"
                  />
                </div>

                <div>
                  <label htmlFor="proofUpload" className="block text-xs font-ui uppercase tracking-wider text-white/75 mb-1.5">
                    Payment Screenshot (Proof)
                  </label>
                  <label
                    htmlFor="proofUpload"
                    className="flex items-center justify-center gap-2 w-full rounded-xl border border-dashed border-white/25 bg-black/30 px-3.5 py-3 text-xs font-ui font-semibold text-white/85 cursor-pointer hover:border-white/45"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="truncate">{proofName || 'Upload screenshot (PNG/JPG)'}</span>
                    <input
                      id="proofUpload"
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>

              {proofDataUrl && (
                <div className="rounded-xl border border-white/15 bg-black/30 p-3 flex items-center gap-3">
                  <img
                    src={proofDataUrl}
                    alt="Uploaded payment proof"
                    className="w-16 h-16 rounded-lg object-cover border border-white/15"
                  />
                  <div className="text-xs text-white/75">
                    <p className="font-semibold text-white">Screenshot attached</p>
                    <p className="truncate max-w-[260px] text-white/55">{proofName}</p>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-xl font-ui font-bold text-sm transition-opacity disabled:opacity-60"
                style={{backgroundColor: brand.primary, color: brand.textOnPrimary}}
              >
                {submitting
                  ? 'Submitting Order...'
                  : user
                    ? `Submit ${brand.name} Order (${formatMoney(totalAmount, settings.country)})`
                    : 'Sign Up / Sign In & Submit Order'}
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}
