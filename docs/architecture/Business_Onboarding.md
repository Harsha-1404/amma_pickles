# Business Onboarding Workflow (Updated)

## Overview
To scale to thousands of businesses, developer intervention must be zero. We will build a completely automated, self-serve onboarding wizard where any restaurant owner can register, configure their store, and go live instantly.

## The Self-Serve Wizard Flow (`/onboarding/business`)

### Step 1: Account Creation
- The owner signs up using standard Google Auth (or email/password).
- This creates their global `users` record.

### Step 2: Store Identity
- The user inputs their `Business Name` (e.g., "Spicy Bites").
- A `slug` is auto-generated (e.g., `spicy-bites`) and checked for uniqueness.
- The user uploads a Logo and Banner (stored securely in a Supabase Storage bucket mapped to their tenant ID).

### Step 3: White-Label Customization
- The user selects a `theme_color` using a visual color picker.
- The user selects a `font_family` from a curated list of Google Fonts.
- A live preview pane shows them exactly how their store will look in real-time.

### Step 4: Operational Settings
- The user configures:
  - Currency and Tax Settings
  - Delivery Fee and Free Delivery Threshold
  - Business Address and Support Phone Number
  - Working Hours

### Step 5: Automated Provisioning & Go-Live
- The platform automatically:
  1. Inserts the new row into the `businesses` table.
  2. Inserts a `tenant_users` row granting the user `admin` privileges for this new business.
  3. Triggers background jobs to seed default categories (e.g., "Specials", "Beverages").
- The user is redirected to their custom dashboard (`spicy-bites.platform.com/admin` or `platform.com/b/spicy-bites/admin`).
- Their store is immediately live and capable of accepting orders.

## Scalability & Maintenance Considerations
- **Storage Isolation:** Uploaded assets (logos, product images) must be stored in directories prefixed by `business_id` (e.g., `public-assets/{business_id}/logo.png`). This makes tenant deletion and data export trivial and secure.
- **Data Initialization:** Seeding default data helps reduce the "blank slate" problem, increasing SaaS conversion rates.
