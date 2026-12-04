import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  createInitialOrders,
  INITIAL_CATEGORIES,
  INITIAL_INGREDIENTS,
  INITIAL_RECIPES,
} from '../data/initialData';
import {
  CategoryItem,
  Ingredient,
  IngredientUnit,
  PaymentMethod,
  Recipe,
  RecipeIngredientItem,
  SaleOrder,
  SaleOrderItem,
} from '../types/bakery';

export interface BakerySnapshot {
  categories: CategoryItem[];
  ingredients: Ingredient[];
  recipes: Recipe[];
  orders: SaleOrder[];
  saleSessionOpen: boolean;
}

interface DbCategoryRow {
  id: string;
  label: string;
  sort_order: number | null;
}

interface DbIngredientRow {
  id: string;
  name: string;
  pack_price: number | string;
  pack_qty: number | string;
  pack_label: string | null;
  unit: string;
}

interface DbRecipeRow {
  id: string;
  name: string;
  category: string;
  yield_count: number;
  yield_unit: string;
  sell_price: number | string;
  show_margin_panel: boolean;
  ingredients: unknown;
}

interface DbSaleOrderRow {
  id: string;
  customer_name: string;
  date: string;
  time_label: string;
  payment_method: string;
  items: unknown;
  total_revenue: number | string;
  total_cost: number | string;
  total_profit: number | string;
  total_pieces: number;
  is_backdated: boolean | null;
  is_historical_seed: boolean | null;
}

interface DbSettingsRow {
  id: string;
  sale_session_open: boolean;
  seeded: boolean;
}

const VALID_UNITS = new Set<IngredientUnit>(['g', 'ml', '粒']);
const VALID_YIELD_UNITS = new Set<'件' | '个'>(['件', '个']);
const VALID_PAYMENT_METHODS = new Set<PaymentMethod>(['现金', '银行卡', '转账', '电子钱包']);

function mapCategoryFromDb(row: DbCategoryRow): CategoryItem {
  return {
    id: row.id,
    label: row.label,
  };
}

function mapIngredientFromDb(row: DbIngredientRow): Ingredient {
  const unit = VALID_UNITS.has(row.unit as IngredientUnit)
    ? (row.unit as IngredientUnit)
    : 'g';
  return {
    id: row.id,
    name: row.name,
    packPrice: Number(row.pack_price) || 0,
    packQty: Number(row.pack_qty) || 1,
    packLabel: row.pack_label ?? undefined,
    unit,
  };
}

function mapIngredientToDb(ing: Ingredient) {
  return {
    id: ing.id,
    name: ing.name,
    pack_price: ing.packPrice,
    pack_qty: ing.packQty,
    pack_label: ing.packLabel ?? null,
    unit: ing.unit,
  };
}

function parseRecipeIngredients(raw: unknown): RecipeIngredientItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (it): it is { ingredientId: string; qty: number } =>
        Boolean(it) &&
        typeof (it as { ingredientId?: unknown }).ingredientId === 'string' &&
        typeof (it as { qty?: unknown }).qty === 'number'
    )
    .map((it) => ({
      ingredientId: it.ingredientId,
      qty: Number(it.qty) || 0,
    }));
}

function mapRecipeFromDb(row: DbRecipeRow): Recipe {
  const yieldUnit = VALID_YIELD_UNITS.has(row.yield_unit as '件' | '个')
    ? (row.yield_unit as '件' | '个')
    : '件';
  return {
    id: row.id,
    name: row.name,
    category: row.category ?? '',
    yieldCount: Math.max(1, Number(row.yield_count) || 1),
    yieldUnit,
    sellPrice: Number(row.sell_price) || 0,
    showMarginPanel: Boolean(row.show_margin_panel),
    ingredients: parseRecipeIngredients(row.ingredients),
  };
}

function mapRecipeToDb(recipe: Recipe) {
  return {
    id: recipe.id,
    name: recipe.name,
    category: recipe.category ?? '',
    yield_count: Math.max(1, Math.round(recipe.yieldCount)),
    yield_unit: recipe.yieldUnit,
    sell_price: recipe.sellPrice,
    show_margin_panel: recipe.showMarginPanel,
    ingredients: recipe.ingredients,
  };
}

function parseSaleOrderItems(raw: unknown): SaleOrderItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((it): it is Record<string, unknown> => Boolean(it) && typeof it === 'object')
    .map((it) => ({
      recipeId: String(it.recipeId ?? ''),
      name: String(it.name ?? ''),
      qty: Number(it.qty) || 0,
      unitPrice: Number(it.unitPrice) || 0,
      unitCost: Number(it.unitCost) || 0,
      yieldUnit: it.yieldUnit === '个' ? '个' : '件',
    }));
}

