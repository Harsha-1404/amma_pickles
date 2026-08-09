# White-Label Engine Design (Updated)

## The Problem
The current application contains over 50 hardcoded instances of the hex color `#CCFF00` and approximately 15 instances of the hardcoded string `"Amma Pickles"`. Delivery fees, tax rates, and currencies are also hardcoded. A scalable SaaS platform requires complete decoupling of business logic and presentation from the core codebase.

## The Solution: A True White-Label Engine
We will implement a reactive styling and localization engine capable of completely reskinning the application on the fly based on the active Tenant context. Everything comes from the database. Nothing is hardcoded.

## 1. Advanced Theme Engine (CSS Variables & Fonts)
To support dynamic reskinning without triggering rebuilds, we will map Tailwind classes to CSS variables, expanding beyond just color.

**globals.css:**
```css
@theme inline {
  --color-brand: var(--theme-color);
  --color-brand-hover: var(--theme-color-hover);
  --font-sans: var(--theme-font), Arial, sans-serif;
}
```

**Root Layout Injection:**
```tsx
export default function RootLayout({ children }) {
  const { profile } = useTenant();
  return (
    <html style={{ 
      '--theme-color': profile?.theme_color || '#CCFF00',
      '--theme-color-hover': generateHover(profile?.theme_color),
      '--theme-font': profile?.font_family || 'Inter'
    }}>
      <body>{children}</body>
    </html>
  );
}
```
**Scalability Note:** By using CSS variables injected at the root, the Next.js server can pre-render the shell, and the browser paints the exact brand colors/fonts instantaneously without a client-side layout shift.

## 2. Dynamic Text & Branding
All hardcoded brand names, logos, and icons will be replaced with dynamic database bindings.
```tsx
// Before
<img src="/logo.png" alt="Amma Pickles" />

// After
const { profile } = useTenant();
<img src={profile?.logo_url || '/default-logo.png'} alt={profile?.name} />
```

## 3. Dynamic Financial & Operational Logic
Checkout flows and business rules will ingest data directly from the tenant profile:
- `formatCurrency(amount, profile?.currency_code)`
- `calculateDelivery(cartTotal, profile?.delivery_fee, profile?.free_delivery_threshold)`
- Operational constraints (e.g., checking if `now()` falls within `profile?.working_hours`).

## 4. High-Performance Caching
To prevent a database query from blocking every single page load, the tenant configuration will be cached locally using Zustand (for Client Components) and optionally fetched via Next.js `fetch` with `next: { revalidate: 3600 }` or Edge Config (for Server Components/Middleware).
