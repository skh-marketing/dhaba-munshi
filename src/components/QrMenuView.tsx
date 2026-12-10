import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  Minus,
  Plus,
  QrCode,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { CartItem, MenuCategory, MenuItem, PaymentMethod } from '../types';
import { buildWhatsAppOrderMessage, getWhatsAppShareUrl } from '../utils/whatsapp';
import { DishVisual } from './DishVisual';

const CATEGORIES: ('All' | MenuCategory)[] = ['All', 'Biryani', 'Burger', 'Chai', 'Fast Food'];

const TABLE_OPTIONS = [
  'Table 1',
  'Table 2',
  'Table 3',
  'Table 4',
  'Table 5',
  'Table 6',
  'Parcel / Takeaway',
];

interface QrMenuViewProps {
  menuItems: MenuItem[];
  cart: CartItem[];
  selectedTable: string;
  onSelectTable: (table: string) => void;
  onAddToCart: (menuItemId: string) => void;
  onUpdateQty: (menuItemId: string, delta: number) => void;
  onClearCart: () => void;
  onPlaceOrder: (params: {
    tableLabel: string;
    paymentMethod: PaymentMethod;
    udhaarName?: string;
    source: 'qr' | 'counter';
  }) => { tokenNo: number; total: number; items: { name: string; quantity: number; price: number; unitLabel: string }[] } | null;
  onGoToKitchen: () => void;
}

