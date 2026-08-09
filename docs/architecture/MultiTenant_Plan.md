# Multi-Tenant Foundation & Execution Plan

## The Concept of a "Tenant"
In this platform, a tenant is a unique food ordering business. Each business operates entirely independently. They have their own branding, products, customers, drivers, and revenue tracking. 

## Architectural Approach: Pool vs. Silo
We will use a **Pooled Data Model**. All tenants share the same database and the same schema (`users`, `orders`, `products`). 
**Why?** A pooled model is highly scalable, incredibly cost-effective, and easier to maintain for thousands of tenants compared to spinning up separate databases (Silo) or separate Postgres schemas per tenant.

## Tenant Context Resolution
The system must know *which* tenant is currently being accessed.
1. **Customer Web App**: Resolved via Edge Middleware reading the subdomain (`subdomain.platform.com`). The middleware rewrites the request internally and injects the `x-tenant-slug` header.
2. **Admin/Driver Portals**: Resolved similarly, or via login context (an Admin logging in is mapped to a tenant via `tenant_users`).

## Execution Phases

### Phase A: Database Restructuring
- Run the schema migrations detailed in `Database_Architecture.md`.
- Establish `tenant_users` mapping.

### Phase B: Middleware & Context Provider
- Create `middleware.ts` to handle subdomain routing.
- Create a global `TenantProvider` in React (Zustand store `useTenantStore`) to hold the resolved `business_id` and configuration for the current session.

### Phase C: Global Refactor
- Update every single Supabase fetch call in `lib/db.ts` to include `.eq('business_id', currentTenantId)`.
- Update `lib/auth-store.ts` to integrate with `tenant_users` instead of checking the global `role` string.

### Phase D: Admin Panel Overhaul
- The Admin dashboard will no longer show "Global" data. It will only fetch and display metrics, orders, and products for the admin's assigned `business_id`.
- Implement a "Super Admin" tier capable of viewing all tenants, onboarding new ones, and suspending accounts.
