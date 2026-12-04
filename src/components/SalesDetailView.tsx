import { useMemo, useState } from 'react';
import { getOffsetDateStr, getTodayStr } from '../data/initialData';
import { ComputedRecipeMetrics } from '../hooks/useBakeryStore';
import {
  DateRangeFilter,
  PaymentMethod,
  Recipe,
  SaleOrder,
  SaleOrderItem,
} from '../types/bakery';
import { exportSalesDetailsPdf } from '../utils/exportSalesPdf';
import { OrderEditForm } from './OrderEditForm';

interface SalesDetailViewProps {
  orders: SaleOrder[];
  recipes: Recipe[];
  recipeMetricsMap: Map<string, ComputedRecipeMetrics>;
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

const RANGE_TABS: { id: DateRangeFilter; label: string }[] = [
  { id: 'today', label: '今日' },
  { id: 'week', label: '本周' },
  { id: 'month', label: '本月' },
];

function formatRM(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function SalesDetailView({
  orders,
  recipes,
  recipeMetricsMap,
  onUpdateSale,
  onDeleteSale,
}: SalesDetailViewProps) {
  const [range, setRange] = useState<DateRangeFilter>('today');
  const [selectedProductFilter, setSelectedProductFilter] = useState<string | null>(
    null
  );
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const todayStr = getTodayStr();
  const weekStartStr = getOffsetDateStr(6);
  const monthStartStr = getOffsetDateStr(29);

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (range === 'today') return o.date === todayStr;
      if (range === 'week') return o.date >= weekStartStr && o.date <= todayStr;
      return o.date >= monthStartStr && o.date <= todayStr;
    });
  }, [orders, range, todayStr, weekStartStr, monthStartStr]);

  const report = useMemo(() => {
    let revenue = 0;
    let cost = 0;
    let profit = 0;
    let totalPieces = 0;

    const paymentTotals: Record<PaymentMethod, number> = {
      现金: 0,
      银行卡: 0,
      转账: 0,
      电子钱包: 0,
    };

    const itemMap = new Map<
      string,
      {
        name: string;
        qty: number;
        cost: number;
        rev: number;
        profit: number;
        yieldUnit: string;
      }
    >();

    filteredOrders.forEach((order) => {
      revenue += order.totalRevenue;
      cost += order.totalCost;
      profit += order.totalProfit;
      totalPieces += order.totalPieces;
      paymentTotals[order.paymentMethod] =
        (paymentTotals[order.paymentMethod] || 0) + order.totalRevenue;

      order.items.forEach((it) => {
        const lineRev = it.unitPrice * it.qty;
        const lineCost = it.unitCost * it.qty;
        const lineProfit = lineRev - lineCost;
        const existing = itemMap.get(it.name);
        if (existing) {
          existing.qty += it.qty;
          existing.cost += lineCost;
          existing.rev += lineRev;
          existing.profit += lineProfit;
        } else {
          itemMap.set(it.name, {
            name: it.name,
            qty: it.qty,
            cost: lineCost,
            rev: lineRev,
            profit: lineProfit,
            yieldUnit: it.yieldUnit ?? '件',
          });
        }
      });
    });

    const itemsList = Array.from(itemMap.values()).sort((a, b) => b.rev - a.rev);

    return {
      revenue,
      cost,
      profit,
      totalPieces,
      paymentTotals,
      itemsList,
    };
  }, [filteredOrders]);

  const displayedOrders = useMemo(() => {
    if (!selectedProductFilter) return filteredOrders;
    return filteredOrders.filter((o) =>
      o.items.some((it) => it.name === selectedProductFilter)
    );
  }, [filteredOrders, selectedProductFilter]);

  const dateLabel = useMemo(() => {
    if (range === 'today') return todayStr;
    if (range === 'week') return `${weekStartStr} ~ ${todayStr}`;
    return `${monthStartStr} ~ ${todayStr}`;
  }, [range, todayStr, weekStartStr, monthStartStr]);

  const handleDownloadPdf = async () => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      await exportSalesDetailsPdf({
        range,
        dateLabel,
        revenue: report.revenue,
        cost: report.cost,
        profit: report.profit,
        totalPieces: report.totalPieces,
        paymentTotals: report.paymentTotals,
        itemsList: report.itemsList,
        orders: displayedOrders,
        activeProductFilter: selectedProductFilter,
      });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Page Title, Export PDF & Date Range Selector */}
      <section className="flex flex-col gap-3">
        <div className="flex items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="font-headline text-headline-lg-mobile text-light-on-surface text-balance">
              销售明细
            </h1>
            <p className="font-body text-body-sm text-light-on-surface-variant text-pretty">
              营业额、原料成本与各渠道收款统计。
            </p>
          </div>
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isExporting}
            className={`min-h-[44px] px-3 py-2 rounded bg-light-primary text-light-on-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary transition-colors duration-100 inline-flex items-center justify-center gap-1.5 shrink-0 whitespace-nowrap ${
              isExporting ? 'opacity-60 cursor-wait' : ''
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              picture_as_pdf
            </span>
            <span className="font-label text-label-lg">
              {isExporting ? '生成中...' : '下载 PDF'}
            </span>
          </button>
        </div>

        <div
          className="grid grid-cols-3 gap-1.5 md:w-64"
          role="group"
          aria-label="日期范围"
        >
          {RANGE_TABS.map((tab) => {
            const active = range === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setRange(tab.id);
                  setEditingOrderId(null);
                  setSelectedProductFilter(null);
                }}
                className={`min-h-[36px] px-2 rounded-full font-label text-label-sm transition-colors duration-100 text-center whitespace-nowrap ${
                  active
                    ? 'bg-light-primary text-light-on-primary'
                    : 'bg-light-surface-container-lowest border border-light-outline-variant text-light-on-surface-variant hover:border-light-primary'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Financial Summary Card */}
      <section className="bg-light-surface-container-low border border-light-outline-variant rounded p-4 flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2">
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              营业额
            </span>
            <span className="font-mono text-mono-md text-light-primary tabular-nums">
              RM {formatRM(report.revenue)}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              原料成本
            </span>
            <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
              RM {formatRM(report.cost)}
            </span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="font-label text-label-sm text-light-on-surface-variant">
              净利润
            </span>
            <span className="font-mono text-mono-md text-success tabular-nums">
              {report.profit >= 0 ? '+RM ' : '-RM '}
              {formatRM(Math.abs(report.profit))}
            </span>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Payment Method Breakdown */}
        <section className="md:col-span-5 flex flex-col gap-2">
          <h2 className="font-title text-title-md text-light-on-surface">按付款方式</h2>
          <div className="grid grid-cols-2 gap-2">
            {(['现金', '银行卡', '转账', '电子钱包'] as PaymentMethod[]).map((method) => (
              <div
                key={method}
                className="bg-light-surface-container-lowest border border-light-outline-variant rounded p-3 flex items-center justify-between gap-2"
              >
                <span className="font-label text-label-sm text-light-on-surface-variant">
                  {method}
                </span>
                <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                  RM {formatRM(report.paymentTotals[method] || 0)}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Itemized Product Breakdown */}
        <section className="md:col-span-7 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-title-md text-light-on-surface">
              按烘焙品统计
            </h2>
            <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
              已售 {report.totalPieces} 件
            </span>
          </div>
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded divide-y divide-light-outline-variant">
            {report.itemsList.length === 0 ? (
              <div className="p-6 text-center font-body text-body-sm text-light-on-surface-variant">
                该时间范围暂无销售记录
              </div>
            ) : (
              report.itemsList.map((it) => {
                const isSelected = selectedProductFilter === it.name;
                return (
                  <button
                    key={it.name}
                    type="button"
                    onClick={() =>
                      setSelectedProductFilter(isSelected ? null : it.name)
                    }
                    className={`w-full p-3 flex items-center justify-between gap-2 text-left transition-colors duration-100 ${
                      isSelected
                        ? 'bg-light-surface-container-low'
                        : 'hover:bg-light-surface-container-low/60'
                    }`}
                  >
                    <div className="flex flex-col gap-1">
                      <span className="font-label text-label-lg text-light-on-surface">
                        {it.name}
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant tabular-nums">
                        {it.qty} {it.yieldUnit} · 成本 RM {formatRM(it.cost)}
                      </span>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                        RM {formatRM(it.rev)}
                      </span>
                      <span className="font-mono text-mono-sm text-success tabular-nums">
                        {it.profit >= 0 ? '+RM ' : '-RM '}
                        {formatRM(Math.abs(it.profit))}
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </section>
      </div>

      {/* Editable Order Records */}
      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="font-title text-title-md text-light-on-surface">
              订单记录
            </h2>
            {selectedProductFilter && (
              <button
                type="button"
                onClick={() => setSelectedProductFilter(null)}
                className="min-h-[30px] px-2 rounded-sm bg-light-surface-container-low border border-light-outline-variant text-light-primary font-label text-label-sm inline-flex items-center gap-1"
              >
                <span>{selectedProductFilter}</span>
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>
          <span className="font-mono text-mono-sm text-light-on-surface-variant tabular-nums">
            {displayedOrders.length} 笔
          </span>
        </div>

        <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded divide-y divide-light-outline-variant">
          {displayedOrders.length === 0 ? (
            <div className="p-6 text-center font-body text-body-sm text-light-on-surface-variant">
              暂无匹配订单记录
            </div>
          ) : (
            displayedOrders.map((order) => {
              const itemsText = order.items
                .map((it) => `${it.qty}× ${it.name}`)
                .join('，');
              const isEditing = editingOrderId === order.id;

              return (
                <div key={order.id} className="p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-col gap-1 min-w-0 flex-1">
                      <span className="font-label text-label-lg text-light-on-surface tabular-nums">
                        {order.customerName} · {order.totalPieces} 件
                      </span>
                      <span className="font-body text-body-sm text-light-on-surface-variant truncate">
                        {itemsText} · {order.paymentMethod} · {order.date}{' '}
                        {order.timeLabel}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex flex-col items-end gap-1">
                        <span className="font-mono text-mono-md text-light-on-surface tabular-nums">
                          RM {formatRM(order.totalRevenue)}
                        </span>
                        <span className="font-mono text-mono-sm text-success tabular-nums">
                          {order.totalProfit >= 0 ? '+RM ' : '-RM '}
                          {formatRM(Math.abs(order.totalProfit))}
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
  );
}