export function QrMenuView({
  menuItems,
  cart,
  selectedTable,
  onSelectTable,
  onAddToCart,
  onUpdateQty,
  onClearCart,
  onPlaceOrder,
  onGoToKitchen,
}: QrMenuViewProps) {
  const [activeCategory, setActiveCategory] = useState<'All' | MenuCategory>('All');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [udhaarName, setUdhaarName] = useState('');
  const [showMobileCart, setShowMobileCart] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [qrTableNumber, setQrTableNumber] = useState('3');
  const [whatsappPreview, setWhatsappPreview] = useState<{
    message: string;
    tokenNo: number;
    tableLabel: string;
  } | null>(null);
  const [copiedMsg, setCopiedMsg] = useState(false);

  const filteredItems =
    activeCategory === 'All'
      ? menuItems
      : menuItems.filter((item) => item.category === activeCategory);

  const cartDetails = cart
    .map((c) => {
      const item = menuItems.find((m) => m.id === c.menuItemId);
      return item ? { item, quantity: c.quantity } : null;
    })
    .filter((entry): entry is { item: MenuItem; quantity: number } => entry !== null);

  const cartTotalCount = cartDetails.reduce((sum, entry) => sum + entry.quantity, 0);
  const cartTotalAmount = cartDetails.reduce(
    (sum, entry) => sum + entry.item.price * entry.quantity,
    0
  );

  const getQtyInCart = (menuItemId: string) =>
    cart.find((c) => c.menuItemId === menuItemId)?.quantity ?? 0;

  const handleSendWhatsAppOrder = () => {
    if (cartDetails.length === 0) return;

    const placed = onPlaceOrder({
      tableLabel: selectedTable,
      paymentMethod,
      udhaarName: paymentMethod === 'udhaar' ? udhaarName.trim() || 'Regular Customer' : undefined,
      source: 'qr',
    });

    if (!placed) return;

    const message = buildWhatsAppOrderMessage({
      tableLabel: selectedTable,
      items: placed.items,
      total: placed.total,
      paymentMethod,
      udhaarName: paymentMethod === 'udhaar' ? udhaarName.trim() || 'Regular Customer' : undefined,
      tokenNo: placed.tokenNo,
    });

    setShowMobileCart(false);
    setWhatsappPreview({
      message,
      tokenNo: placed.tokenNo,
      tableLabel: selectedTable,
    });
    setUdhaarName('');
    setPaymentMethod('cash');
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const qrMenuUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}?table=${encodeURIComponent(qrTableNumber)}`
      : `https://dhaba-munshi.app/?table=${qrTableNumber}`;

  const renderCartContent = () => (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-slate-200">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Naya Order</h2>
          <p className="text-sm text-slate-500">Customer ya counter order banayen</p>
        </div>
        {cartDetails.length > 0 && (
          <button
            type="button"
            onClick={onClearCart}
            className="min-h-[40px] px-3 rounded-lg text-sm font-semibold text-red-600 hover:bg-red-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Saaf Karein
          </button>
        )}
      </div>

      {/* Table / Token selector */}
      <div className="mt-4">
        <label htmlFor="table-select" className="block text-sm font-semibold text-slate-700 mb-1.5">
          Table / Parcel Chunen
        </label>
        <select
          id="table-select"
          value={selectedTable}
          onChange={(e) => onSelectTable(e.target.value)}
          className="w-full min-h-[46px] px-3.5 rounded-xl border border-slate-300 bg-white text-base font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500"
        >
          {TABLE_OPTIONS.map((opt) => (
            <option key={opt} value={opt}>
              {opt}
            </option>
          ))}
        </select>
      </div>

      {/* Cart items */}
      <div className="mt-4 flex-1 overflow-y-auto space-y-2.5 max-h-[300px] pr-1">
        {cartDetails.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-300 rounded-xl bg-slate-50 px-4">
            <ShoppingBag className="w-8 h-8 text-slate-400 mx-auto mb-2" />
            <p className="text-base font-semibold text-slate-700">Abhi koi item add nahi hai</p>
            <p className="text-sm text-slate-500 mt-1">
              Menu se Biryani, Burger ya Chai pe + Add dabayen.
            </p>
          </div>
        ) : (
          cartDetails.map(({ item, quantity }) => (
            <div
              key={item.id}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200"
            >
              <div className="min-w-0">
                <p className="text-base font-bold text-slate-900 truncate">{item.name}</p>
                <p className="text-sm text-slate-600 tabular-nums">
                  Rs. {item.price} × {quantity} ={' '}
                  <span className="font-bold text-slate-900">
                    Rs. {(item.price * quantity).toLocaleString()}
                  </span>
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, -1)}
                  aria-label={`${item.name} kam karein`}
                  className="w-11 h-11 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 flex items-center justify-center text-slate-800 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-7 text-center text-base font-bold tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => onUpdateQty(item.id, 1)}
                  aria-label={`${item.name} barhayen`}
                  className="w-11 h-11 rounded-xl bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Payment method */}
      <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
        <div>
          <p className="text-sm font-semibold text-slate-700 mb-1.5">Payment Ka Tariqa</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setPaymentMethod('cash')}
              className={`min-h-[44px] rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                paymentMethod === 'cash'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Cash Payment
            </button>
            <button
              type="button"
              onClick={() => setPaymentMethod('udhaar')}
              className={`min-h-[44px] rounded-xl text-sm font-bold border transition-colors cursor-pointer ${
                paymentMethod === 'udhaar'
                  ? 'bg-orange-600 text-white border-orange-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              Udhaar Khata
            </button>
          </div>
          {paymentMethod === 'udhaar' && (
            <input
              type="text"
              value={udhaarName}
              onChange={(e) => setUdhaarName(e.target.value)}
              placeholder="Customer ka naam (e.g. Bilal Bhai)"
              className="mt-2 w-full min-h-[44px] px-3.5 rounded-xl border border-orange-300 bg-orange-50/40 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-500"
            />
          )}
        </div>

        {/* Total + CTA */}
        <div className="flex items-center justify-between py-1">
          <span className="text-base font-semibold text-slate-600">Total Bill</span>
          <span className="text-2xl font-extrabold text-slate-900 tabular-nums">
            Rs. {cartTotalAmount.toLocaleString()}
          </span>
        </div>

        <button
          type="button"
          disabled={cartDetails.length === 0}
          onClick={handleSendWhatsAppOrder}
          className="w-full min-h-[54px] px-5 py-3 rounded-xl bg-orange-600 hover:bg-orange-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-base font-extrabold flex items-center justify-center gap-2.5 transition-colors cursor-pointer disabled:cursor-not-allowed"
        >
          <MessageCircle className="w-5 h-5" />
          WhatsApp pe Order Bhejo
        </button>
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left 8 cols: Category Bar + QR Info + Food Grid */}
      <div className="lg:col-span-8 space-y-5">
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Digital QR Menu
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Customer QR scan kare, menu khule aur seedha kitchen ko slip jaye.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowQrModal(true)}
            className="min-h-[46px] px-4 py-2.5 rounded-xl bg-orange-50 border border-orange-200 hover:bg-orange-100 text-orange-700 text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <QrCode className="w-5 h-5" />
            Table QR Code Dekhen
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((category) => {
            const active = activeCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`min-h-[46px] px-5 py-2.5 rounded-xl text-base font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-orange-600 text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-orange-300 hover:text-orange-700'
                }`}
              >
                {category === 'All' ? 'Sab Items' : category}
              </button>
            );
          })}
        </div>

        {/* Menu Items Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredItems.map((item) => {
            const qty = getQtyInCart(item.id);
            return (
              <article
                key={item.id}
                className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-orange-300"
              >
                <div>
                  <DishVisual item={item} />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xl font-extrabold text-slate-900 leading-snug">
                        {item.name}
                      </h3>
                      <span className="text-xl font-extrabold text-orange-600 tabular-nums whitespace-nowrap shrink-0">
                        Rs. {item.price}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {item.category} · {item.urduHint}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  {qty === 0 ? (
                    <button
                      type="button"
                      onClick={() => onAddToCart(item.id)}
                      className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 active:scale-[0.98] text-white text-base font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer"
                    >
                      <Plus className="w-5 h-5" />
                      Order Mein Add Karein
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-2 bg-orange-50 border border-orange-200 rounded-xl p-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, -1)}
                        aria-label={`${item.name} kam karein`}
                        className="w-12 h-11 rounded-lg bg-white border border-orange-200 text-orange-700 hover:bg-orange-100 flex items-center justify-center cursor-pointer"
                      >
                        <Minus className="w-5 h-5" />
                      </button>
                      <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                        {qty} {item.unitLabel}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQty(item.id, 1)}
                        aria-label={`${item.name} barhayen`}
                        className="w-12 h-11 rounded-lg bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center cursor-pointer"
                      >
                        <Plus className="w-5 h-5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* Right 4 cols: Desktop Cart Panel */}
      <aside className="hidden lg:block lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 sticky top-20">
        {renderCartContent()}
      </aside>

      {/* Mobile Floating Cart Trigger (above bottom nav, only when items exist) */}
      {cartTotalCount > 0 && (
        <div className="lg:hidden fixed bottom-20 left-4 right-4 z-30">
          <button
            type="button"
            onClick={() => setShowMobileCart(true)}
            className="w-full min-h-[54px] px-5 py-3 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-base shadow-lg shadow-orange-600/25 flex items-center justify-between cursor-pointer"
          >
            <span>
              {cartTotalCount} Items · {selectedTable}
            </span>
            <span className="tabular-nums">Rs. {cartTotalAmount.toLocaleString()} →</span>
          </button>
        </div>
      )}

      {/* Mobile Cart Sheet Modal */}
      {showMobileCart && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-end"
          role="dialog"
          aria-modal="true"
          aria-label="Order Cart"
        >
          <div className="w-full bg-white rounded-t-3xl p-5 max-h-[88vh] overflow-y-auto">
            <div className="w-12 h-1.5 bg-slate-300 rounded-full mx-auto mb-4" />
            <div className="flex justify-end mb-1">
              <button
                type="button"
                onClick={() => setShowMobileCart(false)}
                aria-label="Band karein"
                className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderCartContent()}
          </div>
        </div>
      )}

      {/* Table QR Code Generator Modal */}
      {showQrModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Table QR Code"
        >
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900">Table QR Code</h3>
                <p className="text-sm text-slate-500">Table pe lagayen — customer scan kar ke order kare</p>
              </div>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                aria-label="Band karein"
                className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label htmlFor="qr-table-num" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Table Number Chunen
              </label>
              <div className="grid grid-cols-4 gap-2">
                {['1', '2', '3', '4', '5', '6', '7', '8'].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setQrTableNumber(num)}
                    className={`min-h-[44px] rounded-xl font-bold text-sm border cursor-pointer ${
                      qrTableNumber === num
                        ? 'bg-orange-600 text-white border-orange-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    Table {num}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-orange-50 border border-orange-200 rounded-2xl p-6 flex flex-col items-center text-center">
              <div className="bg-white p-4 rounded-2xl border border-orange-100">
                <QRCodeSVG value={qrMenuUrl} size={184} fgColor="#0f172a" bgColor="#ffffff" />
              </div>
              <p className="mt-4 text-lg font-extrabold text-slate-900">
                Dhaba-Munshi · Table {qrTableNumber}
              </p>
              <p className="text-sm text-slate-600 mt-0.5">
                Camera se scan karen aur WhatsApp pe order bhejen
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onSelectTable(`Table ${qrTableNumber}`);
                setShowQrModal(false);
              }}
              className="w-full min-h-[48px] rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-base cursor-pointer"
            >
              Is Table ({`Table ${qrTableNumber}`}) ke liye Order Banayen
            </button>
          </div>
        </div>
      )}

      {/* WhatsApp Order Sent Confirmation & Preview Modal */}
      {whatsappPreview && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label="WhatsApp Order Ready"
        >
          <div className="bg-white border border-slate-200 rounded-3xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-bold text-emerald-700">
                  Kitchen Slip #{whatsappPreview.tokenNo} Bhej Di Gayi!
                </p>
                <h3 className="text-xl font-extrabold text-slate-900">
                  WhatsApp Order Message Taiyar Hai
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setWhatsappPreview(null)}
                aria-label="Band karein"
                className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <pre className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm text-slate-800 whitespace-pre-wrap font-mono leading-relaxed">
              {whatsappPreview.message}
            </pre>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <a
                href={getWhatsAppShareUrl(whatsappPreview.message)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm flex items-center justify-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                WhatsApp Kholein
              </a>
              <button
                type="button"
                onClick={() => handleCopyMessage(whatsappPreview.message)}
                className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-900 font-bold text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                {copiedMsg ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                {copiedMsg ? 'Copy Ho Gaya!' : 'Message Copy Karein'}
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setWhatsappPreview(null);
                onGoToKitchen();
              }}
              className="w-full min-h-[48px] rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-extrabold text-base cursor-pointer"
            >
              Kitchen Slip Dekhen →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
