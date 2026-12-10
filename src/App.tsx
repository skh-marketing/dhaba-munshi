/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ClipboardList,
  Mic,
  Package,
  UtensilsCrossed,
} from 'lucide-react';
import {
  INITIAL_MENU_ITEMS,
  INITIAL_ORDERS,
  INITIAL_SHIFT_BASELINE,
  INITIAL_STOCK,
} from './data/initialData';
import {
  AppTab,
  CartItem,
  MenuItem,
  Order,
  OrderItem,
  PaymentMethod,
  StockId,
  StockItem,
} from './types';
import { formatTimeNow, getNextTokenNumber } from './utils/whatsapp';
import { TopKpiStrip } from './components/TopKpiStrip';
import { QrMenuView } from './components/QrMenuView';
import { KitchenSlipView } from './components/KitchenSlipView';
import { MalikDashboardView } from './components/MalikDashboardView';
import { StockAndReportView } from './components/StockAndReportView';
import { VoiceOrderModal } from './components/VoiceOrderModal';

const STORAGE_KEY = 'dhaba_munshi_state_v1';

interface StoredState {
  orders: Order[];
  stockItems: StockItem[];
}

function loadInitialState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredState>;
      if (Array.isArray(parsed.orders) && Array.isArray(parsed.stockItems)) {
        return {
          orders: parsed.orders,
          stockItems: parsed.stockItems,
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return {
    orders: INITIAL_ORDERS,
    stockItems: INITIAL_STOCK,
  };
}

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);

  const [activeTab, setActiveTab] = useState<AppTab>('menu');
  const [orders, setOrders] = useState<Order[]>(initial.orders);
  const [stockItems, setStockItems] = useState<StockItem[]>(initial.stockItems);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedTable, setSelectedTable] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const t = params.get('table');
      if (t) return `Table ${t}`;
    }
    return 'Table 3';
  });
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ orders, stockItems }));
    } catch {
      // ignore storage errors
    }
  }, [orders, stockItems]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  };

  // Live computed totals combining earlier shift baseline + live orders
  const metrics = useMemo(() => {
    const itemCounts: Record<string, number> = { ...INITIAL_SHIFT_BASELINE.itemCounts };
    let liveSale = 0;
    let liveProfit = 0;
    let liveCash = 0;
    let liveUdhaar = 0;

    for (const order of orders) {
      liveSale += order.total;
      liveProfit += order.profit;
      if (order.paymentMethod === 'cash' || order.udhaarPaid) {
        liveCash += order.total;
      } else {
        liveUdhaar += order.total;
      }
      for (const item of order.items) {
        itemCounts[item.menuItemId] = (itemCounts[item.menuItemId] ?? 0) + item.quantity;
      }
    }

    const totalSale = INITIAL_SHIFT_BASELINE.totalSale + liveSale;
    const totalProfit = INITIAL_SHIFT_BASELINE.totalProfit + liveProfit;
    const cashSale = INITIAL_SHIFT_BASELINE.cashSale + liveCash;
    const udhaarSale = INITIAL_SHIFT_BASELINE.udhaarSale + liveUdhaar;
    const totalOrders = INITIAL_SHIFT_BASELINE.ordersCount + orders.length;
    const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;

    // Top selling item
    let topItem = INITIAL_MENU_ITEMS[0];
    let topCount = 0;
    for (const m of INITIAL_MENU_ITEMS) {
      const c = itemCounts[m.id] ?? 0;
      if (c > topCount) {
        topCount = c;
        topItem = m;
      }
    }

    const biryaniCount = itemCounts['chicken_biryani'] ?? 0;
    const chaiCount = itemCounts['chai'] ?? 0;

    return {
      totalSale,
      totalProfit,
      cashSale,
      udhaarSale,
      totalOrders,
      pendingOrdersCount,
      itemCounts,
      topSellingItem: { item: topItem, count: topCount },
      biryaniCount,
      chaiCount,
    };
  }, [orders]);

  const lowStockItems = useMemo(
    () => stockItems.filter((s) => s.quantity <= s.lowThreshold),
    [stockItems]
  );

  // Deduct stock based on order items
  const deductStockForItems = (orderedItems: { menuItem: MenuItem; quantity: number }[]) => {
    const deductions: Partial<Record<StockId, number>> = {};
    for (const { menuItem, quantity } of orderedItems) {
      for (const usage of menuItem.recipe) {
        deductions[usage.stockId] = (deductions[usage.stockId] ?? 0) + usage.amount * quantity;
      }
    }

    setStockItems((prev) =>
      prev.map((stock) => {
        const used = deductions[stock.id] ?? 0;
        if (used === 0) return stock;
        return {
          ...stock,
          quantity: Math.max(0, Number((stock.quantity - used).toFixed(2))),
        };
      })
    );
  };

  const handleAddToCart = (menuItemId: string) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.menuItemId === menuItemId);
      if (existing) {
        return prev.map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menuItemId, quantity: 1 }];
    });
  };

  const handleUpdateCartQty = (menuItemId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menuItemId === menuItemId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const handlePlaceOrderFromCart = (params: {
    tableLabel: string;
    paymentMethod: PaymentMethod;
    udhaarName?: string;
    source: 'qr' | 'counter';
  }) => {
    const resolvedItems: { menuItem: MenuItem; quantity: number }[] = [];
    for (const c of cart) {
      const menuItem = INITIAL_MENU_ITEMS.find((m) => m.id === c.menuItemId);
      if (menuItem) {
        resolvedItems.push({ menuItem, quantity: c.quantity });
      }
    }
    if (resolvedItems.length === 0) return null;

    const orderItems: OrderItem[] = resolvedItems.map(({ menuItem, quantity }) => ({
      menuItemId: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      cost: menuItem.cost,
      quantity,
      unitLabel: menuItem.unitLabel,
    }));

    const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const profit = orderItems.reduce((sum, i) => sum + (i.price - i.cost) * i.quantity, 0);
    const tokenNo = getNextTokenNumber(orders);

    const newOrder: Order = {
      id: `ord-${tokenNo}-${Date.now()}`,
      tokenNo,
      tableLabel: params.tableLabel,
      items: orderItems,
      total,
      profit,
      paymentMethod: params.paymentMethod,
      udhaarName: params.udhaarName,
      udhaarPaid: false,
      status: 'pending',
      source: params.source,
      createdAt: new Date().toISOString(),
      timeLabel: formatTimeNow(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    deductStockForItems(resolvedItems);
    setCart([]);
    showToast(`Token #${tokenNo} (${params.tableLabel}) Kitchen Slip mein bhej diya!`);

    return {
      tokenNo,
      total,
      items: orderItems.map((i) => ({
        name: i.name,
        quantity: i.quantity,
        price: i.price,
        unitLabel: i.unitLabel,
      })),
    };
  };

  const handleConfirmVoiceOrder = (params: {
    tableLabel: string;
    items: { menuItem: MenuItem; quantity: number }[];
  }): number => {
    const orderItems: OrderItem[] = params.items.map(({ menuItem, quantity }) => ({
      menuItemId: menuItem.id,
      name: menuItem.name,
      price: menuItem.price,
      cost: menuItem.cost,
      quantity,
      unitLabel: menuItem.unitLabel,
    }));

    const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const profit = orderItems.reduce((sum, i) => sum + (i.price - i.cost) * i.quantity, 0);
    const tokenNo = getNextTokenNumber(orders);

    const newOrder: Order = {
      id: `ord-${tokenNo}-${Date.now()}`,
      tokenNo,
      tableLabel: params.tableLabel,
      items: orderItems,
      total,
      profit,
      paymentMethod: 'cash',
      status: 'pending',
      source: 'voice',
      createdAt: new Date().toISOString(),
      timeLabel: formatTimeNow(),
    };

    setOrders((prev) => [newOrder, ...prev]);
    deductStockForItems(params.items);
    showToast(`Voice Order #${tokenNo} (${params.tableLabel}) Kitchen mein add ho gaya!`);
    return tokenNo;
  };

  const handleMarkOrderReady = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: 'ready' } : o))
    );
    showToast('Order Ready mark ho gaya!');
  };

  const handleMarkUdhaarPaid = (orderId: string) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, udhaarPaid: true } : o))
    );
    showToast('Udhaar wasool ho gaya — Cash Sale mein shamil!');
  };

  const handleAdjustStock = (stockId: StockId, delta: number) => {
    setStockItems((prev) =>
      prev.map((s) =>
        s.id === stockId
          ? { ...s, quantity: Math.max(0, Number((s.quantity + delta).toFixed(1))) }
          : s
      )
    );
    if (delta > 0) {
      showToast('Stock update ho gaya!');
    }
  };

  const handleQuickRestock = (stockId: StockId) => {
    const target = stockItems.find((s) => s.id === stockId);
    if (!target) return;
    handleAdjustStock(stockId, target.restockStep);
  };

  const handleResetDemo = () => {
    setOrders(INITIAL_ORDERS);
    setStockItems(INITIAL_STOCK);
    setCart([]);
    localStorage.removeItem(STORAGE_KEY);
    showToast('Demo data wapas reset ho gaya!');
  };

  const navItems: { id: AppTab; label: string; mobileLabel: string }[] = [
    { id: 'menu', label: 'QR Menu', mobileLabel: 'QR Menu' },
    {
      id: 'kitchen',
      label:
        metrics.pendingOrdersCount > 0
          ? `Kitchen Slip (${metrics.pendingOrdersCount})`
          : 'Kitchen Slip',
      mobileLabel: 'Kitchen',
    },
    { id: 'dashboard', label: 'Malik Dashboard', mobileLabel: 'Malik' },
    { id: 'stock', label: 'Stock & Report', mobileLabel: 'Stock' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Top Bar (3-zone contract: Wordmark | Nav Links | 1 Primary CTA) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setActiveTab('menu');
            }}
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-orange-600 whitespace-nowrap shrink-0 font-display"
          >
            Dhaba-Munshi
          </a>

          {/* Zone 2: Desktop single-line nav links */}
          <nav
            aria-label="Main Navigation"
            className="hidden md:flex items-center gap-6 text-sm font-bold"
          >
            {navItems.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-orange-600 text-orange-600'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action (MIC Voice Order) */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setVoiceModalOpen(true)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white text-sm font-extrabold flex items-center gap-2 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Mic className="w-4 h-4" />
              Voice Order
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 pb-28 md:pb-10 space-y-6">
        {/* Top 3 Big Cards: Aaj Ki Sale, Aaj Ka Profit, Total Orders + Low Stock Strip */}
        <TopKpiStrip
          totalSale={metrics.totalSale}
          totalProfit={metrics.totalProfit}
          totalOrders={metrics.totalOrders}
          pendingOrdersCount={metrics.pendingOrdersCount}
          lowStockItems={lowStockItems}
          onRestock={handleQuickRestock}
          onJumpToKitchen={() => setActiveTab('kitchen')}
        />

        {/* Active Tab Workspace */}
        {activeTab === 'menu' && (
          <QrMenuView
            menuItems={INITIAL_MENU_ITEMS}
            cart={cart}
            selectedTable={selectedTable}
            onSelectTable={setSelectedTable}
            onAddToCart={handleAddToCart}
            onUpdateQty={handleUpdateCartQty}
            onClearCart={() => setCart([])}
            onPlaceOrder={handlePlaceOrderFromCart}
            onGoToKitchen={() => setActiveTab('kitchen')}
          />
        )}

        {activeTab === 'kitchen' && (
          <KitchenSlipView orders={orders} onMarkReady={handleMarkOrderReady} />
        )}

        {activeTab === 'dashboard' && (
          <MalikDashboardView
            menuItems={INITIAL_MENU_ITEMS}
            orders={orders}
            cashSale={metrics.cashSale}
            udhaarSale={metrics.udhaarSale}
            pendingOrdersCount={metrics.pendingOrdersCount}
            itemCounts={metrics.itemCounts}
            topSellingItem={metrics.topSellingItem}
            onMarkUdhaarPaid={handleMarkUdhaarPaid}
            onJumpToKitchen={() => setActiveTab('kitchen')}
          />
        )}

        {activeTab === 'stock' && (
          <StockAndReportView
            stockItems={stockItems}
            onAdjustStock={handleAdjustStock}
            totalSale={metrics.totalSale}
            totalProfit={metrics.totalProfit}
            totalOrders={metrics.totalOrders}
            cashSale={metrics.cashSale}
            udhaarSale={metrics.udhaarSale}
            biryaniCount={metrics.biryaniCount}
            chaiCount={metrics.chaiCount}
            topSellingItem={metrics.topSellingItem}
            onResetDemo={handleResetDemo}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb Zone, <=15% viewport height) */}
      <nav
        aria-label="Mobile Navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 h-16 grid grid-cols-4 items-center"
      >
        <button
          type="button"
          onClick={() => setActiveTab('menu')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
            activeTab === 'menu' ? 'text-orange-600' : 'text-slate-500'
          }`}
        >
          <UtensilsCrossed className="w-5 h-5" />
          <span>QR Menu</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('kitchen')}
          className={`h-full relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
            activeTab === 'kitchen' ? 'text-orange-600' : 'text-slate-500'
          }`}
        >
          <ClipboardList className="w-5 h-5" />
          <span>
            Kitchen{metrics.pendingOrdersCount > 0 ? ` (${metrics.pendingOrdersCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('dashboard')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
            activeTab === 'dashboard' ? 'text-orange-600' : 'text-slate-500'
          }`}
        >
          <BarChart3 className="w-5 h-5" />
          <span>Malik</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('stock')}
          className={`h-full flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
            activeTab === 'stock' ? 'text-orange-600' : 'text-slate-500'
          }`}
        >
          <Package className="w-5 h-5" />
          <span>Stock{lowStockItems.length > 0 ? ' (!)' : ''}</span>
        </button>
      </nav>

      {/* Voice Order & Stock Query Modal */}
      <VoiceOrderModal
        isOpen={voiceModalOpen}
        onClose={() => setVoiceModalOpen(false)}
        menuItems={INITIAL_MENU_ITEMS}
        stockItems={stockItems}
        onConfirmVoiceOrder={handleConfirmVoiceOrder}
      />

      {/* Non-blocking feedback toast */}
      {toastMessage && (
        <div
          role="status"
          className="fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-50 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-lg text-sm font-bold max-w-sm"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
