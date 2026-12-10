import { Award, Banknote, BookOpen, Check, Clock, ArrowRight } from 'lucide-react';
import { MenuItem, Order } from '../types';

interface MalikDashboardViewProps {
  menuItems: MenuItem[];
  orders: Order[];
  cashSale: number;
  udhaarSale: number;
  pendingOrdersCount: number;
  itemCounts: Record<string, number>;
  topSellingItem: { item: MenuItem; count: number };
  onMarkUdhaarPaid: (orderId: string) => void;
  onJumpToKitchen: () => void;
}

export function MalikDashboardView({
  menuItems,
  orders,
  cashSale,
  udhaarSale,
  pendingOrdersCount,
  itemCounts,
  topSellingItem,
  onMarkUdhaarPaid,
  onJumpToKitchen,
}: MalikDashboardViewProps) {
  const unpaidUdhaarOrders = orders.filter(
    (o) => o.paymentMethod === 'udhaar' && !o.udhaarPaid
  );

  const rankedItems = menuItems
    .map((item) => ({
      item,
      count: itemCounts[item.id] ?? 0,
      revenue: (itemCounts[item.id] ?? 0) * item.price,
    }))
    .sort((a, b) => b.count - a.count);

  const maxCount = Math.max(1, rankedItems[0]?.count ?? 1);

  return (
    <div className="space-y-6">
      {/* Hero Highlight: Sab Se Zyada Bikne Wala Item */}
      <div className="bg-gradient-to-r from-orange-600 to-orange-500 rounded-2xl p-5 sm:p-6 text-white flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
            <Award className="w-8 h-8 text-white" />
          </div>
          <div>
            <p className="text-sm font-semibold text-orange-100">
              Sab Se Zyada Bikne Wala Item
            </p>
            <h2 className="text-2xl sm:text-3xl font-extrabold mt-0.5 text-balance">
              Aj {topSellingItem.item.name} {topSellingItem.count}{' '}
              {topSellingItem.item.unitLabel} biki — Sab se zyada
            </h2>
          </div>
        </div>
        <div className="bg-white/15 border border-white/25 rounded-xl px-4 py-3 text-left md:text-right shrink-0">
          <p className="text-xs font-medium text-orange-100">Is item ki kamai</p>
          <p className="text-2xl font-extrabold tabular-nums">
            Rs. {(topSellingItem.count * topSellingItem.item.price).toLocaleString()}
          </p>
        </div>
      </div>

      {/* 3 Secondary Metric Cards: Cash Sale, Udhaar Sale, Pending Orders */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">Cash Sale</span>
            <Banknote className="w-5 h-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            Rs. {cashSale.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">Galle mein maujood naqad raqam</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">Udhaar Sale</span>
            <BookOpen className="w-5 h-5 text-orange-600" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-orange-600 tabular-nums">
            Rs. {udhaarSale.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {unpaidUdhaarOrders.length} active khata entries
          </p>
        </div>

        <button
          type="button"
          onClick={onJumpToKitchen}
          className="bg-white border border-slate-200 hover:border-orange-300 rounded-2xl p-5 text-left transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-500">Pending Orders</span>
            <Clock className="w-5 h-5 text-orange-600" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {pendingOrdersCount}
          </p>
          <p className="mt-1 text-xs font-semibold text-orange-600 flex items-center gap-1">
            Kitchen Board kholen <ArrowRight className="w-3.5 h-3.5" />
          </p>
        </button>
      </div>

      {/* 2-Column Split: Item-Wise Bikri + Udhaar Khata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Item-wise sale ranking */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">Aaj Ka Item Hisab</h3>
              <p className="text-sm text-slate-500">Har dish ki bikri aur total kamai</p>
            </div>
          </div>

          <div className="mt-4 space-y-4">
            {rankedItems.map(({ item, count, revenue }) => {
              const pct = Math.round((count / maxCount) * 100);
              return (
                <div key={item.id} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-3 text-sm sm:text-base">
                    <span className="font-bold text-slate-900">{item.name}</span>
                    <span className="font-mono text-slate-700 tabular-nums">
                      <strong className="text-slate-900">{count}</strong> {item.unitLabel} · Rs.{' '}
                      {revenue.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-orange-500 rounded-full transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Udhaar Khata Panel */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between">
          <div>
            <div className="pb-3 border-b border-slate-100">
              <h3 className="text-xl font-extrabold text-slate-900">Udhaar Khata</h3>
              <p className="text-sm text-slate-500">
                Jin customers ka udhaar baqi hai — milne par Wasool dabayen
              </p>
            </div>

            {unpaidUdhaarOrders.length === 0 ? (
              <div className="py-10 text-center">
                <Check className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
                <p className="text-base font-bold text-slate-900">Koi Udhaar Baqi Nahi</p>
                <p className="text-sm text-slate-500 mt-1">Sab customers ne payment kar di hai.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100 mt-2">
                {unpaidUdhaarOrders.map((order) => (
                  <li
                    key={order.id}
                    className="py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <p className="text-base font-bold text-slate-900 truncate">
                        {order.udhaarName || 'Customer'}
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {order.tableLabel} · Token #{order.tokenNo} · {order.timeLabel}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-base font-extrabold text-orange-600 tabular-nums">
                        Rs. {order.total.toLocaleString()}
                      </span>
                      <button
                        type="button"
                        onClick={() => onMarkUdhaarPaid(order.id)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        Wasool Karein
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
