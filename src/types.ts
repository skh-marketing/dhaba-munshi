export type MenuCategory = 'Biryani' | 'Burger' | 'Chai' | 'Fast Food';

export type StockId = 'chicken' | 'rice' | 'chai_patti' | 'cheeni';

export interface StockRecipeUsage {
  stockId: StockId;
  amount: number; // in kg
}

export interface MenuItem {
  id: string;
  name: string;
  urduHint: string;
  category: MenuCategory;
  price: number;
  cost: number; // cost price for profit calculation
  unitLabel: string; // e.g. 'plate', 'cup', 'piece'
  imageUrl?: string;
  svgType?: 'beef_biryani' | 'elaichi_chai';
  aliases: string[];
  recipe: StockRecipeUsage[];
}

export interface CartItem {
  menuItemId: string;
  quantity: number;
}

export type OrderStatus = 'pending' | 'ready';
export type PaymentMethod = 'cash' | 'udhaar';
export type OrderSource = 'qr' | 'voice' | 'counter';

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  cost: number;
  quantity: number;
  unitLabel: string;
}

export interface Order {
  id: string;
  tokenNo: number;
  tableLabel: string; // e.g., "Table 3", "Token #12", "Parcel"
  items: OrderItem[];
  total: number;
  profit: number;
  paymentMethod: PaymentMethod;
  udhaarName?: string;
  udhaarPaid?: boolean;
  status: OrderStatus;
  source: OrderSource;
  createdAt: string; // ISO string
  timeLabel: string; // e.g., "10:15 PM"
}

export interface StockItem {
  id: StockId;
  name: string;
  romanNote: string;
  quantity: number; // kg
  unit: string;
  lowThreshold: number;
  restockStep: number;
  lowWarningText: string;
}

export interface ShiftBaseline {
  ordersCount: number;
  totalSale: number;
  totalProfit: number;
  cashSale: number;
  udhaarSale: number;
  itemCounts: Record<string, number>;
}

export type AppTab = 'menu' | 'kitchen' | 'dashboard' | 'stock';

export type VoiceParseResult =
  | {
      type: 'order';
      tableLabel: string;
      items: { menuItem: MenuItem; quantity: number }[];
      rawText: string;
    }
  | {
      type: 'stock_query';
      stockId: StockId;
      rawText: string;
    }
  | {
      type: 'unknown';
      rawText: string;
      message: string;
    };
