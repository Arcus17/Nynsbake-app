import { FormEvent, useMemo, useState } from 'react';
import { getTodayStr } from '../data/initialData';
import { ComputedRecipeMetrics } from '../hooks/useBakeryStore';
import { PaymentMethod, Recipe, SaleOrder, SaleOrderItem } from '../types/bakery';

interface OrderEditFormProps {
  order: SaleOrder;
  recipes: Recipe[];
  recipeMetricsMap: Map<string, ComputedRecipeMetrics>;
  onSave: (updated: {
    customerName: string;
    date: string;
    paymentMethod: PaymentMethod;
    items: SaleOrderItem[];
  }) => void;
  onDelete: () => void;
  onCancel: () => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['现金', '银行卡', '转账', '电子钱包'];

export function OrderEditForm({
  order,
  recipes,
  recipeMetricsMap,
  onSave,
  onDelete,
  onCancel,
}: OrderEditFormProps) {
  const todayStr = getTodayStr();

  const [customerName, setCustomerName] = useState(order.customerName);
  const [saleDate, setSaleDate] = useState(order.date);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(order.paymentMethod);
  const [items, setItems] = useState<SaleOrderItem[]>(() =>
    order.items.map((it) => ({ ...it }))
  );
  const [addRecipeId, setAddRecipeId] = useState(() => recipes[0]?.id ?? '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const totals = useMemo(() => {
    return items.reduce(
      (acc, it) => {
        const rev = it.unitPrice * it.qty;
        const cost = it.unitCost * it.qty;
        return {
          rev: acc.rev + rev,
          profit: acc.profit + (rev - cost),
          pcs: acc.pcs + it.qty,
        };
      },
      { rev: 0, profit: 0, pcs: 0 }
    );
  }, [items]);

