BEGIN;

-- 1. Remove business_id from operational tables
ALTER TABLE public.products DROP COLUMN IF EXISTS business_id;
ALTER TABLE public.orders DROP COLUMN IF EXISTS business_id;
ALTER TABLE public.promotions DROP COLUMN IF EXISTS business_id;
ALTER TABLE public.campaigns DROP COLUMN IF EXISTS business_id;
ALTER TABLE public.notifications DROP COLUMN IF EXISTS business_id;
ALTER TABLE public.drivers DROP COLUMN IF EXISTS business_id;

-- 2. Drop the new tables
DROP TABLE IF EXISTS public.tenant_users CASCADE;
DROP TABLE IF EXISTS public.businesses CASCADE;

COMMIT;
