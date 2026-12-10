import { Order } from '../types';

export function buildWhatsAppOrderMessage(order: {
  tableLabel: string;
  items: { name: string; quantity: number; price: number; unitLabel: string }[];
  total: number;
  paymentMethod: 'cash' | 'udhaar';
  udhaarName?: string;
  tokenNo?: number;
}): string {
  const lines = [
    `*DHABA-MUNSHI — NAYA ORDER*`,
    `Location: *${order.tableLabel}*${order.tokenNo ? ` (Token #${order.tokenNo})` : ''}`,
    `--------------------------------`,
    ...order.items.map(
      (item) => `${item.quantity}x ${item.name} — Rs. ${(item.price * item.quantity).toLocaleString()}`
    ),
    `--------------------------------`,
    `*Total Bill: Rs. ${order.total.toLocaleString()}*`,
    `Payment: ${order.paymentMethod === 'cash' ? 'Cash' : `Udhaar (${order.udhaarName || 'Customer'})`}`,
    `Shukriya! Kitchen mein slip bhej di gayi hai.`,
  ];
  return lines.join('\n');
}

export function buildDailyReportMessage(params: {
  totalSale: number;
  totalProfit: number;
  totalOrders: number;
  cashSale: number;
  udhaarSale: number;
  biryaniCount: number;
  chaiCount: number;
  topItemName: string;
  topItemCount: number;
  lowStockNames: string[];
}): string {
  const lines = [
    `*DHABA-MUNSHI — AAJ KI DAILY REPORT*`,
    `================================`,
    `Aj Sale: *Rs. ${params.totalSale.toLocaleString()}*`,
    `Aj Profit: *Rs. ${params.totalProfit.toLocaleString()}*`,
    `Total Orders: *${params.totalOrders}*`,
    `--------------------------------`,
    `Cash Sale: Rs. ${params.cashSale.toLocaleString()}`,
    `Udhaar Sale: Rs. ${params.udhaarSale.toLocaleString()}`,
    `--------------------------------`,
    `Biryani Biki: *${params.biryaniCount} plate*`,
    `Chai Biki: *${params.chaiCount} cup*`,
    `Sab Se Zyada: *${params.topItemName} (${params.topItemCount})*`,
    ...(params.lowStockNames.length > 0
      ? [`--------------------------------`, `Stock Alert: ${params.lowStockNames.join(', ')} kam hai!`]
      : []),
  ];
  return lines.join('\n');
}

export function getWhatsAppShareUrl(message: string): string {
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}

export function formatTimeNow(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getNextTokenNumber(orders: Order[]): number {
  const maxToken = orders.reduce((max, o) => Math.max(max, o.tokenNo), 100);
  return maxToken + 1;
}
