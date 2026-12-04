export type AppTab = 'baked-goods' | 'calculator' | 'pantry' | 'sales-register' | 'sales-detail';

export type IngredientUnit = 'g' | 'ml' | '粒';

export type RecipeCategory = string;

export interface CategoryItem {
  id: string;
  label: string;
}

export type PaymentMethod = '现金' | '银行卡' | '转账' | '电子钱包';

export type DateRangeFilter = 'today' | 'week' | 'month';

export interface Ingredient {
  id: string;
  name: string;
  packPrice: number;
  packQty: number;
  packLabel?: string;
  unit: IngredientUnit;
}

export interface RecipeIngredientItem {
  ingredientId: string;
  qty: number;
}

export interface Recipe {
  id: string;
  name: string;
  category: RecipeCategory;
  yieldCount: number;
  yieldUnit: '件' | '个';
  sellPrice: number;
  showMarginPanel: boolean;
  ingredients: RecipeIngredientItem[];
}

export interface SaleOrderItem {
  recipeId: string;
  name: string;
  qty: number;
  unitPrice: number;
  unitCost: number;
  yieldUnit?: '件' | '个';
}

export interface SaleOrder {
  id: string;
  customerName: string;
  date: string; // YYYY-MM-DD
  timeLabel: string;
  paymentMethod: PaymentMethod;
  items: SaleOrderItem[];
  totalRevenue: number;
  totalCost: number;
  totalProfit: number;
  totalPieces: number;
  isBackdated?: boolean;
  isHistoricalSeed?: boolean;
}
