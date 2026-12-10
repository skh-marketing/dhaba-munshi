import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Minus,
  Moon,
  Plus,
  RotateCcw,
} from 'lucide-react';
import { MenuItem, StockId, StockItem } from '../types';
import { buildDailyReportMessage, getWhatsAppShareUrl } from '../utils/whatsapp';

interface StockAndReportViewProps {
  stockItems: StockItem[];
  onAdjustStock: (stockId: StockId, delta: number) => void;
  totalSale: number;
  totalProfit: number;
  totalOrders: number;
  cashSale: number;
  udhaarSale: number;
  biryaniCount: number;
  chaiCount: number;
  topSellingItem: { item: MenuItem; count: number };
  onResetDemo: () => void;
}

export function StockAndReportView({
  stockItems,
  onAdjustStock,
  totalSale,
  totalProfit,
  totalOrders,
  cashSale,
  udhaarSale,
  biryaniCount,
  chaiCount,
  topSellingItem,
  onResetDemo,
}: StockAndReportViewProps) {
  const [copiedReport, setCopiedReport] = useState(false);

  const lowStockNames = stockItems
    .filter((s) => s.quantity <= s.lowThreshold)
    .map((s) => s.name);

  const reportSummaryLine = `Aj Sale Rs. ${totalSale.toLocaleString()}, Biryani ${biryaniCount}, Chai ${chaiCount} cup, Profit Rs. ${totalProfit.toLocaleString()}`;

  const whatsappReportText = buildDailyReportMessage({
    totalSale,
    totalProfit,
    totalOrders,
    cashSale,
    udhaarSale,
    biryaniCount,
    chaiCount,
    topItemName: topSellingItem.item.name,
    topItemCount: topSellingItem.count,
    lowStockNames,
  });

  const handleCopyReport = async () => {
    try {
      await navigator.clipboard.writeText(whatsappReportText);
      setCopiedReport(true);
      setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore if blocked
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 7 cols: Simple Dhaba Stock */}
      <section className="lg:col-span-7 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            Dhaba Stock (Kitchen Maal)
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Jab Biryani ya Chai bikti hai to Chicken, Rice, Patti aur Cheeni khud kam hoti hai.
          </p>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {stockItems.map((stock) => {
              const isLow = stock.quantity <= stock.lowThreshold;
              const maxBar = Math.max(stock.lowThreshold * 4, stock.quantity);
              const fillPct = Math.min(100, Math.round((stock.quantity / maxBar) * 100));

              return (
                <article
                  key={stock.id}
                  className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 ${
                    isLow ? 'bg-red-50 border-red-300' : 'bg-slate-50/70 border-slate-200'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-lg font-extrabold text-slate-900">{stock.name}</h3>
                        <p className="text-xs text-slate-500">{stock.romanNote}</p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                          isLow ? 'text-red-700' : 'text-emerald-700'
                        }`}
                      >
                        {isLow ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        {isLow ? 'Kam Hai' : 'Theek Hai'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-baseline gap-1.5">
                      <span
                        className={`text-3xl font-extrabold tabular-nums ${
                          isLow ? 'text-red-700' : 'text-slate-900'
                        }`}
                      >
                        {stock.quantity.toFixed(1)}
                      </span>
                      <span className="text-sm font-bold text-slate-600">{stock.unit}</span>
                      <span className="text-xs text-slate-500 ml-auto tabular-nums">
                        Alert &lt; {stock.lowThreshold} {stock.unit}
                      </span>
                    </div>

                    <div className="mt-2 w-full h-2.5 bg-white border border-slate-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isLow ? 'bg-red-600' : 'bg-emerald-600'
                        }`}
                        style={{ width: `${fillPct}%` }}
                      />
                    </div>

                    {isLow && (
                      <p className="mt-2.5 text-sm font-extrabold text-red-700">
                        {stock.lowWarningText}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onAdjustStock(stock.id, -1)}
                      aria-label={`${stock.name} 1 ${stock.unit} kam karein`}
                      className="min-h-[44px] px-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-slate-800 text-sm font-bold flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Minus className="w-4 h-4" />1 {stock.unit}
                    </button>
                    <button
                      type="button"
                      onClick={() => onAdjustStock(stock.id, stock.restockStep)}
                      className={`flex-1 min-h-[44px] px-3 rounded-xl text-white text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer ${
                        isLow
                          ? 'bg-red-600 hover:bg-red-700'
                          : 'bg-orange-600 hover:bg-orange-700'
                      }`}
                    >
                      <Plus className="w-4 h-4" />
                      +{stock.restockStep} {stock.unit} Bharayen
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Right 5 cols: Raat Ki Daily Report */}
      <section className="lg:col-span-5 space-y-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-orange-600 flex items-center gap-1.5">
                <Moon className="w-4 h-4" />
                Raat Ko Hisab Band Karein
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                Aaj Ki Daily Report
              </h2>
            </div>
          </div>

          {/* Exact Headline Summary Sentence requested */}
          <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4">
            <p className="text-xs font-bold text-orange-700">Munshi Khulasa</p>
            <p className="mt-1 text-lg sm:text-xl font-extrabold text-slate-900 leading-snug tabular-nums">
              {reportSummaryLine}
            </p>
          </div>

          {/* Clean tabular breakdown */}
          <dl className="divide-y divide-slate-100 text-sm sm:text-base">
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-600">Total Sale</dt>
              <dd className="font-extrabold text-slate-900 tabular-nums">
                Rs. {totalSale.toLocaleString()}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-600">Cash Sale</dt>
              <dd className="font-bold text-slate-900 tabular-nums">
                Rs. {cashSale.toLocaleString()}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-600">Udhaar Sale</dt>
              <dd className="font-bold text-orange-600 tabular-nums">
                Rs. {udhaarSale.toLocaleString()}
              </dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-600">Biryani Biki</dt>
              <dd className="font-bold text-slate-900 tabular-nums">{biryaniCount} plate</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-600">Chai Biki</dt>
              <dd className="font-bold text-slate-900 tabular-nums">{chaiCount} cup</dd>
            </div>
            <div className="py-2.5 flex items-center justify-between">
              <dt className="text-slate-600 font-semibold">Saaf Profit</dt>
              <dd className="text-xl font-extrabold text-emerald-700 tabular-nums">
                Rs. {totalProfit.toLocaleString()}
              </dd>
            </div>
          </dl>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <a
              href={getWhatsAppShareUrl(whatsappReportText)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-extrabold text-sm flex items-center justify-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              WhatsApp pe Report Bhejen
            </a>
            <button
              type="button"
              onClick={handleCopyReport}
              className="min-h-[50px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedReport ? (
                <Check className="w-4 h-4 text-emerald-600" />
              ) : (
                <Copy className="w-4 h-4" />
              )}
              {copiedReport ? 'Copy Ho Gayi!' : 'Report Copy Karein'}
            </button>
          </div>
        </div>

        {/* Reset Demo Data helper */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold text-slate-900">Naya Din / Demo Reset</p>
            <p className="text-xs text-slate-500">
              Shuru ke sample orders aur stock wapas layen
            </p>
          </div>
          <button
            type="button"
            onClick={onResetDemo}
            className="min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-300 hover:bg-slate-100 text-slate-800 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
            Reset Karein
          </button>
        </div>
      </section>
    </div>
  );
}
