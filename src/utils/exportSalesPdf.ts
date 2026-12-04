import { jsPDF } from 'jspdf';
import { DateRangeFilter, PaymentMethod, SaleOrder } from '../types/bakery';

export interface SalesReportItemRow {
  name: string;
  qty: number;
  cost: number;
  rev: number;
  profit: number;
  yieldUnit: string;
}

export interface ExportSalesPdfParams {
  range: DateRangeFilter;
  dateLabel: string;
  revenue: number;
  cost: number;
  profit: number;
  totalPieces: number;
  paymentTotals: Record<PaymentMethod, number>;
  itemsList: SalesReportItemRow[];
  orders: SaleOrder[];
  activeProductFilter: string | null;
}

const PAGE_W = 1240;
const PAGE_H = 1754;
const MARGIN_X = 64;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const FOOTER_H = 72;
const MAX_Y = PAGE_H - FOOTER_H;

const COLORS = {
  bg: '#FFFFFF',
  surfaceLow: '#F6F3EF',
  surfaceParchment: '#FCF9F5',
  primary: '#973311',
  success: '#2F6B4F',
  error: '#BA1A1A',
  ink: '#1C1C1A',
  muted: '#57423C',
  border: '#DEC0B8',
};

const FONT_SERIF = '"Instrument Serif", Georgia, "Noto Serif SC", serif';
const FONT_SANS = '"Bricolage Grotesque", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
const FONT_MONO = '"Source Code Pro", ui-monospace, monospace';

function formatRM(value: number): string {
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill?: string,
  stroke?: string
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 0 && ctx.measureText(clipped + '…').width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return clipped + '…';
}

