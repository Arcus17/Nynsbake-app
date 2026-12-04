import { FormEvent, useEffect, useMemo, useState } from 'react';
import { getOffsetDateStr, getTodayStr } from '../data/initialData';
import { ComputedRecipeMetrics } from '../hooks/useBakeryStore';
import { PaymentMethod, Recipe, SaleOrder, SaleOrderItem } from '../types/bakery';
import { OrderEditForm } from './OrderEditForm';

interface SalesRegisterViewProps {
  recipes: Recipe[];
  recipeMetricsMap: Map<string, ComputedRecipeMetrics>;
  orders: SaleOrder[];
  saleSessionOpen: boolean;
  onToggleSaleSession: () => void;
  onRecordSale: (input: {
    customerName: string;
    date: string;
    paymentMethod: PaymentMethod;
    items: SaleOrderItem[];
  }) => void;
  onUpdateSale: (
    orderId: string,
    updated: {
      customerName: string;
      date: string;
      paymentMethod: PaymentMethod;
      items: SaleOrderItem[];
    }
  ) => void;
  onDeleteSale: (orderId: string) => void;
}

const PAYMENT_METHODS: PaymentMethod[] = ['现金', '银行卡', '转账', '电子钱包'];

export function SalesRegisterView({
  recipes,
  recipeMetricsMap,
  orders,
  saleSessionOpen,
  onToggleSaleSession,
  onRecordSale,
  onUpdateSale,
  onDeleteSale,
}: SalesRegisterViewProps) {
  const todayStr = getTodayStr();
  const yesterdayStr = getOffsetDateStr(1);

  const [customerName, setCustomerName] = useState('');
  const [saleDate, setSaleDate] = useState(todayStr);
  const [selectedRecipeId, setSelectedRecipeId] = useState(
    () => recipes[0]?.id ?? ''
  );
  const [itemQty, setItemQty] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('现金');
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);

  const [basket, setBasket] = useState<SaleOrderItem[]>(() => {
    const croissant = recipes.find((r) => r.id === 'rec-croissant');
    const cardamom = recipes.find((r) => r.id === 'rec-cardamom-bun');
    const initial: SaleOrderItem[] = [];
    if (croissant) {
      initial.push({
        recipeId: croissant.id,
        name: croissant.name,
        qty: 2,
        unitPrice: croissant.sellPrice,
        unitCost: recipeMetricsMap.get(croissant.id)?.costPerPiece ?? 4.1,
        yieldUnit: croissant.yieldUnit,
      });
    }
    if (cardamom) {
      initial.push({
        recipeId: cardamom.id,
        name: cardamom.name,
        qty: 1,
        unitPrice: cardamom.sellPrice,
        unitCost: recipeMetricsMap.get(cardamom.id)?.costPerPiece ?? 3.1,
        yieldUnit: cardamom.yieldUnit,
      });
    }
    return initial;
  });

  useEffect(() => {
    if (recipes.length > 0 && !recipes.some((r) => r.id === selectedRecipeId)) {
      setSelectedRecipeId(recipes[0].id);
    }
  }, [recipes, selectedRecipeId]);

  const isBackdated = Boolean(saleDate && saleDate < todayStr);

  const todaySummary = useMemo(() => {
    const todays = orders.filter((o) => o.date === todayStr);
    return todays.reduce(
      (acc, o) => ({
        revenue: acc.revenue + o.totalRevenue,
        profit: acc.profit + o.totalProfit,
        pieces: acc.pieces + o.totalPieces,
      }),
      { revenue: 0, profit: 0, pieces: 0 }
    );
  }, [orders, todayStr]);

  const recentLiveOrders = useMemo(
    () => orders.filter((o) => !o.isHistoricalSeed),
    [orders]
  );

  const basketTotals = useMemo(() => {
    return basket.reduce(
      (acc, it) => ({
        sum: acc.sum + it.unitPrice * it.qty,
        pcs: acc.pcs + it.qty,
      }),
      { sum: 0, pcs: 0 }
    );
  }, [basket]);

  const handleAddToBasket = () => {
    const recipe = recipes.find((r) => r.id === selectedRecipeId);
    if (!recipe) return;
    const unitCost = recipeMetricsMap.get(recipe.id)?.costPerPiece ?? 0;
    const qty = Math.max(1, itemQty);

    setBasket((prev) => {
      const existing = prev.find((it) => it.recipeId === recipe.id);
      if (existing) {
        return prev.map((it) =>
          it.recipeId === recipe.id ? { ...it, qty: it.qty + qty } : it
        );
      }
      return [
        ...prev,
        {
          recipeId: recipe.id,
          name: recipe.name,
          qty,
          unitPrice: recipe.sellPrice,
          unitCost,
          yieldUnit: recipe.yieldUnit,
        },
      ];
    });
    setItemQty(1);
  };

  const handleRemoveBasketItem = (recipeId: string) => {
    setBasket((prev) => prev.filter((it) => it.recipeId !== recipeId));
  };

  const submitDisabled = (!saleSessionOpen && !isBackdated) || basket.length === 0;

  const handleSubmitOrder = (e: FormEvent) => {
    e.preventDefault();
    if (submitDisabled) return;

    onRecordSale({
      customerName,
      date: saleDate,
      paymentMethod,
      items: basket,
    });

    setBasket([]);
    setCustomerName('');
    setSaleDate(todayStr);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Page Title & Open Sale Toggle */}
      <section className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance">
            收银台
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
            开启营业并记录每笔顾客订单。
          </p>
        </div>
        <button
          type="button"
          aria-pressed={saleSessionOpen}
          onClick={onToggleSaleSession}
          className={`min-h-[44px] px-3 py-2 rounded transition-colors duration-100 inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
            saleSessionOpen
              ? 'bg-success text-on-success hover:opacity-90'
              : 'bg-light-surface-container-high text-light-on-surface-variant hover:opacity-90'
          }`}
        >
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            storefront
          </span>
          <span className="font-label text-label-lg">
            {saleSessionOpen ? '营业中' : '已关店'}
          </span>
        </button>
      </section>

      {/* Today's Sales Summary Strip */}
      <section className="grid grid-cols-2 gap-3">
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            今日营业额
          </span>
          <span className="font-mono text-mono-lg text-light-primary tabular-nums">
            RM {todaySummary.revenue.toFixed(2)}
          </span>
        </div>
        <div className="bg-light-surface-container-low border border-light-outline-variant rounded p-3 flex flex-col gap-1">
          <span className="font-label text-label-sm text-light-on-surface-variant">
            净利润 (<span>{todaySummary.pieces}</span> 件)
          </span>
          <span className="font-mono text-mono-lg text-success tabular-nums">
            +RM {todaySummary.profit.toFixed(2)}
          </span>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Record Customer Order Form */}
        <form
          onSubmit={handleSubmitOrder}
          className="md:col-span-6 bg-light-surface-container-lowest border border-light-outline-variant rounded p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-on-surface">顾客订单</h2>
            <span className="font-mono text-mono-md text-light-primary tabular-nums">
              RM {basketTotals.sum.toFixed(2)}
            </span>
          </div>

          {/* Customer Name */}
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              顾客姓名（选填）
            </span>
            <input
              type="text"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="散客或顾客姓名"
              className="min-h-[40px] px-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface placeholder:text-light-outline focus:border-light-primary focus:ring-1 focus:ring-light-primary"
            />
          </label>

          {/* Sale Date (supports backdating missed sales) */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                销售日期（可补录漏单）
              </span>
              {isBackdated && (
                <span className="font-label text-label-sm text-light-primary bg-light-surface-container-low border border-light-outline-variant px-1.5 rounded-sm">
                  补录过往
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={saleDate}
                max={todayStr}
                onChange={(e) => setSaleDate(e.target.value || todayStr)}
                aria-label="销售日期"
                className="flex-1 min-h-[40px] px-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-mono text-mono-sm text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary tabular-nums"
              />
              <button
                type="button"
                onClick={() => setSaleDate(todayStr)}
                className={`min-h-[40px] px-2.5 rounded-sm font-label text-label-sm transition-colors duration-100 shrink-0 ${
                  saleDate === todayStr
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                }`}
              >
                今天
              </button>
              <button
                type="button"
                onClick={() => setSaleDate(yesterdayStr)}
                className={`min-h-[40px] px-2.5 rounded-sm font-label text-label-sm transition-colors duration-100 shrink-0 ${
                  saleDate === yesterdayStr
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                }`}
              >
                昨天
              </button>
            </div>
          </div>

          {/* Add Product Row */}
          <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                添加烘焙品
              </span>
              <select
                value={selectedRecipeId}
                onChange={(e) => setSelectedRecipeId(e.target.value)}
                className="min-h-[44px] px-3 rounded-sm bg-light-surface-container-low border border-light-outline-variant font-body text-body-md text-light-on-surface focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              >
                {recipes.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} (RM {r.sellPrice.toFixed(2)})
                  </option>
                ))}
              </select>
            </label>

            <div className="flex items-center justify-between gap-2">
              <div
                role="group"
                aria-label="购买数量"
                className="inline-flex items-center bg-light-surface-container-lowest border border-light-outline-variant rounded-sm"
              >
                <button
                  type="button"
                  disabled={itemQty <= 1}
                  onClick={() => setItemQty((q) => Math.max(1, q - 1))}
                  aria-label="减少数量"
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
                  max={100}
                  step={1}
                  value={itemQty}
                  onChange={(e) =>
                    setItemQty(Math.max(1, Math.min(100, parseInt(e.target.value, 10) || 1)))
                  }
                  aria-label="购买数量"
                  className="w-12 h-10 text-center bg-transparent border-x border-light-outline-variant font-mono text-mono-md text-light-on-surface tabular-nums focus:outline-none focus-visible:ring-2 focus-visible:ring-light-primary"
                />
                <button
                  type="button"
                  onClick={() => setItemQty((q) => Math.min(100, q + 1))}
                  aria-label="增加数量"
                  className="w-10 h-10 inline-flex items-center justify-center text-light-on-surface hover:bg-light-surface-container-low rounded-r-sm transition-colors duration-100"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    add
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToBasket}
                className="flex-1 min-h-[40px] px-3 py-1 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-100 inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  add_shopping_cart
                </span>
                <span className="font-label text-label-lg">加入订单</span>
              </button>
            </div>
          </div>

          {/* Current Order Basket */}
          <div className="flex flex-col gap-1 bg-light-surface-container-low border border-light-outline-variant rounded-sm p-3">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-light-on-surface-variant">
                本单明细
              </span>
              <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
                {basketTotals.pcs} 件
              </span>
            </div>
            {basket.length === 0 ? (
              <p className="py-2 font-body text-body-sm text-light-outline text-center">
                暂无商品，请上方选择并加入订单
              </p>
            ) : (
              <div className="flex flex-col divide-y divide-light-outline-variant">
                {basket.map((item) => (
                  <div
                    key={item.recipeId}
                    className="py-1.5 flex items-center justify-between gap-2"
                  >
                    <span className="font-body text-body-sm text-light-on-surface tabular-nums">
                      {item.qty}× {item.name}
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-mono text-mono-sm text-light-on-surface tabular-nums">
                        RM {(item.unitPrice * item.qty).toFixed(2)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveBasketItem(item.recipeId)}
                        aria-label={`移除 ${item.name}`}
                        className="w-7 h-7 inline-flex items-center justify-center rounded-sm text-light-outline hover:text-light-error hover:bg-light-surface-container"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          close
                        </span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Payment Methods */}
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              付款方式
            </span>
            <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="付款方式">
              {PAYMENT_METHODS.map((method) => {
                const active = paymentMethod === method;
                return (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`min-h-[36px] px-1 rounded-full font-label text-label-sm transition-colors duration-100 text-center whitespace-nowrap ${
                      active
                        ? 'bg-light-primary text-light-on-primary'
                        : 'bg-light-surface-container-low border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                    }`}
                  >
                    {method}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={submitDisabled}
            className={`w-full min-h-[44px] px-4 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-100 inline-flex items-center justify-center gap-1.5 ${
              submitDisabled ? 'opacity-50 cursor-not-allowed' : ''
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              receipt_long
            </span>
            <span className="font-label text-label-lg">
              {basket.length === 0
                ? '请先添加商品'
                : `${isBackdated ? '补录收款' : '记账收款'} (RM ${basketTotals.sum.toFixed(2)})`}
            </span>
          </button>
        </form>

        {/* Recent Sales Ledger */}
        <section className="md:col-span-6 flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-title-md text-light-on-surface">近期订单</h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              {recentLiveOrders.length} 笔
            </span>
          </div>

          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded divide-y divide-light-outline-variant">
            {recentLiveOrders.length === 0 ? (
              <div className="p-6 text-center font-body text-body-sm text-light-on-surface-variant">
                暂无订单记录
              </div>
            ) : (
              recentLiveOrders.map((order) => {
                const itemsText = order.items
                  .map((it) => `${it.qty}× ${it.name}`)
                  .join('，');
                const isSingleDefault =
                  order.customerName === '散客' && order.items.length === 1;
                const isEditing = editingOrderId === order.id;

                return (
                  <div key={order.id} className="p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-col gap-1 min-w-0 flex-1">
                        <span className="font-label text-label-lg text-light-on-surface tabular-nums">
                          {isSingleDefault
                            ? itemsText
                            : `${order.customerName} · ${order.totalPieces} 件`}
                        </span>
                        <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                          {isSingleDefault
                            ? `${order.paymentMethod} · ${order.timeLabel}`
                            : `${itemsText} · ${order.paymentMethod} · ${order.timeLabel}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                            RM {order.totalRevenue.toFixed(2)}
                          </span>
                          <span className="font-mono text-mono-sm text-success tabular-nums">
                            +RM {order.totalProfit.toFixed(2)}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingOrderId(isEditing ? null : order.id)
                          }
                          aria-label={isEditing ? '关闭编辑' : '编辑订单'}
                          className={`min-h-[40px] min-w-[40px] px-2 rounded-sm border inline-flex items-center justify-center gap-1 transition-colors duration-100 ${
                            isEditing
                              ? 'bg-light-primary text-light-on-primary border-light-primary'
                              : 'bg-light-surface-container-low text-light-on-surface-variant border-light-outline-variant hover:border-light-primary hover:text-light-primary'
                          }`}
                        >
                          <span
                            className="material-symbols-outlined text-[16px]"
                            aria-hidden="true"
                          >
                            {isEditing ? 'close' : 'edit'}
                          </span>
                          <span className="font-label text-label-sm">
                            {isEditing ? '收起' : '编辑'}
                          </span>
                        </button>
                      </div>
                    </div>

                    {isEditing && (
                      <OrderEditForm
                        order={order}
                        recipes={recipes}
                        recipeMetricsMap={recipeMetricsMap}
                        onSave={(updated) => {
                          onUpdateSale(order.id, updated);
                          setEditingOrderId(null);
                        }}
                        onDelete={() => {
                          onDeleteSale(order.id);
                          setEditingOrderId(null);
                        }}
                        onCancel={() => setEditingOrderId(null)}
                      />
                    )}
                  </div>
                );
              })
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
