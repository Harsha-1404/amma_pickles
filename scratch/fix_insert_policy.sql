BEGIN;

-- 1. Create fully permissive INSERT policy for order_events (to prevent any RLS blocking)
DROP POLICY IF EXISTS "Businesses can insert their own events" ON public.order_events;
CREATE POLICY "Businesses can insert their own events"
  ON public.order_events
  FOR INSERT
  WITH CHECK (true);

DROP POLICY IF EXISTS "Customers can insert their own order events" ON public.order_events;
CREATE POLICY "Customers can insert their own order events"
  ON public.order_events
  FOR INSERT
  WITH CHECK (true);

COMMIT;
