import {useEffect, useState} from 'react';
import {CheckCircle2, Clock, XCircle, UserCheck} from 'lucide-react';
import type {PlayerUser, StoreOrder} from '../types';
import {formatMoney, PAYMENT_BRANDS} from '../utils/currency';
import {smartApiFetch} from '../utils/apiClient';

interface OrdersPageProps {
  user: PlayerUser | null;
  playerToken: string;
  onOpenAuth: () => void;
  navigate: (to: string) => void;
}

export function OrdersPage({user, playerToken, onOpenAuth, navigate}: OrdersPageProps) {
  const [orders, setOrders] = useState<StoreOrder[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!playerToken) {
      setOrders([]);
      return;
    }
    let active = true;
    setLoading(true);
    smartApiFetch('/api/orders/mine', {
      headers: {Authorization: `Bearer ${playerToken}`},
    })
      .then((r) => r.json())
      .then((d: {orders?: StoreOrder[]}) => {
        if (active && Array.isArray(d.orders)) setOrders(d.orders);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [playerToken]);

  if (!user) {
    return (
      <main className="relative z-10 max-w-2xl mx-auto px-4 sm:px-8 py-14 text-center">
        <div className="rounded-3xl border border-theme-strong bg-theme-card p-10 backdrop-blur-md">
          <UserCheck className="w-10 h-10 mx-auto mb-3" style={{color: 'var(--accent)'}} />
          <h1 className="font-head text-2xl text-theme mb-2">Sign in to view your orders</h1>
          <p className="text-sm text-theme-muted mb-6">
            Continue with your Minecraft server username to track pending, completed, or rejected store orders.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-6 py-3 rounded-xl font-ui font-bold text-sm"
            style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
          >
            Enter Username
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="relative z-10 max-w-[1000px] mx-auto px-4 sm:px-8 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-ui font-bold uppercase tracking-[0.16em] mb-1" style={{color: 'var(--accent)'}}>
            Player Account · {user.mcUsername}
          </p>
          <h1 className="font-head text-3xl text-theme">My Store Orders</h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/store')}
          className="px-4 py-2.5 rounded-xl font-ui font-bold text-xs"
          style={{backgroundColor: 'var(--accent)', color: 'var(--on-accent)'}}
        >
          Browse Store
        </button>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((n) => (
            <div key={n} className="h-24 rounded-2xl border border-theme bg-theme-card animate-pulse" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-theme bg-theme-card p-10 text-center text-sm text-theme-muted">
          You have not placed any orders yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="rounded-2xl border border-theme bg-theme-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 backdrop-blur-md"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-tabular font-bold text-sm text-theme">{order.id}</span>
                  <span className="text-theme-muted">·</span>
                  <span className="text-xs font-ui text-theme-muted">
                    {PAYMENT_BRANDS[order.paymentMethod]?.name || order.paymentMethod}
                  </span>
                  <span className="text-theme-muted">·</span>
                  <span className="text-xs font-mono-tabular text-theme-muted">Tnx: {order.transactionId}</span>
                </div>
                <p className="text-sm text-theme">
                  {order.items.map((i) => `${i.name} ×${i.qty}`).join(', ')}
                </p>
                {order.adminNote && <p className="text-xs text-theme-muted">Admin note: {order.adminNote}</p>}
              </div>

              <div className="flex items-center gap-4 shrink-0">
                <span className="font-head text-lg font-mono-tabular text-theme">
                  {formatMoney(order.totalAmount, order.country)}
                </span>

                {order.status === 'completed' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-ui font-bold text-emerald-500">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Completed
                  </span>
                ) : order.status === 'rejected' ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-500/15 border border-red-500/35 text-xs font-ui font-bold text-red-500">
                    <XCircle className="w-3.5 h-3.5" /> Rejected
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-xs font-ui font-bold text-amber-500">
                    <Clock className="w-3.5 h-3.5" /> Pending
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