function mapOrderFromDb(row: DbSaleOrderRow): SaleOrder {
  const paymentMethod = VALID_PAYMENT_METHODS.has(row.payment_method as PaymentMethod)
    ? (row.payment_method as PaymentMethod)
    : '现金';
  return {
    id: row.id,
    customerName: row.customer_name || '散客',
    date: String(row.date).slice(0, 10),
    timeLabel: row.time_label,
    paymentMethod,
    items: parseSaleOrderItems(row.items),
    totalRevenue: Number(row.total_revenue) || 0,
    totalCost: Number(row.total_cost) || 0,
    totalProfit: Number(row.total_profit) || 0,
    totalPieces: Number(row.total_pieces) || 0,
    isBackdated: Boolean(row.is_backdated),
    isHistoricalSeed: Boolean(row.is_historical_seed),
  };
}

function mapOrderToDb(order: SaleOrder) {
  return {
    id: order.id,
    customer_name: order.customerName,
    date: order.date,
    time_label: order.timeLabel,
    payment_method: order.paymentMethod,
    items: order.items,
    total_revenue: order.totalRevenue,
    total_cost: order.totalCost,
    total_profit: order.totalProfit,
    total_pieces: order.totalPieces,
    is_backdated: Boolean(order.isBackdated),
    is_historical_seed: Boolean(order.isHistoricalSeed),
  };
}

