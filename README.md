# Nynsbake — 烘焙成本与收银台账

基于 React + Vite + Tailwind CSS 的烘焙成本计算、原料库管理、收银台账与销售明细报表应用，现已支持 **Supabase PostgreSQL 云端持久化存储** 与 **Realtime 多端实时同步**。

## 功能概览

- **烘焙品 (`BakedGoodsView`)**：按分类查看所有配方、单件成本、售价与毛利率，支持自定义分类管理与排序。
- **配方成本计算器 (`CalculatorView`)**：实时计算整批成本、单件成本、单件毛利与毛利率，支持增减原料、调整产量与删除配方。
- **原料库 (`PantryView`)**：记录采购整包价格与净重/数量，自动换算每克/毫升/粒单价，支持搜索、编辑与删除。
- **收银台 (`SalesRegisterView`)**：快速加购下单、开/关营业状态、支持补录历史订单与多种支付方式。
- **销售明细与报表 (`SalesDetailView`)**：按今日/本周/本月汇总营收、成本、毛利与支付渠道分布，支持导出 PDF 报表。
- **Supabase 云端同步 (`CloudSyncModal`)**：点击顶部导航栏右侧的云端状态按钮，即可连接 Supabase、刷新拉取、覆盖上传本地数据或重置示例数据。

## 本地运行与 Supabase 配置

### 1. 安装依赖

```bash
npm install
# 或使用 bun
bun install
```

### 2. 初始化 Supabase 数据库

1. 在 [Supabase](https://supabase.com/) 创建一个新项目。
2. 打开 **Supabase Dashboard → SQL Editor**，粘贴并运行 [`supabase/schema.sql`](./supabase/schema.sql)。
   - 该脚本会创建 `bakery_settings`、`categories`、`ingredients`、`recipes`、`sale_orders` 五张表、索引、RLS 策略及 Realtime 同步配置。
   - 首次连接空数据库时，应用会自动导入一套初始烘焙示例数据。

### 3. 配置环境变量（可选，也可直接在网页弹窗内配置）

复制 `.env.example` 为 `.env.local`，填入你的 Supabase 项目信息：

```env
VITE_SUPABASE_URL="https://your-project-ref.supabase.co"
VITE_SUPABASE_ANON_KEY="your-supabase-anon-key"
```

> 即使不配置 `.env.local`，启动网站后也可以点击页面右上角的 **「本地」/「连接 Supabase」** 按钮，直接在界面中填写并测试连接。

### 4. 启动开发服务器 / 构建部署

```bash
npm run dev
# 类型检查与生产构建
npm run lint
npm run build
```
