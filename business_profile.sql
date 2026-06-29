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
