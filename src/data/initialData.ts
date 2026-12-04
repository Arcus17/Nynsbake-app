import { CategoryItem, Ingredient, Recipe, SaleOrder } from '../types/bakery';

export const INITIAL_CATEGORIES: CategoryItem[] = [
  { id: 'viennoiserie', label: '起酥点心' },
  { id: 'breads', label: '欧包' },
  { id: 'buns', label: '餐包与司康' },
];

export function getTodayStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getOffsetDateStr(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export const INITIAL_INGREDIENTS: Ingredient[] = [
  {
    id: 'ing-butter',
    name: '发酵无盐黄油',
    packPrice: 21.25,
    packQty: 250,
    packLabel: '块',
    unit: 'g',
  },
  {
    id: 'ing-t55',
    name: 'T55 法国面粉',
    packPrice: 18.0,
    packQty: 1000,
    packLabel: '袋',
    unit: 'g',
  },
  {
    id: 'ing-bread-flour',
    name: '有机高筋面粉',
    packPrice: 28.0,
    packQty: 2000,
    packLabel: '袋',
    unit: 'g',
  },
  {
    id: 'ing-milk',
    name: '全脂鲜奶',
    packPrice: 15.0,
    packQty: 1000,
    packLabel: '盒',
    unit: 'ml',
  },
  {
    id: 'ing-sugar',
    name: '有机蔗糖',
    packPrice: 20.0,
    packQty: 1000,
    packLabel: '袋',
    unit: 'g',
  },
  {
    id: 'ing-cardamom',
    name: '绿豆蔻粉',
    packPrice: 28.0,
    packQty: 80,
    packLabel: '罐',
    unit: 'g',
  },
  {
    id: 'ing-egg',
    name: '走地鸡蛋',
    packPrice: 21.6,
    packQty: 12,
    packLabel: '盒',
    unit: '粒',
  },
  {
    id: 'ing-yeast',
    name: '鲜酵母',
    packPrice: 10.0,
    packQty: 50,
    packLabel: '块',
    unit: 'g',
  },
  {
    id: 'ing-almond',
    name: '杏仁粉',
    packPrice: 23.75,
    packQty: 250,
    packLabel: '袋',
    unit: 'g',
  },
  {
    id: 'ing-salt',
    name: '海盐',
    packPrice: 12.5,
    packQty: 500,
    packLabel: '罐',
    unit: 'g',
  },
];

export const INITIAL_RECIPES: Recipe[] = [
  {
    id: 'rec-croissant',
    name: '焦糖黄油可颂',
    category: 'viennoiserie',
    yieldCount: 12,
    yieldUnit: '件',
    sellPrice: 14.0,
    showMarginPanel: true,
    ingredients: [
      { ingredientId: 'ing-butter', qty: 320 },
      { ingredientId: 'ing-t55', qty: 500 },
      { ingredientId: 'ing-milk', qty: 240 },
      { ingredientId: 'ing-sugar', qty: 60 },
      { ingredientId: 'ing-yeast', qty: 23 },
      { ingredientId: 'ing-egg', qty: 2 },
    ],
  },
  {
    id: 'rec-sourdough',
    name: '酸种乡村面包',
    category: 'breads',
    yieldCount: 4,
    yieldUnit: '个',
    sellPrice: 28.0,
    showMarginPanel: true,
    ingredients: [
      { ingredientId: 'ing-bread-flour', qty: 1500 },
      { ingredientId: 'ing-t55', qty: 500 },
      { ingredientId: 'ing-yeast', qty: 10 },
      { ingredientId: 'ing-salt', qty: 32 },
    ],
  },
  {
    id: 'rec-cardamom-bun',
    name: '豆蔻肉桂卷',
    category: 'buns',
    yieldCount: 12,
    yieldUnit: '件',
    sellPrice: 12.0,
    showMarginPanel: true,
    ingredients: [
      { ingredientId: 'ing-bread-flour', qty: 600 },
      { ingredientId: 'ing-butter', qty: 160 },
      { ingredientId: 'ing-milk', qty: 260 },
      { ingredientId: 'ing-sugar', qty: 100 },
      { ingredientId: 'ing-cardamom', qty: 14 },
      { ingredientId: 'ing-yeast', qty: 13 },
      { ingredientId: 'ing-egg', qty: 1 },
    ],
  },
  {
    id: 'rec-brioche',
    name: '肉桂布里欧修',
    category: 'buns',
    yieldCount: 8,
    yieldUnit: '个',
    sellPrice: 15.0,
    showMarginPanel: true,
    ingredients: [
      { ingredientId: 'ing-bread-flour', qty: 500 },
      { ingredientId: 'ing-butter', qty: 180 },
      { ingredientId: 'ing-egg', qty: 4 },
      { ingredientId: 'ing-milk', qty: 100 },
      { ingredientId: 'ing-sugar', qty: 60 },
      { ingredientId: 'ing-yeast', qty: 7 },
    ],
  },
  {
    id: 'rec-scone',
    name: '蜂蜜燕麦司康',
    category: 'buns',
    yieldCount: 10,
    yieldUnit: '件',
    sellPrice: 11.0,
    showMarginPanel: true,
    ingredients: [
      { ingredientId: 'ing-t55', qty: 500 },
      { ingredientId: 'ing-butter', qty: 140 },
      { ingredientId: 'ing-milk', qty: 220 },
      { ingredientId: 'ing-sugar', qty: 100 },
      { ingredientId: 'ing-egg', qty: 1 },
    ],
  },
  {
    id: 'rec-financier',
    name: '杏仁费南雪',
    category: 'viennoiserie',
    yieldCount: 16,
    yieldUnit: '件',
    sellPrice: 10.0,
    showMarginPanel: true,
    ingredients: [
      { ingredientId: 'ing-butter', qty: 240 },
      { ingredientId: 'ing-almond', qty: 220 },
      { ingredientId: 'ing-sugar', qty: 200 },
      { ingredientId: 'ing-t55', qty: 100 },
      { ingredientId: 'ing-egg', qty: 4 },
      { ingredientId: 'ing-salt', qty: 4 },
    ],
  },
];

export function createInitialOrders(): SaleOrder[] {
  const today = getTodayStr();
  const twoDaysAgo = getOffsetDateStr(2);
  const fourDaysAgo = getOffsetDateStr(4);
  const twelveDaysAgo = getOffsetDateStr(12);
  const twentyDaysAgo = getOffsetDateStr(20);

  return [
    // Today's 4 live register entries (matching Sales_Register.html & Sales_Detail today)
    {
      id: 'ord-today-1',
      customerName: '散客',
      date: today,
      timeLabel: '10:42 AM',
      paymentMethod: '银行卡',
      items: [
        {
          recipeId: 'rec-croissant',
          name: '焦糖黄油可颂',
          qty: 2,
          unitPrice: 14.0,
          unitCost: 4.1,
          yieldUnit: '件',
        },
      ],
      totalRevenue: 28.0,
      totalCost: 8.2,
      totalProfit: 19.8,
      totalPieces: 2,
    },
    {
      id: 'ord-today-2',
      customerName: '散客',
      date: today,
      timeLabel: '10:15 AM',
      paymentMethod: '现金',
      items: [
        {
          recipeId: 'rec-sourdough',
          name: '酸种乡村面包',
          qty: 1,
          unitPrice: 28.0,
          unitCost: 8.2,
          yieldUnit: '个',
        },
      ],
      totalRevenue: 28.0,
      totalCost: 8.2,
      totalProfit: 19.8,
      totalPieces: 1,
    },
    {
      id: 'ord-today-3',
      customerName: '散客',
      date: today,
      timeLabel: '9:50 AM',
      paymentMethod: '现金',
      items: [
        {
          recipeId: 'rec-cardamom-bun',
          name: '豆蔻肉桂卷',
          qty: 4,
          unitPrice: 12.0,
          unitCost: 3.1,
          yieldUnit: '件',
        },
      ],
      totalRevenue: 48.0,
      totalCost: 12.4,
      totalProfit: 35.6,
      totalPieces: 4,
    },
    {
      id: 'ord-today-4',
      customerName: '散客',
      date: today,
      timeLabel: '9:18 AM',
      paymentMethod: '转账',
      items: [
        {
          recipeId: 'rec-brioche',
          name: '肉桂布里欧修',
          qty: 3,
          unitPrice: 15.0,
          unitCost: 4.2,
          yieldUnit: '件',
        },
      ],
      totalRevenue: 45.0,
      totalCost: 12.6,
      totalProfit: 32.4,
      totalPieces: 3,
    },

    // Historical week seed orders (combined with today = Week RM 1,728.00 / RM 487.40 / +RM 1,240.60 / 112 pcs)
    {
      id: 'ord-week-seed-1',
      customerName: '本周汇总 · 现金',
      date: twoDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '现金',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-croissant', name: '焦糖黄油可颂', qty: 16, unitPrice: 14.0, unitCost: 4.1, yieldUnit: '件' },
        { recipeId: 'rec-cardamom-bun', name: '豆蔻肉桂卷', qty: 16, unitPrice: 12.0, unitCost: 3.1, yieldUnit: '件' },
        { recipeId: 'rec-sourdough', name: '酸种乡村面包', qty: 4, unitPrice: 28.0, unitCost: 8.2, yieldUnit: '个' },
        { recipeId: 'rec-brioche', name: '肉桂布里欧修', qty: 1, unitPrice: 16.0, unitCost: 4.2, yieldUnit: '件' },
      ],
      totalRevenue: 544.0,
      totalCost: 152.2,
      totalProfit: 391.8,
      totalPieces: 37,
    },
    {
      id: 'ord-week-seed-2',
      customerName: '本周汇总 · 银行卡',
      date: twoDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '银行卡',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-croissant', name: '焦糖黄油可颂', qty: 10, unitPrice: 14.0, unitCost: 4.1, yieldUnit: '件' },
        { recipeId: 'rec-sourdough', name: '酸种乡村面包', qty: 5, unitPrice: 28.0, unitCost: 8.2, yieldUnit: '个' },
        { recipeId: 'rec-brioche', name: '肉桂布里欧修', qty: 15, unitPrice: 14.6666667, unitCost: 4.2, yieldUnit: '件' },
      ],
      totalRevenue: 500.0,
      totalCost: 145.0,
      totalProfit: 355.0,
      totalPieces: 30,
    },
    {
      id: 'ord-week-seed-3',
      customerName: '本周汇总 · 转账',
      date: fourDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '转账',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-croissant', name: '焦糖黄油可颂', qty: 10, unitPrice: 14.0, unitCost: 4.1, yieldUnit: '件' },
        { recipeId: 'rec-cardamom-bun', name: '豆蔻肉桂卷', qty: 4, unitPrice: 12.0, unitCost: 3.1, yieldUnit: '件' },
        { recipeId: 'rec-sourdough', name: '酸种乡村面包', qty: 4, unitPrice: 28.0, unitCost: 8.2, yieldUnit: '个' },
      ],
      totalRevenue: 300.0,
      totalCost: 86.2,
      totalProfit: 213.8,
      totalPieces: 18,
    },
    {
      id: 'ord-week-seed-4',
      customerName: '本周汇总 · 电子钱包',
      date: fourDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '电子钱包',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-cardamom-bun', name: '豆蔻肉桂卷', qty: 8, unitPrice: 12.0, unitCost: 3.1, yieldUnit: '件' },
        { recipeId: 'rec-brioche', name: '肉桂布里欧修', qty: 9, unitPrice: 15.4444444, unitCost: 4.2, yieldUnit: '件' },
      ],
      totalRevenue: 235.0,
      totalCost: 62.6,
      totalProfit: 172.4,
      totalPieces: 17,
    },

    // Historical month seed orders (combined with week = Month RM 6,912.00 / RM 1,949.60 / +RM 4,962.40 / 456 pcs)
    {
      id: 'ord-month-seed-1',
      customerName: '本月汇总 · 现金',
      date: twelveDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '现金',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-croissant', name: '焦糖黄油可颂', qty: 60, unitPrice: 14.0, unitCost: 4.1, yieldUnit: '件' },
        { recipeId: 'rec-cardamom-bun', name: '豆蔻肉桂卷', qty: 50, unitPrice: 12.0, unitCost: 3.1, yieldUnit: '件' },
        { recipeId: 'rec-sourdough', name: '酸种乡村面包', qty: 15, unitPrice: 28.0, unitCost: 8.2, yieldUnit: '个' },
      ],
      totalRevenue: 1860.0,
      totalCost: 524.0,
      totalProfit: 1336.0,
      totalPieces: 125,
    },
    {
      id: 'ord-month-seed-2',
      customerName: '本月汇总 · 银行卡',
      date: twelveDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '银行卡',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-croissant', name: '焦糖黄油可颂', qty: 40, unitPrice: 14.0, unitCost: 4.1, yieldUnit: '件' },
        { recipeId: 'rec-sourdough', name: '酸种乡村面包', qty: 29, unitPrice: 28.0, unitCost: 8.2, yieldUnit: '个' },
        { recipeId: 'rec-brioche', name: '肉桂布里欧修', qty: 20, unitPrice: 10.6, unitCost: 4.2, yieldUnit: '件' },
      ],
      totalRevenue: 1584.0,
      totalCost: 485.8,
      totalProfit: 1098.2,
      totalPieces: 89,
    },
    {
      id: 'ord-month-seed-3',
      customerName: '本月汇总 · 转账',
      date: twentyDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '转账',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-croissant', name: '焦糖黄油可颂', qty: 14, unitPrice: 14.0, unitCost: 4.1, yieldUnit: '件' },
        { recipeId: 'rec-cardamom-bun', name: '豆蔻肉桂卷', qty: 52, unitPrice: 12.0, unitCost: 3.1, yieldUnit: '件' },
        { recipeId: 'rec-brioche', name: '肉桂布里欧修', qty: 16, unitPrice: 12.5, unitCost: 4.2, yieldUnit: '件' },
      ],
      totalRevenue: 1020.0,
      totalCost: 285.8,
      totalProfit: 734.2,
      totalPieces: 82,
    },
    {
      id: 'ord-month-seed-4',
      customerName: '本月汇总 · 电子钱包',
      date: twentyDaysAgo,
      timeLabel: '历史汇总',
      paymentMethod: '电子钱包',
      isHistoricalSeed: true,
      items: [
        { recipeId: 'rec-brioche', name: '肉桂布里欧修', qty: 48, unitPrice: 15.0, unitCost: 3.4708333, yieldUnit: '件' },
      ],
      totalRevenue: 720.0,
      totalCost: 166.6,
      totalProfit: 553.4,
      totalPieces: 48,
    },
  ];
}
