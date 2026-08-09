BEGIN;

-- 1. Create order_events table
CREATE TABLE IF NOT EXISTS public.order_events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  business_id UUID REFERENCES public.businesses(id) ON DELETE CASCADE,
  event_type TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Enforce Indexing
CREATE INDEX IF NOT EXISTS idx_order_events_order ON public.order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_order_events_business ON public.order_events(business_id);

-- 3. Set up Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_events;

-- 4. Enable Row Level Security
ALTER TABLE public.order_events ENABLE ROW LEVEL SECURITY;

-- 5. Create Permissive Policies for Testing
-- Allows anyone to view events
DROP POLICY IF EXISTS "Businesses can view their own events" ON public.order_events;
CREATE POLICY "Businesses can view their own events"
  ON public.order_events
  FOR SELECT
  USING (true);

-- Allows anyone to insert events
DROP POLICY IF EXISTS "Businesses can insert their own events" ON public.order_events;
CREATE POLICY "Businesses can insert their own events"
  ON public.order_events
  FOR INSERT
  WITH CHECK (true);

COMMIT;