  const handleAddProduct = () => {
    const recipe = recipes.find((r) => r.id === addRecipeId);
    if (!recipe) return;
    const unitCost = recipeMetricsMap.get(recipe.id)?.costPerPiece ?? 0;
    setItems((prev) => {
      const existing = prev.find((it) => it.recipeId === recipe.id);
      if (existing) {
        return prev.map((it) =>
          it.recipeId === recipe.id ? { ...it, qty: it.qty + 1 } : it
        );
      }
      return [
        ...prev,
        {
          recipeId: recipe.id,
          name: recipe.name,
          qty: 1,
          unitPrice: recipe.sellPrice,
          unitCost,
          yieldUnit: recipe.yieldUnit,
        },
      ];
    });
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;
    onSave({
      customerName,
      date: saleDate || todayStr,
      paymentMethod,
      items,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-light-surface-container-low border border-light-outline-variant rounded-sm p-3 flex flex-col gap-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-label text-label-sm text-light-primary">
          编辑订单明细
        </span>
        <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
          RM {totals.rev.toFixed(2)} · {totals.pcs} 件
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            顾客姓名
          </span>
          <input
            type="text"
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="散客"
            className="min-h-[38px] px-2.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            销售日期
          </span>
          <input
            type="date"
            value={saleDate}
            max={todayStr}
            onChange={(e) => setSaleDate(e.target.value || todayStr)}
            className="min-h-[38px] px-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums"
          />
        </label>
      </div>

      {/* Payment method */}
      <div className="grid grid-cols-4 gap-1" role="group" aria-label="修改付款方式">
        {PAYMENT_METHODS.map((method) => {
          const active = paymentMethod === method;
          return (
            <button
              key={method}
              type="button"
              onClick={() => setPaymentMethod(method)}
              className={`min-h-[34px] px-1 rounded-full font-label text-label-sm transition-colors duration-100 whitespace-nowrap ${
                active
                  ? 'bg-light-primary text-light-on-primary'
                  : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
              }`}
            >
              {method}
            </button>
          );
        })}
      </div>

      {/* Items list */}
      <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-sm divide-y divide-light-outline-variant">
        {items.length === 0 ? (
          <p className="p-3 text-center font-body text-body-sm text-light-outline">
            请至少保留一件烘焙品或直接删除订单
          </p>
        ) : (
          items.map((it) => (
            <div
              key={it.recipeId}
              className="p-2 flex items-center justify-between gap-2"
            >
              <div className="flex flex-col min-w-0 flex-1">
                <span className="font-label text-label-sm text-light-on-surface truncate">
                  {it.name}
                </span>
                <label className="inline-flex items-center gap-1 mt-0.5">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    单价 RM
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.50"
                    value={Number(it.unitPrice.toFixed(2))}
                    onChange={(e) => {
                      const val = Math.max(0, parseFloat(e.target.value) || 0);
                      setItems((prev) =>
                        prev.map((row) =>
                          row.recipeId === it.recipeId
                            ? { ...row, unitPrice: val }
                            : row
                        )
                      );
                    }}
                    aria-label={`${it.name}单价`}
                    className="w-16 min-h-[30px] px-1.5 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="inline-flex items-center bg-light-surface-container-low border border-light-outline-variant rounded-sm">
                  <button
                    type="button"
                    disabled={it.qty <= 1}
                    onClick={() =>
                      setItems((prev) =>
                        prev.map((row) =>
                          row.recipeId === it.recipeId
                            ? { ...row, qty: Math.max(1, row.qty - 1) }
                            : row
                        )
                      )
                    }
                    aria-label={`减少${it.name}数量`}
                    className="w-8 h-8 inline-flex items-center justify-center text-light-on-surface disabled:text-light-outline"
                  >
                    <span className="material-symbols-outlined text-[16px]">remove</span>
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={it.qty}
                    onChange={(e) => {
                      const q = Math.max(1, parseInt(e.target.value, 10) || 1);
                      setItems((prev) =>
                        prev.map((row) =>
                          row.recipeId === it.recipeId ? { ...row, qty: q } : row
                        )
                      );
                    }}
                    aria-label={`${it.name}数量`}
                    className="w-10 h-8 text-center bg-transparent border-x border-light-outline-variant font-mono text-mono-sm text-light-on-surface tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) =>
                        prev.map((row) =>
                          row.recipeId === it.recipeId
                            ? { ...row, qty: row.qty + 1 }
                            : row
                        )
                      )
                    }
                    aria-label={`增加${it.name}数量`}
                    className="w-8 h-8 inline-flex items-center justify-center text-light-on-surface"
                  >
                    <span className="material-symbols-outlined text-[16px]">add</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => prev.filter((row) => row.recipeId !== it.recipeId))
                  }
                  aria-label={`移除${it.name}`}
                  className="w-8 h-8 inline-flex items-center justify-center rounded-sm text-light-outline hover:text-light-error hover:bg-light-surface-container"
                >
                  <span className="material-symbols-outlined text-[16px]">close</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Add another item */}
      <div className="flex items-center gap-1.5">
        <select
          value={addRecipeId}
          onChange={(e) => setAddRecipeId(e.target.value)}
          aria-label="新增商品到订单"
          className="flex-1 min-h-[38px] px-2 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-body text-body-sm text-light-on-surface"
        >
          {recipes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name} (RM {r.sellPrice.toFixed(2)})
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={handleAddProduct}
          className="min-h-[38px] px-3 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface font-label text-label-sm hover:border-light-primary whitespace-nowrap"
        >
          + 添加
        </button>
      </div>

      {/* Action buttons */}
      <div className="flex items-center justify-between gap-2 pt-1">
        {confirmDelete ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onDelete}
              className="min-h-[38px] px-3 rounded-sm bg-light-error text-light-on-error font-label text-label-sm whitespace-nowrap"
            >
              确认删除
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="min-h-[38px] px-2 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant font-label text-label-sm whitespace-nowrap"
            >
              返回
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-[38px] px-2.5 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-error hover:bg-light-error-container font-label text-label-sm whitespace-nowrap"
          >
            删除订单
          </button>
        )}

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[38px] px-3 rounded-sm border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-sm whitespace-nowrap"
          >
            取消
          </button>
          <button
            type="submit"
            disabled={items.length === 0}
            className={`min-h-[38px] px-3 rounded-sm bg-light-primary text-light-on-primary font-label text-label-sm whitespace-nowrap ${
              items.length === 0 ? 'opacity-50 cursor-not-allowed' : 'hover:bg-light-primary-container'
            }`}
          >
            保存修改
          </button>
        </div>
      </div>
    </form>
  );
}
