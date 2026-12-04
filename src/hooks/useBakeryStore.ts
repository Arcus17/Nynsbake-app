import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  createInitialOrders,
  getTodayStr,
  INITIAL_CATEGORIES,
  INITIAL_INGREDIENTS,
  INITIAL_RECIPES,
} from '../data/initialData';
import {
  BakerySnapshot,
  deleteCategoryRemote,
  deleteIngredientRemote,
  deleteOrderRemote,
  deleteRecipeRemote,
  fetchOrSeedBakerySnapshot,
  replaceAllBakeryData,
  testSupabaseConnection,
  updateSaleSessionRemote,
  upsertCategoryRemote,
  upsertIngredientRemote,
  upsertOrderRemote,
  upsertRecipeRemote,
} from '../lib/bakeryRepository';
import {
  clearLocalSupabaseConfig,
  getSupabaseClient,
  getSupabaseConfig,
  saveLocalSupabaseConfig,
} from '../lib/supabaseClient';
import {
  AppTab,
  CategoryItem,
  Ingredient,
  IngredientUnit,
  PaymentMethod,
  Recipe,
  RecipeCategory,
  SaleOrder,
  SaleOrderItem,
} from '../types/bakery';

const STORAGE_KEY = 'nynsbake_ledger_v1';

export type CloudSyncStatus = 'local' | 'loading' | 'syncing' | 'synced' | 'error';

export interface CloudSyncState {
  mode: 'supabase' | 'local';
  status: CloudSyncStatus;
  error: string | null;
  lastSyncedAt: string | null;
  configSource: 'env' | 'local' | 'none';
  supabaseUrl: string;
}

function loadStoredData(): BakerySnapshot {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<BakerySnapshot>;
      if (
        Array.isArray(parsed.ingredients) &&
        Array.isArray(parsed.recipes) &&
        Array.isArray(parsed.orders)
      ) {
        return {
          categories: Array.isArray(parsed.categories)
            ? parsed.categories
            : INITIAL_CATEGORIES,
          ingredients: parsed.ingredients,
          recipes: parsed.recipes,
          orders: parsed.orders,
          saleSessionOpen:
            typeof parsed.saleSessionOpen === 'boolean' ? parsed.saleSessionOpen : true,
        };
      }
    }
  } catch {
    // ignore corrupted localStorage and fall back to defaults
  }
  return {
    categories: INITIAL_CATEGORIES,
    ingredients: INITIAL_INGREDIENTS,
    recipes: INITIAL_RECIPES,
    orders: createInitialOrders(),
    saleSessionOpen: true,
  };
}

export interface ComputedRecipeMetrics {
  batchCost: number;
  costPerPiece: number;
  profitPerPiece: number;
  marginPct: number;
  batchProfit: number;
}

export function computeRecipeMetrics(
  recipe: Recipe,
  ingredientMap: Map<string, Ingredient>
): ComputedRecipeMetrics {
  const batchCost = recipe.ingredients.reduce((sum, item) => {
    const ing = ingredientMap.get(item.ingredientId);
    if (!ing || ing.packQty <= 0) return sum;
    const unitPrice = ing.packPrice / ing.packQty;
    return sum + unitPrice * Math.max(0, item.qty);
  }, 0);

  const safeYield = Math.max(1, recipe.yieldCount || 1);
  const costPerPiece = batchCost / safeYield;
  const sellPrice = Math.max(0, recipe.sellPrice || 0);
  const profitPerPiece = sellPrice - costPerPiece;
  const marginPct = sellPrice > 0 ? (profitPerPiece / sellPrice) * 100 : 0;
  const batchProfit = profitPerPiece * safeYield;

  return {
    batchCost,
    costPerPiece,
    profitPerPiece,
    marginPct,
    batchProfit,
  };
}