export async function testSupabaseConnection(
  url: string,
  anonKey: string
): Promise<{ ok: true } | { ok: false; message: string }> {
  try {
    const client = createClient(url.trim().replace(/\/+$/, ''), anonKey.trim(), {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const checks = await Promise.all([
      client.from('bakery_settings').select('id').limit(1),
      client.from('categories').select('id').limit(1),
      client.from('ingredients').select('id').limit(1),
      client.from('recipes').select('id').limit(1),
      client.from('sale_orders').select('id').limit(1),
    ]);

    const firstError = checks.find((res) => res.error)?.error;
    if (firstError) {
      if (
        firstError.message.includes('does not exist') ||
        firstError.code === '42P01' ||
        firstError.code === 'PGRST205'
      ) {
        return {
          ok: false,
          message:
            '已连接到 Supabase，但尚未创建数据表。请先在 Supabase SQL Editor 中运行项目内的 supabase/schema.sql。',
        };
      }
      return { ok: false, message: firstError.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : '连接测试失败',
    };
  }
}

export async function fetchOrSeedBakerySnapshot(
  client: SupabaseClient
): Promise<BakerySnapshot> {
  const [settingsRes, catRes, ingRes, recRes, ordRes] = await Promise.all([
    client.from('bakery_settings').select('*').eq('id', 'default').maybeSingle(),
    client.from('categories').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true }),
    client.from('ingredients').select('*').order('created_at', { ascending: false }),
    client.from('recipes').select('*').order('created_at', { ascending: false }),
    client.from('sale_orders').select('*').order('date', { ascending: false }).order('created_at', { ascending: false }),
  ]);

  const error =
    settingsRes.error || catRes.error || ingRes.error || recRes.error || ordRes.error;
  if (error) {
    throw new Error(error.message);
  }

  const settings = settingsRes.data as DbSettingsRow | null;
  const categories = (catRes.data as DbCategoryRow[] | null) ?? [];
  const ingredients = (ingRes.data as DbIngredientRow[] | null) ?? [];
  const recipes = (recRes.data as DbRecipeRow[] | null) ?? [];
  const orders = (ordRes.data as DbSaleOrderRow[] | null) ?? [];

  const isEmptyDb =
    !settings &&
    categories.length === 0 &&
    ingredients.length === 0 &&
    recipes.length === 0 &&
    orders.length === 0;

  if (isEmptyDb) {
    const initialSnapshot: BakerySnapshot = {
      categories: INITIAL_CATEGORIES,
      ingredients: INITIAL_INGREDIENTS,
      recipes: INITIAL_RECIPES,
      orders: createInitialOrders(),
      saleSessionOpen: true,
    };
    await replaceAllBakeryData(client, initialSnapshot);
    return initialSnapshot;
  }

  if (!settings) {
    await client.from('bakery_settings').upsert({
      id: 'default',
      sale_session_open: true,
      seeded: true,
    });
  }

  return {
    categories: categories.map(mapCategoryFromDb),
    ingredients: ingredients.map(mapIngredientFromDb),
    recipes: recipes.map(mapRecipeFromDb),
    orders: orders.map(mapOrderFromDb),
    saleSessionOpen: settings ? Boolean(settings.sale_session_open) : true,
  };
}

export async function replaceAllBakeryData(
  client: SupabaseClient,
  snapshot: BakerySnapshot
): Promise<void> {
  // Clear existing rows in dependency-friendly order, then insert fresh snapshot
  const delOrders = await client.from('sale_orders').delete().neq('id', '__never__');
  if (delOrders.error) throw new Error(delOrders.error.message);

  const delRecipes = await client.from('recipes').delete().neq('id', '__never__');
  if (delRecipes.error) throw new Error(delRecipes.error.message);

  const delIngredients = await client.from('ingredients').delete().neq('id', '__never__');
  if (delIngredients.error) throw new Error(delIngredients.error.message);

  const delCategories = await client.from('categories').delete().neq('id', '__never__');
  if (delCategories.error) throw new Error(delCategories.error.message);

  if (snapshot.categories.length > 0) {
    const { error } = await client.from('categories').upsert(
      snapshot.categories.map((c, idx) => ({
        id: c.id,
        label: c.label,
        sort_order: idx,
      }))
    );
    if (error) throw new Error(error.message);
  }

  if (snapshot.ingredients.length > 0) {
    const { error } = await client
      .from('ingredients')
      .upsert(snapshot.ingredients.map(mapIngredientToDb));
    if (error) throw new Error(error.message);
  }

  if (snapshot.recipes.length > 0) {
    const { error } = await client
      .from('recipes')
      .upsert(snapshot.recipes.map(mapRecipeToDb));
    if (error) throw new Error(error.message);
  }

  if (snapshot.orders.length > 0) {
    const { error } = await client
      .from('sale_orders')
      .upsert(snapshot.orders.map(mapOrderToDb));
    if (error) throw new Error(error.message);
  }

  const { error: settingsErr } = await client.from('bakery_settings').upsert({
    id: 'default',
    sale_session_open: snapshot.saleSessionOpen,
    seeded: true,
  });
  if (settingsErr) throw new Error(settingsErr.message);
}

export async function upsertCategoryRemote(
  client: SupabaseClient,
  category: CategoryItem,
  sortOrder: number
): Promise<void> {
  const { error } = await client.from('categories').upsert({
    id: category.id,
    label: category.label,
    sort_order: sortOrder,
  });
  if (error) throw new Error(error.message);
}

export async function deleteCategoryRemote(
  client: SupabaseClient,
  categoryId: string
): Promise<void> {
  const { error: updateRecipesErr } = await client
    .from('recipes')
    .update({ category: '' })
    .eq('category', categoryId);
  if (updateRecipesErr) throw new Error(updateRecipesErr.message);

  const { error } = await client.from('categories').delete().eq('id', categoryId);
  if (error) throw new Error(error.message);
}

export async function upsertIngredientRemote(
  client: SupabaseClient,
  ingredient: Ingredient
): Promise<void> {
  const { error } = await client
    .from('ingredients')
    .upsert(mapIngredientToDb(ingredient));
  if (error) throw new Error(error.message);
}

export async function deleteIngredientRemote(
  client: SupabaseClient,
  ingredientId: string
): Promise<void> {
  const { error } = await client.from('ingredients').delete().eq('id', ingredientId);
  if (error) throw new Error(error.message);
}

export async function upsertRecipeRemote(
  client: SupabaseClient,
  recipe: Recipe
): Promise<void> {
  const { error } = await client.from('recipes').upsert(mapRecipeToDb(recipe));
  if (error) throw new Error(error.message);
}

export async function deleteRecipeRemote(
  client: SupabaseClient,
  recipeId: string
): Promise<void> {
  const { error } = await client.from('recipes').delete().eq('id', recipeId);
  if (error) throw new Error(error.message);
}

export async function upsertOrderRemote(
  client: SupabaseClient,
  order: SaleOrder
): Promise<void> {
  const { error } = await client.from('sale_orders').upsert(mapOrderToDb(order));
  if (error) throw new Error(error.message);
}

export async function deleteOrderRemote(
  client: SupabaseClient,
  orderId: string
): Promise<void> {
  const { error } = await client.from('sale_orders').delete().eq('id', orderId);
  if (error) throw new Error(error.message);
}

export async function updateSaleSessionRemote(
  client: SupabaseClient,
  isOpen: boolean
): Promise<void> {
  const { error } = await client.from('bakery_settings').upsert({
    id: 'default',
    sale_session_open: isOpen,
    seeded: true,
  });
  if (error) throw new Error(error.message);
}
