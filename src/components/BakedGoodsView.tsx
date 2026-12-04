import { FormEvent, useMemo, useState } from 'react';
import { ComputedRecipeMetrics } from '../hooks/useBakeryStore';
import { CategoryItem, Recipe, RecipeCategory } from '../types/bakery';

interface BakedGoodsViewProps {
  recipes: Recipe[];
  categories: CategoryItem[];
  recipeMetricsMap: Map<string, ComputedRecipeMetrics>;
  onOpenRecipe: (recipeId: string) => void;
  onNewRecipe: () => void;
  onAddCategory: (label: string) => CategoryItem | null;
  onRemoveCategory: (categoryId: string) => void;
}

type CategoryFilter = 'all' | RecipeCategory;
type SortMode = 'default' | 'cost-asc' | 'margin-desc';

export function BakedGoodsView({
  recipes,
  categories,
  recipeMetricsMap,
  onOpenRecipe,
  onNewRecipe,
  onAddCategory,
  onRemoveCategory,
}: BakedGoodsViewProps) {
  const [filter, setFilter] = useState<CategoryFilter>('all');
  const [sortMode, setSortMode] = useState<SortMode>('default');
  const [isManagingCategories, setIsManagingCategories] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState('');

  const handleAddCategorySubmit = (e: FormEvent) => {
    e.preventDefault();
    const created = onAddCategory(newCategoryLabel);
    if (created) {
      setNewCategoryLabel('');
    }
  };

  const handleRemoveCategoryClick = (categoryId: string) => {
    if (filter === categoryId) {
      setFilter('all');
    }
    onRemoveCategory(categoryId);
  };

  const filteredAndSorted = useMemo(() => {
    const filtered =
      filter === 'all' ? recipes : recipes.filter((r) => r.category === filter);

    const list = [...filtered];
    if (sortMode === 'cost-asc') {
      list.sort((a, b) => {
        const ca = recipeMetricsMap.get(a.id)?.costPerPiece ?? 0;
        const cb = recipeMetricsMap.get(b.id)?.costPerPiece ?? 0;
        return ca - cb;
      });
    } else if (sortMode === 'margin-desc') {
      list.sort((a, b) => {
        const ma = recipeMetricsMap.get(a.id)?.marginPct ?? 0;
        const mb = recipeMetricsMap.get(b.id)?.marginPct ?? 0;
        return mb - ma;
      });
    }
    return list;
  }, [recipes, filter, sortMode, recipeMetricsMap]);

  const { avgCost, avgMargin } = useMemo(() => {
    if (filteredAndSorted.length === 0) return { avgCost: 0, avgMargin: 0 };
    let costSum = 0;
    let marginSum = 0;
    filteredAndSorted.forEach((r) => {
      const m = recipeMetricsMap.get(r.id);
      if (m) {
        costSum += m.costPerPiece;
        marginSum += m.marginPct;
      }
    });
    return {
      avgCost: costSum / filteredAndSorted.length,
      avgMargin: marginSum / filteredAndSorted.length,
    };
  }, [filteredAndSorted, recipeMetricsMap]);

  return (
    <div className="flex flex-col gap-4">
      {/* Page Title & Primary Action */}
      <section className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance">
            烘焙品
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            点击任意配方调整原料用量与产量。
          </p>
        </div>
        <button
          type="button"
          onClick={onNewRecipe}
          className="min-h-[44px] px-3 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-100 inline-flex items-center justify-center gap-1 shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            add
          </span>
          <span className="font-label text-label-lg">新建配方</span>
        </button>
      </section>

      {/* Ledger Summary Strip */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            平均单件成本
          </span>
          <span className="font-mono text-mono-lg text-light-primary tabular-nums">
            RM {avgCost.toFixed(2)}
          </span>
        </div>
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            平均毛利率 (<span>{filteredAndSorted.length}</span>)
          </span>
          <span className="font-mono text-mono-lg text-success tabular-nums">
            {avgMargin.toFixed(1)}%
          </span>
        </div>
      </section>

      {/* Category Filter Chips & Sort Row */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <section
            aria-label="筛选烘焙品"
            className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0"
          >
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`min-h-[36px] px-3 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 transition-colors duration-100 ${
                filter === 'all'
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
              }`}
            >
              全部 ({recipes.length})
            </button>

            {categories.map((cat) => {
              const active = filter === cat.id;
              return (
                <div
                  key={cat.id}
                  className={`min-h-[36px] rounded-full inline-flex items-center shrink-0 transition-colors duration-100 ${
                    active
                      ? 'bg-light-primary text-light-on-primary'
                      : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setFilter(cat.id)}
                    className={`min-h-[36px] ${
                      isManagingCategories ? 'pl-3 pr-1.5' : 'px-3'
                    } font-label text-label-sm whitespace-nowrap`}
                  >
                    {cat.label}
                  </button>
                  {isManagingCategories && (
                    <button
                      type="button"
                      onClick={() => handleRemoveCategoryClick(cat.id)}
                      aria-label={`删除分类 ${cat.label}`}
                      className={`min-w-[28px] min-h-[28px] mr-1 rounded-full inline-flex items-center justify-center transition-colors duration-100 ${
                        active
                          ? 'text-light-on-primary/90 hover:bg-white/20'
                          : 'text-light-outline hover:text-light-error hover:bg-light-surface-container'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        close
                      </span>
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setIsManagingCategories((v) => !v)}
              aria-expanded={isManagingCategories}
              className={`min-h-[36px] px-2.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors duration-100 ${
                isManagingCategories
                  ? 'bg-light-surface-container-high text-light-on-surface border border-light-outline'
                  : 'bg-light-surface-container-lowest border border-dashed border-light-outline text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                {isManagingCategories ? 'check' : 'tune'}
              </span>
              <span>{isManagingCategories ? '完成' : '管理分类'}</span>
            </button>
          </section>

          <div className="flex items-center justify-between gap-2">
            <span className="font-label text-label-sm text-light-on-surface-variant md:hidden">
              配方列表
            </span>
            <label className="inline-flex items-center gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface-variant whitespace-nowrap">
                排序:
              </span>
              <select
                aria-label="排序方式"
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                className="min-h-[36px] pl-2 pr-7 py-1 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-label text-label-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                <option value="default">默认</option>
                <option value="cost-asc">单件成本最低</option>
                <option value="margin-desc">毛利率最高</option>
              </select>
            </label>
          </div>
        </div>

        {isManagingCategories && (
          <form
            onSubmit={handleAddCategorySubmit}
            className="bg-light-surface-container-low border border-light-outline-variant rounded p-2.5 flex items-center gap-2"
          >
            <input
              type="text"
              value={newCategoryLabel}
              onChange={(e) => setNewCategoryLabel(e.target.value)}
              placeholder="输入新分类名称（如：塔派、吐司）"
              aria-label="新分类名称"
              className="flex-1 min-h-[38px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-outline font-body text-body-sm focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
            <button
              type="submit"
              disabled={!newCategoryLabel.trim()}
              className={`min-h-[38px] px-3 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm whitespace-nowrap inline-flex items-center gap-1 transition-colors duration-100 ${
                !newCategoryLabel.trim()
                  ? 'opacity-50 cursor-not-allowed'
                  : 'hover:bg-light-primary-container'
              }`}
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                add
              </span>
              <span>添加分类</span>
            </button>
          </form>
        )}
      </div>

      {/* 2-Column Mobile / 3-Column Desktop Batch Grid */}
      {filteredAndSorted.length === 0 ? (
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-6 text-center flex flex-col items-center gap-2">
          <p className="font-body text-body-md text-light-on-surface-variant">
            当前分类暂无配方
          </p>
          <button
            type="button"
            onClick={onNewRecipe}
            className="min-h-[40px] px-4 py-2 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
          >
            新建配方
          </button>
        </div>
      ) : (
        <section
          aria-label="烘焙品列表"
          className="grid grid-cols-2 md:grid-cols-3 items-stretch gap-3"
        >
          {filteredAndSorted.map((recipe) => {
            const metrics = recipeMetricsMap.get(recipe.id) ?? {
              batchCost: 0,
              costPerPiece: 0,
              profitPerPiece: 0,
              marginPct: 0,
              batchProfit: 0,
            };
            const isLoss = metrics.profitPerPiece < 0;
            return (
              <button
                key={recipe.id}
                type="button"
                onClick={() => onOpenRecipe(recipe.id)}
                className="text-left h-full bg-light-surface-container-lowest border border-light-outline-variant rounded p-3 flex flex-col justify-between gap-3 hover:border-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary transition-colors duration-100"
              >
                <header className="flex flex-col gap-1 w-full">
                  <span className="font-label text-label-sm text-light-on-surface-variant tabular-nums">
                    {recipe.yieldCount} {recipe.yieldUnit} · RM {metrics.batchCost.toFixed(2)}
                  </span>
                  <h2 className="font-title text-title-md text-light-on-surface">
                    {recipe.name}
                  </h2>
                </header>
                <div className="pt-2 border-t border-light-outline-variant flex flex-col gap-1 w-full">
                  <div className="flex items-baseline justify-between">
                    <span className="font-mono text-mono-lg text-light-primary tabular-nums">
                      RM {metrics.costPerPiece.toFixed(2)}
                    </span>
                    <span className="font-label text-label-sm text-light-on-surface-variant">
                      / {recipe.yieldUnit}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                      售 RM {recipe.sellPrice.toFixed(2)}
                    </span>
                    <span
                      className={`font-mono text-mono-sm tabular-nums ${
                        isLoss ? 'text-light-error' : 'text-success'
                      }`}
                    >
                      {metrics.marginPct.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
}
