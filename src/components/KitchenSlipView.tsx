import { useState } from 'react';
import { CheckCircle2, Clock, Printer, Utensils } from 'lucide-react';
import { Order } from '../types';

interface KitchenSlipViewProps {
  orders: Order[];
  onMarkReady: (orderId: string) => void;
}

export function KitchenSlipView({ orders, onMarkReady }: KitchenSlipViewProps) {
  const [filter, setFilter] = useState<'all' | 'pending' | 'ready'>('all');

  const pendingCount = orders.filter((o) => o.status === 'pending').length;
  const readyCount = orders.filter((o) => o.status === 'ready').length;

  const sortedOrders = [...orders].sort((a, b) => {
    if (a.status !== b.status) {
      return a.status === 'pending' ? -1 : 1;
    }
    return b.tokenNo - a.tokenNo;
  });

  const visibleOrders =
    filter === 'all' ? sortedOrders : sortedOrders.filter((o) => o.status === filter);

  const sourceLabel = (source: Order['source']) => {
    if (source === 'qr') return 'QR Menu';
    if (source === 'voice') return 'Voice Order';
    return 'Counter';
  };

  return (
    <div className="space-y-5">
      {/* Header & Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Kitchen Slip Board
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Naya order aate hi slip yahan aati hai. Taiyar hone par "Order Ready Hai" dabayen.
          </p>
        </div>

        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl shrink-0">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'all'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Sab ({orders.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('pending')}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'pending'
                ? 'bg-orange-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pending ({pendingCount})
          </button>
          <button
            type="button"
            onClick={() => setFilter('ready')}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer whitespace-nowrap ${
              filter === 'ready'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Ready ({readyCount})
          </button>
        </div>
      </div>

      {/* Slips Grid */}
      {visibleOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <Utensils className="w-10 h-10 text-slate-400 mx-auto mb-3" />
          <p className="text-lg font-bold text-slate-900">Koi slip maujood nahi hai</p>
          <p className="text-sm text-slate-500 mt-1">
            QR Menu ya Voice Order se naya order dalen, slip foran yahan aa jayegi.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {visibleOrders.map((order) => {
            const isPending = order.status === 'pending';
            return (
              <article
                key={order.id}
                className={`rounded-2xl border overflow-hidden flex flex-col justify-between transition-colors ${
                  isPending
                    ? 'bg-white border-orange-300'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div>
                  {/* Slip Top Bar */}
                  <div
                    className={`px-5 py-4 border-b flex items-start justify-between gap-3 ${
                      isPending
                        ? 'bg-orange-50 border-orange-200'
                        : 'bg-emerald-50/60 border-emerald-200'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-mono font-semibold text-slate-600 tabular-nums">
                        TOKEN #{order.tokenNo} · {sourceLabel(order.source)}
                      </p>
                      <h3 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                        {order.tableLabel}
                      </h3>
                    </div>

                    <div className="text-right shrink-0">
                      <div
                        className={`inline-flex items-center gap-1.5 text-sm font-extrabold ${
                          isPending ? 'text-orange-700' : 'text-emerald-700'
                        }`}
                      >
                        {isPending ? (
                          <Clock className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>{isPending ? 'Pending' : 'Ready'}</span>
                      </div>
                      <p className="text-xs font-mono text-slate-600 mt-1 tabular-nums">
                        {order.timeLabel}
                      </p>
                    </div>
                  </div>

                  {/* Slip Items */}
                  <div className="p-5 space-y-3">
                    <ul className="divide-y divide-slate-100">
                      {order.items.map((item) => (
                        <li
                          key={`${order.id}-${item.menuItemId}`}
                          className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <span className="w-9 h-9 rounded-lg bg-slate-900 text-white font-mono text-base font-bold flex items-center justify-center shrink-0 tabular-nums">
                              {item.quantity}x
                            </span>
                            <span className="text-lg font-bold text-slate-900 truncate">
                              {item.name}
                            </span>
                          </div>
                          <span className="text-sm font-mono font-semibold text-slate-600 tabular-nums shrink-0">
                            Rs. {(item.price * item.quantity).toLocaleString()}
                          </span>
                        </li>
                      ))}
                    </ul>

                    <div className="pt-3 border-t border-dashed border-slate-300 flex items-center justify-between text-sm">
                      <span className="text-slate-600 font-medium">
                        {order.paymentMethod === 'cash'
                          ? 'Cash Payment'
                          : `Udhaar · ${order.udhaarName || 'Customer'}`}
                      </span>
                      <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                        Total Rs. {order.total.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="px-5 pb-5">
                  {isPending ? (
                    <button
                      type="button"
                      onClick={() => onMarkReady(order.id)}
                      className="w-full min-h-[52px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white text-base font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      Order Ready Hai
                    </button>
                  ) : (
                    <div className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm font-bold flex items-center justify-center gap-2">
                      <Printer className="w-4 h-4" />
                      Serve Ho Chuka / Ready
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
