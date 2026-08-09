BEGIN;

-- 1. Create businesses table
CREATE TABLE IF NOT EXISTS public.businesses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  theme_color TEXT DEFAULT '#CCFF00',
  font_family TEXT DEFAULT 'Inter',
  logo_url TEXT,
  banner_url TEXT,
  favicon_url TEXT,
  currency_code TEXT DEFAULT 'INR',
  currency_symbol TEXT DEFAULT '₹',
  delivery_fee INTEGER DEFAULT 40,
  free_delivery_threshold INTEGER DEFAULT 500,
  delivery_radius_km INTEGER DEFAULT 10,
  tax_rate DECIMAL DEFAULT 0.0,
  support_phone TEXT,
  support_email TEXT,
  address TEXT,
  social_media_links JSONB DEFAULT '{}'::jsonb,
  working_hours JSONB DEFAULT '{}'::jsonb,
  payment_methods_enabled JSONB DEFAULT '["cod", "online"]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Create tenant_users table for RBAC
CREATE TABLE IF NOT EXISTS public.tenant_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'customer',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, business_id)
);

-- 3. Migrate Amma Pickles data safely
INSERT INTO public.businesses (
  id, slug, name, support_phone, address, logo_url
)
SELECT 
  uuid_generate_v4(), 'amma-pickles', name, support_phone, address, logo_url
FROM public.business_profile
WHERE id = 1
ON CONFLICT (slug) DO NOTHING;

-- 4. Add business_id to all operational tables
DO $$
DECLARE
  amma_id UUID;
BEGIN
  -- Get the new Amma Pickles ID
  SELECT id INTO amma_id FROM public.businesses WHERE slug = 'amma-pickles' LIMIT 1;
  
  IF amma_id IS NULL THEN
     INSERT INTO public.businesses (id, slug, name) VALUES (uuid_generate_v4(), 'amma-pickles', 'Amma Pickles') RETURNING id INTO amma_id;
  END IF;

  -- Add columns allowing NULL initially
  ALTER TABLE public.products ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id);
  ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id);
  ALTER TABLE public.promotions ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id);
  ALTER TABLE public.campaigns ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id);
  ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id);
  ALTER TABLE public.drivers ADD COLUMN IF NOT EXISTS business_id UUID REFERENCES public.businesses(id);

  -- Backfill data
  UPDATE public.products SET business_id = amma_id WHERE business_id IS NULL;
  UPDATE public.orders SET business_id = amma_id WHERE business_id IS NULL;
  UPDATE public.promotions SET business_id = amma_id WHERE business_id IS NULL;
  UPDATE public.campaigns SET business_id = amma_id WHERE business_id IS NULL;
  UPDATE public.notifications SET business_id = amma_id WHERE business_id IS NULL;
  UPDATE public.drivers SET business_id = amma_id WHERE business_id IS NULL;
  
  -- Migrate users to tenant_users
  INSERT INTO public.tenant_users (user_id, business_id, role)
  SELECT id, amma_id, role FROM public.users
  ON CONFLICT DO NOTHING;
END $$;

-- 5. Enforce NOT NULL and Indexes
ALTER TABLE public.products ALTER COLUMN business_id SET NOT NULL;
ALTER TABLE public.orders ALTER COLUMN business_id SET NOT NULL;
ALTER TABLE public.promotions ALTER COLUMN business_id SET NOT NULL;
ALTER TABLE public.drivers ALTER COLUMN business_id SET NOT NULL;

CREATE INDEX IF NOT EXISTS idx_products_business ON public.products(business_id);
CREATE INDEX IF NOT EXISTS idx_orders_business ON public.orders(business_id);
CREATE INDEX IF NOT EXISTS idx_promotions_business ON public.promotions(business_id);
CREATE INDEX IF NOT EXISTS idx_drivers_business ON public.drivers(business_id);
CREATE INDEX IF NOT EXISTS idx_tenant_users_user ON public.tenant_users(user_id);
CREATE INDEX IF NOT EXISTS idx_tenant_users_business ON public.tenant_users(business_id);

-- 6. Setup RLS
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Businesses are viewable by everyone" ON public.businesses;
CREATE POLICY "Businesses are viewable by everyone" ON public.businesses FOR SELECT USING (is_active = true);

COMMIT;