export async function exportSalesDetailsPdf(params: ExportSalesPdfParams): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // proceed with fallback fonts if font loading promise rejects
    }
  }

  const rangeNameMap: Record<DateRangeFilter, string> = {
    today: '今日',
    week: '本周',
    month: '本月',
  };
  const rangeTitle = rangeNameMap[params.range];
  const now = new Date();
  const generatedAt = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(
    2,
    '0'
  )}:${String(now.getMinutes()).padStart(2, '0')}`;

  const pages: HTMLCanvasElement[] = [];

  const createPage = (isFirst: boolean): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; startY: number } => {
    const canvas = document.createElement('canvas');
    canvas.width = PAGE_W;
    canvas.height = PAGE_H;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = COLORS.bg;
    ctx.fillRect(0, 0, PAGE_W, PAGE_H);

    if (isFirst) {
      // Top warm parchment header band
      ctx.fillStyle = COLORS.surfaceParchment;
      ctx.fillRect(0, 0, PAGE_W, 152);
      ctx.strokeStyle = COLORS.border;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 152);
      ctx.lineTo(PAGE_W, 152);
      ctx.stroke();

      ctx.fillStyle = COLORS.primary;
      ctx.font = `600 22px ${FONT_SANS}`;
      ctx.fillText('Nynsbake', MARGIN_X, 56);

      ctx.fillStyle = COLORS.ink;
      ctx.font = `400 42px ${FONT_SERIF}`;
      ctx.fillText(`销售明细报表 · ${rangeTitle}`, MARGIN_X, 114);

      ctx.textAlign = 'right';
      ctx.fillStyle = COLORS.muted;
      ctx.font = `500 18px ${FONT_MONO}`;
      ctx.fillText('MYR · g/ml', PAGE_W - MARGIN_X, 56);
      ctx.font = `400 16px ${FONT_SANS}`;
      ctx.fillText(`统计区间：${params.dateLabel}`, PAGE_W - MARGIN_X, 90);
      ctx.fillText(`导出时间：${generatedAt}`, PAGE_W - MARGIN_X, 118);
      ctx.textAlign = 'left';

      return { canvas, ctx, startY: 184 };
    }

    // Continuation page header
    ctx.fillStyle = COLORS.muted;
    ctx.font = `600 18px ${FONT_SANS}`;
    ctx.fillText(`Nynsbake · 销售明细报表（${rangeTitle}）`, MARGIN_X, 56);
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, 74);
    ctx.lineTo(PAGE_W - MARGIN_X, 74);
    ctx.stroke();

    return { canvas, ctx, startY: 106 };
  };

  let current = createPage(true);
  pages.push(current.canvas);
  let y = current.startY;

  const ensureSpace = (neededHeight: number) => {
    if (y + neededHeight > MAX_Y) {
      current = createPage(false);
      pages.push(current.canvas);
      y = current.startY;
    }
  };

  // 1. Financial Summary Cards
  ensureSpace(120);
  const sumCardW = (CONTENT_W - 32) / 3;
  const summaryCards = [
    { label: '营业额', value: `RM ${formatRM(params.revenue)}`, color: COLORS.primary },
    { label: '原料成本', value: `RM ${formatRM(params.cost)}`, color: COLORS.ink },
    {
      label: '净利润',
      value: `${params.profit >= 0 ? '+RM ' : '-RM '}${formatRM(Math.abs(params.profit))}`,
      color: params.profit >= 0 ? COLORS.success : COLORS.error,
    },
  ];
  summaryCards.forEach((card, idx) => {
    const cx = MARGIN_X + idx * (sumCardW + 16);
    drawRoundedRect(current.ctx, cx, y, sumCardW, 96, 8, COLORS.surfaceLow, COLORS.border);
    current.ctx.fillStyle = COLORS.muted;
    current.ctx.font = `500 18px ${FONT_SANS}`;
    current.ctx.fillText(card.label, cx + 22, y + 34);
    current.ctx.fillStyle = card.color;
    current.ctx.font = `600 28px ${FONT_MONO}`;
    current.ctx.fillText(card.value, cx + 22, y + 74);
  });
  y += 128;

  // 2. Payment Method Breakdown
  ensureSpace(130);
  current.ctx.fillStyle = COLORS.ink;
  current.ctx.font = `600 22px ${FONT_SANS}`;
  current.ctx.fillText('按付款方式', MARGIN_X, y + 20);
  y += 38;

  const payCardW = (CONTENT_W - 48) / 4;
  (['现金', '银行卡', '转账', '电子钱包'] as PaymentMethod[]).forEach((method, idx) => {
    const px = MARGIN_X + idx * (payCardW + 16);
    drawRoundedRect(current.ctx, px, y, payCardW, 74, 8, COLORS.bg, COLORS.border);
    current.ctx.fillStyle = COLORS.muted;
    current.ctx.font = `500 17px ${FONT_SANS}`;
    current.ctx.fillText(method, px + 18, y + 28);
    current.ctx.fillStyle = COLORS.ink;
    current.ctx.font = `600 20px ${FONT_MONO}`;
    current.ctx.fillText(
      `RM ${formatRM(params.paymentTotals[method] || 0)}`,
      px + 18,
      y + 58
    );
  });
  y += 108;

  // 3. Itemized Product Breakdown
  ensureSpace(120);
  current.ctx.fillStyle = COLORS.ink;
  current.ctx.font = `600 22px ${FONT_SANS}`;
  current.ctx.fillText('按烘焙品统计', MARGIN_X, y + 20);
  current.ctx.textAlign = 'right';
  current.ctx.fillStyle = COLORS.muted;
  current.ctx.font = `500 18px ${FONT_MONO}`;
  current.ctx.fillText(`已售 ${params.totalPieces} 件`, PAGE_W - MARGIN_X, y + 20);
  current.ctx.textAlign = 'left';
  y += 36;

  // Product table header
  const drawProductTableHeader = () => {
    drawRoundedRect(current.ctx, MARGIN_X, y, CONTENT_W, 42, 4, COLORS.surfaceLow, COLORS.border);
    current.ctx.fillStyle = COLORS.muted;
    current.ctx.font = `600 16px ${FONT_SANS}`;
    current.ctx.fillText('烘焙品', MARGIN_X + 18, y + 27);
    current.ctx.textAlign = 'right';
    current.ctx.fillText('销量', MARGIN_X + 540, y + 27);
    current.ctx.fillText('原料成本', MARGIN_X + 740, y + 27);
    current.ctx.fillText('营业额', MARGIN_X + 930, y + 27);
    current.ctx.fillText('净利润', PAGE_W - MARGIN_X - 18, y + 27);
    current.ctx.textAlign = 'left';
    y += 42;
  };

  if (params.itemsList.length === 0) {
    drawRoundedRect(current.ctx, MARGIN_X, y, CONTENT_W, 64, 6, COLORS.bg, COLORS.border);
    current.ctx.fillStyle = COLORS.muted;
    current.ctx.font = `400 18px ${FONT_SANS}`;
    current.ctx.fillText('该时间范围暂无销售记录', MARGIN_X + 20, y + 38);
    y += 88;
  } else {
    drawProductTableHeader();
    params.itemsList.forEach((it) => {
      if (y + 50 > MAX_Y) {
        current = createPage(false);
        pages.push(current.canvas);
        y = current.startY;
        drawProductTableHeader();
      }
      current.ctx.fillStyle = COLORS.bg;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_W, 48);
      current.ctx.strokeStyle = COLORS.border;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_W, 48);

      current.ctx.fillStyle = COLORS.ink;
      current.ctx.font = `600 18px ${FONT_SANS}`;
      current.ctx.fillText(truncateText(current.ctx, it.name, 420), MARGIN_X + 18, y + 30);

      current.ctx.textAlign = 'right';
      current.ctx.font = `500 17px ${FONT_MONO}`;
      current.ctx.fillStyle = COLORS.muted;
      current.ctx.fillText(`${it.qty} ${it.yieldUnit}`, MARGIN_X + 540, y + 30);
      current.ctx.fillText(`RM ${formatRM(it.cost)}`, MARGIN_X + 740, y + 30);
      current.ctx.fillStyle = COLORS.ink;
      current.ctx.fillText(`RM ${formatRM(it.rev)}`, MARGIN_X + 930, y + 30);
      current.ctx.fillStyle = it.profit >= 0 ? COLORS.success : COLORS.error;
      current.ctx.fillText(
        `${it.profit >= 0 ? '+RM ' : '-RM '}${formatRM(Math.abs(it.profit))}`,
        PAGE_W - MARGIN_X - 18,
        y + 30
      );
      current.ctx.textAlign = 'left';
      y += 48;
    });
    y += 32;
  }

  // 4. Order Records
  ensureSpace(110);
  const orderSectionTitle = params.activeProductFilter
    ? `订单记录（筛选：${params.activeProductFilter}）`
    : '订单记录';
  current.ctx.fillStyle = COLORS.ink;
  current.ctx.font = `600 22px ${FONT_SANS}`;
  current.ctx.fillText(orderSectionTitle, MARGIN_X, y + 20);
  current.ctx.textAlign = 'right';
  current.ctx.fillStyle = COLORS.muted;
  current.ctx.font = `500 18px ${FONT_MONO}`;
  current.ctx.fillText(`${params.orders.length} 笔`, PAGE_W - MARGIN_X, y + 20);
  current.ctx.textAlign = 'left';
  y += 36;

  const drawOrderTableHeader = () => {
    drawRoundedRect(current.ctx, MARGIN_X, y, CONTENT_W, 42, 4, COLORS.surfaceLow, COLORS.border);
    current.ctx.fillStyle = COLORS.muted;
    current.ctx.font = `600 16px ${FONT_SANS}`;
    current.ctx.fillText('顾客 / 商品明细', MARGIN_X + 18, y + 27);
    current.ctx.fillText('付款 · 时间', MARGIN_X + 620, y + 27);
    current.ctx.textAlign = 'right';
    current.ctx.fillText('营业额', MARGIN_X + 930, y + 27);
    current.ctx.fillText('净利润', PAGE_W - MARGIN_X - 18, y + 27);
    current.ctx.textAlign = 'left';
    y += 42;
  };

  if (params.orders.length === 0) {
    drawRoundedRect(current.ctx, MARGIN_X, y, CONTENT_W, 64, 6, COLORS.bg, COLORS.border);
    current.ctx.fillStyle = COLORS.muted;
    current.ctx.font = `400 18px ${FONT_SANS}`;
    current.ctx.fillText('暂无订单记录', MARGIN_X + 20, y + 38);
    y += 80;
  } else {
    drawOrderTableHeader();
    params.orders.forEach((order) => {
      if (y + 62 > MAX_Y) {
        current = createPage(false);
        pages.push(current.canvas);
        y = current.startY;
        drawOrderTableHeader();
      }

      const rowH = 60;
      current.ctx.fillStyle = COLORS.bg;
      current.ctx.fillRect(MARGIN_X, y, CONTENT_W, rowH);
      current.ctx.strokeStyle = COLORS.border;
      current.ctx.lineWidth = 1;
      current.ctx.strokeRect(MARGIN_X, y, CONTENT_W, rowH);

      const itemsSummary = order.items.map((it) => `${it.qty}× ${it.name}`).join('，');
      current.ctx.fillStyle = COLORS.ink;
      current.ctx.font = `600 17px ${FONT_SANS}`;
      current.ctx.fillText(
        truncateText(current.ctx, `${order.customerName} · ${order.totalPieces} 件`, 580),
        MARGIN_X + 18,
        y + 24
      );
      current.ctx.fillStyle = COLORS.muted;
      current.ctx.font = `400 15px ${FONT_SANS}`;
      current.ctx.fillText(
        truncateText(current.ctx, itemsSummary, 580),
        MARGIN_X + 18,
        y + 46
      );

      current.ctx.fillStyle = COLORS.muted;
      current.ctx.font = `400 15px ${FONT_SANS}`;
      current.ctx.fillText(order.paymentMethod, MARGIN_X + 620, y + 24);
      current.ctx.font = `400 14px ${FONT_MONO}`;
      current.ctx.fillText(`${order.date} ${order.timeLabel}`, MARGIN_X + 620, y + 46);

      current.ctx.textAlign = 'right';
      current.ctx.fillStyle = COLORS.ink;
      current.ctx.font = `600 17px ${FONT_MONO}`;
      current.ctx.fillText(`RM ${formatRM(order.totalRevenue)}`, MARGIN_X + 930, y + 36);
      current.ctx.fillStyle = order.totalProfit >= 0 ? COLORS.success : COLORS.error;
      current.ctx.font = `500 16px ${FONT_MONO}`;
      current.ctx.fillText(
        `${order.totalProfit >= 0 ? '+RM ' : '-RM '}${formatRM(Math.abs(order.totalProfit))}`,
        PAGE_W - MARGIN_X - 18,
        y + 36
      );
      current.ctx.textAlign = 'left';

      y += rowH;
    });
  }

  // Draw footers on all pages
  const totalPages = pages.length;
  pages.forEach((canvas, idx) => {
    const ctx = canvas.getContext('2d')!;
    ctx.strokeStyle = COLORS.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(MARGIN_X, PAGE_H - 52);
    ctx.lineTo(PAGE_W - MARGIN_X, PAGE_H - 52);
    ctx.stroke();

    ctx.fillStyle = COLORS.muted;
    ctx.font = `400 15px ${FONT_SANS}`;
    ctx.fillText('Nynsbake 烘焙成本与收银台账', MARGIN_X, PAGE_H - 24);
    ctx.textAlign = 'right';
    ctx.font = `500 15px ${FONT_MONO}`;
    ctx.fillText(`第 ${idx + 1} / ${totalPages} 页`, PAGE_W - MARGIN_X, PAGE_H - 24);
    ctx.textAlign = 'left';
  });

  // Assemble PDF document
  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  pages.forEach((canvas, idx) => {
    if (idx > 0) pdf.addPage();
    const imgData = canvas.toDataURL('image/png');
    pdf.addImage(imgData, 'PNG', 0, 0, 210, 297, undefined, 'FAST');
  });

  const dateTag = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')}`;
  pdf.save(`Nynsbake-销售明细-${rangeTitle}-${dateTag}.pdf`);
}
