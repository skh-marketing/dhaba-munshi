import { AlertTriangle, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { StockId, StockItem } from '../types';

interface TopKpiStripProps {
  totalSale: number;
  totalProfit: number;
  totalOrders: number;
  pendingOrdersCount: number;
  lowStockItems: StockItem[];
  onRestock: (stockId: StockId) => void;
  onJumpToKitchen: () => void;
}

export function TopKpiStrip({
  totalSale,
  totalProfit,
  totalOrders,
  pendingOrdersCount,
  lowStockItems,
  onRestock,
  onJumpToKitchen,
}: TopKpiStripProps) {
  return (
    <section aria-label="Aaj Ki Summary" className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        {/* Card 1: Aaj Ki Sale */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">Aaj Ki Sale</p>
            <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
              Rs. {totalSale.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">Cash + Udhaar total</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0 text-orange-600">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        {/* Card 2: Aaj Ka Profit */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">Aaj Ka Profit</p>
            <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-emerald-700 tabular-nums tracking-tight">
              Rs. {totalProfit.toLocaleString()}
            </p>
            <p className="mt-1 text-xs text-slate-500">Kharche nikal ke bachat</p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center shrink-0 text-emerald-700">
            <TrendingUp className="w-6 h-6" />
          </div>
        </div>

        {/* Card 3: Total Orders */}
        <button
          type="button"
          onClick={onJumpToKitchen}
          className="bg-white border border-slate-200 hover:border-orange-300 rounded-2xl p-4 sm:p-5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
        >
          <div className="min-w-0">
            <p className="text-sm font-medium text-slate-500">Total Orders</p>
            <p className="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums tracking-tight">
              {totalOrders}
            </p>
            <p className="mt-1 text-xs font-semibold text-orange-600">
              {pendingOrdersCount > 0
                ? `${pendingOrdersCount} Kitchen mein pending hain`
                : 'Sab orders ready hain'}
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0 text-slate-700">
            <Receipt className="w-6 h-6" />
          </div>
        </button>
      </div>

      {/* Red Low-Stock Alert Strip */}
      {lowStockItems.length > 0 && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-base font-bold text-red-800">
                {lowStockItems.map((s) => s.lowWarningText).join(' · ')}
              </p>
              <p className="text-xs sm:text-sm text-red-700 tabular-nums">
                {lowStockItems
                  .map((s) => `${s.name}: ${s.quantity.toFixed(1)} ${s.unit} bacha hai`)
                  .join(' | ')}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {lowStockItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onRestock(item.id)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.98] text-white text-sm font-bold transition-all cursor-pointer whitespace-nowrap"
              >
                +{item.restockStep} {item.unit} {item.name} Add Karein
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
