import { FormEvent, useEffect, useMemo, useState } from 'react';
import { ComputedRecipeMetrics, computeRecipeMetrics } from '../hooks/useBakeryStore';
import {
  CategoryItem,
  Ingredient,
  Recipe,
  RecipeCategory,
  RecipeIngredientItem,
} from '../types/bakery';

interface CalculatorViewProps {
  recipes: Recipe[];
  categories: CategoryItem[];
  selectedRecipeId: string;
  onSelectRecipeId: (id: string) => void;
  ingredients: Ingredient[];
  ingredientMap: Map<string, Ingredient>;
  recipeMetricsMap: Map<string, ComputedRecipeMetrics>;
  isCreatingNew: boolean;
  onCancelNew: () => void;
  onUpdateRecipe: (recipeId: string, updater: (prev: Recipe) => Recipe) => void;
  onCreateRecipe: (input: {
    name: string;
    category: RecipeCategory;
    yieldCount: number;
    yieldUnit: '件' | '个';
    sellPrice: number;
    ingredients: RecipeIngredientItem[];
  }) => Recipe;
  onDeleteRecipe?: (recipeId: string) => void;
}

export function CalculatorView({
  recipes,
  categories,
  selectedRecipeId,
  onSelectRecipeId,
  ingredients,
  ingredientMap,
  recipeMetricsMap,
  isCreatingNew,
  onCancelNew,
  onUpdateRecipe,
  onCreateRecipe,
  onDeleteRecipe,
}: CalculatorViewProps) {
  const activeRecipe = useMemo(
    () => recipes.find((r) => r.id === selectedRecipeId) ?? recipes[0],
    [recipes, selectedRecipeId]
  );

  // Quick add ingredient panel state
  const [showAddIngPanel, setShowAddIngPanel] = useState(false);
  const [confirmDeleteRecipe, setConfirmDeleteRecipe] = useState(false);
  const [newIngId, setNewIngId] = useState(() => ingredients[0]?.id ?? '');
  const [newIngQty, setNewIngQty] = useState('15');

  // New recipe draft state when isCreatingNew is true
  const [draftName, setDraftName] = useState('');
  const [draftCategory, setDraftCategory] = useState<RecipeCategory>(
    () => categories[0]?.id ?? ''
  );
  const [draftYield, setDraftYield] = useState(12);
  const [draftYieldUnit, setDraftYieldUnit] = useState<'件' | '个'>('件');
  const [draftSellPrice, setDraftSellPrice] = useState('14.00');
  const [draftIngredients, setDraftIngredients] = useState<RecipeIngredientItem[]>(() =>
    ingredients.slice(0, 3).map((ing) => ({
      ingredientId: ing.id,
      qty: ing.unit === '粒' ? 2 : 200,
    }))
  );

  useEffect(() => {
    setConfirmDeleteRecipe(false);
  }, [selectedRecipeId]);

  useEffect(() => {
    if (ingredients.length > 0 && !ingredientMap.has(newIngId)) {
      setNewIngId(ingredients[0].id);
    }
  }, [ingredients, ingredientMap, newIngId]);

  const draftMetrics = useMemo(() => {
    const tempRecipe: Recipe = {
      id: 'draft',
      name: draftName || '新配方',
      category: draftCategory,
      yieldCount: Math.max(1, draftYield),
      yieldUnit: draftYieldUnit,
      sellPrice: parseFloat(draftSellPrice) || 0,
      showMarginPanel: true,
      ingredients: draftIngredients,
    };
    return computeRecipeMetrics(tempRecipe, ingredientMap);
  }, [draftName, draftCategory, draftYield, draftYieldUnit, draftSellPrice, draftIngredients, ingredientMap]);

  if (isCreatingNew) {
    const handleAddDraftIng = (e: FormEvent) => {
      e.preventDefault();
      if (!newIngId) return;
      const qtyVal = Math.max(0.1, parseFloat(newIngQty) || 1);
      setDraftIngredients((prev) => {
        const existing = prev.find((it) => it.ingredientId === newIngId);
        if (existing) {
          return prev.map((it) =>
            it.ingredientId === newIngId ? { ...it, qty: it.qty + qtyVal } : it
          );
        }
        return [...prev, { ingredientId: newIngId, qty: qtyVal }];
      });
      setShowAddIngPanel(false);
    };

    const handleSaveNewRecipe = (e: FormEvent) => {
      e.preventDefault();
      if (!draftName.trim()) return;
      onCreateRecipe({
        name: draftName,
        category: draftCategory,
        yieldCount: draftYield,
        yieldUnit: draftYieldUnit,
        sellPrice: parseFloat(draftSellPrice) || 0,
        ingredients: draftIngredients,
      });
      setDraftName('');
    };

    const isDraftLoss = draftMetrics.profitPerPiece < 0;

    return (
      <form onSubmit={handleSaveNewRecipe} className="flex flex-col gap-4">
        <section className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              新建烘焙配方
            </span>
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface">
              {draftName.trim() || '未命名配方'}
            </h1>
          </div>
          <button
            type="button"
            onClick={onCancelNew}
            className="min-h-[40px] px-3 py-2 rounded bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-lg hover:bg-light-surface-container-low"
          >
            取消
          </button>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
          {/* Left summary + basic metadata */}
          <div className="md:col-span-5 flex flex-col gap-4">
            <section className="bg-light-surface-container-low border border-light-outline-variant rounded p-4 flex flex-col gap-3">
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-light-on-surface">
                  配方名称
                </span>
                <input
                  type="text"
                  required
                  value={draftName}
                  onChange={(e) => setDraftName(e.target.value)}
                  placeholder="例如：黑芝麻盐可颂"
                  className="min-h-[44px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    分类
                  </span>
                  <select
                    value={draftCategory}
                    onChange={(e) => setDraftCategory(e.target.value)}
                    className="min-h-[44px] px-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface"
                  >
                    <option value="">未分类</option>
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    计量单位
                  </span>
                  <select
                    value={draftYieldUnit}
                    onChange={(e) => setDraftYieldUnit(e.target.value as '件' | '个')}
                    className="min-h-[44px] px-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface"
                  >
                    <option value="件">件</option>
                    <option value="个">个</option>
                  </select>
                </label>
              </div>
              <div className="pt-3 border-t border-light-outline-variant flex items-baseline justify-between">
                <div className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    单件成本
                  </span>
                  <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                    RM {draftMetrics.costPerPiece.toFixed(2)}
                  </span>
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    整批总成本
                  </span>
                  <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                    RM {draftMetrics.batchCost.toFixed(2)}
                  </span>
                </div>
              </div>
              <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-3">
                <span className="font-label text-label-lg text-light-on-surface">
                  出炉产量 ({draftYieldUnit})
                </span>
                <div className="inline-flex items-center bg-light-surface-container-lowest border border-light-outline-variant rounded-sm">
                  <button
                    type="button"
                    disabled={draftYield <= 1}
                    onClick={() => setDraftYield((v) => Math.max(1, v - 1))}
                    aria-label="减少产量"
                    className="w-10 h-10 inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low rounded-l-sm disabled:text-light-outline"
                  >
                    <span className="material-symbols-outlined text-[18px]">remove</span>
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    value={draftYield}
                    onChange={(e) =>
                      setDraftYield(Math.max(1, parseInt(e.target.value, 10) || 1))
                    }
                    className="w-14 h-10 text-center bg-transparent border-x border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setDraftYield((v) => Math.min(200, v + 1))}
                    aria-label="增加产量"
                    className="w-10 h-10 inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low rounded-r-sm"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    单件售价 (RM)
                  </span>
                  <div className="relative flex items-center">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant absolute left-2 pointer-events-none">
                      RM
                    </span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={draftSellPrice}
                      onChange={(e) => setDraftSellPrice(e.target.value)}
                      className="w-full min-h-[40px] pl-9 pr-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
                    />
                  </div>
                </label>
                <div className="flex flex-col justify-between gap-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      单件毛利
                    </span>
                    <span
                      className={`font-mono text-mono-sm px-1.5 rounded-sm tabular-nums ${
                        isDraftLoss
                          ? 'bg-light-error text-light-on-error'
                          : 'bg-success text-on-success'
                      }`}
                    >
                      {draftMetrics.marginPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-1">
                    <span
                      className={`font-mono text-mono-md tabular-nums ${
                        isDraftLoss ? 'text-light-error' : 'text-success'
                      }`}
                    >
                      {isDraftLoss ? '-RM ' : 'RM '}
                      {Math.abs(draftMetrics.profitPerPiece).toFixed(2)}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {draftMetrics.batchProfit >= 0 ? '+RM ' : '-RM '}
                      {Math.abs(draftMetrics.batchProfit).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>

          {/* Right ingredient rows */}
          <div className="md:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-title text-title-md text-light-on-surface">原料用量</h2>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {draftIngredients.length} 项
              </span>
            </div>

            <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded divide-y divide-light-outline-variant">
              {draftIngredients.map((item) => {
                const ing = ingredientMap.get(item.ingredientId);
                if (!ing) return null;
                const unitPrice = ing.packPrice / ing.packQty;
                const lineCost = unitPrice * item.qty;
                return (
                  <div
                    key={item.ingredientId}
                    className="p-3 flex items-center justify-between gap-2"
                  >
                    <div className="flex flex-col gap-0.5 min-w-0 flex-1">
                      <span className="font-label text-label-lg text-light-on-surface truncate">
                        {ing.name}
                      </span>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                        RM {unitPrice.toFixed(3)} / {ing.unit}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <input
                        type="number"
                        min={0}
                        step={ing.unit === '粒' ? 1 : 5}
                        value={item.qty}
                        onChange={(e) => {
                          const v = Math.max(0, parseFloat(e.target.value) || 0);
                          setDraftIngredients((prev) =>
                            prev.map((it) =>
                              it.ingredientId === item.ingredientId ? { ...it, qty: v } : it
                            )
                          );
                        }}
                        className="w-16 min-h-[40px] px-2 text-right rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
                      />
                      <span className="font-mono text-mono-sm text-light-on-surface-variant w-5">
                        {ing.unit}
                      </span>
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums w-20 text-right">
                        RM {lineCost.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setDraftIngredients((prev) =>
                            prev.filter((it) => it.ingredientId !== item.ingredientId)
                          )
                        }
                        aria-label={`移除 ${ing.name}`}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-sm text-light-outline hover:text-light-error hover:bg-light-surface-container"
                      >
                        <span className="material-symbols-outlined text-[16px]">close</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setShowAddIngPanel((v) => !v)}
              className="w-full min-h-[44px] px-4 py-2 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low inline-flex items-center justify-center gap-2"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span className="font-label text-label-lg">从原料库添加</span>
            </button>

            {showAddIngPanel && (
              <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 col-span-2">
                  <span className="font-label text-label-sm text-light-on-surface">
                    选择原料
                  </span>
                  <select
                    value={newIngId}
                    onChange={(e) => setNewIngId(e.target.value)}
                    className="min-h-[44px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface"
                  >
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} (RM {(ing.packPrice / ing.packQty).toFixed(3)}/{ing.unit})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    用量
                  </span>
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    value={newIngQty}
                    onChange={(e) => setNewIngQty(e.target.value)}
                    className="min-h-[44px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
                  />
                </label>
                <div className="flex items-end">
                  <button
                    type="button"
                    onClick={handleAddDraftIng}
                    className="w-full min-h-[44px] rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container"
                  >
                    添加原料
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              className="w-full min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container font-label text-label-lg"
            >
              保存新配方
            </button>
          </div>
        </div>
      </form>
    );
  }

  if (!activeRecipe) {
    return null;
  }

  const metrics = recipeMetricsMap.get(activeRecipe.id) ?? {
    batchCost: 0,
    costPerPiece: 0,
    profitPerPiece: 0,
    marginPct: 0,
    batchProfit: 0,
  };
  const isLoss = metrics.profitPerPiece < 0;

  const handleAddIngredientRow = (e: FormEvent) => {
    e.preventDefault();
    if (!newIngId) return;
    const qtyVal = Math.max(0.1, parseFloat(newIngQty) || 1);
    onUpdateRecipe(activeRecipe.id, (prev) => {
      const exists = prev.ingredients.some((it) => it.ingredientId === newIngId);
      if (exists) {
        return {
          ...prev,
          ingredients: prev.ingredients.map((it) =>
            it.ingredientId === newIngId ? { ...it, qty: it.qty + qtyVal } : it
          ),
        };
      }
      return {
        ...prev,
        ingredients: [...prev.ingredients, { ingredientId: newIngId, qty: qtyVal }],
      };
    });
    setShowAddIngPanel(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Recipe Title & Recipe Selector */}
      <section className="flex flex-col md:flex-row md:items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            配方成本计算器
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance">
            {activeRecipe.name}
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <label className="flex items-center gap-1.5">
            <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
              分类:
            </span>
            <select
              aria-label="配方分类"
              value={activeRecipe.category}
              onChange={(e) =>
                onUpdateRecipe(activeRecipe.id, (prev) => ({
                  ...prev,
                  category: e.target.value,
                }))
              }
              className="min-h-[40px] pl-2.5 pr-7 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              <option value="">未分类</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-1.5">
            <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
              切换配方:
            </span>
            <select
              aria-label="选择配方"
              value={activeRecipe.id}
              onChange={(e) => {
                setConfirmDeleteRecipe(false);
                onSelectRecipeId(e.target.value);
              }}
              className="min-h-[40px] pl-3 pr-8 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            >
              {recipes.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </label>

          {onDeleteRecipe && recipes.length > 1 && (
            !confirmDeleteRecipe ? (
              <button
                type="button"
                onClick={() => setConfirmDeleteRecipe(true)}
                aria-label={`删除配方 ${activeRecipe.name}`}
                className="min-h-[40px] px-2.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:text-light-error hover:border-light-error transition-colors duration-100 inline-flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  delete
                </span>
                <span className="font-label text-label-sm">删除</span>
              </button>
            ) : (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteRecipe(activeRecipe.id);
                    setConfirmDeleteRecipe(false);
                  }}
                  className="min-h-[40px] px-2.5 rounded-sm bg-light-error text-light-on-error font-label text-label-sm"
                >
                  确认删除
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteRecipe(false)}
                  className="min-h-[40px] px-2.5 rounded-sm bg-light-surface-container text-light-on-surface font-label text-label-sm"
                >
                  取消
                </button>
              </div>
            )
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Live Cost Per Piece Summary & Yield Stepper */}
        <section className="md:col-span-5 bg-light-surface-container-low border border-light-outline-variant rounded p-4 flex flex-col gap-3">
          <div className="flex items-baseline justify-between gap-3">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                单件成本
              </span>
              <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                RM {metrics.costPerPiece.toFixed(2)}
              </span>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                整批总成本
              </span>
              <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                RM {metrics.batchCost.toFixed(2)}
              </span>
            </div>
          </div>

          <div className="pt-3 border-t border-light-outline-variant flex items-center justify-between gap-3">
            <span
              id="stp-yield-label"
              className="font-label text-label-lg text-light-on-surface"
            >
              出炉产量 ({activeRecipe.yieldUnit})
            </span>
            <div
              role="group"
              aria-labelledby="stp-yield-label"
              className="inline-flex items-center bg-light-surface-container-lowest border border-light-outline-variant rounded-sm"
            >
              <button
                type="button"
                disabled={activeRecipe.yieldCount <= 1}
                onClick={() =>
                  onUpdateRecipe(activeRecipe.id, (prev) => ({
                    ...prev,
                    yieldCount: Math.max(1, prev.yieldCount - 1),
                  }))
                }
                aria-label="减少产量"
                className="w-10 h-10 inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low rounded-l-sm disabled:text-light-outline disabled:cursor-not-allowed transition-colors duration-100"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  remove
                </span>
              </button>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={200}
                step={1}
                value={activeRecipe.yieldCount}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(200, parseInt(e.target.value, 10) || 1));
                  onUpdateRecipe(activeRecipe.id, (prev) => ({ ...prev, yieldCount: val }));
                }}
                aria-label={`出炉产量（${activeRecipe.yieldUnit}）`}
                className="w-14 h-10 text-center bg-transparent border-x border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
              />
              <button
                type="button"
                onClick={() =>
                  onUpdateRecipe(activeRecipe.id, (prev) => ({
                    ...prev,
                    yieldCount: Math.min(200, prev.yieldCount + 1),
                  }))
                }
                aria-label="增加产量"
                className="w-10 h-10 inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low rounded-r-sm transition-colors duration-100"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add
                </span>
              </button>
            </div>
          </div>

          {/* Profit Margin Toggle & Pricing Panel */}
          <div className="pt-3 border-t border-light-outline-variant flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <span
                id="margin-toggle-label"
                className="font-label text-label-lg text-light-on-surface"
              >
                目标售价与毛利
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={activeRecipe.showMarginPanel}
                aria-labelledby="margin-toggle-label"
                onClick={() =>
                  onUpdateRecipe(activeRecipe.id, (prev) => ({
                    ...prev,
                    showMarginPanel: !prev.showMarginPanel,
                  }))
                }
                className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-100 flex items-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
                  activeRecipe.showMarginPanel
                    ? 'bg-light-primary justify-end'
                    : 'bg-light-outline justify-start'
                }`}
              >
                <span className="w-5 h-5 rounded-full bg-light-on-primary transition-transform duration-100" />
              </button>
            </div>

            {activeRecipe.showMarginPanel && (
              <div className="grid grid-cols-2 gap-3 bg-light-surface-container-lowest border border-light-outline-variant rounded-sm p-3">
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface-variant">
                    单件售价 (RM)
                  </span>
                  <div className="relative flex items-center">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant absolute left-2 pointer-events-none">
                      RM
                    </span>
                    <input
                      type="number"
                      step="0.50"
                      min="0"
                      value={activeRecipe.sellPrice}
                      onChange={(e) => {
                        const val = Math.max(0, parseFloat(e.target.value) || 0);
                        onUpdateRecipe(activeRecipe.id, (prev) => ({ ...prev, sellPrice: val }));
                      }}
                      aria-label="目标单件售价"
                      className="w-full min-h-[40px] pl-9 pr-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                  </div>
                </label>
                <div className="flex flex-col justify-between gap-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      单件毛利
                    </span>
                    <span
                      className={`font-mono text-mono-sm px-1.5 rounded-sm tabular-nums ${
                        isLoss
                          ? 'bg-light-error text-light-on-error'
                          : 'bg-success text-on-success'
                      }`}
                    >
                      {metrics.marginPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-1">
                    <span
                      className={`font-mono text-mono-md tabular-nums ${
                        isLoss ? 'text-light-error' : 'text-success'
                      }`}
                    >
                      {isLoss ? '-RM ' : 'RM '}
                      {Math.abs(metrics.profitPerPiece).toFixed(2)}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      {metrics.batchProfit >= 0 ? '+RM ' : '-RM '}
                      {Math.abs(metrics.batchProfit).toFixed(2)}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Ingredients Used Section */}
        <section className="md:col-span-7 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-on-surface">原料用量</h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {activeRecipe.ingredients.length} 项
            </span>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded divide-y divide-light-outline-variant">
            {activeRecipe.ingredients.map((item) => {
              const ing = ingredientMap.get(item.ingredientId);
              if (!ing) return null;
              const unitPrice = ing.packPrice / ing.packQty;
              const lineCost = unitPrice * Math.max(0, item.qty);
              return (
                <div
                  key={item.ingredientId}
                  className="p-3 flex items-center justify-between gap-2"
                >
                  <div className="flex flex-col gap-1 min-w-0 flex-1">
                    <span className="font-label text-label-lg text-light-on-surface truncate">
                      {ing.name}
                    </span>
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      RM {unitPrice.toFixed(3)} / {ing.unit}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      type="number"
                      min={0}
                      step={ing.unit === '粒' ? 1 : 5}
                      value={item.qty}
                      onChange={(e) => {
                        const qty = Math.max(0, parseFloat(e.target.value) || 0);
                        onUpdateRecipe(activeRecipe.id, (prev) => ({
                          ...prev,
                          ingredients: prev.ingredients.map((row) =>
                            row.ingredientId === item.ingredientId ? { ...row, qty } : row
                          ),
                        }));
                      }}
                      aria-label={`${ing.name}用量（${ing.unit}）`}
                      className="w-16 min-h-[40px] px-2 text-right rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:border-light-primary focus:ring-1 focus:ring-light-primary"
                    />
                    <span className="font-mono text-mono-sm text-light-on-surface-variant w-5">
                      {ing.unit}
                    </span>
                    <span className="font-mono text-mono-md text-light-on-surface tabular-nums w-20 text-right">
                      RM {lineCost.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateRecipe(activeRecipe.id, (prev) => ({
                          ...prev,
                          ingredients: prev.ingredients.filter(
                            (row) => row.ingredientId !== item.ingredientId
                          ),
                        }))
                      }
                      aria-label={`移除 ${ing.name}`}
                      className="w-7 h-7 inline-flex items-center justify-center rounded-sm text-light-outline hover:text-light-error hover:bg-light-surface-container"
                    >
                      <span className="material-symbols-outlined text-[16px]">close</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAddIngPanel((v) => !v)}
            className="w-full min-h-[44px] px-4 py-2 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-100 inline-flex items-center justify-center gap-2"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              add
            </span>
            <span className="font-label text-label-lg">从原料库添加</span>
          </button>

          {showAddIngPanel && (
            <form
              onSubmit={handleAddIngredientRow}
              className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 flex flex-col gap-3"
            >
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col gap-1 col-span-2">
                  <span className="font-label text-label-sm text-light-on-surface">
                    选择原料
                  </span>
                  <select
                    value={newIngId}
                    onChange={(e) => setNewIngId(e.target.value)}
                    className="min-h-[44px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-md text-light-on-surface"
                  >
                    {ingredients.map((ing) => (
                      <option key={ing.id} value={ing.id}>
                        {ing.name} (RM {(ing.packPrice / ing.packQty).toFixed(3)}/{ing.unit})
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1">
                  <span className="font-label text-label-sm text-light-on-surface">
                    用量
                  </span>
                  <input
                    type="number"
                    min="1"
                    step="any"
                    value={newIngQty}
                    onChange={(e) => setNewIngQty(e.target.value)}
                    className="min-h-[44px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
                  />
                </label>
                <div className="flex items-end">
                  <button
                    type="submit"
                    className="w-full min-h-[44px] rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-100"
                  >
                    添加原料
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
