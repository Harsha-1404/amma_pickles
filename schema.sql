-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Clean up existing tables to ensure a fresh schema
DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.audit_logs CASCADE;
DROP TABLE IF EXISTS public.promotion_reservations CASCADE;
DROP TABLE IF EXISTS public.orders CASCADE;
DROP TABLE IF EXISTS public.promotions CASCADE;
DROP TABLE IF EXISTS public.campaigns CASCADE;
DROP TABLE IF EXISTS public.feature_flags CASCADE;
DROP TABLE IF EXISTS public.products CASCADE;
DROP TABLE IF EXISTS public.notifications CASCADE;
DROP TABLE IF EXISTS public.users CASCADE;

-- Create Users Table (Customers, Admins, Drivers)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id UUID,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'customer',
  name TEXT,
  phone TEXT UNIQUE,
  address TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  driver_code TEXT UNIQUE,
  vehicle_type TEXT,
  vehicle_number TEXT,
  total_earnings INTEGER DEFAULT 0,
  paid_earnings INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT TRUE,
  segment TEXT DEFAULT 'new_user', -- 'new_user', 'returning', 'vip'
  profile_completed BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Drivers Table
CREATE TABLE IF NOT EXISTS public.drivers (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  auth_user_id UUID REFERENCES public.users(id),
  driver_code TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  vehicle_type TEXT NOT NULL,
  vehicle_number TEXT NOT NULL,
  photo_url TEXT,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  online_status TEXT DEFAULT 'Offline',
  approval_status TEXT DEFAULT 'Pending Approval',
  current_order_id UUID,
  rating DOUBLE PRECISION DEFAULT 5.0,
  total_deliveries INTEGER DEFAULT 0,
  completed_orders INTEGER DEFAULT 0,
  cancelled_orders INTEGER DEFAULT 0,
  pending_earnings INTEGER DEFAULT 0,
  paid_earnings INTEGER DEFAULT 0,
  total_earnings INTEGER DEFAULT 0,
  joined_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  last_active TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Products Table
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_250g INTEGER NOT NULL,
  price_500g INTEGER NOT NULL,
  price_1kg INTEGER NOT NULL,
  stock INTEGER DEFAULT 0,
  images JSONB DEFAULT '[]'::jsonb,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Feature Flags
CREATE TABLE IF NOT EXISTS public.feature_flags (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  feature_name TEXT UNIQUE NOT NULL,
  is_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Campaigns
CREATE TABLE IF NOT EXISTS public.campaigns (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  status TEXT DEFAULT 'Draft',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Promotions (formerly Coupons) Engine Table
CREATE TABLE IF NOT EXISTS public.promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  code TEXT NOT NULL,
  campaign_id UUID REFERENCES public.campaigns(id),
  priority INT DEFAULT 0,
  
  -- Core Discount
  discount_amount NUMERIC NOT NULL,
  discount_type TEXT DEFAULT 'amount', -- 'amount', 'percentage', 'free_delivery', 'bogo'
  
  -- Validation Limits
  min_order NUMERIC DEFAULT 0,
  max_discount NUMERIC DEFAULT 0,
  usage_limit INT DEFAULT NULL,
  used_count INT DEFAULT 0,
  per_customer_limit INT DEFAULT 1,
  
  -- Scheduling & Status
  start_date TIMESTAMPTZ,
  expiry_date TIMESTAMPTZ,
  status TEXT DEFAULT 'Draft', -- 'Active', 'Draft', 'Paused', 'Disabled'
  is_archived BOOLEAN DEFAULT false,
  is_hidden BOOLEAN DEFAULT false,
  restore_on_cancel BOOLEAN DEFAULT false,
  
  -- Advanced Configs (JSON)
  time_config JSONB DEFAULT '{}'::jsonb,
  location_config JSONB DEFAULT '{}'::jsonb,
  payment_config JSONB DEFAULT '{}'::jsonb,
  segment_config TEXT DEFAULT 'all',
  bogo_config JSONB DEFAULT '{}'::jsonb,
  
  -- Scopes
  scope TEXT DEFAULT 'entire_cart',
  applicable_product_ids JSONB DEFAULT '[]'::jsonb,
  applicable_categories JSONB DEFAULT '[]'::jsonb,
  assigned_customer_ids JSONB DEFAULT '[]'::jsonb,
  
  is_first_order_only BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Case insensitive unique index for promotion codes (only active ones)
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_promo_code ON public.promotions (UPPER(code)) WHERE is_archived = false;

-- Create Orders Table
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  customer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  total_amount INTEGER NOT NULL,
  delivery_fee INTEGER NOT NULL,
  discount_amount INTEGER DEFAULT 0,
  promotion_id UUID REFERENCES public.promotions(id),
  coupon_code TEXT, -- legacy/reference
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'Pending',
  transaction_id TEXT,
  status TEXT NOT NULL DEFAULT 'Pending',
  delivery_address JSONB NOT NULL,
  latitude DOUBLE PRECISION,
  longitude DOUBLE PRECISION,
  driver_id UUID REFERENCES public.drivers(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Promotion Reservations (For Transaction Safety)
CREATE TABLE IF NOT EXISTS public.promotion_reservations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  promotion_id UUID REFERENCES public.promotions(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  status TEXT DEFAULT 'Reserved', -- 'Reserved', 'Used', 'Released'
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prevent concurrent reservations for the same promo+customer if active
CREATE UNIQUE INDEX IF NOT EXISTS unique_active_reservation ON public.promotion_reservations (promotion_id, customer_id) WHERE status = 'Reserved';

-- Create Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  action TEXT NOT NULL,
  old_value JSONB,
  new_value JSONB,
  user_id UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create Order Items Table
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES public.products(id),
  product_name TEXT NOT NULL,
  weight TEXT NOT NULL,
  quantity INTEGER NOT NULL,
  price INTEGER NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create Notifications Table
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert Default Mock Products
INSERT INTO public.products (name, category, price_250g, price_500g, price_1kg, stock, images, description)
VALUES 
('Mango Pickle', 'Veg Pickles', 150, 290, 550, 120, '["https://images.unsplash.com/photo-1596541571241-115f5e554907?w=500&auto=format&fit=crop&q=60"]', 'Authentic Andhra style raw mango pickle.'),
('Mutton Pickle', 'Non-Veg Pickles', 450, 850, 1600, 45, '["https://images.unsplash.com/photo-1627308595229-7830f5c9203e?w=500&auto=format&fit=crop&q=60"]', 'Tender boneless mutton chunks marinated in spicy masala.')
ON CONFLICT DO NOTHING;

-- Insert Default Feature Flags
INSERT INTO public.feature_flags (feature_name, is_enabled) VALUES
('enable_promotions', true),
('enable_referrals', false),
('enable_loyalty', false)
ON CONFLICT DO NOTHING;

-- RPC Function for Atomic Reservation
CREATE OR REPLACE FUNCTION reserve_promotion(p_promo_id UUID, p_customer_id UUID, p_order_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
AS $$
DECLARE
    v_usage_limit INT;
    v_used_count INT;
    v_customer_usage INT;
    v_per_customer INT;
    v_status TEXT;
BEGIN
    -- Lock the promotion row
    SELECT usage_limit, used_count, per_customer_limit, status
    INTO v_usage_limit, v_used_count, v_per_customer, v_status
    FROM public.promotions
    WHERE id = p_promo_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;

    IF v_status != 'Active' THEN
        RETURN FALSE;
    END IF;

    IF v_usage_limit IS NOT NULL AND v_used_count >= v_usage_limit THEN
        RETURN FALSE;
    END IF;

    -- Count customer usage
    SELECT COUNT(*)
    INTO v_customer_usage
    FROM public.promotion_reservations
    WHERE promotion_id = p_promo_id AND customer_id = p_customer_id AND status IN ('Reserved', 'Used');

    IF v_customer_usage >= v_per_customer THEN
        RETURN FALSE;
    END IF;

    -- Insert reservation
    INSERT INTO public.promotion_reservations (promotion_id, customer_id, order_id, expires_at, status)
    VALUES (p_promo_id, p_customer_id, p_order_id, NOW() + INTERVAL '10 minutes', 'Reserved');

    RETURN TRUE;
EXCEPTION WHEN unique_violation THEN
    -- Already reserved
    RETURN FALSE;
END;
$$;

-- Enable Realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.users;
ALTER PUBLICATION supabase_realtime ADD TABLE public.products;
ALTER PUBLICATION supabase_realtime ADD TABLE public.promotions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.campaigns;
ALTER PUBLICATION supabase_realtime ADD TABLE public.feature_flags;
ALTER PUBLICATION supabase_realtime ADD TABLE public.promotion_reservations;
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
CREATE TABLE public.notifications (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id text NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  is_read boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Create policy to allow users to read only their own notifications
CREATE POLICY "Users can view their own notifications" ON public.notifications
  FOR SELECT USING (auth.uid()::text = user_id);

-- Create policy to allow users to update their own notifications (e.g., mark as read)
CREATE POLICY "Users can update their own notifications" ON public.notifications
  FOR UPDATE USING (auth.uid()::text = user_id);

-- Business Profile (Single row for company info)
CREATE TABLE IF NOT EXISTS business_profile (
  id INT PRIMARY KEY DEFAULT 1,
  name TEXT NOT NULL DEFAULT 'Amma Pickles',
  support_phone TEXT NOT NULL DEFAULT '+91 9876543210',
  address TEXT NOT NULL DEFAULT '123 Main Street, Vijayawada, Andhra Pradesh, 520001',
  logo_url TEXT,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now())
);

-- Ensure only one row exists by checking id=1 constraint
ALTER TABLE business_profile DROP CONSTRAINT IF EXISTS business_profile_single_row;
ALTER TABLE business_profile ADD CONSTRAINT business_profile_single_row CHECK (id = 1);

-- RLS for business_profile
ALTER TABLE business_profile ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view business profile" ON business_profile;
CREATE POLICY "Public can view business profile" ON business_profile FOR SELECT USING (true);

DROP POLICY IF EXISTS "Admins can update business profile" ON business_profile;
CREATE POLICY "Admins can update business profile" ON business_profile FOR UPDATE USING (
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

INSERT INTO business_profile (id) VALUES (1) ON CONFLICT (id) DO NOTHING;