export function useBakeryStore() {
  const [data, setData] = useState<BakerySnapshot>(loadStoredData);
  const latestDataRef = useRef<BakerySnapshot>(data);
  latestDataRef.current = data;

  const [activeTab, setActiveTab] = useState<AppTab>('baked-goods');
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(
    () => loadStoredData().recipes[0]?.id ?? 'rec-croissant'
  );
  const [isCreatingNewRecipe, setIsCreatingNewRecipe] = useState(false);

  const [configVersion, setConfigVersion] = useState(0);
  const initialConfig = getSupabaseConfig();
  const [syncState, setSyncState] = useState<CloudSyncState>(() => ({
    mode: initialConfig.source === 'none' ? 'local' : 'supabase',
    status: initialConfig.source === 'none' ? 'local' : 'loading',
    error: null,
    lastSyncedAt: null,
    configSource: initialConfig.source,
    supabaseUrl: initialConfig.url,
  }));

  const pendingOpsRef = useRef(0);
  const recipeSyncTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const realtimeReloadTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // ignore storage quota errors
    }
  }, [data]);

  const runRemoteOp = useCallback(async (op: () => Promise<void>) => {
    const client = getSupabaseClient();
    if (!client) return;

    pendingOpsRef.current += 1;
    setSyncState((prev) => ({
      ...prev,
      mode: 'supabase',
      status: 'syncing',
      error: null,
    }));

    try {
      await op();
      pendingOpsRef.current = Math.max(0, pendingOpsRef.current - 1);
      setSyncState((prev) => ({
        ...prev,
        mode: 'supabase',
        status: pendingOpsRef.current > 0 ? 'syncing' : 'synced',
        error: null,
        lastSyncedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
      }));
    } catch (err) {
      pendingOpsRef.current = Math.max(0, pendingOpsRef.current - 1);
      setSyncState((prev) => ({
        ...prev,
        mode: 'supabase',
        status: 'error',
        error: err instanceof Error ? err.message : 'Supabase 同步失败',
      }));
    }
  }, []);

  const refreshFromCloud = useCallback(async () => {
    const cfg = getSupabaseConfig();
    const client = getSupabaseClient();

    if (!client || cfg.source === 'none') {
      setSyncState({
        mode: 'local',
        status: 'local',
        error: null,
        lastSyncedAt: null,
        configSource: 'none',
        supabaseUrl: '',
      });
      return;
    }

    setSyncState((prev) => ({
      ...prev,
      mode: 'supabase',
      status: 'loading',
      error: null,
      configSource: cfg.source,
      supabaseUrl: cfg.url,
    }));

    try {
      const snapshot = await fetchOrSeedBakerySnapshot(client);
      setData(snapshot);
      setSelectedRecipeId((prevId) =>
        snapshot.recipes.some((r) => r.id === prevId)
          ? prevId
          : (snapshot.recipes[0]?.id ?? '')
      );
      setSyncState({
        mode: 'supabase',
        status: 'synced',
        error: null,
        lastSyncedAt: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }),
        configSource: cfg.source,
        supabaseUrl: cfg.url,
      });
    } catch (err) {
      setSyncState({
        mode: 'supabase',
        status: 'error',
        error: err instanceof Error ? err.message : '无法从 Supabase 加载数据',
        lastSyncedAt: null,
        configSource: cfg.source,
        supabaseUrl: cfg.url,
      });
    }
  }, []);

  // Initial load & Realtime subscription whenever Supabase config changes
  useEffect(() => {
    void refreshFromCloud();

    const client = getSupabaseClient();
    if (!client) return;

    const scheduleReload = () => {
      if (pendingOpsRef.current > 0 || recipeSyncTimersRef.current.size > 0) {
        return;
      }
      if (realtimeReloadTimerRef.current) {
        clearTimeout(realtimeReloadTimerRef.current);
      }
      realtimeReloadTimerRef.current = setTimeout(() => {
        void refreshFromCloud();
      }, 300);
    };

    const channel = client
      .channel('nynsbake-realtime-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'bakery_settings' },
        scheduleReload
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'categories' },
        scheduleReload
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'ingredients' },
        scheduleReload
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'recipes' },
        scheduleReload
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'sale_orders' },
        scheduleReload
      )
      .subscribe();

    return () => {
      if (realtimeReloadTimerRef.current) {
        clearTimeout(realtimeReloadTimerRef.current);
      }
      void client.removeChannel(channel);
    };
  }, [configVersion, refreshFromCloud]);

  // Clear pending recipe debounce timers on unmount
  useEffect(() => {
    const timers = recipeSyncTimersRef.current;
    return () => {
      timers.forEach((timer) => clearTimeout(timer));
      timers.clear();
    };
  }, []);

  const connectSupabase = useCallback(
    async (
      url: string,
      anonKey: string,
      pushLocalFirst = false
    ): Promise<{ ok: true } | { ok: false; message: string }> => {
      const check = await testSupabaseConnection(url, anonKey);
      if (!check.ok) {
        return check;
      }
      saveLocalSupabaseConfig(url, anonKey);
      if (pushLocalFirst) {
        const client = getSupabaseClient();
        if (client) {
          try {
            await replaceAllBakeryData(client, latestDataRef.current);
          } catch (err) {
            clearLocalSupabaseConfig();
            return {
              ok: false,
              message: err instanceof Error ? err.message : '上传本地数据到 Supabase 失败',
            };
          }
        }
      }
      setConfigVersion((v) => v + 1);
      return { ok: true };
    },
    []
  );

  const disconnectSupabase = useCallback(() => {
    clearLocalSupabaseConfig();
    setConfigVersion((v) => v + 1);
  }, []);

  const pushLocalToCloud = useCallback(async () => {
    const client = getSupabaseClient();
    if (!client) return;
    await runRemoteOp(() => replaceAllBakeryData(client, latestDataRef.current));
  }, [runRemoteOp]);

  const ingredientMap = useMemo(() => {
    const map = new Map<string, Ingredient>();
    data.ingredients.forEach((ing) => map.set(ing.id, ing));
    return map;
  }, [data.ingredients]);

  const recipeMetricsMap = useMemo(() => {
    const map = new Map<string, ComputedRecipeMetrics>();
    data.recipes.forEach((recipe) => {
      map.set(recipe.id, computeRecipeMetrics(recipe, ingredientMap));
    });
    return map;
  }, [data.recipes, ingredientMap]);

  const openRecipeInCalculator = (recipeId: string) => {
    setIsCreatingNewRecipe(false);
    setSelectedRecipeId(recipeId);
    setActiveTab('calculator');
  };

  const startNewRecipeInCalculator = () => {
    setIsCreatingNewRecipe(true);
    setActiveTab('calculator');
  };

  const addIngredient = (input: {
    name: string;
    packPrice: number;
    packQty: number;
    unit: IngredientUnit;
    packLabel?: string;
  }) => {
    const newIng: Ingredient = {
      id: `ing-${Date.now()}`,
      name: input.name.trim(),
      packPrice: Math.max(0.01, input.packPrice),
      packQty: Math.max(1, input.packQty),
      packLabel: input.packLabel?.trim() || undefined,
      unit: input.unit,
    };
    setData((prev) => ({
      ...prev,
      ingredients: [newIng, ...prev.ingredients],
    }));
    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => upsertIngredientRemote(client, newIng));
    }
    return newIng;
  };

  const updateIngredient = (
    id: string,
    patch: Partial<Pick<Ingredient, 'name' | 'packPrice' | 'packQty' | 'unit' | 'packLabel'>>
  ) => {
    setData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.map((ing) => (ing.id === id ? { ...ing, ...patch } : ing)),
    }));
    const client = getSupabaseClient();
    if (client) {
      setTimeout(() => {
        const latest = latestDataRef.current.ingredients.find((ing) => ing.id === id);
        if (latest) {
          void runRemoteOp(() => upsertIngredientRemote(client, latest));
        }
      }, 0);
    }
  };

  const deleteIngredient = (id: string) => {
    const affectedRecipeIds = latestDataRef.current.recipes
      .filter((r) => r.ingredients.some((it) => it.ingredientId === id))
      .map((r) => r.id);

    setData((prev) => ({
      ...prev,
      ingredients: prev.ingredients.filter((ing) => ing.id !== id),
      recipes: prev.recipes.map((r) => ({
        ...r,
        ingredients: r.ingredients.filter((it) => it.ingredientId !== id),
      })),
    }));

    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(async () => {
        await deleteIngredientRemote(client, id);
        for (const recId of affectedRecipeIds) {
          const updated = latestDataRef.current.recipes.find((r) => r.id === recId);
          if (updated) {
            await upsertRecipeRemote(client, updated);
          }
        }
      });
    }
  };

  const updateRecipe = (recipeId: string, updater: (prev: Recipe) => Recipe) => {
    setData((prev) => ({
      ...prev,
      recipes: prev.recipes.map((r) => (r.id === recipeId ? updater(r) : r)),
    }));

    const client = getSupabaseClient();
    if (client) {
      const existingTimer = recipeSyncTimersRef.current.get(recipeId);
      if (existingTimer) {
        clearTimeout(existingTimer);
      }
      const timer = setTimeout(() => {
        recipeSyncTimersRef.current.delete(recipeId);
        const latest = latestDataRef.current.recipes.find((r) => r.id === recipeId);
        if (latest) {
          void runRemoteOp(() => upsertRecipeRemote(client, latest));
        }
      }, 350);
      recipeSyncTimersRef.current.set(recipeId, timer);
    }
  };

  const createRecipe = (newRecipeInput: {
    name: string;
    category: RecipeCategory;
    yieldCount: number;
    yieldUnit: '件' | '个';
    sellPrice: number;
    ingredients: { ingredientId: string; qty: number }[];
  }) => {
    const created: Recipe = {
      id: `rec-${Date.now()}`,
      name: newRecipeInput.name.trim() || '新烘焙配方',
      category: newRecipeInput.category,
      yieldCount: Math.max(1, newRecipeInput.yieldCount),
      yieldUnit: newRecipeInput.yieldUnit,
      sellPrice: Math.max(0, newRecipeInput.sellPrice),
      showMarginPanel: true,
      ingredients: newRecipeInput.ingredients,
    };
    setData((prev) => ({
      ...prev,
      recipes: [created, ...prev.recipes],
    }));
    setIsCreatingNewRecipe(false);
    setSelectedRecipeId(created.id);

    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => upsertRecipeRemote(client, created));
    }
    return created;
  };

  const deleteRecipe = (recipeId: string) => {
    const pendingTimer = recipeSyncTimersRef.current.get(recipeId);
    if (pendingTimer) {
      clearTimeout(pendingTimer);
      recipeSyncTimersRef.current.delete(recipeId);
    }

    setData((prev) => {
      const remaining = prev.recipes.filter((r) => r.id !== recipeId);
      if (selectedRecipeId === recipeId) {
        setSelectedRecipeId(remaining[0]?.id ?? '');
      }
      return {
        ...prev,
        recipes: remaining,
      };
    });

    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => deleteRecipeRemote(client, recipeId));
    }
  };

  const toggleSaleSession = () => {
    const nextOpen = !latestDataRef.current.saleSessionOpen;
    setData((prev) => ({
      ...prev,
      saleSessionOpen: nextOpen,
    }));
    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => updateSaleSessionRemote(client, nextOpen));
    }
  };

  const recordSaleOrder = (input: {
    customerName: string;
    date: string;
    paymentMethod: PaymentMethod;
    items: SaleOrderItem[];
  }) => {
    const todayStr = getTodayStr();
    const isBackdated = Boolean(input.date && input.date < todayStr);
    const totalRevenue = input.items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
    const totalCost = input.items.reduce((s, it) => s + it.unitCost * it.qty, 0);
    const totalProfit = totalRevenue - totalCost;
    const totalPieces = input.items.reduce((s, it) => s + it.qty, 0);
    const now = new Date();
    const timeLabel = isBackdated
      ? `补录 ${input.date}`
      : now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

    const newOrder: SaleOrder = {
      id: `ord-${Date.now()}`,
      customerName: input.customerName.trim() || '散客',
      date: input.date || todayStr,
      timeLabel,
      paymentMethod: input.paymentMethod,
      items: input.items,
      totalRevenue,
      totalCost,
      totalProfit,
      totalPieces,
      isBackdated,
    };

    setData((prev) => ({
      ...prev,
      orders: [newOrder, ...prev.orders],
    }));

    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => upsertOrderRemote(client, newOrder));
    }

    return newOrder;
  };

  const updateSaleOrder = (
    orderId: string,
    input: {
      customerName: string;
      date: string;
      paymentMethod: PaymentMethod;
      items: SaleOrderItem[];
    }
  ) => {
    const todayStr = getTodayStr();
    const isBackdated = Boolean(input.date && input.date < todayStr);
    const totalRevenue = input.items.reduce((s, it) => s + it.unitPrice * it.qty, 0);
    const totalCost = input.items.reduce((s, it) => s + it.unitCost * it.qty, 0);
    const totalProfit = totalRevenue - totalCost;
    const totalPieces = input.items.reduce((s, it) => s + it.qty, 0);

    setData((prev) => ({
      ...prev,
      orders: prev.orders.map((order) => {
        if (order.id !== orderId) return order;
        let timeLabel = order.timeLabel;
        if (isBackdated && order.date !== input.date) {
          timeLabel = `补录 ${input.date}`;
        } else if (!isBackdated && order.isBackdated) {
          timeLabel = new Date().toLocaleTimeString([], {
            hour: 'numeric',
            minute: '2-digit',
          });
        }
        return {
          ...order,
          customerName: input.customerName.trim() || '散客',
          date: input.date || todayStr,
          timeLabel,
          paymentMethod: input.paymentMethod,
          items: input.items,
          totalRevenue,
          totalCost,
          totalProfit,
          totalPieces,
          isBackdated,
        };
      }),
    }));

    const client = getSupabaseClient();
    if (client) {
      setTimeout(() => {
        const updated = latestDataRef.current.orders.find((o) => o.id === orderId);
        if (updated) {
          void runRemoteOp(() => upsertOrderRemote(client, updated));
        }
      }, 0);
    }
  };

  const deleteSaleOrder = (orderId: string) => {
    setData((prev) => ({
      ...prev,
      orders: prev.orders.filter((order) => order.id !== orderId),
    }));
    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => deleteOrderRemote(client, orderId));
    }
  };

  const addCategory = (label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return null;
    const duplicate = latestDataRef.current.categories.find(
      (c) => c.label.toLowerCase() === trimmed.toLowerCase()
    );
    if (duplicate) return duplicate;

    const newCat: CategoryItem = {
      id: `cat-${Date.now()}`,
      label: trimmed,
    };
    const nextOrder = latestDataRef.current.categories.length;
    setData((prev) => ({
      ...prev,
      categories: [...prev.categories, newCat],
    }));

    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => upsertCategoryRemote(client, newCat, nextOrder));
    }
    return newCat;
  };

  const removeCategory = (categoryId: string) => {
    setData((prev) => ({
      ...prev,
      categories: prev.categories.filter((c) => c.id !== categoryId),
      recipes: prev.recipes.map((r) =>
        r.category === categoryId ? { ...r, category: '' } : r
      ),
    }));
    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => deleteCategoryRemote(client, categoryId));
    }
  };

  const resetToDemoData = () => {
    const fresh: BakerySnapshot = {
      categories: INITIAL_CATEGORIES,
      ingredients: INITIAL_INGREDIENTS,
      recipes: INITIAL_RECIPES,
      orders: createInitialOrders(),
      saleSessionOpen: true,
    };
    setData(fresh);
    setSelectedRecipeId(fresh.recipes[0].id);
    setIsCreatingNewRecipe(false);

    const client = getSupabaseClient();
    if (client) {
      void runRemoteOp(() => replaceAllBakeryData(client, fresh));
    }
  };

  return {
    categories: data.categories,
    ingredients: data.ingredients,
    recipes: data.recipes,
    orders: data.orders,
    saleSessionOpen: data.saleSessionOpen,
    activeTab,
    setActiveTab,
    selectedRecipeId,
    setSelectedRecipeId,
    isCreatingNewRecipe,
    setIsCreatingNewRecipe,
    ingredientMap,
    recipeMetricsMap,
    syncState,
    refreshFromCloud,
    connectSupabase,
    disconnectSupabase,
    pushLocalToCloud,
    openRecipeInCalculator,
    startNewRecipeInCalculator,
    addIngredient,
    updateIngredient,
    deleteIngredient,
    updateRecipe,
    createRecipe,
    deleteRecipe,
    addCategory,
    removeCategory,
    toggleSaleSession,
    recordSaleOrder,
    updateSaleOrder,
    deleteSaleOrder,
    resetToDemoData,
  };
}
