import { FormEvent, useMemo, useState } from 'react';
import { Ingredient, IngredientUnit } from '../types/bakery';

interface PantryViewProps {
  ingredients: Ingredient[];
  onAddIngredient: (input: {
    name: string;
    packPrice: number;
    packQty: number;
    unit: IngredientUnit;
  }) => void;
  onUpdateIngredient: (
    id: string,
    patch: Partial<Pick<Ingredient, 'packPrice' | 'packQty'>>
  ) => void;
  onDeleteIngredient?: (id: string) => void;
}

export function PantryView({
  ingredients,
  onAddIngredient,
  onUpdateIngredient,
  onDeleteIngredient,
}: PantryViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editPrice, setEditPrice] = useState('');
  const [editQty, setEditQty] = useState('');

  // Add ingredient form state
  const [name, setName] = useState('');
  const [packPrice, setPackPrice] = useState('');
  const [packQty, setPackQty] = useState('');
  const [unit, setUnit] = useState<IngredientUnit>('g');

  const filteredIngredients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return ingredients;
    return ingredients.filter((ing) => ing.name.toLowerCase().includes(q));
  }, [ingredients, searchQuery]);

  const handleSubmitNew = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    const price = parseFloat(packPrice);
    const qty = parseFloat(packQty);
    if (!trimmed || !(price > 0) || !(qty > 0)) return;
    onAddIngredient({ name: trimmed, packPrice: price, packQty: qty, unit });
    setName('');
    setPackPrice('');
    setPackQty('');
    setUnit('g');
    setShowForm(false);
  };

  const handleStartEdit = (ing: Ingredient) => {
    if (editingId === ing.id) {
      setEditingId(null);
      return;
    }
    setEditingId(ing.id);
    setEditPrice(ing.packPrice.toFixed(2));
    setEditQty(String(ing.packQty));
  };

  const handleSaveEdit = (e: FormEvent, id: string) => {
    e.preventDefault();
    const p = parseFloat(editPrice);
    const q = parseFloat(editQty);
    if (p > 0 && q > 0) {
      onUpdateIngredient(id, { packPrice: p, packQty: q });
    }
    setEditingId(null);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Page Title & Action */}
      <section className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance">
            原料库
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            记录包装采购价，自动换算每克单价。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="min-h-[44px] px-3 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-100 inline-flex items-center justify-center gap-1 shrink-0 whitespace-nowrap"
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            {showForm ? 'close' : 'add'}
          </span>
          <span className="font-label text-label-lg">记录原料</span>
        </button>
      </section>

      {/* Quick Log Ingredient Form (Collapsible) */}
      {showForm && (
        <form
          onSubmit={handleSubmitNew}
          className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 flex flex-col gap-3"
        >
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface">
              原料名称
            </span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：法芙娜可可粉"
              className="min-h-[44px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-outline font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                整包 (RM)
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={packPrice}
                onChange={(e) => setPackPrice(e.target.value)}
                placeholder="35.00"
                className="min-h-[44px] px-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">
                净重/数量
              </span>
              <input
                type="number"
                step="1"
                min="1"
                required
                value={packQty}
                onChange={(e) => setPackQty(e.target.value)}
                placeholder="250"
                className="min-h-[44px] px-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface">单位</span>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as IngredientUnit)}
                className="min-h-[44px] px-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-md text-light-on-surface"
              >
                <option value="g">g</option>
                <option value="ml">ml</option>
                <option value="粒">粒</option>
              </select>
            </label>
          </div>
          <button
            type="submit"
            className="w-full min-h-[44px] rounded bg-light-primary text-light-on-primary font-label text-label-lg hover:bg-light-primary-container transition-colors duration-100"
          >
            保存到原料库
          </button>
        </form>
      )}

      {/* Search Pantry Input */}
      <label className="flex flex-col gap-1 w-full">
        <span className="sr-only font-label text-label-sm">搜索原料</span>
        <div className="relative flex items-center">
          <span
            aria-hidden="true"
            className="material-symbols-outlined text-[18px] text-light-outline absolute left-3 pointer-events-none"
          >
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索面粉、黄油、豆蔻..."
            className="w-full min-h-[44px] pl-9 pr-3 py-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface placeholder:text-light-outline font-body text-body-md focus:border-light-primary focus:ring-1 focus:ring-light-primary"
          />
        </div>
      </label>

      {/* Pantry Ledger List */}
      <section aria-label="原料列表" className="grid grid-cols-1 md:grid-cols-2 gap-2">
        {filteredIngredients.length === 0 ? (
          <div className="md:col-span-2 bg-light-surface-container-low border border-light-outline-variant rounded p-6 text-center text-body-sm text-light-on-surface-variant">
            未找到匹配原料
          </div>
        ) : (
          filteredIngredients.map((ing) => {
            const unitPrice = ing.packPrice / ing.packQty;
            const isEditing = editingId === ing.id;
            return (
              <article
                key={ing.id}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-3 flex flex-col gap-2"
              >
                <button
                  type="button"
                  onClick={() => handleStartEdit(ing)}
                  className="w-full flex items-center justify-between gap-3 text-left"
                >
                  <div className="flex flex-col gap-1">
                    <h2 className="font-title text-title-md text-light-on-surface">
                      {ing.name}
                    </h2>
                    <p className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                      RM {ing.packPrice.toFixed(2)} / {ing.packQty.toLocaleString()}{' '}
                      {ing.unit}
                      {ing.packLabel ? ` ${ing.packLabel}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-mono-md text-light-primary tabular-nums shrink-0">
                    RM {unitPrice.toFixed(3)}/{ing.unit}
                  </span>
                </button>

                {isEditing && (
                  <form
                    onSubmit={(e) => handleSaveEdit(e, ing.id)}
                    className="pt-2 border-t border-light-outline-variant grid grid-cols-3 gap-2 items-end"
                  >
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        整包 (RM)
                      </span>
                      <input
                        type="number"
                        step="0.01"
                        min="0.01"
                        value={editPrice}
                        onChange={(e) => setEditPrice(e.target.value)}
                        className="min-h-[38px] px-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface-variant">
                        净重 ({ing.unit})
                      </span>
                      <input
                        type="number"
                        step="1"
                        min="1"
                        value={editQty}
                        onChange={(e) => setEditQty(e.target.value)}
                        className="min-h-[38px] px-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums"
                      />
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="submit"
                        className="flex-1 min-h-[38px] px-2 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm"
                      >
                        更新单价
                      </button>
                      {onDeleteIngredient && (
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteIngredient(ing.id);
                            setEditingId(null);
                          }}
                          aria-label={`删除原料 ${ing.name}`}
                          className="min-h-[38px] px-2 rounded-sm border border-light-outline-variant text-light-error hover:bg-light-error-container font-label text-label-sm"
                        >
                          删除
                        </button>
                      )}
                    </div>
                  </form>
                )}
              </article>
            );
          })
        )}
      </section>
    </div>
  );
}
