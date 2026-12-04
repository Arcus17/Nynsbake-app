-- Nynsbake Bakery Ledger — Supabase PostgreSQL Schema
-- Run this script in your Supabase Dashboard -> SQL Editor (or via Supabase MCP migration).

-- 1. Helper trigger to keep updated_at fresh
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 2. Shop / Register session settings
CREATE TABLE IF NOT EXISTS public.bakery_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  sale_session_open BOOLEAN NOT NULL DEFAULT true,
  seeded BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_bakery_settings_updated_at ON public.bakery_settings;
CREATE TRIGGER trg_bakery_settings_updated_at
  BEFORE UPDATE ON public.bakery_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 3. Recipe categories
CREATE TABLE IF NOT EXISTS public.categories (
  id TEXT PRIMARY KEY,
  label TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 4. Pantry ingredients
CREATE TABLE IF NOT EXISTS public.ingredients (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  pack_price NUMERIC(12, 4) NOT NULL CHECK (pack_price > 0),
  pack_qty NUMERIC(12, 4) NOT NULL CHECK (pack_qty > 0),
  pack_label TEXT,
  unit TEXT NOT NULL CHECK (unit IN ('g', 'ml', '粒')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_ingredients_updated_at ON public.ingredients;
CREATE TRIGGER trg_ingredients_updated_at
  BEFORE UPDATE ON public.ingredients
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 5. Recipes (ingredients array stored atomically in JSONB)
CREATE TABLE IF NOT EXISTS public.recipes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  yield_count INTEGER NOT NULL CHECK (yield_count >= 1),
  yield_unit TEXT NOT NULL CHECK (yield_unit IN ('件', '个')),
  sell_price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  show_margin_panel BOOLEAN NOT NULL DEFAULT true,
  ingredients JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_recipes_category ON public.recipes (category);

DROP TRIGGER IF EXISTS trg_recipes_updated_at ON public.recipes;
CREATE TRIGGER trg_recipes_updated_at
  BEFORE UPDATE ON public.recipes
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 6. Sales orders (line items stored atomically as historical snapshots in JSONB)
CREATE TABLE IF NOT EXISTS public.sale_orders (
  id TEXT PRIMARY KEY,
  customer_name TEXT NOT NULL DEFAULT '散客',
  date DATE NOT NULL,
  time_label TEXT NOT NULL,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('现金', '银行卡', '转账', '电子钱包')),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_revenue NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_profit NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_pieces INTEGER NOT NULL DEFAULT 0,
  is_backdated BOOLEAN NOT NULL DEFAULT false,
  is_historical_seed BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sale_orders_date ON public.sale_orders (date DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_sale_orders_updated_at ON public.sale_orders;
CREATE TRIGGER trg_sale_orders_updated_at
  BEFORE UPDATE ON public.sale_orders
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- 7. Expose tables to Data API roles
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON
  public.bakery_settings,
  public.categories,
  public.ingredients,
  public.recipes,
  public.sale_orders
TO anon, authenticated;

-- 8. Row Level Security (RLS)
-- Default: allows immediate single-shop ledger usage with your Supabase publishable/anon key.
-- To require Supabase Auth sign-in instead, replace "TO anon, authenticated" with "TO authenticated".
ALTER TABLE public.bakery_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ingredients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.recipes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sale_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow shop access on bakery_settings" ON public.bakery_settings;
CREATE POLICY "Allow shop access on bakery_settings"
  ON public.bakery_settings FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow shop access on categories" ON public.categories;
CREATE POLICY "Allow shop access on categories"
  ON public.categories FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow shop access on ingredients" ON public.ingredients;
CREATE POLICY "Allow shop access on ingredients"
  ON public.ingredients FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow shop access on recipes" ON public.recipes;
CREATE POLICY "Allow shop access on recipes"
  ON public.recipes FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow shop access on sale_orders" ON public.sale_orders;
CREATE POLICY "Allow shop access on sale_orders"
  ON public.sale_orders FOR ALL TO anon, authenticated
  USING (true) WITH CHECK (true);

-- 9. Enable Realtime sync across devices/tabs
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.bakery_settings;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.categories;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.ingredients;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.recipes;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.sale_orders;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;
