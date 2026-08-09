# Database Architecture & Migration Plan (Updated)

## Multi-Tenant Schema Design

### 1. `businesses` (Replaces `business_profile`)
This is the core tenant table.
- `id` (UUID, Primary Key)
- `slug` (VARCHAR, Unique) - Used for URL mapping (e.g., `ammapickles`)
- `name` (VARCHAR)
- `theme_color` (VARCHAR, e.g., `#CCFF00`)
- `font_family` (VARCHAR) - Enables typography whitelabeling
- `logo_url`, `banner_url`, `favicon_url` (VARCHAR)
- `currency_code` (VARCHAR, e.g., `INR`), `currency_symbol` (VARCHAR)
- `delivery_fee` (INTEGER)
- `free_delivery_threshold` (INTEGER)
- `delivery_radius_km` (INTEGER)
- `tax_rate` (DECIMAL)
- `support_phone`, `support_email`, `address`
- `social_media_links` (JSONB)
- `working_hours` (JSONB)
- `payment_methods_enabled` (JSONB)
- `is_active` (BOOLEAN)

### 2. Tenant Mapping & Authorization
- **`tenant_users`**: Maps global users to businesses.
  - `user_id` (UUID, FK to global `users`)
  - `business_id` (UUID, FK to `businesses`)
  - `role` (VARCHAR: `admin`, `driver`, `customer`)

### 3. Tenant Isolation (Foreign Keys)
Every operational table MUST include `business_id`:
- `products.business_id`
- `orders.business_id`
- `drivers.business_id`
- `promotions.business_id`
- `campaigns.business_id`
- `notifications.business_id`

## Row-Level Security (RLS) Implementation
Multi-tenancy will be strictly enforced at the database level using Supabase RLS. A critical scaling decision is indexing `business_id` on all operational tables to ensure RLS policies do not trigger full table scans as the platform grows to millions of rows.

```sql
-- Example RLS for Products
CREATE POLICY "Public can view products for active businesses"
ON products FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM businesses 
    WHERE id = products.business_id AND is_active = true
  )
);
```

## Zero Data-Loss Migration Strategy (Safe Migrations)
We will NOT drop existing tables. We must protect existing production data.
1. Create the `businesses` and `tenant_users` tables.
2. Read the existing row from `business_profile` (ID 1) and insert it into the new `businesses` table with a new UUID and slug (`amma-pickles`).
3. Add `business_id` columns to all operational tables (`orders`, `products`, `users`, etc.), setting them to allow `NULL` initially.
4. Execute an `UPDATE` query to backfill the `business_id` column for all existing records, pointing them to the new "Amma Pickles" UUID.
5. Apply `ALTER TABLE ... ALTER COLUMN business_id SET NOT NULL`.
6. Migrate `users.role` into the `tenant_users` table for existing admins/drivers.
7. Only after verification, safely archive or drop `business_profile`.
