# SaaS Architecture Overview (Updated)

## Objective
Transform the single-tenant codebase into a professional, scalable, multi-tenant food ordering SaaS platform capable of supporting thousands of distinct businesses (e.g., restaurants, bakeries, cloud kitchens, sweet shops) securely.

## Core Architectural Pillars

### 1. Hybrid Multi-Tenant Routing (Path + Subdomain)
To maximize flexibility across development, staging, and production environments, the platform will utilize a **Hybrid Routing Strategy**:
- **Production (Subdomains):** Customers access the store via `business-name.platform.com`.
- **Development/Fallback (Path-based):** Customers can also access the store via `platform.com/b/business-name`.
- **Implementation (Middleware):** Vercel Edge Middleware will intercept all requests. If a custom subdomain is detected, it maps it to the tenant slug. If the `/b/[slug]` path is used, it extracts the slug from the path. In both cases, the middleware injects an `x-tenant-slug` header and normalizes the URL so the Next.js App Router only has to render a single layout structure without complex rewrites blocking the UI.
- **Architectural Trade-off:** Handling both requires careful link generation (internal links must be relative or aware of the current routing mode). However, it vastly simplifies local development (where subdomains are hard to configure) while enabling premium white-label domains in production.

### 2. Edge-Cached White-Labeling (Theme Engine)
The `WhiteLabel_Engine` will pull the configuration (name, theme color, fonts, logo, currency) from a globally distributed cache to ensure sub-100ms response times. The UI will use CSS Variables injected at the root `<HTML>` tag to dynamically re-theme the Tailwind CSS engine on the fly. This prevents the need to trigger a full CI/CD deployment every time a business changes its brand color.

### 3. Data Isolation (Row-Level Security)
Data privacy is critical in a SaaS model. Every transactional and operational table (`products`, `orders`, `customers`, `promotions`, `drivers`) will include a `business_id` foreign key. Supabase Row Level Security (RLS) policies will be strictly enforced to guarantee that a query from Business A can never retrieve data belonging to Business B.

### 4. Consolidated Authentication, Isolated Authorization
- **Global Users Table:** Authentication remains global. A user logging in with Google will have a single global `users` record.
- **Tenant Mappings (RBAC):** A junction table (e.g., `tenant_users`) will map the global user to a specific `business_id` with a specific `role` (Admin, Driver, Customer). This allows a user to be a Customer for "Amma Pickles" but an Admin for "Harsha's Kitchen" using the same global login.
- **Scalability Note:** This prevents user account duplication and allows cross-tenant analytics in the future (e.g., a "Global Platform App" for consumers), while keeping the businesses totally isolated today.

### 5. Automated Self-Serve Onboarding
We will introduce an onboarding wizard flow (`/onboarding/business`) where a new restaurant owner can sign up, name their business, choose a subdomain slug, pick their brand colors, upload a logo, and launch their store without any developer intervention. The system will automatically provision their tenant data and baseline categories.
